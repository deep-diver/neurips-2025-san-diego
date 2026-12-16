import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moduleFor} from './load.mjs'

const {tables,serviceLine,serviceTents,receptions}=await moduleFor('src/reception.ts')
const {clatter,dinnerRoom}=await moduleFor('src/tableware.ts')

test('the evening plan preserves the main aisle and two side passages',()=>{
 assert.equal(tables.length,64)
 for(const [i,t] of tables.entries()){
    assert.ok(Math.abs(t.x)-1.53>3.56)
    for(const other of tables.slice(i+1)){
       assert.ok(Math.hypot(other.x-t.x,other.z-t.z)>5.4)
    }
 }
 assert.equal(serviceTents.length,2)
 for(const tent of serviceTents)assert.ok(Math.abs(tent.x)-tent.width/2>10)
 assert.equal(dinnerRoom(serviceLine.x,serviceLine.z).queue,1)
 for(const {place} of Object.values(receptions))assert.equal(dinnerRoom(place.x,place.z).indoor,1)
 assert.deepEqual(dinnerRoom(0,-47),{indoor:0,queue:0})
})

test('dish sounds have finite duration and a quiet release',()=>{
 for(let id=0;id<8;id++){
   const wave=clatter(id,48000)
   assert.ok(wave.length<48000&&wave.every(v=>Number.isFinite(v)&&Math.abs(v)<.835))
   assert.ok(wave.some(v=>v>.45))
   assert.ok(wave.slice(-100).every(v=>Math.abs(v)<.003))
 }
})

test('arm gestures retain shoe contact and the listeners’ facial features',()=>{
 const roster=JSON.parse(readFileSync('content/audience.json'))
 const ids=JSON.parse(readFileSync('content/dining.json'))
 assert.equal(ids.length,9)
 const arrays=['audience','table','chat'].map(id=>readFileSync('static/people/'+id+'.bin'))
 let start=0,at=0,cursor=0
 for(const {i,n,neck,typing} of roster){
   const q=new Int16Array(arrays[0].buffer,arrays[0].byteOffset+start,n*3)
   start+=n*10
   if(!ids.includes(i))continue
   assert.equal(ids[cursor++],i)
   assert.ok(!typing)
   const [p,r]=arrays.slice(1).map(a=>new Int16Array(a.buffer,a.byteOffset+at,n*3))
   at+=n*10
   let moved=0,sole=0,face=0
   for(let j=0;j<n*3;j+=3){
     const y=q[j+1]/16000
     const delta=Math.hypot(p[j]-r[j],p[j+1]-r[j+1],p[j+2]-r[j+2])/16000
     if(y<=.132)sole=Math.max(sole,delta)
     if(y>neck[1]*.001+.11)face=Math.max(face,delta)
     if(delta>.071)moved++
   }
   assert.ok(moved>24&&sole<.002&&face<.009,[i,moved,sole,face].join(' '))
 }
 assert.equal(cursor,ids.length)
 for(const a of arrays.slice(1))assert.equal(a.byteLength,at)
})

test('the wrist and serving spoon use one continuous looping track',()=>{
 const motion=JSON.parse(readFileSync('src/world/motion.json'))
 const data=readFileSync('static/people/service.bin')
 const values=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
 const n=motion.serve[1],stride=n+motion.carry[1]
 assert.equal(values.length,stride*11*4)
 assert.equal(motion.serve[0]+n,motion.carry[0])
 for(let k=0;k<4;k++){
   for(const [start,count] of [[0,n],[n,stride-n]]){
     let loaded=false,inPan=false,abovePlate=false
     for(let j=0;j<count;j++){
       const at=(k*stride+start+j)*11,next=(k*stride+start+(j+1)%count)*11
       const [x,y,z,u,v,w,dx,dy,dz,food,roll]=values.subarray(at,at+11)
       const shift=(i)=>values[at+i]-values[next+i]
       assert.ok(y>.997&&y<1.18&&z>.291&&z<.444&&Math.abs(x)<.231)
       assert.ok(Math.hypot(shift(0),shift(1),shift(2))<.009)
       if(start!==0){assert.equal(food,0);continue}
       assert.ok(Math.abs(Math.hypot(dx,dy,dz)-1)<.00001)
       assert.ok(Math.hypot(shift(3),shift(4),shift(5))<.032)
       if(food>.968)loaded=true
       if(v>1.184&&v<1.215&&w>.761&&Math.abs(u+.171)<.05)inPan=true
       if(Math.hypot(u-x,w-z)<.073&&v>y+.035&&v<y+.115&&Math.abs(roll)>.923)abovePlate=true
     }
     if(start===0)assert.ok(loaded&&inPan&&abovePlate)
   }
 }
})

test('the serving surfaces fit their plates, bowls and buffet pans',()=>{
 const mesh=JSON.parse(readFileSync('content/ingredients.json'))
 const bytes=readFileSync('static/materials/food.bin')
 const heights=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2)
 let count=0
 assert.equal(mesh.length,25)
 for(const {name,at,n,m,radius,depth,ox,oz,unit} of mesh){
   assert.equal(at,count)
   count+=(n+1)*(m+1)
   const h=heights.subarray(at,count)
   assert.ok(Math.max(...h)>(name.startsWith('spoon')?558:1380)&&Math.min(...h)>=0&&Math.max(...h)<6600,name)
   assert.ok(ox-radius*unit>0&&ox+radius*unit<2048)
   assert.ok(oz-depth*unit>0&&oz+depth*unit<2048)
 }
 assert.equal(count,heights.length)
})
