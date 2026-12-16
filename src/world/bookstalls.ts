import * as T from 'three'
import {V,PI,WHITE,C,type Builder} from './build'
import {TAU,random} from '../space'
import {sign,txt} from './signs'
import type {Stand} from './booths'

const steel=0x5d5a5a,dark=0x19181b
const pigment=[0x164f79,0xa83931,0x288676,0xd67229,0x43305d,0x164455,0xe3ca78,0x3661b6,0x212631,0x336c49,0x942d69,0x3d658e]
const paper=0xe2dccd
const subjects=['Machine Learning','Neural Networks','AI Research','Algorithms','Mathematics','Data Science','Optimization','Deep Learning','Computer Vision','Probabilistic Models','Statistics','Reinforcement Learning']

// Illustrated subject covers, not scans of a particular publisher's catalogue.
// All 12 titles share a single sheet, including the copies standing on easels.
function dustJacket(k:Builder){
 return sign(k.b,'titles',1536,1536,c=>{
   const rng=random(619)
   for(let i=0;i<subjects.length;i++){
     const x=i%4*384,y=Math.floor(i/4)*512
     c.save();c.translate(x,y);c.beginPath();c.rect(0,0,384,512);c.clip()
     const bg='#'+pigment[i].toString(16)
     c.fillStyle=bg;c.fillRect(0,0,384,512)
     c.fillStyle='#ffffff0e';c.fillRect(0,113,384,263)
     c.lineWidth=2
     for(let n=0;n<42;n++){
       const f=n/41
       c.beginPath();c.strokeStyle=n%7===0?'#fff4ca':'#fff9'
       for(let j=0;j<=154;j++){
         const phase=j/154*TAU
         const a=.431+Math.sin(i*.57)*.33
         const r=106+Math.sin(phase*(i%4+2)+f*6.12)*17+f*29
         c.lineTo(192+Math.cos(phase+a*f)*r,273+Math.sin(phase)*r*(.42+f*.73)+Math.cos(2*phase-f*3.6)*36)
       }
       c.stroke()
     }
     if(i===6){c.fillStyle='#53423742';c.fillRect(0,0,384,512)}
     txt(c,'COMPUTER SCIENCE',30,29,14,684,'#eeeae0')
     txt(c,subjects[i],29,78,38,761,'#fff','left',327)
     c.fillStyle='#ffffff93'
     for(let j=0;j<6;j++)c.fillRect(29+7*j,454+7*rng(),4,18+8*rng())
     txt(c,'RESEARCH    /    '+(i+1).toString().padStart(2,'0'),351,468,14,653,'#fff','right')
     c.fillStyle='#f8f1e63d';c.fillRect(6,0,2,512)
     c.fillStyle='#0803134d';c.fillRect(13,0,3,512)
     c.restore()
   }
 },.815)
}
function cover(s:Stand,x:number,y:number,z:number,t:number,w:number,h:number,yaw:number,pitch:number){
 const panel=new T.PlaneGeometry(w,h),uv=panel.attributes.uv
 for(let i=0;i<4;i++){
   uv.setXY(i,(t%4+.014+uv.getX(i)*.972)*.25,1-(Math.floor(t/4)+.014+(1-uv.getY(i))*.972)/3)
 }
 const p=s.pt(x,y,z)
 panel.rotateX(pitch).rotateY(s.e.yaw+yaw).translate(p.x,p.y,p.z)
 s.k.addGeometry(panel,WHITE,dustJacket(s.k),false)
}
function books(s:Stand,z:number,y:number){
 const n=7+s.id%2
 for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*(2.146/n)
   const title=(s.id+i)%subjects.length
   const tone=pigment[title]
   const w=.167+s.rnd()*.031,h=w*1.381,thickness=.022+s.rnd()*.024
   const count=Math.floor(s.rnd()*6)+1
   const angle=(s.rnd()-.5)*.172
   for(let j=0;j<count;j++){
     const a=angle+(j===count-1?(s.rnd()-.5)*.172:0),xx=x+(s.rnd()-.5)*.018
     const yy=y+(j+.5)*thickness
     s.box(xx,yy,z+.141,w,thickness-.002,h,paper,'paint',a)
     s.box(xx,yy+thickness*.5-.001,z+.141,w+.004,.002,h+.004,tone,'paint',a)
     s.box(xx-w*.5*Math.cos(a),yy,z+.141+w*.5*Math.sin(a),.006,thickness,h+.004,tone,'paint',a)
     if(j===count-1)cover(s,xx,yy+thickness*.5+.001,z+.141,title,w,h,a,-PI/2)
   }
   const pitch=-.229
   s.box(x,y+.063,z-.252,.024,.115,.111,steel,'metal')
   s.box(x,y+.55*h,z-.19,w,h,thickness,tone,'paint',0,pitch)
   cover(s,x,y+.55*h-Math.sin(pitch)*(thickness*.5+.001),z-.19+Math.cos(pitch)*(thickness*.5+.001),title,w,h,0,pitch)
 }
}
function cloth(s:Stand,z:number,y:number,w:number){
 const phase=s.id*2.4
 const pleat=(u:number,v:number)=>{
   const a=u*95+phase+v*.336
   return .76*Math.sin(a)+.35*Math.sin(a*1.821+v*.61)+.28*Math.cos(3.45*a+.94)
 }
 s.k.patch(82,5,(u,v)=>s.pt((u-.5)*w,(y-.019)*(1-v)+.016+.006*pleat(u,0)*v,z+.34+.016*pleat(u,v)*Math.sqrt(v)),
   (u,v)=>C(0x222124).multiplyScalar(.85+pleat(u,v)*.231), 'fabric',false)
 s.box(0,y*.5,z,w-.028,y-.013,.641,0x161619,'fabric')
 s.box(0,y-.012,z,w+.007,.025,.693,0x232327,'fabric')
 s.stop(0,z,w,.697,y)
}
function artwork(s:Stand,x:number,y:number,z:number,w:number,h:number,variant:number){
 const count=6
 const display=sign(s.k.b,'table-banners',1536,2304,c=>{
   const r=random(1702025)
   for(let i=0;i<24;i++){
     c.save();c.translate((i%count)*256,Math.floor(i/count)*576)
     c.beginPath();c.rect(0,0,256,576);c.clip()
     c.fillStyle='#'+pigment[(i*5)%12].toString(16)
     c.fillRect(0,0,256,576)
     const shade=c.createLinearGradient(0,0,0,576)
     shade.addColorStop(0,'#03041899');shade.addColorStop(.48,'#0f073622');shade.addColorStop(1,'#050315b9')
     c.fillStyle=shade;c.fillRect(0,0,256,576)
     txt(c,'NeurIPS  2025',18,28,19,712)
     txt(c,'SAN DIEGO',18,52,9.3,746,'#e1dff8')
     const n=i%4
     if(n===0||n===1){
       const rows=27,centers=Array.from({length:3},()=>r()*3.9)
       for(let j=0;j<rows;j++){
         const a=j/(rows-1)
         c.lineWidth=j%7===0?2.6:.99;c.strokeStyle=j%7===0?'#fff':'#f8f5fff0'
         c.beginPath()
         for(let p=0;p<=120;p++){
            const u=p/120,b=TAU*u
            const d=.6*Math.cos(b*(i%3+2)+a*4.1)+Math.sin(2.164*b+centers[0]*a)+.263*Math.sin(7*b+a*TAU+centers[2])
            if(n===0)c.lineTo(136+Math.sin(b)*(84+50*a+21*d),278+Math.cos(b+centers[1]*.34*a)*(134+36*d))
            else c.lineTo(256*u,162+231*a+48*d+Math.sin(b*.353)*68)
         }
         c.stroke()
       }
     }else{
       const nodes=Array.from({length:148},()=>[r()*280-12,129+r()*286])
       for(const [x,y] of nodes){
         for(const [a,b] of nodes){
           const length=Math.hypot(x-a,y-b)
           if(length<4||length>37)continue
           c.strokeStyle=n===2?'#def3ff53':'#ffeefa2d'
           c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
         }
         c.fillStyle=r()>.52?'#ebfcff':'#fff5';c.beginPath()
         if(n===2)c.arc(x,y,1+Math.pow(r(),3)*6,0,TAU)
         else c.rect(x,y,2+r()*8,3+r()*5)
         c.fill()
       }
     }
     txt(c,'December 2025',18,515,15.3,679)
     txt(c,'San Diego Convention Center',18,542,11.4,469,'#ebebef')
     c.restore()
   }
 },1.03)
 const tile=variant%24,p=s.pt(x,y,z)
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
 for(let j=0;j<4;j++)uv.setXY(j,((tile%count)+.01+.98*uv.getX(j))/count,1-(Math.floor(tile/count)+.005+.99*(1-uv.getY(j)))/4)
 g.rotateY(s.e.yaw).translate(p.x,p.y,p.z)
 s.k.addGeometry(g,WHITE,display,false)
}
function rollup(s:Stand,x:number,z:number,w:number,h:number,variant:number){
 s.box(x,.064,z,w+.061,.103,.134,0xa39f99,'metal')
 for(const side of [-1,1])s.box(x+side*w*.291,.027,z,.061,.031,.289,steel,'metal')
 s.box(x,h,z,w+.015,.016,.024,0x96918f,'metal')
 s.box(x,h/2,z,w,h-.011,.029,0xf2eee6,'fabric')
 s.brand(x,h*.815,z+.017,w*.919,h*.252)
 artwork(s,x,h*.366,z+.017,w,h*.626,variant)
 s.stop(x,z,w+.021,.124,h,false)
}
export function tableStand(s:Stand){
 const isBooks=s.id>=144&&s.id<150
 const counterZ=.262,height=.766
 cloth(s,counterZ,height,2.351)
 const a=s.id%2?1:-1,ink=pigment[s.id%12],z=-.587
 rollup(s,-a*.78,z,.878,1.949+s.rnd()*.327,s.id-127)
 if(isBooks){
   books(s,counterZ,height)
   if(s.id%3!==2)rollup(s,a*.788,z,.819,1.972,s.id-103+3)
   else{
     s.face(a*.52,1.681,z+.002,1.211,.617)
     for(const d of [-1,1])s.pole(a*.52+d*.51,.788,z-.019,.017,1.581,steel)
     s.stop(a*.52,z,1.241,.073,1.989,false)
   }
 }else{
   s.face(a*.409,1.846,z,1.421,.537)
   for(const d of [-1,1]){
     s.pole(a*.409+d*.621,.85,z-.025,.016,1.682,steel)
   }
   s.stop(a*.409,z,1.43,.061,2.121,false)
   if(s.id!==150){
     s.screen(a*.421,1.257,z+.071,1.043,.588)
     s.tablet(.035,height,counterZ+.059)
   }else s.brochures(-.066,height,counterZ)
   s.brochures(-.827,height,counterZ+.026)
   if(s.id%3===0)s.brochures(.567,height,counterZ+.081)
   else for(let j=0;j<9;j++){
     const x=.589+.129*(j%3),dz=counterZ-.167+.137*Math.floor(j/3)
     s.pole(x,height+.098,dz,.039,.197,j%3===0?ink:paper,'steel',8)
     s.pole(x,height+.215,dz,.033,.037,dark,'metal',8)
   }
 }
 s.strip(0,.458,counterZ+.377,1.375)
}
