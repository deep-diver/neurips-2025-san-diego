import * as T from 'three'
import {V,C,PI,WHITE,type Building,type Builder} from './build'
import {groundShade} from './foliage'
import {lamp,runningLights} from './lanterns'
import {portion} from './food'
import {serviceTents} from '../reception'
import {random} from '../space'

const steel=0xc5c3bf,slate=0x333436,cloth=0x465031,ivory=0xf7f2e5
function chafingDish(k:Builder,x:number,y:number,z:number,off:number,id:number,busy:boolean){
 const copper=0xccb295
 for(const d of [-1,1]){
    const a=x+d*.234
    k.beam(V(a,y+.013,z+.151),V(a,y+.152,z-.129),.013,steel,'steel')
    k.beam(V(a,y+.013,z-.151),V(a,y+.152,z+.129),.013,steel,'steel')
    k.box(a,y+.031,z,.036,.025,.318,slate,'steel')
    k.pole(x+.123*d,y+.049,z,.059,.093,steel,'metal',12)
    k.pole(x+.123*d,y+.099,z,.064,.012,slate,'metal',12)
 }
 k.rounded(x,y+.185,z,.594,.144,.394,.057,steel,'steel')
 k.rounded(x,y+.261,z,.653,.026,.429,.012,0xacaeab,'foil')
 k.rounded(x,y+.267,z,.557,.018,.333,.007,id%2?0x863c19:0x56652e,'matte')
 const m=new T.Matrix4().makeRotationY(id>5?PI:0).setPosition(x,y+.276,z)
 portion(k,'pan',id,m)
 if(busy)return
 const a=V(x+.071,y+.301,z+.081*off)
 for(const side of [-1,1]){
   const q=V(x+.187+.018*side,y+.384,z+.278*off)
   k.beam(V(a.x+side*.031,a.y,a.z),q,.01,steel,'foil')
   k.box(q.x,q.y,q.z,.032,.024,.181,copper,'steel',.535*off,-off*.214)
 }
}
// Guests approach odd and even pans from opposite sides of the counter.
const servingAt=(x:number,j:number)=>(x<0?[1,2,5,6,9,10]:[2,3,4,7,8,9]).includes(j)
function counter(k:Builder,x:number,z:number,d:number,seed:number){
 const r=random(seed)
 k.block(x,z,d,1.066,1.177)
 k.box(x,.432,z,d,.858,1.011,cloth,'fabric')
 groundShade(k,x,.019,z,d*1.43,2.671)
 k.box(x,.864,z,d+.083,.06,1.121,0x48472f,'fabric')
 for(const off of [-1,1]){
    k.patch(134,3,(u,v)=>{
      const p=.552+v*(.025*Math.cos(96*PI*u)+.031*Math.cos(82*PI*u+v*.486))
      return V(x+(u-.5)*(d+.08),.879-v*.836,z+off*p)
    },(u,v)=>C(cloth).multiplyScalar(.887+.083*Math.sin(u*PI*26)-.394*v),'fabric')
 }
 // Pans alternate with salad bowls and cardboard service plates at
 // the accessible ends. The food and menu are illustrative.
 for(let j=0;j<12;j++){
   const a=x+(j-5.5)*.879,off=j%2?1:-1
   if(j===0||j===11){
      for(const side of [-1,1]){
        const high=.069+.122*r()
        for(let i=0;i<11;i++){
           k.pole(a,.904+high*i/10,z+.254*side,.148,.009,ivory,'paint',16,.172)
        }
        k.pole(a,.904+high*.5,z+.254*side,.144,high,0xe2dcc9,'paint',16)
        k.pole(a,.916+high,z+.254*side,.162,.009,ivory,'paint',16)
      }
   }else{
      const busy=servingAt(x,j)
      chafingDish(k,a,.895,z+.023*off,off,j,busy)
      for(const s of [1,-1]){
         const zz=z+.389*s
         if((j+s)%4===0&&(!busy||s!==off)){
           k.box(a,.973,zz,.292,.151,.183,0x8a623c,'matte',.264)
           for(let row=0;row<23;row++){
              k.box(a+(r()-.5)*.233,1.091+r()*.027,zz+.111*(r()-.5),.043,.147,.025,row%4?ivory:0x465674,'paint',r(),.01,.3*(r()-.5))
           }
         }else{
           const p=V(a,.901,zz)
           k.pole(p.x,p.y+.064,p.z,.089,.125,ivory,'paint',14,.135)
           k.pole(p.x,p.y+.125,p.z,.129,.011,0xeee3cd,'paint',14)
           const m=new T.Matrix4().makeRotationY(j*1.732*s).setPosition(a,1.03,zz)
           portion(k,'bowl',j+1,m)
         }
      }
   }
 }
}

// The reception photograph shows white fabric roofs with open sides.
// Preserve the nine-metre exit path between the stands at the terrace.
export function buffet(b:Building,side:number){
 const k=b.section(p=>p.z<5&&p.z> -88&&p.x*side>-24)
 const {x,z,width,depth}=serviceTents[side<0?0:1],half=depth*.5
 const m=b.material('canopy-white',()=>new T.MeshLambertMaterial({
   vertexColors:true,side:T.DoubleSide,emissive:0xe0d9c5,emissiveIntensity:.163
 }))
 for(let panel=0;panel<3;panel++){
   const cx=x+(panel-1)*width/3
   for(const s of [-1,1]){
     const ray=(u:number,v:number)=>V(cx+(u-.5)*width/3,3.36-v*.718-.061*Math.sin(u*PI)+.013*Math.sin(u*PI*32)*v,z+v*s*half)
     k.patch(49,3,ray,(u,v)=>C(ivory).multiplyScalar(.917+.068*Math.cos(u*PI*32+v)),m)
     k.patch(49,1,(u,v)=>{
        const a=ray(u,1)
        a.y-=v*(.198+.024*Math.cos(u*16*PI))
        return a
     },(u)=>C(ivory).multiplyScalar(.91+.064*Math.sin(u*PI*37)),m)
     k.beam(ray(0,1),ray(1,1),.048,ivory,'steel',8)
     for(const f of [0,1])k.beam(ray(f,1),ray(f,0),.038,ivory,'steel',8)
   }
   k.girder(V(cx,2.613,z-half),V(cx,2.613,z+half),.053,.082,ivory)
   k.box(cx,2.548,z,.127,.069,1.64,WHITE,'hot')
   lamp(k,cx,2.404,z,0xffedcf,5.367,5.419,.561,0,true)
 }
 const bulbs:[number,number,number,number,number][]=[]
 for(const s of [-1,1]){
    const zz=z+s*half
    for(let j=0;j<=3;j++){
       const a=x+width*(j/3-.5)
       k.pole(a,1.306,zz,.043,2.622,ivory,'steel')
       k.pole(a,.11,zz,.12,.22,0x4b4d4b,'matte')
       k.block(a,zz,.175,.175,2.63)
       k.beam(V(a,2.119,zz),V(a,2.703,zz-s*.689),.026,ivory,'steel')
    }
    for(let i=0;i<13;i++){
       const xx=x+width*(i-6)/13
       k.beam(V(xx,2.602,zz),V(xx,2.376,zz),.009,0x37363a,'matte',4)
       k.ball(xx,2.342,zz,.043,.057,.043,0xffedcd,'hot',7)
       bulbs.push([xx,2.332,zz,0xffdeba,.061])
    }
    const yaw=s>0?PI:0
    for(let j=1;j<=10;j++){
       const pan=x+(j-5.5)*.879
       if((j%2?1:-1)===s&&servingAt(x,j)){
         b.actor(pan-.171*s,z+s*.941,yaw,'serve',{size:1,pan:j%5})
         continue
       }
       if(j===(s<0?1:10)||j===(side>0?5:4))continue
       const variation=Math.sin(j*2.66+side*.571+s)
       const holding=j%5===2||j%5===3
       b.actor(pan-.063*s+.036*variation,z+s*(1.247+.143*variation),
           yaw+(holding?.463:.281)*variation,holding?'carry':'stand')
    }
 }
 k.group.add(runningLights(b,bulbs))
 counter(k,x,z,10.929,side<0?402:319)
 k.finish()
}
