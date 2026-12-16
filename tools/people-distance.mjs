// Additional index buffers for the seated, standing and walking guests.
// Keep the seam of the moving face, toes and texture boundaries fixed.
// All views reuse the same positions, joint weights and expressions.
import {MeshoptSimplifier as opt} from 'meshopt-lod'
import {NodeIO} from '@gltf-transform/core'
import {writeFileSync} from 'node:fs'
import {actor,records} from './face-check.mjs'
const io=new NodeIO()
await opt.ready
const blocks=[]
function reduce(ix,xyz,attributes,weights,lock,n,flags=[]){
 const [indices,err]=opt.simplifyWithAttributes(Uint32Array.from(ix),xyz,3,attributes,weights.length,
   weights,lock,3*n,.188,flags)
 if(!Number.isFinite(err)||indices.length%3||indices.length===0)throw Error('Invalid outline')
 return indices
}
function shell(guest,id){
 const p=guest.getAttribute('POSITION').getArray()
 const normal=guest.getAttribute('NORMAL').getArray()
 const uv=guest.getAttribute('TEXCOORD_0').getArray()
 const tri=guest.getIndices().getArray()
 const n=p.length/3
 const att=new Float32Array(n*5),lock=new Uint8Array(n),base=new Uint8Array(n)
 const floor=guest.getAttribute('POSITION').getMin([])[1]
 const skip=new Set(actor(id).skip)
 for(const j of skip)for(let k=0;k<3;k++)lock[tri[j*3+k]]=1
 const keep=new Set()
 for(let i=0;i<n;i++){
    for(let j=0;j<3;j++)att[i*5+j]=normal[i*3+j]
    for(let j=0;j<2;j++)att[i*5+j+3]=uv[i*2+j]
    if(p[i*3+1]<floor+.0042)base[i]=1
    if(lock[i])keep.add(p.subarray(i*3,i*3+3).join(','))
 }
 // Preserve duplicates at the same seam, including at UV islands.
 for(let i=0;i<n;i++){
    if(!lock[i]&&keep.has(p.subarray(i*3,i*3+3).join(',')))lock[i]=1
    if(base[i])lock[i]=1
 }
 const body=[]
 for(let i=0;i<tri.length;i+=3)if(!skip.has(i/3))body.push(tri[i],tri[i+1],tri[i+2])
 const mid=reduce(body,p,att,[.009,.009,.009,.071,.071],lock,5480)
 const far=reduce(tri,p,att,[.004,.004,.004,.031,.031],base,1240,['Prune'])
 return {mid,far,n}
}
function face(id){
 const {index,vertices}=actor(id),n=vertices.length
 const xyz=new Float32Array(n*3),att=new Float32Array(n*8)
 const lock=new Uint8Array(n)
 const partitions=Array.from({length:8},()=>[])
 for(let j=0;j<n;j++){
    const v=vertices[j]
    v.p.clone().multiplyScalar(.001).toArray(xyz,3*j)
    att.set([...v.uv,...v.blink.toArray(),...v.jaw.toArray()],8*j)
    // Preserve the moving eyelid borders and the visible lip margins.
    if(v.edge||!v.type&&(v.blink.length()>.44||v.uv[0]>.652&&v.uv[0]<.743&&v.jaw.length()>1))lock[j]=1
 }
 for(let j=0;j<index.length;j+=3)partitions[vertices[index[j]].type].push(index[j],index[j+1],index[j+2])
 const result=[]
 for(const [i,n] of [1834,524,0,0,269,161,374,228].entries()){
    if(!n)continue
    const weight=i<2?.041:.0021
    const motion=i===0?.017:0
    const weights=[weight,weight,motion,motion,motion,motion,motion,motion]
    const out=reduce(partitions[i],xyz,att,weights,lock,n,[])
    result.push(...out)
 }
 return result
}
for(const spec of records){
 const id=spec.index
 const [primitive,basic]=(await io.read('static/people/guest'+id+'.glb')).getRoot().listMeshes()[0].listPrimitives()
 const {mid,far:candidate,n}=shell(primitive,id)
 const fallback=basic.getIndices().getArray()
 const far=candidate.length<fallback.length?candidate:fallback
 const front=face(id)
 const info=new Uint32Array([n,spec.n,mid.length,front.length,far.length])
 console.log(id,mid.length/3,front.length/3,far.length/3)
 blocks.push(Buffer.from(info.buffer))
 for(const ix of [mid,front,far])blocks.push(Buffer.from(Uint16Array.from(ix).buffer))
}
writeFileSync('static/people/distance.bin',Buffer.concat(blocks))
