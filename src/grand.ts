import type {Floor,Point,Position,WorldMap} from './space'

// The two floors have different horizontal origins. Both include the middle
// landing. At the join they are the very same view in two local frames.
export const cityOffsetX=43.925,cityOffsetZ=30
export const stairX=24.8,halfWidth=9.92
export const upperX=stairX-cityOffsetX
export const rise=.164,steps=16,flights=6,going=.297,rest=1.604
export const flightRun=steps*going,levelHeight=rise*steps*flights
export const topEdge=3.32,stairBase=topEdge+flightRun*flights+rest*(flights-1)
export const join=topEdge+3*flightRun+2.5*rest
export const cityLimit=75.4
export const upperLimit=cityOffsetZ+join+.682
export const frontCrossings=[-77,-9.2,61.7,144.51,190.75]
export const driveEdge=49.65,driveFar=68.69
export const pavement=3.756
export const rails=[-6.43,-3.16,0,3.16,6.43]
export const entryMin=-22.5,entryMax=-15.75
export const stairLink=0

export function cityCoords(f:Floor,p:Point){
  return f==='ground'?{x:p.x,z:p.z}:{x:p.x+cityOffsetX,z:p.z-cityOffsetZ}
}
export function cityHeight(z:number){
  let n=0
  for(let i=0;i<flights;i++)n+=Math.max(0,Math.min(flightRun,z-topEdge-i*(flightRun+rest)))
  return levelHeight-rise*n/going
}
export function onGrand(floor:Floor,p:Point){
  const z=floor==='upper'?p.z-cityOffsetZ:p.z
  if(z>(stairBase+.075)||z<(floor==='upper'?0:join-.71))return false
  return Math.abs(p.x-(floor==='upper'?upperX:stairX))<halfWidth
}
export function midPoint(floor:Floor):Position{
  const up=floor==='upper'
  return {floor,x:(up?upperX:stairX)-1.61,z:join+(up?cityOffsetZ:0),yaw:up?Math.PI:0,pitch:up?-.237:.042}
}
export function changeAtLanding(floor:Floor,p:Point){
  const direction=floor==='upper'?1:-1
  const z=floor==='upper'?p.z-cityOffsetZ:p.z
  if(direction*(z-join)<.069||!onGrand(floor,p))return
  return {floor:floor==='upper'?'ground' as const:'upper' as const,x:p.x+direction*cityOffsetX,z:p.z-direction*cityOffsetZ}
}
export function grandAccess(map:WorldMap){
 const up=map.floor==='upper'
 const x=up?upperX:stairX,z=up?cityOffsetZ:0
 const start=up?0:join-.701,end=up?join+.752:stairBase
 const wall=(a:number,b:number,depth:number,w=.21)=>map.add((a+b)*.5,depth,b-a,w,8)
 if(up){
   // An opening in the south glazing leads to the upper landing.
   wall(-71,entryMin,30);wall(entryMax,71,30)
   for(const s of [-1,1]){
     const edge=x+s*halfWidth
     const far=s*72
     map.add((edge+far)/2,30+end/2,Math.abs(far-edge),end,24)
   }
 }else{
   wall(x-halfWidth,x+halfWidth,start)
   wall(x-halfWidth,x+halfWidth,(18+start)/2,start-18+.12)
   for(const s of [-1,1])map.add(x+s*halfWidth,(18+end)/2,.38,end-18,6)
 }
 for(const dx of rails){
   // Free transverse landings at top and foot. The middle one is kept in
   // one coordinate frame by aligning the rails exactly on both sides.
   const a=up?topEdge-.267:start,b=up?end:stairBase+.282
   map.add(x+dx,z+(a+b)*.5,.112,b-a,1.067)
 }
}
