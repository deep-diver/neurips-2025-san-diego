// Compact local facial surfaces. A source-vertex reference on every
// sample lets the same face follow a standing pose, a step or a seated rig.
import {buildFace} from './face-shell.mjs'
import {raster,visible} from './eye-area.mjs'
import {tiles} from './skin-atlas.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {clamp} from './head-fit.mjs'
import * as T from 'three'
const cheeks=JSON.parse(readFileSync('tmp/heads/cheeks.json'))
const brows=[0x342821,0x372119,0x2b2122,0x67402a,0x45271e,0x4e271e,0x986244,
  0x603921,0x30201b,0x392321,0x251b1c,0x38231f,0x51261c,0x915236,0x6f4c36,0x482925,
  0x281b16,0x644131,0x361b13,0x34221e,0x723226,0x351e19,0x462d27,0x2c2022,
  0x684637,0x462c21,0x231818,0x935337]
const hdr=[],files=[]
const buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
const sourceNormal=v=>v.toArray().map(n=>clamp(Math.round(n*127),-127,127))
const move=v=>v.toArray().map(n=>clamp(Math.round(n*6),-127,127))

import {visibility} from './ambient-skin.mjs'
async function bake(i){
 const {o,j,m,flipped}=await buildFace(i)
 const {vertices,triangles,cut,frame}=o
 // Center each iris on the exposed cornea. A point on the forward
 // pole of the eyeball alone is too high for a hooded eyelid.
 const {center}=visible(raster({vertices,index:triangles},{scale:4}))
 for(const v of vertices)if(v.type===1){
    const side=+(v.p.x>0)
    v.uv[0]=clamp(v.uv[0]-(center[side*2]*.781+(side?-.31:.31))/44,0,1)
    v.uv[1]=clamp(v.uv[1]-(center[side*2+1]*.829+.061)/44,0,1)
 }
 // Interpolate changed eyelid normals during closure. Preserve the
 // smoothed boundary normals and the hair at the temples.
 const shut=vertices.map(v=>v.p.clone().add(v.blink))
 const normals=vertices.map(()=>new T.Vector3())
 const d=new T.Vector3(),e=new T.Vector3()
 for(let k=0;k<triangles.length;k+=3){
   const a=triangles[k],b=triangles[k+1],c=triangles[k+2]
   const n=d.subVectors(shut[b],shut[a]).cross(e.subVectors(shut[c],shut[a])).normalize()
   normals[a].add(n);normals[b].add(n);normals[c].add(n)
 }
 const skin=new T.Color(frame.spec.eyes[0].skin).lerp(new T.Color(frame.spec.eyes[1].skin),.5)
 const tile=tiles[i],ref=new T.Color('rgb('+cheeks[tile].join(',')+')')
 const tint=skin.toArray().map((c,k)=>+(c/ref.toArray()[k]).toFixed(4))
 const brow=brows[i]
 // Fit the bridge to the nose and the inner edge of the two lenses.
 // Clearance includes the thickness of the acetate and lens curvature.
 let bridge=0
 for(const {p,type} of vertices)if(type===0&&p.y>=-17&&p.y<=17){
    const w=Math.abs(p.x)
    if(w<6&&p.y< -3||w>42)continue
    const gap=3.62+3.9*(w-6)/28-.091*(p.y+3.)
    bridge=Math.max(bridge,p.z+gap)
 }
 const pivot=frame.center.toArray().map(x=>+x.toFixed(3))
 const normalMatrix=new T.Matrix3().setFromMatrix4(frame.rot)
 for(const v of vertices)v.ignore=v.type===2||v.type===3
 const light=visibility(vertices,triangles,Number(process.env.AMBIENT_SAMPLES||64))
 const block=Buffer.alloc(vertices.length*32)
 let at=0
 for(const [n,v] of vertices.entries()){
   const p=v.p.clone().applyMatrix4(frame.world)
   const start=at
   for(const s of p.toArray()){block.writeInt16LE(Math.round(16*s),at);at+=2}
   block.writeUInt16LE(v.source,at);at+=2
   for(const s of sourceNormal(v.normal.clone().applyMatrix3(normalMatrix)))block.writeInt8(s,at++)
   block[at++]=v.type
   for(const u of v.uv){
     if(u<-.001||u>1.001)throw Error('UV outside facial material '+i+' / '+u)
     block.writeUInt16LE(clamp(Math.round(u*65535),0,65535),at);at+=2
   }
   const blend=v.type===0?T.MathUtils.smoothstep(v.blink.length(),.163,1.5):0
   const closed=v.normal.clone().lerp(normals[n].normalize(),blend).normalize().applyMatrix3(normalMatrix)
   for(const s of sourceNormal(closed))block[at++]=128+s
   block[at++]=Math.round(255*v.coverage)
   for(const key of ['blink','smile','jaw']){
     for(const s of move(v[key].clone().applyMatrix3(normalMatrix)))block.writeInt8(s,at++)
     block[at++]=key==='blink'?Math.round(255*light[n]):0
   }
   if(at-start!==32)throw Error('Record size')
 }
 const skip=Uint16Array.from(cut,x=>x/3)
 if(!cut.every((q,j)=>q===3*skip[j]))throw Error('index overflow')
 const start=files.reduce((s,q)=>s+q.byteLength,0)
 const bytes=Buffer.concat([block,buf(skip),buf(new Uint16Array(triangles))])
 hdr.push({index:i,start,n:o.vertices.length,remove:cut.length,draw:triangles.length,tile,brow,tint,bridge:+bridge.toFixed(2),pivot,basis:normalMatrix.toArray().map(v=>+v.toFixed(6)),scale:+m.sx.toFixed(4)})
 files.push(bytes)
 console.log(i,o.vertices.length,triangles.length/3,flipped,'turns')
}
for(let i=0;i<28;i++)await bake(i)
const out=process.argv[2]
if(out)mkdirSync(out,{recursive:true})
writeFileSync((out||'static/people')+'/faces.bin',Buffer.concat(files))
writeFileSync((out||'content')+'/faces.json',JSON.stringify(hdr)+'\n')
console.log('Facial skin geometry',files.reduce((n,b)=>n+b.length,0),'bytes')
