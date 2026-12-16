import * as T from 'three'
import {normalize} from '../space'
import type {Pedestrian} from './walking'
import motion from './motion.json'
import models from '../../content/foot-rigs.json'

// Each stride has a support phase about its midpoint. Freeze the local
// path frame during that phase, rather than turning both soles around the
// pelvis. Preserve the captured heel/toe roll in that fixed frame.
const {clamp,smoothstep,lerp}=T.MathUtils
const Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
const v=()=>new T.Vector3(),m=()=>new T.Matrix4(),q=()=>new T.Quaternion()
const point=(a:number[])=>v().fromArray(a)
const axis=(a:T.Vector3,b:T.Vector3)=>v().subVectors(b,a).normalize()
const rigs=models.map(model=>model.legs.map(({bones,hip:h,knee:k,ankle:f,sole})=>{
 const hip=point(h),knee=point(k),ankle=point(f)
 return {bones,hip,knee,ankle,sole:sole.map(a=>point(a).sub(ankle)),
  upper:axis(hip,knee),lower:axis(knee,ankle),a:hip.distanceTo(knee),b:knee.distanceTo(ankle)}
}))
type Leg=(typeof rigs)[number][number]
const row=224*4,slots=64
const clips=new WeakMap<T.DataTexture,Float32Array>()
// Decode only the walking rows and one standing pose once per model.
function clipOf(source:T.DataTexture){
 let clip=clips.get(source)
 if(clip)return clip
 const raw=source.image.data as unknown as Uint16Array
 const n=source.image.width*4
 const start=n===row?motion.walk[0]:1
 clip=new Float32Array(n*73)
 for(let i=0;i<clip.length;i++)clip[i]=T.DataUtils.fromHalfFloat(raw[i+(i<n?0:n*(start-1))])
 clips.set(source,clip)
 return clip
}
const pivot=()=>({x:0,z:0,heading:0,curve:0,approach:0,step:-Infinity})
const shoeMark=()=>({x:0,z:0,angle:0,pressure:0})
class Support{
 private fixed=pivot()
 private thigh=m()
 private calf=m()
 private shoe=m()
 private base=q()
 private ankleRotation=q()
 private hip=v()
 private knee=v()
 private foot=v()
 private swing=v()
 private old=v()
 private along=v()
 private pole=v()
 private delta=v()
 private origin=v()
 private direction=v()
 private transform=m()
 private orientation=q()
 private change=q()
 private height(leg:Leg,rotation:T.Matrix4){
   let low=1
   const e=rotation.elements
   for(const p of leg.sole)low=Math.min(low,e[1]*p.x+e[5]*p.y+e[9]*p.z)
   return .0015-low
 }
 prepare(leg:Leg,side:number,w:Pedestrian,stretch:number,data:Float32Array,start:number,rest:Float32Array){
   const {thigh,calf,shoe,hip,knee,foot,fixed,swing,old,ankleRotation}=this
   const [a,b,f]=leg.bones
   thigh.fromArray(data,start+a*16)
   calf.fromArray(data,start+b*16)
   shoe.fromArray(data,start+f*16)
   hip.copy(leg.hip).applyMatrix4(thigh)
   knee.copy(leg.knee).applyMatrix4(calf)
   old.copy(leg.ankle).applyMatrix4(shoe)
   const phase=w.phase+side*.5,step=Math.floor(phase+.5)
   const fraction=phase-step,offset=fraction*w.stride
   const planted=smoothstep(fraction,-.376,-.211)*(1-smoothstep(fraction,.205,.415))
   if(fixed.step!==step||fraction<=-.343){
     w.footfall(-offset,fixed)
     if(fraction>-.343)fixed.step=step
   }
   const yaw=normalize(fixed.heading-w.yaw)
   const size=w.a.size??1
   const c=Math.cos(w.yaw),s=Math.sin(w.yaw)
   const x=(fixed.x-w.x)/size,z=(fixed.z-w.z)/size
   const tx=old.x*stretch,tz=old.z+offset/size
   const px=(x*c-z*s+tx*Math.cos(yaw)+tz*Math.sin(yaw))/stretch
   const pz=x*s+z*c+tz*Math.cos(yaw)-tx*Math.sin(yaw)
   // Keep a toe from crossing the opposite ankle if an abrupt sidestep
   // invalidates the landing prediction, or the lane makes a hairpin.
   const sign=side?-1:1
   const dx=clamp(sign*px,.052,.229)*sign-old.x
   const dz=pz-old.z
   const weight=planted*Math.min(1,.132/Math.max(.001,Math.hypot(dx,dz)))
   foot.copy(old)
   foot.x+=dx*weight
   foot.z+=dz*weight
   const free=smoothstep(Math.abs(fraction),.251,.412)
   const settle=w.idle
   const lift=Math.max(0,old.y-this.height(leg,shoe))*smoothstep(Math.abs(fraction),.25,.344)
   ankleRotation.setFromRotationMatrix(shoe).normalize()
   if(settle>.00001){
      // The free foot completes a small step instead of dragging sideways
      // into the standing pose. Leave the supporting heel in place.
      const quiet=this.transform.fromArray(rest,f*16)
      swing.copy(leg.ankle).applyMatrix4(quiet)
      foot.lerp(swing,settle*free)
      ankleRotation.slerp(this.base.setFromRotationMatrix(quiet).normalize(),settle)
      const parent=this.transform.fromArray(rest,a*16)
      hip.lerp(swing.copy(leg.hip).applyMatrix4(parent),settle)
      knee.lerp(swing.copy(leg.knee).applyMatrix4(parent.fromArray(rest,b*16)),settle)
   }
   ankleRotation.premultiply(this.change.setFromAxisAngle(Y,clamp(yaw,-.538,.538)*weight))
   const clearance=lift*(1-settle)+free*.137*settle*(1-settle)
   const y=this.height(leg,shoe.makeRotationFromQuaternion(ankleRotation))+clearance
   this.contact=clamp(1-clearance*15.3,0,1)
   this.bearing=clamp(yaw,-.538,.538)*weight
   const lean=clamp(w.tilt,-.12,.12)
   foot.y=(y-Math.sin(lean)*foot.x*stretch)/Math.cos(lean)
   ankleRotation.premultiply(this.change.setFromAxisAngle(Z,-lean))
   const reach=leg.a+leg.b-.0011
   const span=Math.hypot(hip.x-foot.x,hip.z-foot.z)
   const radius=Math.sqrt(Math.max(.012,reach*reach-(hip.y-foot.y-.041)**2))
   if(span>radius){
      foot.x=lerp(hip.x,foot.x,radius/span)
      foot.z=lerp(hip.z,foot.z,radius/span)
   }
   const freeY=Math.sqrt(Math.max(.01,reach*reach-(hip.x-foot.x)**2-(hip.z-foot.z)**2))
   return Math.max(0,hip.y-foot.y-freeY)
 }
 private place(direction:T.Vector3,bind:T.Vector3,a:T.Vector3,b:T.Vector3,original:T.Matrix4){
   const before=this.direction.copy(direction).transformDirection(original)
   const after=this.delta.subVectors(b,a).normalize()
   this.orientation.setFromRotationMatrix(original).normalize()
   this.change.setFromUnitVectors(before,after)
   this.orientation.premultiply(this.change)
   this.origin.copy(bind).applyQuaternion(this.orientation).negate().add(a)
   return original.makeRotationFromQuaternion(this.orientation).setPosition(this.origin)
 }
 private contact=0
 private bearing=0
 shade(mark:ReturnType<typeof shoeMark>,leg:Leg,width:number){
   // Bias the shadow centroid toward the edge of the sole that carries
   // the load. A heel strike and a toe push-off have different centres.
   const e=this.shoe.elements
   let x=0,z=0,total=0
   for(const p of leg.sole){
     const h=this.foot.y+e[1]*p.x+e[5]*p.y+e[9]*p.z
     const weight=1/(.014+Math.max(0,h))
     x+=weight*(e[0]*p.x+e[4]*p.y+e[8]*p.z)
     z+=weight*(e[2]*p.x+e[6]*p.y+e[10]*p.z)
     total+=weight
   }
   mark.x=(this.foot.x+x/total)*width
   mark.z=this.foot.z+z/total
   mark.pressure=this.contact
   mark.angle=this.bearing
 }
 solve(leg:Leg,side:number,lower:number,data:Float32Array,start:number){
   const {hip,knee,foot,along,pole,thigh,calf,shoe,ankleRotation}=this
   const [a,b,f,toe]=leg.bones
   hip.y-=lower
   along.subVectors(foot,hip)
   const d=Math.max(.01,along.length())
   along.multiplyScalar(1/d)
   pole.subVectors(knee,hip)
   pole.addScaledVector(along,-pole.dot(along))
   // A nearly extended leg has an ill-conditioned bend plane. Prefer
   // the forward direction with a subtle outward opening of the knee.
   const bend=this.delta.set(side?-.164:.164,0,1)
   bend.addScaledVector(along,-bend.dot(along)).normalize()
   const influence=smoothstep(pole.length(),.022,.118)*smoothstep(pole.z,-.02,.049)
   pole.normalize().lerp(bend,1-influence).normalize()
   const proj=(leg.a**2-leg.b**2+d*d)/(2*d)
   knee.copy(hip).addScaledVector(along,proj).addScaledVector(pole,Math.sqrt(Math.max(.000001,leg.a**2-proj*proj)))
   this.place(leg.upper,leg.hip,hip,knee,thigh).toArray(data,start+a*16)
   this.place(leg.lower,leg.knee,knee,foot,calf).toArray(data,start+b*16)
   this.origin.copy(leg.ankle).applyQuaternion(ankleRotation).negate().add(foot)
   shoe.makeRotationFromQuaternion(ankleRotation).setPosition(this.origin).toArray(data,start+f*16)
   if(toe>=0)shoe.toArray(data,start+toe*16)
 }
}

// One row per nearby walker. A single upload serves the normal view,
// reflections and the shadow maps. Distant walkers continue sampling the
// precomputed cycles directly.
export class Footwork{
 private readonly poses=new WeakMap<Pedestrian,Support[]>()
 private readonly data=new Float32Array(slots*row)
 readonly texture=new T.DataTexture(this.data,224,slots,T.RGBAFormat,T.FloatType)
 private count=0
 readonly marks=[shoeMark(),shoeMark()]
 readonly current={data:this.data,offset:0}
 begin(){this.count=0}
 end(){if(this.count)this.texture.needsUpdate=true}
 // The presenter is inserted before pedestrians. Share the same buffer
 // for the custom arm and neck transforms without adding any draw calls.
 pose(data:Float32Array){
   if(this.count>=slots||data.length!==row)return 0
   this.data.set(data,this.count*row)
   return ++this.count
 }
 write(w:Pedestrian,rig:number,palette:T.DataTexture,stretch:number){
   if(this.count>=slots)return 0
   const src=clipOf(palette),n=palette.image.width*4
   const pos=(w.phase%1)*72,i=Math.floor(pos),alpha=pos-i
   const a=(1+i)*n,b=(1+(i+1)%72)*n,t=this.count*row
   const data=this.data
   for(let j=0;j<n;j++)data[t+j]=src[a+j]*(1-alpha)+src[b+j]*alpha
   let legs=this.poses.get(w)
   if(!legs){legs=[new Support(),new Support()];this.poses.set(w,legs)}
   const bind=rigs[rig]
   const lower=Math.max(legs[0].prepare(bind[0],0,w,stretch,data,t,src),legs[1].prepare(bind[1],1,w,stretch,data,t,src))
   if(w.idle>.00001)for(let j=0;j<n;j++)data[t+j]=lerp(data[t+j],src[j],w.idle)
   if(lower>0)for(let j=13;j<n;j+=16)data[t+j]-=lower
   legs[0].solve(bind[0],0,lower,data,t)
   legs[1].solve(bind[1],1,lower,data,t)
   for(let i=0;i<2;i++)legs[i].shade(this.marks[i],bind[i],stretch)
   this.current.offset=t
   return ++this.count
 }
}
