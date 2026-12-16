import * as T from 'three'
import {type Builder} from './build'
import {seaLevel} from '../seafront'
import {daylightUniforms} from './sky'

// tools/ranges.py projects the basin into the two horizontal survey
// axes. Retain positions in that frame even well beyond the camera far
// plane, so the shore and the headlands move correctly during a crossing.
export function readBasin(bytes:ArrayBuffer){
 const src=new DataView(bytes)
 const n=src.getUint32(0,true),m=src.getUint32(4,true)
 const na=src.getUint32(8,true),nr=src.getUint32(12,true)
 const inner=src.getFloat32(16,true),outer=src.getFloat32(20,true)
 if(!n||n>65535||!m||!na||!nr||inner<=0||outer<=inner||24+16*n+6*m!==bytes.byteLength)throw Error('Invalid relief')
 const pos=new Float32Array(n*3),land=new Uint8Array(n*4),slope=new Uint8Array(n*3)
 const rows=new Uint8Array(bytes,24,16*n)
 for(let j=0;j<n;j++){
   const k=j*16
   const az=src.getUint16(k+24,true)*(2*Math.PI/na)
   const r=inner*(outer/inner)**(src.getUint16(k+26,true)/nr)
   const h=src.getUint16(k+28,true)*.04-480
   pos[j*3]=r*Math.sin(az)*.604
   pos[j*3+1]=seaLevel+h*.617
   pos[j*3+2]=-139-r*Math.cos(az)*.617
   for(let i=0;i<4;i++)land[j*4+i]=rows[k+8+i]
   for(let i=0;i<3;i++)slope[j*3+i]=rows[k+12+i]
 }
 return {pos,land,slope,faces:new Uint16Array(bytes,24+16*n,m*3)}
}
let prepared:Promise<void>|undefined
let relief:T.BufferGeometry
export function prepareRanges(){
 return prepared??=fetch('./marina/ranges.bin').then(r=>{
    if(!r.ok)throw Error('Cannot load the bay relief')
    return r.arrayBuffer()
 }).then(data=>{
    const {pos,land,slope,faces}=readBasin(data)
    relief=new T.BufferGeometry()
    relief.setAttribute('position',new T.BufferAttribute(pos,3))
    relief.setAttribute('coverage',new T.BufferAttribute(land,4,true))
    relief.setAttribute('slope',new T.BufferAttribute(slope,3,true))
    relief.setIndex(new T.BufferAttribute(faces,1))
 })
}

// The ambient light reflected by dry hills, housing, open water and tree
// canopies is different. At night restrict the lights to the urban fraction.
export function ranges(k:Builder){
 const sky=daylightUniforms(k.b)
 const m=new T.ShaderMaterial({
  uniforms:{skyMap:sky.skyMap,turn:sky.turn,sun:sky.sun,late:sky.late,night:sky.night},
  vertexShader:`
   attribute vec4 coverage;
   attribute vec3 slope;
   varying vec4 cover;
   varying vec3 incline,basin;
   void main(){
     cover=coverage;
     incline=slope;
     basin=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     // Preserve angular size and the reflection camera's oblique clip
     // plane. Only compress the depth of samples beyond the local area.
     float w=gl_Position.w;
     if(w>1560.){
       float q=(w-1560.)/(w+1790.);
       gl_Position.z=min(gl_Position.z,w*(.9999814+.0000178*q));
     }
   }`,
  fragmentShader:`
   uniform sampler2D skyMap;
   uniform vec3 sun;
   uniform float turn,late,night;
   varying vec4 cover;
   varying vec3 incline,basin;
   float hash(vec2 p){
     vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
   }
   void main(){
     vec3 delta=basin-cameraPosition;
     float dist=length(delta);
     vec3 ray=delta/dist;
     float ocean=smoothstep(.39,.886,cover.z);
     float trees=cover.y,city=cover.x;
     float hit=max(0.,dot(sun,ray));
     vec3 n=normalize(vec3(incline.x-.5,.636,incline.y-.5));
     float lit=max(0.,dot(n,sun));
     vec3 earth=mix(vec3(.198,.163,.128),vec3(.057,.093,.048),min(1.,trees*1.844));
     float cell=hash(floor(basin.xz*.179));
     float block=hash(floor(basin.xz*.042));
     vec3 urban=vec3(.276,.259,.239)*(.48+.613*block+.52*cell);
     vec3 land=mix(earth,urban,smoothstep(.083,.721,city));
     float occlusion=.491+.599*incline.z;
     vec3 rgb=land*occlusion*(vec3(.408,.455,.554)*(1.-.417*late)+
                  lit*mix(vec3(1.235,1.169,1.093),vec3(1.314,.576,.267),late));
     rgb=mix(rgb,mix(vec3(.151,.283,.36),vec3(.378,.244,.175),late),ocean);
     float skyU=atan(ray.x,-ray.z)*.15915494+turn;
     vec3 hdr=(exp2(textureLod(skyMap,vec2(skyU,.009),3.46).rgb*7.96875)-1.)/24.;
     vec3 sky=mix(hdr*vec3(.78,.99,1.35),hdr*vec3(1.12,.752,.682),late);
     sky=mix(sky,mix(vec3(.49,.68,.87),vec3(1.55,.685,.384),late),.23);
     vec3 haze=mix(vec3(.285,.421,.601),vec3(.895,.48,.349),late);
     haze=mix(haze,sky,.389+.261*smoothstep(6300.,35000.,dist));
     float low=smoothstep(0.,310.,basin.y+15.);
     float fog=1.-exp(-dist*(.000122+.000022*late)*(1.-.412*low));
     rgb=mix(rgb,haze,fog*.916);
     rgb+=mix(vec3(1.,.95,.74),vec3(1.,.425,.161),late)*
          (.036*pow(hit,8.)+.148*pow(hit,93.)+.554*pow(hit,478.))*(.23+fog);
     if(night>0.){
        float dark=smoothstep(.61,.991,night);
        float west=pow(max(0.,dot(ray,vec3(.483,.079,-.872))),5.);
        float inland=pow(max(0.,ray.z*.997-ray.x*.054),3.);
        vec3 nightSky=mix(hdr*vec3(.192,.281,.584)+vec3(.102,.067,.056)+vec3(.38,.119,.047)*west,
             hdr*vec3(.017,.028,.076)+mix(vec3(.014,.015,.022),vec3(.163,.102,.074),inland),dark);
        vec3 mountain=land*vec3(.133,.152,.246)*(.454+.532*lit)*occlusion;
        mountain=mix(mountain,vec3(.022,.033,.073),ocean);
        rgb=mix(mountain*(1.-.883*dark),nightSky,fog*.906);
        float signal=hash(floor(basin.xz*.107));
        float streets=smoothstep(.076,.55,city)*(1.-ocean);
        float warmth=hash(floor(basin.xz*.318));
        float houses=pow(signal,26.)+.781*pow(cell,37.);
        vec3 lights=mix(vec3(.461,.713,1.),vec3(1.,.412,.121),warmth);
        rgb+=lights*streets*night*(.053+houses*1.56)*exp(-dist*.000122);
     }
     gl_FragColor=vec4(rgb,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 })
 const mesh=k.object(new T.Mesh(relief,m))
 mesh.name='San Diego basin'
 mesh.frustumCulled=false
 mesh.renderOrder=981
}
