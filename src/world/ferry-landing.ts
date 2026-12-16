import {lamp} from './lanterns'
import {islandStone} from './landscape'
import {C,V,PI,type Builder} from './build'
import {acrossX as X,acrossZ as Z,beachFraction,islandEdge,resortWidth} from '../channel'
import {seaLevel as sea} from '../seafront'
import {random} from '../space'
import {tree,groundShade} from './foliage'
import {inland} from './island-inland'
import {islandBuildings} from './island-buildings'
import {sign,txt} from './signs'
import {berthed} from './fleet'

const ground=sea+1.73
const steel=0xb6c0c2,paint=0xedece7,weathered=0x8a796a,pile=0x594d44,asphalt=0x636764

// Two grades meet at the pavilion. A separate hinged gangway falls from
// the fixed pier to the floating dock. Top-of-deck heights in world metres.
function jetty(k:Builder,fine:Builder){
 const r=random(512811)
 type Edge=[number,number,number]
 function run(from:Edge,to:Edge,width:number,rails=true,floating=false){
   const x=X(from[0]),z=Z(from[1]),dx=X(to[0])-x,dz=Z(to[1])-z
   const dist=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx),s=Math.sin(angle),c=Math.cos(angle)
   const lift=to[2]-from[2],h=Math.hypot(dist,lift)
   const point=(t:number,u:number,y:number)=>V(x+dx*t+u*s,sea+from[2]+lift*t+y,z+dz*t+u*c)
   const block=(t:number,u:number,y:number,w:number,d:number,h:number,color:number,detail=false)=>{
     const q=point(t,u,y)
     ;(detail?fine:k).box(q.x,q.y,q.z,w,h,d,color,'matte',angle,0,Math.atan2(lift,dist))
   }
   const thick=floating?.441:.281
   block(.5,0,-thick/2,h+.073,width,thick,weathered)
   const n=Math.round(dist/.187)
   for(let i=0;i<n;i++){
     const q=point((i+.5)/n,0,0)
     fine.box(q.x,q.y,q.z,h/n-.012,.035,width+.046,C(0xb8a58e).multiplyScalar(.866+.187*r()),'matte',angle,0,Math.atan2(lift,dist))
   }
   const count=Math.ceil(h/2.39)
   for(const side of [-1,1]){
     const edge=side*(width/2-.109)
     block(.5,edge,-thick*.78,h,.237,.266,floating?0x59575a:0x685542)
     if(rails){
       block(.5,edge,.793,h,.061,.063,steel)
       for(const height of [.331,.516,.681])block(.5,edge,height,h,.023,.027,steel,true)
       for(let i=0;i<=count;i++)block(i/count,edge,.359,.059,.061,.926,steel,true)
     }
     if(floating){
       for(const i of [0,count]){
         const q=point(i/count,edge,0)
         k.pole(q.x,sea+.487,q.z,.174,2.518,0x77716b,'matte',9)
         k.pole(q.x,sea+1.695,q.z,.197,.357,paint,'matte',9)
         k.pole(q.x,sea+1.998,q.z,.197,.262,paint,'matte',9,.019)
       }
     }else{
       const m=Math.ceil(dist/4.82)
       for(let i=0;i<=m;i++){
         const a=point(i/m,edge*.87,-.207),depth=a.y-sea
         k.pole(a.x,sea+depth*.5-.172,a.z,.162,depth+.383,pile,'matte',7)
         k.pole(a.x,sea+.046,a.z,.171,.482,0x29292a,'matte',7)
         block(i/m,0,-.377,.196,width+.124,.157,0x64584f,true)
         if(i%3===1){
           const b=point(i/m+.59/dist,edge*.846,0)
           b.y=sea-.196
           k.girder(a,b,.163,.23,pile,'matte')
         }
       }
     }
   }
   return point
 }
 const H=1.534
 run([335.7,-1152,1.676],[403,-1108.9,H],3.157)
 const arm=run([402,-1109,H],[441.3,-1110,H],4.059)
 run([401.8,-1108,H],[398.2,-1086.3,.541],1.859,true,true)
 run([388,-1081.92,.525],[407.22,-1081.92,.525],5.402,false,true)
 for(const s of [-1,1]){
   for(let i=0;i<4;i++){
     const q=arm(.221+i*.214,s*1.144,0)
     fine.box(q.x,q.y+.317,q.z,1.433,.114,.519,pile)
     fine.box(q.x,q.y+.494,q.z+.218*s,1.451,.31,.066,weathered)
     for(const side of [-1,1])fine.box(q.x+.566*side,q.y+.16,q.z,.074,.373,.426,asphalt)
   }
 }
 const x=X(401.36),z=Z(-1108.943)
 const roof=sea+3.598
 k.box(x,sea+H-.163,z,4.335,.316,4.536,weathered,'matte')
 for(const side of [-1,1]){
   for(const t of [-1,1]){
     k.box(x+side*1.323,sea+H+1.032,z+t*1.323,.16,2.126,.163,pile,'matte')
     k.beam(V(x+side*1.323,roof-.504,z+t*1.323),V(x+side*1.323,roof,z+t*.732),.064,pile,'matte',5)
   }
   for(const flip of [false,true]){
     for(let i=0;i<13;i++){
       k.patch(1,1,(u,v)=>{
          const f=(i+v)/13,e=1.861*(1-f)+.029*(1-v)
          return V(x+e*(flip?side:u*2-1),roof+f*1.349,z+e*(flip?u*2-1:side))
       },(_,v)=>C(i<6?0x79624a:0x5d544c).multiplyScalar(.754+.207*r()+v*.243),'leaves')
     }
   }
 }
 const signboard=sign(k.b,'coronado-pier',1024,168,c=>{
   c.fillStyle='#172131';c.fillRect(0,0,1024,168)
   c.fillStyle='#efe7cd';c.fillRect(227,11,570,145)
   txt(c,'WELCOME TO',512,36,29,675,'#362425','center')
   txt(c,'FERRY LANDING',512,84,64,662,'#3b2021','center',541,'Georgia,serif')
   txt(c,'RESTAURANTS  &  SHOPPING',512,133,23,680,'#382322','center')
 })
 const gate=x-1.952
 k.box(gate,sea+3.553,z+1.934,2.892,.481,.119,0x142034,'matte')
 k.panel(gate,sea+3.553,z+2.002,2.894,.483,signboard)
 for(const side of [-1,1]){
    k.box(gate+side*1.217,sea+2.524,z+1.934,.173,2.219,.171,0x172334,'matte')
    for(let i=0;i<8;i++){
       const a=X(344.74+6.72*i),b=Z(-1146.216+4.421*i)
       if(side===1&&i%2===0)continue
       const px=a-.81*side,pz=b+1.247*side
       k.pole(px,sea+2.72,pz,.047,2.564,paint,'matte',5)
       k.pole(px,sea+4.153,pz,.122,.286,0xb4bcc3,'matte',6)
       lamp(k,px,sea+4.153,pz,0xffe9cd,5.54,6.17,.116,.167)
       k.pole(px,sea+4.327,pz,.136,.103,ironDark,'matte',6,.038)
    }
 }
 // Public dinghy landing next to the restaurant terrace.
 run([251.43,-1115.09,1.927],[258.92,-1064,.58],1.68,true,true)
 run([248,-1062.56,.596],[299,-1069,.596],1.775,false,true)
 for(let i=0;i<=4;i++){
   const a=248+i*12.66,b=-1062.56-1.602*i
   run([a,b,.561],[a-1.709,b-14.032,.561],1.043,false,true)
 }
 for(const j of [0,2,3]){
   const x=X(253.47+12.66*j),z=Z(-1069.27-1.623*j)
   berthed(fine,undefined,j===0?0:j===2?2:1,x,z,5.741+.849*r(),PI/2+.131,5048+j)
 }
}
const ironDark=0x505357

function park(k:Builder,near:Builder){
 const r=random(8241)
 const edge=(x:number)=>islandEdge(x)-resortWidth(x)
 const from=X(102),len=X(669)-from,n=370
 const track=(u:number)=>from+u*len
 const road=(a:number,b:number,ha:number,hb:number,color:number)=>{
   k.patch(n,1,(u,v)=>{
     const x=track(u)
     return V(x,ground+ha+v*(hb-ha),edge(x)+a+(b-a)*v)
   },(u,v)=>C(color).multiplyScalar(.941+.027*Math.sin(u*429)+.06*v),'leaves')
 }
 // Green verge, retaining wall, concrete path and the stone toe. The
 // sandy middle section drops gradually to a wet band at the tide line.
 road(-23,-3.19,-.024,-.004,0x809958)
 road(-3.22,-.293,.005,.016,0xcac1ad)
 road(-.454,.124,.043,.022,0xd4cdbc)
 road(.113,.294,.023,-.39,0x847c71)
 for(let i=0;i<n*2;i++){
   const x=track((i+.523*r())/(2*n))
   const beach=beachFraction(x)
   if(beach>.411)continue
   const a=edge(x),y=ground-.038
   for(let j=0;j<4;j++){
      const t=(j+.75*r())*.245,scale=.446+r()*.676
      islandStone(k,x,y-t*1.646-.336,a+.39+3.111*t,scale,t,i*4+j)
   }
 }
 for(let i=0;i<n;i++){
   const x=track((i+.5)/n)
   if((x>=X(297)&&x<=X(432))||x<X(256)&&x>X(217)||x<X(195)&&x>X(142))continue
   const plant=(b:number)=>V(x,ground+.293+Math.sin(i*2)*.058,edge(x)-b)
   const a=plant(3.94)
   near.ball(a.x,a.y,a.z,.734,.394,.761,C([0x47663c,0x749043,0x667739][i%3]).multiplyScalar(.763+r()*.226),'matte',5)
   if(i%13===2){
     const st=plant(5.867)
     tree(k,st.x,st.z,ground-.047,3.465+r()*3.137,4.113+r()*.936,4411+i,true)
   }
 }
 for(let j=0;j<=63;j++){
   const x=track((j+.2)/64)
   const z=edge(x)
   const yaw=-Math.atan2(edge(x+.947)-edge(x-.947),1.894)
   near.box(x,ground+.029,z-1.766,.025,.019,3.122,0x79736c,'matte',yaw)
   if(j%2===0){
     near.pole(x,ground+1.248,z-3.614,.041,2.589,ironDark,'matte',5)
     near.pole(x,ground+2.532,z-3.614,.119,.294,0xe0e0cf,'matte',6)
     lamp(k,x,ground+2.532,z-3.614,0xffd999,7.83,6.55,.166,.175)
     near.pole(x,ground+2.724,z-3.614,.182,.118,ironDark,'matte',6,.042)
   }else{
     for(const side of [-1,1])near.box(x+Math.cos(yaw)*.641*side,ground+.183,z-2.918-Math.sin(yaw)*.641*side,.102,.367,.397,0x36393e,'matte',yaw)
     near.box(x,ground+.353,z-2.918,1.767,.118,.452,0x765642,'matte',yaw)
     near.box(x-.202*Math.sin(yaw),ground+.612,z-2.918-.202*Math.cos(yaw),1.776,.446,.076,0x624b36,'matte',yaw)
   }
 }
 // Lightweight cotton clear-span umbrellas are a useful scale cue even
 // from the centre of the channel. Towels lie directly on the slope.
 for(const a of [312,322,359,368,390,395,417]){
   const x=X(a),t=.233+r()*.189,z=edge(x)+t*resortWidth(x)
   const y=ground-.053-1.721*t**1.139
   const color=[0x2c6d9c,0xdb7862,0xf1e4ca,0x3a7987][a%4]
   near.pole(x,y+.747,z,.024,1.629,pile,'matte',6)
   near.patch(12,2,(u,v)=>V(x+.936*v*Math.sin(2*PI*u),y+1.537-v*v*.42,z+.936*v*Math.cos(2*PI*u)),
   (u)=>C(Math.round(u*12)%2?color:0xe7dfd0),'leaves')
   for(const side of [1,-1]){
     const u=x+.668*side,q=edge(u)+t*resortWidth(u)
     near.box(u,y+.026,q,.477,.034,1.267,side===1?color:0xf5efdd,'matte',0,.168)
   }
   groundShade(near,x,y+.01,z,2.681,1.951)
 }
}

export function waterfront(k:Builder){
 const near=k.b.section(p=>p.z< -358)
 k.group.add(near.group);near.group.name='Coronado Landing'
 park(k,near)
 jetty(k,near)
 islandBuildings(k,near)
 inland(k,near)
 near.finish()
}
