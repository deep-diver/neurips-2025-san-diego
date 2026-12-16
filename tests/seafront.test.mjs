import test from 'node:test'
import assert from 'node:assert/strict'
import {moduleFor} from './load.mjs'
const {crossings,mezzanine,sideStart,sideAccess,topLength,topDrop,amphitheatre,amphZ,lowerStairs,quay,stairLength,dropAt,tread,waterfront,heightAt,westPath,eastPath,esplanade,mezzEdge,frontEdge,streetZ,parkside,baysideZone,lipAt,lookout}=await moduleFor('src/seafront.ts')
const {Road}=await moduleFor('src/traffic.ts')

test('the top flights and curved steps follow every landing at walking height',()=>{
 const arc=amphitheatre
 const positions=sideAccess.flatMap(c=>[-3.61,-.84,1,3.61].map(off=>t=>({x:c+off,z:sideStart-t})))
 for(let off=-7.97;off<8;off+=.528){
   const x=arc.x+off
   positions.push(t=>({x,z:amphZ(x,t)}))
 }
 for(const point of positions){
   let last=0
   for(let j=-100;j<=Math.ceil((topLength+1)*100);j++){
      const t=j/100,p=point(t),h=heightAt('upper',p)
      assert.ok(Math.abs(h-topDrop(t))<1e-7)
      assert.ok(h<=last+1e-7&&last-h<.007)
      assert.equal(heightAt('ground',p),0)
      last=h
   }
   assert.ok(Math.abs(last-mezzanine)<1e-7)
   assert.ok(!waterfront(point(-.21)))
   assert.equal(baysideZone(point(tread)),'mezzanine')
 }
 for(let i=-7;i<=7;i++){
   const x=lookout.x+i,z=lipAt(x)
   assert.equal(heightAt('upper',{x,z:z+.03}),0)
   assert.equal(heightAt('upper',{x,z:z-.03}),mezzanine)
 }
})
test('four lower flights meet both promenades with no gap at the curb',()=>{
 for(const {start,sign,end} of lowerStairs)for(const z of [mezzEdge-.55,frontEdge+.55,(mezzEdge+frontEdge)/2]){
   let prev=mezzanine
   for(let i=-100;i<Math.ceil((stairLength+1)*100);i++){
     const x=start+sign*i*.01,h=heightAt('upper',{x,z})
     assert.ok(Math.abs(h-dropAt(i*.01))<1e-7)
     assert.ok(prev+1e-6>=h&&prev-h<.007)
     if(i<0)assert.ok(Math.abs(h-mezzanine)<1e-6)
     if(i*.01>stairLength)assert.ok(Math.abs(h-quay)<1e-6)
     prev=h
   }
   assert.equal(baysideZone({x:start-sign,z}),'mezzanine')
   assert.equal(baysideZone({x:end+sign,z}),'promenade')
   assert.equal(heightAt('ground',{x:end,z}),0)
 }
 for(const x of [...crossings,westPath,eastPath]){
   for(let z=parkside+.1;z<frontEdge;z++)assert.equal(heightAt('upper',{x,z}),quay)
   assert.equal(heightAt('upper',{x,z:esplanade}),quay)
 }
})
test('drivers yield and queue on both sides before driving on',()=>{
 for(const x of crossings)for(const dir of [-1,1]){
   const lane=new Road(streetZ,392,crossings)
   const car=lane.add(x-dir*23,dir,6.25)
   const next=lane.add(x-dir*43,dir,6.43)
   for(let i=0;i<=480;i++){
     lane.advance(i/30,{x,z:streetZ+1})
     assert.ok((x-car.x)*dir>=5.29-.00001)
     assert.ok((car.x-next.x)*dir>=6.64)
   }
   assert.equal(car.speed,0)
   assert.equal(next.speed,0)
   assert.equal(car.braking,true)
   const travel=car.travel
   for(let i=481;i<=650;i++)lane.advance(i/30,{x:x-14,z:streetZ-9})
   assert.ok((car.x-x)*dir>10)
   assert.ok(next.speed>5.5)
   assert.equal(car.braking,false)
   assert.ok(Math.abs((car.x-x)*dir+5.29-(car.travel-travel))<1e-4)
 }
})

const {shaft,liftAt,liftStop,liftDuration}=await moduleFor('src/lift.ts')
test('the two through-car lifts cross thresholds with doors open and move with doors closed',()=>{
 for(const high of [false,true])for(const down of [false,true]){
   const s=shaft(high)
   const first=liftStop(s,down,false),last=liftStop(s,!down,true)
   assert.equal(heightAt('upper',first),down?s.top:s.base)
   assert.equal(heightAt('upper',last),down?s.base:s.top)
   let h=down?s.top:s.base
   for(let j=0;j<=liftDuration*120;j++){
     const p=liftAt(s,down,j/120)
     const {height,moving,upper,lower}=p.state
     assert.ok(Math.abs(height-h)<.027)
     assert.ok(Math.abs(height+1.656-p.y)<.0001)
     if(moving)assert.ok(upper+lower<1e-6)
     if(Math.abs(p.z-(s.z+s.depth))<.32)assert.ok(upper>.91)
     if(Math.abs(p.z-(s.z-s.depth))<.32)assert.ok(lower>.91)
     if(!j)assert.ok(Math.abs(first.z-p.z)<1e-6)
     if(j===liftDuration*120)assert.ok(Math.abs(last.z-p.z)<1e-6)
     h=height
   }
   assert.ok(Math.abs(h-heightAt('upper',last))<.0001)
 }
})

const {outdoorLunch}=await moduleFor('src/terrace-layout.ts')
const {zone,destinations}=await moduleFor('src/space.ts')
test('east lookout is on the public stair and all lunch tables clear pedestrian routes and lift',()=>{
 const {bridge}=destinations
 assert.equal(zone(bridge.floor,bridge),'bridge')
 const h=heightAt('upper',bridge)
 assert.ok(h>mezzanine&&h<0)
 const a=shaft(true),stop=liftStop(a,false,true),half=2.971*.5
 assert.equal(outdoorLunch.length,40)
 for(const seat of outdoorLunch){
   assert.equal(seat.y,mezzanine)
   for(const sx of [-1,1])for(const sz of [-1,1]){
     const point={x:seat.x+sx*half,z:seat.z+sz*half}
     assert.equal(heightAt('upper',point),mezzanine,'chair by '+seat.id)
   }
   assert.ok(Math.abs(seat.z+54.84)>half+1.977,'central aisle by '+seat.id)
   const dx=Math.abs(a.x-seat.x),dz=Math.abs(a.z-seat.z)
   assert.ok(dx>half+1.41||dz>half+a.depth,'lift by '+seat.id)
   assert.ok(dx>half+.59||seat.z<stop.z-half-.45,'landing by '+seat.id)
   for(const other of outdoorLunch.slice(seat.id+1)){
      const gap=Math.max(Math.abs(other.x-seat.x),Math.abs(other.z-seat.z))-half*2
      assert.ok(gap>.982,'tables '+seat.id+' and '+other.id)
   }
 }
})
