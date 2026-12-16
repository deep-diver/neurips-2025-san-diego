import {cmu} from './cmu.mjs'
import * as T from 'three'
// One cycle per body. Start and end are the same leg's mid-stance,
// measured at the hip crossing the ankle rather than at a noisy toe.
export const sources={
 sam:['07_01',90,220,1.343,.92,.067],
 maya:['16_15',167,308,1.167,1.17,.052],
 harper:['08_02',164,288,1.264,.81,.058],
 jordan:['35_01',42,175,1.398,1.25,.07]
}
const vec=(...a)=>new T.Vector3(...a)
const M=()=>new T.Matrix4()
const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const around=(p,at,r)=>M().makeRotationFromQuaternion(r).setPosition(at.clone().sub(p.clone().applyQuaternion(r)))
const clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp, smooth=T.MathUtils.smoothstep
const diff=(a,b)=>a.clone().sub(b)
const aim=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
const polar=(a,b)=>Math.atan2(a.z-b.z,a.x-b.x)
const angle=(a,b)=>Math.atan2(a.y-b.y,a.x-b.x)
const average=a=>a.reduce((s,x)=>s+x,0)/a.length
const TAU=Math.PI*2
function periodic(values,terms=6){
 // Remove drift without losing the pelvic shift and the individual swing.
 const n=values.length-1
 const samples=values.slice(0,n).map((v,i)=>v-(values[n]-values[0])*i/n)
 const a=average(samples),b=[],c=[]
 for(let k=1;k<=terms;k++){
   b.push(2*average(samples.map((v,i)=>v*Math.cos(TAU*k*i/n))))
   c.push(2*average(samples.map((v,i)=>v*Math.sin(TAU*k*i/n))))
 }
 return (t,center=false)=>{
   let value=center?0:a
   for(let k=1;k<=terms;k++){
     value+=b[k-1]*Math.cos(TAU*k*t)+c[k-1]*Math.sin(TAU*k*t)
   }
   return value
 }
}
function filtered(frames,key,terms=6){
 const list=frames.map(key)
 if(typeof list[0]==='number')return periodic(list,terms)
 const f=['x','y','z'].map(s=>periodic(list.map(v=>v[s]),terms))
 return (t,center)=>vec(...f.map(fun=>fun(t,center)))
}
const hip=m=>m.lhipjoint.clone().lerp(m.rhipjoint,.5)
function capture(raw,a,b){
 const clip=raw.slice(a,b+1)
 const filter=(fn,n)=>filtered(clip,fn,n)
 const mid=filter(hip)
 const waist=filter(m=>polar(m.lhipjoint,m.rhipjoint)),drop=filter(m=>angle(m.lhipjoint,m.rhipjoint))
 const twist=filter(m=>polar(m.lclavicle,m.rclavicle)),slope=filter(m=>angle(m.lclavicle,m.rclavicle))
 const torso=filter(m=>diff(m.thorax,hip(m)).normalize())
 const head=filter(m=>diff(m.head,m.lowerneck).normalize())
 const side={}
 for(const s of ['l','r']){
    const foot=m=>m[s+'tibia']
    const pose=filter(m=>diff(foot(m),hip(m)),9)
    const knee=filter(m=>diff(m[s+'femur'],hip(m)))
    const upper=filter(m=>diff(m[s+'humerus'],m[s+'clavicle']).normalize())
    const lower=filter(m=>diff(m[s+'radius'],m[s+'humerus']).normalize())
    const pitch=filter(m=>Math.atan2(foot(m).y-m[s+'foot'].y,m[s+'foot'].z-foot(m).z),9)
    const y=filter(m=>foot(m).y,8)
    const mid=s==='l'?0:.5
    side[s]={pose,knee,upper,lower,pitch,y,basePitch:pitch(mid),baseY:y(mid)}
 }
 const stride=hip(clip.at(-1)).z-hip(clip[0]).z
 return {mid,waist,drop,twist,slope,torso,head,side,stride}
}
function fitFoot(r,ref,s,transforms) {
 const shoe=r.mesh.find(m=>m.name.toLowerCase().includes('shoes'))
 const points=[],{position:pos,skinIndex:ids,skinWeight:w}=shoe.geometry.attributes
 for(let i=0;i<pos.count;i++){
   // Measure the very same palette sent to the instanced vertex shader.
   // The original glTF inverse bind matrix varies between clothing meshes.
   const p=vec().fromBufferAttribute(pos,i),q=vec()
   if(!w)q.copy(p)
   else for(let k=0;k<4;k++){
     const amount=w.getComponent(i,k)
     if(amount)q.addScaledVector(p.clone().applyMatrix4(transforms[ids.getComponent(i,k)]),amount)
   }
   if(s*q.x<=0)continue
   q.sub(ref);points.push([q.y,q.z])
 }
 // The actual sole, rather than a hard-coded ankle height, defines contact.
 return pitch=>{
   const cs=Math.cos(pitch),sn=Math.sin(pitch)
   let lo=1e9
   for(const [y,z] of points)lo=Math.min(lo,y*cs-z*sn)
   return -lo+.0015
 }
}
function contact(side,t,u,s,footHeight,width,stride,meters,motionZ){
 // Heel roll at landing, toe push-off, and free swing. Marker noise of the
 // source feet is rejected explicitly while a shoe bears weight.
 const toeUp=smooth(u,.126,.345)*(1-smooth(u,.49,.737))
 const landing=smooth(u,.584,.752)*(1-smooth(u,.747,.889))
 const lift=smooth(u,.353,.492)*(1-smooth(u,.49,.785))
 const airborne=smooth(u,.31,.483)*(1-smooth(u,.589,.782))
 const mocap=side.pitch(t)-side.basePitch
 const roll=toeUp*(.33+.56*clamp(mocap,0,1))-.24*landing
 const pitch=roll+airborne*.28*(clamp(mocap,-.37,.91)-roll)
 const pivot=pitch>0?.155:-.047
 const root=footHeight(0)
 const z0=-stride*(u<.54?u:u-1)
 const x0=s*(width+.002*Math.cos(TAU*u))
 const strideZ=z0+root*Math.sin(pitch)+pivot*(1-Math.cos(pitch))
 const raw=side.pose(t)
 const z=mix(strideZ,raw.z*meters+motionZ,airborne)
 const x=mix(x0,s*clamp(s*raw.x*meters+.028,.076,.129),airborne)
 // Motion capture and the calibrated plantar arc share a common clearance.
 const y=footHeight(pitch)
 const swingLift=clamp((side.y(t)-side.baseY)*meters+root-y,.014,.087)
 const clearance=lift*(.014+swingLift*.73)+.008*smooth(u,.494,.6)*(1-smooth(u,.635,.764))
 return {ankle:vec(x,y+clearance,z),pitch,clearance}
}
export function legSolve(thigh,ankle,pole,a,b){
 const delta=diff(ankle,thigh),d=delta.length()
 const n=delta.normalize(),up=pole.addScaledVector(n,-pole.dot(n)).normalize()
 const f=(a*a-b*b+d*d)/(2*d)
 return thigh.clone().addScaledVector(n,f).addScaledVector(up,Math.sqrt(Math.max(.00001,a*a-f*f)))
}

export async function walkCapture(name,r,frames=72,options={}){
 const [trial,start,end,stride,baseSwing,baseWidth]=options.source??sources[name]
 const width=options.width??baseWidth,armWeight=baseSwing*(options.swing??1)
 const {data}=await cmu(trial)
 const cap=capture(data,start,end),meters=stride/cap.stride
 const base=r.pose(0)
 const ref={...r.references,...Object.fromEntries(r.bones.map(b=>[b.name,r.world(b.name)]))}
 const transforms=r.bones.map((b,i)=>M().fromArray(base,i*16))
 const pelvis=ref.pelvis
 const result=[],sides=[]
 for(const dir of ['l','r']){
   const s=dir==='l'?1:-1
   const t=ref['thigh_'+dir],k=ref['calf_'+dir],f=ref['foot_'+dir]
   const a=t.distanceTo(k),b=k.distanceTo(f),height=fitFoot(r,f,s,transforms)
   sides.push({dir,s,t,k,f,a,b,height})
 }
 const baseX=ref.thigh_l.clone().lerp(ref.thigh_r,.5)
 const cycles=[],stats=[]
 for(let n=0;n<frames;n++){
   const t=n/frames,m=cap.mid(t,true)
   const pel=Q(.009,-clamp(cap.waist(t,true),-.177,.177),clamp(cap.drop(t,true)*.79,-.095,.095))
   const center=vec(clamp(m.x*meters,-.054,.054),0,clamp(m.z*meters,-.023,.023))
   let extension=3
   const legs=[]
   for(const side of sides){
     const {dir,s,height,a,b}=side,u=(t+(s===1?0:.5))%1
     const limb=cap.side[dir]
     const foot=contact(limb,t,u,s,height,width,stride,meters,center.z)
     const hipOffset=diff(side.t,baseX).applyQuaternion(pel)
     const d=foot.ankle.clone().sub(center).sub(hipOffset)
     const maxY=d.y+Math.sqrt(Math.max(.1,(a+b-.00124)**2-d.x*d.x-d.z*d.z))
     extension=Math.min(extension,maxY)
     legs.push({...side,...foot,hipOffset,limb,u})
   }
   const maxStand=Math.min(...sides.map(a=>a.a+a.b+a.height(0)))
   const desired=maxStand-.026+clamp(m.y*1.3,-.0245,.026)+.011*Math.cos(2*TAU*(t-.012))
   cycles.push({t,pel,center,legs,extension,y:Math.min(extension,desired)})
 }
 // Filter the hip trajectory before the two-link leg solve. Both legs retain
 // their bind-pose lengths, even during double support.
 const smoothHeight=cycles.map((_,i)=>{
   const kernel=[1,3,6,10,14,16,14,10,6,3,1]
   let sum=0
   for(let k=-5;k<=5;k++)sum+=cycles[(i+frames+k)%frames].y*kernel[k+5]
   return sum/kernel.reduce((a,b)=>a+b,0)
 })
 for(let i=0;i<frames;i++){
  const {t,pel,center,legs,extension}=cycles[i]
  center.y=Math.min(smoothHeight[i]-.0034,extension)
  const matrix={}
  const set=(key,mat)=>matrix[key]=mat
  set('pelvis',around(baseX,center,pel))
  const slope=cap.slope(t,true),lean=cap.torso(t,true),twist=cap.twist(t,true)
  const upper=Q(.041+lean.z*.69,-twist*.94,slope*.74-lean.x*.48)
  const onChest=Q(.021+lean.z*.4,-twist*.5,-lean.x*.26)
  for(const [key,p,r] of [['spine_01','pelvis',onChest],['spine_02','spine_01',onChest],['spine_03','spine_02',upper]]){
    set(key,around(ref[key],ref[key].clone().applyMatrix4(matrix[p]),r))
  }
  const chest=matrix.spine_03
  const neck=ref.neck_01.clone().applyMatrix4(chest)
  const head=cap.head(t,true)
  set('neck_01',around(ref.neck_01,neck,Q(.023+head.z*.32,-twist*.33,-head.x*.21)))
  set('head',around(ref.head,ref.head.clone().applyMatrix4(matrix.neck_01),Q(.025+head.z*.51,-twist*.23,-head.x*.14)))
  const report={height:center.y}
  for(const {dir,s,ankle,pitch,t:thigh,k,f,a,b,hipOffset,limb,u,clearance} of legs){
    const at=key=>ref[key+'_'+dir]
    const place=(key,m)=>set(key+'_'+dir,m)
    const hipPos=hipOffset.clone().add(center)
    const pole=vec(s*.12+limb.knee(t,true).x*2,0,1)
    const knee=legSolve(hipPos,ankle,pole,a,b)
    place('thigh',around(thigh,hipPos,aim(diff(k,thigh),diff(knee,hipPos))))
    place('calf',around(k,knee,aim(diff(f,k),diff(ankle,knee))))
    const shoe=Q(pitch,s*.062,0)
    if(options.yaw)shoe.multiply(Q(0,-options.yaw[dir],0))
    const footMatrix=around(f,ankle,shoe)
    place('foot',footMatrix);place('ball',footMatrix)
    const o=at('upperarm'),l=at('lowerarm'),h=at('hand')
    const shoulder=o.clone().applyMatrix4(chest)
    const upperMotion=limb.upper(t),lowerMotion=limb.lower(t)
    const out=clamp(s*upperMotion.x*.44+.106,.105,.216)
    const front=clamp(upperMotion.z*armWeight,-.495,.453)
    const elbow=shoulder.clone().addScaledVector(vec(s*out,-Math.sqrt(1-front*front-out*out),front),o.distanceTo(l))
    const ff=clamp(Math.max(front+.176,lowerMotion.z*armWeight*.91+.057),-.27,.719)
    const outward=clamp(s*lowerMotion.x*.34+.04,-.085,.158)
    const hand=elbow.clone().addScaledVector(vec(s*outward,-Math.sqrt(1-ff*ff-outward*outward),ff),l.distanceTo(h))
    const top=around(o,shoulder,aim(diff(l,o),diff(elbow,shoulder)))
    const low=around(l,elbow,aim(diff(h,l),diff(hand,elbow)))
    place('upperarm',top);place('lowerarm',low);place('lowerarm_prox',low)
    report[dir]=[Math.round(u*1000),ankle.x,ankle.y,ankle.z+t*stride,pitch,clearance,knee.y,Math.abs(ankle.distanceTo(knee)-b)]
  }
  // Inherit the local pose of fingers, hair attachments and shoulders.
  const resolve=bone=>matrix[bone.name]??(bone.parent?.isBone?resolve(bone.parent):M())
  for(const [j,bone] of r.bones.entries()){
   const mat=resolve(bone).clone().multiply(transforms[j])
   result.push(...mat.elements)
  }
  stats.push(report)
 }
 return {frames:result,stats,stride}
}
