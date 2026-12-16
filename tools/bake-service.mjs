// Insert or replace the two buffet clips after the seated clips. Vertices
// and indices are shared with all other motions and need no re-encoding.
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {DataUtils} from 'three'
import {rig} from './rig.mjs'
import {serve,hosts,serviceClips} from './buffet-poses.mjs'

const path='src/world/motion.json'
const motions=JSON.parse(await readFile(path,'utf8'))
const old=Math.max(...Object.values(motions).map(([start,n])=>start+n))
const head=motions.serve?.[0]??old
const row=56*16*2,tracks=[],pending=[]
assert.equal(head,motions.looking[0]+motions.looking[1])
for(const name of hosts){
 const r=await rig('sit-'+name)
 const file='static/people/'+name+'.bin',bytes=await readFile(file)
 assert(bytes.readUInt32LE(old*row)>256&&bytes.readUInt32LE(old*row)<65536)
 const parts=[bytes.subarray(0,head*row)]
 let start=head
 for(const clip of serviceClips){
   const [key,n,seconds]=clip
   const track=[],hands=[[],[]]
   const frames=serve(r,name,clip,track,({side,actual,delta})=>{
     assert(delta.length()<.003,'Unreachable wrist')
     hands[+(side<0)].push(actual)
   })
   for(const list of hands)for(let i=0;i<n;i++)
     assert(list[i].distanceTo(list[(i+1)%n])<.039,'Wrist discontinuity')
   assert.equal(frames.length,n*16*56)
   assert.equal(track.length,n*11)
   assert(track.every(Number.isFinite)&&frames.every(Number.isFinite))
   tracks.push(...track)
   parts.push(Buffer.from(Uint16Array.from(frames,DataUtils.toHalfFloat).buffer))
   motions[key]=[start,n,seconds]
   start+=n
 }
 parts.push(bytes.subarray(old*row))
 pending.push([file,Buffer.concat(parts)])
}
for(const [file,bytes] of pending)await writeFile(file,bytes)
await writeFile('static/people/service.bin',Buffer.from(Float32Array.from(tracks).buffer))
await writeFile(path,JSON.stringify(motions)+'\n')
console.log('Buffet service, calibrated frames:',tracks.length/11)
