import {V,C,PI,type Builder} from './build'
import {acrossX as X,acrossZ as Z} from '../channel'
import {seaLevel} from '../seafront'
import {random} from '../space'
import {car} from './vehicles'
import {groundShade,tree} from './foliage'
import {palm} from './palm'

const floor=seaLevel+1.73
// Public streets and coarse blocks behind the two waterfront rows. Do not
// project individual house footprints onto the panorama. Vary the ridge,
// set-back, and canopy independently to break up the distant silhouettes.
export function inland(k:Builder,near:Builder){
 const r=random(162204)
 const row=(a:number,b:number,dx:number,dz:number,count:number,seed:number)=>{
   const yaw=-Math.atan2(dz,dx)
   for(let i=0;i<count;i++){
     const x=X(a+i*dx)+.86*r(),z=Z(b+i*dz)+1.63*r()
     const w=(.429+r()*.132)*Math.hypot(dx,dz)
     const depth=5.871+r()*4.017,shade=[0xcfc7b2,0xede5d8,0xaa927f,0xd8ba92,0xabb4bb,0xeee9df][(seed+i)%6]
     const cover=[0xb16749,0x6e6862,0x574e4a,0x8c7764,0x875842,0x7d4639,0x696460][(seed+i)%7]
     const dark=[0x3b4f58,0x576066,0x414845][i%3]
     const h=(i+seed)%4===1?3.781+r():5.297+1.459*r()
     const box=(u:number,v:number,y:number,W:number,D:number,H:number,color:number)=>{
       k.box(x+u*Math.cos(yaw)+v*Math.sin(yaw),floor+y,z+v*Math.cos(yaw)-u*Math.sin(yaw),W,H,D,color,'matte',yaw)
     }
     box(0,0,h*.5-.114,w,depth,h+.26,shade)
     box(0,0,h,w+.474,depth+.512,.181,0xe0d9c8)
     const span=w*.5+.207,d=depth*.5+.238,rise=.638+r()*.87,cut=Math.min(.67*span,d*.685)
     const pos=(u:number,v:number,t:number)=>V(x+u*Math.cos(yaw)+v*Math.sin(yaw),floor+h+.081+rise*t,z+v*Math.cos(yaw)-u*Math.sin(yaw))
     for(const f of [-1,1]){
       k.patch(1,1,(u,v)=>pos((2*u-1)*(span-cut*v),f*d*(1-v),v),(_,v)=>C(cover).multiplyScalar(.84+.209*v),'leaves')
       k.patch(1,1,(u,v)=>pos(f*(span-cut*v),d*(1-v)*(2*u-1),v),()=>C(cover).multiplyScalar(.823),'leaves')
       for(let j=0;j<2;j++){
         const y=h*(.274+.426*j)
         box(f*w*.196,depth*.5,y,w*.239,.163,h*.218,dark)
         box(f*w*.196,depth*.5,y-h*.123,w*.27,.424,.128,shade)
         box(f*w*.499,.122,y,.155,depth*.274,h*.186,dark)
       }
     }
     if(i%3)box(-w*.323,.96,h+1.142,.613,.892,1.823,shade)
     if(i%3!==1)tree(k,x+span*.932,z+depth*.713,floor-.022,5.17+6.073*r(),6.322+3.102*r(),7601+i+seed)
   }
 }
 row(77,-1314,18.87,-3.92,11,91)
 row(283,-1346,17.34,-3.253,12,38)
 row(511,-1394,15.21,-3.755,11,74)
 row(71,-1381,20.26,-3.16,27,31)
 row(315,-1286,17.22,9.95,5,17)
 // Draw the two parking courts at the scale of the waterfront shops.
 // Most are occluded by the stone walls and clipped hedges at eye level.
 const court=(a:number,b:number,width:number,depth:number,yaw:number,cols:number,rows:number)=>{
   const cx=X(a),cz=Z(b)
   const pos=(x:number,z:number)=>[cx+x*Math.cos(yaw)+z*Math.sin(yaw),cz+z*Math.cos(yaw)-x*Math.sin(yaw)] as const
   k.box(cx,floor-.073,cz,width,.163,depth,0x696661,'matte',yaw)
   for(let j=0;j<rows;j++){
     const back=(j+.5-rows*.5)*depth/rows
     for(let i=0;i<cols;i++){
       const u=(i+.5-cols*.5)*width/cols
       const [x,z]=pos(u,back)
       if((i+j*3)%9===4){
          const h=2.973+1.391*r()
          tree(k,x,z,floor,h,3.267,3389+i+j*31)
          continue
       }
       if(r()<.271)continue
       car(near.b,x,floor+.014,z,yaw+(j%2?.5:-.5)*PI+.018*r(),Math.floor(r()*8),undefined,.679)
     }
     const [x,z]=pos(0,back+1.611)
     near.box(x,floor+.078,z,width-.439,.173,.177,0xb6b1a8,'matte',yaw)
   }
   for(const side of [-1,1]){
     const [a,b]=pos(side*(width*.5-.296),0)
     k.box(a,floor+.387,b,.862,.869,depth+.471,0x4c6738,'matte',yaw)
   }
 }
 court(228.54,-1203.72,21.329,32.345,.208,9,6)
 court(343.49,-1245.52,39.942,10.605,-.563,17,2)
 court(215,-1261.5,21.546,16.971,.208,9,3)
 const lane=(a:number,b:number,endX:number,endZ:number,width:number)=>{
   const x=X(a),z=Z(b),u=X(endX),v=Z(endZ),angle=-Math.atan2(v-z,u-x)
   k.box((x+u)/2,floor-.058,(v+z)/2,Math.hypot(u-x,v-z),.119,width,0x706e6b,'matte',angle)
   for(const s of [-1,1]){
     const c=s*width*.534
     near.box((x+u)/2+c*Math.sin(angle),floor-.018,(v+z)/2+c*Math.cos(angle),Math.hypot(u-x,v-z),.157,.832,0xbeb6aa,'matte',angle)
   }
 }
 lane(99,-1253,409,-1323,6.536)
 lane(192,-1162,157,-1328,6.263)
 lane(291,-1158,253,-1344,6.822)
 lane(447,-1199,284,-1296,4.31)
 lane(273,-1157,143,-1139,4.227)
 // The dark, window-height hedge between parking and the pedestrian plaza
 // forms a low irregular baseline, with openings where paths cross the lawn.
 const hedges=[[193,-1163,272,-1178],[302,-1168,319,-1174],[351,-1165,392,-1185],[405,-1188,429,-1202],[287,-1198,278,-1235],[264,-1157,271,-1159]]
 for(const [a,b,c,d] of hedges){
   const count=Math.ceil(Math.hypot(X(c)-X(a),Z(d)-Z(b))*.914)
   for(let j=0;j<count;j++){
     const t=(j+.5)/count
     const x=X(a+(c-a)*t),z=Z(b+(d-b)*t)
     const h=.71+.394*r()
     k.ball(x,floor+h*.441,z,.917,h*.723,.894,C([0x657536,0x466737,0x435928][j%3]).multiplyScalar(.779+.413*r()),'matte',6)
     if(j%4===1){
       groundShade(near,x,floor+.037,z,5.6,2.6)
       if(j%8===5)tree(k,x,z,floor-.1,2.755+2.661*r(),3.873+r(),4512+j,true)
     }
   }
 }
 for(const [j,[x,z]] of [[308,-1185],[290,-1171],[301,-1175],[390,-1202],[399,-1213],[333,-1212],[201,-1155],[185,-1155],[169,-1153],[280,-1279],[289,-1281],[411,-1282],[477,-1287],[192,-1256],[481,-1211],[468,-1210]].entries()){
   palm(k,X(x),Z(z),6.047+6.325*r(),1.616+1.14*r(),9302+j,floor-.076)
 }
}
