import * as T from 'three'
import {textureSkin,eyebrowMap} from './dermis'

const {smoothstep}=T.MathUtils
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const rand=(seed:number)=>{
 const f=Math.sin(seed*73.3451+1.6112)*27834.294
 return f-Math.floor(f)
}

// The intervals are in real seconds, independent of an arm gesture, the
// length of a walk cycle, or a slide change. Pause briefly between phrases.
export function expressionAt(t:number,seed:number,speaking:boolean,out:T.Vector4,shapes?:T.Vector3){
 const base=seed%593
 const shift=t*(.822+.352*rand(base+1.89))+seed*47.17
 const cycle=Math.floor(shift/4.12),elapsed=shift-cycle*4.12
 const start=.54+rand(base+cycle*.83)*2.09
 const blink=(d:number)=>smoothstep(d,0,.077)*(1-smoothstep(d,.093,.218))
 const a=elapsed-start
 const closed=Math.max(blink(a),rand(base+cycle*1.51)<.187?.953*blink(a-.306):0)
 const beat=t*(.851+.331*rand(base+4.56))+seed*37.365
 const smile=smoothstep(Math.sin(beat*.845)+.54*Math.sin(beat*1.776+.104),.097,1.49)
 if(!speaking){
    shapes?.setScalar(0)
    return out.set(closed,0,.798*smile,0)
 }
 const speakingTime=beat*(4.3+.284*Math.sin(base*12.4))+.173*Math.sin(beat*5.43)
 const group=Math.floor(speakingTime),u=speakingTime-group
 const hold=smoothstep(Math.sin(beat*1.81)+.735*Math.sin(beat*3.18-1.5),-1.37,-.44)
 const syllable=(j:number)=>.278+.692*rand(base+j*2.289)
 const opening=mix(syllable(group),syllable(group+1),smoothstep(u,.42,.85))
 const round=mix(rand(base+group),rand(base+group+1),smoothstep(u,.24,.82))
 const emphasis=.534+.466*Math.cos(6.283185*(u-.379))
 const vowel=opening*(.073+.927*emphasis)*hold
 const purse=smoothstep(round,.411,.884)*hold
 if(shapes){
    // Start rounding just before a vowel. Lips spread and close on
    // separate beats, and relax completely during a listening pause.
    // Interpolate independently of the instantaneous jaw height. Using
    // the jaw as a switch produced a snap twice during each fast syllable.
    const shape=smoothstep(u,.016,.835)
    const a=rand(base+group),b=rand(base+group+1)
    const rounded=mix(smoothstep(a,.449,.933),smoothstep(b,.449,.933),shape)
    const spread=1.-mix(smoothstep(a,.014,.428),smoothstep(b,.014,.428),shape)
    const closure=(j:number)=>smoothstep(rand(base+j*.714+1.37),.34,.79)
    const release=mix(closure(group),closure(group+1),smoothstep(u,.119,.652))
    const contact=.5+.5*Math.cos(6.283185*(u-.886))
    const press=release*contact
    const level=.781*hold*(1.-.926*press)
    shapes.set(level*rounded,level*spread,.962*press*hold)
 }
 return out.set(closed,vowel,.66*smile+.14*hold,purse)
}

export function eyeLine(t:number,seed:number,looking=0){
 const q=t*(.51+rand(seed+.295)*.401)+seed*53.14
 const j=Math.floor(q)
 const glance=mix(rand(seed+j-1),rand(seed+j),smoothstep(q-j,.02,.104))
 return Math.max(-2.32,Math.min(2.32,(glance-.5)*2.873+.183*Math.sin(t*4.172+seed)+looking*1.64))
}

// Landmarks measured on the four undistorted facial meshes. The upper
// and lower rows trace the two eyelid margins, from tear duct to temple.
// Units are millimetres in the original glTF skeleton's bind frame.
const landmarks=[
 {cx:31.92,cy:1655.59,z:145.59,iris:0x644739,brow:[35,13,.0069,4.24],hair:0x3b2a20,edge:20.91,step:1.5,
  low:[-1.44,-2.82,-3.15,-3.35,-3.4,-3.44,-3.46,-3.51,-3.49,-3.49,-3.41,-3.31,-3,-2.41,-1.39,.23],
  high:[-1.44,.23,1.48,2.36,2.88,3.22,3.44,3.65,3.71,3.75,3.63,3.44,3.09,2.58,1.94,.76],
  lip:[1580,1580.6,1580.2,1579.72,1579.27],mouthZ:156,width:24.36},
 {cx:31.11,cy:1552.42,z:132.65,iris:0x596365,brow:[36,18.27,.01636,3.17],hair:0x67382b,edge:19.5,step:1.5,
  low:[-1.63,-3,-3.49,-3.78,-4.07,-4.33,-4.42,-4.5,-4.55,-4.46,-4.37,-4.31,-3.98,-3.64,-3.03,-2.1,-1.,.81],
  high:[-1.46,.914,2.39,3.24,3.91,4.42,4.68,4.87,5.05,5.06,4.99,4.89,4.65,4.27,3.78,3.18,2.28,1.55],
  lip:[1486.2,1486.55,1486.37,1485.46,1484.07],mouthZ:148,width:22.73},
 {cx:30.02,cy:1558.29,z:148.26,iris:0x646962,brow:[34,19.12,.0171,3.58],hair:0x817264,edge:18,step:1.5,
  low:[-.68,-2.16,-2.8,-3.1,-3.42,-3.62,-3.78,-3.9,-4.01,-4.06,-4,-3.87,-3.63,-3.21,-2.73,-1.78,-.45],
  high:[-.65,.46,2.05,2.81,3.34,3.77,4.03,4.24,4.31,4.27,4.09,3.85,3.48,3.16,2.81,2.31,1.27],
  lip:[1496.34,1496.65,1496.32,1495.28,1494.78],mouthZ:162,width:22.83},
 {cx:33.0,cy:1701.41,z:154.32,iris:0x55392d,brow:[36,13.14,.0059,5.04],hair:0x281814,edge:21,step:1.5,
  low:[-1.28,-2.41,-3.14,-3.49,-3.66,-3.81,-4.02,-4.12,-4.19,-4.22,-4.23,-4.07,-3.91,-3.65,-3.1,-2.43,-1.52,.27],
  high:[-1.16,1.01,2.17,2.78,3.29,3.68,3.96,4.19,4.31,4.32,4.27,4.1,3.73,3.31,2.81,2.11,1.11,.28],
  lip:[1629.21,1629.1,1628.96,1628,1627.42],mouthZ:172,width:24.56}
]
export function rigMouth(id:number){
 const a=landmarks[id]
 return {height:a.lip[0],front:a.mouthZ,width:a.width}
}
function along(list:number[],t:number){
 t=Math.min(list.length-1,Math.max(0,t))
 const i=Math.min(list.length-2,Math.floor(t))
 return mix(list[i],list[i+1],t-i)
}
export function facialWeights(geometry:T.BufferGeometry,id:number){
 const {position,swatch,uv}=geometry.attributes
 const r=landmarks[id],data=new Int8Array(position.count*4)
 for(let i=0;i<position.count;i++){
   const y=position.getY(i)*1000,z=position.getZ(i)*1000,x=Math.abs(position.getX(i))*1000
   if(x>78||y<r.lip[0]-69||z<64)continue
   const body=Math.round(swatch.getW(i)*255)===2
   const lashes=uv.getX(i)>.625&&uv.getX(i)<.75&&uv.getY(i)>.5&&uv.getY(i)<.75
   const brow=uv.getX(i)>.5&&uv.getX(i)<.625&&uv.getY(i)>.75
   if(!body&&!lashes&&!brow)continue
   const offset=(x-r.edge)/r.step
   const hi=along(r.high,offset),lo=along(r.low,offset)
   const dy=y-r.cy,dx=Math.abs(x-r.cx)
   if(Math.abs(dy)<26&&dx<24&&z>r.z-24){
     const up=dy>(hi+lo)*.5
     const dist=up?dy-hi:lo-dy
     const side=smoothstep(offset,-1.3,1)*(1-smoothstep(offset,r.low.length-2,r.low.length+.7))
     const room=hi-lo+.517
     const flex=side*(1-smoothstep(dist,.1,up?8.52:7.1))
     const close=lashes?side:body?flex:0
     const drop=-close*room*(up?.837:-.183)
     // Roll the upper lid over the cornea, rather than letting it
     // penetrate the eyeball at the centre of the blink.
     data[4*i]=Math.round(drop*11.4)
     data[4*i+1]=Math.round(close*(up?.91:.44)*39)
     data[4*i+3]=Math.round(-112*(brow?1:smoothstep(dy,6,10)*(1-smoothstep(dy,13,24)))*(1-smoothstep(dx,17,25)))
   }
   if(!body)continue
   const corner=x/r.width
   const h=y-along(r.lip,4*corner)
   if(h>28||z<71||x>64)continue
   const jaw=(1-smoothstep(h,-6,1))*(1-smoothstep(x,29,62))*smoothstep(z,78,131)
   const chin=jaw*smoothstep(h,-62,-23)
   // The two lip rims touch at rest and can overlap in height. Their
   // UV islands identify the upper and lower surfaces unambiguously.
   const u=(uv.getX(i)*2048-1)/1022,v=(uv.getY(i)*1024-1)/1022
   const parted=smoothstep(u,.9063,.9122)
   const low=smoothstep(-h,-.51,.91)
   const rim=(1-smoothstep(Math.abs(v-.517),.019,.028))*(1-smoothstep(Math.abs(h),3.6,7.3))
   const lower=mix(low,parted,rim)
   const inner=lower*(1-smoothstep(corner,.322,1.081))
   const lift=smoothstep(z,r.mouthZ-24,r.mouthZ-12)
   const edge=Math.exp(-(((corner-.827)/.588)**2+(h/10.43)**2))*lift
   const weight=mix(.754*chin,inner,Math.min(1,lift*(1-smoothstep(-h,5,20))))
   data[4*i+2]=Math.round(127*weight)
   data[4*i+3]=Math.round(126*edge)
 }
 geometry.setAttribute('face',new T.BufferAttribute(data,4,true))
}

// One iris shader is shared by the articulated rigs and the scanned guests.
// Filter the pupil and the limbal ring in screen space. A catchlight that
// covers less than a pixel loses intensity instead of blinking on and off.
export const irisShader=`
// Tear film pools at the inside corner. The broken line along the lower
// margin follows the animated lid and disappears behind the upper one.
float meniscus(vec2 eye,float bottom,float top,float px,float medial,inout vec3 color){
 float fine=1.-smoothstep(.445,1.93,px);
 float open=smoothstep(.011,.981+px*.3,top);
 float edge=abs(bottom-.21-.069*sin(eye.x*.692));
 float wet=(1.-smoothstep(.031,.228+.361*px,edge))*fine;
 float ribbon=smoothstep(-.827,.828,sin(.753*eye.x+.217*eye.y)+.56*cos(.347*eye.x));
 float film=wet*(.01+.081*ribbon*ribbon+.029*medial);
 float corner=medial*(1.-smoothstep(-.4,2.437,bottom));
 color=mix(color,vec3(.309,.104,.092),.59*corner*open);
 return open*(film+.038*medial*medial);
}
vec3 cornea(vec2 eye,vec3 tint,float filterWidth,float shadow,vec3 toEye,vec3 outward,out float glint){
 // Apparent depth of the iris below the curved transparent surface.
 // A local tangent frame accounts for the angle at which the visitor
 // sees the eye. Footprint filtering keeps it stable in the distance.
 vec3 sx=-dFdx(toEye),sy=-dFdy(toEye);
 vec2 du=dFdx(eye),dv=dFdy(eye);
 float orient=sign(du.x*dv.y-dv.x*du.y);
 vec3 aX=sx*dv.y-sy*du.y;
 vec3 aY=sy*du.x-sx*dv.x;
 // Different triangles have different geometric slopes. Project both
 // tangents onto the smooth corneal normal before computing refraction.
 vec3 surface=normalize(outward);
 aX-=dot(surface,aX)*surface;
 aY-=dot(surface,aY)*surface;
 vec3 sight=normalize(toEye);
 vec2 slope=orient*vec2(dot(aX,sight),dot(aY,sight))/max(vec2(length(aX),length(aY)),vec2(.000001));
 vec2 apex=eye;
 eye-=slope*(1.-smoothstep(.353,2.62,filterWidth))*(1.-smoothstep(4.34,8.53,length(eye)))*1.168;
 float r=length(eye);
 float a=atan(eye.y,eye.x+.00001);
 float aa=clamp(filterWidth*.48,.273,2.24);
 float clearIris=1.-smoothstep(5.641-aa,5.641+aa,r);
 float radius=pupilRadius+.111*sin(dot(tint,vec3(49.2,111.6,89.7)));
 float pupil=1.-smoothstep(radius-aa,radius+aa,r);
 float limbus=1.-smoothstep(4.531-aa,5.204+aa,r);
 // The iris texture compresses outwards with dilation. Preserve the outer
 // ring, and avoid a sliding pupil edge over the radial fibres.
 float rho=2.307+(r-radius)*3.334/(5.641-radius);
 float strands=sin(a*69.+rho*.731)*cos(a*41.+rho*.52)+.58*cos(a*101.-rho*.913);
 float band=sin(17.*a+.65*sin(a*6.)+.142*rho)*cos(8.*a+rho*.688);
 float collarette=1.-smoothstep(3.057-aa,3.561+aa,rho-.288*band);
 vec3 color=mix(tint,vec3(.159,.077,.027),collarette*.399);
 float low=smoothstep(.82,4.31,-eye.y+eye.x*.326);
 vec3 iris=color*(1.204+.317*strands*(1.-smoothstep(.162,.643,aa))+.229*band-.081*eye.y);
 iris+=low*vec3(.072,.047,.019)*(.789+.327*band);
 iris=mix(.331*tint,iris,limbus);
 iris=mix(iris,vec3(.0036,.0044,.0052),pupil);
 // Veins appear only in the outer corners. The lid casts a soft
 // shadow over the top of the sclera above a thinner wet rim.
 float edge=smoothstep(5.,12.4,abs(eye.x));
 float vein=abs(eye.y+.579*sin(eye.x*1.358+a*2.47)-.397*sin(eye.x*3.136+.28));
 vec3 sclera=mix(vec3(.416,.414,.401),vec3(.249,.139,.124),edge);
 sclera-=vec3(0.,.044,.037)*edge*(1.-smoothstep(.0,.117+aa,vein))*(1.-smoothstep(.36,1.51,aa));
 vec3 body=mix(sclera,iris,clearIris)*shadow;
 float sky=smoothstep(-.527,2.,eye.y+.8*sin(a*2.))*(1.-smoothstep(3.384,6.3,r));
 body+=vec3(.029,.031,.043)*sky*shadow;
 float light=length((apex-vec2(-1.624,1.37)-slope*2.915)*vec2(.799,1.13));
 float rim=length(apex-vec2(2.965,.811)-slope*2.743);
 glint=(1.-smoothstep(.173,.723+aa*.655,light))*1.338+.231*(1.-smoothstep(.0,.441+.458*aa,rim));
 glint*=min(1.,.934/aa)*(.189+.681*shadow)*smoothstep(.06,.46,shadow);
 float lod=clamp(log2(max(.125,filterWidth)*6.42),.0,3.87);
 vec3 reflected=lightField(toEye,outward,lod);
 float wet=(.034+.055*clearIris)*smoothstep(.0,.617,shadow);
 body+=wet*min(reflected,vec3(1.746))*(.126+.874*smoothstep(.093,.976,reflected.g));
 return body;
}
`
const header=`
 uniform vec4 landmarks;
 uniform vec2 lips;
 uniform float repose;
 varying vec4 vPortrait;
 varying vec3 vActing;
 varying vec4 vSpeech;
 varying float vPurse;
 varying vec3 vScalpNormal,vStage;
`
export const faceMotion=`
 vec3 shape=position;
 float closed=mix(repose+.064*expression.z,1.,expression.x);
 float vowel=expression.y;
 float smile=expression.z;
 float roundLip=expression.w;
 float brow=max(-face.w,0.);
 float cheek=max(face.w,0.);
 // Keep the upper arch fixed and rotate the lower one with the chin.
 if(swatch.w*255.>8.5&&swatch.w*255.<10.5){
    float lowerJaw=1.-step(9.5,swatch.w*255.);
    shape.y-=.00356+lowerJaw*.00874*vowel;
    shape.z+=.00147-.00215*lowerJaw*vowel;
 }
 // Individual lashes travel with the lid. The fibre rolls down as
 // the eyelid closes, while its base stays fixed to the margin.
 if(swatch.a*255.>11.5&&swatch.a*255.<13.5)shape.y-=uv.y*.008*closed;
 shape.y+=face.x*.01114*closed;
 shape.z+=face.y*.00326*closed*(1.+.6*(1.-closed));
 shape.y+=brow*(.00196*(smile+.75*vowel)-.00178*closed);
 float seal=.00158*(1.-smoothstep(.0,.273,vowel));
 shape.y+=cheek*(.00434*smile-.00082*roundLip)+face.z*(seal-.00874*vowel);
 shape.x+=sign(position.x)*cheek*(.0026*smile-.00322*roundLip);
 shape.z+=cheek*(.00267*roundLip-.0011*smile)-face.z*.00184*vowel;
 vSpeech=speech;
 vPurse=roundLip;
 float sectionId=swatch.a*255.;
 if(sectionId>14.5){
    float front=smoothstep(.146,.973,uv.y);
    float tip=speech.z;
    shape.y+=.00346*tip*front-.00488*vowel*(.72+.23*front);
    shape.z+=front*(.01065*tip-.00107*vowel);
 }else if(abs(sectionId-2.)<.5){
    vec3 p=position*1000.;
    float h=p.y-landmarks.w;
    float w=abs(p.x)/lips.y;
    float outer=smoothstep(lips.x-19.,lips.x-6.,p.z);
    float vermilion=outer*(1.-smoothstep(.657,1.247,length(vec2(w,h/12.95))));
    float inner=vermilion*(1.-smoothstep(3.443,9.65,abs(h)));
    float low=smoothstep(.19,.831,face.z);
    // Contact between the lip rims for M/B/P, and between the lower lip
    // and the upper teeth for F/V. Rounded vowels shorten the lip arc.
    float roll=speech.y*low;
    float sealMotion=speech.x*(low-.36);
    shape.y+=inner*(.00174*sealMotion-.00046*roll+.00055*speech.z*low);
    float pull=outer*(1.-smoothstep(.684,1.81,w))*(1.-smoothstep(4.,17.3,abs(h)));
    float lipGap=roundLip*inner*(1.-smoothstep(.24,.76,w))*(.00048+.00133*vowel);
    shape.y+=lipGap*(1.-2.*low);
    shape.x-=p.x*.000226*pull*roundLip;
    shape.z+=vermilion*(.00109*speech.x-.00322*roll+.00448*roundLip-.00107*speech.w);
    shape.x+=vermilion*p.x*.001*(.126*speech.w-.173*roundLip);
    shape.y+=.000673*cheek*speech.w;
 }
 vPortrait=vec4(1000.*position,reaction.w);
 vActing=vec3(vowel,closed,smile);
 vec3 radial=(1000.*position-vec3(0.,landmarks.y+18.,landmarks.z-105.))*vec3(1.51,.911,1.);
 vec3 dome=glance((rigPose*vec4(position,1.)).xyz)*mat3(rigPose)*radial;
 vScalpNormal=normalMatrix*mat3(instanceMatrix)*dome;
 vStage=vec3(normalize(instanceMatrix[2].xz),max(.0,-settings.z));
`
// Three stage fixtures in the room's local frame. Their direction
// is constant across the audience view and the live close-up camera.
// Each beam falls off down the body and stops at the standing mark.
const lecternLight=`
 if(vStage.z>.01){
    vec3 front=vec3(vStage.x,.0,vStage.y);
    vec3 right=vec3(vStage.y,.0,-vStage.x);
    vec3 up=vec3(.0,1.,.0);
    // At the board, the nearest aisle fixture lights the face from
    // above and the paper returns light on the presenter's left.
    bool board=vStage.z>2.5;
    vec3 key=mat3(viewMatrix)*(board?front*.573+up*.665-right*.48:front*.768+up*.453-right*.453);
    vec3 fill=mat3(viewMatrix)*(board?front*.381+up*.085+right*.92:front*.826+up*.123+right*.549);
    vec3 back=mat3(viewMatrix)*(-front*.488+up*.63+right*.601);
    float h=smoothstep(327.,1413.,p.y);
    float beam=board?.79:.679+.293*smoothstep(1.,2.,vStage.z);
    float wrap=.131+.146*facialSkin;
    float broad=max(.0,(dot(normal,key)+wrap)/(1.+wrap));
    float bounce=max(.0,(dot(normal,fill)+wrap)/(1.+wrap));
    float rim=max(.0,dot(normal,back));
    vec3 eye=normalize(vViewPosition);
    vec3 halfAngle=normalize(eye+key);
    float spec=pow(max(.0,dot(normal,halfAngle)),26.);
    float coverage=1.-oralShade;
    float lacquer=facialSkin*(1.-skinFinish);
    vec3 lit=vec3(1.,.936,.852)*broad*.513+vec3(.853,.917,1.)*bounce*.169;
    lit+=vec3(.711,.797,1.)*rim*.741;
    if(board)lit=vec3(1.,.934,.845)*broad*.57+vec3(.878,.94,1.)*bounce*.346+vec3(.922,.917,1.)*rim*.48;
    vec3 sheen=vec3(.96,.915,.869)*spec*.047*lacquer;
    sheen+=vec3(.86,.91,1.)*pow(1.-max(.0,dot(eye,normal)),3.)*rim*.035;
    // Roll off the strongest highlights before display tone mapping.
    // Maintain contrast with the surrounding face at the lip corners.
    float energy=dot(outgoingLight,vec3(.332,.549,.119));
    float balance=1.05/(1.+4.84*max(.0,energy));
    float amber=clamp((1.-skinFinish)*(.3+.7*facialSkin),.0,1.);
    if(board){
       balance=1.378/(1.+7.347*max(.0,energy));
       // The close camera is below the overhead lights. Preserve the
       // modelling across the nose and cheeks even on a bright sheet.
       outgoingLight*=1.-(.126+.074*facialSkin)*h*(1.-.731*rim);
       vec3 bounced=normalize(eye+fill);
       sheen+=vec3(.893,.937,1.)*pow(max(.0,dot(normal,bounced)),26.)*.047*amber;
       sheen+=vec3(.984,.955,.923)*pow(max(.0,dot(normal,halfAngle)),11.)*.026*amber;
    }
    if(abs(vGuestColor.a-8.)<.5){balance*=.074;sheen*=.17;}
    float trim=1.-.431*max(oralShade,(1.-smoothstep(.683,1.276,d/lips.y))*(1.-smoothstep(1.813,5.781,abs(p.y-landmarks.w))));
    outgoingLight+=coverage*beam*(.088+.912*h)*(diffuseColor.rgb*lit*balance*trim+sheen);
 }
`

const lidEdges=`
  uniform vec2 edgePairs[18];
  uniform vec3 tearDuct;
  vec2 lidEdges(float d){
    float t=clamp((d-tearDuct.x)*tearDuct.y,0.,tearDuct.z-.0001);
    int i=int(t);
    return mix(edgePairs[i],edgePairs[i+1],fract(t));
  }
`
const faceShading=`
 float glint=0.,oralShade=0.;
 vec3 p=vPortrait.xyz;
 float px=clamp(max(length(dFdx(p)),length(dFdy(p))),.055,17.);
 float eyeShade=0.;
 vec2 eyeCoord=vec2(p.x-sign(p.x)*landmarks.x,p.y-landmarks.y);
 float d=abs(p.x);
 if(vGuestColor.a>14.5){
   float front=smoothstep(.397,1.,vMapUv.y);
   float split=1.-smoothstep(.0,.074,abs(vMapUv.x-.5));
   float reach=vSpeech.z;
   float heat=(.054+.168*reach)*front*(1.-.189*split);
   oralShade=.986-.341*reach*front;
   diffuseColor=vec4(heat*vec3(1.,.199,.172)+vec3(.014,.003,.004),1.);
 }else if(vGuestColor.a>11.5){
   bool brow=vGuestColor.a>13.5;
   bool upper=vGuestColor.a<12.5;
   float t=vMapUv.x;
   float pigment=pow(max(.0,vGuestColor.r),.47);
   vec3 lash=mix(hairColor,vec3(.032,.018,.017),.442);
   vec3 fibre=brow?hairColor:lash;
   float energy=(.53+.631*pigment)*(upper?1.:brow?1.131:1.79);
   float softness=smoothstep(.035,.95,t);
   vec3 sheen=vec3(.014,.011,.009)*(.213+.787*pigment)*softness;
   diffuseColor=vec4(fibre*energy+sheen,1.);
 }else if(vGuestColor.a>10.5){
   vec3 local=p-vec3(0.,landmarks.y,landmarks.z);
   vec3 lock=texture2D(strandMap,vMapUv,-1.37).rgb;
   float pigment=.867+lock.g*.383;
   float facing=abs(dot(normalize(vScalpNormal),normalize(vViewPosition)));
   float rim=1.-smoothstep(.16,.489,facing);
   float confidence=lock.r*mix(.904,1.574,rim);
   vec3 base=vGuestColor.rgb*pigment+lock.b*vec3(.038,.031,.025);
   if(groom.w>2.5){
      vec3 radial=local-vec3(0.,18.,-105.);
      vec3 f=curls(radial);
      float depth=smoothstep(93.,149.,length(radial*vec3(1.266,1.015,1.)));
      vec3 clump=(groom.rgb*(.54+1.01*f.r+.921*f.b)+vec3(.061,.051,.042)*f.g)*(.386+.661*depth);
      base=mix(base,clump,.897);
   }else{
      float t=smoothstep(52.,118.,local.y);
      base*=groom.w<.5?1.-.271*t:1.;
      if(groom.w==1.)base*=1.25;
   }
   diffuseColor=vec4(base,min(1.,confidence));
 }else if(vGuestColor.a>8.5){
   float upper=step(9.5,vGuestColor.a);
   float open=smoothstep(.028,.624,vActing.x);
   float light=mix(.026,.42,upper)*(.198+.816*open+.274*vSpeech.y)*(1.-.759*vPurse);
   float soft=1.-smoothstep(-.853,3.815,p.y-landmarks.w-3.56);
   light*=.61+.394*soft;
   float occlusion=smoothstep(.07,.493,vActing.x);
   oralShade=.957-.213*occlusion;
   light*=1.-.851*smoothstep(5.,19.63,abs(p.x));
   diffuseColor=vec4(vec3(1.,.904,.789)*light,1.);
 }else if(vGuestColor.a>7.5){
   vec2 aim=vec2(vPortrait.w-sign(p.x)*.296,.171+.183*vPortrait.w+.211*vActing.z);
   vec2 edges=lidEdges(d);
   float total=max(.0,edges.x-edges.y+.517);
   float top=edges.x-.837*vActing.y*total-eyeCoord.y;
   float bottom=eyeCoord.y-edges.y-.183*vActing.y*total;
   float margin=1.-smoothstep(.154,2.637+px*.25,top);
   float inner=1.-smoothstep(.091,2.835,d-tearDuct.x);
   float upper=.938-.364*smoothstep(-1.13,4.581,eyeCoord.y+vActing.y*5.);
   float shade=upper*(.967-.345*smoothstep(5.,12.6,abs(eyeCoord.x)))*(1.-.34*margin);
   shade*=.947-.232*smoothstep(2.4,3.,groom.w);
   float rim=1.-smoothstep(.09,.652+.22*px,bottom);
   diffuseColor.rgb=cornea(eyeCoord-aim,irisColor,px,shade,vViewPosition,vNormal,glint);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.216,.062,.051),min(.81,.654*inner+.305*rim));
   glint+=meniscus(eyeCoord,bottom,top,px,inner,diffuseColor.rgb);
 }else if(abs(vGuestColor.a-2.)<.5 && p.y>landmarks.w-50. && p.z>1.){
   vec2 socket=eyeCoord/vec2(21.5,13.6);
   eyeShade=exp(-1.29*dot(socket,socket));
   vec2 cheekbone=(vec2(d,eyeCoord.y)-vec2(38.,-33.))/vec2(20.,23.);
   float blush=exp(-dot(cheekbone,cheekbone));
   diffuseColor.rgb*=1.-blush*vec3(.011,.121,.097)-eyeShade*vec3(.132,.237,.192);
   if(abs(eyeCoord.y)<14.6&&d>14.&&d<52.&&p.z>landmarks.z-18.){
      vec2 edges=lidEdges(d);
      float full=smoothstep(.72,7.3,edges.x-edges.y);
      float open=1.-smoothstep(.083,.812,vActing.y);
      float u=eyeCoord.y-edges.x;
      float l=edges.y-eyeCoord.y;
      float crease=1.-smoothstep(.063,.836+px*.251,abs(u-2.914-.486*full-.054*eyeCoord.x*sign(p.x)));
      float lower=1.-smoothstep(.073,.661+px*.233,abs(l-.118));
      float contact=1.-smoothstep(.094,1.375,abs(u-.156));
      float fine=full*open*(1.-smoothstep(.673,2.323,px));
      diffuseColor.rgb*=1.-fine*(.147*crease+.241*contact+.116*lower);
      glint+=.017*lower*fine;
   }
   float h=p.y-landmarks.w;
   float u=d/lips.y;
   float recess=lips.x-7.12*u*u-p.z;
   float mouth=(1.-smoothstep(3.,11.,abs(h)))*(1.-smoothstep(.77,1.09,u));
   float shade=smoothstep(-.7,2.94,recess)*mouth;
   shade=max(shade,smoothstep(7.,15.,recess)*(1.-smoothstep(18.,31.,abs(h)))*(1.-smoothstep(1.,1.21,u)));
   oralShade=max(shade,smoothstep(-4.3,.02,recess)*mouth);
   oralShade=smoothstep(.0,.719,oralShade);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.0087,.0091),shade);
   diffuseColor.rgb*=1.-mouth*vec3(.015,.109,.095);
   if(vMapUv.y>.854&&vMapUv.x>.363&&vMapUv.x<.471&&abs(h)<44.){
     float tongue=smoothstep(-12.,-2.,-h)*(1.-smoothstep(1.,11.,h));
     oralShade=1.;
     float center=1.-smoothstep(1.,21.,d);
     float reflected=center*smoothstep(.12,.874,vActing.x);
     diffuseColor.rgb=vec3(.012,.0019,.0021)+vec3(.048,.006,.0079)*(tongue*.241+reflected);
   }
   vec3 bindSkin=p-vec3(0.,landmarks.y,landmarks.z);
   float side=smoothstep(31.,73.,p.z)*(1.-smoothstep(68.,85.,d));
   materialSkin(diffuseColor.rgb,bindSkin,landmarks.w-landmarks.y,side,vActing.z);
   float maturity=groom.w==2.?.721:groom.w==3.?.467:.28;
   expressionFolds(diffuseColor.rgb,bindSkin,landmarks.w-landmarks.y,maturity,vActing.z,side,px);
   if(abs(eyeCoord.y)<33.&&d>7.&&p.z>landmarks.z-36.){
      float x=(d-9.7)/44.1;
      float y=browLine.y-eyeCoord.y+(x-.5)*browAxis.w;
      float v=browAxis.z+y*browLine.z;
      float width=1.-smoothstep(25.,33.,abs(y*browLine.z));
      vec2 coords=vec2(clamp(x,.0,1.),clamp(v/256.,.0,1.));
      float strands=texture2D(browFibre,(browAxis.xy+coords)*.25).r;
      float transition=smoothstep(.004,.126,x)*(1.-smoothstep(.814,.985,x));
      float density=pow(strands,.712)*width*transition*browLine.w;
      diffuseColor.rgb=mix(diffuseColor.rgb,hairColor,clamp(density,0.,.954));
   }
   if(bindSkin.y> -36.){
      vec3 line=scalpLine(bindSkin);
      float center=1.-smoothstep(72.,82.,abs(bindSkin.x))*(1.-smoothstep(-78.,-44.,bindSkin.z));
      float fade=center*smoothstep(-27.,-13.,bindSkin.y);
      float alpha=groom.w==1.?.728:groom.w<.5?.929:1.168;
      float cover=clamp(line.r*alpha+.211*line.b,.0,.978)*fade;
      diffuseColor.rgb=mix(diffuseColor.rgb,groom.rgb*(.78+.369*line.g),cover);
   }
 }else if(abs(vGuestColor.a-4.)<.5){
   vec3 local=p-vec3(0.,landmarks.y,landmarks.z);
   vec3 line=scalpLine(local);
   if(groom.w>2.5){
      vec3 radial=local-vec3(0.,18.,-105.);
      vec3 f=curls(radial);
      float layer=length(radial*vec3(1.266,1.015,1.));
      float depth=smoothstep(93.,149.,layer);
      vec3 light=groom.rgb*(.54+1.01*f.r+.921*f.b)+vec3(.061,.051,.042)*f.g;
      diffuseColor.rgb=light*(.386+.661*depth);
      float under=1.-smoothstep(109.,131.,layer);
      float edge=smoothstep(.41,.83,f.r+.179*f.b);
      diffuseColor.a=max(diffuseColor.a,under*(.58+.41*edge));
   }else{
      vec3 f=waves(local,groom.w<.5?.417:groom.w<1.5?.07:-.194);
      float front=smoothstep(-155.,-16.,local.z);
      float k=groom.w==1.?.145+.152*front:.327+.124*front;
      diffuseColor.rgb=hairSheen(diffuseColor.rgb,groom.rgb,f,k);
      if(groom.w<.5){
         float t=smoothstep(82.,115.,local.y);
         diffuseColor.rgb=mix(diffuseColor.rgb,groom.rgb*(.466+f.r+f.b*.38),.488*t);
      }
      if(groom.w==2.)diffuseColor.rgb=mix(diffuseColor.rgb*.741,groom.rgb*(.337+.36*f.r+.171*f.g),.26);
      float blend=1.-smoothstep(.27,.98,line.b);
      diffuseColor.rgb=mix(diffuseColor.rgb,groom.rgb,blend*.118);
   }
 }else if(vGuestColor.a<.5&&vMapUv.x>.5&&vMapUv.x<.75&&vMapUv.y>.5&&p.y>landmarks.y-14.){
    if(vMapUv.x<.625&&vMapUv.y>.75){
       diffuseColor.a=0.;
    }else if(vMapUv.x>.625&&vMapUv.y<.75){
       float upper=smoothstep(-2.26,1.18,eyeCoord.y);
       diffuseColor.rgb=mix(hairColor,vec3(.078,.031,.021),.28);
       diffuseColor.rgb+=vec3(.053,.029,.022)*(1.-upper);
       diffuseColor.a*=.614+.165*upper;
    }
 }
`
// Also read by the offline fibre generator. Coordinates refer to the
// 256-pixel brow tiles and the bind-pose eye frame in millimetres.
export const browLines={
 line:[[0,13.97,3.921,1.351],[0,16.751,3.558,1.267],[0,17.24,3.854,1.357],[0,13.6,5.275,1.193]],
 axis:[[3,1,126,.538],[1,0,101,-1.52],[0,0,108,-.23],[0,2,108,.57]]
}
export function portraitShading(s:T.WebGLProgramParametersWithUniforms,id:number){
 const p=landmarks[id]
 s.uniforms.edgePairs={value:Array.from({length:18},(_,i)=>new T.Vector2(p.high[i]??0,p.low[i]??0))}
 s.uniforms.tearDuct={value:new T.Vector3(p.edge,1/p.step,p.low.length-1)}
 s.uniforms.irisColor={value:new T.Color(p.iris)}
 s.uniforms.landmarks={value:new T.Vector4(p.cx,p.cy,p.z,p.lip[0])}
 s.uniforms.browFibre={value:eyebrowMap}
 s.uniforms.repose={value:[.059,.146,.085,.137][id]}
 s.uniforms.browLine={value:new T.Vector4().fromArray(browLines.line[id])}
 s.uniforms.browAxis={value:new T.Vector4().fromArray(browLines.axis[id])}
 s.uniforms.hairColor={value:new T.Color(p.hair)}
 s.uniforms.lips={value:new T.Vector2(p.mouthZ,p.width)}
 s.vertexShader=header+'attribute vec4 face,expression,speech;\n'+s.vertexShader
   .replace('vec3 transformed=(rigPose*vec4(position,1.)).xyz;',faceMotion+'vec3 transformed=(rigPose*vec4(shape,1.)).xyz;')
 s.fragmentShader=header+'uniform vec3 irisColor,hairColor;uniform vec4 browLine,browAxis;uniform sampler2D browFibre;\n'+irisShader+lidEdges+s.fragmentShader
   .replace('diffuseColor.rgb*=tint;','diffuseColor.rgb*=tint;\n'+faceShading)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vec3(glint);')
   .replace('#include <opaque_fragment>',`
     // The edge of the lower lip faces into a shadowed mouth.
     // Suppress the grazing reflection of the room in this recess.
     ${lecternLight}
     // The fibre highlights are already baked into the strand map.
     if(abs(vGuestColor.a-4.)<.5||(vGuestColor.a>10.5&&vGuestColor.a<14.5)){
        outgoingLight-=.684*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);
     }
     // The corneal reflection is computed on the curved surface above.
     if(abs(vGuestColor.a-8.)<.5)outgoingLight-=.888*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);
     outgoingLight-=oralShade*.9996*(reflectedLight.directSpecular+reflectedLight.indirectSpecular);
     #include <opaque_fragment>
   `)
   .replace('if(vGuestColor.a>7.5)roughnessFactor=.183;',`
     if(vGuestColor.a>10.5)roughnessFactor=.786;
     else if(vGuestColor.a>8.5)roughnessFactor=.71;
     else if(vGuestColor.a>7.5)roughnessFactor=.27;
     else if(abs(vGuestColor.a-2.)<.5)roughnessFactor=mix(.673,skinFinish,facialSkin);
     else if(abs(vGuestColor.a-4.)<.5)roughnessFactor=groom.w>2.5?.816:groom.w<.5?.875:.782;
   `)
   .replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     if(vGuestColor.a>10.5){
        normal=normalize(vNormal);
     }else if(abs(vGuestColor.a-4.)<.5){
        float weight=groom.w>2.5?.987:groom.w==1.?.44:mix(.346,.873,smoothstep(74.,109.,p.y-landmarks.y));
        normal=normalize(mix(normal,normalize(vScalpNormal),weight));
     }
   `)
 textureSkin(s,id+28,'vPortrait.xyz-vec3(0.,landmarks.y,landmarks.z)')
}
