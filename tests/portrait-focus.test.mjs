import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene,DepthTexture} from 'three'
import {moduleFor} from './load.mjs'
const {zoomOptics,PortraitFocus}=await moduleFor('src/portrait-focus.ts')

test('zoom aperture stays proportional across resolutions and fades out on release',()=>{
 const [scale,focal,limit]=zoomOptics(34,1080)
 assert.ok(focal>.039&&focal<.040)
 assert.ok(limit>6&&limit<7)
 assert.ok(scale>6&&scale<7)
 const [larger,same,maximum]=zoomOptics(34,2160)
 assert.equal(larger,2*scale)
 assert.equal(maximum,2*limit)
 assert.equal(same,focal)
 assert.equal(zoomOptics(34,1080,5.24)[0],scale*.5)
 for(const fov of [36,41,47,50,53]){
  const [a,b,c]=zoomOptics(fov,1080)
  assert.ok(a>0&&a<scale&&b<focal&&c<limit)
 }
 assert.equal(zoomOptics(54,1080)[0],0)
 assert.equal(zoomOptics(64,1080)[2],0)
})

test('focus follows continuous motion and discards the meter on cuts, resize and release',()=>{
 const f=new PortraitFocus(),c=new PerspectiveCamera(34,1,.062,2130)
 const a=new Scene(),b=new Scene(),z=new DepthTexture(1201,803)
 assert.equal(f.enabled,false)
 f.setSize(1201,803)
 f.update(c,a,null,true)
 assert.equal(f.enabled,false)
 f.update(c,a,z,true)
 assert.equal(f.enabled,true)
 assert.deepEqual([f.blurred.width,f.blurred.height],[601,402])
 assert.equal(f.valid,false)
 f.valid=true
 c.position.x+=.12;c.rotation.y+=.025
 f.update(c,a,z,true)
 assert.equal(f.valid,true)
 for(const change of [()=>c.position.z+=2,()=>c.rotation.y+=.8]){
   change();f.update(c,a,z,true)
   assert.equal(f.valid,false)
   f.valid=true
 }
 f.update(c,b,z,true)
 assert.equal(f.valid,false)
 f.valid=true
 f.setSize(1519,851)
 assert.equal(f.valid,false)
 f.valid=true
 f.update(c,b,z,false)
 assert.equal(f.enabled,false)
 assert.equal(f.valid,false)
 c.fov=64
 f.update(c,b,z,true)
 assert.equal(f.enabled,false)
 f.release()
 assert.deepEqual([f.downsample.width,f.blurred.height],[1,1])
 f.dispose();z.dispose()
})
