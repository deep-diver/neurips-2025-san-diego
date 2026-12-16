// Restore the exposed knuckles on the folded-arm guest. Use Maya's
// articulated hand in metres, align it to the opposite jacket sleeve
// and tuck the fingertips around the arm rather than painting them on.
import {writeFile} from 'node:fs/promises'
import {rig} from './rig.mjs'
import {MeshoptSimplifier as opt} from 'meshopt-lod'
import * as T from 'three'
import sharp from 'sharp'
const r=await rig('idle-maya')
r.pose(0)
const v=(...args)=>new T.Vector3(...args)
function axes(a,b){
 a.normalize();const c=v().crossVectors(a,b).normalize()
 return new T.Matrix4().makeBasis(a,v().crossVectors(c,a),c)
}
const {bones}=r
const w=r.world('hand_l')
const hand=axes(r.world('middle_01_l').sub(w),r.world('pinky_01_l').sub(r.world('index_01_l')))
const local=hand.invert()
function bend(p){
 p.sub(w).applyMatrix4(local)
 const x=p.x*.902,u=Math.min(x/.087,1),s=x-.087
 const y=p.y*.776,z=p.z*.923
 const X=-.042-x+(s>0?.186*s:0)+.056*y
 const tuck=T.MathUtils.smoothstep(-p.y,.032,.052)*T.MathUtils.smoothstep(-z,.012,.034)
 const Y=1.224+.048*(2*u-u*u)-.825*y+.306*z-.021*tuck
 const Z=.113+.046*(1-(1-u)**2)+y*.429+z*.995-(s>0?s*.356+s*s*5.11:0)-.013*tuck
 return v(X,Y,Z)
}
if(process.env.FIT)for (const b of bones.slice(12,28)) console.log(b.name,bend(r.world(b.name)).toArray().map(x=>Math.round(x*1000)).join(' '))
const m=r.mesh[6],g=m.geometry,idx=g.index.array
const {position,uv,skinIndex}=g.attributes
const pts=[]
for(let i=0;i<position.count;i++){
 const finger=bones[skinIndex.getX(i)]
 let inside=false
 for(let b=finger;b;b=b.parent)if(b.name==='hand_l'){inside=true;break}
 if(!inside)continue
 pts[i]=bend(m.localToWorld(m.applyBoneTransform(i,v().fromBufferAttribute(position,i))))
}
const tri=[]
for(let j=0;j<idx.length;j+=3)if(pts[idx[j]]&&pts[idx[j+1]]&&pts[idx[j+2]])tri.push(idx[j],idx[j+1],idx[j+2])
const out=new Float32Array(position.count*3)
pts.forEach((p,i)=>p.toArray(out,i*3))
await opt.ready
const indices=opt.simplify(Uint32Array.from(tri),out,3,3600,.013,['Prune'])[0]
const [remap,n]=opt.compactMesh(indices)
const {data,info}=await sharp(r.blobs[r.json.textures[8].source]).removeAlpha().raw().toBuffer({resolveWithObject:true})
const bytes=Buffer.alloc(8+n*12+indices.length*2)
bytes.writeUInt32LE(n,0);bytes.writeUInt32LE(indices.length,4)
for(const [i,id] of remap.entries()){
 if(id>=n)continue
 const p=pts[i],k=8+id*12
 for(let a=0;a<3;a++)bytes.writeInt16LE(Math.round(p.getComponent(a)*1e4),k+2*a)
 const u=Math.round(uv.getX(i)*(info.width-1)),y=Math.round(uv.getY(i)*(info.height-1))
 const shade=.743+.153*T.MathUtils.smoothstep(p.z,.093,.179)
 for(let a=0;a<3;a++)bytes[k+6+a]=Math.min(255,Math.round(data[(y*info.width+u)*3+a]*shade*[.989,1.015,1.027][a]))
}
for(const [i,id] of indices.entries())bytes.writeUInt16LE(id,8+n*12+i*2)
console.log(n,tri.length,indices.length,bytes.length)
await writeFile('static/people/cuff.bin',bytes)
