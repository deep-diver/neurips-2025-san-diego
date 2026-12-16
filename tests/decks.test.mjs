import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import sharp from 'sharp'
import {slides} from '../tools/slide-sources.mjs'
import {moduleFor} from './load.mjs'
const {deckFor,deckPage,slideBox,slideNumber}=await moduleFor('src/decks.ts')
const approved=JSON.parse(readFileSync('content/decks.json','utf8'))
const index=JSON.parse(readFileSync('content/deck-pages.json','utf8'))

test('Every page belongs to a verified San Diego talk, includes a source and opens offline',async()=>{
 assert.deepEqual(Object.keys(index),Object.keys(approved))
 assert.deepEqual(readdirSync('static/decks').filter(s=>/^\d+$/.test(s)).sort(),Object.keys(index).sort())
 for(const [id,hash] of Object.entries(approved)){
   const talk=slides.find(s=>s.id===Number(id))
   assert.ok(talk,id)
   assert.match(hash,/^[a-f0-9]{64}$/)
   const {pages,url,conference}=deckFor(+id)
   assert.equal(url,talk.url)
   assert.equal(conference,talk.conference)
   assert.equal(new URL(url).protocol,'https:')
   assert.ok(Number.isInteger(pages)&&pages>0&&pages<176)
   const files=readdirSync('static/decks/'+id).filter(f=>f.endsWith('.webp'))
   assert.equal(files.length,pages)
   for(let i=1;i<=pages;i++){
     const path='static/'+deckPage(id,i)
     const {format,width,height}=await sharp(path).metadata()
     assert.equal(format,'webp')
     assert.ok(width>0&&height>0&&width<=2305&&height<=1585,path)
     assert.ok(width>=2303||height>=1583,path)
     const [x,y,w,h]=slideBox(width,height)
     assert.ok(x>=-1e-5&&y>=-1e-5&&x+w<=1600.0001&&y+h<=900.0001)
     assert.ok(Math.abs(w/h-width/height)<1e-6)
   }
 }
 assert.equal(deckFor(0),undefined)
})
test('Projector centers full PDF pages of different aspect ratios',()=>{
 assert.deepEqual(slideBox(1920,1080),[0,0,1600,900])
 assert.deepEqual(slideBox(1600,1200),[200,0,1200,900])
 assert.deepEqual(slideBox(400,400),[350,0,900,900])
 assert.deepEqual(slideBox(2000,500,800,600),[0,200,800,200])
})
test('Deep links and navigation stay in range at both ends of each deck',()=>{
 for(const [n,page] of [[NaN,1],[Infinity,1],[-300,1],[0,1],[1,1],[9.6,10],[26,26],[99,31]]){
   assert.equal(slideNumber(n,31),page)
   assert.equal(slideNumber(n,1),1)
 }
})
