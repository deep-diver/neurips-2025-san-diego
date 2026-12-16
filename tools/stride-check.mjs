import * as T from 'three'
import {readFile} from 'node:fs/promises'
import {moduleFor} from '../tests/load.mjs'
const {Footwork}=await moduleFor('src/world/footwork.ts')
const {Pedestrian,PersonalSpace,Lane}=await moduleFor('src/world/walking.ts')
const get=async fn=>JSON.parse(await readFile(fn,'utf8'))
const rigs=await get('content/foot-rigs.json'),records=await get('content/walkers.json'),spec=await get('src/world/motion.json')
const raw=await readFile('static/people/walking.bin')
const clips=[]
let at=0
const pose=(bytes,size,offset,rows)=>new T.DataTexture(new Uint16Array(bytes.buffer,bytes.byteOffset+offset,size*4*rows),size,rows,T.RGBAFormat,T.HalfFloatType)
for(const {model} of rigs.slice(0,4))clips.push(pose(await readFile('static/people/'+model+'.bin'),224,0,spec.walk[0]+72))
for(const {vertices} of records){
 clips.push(pose(raw,64,at,73))
 at+=73*256*2+vertices*8
}
const v=()=>new T.Vector3(),point=p=>v().fromArray(p)
const m=()=>new T.Matrix4()
const map={free:()=>true,clear:()=>true},fixed=new PersonalSpace()
const actor=(seed,radius,skin,size)=>({x:0,z:0,yaw:0,end:{x:0,z:5.706},skin,size,radius,seed})
const frame=m(),body=m(),a=v(),b=v(),k=v(),h=v(),f=v()
function flatten(data,cloth,side,state,out,log){
 const [thigh,calf,shoe]=cloth.bones
 const world=id=>frame.fromArray(data,id*16).premultiply(body)
 const foot=world(shoe)
 f.copy(cloth.ankle).applyMatrix4(foot)
 let lowest=1
 for(const p of cloth.sole)lowest=Math.min(lowest,a.copy(p).applyMatrix4(foot).y)
 a.copy(f)
 // Horizontal drift under the projected ankle. Use the flat
 // interval so that toe release is not misclassified as sliding.
 const delta=state.phase+side*.5,step=Math.floor(delta+.5),q=delta-step
 if(Math.abs(q)<=.106){
   if(out.step!==step){
      out.step=step;out.first=a.clone();out.yaw=state.yaw
   }
   const turn=Math.abs(Math.atan2(Math.sin(out.yaw-state.yaw),Math.cos(out.yaw-state.yaw)))
   const drift=Math.hypot(a.x-out.first.x,a.z-out.first.z)
   if(q>.079&&out.recorded!==step){
     const id=state.idle>.038?'stop':turn>.092?'curve':'walk'
     log[id].push(1000*drift);out.recorded=step
   }
 }
 const upper=world(thigh)
 h.copy(cloth.hip).applyMatrix4(upper)
 k.copy(cloth.knee).applyMatrix4(upper)
 const lower=world(calf)
 const joint=b.copy(cloth.knee).applyMatrix4(lower).distanceTo(k)
 const ankle=b.copy(cloth.ankle).applyMatrix4(lower).distanceTo(f)
 log.gap=Math.max(log.gap,joint,ankle)
 return lowest
}
const delta=()=>({walk:[],curve:[],stop:[],gap:0,air:-1,below:1,bad:0,timesteps:0})
function summary(log){
 const mm=n=>+(n*1000).toFixed(3)
 const out={open:mm(log.gap),low:mm(log.below),high:mm(log.air),bad:log.bad}
 for(const k of ['curve','walk','stop']){
   const a=log[k].sort((a,b)=>a-b)
   out[k]=[a.length,...[.5,.9,.99,1].map(p=>+(a[Math.floor(p*(a.length-1))]??0).toFixed(3))]
 }
 return out
}
const maxRig=rigs.length
export function testSteps({hz=60,n=20,quiet=false,radius=.531,stop=true}={}){
 const totals=[delta(),delta()],wr=new Footwork()
 for(let i=0;i<maxRig;i++){
   const palette=clips[i],width=palette.image.width*4
   const src=Float32Array.from(palette.image.data,x=>T.DataUtils.fromHalfFloat(x)).slice(0,(1+(width===896?98:0)+72)*width)
   const local=new Float32Array(width)
   const legs=rigs[i].legs.map(o=>({...o,hip:point(o.hip),knee:point(o.knee),ankle:point(o.ankle),sole:o.sole.map(point)}))
   const states=[[{},{}],[{},{}]],logs=[delta(),delta()]
   const w=new Pedestrian(new Lane(actor(.59+i*.273,radius,i<4?i:records[i-4].kind,.96+.074*(i%5)/4)))
   const scale=w.a.size,stretch=.918+(i%7)*.027
   for(let j=1;j<=hz*n;j++){
     const t=j/hz
     w.avoid=0
     w.brake=stop&&(t>2.4&&t<4.1||t>12.3&&t<13.67)?0:1
     w.advance(1/hz,t,map,fixed,{x:20,z:21})
     wr.begin()
     wr.write(w,i,palette,stretch)
     const f=w.phase%1*72,k=Math.floor(f),u=f-k,base=width===896?spec.walk[0]:1
     const start=width*(k+base),end=width*((k+1)%72+base)
     for(let h=0;h<width;h++)local[h]=((1-u)*src[start+h]+u*src[end+h])*(1-w.idle)+w.idle*src[h]
     body.makeRotationY(w.yaw).multiply(frame.makeRotationZ(w.tilt)).scale(a.set(scale*stretch,scale,scale)).setPosition(w.x,0,w.z)
     for(const v of [0,1]){
       const data=v?wr.texture.image.data:local
       const log=logs[v]
       const y=Math.min(...legs.map((leg,s)=>flatten(data,leg,s,w,states[v][s],log)))
       if(!Number.isFinite(y))throw Error('Invalid shoe height for rig '+i)
       log.air=Math.max(log.air,y);log.below=Math.min(log.below,y)
       if(y<-.002||y>.005)log.bad++
       log.timesteps++
     }
   }
   for(const j of [0,1]){
     const d=totals[j],l=logs[j]
     for(const k of ['walk','curve','stop'])d[k].push(...l[k])
     d.gap=Math.max(d.gap,l.gap);d.air=Math.max(d.air,l.air);d.below=Math.min(d.below,l.below);d.bad+=l.bad;d.timesteps+=l.timesteps
   }
   if(!quiet)console.log(i,JSON.stringify(summary(logs[1])))
 }
 if(!quiet)console.log('raw',JSON.stringify(summary(totals[0])),'\nsolved',JSON.stringify(summary(totals[1])))
 return totals.map(summary)
}
if(process.argv[1]?.endsWith('stride-check.mjs'))testSteps()
