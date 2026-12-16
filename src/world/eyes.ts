import * as T from 'three'
import {facialHair} from './beard'
import {irisShader} from './expression'
import {textureSkin} from './dermis'
import {earNormal,earSurface,earUniforms} from './ear'
import {faces} from './faces'
import records from '../../content/faces.json'
import brows from '../../content/brows.json'
import portraits from '../../content/portraits.json'

export const gazeClock={value:0}
const header=`
 varying float vCavity,vSmile;
 varying vec3 vLocal;
 varying vec4 vEyelid;
`
const movement=`
 uniform vec4 haircut;
 uniform float gazeTime,resting;
 float randomEye(float n){
    return fract(sin(n*3.775+.317)*711.88);
 }
 vec3 lids(float seed){
    float t=gazeTime;
    float phase=t*(.784+.396*randomEye(seed+.751))+seed*.561;
    float cycle=floor(phase/4.042);
    float d=phase-4.042*cycle-.436-2.862*randomEye(seed+cycle);
    float closed=smoothstep(.0,.076,d)*(1.-smoothstep(.093,.215,d));
    float stepTime=t*(.567+.376*randomEye(seed+1.651))+seed*.712;
    float a=floor(stepTime)+seed;
    float drift=smoothstep(.013,.098,fract(stepTime));
    float glance=mix(randomEye(a),randomEye(a+1.),drift);
    float up=mix(randomEye(a+.842),randomEye(a+1.842),drift);
    return vec3(mix(resting,1.,closed),3.429*(glance-.5),1.51*(up-.49));
 }
`
// Luminance range of the hair in the original texture. The flow
// field follows the head, even when a guest turns in mid-stride.
const ash=[.21,.24,.26,.352,.27,.309,.563,.384,.237,.226,.233,.335,.238,.426,.544,
  .0,.349,.476,.294,.319,.299,.283,.27,.334,.459,.288,.239,.53]
const longCut=[1,2,7,8,9,19,20,21,22,24,27]
const grooming=`
 uniform vec4 haircut;
 float fiber=0.,silverFibre=.61,skinPixel=2.,glossWeight=0.,glossSeed=.53;
 vec3 longWave(vec3 p){
    float s=p.x;
    float fall=smoothstep(-93.,19.,p.y);
    float bend=smoothstep(-33.,103.,p.y);
    float offset=(1.-fall)*3.918*sin(p.y*.046+haircut.z*8.)
                +2.22*cos(.039*p.y+.012*s);
    float u=s+(bend*52.6+offset)*(smoothstep(-8.,8.,s)*2.-1.);
    u+=1.016*sin(.073*s+.052*p.y)+.612*cos(.063*s+.044*p.y);
    float v=p.y+.097*p.z+fall*1.327*sin(.171*s);
    float across=p.z+3.31*sin(.046*p.y)+p.y*.112;
    vec3 front=lockTexture(vec2(u*.006171,v*.00989),5.);
    vec3 side=lockTexture(vec2(across*.005165,v*.01071),5.);
    float sideView=.827*(1.-smoothstep(-72.,-5.,p.z));
    acrossHair=mix(u,across,sideView);
    return mix(front,side,sideView);
 }
 void capKnit(inout vec3 surface,vec3 base,vec3 p){
    if(p.y< -24.||p.y>169.||p.z< -245.||abs(p.x)>128.)return;
    vec2 q=vec2(p.x,p.z+87.);
    float r=max(length(q),.75),a=atan(q.x,q.y+.001);
    float above=p.y-5.-18.*cos(a);
    float cover=smoothstep(-6.,5.1,above)*(1.-smoothstep(.034,.118,base.r));
    if(cover<=0.)return;
    float roll=smoothstep(33.,36.,above);
    float h=atan(p.y-8.,r)*102.;
    float gap=1.-smoothstep(.051,2.096,abs(above-34.));
    float u=a*19.098593+.112*sin(a*4.+.052*h);
    float smoothU=1.-smoothstep(.17,.597,fwidth(u));
    float rib=sin(6.283185*u)*smoothU;
    float course=cos(3.05*h+2.96*abs(rib))*(1.-smoothstep(.61,1.38,fwidth(h)));
    float loop=(.786+.31*rib+.13*course)*(.899+.191*roll);
    float fleck=texture2D(fineSkin,vec2(u*.028,h*.017)).r;
    float shade=(.721+.514*fleck)*(1.-.329*gap);
    vec3 yarn=mix(vec3(.0092,.0118,.0162),vec3(.021,.016,.014),vStyle.y);
    surface=mix(surface,(base*.714+yarn)*loop*shade,cover);
 }
 void guestHair(inout vec3 surface,vec3 base,float mask,float roll){
    if(haircut.w==15.){capKnit(surface,base,vLocal);return;}
    if(haircut.x<.01||mask<.009)return;
    vec3 p=vLocal;
    float y=p.y,s=abs(p.x);
    float edge=max(smoothstep(42.,71.,s),1.-smoothstep(-83.,-42.,p.z));
    float neck=smoothstep(-18.,38.,y);
    float crown=smoothstep(11.,55.,y);
    float outside=max(crown,edge*max(neck,haircut.y));
    if(haircut.w==18.)outside=max(smoothstep(14.,35.,y),edge*neck);
    float l=sqrt(dot(base,vec3(.236,.669,.095)));
    float dark=1.-smoothstep(haircut.x*.827,haircut.x*1.269,l);
    if(haircut.w==27.)dark=smoothstep(.185,.301,sqrt(base.r)-sqrt(base.g));
    float cover=outside*mask*dark;
    if(haircut.w==9.)cover*=1.-smoothstep(.03,.281,base.r);
    // Attenuate the broad bands baked into the short side part.
    if(haircut.w==3.){
       float area=smoothstep(15.,53.,y)*max(dark,smoothstep(58.,81.,y));
       vec3 pigment=vec3(.073,.039,.018)*(1.+.149*sin(.035*p.z+.058*p.y));
       base=mix(base,pigment,area*.969);
       cover=max(cover,area);
    }
    if(cover<.001)return;
    vec3 lock;
    if(haircut.w==18.){
       lock=curls(p-vec3(0.,21.,-99.));
       vec3 darkHair=vec3(.031,.017,.0096)*(.628+1.03*lock.r+.683*lock.b)
                     +vec3(.073,.053,.039)*lock.g;
       surface=mix(surface,darkHair,cover*.917);
    }else{
       lock=haircut.y>.5?longWave(p):waves(p,haircut.z);
       // Preserve the broad locks and their pigment, damp baked light
       // bands in the diffuse map. The reflection is evaluated in view
       // space along the strands, including when the head turns.
       float lit=smoothstep(23.,61.,p.y);
       vec3 brush=base;
       if(haircut.w==4.)brush=mix(brush,vec3(.042,.023,.014),.306*lit);
       if(haircut.w==14.)brush=mix(brush,vec3(.452,.269,.111),lit*.62);
       if(haircut.w==27.)brush=mix(brush,vec3(.641,.183,.063),lit*.519);
       float grouping=.29*sin(.793*acrossHair)+.474*sin(acrossHair*.153+p.y*.049)+.233*cos(acrossHair*.314-.017*p.y);
       brush*=.814+.117*roll+grouping*.105;
       vec3 shine=hairSheen(brush,groom.rgb,lock,.734);
       surface=mix(surface,shine,cover*.994);
       glossWeight=cover;
       glossSeed=lock.r+.539*lock.b;
    }
    fiber=cover; silverFibre=clamp(.068+.976*lock.r+1.672*lock.g+.183*lock.b,.0,1.46);
 }
`

// Reconstruct the lock tangent on the curved head. A narrower, neutral
// reflection and a broader pigmented one travel in opposite directions.
const fiberLight=`
    #if NUM_DIR_LIGHTS > 0
    if(glossWeight>.005){
       vec3 view=normalize(vViewPosition);
       vec3 a=dFdx(vViewPosition)*dFdy(acrossHair)-dFdy(vViewPosition)*dFdx(acrossHair);
       a-=normal*dot(a,normal);
       float strength=dot(a,a);
       if(strength>1.e-16){
          vec3 tangent=a*inversesqrt(strength);
          float variation=clamp(glossSeed-.581,-.49,.56);
          float groove=clamp(1.+1.372*variation,.41,1.78);
          vec3 tint=sqrt(max(vec3(.0001),diffuseColor.rgb));
          vec3 shine=vec3(.0);
          for(int j=0;j<NUM_DIR_LIGHTS;j++){
             vec3 ray=directionalLights[j].direction;
             vec3 h=normalize(ray+view);
             float along=dot(tangent,h);
             float across=dot(normal,h);
             float front=clamp(.214+.88*dot(normal,ray),.0,1.);
             float first=along-(.069+.144*variation)*across;
             float second=along+(.177+.116*variation)*across;
             vec3 lobe=vec3(.0118,.0114,.0107)*exp2(-29.*first*first)+tint*.023*exp2(-14.*second*second);
             shine+=lobe*front*directionalLights[j].color;
          }
          // The existing material already contains the wide diffuse lobe.
          float lambert=length(reflectedLight.directDiffuse)/(.012+length(diffuseColor.rgb));
          float visibility=smoothstep(.016,.296,lambert);
          outgoingLight+=shine*glossWeight*groove*(.067+.933*visibility);
       }
    }
    #endif
`

const surface=`
 uniform sampler2D complexion,strands,temples;
 uniform vec2 tile,previous,browTile;
 uniform vec4 browShape;
 uniform float browSlant;
 float strand(vec2 p){
    float x=(abs(p.x)-9.63)/44.52;
    float y=browShape.z-p.y+(x-.5)*browSlant;
    float v=y*browShape.w+browShape.x;
    float edge=1.-smoothstep(24.,34.,abs(v-browShape.x));
    vec2 local=clamp(vec2(x,v/256.),vec2(.004),vec2(.996));
    float intensity=texture2D(strands,(browTile+local)/4.).r;
    float mask=edge*smoothstep(0.,.13,x)*(1.-smoothstep(.842,1.,x));
    return pow(intensity,.697)*mask*browShape.y;
 }
 uniform vec3 skinTint,browColor,eyePigment;
 uniform vec3 olderTone,deeperTone;
 vec3 variation(vec2 uv,vec3 base){
    float mature=smoothstep(.196,.95,vStyle.x);
    float dusk=smoothstep(.312,.888,vStyle.y);
    float feminine=styleRange.z;
    vec3 tone=base;
    if(mature>.001){
       vec3 senior=texture2D(complexion,(vec2(6.+feminine,1.)+uv)/vec2(8.,2.)).rgb;
       tone=mix(tone,senior*olderTone,mature*.817);
    }
    if(dusk>.001){
       vec3 darker=texture2D(complexion,(vec2(2.+feminine,1.)+uv)/vec2(8.,2.)).rgb;
       tone=mix(tone,darker*deeperTone,dusk*(.827-.491*mature));
    }
    return tone;
 }
 uniform vec3 browClear,flesh;
 ${earSurface}
 float fringe(vec2 p){
    float i=haircut.w;
    if(i==9.)return max(smoothstep(-16.,30.,p.x),1.-smoothstep(-51.,-41.,p.x));
    if(i==18.)return smoothstep(38.,57.,abs(p.x));
    if(i==27.)return smoothstep(31.,45.,abs(p.x));
    if(i==23.)return smoothstep(37.,54.,abs(p.x));
    return 0.;
 }
 vec3 preserveTemple(vec3 old,vec2 p){
    float w=abs(p.x);
    float extension=smoothstep(39.,62.,w);
    float line=browClear.y-extension*browClear.z;
    float gap=abs(p.y-line);
    float pass=(1.-smoothstep(5.32,11.27,gap))*smoothstep(26.,41.,w)*
       (1.-smoothstep(browClear.x-1.5,browClear.x+6.45,w))*
       smoothstep(.0,4.59,p.y)*(1.-smoothstep(26.,31.,p.y));
    if(haircut.w==9.&&p.x<0.){
       float clear=(1.-smoothstep(4.,8.,abs(p.y-16.)))*smoothstep(-48.,-38.,p.x);
       return mix(old,flesh,clear*.76);
    }
    if(haircut.w==18.||haircut.w==23.||haircut.w==27.){
       float offset=haircut.w==18.?16.:18.;
       float arc=(1.-smoothstep(4.,9.,abs(p.y-offset)))*smoothstep(7.,18.,w);
       float density=arc*(1.-fringe(p));
       if(haircut.w==18.)density*=1.-smoothstep(20.,26.,p.y);
       return mix(old,mix(flesh,old,.099),density*.889);
    }
    if(pass<.0001)return old;
    // Continue the skin from just above and below the painted brows
    // across the seam, before placing individually groomed hairs.
    vec2 uv=previous+vec2(.5+p.x/176.,(65.-line)/202.);
    vec3 upper=textureLod(temples,(uv-vec2(.0,.0643))/vec2(8.,4.),1.579).rgb;
    vec3 lower=textureLod(temples,(uv+vec2(.0,.0618))/vec2(8.,4.),1.579).rgb;
    float k=smoothstep(43.,53.,w)*(1.-smoothstep(-9.,11.,p.y-line));
    vec3 level=mix(upper,lower,k);
    return mix(old,level,pass);
 }
 uniform float radiusScale,lipHeight;
 uniform highp sampler2D facialMotion;
 vec3 mouthLight=vec3(0.);
 float lipShade=0.,highlight=0.,finish=.712,lidRim=0.,specularCut=0.;
 // Read the scanned forehead edge just above the eyelid row. The
 // narrow, broken line of roots follows the parting as the head turns.
 void softenHairline(inout vec3 color,vec3 p){
    if(p.y<19.||p.y>94.||p.z< -68.||haircut.w==18.||haircut.w==15.)return;
    float a=atan(p.x,p.z+95.);
    if(haircut.w==24.||haircut.w==27.){
       float red=step(25.,haircut.w);
       vec2 q=vec2(a*(2.369+.411*red),(p.y-17.)/(46.5+7.*red));
       float d=length(q);
       if(p.y>22.&&d<1.48){
         vec3 lock=longWave(p);
         float density=smoothstep(.956,1.064,d+.033*(lock.r-.5))*(1.-smoothstep(1.204,1.487,d));
         float value=smoothstep(22.,33.,p.y)*(1.-smoothstep(76.,93.,p.y))*density;
         vec3 dark=mix(vec3(.145,.091,.065),vec3(.345,.102,.049),red);
         vec3 shade=greying(dark,vStyle.z*.583,.513)*(.564+.682*lock.r+.58*lock.g);
         color=mix(color,min(color,shade),value*.937);
       }
    }
    float x=192.+192.*a;
    if(x<3.||x>379.)return;
    ivec2 at=ivec2(int(x),textureSize(facialMotion,0).y-2);
    vec4 before=texelFetch(facialMotion,at,0);
    vec4 after=texelFetch(facialMotion,at+ivec2(1,0),0);
    vec4 hair=mix(before,after,fract(x));
    if(min(before.r,after.r)<.04||abs(before.r-after.r)>.086)return;
    if(haircut.w==3.&&x<81.)return;
    float base=hair.r*85.;
    float grad=clamp((after.r-before.r)*85.,-2.15,2.15);
    float y=(p.y-base)*inversesqrt(1.+.158*grad*grad);
    if(abs(y)>12.7)return;
    float u=100.*a;
    float side=clamp(u*.024,-1.,1.);
    float t=u-y*(.37*side+.321*haircut.z)-.419*sin(.332*u+.307*y);
    vec3 lock=textureLod(strandMap,vec2(t*.00973,(5.5+.026*y)/8.),.363).rgb;
    float variation=.241*cos(.643*t)+.597*sin(.087*t)+.31*cos(.233*t);
    y+=variation+3.77*(lock.r-.511)+1.28*lock.g;
    float fill=smoothstep(-4.11,1.023,y);
    float mask=(1.-smoothstep(4.814,12.26,abs(y-.413)))*fill;
    if(haircut.w==24.||haircut.w==27.)mask*=1.-.903*smoothstep(.19,.346,abs(a));
    vec3 root=pow(hair.gba,vec3(2.2))*(.472+.644*lock.r+.643*lock.g);
    float temple=smoothstep(25.,63.,abs(u));
    float gray=vStyle.z*(.393+.591*temple);
    root=greying(root,gray,.157+.471*lock.r)*.77;
    color*=1.-.271*(1.-smoothstep(.1,5.53,abs(y+1.41)));
    color=mix(color,root,mask*.971);
 }
 vec4 eyeBorder(){
    float x=clamp(vLocal.x*3.+192.,0.,382.);
    ivec2 at=ivec2(int(x),textureSize(facialMotion,0).y-1);
    vec4 a=texelFetch(facialMotion,at,0);
    vec4 b=texelFetch(facialMotion,at+ivec2(1,0),0);
    vec4 line=mix(a,b,fract(x));
    return vec4((line.rg*255.-128.)/12.,line.ba);
 }
 vec2 lidMotion(){
    float x=clamp(vLocal.x*3.+192.,0.,382.);
    ivec2 at=ivec2(int(x),textureSize(facialMotion,0).y-3);
    vec4 a=texelFetch(facialMotion,at,0),b=texelFetch(facialMotion,at+ivec2(1,0),0);
    if(a.r==.0||b.r==.0)return vec2(.0);
    vec4 move=(mix(a,b,fract(x))*255.-128.)/vec4(8.,8.,32.,32.);
    return move.xy*vEyelid.x+move.zw*vSmile*vec2(1.,1.-.53*vEyelid.x);
 }
 void eyeMargin(inout vec3 color){
    if(abs(vLocal.y)>14.||vLocal.z< -26.)return;
    vec4 line=eyeBorder();
    float open=1.-smoothstep(.51,.989,vEyelid.x);
    float u=vLocal.y-line.x,l=line.y-vLocal.y;
    float lower=line.z*(1.-smoothstep(.226,1.967,abs(l-.19)));
    float upper=line.z*(1.-smoothstep(.125,1.338,abs(u-.26)));
    float edge=line.z*(1.-smoothstep(.11,.742,abs(l-.217)));
    float pigment=smoothstep(18.,29.,abs(vLocal.x));
    // Painted eyeliner would otherwise stretch down the whole lid.
    // Fade it as the lid rolls forward and let the actual lashes cross.
    float fold=(1.-smoothstep(.15,5.6,abs(u-.68)))*smoothstep(.3,5.52,line.x-line.y);
    float closed=smoothstep(.074,.786,vEyelid.x);
    color=mix(color,flesh*vec3(.749,.578,.557),fold*closed*.626);
    upper*=1.-closed*.765;
    float shadow=clamp(lower*.172+upper*.426,0.,1.);
    color*=1.-vec3(.915,1.,.981)*shadow;
    color=mix(color,vec3(.268,.074,.058),edge*(.517-.209*pigment));
    highlight+=.021*edge*open;
    lidRim=lower*open;
    specularCut=max(.886*lower,.609*upper);
    finish=mix(finish,.723,specularCut);
 }
 void faceSurface(inout vec3 albedo,vec2 coord,vec3 toEye,vec3 outward){
    float part=floor((-.5-coord.x)*.5);
    vec2 uvFace=vec2(-coord.x-1.-part*2.,coord.y);
    vec2 eye=(uvFace-.5)*44.;
    float px=clamp(max(length(dFdx(eye)),length(dFdy(eye))),.031,14.);
    float visibility=clamp(vCavity,.0,1.);
    if(part<.5){
       vec3 base=texture2D(complexion,(tile+uvFace)/vec2(8.,2.)).rgb;
       vec3 skin=variation(uvFace,base*skinTint);
       vec2 p=vLocal.xy;
       float w=abs(p.x);
       vec2 oldUV=vec2(.5+p.x/176.,(65.-p.y)/202.);
       vec4 reference=texture2D(temples,(previous+oldUV)/vec2(8.,4.));
       vec3 original=preserveTemple(reference.rgb,p);
       float cover=clamp((reference.a-.4)/.6,0.,1.);
       vec3 scatter=mix(vec3(.451,.286,.241),vec3(1.),visibility);
       vec3 tone=skin*scatter;
       float density=strand(p);
       albedo=mix(original,tone,cover);
       if(cover<.947){
          float fall=max(smoothstep(39.,56.,w),smoothstep(16.,29.,p.y));
          if(haircut.w==9.||haircut.w==18.||haircut.w==27.)fall=max(fall,fringe(p));
          guestHair(albedo,original,(1.-cover)*fall,.547);
       }
       materialSkin(albedo,vLocal,lipHeight,smoothstep(.016,.748,cover),vSmile);
       float show=smoothstep(.02,.521,cover);
       if(haircut.w==9.||haircut.w==18.||haircut.w==23.||haircut.w==27.)show=max(show,1.-fringe(p));
       vec3 brow=greying(browColor,vStyle.z*.542,.283+density*.524);
       albedo=mix(albedo,brow,clamp(density,0.,.953)*show*(.886+.114*smoothstep(.396,1.87,skinPixel)));
       finish=mix(.769,skinFinish,cover);
       eyeMargin(albedo);
       if(abs(p.y-lipHeight)<15.&&w<29.){
          float side=smoothstep(7.,25.,w);
          float contact=abs(uvFace.x-.687);
          float lip=(1.-smoothstep(.0266-.014*side,.0422-.006*side,contact))
                   *(1.-smoothstep(19.3,26.,w));
          float rim=smoothstep(.659,.711,uvFace.x);
          float seal=1.-smoothstep(.018,.413,vEyelid.w);
          lipShade=lip*(.379+.461*seal)*(.327+.673*rim);
          specularCut=max(specularCut,min(1.,lip*1.26));
          albedo*=1.-vec3(.077,.178,.162)*lip;
       }
    }else if(part<1.5){
       vec2 local=eye/radiusScale;
       vec2 pos=local-vEyelid.yz;
       float shade=(.938-.431*smoothstep(-1.,4.83,local.y+vEyelid.x*5.))*(.958-.251*smoothstep(6.,12.,abs(local.x)));
       vec4 line=eyeBorder();
       vec2 border=line.xy+lidMotion();
       float lower=vLocal.y-border.y;
       float upper=border.x-vLocal.y;
       float rim=line.z*(1.-smoothstep(.0,.673,lower));
       float contact=line.z*(1.-smoothstep(.27,2.569,upper));
       shade*=(.392+.608*visibility)*(1.-contact*.217);
       float fleck=sin(dot(vStyle,vec3(13.7,9.341,5.83)));
       vec3 pigment=eyePigment*vec3(1.+.214*fleck,1.+.078*fleck,1.-.137*fleck);
       albedo=cornea(pos,pigment,px,shade*(1.-.274*vStyle.y),toEye,outward,highlight);
       albedo=mix(albedo,vec3(.144,.062,.042),.316*rim);
       float medial=(1.-smoothstep(.037,.582,line.w))*(1.-smoothstep(25.,29.,abs(vLocal.x)));
       float fold=1.-smoothstep(.047,.162,abs(line.w-.302+.029*lower));
       float canthus=medial*(.912-.296*fold);
       albedo=mix(albedo,vec3(.239,.063,.043)*(.657+.711*visibility),canthus);
       highlight+=meniscus(local,lower,upper,px,medial,albedo);
       highlight*=1.-.326*contact;
       specularCut=.61+.29*max(rim,contact);
       finish=.321;
    }else if(part<3.5){
       if(part<2.5)discard;
       float lower=step(.5,uvFace.y);
       float pigment=fract(2.*uvFace.y);
       float tip=uvFace.x*uvFace.x;
       float warm=.064+.151*lower+.134*tip+.103*pigment;
       albedo=mix(browColor*.515,vec3(.108,.041,.024),warm);
       albedo=mix(albedo,flesh*vec3(.541,.387,.358),(.173+.54*tip)*lower);
       albedo*=.74+.466*pigment+.271*tip;
       finish=.832;
       specularCut=.782;
    }else if(part<4.5){
       float open=smoothstep(.012,.524,vEyelid.w);
       if(uvFace.x<.46){
          float f=smoothstep(.207,.402,uvFace.x);
          float fold=1.-smoothstep(.0,.112,abs(uvFace.y-.5));
          float side=1.-smoothstep(1.7,14.41,abs(vLocal.x));
          float shade=(.157+.843*f)*(.22+.78*open)*(1.-.31*fold)*(.271+.729*side);
          albedo=vec3(.112,.0254,.0217)*shade;
          mouthLight=vec3(.043,.0077,.0061)*shade;
          finish=.587;
          specularCut=.837;
       }else{
          albedo=vec3(.019,.0028,.0034)*(.301+visibility);
          mouthLight=vec3(.0032,.00041,.00036)*open;
          specularCut=.966;
       }
    }else if(part<5.5){
       albedo=vec3(.135,.059,.051)*(.431+visibility);
    }else{
       // Smooth warm enamel, interproximal shadow and a little more
       // light at the thin edge. The lower row sits further in shade.
       float open=max(vSmile*.147,vEyelid.w);
       float exposed=smoothstep(.013,.259,open);
       float side=abs(uvFace.x*2.-1.);
       float seam=.314*smoothstep(.811,1.061,side);
       float tip=1.-smoothstep(.0,.127,uvFace.y);
       float a=part<6.5?.291:.123;
       a*=.097+.903*exposed;
       a*=1.-.851*smoothstep(1.97,18.76,abs(vLocal.x));
       a*=(1.-seam)*(1.-.574*smoothstep(.204,.743,uvFace.y));
       vec3 ivory=mix(vec3(.923,.769,.643),vec3(.828,.782,.711),tip*.712);
       albedo=ivory*a;
       mouthLight=ivory*(.169+.071*tip+.073*side)*a*exposed;
       specularCut=.941-.054*tip;
       finish=.68;
    }
 }
`

// Extent of the original brow textures at the temples.
const trim=[
 [55,17,2],[],[],[56,14,3],[60,13,3],[],[56,14,3],[],[],[],[54,17,4],[56,16,3],[59,16,4],[64,20,2],
 [55,12,2],[],[52,15,5],[52,15,1],[],[],[],[],[],[],[],[58,16,3],[56,17,2],[]
]
const conversation=`
   if(motion.w>.824){
      // Match the hand emphasis and the pause to the seated animation.
      float group=motion.x*5.127+seconds*(.703+.064*fract(motion.x*1.39));
      float rate=.84+.36*fract(motion.x*.2391);
      float reply=smoothstep(-.29,.52,-cos(group*rate+.7))*smoothstep(-.36,.66,sin(group*.457+motion.x));
      float syllable=gazeTime*(4.1+.874*randomEye(eyeSeed))+eyeSeed;
      float opening=.28+.253*cos(6.283*syllable+.6*sin(syllable*3.581));
      tone.y=reply*opening*(.679+.32*cos(syllable*2.5));
      tone.x+=reply*.172;
      float polarity=sin(syllable*2.71+.392*sin(3.98*syllable));
      float rounded=smoothstep(.072,.851,polarity);
      float wide=smoothstep(.21,.88,-polarity);
      float pressure=(1.-smoothstep(.035,.126,tone.y))*smoothstep(.491,.956,cos(syllable*1.31));
      accents=reply*vec3(.537*rounded*(1.-pressure),.546*wide*(1.-pressure),.612*pressure);
      tone.y*=1.-.936*accents.z;tone.x*=1.-.591*accents.z;
   }else if(typing>.5){
      float activity=motion.x*5.127+seconds*(.703+.064*fract(motion.x*1.39));
      vEyelid.z-=1.584*(1.-smoothstep(-.635,.369,sin(.749*activity)));
   }
`

// Three packed displacement vectors per vertex. Apply the result in
// bind space before walking, shifting weight or turning toward a screen.
export function gaze(s:T.WebGLProgramParametersWithUniforms,id:number,kind:string,override?:T.Vector3,mouthTest?:T.Vector2,shapeTest?:T.Vector3){
 const {iris}=portraits[id],spec=records[id]
 const {skin,strands,temples,deltas,start,seated}=faces[id]
 const sitting=kind==='audience'||kind==='dining'
 const seed=kind==='walking'?'settings.z':sitting?'motion.x':'dot(instanceMatrix[3].xz,vec2(1.524,.749))'
 // Use exactly the same profile as tools/eyebrows.mjs.
 const [index,baseline,strength,arch,depth,slant]=brows[id]
 const shape=new T.Vector4(baseline,strength,arch,depth)
 const match=new T.Color(portraits[id].eyes[0].skin).lerp(new T.Color(portraits[id].eyes[1].skin),.5)
 const female=[1,2,5,7,8,9,19,20,21,22,23,24,27].includes(id)
 const pigment=(rgb:number)=>new T.Vector3(...match.toArray()).divide(new T.Vector3(...new T.Color(rgb).toArray()))
 const noFringe=[0,3,4,6,10,11,12,13,14,16,17,25,26].includes(id)
 Object.assign(s.uniforms,{
   ...earUniforms(id),
   flesh:{value:match},
   olderTone:{value:pigment(female?0xdda495:0xeeb18a)},deeperTone:{value:pigment(female?0x6c3f2c:0x613c29)},
   haircut:{value:new T.Vector4(ash[id],Number(longCut.includes(id)),Math.sin(id+.293)*.447,id)},
   browClear:{value:noFringe?new T.Vector3().fromArray(trim[id]):new T.Vector3(-10,0,0)},
   frameOrigin:{value:new T.Vector3().fromArray(spec.pivot)},
   frameAxes:{value:new T.Matrix3().fromArray(spec.basis).transpose()},
   temples:{value:temples},previous:{value:new T.Vector2(id%8,Math.floor(id/8))},
   browSlant:{value:slant},
   browTile:{value:new T.Vector2(index%4,Math.floor(index/4))},browShape:{value:shape},
   complexion:{value:skin},strands:{value:strands},facialMotion:{value:deltas},faceIndex:{value:start},
   tile:{value:new T.Vector2(spec.tile%8,Math.floor(spec.tile/8))},
   skinTint:{value:new T.Vector3().fromArray(spec.tint)},browColor:{value:new T.Color(spec.brow)},
   resting:{value:[0,.062,.032,.048,.018,.067,0,.092,.081,.027,0,.018,.016,.037,.008,0,.029,.021,0,.087,.151,.096,.08,.022,.102,.012,0,.148][id]},
   eyePigment:{value:new T.Color(iris)},gazeTime:gazeClock,
   lipHeight:{value:-[71,65,64,72,69,62,69,67,65,65,69,71,71,70,72,68,68,69,72,67,68,66,63,66,66,71,71,66][id]},
   radiusScale:{value:.716+.342*spec.scale},incline:{value:seated},
   eyelidTest:{value:override},mouthTest:{value:mouthTest},shapeTest:{value:shapeTest??new T.Vector3()}
 })
 const animated=`
   #include <uv_vertex>
   vEyelid=vec4(0.);
   vLocal=frameAxes*(${sitting?'bindPoint':'position'}*1000.-frameOrigin);
   headNormal=normal;
   // Unmodified skull vertices use the free occlusion channel for
   // the smooth orientation of the visible outer ear.
   vCavity=uv.x<-.5?1.:sign(vLocal.x)*(frameAxes*${sitting?'(normal*incline)':'normal'}).x;
   vSmile=.0;
   headMotion=vec3(0.);
   bool browFibre=uv.x< -20.5&&uv.y<.5;
   if(uv.x<-.5&&(uv.x> -18.5||browFibre)){
      float eyeSeed=${override?'0.':seed};
      vEyelid.xyz=${override?'eyelidTest':'lids(eyeSeed)'};
      float beat=gazeTime*(.732+.387*randomEye(eyeSeed+.3))+eyeSeed;
      vec2 tone=${override?'mouthTest':'vec2(.697*smoothstep(.162,1.429,sin(beat)+.514*sin(beat*1.732)),.0)'};
      vec3 accents=${override?'shapeTest':'vec3(0.)'};
      ${sitting?conversation:''}
      ${kind==='standing'?`
        if(remarks.y>=0.){
           accents=vowels;
           tone=vec2(remarks.y*(1.-.591*accents.z),.531*remarks.x*(1.-.936*accents.z));
           vEyelid.y-=remarks.w*3.286;
           vEyelid.z+=remarks.z*6.433;
        }
        // Turn the eyes first. The CPU keeps their aim fixed in space
        // as the head catches up, independently of the rendering camera.
        vEyelid.yz=mix(vEyelid.yz,eyeTarget.xy,eyeTarget.z);
        tone.x=mix(tone.x,.264+.104*randomEye(eyeSeed+.429),eyeTarget.w*.527);
      `:''}
      ${override?'vEyelid.x=mix(resting,1.,vEyelid.x);':''}
      vEyelid.x+=.105*tone.x*(1.-vEyelid.x);
      vEyelid.w=tone.y;
      vSmile=tone.x;
      // Small asymmetry during a smile or an emphatic syllable. The
      // individual strands and the skin share the same local motion.
      float browLift=0.;
      if((uv.x> -2.5||browFibre)&&vLocal.y> -1.&&vLocal.y<36.){
         float bias=sin(3.117*beat+.531*eyeSeed);
         float raise=tone.x*(.876+.351*bias*sign(vLocal.x))+.872*tone.y;
         float d=abs(vLocal.x);
         float side=smoothstep(7.,19.,d)*(1.-smoothstep(37.,55.,d));
         browLift=raise*side*(1.-smoothstep(2.41,14.79,abs(vLocal.y-14.)));
      }
      if(browFibre){
         vec3 lift=vec3(0.,browLift,.0)*frameAxes;
         headMotion=${sitting?'incline*':''}lift*.001;
      }else{
      int j=gl_VertexID-faceIndex;
      ivec2 pixel=ivec2(3*(j%128),j/128);
      vec4 blink=texelFetch(facialMotion,pixel,0);
      vec4 grin=texelFetch(facialMotion,pixel+ivec2(1,0),0);
      vec4 openJaw=texelFetch(facialMotion,pixel+ivec2(2,0),0);
      vec3 smile=grin.xyz;
      vec3 speak=openJaw.xyz;
      // The last vector on each lash describes the mid-blink bend.
      float bend=uv.x< -6.5&&uv.x> -8.5?4.*vEyelid.x*(1.-vEyelid.x):tone.y;
      vec3 raw=(blink.xyz*255.-128.)*vEyelid.x+(smile*255.-128.)*tone.x+(speak*255.-128.)*bend;
      // The alpha pair links only the affected skin, oral surface and
      // whiskers. Upper teeth remain fixed and the lower set follows the jaw.
      int link=int(grin.a*255.+.5)+int(openJaw.a*255.+.5)*256;
      if(link>0&&dot(accents,accents)>.000012){
         ivec2 p=ivec2(3*(link%128),link/128);
         vec3 pursed=texelFetch(facialMotion,p,0).rgb*255.-128.;
         vec3 wide=texelFetch(facialMotion,p+ivec2(1,0),0).rgb*255.-128.;
         vec3 pressed=texelFetch(facialMotion,p+ivec2(2,0),0).rgb*255.-128.;
         raw+=(pursed*accents.x+wide*accents.y+pressed*accents.z)*(6./13.);
      }
      if(garment.a>.0&&(uv.x> -2.5||uv.x< -6.5&&uv.x> -8.5)){
        float dx=abs(vLocal.x)-34.;
        float y=vLocal.y;
        float eyelid=max(.0,1.-vEyelid.x);
        float side=smoothstep(8.,22.,abs(vLocal.x))*(1.-smoothstep(38.,55.,abs(vLocal.x)));
        float lid=side*smoothstep(-16.,-7.,y)*(1.-smoothstep(-2.,.0,y))*eyelid;
        if(uv.x< -6.5)lid=side*step(.5,uv.y)*eyelid;
        float cheek=exp(-.00281*dx*dx-.00294*(y+26.)*(y+26.))*smoothstep(-44.,-19.,vLocal.z);
        vec3 gesture=vec3(sign(vLocal.x)*1.026*cheek,2.318*cheek+.79*lid,1.542*cheek+.343*lid);
        gesture*=tone.x;
        gesture.y+=browLift;
        raw+=gesture*frameAxes*6.;
      }
      headMotion=${sitting?'incline*':''}raw/6000.;
      vec3 closed=(garment.xyz*255.-128.)/127.;
      if(garment.a>.0&&uv.x> -16.5)headNormal=normalize(mix(normal,${sitting?'incline*':''}closed,vEyelid.x));
      vCavity=blink.a;
      }
   }
   // Soften the original sculpted ridges of the front wave.
   if(uv.x>=0.&&vLocal.y>28.&&haircut.w!=15.&&haircut.w!=18.){
      bool wave=haircut.w==3.||haircut.w==4.||haircut.w==13.||haircut.w==14.;
      float blend=wave?.776:haircut.y>.5?.209:.389;
      vec3 slope=normalize(vec3(vLocal.x*1.54,(vLocal.y+4.)*.744,vLocal.z+91.))*frameAxes;
      float k=smoothstep(28.,56.,vLocal.y)*smoothstep(-65.,-3.,vLocal.z);
      headNormal=normalize(mix(headNormal,${sitting?'incline*':''}slope,k*blend));
   }
   // Round the transition into the original temple at the outer brow.
   if(uv.x> -2.5&&abs(vLocal.y-4.)<32.&&vLocal.z> -43.){
      float x=abs(vLocal.x);
      float blend=smoothstep(44.5,51.7,x)*(1.-smoothstep(57.5,71.,x))
            *(1.-smoothstep(10.,27.,abs(vLocal.y-4.)))
            *smoothstep(-43.,-16.,vLocal.z)*(1.-smoothstep(.0,12.,vLocal.z));
      if(haircut.w==21.){
         float u=smoothstep(33.,46.,x)*(1.-smoothstep(53.,62.,x))
           *(1.-smoothstep(9.,24.,abs(vLocal.y-12.)))*smoothstep(-19.,-7.,vLocal.z);
         blend=max(blend,1.044*u);
      }
      float tilt=clamp((x-21.5)*.019,0.,.873);
      vec3 target=vec3(sign(vLocal.x)*tilt,(vLocal.y-6.)*.0065,sqrt(1.-tilt*tilt));
      vec3 rest=(target*frameAxes);
      headNormal=normalize(mix(headNormal,${sitting?'incline*':''}rest,.919*blend));
   }
 `
 s.vertexShader=header+movement+`
   uniform highp sampler2D facialMotion;
   uniform highp int faceIndex;
   uniform vec3 eyelidTest;
   uniform vec2 mouthTest;
   uniform vec3 shapeTest;
   uniform vec3 frameOrigin;
   uniform mat3 incline,frameAxes;
   vec3 headMotion,headNormal;
 `+s.vertexShader.replace('#include <uv_vertex>',animated)
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n objectNormal=headNormal;')
   .replace('#include <begin_vertex>','vec3 transformed=position+headMotion;')
   .replace('joints*vec4(position,1.)','joints*vec4(position+headMotion,1.)')
   .replace('float up=typing','p+=headMotion;\n    float up=typing')
 if(kind==='standing')s.vertexShader='attribute vec4 eyeTarget;\n'+s.vertexShader
 s.fragmentShader=header+irisShader+grooming+surface+s.fragmentShader
    .replace('#include <map_fragment>',`
      skinPixel=clamp(max(length(dFdx(vLocal)),length(dFdy(vLocal))),.087,6.);
      if(vMapUv.x< -20.5){
        float tip=-21.-vMapUv.x;
        vec3 hair=pow(vAttire.rgb,vec3(2.2));
        diffuseColor.rgb=hair*(.791+.352*tip+.247*vMapUv.y);
        specularCut=.823-.117*tip;
        finish=.796;
      }else if(vMapUv.x< -18.5){
        vec2 flowUV=vec2(-19.-vMapUv.x,vMapUv.y);
        vec3 lock=texture2D(strandMap,flowUV,-1.47).rgb;
        float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
        float rim=1.-smoothstep(.122,.514,facing);
        if(lock.r<mix(.575,.377,rim))discard;
        vec3 pigment=pow(vAttire.rgb,vec3(2.2));
        diffuseColor.rgb=pigment*(.864+.463*lock.g)+lock.b*vec3(.04,.037,.034);
        diffuseColor.rgb+=vec3(.0078,.0068,.0059)*(1.-smoothstep(.007,.066,pigment.g));
        if(haircut.w==18.){
           vec3 f=curls(vLocal-vec3(0.,21.,-99.));
           diffuseColor.rgb=vec3(.031,.017,.0096)*(.628+1.03*f.r+.683*f.b)
                            +vec3(.073,.053,.039)*f.g;
        }
        if(haircut.w!=18.){
           vec3 strand=haircut.y>.5?longWave(vLocal):waves(vLocal,haircut.z);
           glossWeight=.92;
           glossSeed=strand.r+.517*strand.b+.281*(lock.g-.376);
           diffuseColor.rgb*=.987+.395*strand.r+.293*strand.g;
           if(haircut.w==3.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.044,.023),.605);
        }
        finish=.782;
        fiber=1.;
      }else if(vMapUv.x< -16.5){
        if(unshaven<.5)discard;
        diffuseColor.rgb=whisker(vec2(vMapUv.y,vAttire.r),-17.-vMapUv.x);
        fiber=1.;
        finish=.817;
      }else if(vMapUv.x<-.5){
        faceSurface(diffuseColor.rgb,vMapUv,vViewPosition,vNormal);
      }else{
        #include <map_fragment>
        if(abs(vLocal.y-16.)<16.&&vLocal.z> -34.){
           vec2 point=vLocal.xy;
           diffuseColor.rgb=preserveTemple(diffuseColor.rgb,point);
           if(haircut.w==9.||haircut.w==18.||haircut.w==23.||haircut.w==27.){
              float coverage=clamp(strand(point),.0,.953)*(1.-fringe(point));
              diffuseColor.rgb=mix(diffuseColor.rgb,browColor,coverage);
           }
        }
      }
    `)
    .replace('diffuseColor.rgb=mix(fabric,hair,strandMask);',
         '$&\n guestHair(diffuseColor.rgb,original,vAttire.b,roll);earMaterial(diffuseColor.rgb,vLocal);fiber*=1.-earCover;glossWeight*=1.-earCover;')
    .replace('#include <clearcoat_normal_fragment_begin>',earNormal+'\n$&')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n if(vMapUv.x<-.5)roughnessFactor=finish;else roughnessFactor=mix(roughnessFactor,.717,max(fiber,earCover));')
    .replace('#include <opaque_fragment>',`
       outgoingLight-=specularCut*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);
       outgoingLight*=1.-lidRim*.279;
       outgoingLight+=vec3(highlight)+mouthLight;
       outgoingLight*=1.-lipShade;
       outgoingLight-=.539*fiber*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);
       ${fiberLight}
       #include <opaque_fragment>
    `)
 textureSkin(s,id,'vLocal')
 facialHair(s,id,kind,true)
}
