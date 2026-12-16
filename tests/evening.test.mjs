import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {moduleFor} from './load.mjs'

const {bakeField}=await moduleFor('src/world/lanterns.ts')
const {skyOrientation,horizontal,lunarFrame,frameAt}=await moduleFor('src/world/evening.ts')
const near=(value,ref,tol=1e-6)=>assert.ok(Math.abs(value-ref)<tol,`${value} != ${ref}`)
const fixture=(x,y,z,extra={})=>({x,y,z,beam:0,reach:5,color:0xffcf89,size:.13,power:4,...extra})

test('right ascension on the local meridian, east and north pole agree at each epoch',()=>{
 const east=horizontal(90,0),pole=horizontal(0,32.706)
 for(const t of [0,.5*Math.PI,1.576,3.582,-.635]){
   const matrix=skyOrientation(t)
   const sky=(ra,dec)=>new T.Vector3(Math.cos(ra)*Math.cos(dec),Math.sin(ra)*Math.cos(dec),Math.sin(dec)).applyMatrix3(matrix)
   near(sky(t,0).distanceTo(horizontal(180,90-32.706)),0)
   near(sky(t+Math.PI*.5,0).distanceTo(east),0)
   near(sky(t,Math.PI/2).distanceTo(pole),0)
   near(sky(t,32.706*Math.PI/180).y,1)
   near(Math.abs(matrix.determinant()),1)
 }
})
test('December evening observations follow San Diego sessions and the two receptions',()=>{
 for(let i=1;i<=6;i++){
    const day=3+Math.floor((i-1)/2)
    assert.equal(frameAt(true,i),'night'+day)
    assert.equal(frameAt(false,i),'dusk'+day)
    for(const dark of [false,true]){
       const {axis,right,up,diameter,record}=lunarFrame(frameAt(dark,i))
       near(axis.dot(right),0)
       near(axis.dot(up),0)
       near(right.dot(up),0)
       near(up.length(),1)
       assert.ok(diameter>.009&&diameter<.0101)
       assert.equal(record.frame===0,axis.y<0)
    }
 }
 assert.equal(frameAt(true,1,'welcome'),'welcome')
 assert.equal(frameAt(true,6,'farewell'),'farewell')
 near(Math.asin(lunarFrame('dusk4').axis.y)*180/Math.PI,7.442119)
 near(Math.asin(lunarFrame('night5').axis.y)*180/Math.PI,12.766432)
 assert.ok(lunarFrame('dusk5').axis.y<0)
})
test('compact light field packs distinct 12-bit indices, including aligned row boundaries',()=>{
 const lights=Array.from({length:2373},(_,j)=>fixture(-809,-11,-803,{power:j/10+.16,reach:3.91}))
 const {texture,cells,count,maxOverlap}=bakeField([...lights,fixture(0,3,0,{power:0})])
 assert.equal(count,lights.length)
 assert.equal(maxOverlap,lights.length)
 assert.ok(cells>0&&cells<24)
 const {data,width}=texture.image
 const selected=[]
 for(let i=0;i<2*width*304*4;i+=4){
    if(!data[i])continue
    const actual=[]
    for(let j=0;j<4;j++)actual.push(data[i+j]&4095,data[i+j]>>12)
    assert.deepEqual(actual,[2373,2372,2371,2370,2369,2368,2367,2366])
    selected.push(i)
 }
 assert.equal(selected.length,cells)
 for(const id of [1,2,width*.5-1,width*.5,width*.5+1,2373]){
   const entry=304*4*width*4+id*8
   near(data[entry],-809)
   near(data[entry+2],-803)
   near(data[entry+3],1/3.91**2)
   near(data[entry+4],(id-1)/10+.16,.0001)
 }
})
test('a recessed source lights surfaces while a signal occupies no shading cell',()=>{
 const {count,cells}=bakeField([fixture(0,0,0,{size:0}),fixture(-1,2,4,{power:0})])
 assert.equal(count,1)
 assert.ok(cells>=4)
 assert.throws(()=>bakeField(Array(4096).fill(fixture(0,0,0))),/overflow/)
})
