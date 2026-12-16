import {lamp} from './lanterns'
import * as T from 'three'
import {C,PI,V,WHITE,type Builder} from './build'
import {random} from '../space'
import {floatingDocks,clubHouse} from './landing'
import {motorYacht} from './yacht'
import {fingers,slips,headPier,sidePier,longBerths,longPiers} from '../berths'
import {marinaX as X} from '../harbor-plan'
import {fromBay as Z} from '../peninsula'
import {seaLevel as y, type Footprints} from './water'
import {berthed,bayTraffic} from './fleet'

const chrome=0x9ba7ad,line=0x687680,window=0x182f45,white=0xfffcf0
// Build five moulds with a fine entry, flared topsides and a transom stern.
// All berths use the same moulds. The other pieces are regular instances.
function hull(sail:boolean,deck:boolean,stripe=false){
 const g=new T.PlaneGeometry(1,1,20,deck||stripe?1:9)
 const v=g.getAttribute('position'),colors=new Float32Array(3*v.count)
 for(let i=0;i<v.count;i++){
   const t=(i%21)/20,s=Math.floor(i/21)/(deck||stripe?1:9)
   const w=(sail?.646+.53*Math.sin(PI*t):.947+.088*Math.sin(PI*t))*Math.sqrt(1-Math.pow(t,4.65))
   const sheer=.86+.319*t**4
   const a=deck?1:stripe?.61+.092*s:s
   const half=w*.49*(.53+.47*a**.36)
   v.setXYZ(i,t-.5,(a-.093)*sheer,(deck?s*2-1:1)*half)
   const shade=deck?.81:stripe?.18:.27+.73*a**.51
   colors[i*3]=shade;colors[i*3+1]=shade;colors[i*3+2]=shade
 }
 const geom=g.toNonIndexed()
 if(!deck){
   const orig=geom.attributes.position
   const vv:number[]=Array.from(orig.array)
   const out:number[]=[]
   const idx=g.getIndex()!
   for(let i=0;i<idx.count;i++)out.push(...colors.slice(idx.getX(i)*3,idx.getX(i)*3+3))
   for(let i=orig.count-1;i>=0;i--){
    vv.push(orig.getX(i),orig.getY(i),-orig.getZ(i));out.push(...out.slice(i*3,i*3+3))
   }
   geom.setAttribute('position',new T.Float32BufferAttribute(vv,3))
   geom.setAttribute('color',new T.Float32BufferAttribute(out,3))
 }else{
   const out:number[]=[],idx=g.getIndex()!
   for(let i=0;i<idx.count;i++)out.push(...colors.slice(idx.getX(i)*3,idx.getX(i)*3+3))
   geom.setAttribute('color',new T.Float32BufferAttribute(out,3))
 }
 geom.deleteAttribute('uv')
 geom.deleteAttribute('normal')
 geom.computeVertexNormals()
 return geom
}

function vessel(k:Builder,occlusion:Footprints,x:number,z:number,L:number,yaw:number,sail:boolean,rand:()=>number,large=false){
 const sin=Math.sin(yaw),cos=Math.cos(yaw)
 const w=L*(sail?.285:large?.247:.321),h=L*(sail?.094:.119)
 const pos=(a:number,b:number,c:number)=>V(x+cos*a+sin*c,y+b,z-sin*a+cos*c)
 function box(a:number,b:number,c:number,l:number,dy:number,d:number,color:number|T.Color,slant=0){
   const p=pos(a,b,c)
   k.box(p.x,p.y,p.z,l,dy,d,color,'matte',yaw,0,slant)
 }
 const rod=(a:number,b:number,c:number,d:number,e:number,f:number,r:number,col:number)=>k.beam(pos(a,b,c),pos(d,e,f),r,col,'matte',5)
 const hullColor=C(rand()<.108?(rand()<.55?0x1e425e:0x243750):white).multiplyScalar(.88+.2*rand())
 const mat=k.b.material('hulls',()=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 const m=new T.Matrix4().makeRotationY(yaw).scale(V(L,h,w)).setPosition(x,y,z)
 k.piece('hull'+sail,()=>hull(sail,false),m,hullColor,mat)
 k.piece('deck'+sail,()=>hull(sail,true),m,white,mat)
 k.piece('stripe'+sail,()=>hull(sail,false,true),m.clone().scale(V(1,1,1.006)),0x215987,mat)
 box(-.483*L,h*.364,0,.032*L,h*.735,w*(sail?.56:.862),hullColor)
 const canvas=[0x204364,0x2c6295,0x223044,0x0d2947,0x43707e,0xded7bb,0x315990,0x3f4759,0x54708b][Math.floor(rand()*9)]
 const cabin=(sail?.692:1.09)*(.83+.27*rand())
 const glass=C([window,0x426478,0x2e454b,0x304055,0x495763][Math.floor(rand()*5)])
 const short=rand()<.26
 box(-.062*L,h*.921,0,L*.61,h*.39,w*.743,white)
 box(-.047*L,h*(1.02+.17*cabin),0,L*.47,h*.347*cabin,w*.694,glass)
 box(-.074*L,h*(1.07+.38*cabin),0,L*.493,h*.119,w*.756,white)
 box(.176*L,h*(1.09+.08*cabin),0,L*.129,h*.253*cabin,w*.675,glass,-.48)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++)box((-.204+i*.111)*L,h*(.992+.22*cabin),s*w*.348,.104,h*.437*cabin,.071,white,i===3?-.29:0)
  rod(.063*L,h*1.02,s*w*.491,.472*L,h*1.41,0,.026,chrome)
  rod(-.45*L,h*.983,s*w*.382,.063*L,h*1.02,s*w*.491,.024,chrome)
  box(-.261*L,h*.632,s*w*.469,.179,h*.53,.121,rand()<.64?white:canvas)
 }
 if(sail){
  const mastx=.085*L,height=L*(1.038+.53*rand())
  rod(mastx,.99*h,0,mastx,height,0,.067,rand()<.32?line:0xf1eee0)
  rod(mastx,height,0,.494*L,.948*h,0,.018,chrome)
  rod(mastx,height,0,-.439*L,.878*h,0,.018,line)
  for(const s of [-1,1]){
   rod(mastx,height*.91,0,-L*.04,h*.85,s*w*.47,.012,line)
   rod(mastx,height*.688,0,mastx,height*.682,s*w*.363,.034,white)
  }
  rod(mastx,.247*height,0,-.314*L,.249*height,0,.062,chrome)
  box(-.115*L,.25*height,0,L*.395,.264,.24,canvas)
  box(-.312*L,h*1.526,0,L*.249,.155,w*.72,canvas)
  rod(-.418*L,h,0,-.418*L,h*1.511,0,.04,chrome)
 }else if(short&&!large){
  box(-.28*L,1.35*h,0,.26*L,.157,w*.765,canvas)
  rod(-.18*L,h*1.21,0,-.257*L,h*1.892,0,.081,chrome)
  box(-.246*L,h*1.821,0,L*.032,.136,L*.124,white)
 }else{
  box(-.188*L,h*1.679,0,L*.303,h*.347,w*.585,white)
  box(-.158*L,h*1.79,0,L*.309,h*.259,w*.612,glass)
  box(-.196*L,h*1.987,0,L*.428,h*.112,w*.658,rand()<.51&&!large?canvas:white)
  box(-.055*L,h*1.767,0,L*.139,h*.355,w*.61,glass,-.65)
  box(.281*L,h*.901,0,L*.196,.14,w*.394,rand()<.52?canvas:0xe9e3dc)
  rod(-.191*L,h*2.01,0,-.224*L,h*2.589,0,large?.125:.057,white)
  rod(-.226*L,h*2.5,0,-.238*L,h*(2.72+.626*rand()),0,.023,chrome)
  box(-.219*L,h*2.479,0,L*.078,.129,.756,white)
  if(large){
   const p=pos(-.226*L,2.684*h,0)
   k.ball(p.x,p.y,p.z,.483,.454,.483,white,'matte')
   for(let side of [-1,1]){
    for(let i=0;i<6;i++)box((i-2)*L*.094,h*.495,side*w*.455,L*.06,h*.148,.091,window)
    for(let i=0;i<9;i++)rod((i-5)*L*.079,.761*h,side*w*.442,(i-5)*L*.079,h*1.061,side*w*.442,.028,chrome)
    box(-.381*L,1.346*h,side*w*.284,.125,h*.99,.139,white)
   }
  }
 }
 occlusion.cast(x,z,L*1.21,w*1.6,.992,yaw)
}

export function marina(k:Builder,occlusion:Footprints){
 const rand=random(224788)
 bayTraffic(k.b)
 function dock(x:number,z:number,w:number,d:number){
   k.box(x,y+.267,z,w,.55,d,0x746657,'matte')
   k.box(x,y+.558,z,w+.038,.082,d+.037,0xc5b499,'matte')
   if(d>w){
    const n=Math.ceil(d/5)
    for(let i=0;i<n;i++)occlusion.cast(x,z+(i/n-.5)*d,4+w,8.7)
   }else{
    const n=Math.ceil(w/5)
    for(let i=0;i<n;i++)occlusion.cast(x+(i/n-.5)*w,z,8.7,4+d)
   }
 }
 // Floating walks follow the measured axes, with a fairway between
 // banks. Keep the seaward ends a few metres clear of passing traffic.
 const pile=(x:number,z:number,h=2.84)=>{
    k.pole(x,y+h*.473,z,.222,h,0x333a3c,'matte',8)
    k.pole(x,y+h-.029,z,.237,.223,0xecece1,'matte',8,.082)
    occlusion.cast(x,z,.865,1.54)
 }
 const head=(a:number,b:number,z:number,d=2.057)=>dock((a+b)*.5,z,b-a,d)
 const finger=(x:number,a:number,b:number,w=1.847)=>dock(x,(a+b)/2,w,Math.abs(a-b))
 head(3.637,fingers[2].x,fingers[0].near+1.319)
 head(fingers[3].x,fingers[5].x,fingers[3].near+1.319)
 head(fingers[6].x-4.712,fingers[8].x,fingers[7].near+1.319)
 finger(fingers[8].x,fingers[7].near+1.319,fingers[8].near)
 finger(fingers[9].x,Z(-294.33),fingers[9].near)
 const crossDock=(ax:number,az:number,bx:number,bz:number)=>{
    const l=Math.hypot(bx-ax,bz-az),a=-Math.atan2(bz-az,bx-ax)
    k.box((ax+bx)/2,y+.379,(az+bz)/2,l,.614,1.814,0xa59383,'matte',a)
    for(const s of [-1,1]){
       const p=V(ax+Math.sin(a)*s*.881,y+1.57,az+Math.cos(a)*s*.881)
       const q=V(bx+Math.sin(a)*s*.881,y+1.57,bz+Math.cos(a)*s*.881)
       k.beam(p,q,.043,0xdfded7,'matte')
       for(let j=0;j<l/2;j++){
          const t=p.clone().lerp(q,j*2/l)
          k.pole(t.x,t.y-.489,t.z,.044,.972,0xbab6a8,'matte',5)
       }
    }
 }
 crossDock(fingers[9].x,Z(-294.33),X(938),Z(-321.2))
 crossDock(5,-94.88,5,fingers[0].near+1.328)
 crossDock(87,-94.88,87,fingers[0].near+1.328)
 crossDock(169,-94.88,169,fingers[0].near+1.328)
 crossDock(272,-94.88,272,fingers[0].near+1.328)
 for(const f of fingers){
   const {x,step,near,far,count,limit}=f
   finger(x,near+1.31,far)
   for(let i=0;i<=count;i++){
     const z=near-i*step
     if(i%2===0){
       pile(x+.671,z)
       k.box(x-.685,y+.974,z,.419,.791,.481,0xc6c6b7)
       k.box(x-.685,y+1.379,z,.453,.143,.547,0x696f73,'matte')
       const warm=(i+count)%6<4
       lamp(k,x-.685,y+1.339,z,warm?0xffdaab:0xd8eaff,2.76,4.839,.119,.133)
       if(i===0||i===count||i===count-1){
          lamp(k,x+.671,y+2.887,z,0xffecd0,5.28,7.653,.34,.221)
       }
       const length=limit*.856
       for(const s of [-1,1]){
         dock(x+s*(1.012+length*.5),z,length,.528)
         if(i%4===2)pile(x+s*(.878+length),z,1.814)
       }
     }
   }
 }
 for(const {row,i,side,type,id,x,z,length,yaw,sail,detailed} of slips()){
    if(detailed){
       berthed(k,occlusion,type,x,z,length,yaw,id)
       if(row<6&&i<5||row===0){
          const f=fingers[row]
          for(const s of [-1,1]){
             k.beam(V(f.x+side*.932,y+.751,z+s*f.step*.36),V(x-side*length*.42,y+.063*length,z+s*.058*length),.019,0x60666c,'matte',5)
          }
       }
    }else vessel(k,occlusion,x,z,length,yaw,sail,rand)
 }

 // Fifth Avenue Landing uses long, wide berths perpendicular to the quay.
 // A fixed centre with two floating arms sits at the inner end of the cove.
 head(-155.739,-53.91,headPier,3.338)
 finger(sidePier,headPier,-129.585,2.643)
 floatingDocks(k)
 for(const [x,l] of longPiers){
    finger(x,-103.588,-103.588-l,2.011)
    for(let j=0;j<=3;j++)pile(x-.681,-104.6-j*l*.313,3.71)
 }
 for(const [j,b] of longBerths.entries()){
   const {x,z,length:l,width:w,yaw:a,pier}=b
   const sail=pier===sidePier
   if(sail)berthed(k,occlusion,3,x,z,l,a,j+3001)
   else motorYacht(k,occlusion,b,j)
   const lateral=a===PI||a===0,c=Math.cos(a),s=Math.sin(a)
   const side=Math.sign(lateral?(pier-z)*c:(pier-x)*s)
   const shore=Math.sign(lateral?z-pier:x-pier)
   for(const u of [-.343,.327]){
     const y0=sail?.083*l:1.359+.032*l+.047*l*(.5+u)**5
     const g=((sail?.883:.859)*side*w*.5)*Math.sqrt(1-(.5+u)**4.7)
     const p=V(x+u*l*c+s*g,y+y0,z-u*l*s+c*g)
     const f=b.name==='IVORY'&&u>0?.412:Math.sign(u)*.445
     const q=lateral?V(x+c*f*l,y+.726,pier+shore*1.092):V(pier+shore*.718,y+.726,z-s*f*l)
     if(!lateral&&!sail){
       const length=longPiers.find(([a])=>a===pier)![1]
       q.z=Math.max(q.z,-103.588-length+.519)
     }
     k.box(q.x,y+.649,q.z,lateral?.236:.21,.092,lateral?.21:.236,0x4b4943,'steel')
     k.box(q.x,y+.729,q.z,lateral?.467:.112,.096,lateral?.112:.467,0x938773,'metal')
     const rope=(v:number)=>p.clone().lerp(q,v).add(V(0,-.327*4*v*(1-v)))
     for(let i=0;i<8;i++)k.beam(rope(i/8),rope((i+1)/8),.029,0x656258,'matte',6)
   }
 }
 clubHouse(k,occlusion)

}
