import {upperX} from './grand'
import {fromBay,fromEast} from './peninsula'
import {embankment} from './seafront'

// Heights are orthometric metres in the survey. The towers use the same
// scale as the downtown buildings. Blend the two plan frames at the quay.
export const westX=(x:number)=>upperX+.604*(x-299.67)
export const westZ=(z:number)=>fromBay(-210.5)+(z+210.5)*.676
export const roofY=(h:number)=>embankment+(h-3.495)*.679
export function marinaX(x:number){
 const u=Math.min(1,Math.max(0,(Math.abs(x-327.85)-34)/279))
 return fromEast(x)+(westX(x)-fromEast(x))*u
}
export const sightlines:[number,number,number,number,number][]=[
 [622,-126,41,43,58],[715,-132,33,42,59],[-160,-130,19,65,77],
 [958,-152,19,48,102],[1076,-133,18,47,95],[317,-109,118,56,25],
 [90,-85,103,63,17],[490,-90,89,59,17],[184,143,27,34,84],
 [293,157,29,22,87],[334,143,27,38,81],[41,238,37,21,56],
 [524,121,19,34,63]
].map(([x,z,w,d,h])=>[westX(x),westZ(z),w,d,h])

// Fit the two pairs of glass arcs independently to the roof perimeter.
// The South Tower follows concentric arcs. The North Tower uses two
// intersecting cylinders of almost equal radius (a lens-shaped plan).
export function towerWall(north:boolean,front:boolean,u:number){
 if(!north){
   const angle=3.1655-1.4624*u,r=front?71.46:52.03
   return {x:664.49+r*Math.cos(angle),z:-162.13+r*Math.sin(angle)}
 }
 const angle=front?-1.79988-1.5685*u:-.2287+1.5715*u
 const radius=front?55.31:55.126
 return {x:(front?748.53:682.48)+radius*Math.cos(angle),z:(front?-112.19:-152.08)+radius*Math.sin(angle)}
}
