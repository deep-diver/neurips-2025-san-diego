import test from 'node:test'
import assert from 'node:assert/strict'
import {moduleFor} from './load.mjs'

const {cityHeight,levelHeight,stairsPoint,grandAccess,midPoint,changeAtLanding,
 cityCoords,stairBase,join,stairX,cityOffsetZ,cityOffsetX,rails,upperX,topEdge}=await moduleFor('src/grand.ts')
const {heightAt}=await moduleFor('src/seafront.ts')
const {WorldMap,zone,destinations}=await moduleFor('src/space.ts')
const {tramAt,stations,period,approach}=await moduleFor('src/transit.ts')
test('The lobby passes underneath the outdoor stairs. Both frames share the landing and the eye height',()=>{
 const levels=['ground','upper']
 for(const f of levels){
   const map=new WorldMap(f)
   grandAccess(map)
   assert.ok(map.free(midPoint(f)))
   assert.ok(map.free(f==='ground'?destinations.city:destinations.stairs))
   const aim=midPoint(f)
   for(const shift of rails)assert.ok(!map.free({x:(f==='upper'?upperX:stairX)+shift,z:aim.z}))
   assert.equal(changeAtLanding(f,aim),undefined)
   const a={...aim,z:aim.z+(f==='upper'?.099:-.099)}
   const b=changeAtLanding(f,a)
   assert.ok(b&&b.floor!==f)
   assert.equal(changeAtLanding(b.floor,b),undefined)
   const q=cityCoords(f,a),r=cityCoords(b.floor,b)
   assert.ok(Math.hypot(q.x-r.x,q.z-r.z)<.000001)
   const h0=heightAt(f,a)+(f==='upper'?levelHeight:0)
   const h1=heightAt(b.floor,b)+(f==='upper'?0:levelHeight)
   assert.ok(Math.abs(h0-h1)<.000001)
 }
 assert.equal(heightAt('ground',{x:stairX,z:10}),0)
 assert.equal(zone('ground',{x:stairX,z:10}),'lobby')
 assert.equal(zone('upper',{x:upperX,z:34}),'stairs')
 assert.equal(zone('ground',{x:stairX,z:24}),'city')
 assert.ok(Math.abs(cityHeight(stairBase))<.000001)
 assert.ok(Math.abs(cityHeight(0)-levelHeight)<.000001)
 let prev=levelHeight
 for(let i=0;i<4363;i++){
   const z=i*.01
   const h=z>join?heightAt('ground',{x:stairX-1.43,z}):levelHeight+heightAt('upper',{x:upperX-1.43,z:z+cityOffsetZ})
   assert.ok(prev-h> -1e-5&&prev-h<.006)
   prev=h
 }
})
test('Trams brake for both platforms, open only at rest, and accelerate in the correct direction',()=>{
 for(const dir of [true,false]){
  const stops=new Set()
  let prev=tramAt(0,dir)
  for(let i=1;i<period*50;i++){
    const q=tramAt(i/50,dir)
    assert.ok((q.x-prev.x)*q.direction>=-1e-5)
    assert.ok(Math.abs(q.x-prev.x)<=approach/50+1e-6)
    assert.ok(Math.abs(q.speed-prev.speed)<.032)
    assert.ok(Math.abs(q.doors-prev.doors)<.024)
    if(q.doors>0){
      assert.equal(q.speed,0)
      assert.ok(stations.some(s=>s.x===q.x))
      stops.add(q.x)
    }
    prev=q
  }
  assert.equal(stops.size,stations.length)
 }
})
