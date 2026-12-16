import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {paths} from '../tools/identity.mjs'
import {moduleFor} from './load.mjs'

test('the UI, icon and physical signs preserve the two original conference paths',async()=>{
 const data=JSON.parse(readFileSync('content/identity.json','utf8'))
 assert.deepEqual(data.paths,paths)
 const svg=readFileSync('static/icon.svg','utf8')
 const symbol=readFileSync('static/identity/symbol.svg','utf8')
 for(const {d,color} of paths.slice(0,2))for(const file of [svg,symbol]){
   assert.ok(file.includes('d="'+d+'"'))
   assert.ok(file.includes('fill="'+color+'"'))
 }
 const {mark,fullLogo}=await moduleFor('src/world/identity.ts')
 const calls=[],factors=[]
 const save=globalThis.Path2D
 globalThis.Path2D=class Path{constructor(d){this.d=d}}
 try{
   const canvas={
     save(){},restore(){},translate(){},scale(a,b){factors.push([a,b])},
     fill(p,rule){calls.push({d:p.d,rule,color:this.fillStyle})}
   }
   fullLogo(canvas,88,41,140)
   assert.deepEqual(calls,paths)
   calls.length=0
   mark(canvas,57,113,92,'color')
   assert.deepEqual(calls,paths.slice(0,2))
   calls.length=0
   mark(canvas,729,38,23)
   assert.deepEqual(calls,paths.slice(0,2).map(q=>({...q,color:'#ffffff'})))
   for(const [a,b] of factors)assert.ok(a>0&&a===b)
 }finally{if(save)globalThis.Path2D=save;else delete globalThis.Path2D}
})
