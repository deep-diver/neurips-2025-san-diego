import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {moduleFor} from './load.mjs'
const cat=JSON.parse(fs.readFileSync('static/data/program.json','utf8'))
const {rowTopics,printLayout,sheetFit,printLimit,numberX,numberW,boardWidth,boardHeight,boardY}=await moduleFor('src/notice.ts')
const {rowCount}=await moduleFor('src/space.ts')
test('All printed extents fit 8 ft × 4 ft display boards and leave the number uncovered',()=>{
 assert.ok(Math.abs(boardWidth-2.4384)<1e-6)
 assert.ok(Math.abs(boardHeight-1.2192)<1e-6)
 for(const p of cat.posters){
    const {x,y,w,h,angle}=printLayout(p)
    const dx=.5*(w*Math.cos(angle)+h*Math.abs(Math.sin(angle)))
    const dy=.5*(h*Math.cos(angle)+w*Math.abs(Math.sin(angle)))
    assert.ok(Math.abs(x)+dx<boardWidth*.5-.03,'width '+p.id)
    assert.ok(x+dx<numberX-.5*numberW,'number '+p.id)
    assert.ok(Math.abs(y-boardY)+dy<boardHeight*.5-.03,'height '+p.id)
    if(p.kind==='spotlight')assert.ok(x+dx<.803,'spotlight '+p.id)
 }
})
test('Session-specific topic signs, spotlight pennants and oral tags',()=>{
 const rows=Object.keys(cat.sessions).map(Number).map(s=>{
    const papers=cat.posters.filter(p=>p.session===s)
    const names=rowTopics(papers,rowCount)
    assert.equal(names.length,rowCount)
    assert.ok(names.every(t=>t.length>2))
    assert.ok(papers.filter(p=>p.kind==='spotlight').length<200)
    assert.ok(papers.filter(p=>p.kind==='oral').length<64)
    return names
 })
 assert.equal(rows[0][2],'Probabilistic Methods')
 assert.equal(rows[0][17],'Deep Learning')
 assert.equal(rows[0][16],'Deep Learning')
 assert.equal(rows[1][16],'Theory')
 const spotlight=cat.posters.find(p=>p.session===6&&p.number===505)
 assert.equal(spotlight.kind,'spotlight')
 assert.equal(spotlight.id,115210)
})
test('Every displayed paper has either a conference abstract or the labelled journal summary',async()=>{
 const {Program}=await moduleFor('src/program.ts')
 const program=new Program(cat,{})
 const groups=new Map()
 const missing=[]
 for(const p of cat.posters){
   const file='static/data/text-'+Math.floor(p.id/250)+'.json'
   if(!groups.has(file))groups.set(file,JSON.parse(fs.readFileSync(file)))
   if(!groups.get(file)[p.id])missing.push(p.id)
 }
 assert.deepEqual(missing,[122014])
 const txt=await program.abstract(program.byId.get(missing[0]))
 assert.match(txt,/^Journal summary/)
 assert.match(txt,/10\.1214\/25-AOS2514/)
})

test('Reading distance retains landscape, square and portrait aspect ratios at every resolution',()=>{
 for(const p of cat.posters.slice(0,50)){
   const layout=printLayout(p)
   for(const [iw,ih] of [[3000,2000],[2908,1460],[1600,2240],[1081,1081],[416,208]]){
    for(const cap of [0,1152,1792,3000]){
     const {w,h,width,height}=sheetFit(layout,iw,ih,cap)
     assert.ok(Math.abs(w/h-iw/ih)<1e-10)
     assert.ok(w<=layout.w+1e-10&&h<=layout.h+1e-10)
     assert.ok(Math.abs(w-layout.w)<1e-10||Math.abs(h-layout.h)<1e-10)
     assert.equal(Math.max(width,height),Math.min(cap||Infinity,Math.max(iw,ih)))
     assert.ok(width<=iw&&height<=ih)
    }
   }
 }
})
test('Resident print budgets limit texture memory during a walk and allow a step back',()=>{
 const ranks=(quality,distance=1.9)=>Array.from({length:4},(_,rank)=>printLimit(quality,rank,distance,false))
 assert.deepEqual(ranks('low'),[0,0,0,0])
 assert.deepEqual(ranks('medium'),[1152,0,0,0])
 assert.deepEqual(ranks('high'),[1792,1792,0,0])
 assert.deepEqual(ranks('ultra'),[3000,3000,0,0])
 assert.equal(printLimit('ultra',0,4,false),0)
 assert.equal(printLimit('ultra',0,4,true),3000)
 assert.equal(printLimit('ultra',0,4.6,true),0)
})
