import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {moduleFor} from './load.mjs'
const {shorelineMix:mix}=await moduleFor('src/foley.ts')
test('The shore recedes indoors and changes side on a return walk',()=>{
 const promenade=mix('promenade',26,-85,Math.PI/2)
 const park=mix('park',-107,-281,Math.PI/2)
 const booth=mix('expo',120,-50,0)
 const left=mix('promenade',-49.7,-142,0)
 const right=mix('promenade',-12.35,-142,0)
 assert.ok(left.pan<-.5&&right.pan>.5)
 assert.ok(Math.abs(mix('promenade',-49.7,-142,Math.PI).pan-right.pan)<.0001)
 for(const k of ['docks','halyards','swell']){
   assert.equal(booth[k],0)
   assert.equal(mix('B',48,-15,0)[k],0)
   assert.ok(existsSync('static/audio/'+k+'.mp3'))
 }
 assert.ok(existsSync('static/audio/trainers.mp3'))
 assert.equal(park.halyards,0)
 assert.ok(promenade.halyards>park.halyards&&park.swell>promenade.swell)
})
