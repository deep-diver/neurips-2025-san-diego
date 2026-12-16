import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {moduleFor} from './load.mjs'
const {ViewSector}=await moduleFor('src/view-sector.ts')

test('yaw culling retains the projected view as the observer walks, looks around or zooms',()=>{
 const cam=new T.PerspectiveCamera(64,1,.062,2130)
 cam.rotation.order='YXZ'
 const q=new ViewSector(),p=new T.Vector3()
 const sample=()=>{
   cam.updateProjectionMatrix()
   cam.updateMatrixWorld()
   for(const x of [-1,0,1])for(const y of [-1,0,1]){
     for(const z of [-.5,.964,.999,.99993]){
        p.set(x,y,z).unproject(cam)
        assert.ok(q.includes(p.x,p.z,0),'culled a visible point at '+p.toArray())
     }
   }
 }
 for(const aspect of [.469,1,1.652,2.4,3.574])for(const pitch of [-1.31,-.778,-.201,.053,.253,.749,1.332])for(const fov of [16,31,45,64]){
    cam.position.set(12,3,-43)
    cam.aspect=aspect
    cam.fov=fov
    cam.rotation.set(pitch,2.343,.012)
    q.changed(cam,'high')
    sample()
    cam.position.z+=.728
    cam.rotation.y+=.056
    sample()
    assert.ok(q.changed(cam,'ultra'))
    assert.ok(!q.changed(cam,'ultra'))
    sample()
 }
})
test('the visibility margin retains the viewer and culls far seats behind the camera',()=>{
 const cam=new T.PerspectiveCamera(64,1.6)
 const q=new ViewSector()
 q.changed(cam,'')
 assert.ok(q.includes(.45,-1.12,.753))
 assert.ok(q.includes(.45,1.12,.753))
 assert.ok(!q.includes(1.63,9.24,.753))
 assert.ok(!q.includes(16.62,0,.753))
})
