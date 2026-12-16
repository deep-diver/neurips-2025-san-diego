import {RepeatWrapping} from 'three'
import {PI,C} from './build'
import {sign,txt,type Pen} from './signs'
import {random,TAU} from '../space'
import {backlit} from './expo-light'
import {art,brewer,cupStack,laminated,spotBar} from './showpieces'
import type {Stand} from './booths'

const white=0xf8f7f3,black=0x15181e,steel=0x5d6067,iron=0x373c43
const side=[-1,1]

function hanging(s:Stand,x:number,z:number,y:number){
 s.pole(x,(y+9.682)/2,z,.011,9.682-y,0x17181a,'steel',5)
 s.pole(x,y+.046,z,.03,.127,steel,'metal',7)
}
function signal(s:Stand,x:number,z:number,dx:number,dz:number,y:number){
 const graphite=0x22242b
 const corners=8,r=.586,h=1.479
 const mat=backlit(s.k.b)
 for(let j=0;j<4;j++){
   const a=j*PI/2,u=Math.sin(a),v=Math.cos(a)
   const length=(j%2?dz:dx)-2*r,offset=(j%2?dx:dz)/2
   const point=(d:number)=>[x+u*(offset+d),z+v*(offset+d)]
   const [px,pz]=point(0)
   s.box(px,y,pz,length,h,.044,graphite,mat,a)
   if(j%2===0){
     const [fx,fz]=point(.027)
     s.brand(fx,y,fz,length*.812,h*.433,a,true)
   }else{
     const icon=sign(s.k.b,'gr-icon',384,472,(c,w,h)=>{
       c.fillStyle='#21242c';c.fillRect(0,0,w,h);c.fillStyle='#f6f7fa';c.fillRect(30,19,323,324)
       c.lineWidth=24;c.strokeStyle='#22242b';c.beginPath();c.arc(188,177,114,.014,5.6);c.stroke()
       c.lineWidth=25;c.beginPath();c.moveTo(171,181);c.lineTo(314,181);c.stroke()
       txt(c,'RESEARCH',190,409,63,555,'#fff','center',341)
     },1.12)
     const [fx,fz]=point(.027)
     art(s,fx,y,fz,.692,.853,icon,a)
   }
   const cx=x+u*(offset-r)+v*length*.5,cz=z+v*(offset-r)-u*length*.5
   const rim=(t:number,b:number,d=0)=>s.pt(cx+(r+d)*Math.sin(a+t*PI*.5),y+h*(.5-b),cz+(r+d)*Math.cos(a+t*PI*.5))
   for(const sign of side)s.k.patch(corners,1,(t,b)=>rim(t,b,.022*sign),()=>C(graphite),mat,false)
   hanging(s,cx+.41*(u+v),cz+.41*(v-u),y+h/2)
   for(const b of [0,1]){
      s.box(px,y+(.5-b)*h,pz,length,.024,.053,black,'metal',a)
      for(let i=0;i<corners;i++)s.k.beam(rim(i/corners,b),rim((i+1)/corners,b),.026,black,'metal',6)
   }
 }
}
export function researchCoffee(s:Stand){
 signal(s,0,0,5.34,2.584,5.611)
 s.box(0,.006,0,5.993,.012,2.976,white,laminated(s.k))
 const slate=0x20232b
 const topics=sign(s.k.b,'gr-info',720,1488,(c,w,h)=>{
   c.fillStyle='#24262d';c.fillRect(0,0,w,h)
   c.strokeStyle='#fcf7e6';c.lineWidth=2;c.beginPath();c.roundRect(21,58,w-42,h-93,46);c.stroke()
   c.fillStyle='#24262d';c.fillRect(127,22,466,97)
   txt(c,'G  RESEARCH',358,57,47,731,'white','center')
   for(const [j,lines] of [
    ['Machine learning','Model training and prediction','Feature selection and validation'],
    ['Quantitative research','Time series and forecasting','Statistical modelling'],
    ['Research engineering','Data pipelines and infrastructure','Distributed systems'],
    ['Data science','Finding patterns in observations','Experiment design'],
    ['Optimization','Algorithms and approximation','Numerical methods'],
    ['Computing','Large-scale simulations','Efficient inference']
   ].entries()){
     const y=150+j*213
     c.fillStyle='#e6e5e0';c.beginPath();c.roundRect(66,y,448,45,20);c.fill()
     txt(c,lines[0],88,y+23,27.2,718,'#181a1d','left',413)
     txt(c,lines[1],75,y+88,26.8,502,'#f4f1ed','left',563)
     txt(c,lines[2],75,y+125,26.8,502,'#f4f1ed','left',563)
     c.lineWidth=1;c.beginPath();c.moveTo(76,y+173);c.lineTo(644,y+173);c.stroke()
   }
 })
 for(const d of side){
   const p=s.pt(d*2.489,1.691,-.118)
   s.k.rounded(p.x,p.y,p.z,.402,3.339,1.661,.187,slate,'paint',s.e.yaw)
   s.stop(d*2.489,-.118,.401,1.671,3.384)
   art(s,d*2.694,1.698,-.118,1.404,3.106,topics,d*PI/2)
   s.brand(d*2.282,2.737,-.118,1.182,.391,-d*PI/2,true)
   s.box(d*2.281,1.544,-.118,.088,1.989,1.246,0x383b44)
   s.screen(d*2.199,1.662,-.119,1.216,.763,-d*PI/2)
 }
 s.box(0,.54,.489,3.569,1.071,.837,0xa58057)
 for(let j=0;j<2;j++){
    const x=(j*2-1)*1.756
    s.pole(x,.54,.489,.416,1.071,0xab835a,'paint',24)
    s.pole(x,1.104,.489,.443,.087,black,'steel',24)
    for(let i=0;i<28;i++){
       const a=PI*i/27
       s.box(x+Math.sin(a)*.433*(j*2-1),.555,.489+Math.cos(a)*.433,.028,1.022,.041,0xe2be85,'paint',a*(j*2-1))
    }
    s.stop(x,.489,.787,.878,1.173)
 }
 s.stop(0,.489,3.576,.913,1.161)
 s.box(0,1.104,.489,3.559,.087,.883,black,'steel')
 for(const d of side)for(let i=0;i<75;i++)s.box(-1.727+i*.0467,.555,.489+d*.435,.026,1.022,.043,0xe5bd83)
 brewer(s,.338,1.148,.49)
 for(let i=0;i<6;i++)cupStack(s,-1.335+i*.135,1.148,.607,5+(i*5%8))
 s.tablet(1.41,1.148,.669)
}

function drwTicker(c:Pen,w:number,h:number){
 c.fillStyle='#070a0e';c.fillRect(0,0,w,h)
 const r=random(837)
 for(let j=0;j<14;j++){
   const loss=r()<.471
   const x=15+j*w/14,col=loss?'#f1472b':'#4cdf8c'
   txt(c,String.fromCharCode(65+j,68+j,83-j),x,27,27,782,'#ffde72')
   txt(c,(r()*471+.9).toFixed(2),x,71,32,685,col)
   txt(c,(loss?'▼ ':'▲ ')+(r()*7+.5).toFixed(2),x,109,24,609,col)
 }
}
export function trading(s:Stand){
 const blue=0x174672,k=s.k
 s.box(0,.007,0,6.04,.014,3.01,0x253752,'fabric')
 s.box(0,1.562,-1.102,5.962,3.103,.416,blue)
 s.stop(0,-1.102,5.976,.422,3.123)
 for(const d of side){
   s.box(d*2.987,1.557,-1.101,.039,3.105,.422,steel,'metal')
   s.box(d*2.836,1.565,-.876,.072,3.026,.056,0x30d8da,'hot')
 }
 const graphic=sign(k.b,'drw-graph',1824,952,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,h)
    gradient.addColorStop(0,'#153c63');gradient.addColorStop(.391,'#15253d');gradient.addColorStop(1,'#134672')
    c.fillStyle=gradient;c.fillRect(0,0,w,h)
    c.strokeStyle='#5eb5eaba'
    c.lineWidth=.63
    for(let j=0;j<56;j++){
       c.beginPath();c.moveTo(0,70+j*18);c.lineTo(w,70+j*18);c.stroke()
    }
    const rng=random(20251204)
    for(let j=0;j<6;j++){
       let v=0
       c.beginPath();c.strokeStyle=j%2?'#499bd8':'#57e6eb';c.lineWidth=j%2===0?2.91:1.62
       for(let i=0;i<556;i++){
          v=v*.939+(rng()-.491)*57
          c.lineTo(i*3.41,484+.5*v+77*Math.sin(j*.169+i*.042)+182*Math.sin(i*.011+j*.481)+10*Math.sin(i*.135))
       }
       c.stroke()
    }
    txt(c,'DEMO DATA',1779,912,29,754,'#e2eeff','right')
 },1.26)
 art(s,0,1.565,-.886,5.968,3.123,graphic)
 s.brand(0,2.658,-.863,1.718,.571,0,true)
 s.brand(0,2.257,-1.321,2.215,.86,PI,true)
 spotBar(s,0,3.074,-.97,5.312,5)
 s.screen(0,1.564,-.781,2.451,1.324)
 const ticker=sign(k.b,'drw-stock',2304,128,drwTicker,1.651)
 ticker.map!.wrapS=RepeatWrapping
 ticker.map!.repeat.x=.347
 k.b.onFrame.push(t=>ticker.map!.offset.x=.0462*t)
 for(const d of side){
    s.box(d*1.891,.543,.679,1.932,1.054,1.03,white)
    s.box(d*1.891,1.051,.679,1.971,.079,1.072,0xe2e0db,'steel')
    s.stop(d*1.891,.679,1.961,1.069,1.111)
    s.brand(d*1.891,.719,1.202,.989,.351)
    s.box(d*1.891,.294,1.212,1.91,.337,.039,black)
    art(s,d*1.891,.299,1.236,1.884,.293,ticker)
    s.tablet(d*1.691,1.091,.641)
    s.brochures(d*2.403-.096,1.091,.641)
 }
}

export function writer(s:Stand){
 const lavender=0xb6a0ec
 s.box(0,.005,0,6.044,.009,3.012,0xbebdc4,'fabric')
 s.box(0,1.454,-1.17,5.972,2.887,.27,white)
 s.stop(0,-1.17,5.977,.273,2.907)
 const pattern=sign(s.k.b,'writer-wall',2016,968,(c,w,h)=>{
   c.fillStyle='#f8f7f6';c.fillRect(0,0,w,h)
   const tiles=[[121,225,.942],[261,109,.519],[126,802,.73],[728,814,1.173],[972,447,.62],[1158,652,.797],[1618,192,.522],[1862,257,1.191],[1768,883,.821]]
   for(const [x,y,scale] of tiles){
      c.save();c.translate(x,y);c.scale(scale,scale)
      c.strokeStyle='#bcaaee';c.lineWidth=25
      for(let j=0;j<2;j++){
        c.beginPath();c.moveTo(-112,-73+j*63);c.lineTo(53,-73+j*63)
        c.bezierCurveTo(127,-73+j*63,127,5+j*63,53,5+j*63);c.lineTo(-75,5+j*63);c.stroke()
      }
      c.restore()
   }
 },.962)
 art(s,0,1.45,-1.03,5.965,2.885,pattern)
 s.brand(0,2.481,-1.023,1.734,.522)
 s.brand(0,1.867,-1.309,3.12,1.244,PI)
 spotBar(s,0,2.89,-1.126,5.097,4)
 for(const i of side){
   s.screen(i*1.514,1.527,-.956,1.863,1.052)
   const q=i*1.361
   s.box(q,.544,.622,1.774,1.053,.876,white)
   s.box(q,.09,.622,1.674,.167,.812,steel,'metal')
   s.box(q,1.065,.622,1.817,.071,.932,white)
   s.brand(q,.551,1.065,1.036,.37)
   s.stop(q,.622,1.811,.93,1.1)
   s.tablet(q,1.102,.666)
   s.brochures(q-.546,1.102,.791)
   for(let j=0;j<6;j++){
      const x=q+.522+(j%3-1)*.124
      s.box(x,1.126,.481+.214*(j>2?1:0),.106,.051,.196,lavender,'paint',s.rnd()*.046)
   }
 }
}
export function groq(s:Stand){
 const orange=0xf75715
 s.box(0,.006,0,6.017,.011,2.978,0x918d88,'fabric')
 s.box(0,1.606,-1.036,5.945,3.192,.437,white)
 s.stop(0,-1.036,5.958,.453,3.221)
 s.brand(0,2.199,-.813,1.632,.708)
 s.brand(0,1.932,-1.259,2.67,1.026,PI)
 spotBar(s,0,3.202,-1.002,5.147,4)
 for(const a of side){
   s.box(2.231*a,1.603,-.783,.053,3.158,.044,orange,'light')
   s.screen(a*1.853,1.726,-.732,1.742,.975)
   s.box(a*1.767,.894,-.512,1.775,.047,.581,white)
   s.box(a*1.767,.441,-.537,1.661,.862,.418,white)
   s.stop(a*1.767,-.512,1.773,.611,.917)
   s.tablet(a*1.767,.919,-.504)
 }
 s.counter(0,.922,1.849,true)
 s.box(0,.233,1.264,1.791,.051,.014,orange,'light')
}
export function soundPatrol(s:Stand){
 const purple=0x311531
 s.box(0,.008,0,6.019,.014,2.979,0x302731,'fabric')
 s.box(0,1.667,-1.046,6.012,3.302,.33,purple)
 s.stop(0,-1.046,6.018,.339,3.344)
 const backdrop=sign(s.k.b,'sonic-gradient',1792,991,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h)
   g.addColorStop(0,'#191727');g.addColorStop(.196,'#18131d');g.addColorStop(.505,'#b51e43')
   g.addColorStop(.71,'#78235b');g.addColorStop(.863,'#353650');g.addColorStop(1,'#241a2b')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   for(let i=0;i<42;i++){
     c.strokeStyle='#f5738d2d';c.lineWidth=1.73
     c.beginPath();c.ellipse(849,956,371,842,i*.058+1.56,0,TAU);c.stroke()
   }
 },1.039)
 for(const a of side){
    const angle=a<0?PI:0,z=-1.046+a*.171
    art(s,0,1.671,z,6,3.291,backdrop,angle)
    s.brand(0,2.826,z+a*.009,3.732,.676,angle,true)
    s.box(a*2.956,1.669,-.852,.026,3.291,.038,0xef7fbe,'hot')
    s.box(a*2.38,.43,-.343,.824,.851,.551,0x19191c)
    s.stop(a*2.38,-.343,.843,.573,.881)
    s.stool(a*1.427,-.122)
 }
 s.screen(.014,1.667,-.778,2.134,1.148)
 for(const a of side)s.brochures(2.38*a-.083,.856,-.359)
 s.counter(.009,.909,1.687,true)
}
