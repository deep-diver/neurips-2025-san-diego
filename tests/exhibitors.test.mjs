import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {moduleFor} from './load.mjs'
const {booths,boothMap,matchingBooths,address,depthOf,widthOf}=await moduleFor('src/exhibitors.ts')
const {zone}=await moduleFor('src/space.ts')
const {posters}=JSON.parse(fs.readFileSync('static/data/program.json','utf8'))
const ids=new Set(posters.map(p=>p.id))
const coords=JSON.parse(fs.readFileSync('content/marks.json','utf8'))
test('San Diego exhibition map links public booth numbers to known exhibitors',()=>{
 assert.equal(booths.length,150)
 assert.equal(boothMap.size,booths.length)
 assert.equal(booths.filter(b=>b.estimated).length,12)
 for(const [key,name] of Object.entries({1103:'Apple',1533:'Google',1633:'Google',1139:'NVIDIA',1703:'Microsoft',1302:'Two Sigma',1309:'DRW',1709:'WRITER',625:'Mila',902:'Appen',622:'Arm',904:'Together AI',635:'Distyl'})){
   const booth=boothMap.get(key)
   assert.ok(!booth.estimated&&booth.name.includes(name))
   assert.deepEqual(matchingBooths('#'+key),[booth])
 }
 assert.deepEqual(matchingBooths('구글').map(b=>b.key),['1533','1633'])
 assert.ok(matchingBooths('네이버')[0].name.toLowerCase().includes('naver'))
 for(const b of booths){
   assert.ok(Number.isFinite(b.x+b.z+b.width+b.depth+b.yaw))
   assert.equal(zone(b.aim.floor,b.aim),'expo')
   for(const other of booths){
     if(b===other)continue
     const dx=Math.abs(b.x-other.x)-(widthOf(b)+widthOf(other))/2
     const dz=Math.abs(b.z-other.z)-(depthOf(b)+depthOf(other))/2
     assert.ok(Math.max(dx,dz)>-.04,b.key+' intersects '+other.key)
   }
   assert.match(b.url,/^https:\/\//)
   assert.doesNotMatch(b.url,/utm_/)
   assert.ok(Math.abs(b.x-b.aim.x)>=widthOf(b)/2||Math.abs(b.z-b.aim.z)>=depthOf(b)/2)
   assert.ok(Math.hypot((b.x-b.aim.x)*Math.cos(b.yaw)-(b.z-b.aim.z)*Math.sin(b.yaw))<.001)
   if(b.estimated)assert.equal(address(b),'Approximate location')
   const [x,y,w,h]=coords[b.i]
   assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=4096&&y+h<=4096)
 }
})
test('Exhibitor reading lists refer to unique, real San Diego posters',()=>{
 const linked=new Set()
 for(const b of booths.filter(b=>b.papers)){
  assert.ok(b.conference)
  assert.equal(new Set(b.papers).size,b.papers.length)
  for(const p of b.papers){
    assert.ok(ids.has(p))
    linked.add(p)
  }
 }
 assert.equal(linked.size,463)
 assert.equal(boothMap.get('1139').papers.length,51)
 assert.equal(boothMap.get('1703').papers.length,113)
 assert.ok(boothMap.get('1519').papers.includes(117215))
})
