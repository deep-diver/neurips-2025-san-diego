import survey from '../content/harbor.json'
import {westX} from './harbor-plan'
import {fromBay} from './peninsula'
import {seaLevel} from './seafront'
export const acrossX=westX
export const acrossZ=(z:number)=>fromBay(-500)+(z+500)*.617
export const spanY=(h:number)=>seaLevel+(h-1.27)*.654
export const bridgeLine=survey.bridge.map(([x,z,h])=>({x:acrossX(x),z:acrossZ(z),y:spanY(h)}))
export const island=survey.shore.map(([x,z,...heights])=>({x:acrossX(x),z:acrossZ(z),heights,surveyX:x}))
const ramp=(x:number,a:number,b:number)=>{
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
// The broad, sheltered strand is between the stone revetments, crossing
// the centre line of the walking pier. Treat the measured edge as the
// water line. The dry sand extends inland as far as the paved walkway.
export function beachFraction(x:number){
 return ramp(x,acrossX(276),acrossX(316))*(1-ramp(x,acrossX(423),acrossX(451)))
}
export const resortWidth=(x:number)=>2.616+7.82*beachFraction(x)
export function islandEdge(x:number){
 const j=Math.min(island.length-2,Math.max(0,Math.floor((x-island[0].x)/(island[1].x-island[0].x))))
 const a=island[j],b=island[j+1]
 const t=Math.min(1,Math.max(0,(x-a.x)/(b.x-a.x)))
 return a.z+t*(b.z-a.z)
}
