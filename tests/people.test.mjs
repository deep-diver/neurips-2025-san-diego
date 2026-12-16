import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {moduleFor} from './load.mjs'
const {WorldMap,normalize,distance}=await moduleFor('src/space.ts')
const {Lane,PedestrianFlow}=await moduleFor('src/world/walking.ts')
const strides=JSON.parse(fs.readFileSync('src/world/strides.json'))
const motions=JSON.parse(fs.readFileSync('src/world/motion.json'))
const walker=(x,z,u,v,seed=0,skin=0,radius=.82)=>({x,z,yaw:Math.atan2(u-x,v-z),action:'walk',end:{x:u,z:v},radius,skin,size:1,seed})
test('Printed badges include a fitted pair of lanyards for every standing guest',()=>{
 const guests=JSON.parse(fs.readFileSync('content/guests.json'))
 const passes=JSON.parse(fs.readFileSync('content/passes.json'))
 assert.equal(guests.length,passes.length)
 for(const [i,{left,right,back,tag}] of passes.entries()){
   assert.ok(left.length>48&&left.length===right.length&&back.length>=12)
   assert.ok([...left,...right,...back,...tag].every(Number.isFinite))
   assert.ok(tag[1]>guests[i][1]*605&&tag[1]<guests[i][1]*719)
   assert.equal(left.at(-1),tag[2])
   assert.equal(right.at(-1),tag[2])
 }
})
const empty={x:100,z:100}
test('Clothed pedestrians have individual walking cycles, contact data and valid skin weights',()=>{
 const records=JSON.parse(fs.readFileSync('content/walkers.json'))
 const data=fs.readFileSync('static/people/walking.bin')
 assert.equal(new Set(records.map(r=>r.take)).size,19)
 assert.equal(new Set(records.map(r=>r.i)).size,19)
 let offset=0
 for(const {kind,vertices,stride,feet} of records){
  assert.equal(stride,strides[kind])
  assert.equal(feet.length,72)
  for(const f of feet){
   assert.equal(f.length,6)
   assert.ok(f.every(Number.isFinite))
   assert.ok(f[0]>41&&f[3]<-41&&Math.max(Math.abs(f[1]),Math.abs(f[4]))<480)
   assert.ok(Math.min(f[2],f[5])<3)
  }
  const frames=new Uint16Array(data.buffer,data.byteOffset+offset,73*16*16)
  for(const v of frames)assert.notEqual(v&0x7c00,0x7c00)
  offset+=frames.byteLength
  for(let j=0;j<vertices;j++,offset+=8){
    assert.ok(Math.max(data[offset],data[offset+1],data[offset+2],data[offset+3])<16)
    assert.equal(data[offset+4]+data[offset+5]+data[offset+6]+data[offset+7],255)
  }
 }
 assert.equal(offset,data.length)
})
test('Motion textures contain finite joint transforms for four individual walks',()=>{
 assert.equal(new Set(strides).size,4)
 for(const [i,name] of ['sam','maya','harper','jordan'].entries()){
   assert.ok(strides[i]>1.1&&strides[i]<1.52)
   const data=fs.readFileSync('static/people/'+name+'.bin')
   const frames=224*4*Math.max(...Object.values(motions).map(([start,n])=>start+n))
   const palette=new Uint16Array(data.buffer,data.byteOffset,frames)
   for(const value of palette)assert.ok((value&0x7c00)!==0x7c00,'nonfinite transformation')
   for(const [start,n] of Object.values(motions))for(let frame=1;frame<n;frame++){
    const j=(start+frame)*224*4
    assert.ok(palette.subarray(j,j+896).some((n,k)=>n!==palette[j-896+k]))
   }
   assert.ok(data.readUInt32LE(frames*2)>2000)
   for(const suffix of ['','-normal','-fine'])assert.ok(fs.statSync('static/people/'+name+suffix+'.webp').size>1024)
 }
})
test('Heading and step length remain continuous at both turns, including loop closure',()=>{
 for(let a of [walker(0,1,0,-16),walker(-1,4,8,-2),walker(-7,-11,-3,5)]){
  const lane=new Lane(a),d=.013
  let prev=lane.point(0,{})
  for(let i=1;i*d<lane.half*2.1;i++){
   const cur=lane.point(i*d,{})
   assert.ok(Math.abs(distance(prev,cur)-d)<.00001)
   assert.ok(Math.abs(normalize(cur.heading-prev.heading))<.02)
   assert.ok(lane.clearance(cur)<.00001)
   prev=cur
  }
 }
})
test('The gait follows actual ground distance including deceleration and avoidance',()=>{
 const map=new WorldMap('upper')
 const a=walker(-8,0,8,0),flow=new PedestrianFlow(map,[a])
 const p=flow.walkers[0],eye={x:0,z:-.82}
 let old={x:p.x,z:p.z},walked=0,min=Infinity
 for(let n=0;n<1700;n++){
   flow.update(n/60,eye)
   walked+=distance(p,old)
   min=Math.min(min,distance(p,eye))
   old.x=p.x;old.z=p.z
   assert.ok(Math.abs(walked-p.phase*strides[a.skin])<.00001)
 }
 assert.ok(min>.62&&walked>21)
})
test('Passers-by yield at a crossing without clipping a wall or remaining blocked',()=>{
 const map=new WorldMap('upper')
 map.add(-3.65,-2,3.6,.3)
 const a=walker(-8,0,8,0),b=walker(0,-8,0,8,0,2),blocked=walker(-3,-6,-3,5)
 const flow=new PedestrianFlow(map,[a,b,blocked])
 assert.deepEqual(flow.blocked,[blocked])
 const [p,q]=flow.walkers
 let min=Infinity
 for(let i=0;i<5100;i++){
   flow.update(i/30,empty)
   for(let w of [p,q])assert.ok(map.free(w,.32))
   min=Math.min(min,distance(p,q))
 }
 assert.ok(min>.55&&p.travel>124&&q.travel>124)
})
test('No big jumps after a suspended window resumes, independent of render frequency',()=>{
 for(const hz of [30,60,120]){
  const f=new PedestrianFlow(new WorldMap('ground'),[walker(0,-34,-59,-34)])
  const p=f.walkers[0]
  for(let i=0;i<=10*hz;i++)f.update(i/hz,empty)
  assert.ok(p.travel>10&&p.travel<11.1)
  const before=p.travel
  f.update(180,empty)
  assert.ok(p.travel-before<.33)
 }
})
test('Clothing data aligns with both levels of each character, with 21 fitted harnesses',()=>{
 const people=JSON.parse(fs.readFileSync('content/guests.json'))
 const glasses=JSON.parse(fs.readFileSync('content/glasses.json'))
 const packs=JSON.parse(fs.readFileSync('content/daypacks.json'))
 const masks=fs.readFileSync('static/people/attire.bin')
 assert.equal(people.length,glasses.length)
 assert.equal(people.length,packs.length)
 assert.equal(packs.filter(Boolean).length,21)
 let off=0
 for(const [i,[,height]] of people.entries()){
    const mesh=fs.readFileSync('static/people/guest'+i+'.glb')
    const doc=JSON.parse(mesh.subarray(20,20+mesh.readUInt32LE(12)))
    const count=masks.readUInt32LE(off)
    for(const {attributes} of doc.meshes[0].primitives)assert.equal(doc.accessors[attributes.POSITION].count,count)
    off+=4+count*4
    for(const ext of ['jpg','webp'])assert.ok(fs.statSync('static/people/close/'+i+'.'+ext).size>10000)
    const [x,y,z,a,w]=glasses[i]
    assert.ok(y*.001>height*.866&&y*.001<height)
    assert.ok(z>45&&z<168&&w>116&&w<174&&Math.abs(x)<50&&Math.abs(a)<220)
    if(!packs[i])continue
    const {stripes,mount}=packs[i]
    assert.equal(stripes.length,2)
    assert.ok(mount[2]<-130&&mount[2]>-310)
    for(const path of stripes){
       assert.ok(path.length>72&&path.length%3===0)
       assert.ok(path.every(Number.isInteger))
       const crest=.001*Math.max(...path.filter((_,j)=>j%3===1))
       assert.ok(crest<.858*height&&crest>.813*height,'strap must sit on the shoulder, guest '+i)
       for(let j=3;j<path.length;j+=3)assert.ok(Math.hypot(path[j]-path[j-3],path[j+1]-path[j-2],path[j+2]-path[j-1])<256)
    }
 }
 assert.equal(off,masks.length)
})
