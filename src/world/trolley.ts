import * as T from 'three'
import {V,C,PI,WHITE,type Building,type Builder} from './build'
import {railBeds,stations,trafficScene} from '../transit'
import {asphalt,paving} from './street'
import {groundShade} from './foliage'
import {sign,txt} from './signs'
import {random} from '../space'

const dark=0x1a1d20,red=0xc20e30,gray=0x7a7872,steel=0x959792,glass=0x1e323b
const center=37,span=760
const roofHeight=3.607
const railHeight=.041
function tracks(k:Builder){
 const iron=0x293431
 asphalt(k,center,-.061,81.55,span,11.952)
 for(const z of railBeds){
   for(const a of [-1,1]){
     k.box(center,.016,z+a*.7175,span,.112,.083,0x565d61,'steel')
     k.box(center,.064,z+a*.7175,span,.036,.103,0xb9b7b3,'metal')
     k.box(center,5.911,z+a*.015,span,.021,.024,0x363435,'metal')
   }
   for(let x=-232;x<300;x+=.665){
     k.box(x,-.062,z,.233,.135,2.47,0x67544a,'matte')
   }
 }
 for(let i=-12;i<16;i++){
   const x=i*21.213
   // Catenary messenger, dropper wires and insulated cantilever arms.
   k.pole(x,3.763,81.77,.127,7.526,iron,'metal',12,.093)
   k.box(x,6.143,81.77,.112,.162,7.021,iron,'steel')
   for(const z of railBeds){
     k.pole(x,5.999,z,.089,.205,0x825e42,'steel',8)
     k.beam(V(x,7.39,81.77),V(x,6.19,z),.031,iron,'metal',6)
     const p=(i:number)=>V(x+i*21.213,6.952-.494*Math.sin(PI*i),z)
     for(let j=0;j<6;j++){
       const s=p(j/6),t=p((j+1)/6)
       k.beam(s,t,.014,dark,'metal',5)
       k.beam(s,V(s.x,5.924,s.z),.008,gray,'metal',5)
     }
   }
 }
 // Low perimeter guard, low enough to see the vehicle windows from the sidewalk.
 for(let i=-106;i<=118;i++){
   const x=i*2.292
   if(stations.some(a=>Math.abs(x-a.x)<38))continue
   k.pole(x,.634,75.892,.046,1.277,iron,'steel',8)
   k.pole(x,1.337,75.892,.073,.133,iron,'metal',8)
   for(const h of [.157,1.193])k.box(x+1.147,h,75.892,2.304,.072,.075,iron,'steel')
   for(let j=0;j<10;j++)k.box(x+j*.228,.68,75.892,.019,1.09,.019,iron,'steel')
 }
 for(const {x,name} of stations){
   const banner=sign(k.b,'station'+name,1200,194,(c,w,h)=>{
     c.fillStyle='#164735';c.fillRect(0,0,w,h)
     c.fillStyle='#1d9769';c.fillRect(0,h-16,w,16)
     txt(c,name,600,85,108,700,'#fff','center',1093)
   })
   const tag=sign(k.b,'display-trolley',1280,220,(c,w,h)=>{
     c.fillStyle='#182225';c.fillRect(0,0,w,h)
     txt(c,'GREEN LINE   •   MTS',640,54,62,690,'#e69e4c','center',1028)
     txt(c,'SANTEE    /    12th & IMPERIAL',640,146,71,650,'#ffbd51','center',1174)
   })
   for(const s of [-1,1]){
     const z=s===-1?76.488:87.136
     k.box(x,.019,z,72.043,.266,2.632,0xc7baa7)
     k.box(x,.16,z-s*.902,72,.022,.641,0xdfac36)
     for(const dx of [-25,-7,11,29]){
       const xx=x+dx
       k.box(xx,.173,z,8.17,.019,.921,0xb4ab9e)
       k.box(xx,3.108,z,8.84,.122,2.161,0x949591,'steel')
       for(const ds of [-1,1]){
         k.pole(xx+ds*3.826,1.697,z+s*.741,.114,3.238,0xabb3b6,'metal')
         k.girder(V(xx+ds*3.826,2.107,z+s*.741),V(xx+ds*3.826,3.138,z-s*.942),.072,.117,steel,'steel')
       }
       k.patch(1,16,(u,v)=>V(xx+(u-.5)*9.046,3.022+.503*Math.sin(v*PI),z+(v-.5)*2.613),
          (u,v)=>C(0xabbdc7).multiplyScalar(.647+.599*Math.sin(v*PI)),'fabric')
       for(let j=-4;j<=4;j++){
         for(let i=0;i<8;i++)k.beam(V(xx+j,3.066+.496*Math.sin(i*PI/8),z+(i/8-.5)*2.613),
           V(xx+j,3.066+.496*Math.sin((i+1)*PI/8),z+((i+1)/8-.5)*2.613),.028,steel,'metal',6)
       }
       k.box(xx,2.685,z,4.861,.81,.167,dark,'metal')
       for(const q of [-1,1])k.panel(xx,2.679,z+q*.087,4.821,.773,banner,q>0?0:PI)
       k.box(xx+4.921,2.863,z,1.874,.391,.163,dark,'metal')
       k.panel(xx+4.921,2.862,z-.092,1.81,.357,tag,PI)
       k.box(xx-1,.654,z+s*.59,3.916,.143,.524,steel,'steel')
       for(const ds of [-1,1])k.box(xx-1+ds*1.581,.387,z+s*.59,.137,.51,.498,dark,'metal')
       k.box(xx+2.819,.994,z+s*.436,.971,1.684,.376,0x86888a,'steel')
       k.box(xx+2.819,1.445,z+s*.236,.791,.538,.086,dark,'paint')
     }
   }
 }
}
function cab(k:Builder,x:number,dir:number,id:number){
 const layout=[[.0,1.271,3.546],[.492,1.264,3.55],[1.098,1.237,3.495],[1.42,1.153,3.436],[1.624,.898,3.261],[1.693,.61,3.21]]
 const p=(u:number,v:number)=>{
   const [dx,r,h]=layout[Math.round(u*5)]
   const [w,a]=[[-1,.13],[-1,.56],[-.932,.91],[-.826,.966],[-.657,1],[.657,1],[.826,.966],[.932,.91],[1,.56],[1,.13]][Math.round(v*9)]
   return V(x+dir*dx,a*h,w*r)
 }
 k.patch(5,9,p,(u,v)=>C(v>.313&&v<.687?dark:red).multiplyScalar(.7+.42*Math.cos(v*2*PI)),'fabric')
 const nose=x+dir*1.447
 k.rounded(nose,.921,0,.789,.884,2.253,.143,red,'steel')
 k.box(nose+dir*.248,.367,0,.359,.381,2.159,dark,'matte')
 k.box(nose+dir*.532,.439,0,.481,.296,.376,0x403d3c,'metal')
 k.box(nose+dir*.37,2.172,0,.127,1.657,2.033,glass,'metal',0,0,dir*.142)
 k.box(nose+dir*.242,2.938,0,.142,.347,1.863,dark,'steel',0,0,dir*.147)
 k.box(nose+dir*.084,3.152,0,.127,.356,1.778,dark,'steel')
 for(const s of [-1,1]){
   k.box(nose+dir*.374,1.034,s*.751,.094,.282,.412,dark,'metal')
   k.box(nose+dir*.421,1.034,s*.735,.04,.144,.208,dir>0?0xfff3d5:0xc23f37,'hot')
   k.box(nose+dir*.06,2.137,s*1.095,.308,1.753,.154,red,'steel',0,0,dir*.131)
   k.beam(V(nose+dir*.477,1.414,s*.743),V(nose+dir*.387,1.969,s*.28),.021,dark,'metal',5)
   k.box(x+.428*dir,2.239,s*1.234,.87,1.424,.075,glass,'metal')
 }
 const number=sign(k.b,'car-number'+id,256,112,(c,w,h)=>{
  c.fillStyle='#1d2124';c.fillRect(0,0,w,h)
  txt(c,String(id),128,55,88,670,'#fff','center',247)
 })
 k.panel(nose+dir*.164,3.21,0,.561,.204,number,dir*PI/2)
}
function body(k:Builder,x:number,id:number){
 k.rounded(x,1.974,0,19.371,3.194,2.588,.276,red,'steel')
 k.box(x,.319,0,18.885,.553,2.221,0x262425,'matte')
 k.box(x,3.584,0,18.499,.143,2.106,0x595a58,'metal')
 k.box(x-.935,3.836,0,7.082,.394,1.808,gray,'metal')
 for(const s of [-1,1]){
   const z=s*1.282
   k.box(x,.651,z,19.373,.441,.056,red,'steel')
   k.box(x,3.34,z,19.148,.102,.049,0x871529,'steel')
   for(const section of [-1,1]){
     for(let j=0;j<5;j++){
       const a=x+section*(1.979+j*1.484)
       k.box(a,2.043,z,1.484,1.42,.083,0x141d23,'metal')
       k.box(a,2.057,z+s*.039,1.368,1.319,.046,0x203744,'metal')
       k.box(a,2.447,z+s*.074,1.417,.039,.037,0x1b2428,'steel')
     }
     for(const dx of [2.722,8.236]){
       const a=x+section*dx
       k.box(a,1.599,z+s*.081,1.467,2.493,.049,dark,'steel')
     }
     for(const dx of [6.687,8.395]){
       const a=x+section*dx
       k.beam(V(a,.462,z*.72),V(a,.462,z*.908),.381,dark,'matte',12)
     }
   }
   for(let j=-5;j<=5;j++){
     k.box(x+j*.162,2.041,z+s*.013,.147,3.132,.181,0x4f4849,'steel')
     k.box(x+j*.162,2.031,z+s*.111,.064,3.117,.054,0x2a2829,'matte')
   }
   const mts=sign(k.b,'rail-badge',576,150,(c,w,h)=>{
     c.fillStyle='#b70c27';c.fillRect(0,0,w,h)
     txt(c,'MTS',w/2,h/2,112,840,'white','center',315)
   },.771)
   k.panel(x-5.436,.937,s*1.326,1.663,.434,mts,s>0?0:PI)
   k.panel(x+5.436,.982,s*1.326,1.663,.434,mts,s>0?0:PI)
 }
 for(const d of [-1,1])cab(k,x+d*9.573,d,id)
 const wire=V(x+2.341,5.888,0),elbow=V(x+4.094,5.191,0)
 for(let s of [-1,1]){
    const lift=V(0,0,s*.326)
    k.beam(V(x+2.6,3.818,s*.524),elbow.clone().add(lift),.061,dark,'metal')
    k.beam(elbow.clone().add(lift),wire.clone().add(lift),.047,dark,'metal')
 }
 k.beam(wire.clone().add(V(0,0,-.914)),wire.clone().add(V(0,0,.914)),.041,dark,'steel')
 groundShade(k,x,.177,0,27.729,4.844)
}
function carDoor(k:Builder,x:number,s:number,dir:number){
 const z=1.379*s
 k.box(x,1.587,z,.661,2.463,.076,red,'steel')
 k.box(x,1.973,z+s*.043,.53,1.494,.018,glass,'metal')
 k.box(x+dir*.303,1.59,z+s*.043,.033,2.346,.025,0x1b2327,'steel')
 k.box(x-dir*.267,1.011,z+s*.053,.083,.11,.028,0xcabfaf,'metal')
}
export function trolley(b:Building){
 const rail=b.section(p=>p.z> -21)
 tracks(rail);rail.finish()
 const trains=[0,1].map(i=>{
   const k=b.section()
   rail.group.add(k.group)
   const doors=[-1,1].map(d=>{
     const leaf=b.section()
     k.group.add(leaf.group)
     for(let j=0;j<3;j++)for(const s of [-1,1])for(const dx of [-8.236,-2.722,2.722,8.236]){
        carDoor(leaf,(j-1)*23.747+dx+d*.343,s,d)
     }
     leaf.finish()
     return leaf.group
   })
   for(let j=0;j<3;j++)body(k,(j-1)*23.747,4051+i*4+j)
   k.finish()
   return {root:k.group,doors}
 })
 let start:number|undefined
 b.onFrame.push((t,cam)=>{
    const active=cam.position.z> -3
    if(active)start??=t
    const a=trafficScene(t-(start??t))
    for(let i=0;i<trains.length;i++){
      const {x,z,direction,doors}=a[i],v=trains[i]
      v.root.position.set(x,railHeight,z)
      v.root.rotation.y=direction>0?0:PI
      for(let d=0;d<2;d++)v.doors[d].position.x=(d===0?-1:1)*doors*.568
      v.root.visible=Math.abs(cam.position.x-x)<275
    }
 })
}
