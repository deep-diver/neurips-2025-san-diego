import * as T from 'three'
import {applyAppearance} from './appearance'
import profiles from '../../content/beards.json'
import records from '../../content/faces.json'

export type Whiskers={points:DataView;count:number;index:Uint16Array}
export function sections(bytes:ArrayBuffer){
 const list=new Map<number,Whiskers>()
 const data=new DataView(bytes)
 let p=0
 for(const {id} of profiles){
    const count=data.getUint32(p,true),n=data.getUint32(p+4,true)
    const points=new DataView(bytes,p+8,20*count)
    const index=new Uint16Array(bytes,p+8+count*20,n)
    list.set(id,{count,points,index})
    p+=8+count*20+n*2
 }
 if(p!==bytes.byteLength)throw Error('Stale facial hair mesh')
 return list
}
let loaded:ReturnType<typeof load>|undefined
let texture:T.Texture
async function load(){
 const [map,bytes]=await Promise.all([new T.TextureLoader().loadAsync('./people/beards.webp'),
   fetch('./people/beards.bin').then(r=>r.arrayBuffer())])
 map.flipY=false;map.anisotropy=4
 texture=map
 return sections(bytes)
}
export const beards=()=>loaded??=load()

const common=`
 uniform vec3 whiskerColor;
 varying float unshaven;
 vec3 whisker(vec2 tone,float position){
    vec3 color=mix(whiskerColor,vec3(.264,.234,.216),tone.g*.858);
    return color*(.531+1.016*tone.r)*(.866+.486*position);
 }
`
const surface=`
 uniform sampler2D whiskers;
 uniform vec2 whiskerTile;
 void traceBeard(inout vec3 color,vec3 p){
    if(unshaven<.5)return;
    float texel=max(length(dFdx(p)),length(dFdy(p)))*3.978;
    if(p.y>=4.||p.y< -154.||p.z< -78.||abs(p.x)>84.)return;
    float side=atan(p.x,p.z+97.)*89.+.064*p.x;
    float down=-p.y-.627*(length(vec2(p.x,p.z+60.))-68.)*smoothstep(62.,112.,-p.y);
    vec2 uv=vec2(.5+side/256.,(down+4.)/160.)+vec2(.5/1024.,.5/640.);
    if(max(abs(uv.x-.5),abs(uv.y-.5))>.491)return;
    vec3 f=textureLod(whiskers,(uv+whiskerTile)/vec2(4.,2.),clamp(log2(max(.5,texel)),.0,5.8)).rgb;
    float edge=1.-smoothstep(.461,.491,max(abs(uv.x-.5),abs(uv.y-.5)));
    vec3 strand=whisker(f.gb,.348);
    color=mix(color,strand,edge*f.r);
 }
`

// A single instance keeps its cut when it crosses a detail boundary.
// The far mesh retains the same follicle atlas but omits individual hairs.
export function facialHair(s:T.WebGLProgramParametersWithUniforms,id:number,kind:string,near:boolean){
 const slot=profiles.findIndex(a=>a.id===id)
 const profile=profiles[slot]
 const spec=records[id]
 if(!near){
    s.uniforms.frameOrigin={value:new T.Vector3().fromArray(spec.pivot)}
    s.uniforms.frameAxes={value:new T.Matrix3().fromArray(spec.basis).transpose()}
 }
 s.uniforms.shaveLimit={value:profile?.chance??-1}
 s.uniforms.whiskerTile={value:new T.Vector2(slot%4,slot>>2)}
 s.uniforms.whiskers={value:texture}
 s.uniforms.whiskerColor={value:new T.Color(profile?.pigment??0)}
 const seated=kind==='dining'||kind==='audience'
 const worldFrame=near?'':`uniform mat3 frameAxes;uniform vec3 frameOrigin;varying vec3 vLocal;`
 const local=near?'':`vLocal=frameAxes*(${seated?'bindPoint':'position'}*1000.-frameOrigin);`
 const choice=kind==='fit'?`unshaven=step(.0,shaveLimit);`:`
    float shapeRatio=length(instanceMatrix[0].xyz)/length(instanceMatrix[1].xyz);
    float razor=fract(length(instanceMatrix[1].xyz)*19.47+shapeRatio*13.79);
    unshaven=step(razor,shaveLimit);
 `
 s.vertexShader=worldFrame+'uniform float shaveLimit;varying float unshaven;\n'+s.vertexShader
    .replace('#include <uv_vertex>','#include <uv_vertex>\n'+local+choice)
 const end=seated?'diffuseColor.rgb*=illumination.x':'#include <alphamap_fragment>'
 s.fragmentShader=(near?'':'varying vec3 vLocal;\n')+common+surface+s.fragmentShader
   .replace(end,`
      if(vMapUv.x> -2.5&&vMapUv.x<1.5)traceBeard(diffuseColor.rgb,vLocal);
      ${end}
   `)
 applyAppearance(s,id,near,kind==='fit')
}
