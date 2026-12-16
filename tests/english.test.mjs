import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync,readFileSync} from 'node:fs'
import {moduleFor} from './load.mjs'

const read=path=>JSON.parse(readFileSync(path,'utf8'))
const {talks}=read('static/data/program.json')
const scripts=readFileSync('content/guides.en.txt','utf8').split('\n').filter(l=>/^\d/.test(l)).map(s=>s.split('|'))
const slides=read('content/diagrams.en.json'),original=read('content/diagrams.json')
const oralIds=talks.map(t=>String(t.id)).sort()
const {VocalTrack,phraseAt}=await moduleFor('src/voice.ts')
const {language,guideFile,speechFile,narration}=await moduleFor('src/language.ts')

test('English is the initial UI, audio, caption and room language',async()=>{
 assert.equal(language,'en')
 assert.equal(guideFile,'./data/guides.en.json')
 assert.equal(speechFile,'./data/voices.en.bin')
 assert.equal(narration(121422),'./audio/en/121422.mp3')
 assert.match(readFileSync('index.html','utf8'),/<html lang="en">/)
 const {destinations}=await moduleFor('src/space.ts')
 const {dayString}=await moduleFor('src/program.ts')
 assert.equal(dayString(3),'Wed, Dec 3')
 assert.equal(destinations.sails.name,'Sails Pavilion')
 for(const [key,{name,sub}] of Object.entries(destinations)){
    assert.doesNotMatch(name+sub,/[가-힣]/,key)
    assert.notEqual(name.toLowerCase(),sub.toLowerCase())
 }
})

test('Every oral has an English script and three labeled diagrams',()=>{
 assert.deepEqual(scripts.map(row=>row[0]).sort(),oralIds)
 assert.deepEqual(Object.keys(slides).sort(),oralIds)
 for(const [id,title,...lines] of scripts){
   assert.equal(lines.length,3,id)
   assert.ok(title.length>=6&&title.length<=80,id)
   assert.ok(lines.every(l=>l.split(' ').length>=12&&l.length<=405),id)
   const panel=slides[id]
   assert.equal(panel.length,5)
   assert.doesNotMatch([title,...lines,...panel].join(' '),/[가-힣]/,id)
   for(let i=0;i<3;i++){
     assert.equal(panel[i].split(' ')[0],original[id][i].split(' ')[0],id)
     assert.ok(panel[i].slice(panel[i].indexOf(' ')+1).length<=24,id)
   }
 }
})

test('English MP3s, slides, captions and articulation share one time base for all 87 talks',()=>{
 const all=read('static/data/guides.en.json')
 const bytes=readFileSync('static/data/voices.en.bin'),voice=new VocalTrack()
 const ko=read('static/data/guides.json')
 voice.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
 assert.equal(voice.rate,40)
 assert.equal(voice.tracks.size,talks.length)
 assert.deepEqual(Object.keys(all).sort(),oralIds)
 for(const t of talks){
   const id=String(t.id),g=all[id]
   assert.deepEqual([id,g.title,...g.lines],scripts.find(row=>row[0]===id))
   assert.equal(g.avatar,ko[id].avatar,id)
   assert.equal(g.times[0],0)
   assert.equal(g.times.length,3)
   assert.ok(g.times[1]>=3&&g.times[2]-g.times[1]>5&&g.length-g.times[2]>4&&g.length<95,id)
   assert.ok(Math.abs(statSync('static/audio/en/'+id+'.mp3').size/10000-g.length)<.4,id)
   const text=g.lines.join(' ')
   assert.equal(g.cues.map(([s])=>phraseAt(g,s)).join(' '),text,id)
   for(const section of g.times)assert.ok(g.cues.some(([s])=>s===section))
   let previous=-1
   for(const [s,i,n] of g.cues){
     assert.ok(s-previous>.2&&s<g.length&&n>0&&n<=60,id)
     assert.equal(phraseAt(g,s+.006),text.slice(i,i+n))
     previous=s
   }
   const curve=voice.tracks.get(t.id)
   assert.ok(Math.abs(curve.length/80-g.length)<.026,id)
   let open=0,round=0
   for(let i=0;i<curve.length;i+=2){
     voice.at(t,i/80)
     open=Math.max(open,voice.mouth)
     round=Math.max(round,voice.rounded)
   }
   assert.ok(open>.85&&round>.225,id)
   for(const end of [...g.times.slice(1),g.length]){
      voice.at(t,end-.181)
      assert.equal(voice.mouth,0,id)
      assert.equal(voice.rounded,0,id)
   }
 }
})

test('English articulations close the lips and keep the other mouth controls on the sound clock',()=>{
 const all=read('static/data/guides.en.json')
 const data=readFileSync('static/data/articulation.en.bin')
 const a=new VocalTrack()
 a.parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),6)
 assert.equal(a.rate,80)
 assert.equal(a.tracks.size,talks.length)
 const state=()=>[a.mouth,a.rounded,a.press,a.bite,a.tongue,a.wide]
 const silent=state()
 let count=0
 for(const t of talks){
    const g=all[t.id],curve=a.tracks.get(t.id)
    assert.ok(Math.abs(curve.length/(80*6)-g.length)<.026)
    const peak=[0,0,0,0,0,0]
    for(let i=0;i<curve.length/6;i++){
      a.at(t,i/80)
      const values=state()
      for(let j=0;j<6;j++){
         assert.ok(Math.abs(values[j]-curve[i*6+j]/255)<1e-9)
         peak[j]=Math.max(peak[j],values[j])
      }
      if(a.press>.9)assert.ok(a.mouth<.136)
      count++
    }
    assert.ok(peak.every(x=>x>.7))
    for(const end of [...g.times.slice(1),g.length]){
      a.at(t,end-.181)
      assert.deepEqual(state(),silent)
    }
 }
 assert.ok(count>270000)
 const p=talks.find(t=>t.id===118938)
 // "Imagine" starts with a short closed M before a broad vowel.
 a.at(p,.2)
 assert.ok(a.press>.94&&a.mouth<.04)
 a.at(p,.3)
 assert.ok(a.press<.04&&a.mouth>.86)
 const before=state()
 a.at(p,-1)
 assert.deepEqual(state(),silent)
 a.at(p,.3)
 assert.deepEqual(state(),before)
})
