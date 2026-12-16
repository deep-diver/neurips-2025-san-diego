import * as T from 'three'
import {facialHair} from './beard'
import {gaze,gazeClock} from './eyes'
import type {Building} from './build'

// Static, seated and walking guests share the same packed garment boundaries
// and the same close-up photographic material. The clothing mask is in bind
// space, so an elbow can bend below the waist without changing its colour.
let masks:Promise<Uint8Array[]>|undefined
const read=()=>masks??=fetch('./people/attire.bin').then(r=>r.arrayBuffer()).then(data=>{
 const d=new DataView(data),list=[]
 let offset=0
 while(offset<data.byteLength){
  const n=d.getUint32(offset,true)*4
  list.push(new Uint8Array(data,offset+4,n))
  offset+=n+4
 }
 return list
})
export async function bindFabric(i:number,geo:T.BufferGeometry,reduced:T.BufferGeometry){
 const mask=(await read())[i]
 const vertices=geo.attributes.position.count
 if(!mask||vertices<mask.length/4||vertices-mask.length/4>256)throw Error('Garment index mismatch '+i)
 const data=new Uint8Array(vertices*4);data.set(mask)
 const region=new T.BufferAttribute(data,4,true)
 geo.setAttribute('garment',region);reduced.setAttribute('garment',region)
}

// RGB measurements (sRGB, 0–255), allowable chroma difference and
// the range of luminances occupied by the garment in the capture.
// Position comes from the unposed character. The photographic material
// determines the actual cuff, button, hem and collar outlines.
const textiles=[
 [198,202,205,13,87,255],
 [219,211,202,19,88,255],
 [155,165,175,14,64,255],
 [99,134,161,25,36,222],
 [225,214,196,14,109,255],
 [199,180,221,36,72,255],
 [108,152,185,29,39,245],
 [27,28,29,18,0,165],
 [222,215,203,19,64,255],
 [202,177,151,14,101,255],
 [179,201,224,14,106,244],
 [90,99,73,21,0,223],
 [47,119,64,37,0,226],
 [233,234,233,15,118,255],
 [34,42,62,12,1,111],
 [210,179,160,12,109,255],
 [127,57,66,28,0,195],
 [121,128,139,14,40,255],
 [26,26,26,16,0,119],
 [229,230,227,14,95,255],
 [222,164,74,29,64,255],
 [27,25,23,12,0,112],
 [45,49,52,11,0,172],
 [227,231,230,16,113,255],
 [19,67,44,23,0,214],
 [42,44,44,12,0,183],
 [242,244,246,16,112,255],
 [230,232,233,17,110,255]
]
export function fabricUniforms(s:T.WebGLProgramParametersWithUniforms,id:number){
 const [r,g,b,t,lo,hi]=textiles[id]
 const mid=(.228*r+.658*g+.114*b)/255
 s.uniforms.textile={value:new T.Vector4((r-g)/255,(g-b)/255,mid,t/255)}
 s.uniforms.rangeCloth={value:new T.Vector3(lo/255,hi/255,id)}
 s.fragmentShader='uniform vec4 textile;uniform vec3 rangeCloth;varying vec4 vAttire;\n'+s.fragmentShader
}

export const clothing=`
 if(vMapUv.x>=0.){
 vec3 original=diffuseColor.rgb;
 vec3 rgb=1.055*pow(max(vec3(.00052),original),vec3(.4166667))-.055;
 float lum=dot(original,vec3(.228,.658,.114));
 float mid=dot(rgb,vec3(.228,.658,.114));
 float base=pow(textile.b,2.18);
 float value=mid/textile.b;
 vec2 chroma=rgb.rg-rgb.gb;
 float scale=min(1.,value)*(1.-smoothstep(textile.b,1.,mid)*.279);
 float err=length(chroma-textile.xy*scale);
 float selectCloth=1.-smoothstep(.737*textile.a,1.33*textile.a,err);
 float low=smoothstep(rangeCloth.x-.04,rangeCloth.x+.049,mid);
 float high=1.-smoothstep(rangeCloth.y-.024,rangeCloth.y+.049,mid);
 float id=rangeCloth.z;
 if(id==3.)selectCloth=smoothstep(.021,.092,rgb.b-rgb.r);
 if(id==5.)selectCloth=smoothstep(.022,.079,-chroma.y);
 if(id==9.)selectCloth=smoothstep(.042,.089,chroma.y)*(1.-smoothstep(.118,.168,chroma.x));
 if(id==10.)selectCloth=smoothstep(.034,.091,rgb.b-rgb.r);
 if(id==11.)selectCloth=smoothstep(.016,.043,chroma.y)*(1.-smoothstep(.004,.052,chroma.x));
 if(id==15.)selectCloth=1.-smoothstep(.14,.172,chroma.x);
 if(id==16.)selectCloth=smoothstep(.154,.207,chroma.x)*(1.-smoothstep(.01,.04,chroma.y));
 if(id==20.)selectCloth=smoothstep(.144,.255,chroma.y);
 if(id==24.)selectCloth=smoothstep(.064,.111,-chroma.x)*smoothstep(.0,.049,chroma.y);
 float upper=vAttire.r*selectCloth*low*high;
 if(id==6.)upper*=smoothstep(.051,.168,-chroma.x);
 float skin=smoothstep(.025,.102,chroma.x)*smoothstep(.059,.134,rgb.r-rgb.b)
      *smoothstep(.181,.404,rgb.r);
 float lightness=clamp(lum/max(.015,base),.046,4.);
 float roll=fract(dot(vColor.rgb,vec3(1.53,2.71,9.41)));
 float lift=smoothstep(.019,.301,base);
 vec3 target=(.021+vColor.rgb*.763)*mix(.457,.964,lift);
 vec3 dye=pow(lightness,.895)*target;
 float intensity=mix(.483,.915,lift)*(.794+.192*roll);
 if(id==15.||id==9.)intensity*=.43;
 if(id==21.||id==22.||id==25.)intensity*=.384;
 if(id==1.)intensity*=.835;
 vec3 fabric=mix(original,dye,upper*intensity);
 vec3 trousers=mix(vec3(lum),original,.82)*(.712+.486*roll);
 trousers+=lum*vColor.gbr*vec3(.047,.079,.117);
 fabric=mix(fabric,trousers,vAttire.g*(1.-skin)*(1.-upper));
 float strandMask=vAttire.b*(1.-smoothstep(.178,.398,mid))*(1.-upper);
 vec3 hair=(.751+roll*.538)*original+vec3(.008,.004,.0029)*roll;
 diffuseColor.rgb=mix(fabric,hair,strandMask);
 }
`

const flat=new T.DataTexture(new Uint8Array([128,128,207,255]),1,1)
flat.needsUpdate=true
type Surface={diffuse:T.Texture;normal:T.Texture;used:number}
type Style={base:T.Texture;material:T.MeshStandardMaterial}
const styles=new Map<number,Style[]>(),maps=new Map<number,Surface>()
const waiting=new Set<number>(),failed=new Set<number>()
const loader=new T.TextureLoader()

export function tailor(mat:T.MeshStandardMaterial,id:number,close:boolean,kind:string){
 if(close){
   mat.normalMap=flat
   mat.normalScale.set(1.166,-1.166)
   mat.userData.suit=id
   const list=styles.get(id)??[]
   list.push({material:mat,base:mat.map!})
   styles.set(id,list)
   const current=maps.get(id)
   if(current){mat.map=current.diffuse;mat.normalMap=current.normal}
 }
 const update=mat.onBeforeCompile
 mat.onBeforeCompile=(s,r)=>{
   update.call(mat,s,r)
   s.vertexShader='attribute vec4 garment; varying vec4 vAttire;\n'+s.vertexShader
    .replace('#include <uv_vertex>','#include <uv_vertex>\n vAttire=garment;')
   fabricUniforms(s,id)
   if(close){
     gaze(s,id,kind)
     s.fragmentShader=s.fragmentShader
       .replace('#include <roughnessmap_fragment>',`
         vec3 scan=texture2D(normalMap,vNormalMapUv).rgb;
         float roughnessFactor=vMapUv.x>3.5?vAttire.w:vMapUv.x>1.5?.314:clamp(scan.b,.317,.96);
       `)
       .replace('#include <normal_fragment_maps>',`
         vec2 xy=(scan.rg*2.-1.)*normalScale;
         if(vMapUv.x>=0.&&vMapUv.x<1.5){
           // Remove relief from the old painted brow at the edge of
           // the replacement. Its tangent map follows a different eyelid.
           float seam=smoothstep(-49.,-27.,vLocal.z)*(1.-smoothstep(53.,72.,abs(vLocal.x)))
                     *(1.-smoothstep(12.,27.,abs(vLocal.y-11.)));
           xy*=1.-seam;
           float depth=sqrt(max(.063,1.-dot(xy,xy)));
           normal=normalize(tbn*vec3(xy,depth));
         }
       `)
   }else facialHair(s,id,kind,false)
 }
 mat.customProgramCacheKey=()=>kind+(close?'-detail':'-basic')
}
async function load(id:number){
 waiting.add(id)
 try{
   const path='./people/close/'+id
   const [diffuse,normal]=await Promise.all([loader.loadAsync(path+'.jpg'),loader.loadAsync(path+'.webp')])
   diffuse.colorSpace=T.SRGBColorSpace
   diffuse.flipY=normal.flipY=false
   diffuse.anisotropy=normal.anisotropy=4
   maps.set(id,{diffuse,normal,used:performance.now()})
   for(const s of styles.get(id)??[]){s.material.map=diffuse;s.material.normalMap=normal}
 }catch{failed.add(id)}finally{waiting.delete(id)}
}
function drop(id:number){
 const entry=maps.get(id)
 if(!entry)return
 for(const s of styles.get(id)??[]){s.material.map=s.base;s.material.normalMap=flat}
 maps.delete(id);entry.diffuse.dispose();entry.normal.dispose()
}

// A bounded detail cache keeps the full 2048px texture and the packed
// normal and roughness map for only the people closest to the visitor.
export function watchClothing(b:Building){
 const candidates:T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[]
 b.root.traverse(o=>{
  const mesh=o as typeof candidates[number]
  if(mesh.isInstancedMesh&&mesh.material.userData.suit!==undefined)candidates.push(mesh)
 })
 let next=0
 b.onFrame.push((time,cam)=>{
   gazeClock.value=time
   const now=performance.now()
   if(!b.ultra){
     for(const id of maps.keys())drop(id)
     return
   }
   if(now<next)return
   next=now+284
   const priority=new Map<number,number>()
   for(const mesh of candidates){
     if(!mesh.count||!mesh.visible)continue
     const id=mesh.material.userData.suit,m=mesh.instanceMatrix.array
     let d=37
     for(let j=0;j<mesh.count;j++){
       const k=j*16+12
       d=Math.min(d,(m[k]-cam.position.x)**2+(m[k+2]-cam.position.z)**2)
     }
     if(d>=37)continue
     const rank=d*(maps.has(id)?.73:1)
     if(rank<(priority.get(id)??Infinity))priority.set(id,rank)
   }
   const wanted=Array.from(priority).sort((a,b)=>a[1]-b[1]).slice(0,8)
   for(const [id] of wanted){
     const entry=maps.get(id)
     if(entry)entry.used=now
     else if(!waiting.has(id)&&waiting.size<2&&!failed.has(id))void load(id)
   }
   for(const [id,entry] of Array.from(maps).sort((a,b)=>a[1].used-b[1].used)){
     if(now-entry.used>16000||maps.size>10)drop(id)
   }
 })
}
