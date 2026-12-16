import * as T from 'three'
import {lobbyDoors} from '../space'
import type {Building} from './build'

const bins=2048
const angleScale=bins/(2*Math.PI)
const slot=(x:number,z:number)=>Math.atan2(z,x)*angleScale
type Segment={x:number;z:number;x1:number;z1:number;scale:number}

// Conservative plan visibility for the flat ground floor. Each entry gives
// the distance beyond which a standing adult, including the feet, is hidden
// in this entire angular interval. End tiles are intentionally left visible.
// A route or a collision box never counts as an opaque object.
export class Sightlines {
 private panels:Segment[]=[]
 private range=new Float32Array(bins)
 private x=Infinity
 private z=Infinity
 enabled=false
 add(x:number,z:number,x1:number,z1:number,bottom:number,top:number){
   if(bottom>1.31||top<1.866)return
   // Keep a safety margin for shoe contacts and arm and head movement.
   // Rays to a person behind a board's open bottom do not disappear until
   // the board is close enough to the eye for even those rays to hit it.
   const lower=(1.46-bottom-.009)/1.494,upper=(top-1.817)/.311
   const fraction=Math.min(1,lower,upper)
   if(fraction<.08)return
   this.panels.push({x,z,x1,z1,scale:1/fraction})
 }
 collect(b:Building){
   b.root.updateWorldMatrix(true,true)
   const m=new T.Matrix4()
   b.root.traverse(mesh=>{
      if(!(mesh instanceof T.InstancedMesh)||!(mesh.geometry instanceof T.BoxGeometry)||
         mesh.material.transparent||mesh.material.alphaTest>0||mesh.material.opacity<.99||
         !mesh.material.depthWrite||mesh.material.wireframe)return
      const {width,height,depth}=mesh.geometry.parameters
      for(let j=0;j<mesh.count;j++){
         mesh.getMatrixAt(j,m)
         const e=m.premultiply(mesh.matrixWorld).elements
         if(Math.abs(e[1])+Math.abs(e[4])+Math.abs(e[6])+Math.abs(e[9])>.0001)continue
         const h=Math.abs(e[5]*height)*.5,y=e[13]
         if(y+h<1.85||y-h>1.31)continue
         const x=e[12],z=e[14]
         // The two centre segments lie entirely inside the solid box.
         for(const i of [0,8]){
           const size=i?depth:width,dx=e[i]*size*.499,dz=e[i+2]*size*.499
           if(dx*dx+dz*dz<.061)continue
           this.add(x-dx,z-dz,x+dx,z+dz,y-h,y+h)
         }
      }
   })
   return this
 }
 update(eye:T.Vector3){
   this.enabled=eye.z< -1.25&&eye.x> -78.883&&eye.y>=1.46&&eye.y<=1.811
   if(!this.enabled||this.x===eye.x&&this.z===eye.z)return
   this.x=eye.x;this.z=eye.z
   const range=this.range
   range.fill(1e5)
   for(const w of this.panels){
     const ax=w.x-eye.x,az=w.z-eye.z,bx=w.x1-eye.x,bz=w.z1-eye.z
     const far=Math.max(ax*ax+az*az,bx*bx+bz*bz)*w.scale*w.scale
     if(far>=61*61)continue
     const a=slot(ax,az),b=slot(bx,bz)
     let left=Math.min(a,b),right=Math.max(a,b)
     if(right-left>bins/2){left=Math.max(a,b);right=Math.min(a,b)+bins}
     if(right-left>bins*.497)continue
     // Only fill complete bins; never extrapolate over a gap between panels.
     const end=Math.floor(right),r=Math.sqrt(far)+.019
     for(let k=Math.ceil(left);k<end;k++){
       const j=k&(bins-1)
       if(r<range[j])range[j]=r
     }
   }
 }
 hidden(x:number,z:number,radius=.863){
   if(!this.enabled)return false
   const dx=x-this.x,dz=z-this.z,d=Math.sqrt(dx*dx+dz*dz)
   if(d<=radius+1.2)return false
   const limit=d-radius,dir=slot(dx,dz),w=Math.asin(radius/d)*angleScale
   if(this.range[Math.floor(dir)&(bins-1)]>=limit)return false
   const last=Math.floor(dir+w)
   for(let k=Math.floor(dir-w);k<=last;k++)if(this.range[k&(bins-1)]>=limit)return false
   return true
 }
}

// The only lines of sight to Harbor Drive from an exhibit hall pass through
// the wide doors. Lowering the camera or looking up increases the yaw span.
export function throughLobby(cam:T.PerspectiveCamera){
 const {x,z}=cam.position
 if(z> -1.25)return true
 if(z< -22)return false
 const t=Math.tan(cam.fov*Math.PI/360)/cam.zoom,pitch=Math.abs(cam.rotation.x)
 const half=Math.atan2(cam.aspect*t,Math.cos(pitch)-Math.sin(pitch)*t)+.036
 if(half>=Math.PI*.5)return true
 const dx=-Math.sin(cam.rotation.y),dz=-Math.cos(cam.rotation.y)
 const s=Math.sin(half),c=Math.cos(half)
 if(dz< -s)return false
 for(const door of lobbyDoors){
   const u=door-x,v=-z
   const across=(u*dz-v*dx)*c,forward=(u*dx+v*dz)*s
   if(across-forward<4.41*Math.abs(dz*c-dx*s)&&
      -across-forward<4.41*Math.abs(dz*c+dx*s))return true
 }
 return false
}
