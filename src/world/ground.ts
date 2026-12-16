import {tr} from '../language'
import {atrium} from './atrium'
import {canopy,perimeter,runners} from './poster-hall'
import { Building, type Builder, PI } from './build'
import {header,conference,sign,txt,runningSign,kiosk,exitSign} from './signs'
import {concrete} from './lighting'
import {centerX, centerZ, rowCount, rowLengths, lobbyDoors, random} from '../space'
import {planter} from './coast'
import {chatting,walkway} from './people'
import {lifts} from './sails'
import {buildBoards} from './noticeboards'
import {eastEdge} from '../exhibitors'
import {buildExpo} from './expo'

const ivory=0xdcdad2,silver=0xa7a9b2
function partition(k:Builder,x1:number,x2:number){
 if(x2<=x1)return
 const mid=(x1+x2)/2,w=x2-x1
 k.box(mid,5,0,w,10,.34,ivory)
 k.block(mid,0,w,.36,10)
 k.box(mid,.165,0,w,.33,.39,0x73747a,'steel')
 for(let i=0;i<w-1;i+=3.45){
  k.box(x1+i,4.5,.172,.022,8.94,.025,0x999990,'metal')
 }
}
function lobby(b:Building){
 const k=b.section(p=>p.z> -16)
 atrium(k)
 for(let i=0;i<lobbyDoors.length;i++){
  const x=lobbyDoors[i],letter=['F','E','D','C','B2','B1','A'][i]
  const m=i>3?header(b,'Exhibits','Exhibit Hall A · B','↑',2):header(b,i===0?'Oral Sessions':'Poster Sessions',i===0?'Exhibit Hall F · G · H':'Exhibit Hall C · D · E','↑',i===0?0:1)
  k.panel(x,4.457,.18,7.233,1.507,m,0)
  const icon=sign(b,'door'+letter,384,384,(c,w,h)=>{
    c.fillStyle='#91264c';c.fillRect(0,0,w,h);txt(c,letter,w/2,194,letter.length>1?201:287,760,'#fff','center',342)
  })
  for(const s of [-1,1]){
   k.pole(x+s*6.86,1.873,.6,.157,3.716,silver,'metal')
   k.box(x+s*7.54,3.992,1.62,.132,1.44,1.44,0x423040,'metal')
   k.panel(x+s*7.54+.071,3.99,1.62,1.392,1.392,icon,PI/2)
   k.panel(x+s*7.54-.071,3.99,1.62,1.392,1.392,icon,-PI/2)
   k.panel(x+s*5.32,1.76,.19,1.16,2.708,conference(b,true,s===1?2:1))
  }
  if(i>0)planter(k,x+9.86,1.03,i+24,1.72,1.39)
  exitSign(k,x,3.438,-.19,PI)
  if(i===0)b.markers.push({x,z:1,y:2.45,type:'talk',range:9,to:'A',name:tr("Oral session A","구두 발표 A"),hint:tr("Choose a talk","발표 고르기")})
  else if(i>3)b.markers.push({x,z:1,y:2.45,type:'expo',range:8,name:tr("Exhibit hall","기업 전시홀"),hint:tr("Find a booth","부스 찾기")})
  else b.markers.push({x,z:1,y:2.45,type:'posters',range:8,name:tr("Poster sessions","포스터 세션"),hint:tr("Papers","논문 찾기")})
 }
 for(const x of [-86,15,60]){
   runningSign(k,x,4.578,10.12,5.2,header(b,'Oral Hall F · G · H','Ground Level','←'),10.45,0,4.8,header(b,'Oral Hall F · G · H','Ground Level','→'))
   planter(k,x+2,16.6,Math.abs(x),1.28,.952)
 }
 planter(k,-13,16.6,15,1.28,.952)
 kiosk(k,-6.39,2.556,.47,true)
 kiosk(k,-96,2.67,-.54,false)
 kiosk(k,42,1.2,.03,false)
 for(const x of [-39,33,84,129,179]){
  runningSign(k,x,4.374,7.78,5.14,header(b,x>100?'Posters  C · D · E':'Exhibits  A · B','Ground Level',x>100?'←':'→',1),8.76,PI/2,4.81,header(b,x>100?'Posters  C · D · E':'Exhibits  A · B','Ground Level',x>100?'→':'←',1))
 }
 k.finish()
 const walls=b.section()
 let start=-133
 for(const x of lobbyDoors){
  partition(walls,start,x-4.36);start=x+4.36
  walls.box(x,6.61,0,8.76,6.78,.35,ivory)
  for(let d of [-1,1]){
    walls.box(x+d*4.311,1.63,0,.138,3.26,.54,silver,'metal')
    walls.box(x+d*4.06,1.587,-.78,.108,3.17,1.508,0x424657,'steel',d*.196)
    walls.block(x+d*4.06,-.78,.28,1.55,3.18)
  }
 }
 partition(walls,start,eastEdge)
 walls.box(79,5.15,-43.1,.342,10.31,86.2,0xcac8c2)
 walls.block(79,-43.1,.35,86.2,10)
 walls.block(-27,-77.494,212,17.342,8)
 walls.finish()
 lifts(b)
 for(let x of [-107,-80,-58,-18,-8,10,38,65])chatting(b,x+5.7,4.5,x,3)
 walkway(b,-117,8.12,74,8.12,28,.28,.74)
 walkway(b,-115,4.237,71,4.237,25,.22,.63)
 walkway(b,0,-5.8,0,13.9,6,.4,1.53)
}
function exhibit(b:Building){
 const k=b.section(p=>p.x>=-79&&p.x<79.24||p.z> -1&&p.x<104&&p.x> -102)
 concrete(b,k,0,-34.5,158,69,'exhibit')
 runners(k);canopy(k);perimeter(k)
 for(const x of [-73,15,60])kiosk(k,x,-5.27,PI,true)
 k.finish()
 buildBoards(b)
}
function presenters(b:Building){
 const rand=random(20251203)
 // Each discussion occupies the two edges of the printed sheet. The
 // centre of each board and a continuous aisle stay free for a reader.
 for(let row=0;row<rowCount;row++){
  for(let j=0;j<rowLengths[row];j++){
   const x=centerX(row),z=centerZ(j)
   for(const s of [-1,1]){
    if(row===27&&s===-1)continue
    const edge=j===9||j===10||j===0||j===rowLengths[row]-1
    const turnout=rand()+(edge?.176:0)
    if(turnout<.07)continue
    const side=rand()>.5?-1:1
    const x1=x+s*(.487+rand()*.201),z1=z+side*(.839+rand()*.184)
    const x2=x+s*(1.089+rand()*.361),z2=z-side*(.773+rand()*.232)
    const explaining=turnout>.302
    const aim=(px:number,pz:number,tx:number,tz:number)=>Math.atan2(tx-px,tz-pz)+(rand()-.5)*.411
    const yaw=explaining?aim(x1,z1,x2,z2):aim(x1,z1,x,z)
    const moving=explaining&&rand()<.438
    b.actor(x1,z1,yaw,moving?'talk':rand()>.807?'idle':'stand')
    if(!explaining)continue
    const talker=rand()>.59
    b.actor(x2,z2,aim(x2,z2,talker?x1:x,talker?z1:z),!moving&&rand()>.808?'talk':'stand')
    if(turnout>.584){
       const x3=x1+s*(.739+rand()*.098),z3=z+side*(.802+rand()*.238)
       b.actor(x3,z3,aim(x3,z3,x+.23*s,z-side*.187),'stand')
    }
    if(turnout>.887){
       const x4=x+s*(.435+rand()*.129),z4=z-side*(.807+rand()*.249)
       b.actor(x4,z4,aim(x4,z4,x1,z1),'stand')
    }
   }
  }
 }
 for(let n=0;n<rowCount-1;n++){
   const x=(centerX(n)+centerX(n+1))/2
   // Turn in the spaces between poster centres. Readers stop in front
   // of panels, so a U-turn directly over a reading point traps a queue.
   for(const first of [0,10]){
     if(rand()<.913)walkway(b,x,centerZ(first+7)-1.612,x,centerZ(first)-1.004,3,.181,.561)
   }
 }
 walkway(b,-69,-35.34,72,-35.34,39,.281,1.417)
 walkway(b,-70,-2.56,69,-2.56,27,.08,.532)
 walkway(b,-73,-66.384,68,-66.384,16,.156,.626)
 for(let i=0;i<16;i++){
   const x=-69.8+i*9.1+(rand()-.5)*1.5
   if(Math.abs(x+20.53)<3)continue
   if(rand()>.239)chatting(b,x,-35.353+(rand()-.5)*.223,rand()*PI,rand()>.54?3:4,.755)
 }
 for(const x of [-33,-2,14.8,23,51,71])chatting(b,x,-63.964,rand()*6,4,.841)
 for(const x of [-65,-35,-13,14,37,69])chatting(b,x,-5.036,rand()*6,4,.845)
}
export function buildGround(b:Building){
 lobby(b);exhibit(b);presenters(b)
 buildExpo(b)
}
