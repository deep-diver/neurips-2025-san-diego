import {tr} from '../language'
import * as T from 'three'
import {PI,V,type Builder,type Building} from './build'
import {random,TAU} from '../space'
import {booths,column,eastEdge,rear,expoDoors} from '../exhibitors'
import {downlights} from './lighting'
import {chatting,walkway} from './people'
import {exitSign,header,sign,txt} from './signs'
import profiles from '../../content/guests.json'
import {makeStand} from './booths'
import {mapArtwork} from './expo-art'
import {exhibitWalls} from './exhibit-walls'
import {blackCarpet} from './expo-light'
const mid=(79+eastEdge)*.5,d=-rear,w=eastEdge-79
const white=0xe5ded0,iron=0x25242a,steel=0x454750,black=0x14141a

function ground(k:Builder){
 k.panel(mid,0,rear/2,w,d,blackCarpet(),0,-PI/2)
}
function hall(k:Builder){
 const lamps:T.Vector3[]=[]
 ground(k)
 k.box(mid,5.283,rear,w,10.566,.302,0xbaad9a)
 k.box(eastEdge,5.282,rear*.5,.394,10.564,d,0xc3bcae)
 k.box(mid,10.874,rear*.5,w,.486,d,0x14151a,'dark')
 for(let i=0;i<33;i++){
   const x=80.96+i*3.867
   k.box(x,10.334,-d/2,.136,.597,d,iron,'steel')
   k.box(x,10.097,-d/2,.334,.085,d,0x1b1d21,'steel')
   k.box(x+1.89,10.431,-d/2,.068,.219,d,0x373538,'steel')
   for(let j=0;j<18;j++){
     const z=-2.11-j*4.768
     k.pole(x,9.728,z,.042,.731,0x333033,'metal',6)
     k.pole(x,9.399,z,.192,.236,iron,'metal',10,.122)
     k.pole(x,9.24,z,.164,.082,(j+i)%3?0xfff6df:0xffeac4,'hot',10)
     lamps.push(V(x,9.088,z))
   }
 }
 for(let j=0;j<17;j++){
   const z=-3.47-j*5.011
   k.beam(V(79,9.866,z),V(eastEdge,9.866,z),j%2?.076:.188,black,'metal',8)
   if(j%2===0){
    k.box(mid,10.016,z+.67,w,.183,.096,iron,'steel')
    k.box(mid,10.584,z+.67,w,.081,.094,iron,'steel')
    for(let i=0;i<77;i++){
     const offset=79+w*i/77
     k.beam(V(offset,10.056+i%2*.532,z+.67),V(offset+w/77,10.586-i%2*.532,z+.67),.034,0x272930,'steel',5)
    }
   }
 }
 for(const x of [column(17)+4.71,column(14),column(12)+4.71,column(10),column(8)+4.71,column(6)+4.54]){
   k.box(x,9.829,-d/2,1.023,1.687,d,white)
   k.box(x,8.978,-d/2,1.172,.104,d,0xe5e0d7)
   k.box(x,8.912,-d/2,.122,.032,d,0x292829,'dark')
   for(let i=0;i<10;i++)k.box(x+.639,9.221,-5-i*8.42,.296,.234,.41,0xe3d9ca,'metal')
 }
 for(const z of [-2.694,-22.854,-45.31,-68.472,-84.426]){
   k.box(mid,9.827,z,w,1.571,.898,0xf3eadd)
   k.box(mid,9.043,z,w,.11,1.123,0xdad5cc)
   k.box(mid,8.968,z,w,.026,.104,0x3b393b,'steel')
   for(const x of [column(14),column(10)]){
     if(z===-2.694||z===-84.426)continue
     k.box(x,3.902,z,1.375,7.81,1.375,0xc9b9a5)
     k.pole(x,7.994,z,1.078,2.528,0xf3ead7,'paint',4,3.717)
     k.pole(x,9.024,z,3.742,.139,0xb4a58e,'paint',4,3.971)
     k.box(x,.174,z,1.412,.333,1.412,0x71665e,'steel')
     k.block(x,z,1.416,1.417,9)
     k.shade(x,z,5.41,5.36,.682)
   }
 }
 k.group.userData.ceiling=lamps
 downlights(k,lamps)
 k.box(mid,6.79,rear+2.778,w,.564,5.527,0xc6bba6)
 k.box(mid,8.79,rear+5.437,w,3.55,.281,0xded8c9)
 for(let i=0;i<13;i++){
   const x=83.99+i*9.726
   k.box(x,2.469,rear+.284,6.841,4.944,.157,0x786f68,'steel')
   for(let j=0;j<27;j++)k.box(x,.153+j*.175,rear+.389,6.82,.023,.033,0x545251,'metal')
   k.box(x+4.65,1.271,rear+.231,1.966,2.528,.123,0x373d43)
   exitSign(k,x+4.65,2.781,rear+.308)
   k.box(x,6.484,rear+3.27,2.37,.105,.53,0xfff9e5,'hot')
 }
 exhibitWalls(k)
 for(const [i,x] of expoDoors.entries()){
   const label=['B2','B1','A'][i]
   const mat=sign(k.b,'lobbyExpo'+label,1152,256,(c,w,h)=>{
     c.fillStyle='#ece7dc';c.fillRect(0,0,w,h)
     c.fillStyle='#8b4f46';c.fillRect(w*.742,0,w*.258,h)
     txt(c,'LOBBY',436,141,146,552,'#443e3b','center')
     txt(c,label,998,131,153,740,'#f8f7ec','center',261)
   })
   k.panel(x,5.18,-.18,8.68,1.927,mat,PI)
   for(const side of [-1,1]){
    k.box(x+side*4.583,2.094,-.196,.295,4.25,.153,0x98574c)
    k.box(x+side*6.48,1.568,-.211,2.302,3.092,.189,0x343433,'dark')
    exitSign(k,x+side*6.48,3.819,-.407,PI)
   }
 }
}
function lectern(k:Builder,x:number,z:number,ry:number){
 const mat=mapArtwork(k.b)
 k.box(x,.424,z,1.344,.846,.745,0xf3efe9,'paint',ry)
 k.box(x,.98,z,1.748,.091,1.077,0xf3eee4,'paint',ry,.492)
 k.panel(x+.029*Math.sin(ry),1.037,z+.029*Math.cos(ry),1.629,.927,mat,ry,-PI/2+.492)
 k.block(x,z,1.85,1.113,1.41);k.shade(x,z,2.27,1.518,.635,ry,'rect')
 k.b.markers.push({x,z,y:1.01,range:4.52,type:'expo',name:tr("Find exhibitors","기업·부스 찾기"),hint:'Exhibitor Map  ·  Hall A · B'})
}
function services(k:Builder){
 const b=k.b
 lectern(k,117.63,-6.433,-.173)
 lectern(k,153.221,-6.554,.137)
 lectern(k,195.412,-6.915,.14)
 for(const [x,z] of [[137,-57.26],[196.375,-14.68]]){
    const m=header(b,'Refreshments','Exhibit Hall  •  A + B','',2)
    k.panel(x,3.336,z-3.184,4.146,.864,m)
    k.panel(x,3.336,z-3.237,4.146,.864,m,PI)
    for(const s of [-1,1])k.pole(x+1.903*s,6.567,z-3.21,.016,5.914,iron)
    k.box(x,.463,z-3.111,8.622,.918,1.12,white)
    k.box(x,.963,z-3.111,8.762,.112,1.22,black)
    k.block(x,z-3.111,8.77,1.291,1.21)
    for(let j=-3;j<4;j++){
     const xx=x+j*1.14
     k.pole(xx,1.418,z-3.15,.246,.799,0x86888b,'metal')
     k.pole(xx,1.863,z-3.15,.267,.092,black,'steel')
     k.box(xx,1.335,z-2.827,.109,.23,.131,iron)
     for(let l=0;l<3;l++)k.pole(xx+.41,1.186,z-3.44+l*.22,.071,.329,white,'paint',10,.082)
    }
    for(let i=-1;i<=1;i++){
     const px=x+i*3.316
     k.pole(px,.063,z+2,.291,.122,iron)
     k.pole(px,.544,z+2,.042,1,steel)
     k.pole(px,1.101,z+2,.662,.092,white,'paint',16)
     k.block(px,z+2,1.294,1.294,1.14)
     k.shade(px,z+2,2.238,2.238,.45)
     chatting(b,px,z+2,.436*i,4,1.104)
    }
 }
}
function attendance(b:Building){
 // Long sight lines between blocks, with short counterflows and small
 // conversations around islands. Every walking loop is collision checked.
 const r=random(20251202)
 const lanes=[16.5,15.5,14.289,13.714,12.5,11.5,10.277,9.72,8.5,7.5,6.5]
 for(const i of lanes){
   const x=column(i)
   const kiosk=i===6.5
   if(i===11.5||i===12.5){
     walkway(b,x,-7.39,x,-52.57,9,.093,.869)
     walkway(b,x,-62.33,x,-78.17,3,.107,.829)
   }else walkway(b,x,kiosk?-25.6:i===10.277?-8.62:i===13.714?-21.419:-7.39,x,-78.17,kiosk?7:i===13.714?10:13,.084,.878)
 }
 for(const z of [-2.844,-15.911,-31.449,-47.28,-61.655,-81.506]){
   if(z===-61.655)walkway(b,84.48,z,125.07,z,7,.088,.513)
   else if(z===-47.28)walkway(b,84.48,z,185.3,z,17,.069,.761)
   else walkway(b,84.48,z,z< -6?185.3:200,z,z===-81.506?12:z===-2.844?23:19,.087,z===-2.844?.654:.624)
 }
 for(const x of [column(14)+2.291,column(10)+.161]){
   walkway(b,x,x>145?-12.33:-18.775,x,12.5,6,.067,.809)
 }
 for(const e of booths){
   const island=e.kind==='island',big=island||e.kind==='peninsula'
   const n=island?4:big?2:1,rad=island?2.39:big?1.75:1.116
   if(big||r()>.198){
     for(let j=0;j<n;j++){
       const a=e.yaw+j*1.571,radius=rad+(r()-.5)*1.02
       const x=e.x+Math.sin(a)*radius,z=e.z+Math.cos(a)*radius
       chatting(b,x,z,a+r()*.647,big?3:2,big?.697:.532)
     }
   }
   if(island){
    for(let i=0;i<24;i++){
     const angle=r()*6.283,dist=1.448+r()*3.168
     const x=e.x+Math.sin(angle)*dist,z=e.z+Math.cos(angle)*dist
     if(b.map.free({x,z},.316))b.actor(x,z,PI+angle+r()*.652-.39,r()>.819?'idle':'stand')
    }
   }
 }
 for(const x of [column(14),column(10)]){
   for(let i=0;i<44;i++)chatting(b,x+r()*8.2-4.1,-9-r()*60,r()*4,3,.634)
 }
 for(let i=0;i<230;i++){
   const x=88+r()*94,z=-5.14-r()*25
   if(Math.hypot(x-116,z+4.53)>3.1&&b.map.free({x,z},.38))
    b.actor(x,z,TAU*r(),i%7?'stand':'idle')
 }
 // The taller directional signs give a clear view of the first open islands.
 for(const [x,z] of [[113.1,-9.01],[120.405,-10.44],[125.198,-5.92],[125.5,-14.55],[155.02,-7.831],[106.55,-53.31],[103.66,-55.216],[107.24,-61.068]]){
    chatting(b,x,z,x*.851,4,.813)
 }
 walkway(b,77.12,8.145,199.19,8.145,22,.27,.752)
 walkway(b,77.63,4.2,198.13,4.2,17,.151,.593)
 for(const x of [84,93,104,146,162,182])chatting(b,x,10.62,x*.34,4,.918)
}

// Spectators gather against the demonstration stations, leaving a passage
// through the centre of each cross aisle. Final clearance from other people,
// guest routes and each booth's viewing position is checked by PedestrianFlow.
function onlookers(b:Building){
 const r=random(32025123)
 const seed=(x:number,z:number,aimX:number,aimZ:number)=>{
    if(!b.map.free({x,z},.348))return
    const gesture=r()
    const action=gesture<.087?'talk':gesture<.169?'idle':'stand'
    const skin=Math.floor((action==='stand'?profiles.length:4)*r())
    b.actors.push({x,z,action,skin,yaw:Math.atan2(aimX-x,aimZ-z)+.58*(r()-.5),style:Math.floor(r()*36),size:.938+.103*r(),seed:r()*100})
 }
 for(const e of booths){
   const island=e.kind==='island',corner=e.kind==='peninsula'
   if(!island&&!corner)continue
   const key=[2,4,5,10,18,29,46,49,151,0,22].includes(e.i)
   const crowds=key?(island?51:27):island?23:8
   for(let j=0;j<crowds;j++){
      const side=j%2?1:-1,x=r()*5.782-2.891
      const z=side*((island?2.825:1.356)+(r()-.11)*(island?2.029:1.64))
      const toward=e.x+x*.315
      seed(e.x+x,e.z+z,toward,e.z+side*.246)
   }
   // At the far cross aisle there is no second bank of booths.
   if(e.z< -65)for(let i=0;i<13;i++){
      const shift=r()*5.732-2.866
      seed(e.x+shift,e.z-4.541-r()*1.593,e.x,e.z)
   }
 }
 for(const x of [97.8,103.2,112.6,121.059,131.769,142.513,151.3,164.1,166.329]){
   for(let j=0;j<12;j++){
      const a=r()*TAU
      const d=1.671*r()+.827
      seed(x+d*Math.sin(a),-5.98+d*Math.cos(a),x,-6.318)
   }
 }
}

export function buildExpo(b:Building){
 const k=b.section(p=>p.x>78.93||p.z> -1.5&&p.x>55)
 k.group.name='Exhibits'
 hall(k);services(k)
 for(const e of booths)makeStand(k,e)
 k.finish()
 attendance(b)
 onlookers(b)
}
