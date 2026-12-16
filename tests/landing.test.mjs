import test from 'node:test'
import assert from 'node:assert/strict'
import {moduleFor} from './load.mjs'
const {crossingAt,crossingDuration,berth}=await moduleFor('src/crossing.ts')
const {pontoon:d,quay,ferryZ,gangway,heightAt,pontoonHeight}=await moduleFor('src/seafront.ts')
const {fifth,bendStart,bendEnd,streetHeight,streetAngle,parkWay,widthAt}=await moduleFor('src/marina-park-way.ts')
const {parking}=await moduleFor('src/peninsula.ts')
const {longBerths,longPiers,headPier,sidePier}=await moduleFor('src/berths.ts')
const {zone,destinations}=await moduleFor('src/space.ts')

test('marina, ferry entrance and walk-on pontoon have separate waypoints and continuous grade',()=>{
 for(const id of ['fifth','dock','landing'])assert.equal(zone('upper',destinations[id]),id)
 assert.equal(pontoonHeight(d.inner),quay)
 assert.equal(pontoonHeight(d.end),d.level)
 assert.ok(d.left<berth.x&&d.right>berth.x&&d.far>berth.z+2.71)
 assert.equal(heightAt('upper',gangway),quay)
 for(const z of [ferryZ-1,ferryZ,ferryZ+1]){
   let last=quay
   for(let x=d.inner+1;x>d.left;x-=.04){
      const y=heightAt('upper',{x,z})
      assert.ok(last>=y&&last-y<.008)
      last=y
   }
   assert.equal(last,d.level)
 }
 assert.equal(heightAt('upper',destinations.fifth),quay)
 assert.equal(heightAt('upper',destinations.dock),d.level)
})
test('Convention Way steering follows the road tangent and the curved park entrance meets the lot',()=>{
 for(let x=bendEnd-1;x<bendStart+1;x+=.17){
    const slope=(streetHeight(x+.001)-streetHeight(x-.001))/.002
    assert.ok(Math.abs(Math.atan(-slope)-streetAngle(x))<.0001)
 }
 const end=parkWay.at(-1)
 for(const f of ['x','z','nx','nz'])assert.ok(Math.abs(end[f]-parking[0][f])<1e-8)
 assert.equal(widthAt(end.dist),7.923)
 assert.equal(streetHeight(bendStart),0)
})
test('both ferry approaches clear the new floating pier, quay, pilings, yachts and former boathouse',()=>{
 const boxes=[
   ...longBerths.map(({x,z,length,width,yaw,name})=>({x,z,w:Math.abs(yaw)===Math.PI/2?width:length,h:Math.abs(yaw)===Math.PI/2?length:width,name})),
   ...longPiers.map(([x,l])=>({x,z:-103.588-l*.5,w:2.011,h:l,name:'finger'})),
   {x:-104.825,z:headPier,w:101.829,h:3.338,name:'promenade'},
   {x:sidePier,z:-115.867,w:2.643,h:26.892,name:'side slip'},
   {x:(d.left+d.right)*.5,z:(d.far+d.near)*.5,w:d.right-d.left,h:d.near-d.far,name:'dock'},
   {x:(d.right+d.end)*.5,z:ferryZ,w:d.end-d.right,h:2*d.half,name:'walkway'},
   {x:-68.716,z:-154.133,w:27.526,h:19.241,name:'boathouse'},
   {x:-83.806,z:-158.573,w:9.714,h:6.026,name:'porch'}
 ]
 for(let i=0;i<=Math.ceil(crossingDuration*25);i++){
   const p=crossingAt(i/25)
   if(p.z< -179)continue
   const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
   for(let j=0;j<=28;j++){
      const t=j/28,dist=-8.62+18.13*t,r=2.71*Math.sqrt(1-t**6)*(1-.082*(1-t)**12)
      for(const u of [-r,0,r]){
         const x=p.x+c*dist+s*u,z=p.z-s*dist+c*u
         if(z>fifth.edge-.37)assert.fail('struck the quay')
         for(const b of boxes){
           if(Math.abs(x-b.x)<b.w*.5+.313&&Math.abs(z-b.z)<b.h*.5+.313)
             assert.fail('too close to '+b.name+' at '+i/25+' s')
         }
      }
   }
 }
})

test('bayfront paths, inland turn and lawn steps meet the measured waterfront',async()=>{
 const {bayfront:p,streetEnd,inlandTurn,onBayfrontLawn}=await moduleFor('src/marina-park-way.ts')
 const {eastLimit}=await moduleFor('src/peninsula.ts')
 const {shorelineMix}=await moduleFor('src/foley.ts')
 const a=destinations.bayfront
 assert.equal(zone('upper',a),'bayfront')
 assert.ok(onBayfrontLawn(a.x,a.z))
 assert.ok(!onBayfrontLawn(a.x,fifth.edge+.512))
 for(let x=eastLimit+.28;x<fifth.west-1;x+=.179){
   const q={x,z:fifth.edge+3.461}
   assert.equal(zone('upper',q),x<=fifth.east?'bayfront':'fifth')
   assert.equal(heightAt('upper',q),quay)
 }
 for(let x=streetEnd;x<inlandTurn+2;x+=.119){
    const slope=(streetHeight(x+.001)-streetHeight(x-.001))/.002
    assert.ok(Math.abs(Math.atan(-slope)-streetAngle(x))<.0001)
 }
 for(const id of ['bayfront','fifth']){
    const x=id==='bayfront'?p.gate:-94
    const toward=shorelineMix(id,x,fifth.edge+2,0)
    const along=shorelineMix(id,x,fifth.edge+2,Math.PI/2)
    assert.ok(Math.abs(toward.pan)<.0001&&along.pan>.62)
 }
})
test('natural surfaces use dielectric materials, including in the shipped GLB data',async()=>{
 const {readFile}=await import('node:fs/promises')
 for(const file of ['city/garden','marina/landscape']){
   const b=await readFile(new URL('../static/'+file+'.glb',import.meta.url))
   const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
   assert.ok(gltf.materials.length)
   for(const m of gltf.materials){
     assert.equal(m.pbrMetallicRoughness.metallicFactor,0,m.name)
     assert.ok(m.pbrMetallicRoughness.roughnessFactor>.79)
   }
 }
})
