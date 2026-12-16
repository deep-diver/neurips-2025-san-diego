import {DataUtils,MathUtils,Matrix4,Quaternion,Vector3,type DataTexture} from 'three'
import markers from '../../content/presenter-bind.json'

// A speaker on the end of a single board has less clearance than a
// lecturer. Retain the weight shifts, nods and hand timing of the capture,
// then direct the wrists into that space. One dynamic palette row is shared
// by both eyes, the arms, the rest of the body, and its shadow.
const {smoothstep,lerp,clamp}=MathUtils
const point=(v?:number[])=>v?new Vector3().fromArray(v):new Vector3()
const unit=(a:Vector3,b:Vector3)=>new Vector3().subVectors(a,b).normalize()
const Y=new Vector3(0,1,0),X=new Vector3(1,0,0)
const rigs=markers.map(r=>({
 neck:point(r.neck),head:point(r.head),
 arms:r.arms.map((a,i)=>{
    const shoulder=point(a.shoulder),elbow=point(a.elbow),wrist=point(a.wrist)
    const upper=unit(elbow,shoulder),lower=unit(wrist,elbow),palm=unit(point(a.middle),wrist)
    const knuckles=unit(point(a.index),point(a.little))
    const normal=new Vector3().crossVectors(palm,knuckles).multiplyScalar(i?-1:1).normalize()
    return {shoulder,elbow,wrist,upper,lower,palm,normal,a:elbow.distanceTo(shoulder),b:wrist.distanceTo(elbow)}
 })
}))
// Nearly opposed unit directions can spin at the middle of a linear
// blend. Keep a steadier wrist speed along the shorter circular arc.
function guideToward(axis:Vector3,goal:Vector3,f:number){
 if(f<=0)return
 goal.normalize()
 const angle=Math.acos(clamp(axis.dot(goal),-.9999,.9999))
 axis.multiplyScalar(Math.sin((1-f)*angle)).addScaledVector(goal,Math.sin(f*angle)).normalize()
}
const weight=(t:number,inTime:number,hold:number,outTime:number)=>
 smoothstep(t,0,inTime)*(1-smoothstep(t,inTime+hold,inTime+hold+outTime))
export class PresenterPose{
 readonly data=new Float32Array(56*16)
 private bones=Array.from({length:56},()=>new Matrix4())
 private delta=new Matrix4()
 private shoulder=point()
 private elbow=point()
 private wrist=point()
 private normal=point()
 private up=point()
 private fore=point()
 private hand=point()
 private goal=point()
 private anchor=point()
 private rotation=new Quaternion()
 private twist=new Quaternion()
 private look=new Quaternion()
 private pivot=point()
 private rig:(typeof rigs)[number]
 reach=0
 turn=0
 lift=0
 constructor(skin:number,private readonly starts:number[]){
   this.rig=rigs[skin]
 }
 sample(source:DataTexture,first:number,next:number,time:number){
   const a=Math.floor(first)*56*16,b=next*56*16,u=first%1
   const pixels=source.image.data as Uint16Array
   for(let i=0;i<this.data.length;i++)
      this.data[i]=lerp(DataUtils.fromHalfFloat(pixels[a+i]),DataUtils.fromHalfFloat(pixels[b+i]),u)
   for(let i=0;i<this.bones.length;i++)this.bones[i].fromArray(this.data,i*16)
   // Indicate the board at the beginning of a chapter. The eyes lead the
   // wrist and return to the listener before the arm settles. The first
   // cue leaves time for an introduction, even after a seek to the start.
   this.reach=this.turn=this.lift=0
   for(let i=0;i<3;i++){
     const t=time-this.starts[i]-(i===0?3.72:i===1?.42:1.05)
     const strength=i===0?.74:i===1?1:.94
     const arm=weight(t,.936,.57,1.04)*strength
     const glance=weight(t+.217,.637,.533,.728)*strength
     if(arm>this.reach){
       this.reach=arm
       this.lift=(i===0?.12:i===1?-.068:.179)+.102*Math.sin(2.84*t-.25)
     }
     this.turn=Math.max(this.turn,glance)
   }
   for(let i=0;i<2;i++)this.arm(i)
   return this.bones[51]
 }
 private transform(m:Matrix4,from:Vector3,to:Vector3,q:Quaternion){
   this.anchor.copy(from).applyQuaternion(q).negate().add(to)
   return m.makeRotationFromQuaternion(q).setPosition(this.anchor)
 }
 private arm(i:number){
   const {bones,shoulder,elbow,wrist,up,fore,hand,rotation,goal,reach,lift}=this
   const r=this.rig.arms[i],s=i?-1:1,k=i?30:10
   shoulder.copy(r.shoulder).applyMatrix4(bones[k])
   elbow.copy(r.elbow).applyMatrix4(bones[k+1])
   wrist.copy(r.wrist).applyMatrix4(bones[k+2])
   up.subVectors(elbow,shoulder).normalize()
   fore.subVectors(wrist,elbow).normalize()
   const raised=smoothstep(wrist.y-shoulder.y,-.49,-.05)
   const side=smoothstep(s*wrist.x,.16,.51)
   const across=smoothstep(-s*wrist.x,-.06,.175)
   up.lerp(goal.set(.247*s,-.946,.355),.446+.225*side+.159*across).normalize()
   fore.lerp(goal.set(-s*(.047+.275*raised),lerp(-.716,.415,raised),.784),.398+.341*side+.262*across).normalize()
   if(i===0){
     guideToward(up,goal.set(.79,-.527+lift,.21),reach)
     guideToward(fore,goal.set(.856,.482+lift,-.177),reach)
   }else{
     guideToward(up,goal.set(-.244,-.948,.149),.72*reach)
     guideToward(fore,goal.set(.118,-.801,.535),.821*reach)
   }
   elbow.copy(shoulder).addScaledVector(up,r.a)
   // The finger chain inherits the wrist transform. Preserve the captured
   // curve of the fingers while rolling the palm upward during a gesture.
   hand.copy(fore)
   hand.y-=.114+.147*raised
   hand.x+=s*(.055-.143*raised)
   if(!i)hand.y-=reach*.132
   hand.normalize()
   const target=this.pivot.copy(elbow).addScaledVector(fore,r.b)
   rotation.setFromUnitVectors(r.upper,up)
   this.transform(bones[k],r.shoulder,shoulder,rotation)
   rotation.setFromUnitVectors(r.lower,fore)
   // A free wrist twist shouldn't rotate the sleeve all the way up
   // to the elbow. Split it at the intermediate forearm joint.
   const reference=this.normal.copy(r.normal).applyQuaternion(this.twist.setFromUnitVectors(r.palm,hand))
   goal.set(-s,.493*raised,.089)
   if(!i)goal.lerp(this.anchor.set(-.227,.816,.734),reach)
   goal.addScaledVector(hand,-goal.dot(hand)).normalize()
   const dot=clamp(reference.dot(goal),-1,1)
   const angle=Math.atan2(this.anchor.crossVectors(reference,goal).dot(hand),dot)
   const roll=clamp(angle,-1.38,1.38)
   rotation.premultiply(this.look.setFromAxisAngle(fore,.56*roll))
   this.transform(bones[k+1],r.elbow,elbow,rotation)
   rotation.premultiply(this.look.setFromAxisAngle(fore,-.34*roll))
   this.transform(bones[i?49:28],r.elbow,elbow,rotation)
   this.twist.premultiply(this.look.setFromAxisAngle(hand,roll))
   const original=this.rotation.setFromRotationMatrix(bones[k+2]).normalize()
   this.twist.multiply(original.invert())
   const delta=this.transform(this.delta,wrist,target,this.twist)
   for(let j=k+2;j<(i?49:28);j++)bones[j].premultiply(delta)
 }
 face(yaw:number,pitch:number){
   const {bones,look,pivot,rig}=this
   const center=this.shoulder.copy(rig.neck).applyMatrix4(bones[50])
   const skull=this.elbow.copy(rig.head).applyMatrix4(bones[51])
   look.setFromAxisAngle(Y,.436*yaw).multiply(this.twist.setFromAxisAngle(X,.436*pitch))
   this.transform(this.delta,center,center,look)
   bones[50].premultiply(this.delta)
   pivot.copy(skull).applyMatrix4(this.delta)
   look.setFromAxisAngle(Y,yaw).multiply(this.twist.setFromAxisAngle(X,pitch))
   this.transform(this.delta,skull,pivot,look)
   bones[51].premultiply(this.delta)
   for(let j=0;j<56;j++)bones[j].toArray(this.data,j*16)
   return bones[51]
 }
}
