import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector4} from 'three'
import fs from 'node:fs'
import {moduleFor} from './load.mjs'

const {VocalTrack,phraseAt}=await moduleFor('src/voice.ts')
const {expressionAt,eyeLine}=await moduleFor('src/world/expression.ts')
const read=file=>JSON.parse(fs.readFileSync(file))
const guides=read('static/data/guides.json')
const talks=read('static/data/program.json').talks

test('All captions preserve the recorded script and share the slide clock',()=>{
  for(const {id} of talks){
    const g=guides[id],script=g.lines.join(' ')
    assert.ok(g.avatar>=0&&g.avatar<4)
    assert.equal(g.cues.map(([s])=>phraseAt(g,s)).join(' '),script)
    for(const t of g.times)assert.ok(g.cues.some(([s])=>s===t))
    let end=-1
    for(const [s,i,n] of g.cues){
      assert.ok(s>end&&s<g.length)
      assert.ok(n<=39&&n>0)
      assert.equal(phraseAt(g,s+.006),script.slice(i,i+n))
      end=s
    }
  }
})
test('Stage actors follow 87 recorded envelopes after a pause, seek, or a change of rooms',()=>{
  const voice=new VocalTrack()
  const data=fs.readFileSync('static/data/voices.bin')
  voice.parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
  for(const t of talks){
    const g=guides[t.id]
    let peak=0,round=0
    for(let time=0;time<g.length;time+=.029){
      voice.at(t,time)
      assert.equal(voice.room,t.room)
      assert.ok(voice.mouth>=0&&voice.mouth<=1&&voice.rounded>=0&&voice.rounded<=1)
      peak=Math.max(peak,voice.mouth);round=Math.max(round,voice.rounded)
    }
    assert.ok(peak>.9&&round>.226)
    for(const end of [...g.times.slice(1),g.length]){
      voice.at(t,end-.181)
      assert.equal(voice.mouth,0)
      assert.equal(voice.rounded,0)
    }
    voice.at(t,g.length*.245)
    const mark=[voice.mouth,voice.rounded]
    voice.at(t,-1);assert.equal(voice.mouth,0)
    voice.at(t,g.length*.245);assert.deepEqual([voice.mouth,voice.rounded],mark)
    voice.at(undefined,0);assert.equal(voice.room,undefined);assert.equal(voice.mouth,0)
  }
})
test('Blink and gaze run independently from gait, with jaw motion only during conversation',()=>{
  for(const seed of [0,.173,.711,31.876,88.74,99.955]){
    let was=0,closed=0,peak=0,blinks=0
    const listening=new Vector4(),speaking=new Vector4()
    for(let j=0;j<=1200;j++){
      const t=j/60
      expressionAt(t,seed,true,speaking)
      expressionAt(t,seed,false,listening)
      assert.equal(speaking.x,listening.x)
      assert.equal(listening.y,0)
      assert.ok(speaking.toArray().every(v=>v>=0&&v<=1))
      if(was<.9&&listening.x>=.9)blinks++
      was=listening.x;closed+=was
      peak=Math.max(peak,speaking.y)
      assert.ok(Math.abs(eyeLine(t,seed,.083))<=2.32)
    }
    assert.ok(blinks>=3&&blinks<13)
    assert.ok(closed/1200<.091&&peak>.64)
  }
})
test('The 28 eye pairs and continuous badge loops use each guest’s own measured surface',()=>{
 const profiles=read('content/portraits.json'),passes=read('content/passes.json')
 const guests=read('content/guests.json')
 assert.equal(profiles.length,28)
 for(const [i,{eyes}] of profiles.entries()){
    const [l,r]=eyes.map(e=>e.center)
    assert.ok(r[0]-l[0]>54&&r[0]-l[0]<74)
    assert.ok(Math.abs(r[1]-l[1])<4.2)
    assert.ok(guests[i][1]*1000-l[1]>83)
    const {left,right,back}=passes[i]
    assert.deepEqual(back.slice(0,3),left.slice(0,3))
    assert.deepEqual(back.slice(-3),right.slice(0,3))
    for(const line of [left,right,back])for(let j=3;j<line.length;j+=3){
       const d=Math.hypot(line[j]-line[j-3],line[j+1]-line[j-2],line[j+2]-line[j-1])
       assert.ok(d>1&&d<43)
    }
 }
})
