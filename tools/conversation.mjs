// Retarget two participants in a recorded explanation onto the conference
// rigs. All the adjustments are offline. Rendering needs a single joint
// palette lookup per influence, independently of the number of attendees.
import * as T from 'three'
import {cmu} from './cmu.mjs'
import {legSolve} from './gait.mjs'
const V=(...a)=>new T.Vector3(...a),M=()=>new T.Matrix4()
const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const diff=(a,b)=>a.clone().sub(b),aim=(a,b)=>new T.Quaternion().setFromUnitVectors(a.normalize(),b.normalize())
const around=(point,target,rot)=>M().makeRotationFromQuaternion(rot).setPosition(target.clone().sub(point.clone().applyQuaternion(rot)))
const place=(p,m)=>p.clone().applyMatrix4(m)
const {clamp,smoothstep}=T.MathUtils
const hip=m=>m.lhipjoint.clone().lerp(m.rhipjoint,.5)
const data={}
async function trial(id){
 if(data[id])return data[id]
 const {data:frames}=await cmu(id)
 const span=frames.reduce((r,m)=>r.add(diff(m.lclavicle,m.rclavicle)),V())
 const rot=Q(0,Math.atan2(span.z,span.x),0)
 for(const m of frames)for(const joint of Object.values(m))joint.applyQuaternion(rot)
 return data[id]=frames
}
export const conversation={
 idle:['18_08',2.615,6.21,99],
 talk:['18_08',9.182,6.16,114],
 discussion:['19_08',.47,4.6,92],
 lecture:['19_08',.56,13.38,248]
}
function trajectory(frames,start,length,n){
 // A cosine overlap keeps position and velocity continuous at the loop.
 const blend=Math.min(start*.84,.635)
 const first=Object.keys(frames[0])
 const smoothed=(t,key)=>{
  const d=t*120
  const f=Math.round(d),out=V()
  let sum=0
  for(let i=f-5;i<=f+5;i++){
   const w=Math.exp(-.172*(d-i)**2)
   out.addScaledVector(frames[clamp(i,0,frames.length-1)][key],w)
   sum+=w
  }
  return out.multiplyScalar(1/sum)
 }
 const sequence=[]
 for(let i=0;i<n;i++){
  const phase=i/n*length
  const f=start+phase,weight=smoothstep(phase,length-blend,length)
  const at=k=>weight>0?smoothed(f,k).lerp(smoothed(f-length,k),weight):smoothed(f,k)
  sequence.push(Object.fromEntries(first.map(k=>[k,at(k)])))
 }
 return sequence
}
const mean=(frames,read)=>frames.reduce((r,m)=>r.add(read(m)),V()).multiplyScalar(1/frames.length)
const unit=(m,n,p)=>diff(m[n],m[p]).normalize()
function arms(m,ref,mat,chest,dir,s,waist,style,mirror){
 const id=mirror?(dir==='l'?'r':'l'):dir
 const joint=k=>ref[k+'_'+dir],set=(k,p)=>mat[k+'_'+dir]=p
 const upper=unit(m,id+'humerus',id+'clavicle')
 const lower=unit(m,id+'radius',id+'humerus')
 const palm=unit(m,id+'hand',id+'radius')
 if(mirror){upper.x*=-1;lower.x*=-1;palm.x*=-1}
 const origin=joint('upperarm'),baseElbow=joint('lowerarm'),baseHand=joint('hand')
 const pos=place(origin,chest)
 const a=origin.distanceTo(baseElbow),b=baseElbow.distanceTo(baseHand)
 const local=waist.clone().invert()
 const u=upper.applyQuaternion(local)
 const active=style==='lecture'
 // Accommodate thicker clothing, a lanyard, and differences in shoulder width.
 u.x=s*Math.max(.126,s*u.x*.877+.069)
 u.z=clamp(u.z+.024,-.229,.94)
 u.y=Math.min(active?.187:-.083,u.y)
 if(active){
   // A speaker standing at a lectern has less lateral clearance than
   // the two standing actors in this capture. Keep a fraction of the
   // high gestures, with the elbows tucked under the shoulders.
   const rise=smoothstep(u.y,-.98,.19)
   u.x*=1-.185*rise
   u.z+=.152*rise
   u.y=T.MathUtils.lerp(u.y,-.533,.978*rise)
 }
 u.normalize()
 const elbow=pos.clone().addScaledVector(u.applyQuaternion(waist),a)
 const v=lower.applyQuaternion(local)
 const crossing=clamp(s*v.x*-1,0,1)
 v.z=Math.max(v.z,.063+crossing*.48)
 v.y=Math.min(v.y,active?.792:.75)
 if(active)v.z+=.086+.163*smoothstep(v.y,.135,.811)
 if(v.z<.44)v.x=s*Math.max(-.107,s*v.x)
 v.normalize().applyQuaternion(waist)
 const wrist=elbow.clone().addScaledVector(v,b)
 const fore=aim(diff(baseHand,baseElbow),diff(wrist,elbow))
 const handDir=diff(joint('middle_01'),baseHand).normalize()
 const actual=handDir.clone().applyQuaternion(fore)
 const desired=v.clone().lerp(palm,.43).normalize()
 const target=aim(actual,desired)
 // Keep hand flexion within a relaxed speaking range.
 const bend=new T.Quaternion().slerp(target,Math.min(1,.44/Math.max(.01,target.angleTo(new T.Quaternion()))))
 const wristRot=bend.multiply(fore)
 const arm=aim(diff(baseElbow,origin),diff(elbow,pos))
 set('upperarm',around(origin,pos,arm))
 set('lowerarm',around(baseElbow,elbow,fore))
 set('lowerarm_prox',around(baseElbow,elbow,fore))
 set('hand',around(baseHand,wrist,wristRot))
}
export async function gesture(r,name,style){
 const [source,start,length,n]=conversation[style]
 const frames=trajectory(await trial(source),start,length,n)
 const base=r.pose(0)
 const ref=Object.fromEntries(r.bones.map(b=>[b.name,r.world(b.name)]))
 const transforms=r.bones.map((b,i)=>M().fromArray(base,i*16))
 const origin=ref.thigh_l.clone().lerp(ref.thigh_r,.5)
 const middle=mean(frames,hip)
 const torso=m=>diff(m.thorax,hip(m)).normalize()
 const baseTorso=mean(frames,torso)
 const baseHead=mean(frames,m=>unit(m,'head','lowerneck'))
 const result=[]
 const mirror=name==='harper'||name==='jordan',sign=mirror?-1:1
 const side=name==='maya'||name==='jordan'?1:-1
 const listener=style==='idle'
 for(const [i,m] of frames.entries()){
  const phase=i/n*Math.PI*2
  const p=diff(hip(m),middle)
  const span=unit(m,'lclavicle','rclavicle')
  const lean=torso(m).sub(baseTorso),head=unit(m,'head','lowerneck').sub(baseHead)
  const turn=-sign*Math.atan2(span.z,span.x)
  const tip=clamp(-lean.x*.83,-.123,.12)*sign
  const slope=clamp(sign*span.y*.306,-.065,.068)
  const pelvisRot=Q(0,turn*.184,tip*.18)
  const chestRot=Q(.025+lean.z*.755,turn*.75,tip+slope)
  const center=V(origin.x+clamp(p.x*.6,-.032,.032)*sign,origin.y-.017+clamp(p.y*.64,-.008,.01),origin.z+clamp(p.z*.51,-.025,.025))
  const mat={pelvis:around(origin,center,pelvisRot)}
  for(const [key,parent,f] of [['spine_01','pelvis',.45],['spine_02','spine_01',.71],['spine_03','spine_02',1]]){
   mat[key]=around(ref[key],place(ref[key],mat[parent]),pelvisRot.clone().slerp(chestRot,f))
  }
  const chest=mat.spine_03
  const nod=clamp(head.z*.76,-.23,.28)+(listener?.025*Math.sin(phase*6):0)
  const gaze=turn*.247+.117*Math.sin(phase*2)+.046*Math.sin(phase*3)
  for(const [key,parent,f] of [['neck_01','spine_03',.54],['head','neck_01',1]]){
   const q=Q(nod,gaze,clamp(-sign*head.x*.7,-.18,.18))
   mat[key]=around(ref[key],place(ref[key],mat[parent]),chestRot.clone().slerp(q,f))
  }
  for(const dir of ['l','r']){
   const s=dir==='l'?1:-1
   const thigh=ref['thigh_'+dir],k=ref['calf_'+dir],foot=ref['foot_'+dir]
   const hipPos=place(thigh,mat.pelvis)
   const footPos=V(s*(.136+.009*side),foot.y,side*s*.063)
   const knee=legSolve(hipPos,footPos,V(s*.186,0,1),thigh.distanceTo(k),k.distanceTo(foot))
   mat['thigh_'+dir]=around(thigh,hipPos,aim(diff(k,thigh),diff(knee,hipPos)))
   mat['calf_'+dir]=around(k,knee,aim(diff(foot,k),diff(footPos,knee)))
   mat['foot_'+dir]=mat['ball_'+dir]=around(foot,footPos,Q(0,s*.093,0))
   arms(m,ref,mat,chest,dir,s,chestRot,style,mirror)
  }
  const resolve=bone=>mat[bone.name]??(bone.parent?.isBone?resolve(bone.parent):M())
  for(const [j,bone] of r.bones.entries())result.push(...resolve(bone).clone().multiply(transforms[j]).elements)
 }
 return result
}
