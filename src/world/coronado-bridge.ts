import {lamp} from './lanterns'
import {C,V,type Builder} from './build'
import {bridgeLine} from '../channel'
import {seaLevel as sea} from '../seafront'

// The 2014 point cloud predates the conference. It provides the centre and
// crest of each blue girder. Sample five chords between concrete supports.
export function bridge(k:Builder){
 const N=bridgeLine.length-1
 const path=bridgeLine.map(({x,y,z})=>V(x,y,z))
 const stone=0xcec8ba
 for(let i=0;i<N;i++){
   const a=path[i],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z
   const d=Math.hypot(dx,dz),ry=-Math.atan2(dz,dx),grade=Math.atan2(b.y-a.y,d)
   const local=(u:number,y:number,v:number)=>V(a.x+Math.cos(ry)*u+Math.sin(ry)*v,a.y+y,a.z+Math.cos(ry)*v-Math.sin(ry)*u)
   const j=Math.floor(i/5),wide=j>=17&&j<=19
   const girder=wide?5.144:2.37
   const p=local(d/2,(b.y-a.y)/2,0)
   // Widen just enough to meet across the change of chord angle.
   const slab=(h:number,height:number,width:number,col:number)=>k.box(p.x,p.y+h,p.z,d+.38,height,width,col,'matte',ry,0,grade)
   slab(-girder*.5-.33,girder,11.782,0x235799)
   slab(-girder-.3,.336,12.013,0x153765)
   slab(-.263,.415,13.631,0x3266a3)
   slab(.044,.268,13.846,0x888989)
   for(const s of [-1,1]){
     const r=local(d/2,.493+(b.y-a.y)/2,6.763*s)
     k.box(r.x,r.y,r.z,d+.39,.618,.315,stone,'matte',ry,0,grade)
     const rib=local(0,-girder/2-.28,s*5.911)
     k.box(rib.x,rib.y,rib.z,.141,girder,.142,0x3566a1,'matte',ry)
   }
   if(i%3===0||wide){
     const side=(i%2?1:-1)*6.331
     k.beam(local(0,0,side),local(0,5.797,side),.077,0x888f96,'matte',4)
     k.beam(local(0,5.797,side),local(0,6.348,side*.637),.098,0x9aa2aa,'matte',4)
     const tip=local(0,6.283,side*.637)
     lamp(k,tip.x,tip.y,tip.z,0xffc473,0,0,0,.537)
   }
   if(i%5!==0||!i)continue
   const top=a.y-girder-1.2,bottom=sea+.884
   const H=top-bottom
   if(H<2)continue
   const neck=Math.min(4.694,H*.413),beam=wide?1.52:1
   for(const side of [-1,1]){
     const profile=[[0,2.65,5.463,3.5*beam],[H-neck,2.314,4.207,2.39*beam]]
     for(let j=1;j<=8;j++){
       const t=j/8,s=1-Math.sqrt(1-t*t)
       profile.push([H-neck+t*neck,2.314*(1-s),4.207+s*2.346,(2.39+.406*t)*beam])
     }
     for(let f=0;f<4;f++)k.patch(1,profile.length-1,(u,v)=>{
       const [y,inner,outer,w]=profile[Math.round(v*(profile.length-1))],edge=(f+u)%4
       return local(edge===0||edge===3?-w/2:w/2,bottom+y-a.y,side*(edge<2?inner:outer))
     },(_,v)=>C(stone).multiplyScalar(.741+.169*v),'fabric',false)
   }
   k.box(a.x,top+.414,a.z,3.455*beam,.894,13.046,0xb0aba4,'matte',ry)
   k.box(a.x,sea+1.028,a.z,4.823*beam,1.264,14.728,0xe3d8c5,'matte',ry)
   k.box(a.x,sea+.596,a.z,6.853*beam,.934,15.798,0xa59e93,'matte',ry)
   if(j>=17&&j<=20){
     for(const side of [-1,1]){
       const g=local(0,0,side*7.57)
       k.pole(g.x,sea+.511,g.z,6.021,1.293,0x4c4b41,'matte',12)
       k.pole(g.x,sea+1.206,g.z,5.417,.17,0xaa9982,'matte',12)
     }
   }
 }
 const start=path[0],end=path[path.length-1]
 // Both approaches continue inland, behind the waterfront.
 for(const [p,dx,dz] of [[start,149,0],[end,4,300]] as const){
   const length=Math.hypot(dx,dz),rise=sea+2.166-p.y
   k.box(p.x+dx/2,p.y+rise/2-1,p.z+dz/2,length+.39,2.125,13.517,0x577697,'matte',-Math.atan2(dz,dx),0,Math.atan2(rise,length))
   for(let i=1;i<7;i++){
     const t=i/7,h=p.y+rise*t-sea
     k.box(p.x+dx*t,sea+h/2,p.z+dz*t,2.765,h,3.634,stone,'matte')
   }
 }
}
