import * as T from 'three'
import {PI,V,C,WHITE,painter,texture,type Builder,type Building} from './build'
import {glass} from './lighting'
import {lobbyDoors,random} from '../space'
import {eastEdge} from '../exhibitors'
import {exitSign,runningSign,sign,txt} from './signs'

const trim=0xa5a7a8,ivory=0xdcd9cd,joint=0x867f75
const radius=5.63,center=12.016
const axis=(t:number,x:number,off=0)=>V(x,5.932+(radius+off)*Math.sin(PI*t),center-(5.962+off)*Math.cos(PI*t))
/** Daylight entering through the translucent panes and the frit on the
 * upper arc. The diffuse light from the exterior is blocked by each rib. */
function clerestory(b:Building){
 return b.material('clerestory',()=>{
   const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
   b.onFrame.push(()=>m.color.set(0xd3e7fa).lerp(C(0xf5cbd5),b.dusk*.86).multiplyScalar(1.37-b.dusk*.792))
   return m
 })
}
function carpet(b:Building){
 return b.material('concourse',()=>{
   const map=texture(painter(1024,1024,(c,w,h)=>{
     const r=random(58692)
     for(let i=0;i<16;i++){
      const x=64*i,f=Math.round(83+7*r())
      c.fillStyle='rgb('+f+','+(f+3)+','+(f+6)+')';c.fillRect(x,0,64,h)
      for(let j=0;j<=5;j++){
        const y=j*208-(i%2?87:0),color=[0x3f4247,0x57575c,0x464544,0x4a494c,0x615e60,0x53555a][Math.floor(r()*6)]
        c.globalAlpha=.882;c.fillStyle='#'+color.toString(16);c.fillRect(x,y,64,208)
        for(let k=0;k<185;k++){
          c.fillStyle=r()>.51?'#b9b7af':'#181818';c.globalAlpha=.238*r()
          c.fillRect(x+64*r(),y+188*r(),1.2*r(),r()*48)
        }
        if(r()>.43){
          c.fillStyle='#b8a999';c.globalAlpha=.19;c.fillRect(x,y+191,64,2)
        }
      }
     }
     const image=c.getImageData(0,0,w,h)
     for(let i=0;i<image.data.length;i+=4){
       const n=(r()+r()-1)*36
       image.data[i]+=n;image.data[i+1]+=n;image.data[i+2]+=n
     }
     c.putImageData(image,0,0)
   }),1)
   map.repeat.set((eastEdge+133)/8.524,2.216)
   return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.008,roughness:.939,color:C(WHITE).multiplyScalar(1.65)})
 })
}
function threshold(k:Builder){
 const b=k.b
 const fixedPane=(l:number,r:number)=>{
  if(l>=r)return
  const width=r-l
  k.block((r+l)*.5,17.964,width,.307,3.43)
  const n=Math.ceil(width/1.368),span=width/n
  for(let j=0;j<n;j++){
    const x=l+j*span
    k.box(x,1.65,17.974,.081,3.301,.118,trim,'steel')
    k.box(x+span/2,.147,17.956,span,.287,.125,0xc2c1bf,'steel')
    k.box(x+span/2,1.124,17.916,span,.109,.196,trim,'metal')
    k.panel(x+span/2,1.671,17.961,span-.054,3.206,glass(b,.338))
    k.box(x+span/2,1.454,17.983,span-.096,.049,.027,0xe6e5df,'steel')
    if(j%5===0)k.box(x+.196,1.139,18.077,.041,.513,.122,trim,'metal')
  }
 }
 let prev=-133
 for(const x of lobbyDoors){
   const extent=3.277
   fixedPane(prev,x-extent)
   prev=x+extent
   k.box(x,3.139,17.982,6.731,.227,.291,0x989b9e,'metal')
   k.box(x,.008,17.948,6.633,.016,.312,trim,'steel')
   exitSign(k,x,3.567,17.558,PI)
   for(const s of [-1,1]){
     const a=x+s*extent
     k.box(a,1.552,17.95,.147,3.154,.212,trim,'metal')
     // Each outer leaf is folded out. The other panels stay framed in
     // the side lights. Maintain a wide, unobstructed center opening.
     const theta=PI/2-.156,px=a-s*.098,pz=18.562
     k.box(px,1.528,pz,1.207,2.939,.036,WHITE,glass(b,.464),s*theta)
     for(const y of [.12,1.021,2.965])k.box(px,y,pz,1.234,y<.2?.215:.104,.12,trim,'metal',s*theta)
     k.pole(a-s*.194,1.537,19.163,.044,3.053,trim,'metal',12)
     k.box(a-s*.254,1.09,18.784,.099,.462,.046,0x727578,'steel')
     k.block(a-s*.121,18.52,.369,1.397,3.076)
   }
 }
 fixedPane(prev,eastEdge)
}
function welcome(b:Building){
 return sign(b,'city-panel',2048,480,(c,w,h)=>{
   const r=random(67991),dawn=c.createLinearGradient(0,0,0,h)
   dawn.addColorStop(0,'#5576b8');dawn.addColorStop(.54,'#ffa286');dawn.addColorStop(.61,'#9f628a');dawn.addColorStop(1,'#355398')
   c.fillStyle=dawn;c.fillRect(0,0,w,h)
   for(let j=0;j<2;j++)for(let x=298;x<1720;){
    const ht=49+Math.pow(r(),2.1)*(j?128:219),width=20+r()*67,y=305-ht
    c.fillStyle=j?'#303555':'#5b5978';c.fillRect(x,y,width,ht)
    c.fillStyle=j?'#8382a5':'#aa97a9';c.fillRect(x,y,width*.26,ht)
    for(let i=x+1;i<x+width-1;i+=4.7)for(let t=y+2;t<305;t+=7){
      c.fillStyle=r()>.84?'#ffd697':'#232845';c.fillRect(i,t,3.2,3.9)
    }
    c.globalAlpha=.43
    c.fillRect(x,309,width,ht*.57)
    c.globalAlpha=1
    x+=width+r()*12
   }
   for(let i=0;i<5200;i++){
     c.fillStyle=r()>.53?'#ffc4a7':'#2c417f';c.globalAlpha=.28+r()*.47
     c.fillRect(301+r()*1433,305+r()*176,3+r()*34,.5+2*r())
   }
   c.globalAlpha=1
   c.fillStyle='#07081b';c.fillRect(0,0,107,h);c.fillRect(w-107,0,107,h)
   const blue=c.createLinearGradient(99,0,405,476)
   blue.addColorStop(0,'#1748ca');blue.addColorStop(1,'#6c1b94')
   c.fillStyle=blue;c.fillRect(107,0,316,h)
   c.fillStyle='#d41946';c.fillRect(1625,0,316,h)
   txt(c,'SAN DIEGO',265,256,42,740,'#fff','center',263)
   txt(c,'CONVENTION CENTER',265,297,21,580,'#fff','center',251)
   c.strokeStyle='white';c.lineWidth=6
   for(let i=0;i<3;i++){
     const x=155+67*i
     c.beginPath();c.moveTo(x,208);c.lineTo(x,129);c.lineTo(x+88,208);c.closePath();c.stroke()
   }
   txt(c,'WELCOME TO',1782,203,37,780,'#fff','center',267)
   txt(c,'SAN DIEGO!',1782,256,42,780,'#fff','center',269)
   txt(c,'@SDConventionCtr',1782,321,21,600,'#fff','center',254)
   c.fillStyle='#210f50';c.globalAlpha=.174
   for(let y=0;y<h;y+=3)c.fillRect(0,y,w,1.1)
 },1.64)
}
export function atrium(k:Builder){
 const b=k.b,mid=(eastEdge-133)/2,l=eastEdge+133.6
 k.panel(mid,0,9,l,18,carpet(b),0,-PI/2)
 k.box(mid,6.12,3.07,l,.29,6.33,0xe1ded4)
 k.box(mid,3.62,17.95,l,.88,.4,0xd9d8d3)
 threshold(k)
 for(const x of [-133,eastEdge]){
   k.panel(x,3,9,18,6,glass(b,.44),PI/2)
   k.patch(20,1,(u,v)=>axis(u,x,-v*5.958),()=>C(0xadc7cf),glass(b,.611),false)
   for(let j=0;j<13;j++)k.beam(axis(j/12,x),axis(j/12,x,-5.8),.064,ivory,'steel')
 }
 const panel=clerestory(b)
 for(let j=0;j<24;j++){
   const t=j/24,a=axis(t,mid),p=axis((j+1)/24,mid)
   const d=a.distanceTo(p),angle=Math.atan2(p.z-a.z,p.y-a.y)
   if(j<12){
     k.box(mid,(a.y+p.y)/2,(a.z+p.z)/2,l,d+.018,.126,0xe5e2dc,'paint',0,angle)
   }else{
     k.panel(mid,(a.y+p.y)/2,(a.z+p.z)/2,l,d+.067,panel,0,angle,C(WHITE).multiplyScalar(.801+.175*Math.cos(j*.38)))
   }
   if(j>=11&&j%2===0)k.box(mid,a.y,a.z,l,.108,.116,trim,'steel')
 }
 for(let x=-132;x<eastEdge;x+=2.72){
   for(let j=12;j<24;j++)k.girder(axis(j/24,x,-.051),axis((j+1)/24,x,-.051),.114,.149,0xe6e6dd,'steel')
   k.box(x,4.976,17.925,.14,1.959,.224,trim,'metal')
   k.panel(x+1.36,4.93,17.97,2.73,1.77,glass(b,.22))
   k.box(x,5.58,17.592,.125,.691,.867,ivory,'paint',0,-.62)
 }
 for(let x=-127;x<eastEdge;x+=13.61){
   k.pole(x,3,6.19,.458,6.02,0xe1ddd1,'paint',28,.436)
   k.pole(x,.203,6.19,.471,.406,trim,'steel')
   k.pole(x,5.707,6.19,.546,.52,0xb8b3ac,'steel')
   k.block(x,6.19,.93,.93,6)
   k.shade(x,6.19,3.54,3.54,.53)
   for(let j=0;j<36;j++){
     // Two flanges with through openings in the curved web.
     const t=j/36,n=(j+1)/36
     for(const off of [-.08,-.443])k.girder(axis(t,x,off),axis(n,x,off),.379,.127,ivory)
     if(j%4===0||j===35)k.girder(axis(t,x,-.26),axis(n,x,-.26),.314,.286,ivory)
   }
   k.box(x,5.748,6.297,.422,.67,.841,ivory)
   if(!lobbyDoors.some(a=>Math.abs(x-a)<3.68)){
     k.box(x,2.956,17.846,.519,5.94,.406,ivory)
     k.box(x,1.416,17.601,.041,2.707,.109,joint,'metal')
   }
   for(let i=0;i<4;i++){
     k.box(x+i*3.37,5.945,3.28,2.2,.09,.54,0x58565a,'steel')
     k.box(x+i*3.37,5.888,3.28,2.05,.05,.418,0xfff1d4,'hot')
   }
 }
 k.box(mid,5.76,6.09,l,.416,.45,0xe5e3da)
 k.box(mid,5.76,17.93,l,.416,.45,0xe5e3da)
 for(const z of [1.39,5.02])k.box(mid,5.96,z,l,.052,.187,0x393b40,'steel')
 for(const x of [-75.943,-9.475,67.58,143.71])runningSign(k,x,5.528,11.936,10.25,welcome(b),8.814,PI/2,4.267)
 k.box(24.8,2.812,18.113,21.05,5.624,.145,0xc1bdae)
 for(let j=-3;j<=3;j++)k.box(24.8+j*2.748,2.72,18.015,.045,5.435,.106,trim,'steel')
}
