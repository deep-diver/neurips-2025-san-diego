import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Vector4} from 'three'
import {moduleFor} from './load.mjs'
const {exchangeAt,conversations}=await moduleFor('src/world/discussion.ts')
const person=(x,z,yaw,action='stand',seed=2.786)=>({x,z,yaw,action,seed,size:1})
const primary=person(0,-.82,0,'talk',35.678)
const partner=person(.14,.76,Math.PI+.137)
const allow=()=>true

test('A face-to-face pair can take turns only when there is a clear view between them',()=>{
 const pair=conversations([primary,partner],allow)
 assert.equal(pair.size,2)
 assert.equal(pair.get(primary).other,partner)
 assert.equal(pair.get(partner).other,primary)
 assert.ok(pair.get(primary).lead&&!pair.get(partner).lead)
 assert.equal(conversations([primary,partner],p=>Math.abs(p.z)>.089).size,0)
 for(const override of [{room:'A'},{end:{x:7,z:6}},{action:'seat'},{size:0},{yaw:.25},{z:4.821}])
    assert.equal(conversations([primary,{...partner,...override}],allow).size,0)
 const third=person(-.51,.66,Math.PI-.184,'stand',37)
 const group=conversations([third,primary,partner],allow)
 assert.equal(group.size,2)
 assert.equal(group.get(primary).other,partner)
})

test('Talkers alternate, pause, smile and acknowledge replies across different frame rates',()=>{
 const p=new Vector4(),q=new Vector4(),r=new Vector4()
 for(let i=0;i<11;i++){
   const a={...primary,seed:i*2.131+.115},b={...partner,seed:i*3.28+.39}
   const pair=conversations([a,b],allow),first=pair.get(a),second=pair.get(b)
   let silence=0,answer=0,lead=0
   let nod=0,lift=0,jump=0
   const samples=[]
   for(let j=0;j<120*44;j++){
     const t=j/120
     r.copy(p)
     exchangeAt(t,a,first,p)
     exchangeAt(t,b,second,q)
     assert.equal(p.x*q.x,0)
     for(const u of [p,q]){
        assert.ok(u.x>=0&&u.x<=1&&u.y>=0&&u.y<=1)
        assert.ok(Math.abs(u.z)<.12&&Math.abs(u.w)<=.44)
     }
     if(j)jump=Math.max(jump,Math.abs(r.w-p.w),Math.abs(r.z-p.z))
     if(p.x>.05)lead++
     if(q.x>.05)answer++
     if(!p.x&&!q.x)silence++
     nod=Math.max(nod,p.z,q.z)
     lift=Math.max(lift,p.y,q.y)
     if(!(j%4))samples.push(p.toArray())
   }
   assert.ok(lead>690&&answer>590&&silence>175)
   assert.ok(nod>.04&&lift>.62)
   assert.ok(jump<.02,'jitter '+jump)
   for(const [j,s] of samples.entries())assert.deepEqual(exchangeAt(j/30,a,first,r).toArray(),s)
 }
})

test('Rounding, stretching and lip contact stay smooth and follow each conversation turn',()=>{
 const p=new Vector4(),q=new Vector4(),u=new Vector3(),v=new Vector3(),prev=new Vector3()
 const peak=new Vector3()
 let maxChange=0
 for(let i=0;i<30;i++){
   const a={...primary,seed:i*2.3387},b={...partner,seed:i*3.28+.39}
   const pair=conversations([a,b],allow)
   for(let j=0;j<4800;j++){
     prev.copy(u)
     exchangeAt(j/120,a,pair.get(a),p,u)
     exchangeAt(j/120,b,pair.get(b),q,v)
     if(j)maxChange=Math.max(maxChange,prev.distanceTo(u))
     assert.ok(u.x>=0&&u.y>=0&&u.z>=0)
     assert.equal(u.lengthSq()*v.lengthSq(),0)
     peak.max(u)
     if(j%60===0){
       exchangeAt(j/4/30,a,pair.get(a),q,v)
       assert.deepEqual(u,v)
     }
   }
 }
 assert.ok(peak.x>.71&&peak.y>.71&&peak.z>.86)
 assert.ok(maxChange<.225,'Sudden jump of '+maxChange)
})
