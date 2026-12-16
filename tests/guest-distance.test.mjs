import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {moduleFor} from './load.mjs'
import {actor,raster,visible} from '../tools/face-check.mjs'
import {character} from '../tools/slices.mjs'

const {decodeGuestLevels,guestLevels,tierOf,alternate,lighter}=await moduleFor('src/world/guest-detail.ts')
const bytes=new Uint8Array(readFileSync('static/people/distance.bin')).buffer
const list=decodeGuestLevels(bytes)

test('Middle distance meshes retain the seam, both lid margins and the speech opening',async()=>{
 assert.equal(list.length,28)
 for(const [id,{n,face,body,head,distant}] of list.entries()){
    const guest=actor(id),{pts,tri}=await character(id)
    assert.equal(n,pts.length)
    assert.equal(guest.vertices.length,face)
    assert.ok(body.length<5700*3&&head.length<=3500*3&&distant.length<3000*3)
    assert.ok(body.every(i=>i<n)&&head.every(i=>i<face)&&distant.every(i=>i<n))
    // The source UV islands can share positions, but their sample
    // points are not interchangeable. Connecting two islands would
    // introduce a stripe of a different material in the hair or face.
    const parent=Array.from({length:n},(_,j)=>j)
    const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]))
    for(let k=0;k<tri.length;k+=3){
       const p=root(tri[k])
       parent[root(tri[k+1])]=p
       parent[root(tri[k+2])]=p
    }
    for(const layer of [body,distant])for(let k=0;k<layer.length;k+=3){
       const p=root(layer[k])
       assert.equal(p,root(layer[k+1]),'UV break on model '+id)
       assert.equal(p,root(layer[k+2]),'UV break on model '+id)
    }
    const skin=new Set(head),boundary=new Set(body),used=new Set(guest.index)
    for(const [i,v] of guest.vertices.entries()){
       if(!v.edge||!used.has(i))continue
       assert.ok(skin.has(i))
       if(pts[v.source].y>0)assert.ok(boundary.has(v.source)||body.some(k=>pts[k].distanceToSquared(pts[v.source])<1e-12))
    }
    const g={...guest,index:head}
    const rest=visible(raster(g,{scale:3}))
    const shut=visible(raster(g,{blink:1,scale:3}))
    assert.ok(rest.eye.every(n=>n>80))
    assert.equal(shut.count[1],0,'Uncovered eye on '+id)
    const speak=visible(raster(g,{jaw:.45,smile:.417}))
    assert.ok(speak.count[6]>40,'Missing mouth on '+id)
 }
})
test('The camera and its blurred reflection use separate indices and preserve all instance state',()=>{
 const src=list[0],g=new T.BufferGeometry(),lod=new T.BufferGeometry()
 const count=src.n+12
 const p=new T.BufferAttribute(new Float32Array((count+src.face)*3),3)
 const motion=new T.InstancedBufferAttribute(new Float32Array(24),4)
 g.setAttribute('position',p)
 g.setAttribute('motion',motion)
 g.setIndex(new T.BufferAttribute(new Uint16Array(38000*3),1))
 lod.setIndex([2,0,1,src.n,src.n+1,src.n+2])
 guestLevels(g,lod,count,src)
 const a=new T.InstancedMesh(g,new T.MeshBasicMaterial(),6)
 const b=alternate(a)
 assert.equal(b.material,a.material)
 assert.equal(b.geometry.getAttribute('position'),p)
 assert.notEqual(b.geometry.getAttribute('motion').array,motion.array)
 assert.equal(b.geometry.index,lighter(g))
 const original=b.geometry.index
 b.onBeforeRender(null,null,{userData:{roughFloor:true}})
 assert.equal(b.geometry.index,lighter(lod))
 b.onAfterRender()
 assert.equal(b.geometry.index,original)
 assert.deepEqual(Array.from(b.geometry.index.array.slice(-3)),[src.n,src.n+1,src.n+2])
 assert.deepEqual([2,7,14,35].map(d=>tierOf(d*d,4**2,10**2,20**2)),[0,1,2,3])
 assert.throws(()=>decodeGuestLevels(bytes.slice(0,-100)))
})
