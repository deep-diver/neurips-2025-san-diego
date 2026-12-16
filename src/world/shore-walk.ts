import {tidalPath} from '../tidelands'
import {acrossX} from '../channel'
import {Lane} from './walking'

/** Wrap a two-way walking lane around the bends of the shore. Sample in
 * metres along the loop so speed and foot contact agree in both directions,
 * including the inside and outside of curves. */
export class ShoreWalk{
 readonly points:{x:number,z:number,d:number}[]=[]
 readonly length:number
 constructor(a:number,b:number){
   const start=acrossX(a),end=acrossX(b)
   const lane=new Lane({x:start,z:0,yaw:Math.PI/2,end:{x:end,z:0},action:'walk',skin:0,style:0,seed:1,radius:.437})
   const out={x:0,z:0,heading:0,curve:0,approach:0}
   const n=Math.ceil(2*lane.half/.091)
   let d=0
   for(let i=0;i<=n;i++){
     const p=lane.point(2*lane.half*i/n,out)
     // Round the corners between survey stations while staying on the
     // existing footpath. Keep both lanes clear of the waterfront lamps.
     const x=p.x,z=p.z+.31*(tidalPath(x-1.534)+tidalPath(x+1.534))+.38*tidalPath(x)
     const prev=this.points.at(-1)
     if(prev)d+=Math.hypot(x-prev.x,z-prev.z)
     this.points.push({x,z,d})
   }
   this.length=d
 }
 private sample(d:number){
   d=(d%this.length+this.length)%this.length
   let lo=0,hi=this.points.length-1
   while(hi-lo>1){
      const mid=(hi+lo)>>1
      if(this.points[mid].d>d)hi=mid
      else lo=mid
   }
   const p=this.points[lo],q=this.points[hi]
   const u=(d-p.d)/(q.d-p.d)
   return {x:p.x+u*(q.x-p.x),z:p.z+u*(q.z-p.z)}
 }
 pose(d:number,target:{x:number,z:number,yaw:number}){
   const p=this.sample(d),a=this.sample(d-.202),b=this.sample(d+.202)
   target.x=p.x;target.z=p.z
   target.yaw=Math.atan2(b.x-a.x,b.z-a.z)
 }
}
