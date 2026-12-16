import {V,PI,C,WHITE,type Builder} from './build'
import {sign,txt} from './signs'
import {lamp} from './lanterns'
import {fifth as f,bendStart,bendEnd,streetHeight,inlandTurn,streetEnd} from '../marina-park-way'
import {embankment as h,quay as t,streetZ as z0} from '../seafront'
import {random} from '../space'
import {asphaltMaterial,pavingMaterial,paving} from './street'
import {advance,measure} from '../peninsula'
import {strip,surface,point} from './park-surface'
import {car} from './vehicles'
import {tree,groundShade} from './foliage'
import {palm} from './palm'
import {flowerbed} from './garden'
import {walkway,chatting} from './people'
import {bayfrontPark} from './bayfront'
import {bayGlass} from './bay-glass'

const stone=0xd1c9b7,edge=0xbab1a2,iron=0x3a464b,pale=0xe9e6d9,green=0x346256
const asphaltTop=h+.094
const landingSpur=measure([-158,-136,-131,-123,-118,-115,bendEnd-1.23,
  ...Array.from({length:59},(_,i)=>bendEnd+(bendStart-bendEnd)*i/58)].map(x=>({x,z:z0+streetHeight(x)})))

function conventionWay(k:Builder){
 const path=measure([...Array.from({length:53},(_,i)=>{
   const x=streetEnd+(inlandTurn-streetEnd)*i/52
   return {x,z:z0+streetHeight(x)}
 }),{x:-191,z:z0+streetHeight(-191)},...landingSpur])
 strip(k,path,-4.365,4.365,asphaltTop,asphaltTop,asphaltMaterial(k),WHITE,5.95)
 for(const side of [-1,1]){
   const outer=4.364+(side>0?2.55:2.675)
   const a=side>0?4.364:-outer,b=side>0?outer:-4.364
   strip(k,path,a,b,t,t,pavingMaterial(k),C(0xfff8eb).multiplyScalar(1.069))
   const q=side*4.403
   const clear=(x:number)=>x>=-131&&x<=-123||x> -98&&x< -91||x>=-75&&x<=-69
   for(let j=1;j<path.length;j++){
      const A=path[j-1],B=path[j]
      if(clear((A.x+B.x)/2))continue
      const p=point(A,q,t+.022),r=point(B,q,t+.022)
      const m=p.clone().lerp(r,.5),s=p.distanceTo(r)
      k.box(m.x,m.y,m.z,.272,.173,s+.022,stone,'paint',Math.atan2(r.x-p.x,r.z-p.z))
   }
   strip(k,path,q-side*.424-.051,q-side*.424+.051,asphaltTop+.009,asphaltTop+.009,'matte',0xdcd7c4)
 }
 const len=path[path.length-1].dist
 for(let d=len-7.088;d>2;d-=7.61){
    const p=advance(path,d)
    k.box(p.x,h+.111,p.z,.112,.012,4.072,0xeaca77,'matte',Math.atan2(-p.nz,p.nx))
 }
 for(let d=len-9.611;d>4;d-=18.416){
    const p=advance(path,d,-5.822)
    const x=p.x,z=p.z
    k.pole(x,t+3.936,z,.126,7.856,iron,'steel',8,.071)
    k.pole(x,t+.581,z,.179,1.153,iron,'matte',9)
    const a=V(x,t+7.74,z),b=point(p,1.785,t+8.016)
    k.beam(a,b,.057,iron,'steel',7)
    k.box(b.x,b.y,b.z,.43,.153,.913,iron,'steel',Math.atan2(p.nx,p.nz))
    k.box(b.x,b.y-.072,b.z,.392,.042,.828,0xffebd6,'light',Math.atan2(p.nx,p.nz))
    lamp(k,b.x,b.y-.137,b.z,0xffddae,67.346,16.927,.413,.18)
 }
 const apron=path.filter(q=>q.x>=inlandTurn).map(q=>point(q,-7.01,t))
 surface(k,[...apron,{x:bendStart,z:-51.216},{x:inlandTurn,z:-51.216}],h+.079,asphaltMaterial(k),WHITE,6)
}
function vehicleLot(k:Builder){
 const r=random(43681),p=landingSpur.map(q=>point(q,6.908,t))
 surface(k,[...p,{x:f.access,z:-82.618},{x:f.access,z:f.curb},{x:-158,z:f.curb}],
   h+.088,asphaltMaterial(k),WHITE,6)
 for(const [x0,count,z,dir] of [[-155.81,33,-90.116,1],[-153.047,22,-79.314,-1],[-153.047,21,-73.782,1]]){
   for(let j=0;j<=count;j++){
     const x=x0+j*2.713
     if(z> -78&&x>-100.5||z>-84&&x>-94.4)break
     k.box(x,h+.106,z,.096,.012,5.357,0xdbd8c7,'matte')
     if(j===count||r()<.684||z< -89&&Math.abs(x+104.9)<3)continue
     const dx=x+1.334+(r()-.5)*.138
     car(k.b,dx,h+.096,z+(r()-.5)*.197,PI*.5*dir*(r()<.78?-1:1)+.021*(r()-.5),235+j*17+(dir<0?10:0)+(z< -89?5:0))
     k.box(dx,t+.041,z-dir*2.09,1.746,.139,.178,0xbab7ac)
   }
 }
 k.box(-125,h+.106,-76.556,56.18,.011,.093,0xe9dfbd,'matte')
 // A small hipped-roof pay shelter near the deviation in the inlet road.
 const x=-80.236,z=-84.079,a=.435
 k.box(x,t+1.385,z,5.43,2.795,3.642,0xdfd3b8,'matte',a)
 k.box(x,t+1.709,z,5.468,1.116,3.69,0x305666,bayGlass(k.b),a)
 k.box(x,t+2.811,z,6.498,.279,4.725,green,'steel',a)
 for(const s of [-1,1])k.box(x+s*.982*Math.sin(a),t+3.459,z+s*.982*Math.cos(a),6.236,.137,2.836,0x609b87,'metal',a,.417*s)
 for(let i=-2;i<=2;i++)for(const s of [-1,1]){
    k.box(x+Math.cos(a)*i*1.316+s*1.868*Math.sin(a),t+1.372,z-i*Math.sin(a)*1.316+s*1.868*Math.cos(a),
      .107,2.755,.124,0xe2d9c9,'paint',a)
 }
 for(let j=0;j<4;j++){
   const x=-111.7-12.756*j
   k.box(x,t+.168,-68.065,4.482,.37,1.617,edge)
   tree(k,x,-68.065,t+.334,4.592+r()*2,4.602+r(),495+j)
 }
}

function rail(k:Builder,left:number,right:number,z:number,high=1.015){
 const w=right-left,length=w/Math.ceil(w/2.61)
 for(const y of [.277,.604,high])k.beam(V(left,t+y,z),V(right,t+y,z),y===high?.043:.021,iron,'steel',8)
 k.box((left+right)/2,t+.029,z,w+.118,.164,.253,stone)
 for(let i=0;i<=Math.ceil(w/2.61);i++){
    const x=left+i*length
    k.pole(x,t+high*.5,z,.05,high,iron,'steel',8)
    k.pole(x,t+.155,z,.087,.207,iron,'steel',8)
 }
}
function gate(k:Builder){
 const x=f.gate,z=f.edge-.075
 const signboard=sign(k.b,'fifth-harbor',1280,176,(c,w,h)=>{
    c.fillStyle='#174c51';c.fillRect(0,0,w,h)
    c.strokeStyle='#f4dfbd';c.lineWidth=3;c.strokeRect(12,12,w-24,h-24)
    txt(c,'FIFTH AVENUE LANDING',w/2,h*.546,81,610,'#fff7e6','center',w*.91,'Georgia, serif')
 },.78)
 k.box(x,t+2.564,z,3.941,.563,.132,green,'metal')
 for(const s of [-1,1]){
    k.box(x+s*1.671,t+1.387,z,.221,2.771,.252,pale)
    k.panel(x,t+2.566,z+.07*s,3.84,.523,signboard,s>0?0:PI)
    k.box(x+s*.756,t+1.119,z,1.441,2.192,.052,0x2e5564,bayGlass(k.b))
    for(const d of [.079,1.124,2.185])k.box(x+s*.774,t+d,z,1.555,.063,.113,iron,'steel')
    for(const i of [0,1])k.box(x+s*(.062+i*1.427),t+1.093,z,.068,2.133,.095,iron,'steel')
    k.box(x+s*.14,t+1.226,z+.095,.036,.595,.076,edge,'metal')
    k.pole(x+1.654*s,t+2.872,z,.133,.308,0xffe3c1,'light',9)
    k.pole(x+1.654*s,t+3.116,z,.193,.209,green,'steel',9,.046)
    lamp(k,x+1.654*s,t+2.914,z+.142,0xffdbb2,13.31,6.725,.28,.132)
 }
 const lo=V(x,h-1.534,-102.04),hi=V(x,t,z)
 k.girder(lo,hi,2.695,.113,edge)
 for(const s of [-1,1]){
    const v=V(s*1.223,1.055,0)
    k.beam(lo.clone().add(v),hi.clone().add(v),.039,pale,'steel')
    for(let j=0;j<=5;j++){
       const p=lo.clone().lerp(hi,j/5)
       k.pole(p.x+v.x,p.y+.509,p.z,.041,1.092,pale,'steel',7)
    }
 }
 for(let j=-4;j<=4;j++){
    k.box(x+j*.31,t+.006,z+.816,.297,.011,.578,0xe3b551)
    for(let n=-2;n<=2;n++)k.box(x+j*.31+n*.055,t+.012,z+.816,.012,.01,.519,0xe9c257)
 }
}
function furniture(k:Builder){
 const z=f.curb-.421
 for(let i=0;i<6;i++){
   const x=-70.11-11.238*i
   k.pole(x,t+2.317,z,.069,4.63,iron,'steel',10)
   k.pole(x,t+.269,z,.136,.534,iron,'steel',10)
   k.pole(x,t+4.609,z,.306,.108,iron,'metal',12,.182)
   k.pole(x,t+4.425,z,.16,.275,0xf3eeee,'light',10,.251)
   k.pole(x,t+4.252,z,.198,.062,iron,'steel',10)
   lamp(k,x,t+4.442,z-.049,0xffddb7,32.817,12.588,.489,.15)
   k.block(x,z,.28,.263,4.739)
   groundShade(k,x,t+.018,z,.832,1.103)
   if(i%2===0){
      const a=x-2.119
      for(let j=0;j<=4;j++){
         const tone=j%2===0?0xa67148:0x895b3f
         k.box(a,t+.458,z-.468+.099*j,2.164,.055,.09,tone,'paint')
         k.box(a,t+.563+j*.104,z+.013+j*.019,2.164,.09,.057,tone,'paint',0,.172)
      }
      for(const s of [-1,1]){
         const x=a+s*.836
         k.box(x,t+.224,z-.239,.075,.457,.385,iron,'steel')
         k.box(x,t+.389,z-.251,.076,.081,.572,iron,'steel')
         k.box(x,t+.735,z+.119,.083,.646,.083,iron,'steel',0,.178)
         k.box(x,t+.674,z-.208,.082,.068,.492,iron,'steel')
         k.box(x,t+.567,z-.442,.068,.233,.071,iron,'steel')
      }
      groundShade(k,a,t+.013,z-.188,3.196,1.53)
      k.block(a,z-.161,2.198,.696,1.056)
   }else{
      const a=x+1.942
      k.box(a,t+.228,z-.053,2.343,.472,.811,edge)
      k.box(a,t+.45,z-.053,2.405,.097,.881,stone)
      flowerbed(k,a,t+.477,z-.053,2.276,.767,3697+i)
      groundShade(k,a,t+.012,z-.154,3.617,1.631)
      k.block(a,z-.053,2.413,.917,.914)
   }
 }
}
export function fifthAvenue(k:Builder){
 conventionWay(k)
 const width=f.west-f.east,mid=(f.west+f.east)*.5
 k.box(mid,h-1.729,(f.edge+f.inner+.291)/2,width,3.526,f.inner-f.edge+.291,0x96897e,'matte')
 k.box(mid,h-.631,f.edge,width,1.417,.19,0xada397)
 k.box(mid,h-1.552,f.edge,width,.391,.216,0x706c62)
 vehicleLot(k)
 const w=f.west-f.access
 // A continuous public walkway runs across the end of the lot.
 const floor=pavingMaterial(k)
 surface(k,[{x:f.east,z:f.edge},{x:f.west,z:f.edge},{x:f.west,z:f.inner+.146},
   {x:f.access,z:f.inner+.146},{x:f.access,z:f.curb},{x:f.east,z:f.curb}],t,floor,C(0xfffbf5).multiplyScalar(1.077))
 for(let x=f.west-.08;x>f.east;x-=3.454){
    const z=x>f.access?f.inner:f.curb
    k.box(x,t+.004,(z+f.edge)*.5,.025,.006,z-f.edge,0x9f927e)
    k.box(x,h-1.039,f.edge-.079,.183,2.148,.144,edge,'matte')
 }
 k.box(mid,t+.004,f.edge+.515,width,.01,.026,0x85796f)
 k.box((f.east+f.access)/2,t+.038,f.curb,f.access-f.east,.197,.296,edge)
 k.box(f.access,t+.051,(f.curb+f.inner)/2,.277,.212,f.inner-f.curb,edge)
 const cap=(f.west+f.access)/2
 k.box(cap,t+.002,f.curb-.206,w-.041,.011,.367,0xb87967)
 for(let i=0;i<4;i++){
   const x=f.access-1.429-i*1.22
   k.pole(x,t+.445,f.curb+.388,.09,.892,0xccad57,'steel',9)
   k.pole(x,t+.716,f.curb+.388,.094,.126,pale,'paint',9)
 }
 rail(k,f.east,f.gate-1.686,f.edge)
 rail(k,f.gate+1.686,f.west+.143,f.edge)
 gate(k)
 furniture(k)
 bayfrontPark(k)
 walkway(k.b,f.east+1.42,-95.779,f.west-2.19,-95.779,11,.178,.726)
 chatting(k.b,-87.07,-97.45,1.536,2,.561)
 chatting(k.b,-111.482,-97.382,1.483,2,.574)
 chatting(k.b,-60.413,-90.194,.179,3,.865)
 k.b.actor(-99.397,-97.56,PI+.211,'idle',{skin:15})
}
