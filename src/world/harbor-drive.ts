import {lamp} from './lanterns'
import * as T from 'three'
import {PI,V,C,WHITE,texture,painter,type Building,type Builder} from './build'
import {paving,asphalt} from './street'
import {car,renderCars} from './vehicles'
import {drawGardens,flowerbed} from './garden'
import {groundShade} from './foliage'
import {frontCrossings,driveEdge,driveFar,pavement,cityLimit,stairBase,stairX} from '../grand'
import {lobbyDoors,random} from '../space'
import {eastEdge} from '../exhibitors'
import {Road} from '../traffic'
import {chatting,walkway} from './people'
import {sign,txt,conference} from './signs'
import {fanPalm} from './palm'

const center=(driveEdge+driveFar)/2,main=(eastEdge-133)/2
const dark=0x262c35,aluminum=0xaaa8a3,white=0xeeeae0
function plaza(k:Builder){
 const map=texture(painter(1024,1024,(c,w,h)=>{
   const r=random(90913)
   c.fillStyle='#956f62';c.fillRect(0,0,w,h)
   for(let i=0;i<32;i++)for(let j=-1;j<16;j++){
     const l=66+11*r(),x=64*j+32*(i%2),y=i*32
     c.fillStyle='hsl('+(6+r()*9)+','+(21+9*r())+'%,'+l+'%)'
     c.fillRect(x+1,y+1,62,30)
     c.fillStyle='#f2dfd969';c.fillRect(x+1,y+1,62,1.5)
     c.fillStyle='#84503e42';c.fillRect(x+1,y+29.8,62,1.16)
   }
   const image=c.getImageData(0,0,w,h)
   for(let j=0;j<image.data.length;j+=4){
     const f=(r()-.5)*42
     for(let q=0;q<3;q++)image.data[j+q]+=f
   }
   c.putImageData(image,0,0)
 }),1)
 const mat=new T.MeshStandardMaterial({map,roughness:.864,bumpMap:map,bumpScale:.023,color:0xf2ecea})
 const tile=(x:number,y:number,z:number,width:number,d:number)=>{
   const geo=new T.PlaneGeometry(width,d)
   const uv=geo.getAttribute('uv')
   for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/4.256,uv.getY(i)*d/4.256)
   geo.rotateX(-PI/2).translate(x,y,z)
   k.addGeometry(geo,WHITE,mat,false)
 }
 const width=572,a=18.0
 tile(main,0,(driveEdge+a)/2,width,driveEdge-a)
 const strips=0xc5bfb5
 for(const z of [23.76,40.927,driveEdge-.294]){
   k.box(main,-.032,z,width,.073,.478,strips)
 }
 for(let x=-185;x<=252;x+=14.766){
   k.box(x,-.033,32.342,.341,.081,28.944,strips)
 }
 paving(k,main,0,(driveFar+cityLimit)/2,width,cityLimit-driveFar+1.2,false,1.11)
 asphalt(k,main,-.054,center,width,driveFar-driveEdge+.726)
 for(const s of [-1,1]){
   const z=center+s*.128
   k.box(main,-.051,z,width,.014,.108,0xe5b546,'matte')
   for(let x=-224;x<325;x+=7.53){
      if(frontCrossings.some(a=>Math.abs(a-x)<5.8))continue
      k.box(x,-.051,center+4.533*s,3.632,.015,.11,white,'matte')
   }
   k.box(main,-.039,center+(driveFar-center-.748)*s,width,.016,.136,white,'matte')
 }
 const wall=(l:number,r:number)=>{
   if(l>=r)return
   const x=(r+l)/2
   // Curb and traffic strips. Street access is restricted to the signed
   // crossings so the walk planner never routes a visitor along a car lane.
   k.block(x,center,r-l,driveFar-driveEdge,.19)
   for(const s of [-1,1]){
     const edge=s===1?driveFar:driveEdge
     k.box(x,-.089,edge-s*.062,r-l,.213,.255,0xc4bdb5)
     k.box(x,.009,edge+s*.078,r-l,.021,.121,s>0?0xcec7b5:0x923933)
   }
 }
 let last=-133
 for(const x of frontCrossings){
  wall(last,x-pavement/2);last=x+pavement/2
  k.box(x,-.041,center,pavement+.046,.071,driveFar-driveEdge+.027,0x54504d,'matte')
  for(let i=0;i<16;i++)k.box(x,-.001,driveEdge+.83+i*(driveFar-driveEdge-1.66)/15,pavement,.015,.493,0xdddcd4,'matte')
  for(const s of [-1,1]){
     const edge=s===1?driveFar:driveEdge
     k.box(x+s*pavement/2,.003,center,.124,.014,driveFar-driveEdge,white,'matte')
     k.box(x,.015,edge+s*.455,pavement,.028,.85,0xd8af49)
     for(let j=-22;j<=22;j++)for(let i=0;i<7;i++)k.pole(x+j*.079,.029,edge+s*(.164+.101*i),.019,.009,0xbd8c27,'matte',6)
     k.box(x+s*3.23,-.031,center+s*4.759,.366,.026,8.573,white,'matte')
  }
 }
 wall(last,eastEdge)
}
export function harborDrive(b:Building){
 const k=b.section(p=>p.z> -8)
 plaza(k)
 signals(k);gateway(k);palmRows(b,k)
 k.finish()
 lanes(b);visitors(b);drawGardens(b)
}
function lantern(k:Builder,x:number,z:number){
 const iron=0x263030
 k.pole(x,3.168,z,.095,6.297,iron,'metal',14,.071)
 k.pole(x,.481,z,.247,.962,iron,'steel',12,.169)
 for(const y of [.118,.38,.886,5.489,5.72,6.313])k.pole(x,y,z,y<1?.245:.14,.076,iron,'steel',16)
 for(const s of [-1,1]){
   k.beam(V(x,5.647,z),V(x+.538*s,6.373,z),.047,iron,'steel')
   k.beam(V(x,6.26,z),V(x+.476*s,6.236,z),.033,iron,'steel')
   k.ball(x+.518*s,6.774,z,.225,.364,.225,0xfff1d4,'light',14)
   lamp(k,x+.518*s,6.774,z,0xffdb94,32,14.52,.165,.314)
   k.pole(x+.518*s,6.411,z,.106,.161,iron,'steel',12,.194)
   k.pole(x+.518*s,7.127,z,.14,.083,iron,'metal')
   k.pole(x+.518*s,7.219,z,.052,.151,iron,'metal',12,.018)
 }
 k.pole(x,6.691,z,.062,.897,iron,'metal',12,.028)
 k.ball(x,7.143,z,.092,.127,.092,0xb7a671,'metal')
 if(z<75){
   const faces=conference(k.b,true,x<40?1:2,.762/1.856)
   for(const s of [-1,1]){
     k.beam(V(x,s<0?3.461:5.339,z),V(x+.949,s<0?3.461:5.339,z),.024,iron,'metal')
     k.panel(x+.551,4.401,z+s*.004,.762,1.856,faces,s===1?0:PI)
   }
   k.block(x,z,.569,.569,6.63)
 }
 groundShade(k,x,.023,z,1.895,1.689)
}
function signals(k:Builder){
 const pole=0x515b5e
 for(const [i,x] of frontCrossings.entries())for(const s of [-1,1]){
   const a=x-s*2.956,z=s===1?driveEdge-.994:driveFar+.976
   k.pole(a,3.137,z,.105,6.274,pole,'metal',16,.074)
   k.pole(a,.289,z,.202,.58,aluminum,'metal',14,.14)
   k.block(a,z,.404,.423,6.38)
   k.beam(V(a,6.12,z),V(a,5.935,z+7.058*s),.086,pole,'steel',12)
   k.beam(V(a,5.532,z),V(a,6.061,z+1.842*s),.062,pole,'steel')
   k.box(a,2.521,z,.58,.693,.431,dark,'metal')
   k.box(a,1.228,z,.211,.237,.253,0xdeb65c,'steel')
   k.box(a,1.225,z+.116*s,.121,.155,.073,dark,'paint')
   const walk=sign(k.b,'walk',156,192,(c,w,h)=>{
     c.fillStyle='#171614';c.fillRect(0,0,w,h)
     c.fillStyle='white';c.beginPath();c.arc(80,47,16,0,2*PI);c.fill()
     c.strokeStyle='white';c.lineWidth=14;c.lineCap='round'
     c.beginPath();c.moveTo(40,92);c.lineTo(77,71);c.lineTo(115,93)
     c.moveTo(77,71);c.lineTo(77,106);c.lineTo(37,152)
     c.moveTo(77,106);c.lineTo(113,152);c.stroke()
   },1.49)
   k.panel(a,2.511,z+s*.218,.527,.659,walk,s===1?0:PI)
   for(const offset of [2.125,6.589]){
     k.box(a,5.329,z+s*offset,.331,1.28,.482,0x191d1c,'metal')
     for(let j=0;j<3;j++){
       const y=5.698-j*.367
       const p=V(a+s*.161,y,z+s*offset)
       const q=p.clone().add(V(.123*s,0,0))
       k.beam(p,q,.15,0x17211d,'metal',14)
       k.beam(q,q.clone().add(V(.009*s,0,0)),.125,[0x5d231c,0x564121,0x54f7ab][j],'light',13)
       k.box(a+.317*s,y+.149,z+s*offset,.33,.04,.306,0x111916,'steel')
     }
   }
 }
}
function palmRows(b:Building,k:Builder){
 const rand=random(5762)
 const spacing=10.33
 for(let j=-18;j<=27;j++){
   const x=j*spacing+2.497
   if(frontCrossings.some(a=>Math.abs(a-x)<4.37))continue
   if(j>=-13&&j<=20&&j!==0){
     const z=47.756
     fanPalm(k,x,z,8.84+rand()*3.57,2.342+rand()*.488,1496+j)
     k.block(x,z,.594,.594,12.7)
     k.box(x,.003,z,1.647,.039,1.674,0x343c3b,'metal')
     for(let m=0;m<21;m++)k.box(x+(m-10)*.071,.027,z,.023,.032,1.549,0x686c67,'steel')
     groundShade(k,x,.038,z,4.766,4.606)
     if(j%2===0)lantern(k,x-2.19,z+.253)
   }
   const z=70.012
   k.box(x,-.038,z,6.2,.126,2.1,0x626c44,'matte')
   paving(k,x,.046,z,6.037,1.961,true,1.1)
   groundShade(k,x,.071,z,3.926,2.446)
   fanPalm(k,x,z,10.08+rand()*4.07,2.225+rand()*.672,j+832,.04)
   k.block(x,z,.74,.74,14.1)
   if(j>=-11&&j<=19&&j%3===0)flowerbed(k,x,.049,z,5.834,1.766,j+369)
   if(j%2===1)lantern(k,x+2.384,z+.051)
 }
}
function gateway(k:Builder){
 const x=1.228,z=46.066
 const venue=sign(k.b,'sdcc',2048,169,(c,w,h)=>{
   c.fillStyle='#c1c0b9';c.fillRect(0,0,w,h)
   txt(c,'S A N   D I E G O   C O N V E N T I O N   C E N T E R',w/2,h/2,84,590,'#383639','center',1873,'Georgia, serif')
 },.863)
 k.box(x,.637,z,15.262,1.236,.82,0xc1bebb,'paint')
 k.box(x,1.26,z,15.375,.106,.921,0xc7c5bb,'paint')
 k.panel(x,.651,z+.414,15.228,1.194,venue)
 k.block(x,z,15.26,.829,1.348);k.shade(x,z,19.482,2.51,.37,0,'rect')
 for(const s of [-1,1]){
    const px=x+s*7.39
    k.pole(px,5.22,z,.084,10.437,aluminum,'metal',12,.05)
    k.ball(px,10.49,z,.101,.106,.101,0xb2a37a,'metal')
    const mat=conference(k.b,true,s===1?1:2,1.32/3.581)
    k.panel(px+.675,8.27,z,1.32,3.581,mat)
    k.panel(px+.675,8.27,z-.012,1.32,3.581,mat,PI)
    k.beam(V(px-.093,10.145,z),V(px+1.513,10.145,z),.024,aluminum)
 }
 for(let i=0;i<19;i++){
   const px=12.804+5.169*i
   if(px>103||frontCrossings.some(a=>Math.abs(a-px)<7.5))continue
   k.box(px,.301,z,4.66,.602,1.44,0xc4bbab)
   for(const s of [-1,1]){
     k.box(px,.611,z+s*.667,4.774,.104,.204,0xd7cdba)
     k.box(px+s*2.293,.611,z,.189,.104,1.138,0xdacebd)
   }
   k.box(px,.604,z,4.433,.021,1.145,0x48392c,'matte')
   k.block(px,z,4.763,1.58,1.225);k.shade(px,z,6.79,3.865,.331)
   flowerbed(k,px,.618,z,4.413,1.121,209+i)
 }
}
function visitors(b:Building){
 const rand=random(3206)
 for(const x of lobbyDoors){
   walkway(b,x,7.29,x,29.931,5,.842,.781)
   for(const side of [-1,1]){
     const z=22.413+rand()*5.59
     chatting(b,x+side*(4.17+rand()*2.45),z,rand()*PI,rand()>.51?4:3,.951)
     chatting(b,x+side*9.42,33.521+rand()*3.716,rand()*PI,3)
   }
 }
 walkway(b,-125,43.248,197,43.248,36,.76,.973)
 walkway(b,-127,29.786,9,29.786,25,.484,.841)
 walkway(b,40,30.171,204,30.171,27,.884,.892)
 walkway(b,-125,73.375,197,73.375,21,.212,.846)
 for(let j=0;j<21;j++)chatting(b,-120+j*15.568,45.626,rand()*PI,2,1.031)
 for(const x of frontCrossings){
   const d=x<-50?-1:1
   chatting(b,x+4.69*d,72.87,rand()*PI,3,.884)
 }
 for(const x of [stairX-4.71,stairX+4.698]){
   // During the lobby rush groups pause to take pictures of the building.
   b.actor(x-.776,41.058,-.22,'stand')
   b.actor(x+.84,40.962,.311,'idle')
 }
}
function lanes(b:Building){
 for(let n=0;n<2;n++){
   const span=642,lane=new Road(center,span,frontCrossings),count=n?18:24
   b.onFrame.push((t,c)=>lane.advance(t,c.position))
   const r=random(4244+n*2319)
   for(let j=0;j<count;j++){
     const s=j%2?1:-1,offset=span*(j+.424*r())/count
     const driver=lane.add(s*(offset-span*.5),s,6.44+n*1.147+2.452*r())
     car(b,driver.x,-.036,center+s*(2.417+n*4.339),s>0?0:PI,29+j*7+n*3,driver)
   }
 }
 renderCars(b,-12)
}
