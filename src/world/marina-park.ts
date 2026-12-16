import {lamp} from './lanterns'
import {C,PI,V,WHITE,type Builder} from './build'
import {TAU,random} from '../space'
import {advance,parking,lotLength,shoreline,coastLength,plaza,fromEast,fromBay,surveyPoint,
  grassRise,stageLawn,perimeterPath,shellZ,shellX,court} from '../peninsula'
import {pierX,parkside,parkEdge,eastPath,westPath,embankment} from '../seafront'
import {entryPlaza} from './bay-cafe'
import {skylineTerrace} from './skyline-terrace'
import {grade,promenadeEdge,surface,strip,point,yawOf,lawn} from './park-surface'
import {asphaltMaterial,paving,pavingMaterial} from './street'
import {pier} from './pier'
import {sign,txt} from './signs'
import {rady} from './rady'
import {walkway,chatting} from './people'
import {groundShade,tree} from './foliage'
import {flowerbed,agave} from './garden'
import {car} from './vehicles'
import {courts,picnicTable} from './recreation'
import {breakwater,tuft} from './landscape'
import trees from '../../content/groves.json'

const ivory=0xe0d9c6,alloy=0x939e98,pine=0x365655,iron=0x484c4c
function lot(k:Builder){
 const r=random(88342)
 const side=(d:number)=>7.923+5.884*Math.min(1,Math.max(0,(d-9.711)/31.5))
 const t=grade+.031
 const A=parking
 strip(k,A,p=>-side(p.dist),p=>side(p.dist),t,t,asphaltMaterial(k),WHITE,5.94)
 for(const s of [-1,1]){
   const width=(q:{dist:number})=>s*side(q.dist)
   const outer=(q:{dist:number})=>width(q)+s*2.256
   strip(k,A,s<0?outer:width,s<0?width:outer,t+.016,t+.016,pavingMaterial(k),0xf3eed9)
   for(let i=1;i<A.length;i++){
     const a=A[i-1],b=A[i]
     if(a.dist<9.3||a.dist>lotLength-3.42||Math.abs(a.dist-51.3)<2.25)continue
     const p=point(a,width(a),t+.058),q=point(b,width(b),t+.058)
     const len=p.distanceTo(q)
     k.box((p.x+q.x)*.5,p.y,(p.z+q.z)*.5,.175,.14,len+.042,ivory,'matte',Math.atan2(q.x-p.x,q.z-p.z))
   }
   // Slanted parking along the curve. The central island leaves a
   // pedestrian cut-through and space for two short, dropped kerbs.
   const h=grade+.046
   let last=-20
   for(let d=21.63;d<lotLength-1.555;d+=3.151){
     const w=side(d)
     const p=advance(A,d)
     const angle=yawOf(p),start=point(p,s*(w-.165),h),end=point(p,s*(w-5.21),h)
     if(Math.abs(d-51.3)<3.35)continue
     k.box((start.x+end.x)*.5,h,(start.z+end.z)*.5,5.15,.024,.074,d>lotLength-9?0x7dadde:0xf1edca,'matte',angle)
     if(r()<.31||d-last<2.908||d>lotLength-6||Math.abs(d-51.618)<5.473)continue
     const q=advance(A,d+1.591,s*(w-2.788))
     const theta=yawOf(q)+(r()<.512?0:PI)+(r()-.5)*.065
     const id=53+Math.floor(d*4.712+11*r())
     car(k.b,q.x,t+.027,q.z,theta,id)
     for(const j of [-1,0,1])k.block(q.x+Math.cos(theta)*j*1.389,q.z-Math.sin(theta)*j*1.389,1.782,1.884,1.671)
     last=d
   }
   const stripAt=(d:number,off:number)=>point(advance(A,d),s*off,h)
   for(let j=-3;j<=3;j++){
     const a=stripAt(51.19+j*.542,1.181),b=stripAt(51.19+j*.542,side(51)-.203)
     const angle=Math.atan2(a.z-b.z,b.x-a.x)
     k.box((a.x+b.x)*.5,h,(a.z+b.z)*.5,a.distanceTo(b),.022,.211,0xe5decd,'matte',angle)
   }
   for(let d=3.74;d<lotLength-1;d+=11.36){
     const q=advance(A,d,s*(side(d)+1.987))
     if(s<0&&d<42||d<8||Math.abs(d-51)<3.41)continue
     const height=5.96+.62*r()
     k.pole(q.x,grade+height/2,q.z,.093,height,iron,'metal',8,.069)
     k.pole(q.x,grade+.284,q.z,.149,.585,0x676d6b,'steel')
     k.box(q.x,grade+height,q.z,.515,.14,.833,iron,'metal',yawOf(q))
     k.box(q.x,grade+height-.072,q.z,.395,.044,.716,0xfff1da,'light',yawOf(q))
     lamp(k,q.x,grade+height-.18,q.z,0xffedce,39,13,.507,.244)
     k.block(q.x,q.z,.336,.336,6.3)
   }
 }
 for(let d=26;d<lotLength-6;d+=4.462){
   if(Math.abs(d-51.4)<4.9||d>lotLength-11.24)continue
   const q=advance(A,d)
   k.pole(q.x,t+.06,q.z,1.338,.129,0xc4b9a1,'matte',18)
   k.pole(q.x,t+.132,q.z,1.188,.087,0x786044,'matte',18)
   if(d<lotLength-21)tree(k,q.x,q.z,t+.144,3.399+1.531*r(),2.993+1.117*r(),Math.round(d*42))
   else agave(k,q.x,t+.156,q.z,1.694,1.22,714)
   k.block(q.x,q.z,1.873,1.872)
 }
 for(let i=0;i<9;i++){
   const p=advance(A,(i+.5)*2.987)
   k.box(p.x,t+.018,p.z,.089,.033,1.63,0xd6a64c,'matte',yawOf(p))
 }
 // Parking information and pay stations.
 const notice=sign(k.b,'bay-parking',328,506,(c,w,h)=>{
    c.fillStyle='#1a4262';c.fillRect(0,0,w,h);c.fillStyle='#f5f4eb';c.fillRect(14,189,w-28,h-203)
    txt(c,'P',w/2,95,164,715,'white','center')
    txt(c,'PAY HERE',w/2,248,57,790,'#254453','center')
    txt(c,'10 AM – 8 PM',w/2,329,37,620,'#2d404b','center')
    txt(c,'←    →',w/2,427,101,820,'#254453','center')
 })
 for(const d of [39.19,66.33,lotLength-3.42]){
   const p=advance(A,d,14.217),a=yawOf(p)-PI/2
   k.pole(p.x,grade+1.054,p.z,.067,2.151,alloy,'steel',8)
   for(const off of [0,PI])k.panel(p.x+.044*Math.sin(a+off),grade+1.946,p.z+.044*Math.cos(a+off),.521,.803,notice,a+off)
   k.block(p.x,p.z,.336,.336)
   const q=advance(A,d-.72,14.203)
   k.box(q.x,grade+.683,q.z,.48,1.411,.343,0x345767,'metal',a)
   k.box(q.x,grade+1.362,q.z,.52,.166,.393,0x344145,'steel',a)
   k.box(q.x+Math.sin(a)*.176,grade+1.054,q.z+Math.cos(a)*.176,.364,.406,.029,0xbfd2d2,'foil',a)
   k.block(q.x,q.z,.497,.523,1.489)
 }
}
function coastalBench(k:Builder,d:number,inward:boolean){
 const sitting=advance(shoreline,d,inward?-.77:-4.116)
 const a=yawOf(sitting)+(inward?-.5:.5)*PI
 const x=sitting.x,z=sitting.z
 const p=(dx:number,y:number,f:number)=>V(x+dx*Math.cos(a)+f*Math.sin(a),grade+y,z-dx*Math.sin(a)+f*Math.cos(a))
 // Concrete base with a slatted teak seat and rounded metal arms.
 for(const s of [-1,1]){
    const q=p(.807*s,.221,0)
    k.box(q.x,q.y,q.z,.187,.439,.56,0xc3c2b8,'matte',a)
    k.beam(p(.832*s,.414,.199),p(.832*s,.647,.135),.026,alloy,'steel',8)
    k.beam(p(.832*s,.647,.135),p(.832*s,.647,-.242),.026,alloy,'steel',8)
    k.beam(p(.832*s,.392,-.174),p(.832*s,.881,-.273),.023,alloy,'metal',8)
 }
 for(let i=0;i<9;i++){
    const q=i<5?p(0,.455,-.213+i*.106):p(0,.552+.093*(i-5),-.221-.018*(i-5))
    k.box(q.x,q.y,q.z,2.237,i<5?.061:.076,i<5?.093:.046,i%2===0?0x9e8063:0x856445,'paint',a,i<5?0:-.181)
 }
 groundShade(k,x,grade+.022,z,3.42,1.31,a)
 for(let j=-1;j<=1;j++){
   const q=p(j*.814,.36,0)
   k.block(q.x,q.z,.813,.679,.878)
 }
}
function plantings(k:Builder){
 const r=random(187162)
 for(const [id,[cx,cz,height,width]] of trees.entries()){
   const {x,z}=surveyPoint(cx,cz)
   if(Math.abs(x+28.1)<4.787&&Math.abs(z-shellZ)<10.872)continue
   if(Math.abs(x-court.x)<12.94&&Math.abs(z-court.z)<14.544)continue
   if(!k.b.map.free({x,z},.6))continue
   tree(k,x,z,grade-.021,height,width,id+3028)
   if(id%4===0)lamp(k,x+.839,grade+.184,z+.916,0xffd6a0,7.914,7.16,-.372,0)
   k.block(x,z,.291+.026*height,.291+.026*height,height)
   for(let j=0;j<13;j++){
     const a=j*TAU/13,d=1.016+r()*1.331
     tuft(k,x+Math.cos(a)*d,grade-.045,z+Math.sin(a)*d,.31+r()*.536,111+j*47)
   }
 }
 // Keep the luminaires just outside the walking curb. A shielded warm
 // strip on each post faces the path rather than the water.
 for(let d=6.72,j=0;d<coastLength-4;d+=11.83,j++){
   const p=advance(shoreline,d,.113)
   if(p.z<parkEdge+2.6&&Math.abs(p.x-pierX)<5.91)continue
   const byStage=(p.x>-23&&p.z<shellZ+32.5)
   const h=byStage?1.014:3.479
   const yaw=yawOf(p)
   k.pole(p.x,grade+h*.5,p.z,.061,h,iron,'matte',7)
   k.pole(p.x,grade+.224,p.z,.098,.479,iron,'steel',9)
   const q=point(p,byStage?-.064:-.289,grade+h-.096)
   k.box(q.x,q.y+.062,q.z,byStage?.219:.864,.113,.244,iron,'metal',yaw)
   const a=point(p,byStage?-.113:-.501,q.y-.04)
   k.box(a.x,a.y,a.z,byStage?.119:.257,.067,.189,0xffde9b,'light',yaw)
   lamp(k,a.x,a.y-.039,a.z,byStage?0xffce84:0xffdcaa,byStage?3.652:13.731,byStage?4.33:8.947,.341,byStage?.091:.129)
 }
 for(let d=6;d<coastLength-5;d+=d<225?23.916:8.731){
   const p=advance(shoreline,d)
   if(p.z<parkEdge+4&&Math.abs(p.x-pierX)<5.26)continue
   if(d>coastLength-38.41&&d<coastLength-23)continue
   coastalBench(k,d,d>235&&d<coastLength-43)
 }
 for(let i=0;i<1093;i++){
   const d=r()*coastLength,q=advance(shoreline,d,-4.864-.967*r())
   if(q.z<parkEdge+4&&Math.abs(q.x-pierX)<15.56||q.x>-45)continue
   tuft(k,q.x,grade-.046,q.z,.244+r()*.389,i+801)
 }
 for(const [j,[a,b]] of [[188,-356],[202,-362],[235,-356],[179,-380],[183,-434],[220,-440],[192,-455],[223,-459]].entries()){
   const q=surveyPoint(a,b)
   if(k.b.map.free(q,1.836))picnicTable(k,q.x,q.z,grade-.03,j%2?PI/2:0)
 }
}
function visitors(k:Builder){
 const b=k.b
 walkway(b,-113.18,parkEdge+2.267,pierX-2.23,parkEdge+2.267,6,.538,.554)
 walkway(b,pierX+1.88,parkEdge+2.267,-1.7,parkEdge+1.744,7,.219,.531)
 walkway(b,-1.65,parkEdge+1.727,36.136,parkEdge+1.639,4,.311,.634)
 walkway(b,-123.898,-185.61,-124.257,-258.71,7,.264,.618)
 walkway(b,-13.104,parkside-3.354,-13.134,fromBay(-391),5,.353,.654)
 walkway(b,-15.13,fromBay(-407.1),45.71,fromBay(-407.3),6,.397,.699)
 walkway(b,-19.86,shellZ-4.814,24.348,shellZ-4.824,4,.683,.791)
 walkway(b,-81.133,-204.16,-81.17,-253.54,5,.356,.574)
 for(const [x,z] of [[200,-353],[231,-428],[295,-461],[318,-428],[376,-443],[398,-430],[352,-460],[205,-454],[246,-463],[257,-334],[358,-390]]){
    const p=surveyPoint(x,z)
    chatting(b,p.x,p.z,2.26,3)
 }
}
export function marinaPark(k:Builder){
 promenadeEdge(k)
 breakwater(k)
 pier(k)
 lot(k)
 courts(k)
 entryPlaza(k)
 lawn(k)
 skylineTerrace(k)
 rady(k)
 plantings(k)
 visitors(k)
}
