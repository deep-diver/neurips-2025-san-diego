import survey from '../content/tidelands.json'
import {acrossX as X,acrossZ as Z,islandEdge} from './channel'
import {seaLevel} from './seafront'

export const islandGround=seaLevel+1.73
export const eastShore=(x:number)=>x>=X(-863)&&x<X(103)

export function beachCove(x:number){
 const t=(a:number,b:number)=>Math.min(1,Math.max(0,(x-X(a))/(X(b)-X(a))))
 const mix=(a:number,b:number)=>{const q=t(a,b);return q*q*(3-2*q)}
 return mix(-853,-806)*mix(-643,-677)
}

export const tidalWidth=(x:number)=>2.635+8.594*beachCove(x)

// Centre of the public trail in the same frame as the paving strip.
export const trailStart=X(-863),trailEnd=X(103)
export const pathBend=(t:number)=>.259*Math.sin(43*t)
export const tidalPath=(x:number)=>islandEdge(x)-tidalWidth(x)-1.686+pathBend((x-trailStart)/(trailEnd-trailStart))

export const hotelWings=survey.wings.map(([a,b,c,d,depth,levels,top],index)=>{
 const spanX=X(c)-X(a),spanZ=Z(d)-Z(b)
 return {x:(X(c)+X(a))/2,z:(Z(d)+Z(b))/2,angle:-Math.atan2(spanZ,spanX),
  length:Math.hypot(spanX,spanZ),height:(top-3.48)*.654,depth:depth*.609,levels,index,resort:index<12}
})
export const tidalGroves=survey.trees.map(([x,z,h,d],index)=>({
 x:X(x),z:Z(z),height:.654*h,width:.606*d,palm:h/d>1.93&&h>6.27,index
}))
export const moorings=survey.moorings.map(([x,z,length,angle,mast],id)=>{
 const yacht=mast>7.3||id%7!==4
 return {x:X(x),z:Z(z),angle:-angle+(id%7>2?Math.PI:0),
         length:Math.max(3.8,Math.min(10.5,.613*length)),model:yacht?(id%4<2?2:3):0,id}
})
// Floats at the end of the public-side hotel pier are set at the mean
// water line. The gangway falls from the fixed landing to the outer walk.
export const hotelPier=[[-236.7,-1183.9],[-241.3,-1168.1],[-250.1,-1128.3],[-246.7,-1102.3]]
  .map(([x,z],i)=>({x:X(x),z:Z(z),y:seaLevel+[1.812,1.768,.785,.776][i]}))
