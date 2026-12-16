import {V,C,PI,type Builder} from './build'
import {ferryZ as z,pontoon as d,quay,seaLevel as sea} from '../seafront'
import {headPier,sidePier,longPiers} from '../berths'
import {sign,txt} from './signs'
import {surfaceTile} from './pier'
import {bayGlass} from './bay-glass'
import {lamp} from './lanterns'
import {paving} from './street'
import type {Footprints} from './water'

const white=0xe7e6de,pale=0xd6cec2,dark=0x282c2d,blue=0x24374b,metal=0x939696,
  base=sea+.599
function pile(k:Builder,x:number,z:number,h:number,dia=.393){
 k.pole(x,sea+(h-.66)*.5,z,dia/2,h+.66,dark,'matte',10)
 k.pole(x,sea+h,z,dia*.56,.137,white,'paint',12)
 k.pole(x,sea+h+.13,z,dia*.56,.235,white,'paint',12,.039)
 k.pole(x,sea+.668,z,dia*.583,.173,metal,'steel',10)
 k.pole(x,sea+h-.193,z,dia*.508,.055,metal,'steel',10)
}
function power(k:Builder,x:number,z:number,side:number){
 k.box(x,base+.035,z,.496,.071,.549,metal,'steel')
 k.box(x,base+.547,z,.357,1.037,.421,white)
 k.box(x,base+.94,z,.428,.198,.446,0x326078,'paint')
 k.box(x,base+1.111,z,.412,.164,.427,0xfff7ca,'light')
 k.box(x,base+1.222,z,.457,.062,.449,metal,'metal')
 lamp(k,x,base+1.113,z,0xffdfae,4.468,5.687,.213,.123)
 for(const s of [-1,1]){
    k.box(x,base+.747,z+s*.2,.281,.268,.097,metal,'metal')
    k.box(x,base+.765,z+s*.255,.235,.172,.068,blue)
 }
 // Coils secured to the shore-power stanchion.
 const loop=(u:number)=>V(x+side*(.225+.0041*u),base+.436+.184*Math.cos(u),z+.187*Math.sin(u))
 for(let j=0;j<36;j++)k.beam(loop(j*.612),loop((j+1.083)*.612),.016,0xb78635,'paint',5)
 k.beam(loop(0),V(x,base+.722,z+.254),.019,0xca963d,'paint',6)
}
function atMooring(k:Builder){
 // Timber wales, rubber rub rail and removable surface panels at the
 // extension joints. They run below the cleats and shore-power lines.
 const top=(x:number,z:number,w:number,depth:number)=>{
   paving(k,x,base+.008,z,w-.094,depth-.094,false,.867,0xd5cbba)
   const cross=depth>w,span=cross?depth:w
   const n=Math.ceil(span/3.447)
   for(const s of [-1,1]){
      const xx=x+(cross?s*w/2:0),zz=z+(!cross?s*depth/2:0)
      k.box(xx,base-.079,zz,cross?.115:w,.194,cross?depth:.115,0x8d6d55,'matte')
      k.box(xx,base-.115,zz,cross?.153:w,.066,cross?depth:.153,dark,'matte')
   }
   for(let j=0;j<n;j++){
      const d=span*((j+.499)/n-.5)
      k.box(x+(cross?0:d),base+.01,z+(cross?d:0),cross?w-.082:.035,.012,cross?.035:depth-.082,0x776b5d)
   }
 }
 top(-104.825,headPier,101.829,3.338)
 top(sidePier,-115.867,2.643,26.892)
 for(const [i,[x,l]] of longPiers.entries()){
    top(x,-103.588-l/2,2.011,l)
    for(const q of [.168,.756])power(k,x+.425,-103.588-l*q,1)
    for(let j=0;j<4;j++){
       const a=x-.681,b=-104.6-j*l*.313
       k.pole(a,base+.124,b,.268,.198,0x776b61,'steel',12)
       k.pole(a,base+.412,b,.234,.097,metal,'steel',10)
       k.pole(a,base+2.342,b,.238,.058,metal,'steel',10)
    }
    if(i%2===0)pile(k,x+.258,headPier+.61,2.741)
 }
 for(const x of [-136.961,-109.986,-82.572,-62.365]){
    power(k,x,headPier+1.259,-1)
    pile(k,x+2.941,headPier+1.256,3.307)
 }
 for(const q of [-104.871,-117.328,-127.597]){
    power(k,sidePier+.864,q,-1)
    pile(k,sidePier+.768,q+2.792,2.955)
 }
}

function dockRail(k:Builder,x:number,z0:number,xx:number,zz:number){
 const h=d.level
 const along=Math.abs(x-xx)>.02
 const n=Math.ceil(Math.hypot(xx-x,zz-z0)/2.21)
 for(let i=0;i<=n;i++){
    const a=x+(xx-x)*i/n,b=z0+(zz-z0)*i/n
    k.box(a,h+.555,b,.079,1.124,.079,white,'steel')
    k.box(a,h+.038,b,.142,.076,.161,metal,'steel')
 }
 for(const y of [.196,.53,.796,1.085]){
    k.box((x+xx)/2,h+y,(z0+zz)/2,along?Math.abs(xx-x)+.121:.061,y>1?.084:.045,along?.073:Math.abs(zz-z0)+.108,y>1?white:pale,'steel')
 }
}
export function floatingDocks(k:Builder){
 atMooring(k)
 // A concrete wing on either side of the sloping bridge carries the
 // signposts and isolates the footpath from the floating fingers below.
 for(const side of [-1,1]){
   const z0=z+side*1.429,end=side>0?-98.186:-150.718
   const span=Math.abs(end-z0),mid=(z0+end)/2
   k.box(-51.749,quay-1.434,mid,1.333,2.803,span,0x9b8e7c,'matte')
   paving(k,-51.872,quay+.004,mid,1.189,span,false,.996)
   k.box(-52.433,quay+.013,mid,.196,.197,span,0xbeb5a5)
   const upright=Math.ceil(span/2.997)
   for(let j=0;j<=upright;j++){
     const b=z0+(end-z0)*j/upright
     k.pole(-52.358,quay+.596,b,.048,1.127,metal,'steel',9)
     k.pole(-52.358,quay+.161,b,.084,.208,dark,'steel',8)
     k.box(-52.408,quay-.868,b,.215,1.656,.271,0x958a7c)
   }
   for(const h of [.244,.553,.826,1.151])k.box(-52.357,quay+h,mid,.06,h>1?.084:.043,span,h>1?metal:0x858785,'steel')
 }
 const y=d.level
 const floor=(x1:number,x2:number,z1:number,z2:number)=>{
    const x=(x1+x2)/2,z=(z1+z2)/2,w=x2-x1,h=z2-z1
    k.box(x,y-.45,z,w,.877,h,0x625244,'matte')
    surfaceTile(k,'wood_floor_deck',x,y,z,w,h)
    for(const s of [-1,1]){
       k.box(x,y-.032,z+h*s*.5,w,.183,.161,0xb09a73)
       k.box(x,y-.18,z+h*s*.5,w,.147,.192,dark,'matte')
       k.box(x,y+.009,z+(h*.5-.158)*s,w-.21,.012,.073,0xefd381)
    }
 }
 floor(d.left,d.right,d.far,d.near)
 floor(d.right,d.end,z-d.half,z+d.half)
 dockRail(k,d.left,d.far,d.left,d.near)
 dockRail(k,d.left,d.near,d.right,d.near)
 dockRail(k,d.right,z-d.half,d.end,z-d.half)
 dockRail(k,d.right,z+d.half,d.end,z+d.half)
 for(const [x1,x2] of [[d.left,-84.72],[-81.68,-75.703],[-73.188,d.right]]){
    dockRail(k,x1,d.far,x2,d.far)
 }
 for(const x of [d.left+.092,-80.776,-74.235,d.right-.097]){
    pile(k,x,d.near+.182,3.232,.476)
    k.pole(x,y+1.242,d.near+.184,.249,.21,0xe7e1ca,'paint',12)
    const z0=d.far-.103
    k.box(x,y-.307,z0,.237,.809,.126,dark,'matte')
    k.box(x,y+.036,z0,.328,.138,.205,white,'steel')
    k.box(x,y+.101,z0,.447,.071,.111,metal,'steel')
 }
 for(const x of [-84.212,-77.373,-72.752,-65.664]){
    k.pole(x,y+1.237,z+1.217,.046,2.448,white,'steel',8)
    k.pole(x,y+2.498,z+1.217,.169,.144,blue,'steel',11,.131)
    k.pole(x,y+2.347,z+1.217,.117,.194,0xfff7d8,'light',11)
    lamp(k,x,y+2.34,z+1.197,0xffe4bb,10.592,7.412,.25,.119)
    k.block(x,z+1.217,.123,.123)
 }
 // Life ring and placards on the pier, beside the gate to the main deck.
 const board=sign(k.b,'floatingPier',1160,272,(c,w,h)=>{
    c.fillStyle='#152f46';c.fillRect(0,0,w,h)
    c.strokeStyle='#b0ab98';c.lineWidth=4;c.strokeRect(10,10,w-20,h-20)
    txt(c,'CORONADO',w*.5,107,108,670,'#fff5e9','center',w*.9,'Georgia,serif')
    txt(c,'←   B O A R D I N G                 E X I T   →',w*.5,209,42,680,'#f4dfb0','center')
 })
 const sx=-78.624
 k.box(sx,y+.791,d.far,2.483,.601,.109,blue)
 k.panel(sx,y+.789,d.far+.057,2.433,.563,board)
 for(const x of [-79.173,-85.218]){
    const r=.288
    const p=(j:number)=>V(x+r*Math.sin(j*PI/18),y+.655+r*Math.cos(j*PI/18),d.near-.159)
    for(let j=0;j<36;j++)k.beam(p(j),p(j+1.112),.07,j%9<2?white:0xe45623,'paint',7)
    k.box(x,y+.653,d.near-.025,.683,.691,.131,0xb8bcb6)
 }
 for(const x of [-86.11,-82.316]){
   k.b.actor(x,z+.936,2.913,'idle',{skin:x<-85?2:13})
 }
}

// Former San Diego Rowing Club boathouse. Preserve the raised gable,
// wrap-around porch, white X rails and the old irregular footprint.
// No dining service or tenant signs were assumed for December 2025.
export function clubHouse(k:Builder,occlusion:Footprints){
 const cx=-67.914,cz=-153.192,y=quay-.117
 const outer=0xc6c3b9,glass=bayGlass(k.b),trim=0x786965
 const deck=(x:number,z:number,w:number,h:number)=>{
    k.box(x,y-.46,z,w,.862,h,0x433c35,'matte')
    surfaceTile(k,'wood_floor_deck',x,y,z,w,h)
    const n=Math.ceil(w/4.992),m=Math.ceil(h/4.874)
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const a=x+(w-.617)*(i/n-.5),b=z+(h-.574)*(j/m-.5)
      k.pole(a,sea+.558,b,.171,2.208,0x343332,'matte',8)
      occlusion.cast(a,b,6.992,6.381)
    }
 }
 deck(cx,cz,22.441,18.631)
 deck(-54.32,cz-3.484,6.943,11.642)
 deck(-61.099,-142.038,6.893,4.391)
 deck(-83.806,-158.573,9.714,6.026)
 const house=(x:number,z:number,w:number,h:number,rise:number)=>{
   k.box(x,y+rise*.513,z,w,rise,h,outer)
   k.box(x,y+rise*.544,z,w+.11,1.847,h+.11,0x1e343e,glass)
   for(const s of [-1,1]){
      k.box(x,y+.536,z+h*.5*s,w,.984,.246,trim)
      for(let i=0;i<=12;i++)k.box(x+w*(i/12-.5),y+1.917,z+s*h*.5,.102,3.762,.162,outer)
      for(let i=0;i<=9;i++)k.box(x+s*w*.5,y+1.917,z+h*(i/9-.5),.162,3.762,.096,outer)
   }
 }
 house(cx+.21,cz,18.931,13.94,3.652)
 house(-54.794,cz-3.541,6.243,10.716,3.466)
 const veranda=(left:number,x:number,z0:number,z1:number)=>{
    const n=Math.ceil(Math.hypot(x-left,z1-z0)/3.41)
    const p=(u:number,h:number)=>V(left+(x-left)*u,y+h,z0+(z1-z0)*u)
    for(let i=0;i<=n;i++){
       const a=i/n,b=(i+1)/n
       const q=p(a,0)
       k.box(q.x,y+1.757,q.z,.196,3.521,.192,white)
       k.box(q.x,y+.107,q.z,.325,.223,.332,trim)
       if(i===n)continue
       for(const h of [.167,1.041,3.41])k.girder(p(a,h),p(b,h),h>1? .137:.09,.115,h>2?trim:white)
       k.girder(p(a,.179),p(b,1.012),.081,.083,white)
       k.girder(p(b,.179),p(a,1.012),.081,.083,white)
       k.girder(p(a,2.513),p(a+.216/n,3.419),.101,.101,white)
       k.girder(p(b,2.513),p(b-.216/n,3.419),.101,.101,white)
    }
 }
 for(const s of [-1,1]){
    veranda(cx-11.014,cx+10.941,cz+s*9.123,cz+s*9.123)
    veranda(cx+11.023*s,cx+11.023*s,cz-9.123,cz+9.123)
 }
 // Hipped canopy with a central clerestory above. Both roofs retain
 // the gables, skylights and compact rooftop plant seen from the terrace.
 const roof=(x:number,z:number,y1:number,w:number,h:number,rise:number,col:number)=>{
   const t=h/2,d=Math.max(.091,w/2-t*.824)
   const q=(u:number,v:number,s:number)=>V(x+(u*2-1)*((1-v)*w*.5+v*d),y1+rise*v,z+s*t*(1-v))
   const end=(u:number,v:number,s:number)=>V(x+s*(w*.5+(d-w*.5)*v),y1+rise*v,z+(2*u-1)*t*(1-v))
   for(const s of [-1,1]){
     k.patch(1,1,(u,v)=>q(u,v,s),()=>C(col),'fabric')
     k.patch(1,1,(u,v)=>end(u,v,s),()=>C(col),'fabric')
     k.box(x,y1-.074,z+s*t,w,.217,.127,pale)
     k.box(x+s*w/2,y1-.074,z,.127,.217,h,pale)
     k.girder(q(0,0,s),q(0,1,s),.099,.093,pale)
     k.girder(q(1,0,s),q(1,1,s),.099,.093,pale)
     for(let j=1;j<14;j++)k.girder(q(j/14,0,s),q(j/14,.967,s),.033,.027,pale)
   }
   k.box(x,y1+rise,z,d*2+.111,.103,.151,pale)
 }
 roof(cx,cz,y+3.52,23.043,19.063,1.212,0xaeaaa5)
 roof(-54.523,cz-3.58,y+3.38,7.008,11.837,1.039,0x746765)
 roof(-83.707,-158.556,y+3.591,9.738,6.212,1.843,0x796f64)
 veranda(-88.31,-88.31,-161.32,-155.684)
 veranda(-79.17,-79.17,-161.32,-155.684)
 k.box(cx,quay+4.26,cz,12.331,.645,9.074,trim)
 for(const s of [-1,1]){
   const roof=(u:number,v:number)=>V(cx+12.615*(u-.5),y+6.393-v*1.696,cz+s*v*4.963)
   k.patch(1,1,roof,()=>C(0x5e5048),'fabric')
   const x=cx+s*6.15
   k.patch(2,1,(u,v)=>V(x,y+4.552+v*(1.838-1.795*Math.abs(2*u-1)),cz+9.88*(u-.5)),()=>C(0x19323b),'fabric')
   k.box(x,y+5.34,cz,.131,1.987,.146,white)
   for(const t of [-1,1])k.girder(V(x,y+4.68,cz+t*4.991),V(x,y+6.429,cz),.148,.158,white)
   for(let j=-3;j<=3;j++){
     const x=cx+j*1.542
     if(j===0)continue
     k.box(x,y+5.628,cz+s*2.38,.837,.137,1.6,0x496169,glass,0,.331*s)
   }
 }
 for(let j=-1;j<=1;j++){
    k.box(cx+2.218*j,y+5.059,cz-5.833,1.818,1.838,1.762,outer)
    k.pole(cx+2.218*j,y+6.045,cz-5.833,.615,.157,0x6d7375,'steel',12)
    k.pole(cx+2.218*j,y+6.134,cz-5.833,.477,.058,0x383e43,'steel',12)
 }
 // A shuttered entry on the causeway, distinct from the ferry ramp.
 for(let i=0;i<=5;i++){
    const q=cz-9.434+i*2.04
    k.box(-51.533,y+1.735,q,.179,3.514,.147,white)
    if(i===5)break
    k.box(-51.574,y+1.425,q+1.021,.083,2.88,1.883,0x424442)
    for(let j=0;j<=9;j++)k.box(-51.52,y+.176+j*.244,q+1.02,.052,.027,1.839,0x827c71)
 }
}
