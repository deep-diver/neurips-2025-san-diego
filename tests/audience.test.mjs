import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const guests=JSON.parse(readFileSync('content/audience.json','utf8'))
const data=readFileSync('static/people/audience.bin')
test('the seated clothing library has both shoes on the ground and a supported pelvis',()=>{
 assert.equal(guests.length,18)
 assert.equal(new Set(guests.map(g=>g.i)).size,guests.length)
 assert.equal(guests.filter(g=>g.typing).length,2)
 let offset=0
 for(const {i,n,torso,neck} of guests){
   assert.ok(n>9000&&torso.length===16&&neck[1]>1050)
   const p=new Int16Array(data.buffer,data.byteOffset+offset,n*3)
   const norm=new Int8Array(data.buffer,data.byteOffset+offset+n*6,n*4)
   let sole=[Infinity,Infinity],bottom=Infinity,top=-1
   for(let j=0;j<n;j++){
     const x=p[j*3]/16000,y=p[j*3+1]/16000,z=p[j*3+2]/16000
     const a=norm[j*4],b=norm[j*4+1],c=norm[j*4+2]
     assert.ok(Math.abs(a*a+b*b+c*c-127*127)<238)
     const side=x>0?0:1
     if(Math.abs(x)>.05)sole[side]=Math.min(sole[side],y)
     if(z<-.265&&z>-.48&&Math.abs(x)<.18&&y>.39)bottom=Math.min(bottom,y)
     top=Math.max(y,top)
   }
   assert.ok(top>1.257&&top<1.603,String(i))
   for(const shoe of sole)assert.ok(shoe>0&&shoe<.004,i+' shoe '+shoe)
   assert.ok(bottom>=.46&&bottom<=.534,i+' hip '+bottom)
   offset+=n*10
 }
 assert.equal(offset,data.byteLength)
})
