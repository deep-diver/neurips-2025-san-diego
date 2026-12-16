import test from 'node:test'
import assert from 'node:assert/strict'
import {moduleFor} from './load.mjs'
const {crossingAt,berth,crossingDuration,crossingLength,farLanding,Passage,onDeck}=await moduleFor('src/crossing.ts')
const {shipping,shipPosition}=await moduleFor('src/shipping.ts')
const {acrossX,acrossZ,islandEdge}=await moduleFor('src/channel.ts')
const {seaLevel}=await moduleFor('src/seafront.ts')
const {destinations,zone,distance}=await moduleFor('src/space.ts')
const {shoreline}=await moduleFor('src/peninsula.ts')

test('outbound and return are joined, with a standing start and no jump at the dock',()=>{
 assert.equal(zone('upper',destinations.landing),'landing')
 assert.equal(Math.round(crossingDuration),196)
 assert.ok(farLanding>92&&farLanding<104)
 let last=crossingAt(-86,0)
 assert.equal(last.speed,0);assert.equal(distance(last,berth),0)
 let path=0
 for(let i=1;i<=(crossingDuration+.02)*50;i++){
   const t=i/50
   const p=crossingAt(t)
   const d=distance(p,last)
   path+=d
   assert.ok(d<=.211)
   assert.ok(Math.abs(p.speed-last.speed)<=.011601)
   assert.ok(Math.abs(p.yaw-last.yaw)<.00351)
   assert.ok(Math.abs(p.roll-last.roll)<.0007)
   assert.ok(Math.abs(p.heave-seaLevel)<.086)
   const still=crossingAt(t,t,0)
   assert.ok(still.heave===seaLevel&&still.roll===0&&still.pitch===0)
   last=p
 }
 assert.ok(Math.abs(path-crossingLength)<.01)
 assert.ok(Math.abs(last.speed)<.0001)
 assert.ok(distance(last,berth)<.001)
})

test('the moving ferry clears shoreline, breakwaters, fixed boats and other vessels',()=>{
 assert.equal(shipping.length,15)
 const ferry={x:acrossX(403),z:acrossZ(-1077.33)}
 const endpoint={x:acrossX(414),z:acrossZ(-1082)}
 for(let i=0;i<=3920;i++){
   const p=crossingAt(i/20)
   assert.ok(p.z>islandEdge(p.x)+65)
   assert.ok(distance(p,ferry)>28)
   assert.ok(distance(p,endpoint)>22)
   for(const q of shoreline)assert.ok(distance(p,q)>15)
   const ships=shipping.map(ship=>shipPosition(ship,p.time))
   for(const [j,q] of ships.entries()){
     assert.ok(distance(p,q)>46)
     for(let k=0;k<j;k++)assert.ok(distance(q,ships[k])>21)
   }
 }
})

test('on deck, access around the stairs and wheelhouse cannot tunnel through the rails',()=>{
 const trip=new Passage()
 trip.advance(1,1,true)
 trip.paused=true
 trip.advance(1,2,true)
 assert.equal(trip.time,1)
 trip.rate=4;trip.paused=false
 trip.advance(2,3,true)
 assert.equal(trip.time,9)
 assert.equal(trip.advance(crossingDuration,4,true),true)
 trip.walk(0,-1)
 trip.walk(-19,0);assert.ok(trip.x>3.28)
 trip.walk(0,1.75);trip.walk(-23,0)
 assert.ok(trip.x< -6.27)
 trip.walk(0,-9);assert.ok(trip.z>1.39)
 trip.walk(2.71,0);trip.walk(0,-4)
 assert.ok(trip.z< -1.83)
 trip.walk(8.24,0);trip.walk(0,4)
 assert.ok(trip.x>4&&trip.z>1.613)
 trip.walk(-1.64,0)
 assert.ok(trip.x>2.41)
 for(let j=0;j<500;j++){
   trip.walk(Math.sin(125*j)*.89,Math.cos(64*j)*.74)
   assert.ok(onDeck(trip.x,trip.z))
 }
})

test('lookouts share one paused voyage and release back onto the walkable deck',()=>{
 const r=new Passage()
 r.approach()
 assert.ok(onDeck(r.x,r.z))
 assert.ok(r.time>92&&r.time<farLanding)
 assert.equal(r.landmark,'coronado')
 assert.ok(r.watch)
 const t=r.time
 r.paused=true;r.observe('bay')
 assert.ok(r.watch)
 r.advance(1,2,true)
 r.observe('coronado')
 assert.ok(r.watch)
 r.observe('coronado')
 assert.ok(!r.watch)
 assert.equal(r.time,t)
 assert.ok(r.pose.z< -610)
})

test('the beach, gangway and pier crowd follow the sloping shoreline and fixed deck',async()=>{
 const {islandLife,islandPose}=await moduleFor('src/world/island-life.ts')
 const {resortWidth,beachFraction}=await moduleFor('src/channel.ts')
 const people=islandLife()
 assert.ok(people.length>=95)
 assert.equal(people.filter(p=>p.aboard).length,14)
 assert.equal(people.filter(p=>p.lane).length,18)
 let onSand=0,onPromenade=0
 for(const p of people){
   if(p.aboard||p.trail)continue
   if(p.lane){
     let last
     for(let j=0;j<1800;j++){
       const phase=islandPose(j/10,p)
       assert.ok(phase>=0&&phase<1)
       if(last)assert.ok(Math.hypot(p.x-last.x,p.y-last.y,p.z-last.z)<.086)
       assert.ok(p.y>seaLevel+1.54&&p.y<seaLevel+1.703)
       last={x:p.x,y:p.y,z:p.z}
     }
   }else{
     const depth=islandEdge(p.x)-p.z,width=resortWidth(p.x)
     if(depth<=0)continue
     if(depth>=width){
       onPromenade++
       assert.ok(depth-width<3)
     }else{
       onSand++
       assert.ok(beachFraction(p.x)>.51)
       const rise=1.73-.068-2.221*((1-depth/width+.019)/1.258)**1.139
       assert.ok(Math.abs(rise+seaLevel-p.y)<.01)
     }
   }
 }
 assert.equal(onSand,24)
 assert.equal(onPromenade,24)
})

test('Western shoreline visitors walk the bends at constant stride speed on the paved path',async()=>{
 const {islandLife,islandPose}=await moduleFor('src/world/island-life.ts')
 const {tidalPath}=await moduleFor('src/tidelands.ts')
 const visitors=islandLife().filter(p=>p.trail)
 assert.equal(visitors.length,16)
 for(const p of visitors){
   let last
   for(let j=0;j<5200;j++){
      const phase=islandPose(j*.05,p)
      assert.ok(phase>=0&&phase<1)
      assert.ok(Math.abs(tidalPath(p.x)-p.z)<.91)
      assert.ok(Math.abs(p.y-seaLevel-1.777)<1e-6)
      if(last){
        const dx=p.x-last.x,dz=p.z-last.z
        assert.ok(Math.abs(Math.hypot(dx,dz)/.05-p.pace)<.021)
        assert.ok((dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))>.036)
      }
      last={x:p.x,z:p.z}
   }
 }
})
