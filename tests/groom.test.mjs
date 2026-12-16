import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moduleFor} from './load.mjs'
import {character} from '../tools/slices.mjs'
import {actor,records} from '../tools/face-check.mjs'
import {surfaces} from '../tools/rig-face.mjs'
import sharp from 'sharp'

const {reflectionIndex,pupilInRoom,adaptIris}=await moduleFor('src/world/reflections.ts')
const {decodeStrips,contours}=await moduleFor('src/world/groom.ts')
const file=name=>new Uint8Array(readFileSync('static/people/'+name+'.bin')).buffer
const limits=({count,indices})=>{
 assert.equal(indices.length%3,0)
 for(const j of indices)assert.ok(j<count)
}
test('Scalp strips and temple curvature retain their bindings across UV seams',async()=>{
 const hair=decodeStrips(file('fringe')),heads=contours(file('crown'))
 const weights=new Uint16Array(file('fringe-weights'))
 let offset=0
 assert.equal(hair.length,28)
 assert.equal(heads.length,28)
 for(let id=0;id<28;id++){
    const {base,count,cut,index,points}=heads[id]
    const {tri,pts}=await character(id)
    assert.equal(pts.length,base)
    const skip=new Set(actor(id).skip)
    assert.ok(base+count+hair[id].count+records[id].n+256<65535)
    assert.ok(count>500)
    for(let j=0;j<cut.length;j++){
       assert.ok(!skip.has(cut[j])&&cut[j]*3<tri.length)
       if(j)assert.ok(cut[j]>cut[j-1])
    }
    const mids=new Map()
    for(let j=0;j<count;j++){
       const a=points.getUint16(j*8,true),b=points.getUint16(j*8+2,true)
       assert.ok(a<base&&b<base&&a!==b)
       const key=[a,b].map(k=>pts[k].toArray().map(x=>Math.round(x*1000000)).join(',')).sort().join('/')
       const delta=points.getUint32(j*8+4,true)
       if(mids.has(key))assert.equal(delta,mids.get(key))
       else mids.set(key,delta)
    }
    assert.equal(index.length/3-cut.length,2*mids.size)
    limits({count:base+count,indices:index})
    const part=hair[id]
    limits(part)
    assert.equal(part.count===0,id===15)
    for(let i=0;i<part.count;i++)assert.ok(weights[offset++]<base)
 }
 assert.equal(offset,weights.length)
})
test('Forehead samples follow the original parting and reject pale temple pixels',()=>{
 const samples=new Uint8Array(file('hairline'))
 assert.equal(samples.length,28*384*4)
 for(let id=0;id<28;id++){
    const colors=[]
    for(let x=0;x<384;x++){
       const k=4*(384*id+x)
       if(!samples[k])continue
       assert.ok(samples[k]>=84&&samples[k]<255)
       colors.push(samples[k+2])
    }
    if(id===15)assert.equal(colors.length,0) // knit cap
    else{
       assert.ok(colors.length>50)
       colors.sort((a,b)=>a-b)
       const q=colors[Math.floor(colors.length*.25)]
       assert.ok(colors.at(-1)<q*1.34+15,`head ${id}`)
    }
 }
})
test('The four full rigs and scalp hair share a 16-bit element buffer before adding the facial fringe',()=>{
 const hair=decodeStrips(file('groom'))
 assert.equal(hair.length,4)
 for(const [id,h] of hair.entries()){
    limits(h)
    assert.ok(h.count>0&&h.count+surfaces(id).list[2].n<65535)
 }
})
test('The two lid margins clear the pupil and have tapered, articulated lashes',()=>{
 const bytes=new Uint8Array(file('eyelids'))
 assert.equal(bytes.length,28*768*4)
 for(let i=0;i<28;i++){
    const head=actor(i)
    const lengths=[0,0]
    for(let j=0;j<384;j++){
       const p=4*(768*i+384+j)
       if(!bytes[p+2])continue
       assert.ok(bytes[p-1536]>0)
       assert.ok(bytes[p]>=bytes[p+1])
       lengths[Number(j>=192)]++
    }
    assert.ok(lengths.every(n=>n>45&&n<114),JSON.stringify({i,lengths}))
    const lashes=head.vertices.filter(v=>v.type===3)
    assert.equal(lashes.length%10,0)
    assert.ok(lashes.length>=1750)
    for(let k=0;k<lashes.length;k+=10){
       const a=lashes[k],b=lashes[k+9]
       const d=a.p.distanceTo(b.p)
       assert.ok(d>1&&d<11&&a.uv[0]===0&&b.uv[0]===1)
    }
 }
})
test('The light field covers every room and evening alternative',async()=>{
 const cases=[['sails'],['posters'],['expo'],['A'],['E'],['lobby'],['terrace'],['promenade',false,.86],['sails',true],['stairs']]
 assert.deepEqual(cases.map(params=>reflectionIndex(...params)),[0,1,2,3,4,5,6,7,8,9])
 const {width,height}=await sharp('static/people/reflections.webp').metadata()
 assert.equal(width*cases.length,height*2)
})

test('Each 3D whisker moves with one root, including when the jaw opens',async()=>{
 const {sections}=await moduleFor('src/world/beard.ts')
 const trims=sections(file('beards')),caps=contours(file('crown'))
 const strips=decodeStrips(file('fringe'))
 assert.equal(trims.size,8)
 for(const [id,{count,index,points}] of trims){
    const {base,count:cap}=caps[id]
    assert.ok(count+cap+base+strips[id].count+records[id].n+256<65535)
    assert.equal(count%7,0)
    assert.ok(count>=3000)
    limits({count,indices:index})
    let moving=0
    for(let i=0;i<count;i+=7){
       const p=20*i
       assert.ok(points.getUint16(p+12,true)<base)
       if(points.getInt8(p+18))moving++
       assert.equal(points.getUint8(p+9),0)
       assert.equal(points.getUint8(p+6*20+9),255)
       for(let k=1;k<7;k++)for(let j=12;j<20;j++)
          assert.equal(points.getUint8(p+j),points.getUint8(p+20*k+j))
    }
    assert.ok(moving>10)
 }
})

test('Lashes keep the two lids separate and individual brow hairs follow the facial motion',()=>{
 const list=decodeStrips(file('eye-fringe'))
 assert.equal(list.length,4)
 let fibres=0
 for(const part of list){
   limits(part)
   const {bytes,count,indices}=part
   assert.equal(count%7,0)
   assert.equal(indices.length,count/7*15)
   const amount=[0,0,0]
   for(let j=0;j<count;j+=7){
     const q=j*16,kind=bytes.getUint8(q+6)
     assert.ok(kind>=12&&kind<=14)
     amount[kind-12]++
     for(let u=0;u<7;u++){
       assert.equal(bytes.getUint8(q+u*16+6),kind)
       const k=q+u*16,blink=bytes.getInt8(k+8)
       const h=bytes.getInt16(k+2,true)/64+1500
       assert.ok(h>1440&&h<1760)
       if(kind===12)assert.ok(blink<0)
       if(kind===13)assert.ok(blink>0)
       if(kind===14)assert.equal(blink,0)
     }
     assert.equal(bytes.getUint16(q+14,true),0)
     if(kind!==14)assert.ok(bytes.getUint16(q+16*6+14,true)>0)
     fibres++
   }
   assert.ok(amount[0]>=140&&amount[1]>=60&&amount[2]>=250)
 }
 assert.equal(fibres,2184)
})

test('Brow fibres share their binding from root to tip and stay within the detail mesh budget',async()=>{
 const brows=decodeStrips(file('eyebrows')),hairs=decodeStrips(file('fringe')),caps=contours(file('crown'))
 const {sections}=await moduleFor('src/world/beard.ts')
 const trims=sections(file('beards'))
 assert.equal(brows.length,28)
 for(const [id,layer] of brows.entries()){
    const {bytes,count,indices}=layer
    const {base,count:head}=caps[id]
    const full=base+head+hairs[id].count+records[id].n+count+(trims.get(id)?.count??0)
    assert.ok(full<65535)
    assert.equal(count%7,0)
    assert.equal(count*15,indices.length*7)
    limits(layer)
    const types=[0,0]
    for(let j=0;j<count;j+=7){
       const at=j*16
       const source=bytes.getUint16(at+12,true),type=bytes.getUint8(at+15)
       assert.ok(source<base&&type<=1)
       types[type]++
       let taper=-1
       for(let i=0;i<7;i++){
          const b=at+i*16
          assert.equal(bytes.getUint16(b+12,true),source)
          assert.equal(bytes.getUint8(b+15),type)
          const length=Math.hypot(...[6,7,8].map(q=>bytes.getInt8(b+q)))
          assert.ok(Math.abs(length-127)<1.26)
          const t=bytes.getUint8(b+14)
          assert.ok(t>=taper)
          taper=t
       }
       assert.equal(taper,255)
    }
    assert.ok(types[0]>113)
    assert.equal(types[1]===0,id===15||id===18)
 }
})

test('Pupils respond to the light in each space without frame-rate jumps',()=>{
 const bright=pupilInRoom(6,0),dim=pupilInRoom(3,0)
 assert.ok(bright<pupilInRoom(1,0)&&pupilInRoom(1,0)<dim)
 for(let area=0;area<10;area++)for(let night of [0,.45,1]){
   const radius=pupilInRoom(area,night)
   assert.ok(radius>1.5&&radius<2.91)
 }
 for(let [start,target] of [[dim,bright],[bright,dim]]){
   for(let hz of [30,60,120]){
     let value=start
     for(let n=0;n<hz;n++)value=adaptIris(value,target,1/hz)
     assert.ok(value>bright&&value<dim)
     assert.ok(Math.abs(value-adaptIris(start,target,1))<1e-10)
   }
   assert.equal(adaptIris(start,target,Infinity),target)
 }
 assert.ok(dim-adaptIris(dim,bright,.32)>adaptIris(bright,dim,.32)-bright)
})
