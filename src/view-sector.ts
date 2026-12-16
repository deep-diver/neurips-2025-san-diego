import type * as T from 'three'

// A reflected view through a horizontal plane stays inside the same yaw
// sector as the main camera. Bound both in plan with a margin for the
// camera to move between updates and for objects crossing either edge.
export class ViewSector{
 x=0;z=0
 private yaw=Number.NaN
 private width=Number.NaN
 private dx=0;private dz=1
 private s=0;private c=0
 quality=''
 changed(cam:T.PerspectiveCamera,q:string){
  const {x,z}=cam.position,yaw=cam.rotation.y,pitch=Math.abs(cam.rotation.x)
  const t=Math.tan(cam.fov*Math.PI/360)/cam.zoom
  const width=Math.min(Math.PI/2,Math.atan2(cam.aspect*t,Math.cos(pitch)-Math.sin(pitch)*t)+.141)
  if(this.quality===q&&Math.abs(this.x-x)+Math.abs(this.z-z)<.868&&
     Math.abs(yaw-this.yaw)<.063&&Math.abs(width-this.width)<.043)return false
  this.quality=q;this.yaw=yaw;this.x=x;this.z=z;this.width=width
  this.dx=-Math.sin(yaw);this.dz=-Math.cos(yaw)
  this.s=Math.sin(width);this.c=Math.cos(width)
  return true
 }
 includes(x:number,z:number,r:number){
  if(this.width>=Math.PI/2)return true
  const u=x-this.x,v=z-this.z,front=u*this.dx+v*this.dz
  return front>=-r-2&&Math.abs(u*this.dz-v*this.dx)*this.c-front*this.s<=r+2
 }
}
