// Bind a selection of the clothed CC0 meshes without replacing their
// original surfaces. All units are metres. The skin shares the scanned UVs,
// near and distance index buffers, and the CMU foot contact solver.
import * as T from 'three'
import {writeFile,mkdir} from 'node:fs/promises'
import {walkCapture} from './gait.mjs'
import {character} from './slices.mjs'
import {profiles,trials,joints,takes,DY,bind,weights,forearms,smooth,pack} from './binding.mjs'
const vec=(...a)=>new T.Vector3(...a)
const segments=[],info=[],identity=new T.Matrix4().elements
const out=process.argv[2]||'static/people'
await mkdir(out,{recursive:true})
for(const p of profiles){
 const [i,kind,hip]=p,c=await character(i)
 const {pts,tri}=c
 const pose=bind(c,p)
 const arms=forearms(c,pose.arm)
 const w=smooth(pts,tri,pts.map((pt,j)=>weights(c,pose,hip,pt,arms[j])))
 const weights8=Uint8Array.from(w.flatMap(pack))
 const result=await walkCapture(trials[kind],pose.rig,72,pose.options)
 const data=joints.flatMap(()=>identity).concat(result.frames)
 const skin=Uint16Array.from(data,x=>T.DataUtils.toHalfFloat(x))
 if(data.some(x=>!Number.isFinite(x))||skin.length!==73*16*joints.length)throw Error('Invalid joint poses for '+i)
 const capsules=[]
 for(let f=0;f<72;f++){
    const mat=b=>new T.Matrix4().fromArray(data,(joints.length*(f+1)+b)*16)
    const feet=[]
    for(const [k,s] of [[8,'l'],[13,'r']]){
      const pitch=result.stats[f][s][4]
      const z=pitch<0?Math.max(-.043,.037+pitch*.364):Math.min(.142,.037+pitch*.205)
      const anchor=pose.ref['foot_'+s].clone().add(vec(0,-c.h*DY,z).applyAxisAngle(vec(0,1,0),pose.options.yaw[s])).applyMatrix4(mat(k))
      feet.push(...[anchor.x,anchor.z,result.stats[f][s][5]].map(x=>Math.round(x*1000)))
    }
    capsules.push(feet)
 }
 segments.push(Buffer.from(skin.buffer),Buffer.from(weights8.buffer))
 info.push({i,kind,take:takes[i][0],vertices:pts.length,stride:result.stride,feet:capsules})
 console.log(i,kind,pts.length,(Math.min(...result.stats.map(f=>f.height))).toFixed(3),Object.values(pose.arm).map(o=>o.reach).join('/'))
}
const bin=Buffer.concat(segments)
await writeFile(out+'/walking.bin',bin)
const description=JSON.stringify(info)
await writeFile(out==='static/people'?'content/walkers.json':out+'/walkers.json',description+'\n')
console.log('Walking guests:',info.length,bin.length,'bytes')
