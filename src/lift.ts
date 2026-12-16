import {upperEdge,mezzanine,mezzEdge,crossings,quay} from './seafront'
import type {Position} from './space'

export const upperLiftX=-32.32
export const liftWidth=1.41
export const liftDuration=7.25

export function shaft(high:boolean){
 const depth=1.472
 const top=high?0:mezzanine,base=high?mezzanine:quay
 return {depth,x:high?upperLiftX:crossings[0],z:(high?upperEdge:mezzEdge)-depth+.126,base,top,high}
}
export type Shaft=ReturnType<typeof shaft>
export type LiftState={height:number;upper:number;lower:number;moving:boolean}
export type Ride={shaft:Shaft;descending:boolean;pose:(state:LiftState)=>void}

function ease(t:number,a:number,b:number){
 const f=Math.max(0,Math.min(1,(t-a)/(b-a)))
 return f*f*(3-2*f)
}

export function liftStop(l:Shaft,upper:boolean,exit:boolean):Position{
 const s=upper?1:-1
 return {floor:'upper',x:l.x,z:l.z+s*(l.depth+(exit?1.743:1.376)),
         yaw:upper===exit?Math.PI:0,pitch:-.052}
}

// Time in seconds. The landing doors are fully open for the threshold
// crossing, and the car remains at a landing until the doors have closed.
export function liftAt(l:Shaft,down:boolean,t:number){
 const board=ease(t,.39,1.994),leave=ease(t,5.602,7.106)
 const open=ease(t,0,.626)-ease(t,1.731,2.275)
 const exit=ease(t,5.215,5.8)-ease(t,6.697,liftDuration)
 const travel=ease(t,2.332,5.16)
 const height=l.base+(down?1-travel:travel)*(l.top-l.base)
 const state:LiftState={height,upper:down?open:exit,lower:down?exit:open,moving:travel>0&&travel<1}
 const offset=Math.sin(Math.PI*travel)
 const entry=liftStop(l,down,false),last=liftStop(l,!down,true)
 const z=entry.z+(l.z-entry.z)*board+(last.z-l.z)*leave
 return {state,x:l.x,z,y:height+1.656,yaw:entry.yaw+(down?-.637:1.32)*offset,pitch:-.052-offset*.104}
}
