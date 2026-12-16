import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {moduleFor} from './load.mjs'
const {Program,paperKey,eventURL,videoURL,sessions,rooms}=await moduleFor('src/program.ts')
const read=file=>JSON.parse(fs.readFileSync('static/data/'+file+'.json','utf8'))
const c=new Program(read('program'),read('guides'))
const number=(items,key)=>new Set(items.map(x=>x[key])).size
test('San Diego inventory, correct day, unique session and board pairs',()=>{
  assert.equal(c.posters.length,5630)
  assert.equal(c.talks.length,87)
  assert.equal(number(c.posters,'id'),5630)
  assert.equal(number(c.talks,'id'),87)
  assert.equal(number(c.talks,'video'),87)
  assert.equal(number(c.posters,'number'),950)
  assert.equal(c.posters.filter(p=>p.image).length,4048)
  assert.equal(c.posters.filter(p=>p.award).length,7)
  assert.deepEqual(sessions.map(s=>c.inSession(s).length),[938,940,950,949,950,903])
  for(const s of sessions){
    const list=c.inSession(s)
    assert.equal(list.length,number(list,'number'))
    for(const r of rooms){
      const orals=c.inRoom(r,s)
      assert.equal(orals.length,s===4&&r==='C'?0:3)
      for(const t of orals){
        assert.equal(t.day,c.sessions[s].day)
        assert.equal(typeof t.video,'number')
        assert.equal(videoURL(t),'https://neurips.cc/virtual/2025/loc/san-diego/oral/'+t.id+'#presentation-embed-'+t.video)
      }
    }
  }
})
test('Every physical poster bay is used during the six San Diego sessions',async()=>{
 const {rowLengths,rowPlace}=await moduleFor('src/space.ts')
 const built=rowLengths.map(()=>new Set())
 for(const p of c.posters){
   const {row,col}=rowPlace(p.number)
   built[row].add(col)
 }
 for(let row=0;row<built.length;row++){
   assert.deepEqual([...built[row]].sort((a,b)=>a-b),Array.from({length:rowLengths[row]},(_,i)=>i))
 }
})
test('Each oral–poster relationship is reciprocal and titles match exactly',()=>{
  assert.equal(c.talks.filter(t=>!!t.poster).length,86)
  for(const t of c.talks){
    if(!t.poster){assert.equal(t.id,117680);continue}
    const p=c.byId.get(t.poster)
    assert.equal(p.talk,t.id)
    assert.equal(p.title,t.title)
    assert.equal(p.award,t.award)
  }
})
test('Every local reference is valid including all abstract chunks',()=>{
  const chunks=new Map()
  for(const p of [...c.posters,...c.talks]){
    assert.equal(p,c.find(paperKey(p)))
    assert.ok(p.title&&p.authors)
    assert.ok(eventURL(p).endsWith('/'+p.id))
    if(p.number){
      const id=Math.floor(p.id/250)
      if(!chunks.has(id))chunks.set(id,read('text-'+id))
      assert.ok(Object.hasOwn(chunks.get(id),p.id),'missing abstract '+p.id)
      if(p.preview)assert.ok(fs.existsSync('static/previews/'+p.id+'.webp'))
      if(p.cached)for(const suffix of ['','-sm'])assert.ok(fs.existsSync('static/posters/'+p.id+suffix+'.webp'))
    }
  }
  for(const s of sessions)if(c.sessions[s].atlas){
    assert.ok(fs.existsSync('static/previews/session-'+s+'.webp'))
    assert.equal(c.sessions[s].atlas,c.inSession(s).filter(p=>p.cached||p.preview).length)
  }
})
test('All Korean narrations include three ordered cues and duration matches MP3 size',()=>{
  const lines=fs.readFileSync('content/guides.txt','utf8').split('\n').filter(l=>l&&!l.startsWith('#')).map(s=>s.split('|'))
  assert.equal(lines.length,c.talks.length)
  assert.equal(Object.keys(c.guides).length,c.talks.length)
  for(const t of c.talks){
    const {title,lines:guide,times,length}=c.guides[t.id]
    assert.deepEqual([String(t.id),title,...guide],lines.find(row=>row[0]===String(t.id)))
    assert.equal(guide.length,3)
    assert.equal(times[0],0)
    assert.ok(times[1]>5&&times[2]-times[1]>5&&length-times[2]>5&&length<95)
    const {size}=fs.statSync('static/audio/talks/'+t.id+'.mp3')
    assert.ok(Math.abs(size/10000-length)<1,'unexpected MP3 length '+t.id)
  }
})
test('Search handles Korean keywords, exact position, and author',async()=>{
 const {query}=await moduleFor('src/ui/catalog.ts')
 const matches=query(c,c.posters,'#3610')
 assert.equal(matches.length,6)
 assert.equal(matches[0].id,119372)
 assert.ok(query(c,c.posters,'Bonnaire').some(p=>p.id===119372))
 assert.ok(query(c,c.posters,'강화학습').length>250)
 assert.ok(query(c,c.talks,'PlayerOne').some(t=>t.id===118938))
 assert.equal(query(c,c.posters,'#99999').length,0)
})

test('every entry links to a publication, including revised titles and journal entries',async()=>{
 const {articleURL,norm}=await moduleFor('src/program.ts')
 assert.equal(c.posters.filter(p=>p.publishedAs).length,47)
 for(const p of [...c.posters,...c.talks]){
   const url=new URL(articleURL(p))
   assert.equal(url.protocol,'https:')
   if(p.file){
     assert.equal(url.host,'proceedings.neurips.cc')
     assert.match(url.pathname,/^\/paper_files\/paper\/2025\/file\/[\da-f]{32}-Paper-(Conference|Datasets_and_Benchmarks_Track|Position_Paper_Track)\.pdf$/)
   }else if(p.track==='Journal')assert.ok(['projecteuclid.org','jmlr.org','doi.org','arxiv.org'].includes(url.host))
   else assert.equal(p.id,115472)
   if(p.publishedAs)assert.ok(c.match(p,[norm(p.publishedAs)]))
 }
 for(const t of c.talks){
   if(t.poster)assert.equal(articleURL(t),articleURL(c.byId.get(t.poster)))
 }
})

test('External author material is linked without changing the original availability flag',async()=>{
 const {hasPoster,originalSheet,authorOf}=await moduleFor('src/program.ts')
 const list=JSON.parse(fs.readFileSync('content/author-material.json','utf8'))
 for(const [id,r] of Object.entries(list)){
    const p=c.byId.get(Number(id))
    assert.equal(authorOf(p).source,r.source)
    assert.ok(r.source.startsWith('https://'))
    if(r.poster){
       assert.ok(p.cached&&hasPoster(p)&&!p.image)
       assert.equal(originalSheet(p),r.poster)
       assert.ok(r.poster.startsWith('https://')&&r.poster.endsWith('.pdf'))
    }
    if(r.slides)assert.ok(p.talk&&r.slides.startsWith('https://'))
 }
 assert.ok(c.byId.get(116474).cached&&c.byId.get(119279).cached)
})
