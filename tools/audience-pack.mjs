// Compact offline seat positions. Reuse the upright guest's UV topology,
// clothing, passes and index buffers. Normals transform by the nearest
// proper rotation at each welded vertex, without smoothing the eyelids.
import {NodeIO} from '@gltf-transform/core'
import {readFile,writeFile} from 'node:fs/promises'
import {Matrix3,Vector3} from 'three'
const kind=process.argv.includes('--table')?'table':process.argv.includes('--chat')?'chat':'audience'
const io=new NodeIO(),dir='tmp/'+kind+'/'
const ids=JSON.parse(await readFile(dir+'ids.json','utf8'))
const parts=[],info=[]
const f32=async path=>{
 const bin=await readFile(dir+path)
 return new Float32Array(bin.buffer,bin.byteOffset,bin.byteLength/4)
}
for(const i of ids){
 const item=JSON.parse(await readFile(dir+i+'.json','utf8'))
 const {n}=item
 const fit=await f32(i+'.fitted'),rot=await f32(i+'.rot')
 const doc=await io.read('static/people/guest'+i+'.glb')
 const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0]
 const normal=prim.getAttribute('NORMAL').getArray()
 const ctrl=await f32(i+'.bin')
 const p=new Int16Array(n*3),dir8=new Int8Array(n*4)
 if(fit.length!==3*n||normal.length!==fit.length)throw Error('Vertex count '+i)
 const t=new Matrix3(),v=new Vector3()
 const xyz=Array.from(fit,val=>Math.round(val*16000))
 if(xyz.some(x=>!Number.isFinite(x)||Math.abs(x)>32400))throw Error('Outside packing volume '+i)
 p.set(xyz)
 for(let j=0;j<n;j++){
   t.fromArray(rot,j*9).transpose()
   v.fromArray(normal,j*3).applyMatrix3(t).normalize()
   if(v.lengthSq()<.995)throw Error('Vertex normal '+i)
   for(let k=0;k<3;k++)dir8[j*4+k]=Math.round(127*v.getComponent(k))
   dir8[j*4+3]=Math.round(127*ctrl[n*6+j*3+1])
 }
 parts.push(Buffer.from(p.buffer),Buffer.from(dir8.buffer))
 delete item.head;delete item.tri
 item.torso=item.torso.map(x=>Number(x.toFixed(6)))
 info.push(item)
}
const file=Buffer.concat(parts)
await writeFile('static/people/'+kind+'.bin',file)
if(kind==='audience')await writeFile('content/audience.json',JSON.stringify(info)+'\n')
if(kind==='table')await writeFile('content/dining.json',JSON.stringify(ids)+'\n')
console.log(info.length,'seat meshes',file.length)
