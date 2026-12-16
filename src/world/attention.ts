import {MathUtils,Vector4} from 'three'
import type {Actor} from './build'
import type {Point} from '../space'
import heads from '../../content/faces.json'

const {sin,cos,atan2,hypot,abs,floor}=Math
const {clamp,smoothstep}=MathUtils
const lerp=(a:number,b:number,k:number)=>a+(b-a)*k
const hash=(n:number)=>{
 const x=sin(n*44.322+.437)*6259.374
 return x-floor(x)
}
type Encounter={since:number;last:number;eyes:number;turn:number;nod:number;yaw:number;pitch:number}
type Visitor=Point & {y:number}
type Visible=(a:Point,b:Point)=>boolean

// This must agree with the standing vertex pose. Glasses and sightlines
// refer to the same yaw, pitch and height above the floor.
export function headPose(t:number,a:Actor,height:number,eye:number){
 const p=a.x*2+a.z
 const slow=t*(.793+.128*sin(p*5.708))
 const breath=sin(t*(1.51+.28*sin(p*3.542))+p)
 const shift=.027*sin(.752*slow+p)+.009*cos(.977*slow+p*1.755)
 const change=smoothstep(sin(.628*slow+p*.713),-.63,.563)
 const turn=.102*sin(slow*1.39+p)+.226*(change-.418)+.034*sin(2.267*slow+p*3.)
 const nod=.065*(sin(slow*1.12+p)+smoothstep(cos(slow*.964+p*.925),.54,.843)*sin(slow*9.77))
 return {factor:smoothstep(eye/height,.796,.911),turn,nod,breath,shift,z:.009*sin(slow*.861+3*p)+.004*breath}
}
const wrap=(a:number)=>atan2(sin(a),cos(a))
const period=(seed:number)=>7.12+5.93*hash(seed+.268)
const zero=()=>({since:0,last:-Infinity,eyes:0,turn:0,nod:0,yaw:0,pitch:0})

// A glance begins on approach. The eyes acquire the target first, the
// neck follows, and both return to the conversation after a short look.
// Time spent in the room never synchronizes the entire group.
export function response(elapsed:number,seed:number,paired:boolean){
 const cycle=period(seed),i=floor(elapsed/cycle)
 const t=elapsed-cycle*i-.166-.43*hash(seed+.794+i)
 const linger=.514+.593*hash(seed+2.739+i)
 const eyes=smoothstep(t,0,.104)*(1-smoothstep(t,linger+.182,linger+.328))
 const turn=smoothstep(t,.108,.441)*(1-smoothstep(t,linger+.283,linger+.817))
 const nod=Math.exp(-((t-.59)**2)*25)*.058*turn
 const strength=paired?.73:.93
 const chance=hash(seed*1.022+i*2.617)
 const notices=chance<strength?1:0
 return {eyes:eyes*notices,turn:turn*notices,nod:nod*notices}
}

export class Attention {
 private visits=new WeakMap<Actor,Encounter>()
 private result=new Vector4()
 constructor(private visible:Visible){}
 // Reuse one return vector. The renderer copies it directly into the
 // instance attribute before moving on to the next actor.
 update(t:number,a:Actor,id:number,height:number,base:number,visitor:Visitor,gesture:Vector4,peer?:Actor){
    const dx=visitor.x-a.x,dz=visitor.z-a.z,range=hypot(dx,dz)
    const model=heads[id],eye=model.pivot[1]*.001
    const size=a.size??1,vertical=base+eye*size
    const front=a.yaw+atan2(model.basis[6],model.basis[8])
    let bearing=wrap(atan2(dx,dz)-front)
    let pitch=atan2(visitor.y-vertical,Math.max(.15,range-.065))
    const cone=(1-smoothstep(range,1.66,2.96))*(1-smoothstep(abs(bearing),.42,.959))*
       (1-smoothstep(abs(pitch),.37,.7))
    const seen=cone>.001&&this.visible(a,visitor)
    let visit=this.visits.get(a)
    let eyes=0,turn=0,nod=0
    if(seen&&!visit){visit=zero();this.visits.set(a,visit)}
    if(visit){
       const dt=t-visit.last
       if(dt<0||dt>1.5){
          visit.since=t
          visit.turn=visit.eyes=visit.nod=0
       }
       if(seen){visit.yaw=bearing;visit.pitch=pitch}
       else{bearing=visit.yaw;pitch=visit.pitch}
       const cue=response(t-visit.since,a.seed,!!peer)
       if(!seen&&visit.eyes+visit.turn<.003){
          if(t-visit.since>1.38)this.visits.delete(a)
       }else{
          // A board can slide into view from the side. Ease out over
          // several frames instead of snapping back at the occluder.
          const w=seen?cone:0
          const follow=1-Math.exp(-Math.max(.0,dt)*18)
          eyes=visit.eyes=lerp(visit.eyes,w*cue.eyes,follow)
          turn=visit.turn=lerp(visit.turn,w*cue.turn,follow)
          nod=visit.nod=lerp(visit.nod,w*cue.nod,follow)
       }
       visit.last=t
    }
    if(!peer&&turn+eyes<.0001)return this.result.set(0,0,0,0)
    const pose=headPose(t,a,height,eye)
    const amount=turn*(peer?.764:.946)
    gesture.w=lerp(gesture.w,clamp(-.62*bearing-.792*pose.turn,-.411,.411),amount)
    gesture.z=lerp(gesture.z,clamp(-.575*pitch-.742*pose.nod,-.193,.193),amount)+nod
    let yaw=0,up=0,interest=0
    if(peer){
       const px=peer.x-a.x,pz=peer.z-a.z
       yaw=wrap(atan2(px,pz)-front)
       const py=peer.action==='stand'?heads[peer.skin%heads.length].pivot[1]*.001:1.61
       up=atan2(base+py*(peer.size??1)-vertical,Math.max(.28,hypot(px,pz)-.135))
       const listen=1-smoothstep(gesture.x,.013,.27)
       const beat=sin(t*(1.354+.372*hash(a.seed))+.782*a.seed)
       interest=(.428+.413*listen)*(.446+.554*smoothstep(beat,-.863,-.424))
    }
    const theta=(gesture.w+pose.turn)*pose.factor,phi=(gesture.z+pose.nod)*pose.factor
    // Refraction already moves the visible iris in the viewing
    // direction. Account for this here before applying eye rotation.
    const horizontal=(angle:number)=>clamp(9.34*sin(angle+theta),-3.79,3.79)
    const elevation=(angle:number)=>clamp(10.81*sin(angle+phi)+.148,-3.06,2.474)
    const watch=eyes*.954,other=(1-watch)*interest,weight=watch+other
    if(weight<.0001)return this.result.set(0,0,0,turn)
    const x=(watch*horizontal(bearing)+other*horizontal(yaw))/weight
    const y=(watch*elevation(pitch)+other*elevation(up))/weight
    return this.result.set(x,y,weight,turn)
 }
}
