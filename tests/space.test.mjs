import test from 'node:test'
import assert from 'node:assert/strict'
import {moduleFor} from './load.mjs'
const {WorldMap,bounds,random,normalize,distance,zone,roomAt,atPoster,rowPlace,destinations,positionInRoom,roomYaw}=await moduleFor('src/space.ts')
const {WalkGraph}=await moduleFor('src/path.ts')

test('Walking cannot tunnel through narrow partitions or cross floor bounds',()=>{
 const map=new WorldMap('ground')
 map.add(1,0,.09,15)
 const p={x:0,z:0}
 map.walk(p,13,2)
 assert.ok(p.x<.7)
 assert.ok(map.free(p))
 assert.ok(Math.abs(p.z-2)<.01)
 assert.equal(map.clear(p,{x:2,z:6}),false)
 map.walk(p,-222,0)
 assert.ok(p.x>-133&&p.x< -132.5&&map.free(p))
 map.add(-2,-2,1,2,.9)
 assert.ok(map.clear({x:-4,z:-2},{x:0,z:-2}))
 assert.ok(!map.clear({x:-4,z:-2},{x:0,z:-2},.27,0))
})
test('Wayfinding detours around booth corners and rejects unreachable goals',()=>{
 const map=new WorldMap('upper')
 map.add(0,0,.31,6)
 map.add(1.5,3,3,.3)
 let g=new WalkGraph(map)
 const start={x:-.62,z:2.98},goal={x:1.18,z:1.96}
 const route=g.route(start,goal)
 assert.ok(route.length>1)
 let p={...start}
 for(const next of route){
   map.walk(p,next.x-p.x,next.z-p.z)
   assert.ok(distance(p,next)<.01)
 }
 assert.deepEqual(g.route(start,{x:-7,z:2.34}),[{x:-7,z:2.34}])
 assert.equal(g.route(start,{x:0,z:0}),undefined)
 const {z1,z2}=bounds.upper
 map.add(0,(z1+z2)/2,.41,z2-z1)
 g=new WalkGraph(map)
 assert.equal(g.route(start,goal),undefined)
})
test('Diagonal motion follows the same corner clearance used by the graph',()=>{
 const map=new WorldMap('upper')
 map.add(-27,18.84,.21,2.32)
 const p={x:-30,z:23.5},goal={x:-27,z:16.48}
 assert.equal(map.clear(p,goal,.291,0),false)
 const path=new WalkGraph(map).route(p,goal)
 assert.ok(path.length>1)
 for(const b of path)map.walk(p,b.x-p.x,b.z-p.z)
 assert.ok(distance(p,goal)<.0001)
 map.add(-8,-4,.016,2)
 assert.ok(!map.clear({x:-8.05,z:-4},{x:-7.95,z:-4}))
})
test('Rooms map their local front to the correct stage on the correct floor',()=>{
 for(const [id,d] of Object.entries(destinations)){
  assert.equal(zone(d.floor,d),id)
  if(id.length>1)continue
  assert.equal(roomAt(d.floor,d),id)
  const stage=positionInRoom(id,0,-45)
  assert.ok(Math.abs(normalize(Math.atan2(d.x-stage.x,d.z-stage.z)-roomYaw(id)))<.01)
 }
})
test('Paper directions point at the matching side, on both faces of the board',()=>{
 for(const n of [100,201,1102,3610,5505,5019]){
   const a=atPoster(n),p=rowPlace(n)
   assert.ok(Math.abs(a.x-1.89*Math.sin(a.yaw)-p.x)<.001)
   assert.equal(a.z,p.z)
   assert.equal(zone(a.floor,a),'posters')
 }
 const a=random(521),b=random(521)
 for(let i=0;i<20;i++)assert.equal(a(),b())
})
