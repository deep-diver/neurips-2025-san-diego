// Additional lip poses for ambient conversation. Reuse the actual hm08
// targets and per-face fit that produced the skin, rather than scaling
// a 2D region of a face texture. Compact indices keep the hair and the
// more distant levels of detail on the same animated surface.
import {Matrix3,Vector3 as V,Triangle,MathUtils} from 'three'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {actor,records} from './face-check.mjs'
import {buildFace} from './face-shell.mjs'

const shapes=[
 {'mouth-pursing':.388,'mouth-protusion':.097},
 {'mouth-retraction':.437,'mouth-depression-retraction':.126},
 {'mouth-compression':.208}
]
const data=readFileSync('static/people/beards.bin')
const beards=new Map()
let offset=0
for(const {id} of JSON.parse(readFileSync('content/beards.json'))){
 const n=data.readUInt32LE(offset),k=data.readUInt32LE(offset+4)
 assert.equal(n%7,0)
 beards.set(id,{n,bytes:data.subarray(offset+8,offset+8+20*n)})
 offset+=8+20*n+2*k
}
assert.equal(offset,data.length)

function roots(id,head,motion){
 const hair=beards.get(id)
 if(!hair)return 0
 const {vertices:v,index}=head
 const {pivot,basis}=records[id]
 const origin=new V(...pivot),local=new Matrix3().fromArray(basis).transpose()
 const faces=[]
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   if(v[a].type!==0||!(motion.has(a)||motion.has(b)||motion.has(c)))continue
   const tri=new Triangle(v[a].p,v[b].p,v[c].p)
   if(tri.getArea()>.0001)faces.push({tri,a,b,c})
 }
 const at=new V(),closest=new V(),coords=new V(),f=hair.bytes
 for(let j=0;j<hair.n;j+=7){
   // The first ring averages to the center of the follicle.
   at.setScalar(0)
   for(let k=0;k<3;k++){
     const q=(j+k)*20
     at.x+=f.readInt16LE(q);at.y+=f.readInt16LE(q+2);at.z+=f.readInt16LE(q+4)
   }
   at.divideScalar(16*3).sub(origin).applyMatrix3(local)
   let best=.49,selected
   for(const t of faces){
      const p=t.tri.closestPointToPoint(at,closest)
      const d=p.distanceToSquared(at)
      if(d<best){
        selected=t;best=d
        t.tri.getBarycoord(p,coords)
      }
   }
   if(!selected)continue
   const targets=shapes.map(()=>new V())
   for(const [i,n] of [selected.a,selected.b,selected.c].entries()){
     const pose=motion.get(n)
     if(pose)for(let k=0;k<3;k++)targets[k].addScaledVector(pose[k],coords.getComponent(i))
   }
   for(let i=0;i<7;i++)motion.set(v.length+j+i,targets)
 }
 return hair.n
}

const chunks=[]
for(const {index:id,basis} of records){
 const {o}=await buildFace(id,shapes)
 const axes=new Matrix3().fromArray(basis)
 const head=actor(id),motion=new Map()
 let j=0
 const maximum=[0,0,0]
 for(const v of o.vertices){
   if(!v.targets)continue
   const q=head.vertices[j]
   assert.equal(q.type,v.type)
   assert.ok(q.p.distanceTo(v.p)<1.68,'Unexpected displacement at '+id+' / '+j)
   // Preserve the closed lips in the neutral state and the fixed seam.
   if(q.type===0&&!q.edge){
      // Seal the two rims even under a smile. The UV arc and original
      // jaw pose separate the upper/lower surfaces at the contact line.
      const u=q.uv[0],s=MathUtils.smoothstep
      const rim=s(u,.637,.666)*(1.-s(u,.715,.754))*(1.-s(Math.abs(q.p.x),id===1?26:24,id===1?31.2:29.4))
      const d=v.targets[2]
      const lower=s(u,.681,.695)
      d.y+=rim*(1.717*lower-.752+(id===1?1.341:.436)*(lower-.5)*s(Math.abs(q.p.x),12.,20.))
      d.z+=rim*.327
   }
   if(!q.edge&&v.targets.some(d=>d.lengthSq()>.0009)){
     motion.set(j,v.targets)
     for(let t=0;t<3;t++)maximum[t]=Math.max(maximum[t],v.targets[t].length())
   }
   j++
 }
 const count=head.vertices.length+roots(id,head,motion)
 const data=Buffer.alloc(8+11*motion.size)
 data.writeUInt16LE(id)
 data.writeUInt16LE(count,2)
 let i=0
 for(const [n,targets] of motion){
   const b=8+i*11
   data.writeUInt16LE(n,b)
   let any=false
   for(let m=0;m<3;m++){
      const delta=targets[m].clone().applyMatrix3(axes)
      for(let k=0;k<3;k++){
         const quant=Math.round(13*delta.getComponent(k))
         data.writeInt8(quant,b+2+m*3+k)
         if(quant!==0)any=true
      }
   }
   if(any)i++
 }
 data.writeUInt32LE(i,4)
 chunks.push(data.subarray(0,8+11*i))
 console.log('head',id,'vertices',count,'deltas',i,'maximum (mm)',...maximum.map(q=>q.toFixed(2)))
}
const output=Buffer.concat(chunks)
writeFileSync(process.argv[2]||'static/people/visemes.bin',output)
console.log('bytes',output.length)
