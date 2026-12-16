import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {moduleFor} from './load.mjs'
import {surfaces,cast} from '../tools/rig-face.mjs'

const {PosterGuide,presenter}=await moduleFor('src/poster-guide.ts')
const json=path=>JSON.parse(readFileSync(path))
const {posters,talks}=json('static/data/program.json')
const en=json('static/data/guides.en.json'),ko=json('static/data/guides.json')
const papers=posters.filter(p=>p.talk)
const talk=p=>talks.find(t=>t.id===p.talk)
const [first,n,duration]=json('src/world/motion.json').lecture
const palettes=cast.map(name=>{
 const buf=readFileSync('static/people/'+name+'.bin')
 return {image:{data:new Uint16Array(buf.buffer,buf.byteOffset,(first+n)*56*16),width:224}}
})
const y=new T.Vector3(0,1,0)
function model(s){
 const scale=new T.Vector3(s.size*(.91+.17*(s.seed%1)),s.size,s.size)
 return new T.Matrix4().compose(new T.Vector3(s.x,0,s.z),new T.Quaternion().setFromAxisAngle(y,s.yaw),scale)
}
function observer(guide,aspect,close){
 guide.portrait=close
 const a=guide.camera(aspect)
 const c=new T.PerspectiveCamera(a.fov,aspect,.025,300)
 c.position.set(a.x,a.height,a.z)
 c.rotation.set(a.pitch,a.yaw,0,'YXZ')
 c.updateMatrixWorld()
 return c
}
test('each San Diego guide uses the correct poster, session, and oral presenter in both languages',()=>{
 assert.equal(papers.length,86)
 assert.ok(papers.some(p=>p.session!==talk(p).session))
 for(const p of papers)for(const catalog of [en,ko]){
   const t=talk(p),g=catalog[t.id],guide=new PosterGuide(p,t,g),s=guide.speaker
   assert.equal(p.id,t.poster)
   assert.equal(s.skin,g.avatar)
   assert.equal(s.action,'talk')
   assert.equal(s.style,presenter(t,g).style)
   assert.ok(guide.inFront(s.x,s.z))
   const {x,z,dir}=guide.place
   assert.ok(!guide.inFront(x-.5*dir,z)&&!guide.inFront(x+.5*dir,z+dir*2.5))
 }
 assert.throws(()=>new PosterGuide(papers[0],talk(papers[1]),en[papers[1].talk]),/Mismatched/)
})

test('the measured eye joint is shared by both presenter detail levels',()=>{
 for(const [id,name] of cast.entries()){
    const {list}=surfaces(id)
    for(const i of [0,2]){
      const eyes=list[i].vertices.filter(v=>v.type===8)
      assert.ok(eyes.length>20,name)
      assert.ok(eyes.every(v=>v.joint[0]===51&&v.weight[0]===255),name)
    }
 }
})
test('the focus plane follows the eyes across gestures and camera orientations',()=>{
 const projected=new T.Vector3()
 const bounds={}
 for(const p of papers){
   const guide=new PosterGuide(p,talk(p),en[p.talk]),s=guide.speaker,world=model(s)
   for(const aspect of [320/669,390/844,720/768,1.6,16/9,2.2])for(const close of [false,true]){
      const key=(close?'portrait':'board')+' '+aspect.toFixed(2)
      const c=observer(guide,aspect,close)
      if(!close){
        const {x,z,dir}=guide.place
        for(const side of [-1,1])for(const y of [.79,1.92]){
          projected.set(x+.073*dir,y,z+side*1.176).project(c)
          assert.ok(Math.abs(projected.x)<1.003&&Math.abs(projected.y)<.965,key+' cropped '+projected.toArray())
        }
      }
      const limits=bounds[key]??=[1,-1,1,-1,5,0]
      for(let i=0;i<n;i++){
         const phase=i+(i%3===1?.436:0)
         guide.elapsed=duration*phase/n
         guide.address(palettes[s.skin],first+phase,first+(i+1)%n,world,c)
         projected.copy(guide.point).applyMatrix4(c.projectionMatrix)
         const {x,y}=projected
         limits[0]=Math.min(limits[0],x)
         limits[1]=Math.max(limits[1],x)
         limits[2]=Math.min(limits[2],y)
         limits[3]=Math.max(limits[3],y)
         limits[4]=Math.min(limits[4],guide.focus)
         limits[5]=Math.max(limits[5],guide.focus)
         assert.ok(Math.abs(guide.point.z+guide.focus)<1e-5)
      }
   }
 }
 if(process.env.SHOW_METRICS)for(const [key,b] of Object.entries(bounds))console.log(key,b.map(f=>f.toFixed(3)).join(' '))
 for(const [key,[left,right,bottom,top,near,far]] of Object.entries(bounds)){
   const close=key.startsWith('portrait')
   assert.ok(left>(close?-.53:-.89)&&right<(close?.53:.41)&&bottom>-.21&&top<.57,key)
   assert.ok(near>(close?.55:1.21)&&far<(close?1.52:2.81),key)
 }
})

test('the hands follow the wrists, clear the board and do not flip during an explanation',()=>{
 const bind=json('content/presenter-bind.json')
 const a=new T.Vector3(),b=a.clone(),tip=a.clone(),world=a.clone()
 const prior=[a.clone(),a.clone()],wristRot=[new T.Quaternion(),new T.Quaternion()]
 const rot=new T.Quaternion()
 for(const p of papers){
    const guide=new PosterGuide(p,talk(p),en[p.talk]),s=guide.speaker,instance=model(s)
    const r=bind[s.skin],hz=60
    let indicated=false
    for(let j=0;j<en[p.talk].length*hz;j++){
      const time=j/hz,phase=((time/duration*(.868+.197*(s.seed*.71%1))+s.seed)%1)*n
      guide.pose.sample(palettes[s.skin],first+phase,first+(Math.floor(phase)+1)%n,time)
      const joints=guide.pose.bones
      for(let i=0;i<2;i++){
        const k=i?30:10,arm=r.arms[i]
        const error=(v,id)=>a.fromArray(v).applyMatrix4(joints[id]).distanceTo(b.fromArray(v).applyMatrix4(joints[id+1]))
        assert.ok(error(arm.wrist,k+1)<.0001&&error(arm.elbow,k)<.0001)
        rot.setFromRotationMatrix(joints[k+2]).normalize()
        a.fromArray(arm.middle).applyMatrix4(joints[k+2])
        b.fromArray(arm.wrist).applyMatrix4(joints[k+2])
        tip.subVectors(a,b).normalize().multiplyScalar(.065).add(a)
        if(j){
          assert.ok(rot.angleTo(wristRot[i])<.16)
          assert.ok(tip.distanceTo(prior[i])*hz<4)
        }
        prior[i].copy(tip);wristRot[i].copy(rot)
        world.copy(tip).applyMatrix4(instance)
        const {x,z,dir}=guide.place
        assert.ok((world.x-x)*dir>.03&&Math.abs(world.z-z)<1.527)
        if(i===0&&guide.pose.reach>.91&&Math.abs(world.z-z)<.654)indicated=true
      }
    }
    assert.ok(indicated)
 }
})
