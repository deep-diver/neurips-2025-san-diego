// CPU front orthographic view of each 3D face, including the inside of
// the lips. Only the surface in front of the camera counts as visible.
// No model downloads, browser or textures are needed for this check.
import {readFileSync} from 'node:fs'
import {Vector3,Matrix3} from 'three'
import assert from 'node:assert/strict'

const src=readFileSync('static/people/faces.bin')
export const records=JSON.parse(readFileSync('content/faces.json'))
const ints=(at,n)=>new Uint16Array(src.buffer,src.byteOffset+at,n)
export function actor(i){
 const {n,start,remove,draw,basis,pivot,bridge}=records[i]
 assert.equal(start+32*n+2*(remove+draw),records[i+1]?.start??src.length)
 assert.ok(bridge>11&&bridge<36)
 const skip=ints(start+n*32,remove),index=ints(start+n*32+remove*2,draw)
 const local=new Matrix3().fromArray(basis).transpose()
 assert.ok(Math.abs(local.determinant()-1)<.00001)
 const origin=new Vector3().fromArray(pivot)
 const vertices=[]
 const sections=new Map()
 for(let j=0;j<n;j++){
    const at=start+32*j
    const p=new Vector3(src.readInt16LE(at),src.readInt16LE(at+2),src.readInt16LE(at+4)).divideScalar(16).sub(origin).applyMatrix3(local)
    const delta=k=>new Vector3(src.readInt8(at+k),src.readInt8(at+k+1),src.readInt8(at+k+2)).divideScalar(6).applyMatrix3(local)
    const blink=delta(20),smile=delta(24),jaw=delta(28)
    const type=src[at+11]
    const edge=!src[at+19]
    const uv=[src.readUInt16LE(at+12)/65535,src.readUInt16LE(at+14)/65535]
    vertices.push({p,blink,smile,jaw,type,edge,uv,source:src.readUInt16LE(at+6)})
    sections.set(type,(sections.get(type)||0)+1)
    if(edge)assert.equal(blink.lengthSq()+smile.lengthSq()+jaw.lengthSq(),0)
    assert.ok(p.length()<167&&Math.abs(p.x)<92)
 }
 for(let k=0;k<draw;k+=3){
    const a=index[k],b=index[k+1],c=index[k+2]
    assert.ok(a<n&&b<n&&c<n)
    assert.equal(vertices[a].type,vertices[b].type)
    assert.equal(vertices[a].type,vertices[c].type)
 }
 for(let j=1;j<skip.length;j++)assert.ok(skip[j]>skip[j-1])
 return {i,index,vertices,sections,skip}
}
import {character} from './slices.mjs'
// Include the original cheeks and the back of the skull when measuring
// alternate views. Exposed back-facing eyeballs should never count.
export async function assembled(i){
 const head=actor(i)
 const {basis,pivot}=records[i]
 const frame=new Matrix3().fromArray(basis).transpose()
 const origin=new Vector3().fromArray(pivot)
 const {pts,tri}=await character(i)
 const local=pts.map(p=>p.multiplyScalar(1000).sub(origin).applyMatrix3(frame))
 for(const v of head.vertices){
    assert.ok(v.source<pts.length)
    if(v.edge){
       assert.ok(v.p.distanceTo(local[v.source])<.063)
       v.p=local[v.source]
    }
 }
 const skip=new Set(head.skip)
 const vertices=head.vertices
 const index=Array.from(head.index)
 const zero=new Vector3()
 const refs=new Map()
 for(let j=0;j<tri.length;j+=3){
    if(skip.has(j/3))continue
    const p=local[tri[j]]
    if(p.y>146||p.y< -157||Math.abs(p.x)>142)continue
    for(let k=0;k<3;k++){
      const id=tri[j+k]
      if(!refs.has(id)){
         refs.set(id,vertices.length)
         vertices.push({p:local[id],source:id,type:0,blink:zero,smile:zero,jaw:zero,uv:[0,0]})
      }
      index.push(refs.get(id))
    }
 }
 return {...head,index,vertices}
}
import {raster,visible} from './eye-area.mjs'
export {raster,visible}
if(process.argv[1]?.endsWith('/face-check.mjs')){
 for(const {index:i} of records){
   const g=actor(i)
   const neutral=visible(raster(g))
   const shut=visible(raster(g,{blink:1,smile:.512}))
   const talking=visible(raster(g,{jaw:.425,smile:.76}))
   const mouth=a=>a.count[6]+a.count[7]
   console.log(i,neutral.eye.map(Math.round).join('/'),neutral.peak,neutral.center.map(x=>x.toFixed(1)).join('/'),
      'shut',shut.count[1],'teeth',mouth(neutral),mouth(talking),'gap',neutral.holes+shut.holes+talking.holes)
 }
}
