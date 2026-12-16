import {tr} from '../language'
import * as T from 'three'
import {PI,C,WHITE,V,type Builder,type Paint,type Surface} from './build'
import {random,TAU} from '../space'
import {address,boothLabel,type Booth} from '../exhibitors'
import {arcMark,boothStrip,gradient,logo,pixels,rectFor} from './expo-art'
import {sign,txt} from './signs'
import {commerce,options,renaissance} from './island-exhibits'
import {writer,groq,researchCoffee,trading,soundPatrol} from './partners'
import {tableStand} from './bookstalls'
import {laptop} from './laptop'
import {videoPanel} from './expo-displays'
import {backlit} from './expo-light'
import {laminated,microsoft,steelFrame,bloomberg,naver} from './showpieces'

const white=0xf6f3ec,aluminium=0x92999e,iron=0x37383d,night=0x18181c
const carpet=0x303138,amber=0xcda978
const darkHeaders=new Set([0,4,8,12,13,15,21,26,29,41,50])
const circles=new Set([11,13,19,24,26,49,53])
const palette=['#5221a6','#225faa','#005f61','#a53737','#2975ab','#5080a2','#161526','#287263']
const sides=[-1,1]
const cover=['EXHIBITS','RESEARCH','DEMO','NeurIPS 2025']
const textColor=0xeef6ff

export class Stand {
 sin:number
 cos:number
 color:T.Color
 id:number
 rnd:()=>number
 constructor(readonly k:Builder,readonly e:Booth){
  this.sin=Math.sin(e.yaw);this.cos=Math.cos(e.yaw)
  this.id=e.i
  this.color=C(e.color?'#'+e.color:palette[e.i%8])
  this.rnd=random(e.i*307+Number(e.key)||381*e.i+83)
 }
 pt(x:number,y:number,z:number){
   return V(this.e.x+this.cos*x+this.sin*z,y,this.e.z+this.cos*z-this.sin*x)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,color:Paint,mat:Surface='paint',ry=0,rx=0){
   const p=this.pt(x,y,z)
   this.k.box(p.x,y,p.z,w,h,d,color,mat,ry+this.e.yaw,rx)
 }
 pole(x:number,y:number,z:number,r:number,h:number,color:Paint,style:Surface='metal',n=10){
   const p=this.pt(x,y,z)
   this.k.pole(p.x,y,p.z,r,h,color,style,n)
 }
 stop(x:number,z:number,w:number,d:number,h:number,shadow=true){
   const p=this.pt(x,0,z)
   this.k.block(p.x,p.z,Math.abs(this.sin)>.5?d:w,Math.abs(this.sin)>.5?w:d,h)
   if(shadow)this.k.shade(p.x,p.z,w+.81,d+.82,.65,this.e.yaw,'rect')
 }
 brand(x:number,y:number,z:number,w:number,h:number,ry=0,neg=false,icon=false){
   const p=this.pt(x,y,z)
   logo(this.k,this.id,p.x,y,p.z,w,h,ry+this.e.yaw,neg,icon)
 }
 face(x:number,y:number,z:number,w:number,h:number,ry=0,neg=false,col:Paint=neg?this.color:white,dy=.073){
   this.box(x,y,z,w,h,dy,col,backlit(this.k.b),ry)
   this.brand(x+(dy/2+.0041)*Math.sin(ry),y,z+(dy/2+.0041)*Math.cos(ry),w*.823,h*.718,ry,neg)
 }
 strip(x:number,y:number,z:number,w:number,ry=0){
  const p=this.pt(x,y,z)
  boothStrip(this.k,this.e,p.x,y,p.z,w,w/7,ry+this.e.yaw)
 }
 screen(x:number,y:number,z:number,w:number,h:number,ry=0,vertical=false){
  const p=this.pt(x,y,z)
  videoPanel(this.k,this.e,p.x,y,p.z,w,h,this.e.yaw+ry,vertical)
 }
 tablet(x:number,y:number,z:number,angle=0){
   laptop(this,x,y,z,angle)
 }
 stool(x:number,z:number){
   this.pole(x,.049,z,.211,.069,aluminium)
   this.pole(x,.384,z,.038,.719,aluminium)
   this.pole(x,.739,z,.226,.096,this.id%2?white:iron,'fabric',12)
   this.box(x,.823,z-.177,.35,.205,.075,this.id%2?white:iron)
   this.stop(x,z,.352,.358,.95)
 }
 brochures(x:number,y:number,z:number){
   this.box(x,y+.018,z,.247,.032,.217,0xe6e1d6,'paint',-.032)
   this.box(x,y+.036,z,.237,.006,.204,this.color,'paint',.031)
   this.box(x,y+.043,z+.03,.18,.004,.043,white,'light',.041)
   for(const sign of sides){
    this.pole(x+.272,y+.111,z+sign*.079,.042,.212,sign<0?this.color:white,'paint',10)
    this.pole(x+.272,y+.233,z+sign*.079,.034,.036,iron,'metal',10)
   }
 }
 counter(x:number,z:number,w=1.685,light=true){
   const body=light?white:this.color
   this.box(x,.503,z,w,.99,.655,body)
   this.box(x,.096,z,w+.009,.173,.664,0x33343a,'metal')
   this.box(x,1.009,z,w+.062,.071,.717,light?0xc5bebb:night,'steel')
   this.box(x,.192,z+.335,w+.01,.021,.021,0xeaeef4,'hot')
   this.box(x,.578,z+.333,w*.938,.661,.014,body,backlit(this.k.b))
   this.brand(x,.601,z+.348,w*.762,.435,0,!light)
   this.stop(x,z,w+.048,.682,1.046)
   if(w>1.27){
     this.tablet(x-w*.227,1.045,z+.098)
     this.brochures(x+w*.156,1.045,z-.012)
   }else this.brochures(x-.10,1.045,z+.021)
 }
 overhead(){
  const {color,id,k,e}=this
  const dim=darkHeaders.has(id)
  const col=id===29?C(0x1b2577):dim?color.clone().multiplyScalar(1.291):C(id===2?0xe2e3e6:0xfdfbf7)
  const smaller=e.kind==='peninsula'
  const w=smaller?4.534:id===10?5.98:4.98+.7*this.rnd()
  const d=smaller?2.328:w
  const h=smaller?.927:id===10?1.39:id===24?1.48:1.113+.26*this.rnd()
  const y=smaller?4.46+.434*this.rnd():id===10?5.95:id===24?5.431:5.467+.711*this.rnd()
  const isGradient=id===11
  const round=circles.has(id)
  const lift=(x:number,z:number)=>{
    this.pole(x,(y+h/2+9.64)/2,z,.011,9.64-y-h/2,0x16161d,'steel',5)
    this.pole(x,y+h/2+.048,z,.032,.146,0x29282c)
  }
  for(const a of sides)for(const s of sides)lift(a*w*(round?.351:.451),s*d*(round?.351:.451))
  if(round){
    const radius=w*.5
    const style=isGradient?gradient(k,e):backlit(this.k.b)
    const arc=(u:number,v:number,r=radius)=>this.pt(Math.sin(u*TAU)*r,y+h*(.5-v),Math.cos(u*TAU)*r)
    for(const r of [radius,radius-.036]){
     k.patch(48,1,(u,v)=>arc(u,v,r),()=>r===radius?isGradient?C(0xffffff):col:col.clone().multiplyScalar(.843),style,false)
    }
    for(let i=0;i<4;i++){
     const rot=i*PI*.5,a=rot-.72,c=rot+.72
     const halfH=h*.693
     const rect=rectFor(id)
     if(!rect)continue
     const span=Math.min(c-a,rect[2]/rect[3]*halfH/radius)
     const hh=radius*span*rect[3]/rect[2]
     arcMark(k,id,(u,v)=>{
        const t=rot+span*(u-.5)
        return this.pt((radius+.023)*Math.sin(t),y+(.5-v)*hh,(radius+.023)*Math.cos(t))
     },dim)
    }
    for(const s of [0,1])for(let i=0;i<40;i++){
     k.beam(arc(i/40,s),arc((i+1)/40,s),.019,0x939495,'metal',5)
    }
    return
  }
  for(let i=0;i<4;i++){
    const a=PI*i*.5,dx=Math.sin(a),dz=Math.cos(a),l=i%2===1?d:w,r=(i%2===1?w:d)*.5
    this.box(dx*r,y,dz*r,l,h,.067,col,backlit(this.k.b),a)
    this.brand(dx*(r+.037),y,dz*(r+.037),l*.782,h*.718,a,dim&&id!==0)
    for(const sign of [-1,1])this.box(dx*r,y+sign*(h/2-.015),dz*r,l+.059,.03,.07,col.clone().multiplyScalar(.68),'steel',a)
    if(id===10){
      const p=this.pt(dx*(r-.037),y,dz*(r-.037))
      k.panel(p.x,p.y,p.z,l,h,pixels(k.b),a+PI)
    }else if(id===0)this.brand(dx*(r-.039),y,dz*(r-.039),l*.772,h*.712,a+PI)
  }
 }
 island(){
  const {id,k,e}=this
  const ivory=id===10||id===2||id===151||id===18||id===19||id===22||id===24
  const base=ivory?0xdad6d0:id===29?0x324562:id%4===0?0x868a8b:carpet
  if([4,5,10,18,25,42].includes(id))this.box(0,.005,0,6.092,.011,6.092,WHITE,laminated(k))
  else this.box(0,.006,0,6.092,.012,6.092,base,'fabric')
  for(const sign of sides){
    this.box(sign*3.018,.02,0,.039,.023,6.053,white,'steel')
    this.box(0,.02,sign*3.018,6.052,.023,.039,white,'steel')
  }
  if(id===18)microsoft(this)
  else if(id===5)this.citadel()
  else if(id===20)options(this)
  else{
    this.overhead()
    if(id===10)this.google()
    else if(id===29)this.turing()
    else if(id===151)this.meta()
    else if(id===11)this.handshake()
    else if(id===24)renaissance(this)
    else if(id===25)commerce(this)
    else if(id===2)this.apple()
    else if(id===14)this.jump()
    else this.bespoke()
  }
  this.strip(0,.132,2.981,1.26)
 }
 small(){
  if(this.e.kind==='table'){
   tableStand(this)
  }else if(this.e.kind==='kiosk'){
   this.box(0,1.25,-.519,1.872,2.472,.271,this.color)
   this.stop(0,-.5,1.864,.29,2.49)
   this.face(0,2.239,-.33,1.866,.483)
   this.screen(0,1.517,-.326,1.376,.765)
   this.counter(0,.288,1.602)
   this.strip(0,1.091,-.344,1.61)
  }else{
   if(this.id===32)return bloomberg(this)
   if(this.id===46)return naver(this)
   if(this.id===39)return researchCoffee(this)
   if(this.id===36)return trading(this)
   if(this.id===40)return groq(this)
   if(this.id===57)return soundPatrol(this)
   if(this.id===62)return writer(this)
   const wide=this.e.kind==='peninsula'
   if(wide&&[49,56,47,34,41,50,55,60,45,63].includes(this.id)){
    this.partner()
    return
   }
   const w=wide?5.997:3.027
   this.box(0,.005,0,w,.01,3.026,this.id%3===0?0xb0ad9c:0x393945,'fabric')
   const z=wide?-.128:-1.396
   this.box(0,1.318,z,w,2.62,.122,this.id%4===1?0x262534:this.color)
   this.stop(0,z,w,.167,2.64)
   for(const s of sides){
    this.box(s*(w/2-.035),1.342,z,.078,2.686,.176,aluminium,'metal')
    this.box(s*(w/2-.079),1.342,z+.086,.017,2.6,.028,0xe7edf6,'light')
    this.pole(s*(w/2-.184),2.737,z+.252,.069,.167,night)
   }
   if(wide){
    this.face(0,2.277,z+.099,w-.119,.629)
    this.face(0,1.661,z-.119,w-.193,1.093,PI)
    this.screen(-1.217,1.483,z+.135,1.742,.879)
    this.screen(1.217,1.483,z+.135,1.742,.879)
    this.counter(0,1.094,1.814)
    this.strip(0,1.44,z-.166,2.397,PI)
   }else{
    this.face(0,2.271,z+.099,w-.123,.677)
    this.screen(-.267,1.422,z+.126,1.681,.926)
    this.strip(0,.794,z+.104,1.772)
    this.counter(-.568,.952,1.51,this.id%2===0)
    this.stool(.706,-.517)
   }
  }
 }
 citadel(){
   // The open gantry, paired LED blades and white square beacon directly
   // beyond the B2 lobby are recognizable even from across the cross aisle.
   const blue=0x1249b6
   steelFrame(this,4.743,4.743,6.458,.305,16)
   for(let i=0;i<4;i++){
    const a=PI*i/2,dx=Math.sin(a),dz=Math.cos(a)
    this.box(dx*1.65,5.323,dz*1.65,3.377,1.627,.12,white,backlit(this.k.b),a)
    this.box(dx*1.65,4.472,dz*1.65,3.388,.473,.14,blue,backlit(this.k.b),a)
    this.brand(dx*1.723,5.433,dz*1.723,1.58,.873,a,false,true)
    const tag=sign(this.k.b,'quantitative',1024,128,(c,w,h)=>{
      c.fillStyle='#1242ac';c.fillRect(0,0,w,h)
      txt(c,'Citadel     |     Citadel Securities',w/2,h*.53,57,653,'#f1f7ff','center',933)
    },1.27)
    const p=this.pt(dx*1.727,4.472,dz*1.727)
    this.k.panel(p.x,p.y,p.z,3.353,.451,tag,a)
    this.pole(dx*1.565+dz*1.589,7.82,dz*1.565-dx*1.589,.014,3.87,night)
   }
   for(const s of sides){
    this.box(1.523*s,2.571,1.511*s,1.226,5.111,1.246,0xf0eee9,'light')
    this.stop(1.523*s,1.511*s,1.273,1.262,5.36)
    this.box(1.523*s,5.358,1.511*s,1.346,1.535,1.353,0xf8f7f2)
    this.brand(1.523*s,5.39,2.194*s,.894,.794,s>0?0:PI,false,true)
    this.brand(2.202*s,5.39,1.511*s,.873,.708,s*PI/2,false,true)
    const art=sign(this.k.b,'quant-banner',512,1600,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h)
      g.addColorStop(0,'#f3efe9');g.addColorStop(.35,'#ffebdc')
      g.addColorStop(.68,'#e0ad87');g.addColorStop(1,'#162036')
      c.fillStyle=g;c.fillRect(0,0,w,h)
      const rand=random(127)
      for(let j=0;j<74;j++){
        const x=rand()*w,y=rand()*112+820-Math.cos(x/40)*53-rand()*170
        c.fillStyle='rgba(49,48,61,'+(.13+.54*rand())+')'
        c.fillRect(x,y,12+rand()*73,1040-y)
        c.fillStyle='#edc99385'
        for(let i=0;i<19;i++)c.fillRect(x+rand()*14,y+rand()*(1038-y),4,2)
        c.fillStyle='#ffdfb459'
        c.fillRect(x,rand()*464+1075,34,2)
      }
      for(let j=0;j<54;j++){
        c.beginPath();c.strokeStyle='#ffebd57a';c.lineWidth=2
        for(let i=0;i<=100;i++)c.lineTo(i*w/100,1126+Math.cos(i*.128+j*.011)*j*.99+5.38*j)
        c.stroke()
      }
      txt(c,'Citadel',39,94,45,710,'#19376d')
      for(const [i,line] of ['Quantitative','research','and machine','learning.'].entries())
        txt(c,line,39,282+i*78,68,505,'#232936','left',439,'Georgia,serif')
      txt(c,'NeurIPS 2025',40,h-61,39,694,'#fcfcfc')
    },1.28)
    const ribbon=sign(this.k.b,'quant-ribbon',512,1600,(c,w,h)=>{
       c.fillStyle='#0a399c';c.fillRect(0,0,w,h)
       c.save();c.translate(w/2,h/2);c.rotate(-PI/2)
       txt(c,'Citadel Securities',0,-86,142,720,'#ffffff','center',1432)
       txt(c,'GLOBAL MARKETS',0,106,63,680,'#b8dbff','center')
       c.restore()
    },1.28)
    const a=this.pt(1.523*s,2.316,2.197*s),p=this.pt(2.198*s,2.316,1.511*s)
    this.k.panel(a.x,a.y,a.z,1.209,4.106,ribbon,s>0?0:PI)
    this.k.panel(p.x,p.y,p.z,1.217,4.109,art,s*PI/2)
    this.box(s*1.534,2.376,s*1.53,1.31,4.61,1.313,0x1240bc,backlit(this.k.b))
   }
   const ticker=sign(this.k.b,'ticker',768,1024,(c,w,h)=>{
     c.fillStyle='#061321';c.fillRect(0,0,w,h)
     const r=random(211)
     for(let i=0;i<18;i++)for(let j=0;j<4;j++)txt(c,(i*2.93+j*17.1).toFixed(4),28+j*191,31+i*56,26,523,'#71c2eb','left')
     c.fillStyle='#132132c9';c.fillRect(0,118,w,735)
     for(let j=0;j<6;j++){
       c.strokeStyle=j===0?'#93ff7b':'#43d454';c.lineWidth=3
       c.beginPath()
       for(let i=0;i<56;i++)c.lineTo(i*14,529+Math.sin(i*.168-j*.303)*188+118*r()-2.87*i)
       c.stroke()
     }
     txt(c,'Citadel Securities',43,178,61,738)
   },1.87)
   if(!ticker.userData.live){
    ticker.userData.live=true
    const phase={value:0}
    this.k.b.onFrame.push(t=>phase.value=t)
    ticker.onBeforeCompile=q=>{
      q.uniforms.expoTime=phase
      q.fragmentShader='uniform float expoTime;\n'+q.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float band=smoothstep(.19,.24,vMapUv.y)*(1.-smoothstep(.73,.79,vMapUv.y));
      float a=fract(.71*vMapUv.x+.028*expoTime);
      float b=.458+.135*sin(12.*a)+.074*cos(27.*a)+.021*sin(149.*a)+.022*sin(74.*a);
      float d=abs(vMapUv.y-b);
      float beam=exp(-82.*d)+.7*(1.-smoothstep(.001,.003,d));
      diffuseColor.rgb+=vec3(.25,1.8,.16)*band*beam;
      `)
    }
   }
   this.box(-1.3,2.757,-.438,1.914,3.56,.225,night)
   const m=this.pt(-1.3,2.765,-.319)
   this.k.panel(m.x,m.y,m.z,1.873,3.52,ticker)
   this.stop(-1.3,-.438,1.917,.254,4.56)
   this.counter(-1.42,1.711,1.658,false)
   this.counter(1.877,-1.576,1.627)
 }
 google(){
   const first=this.e.key==='1533'
   const signColor=0xf7f5ed
   const x=first?.93:-.933
   this.box(x,1.972,-.695,3.464,3.928,1.427,signColor)
   this.stop(x,-.695,3.47,1.449,3.95)
   const rib=first?1:-1
   this.box(x+rib*1.763,1.972,-.695,.136,3.928,1.428,0xb88b5d)
   for(let i=0;i<32;i++)this.box(x+rib*1.843,1.982,-1.382+i*.044,.044,3.936,.024,0xd8b78a)
   const tile=sign(this.k.b,'letter-g',512,512,(c,w,h)=>{
     c.fillStyle='#c19b6b';c.fillRect(0,0,w,h)
     for(let x=0;x<w;x+=18){
       c.fillStyle='#8a6645';c.fillRect(x,0,4,h);c.fillStyle='#d6b183';c.fillRect(x+4,0,7,h)
     }
     c.shadowColor='#583d28';c.shadowBlur=16;c.shadowOffsetY=11
     txt(c,'G',256,258,390,663,'white','center')
   },1.48)
   const p=this.pt(x+rib*1.869,3.216,-.695)
   this.k.panel(p.x,p.y,p.z,1.393,1.358,tile,rib*PI/2)
   this.brand(x-1.018,3.575,.023,.926,.382)
   this.brand(x,3.109,-1.417,2.292,.661,PI)
   const px=this.pt(x,2.186,.089)
   this.k.rounded(px.x,px.y,px.z,2.879,1.878,.189,.11,0xdab37c)
   this.screen(x,2.19,.194,2.682,1.627)
   this.screen(x,1.748,-1.452,2.618,1.496,PI)
   this.box(x,1.033,.23,2.787,.099,.49,0xdbb987)
   this.stop(x,.16,2.802,.51,1.13)
   this.tablet(x,1.082,.222)
   this.counter(-1.791*rib,1.925,1.741)
   this.box(-2.13*rib,1.416,-1.03,1.097,2.813,.62,first?0x2672db:0x409359,'light')
   this.box(-2.13*rib,.407,-1,1.187,.813,.8,white)
   this.stop(-2.13*rib,-1,1.164,.819,2.88)
   this.screen(-2.13*rib,1.757,-.669,.912,1.358,0,true)
 }
 turing(){
   this.box(0,1.69,-1.92,5.81,3.364,.535,0x1d2549)
   this.stop(0,-1.919,5.826,.58,3.41)
   for(let j=0;j<56;j++)this.box(-2.85+j*.103,1.702,-1.616,.047,3.341,.078,0x223158)
   this.brand(-1.792,2.968,-1.574,1.573,.495,0,true)
   this.brand(0,2.406,-2.198,3.227,.854,PI,true)
   this.box(0,1.918,-1.534,3.758,1.942,.108,0x42dae4,'hot')
   this.screen(0,1.938,-1.452,3.684,1.841)
   this.box(-2.641,1.563,-.416,.297,3.135,2.663,0x1c2449)
   this.stop(-2.642,-.416,.297,2.663,3.128)
   this.screen(-2.838,1.776,-.416,2.273,1.268,-PI/2)
   this.counter(-1.434,1.934,1.941,false)
   this.counter(1.859,-.67,1.48)
   this.stool(.292,-.733)
   for(const s of sides)this.box(s*2.75,1.73,-1.542,.036,3.058,.021,0x57b4e4,'hot')
 }
 apple(){
   this.box(0,1.798,-1.747,5.94,3.58,.328,0xf1f0ee)
   this.stop(0,-1.747,5.94,.341,3.58)
   this.box(0,3.475,-.693,5.949,.194,2.317,white)
   this.box(0,3.36,-.693,5.701,.021,2.066,white,'hot')
   this.brand(0,2.866,-1.569,1.545,1.126)
   this.brand(0,1.952,-1.931,1.762,1.752,PI)
   for(const s of sides){
    this.screen(s*1.812,1.813,-1.521,1.836,1.096)
    this.box(s*1.42,1.042,.72,2.31,.108,1.054,0xe2c896)
    this.stop(s*1.42,.72,2.33,1.061,1.097)
    for(const side of sides){
     this.box(s*1.419+side*1.036,.509,.72,.089,1.012,.927,0xcdb17e)
     this.tablet(s*1.42+side*.563,1.097,.762)
    }
   }
 }
 meta(){
   for(const s of sides){
    this.box(s*2.38,1.72,-.847,.532,3.41,3.407,white)
    this.stop(s*2.38,-.847,.532,3.407,3.443)
    this.screen(s*2.692,1.794,-.795,2.481,1.446,s*PI/2)
    this.face(s*2.379,2.835,.908,.583,.705)
   }
   this.box(0,3.295,-.829,5.283,.47,3.482,white)
   this.box(0,3.051,-1.118,4.173,.052,2.635,0x8cdeff,'hot')
   const stage=this.pt(0,1.785,-1.891)
   for(let n=0;n<4;n++)for(let j=0;j<44;j++){
    const at=(a:number)=>stage.clone().add(V(1.687*Math.cos(a),.87*Math.sin(2*a),.385*Math.sin(a)+.052*n))
    this.k.beam(at(TAU*j/44),at(TAU*(j+1)/44),.059,n<2?0x5533ce:0x0078f2,'light',8)
   }
   this.stop(0,-1.891,3.474,.989,2.652)
   this.counter(-1.576,1.981,1.973)
   this.counter(1.541,1.981,1.973)
 }
 handshake(){
   const mat=gradient(this.k,this.e)
   this.box(0,1.649,-.736,4.653,3.274,.632,0xffffff,mat)
   this.stop(0,-.736,4.697,.692,3.281)
   this.brand(0,2.847,-.403,3.11,.529)
   this.brand(0,1.953,-1.06,3.757,.878,PI)
   this.box(0,1.73,-.352,3.66,1.738,.087,0x87fce4,'hot')
   this.screen(0,1.749,-.257,3.51,1.626)
   this.counter(-1.775,1.981,1.705)
   this.stool(1.237,.207)
 }
 jump(){
   for(let i=0;i<6;i++){
     this.box(0,4.672-i*.116,0,5.2-i*.278,.082,5.2-i*.278,0xcd103d,'light',.056*i)
   }
   this.box(0,1.512,-.992,4.685,3.014,.424,white)
   this.stop(0,-.992,4.685,.524,3.028)
   this.screen(0,1.654,-.715,3.392,1.826)
   this.brand(0,1.928,-1.214,2.877,1.249,PI)
   this.counter(-1.876,1.843,1.613)
   this.counter(1.844,1.843,1.611,false)
 }
 bespoke(){
   const {id}=this
   const a=this.rnd(),sg=a<.5?-1:1
   const slim=[4,19,23,26,27].includes(id)
   const bright=[13,17,19,22,27,28].includes(id)
   const fill=bright?C(white):this.color
   const x=sg*(slim?1.274:.165),z=slim?-.719:-1.52,w=slim?2.395:4.99
   const h=(slim?3.86:2.835)+this.rnd()*.382
   this.box(x,.5*h,z,w,h,.71,fill)
   this.stop(x,z,w,.732,h)
   for(const s of sides){
    this.box(x+s*(w*.5-.038),h*.5,z,.118,h,.756,this.color,'light')
    this.box(x+s*(w*.5-.158),h*.5,z+.375,.04,h-.09,.021,0xb7ebff,'hot')
   }
   this.face(x,h-.444,z+.384,w-.323,.792,0,!bright,fill)
   this.face(x,h*.557,z-.388,w-.156,h*.354,PI,!bright,fill)
   if(slim){
    this.screen(x,1.723,z+.444,w-.448,2.31,0,true)
    this.box(-x,1.312,-1.872,2.574,2.607,.266,this.color)
    this.stop(-x,-1.872,2.576,.304,2.613)
    this.screen(-x,1.623,-1.662,2.116,1.237)
    this.counter(-x,1.916,1.842,id!==4)
   }else{
    this.screen(x,1.249,z+.412,3.384,1.773)
    for(let side of sides){
     this.pole(side*2.347,1.473,.044,.064,2.934,aluminium)
     this.screen(side*2.347,1.761,.044,1.613,1.022,side*PI/2)
     this.stop(side*2.347,.044,.166,1.606,2.9)
    }
    this.counter(sg*1.437,1.891,1.882,a>.63)
    this.stool(-sg*1.417,.871)
   }
   if([0,4,22,28].includes(id)){
    this.box(0,h+.102,-.207,5.531,.204,4.141,fill)
    this.box(0,h-.009,-.207,5.127,.061,3.736,0xffefcf,'light')
    for(const s of sides){
     this.box(s*2.623,h*.5,1.695,.312,h,.331,fill)
     this.stop(s*2.623,1.695,.306,.338,h)
    }
   }
 }
 partner(){
   const {id,color}=this
   const dark=[47,49,60,63].includes(id)
   this.box(0,.008,0,6.017,.014,3.008,dark?0x2b2c31:0xa7a396,'fabric')
   this.overhead()
   const body=dark?0x22232c:white
   if(id===56){
     for(const s of sides){
      this.box(s*2.74,1.743,0,.229,3.456,2.73,white)
      this.stop(s*2.74,0,.214,2.737,3.46)
      this.box(s*2.6,1.72,0,.041,3.271,2.729,0xf06f72,'light')
     }
     this.box(0,3.404,0,5.69,.234,2.713,white)
   }
   this.box(0,1.421,-.837,5.69,2.812,.264,body)
   this.stop(0,-.837,5.696,.29,2.844)
   this.box(0,2.742,-.688,5.68,.081,.103,color,'light')
   this.face(0,1.674,-1.013,4.75,1.334,PI,dark,body)
   if(id===49||id===63){
     this.screen(0,1.608,-.629,3.352,1.822)
     this.box(0,.417,-.465,3.922,.757,.712,night)
     this.stop(0,-.465,3.926,.7,.78)
     for(const side of sides){
      for(let j=0;j<5;j++)this.box(side*(1.94+j*.169),1.35,-.641,.106,2.445,.081,color,'light',0,.007)
     }
     this.counter(2.119,.915,1.45,false)
   }else{
     this.screen(-1.334,1.692,-.623,2.362,1.34)
     this.brand(1.315,1.952,-.688,2.28,.886,0,dark)
     this.counter(1.061,.747,2.078,!dark)
   }
 }
}
export function makeStand(k:Builder,e:Booth){
 const s=new Stand(k,e)
 if(e.kind==='island')s.island()
 else s.small()
 const name=boothLabel(e),sub=address(e)
 k.b.markers.push({x:e.x,z:e.z,y:e.kind==='island'?2.191:1.56,range:e.kind==='island'?6.55:e.kind==='kiosk'||e.kind==='table'?2.97:4.301,type:'exhibitor',name,hint:sub+(' '+tr("· Booth details","· 부스 정보")),booth:e.key})
}
