// Bind-pose landmarks for the four CC0 conference presenters, in metres.
// All poses come from the same glTFs as the skinning palettes in people.mjs.
import {rig} from './rig.mjs'
import {cast} from './rig-face.mjs'
import {Matrix4} from 'three'
import {writeFileSync} from 'node:fs'
const data=[]
for(const name of cast){
 const r=await rig('sit-'+name),rest=r.pose(0)
 const marker=(i,bone)=>{
   if(r.bones[i].name!==bone)throw Error(name+' unexpected bone '+i+' '+r.bones[i].name)
   return r.world(bone).applyMatrix4(new Matrix4().fromArray(rest,i*16).invert()).toArray().map(n=>+n.toFixed(6))
 }
 data.push({
   neck:marker(50,'neck_01'),head:marker(51,'head'),
   arms:['l','r'].map((side,i)=>{
     const arm=i?30:10,finger=i?34:13
     const get=(id,key)=>marker(id,key+'_'+side)
     return {
       shoulder:get(arm,'upperarm'),elbow:get(arm+1,'lowerarm'),wrist:get(arm+2,'hand'),
       index:get(finger,'index_01'),middle:get(finger+3,'middle_01'),little:get(finger+6,'pinky_01')
     }
   })
 })
}
writeFileSync('content/presenter-bind.json',JSON.stringify(data)+'\n')
