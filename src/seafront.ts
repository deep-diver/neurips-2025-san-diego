import {innerLimit,shoreLip,pierCenter,grassRise,stairInner,stairOuter,stepX,landingX,shellZ} from './peninsula'
import type {Floor,Point} from './space'
import {cityHeight,cityOffsetZ,levelHeight,onGrand} from './grand'

/** Heights relative to the Pavilion Terrace. Three routes down to the
 * mezzanine and two pairs of flights over the striped ground-level plaza.
 * The same radial coordinates drive the amphitheatre mesh and eye height. */
export const seaLevel=-13.38
export const embankment=seaLevel+2.17
export const quay=embankment+.127
export const mezzanine=-5.264
export const upperEdge=-43.74,mezzEdge=-60.88,frontEdge=-66.73
export const lookout={x:-20.34,z:-39.81,r:8.47}
export const lookWidth=Math.sqrt(lookout.r**2-(upperEdge-lookout.z)**2)
export const amphitheatre={x:20.43,z:-61.451,r:23.528,half:8.347}
export const sideAccess=[-45.15,58.81],sideWidth=8.676,sideStart=-39.855
export const tread=.308,flat=1.372,topSteps=16,bottomSteps=18
export const topRun=tread*topSteps,topLength=topRun*2+flat
export const run=tread*bottomSteps,stairLength=run*2+flat
export const landing=3.534,exitWidth=5.327
export const crossings=[-19.25,33.704]
export const lowerStairs=crossings.flatMap(c=>[-1,1].map(s=>({
  start:c+s*(exitWidth+stairLength),end:c+s*exitWidth,sign:-s
})))
export const driveNear=-71.03,driveOuter=-80.06,streetZ=-75.5,esplanade=-86.71
export const parkside=innerLimit,parkEdge=shoreLip
// Pier Fishing in California lists a 95 ft span from shore and 300 ft
// across the head. The walkway width is estimated from port photographs.
export const pierX=pierCenter,pierHalf=150*.3048
export const pierEdge=parkEdge-95*.3048,pierInner=pierEdge+5.76,pierStem=2.268
// Point of entry on Marina Park Way, on the short pier directly north
// of the former rowing club building (roughly station 270.75 on the grid).
export const westPath=-12.341,eastPath=-49.659
export const ferryZ=-131.407
export const pontoon={
  inner:eastPath-1.572,level:seaLevel+.811,end:-61.36,half:1.356,
  left:-87.053,right:-70.183,near:ferryZ+2.208,far:ferryZ-1.596
}
export function pontoonHeight(x:number){
 const r=Math.max(0,Math.min(1,(x-pontoon.inner)/(pontoon.end-pontoon.inner)))
 return quay+(pontoon.level-quay)*r
}
export const pierBoard={floor:'upper' as const,x:-71.032,z:ferryZ+.809,yaw:1.049,pitch:.074}
export const gangway={x:-49.347,z:ferryZ+5.336,yaw:.693,pitch:-.047,floor:'upper' as const}

const clampRun=(x:number,l:number)=>Math.max(0,Math.min(l,x))
function descent(x:number,l:number){
 return (clampRun(x,l)+clampRun(x-l-flat,l))/(2*l)
}
export function dropAt(x:number){return mezzanine+(quay-mezzanine)*descent(x,run)}
export function topDrop(x:number){return mezzanine*descent(x,topRun)}
export function amphZ(x:number,progress:number){
 const a=amphitheatre
 return a.z+Math.sqrt(Math.max(0,(a.r-progress)**2-(x-a.x)**2))
}
export function lipAt(x:number){
 const dx=x-lookout.x
 return Math.abs(dx)<lookWidth?lookout.z-Math.sqrt(lookout.r**2-dx*dx):upperEdge
}
/** Progress from a top step. Negative before entering a flight. */
export function upperFlight({x,z}:Point){
 const a=amphitheatre
 if(Math.abs(x-a.x)<a.half)return a.r-Math.hypot(x-a.x,z-a.z)
 if(Math.abs(x-sideAccess[0])<sideWidth*.5||Math.abs(x-sideAccess[1])<sideWidth*.5)return sideStart-z
}
export function lowerFlight(x:number){
 const distance=Math.min(Math.abs(x-crossings[0]),Math.abs(x-crossings[1]))
 return stairLength+exitWidth-distance
}
export function onStairs(p:Point){
 if(p.z<parkside){
   const d=Math.abs(p.z-shellZ)
   return d>=stairInner&&d<=stairOuter&&p.x>stepX&&p.x<landingX
 }
 if(p.z> -37.8||p.z<frontEdge)return false
 if(p.z<mezzEdge){
   const d=lowerFlight(p.x)
   return d>0&&d<stairLength
 }
 const u=upperFlight(p)
 return u!==undefined&&u>0&&u<topLength
}
export function heightAt(floor:Floor,p:Point){
 if(p.z>18&&onGrand(floor,p)){
   return floor==='upper'?cityHeight(p.z-cityOffsetZ)-levelHeight:cityHeight(p.z)
 }
 if(floor!=='upper'||p.z> -37.8)return 0
 if(p.z>=mezzEdge){
   const f=upperFlight(p)
   if(f!==undefined)return topDrop(f)
   return p.z>=lipAt(p.x)?0:mezzanine
 }
 if(p.z>=frontEdge)return dropAt(lowerFlight(p.x))
 if(p.x<pontoon.inner&&p.z>pontoon.far-.16&&p.z<pontoon.near+.16)return pontoonHeight(p.x)
 if(p.z<=parkside)return quay-.037*Math.min(1,(parkside-p.z)*.22)+grassRise(p.x,p.z)
 return quay
}
export function waterfront(p:Point){
 return p.z<frontEdge||heightAt('upper',p)<-.001&&p.z< -37.8
}
export function baysideZone(p:Point){
 if(p.z<frontEdge||p.z<mezzEdge&&lowerFlight(p.x)>0)return 'promenade'
 return waterfront(p)?'mezzanine':'terrace'
}
