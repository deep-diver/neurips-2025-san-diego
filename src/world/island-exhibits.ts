import {PI,C} from './build'
import {backlit} from './expo-light'
import {sign,txt} from './signs'
import {random,TAU} from '../space'
import {art,spotBar} from './showpieces'
import type {Stand} from './booths'

const white=0xfaf9f6,steel=0x525356
const pair=[-1,1]
export function renaissance(s:Stand){
 const orange=0xf87754
 const wall=sign(s.k.b,'rp-wall',864,1232,(c,w,h)=>{
   c.fillStyle='#ec734b';c.fillRect(0,0,w,h)
   for(let i=0;i<3;i++){
     const cx=[151,548,218][i],cy=[461,736,1069][i],r=[147,382,106][i]
     c.save()
     c.translate(cx,cy);c.fillStyle=['#246082','#15172c','#111d25'][i]
     c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.clip()
     c.strokeStyle='#6aeef9';c.lineWidth=1.35
     const rand=random(i+82)
     for(let j=0;j<36;j++){
       const a=rand()*TAU,alpha=rand()
       c.strokeStyle='rgba(127,224,255,'+(.35*alpha)+')'
       c.beginPath()
       for(let q=0;q<64;q++){
         const v=-1+2*q/63
         c.lineTo(r*v,r*(.486*Math.sin(a+v*5.5)+.357*Math.cos(18*v+a))*alpha)
       }
       c.stroke()
     }
     for(let j=0;j<r*2.1;j++){
       c.fillStyle=j%3?'#4a85fd66':'#fdfddd81'
       c.fillRect(rand()*r*2-r,rand()*r*2-r,rand()*7,rand()*5)
     }
     c.restore()
   }
   txt(c,'AI for science',63,93,70,538,'#fff','left',739)
   txt(c,'and innovation',63,188,69,538,'#fff','left',739)
 },1.12)
 const w=5.476,h=3.816,d=2.788,z=-.539
 // A three-sided canopy. The rake changes direction at the orange cheek.
 for(let face=0;face<2;face++){
   s.k.patch(1,1,(u,v)=>{
     const rake=v*.462
     return s.pt(w*.5-rake-.092*face,h*(1-v),z+d*(.5-u))
   },()=>C(face?0xf1f1ec:orange),'fabric')
 }
 const slope=Math.atan2(.462,h)
 const mesh=s.pt((w-.462)*.5+.013,h*.5,z)
 s.k.panel(mesh.x,mesh.y,mesh.z,d,Math.hypot(h,.462),wall,s.e.yaw+PI/2,slope)
 s.stop(2.483,z,.623,d,3.881)
 for(const a of pair){
    const zz=z+a*(d/2+.011)
    s.k.patch(1,1,(u,v)=>s.pt(w*.5-v*.462-1.088+u*1.09,h*(1-v),zz),()=>C(orange),'fabric')
    s.box(-2.594,h/2,zz,.306,h,.27,white)
    s.stop(-2.594,zz,.316,.274,h)
    s.box(0,h-.134,zz,w,.276,.069,white)
    s.brand(1.875,h-.133,zz+a*.044,1.373,.221,a>0?0:PI)
 }
 s.stop(1.825,z,.995,d,3.845)
 for(let j=0;j<17;j++)s.box(0,h-.036,z+(j-8)*d/16,w,.079,.063,0xe1e0df)
 for(const d of pair)s.box(0,h-.079,z+d*1.008,4.89,.032,.063,0xfff1c3,'hot')
 s.box(-2.594,1.878,z,.309,3.759,2.709,white)
 s.stop(-2.594,z,.323,2.739,3.781)
 s.brand(-2.755,2.928,z,2.391,.672,-PI/2)
 s.screen(-2.802,1.662,z,2.171,1.226,-PI/2)
 s.box(2.514,1.68,z,.187,.39,.381,steel,'metal')
 s.screen(2.624,1.679,z,1.586,.917,PI/2)
 s.screen(-2.402,1.942,z,2.184,1.234,PI/2)
 s.counter(-.66,1.622,2.571,true)
 s.box(-.66,.945,1.956,2.521,.052,.021,orange,'light')
}

export function commerce(s:Stand){
 const green=0xb2fa44
 const tower=0x171b1c
 const k=s.k
 const raster=sign(k.b,'commerce-raster',1456,824,(c,w,h)=>{
   c.fillStyle='#121617';c.fillRect(0,0,w,h)
   const rng=random(211)
   for(let y=0;y<h;y+=17)for(let x=0;x<w;x+=17){
      const p=.41+.18*Math.sin(x*.021-y*.03)+.19*Math.sin(x*.058+y*.013)
      const d=Math.hypot((x-w*.5)/w,(y-h*.5)/h)
      if(d<.339)continue
      c.fillStyle=rng()>.71?'#b4ff52':'#526537'
      c.globalAlpha=.25+rng()*.75
      if(rng()<p)c.fillRect(x,y,14.65,14.65)
   }
   c.globalAlpha=1;c.fillStyle='#b5ff43'
   for(let i=0;i<4;i++)c.fillRect(577+i*77,443,59,33*(i+1))
   txt(c,'Machine learning',w*.5,337,78,595,'#b1f94e','center')
 },1.147)
 s.box(0,1.624,-1.923,5.604,3.216,.847,tower)
 s.stop(0,-1.923,5.618,.854,3.253)
 s.brand(0,2.821,-1.486,2.148,.691,0,true)
 s.brand(0,2.86,-2.352,2.136,.62,PI,true)
 art(s,0,1.292,-2.358,4.236,2.288,raster,PI)
 spotBar(s,0,3.214,-1.866,4.983,5)
 for(let i=0;i<3;i++){
   const x=1.788*(i-1)
   s.screen(x,1.841,-1.436,1.581,.893)
   s.box(x,1.26,-1.363,1.451,.018,.031,green,'hot')
   if(i===1)continue
   s.box(x,.568,.896,1.997,1.101,1.047,tower)
   s.box(x,1.108,.896,2.086,.06,1.121,green,backlit(k.b))
   s.stop(x,.896,2.093,1.132,1.16)
   s.brand(x,.602,1.424,1.391,.484,0,true)
   s.tablet(x,1.144,.899)
   for(let j=0;j<3;j++)s.box(x+.52,1.179+j*.099,.87,.28,.096,.4,green,'paint',.065*j)
 }
 const mat=sign(k.b,'commerce-letter',640,420,(c,w,h)=>{
   c.fillStyle='#18191c';c.fillRect(0,0,w,h);txt(c,'S',w*.5,h*.519,377,841,'#b4f650','center')
 })
 for(const a of pair){
    s.box(2.809*a,1.627,-1.923,.041,3.243,.879,green,'light')
    art(s,2.833*a,2.486,-1.913,.879,.736,mat,a*PI/2)
 }
}
export function options(s:Stand){
 const orange=0xff612b
 const gradient=sign(s.k.b,'optiver-horizon',1152,288,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h*.191)
   g.addColorStop(0,'#ff9424');g.addColorStop(.334,'#ff6128');g.addColorStop(.652,'#f73141');g.addColorStop(1,'#ed1575')
   c.fillStyle=g;c.fillRect(0,0,w,h)
 },1.092)
 const h=5.57,r=2.628
 for(let i=0;i<4;i++){
   const a=i*PI/2,u=Math.sin(a),v=Math.cos(a)
   s.box(u*r,h,v*r,2*r+.017,1.306,.062,orange,backlit(s.k.b),a)
   art(s,(r+.038)*u,h,(r+.038)*v,2*r+.011,1.298,gradient,a)
   s.brand((r+.044)*u,h,(r+.044)*v,2.989,.685,a,true)
   s.pole((u+v)*r,7.802,(v-u)*r,.011,3.793,steel,'metal',7)
 }
 s.box(-1.441,1.81,-.96,2.657,3.603,1.194,white)
 s.stop(-1.441,-.96,2.674,1.199,3.628)
 s.brand(-1.441,2.971,-.36,1.948,.513)
 s.brand(-1.441,2.244,-1.565,2.217,.623,PI)
 s.screen(-1.441,1.677,-.314,2.216,1.227)
 s.box(1.312,1.379,-1.576,2.451,2.741,.419,orange)
 s.stop(1.312,-1.576,2.462,.421,2.761)
 s.screen(1.312,1.59,-1.299,1.981,1.183)
 for(let j=0;j<2;j++)s.counter(1.491*(j?1:-1),1.828,1.928,!!j)
}
