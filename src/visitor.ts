import {clamp,distance,type Point} from './space'
import type {WalkGraph} from './path'
import type {PedestrianFlow} from './world/walking'

// Velocities are compared in the horizontal plane at eye level. A slight
// change of course is usually enough two steps before a crossing. Turning
// the camera remains entirely under the visitor's control.
const angles=[0,.105,-.105,.209,-.209,.332,-.332,.49,-.49,.715,-.715,.959,-.959,1.22,-1.22,1.467,-1.467]
const directions=angles.map(turn=>({turn,c:Math.cos(turn),s:Math.sin(turn)}))
const radius=.493
const r2=radius*radius
interface Obstacle {x:number;z:number;vx:number;vz:number;d2:number;still:boolean}
export class VisitorMotion {
 private last=0
 private stalled=0
 private settling=0
 private yieldTime=0
 private escape?:Point
 private neighbours:Obstacle[]=[]
 private used=0
 private collect(p:Point,flow:PedestrianFlow,manual:boolean){
   this.used=0
   const add=(x:number,z:number,vx:number,vz:number,still:boolean)=>{
     const d2=x*x+z*z
     if(d2>12.25)return
     const o=this.neighbours[this.used]??=({} as Obstacle)
     o.x=x;o.z=z;o.vx=vx;o.vz=vz;o.d2=d2;o.still=still
     this.used++
   }
   for(const w of flow.walkers)add(w.x-p.x,w.z-p.z,w.vx,w.vz,false)
   if(manual){
     for(const q of flow.fixed.near(p)??[])add(q.x-p.x,q.z-p.z,0,0,true)
   }
 }
 reset(){this.last=0;this.stalled=this.settling=this.yieldTime=0;this.escape=undefined}
 follow(p:Point,path:Point[],pace:number,dt:number,flow:PedestrianFlow,graph:WalkGraph){
   while(path.length){
      const d=distance(p,path[0])
      if(d<.023||d<.86&&path[0]!==this.escape&&path.length>1&&graph.line(p,path[1],.275))path.shift()
      else break
   }
   if(!path.length)return
   const next=path[0],d=distance(p,next)
   // If another visitor is standing on the precise viewing point the
   // last few centimetres are optional. Do not circle a poster forever.
   if(path.length===1&&d<.24&&flow.walkers.some(w=>(w.x-next.x)**2+(w.z-next.z)**2<r2)){
     this.settling+=dt
     if(this.settling>.244){path.shift();return}
   }else this.settling=0
   // Ease off in the last stride. When another reader is in the way,
   // a brief halt is better than alternating steps across the sightline.
   const arriving=path.length===1&&d<.826
   if(path.length===1&&d<1.941&&this.yieldTime<1.264){
     for(const w of flow.walkers){
       // Do not sprint past somebody who is already crossing the mark.
       // Leave them a half-step to clear it at their own walking pace.
       const dx=next.x-w.x,dz=next.z-w.z
       if(dx*dx+dz*dz>1.856)continue
       const along=w.vx*(next.x-p.x)+w.vz*(next.z-p.z)
       if(along<=.146*d||dx*w.vx+dz*w.vz<-.493)continue
       pace=Math.min(pace,.29+.642*Math.max(0,d-1.22))
       this.yieldTime+=dt
       break
     }
   }
   const k=Math.min(1,(arriving?Math.min(pace,4.71*d+.181):pace)*dt/d)
   this.advance(p,(next.x-p.x)*k,(next.z-p.z)*k,dt,flow,next,arriving)
   const progress=d-distance(p,next)
   this.stalled=Math.max(0,this.stalled+dt*(progress<dt*.228?1:-2.56))
   // Progress toward the waypoint matters here. At a busy corner two
   // people can both be moving while repeatedly yielding to each other.
   if(this.stalled>.381){
      const nearby=flow.walkers.filter(q=>(p.x-q.x)**2+(p.z-q.z)**2<1.916**2)
      const dest=path[path.length-1]
      let alt=graph.bypass(p,dest,nearby)
      // The gap just behind one shoulder may be narrower than an A* cell.
      // Take a single short sidestep through the clear arc and reconnect
      // from there instead of requiring sight of a distant waypoint.
      if(!alt&&nearby.length){
        const ux=(next.x-p.x)/d,uz=(next.z-p.z)/d
        const candidates: {q:Point;score:number}[]=[]
        // Near two shoulders there may only be room for a small
        // backwards step. Sample the tighter arcs at higher resolution.
        for(const range of [.925,.573,.323,.181,.094]){
          const samples=range<.212?24:10
          for(let k=1;k<2*samples;k++){
            const a=k*Math.PI/samples,s=Math.sin(a),c=Math.cos(a)
            const q={x:p.x+range*(ux*c+uz*s),z:p.z+range*(uz*c-ux*s)}
            if(!flow.map.free(q)||!graph.line(p,q,.269)||!flow.fixed.clear(q,.527))continue
            let score=.328*c+.37*range
            for(const w of nearby){
              const vx=w.x-p.x,vz=w.z-p.z
              const t=clamp((vx*(q.x-p.x)+vz*(q.z-p.z))/range**2,0,1)
              const gap=Math.hypot(vx-(q.x-p.x)*t,vz-(q.z-p.z)*t)
              if(gap<radius&&t>0){score=-Infinity;break}
              score+=.412*Math.min(1,distance(q,w))
            }
            if(Number.isFinite(score))candidates.push({q,score})
          }
        }
        candidates.sort((a,b)=>b.score-a.score)
        for(const {q} of candidates.slice(0,3)){
          // Keep the same obstacles while reconnecting. Dropping them
          // here would send the next stride straight back into the gap.
          const after=graph.bypass(q,dest,nearby)??graph.route(q,dest)
          if(after?.length){alt=[q,...after];break}
        }
      }
      if(alt?.length){
        this.escape=alt[0]
        path.splice(0,path.length,...alt)
      }
      this.stalled=0
   }
   return next
 }
 advance(p:Point,dx:number,dz:number,dt:number,flow:PedestrianFlow,goal?:Point,arriving=false){
   if(!goal){
     // Preserve the normal wall slide, even with a pedestrian nearby.
     // Pushing straight against a wall should never start an automatic turn.
     const direct={x:p.x,z:p.z}
     flow.map.walk(direct,dx,dz)
     dx=direct.x-p.x;dz=direct.z-p.z
   }
   const d=Math.hypot(dx,dz)
   if(d<1e-7||dt<=0)return
   this.collect(p,flow,!goal)
   if(!this.used){flow.map.walk(p,dx,dz);this.last=0;return}
   const speed=d/dt
   const until=goal?Math.min(.62,Math.hypot(p.x-goal.x,p.z-goal.z)/speed):.526
   const trial={x:0,z:0},out={x:p.x,z:p.z}
   let best=Infinity,angle=0
   const choose=(amount:number)=>{
     for(const {turn,c,s} of directions){
       const scale=d*amount
       let cost=.458*(1-c)+Math.abs(turn-this.last)*.061+(1-amount)*.726
       if(cost>=best)continue
       const ux=(dx*c+dz*s)/d,uz=(dz*c-dx*s)/d
       trial.x=p.x;trial.z=p.z
       flow.map.walk(trial,ux*scale,uz*scale)
       const x=trial.x-p.x,z=trial.z-p.z,progress=(x*dx+z*dz)/d**2
       if(progress<.015||arriving&&progress<.316)continue
       if(!flow.fixed.clear(trial,radius))continue
       cost+=.547*Math.max(0,amount*c-progress)
       if(cost>=best)continue
       // A detour cannot hide the next waypoint behind a partition or a
       // discussion group. This avoids oscillations at a door or a stair.
       if(goal&&turn!==0&&(!flow.map.clear(trial,goal,.269,0)||!flow.fixed.line(trial,goal,.485)))continue
       for(let i=0;i<this.used;i++){
          const o=this.neighbours[i]
          const after=(o.x-x)**2+(o.z-z)**2
          if(after<r2&&after<o.d2){cost=Infinity;break}
          const vx=x/dt-o.vx,vz=z/dt-o.vz
          const t=clamp((o.x*vx+o.z*vz)/Math.max(.0001,vx*vx+vz*vz),0,until)
          if(t<.002)continue
          const gap=Math.hypot(o.x-vx*t,o.z-vz*t)
          const safe=o.still?.626:.738
          if(gap>=safe)continue
          const risk=1-gap/safe
          cost+=risk*risk*8.76*(1-.827*t/until)
          if(cost>=best)break
       }
       if(cost>=best)continue
       out.x=trial.x;out.z=trial.z
       best=cost;angle=turn
       if(best<.00001)break
     }
   }
   choose(1)
   if(best>.198)choose(.508)
   if(best>.547)choose(.195)
   this.last=angle
   p.x=out.x;p.z=out.z
 }
}
