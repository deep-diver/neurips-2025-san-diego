import {language,type Language} from '../language'
import {sessions,type Session} from '../program'
import {validDeck,type DeckVisit} from '../crossing'
import type {Position} from '../space'
import type {Reception} from '../reception'
import type {Venue} from '../venue'
import {isDaylight,type Daylight} from '../world/sky'

// UI labels, indexes and canvas textures are built at startup. Keep a
// one-use snapshot in this tab only while changing language. A later
// reload or a pasted location must always honor the original deep link.
const key='neurips-sd25.switch'
type Snapshot={
  language:Language
  hash:string
  time:number
  position:Position
  session:Session
  daylight:Daylight
  reception?:Reception
  deck?:DeckVisit
  talk?:number
}
export function rememberVisit(v:Venue,to:Language){
 const deck=v.passage,room=v.room
 const visit:Snapshot={
   language:to,time:Date.now(),hash:location.hash,
   position:v.position,session:v.session,daylight:v.daylight,reception:v.reception,
   talk:room?v.projectors.topics.get(room)?.id:undefined
 }
 if(deck){
   const {x,z,time,rate,watch,landmark,paused}=deck
   visit.deck={x,z,time,rate,watch,landmark,paused,yaw:v.c.rotation.y,pitch:v.c.rotation.x}
 }
 try{sessionStorage.setItem(key,JSON.stringify(visit))}catch{/* Private browsing may disable tab storage. */}
}
export function resumeVisit(v:Venue){
 try{
   const data=sessionStorage.getItem(key)
   if(!data)return false
   sessionStorage.removeItem(key)
   const s:Snapshot=JSON.parse(data)
   if(!s||s.language!==language||s.hash!==location.hash||!Number.isFinite(s.time)||Math.abs(s.time-Date.now())>120000)return false
   const p=s.position
   if(!sessions.includes(s.session)||!p||!isDaylight(s.daylight)||!v.levels.has(p.floor)
      ||![p.x,p.z,p.yaw,p.pitch].every(Number.isFinite)||Math.abs(p.pitch!)>1.58||Math.max(Math.abs(p.x),Math.abs(p.z))>1000)return false
   v.daylight=s.daylight
   v.changeSession(s.session)
   if(s.reception==='welcome'||s.reception==='farewell')void v.attend(s.reception,true,p)
   else if(!v.placeAt(p))return false
   const t=s.talk&&v.program.byTalk.get(s.talk)
   if(t&&t.session===s.session&&v.room===t.room)v.projectors.set(t)
   if(validDeck(s.deck)&&p.floor==='upper')void v.board(true,false,s.deck)
   return true
 }catch{return false}
}
