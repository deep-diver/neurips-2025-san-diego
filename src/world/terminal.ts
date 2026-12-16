import {C,PI,V,type Builder,type Paint} from './build'
import {lamp} from './lanterns'
import {random} from '../space'
import {apron,craneStations,sheds,freighter,mooring,sideApron,station} from '../terminal'
import {marinaX as X} from '../harbor-plan'
import {fromBay as Z} from '../peninsula'
import {embankment as y,seaLevel as sea} from '../seafront'

const cool=0x205b8d,white=0xe5e6df,dark=0x343e44,wire=0x354047
const tip=0xdbac48
function at(sx:number,sz:number,h?:number){
 const p=station(sx,sz,h)
 return V(p.x,p.y,p.z)
}
function light(k:Builder,p:ReturnType<typeof V>,col=0xffe29c,size=.52){
 lamp(k,p.x,p.y,p.z,col,0,0,0,size)
}

// The apron has two blue mobile cranes. At this distance the empty
// triangles in the boom matter as much as the steel edge members.
function mobile(k:Builder,j:number){
 const older=j===2
 const {x,z,headX,headZ,crest}=craneStations[j]
 const origin=at(x,z),end=at(headX,headZ,crest),top=end.y-y
 const yaw=-Math.atan2(end.z-origin.z,end.x-origin.x)
 const c=Math.cos(yaw),s=Math.sin(yaw)
 const P=(a:number,h:number,b:number)=>V(origin.x+c*a+s*b,y+h,origin.z-s*a+c*b)
 const box=(a:number,h:number,b:number,w:number,len:number,d:number,col:Paint)=>{
   const p=P(a,h,b)
   k.box(p.x,p.y,p.z,w,len,d,col,'matte',yaw)
 }
 const column=older?0xa89f71:0x1666a5,lattice=older?0x887a4d:0x2c929d
 for(const side of [-1,1]){
   box(-.49,1.092,side*2.36,13.78,1.55,1.021,0x3b3e3e)
   box(0,2.5,side*2.32,13.24,1.11,1.116,0x5d6364)
   for(const a of [-5.551,5.92]){
      box(a,2.1,side*3.58,1.246,1.167,4.513,0xd6bf7a)
      box(a,1.02,side*5.14,1.035,2.04,1.164,0xb08b37)
   }
 }
 box(-.6,3.37,0,12.789,1.935,6.156,0x334253)
 box(-1.1,5.78,0,8.467,3.28,5.396,column)
 box(-3.897,6.046,0,3.047,3.217,5.478,0xe9e9df)
 const mast=top*.513
 box(0,(mast+6.78)*.5,0,2.716,mast-6.78,3.016,column)
 box(0,mast-.84,0,3.137,1.475,3.579,column)
 box(1.65,mast-4.718,0,2.492,2.231,2.263,white)
 box(2.24,mast-4.472,0,1.391,1.582,2.328,0x234159)
 box(1.529,mast-5.874,0,2.976,.203,2.79,0x63645c)
 const heel=P(1.612,7.864,0),axis=end.clone().sub(heel).normalize()
 const across=V(s,0,c),normal=axis.clone().cross(across)
 const boom=(t:number,a:number,b:number)=>{
    const thick=.73+.21*Math.sin(t*PI)
    return heel.clone().lerp(end,t).addScaledVector(across,a*thick).addScaledVector(normal,b*thick)
 }
 const edge=.174
 for(const u of [-1,1])for(const v of [-1,1]){
   k.girder(boom(0,u,v),boom(1,u,v),edge,edge,lattice,'matte')
   for(let i=0;i<17;i++){
     if((u===v)!==(i%2===0))continue
     k.girder(boom(i/17,u,v),boom((i+1)/17,-u,v),.119,.141,lattice,'matte')
     k.girder(boom(i/17,u,v),boom((i+1)/17,u,-v),.119,.141,lattice,'matte')
   }
 }
 for(const d of [-1,1]){
   for(const a of [.529,.631,.748,.986]){
     k.girder(P(.126,mast-.658,d*1.119),boom(a,d,-1),.094,.087,wire,'matte')
   }
   k.girder(boom(.998,d,.39),V(end.x,end.y-24.349,end.z+d*.418),.102,.083,wire,'matte')
 }
 k.box(end.x,end.y-.426,end.z,2.445,1.231,2.712,column,'matte',yaw)
 k.box(end.x,end.y-24.781,end.z,.852,1.312,1.438,tip,'matte',yaw)
 k.box(end.x,end.y-25.785,end.z,5.849,.722,1.694,tip,'matte',yaw)
 light(k,V(end.x,end.y+.394,end.z),0xff5540,.569)
 light(k,P(.518,mast-.56,-1.79),0xfffadd,.532)
}

// A cargo vessel at berth, with two shipboard cranes, working hatches,
// white accommodation decks aft and a dark band just above the water.
function ship(k:Builder){
 const {bow,stern,beam}=freighter
 const L=stern-bow
 const width=(u:number)=>beam*.5*Math.min(1,.126+5.876*u,.853+(1-u)*2.238)
 const deck=(u:number)=>5.849+2.217*Math.max(0,1-7.713*u)**2+.16*Math.sin(u*PI)
 const atDeck=(u:number,h:number,side:number)=>{
   const x=bow+L*u,z=mooring(x)+side*width(u)
   return V(X(x),sea+h,Z(z))
 }
 for(const face of [-1,1]){
   k.patch(39,4,(u,v)=>atDeck(u,-.783+v*(deck(u)+.783),face*(.903+.097*Math.min(1,2.17*v))),
     (u,v)=>C(v<.26?0x8e4b37:0x47505a).multiplyScalar(.61+.498*v+.051*Math.sin(35*u)),'fabric',false)
   for(let j=0;j<24;j++){
     const p=atDeck(j/24,.073+deck(j/24),face),a=(1+j)/24,q=atDeck(a,.073+deck(a),face)
     k.girder(p,q,.218,.207,0xe8dec7,'matte')
     if(j%3===0)light(k,p,0xffdba6,.316)
   }
 }
 k.patch(39,1,(u,v)=>atDeck(u,deck(u),2*v-1),()=>C(0x9e8763),'fabric',false)
 for(const u of [0,1])k.patch(1,1,(s,t)=>atDeck(u,t*deck(u),2*s-1),()=>C(dark),'fabric',false)
 for(let i=0;i<4;i++){
   const p=atDeck(.166+i*.165,6.222,0)
   k.box(p.x,p.y,p.z,13.079,.932,9.028,0x958357,'matte',.014)
   k.box(p.x,p.y+.55,p.z,12.863,.297,8.977,i%2?0xb8bea0:0xbea168,'matte',.014)
 }
 for(const f of [.213,.691]){
   const p=atDeck(f,0,.43)
   const h=28.927
   k.pole(p.x,sea+10.54,p.z,1.097,14.78,0xefebd4,'matte',8)
   k.box(p.x,sea+17.669,p.z,2.422,4.398,2.311,0xcdc6aa,'matte')
   k.box(p.x+.962,sea+18.16,p.z+.87,1.451,1.33,1.184,0x445250,'matte')
   const a=V(p.x+.463,sea+15.216,p.z),b=V(p.x+6.788,sea+h,p.z-1.427)
   k.girder(a,b,.848,.636,0xdcd7ba,'matte')
   for(const s of [-1,1])k.girder(V(p.x,sea+19.314,p.z+s*.74),b,.119,.093,wire,'matte')
   k.girder(b,V(b.x,sea+12.915,b.z),.103,.096,wire,'matte')
   light(k,b,0xff6351,.431)
 }
 const p=atDeck(.897,0,0)
 for(let j=0;j<5;j++){
   const w=j===4?5.683:7.99,d=j===4?10.11:8.873
   const h=sea+6.683+j*1.931
   k.box(p.x,h,p.z,w,1.887,d,white,'matte')
   k.box(p.x,h+.976,p.z,w+.51,.187,d+.522,0xf4f1e2,'matte')
   if(j===4)k.box(p.x,h+.094,p.z,w+.074,1.09,d+.094,0x2b3b42,'matte')
   else for(let i=-2;i<=2;i++){
     k.box(p.x+i*1.426,h+.168,p.z-d/2,.739,.673,.138,0x3f5465,'matte')
     k.box(p.x+w/2,h+.168,p.z+i*1.61,.137,.673,.945,0x435765,'matte')
   }
 }
 const funnel=atDeck(.956,12.6,-.13)
 k.box(funnel.x,funnel.y,funnel.z,2.224,6.653,3.66,0x9b4837,'matte')
 k.box(funnel.x,funnel.y+2.67,funnel.z,2.375,1.553,3.827,0x313d47,'matte')
 const mast=V(p.x-2.01,sea+18.521,p.z)
 k.pole(mast.x,mast.y-1.89,mast.z,.174,5.124,white,'matte',6)
 k.box(mast.x,mast.y-.348,mast.z,.251,.276,4.722,white,'matte')
 light(k,mast,0xff562c,.494)
 for(const s of [-1,1])light(k,V(p.x,sea+14.633,p.z+s*4.894),0xffdf94,.592)
}

function quayWall(k:Builder){
 const asphalt=0x6c6c65
 for(let j=0;j<2;j++){
   const n=j?39:91
   const a=j?at(-157,-506):at(-937,-497)
   const b=j?at(-333,-211):at(-157,-506)
   const angle=-Math.atan2(b.z-a.z,b.x-a.x),d=a.distanceTo(b)
   const f=(t:number,h:number,offset:number)=>{
     const p=a.clone().lerp(b,t)
     return V(p.x-Math.sin(angle)*offset,sea+h,p.z-Math.cos(angle)*offset)
   }
   for(const [h,w,off,col] of [[1.173,2.171,1.147,0x494a45],[1.862,.579,.995,0x747776],[2.147,.263,.806,0xd1c9b1],[2.232,.107,-1.863,asphalt]]){
     const p=f(.5,h,off)
     k.box(p.x,p.y,p.z,d,w,w===.107?4.146:.931,col,'matte',angle)
   }
   for(let i=0;i<n;i++){
     const t=(i+.5)/n
     const p=f(t,1.091,1.695)
     k.box(p.x,p.y,p.z,1.006,2.25,.732,0x202126,'matte',angle)
     if(i%3===1){
       const q=f(t,2.581,.612)
       k.box(q.x,q.y,q.z,1.254,.65,.67,0xc99736,'matte',angle)
     }
   }
 }
}

// The cold stores remain inland. The western and central frontage sheds
// had already been demolished before 2025, revealing the working apron.
function cargoYard(k:Builder){
 const r=random(25738)
 for(const [a,b,c,d,ridge] of sheds){
   const x=(X(a)+X(c))*.5,z=(Z(b)+Z(d))*.5,w=X(c)-X(a),depth=Z(d)-Z(b)
   const h=station(a,b,ridge).y-y
   const tone=b===-337?0xc5bcac:0xf0ebde
   k.box(x,y+h*.5,z,w,h,depth,tone,'matte')
   k.box(x,y+h,z,w+.649,.431,depth+.861,0xdedcd3,'matte')
   k.box(x,y+h-.613,z-depth*.5,w+.542,.416,.682,0x847d72,'matte')
   for(let j=0;j<w/7.371-1;j++){
     const xx=x-.5*w+(j+.582)*7.371
     k.box(xx,y+h*.5,z-depth*.5,.307,h,.318,0xe9e4d9,'matte')
     if(j%3===0)k.box(xx+2.716,y+1.97,z-depth*.5,3.521,3.962,.193,j%7?0xbab6ae:0x393c3a,'matte')
   }
   for(let j=0;j<9;j++){
     const p=z-depth*.414+j*depth*.108
     k.box(x+w*.5,y+h*.5,p,.34,h,.327,0xd6d3c1,'matte')
     if(j===2||j===4||j===7)k.box(x+w*.5,y+2.009,p+3,.417,4.012,3.712,0x747c77,'matte')
   }
   if(b===-343)for(let j=0;j<3;j++)for(let i=0;i<2;i++){
      k.box(x-w*.361+j*13.391,y+h+.433,z+depth*(i-.5)*.509,12.244,.538,depth*.371,0x465968,'matte')
   }
 }
 // Container groups run parallel to the edge of the quay. Expose a
 // darker end frame and the square grille of each refrigerated unit.
 const box=(x:number,z:number,level:number,theta=0,closed=false)=>{
    const c=Math.cos(theta),s=Math.sin(theta)
    const px=X(x),pz=Z(z),py=y+.933+level*1.866
    const tint=C(closed?0x568abd:white).multiplyScalar(.749+.316*r())
    k.box(px,py,pz,7.494,1.815,1.619,tint,'matte',theta)
    k.box(px,py-.067,pz,7.541,1.593,1.58,0x868c8d,'matte',theta)
    if(!closed){
      k.box(px+3.79*c,py+.041,pz-3.79*s,.102,1.45,1.342,0xe0dfd2,'matte',theta)
      k.box(px+3.857*c,py+.331,pz-3.857*s,.098,.633,1.152,0x637077,'matte',theta)
    }
 }
 for(let j=0;j<6;j++){
    const z=-485.2+j*11.822
    for(let i=0;i<22;i++){
       const x=-864+i*13.978
       if(r()<.14||j%3===1&&i>14)continue
       box(x,z,0,.014)
       if(j===1||j===2&&r()>.42)box(x,z,1,.014)
    }
 }
 for(let j=0;j<5;j++)for(let i=0;i<8;i++){
   box(-421+4.227*i,-477+j*13.543,0,PI/2)
 }
 for(const [x,z,n,ny,angle] of [[-326,-403,6,4,0],[-282,-403,6,4,0],[-242,-402,3,4,0],[-254,-458,4,4,PI/2]]){
   for(let j=0;j<ny;j++)for(let i=0;i<n;i++){
      if(i===n-1&&j>2&&r()>.64)continue
      box(x+i*3.12*Math.sin(angle),z+i*2.826*Math.cos(angle),j,angle,r()<.06)
   }
 }
 // A bulk conveyor behind the container berth and its square transfer tower.
 const A=at(-1033,-346,52.45),B=at(-1008,-330,10.34)
 k.girder(A,B,4.295,4.654,0x656958,'matte')
 for(const [u,v] of [[-1032,-344],[-1011,-326],[-1042,-325]]){
    k.girder(at(u,v),A,.867,.829,0x975d41,'matte')
 }
 k.box(A.x,A.y-1.529,A.z,4.37,4.483,4.435,0xad8b60,'matte')
 light(k,A,0xff7754,.521)
 for(let j=0;j<10;j++){
    const p=at(-933+j*74,-402+7.21*Math.sin(j),27.151+j%3)
    k.pole(p.x,(y+p.y)/2,p.z,.162,p.y-y,0x696b67,'matte',6)
    k.box(p.x,p.y,p.z,2.335,.582,.793,0x3e5154,'matte')
    light(k,p,0xfff3cd,.773)
 }
}

// Small floating stage on the protected side of the terminal.
function workboat(k:Builder){
 const a=at(sideApron(-451)+9,-451),b=at(sideApron(-421)+9,-421)
 const angle=-Math.atan2(b.z-a.z,b.x-a.x)
 const p=a.clone().lerp(b,.512)
 k.box(p.x,sea+1.037,p.z,a.distanceTo(b),2.586,6.37,0x3d4d51,'matte',angle)
 k.box(p.x,sea+2.365,p.z,a.distanceTo(b),.242,6.622,0xe2cda7,'matte',angle)
 const q=a.clone().lerp(b,.79)
 k.box(q.x,sea+3.72,q.z,5.821,2.709,5.626,white,'matte',angle)
 k.box(q.x,sea+4.57,q.z,5.994,.621,5.704,0x374d58,'matte',angle)
 const tip=at(-171,-434,42.7)
 k.girder(p,tip,.723,.756,0xa3a696,'matte')
 k.girder(a,tip,.13,.14,dark,'matte')
 k.girder(V(tip.x,sea+6.967,tip.z),tip,.131,.13,dark,'matte')
 light(k,tip,0xff6059,.353)
 light(k,q,0xffe094,.419)
}

export function terminal(k:Builder){
 quayWall(k)
 cargoYard(k)
 for(let j=0;j<craneStations.length;j++)mobile(k,j)
 ship(k)
 workboat(k)
}
