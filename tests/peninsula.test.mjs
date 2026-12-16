import test from 'node:test'
import assert from 'node:assert/strict'
import {moduleFor} from './load.mjs'
const {stepX,landingX,shellZ,stairOuter,stairInner,steps,stepRise,grassRise,advance,shoreline,coastLength,parking,lotLength}=await moduleFor('src/peninsula.ts')
const {onStairs,heightAt,quay,pierX,parkEdge,pierEdge,pierHalf}=await moduleFor('src/seafront.ts')

test('both Skyline Terrace stairs follow the same graded lawn to the stage',()=>{
 const grade=quay-.037
 for(const side of [-1,1])for(const margin of [.33,1.3,stairOuter-stairInner-.36]){
   const z=shellZ+side*(stairInner+margin)
   let h=grade
   for(let j=-1;j<=steps+1;j++){
     const p={x:stepX+(landingX-stepX)*(j/steps),z}
     const next=heightAt('upper',p)
     assert.ok(Math.abs(next-grade-stepRise*Math.min(steps,Math.max(0,j)))<.00001)
     assert.ok(Math.abs(next-h)<.164)
     assert.equal(onStairs(p),j>0&&j<steps)
     h=next
   }
   for(let j=0;j<620;j++){
     const x=landingX+j/10
     const next=heightAt('upper',{x,z})
     assert.ok(next<=h+.00001&&h-next<.0051)
     assert.ok(!onStairs({x,z}))
     assert.ok(Math.abs(grade+grassRise(x,z)-next)<1e-7)
     h=next
   }
   assert.ok(Math.abs(h-grade)<1e-7)
 }
})

test('surveyed edges carry continuous, metric offsets around the peninsula',()=>{
 for(const [path,length] of [[shoreline,coastLength],[parking,lotLength]]){
   let previous
   for(let d=0;d<=length;d+=.1){
     const p=advance(path,d),side=advance(path,d,-2.26)
     assert.ok(Math.abs(Math.hypot(p.x-side.x,p.z-side.z)-2.26)<1e-5)
     // On the small inside corner at the slip gate this parallel curve
     // covers up to 2.81 times the distance along the kerb.
     if(previous)assert.ok(Math.hypot(previous.x-side.x,previous.z-side.z)<(path===shoreline?.29:.124))
     previous=side
   }
 }
 const nearby=shoreline.filter(q=>Math.abs(q.x-pierX)<3.2&&q.z<parkEdge+5)
 assert.ok(nearby.length>=2)
 assert.ok(nearby.every(q=>Math.abs(q.z-parkEdge)<.013))
 assert.ok(Math.abs(2*pierHalf/.3048-300)<1e-6)
 assert.ok(Math.abs((parkEdge-pierEdge)/.3048-95)<1e-6)
})
