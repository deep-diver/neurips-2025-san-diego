// Offline alternate index buffers. Keep UV topology, normal discontinuities
// and the high-detail meshes intact. The only extra GPU data is the index.
import {MeshoptSimplifier as opt} from 'meshopt-lod'
import {NodeIO} from '@gltf-transform/core'
import {readFile,writeFile} from 'node:fs/promises'
import {DataUtils} from 'three'
await opt.ready
const parts=[],io=new NodeIO()
const add=(name,ix,pos,normal,uv,n,lock,textureWeight=.084)=>{
  const attr=new Float32Array(pos.length/3*5)
  for(let i=0;i<pos.length/3;i++){
    for(let k=0;k<3;k++)attr[i*5+k]=normal[i*3+k]
    for(let k=0;k<2;k++)attr[i*5+3+k]=uv[i*2+k]
  }
  const [out,err]=opt.simplifyWithAttributes(Uint32Array.from(ix),pos,3,attr,5,
    [.011,.011,.011,textureWeight,textureWeight],lock,3*n,.114,['Prune','Permissive'])
  if(out.some(i=>i>65535)||out.length<.5*n*3||!Number.isFinite(err))throw Error('Invalid '+name)
  const head=Buffer.alloc(32)
  head.write(name);head.writeUInt32LE(out.length,28)
  parts.push(head,Buffer.from(Uint16Array.from(out).buffer))
  console.log(name,ix.length/3,'->',out.length/3,err.toFixed(5))
  return out
}
for(const asset of ['fleet','landscape']){
 const doc=await io.read('static/marina/'+asset+'.glb')
 for(const mesh of doc.getRoot().listMeshes()){
   const name=mesh.getName()
   const vessel=name.startsWith('boat')
   if(!vessel&&!(name.startsWith('stone')&&name.endsWith('_far')))continue
   const p=mesh.listPrimitives()[0]
   const pos=p.getAttribute('POSITION').getArray(),normal=p.getAttribute('NORMAL').getArray(),uv=p.getAttribute('TEXCOORD_0').getArray()
   const lock=new Uint8Array(pos.length/3)
   // The ends of poles and antennas are narrow and visually important.
   if(vessel){
     const height=p.getAttribute('POSITION').getMax([])[1]
     for(let i=0;i<lock.length;i++)if(pos[i*3+1]>height*.943)lock[i]=1
   }
   add(name,p.getIndices().getArray(),pos,normal,uv,vessel?1800:214,lock,vessel?.156:.048)
 }
}
// Keep the original photographs and material boundaries of distant
// planting beds, reducing small facets hidden between overlapping leaves.
const garden=await io.read('static/city/garden.glb')
for(const mesh of garden.getRoot().listMeshes()){
  const p=mesh.listPrimitives()[0]
  const pos=p.getAttribute('POSITION').getArray(),normal=p.getAttribute('NORMAL').getArray(),uv=p.getAttribute('TEXCOORD_0').getArray()
  const ix=p.getIndices().getArray()
  const count=Math.max(286,Math.round(ix.length/3*.227))
  add(mesh.getName(),ix,pos,normal,uv,count,new Uint8Array(pos.length/3),.071)
}
const motions=JSON.parse(await readFile('src/world/motion.json','utf8'))
const rows=Math.max(...Object.values(motions).map(([s,n])=>s+n))
for(const name of ['sam','maya','harper','jordan']){
 let at=0
 const bytes=await readFile('static/people/'+name+'.bin')
 const read=(type,n)=>{
    const data=new type(bytes.buffer,bytes.byteOffset+at,n)
    at+=(data.byteLength+3)&~3
    return data
 }
 const palette=Float32Array.from(read(Uint16Array,896*rows),DataUtils.fromHalfFloat)
 for(let k=0;k<3;k++){
    const [n,count]=read(Uint32Array,2)
    const pos=read(Float32Array,n*3),normal=Float32Array.from(read(Int8Array,n*3),x=>x/127),uv=Float32Array.from(read(Uint16Array,n*2),x=>x/65535)
    const colors=read(Uint8Array,n*4),bones=read(Uint8Array,n*4),weights=read(Uint8Array,n*4)
    const src=read(Uint16Array,count)
    const lock=new Uint8Array(n)
    if(k!==1){
       add('shade-'+name+'-'+k,src,pos,normal,uv,9180,lock,.029)
       continue
    }
    const feet=[]
    for(let i=0;i<n;i++)if(colors[i*4+3]===5)feet.push(i)
    // Preserve the support polygon in all phases of the gait.
    const [first,length]=motions.walk
    const load=new Set()
    for(let j=first;j<first+length;j++){
      let y=Infinity,index=0
      for(const i of feet){
        let yy=0
        for(let h=i*4;h<i*4+4;h++){
           const m=j*896+bones[h]*16
           yy+=(palette[m+1]*pos[i*3]+palette[m+5]*pos[i*3+1]+palette[m+9]*pos[i*3+2]+palette[m+13])*weights[h]
        }
        if(yy<y){y=yy;index=i}
      }
      load.add(index);lock[index]=1
    }
    const low=add(name,src,pos,normal,uv,2296,lock,.187)
    if([...load].some(i=>!low.includes(i)))throw Error('Missing foot contact '+name)
 }
}
await writeFile('static/marina/distance.bin',Buffer.concat(parts))
