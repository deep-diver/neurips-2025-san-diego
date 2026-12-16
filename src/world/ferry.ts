import {tr} from '../language'
import * as T from 'three'
import {lamp,runningLights} from './lanterns'
import {kiosk,crossingAt,landingDeck,railWidth} from '../crossing'
import {acrossX,acrossZ} from '../channel'
import {pontoon as d,pontoonHeight,ferryZ,quay,seaLevel} from '../seafront'
import {random} from '../space'
import {C,PI,V,WHITE,texture,painter,type Builder,type Building} from './build'
import {bayGlass} from './bay-glass'
import {sign} from './signs'
import {wake} from './fleet'

const white=0xf4f1e4,blue=0x152e49,glass=0x284555,black=0x171d25
const trim=0xc3beb6,rope=0xa09278,teak=0xb56f36
const deck=landingDeck
const raised=(t:number)=>1.412+.292*t**7+.077*(1-t)**5
const width=(t:number)=>2.71*Math.sqrt(Math.max(0,1-t**6))*(1-.082*(1-t)**12)
function safetyRing(k:Builder,x:number,y:number,z:number,dim=.31){
  const s=Math.sign(z)
  for(let i=0;i<44;i++){
    const p=(a:number)=>V(x+dim*Math.sin(a/22*PI),y+dim*Math.cos(a/22*PI),z)
    k.beam(p(i),p(i+1.12),.071,i%11<2?white:0xe14d25,'paint',10)
    const outer=(a:number)=>V(x+1.31*dim*Math.sin(a/22*PI),y+1.31*dim*Math.cos(a/22*PI),z+s*.01)
    k.beam(outer(i),outer(i+1.27),.009,rope,'fabric')
    if(i%11===1)k.beam(p(i),outer(i),.012,rope,'paint')
  }
}

function hull(k:Builder){
 const line=(t:number,u:number,s:number)=>V(-8.62+t*18.13-.41*t**3*(1-u),u*raised(t),s*width(t)*(1-.08*(1-u)**2))
 const strake=(a:number,b:number,col:number)=>{
   for(const s of [-1,1])k.patch(74,3,(t,v)=>line(t,a+(b-a)*v,s),(t,v)=>C(col).multiplyScalar(.86+v*.11),'fabric')
   k.patch(10,2,(t,v)=>line(0,a+(b-a)*v,2*t-1),()=>C(col),'fabric')
 }
 strake(-.53,.492,0x132238);strake(.492,.587,black);strake(.587,.633,0x4f606a)
 strake(.633,.936,white);strake(.936,.979,blue);strake(.979,1,teak)
 k.patch(74,5,(t,v)=>line(t,1,2*v-1),()=>C(0x728087),'fabric')
 const lettering=sign(k.b,'Coronado vessel',1024,132,c=>{
   c.fillStyle='#ede9d9';c.fillRect(0,0,1024,132)
   c.fillStyle='#11263b';c.font='bold 90px Georgia,serif';c.textAlign='center';c.fillText('SAN DIEGO',512,99)
 })
 for(const s of [-1,1]){
   for(let i=0;i<21;i++){
     const t=i/21,v=(i+1)/21
     const rail=(f:number,h:number)=>line(f,1,s*.985).add(V(0,h))
     for(const h of [.387,.773]){
        k.beam(rail(t,h),rail(v,h),h>.51?.039:.019,h>.6?teak:white,'steel',8)
     }
     k.beam(rail(t,0),rail(t,.773),.028,white,'steel')
     if([1,4,8,13,16].includes(i)){
       const q=rail(t,.11)
       k.beam(rail(t,.773),q,.011,rope,'paint')
       k.pole(q.x,q.y-.372,q.z+s*.13,.121,.813,blue,'paint',12)
       k.pole(q.x,q.y-.165,q.z+s*.13,.123,.058,trim,'paint',12)
     }
   }
   for(const x of [-5.981,5.398]){
     k.beam(V(x,1.576,s*2.088),V(x-1.11,3.747,s*2.289),.071,blue,'steel')
     k.beam(V(x-.356,1.576,s*2.088),V(x-1.466,3.747,s*2.289),.064,blue,'steel')
   }
   k.panel(.38,1.098,s*2.714,1.979,.249,lettering,s<0?PI:0)
   for(const j of [-3,-2,-1,0,1,2,3]){
     const x=.813+j*1.41
     k.box(x,2.891,s*1.969,1.346,1.11,.117,black,'steel')
     k.box(x,2.922,s*2.024,1.27,.979,.044,glass,bayGlass(k.b))
     k.box(x,3.101,s*2.053,1.277,.031,.028,trim,'metal')
   }
   k.box(.67,2.182,s*1.98,10.461,.094,.144,blue)
 }
 k.rounded(.667,2.472,0,10.227,2.282,3.943,.18,white)
 for(const end of [-1,1]){
   for(const s of [-1,1])k.box(.667+end*5.114,2.899,s*.833,.09,1.043,1.519,glass,bayGlass(k.b))
 }
 k.rounded(-.557,3.738,0,13.267,.268,5.167,.134,blue)
 k.rounded(-.557,3.874,0,13.172,.163,5.122,.081,white)
 k.box(-.557,3.672,0,13.116,.228,5.064,white)
 k.pole(-7.734,2.427,0,.086,2.081,white)
}

// The upper saloon is enclosed at the forward end. Clear side aisles
// remain between the wheelhouse windows and the varnished cap rails.
function wheelhouse(k:Builder){
 const x=1.974
 k.rounded(x,deck+1.162,0,1.936,2.297,2.492,.067,white)
 k.rounded(x,deck+2.325,0,2.151,.156,2.813,.063,blue)
 k.rounded(x,deck+2.413,0,2.072,.093,2.787,.034,white)
 k.box(x,deck+1.562,0,1.984,1.048,2.511,0x935e30,'steel')
 for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      k.box(x+s*.99,deck+1.561,j*.792,.031,.892,.736,black,'metal')
      k.box(x+s*1.005,deck+1.561,j*.792,.021,.837,.692,glass,bayGlass(k.b))
      k.beam(V(x+s*1.05,deck+1.184,j*.792+.272),V(x+s*1.06,deck+1.745,j*.792-.036),.012,black,'steel')
      k.beam(V(x+s*1.076,deck+1.743,j*.792-.198),V(x+s*1.076,deck+1.743,j*.792+.215),.014,black,'steel')
    }
    for(const j of [-1,1]){
      k.box(x+j*.467,deck+1.561,s*1.263,.846,.907,.027,black,'metal')
      k.box(x+j*.467,deck+1.561,s*1.282,.791,.859,.021,glass,bayGlass(k.b))
    }
    k.box(x,deck+1.047,s*1.269,2.01,.077,.073,teak,'steel')
    k.box(x+s*.989,deck+1.047,0,.107,.077,2.539,teak,'steel')
    k.box(x,deck+2.509,s*1.074,.541,.211,.437,blue,'paint')
    k.pole(x,deck+2.636,s*1.071,.115,.119,s>0?0x32b570:0xff3a2d,'light')
    k.box(x,deck+2.231,s*1.393,.393,.046,.038,0xffe6bf,'light')
    k.pole(x-.642,deck+3.053,s*.779,.026,1.312,white,'steel',8)
    k.pole(x-.642,deck+3.867,s*.779,.009,.639,white,'steel',8)
 }
 const plaque=sign(k.b,'wheelhouse brass',672,160,(c,w,h)=>{
    c.fillStyle='#102440';c.fillRect(0,0,w,h)
    c.strokeStyle=c.fillStyle='#f1e0b6';c.lineWidth=3;c.strokeRect(9,9,w-18,h-18)
    c.font='bold 61px Georgia,serif';c.textAlign='center';c.fillText('SAN DIEGO',336,76)
    c.font='bold 28px Arial';c.fillText('C O R O N A D O   F E R R Y',336,128)
 })
 for(const s of [-1,1]){
   k.rounded(x+s*.974,deck+.588,0,.057,.347,1.329,.021,trim,'metal')
   k.panel(x+s*1.005,deck+.588,0,1.321,.315,plaque,s*PI/2)
 }
 k.pole(x,deck+3.67,0,.059,2.461,white,'steel',14,.032)
 k.pole(x,deck+2.59,0,.243,.252,0xb7b7ad,'steel')
 k.box(x,deck+2.767,0,.267,.194,1.021,white)
 k.pole(x,deck+4.313,0,.104,.184,black,'steel')
 k.pole(x,deck+4.405,0,.069,.115,white,'light')
 for(const s of [-1,1]){
   k.beam(V(x+.731,deck+2.461,s*1.138),V(x,deck+3.861,0),.01,trim,'metal',6)
   k.beam(V(x,deck+3.714,0),V(x,deck+3.714,s*.807),.026,white,'steel')
 }
}

function saloon(k:Builder){
  const r=random(433)
  const grit=painter(1024,512,(c,w,h)=>{
     const frame=c.createImageData(w,h)
     for(let j=0;j<w*h;j++){
       const g=94+Math.floor(r()*37)+(r()<.037?-34:0)
       frame.data.set([g-24,g-3,g+6,255],j*4)
     }
     c.putImageData(frame,0,0)
     for(let i=0;i<542;i++){
       const x=r()*w,y=r()*h
       c.strokeStyle='rgba(235,230,212,'+r()*.21+')'
       c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*31,y+(r()-.5)*7);c.stroke()
     }
     const fade=c.createRadialGradient(0,0,0,0,0,1)
     fade.addColorStop(0,'#080c15ab');fade.addColorStop(.72,'#0d162288');fade.addColorStop(1,'#0e152100')
     for(const [x,w,y,h] of [[1.974,1.89,0,2.193],[-5.726,2.414,0,1.681],[-1.625,2.337,0,1.132]]){
       c.save()
       c.translate((x+7.02)*80,256+y*103);c.scale(w*80,h*103)
       c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore()
     }
     c.lineWidth=1.12;c.strokeStyle='#141a235e'
     for(let i=1;i<12;i++){
       c.beginPath();c.moveTo(i*85,0);c.lineTo(i*85,h);c.stroke()
       for(let j=1;j<25;j++){
          c.fillStyle='#2226316b';c.fillRect(i*85+3,j*20,2,2)
       }
     }
     c.fillStyle='#c8af69';c.fillRect(12,24,3,h-48)
     c.fillRect(w-24,58,3,h-115)
  })
  const coat=texture(grit)
  const mat=new T.MeshStandardMaterial({map:coat,roughness:.794,bumpMap:coat,bumpScale:.016})
  k.box(-.583,deck-.045,0,12.923,.089,4.921,0x77746e)
  k.panel(-.583,deck+.002,0,12.923,4.921,mat,0,-PI/2)
  const rail=(a:T.Vector3,b:T.Vector3,edge=false)=>{
    const offset=(p:T.Vector3,y:number)=>V(p.x,p.y+y,p.z)
    for(const h of [.238,.449,.683,.937,1.101]){
       const color=h>1?teak:h<.9?trim:blue
       k.beam(offset(a,h),offset(b,h),h>1?.042:h>.92?.026:.016,color,h>1?'steel':'metal',12)
    }
    if(edge){
      const dist=a.distanceTo(b)
      const p=a.clone().lerp(b,.5)
      k.box(p.x,deck+.133,p.z,dist+.015,.243,.071,white,'paint',-Math.atan2(b.z-a.z,b.x-a.x))
    }
    k.beam(a,offset(a,1.101),.029,white,'steel',10)
    k.pole(a.x,a.y+.04,a.z,.074,.077,trim,'metal',12)
    k.pole(a.x,a.y+1.054,a.z,.052,.03,trim,'metal',12)
    k.ball(a.x,a.y+1.101,a.z,.042,.042,.042,teak,'steel')
  }
  const railPoints:T.Vector3[]=[]
  for(const s of [1,-1]){
     const points=[]
     for(let j=0;j<=11;j++){
       const a=-6.824+j*1.01
       points.push(V(a,deck,railWidth(a)*s))
     }
     points.push(V(5.402,deck,railWidth(5.402)*s),V(5.725,deck,1.871*s),V(5.725,deck,.72*s))
     railPoints.push(...s===1?points:points.reverse())
  }
  const last=railPoints[railPoints.length-1]
  for(const z of [-1.626,-.634,.634,1.626])railPoints.push(V(last.x,deck,z))
  railPoints.forEach((p,i)=>rail(p,railPoints[(i+1)%railPoints.length],true))
  for(const x of [-5.272,2.28]){
    for(const s of [-1,1])safetyRing(k,x,deck+.637,2.572*s)
  }
  for(const s of [-1,1]){
   // Wood benches around a low central air intake.
   for(const x of [-2.862,-1.54,-.213]){
     k.box(x,deck+.252,s*.385,.082,.508,.081,trim,'metal')
     k.box(x,deck+.036,s*.385,.162,.052,.251,trim,'metal')
     k.box(x,deck+.448,s*.313,.085,.083,.491,black,'steel')
     k.beam(V(x,deck+.45,s*.12),V(x,deck+.933,s*.035),.025,trim,'metal')
   }
   for(let j=0;j<5;j++){
     const color=C(teak).multiplyScalar(.754+r()*.392)
     k.box(-1.543,deck+.489,s*(.136+j*.097),3.002,.037,.0887,color,'steel')
     k.box(-1.543,deck+.557+j*.082,s*(.135-j*.014),3.002,.076,.025,color,'steel',0,-s*.169)
     for(const x of [-2.862,-1.54,-.213])k.pole(x,deck+.508,s*(.136+j*.097),.006,.005,trim,'metal',6)
   }
   // Covered aft stairs.
   k.box(-5.596,deck+.431,s*1.026,2.586,.916,.101,white)
   k.box(-5.35,deck+.905,s*1.038,2.088,.084,.12,blue)
   for(let j=0;j<3;j++)k.beam(V(-4.425-j*1.151,deck+.692,s*1.024),V(-4.425-j*1.151,deck+1.171,s*1.024),.022,trim,'metal')
   k.beam(V(-4.318,deck+1.174,s*1.021),V(-6.812,deck+1.174,s*1.021),.031,trim,'metal',10)
   k.box(-5.921,deck+.942,s*1.036,.994,.736,.116,white)
   k.pole(-5.916,deck+1.562,s*.677,.238,.89,blue,'steel',24)
   k.pole(-5.916,deck+2.008,s*.677,.244,.096,black,'steel',24)
   k.pole(-5.916,deck+1.788,s*.677,.241,.084,white,'paint',24)
  }
  k.rounded(-5.626,deck+.641,0,2.07,1.279,2.11,.061,white)
  k.box(-5.634,deck+1.264,0,2.167,.119,2.172,blue)
  k.rounded(-4.328,deck+.443,0,.101,.893,2.127,.029,white)
  for(let j=-10;j<=10;j++)k.box(-4.268,deck+.469,j*.083,.032,.634,.032,0x657075,'metal')
  k.beam(V(-4.335,deck+1.174,-1.042),V(-4.335,deck+1.174,1.042),.031,trim,'metal')
  k.pole(-5.386,deck+2.748,0,.031,3.243,trim,'metal',8)
  k.ball(-5.386,deck+4.396,0,.053,.064,.053,0xb99c59,'steel')
  const pennant=sign(k.b,'SanDiegoPennant',512,266,(c,w,h)=>{
    c.fillStyle='#152d48';c.fillRect(0,0,w,h)
    c.fillStyle='#faf3df';c.strokeStyle='#f1c587';c.lineWidth=6;c.strokeRect(12,10,w-24,h-20)
    c.font='700 58px Georgia,serif';c.textAlign='center';c.fillText('SAN DIEGO',256,129)
    c.font='600 31px Arial';c.fillText('F E R R Y',256,182)
  })
  pennant.side=T.DoubleSide
  const flag=new T.Mesh(new T.PlaneGeometry(1.28,.642,32,5),pennant)
  flag.position.set(-6.021,deck+3.803,0);k.object(flag)
  k.b.onFrame.push(t=>{
    if(!k.group.visible)return
    const v=flag.geometry.attributes.position
    for(let i=0;i<v.count;i++){
      const s=1-(i%33)/32
      v.setXYZ(i,.635-s*1.268,.317-.127*Math.floor(i/33)+s*.046*Math.sin(s*10-t*5.76),s*(.135*Math.sin(s*9.7-t*6.95)+.089*Math.sin(t*2.36-s*4.55)))
    }
    v.needsUpdate=true
  })
}

function dock(k:Builder){
 const {b}=k
 const x=-51.962,z=ferryZ
 const pier=sign(b,'ferryArch',1200,277,(c,w,h)=>{
   c.fillStyle='#14253c';c.fillRect(0,0,w,h)
   c.lineWidth=4;c.strokeStyle='#d5c09a';c.strokeRect(13,13,w-26,h-26)
   c.font='700 105px Georgia,serif';c.textAlign='center';c.fillStyle='#fff5e2';c.fillText('FLAGSHIP FERRY',600,123)
   c.font='bold 54px Arial';c.fillText('T O   C O R O N A D O',600,191)
   c.font='bold 34px Arial';c.fillText('↓   EXIT   ↓',178,239);c.fillText('↓   BOARDING   ↓',960,239)
 })
 const legend=sign(b,'ferryNotice',496,744,(c,w,h)=>{
   c.fillStyle='#13243e';c.fillRect(0,0,w,h)
   c.strokeStyle='#b8b4a8';c.lineWidth=4;c.strokeRect(12,12,w-24,h-24)
   c.fillStyle='#f7e9c8';c.font='bold 44px Georgia,serif';c.textAlign='center';c.fillText('FERRY',w/2,86)
   c.fillStyle='#ffffff';c.font='bold 63px Arial';c.fillText('CORONADO',w/2,154)
   c.fillStyle='#1e697c';c.fillRect(30,204,w-60,322)
   c.fillStyle='#d7cba7';c.beginPath();c.moveTo(30,204);c.lineTo(465,204);c.lineTo(465,284);c.lineTo(199,261);c.lineTo(117,332);c.lineTo(30,357);c.fill()
   c.beginPath();c.moveTo(30,444);c.lineTo(189,496);c.lineTo(432,412);c.lineTo(466,421);c.lineTo(466,526);c.lineTo(30,526);c.fill()
   c.fillStyle='#182f44';c.font='bold 27px Arial';c.fillText('SAN DIEGO',256,244);c.fillText('CORONADO',350,503)
   c.lineWidth=7;c.strokeStyle='#ffcc56';c.beginPath();c.moveTo(165,304);c.lineTo(294,453);c.stroke()
   for(const [x,y] of [[165,304],[294,453]]){c.beginPath();c.arc(x,y,11,0,PI*2);c.fillStyle='#fff';c.fill()}
   c.font='bold 32px Arial';c.fillText('FIFTH AVENUE LANDING',248,596)
   c.fillStyle='#f7df9e';c.font='bold 47px Arial';c.fillText('BOARD HERE',248,676)
 })
 k.box(x,quay+2.618,z,.142,.844,3.693,blue)
 k.panel(x+.073,quay+2.618,z,3.689,.841,pier,PI/2)
 for(const s of [-1,1]){
   k.pole(x,quay+1.253,z+s*1.777,.066,2.51,white,'steel',10)
   k.pole(x,quay+.157,z+s*1.777,.118,.38,trim,'metal',10)
   k.box(x-.032,quay+.023,z+s*1.747,.316,.084,.487,trim,'metal')
   // Inclined gangway and guardrails to the floating pier.
   const ramp=(f:number,h:number)=>{
     const x=d.inner+(d.end-d.inner)*f
     return V(x,pontoonHeight(x)+h,z+s*d.half)
   }
   k.girder(ramp(0,-.128),ramp(1,-.128),.233,.131,trim,'steel')
   for(const h of [.221,.513,.82,1.091])k.beam(ramp(0,h),ramp(1,h),.026,white,'steel')
   for(let j=0;j<=5;j++){
      k.beam(ramp(j/5,0),ramp(j/5,1.1),.041,white,'steel')
      if(j<5)k.beam(ramp(j/5,j%2),ramp((j+1)/5,1-j%2),.021,trim,'steel')
   }
   k.beam(ramp(0,-.057),ramp(1,-.057),.126,white,'steel')
 }
 const len=d.inner-d.end,rise=quay-d.level,a0=Math.atan2(rise,len),mid=(d.inner+d.end)*.5
 for(let j=0;j<58;j++){
   const h=d.inner-(j+.5)*len/58
   k.box(h,pontoonHeight(h)-.049,z,Math.hypot(len,rise)/58-.003,.095,2*d.half,j%2?0x9d8d79:0xa89782,'paint',0,0,a0)
 }
 k.box(mid,(quay+d.level)/2-.142,z,Math.hypot(len,rise),.155,2.91,trim,'steel',0,0,a0)
 b.markers.push({type:'ferry',x:-78.42,z:ferryZ-2.341,y:d.level+1.637,range:12.657,name:tr("Board the Coronado ferry","코로나도 페리 탑승"),hint:tr("Explore the deck · 3 min 16 sec round trip · Esc to return","갑판에서 둘러보기 · 왕복 3분 16초 · Esc로 돌아오기")})
 const a=.898,p=kiosk
 k.pole(p.x,quay+1.101,p.z,.062,2.242,trim,'metal')
 k.pole(p.x,quay+.134,p.z,.162,.263,blue,'steel')
 k.rounded(p.x,quay+1.565,p.z,.961,1.425,.136,.037,blue,'steel',a)
 k.panel(p.x+.07*Math.sin(a),quay+1.565,p.z+.07*Math.cos(a),.923,1.386,legend,a)
 b.markers.push({type:'ferry',...p,y:quay+1.513,range:5.972,name:tr("Board the Coronado ferry","코로나도 페리 탑승"),hint:tr("Explore the deck · 3 min 16 sec round trip · Esc to return","갑판에서 둘러보기 · 왕복 3분 16초 · Esc로 돌아오기")})
}

export function ferry(b:Building,harbour:Builder,island:Builder){
  dock(harbour)
  const k=b.section(p=>p.z< -31)
  b.scene.add(k.group)
  b.vessel=k.group
  hull(k);saloon(k);wheelhouse(k)
  const wash=wake(19.013,3.916,true)
  k.group.add(wash)
  k.finish()
  const signals=runningLights(b,[
    [1.974,deck+4.405,0,0xffebca,.087],
    [1.974,deck+2.636,-1.071,0xff3521,.089],[1.974,deck+2.636,1.071,0x32ff9d,.089],
    [1.974,deck+2.217,-1.393,0xffe6bf,.066],[1.974,deck+2.217,1.393,0xffe6bf,.066],
    [-4.268,deck+1.126,0,0xffe7ca,.067]
  ])
  k.group.add(signals)
  // A sister ship on the far pontoon shares the detailed hull and upper
  // deck. Only its transforms move, independently of the tour boat.
  const sister=b.section(p=>p.z< -217)
  sister.group.name='Coronado mooring'
  island.group.add(sister.group)
  for(const o of k.group.children)if(o!==wash)sister.group.add(o.clone())
  const berth=sister.group
  berth.scale.set(.814,.816,.839)
  berth.position.set(acrossX(397.486),seaLevel,acrossZ(-1081.92)+5.279)
  b.onFrame.push(t=>{
    if(!berth.visible)return
    berth.position.y=seaLevel+.049*Math.sin(.825*t)+.013*Math.sin(1.416*t)
    berth.rotation.set(.012*Math.sin(.986*t),.005*Math.sin(.526*t),.006*Math.sin(.93*t))
  })
  b.onFrame.push((t)=>{
    const p=b.passage?.pose??crossingAt(0,t)
    k.group.position.set(p.x,p.heave,p.z)
    k.group.rotation.set(p.roll,p.yaw,p.pitch,'YXZ')
    // Estimate the trailing arc through the previous four boat lengths.
    const u=wash.material.uniforms
    const prev=crossingAt(Math.max(0,p.time-6.49))
    const curve=(p.yaw-prev.yaw)/Math.max(17.1,p.d-prev.d)
    u.amount.value=Math.min(1.17,p.speed/7.14)
    u.bend.value=Math.max(-.198,Math.min(.198,curve*19.013))
    u.dusk.value=b.dusk
    u.night.value=b.night
    wash.rotation.set(-p.roll,0,-p.pitch,'ZXY')
    wash.visible=p.speed>.27
  })
}
