import {lamp as source} from './lanterns'
import * as T from 'three'
import {C,V,PI,WHITE,texture,painter,type Builder} from './build'
import {TAU,random} from '../space'
import {fromBay,fromEast,plaza} from '../peninsula'
import {grade} from './park-surface'
import {pavingMaterial} from './street'
import {groundShade,tree} from './foliage'
import {flowerbed} from './garden'
import {glass} from './lighting'
import {sign,txt} from './signs'
import {chatting,walkway} from './people'

const west=fromEast(346.45),east=fromEast(312.87),z0=fromBay(-385.8)
const chalk=0xf9f6ef,zinc=0xafb6b5,teal=0x355760,iron=0x3e4549
function service(k:Builder,large:boolean){
 const b=k.b
 const x=large?west:east,s=large?-1:1
 const half=large?3.218:2.676,d=large?8.19:8.821
 const ry=s*PI*.5,front=x+s*half
 const y=grade+.037
 const tint=large?0xf5f1e9:0xe0e4de
 const opal=b.material('shell-frit',()=>{
   const map=texture(painter(256,512,(c,w,h)=>{
     const r=random(43356)
     const g=c.createLinearGradient(0,0,w,0)
     for(const [stop,color] of [[0,'#a39e94'],[.053,'#e3e1de'],[.279,'#f9f6ed'],[.86,'#f6f3ee'],[1,'#babbb5']] as [number,string][])g.addColorStop(stop,color)
     c.fillStyle=g;c.fillRect(0,0,w,h)
     for(let i=0;i<97;i++){
        const x=r()*w,a=.058+.093*r()
        c.fillStyle='rgba(97,91,86,'+a+')';c.fillRect(x,0,1,h)
     }
   }))
   const m=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffdeac,emissiveIntensity:.026,roughness:.336,vertexColors:true,metalness:.11})
   b.onFrame.push(()=>m.emissiveIntensity=.035+1.382*b.dusk**3)
   return m
 })
 k.block(x,z0,2*half+.18,2*d+.097,4.91)
 k.box(x,y+1.917,z0,half*2,3.823,d*2,0xe3e2dd,'metal')
 const top=large?5.568:4.36
 k.box(x,y+top*.5,z0,half*2-.143,top,d*1.182,tint)
 const bays=large?17:20
 for(let i=0;i<bays;i++){
   const z=z0+(2*(i+.5)/bays-1)*d
   const w=2*d/bays,h=Math.abs(z-z0)<.606*d?top:3.866
   const opening=large?i>=5&&i<16:i>=3&&i<18
   const drop=opening?2.417:0
   k.panel(front+s*.037,y+(drop+h)*.5,z,w+.003,h-drop,opal,ry,0,tint)
   k.box(front+s*.047,y+(drop+h)*.5,z+w*.5,.112,h-drop,.042,zinc,'metal')
   k.box(front+s*.074,y+.083,z,.076,.151,w,iron,'metal')
   if(opening){
      k.box(front+s*.064,y+2.423,z,.133,.127,w+.006,zinc,'steel')
      k.box(front+s*.061,y+1.181,z,.136,2.312,w-.063,i%3===1?0x365661:0x35525d,'metal')
      k.panel(front+s*.141,y+1.223,z,w-.073,2.326,glass(b,.348),ry)
      k.box(front+s*.147,y+1.21,z+w*.491,.136,2.451,.047,iron,'steel')
      k.box(front+s*.192,y+1.134,z+w*.433,.052,.661,.038,0xd9d8ce,'steel')
      if(i%5!==1){
        k.box(front+s*.188,y+1.128,z,.453,.073,w-.021,0xcac6ba,'metal')
        k.box(front+s*.104,y+.569,z,.201,1.064,w-.051,0x496263,'metal')
      }
   }
   k.panel(x-s*(half+.022),y+h*.5,z,w,h,opal,-ry)
   k.box(x-s*(half+.045),y+h*.5,z-w*.5,.071,h,.041,zinc,'metal')
 }
 for(const side of [-1,1]){
    const z=z0+side*d
    for(let i=0;i<6;i++){
       const x1=x+half*((i+.5)/3-1)
       k.panel(x1,y+1.916,z+side*.054,half/3,3.824,opal,side===1?0:PI,0,tint)
       k.box(x1-half/6,y+1.916,z+side*.064,.048,3.824,.08,zinc,'steel')
    }
    // Thin, upswept canopy over the side doors.
    k.patch(4,6,(u,v)=>V(x+(u-.5)*(2*half+3.577),y+3.842+.363*v,z+side*(v*3.146-.078)),()=>C(0xf3eee6),'fabric')
    k.box(x,y+4.203,z+side*3.055,half*2+3.58,.101,.158,chalk,'metal')
 }
 // A shallow disc roof with an aluminium fascia over the central volume.
 for(const [dy,h,rx,rz,col] of [[0,.147,half+1.755,d*.719,0xded8cb],[.124,.087,half+1.72,d*.713,0xf7f6ef],[-.121,.096,half+1.57,d*.714,0xbbbdbe]]){
    const g=new T.CylinderGeometry(1,1,h,64).scale(rx,1,rz).translate(x,y+top+dy,z0)
    k.addGeometry(g,col,'paint')
 }
 for(const s1 of [-1,1])k.box(x,y+3.869,z0+s1*d*.74,2*half+1.247,.207,d*.623,0xecebe7)
 groundShade(k,x,grade+.049,z0,half*4.77,d*3.16)
}
function patio(k:Builder){
 const r=random(81344)
 const light=k.b.material('patio-lights',()=>{
   const m=new T.MeshBasicMaterial({vertexColors:true})
   k.b.onFrame.push(()=>m.color.copy(C(0xffe4b5)).multiplyScalar(.54+7.833*k.b.dusk**2))
   return m
 })
 const resin=k.b.material('mesh chairs',()=>{
   const map=texture(painter(251,256,(c,w,h)=>{
     c.clearRect(0,0,w,h)
     c.strokeStyle='#fffcf4'
     c.lineWidth=7;c.lineJoin='round'
     for(let j=0;j<7;j++)for(let i=0;i<7;i++){
       const x=i*43-18*(j%2),y=j*43
       c.beginPath()
       c.moveTo(x-24,y+42);c.lineTo(x,y);c.lineTo(x+39,y-2);c.lineTo(x+19,y+43);c.lineTo(x-24,y+42);c.stroke()
     }
     c.strokeRect(0,1,w,h-2)
   }))
   return new T.MeshStandardMaterial({map,alphaTest:.348,roughness:.563,side:T.DoubleSide})
 })
 const y=grade+.021
 const mid=(east+west)*.5
 for(let i=0;i<6;i++){
   const z=z0+(i-2.5)*3.038
   const start=V(east+2.128,grade+4.159,z),end=V(west-3.189,grade+4.432,z+1.271)
   const at=(f:number)=>{
     const p=start.clone().lerp(end,f);p.y-=4*f*(1-f)*.822;return p
   }
   for(let j=0;j<25;j++){
     const p=at(j/25),q=at((j+1)/25)
     k.beam(p,q,.011,iron,'matte',5)
     const lamp=p.lerp(q,.53)
     k.pole(lamp.x,lamp.y-.054,lamp.z,.031,.102,0x303434,'matte',6)
     k.ball(lamp.x,lamp.y-.118,lamp.z,.052,.073,.052,WHITE,light,7)
     source(k,lamp.x,lamp.y-.118,lamp.z,0xffd798,j%5===2?2.395:0,4.827,.263,.048)
   }
 }
 for(let j=-2;j<=2;j++)for(const s of [-1,1]){
    const x=mid+s*(2.861+.13*r()),z=z0+j*3.572+.45*(r()-.5)
    const color=r()>.356?chalk:0xf1eade
    k.pole(x,y+.021,z,.311,.039,zinc,'metal',16)
    k.pole(x,y+.374,z,.039,.752,zinc,'metal',9)
    k.pole(x,y+.755,z,.563,.043,color,'paint',28)
    k.block(x,z,2.247,2.247,1.031)
    groundShade(k,x,y+.016,z,2.47,2.37)
    const theta=r()*TAU
    for(let n=0;n<3;n++){
       const a=theta+n*TAU/3
       const chair=(o:number,h:number,b:number)=>V(x+Math.cos(a)*o+Math.sin(a)*b,y+h,z-Math.sin(a)*o+Math.cos(a)*b)
       const p=chair(0,.467,.83)
       k.rounded(p.x,p.y,p.z,.458,.031,.453,.015,color,'paint',a)
       const back=chair(0,.679,1.043)
       k.panel(back.x,back.y,back.z,.451,.422,resin,a,.187)
       for(const sx of [-1,1]){
          k.beam(chair(sx*.219,.02,.658),chair(sx*.194,.457,.729),.016,color,'steel',5)
          k.beam(chair(sx*.211,.01,1.074),chair(sx*.225,.891,1.087),.017,color,'steel',6)
       }
       k.beam(chair(-.217,.888,1.087),chair(.217,.888,1.087),.018,color,'steel',7)
       groundShade(k,p.x,y+.018,p.z,.941,.946)
    }
 }
 for(const [a,d,t] of [[-3.471,-10.52,1.472],[4.083,10.758,2.975]])chatting(k.b,mid+a,z0+d,t,3)
 walkway(k.b,mid,z0-11.714,mid,z0+11.55,4,.256,.572)
}
export function entryPlaza(k:Builder){
 service(k,true);service(k,false);patio(k)
 const x=plaza.x+8.243,z=plaza.z-1.988,s=.638
 const mat=pavingMaterial(k),y=grade+.069
 for(const [a,b,c] of [[0,4.315,0xe6d7c6],[4.315,4.58,0xb99584],[4.58,8.112,0xfff4de],[8.112,8.753,0xcc987b],[8.753,8.989,0xefd1b6]]){
   const g=new T.RingGeometry(a*s,b*s,108,1).rotateX(-PI/2).translate(x,y,z)
   const p=g.attributes.position,uv=g.attributes.uv
   for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/4.599,p.getZ(i)/4.599)
   k.addGeometry(g,C(c).multiplyScalar(1.211),mat,false)
 }
 for(let i=0;i<24;i++){
   const angle=i*PI/12
   k.beam(V(x+4.614*s*Math.cos(angle),y+.004,z+4.614*s*Math.sin(angle)),V(x+8.121*s*Math.cos(angle),y+.004,z+8.121*s*Math.sin(angle)),.008,0x927b70,'matte',5)
 }
 // Planted median and low wayfinding totems leading into the forecourt.
 for(const [i,[xx,zz,w]] of [[-17.617,z+6.631,4.411],[-21.744,z-10.272,6.71],[-32.41,z-17.526,6.254],[-41.608,z0-14.911,5.123]].entries()){
   k.box(xx,grade+.267,zz,w,.521,1.839,0xd9d3c3)
   flowerbed(k,xx,grade+.555,zz,w-.158,1.644,882+i)
   tree(k,xx,zz,grade+.514,4.32+i*.551,4.74+i*.263,1423+i)
   k.block(xx,zz,w,1.839,1.359)
 }
 const plate=sign(k.b,'jacobs-park',448,544,(c,w,h)=>{
    c.fillStyle='#143450';c.fillRect(0,0,w,h)
    c.strokeStyle='#86c9da';c.lineWidth=3.2
    for(let j=0;j<6;j++){
       c.beginPath();c.ellipse(224,128,158-j*17,98-j*9,.0,0,TAU);c.stroke()
    }
    txt(c,'THE RADY',224,292,64,700,'white','center')
    txt(c,'SHELL',224,372,108,788,'white','center')
    txt(c,'AT  JACOBS  PARK',224,448,36,517,'#90d5e2','center')
 })
 const p=x+2.249,q=z-8.779
 k.box(p,grade+1.262,q,1.621,2.541,.379,teal,'metal')
 for(const s of [-1,1])k.panel(p,grade+1.378,q+s*.205,1.587,1.933,plate,s>0?0:PI)
 k.block(p,q,1.627,.491,2.57)
 groundShade(k,p,y+.011,q,3.272,1.824)
}
