// Bind-space joints and the support surface of each shoe. The runtime can
// plant an arbitrarily oriented foot without approximating it by a capsule.
import * as T from 'three'
import {writeFile} from 'node:fs/promises'
import {rig} from './rig.mjs'
import {character} from './slices.mjs'
import {profiles,joints,bind,trials} from './binding.mjs'

const records=[]
function describe(model,names,point,shoes){
 const legs=[]
 for(const s of [1,-1]){
   const key=name=>name+(s===1?'_l':'_r')
   const bones=['thigh','calf','foot','ball'].map(x=>names.indexOf(key(x)))
   const [hip,knee,ankle]=bones.slice(0,3).map(i=>point(names[i]))
   const pts=shoes.filter(p=>p.x*s>.006&&p.y<.115)
   if(pts.length<27||bones.slice(0,3).some(i=>i<0))throw Error('Missing shoe on '+model)
   const hull=new Set()
   for(let p=-6;p<=9;p++)for(let j=-3;j<=3;j++){
     const d=new T.Vector3(j*.11,-1,p*.118)
     let best=-Infinity,vertex
     for(const q of pts){
       const score=q.dot(d)
       if(score>best){vertex=q;best=score}
     }
     hull.add(vertex)
   }
   const vec=p=>p.toArray().map(x=>Math.round(x*1e5)/1e5)
   legs.push({bones,hip:vec(hip),knee:vec(knee),ankle:vec(ankle),sole:[...hull].map(vec)})
 }
 records.push({model,legs})
}
for(const name of trials){
 const r=await rig('sit-'+name),shoes=[]
 for(const m of r.mesh)if(/shoes/i.test(m.name)){
    const pos=m.geometry.attributes.position
    for(let i=0;i<pos.count;i++)shoes.push(new T.Vector3().fromBufferAttribute(pos,i))
 }
 const names=r.bones.map(b=>b.name)
 describe(name,names,key=>new T.Vector3().setFromMatrixPosition(r.skeleton.boneInverses[names.indexOf(key)].clone().invert()),shoes)
}
for(const p of profiles){
 const c=await character(p[0])
 const {ref}=bind(c,p)
 describe('guest'+p[0],joints,key=>ref[key],c.pts)
}
await writeFile('content/foot-rigs.json',JSON.stringify(records)+'\n')
console.log('Walking rigs',records.length,'contact vertices',records.reduce((s,r)=>s+r.legs[0].sole.length+r.legs[1].sole.length,0))
