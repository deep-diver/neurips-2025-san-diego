import {TAU,clamp} from './space'

// Continuous racetrack corridors across the channel. The turnarounds
// are nested so boats on different circuits never run into one another.
const tracks=[
 {west:728,east:-706,near:-334.411,far:-531.229},
 {west:583,east:-601,near:-364.264,far:-492.312},
 {west:463,east:-447,near:-398.12,far:-451.817}
]
export type Craft={lane:number;model:number;length:number;velocity:number;start:number;reverse:boolean}
export const shipping:Craft[]=[]
for(const [lane,model,length,v,x] of [
 [0,6,14.1,2.75,49.42],[0,8,12.4,2.75,-386],[0,5,9.3,-2.75,264],
 [0,0,10.94,-2.75,-282],[0,3,13.611,2.75,626],
 [1,8,11.8,-2.27,27.66],[1,6,17.1,2.27,136.27],[1,0,9.856,-2.27,-397.24],
 [1,5,8.7,2.27,-337.19],[1,2,15.58,-2.27,518.32],
 [2,7,21.2,4.36,-52.81],[2,5,8.03,-4.36,-54.89],[2,0,11.48,4.36,-482.226],
 [2,1,9.2,4.36,361.7],[2,1,10.4,-4.36,382]
])shipping.push({lane,model,length,velocity:Math.abs(v),start:x,reverse:v<0})

export function shipPosition(o:Craft,t:number){
 const p=tracks[o.lane]
 const mid=(p.far+p.near)*.5,r=p.near-mid,D=p.west-p.east
 const arc=r*Math.PI,loop=2*(D+arc)
 const origin=o.reverse?D+arc+(p.west-o.start):o.start-p.east
 const q=(origin+t*o.velocity+loop)%loop
 let x=0,z=0,yaw=0
 if(q<D){
   x=p.east+q;z=p.near
 }else if(q<D+arc){
   yaw=(q-D)/r
   x=p.west+Math.sin(yaw)*r;z=mid+Math.cos(yaw)*r
 }else if(q<2*D+arc){
   x=p.west-(q-D-arc);z=p.far;yaw=Math.PI
 }else{
   yaw=Math.PI+(q-2*D-arc)/r
   x=p.east+Math.sin(yaw)*r;z=mid+Math.cos(yaw)*r
 }
 const offset=clamp(Math.min(x-p.east,p.west-x)/115,0,1)
 const blend=offset*offset*(3-2*offset),a=.017*x+o.lane*TAU*.3
 return {x,z:z+4.135*Math.cos(a)*blend,yaw:yaw+Math.atan(.070295*Math.sin(a))*blend}
}
