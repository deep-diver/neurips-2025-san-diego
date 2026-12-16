import * as T from 'three'
import {C,V,PI,WHITE,type Builder} from './build'
import {court,pavilion} from '../peninsula'
import {grade} from './park-surface'
import {paving} from './street'
import {groundShade} from './foliage'
import {TAU} from '../space'

const dark=0x365655,rail=0x829595,concrete=0xd3cdbc
export function picnicTable(k:Builder,x:number,z:number,y:number,a:number){
 const wood=0x957257
 const p=(s:number,h:number,d:number)=>V(x+Math.cos(a)*s+Math.sin(a)*d,y+h,z-Math.sin(a)*s+Math.cos(a)*d)
 const plank=(h:number,w:number,d:number)=>{
   const q=p(0,h,d)
   k.box(q.x,q.y,q.z,1.86,.071,w,wood,'paint',a)
 }
 for(let j=-2;j<=2;j++)plank(.758,.136,j*.146)
 for(const s of [-1,1]){
   for(let j=-1;j<=1;j++)plank(.442,.104,s*.763+.113*j)
   for(const t of [-1,1]){
    k.girder(p(s*.643,0,t*.624),p(s*.643,.728,t*.162),.073,.093,dark,'paint')
   }
   k.girder(p(s*.639,.372,-.908),p(s*.639,.372,.908),.084,.107,dark,'paint')
 }
 k.block(x,z,1.881,1.883,.775)
 groundShade(k,x,y+.033,z,3.052,2.519,a)
}

function gazebo(k:Builder){
 const x=pavilion.x,z=pavilion.z
 const top=V(x,grade+4.875,z)
 const pitch=(u:number,y:number,r:number)=>V(x+r*Math.sin(u),grade+y,z+r*Math.cos(u))
 k.pole(x,grade-.042,z,4.527,.113,0xc9c1b2,'matte',8)
 for(let j=0;j<8;j++){
   const theta=(j+.5)*PI/4,phi=theta+PI/4
   const a=pitch(theta,3.166,4.992),b=pitch(phi,3.166,4.992)
   const c=pitch(theta,1.69,3.913)
   k.box(c.x,c.y,c.z,.429,3.38,.424,concrete,'paint',theta)
   k.box(c.x,grade+.211,c.z,.553,.406,.518,0xc5bba9,'paint',theta)
   k.block(c.x,c.z,.552,.552,3.4)
   groundShade(k,c.x,grade+.027,c.z,1.516,1.52)
   k.patch(20,4,(u,v)=>a.clone().lerp(b,u).lerp(top,v),(u,v)=>C(0x35606a).multiplyScalar(.811+.281*Math.sin(u*PI)+.123*v),'fabric')
   k.girder(a,b,.211,.176,0x345158,'steel')
   for(let s=0;s<10;s++){
      const edge=a.clone().lerp(b,s/10)
      edge.y+=.036
      k.beam(edge,top.clone().setY(top.y+.067),s?.021:.051,s?0x56757b:0x78989a,'steel',6)
   }
   k.girder(c.clone().setY(grade+3.291),top,.183,.184,dark,'paint')
 }
 k.pole(x,top.y,z,.642,.239,0x6a8179,'metal',8,.129)
 for(const side of [-1,1])picnicTable(k,x,z+side*1.412,grade+.022,0)
 // Recessed stepped entry and galvanised rail towards the courts.
 for(const s of [-1,1]){
    for(let i=0;i<=8;i++){
      const a=V(x+s*4.577,grade+.131+i*.117,z-2.394),b=a.clone().setZ(z+2.394)
      k.beam(a,b,.022,rail,'steel',6)
    }
    for(let j=-1;j<=1;j++)k.pole(x+s*4.577,grade+.551,z+j*2.39,.035,1.093,rail,'steel',9)
    k.block(x+s*4.577,z,.148,4.842,1.073)
 }
}
function hoop(k:Builder,x:number,z:number,s:number){
 const h=grade+.023
 const support=V(x+s*.543,h,z),goal=V(x-s*1.616,h+3.05,z)
 k.box(support.x,h+1.754,z,.148,3.514,.168,0x245546,'steel')
 k.box(support.x,h+.067,z,.326,.126,.316,rail,'steel')
 k.beam(support.clone().setY(h+3.374),V(x-s*1.184,h+3.374,z),.092,dark,'metal',10)
 for(const t of [-1,1])k.beam(support.clone().setY(h+3.47),V(x-s*1.253,h+3.574,z+t*.683),.035,dark,'metal',8)
 k.box(x-s*1.176,h+3.486,z,.069,1.074,1.834,0xe7e8e5,'metal')
 const face=x-s*1.216
 for(const sign of [-1,1]){
   k.box(face,h+3.337,z+sign*.307,.014,.473,.038,0x944632,'matte')
   k.box(face,h+3.337+sign*.22,z,.016,.033,.601,0x974735,'matte')
 }
 k.box(x-s*1.293,h+3.051,z,.196,.102,.193,0xdf512f)
 const ring=new T.TorusGeometry(.234,.016,7,32).rotateX(-PI/2).translate(goal.x,goal.y,goal.z)
 k.addGeometry(ring,0xd24321,'steel')
 const n=12
 const at=(j:number,i:number)=>{
    const a=TAU*(i+.5*(j%2))/n
    return V(goal.x+(.234-.016*j)*Math.cos(a),goal.y-j*.094,z+(.234-.016*j)*Math.sin(a))
 }
 for(let j=1;j<=5;j++)for(let i=0;i<n;i++)for(const q of [0,1])k.beam(at(j,i),at(j-1,i+(j%2?1:-1)*q),.0034,0xbec3be,'paint',4)
 k.block(support.x,z,.245,.248,3.57)
 groundShade(k,support.x,h+.013,z,.754,.728)
}
export function courts(k:Builder){
 const x=court.x,z=court.z
 const y=grade+.017
 paving(k,x,y,z,24.246,27.576,false,.94,0xdbdfdb)
 for(let i=-4;i<=4;i++)k.box(x,y+.002,z+i*2.836,24.246,.004,.014,0x928d89,'matte')
 const lines=0xf4ede1
 for(const s of [-1,1]){
    const p=z+s*6.849
    const r=1.371
    k.pole(x,y+.005,p,r,.009,0x3c494d,'paint',52)
    for(const j of [-1,1])for(let i=0;i<3;i++){
       const d=Math.sqrt(Math.max(0,r*r-(i*.317+.286)**2))
       k.box(x+j*(i*.317+.286),y+.012,p,.172,.01,2*d,0xfff5df,'matte')
    }
    for(const t of [-1,1]){
       const a=x+t*10.561
       hoop(k,a,p,t)
       k.box(a,y+.012,p,.059,.013,12.311,lines,'matte')
       k.box(x,y+.012,p+t*6.13,21.12,.013,.051,lines,'matte')
       const circle=(cx:number,r:number,half=false)=>{
         const g=new T.RingGeometry(r-.026,r+.026,72,1,half?(t===1?PI*.5:-PI*.5):0,half?PI:TAU)
         k.addGeometry(g.rotateX(-PI/2).translate(cx,y+.024,p),lines,'matte',false)
       }
       circle(a-t*4.334,1.659);circle(a-t*1.587,5.49,true)
       for(const off of [-1,1]){
          k.box(a-t*2.162,y+.008,p+off*1.692,4.331,.015,.046,lines,'matte')
          k.box(a-t*.798,y+.009,p+off*5.49,1.587,.015,.047,lines,'matte')
       }
       k.box(a-t*4.331,y+.008,p,.052,.015,3.419,lines,'matte')
    }
    k.box(x,y+.023,p,.048,.013,12.23,lines,'matte')
 }
 gazebo(k)
}
