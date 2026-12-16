// ASF / AMC trajectories released for use in animation by the CMU Graphics
// Lab. The data used in this project was obtained from mocap.cs.cmu.edu.
// The database was created with funding from NSF EIA-0196217.
import {readFile} from 'node:fs/promises'
import {Vector3 as Vec, Quaternion, Euler} from 'three'
const PI=Math.PI,deg=PI/180,metre=.0254/.45
const rot=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x*deg,y*deg,z*deg,'ZYX'))
export async function cmu(trial){
 const folder='tmp/gait/',id=trial.slice(0,2)
 const asf=(await readFile(folder+id+'.asf','utf8')).replace(/\r/g,'')
 const amc=(await readFile(folder+trial+'.amc','utf8')).replace(/\r/g,'')
 const rig={}
 for(const block of asf.split(':bonedata')[1].split(':hierarchy')[0].split('begin').slice(1)){
   const fields={}
   for(const row of block.trim().split('\n')){
    const [f,...v]=row.trim().split(/\s+/)
    fields[f]=v
   }
   const name=fields.name[0]
   rig[name]={
    name,offset:new Vec(...fields.direction.map(Number)).multiplyScalar(Number(fields.length[0])*metre),
    basis:rot(...fields.axis.slice(0,3).map(Number)),dofs:fields.dof??[]
   }
 }
 const children={}
 for(const row of asf.split(':hierarchy')[1].split('begin')[1].split('end')[0].trim().split('\n')){
    const [p,...s]=row.trim().split(/\s+/)
    children[p]=s
 }
 const rows=[]
 let channels
 for(const row of amc.split('\n')){
    if(/^\d+/.test(row)){channels={};rows.push(channels)}
    else if(row.trim()&&channels){
     const [n,...v]=row.trim().split(/\s+/)
     channels[n]=v.map(Number)
    }
 }
 const data=rows.map(ch=>{
   const position={root:new Vec(...ch.root.slice(0,3)).multiplyScalar(metre)}
   const turn={root:rot(...ch.root.slice(3))}
   function update(parent){
     if(!children[parent])return
     for(const n of children[parent]){
       const {dofs,basis,offset}=rig[n],d=ch[n]||[]
       const r={rx:0,ry:0,rz:0}
       for(const [i,key] of dofs.entries())r[key]=d[i]
       turn[n]=turn[parent].clone().multiply(basis).multiply(rot(r.rx,r.ry,r.rz)).multiply(basis.clone().invert())
       position[n]=offset.clone().applyQuaternion(turn[n]).add(position[parent])
       update(n)
     }
   }
   update('root')
   return position
 })
 const meanDir=data.at(-1).root.clone().sub(data[0].root)
 const fix=new Quaternion().setFromAxisAngle(new Vec(0,1,0),-Math.atan2(meanDir.x,meanDir.z))
 for(const frame of data){
   for(const v of Object.values(frame))v.applyQuaternion(fix)
 }
 return {data,rig}
}
