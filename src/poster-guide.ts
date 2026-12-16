import {MathUtils,Matrix4,Vector3,type DataTexture,type PerspectiveCamera} from 'three'
import {PresenterPose} from './world/presenter-pose'
import type {Actor} from './world/build'
import type {Talk,Poster,Guide} from './program'
import {rowPlace,type Position,clamp} from './space'

// The guide is a fictional presenter. The outfit and skin follow the
// identifier of the talk, independent of which session hosts its poster.
export function presenter(t:Talk,g?:Guide){
 const minutes=Number(t.start.split(':')[1])
 return {
   skin:g?.avatar??(Math.floor(minutes/20)+t.session+t.room.charCodeAt(0)+2)%4,
   size:1.007+((t.id%17)/17)*.042,
   style:[17,8,2,13,3,9,6,1,5,18,14][t.id%11],
   seed:(t.id*.692831)%33
 }
}

export class PosterGuide {
 readonly speaker:Actor
 readonly place:ReturnType<typeof rowPlace>
 portrait=false
 elapsed=0
 focus=0
 look=0
 glance=0
 readonly pose:PresenterPose
 private local=new Matrix4()
 private point=new Vector3()
 private visitor=new Vector3()
 constructor(readonly paper:Poster,readonly talk:Talk,g:Guide){
   if(talk.poster!==paper.id||paper.talk!==talk.id)throw Error('Mismatched poster and talk')
   const {x,z,dir}=this.place=rowPlace(paper.number)
   this.speaker={
     ...presenter(talk,g),action:'talk',x:x+.573*dir,z:z+.947*dir,yaw:dir*Math.PI/2+.499
   }
   this.pose=new PresenterPose(this.speaker.skin,g.times)
 }
 // The existing discussion moves out of the viewing bay only during
 // the presentation. No one changes seats, path or collision geometry.
 inFront(x:number,z:number){
   const {place:b}=this
   const d=(x-b.x)*b.dir
   if(d<=0||d>3.298)return false
   const right=(b.z-z)*b.dir
   return right> -1.518&&right<1.259
 }
 // Joint 51 carries both eyes on all four presenter rigs. Interpolate
 // the same rows as the GPU. A raised hand in front of the camera should
 // pass through the plane of focus without taking it away from the eyes.
 address(palette:DataTexture,first:number,next:number,instance:Matrix4,camera:PerspectiveCamera){
   const pose=this.pose
   const head=pose.sample(palette,first,next,this.elapsed)
   const i=this.speaker.skin
   const y=[1.65559,1.55242,1.55829,1.70141][i],z=[.14559,.13265,.14826,.15432][i]
   const h=this.point.set(0,y,z).applyMatrix4(head)
   const p=this.visitor.copy(camera.position).applyMatrix4(this.local.copy(instance).invert())
   const heading=Math.atan2(head.elements[8],head.elements[10])
   const listener=Math.atan2(p.x-h.x,p.z-h.z)
   const angle=MathUtils.lerp(listener,1.294,pose.turn)-heading
   const pitch=Math.atan2(h.y-p.y,Math.hypot(h.x-p.x,h.z-p.z))
   this.look=clamp(MathUtils.lerp(.655,.782,pose.turn)*angle,-.468,1.113)
   this.glance=clamp(12*(angle-this.look),-2.62,3.39)
   h.set(0,y,z).applyMatrix4(pose.face(this.look,MathUtils.lerp(.553*pitch,.172-.526*pose.lift,pose.turn)))
   h.applyMatrix4(instance)
   if(this.portrait){
     // On narrow screens a sideways step can exhaust the space beside
     // a cheek. Pan a fraction of the way with it. Derive this directly
     // from the sampled clip so pauses and seeks are deterministic.
     const base=this.place.dir*Math.PI*.5+.456
     const vx=h.x-camera.position.x,vz=h.z-camera.position.z
     const across=vx*Math.cos(base)-vz*Math.sin(base)
     const depth=-vx*Math.sin(base)-vz*Math.cos(base)
     const follow=1-MathUtils.smoothstep(camera.aspect,.559,1.576)
     camera.rotation.y=base-.617*follow*Math.atan2(across,depth)
     camera.updateMatrixWorld()
   }
   h.applyMatrix4(camera.matrixWorldInverse)
   this.focus=clamp(-h.z,.352,4.)
 }
 camera(aspect:number):Position & {height:number;fov:number}{
   const {x,z,dir}=this.place
   const s=this.speaker
   const eyes=s.size!*[1.656,1.553,1.558,1.701][s.skin]
   const base=dir*Math.PI*.5
   if(this.portrait){
      const yaw=base+.456
      const d=1.043+.29*clamp(1-aspect,0,1)
      return {floor:'ground',x:s.x+d*Math.sin(yaw),z:s.z+d*Math.cos(yaw),
        yaw,height:eyes-.074,pitch:-.027,fov:clamp(34/Math.min(1,aspect*1.17),34,51)}
   }
   // Keep a whole board visible even when the phone is upright. There is
   // room for a short step back into the central aisle on either side.
   const tall=1-MathUtils.smoothstep(aspect,.419,1.261)
   const distance=2.034+1.031*tall
   const span=1.652-.108*tall
   const fov=clamp(360/Math.PI*Math.atan(span/(aspect*distance)),46.1,96)
   return {floor:'ground',x:x+dir*distance,z:z+dir*.107,
     height:1.629,pitch:-.112-.14*tall,yaw:base+.053-.047*tall,fov}
 }
}
