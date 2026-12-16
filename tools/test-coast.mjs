// Walk every 10 cm sample of the outdoor stairs in both directions.
// Free samples must be connected at a walkable gradient. This guards
// against gaps where a straight collision box meets a curved mesh.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {moduleFor} from '../tests/load.mjs'

const {heightAt,upperEdge,driveNear}=await moduleFor('src/seafront.ts')
const {WorldMap}=await moduleFor('src/space.ts')
const scene=JSON.parse(await readFile('tmp/venues.json','utf8')).upper
const map=new WorldMap('upper')
for(const b of scene.walls)map.add((b.x1+b.x2)/2,(b.z1+b.z2)/2,b.x2-b.x1,b.z2-b.z1,b.height)
const {shellZ}=await moduleFor('src/peninsula.ts')
for(const [start,end,left,right] of [[driveNear,upperEdge+9,-68.9,69],[shellZ-23,shellZ+23,-34,36]]){
let bad=0,count=0,worst=0
for(let i=Math.floor(start*10);i<Math.ceil(end*10);i++){
 for(let j=left*10;j<right*10;j++){
   const p={x:j/10,z:i/10}
   if(!map.free(p))continue
   const height=heightAt('upper',p)
   for(const q of [{x:(j+1)/10,z:i/10},{x:p.x,z:(i+1)/10}]){
     if(!map.free(q))continue
     const d=Math.abs(height-heightAt('upper',q))
     if(d>.057){
        if(bad++<5)console.log('Abrupt change',p,q,d)
     }
     worst=Math.max(worst,d)
     count++
   }
 }
}
console.log(count,'adjacent free-space pairs, max grade',+(worst*10).toFixed(3))
assert.equal(bad,0)
}
