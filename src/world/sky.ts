import * as T from 'three'
import {C,PI,textureLoader,type Building} from './build'
import {frameAt,lunarGLSL,skyLights} from './evening'

export const daylightNames=['auto','clear','cloud','late','sunset','dusk','night'] as const
export type Daylight=(typeof daylightNames)[number]
export const isDaylight=(s:string):s is Daylight=>daylightNames.some(id=>id===s)
type Sky=Exclude<Daylight,'auto'>
// Captured sun positions in our log-encoded, equirectangular half-domes.
// Keep the apparent altitude, light direction and specular path in sync.
const profiles:Record<Sky,{azimuth:number;alt:number;u:number;stretch:number;color:number;fog:number;energy:number;ambient:number}>={
 cloud:{azimuth:-.97,alt:.836,u:.59497,stretch:1.44,color:0xffebd5,fog:0xadc4d9,energy:3.35,ambient:1.55},
 clear:{azimuth:-.72,alt:.7501,u:.60034,stretch:1.34,color:0xffe6c9,fog:0xb4cadd,energy:3.78,ambient:1.52},
 late:{azimuth:.054,alt:.2255,u:.63721,stretch:1.01,color:0xffd1a2,fog:0xd5bed1,energy:3.91,ambient:1.36},
 sunset:{azimuth:.24,alt:.1058,u:.59985,stretch:.99,color:0xffab68,fog:0xe4b199,energy:3.58,ambient:1.17},
 dusk:{azimuth:.476,alt:.187,u:.60376,stretch:1.38,color:0xa2bdec,fog:0x6179a3,energy:.674,ambient:.627},
 night:{azimuth:.668,alt:.381,u:.60376,stretch:1.212,color:0xacc6ff,fog:0x334058,energy:.312,ambient:.269}
}
const sequence:Sky[]=['cloud','late','clear','sunset','cloud','sunset']
const textures=new Map<Sky,T.Texture>()
function getMap(id:Sky){
 if(id==='night')id='dusk'
 if(!textures.has(id)){
  const map=textureLoader.load('./materials/sky-'+id+'.webp')
  map.wrapS=T.RepeatWrapping;map.generateMipmaps=true
  textures.set(id,map)
 }
 return textures.get(id)!
}

// Pass a reference to the active sky, including its exposure and rotation,
// so low-roughness architectural glass can reflect the same cloud field.
const probes=new WeakMap<Building,Record<string,T.IUniform>>()
export const daylightUniforms=(b:Building)=>probes.get(b)!

export function makeDome(b:Building){
 const lights=skyLights(b)
 const sky=new T.ShaderMaterial({
   depthWrite:false,depthTest:true,side:T.BackSide,
   uniforms:{...lights.probe,skyMap:{value:getMap('cloud')},turn:{value:0},stretch:{value:1},sun:{value:b.sunVector},late:{value:0}},
   vertexShader:`
   varying vec3 ray;
   void main(){
     ray=position;
     vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
     gl_Position=p.xyww;
   }`,
   fragmentShader:`
   uniform sampler2D skyMap;
   ${lunarGLSL}
   uniform float turn,stretch,late,night,cloudTime;
   uniform vec3 sun;
   varying vec3 ray;
   void main(){
     vec3 dir=normalize(ray);
     // A slow drift aloft tapers to zero near the sun and the skyline.
     float cover=smoothstep(.012,.53,dir.y)*(1.-smoothstep(.878,.996,dot(dir,sun)));
     vec2 drift=vec2(.061*sin(cloudTime*.00293),.042*sin(cloudTime*.00569))*.944*cover;
     vec3 skyRay=normalize(dir+vec3(drift.x,0.,drift.y));
     float yaw=atan(skyRay.x,-skyRay.z);
     float elev=asin(clamp(skyRay.y,-1.,1.));
     vec2 coord=vec2(yaw*.15915494+turn,max(.001, .63661977*(elev+(stretch-1.)*elev*(1.-smoothstep(.63,1.54,elev)))));
     // At the branch cut of atan(), adjacent pixels can be nearly one
     // revolution apart. Use the local angular derivative for mip choice.
     vec2 dx=dFdx(coord),dy=dFdy(coord);
     dx.x-=round(dx.x);dy.x-=round(dy.x);
     vec3 hdr=(exp2(textureGrad(skyMap,coord,dx,dy).rgb*7.96875)-1.)/24.;
     float horizon=1.-smoothstep(-.03,.34,elev);
     vec3 rgb=mix(hdr*vec3(.78,.99,1.35),hdr*vec3(1.12,.752,.682),late);
     rgb=mix(rgb,mix(vec3(.49,.68,.87),vec3(1.55,.685,.384),late),.23*horizon);
     float hit=max(dot(dir,sun),.0);
     vec3 glow=mix(vec3(1.,.97,.86),vec3(1.,.54,.2),late);
     rgb+=glow*(.086*pow(hit,14.)+.67*pow(hit,185.)+5.74*pow(hit,3800.)+46.*smoothstep(.999958,.999987,hit));
     if(night>.0){
       float dark=smoothstep(.61,.991,night);
       float west=pow(max(.0,dot(dir,vec3(.483,.079,-.872))),5.);
       vec3 marine=hdr*vec3(.192,.281,.584);
       float low=1.-smoothstep(.0,.42,elev);
       marine+=vec3(.102,.067,.056)*low*low+vec3(.38,.119,.047)*west*low*low*low;
       marine+=vec3(.017,.038,.094)*smoothstep(.04,.43,elev);
       vec3 midnight=hdr*vec3(.017,.028,.076)+vec3(.0013,.0024,.006);
       // More sky glow above the city than over the open Pacific.
       float city=pow(max(0.,dir.z*.997-dir.x*.054),3.);
       midnight+=mix(vec3(.014,.015,.022),vec3(.163,.102,.074),city)*pow(low,3.);
       rgb=mix(marine,midnight,dark)+moonlight(dir,night);
     }
     gl_FragColor=vec4(rgb,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`})
 probes.set(b,sky.uniforms)
 const dome=new T.Mesh(new T.SphereGeometry(1,32,16),sky)
 dome.frustumCulled=false;dome.renderOrder=980
 b.scene.add(dome)
 let active:string|undefined
 const switchSky=(mode:Daylight,session:number)=>{
   const id:Sky=b.reception?'night':mode==='auto'||!Object.hasOwn(profiles,mode)?sequence[session-1]||'cloud':mode
   const epoch=id==='night'||id==='dusk'?frameAt(id==='night',session,b.reception):undefined
   const f=profiles[id]
   if((epoch??id)!==active){
    active=epoch??id
    const evening=lights.time(epoch)
    const u=sky.uniforms,h=f.alt/f.stretch
    u.skyMap.value=getMap(id);u.turn.value=f.u-f.azimuth/(PI*2);u.stretch.value=f.stretch
    b.night=u.night.value=id==='night'?1:id==='dusk'?.616:0
    b.dusk=u.late.value=id==='late'?.52:id==='sunset'||evening?1:0
    if(evening){
       u.turn.value=f.u-(evening.sun[0]-220)/360
       b.sunVector.copy(u.lunarAxis.value)
       // Keep a soft blue fill even before moonrise. The visible lunar
       // disc always follows the stored apparent direction.
       b.sunVector.y=Math.max(.258,b.sunVector.y);b.sunVector.normalize()
    }else b.sunVector.set(Math.sin(f.azimuth)*Math.cos(h),Math.sin(h),-Math.cos(f.azimuth)*Math.cos(h))
    if(b.floor==='upper'&&b.scene.fog)b.scene.fog.color.copy(C(f.fog))
   }
   return f
 }
 return switchSky
}
