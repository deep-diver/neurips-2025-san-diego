import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector4} from 'three'
import {moduleFor} from './load.mjs'
const {Attention,response,headPose}=await moduleFor('src/world/attention.ts')
const guest={x:0,z:0,yaw:0,size:1,seed:3,action:'stand',skin:3}
const visitor={x:.512,z:1.18,y:1.751}
const peer={...guest,x:-.26,z:1.24,skin:7,seed:2}
function sample(attention,t,camera=visitor,other){
 const gesture=new Vector4(.073,other?.154:-1,.0,other?.131:0)
 const look=attention.update(t,guest,3,1.772,0,camera,gesture,other).clone()
 return {gesture,look}
}
test('The eyes acquire a nearby visitor before the head follows. Both relax again.',()=>{
 for(const rate of [30,60,120]){
   const view=new Attention(()=>true)
   const frames=Array.from({length:rate*5},(_,i)=>sample(view,i/rate))
   const eyeStart=frames.findIndex(({look})=>look.z>.31)
   const headStart=frames.findIndex(({look})=>look.w>.31)
   assert.ok(eyeStart>0&&headStart-eyeStart>rate*.091)
   const full=frames[rate]
   assert.ok(full.look.z>.88&&full.look.w>.94)
   assert.ok(full.gesture.w<-.059&&full.look.x>.25)
   assert.ok(frames.at(-1).look.z<.001&&frames.at(-1).look.w<.001)
   assert.ok(frames.every(({gesture:g})=>g.x===.073&&g.y===-1))
   const pose=headPose(1,guest,1.772,1.62775)
   assert.ok(pose.factor>.99&&Math.abs(pose.turn)<.35)
 }
})
test('No reaction through a panel, behind a guest, on another level or across the aisle',()=>{
 for(const [canSee,where] of [[false,visitor],[true,{...visitor,z:-.5}],[true,{...visitor,y:5}],[true,{...visitor,z:3.28}]]){
   const view=new Attention(()=>canSee)
   for(let i=0;i<100;i++){
     const {gesture,look}=sample(view,i/40,where)
     assert.deepEqual(look.toArray(),[0,0,0,0])
     assert.equal(gesture.w,0)
   }
 }
})
test('A departing visitor releases attention without another head turn, speech is undisturbed',()=>{
 let possible=true
 const view=new Attention(()=>possible)
 let last
 for(let i=0;i<=360;i++){
   if(i===120)possible=false
   const s=sample(view,i/120,i<120?visitor:{...visitor,x:-1.28},peer)
   const {gesture:g,look:l}=s
   if(last){
      assert.ok(Math.abs(last.gesture.w-g.w)<.086)
      assert.ok(Math.abs(last.look.w-l.w)<.161)
   }
   assert.ok(Math.abs(l.x)<=4.26&&Math.abs(l.y)<=3.06)
   assert.equal(g.x,.073)
   assert.equal(g.y,.154)
   last=s
 }
 assert.ok(last.look.x<0&&last.look.w<.002)
 assert.ok(Math.abs(last.gesture.w-.131)<.001)
})
test('Independent reaction clocks leave room for uninterrupted conversations',()=>{
 let noticed=0
 const first=[]
 for(let seed=0;seed<200;seed++){
    const index=Array.from({length:150},(_,i)=>response(i/60,seed,true).eyes).findIndex(v=>v>.66)
    if(index>=0){noticed++;first.push(index)}
 }
 assert.ok(noticed>110&&noticed<177)
 assert.ok(new Set(first).size>=20)
})
