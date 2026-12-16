import {BufferAttribute,BufferGeometry,InstancedMesh,type Material} from 'three'
import {shadowOutline,mirrorOutline} from './detail'
import records from '../../content/faces.json'

type Level={original:BufferAttribute,light:BufferAttribute,reflection:BufferAttribute,near:boolean}
type Source={n:number,face:number,body:Uint16Array,head:Uint16Array,distant:Uint16Array}
const alternatives=new WeakMap<BufferAttribute,Level>()
let data:Promise<Source[]>|undefined
export function decodeGuestLevels(bytes:ArrayBuffer){
 const d=new DataView(bytes)
 let offset=0
 const word=()=>{
    const result=d.getUint32(offset,true)
    offset+=4
    return result
 }
 const strip=(count:number)=>{
    const index=new Uint16Array(bytes,offset,count)
    offset+=count*2
    return index
 }
 const list=records.map(r=>{
    const n=word(),face=word(),mid=word(),skin=word(),far=word()
    if(face!==r.n||mid%3||skin%3||far%3)throw Error('Stale distance mesh for guest '+r.index)
    return {n,face,body:strip(mid),head:strip(skin),distant:strip(far)}
 })
 if(offset!==bytes.byteLength)throw Error('Unexpected guest detail data')
 return list
}
export function loadGuestLevels(){
 return data??=fetch('./people/distance.bin').then(r=>r.arrayBuffer()).then(decodeGuestLevels)
}

function remember(original:BufferAttribute,light:BufferAttribute,reflection:BufferAttribute,near:boolean){
 const level={original,light,reflection,near}
 alternatives.set(original,level)
 alternatives.set(light,level)
}

// The extra triangles in the packed meshes are separate at the face
// and the lanyard. Recover the pass and its ribbon from the dressed mesh
// so that different poses can all use the same element buffer.
export function guestLevels(geo:BufferGeometry,lod:BufferGeometry,base:number,src:Source){
 const {body,head,distant,n}=src
 const ribbon:number[]=[]
 const low=lod.index!
 for(let j=0;j<low.count;j++)if(low.getX(j)>=n)ribbon.push(low.getX(j))
 if(n>=base||base-n>256||!ribbon.length||ribbon.length%3)throw Error('Unbound badge')
 const mid=new Uint16Array(body.length+head.length+ribbon.length)
 mid.set(body)
 for(let j=0;j<head.length;j++)mid[body.length+j]=base+head[j]
 mid.set(ribbon,body.length+head.length)
 const far=new Uint16Array(distant.length+ribbon.length)
 far.set(distant)
 far.set(ribbon,distant.length)
 const reflection=new BufferAttribute(far,1)
 remember(geo.index!,new BufferAttribute(mid,1),reflection,true)
 remember(low,reflection,reflection,false)
}

// A guest with a folded sleeve has additional hand and watch surfaces.
// Append those to its middle distance mesh, preserving the same indices.
export function includeSleeves(body:BufferGeometry,standing:BufferGeometry){
 if(body===standing)return
 const original=body.index!,merged=standing.index!
 const {light,reflection}=alternatives.get(original)!
 const mid=new Uint16Array(light.count+merged.count-original.count)
 mid.set(light.array)
 mid.set(merged.array.subarray(original.count),light.count)
 remember(merged,new BufferAttribute(mid,1),reflection,true)
}

// Share the pose and surface data, with a different per-instance buffer
// for each active level. One person at the camera must not switch the
// other hundred people in their batch to the most expensive surface.
export function lighter(g:BufferGeometry){
 const tier=alternatives.get(g.index!)
 if(!tier)throw Error('Missing level for this actor')
 return tier.light
}
export function alternate<T extends Material>(mesh:InstancedMesh<BufferGeometry,T>){
 const geo=mesh.geometry,source=geo.index!
 const tier=alternatives.get(source)
 if(!tier)throw Error('Unrecognised actor')
 const other=new BufferGeometry()
 for(const [name,a] of Object.entries(geo.attributes)){
    other.setAttribute(name,'isInstancedBufferAttribute' in a?a.clone():a)
 }
 other.setIndex(tier.light)
 const copy=new InstancedMesh(other,mesh.material,mesh.instanceMatrix.count)
 copy.instanceMatrix.setUsage(mesh.instanceMatrix.usage)
 copy.name=mesh.name+'-light'
 copy.frustumCulled=mesh.frustumCulled
 copy.customDepthMaterial=mesh.customDepthMaterial
 copy.receiveShadow=mesh.receiveShadow
 copy.castShadow=mesh.castShadow
 copy.count=0
 if(tier.near)shadowOutline(copy,tier.reflection)
 mirrorOutline(mesh,tier.reflection)
 mirrorOutline(copy,tier.reflection)
 return copy
}
export function tierOf(d2:number,close:number,face:number,distant:number){
 return d2<face?(d2<close?0:1):(d2<distant?2:3)
}
