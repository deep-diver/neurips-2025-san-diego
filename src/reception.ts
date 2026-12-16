import {tr} from './language'
import type {Position} from './space'

export type Reception='welcome'|'farewell'
export const receptions:Record<Reception,{name:string;short:string;day:string;hours:string;place:Position}>={
   welcome:{name:tr("Opening reception","환영 리셉션"),short:tr("Opening","환영"),day:tr("Tue, Dec 2","12월 2일 (화)"),hours:'18:00 – 20:00',
     place:{floor:'upper',x:-1.142,z:20.792,yaw:-.379,pitch:.044}},
   farewell:{name:tr("Closing reception","폐막 리셉션"),short:tr("Closing","폐막"),day:tr("Fri, Dec 5","12월 5일 (금)"),hours:'20:00 – 21:30',
     place:{floor:'upper',x:.831,z:-23.357,yaw:2.673,pitch:.058}}
}
export const serviceLine:Position={floor:'upper',x:-9.623,z:-35.72,yaw:1.869,pitch:-.142}

export const serviceTents=[-17.693,17.693].map(x=>({x,z:-34.681,width:12.911,depth:3.886}))

// A common seating plan for the renderer, minimap and spatial sound field.
export const aisles=Array.from({length:9},(_,row)=>{
 const z=(row-4)*5.69
 return [-1,1].map(s=>{
   const seats=Array.from({length:4},(_,j)=>{
     const x=s*(5.115+5.412*j)
     const occupied=!((j===3||j===2)&&row===4||j===3&&(row===0||row===8))
     return {x,z,occupied}
   })
   return {s,z,row,seats}
 })
}).flat()
export const tables=aisles.flatMap(a=>a.seats.filter(t=>t.occupied))
