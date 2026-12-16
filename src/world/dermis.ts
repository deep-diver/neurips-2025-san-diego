import * as T from 'three'
import {creases} from './creases'
import {loadReflections,reflectedLight} from './reflections'

// This tile is sampled in millimetres on the undistorted face. Filtering
// can then remove detail with distance without letting the grain drift
// when a jaw opens or a head moves across the screen.
let roots:T.Texture|undefined,relief:T.Texture|undefined,loaded:Promise<void>|undefined
export let eyebrowMap:T.Texture
export function useBrows(map:T.Texture){eyebrowMap=map}
export function skinDetail(){
 const loader=new T.TextureLoader()
 return loaded??=Promise.all([loader.loadAsync('./people/pores.webp'),loader.loadAsync('./people/roots.webp'),loadReflections()]).then(([map,hair])=>{
   hair.wrapS=T.RepeatWrapping
   hair.flipY=false;hair.anisotropy=4
   hair.needsUpdate=true;roots=hair
   map.wrapS=map.wrapT=T.RepeatWrapping
   map.flipY=false;map.anisotropy=4
   map.needsUpdate=true
   relief=map
 })
}

export const complexion=`
 uniform sampler2D fineSkin, strandMap;
 uniform vec4 groom;
 vec3 lockTexture(vec2 uv,float layer){
    vec2 q=vec2(uv.x, (layer+clamp(fract(uv.y),.002,.998))/8.);
    vec2 dp=uv/vec2(1.,8.);
    return textureGrad(strandMap,q,dFdx(dp),dFdy(dp)).rgb;
 }
 vec3 scalpLine(vec3 p){
    vec2 uv=vec2(.5+atan(p.x,p.z+95.)/3.6,(145.-p.y)/180.);
    vec3 line=texture2D(strandMap,vec2(uv.x,(clamp(uv.y,.002,.998)+groom.w)/8.)).rgb;
    return line*(1.-smoothstep(.482,.5,abs(uv.x-.5)));
 }
 vec3 curls(vec3 p){
    vec3 n=abs(normalize(p*vec3(1.55,.886,1.)));
    vec3 weights=n*n*n*n;
    weights/=dot(weights,vec3(1.));
    p*=.004516;
    return lockTexture(vec2(p.z,p.y*2.),4.)*weights.x
          +lockTexture(vec2(p.x,p.z*2.),4.)*weights.y
          +lockTexture(vec2(p.x,p.y*2.),4.)*weights.z;
 }
 float acrossHair=0.;
 vec3 waves(vec3 p, float sweep){
    // Centre the longitudinal coordinate at the crown. The temples
    // grow back along the ears and the forelock brushes to one side.
    float side=smoothstep(21.,93.,abs(p.x));
    float rise=smoothstep(34.,107.,p.y);
    float u=atan(p.x,p.z+95.)*86.;
    float bend=mix(.0,.46,side)*p.y*sign(p.x);
    float x=mix(u-bend+sweep*p.y,p.x*1.274+sweep*85.,rise);
    float y=mix(p.y,139.-p.z,rise*.48);
    x+=1.42*sin(.074*y+.038*x)+.953*cos(.104*y+.064*x);
    acrossHair=x;
    return lockTexture(vec2(x*.00726,y*.01195),5.);
 }
 vec3 hairSheen(vec3 base,vec3 pigment,vec3 f,float gain){
    float light=.718+.382*f.r+.275*f.b+1.52*f.g;
    vec3 shine=(vec3(.052,.039,.028)+.193*pigment)*f.g;
    return mix(base,base*light+shine,gain);
 }
 uniform vec4 complexionTraits;
 uniform vec2 skinSurface;
 vec2 microSlope=vec2(0.);
 float skinFinish=.63;
 float facialSkin=0.;
 float sunFlush=0.;
 vec2 dermisUv(vec3 p){
    // Expand the sides gently around the temples and scale the brow
    // and nose bridge continuously in their own reference frame.
    return vec2(p.x*(1.+.000048*p.x*p.x),p.y-.216*p.z);
 }
 void materialSkin(inout vec3 albedo,vec3 point,float lipsY,float amount,float smile){
    float d=abs(point.x);
    vec2 local=dermisUv(point);
    vec4 grain=texture2D(fineSkin,local*.00915527344+complexionTraits.xy);
    vec2 nosePoint=vec2(point.x*.0732,(point.y+33.)*.0427);
    float nose=exp(-dot(nosePoint,nosePoint));
    float glabella=exp(-.00274*point.x*point.x-.00104*(point.y-19.)*(point.y-19.));
    vec2 cheekPoint=(vec2(d,point.y)-vec2(39.,-26.))/vec2(22.,21.4);
    float cheek=exp(-dot(cheekPoint,cheekPoint));
    float eye=length((vec2(d,point.y)-vec2(31.4,0.))/vec2(16.1,8.32));
    float orbit=1.-smoothstep(.763,1.881,eye);
    float h=point.y-lipsY;
    float mouth=1.-smoothstep(.725,1.034,length(vec2(d/26.87,h/8.46)));
    float relief=(.776+.614*nose+.263*cheek-.523*orbit-.377*mouth)*skinSurface.x;
    float oil=clamp(nose+.711*glabella+.713*mouth+.235*orbit,0.,1.);
    float marks=max(.0,.749-grain.a)*1.48;
    float freckle=marks*complexionTraits.z*(.166+.835*cheek+.691*nose);
    float smallColor=grain.b-.504;
    float flesh=clamp(1.-.944*mouth-.717*orbit,0.,1.);
    float flush=.479*nose+(.411+.512*smile)*cheek;
    vec3 detail=1.+vec3(.218,.339,.375)*smallColor;
    detail-=vec3(.579,.685,.708)*freckle*flesh;
    detail*=vec3(1.)+flush*skinSurface.y*vec3(.057,-.101,-.092);
    detail*=vec3(1.)-vec3(.064,.133,.104)*orbit;
    // Beard shadow follows both cheek arcs and clears the lip rims.
    float side=smoothstep(26.,51.,d);
    float beard=smoothstep(41.,79.,-point.y+side*17.);
    float upper=(1.-smoothstep(6.,13.,abs(h-12.4)))*(1.-smoothstep(14.3,30.,d));
    beard=max(upper,beard)*complexionTraits.w*(1.-mouth);
    detail*=vec3(1.)-vec3(.329,.277,.234)*beard*(.978-1.78*smallColor+1.418*marks);
    albedo*=mix(vec3(1.),max(detail,vec3(.188)),amount);
    microSlope=(grain.rg-.502)*.458*relief*amount;
    facialSkin=amount;
    sunFlush=amount*(.42+.42*cheek+.28*nose);
    skinFinish=clamp(.632-.157*oil+.143*smallColor+.055*beard,.378,.809);
 }
 void skinNormal(inout vec3 N,vec3 view,vec3 bind){
    // Express the tangent gradient in camera space. This stays valid
    // on mirrored islands and where the photographic UV has a seam.
    vec3 dx=-1000.*dFdx(view),dy=-1000.*dFdy(view);
    vec2 uv=dermisUv(bind);
    vec2 slope=vec2(dot(microSlope,dFdx(uv)),dot(microSlope,dFdy(uv)));
    if(facialSkin>.001){
       vec3 a=cross(dy,N),b=cross(N,dx);
       float area=dot(dx,a);
       vec3 gradient=sign(area)*(slope.x*a+slope.y*b);
       N=normalize(N-gradient/max(.00073,abs(area)));
    }
 }
`

const stubble=[.067,0,0,.356,1,0,.093,0,0,0,.076,.314,.381,.123,.228,.092,.29,.207,.631,
 0,0,0,0,0,0,.367,.146,0,.261,0,0,.427]
const freckles=[.18,.42,.32,.677,.21,.386,1.16,.731,.211,.184,.394,.23,.594,1.07,.383,.512,.19,.31,.22,.281,
 .728,.67,.381,.271,.863,.283,.237,1.442,.327,1.047,.614,.428]
// Integrate the cosine over a small distribution of nearby normals.
// Red light travels further under the skin than blue light. Normalize
// the extra energy around the terminator and leave GGX unchanged.
const skinLighting=T.ShaderChunk.lights_physical_pars_fragment.replace(
 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
   vec3 diffuseIrradiance=irradiance;
   if(facialSkin>.001){
      float facing=dot(geometryNormal,directLight.direction);
      vec3 span=vec3(.495,.317,.215);
      vec3 ramp=clamp(facing+span,vec3(.0),2.*span);
      vec3 wrap=max(vec3(.0),vec3(facing)-span)+ramp*ramp/(4.*span);
      vec3 skin=wrap/(1.+span*span/3.);
      diffuseIrradiance=directLight.color*mix(vec3(dotNL),skin,facialSkin);
   }
   reflectedLight.directDiffuse+=diffuseIrradiance*BRDF_Lambert(material.diffuseColor);
 `)
export function textureSkin(s:T.WebGLProgramParametersWithUniforms,id:number,bind:string){
 const a=(((id+1)*.3827)%1),b=(((id+2)*.74467)%1)
 s.uniforms.fineSkin={value:relief}
 s.uniforms.strandMap={value:roots}
 const c=new T.Color([0x211a16,0x754533,0xaea598,0x231814][id-28]??0x2e1e17)
 s.uniforms.groom={value:new T.Vector4(c.r,c.g,c.b,id-28)}
 s.uniforms.complexionTraits={value:new T.Vector4(a,b,freckles[id],stubble[id])}
 s.uniforms.skinSurface={value:new T.Vector2(1.287+.434*b,.826+.51*a)}
 s.fragmentShader=complexion+creases+s.fragmentShader
    .replace('#include <lights_physical_pars_fragment>',skinLighting)
    .replace('#include <clearcoat_normal_fragment_begin>',`
       skinNormal(normal,vViewPosition,${bind});
       #include <clearcoat_normal_fragment_begin>
    `)
    .replace('#include <opaque_fragment>',`
       // A small warm contribution along the grazing edge of skin.
       if(facialSkin>.001){
          float facing=max(.0,dot(normal,normalize(vViewPosition)));
          float rim=pow(clamp(1.-facing,0.,1.),2.4);
          outgoingLight+=sunFlush*rim*vec3(.182,.067,.043)*reflectedLight.indirectDiffuse;
          // Broad reflection from the surrounding walls and ceiling.
          // The oilier bridge of the nose has a tighter reflection.
          vec3 bounce=lightField(vViewPosition,normal,2.313+skinFinish*2.71);
          float fresnel=.0217+.068*rim;
          outgoingLight+=facialSkin*(1.-skinFinish*.42)*fresnel*min(bounce,vec3(.824));
       }
       #include <opaque_fragment>
    `)
 reflectedLight(s)
}
