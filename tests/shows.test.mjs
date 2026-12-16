import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {moduleFor} from './load.mjs'
const {Program,rooms,sessions}=await moduleFor('src/program.ts')
const {RoomShows,introSeconds}=await moduleFor('src/shows.ts')
const {stageMix}=await moduleFor('src/pa.ts')
const read=x=>JSON.parse(fs.readFileSync('static/data/'+x+'.json','utf8'))
const catalog=new Program(read('program'),read('guides'))
test('29 room programs present all 87 talks with correct slides and wrap around',()=>{
 const seen=new Set()
 const stack=[]
 const s=new RoomShows(catalog,(r,p)=>stack.push(p))
 for(const session of sessions){
   s.setSession(session)
   for(const room of rooms){
     const list=catalog.inRoom(room,session)
     s.advance(room,0)
     if(!list.length){assert.equal(s.talk,undefined);continue}
     for(const t of list){
       seen.add(s.talk.id);assert.equal(s.talk.id,t.id)
       assert.equal(s.part,-1)
       stack.length=0
       const g=catalog.guides[t.id]
       s.advance(room,introSeconds+.1)
       assert.equal(s.part,0)
       for(const time of [...g.times.slice(1),g.length])s.advance(room,time+.04-s.elapsed)
       assert.deepEqual(stack,[0,1,2,-1])
     }
     assert.equal(s.talk.id,list[0].id)
   }
 }
 assert.equal(seen.size,87)
})
test('a manual selection takes priority and standing up suppresses a second voice',()=>{
 const s=new RoomShows(catalog,()=>{})
 s.setSession(5)
 const t=catalog.byTalk.get(118938)
 s.select(t)
 s.advance(t.room,1);s.advance(t.room,introSeconds+17)
 assert.equal(s.talk,t)
 assert.equal(s.elapsed,17)
 s.hold(t.room);s.advance(t.room,1)
 assert.equal(s.talk,undefined)
 s.advance(undefined,1);s.advance(t.room,1)
 assert.equal(s.talk,t)
 assert.equal(s.part,-1)
})
test('distance, direction and entrance affect the PA sound',()=>{
 for(const big of [true,false]){
   const door=stageMix(0,-30,0,0,big),seat=stageMix(0,-8,0,21,big)
   assert.ok(door.volume<seat.volume*.32)
   assert.ok(door.cutoff<seat.cutoff)
   assert.equal(seat.pan,0)
   const east=stageMix(10,-8,0,6,big),turn=stageMix(10,-8,Math.PI,6,big)
   assert.ok(east.pan>.45&&turn.pan<-.45)
 }
})

test('each talk has a unique explanatory figure and three renderable concepts',async()=>{
 const diagrams=JSON.parse(fs.readFileSync('content/diagrams.json','utf8'))
 const symbols=fs.readFileSync('src/world/figures.ts','utf8').matchAll(/case '([a-z]+)'/g)
 const types=new Set(Array.from(symbols,x=>x[1]))
 const used=new Set()
 assert.equal(Object.keys(diagrams).length,catalog.talks.length)
 for(const t of catalog.talks){
  const card=diagrams[t.id]
  assert.equal(card.length,5)
  for(const label of card.slice(0,3)){
    const icon=label.split(' ')[0]
    assert.ok(types.has(icon),label)
    assert.ok(label.length>icon.length+1)
    used.add(icon)
  }
  assert.ok(card[3].length>0&&card[4].length>0)
 }
 assert.equal(used.size,types.size)
 assert.equal(new Set(Object.values(diagrams).map(x=>x.join(' '))).size,catalog.talks.length)
})
