import {clamp, distance, normalize, readingSpace, type Point, type WorldMap} from '../space'
import type {Actor} from './build'
import strides from './strides.json'
import {booths} from '../exhibitors'

const pi=Math.PI
type Footprint=Point & {heading:number;curve:number;approach:number}
const foot=():Footprint=>({x:0,z:0,heading:0,curve:0,approach:0})
const avatarRadius=.327
const personalSpace=.625

/** A walking lane follows the two sides of a hall, with semicircular
 * ends. All distances, including the gait phases, are in world metres. */
export class Lane {
 readonly length:number
 readonly dx:number
 readonly dz:number
 readonly radius:number
 readonly straight:number
 readonly half:number
 constructor(readonly a:Actor){
  const end=a.end!
  const l=this.length=distance(a,end)
  this.radius=Math.min(l*.26,a.radius??(.714+(a.seed*.22%1)*.18))
  this.dx=(end.x-a.x)/l
  this.dz=(end.z-a.z)/l
  this.straight=l-2*this.radius
  this.half=this.straight+pi*this.radius
 }
 point(d:number,out:Footprint,offset=0,cut=0){
  const r=this.radius,half=this.half
  d%=2*half
  let back=d>=half
  if(back)d-=half
  if(cut>0&&d>=half-cut){back=!back;d+=2*cut-half;cut=0}
  const straight=this.straight-cut
  const q=back?-1:1,arc=Math.max(0,(d-straight)/r)
  const along=(back?this.length-r:r)+q*(Math.min(d,straight)+(r+offset)*Math.sin(arc))
  const side=q*(r+offset)*Math.cos(arc)
  out.x=this.a.x+this.dx*along+this.dz*side
  out.z=this.a.z+this.dz*along-this.dx*side
  out.heading=this.a.yaw-arc+(back?pi:0)
  out.curve=arc>0?1/r:0
  // Smoothly slow down one step before the curve, then accelerate out of it.
  out.approach=clamp(1-Math.min(d*1.68,Math.max(0,straight-d)),0,1)
  return out
 }
 clearance(p:Point){
  const x=p.x-this.a.x,z=p.z-this.a.z
  const d=clamp(x*this.dx+z*this.dz,this.radius,this.length-this.radius)
  const u=x-d*this.dx,v=z-d*this.dz
  return Math.abs(Math.sqrt(u*u+v*v)-this.radius)
 }
 clear(map:WorldMap){
  const p=foot()
  for(let d=0;d<2*this.half;d+=.205){
   if(!map.free(this.point(d,p),avatarRadius+.05))return false
  }
  return true
 }
}

export class PersonalSpace {
 private cells=new Map<number,Point[]>()
 add(p:Point){
  const x=Math.floor(p.x*2),z=Math.floor(p.z*2)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const hash=(x+i)*2048+z+j
   let people=this.cells.get(hash)
   if(!people){people=[];this.cells.set(hash,people)}
   people.push(p)
  }
 }
 clear(p:Point,r:number){
  const a=this.cells.get(Math.floor(p.x*2)*2048+Math.floor(p.z*2))
  if(a)for(const q of a)if((p.x-q.x)**2+(p.z-q.z)**2<r*r)return false
  return true
 }
 near(p:Point){
  return this.cells.get(Math.floor(p.x*2)*2048+Math.floor(p.z*2))
 }
 line(a:Point,b:Point,r:number){
   // Each 50 cm cell includes everyone within one metre of its edges.
   // Project each candidate onto the actual segment, so a long diagonal
   // shortcut cannot graze someone standing between successive samples.
   const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz
   if(d2<1e-10)return this.clear(a,r)
   const n=Math.max(1,Math.ceil(Math.sqrt(d2)/.76))
   for(let i=0;i<=n;i++){
     const list=this.cells.get(Math.floor((a.x+dx*i/n)*2)*2048+Math.floor((a.z+dz*i/n)*2))
     if(!list)continue
     for(const p of list){
       const x=p.x-a.x,z=p.z-a.z
       const t=Math.min(1,(x*dx+z*dz)/d2)
       if(t<=0)continue // An observer may step away from a close neighbour.
       if((x-t*dx)**2+(z-t*dz)**2<r*r)return false
     }
   }
   return true
 }
}

export class Pedestrian {
 readonly lane:Lane
 readonly a:Actor
 readonly stride:number
 readonly pace:number
 readonly temp=foot()
 private home=foot()
 readonly here=foot()
 travel:number
 phase:number
 speed:number
 yaw:number
 tilt=0
 look=0
 idle=0
 side=0
 lateral=0
 avoid=0
 brake=1
 private credit=0
 private cut=0
 vx=0
 vz=0
 get x(){return this.here.x}
 get z(){return this.here.z}
 constructor(lane:Lane){
  const a=this.a=lane.a
  this.lane=lane
  this.stride=strides[a.skin%4]*(a.size??1)
  const preferred=this.stride*(.8+.191*(a.seed*.43%1))
  // On a busy aisle people converge on the group's walking pace. The
  // contact phase below is still driven by each person's own stride length.
  this.speed=this.pace=1.148+.48*(preferred-1.148)
  this.travel=a.seed
  this.phase=this.travel/this.stride
  this.yaw=lane.point(this.travel,this.here).heading
  this.vx=Math.sin(this.yaw)*this.speed
  this.vz=Math.cos(this.yaw)*this.speed
 }
 // Predict the heading and centre at mid-stance. A curved lane travels
 // farther on its outer edge. Keep the planted foot on the path of the
 // actor's own shoulder, including a step to the side of a visitor.
 footfall(d:number,out:Footprint){
    const {lane:l,here:p}=this
    const drift=clamp(normalize(this.yaw-p.heading),-.66,.66)
    const off=clamp(this.side+d*Math.sin(drift),-l.radius*.681,.949)
    let u=d*Math.cos(drift)/Math.max(.51,1+p.curve*this.side)
    const base=this.travel+(this.travel+u<0?2*l.half:0)
    l.point(base+u,out,off,this.cut)
    if(Math.abs(out.curve-p.curve)>.1){
       u=d*Math.cos(drift)/Math.max(.51,1+.5*(p.curve*this.side+out.curve*off))
       l.point(base+u,out,off,this.cut)
    }
    out.heading+=drift
    return out
 }
 // A reader may linger at the end of an aisle. If there is room, turn
 // back one poster earlier. Choose the arc while still walking straight
 // and keep it until both feet have entered the return lane.
 anticipateTurn(eye:Point,map:WorldMap,fixed:PersonalSpace){
   const l=this.lane
   if(this.cut||l.radius>.63||l.straight<6.1)return
   const remaining=l.straight-this.travel%l.half
   if(remaining<.924||remaining>3.979)return
   const returning=this.travel%(2*l.half)>=l.half
   const end=returning?l.a:l.a.end!
   const dx=end.x-eye.x,dz=end.z-eye.z
   const side=dx*l.dz-dz*l.dx
   if(Math.abs(side)>l.radius+.784)return
   const along=(dx*l.dx+dz*l.dz)*(returning?-1:1)
   if(along<-.74||along>2.085)return
   const cut=Math.max(.829,along+1.218)
   if(remaining<cut+.068||remaining>cut+.912)return
   const start=this.travel+remaining-cut
   for(let j=0;j<=10;j++){
     const at=l.point(start+j*.1*pi*l.radius,this.temp,0,cut)
     if(!map.free(at,.388)||!fixed.clear(at,.632))return
   }
   this.cut=cut
 }
 arrive(){this.cut=0}
 /** Project relative velocity over the next couple of steps. A person
  * approaching a crossing second yields. Two facing walkers keep right. */
 yieldTo(dx:number,dz:number,other?:Pedestrian,priority=false){
  const m=this.here.heading,fx=Math.sin(m),fz=Math.cos(m)
  const along=fx*dx+fz*dz,side=fz*dx-fx*dz
  if(along<-.82)return
  if(!other){
   const offset=side+this.side
   if(along>2.97||Math.abs(offset)>1.04)return
   // Once committed to a pass, keep the visitor on that shoulder. Lane
   // centre and current body centre can differ by almost a metre. Steering
   // from the former at close range can pin two people against the visitor.
   const beside=along<1.23&&Math.abs(side)>.039
   // In a narrow poster aisle, avoid the blocked strip immediately
   // beside the boards. Turn towards the centre before committing to
   // the outside shoulder, where there is no space to pass a reader.
   const straight=!this.here.curve||(this.travel+this.cut)%this.lane.half>this.lane.half-this.lane.radius*.789
   const aisle=this.lane.radius<.63&&straight&&Math.abs(offset)<.35
   const inside=aisle&&along>.532
   const sign=inside?-1:beside?(side>0?-1:1):offset>.14?-1:1
   const want=offset+sign*(aisle?.806:.992)
   this.avoid=clamp(want,-.94,.94)*clamp((2.97-along)*1.16,0,1)
   if(Math.abs(side)<.694&&along>0){
    const space=along-Math.sqrt(Math.max(0,.694**2-side**2))
    this.brake=Math.min(this.brake,clamp(space/.76,0,1))
   }
   return
  }
  const angle=other.here.heading-m
  const parallel=Math.cos(angle),across=Math.sin(angle)
  if(Math.abs(across)>.617){
   // Signed distances to the intersection of the two tangents. The closest
   // walker keeps moving. A stable tie break prevents reciprocal waiting.
   const cross=-side/across
   const here=along+parallel*cross
   if(cross<-.688||cross>4.48||here<.015||here>4.48)return
   if(Math.abs(across)>.996){
    // A broad doorway has space to pause between two streams. For
    // narrow aisles, keep both lanes clear by waiting at the first one.
    const enter=here-(across<0&&other.lane.radius<.832?2*other.lane.radius:0)
    const otherEnter=cross-(across>0&&this.lane.radius<.832?2*this.lane.radius:0)
    const entered=enter<.734,ahead=otherEnter<.734
    if(entered!==ahead){if(entered)return}
    else{
     const diff=entered?cross-here:otherEnter-enter+this.credit-other.credit
     if(diff>.171||diff>-.171&&priority)return
    }
    if(other.speed>.62&&cross+1.145<enter*other.speed/this.pace)return
    const gap=entered?here:enter
    this.brake=Math.min(this.brake,clamp((gap-.863)/.747,0,1))
   }else{
    if(cross>here+.06||cross>here-.06&&priority)return
    if(cross/other.pace+1.26<here/this.pace&&other.speed>.49)return
    this.brake=Math.min(this.brake,clamp((here-.772)/1.16,0,1))
   }
   return
  }
  if(parallel<0){
   if(along>3.9||Math.abs(side)>.985)return
   const correction=side>.095?-.5*(.976-side):.5*(.976+side)
   const avoid=clamp(this.side+correction,-.725,.81)*clamp((3.9-along)*1.25,0,1)
   // Make room for an oncoming walker even if the reader is still
   // visible ahead. Keep both streams from waiting shoulder-to-shoulder
   // next to a discussion group in the middle of a narrow aisle.
   if(this.lane.radius<.63&&this.avoid<0&&side<-.062&&Math.abs(side)<.779&&along<1.612&&along>-.507){
     this.avoid=Math.max(this.avoid,Math.min(avoid,0))
   }else if(Math.abs(avoid)>Math.abs(this.avoid))this.avoid=avoid
   if(Math.abs(side)<.58&&along>0)this.brake=Math.min(this.brake,clamp((along-.58)/.93,0,1))
   return
  }
  if(along<=0||along>2.35||Math.abs(side)>1.23)return
  // A lateral detour around the visitor often ends in a merge. Leave
  // space for the person returning to the same lane before closing up.
  const merge=side+this.side-other.side
  const clearance=Math.min(Math.abs(side),Math.abs(merge))
  if(clearance>.677)return
  const gap=Math.sqrt(.742**2-clearance*clearance)+.241*Math.min(1,this.speed)
  this.brake=Math.min(this.brake,clamp((along-gap)*.81+other.speed/this.pace*.82,0,1))
 }
 advance(dt:number,t:number,map:WorldMap,staticPeople:PersonalSpace,eye:Point){
  const p=this.here,l=this.lane
  // Slowly raise priority in a queue and relinquish it once moving again.
  this.credit=clamp(this.credit+(this.speed<.37?.44:this.speed>.79?-1.51:0)*dt,0,2.1)
  const h=p.heading
  const speed=this.pace+.046*Math.sin(.63*t+this.a.seed)
  const goal=(speed-(speed-Math.min(speed,.682+l.radius*.249))*p.approach)*this.brake
  this.speed+=clamp(goal-this.speed,-2.7*dt,1.27*dt)
  // Do not straighten up into a reader when rounding an end panel.
  // Make room through the bend, but keep enough radius for the inner
  // foot to clear the matching stream of people on the other side.
  const eyeGap=(eye.x-p.x)**2+(eye.z-p.z)**2
  const yielding=clamp((1.42-eyeGap)*1.65,0,1)
  const margin=1-(.86-.68*yielding)*p.approach
  const sideTarget=Math.max(-.94+(.94-l.radius*.611)*p.approach,this.avoid*margin)
  const ds=clamp((sideTarget-this.side)*3.2,-.65,.65)
  this.lateral+=clamp(ds-this.lateral,-2.55*dt,2.55*dt)
  let offset=clamp(this.side+this.lateral*dt,-.94,.94)
  const step=this.speed*dt/Math.max(.6,1+p.curve*offset)
  const next=this.travel+step
  const minEye=Math.min((p.x-eye.x)**2+(p.z-eye.z)**2,.525**2)
  const apart=(q:Point)=>(q.x-eye.x)**2+(q.z-eye.z)**2>=minEye
  const reachable=(q:Point,d:number,off:number)=>{
    if(!apart(q)||!map.free(q,avatarRadius)||!staticPeople.clear(q,.554))return false
    if(Math.abs(off)<.042)return true
    // The whole lateral path back to the aisle must remain open. A
    // collision-free end point alone lets a walker slip behind a reader
    // and become wedged between the reader and the oncoming queue.
    const center=l.point(d,this.home,0,this.cut)
    return staticPeople.line(center,q,.554)&&map.clear(center,q,avatarRadius,0)
  }
  const ok=(off:number)=>{
   const q=l.point(next,this.temp,off,this.cut)
   return reachable(q,next,off)
  }
  const blocked=!ok(offset)
  if(blocked&&minEye<.525**2&&Math.abs(offset-this.side)>.0001){
    // Complete a half-step sideways when the forward step itself would
    // crowd the observer. Always test the planted foot against both sides.
    const q=l.point(this.travel,this.temp,offset,this.cut)
    if(!reachable(q,this.travel,offset))offset=this.side
    this.speed=0
  }else if(blocked){
   this.lateral=0
   offset=this.side-Math.sign(this.side)*Math.min(Math.abs(this.side),.73*dt)
   if(!ok(offset)){
    // Follow the obstacle edge back toward the lane before moving forward.
    l.point(this.travel,this.temp,offset,this.cut)
    if(!reachable(this.temp,this.travel,offset))offset=this.side
    this.speed=0
   }
  }
  this.side=offset
  const x=p.x,z=p.z
  if(this.speed>0){
   if(this.cut&&this.travel%l.half+step>=l.half-this.cut){
     this.travel=next+2*this.cut;this.cut=0
   }else this.travel=next
  }
  l.point(this.travel,p,offset,this.cut)
  const dx=p.x-x,dz=p.z-z
  this.phase+=Math.sqrt(dx*dx+dz*dz)/this.stride
  this.vx=dx/dt;this.vz=dz/dt
  const turn=normalize(p.heading-h)
  const steering=clamp(Math.atan2(this.lateral,Math.max(.52,this.speed)),-.63,.63)
  const yaw=p.heading+steering
  const diff=normalize(yaw-this.yaw)
  this.yaw+=turn+clamp(normalize(diff-turn)*(1-Math.exp(-dt*9.5)),-dt*1.96,dt*1.96)
  this.tilt+=(clamp(-turn*this.speed/dt*.054,-.078,.078)-this.tilt)*(1-Math.exp(-dt*6))
  const anticipate=normalize(l.point(this.travel+.49,this.temp,0,this.cut).heading-p.heading)
  this.look+=(anticipate*.44+steering*.37+.104*Math.sin(t*1.03+this.a.seed)-this.look)*(1-Math.exp(-dt*6))
  const motion=Math.hypot(this.vx,this.vz)
  this.idle+=(clamp(1-motion/.42,0,1)-this.idle)*(1-Math.exp(-dt*6.85))
 }
}

export class PedestrianFlow{
 readonly walkers:Pedestrian[]=[]
 readonly poses=new Map<Actor,Pedestrian>()
 readonly people:Actor[]=[]
 readonly blocked:Actor[]=[]
 readonly fixed=new PersonalSpace()
 private viewer?:Point
 // The grid is reset once per substep. A walker only meets people from
 // adjacent cells, in the same index order that breaks crossing ties.
 private cells=new Int32Array(128*128)
 private next:Int32Array
 private prev?:number
 constructor(readonly map:WorldMap,actors:Actor[]){
  for(const a of actors)if(a.end){
   const lane=new Lane(a)
   if(!lane.clear(map)){this.blocked.push(a);continue}
   const w=new Pedestrian(lane)
   // Spawn before, rather than inside, a walker on a crossing lane.
   for(let n=0;n<32&&this.walkers.some(q=>distance(q,w)<1.65);n++){
    w.travel+=1.04;w.yaw=lane.point(w.travel,w.here).heading
   }
   this.walkers.push(w);this.poses.set(a,w)
  }
  const viewing=new PersonalSpace()
  const access=new PersonalSpace()
  const aisle=(x:number,z:number,endX:number,endZ:number)=>{
    const n=Math.ceil(Math.hypot(endX-x,endZ-z)/.26)
    for(let i=0;i<=n;i++)access.add({x:x+(endX-x)*i/n,z:z+(endZ-z)*i/n})
  }
  this.next=new Int32Array(this.walkers.length)
  if(map.floor==='ground')for(const b of booths){
    viewing.add(b.aim)
    viewing.add({x:b.aim.x-.68*Math.sin(b.aim.yaw),z:b.aim.z-.68*Math.cos(b.aim.yaw)})
    if(b.kind==='island'){
       // The lateral approach connects the booth to a through aisle. Open
       // one end even when both counter queues are full.
       const side=+b.key%4===1?-1:1
       aisle(b.x,b.aim.z,b.x+4.784*side,b.aim.z)
    }
    // Clear the floor beside tabletop displays inside the island. Each
    // short link joins a longitudinal aisle or the booth's approach.
    if(b.i===10){
       const side=b.key==='1533'?-1:1
       aisle(b.x+side*4.636,b.z+.943,b.x+side*2.032,b.z+.943)
       aisle(b.x+side*2.032,b.z+.943,b.x-side*.932,b.z+.943)
    }
    if(b.i===2)aisle(b.x-4.51,b.z-.244,b.x+4.599,b.z-.244)
    if(b.i===0)aisle(b.x+.438,b.z+.595,b.x+.438,b.aim.z)
    if(b.i===46)aisle(b.x-.053,b.z-2.527,b.x+4.816,b.z-2.527)
  }
  for(const a of actors){
   if(a.room||this.poses.has(a)){this.people.push(a);continue}
   if(a.end)continue
   // Give small groups space both from other conversations and traffic.
   const good=(p:Point)=>map.free(p,.31)&&this.fixed.clear(p,.69)&&
    (map.floor!=='ground'||!readingSpace(p)&&viewing.clear(p,.93)&&access.clear(p,.841))&&
    this.walkers.every(w=>w.lane.clearance(p)>personalSpace)
   if(!good(a)){
    const x=a.x,z=a.z
    let done=false
    for(let i=0;i<24;i++){
     const ang=i*pi/4,dr=.25*(1+(i>>3))
     const p={x:x+dr*Math.sin(ang),z:z+dr*Math.cos(ang)}
     if(good(p)){a.x=p.x;a.z=p.z;done=true;break}
    }
    if(!done)continue
   }
   this.fixed.add(a)
   this.people.push(a)
  }
 }
 // Only during a cut to a different viewpoint, leave landing room in
 // the lane. A normal frame never teleports a person out of the way.
 arrive(eye:Point){
   for(const w of this.walkers){
     if((w.x-eye.x)**2+(w.z-eye.z)**2>.757**2)continue
     for(let j=1;j<=30;j++){
       const d=(j%2===1?1:-1)*Math.ceil(j/2)*.288
       if(w.travel+d<0)continue
       const p=w.lane.point(w.travel+d,w.temp)
       if(distance(p,eye)<1.093||!this.fixed.clear(p,.593))continue
       if(this.walkers.some(q=>q!==w&&distance(q,p)<1.13))continue
       w.arrive();w.travel+=d;w.phase=w.travel/w.stride
       w.side=w.lateral=w.tilt=w.idle=w.look=0
       w.yaw=w.lane.point(w.travel,w.here).heading
       w.vx=Math.sin(w.yaw)*w.pace;w.vz=Math.cos(w.yaw)*w.pace
       break
     }
   }
   this.viewer=undefined
 }
 update(t:number,eye:Point){
  let dt=clamp(this.prev===undefined?0:t-this.prev,0,.21)
  this.prev=t
  const view=this.viewer??={x:eye.x,z:eye.z}
  const scale=dt>0&&dt<.104?.225/dt:0
  const vx=clamp((eye.x-view.x)*scale,-.977,.977),vz=clamp((eye.z-view.z)*scale,-.977,.977)
  view.x=eye.x;view.z=eye.z
  // Fixed maximum integration step keeps the same avoidance at 30 and 120 Hz.
  const n=Math.ceil(dt/.045)
  for(let frame=0;frame<n;frame++)this.advance(dt/n,t,eye,vx,vz)
 }
 private advance(dt:number,t:number,eye:Point,vx:number,vz:number){
  const list=this.walkers
  for(const w of list){
   w.brake=1;w.avoid=0
   const dx=eye.x-w.x,dz=eye.z-w.z
   const gap=dx*dx+dz*dz
   if(gap<12.25){
     const look=clamp((gap-.52)*.573,0,1)
     w.anticipateTurn(eye,this.map,this.fixed)
     w.yieldTo(dx+vx*look,dz+vz*look)
   }
  }
  this.cells.fill(-1)
  for(let i=0;i<list.length;i++){
   const w=list[i]
   const key=(64+Math.floor(w.x/4.71))*128+64+Math.floor(w.z/4.71)
   for(let a=key-128;a<=key+128;a+=128)for(let b=a-1;b<=a+1;b++){
    for(let j=this.cells[b];j>=0;j=this.next[j]){
     const q=list[j],dx=q.x-w.x,dz=q.z-w.z
     if(dx*dx+dz*dz>22.09)continue
     w.yieldTo(dx,dz,q,true)
     q.yieldTo(-dx,-dz,w)
    }
   }
   this.next[i]=this.cells[key];this.cells[key]=i
  }
  for(const w of list)w.advance(dt,t,this.map,this.fixed,eye)
 }
}
