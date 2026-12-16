import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {moduleFor} from './load.mjs'
const {Sightlines,throughLobby}=await moduleFor('src/world/sightlines.ts')
const {lobbyDoors,random}=await moduleFor('src/space.ts')
const eye=new T.Vector3(0,1.655,-7.1)
test('walls occlude the entire body, gaps retain partial silhouettes and feet are visible under boards',()=>{
 const c=new Sightlines()
 c.add(-3,-10,3,-10,0,2.42)
 c.add(-3,-4,3,-4,.761,1.978)
 c.update(eye)
 assert.equal(c.hidden(0,-14),true)
 assert.equal(c.hidden(0,-5),false)
 assert.equal(c.hidden(0,-2),false)
 assert.equal(c.hidden(0,6),true)
 assert.equal(c.hidden(5.73,-13),false)
 assert.equal(c.hidden(0,-9),false)
 c.update(new T.Vector3(0,1.078,-7))
 assert.equal(c.hidden(0,6),false)
})
test('occlusion at the angle wrap is conservative over the full visible height',()=>{
 const r=random(2067)
 let count=0
 for(let j=0;j<400;j++){
    const c=new Sightlines()
    const w=.32+r()*7,x=-.736-r()*5,z=eye.z+(r()-.5)*7
    const h=1.923+r()*.381,b=r()*.832
    c.add(x,z-w,x,z+w,b,h);c.update(eye)
    for(let i=0;i<57;i++){
      const dx=-.3-r()*49,dz=(r()-.5)*58,radius=.54+r()*.61
      if(!c.hidden(dx,eye.z+dz,radius))continue
      count++
      for(let n=0;n<24;n++){
        const a=n*Math.PI/12,s=x/(dx+radius*Math.cos(a))
        const intersection=eye.z+(dz+radius*Math.sin(a))*s
        assert.ok(s>0&&s<1&&intersection>z-w&&intersection<z+w)
        assert.ok(1.46-1.49*s>b&&1.81+.302*s<h)
      }
    }
 }
 assert.ok(count>1800)
})
test('a lobby door in the view always retains the street behind it',()=>{
 const cam=new T.PerspectiveCamera(64,1.58)
 cam.rotation.order='YXZ'
 const r=random(2025)
 for(let j=0;j<1500;j++){
   const door=lobbyDoors[j%lobbyDoors.length],x=door-37+r()*74,z=-1-r()*21
   cam.position.set(x,1.644,z)
   cam.aspect=.56+r()*2.39
   cam.fov=25+r()*43
   cam.rotation.set((r()-.5)*1.41,r()*Math.PI*2,0)
   if(throughLobby(cam))continue
   cam.updateProjectionMatrix()
   cam.updateMatrixWorld()
   for(const y of [.247,1.638,3.16])for(const offset of [-4.315,0,4.315]){
      const p=new T.Vector3(door+offset,y,0).project(cam)
      assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1)
   }
 }
})
