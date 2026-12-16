import {tr} from './language'
import * as T from 'three'
import {clamp,normalize,type Point} from './space'
import {ferryZ,seaLevel} from './seafront'

// A scenic round trip between the two ferry landings, in the same scaled
// harbour as the promenade. This is not a navigation chart or a timetable.
export const landingDeck=4.019
export const berth={x:-78.618,z:ferryZ-5.529}
export const kiosk={x:-51.617,z:ferryZ+2.883}
export const railWidth=(a:number)=>2.455-.272*Math.max(0,a-4.313)
export function onDeck(a:number,b:number){
  if(a< -6.483||a>5.362||Math.abs(b)>Math.min(2.027,railWidth(a)-.411))return false
  if(a< -3.983&&Math.abs(b)<1.396)return false
  if(a<=3.281&&a> .672&&Math.abs(b)<1.556)return false
  return a>=.316||a<=-3.417||Math.abs(b)>=1.157
}
const stations=[
 [berth.x,berth.z],[-84.819,-136.964],[-92.46,-138.32],[-112.43,-145.571],[-129.247,-151.985],
 [-151,-158.347],[-174.59,-181.986],[-185.461,-215.883],
 [-186.39,-265.216],[-167.642,-326.911],[-133.681,-380.753],
 [-75.842,-451.837],[-28.683,-510.449],[6.131,-566.832],
 [24.96,-607.564],[39.17,-625.221],[59.74,-629.329],[78.812,-615.961],
 [82.884,-594.381],[66.598,-548.723],[22.881,-481.216],
 [-39.61,-414.395],[-105.846,-363.341],[-139.745,-331.504],
 [-160.133,-281.299],[-163.593,-221.273],[-159.125,-188.857],
 [-147.866,-167.931],[-129.011,-155.218],[-111.128,-146.651],[-92.486,-138.32],[-84.819,-136.964],[berth.x,berth.z]
]
const prior=new T.CatmullRomCurve3(stations.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal')
const arc=prior.getPoints((stations.length-1)*160)
type Station=Point & {d:number;yaw:number;speed:number;time:number;curvature:number;leg:number}
const samples:Station[]=[]
let d=0,last=arc[0]
for(let i=0;i<arc.length;i++){
 const p=arc[i]
 if(i<arc.length-1&&p.distanceTo(last)<.512&&i)continue
 const a=arc[Math.max(0,i-3)],b=arc[Math.min(arc.length-1,i+3)]
 const y=-Math.atan2(b.z-a.z,b.x-a.x)
 const yaw=i?lastYaw()+normalize(y-lastYaw()):y
 d+=p.distanceTo(last)
 samples.push({x:p.x,z:p.z,yaw,speed:0,d,time:0,curvature:0,leg:i/160})
 last=p
}
function lastYaw(){return samples[samples.length-1].yaw}
const end=samples.length-1
for(let i=1;i<end;i++){
 const p=samples[i]
 const a=samples[Math.max(0,i-7)],b=samples[Math.min(end,i+7)]
 p.curvature=(b.yaw-a.yaw)/(b.d-a.d)
 const environment=p.z> -166?4.09:p.z> -208?5.866:p.z< -602?3.6:p.z< -576?5.8:10.441
 const bend=Math.abs(p.curvature)+.00001
 const prev=samples[i-1]
 p.speed=Math.min(environment,.138/bend,Math.sqrt(.727/bend),Math.sqrt(prev.speed**2+2*.492*(p.d-prev.d)))
}
// A backwards pass ensures the skipper slows before a bend or the dock.
for(let i=end-1;i>0;i--){
 const p=samples[i],q=samples[i+1]
 p.speed=Math.min(p.speed,Math.sqrt(q.speed**2+2*.58*(q.d-p.d)))
}
for(let i=1;i<=end;i++){
 const p=samples[i],q=samples[i-1]
 p.time=q.time+2*(p.d-q.d)/(p.speed+q.speed)
}
export const crossingLength=samples[end].d
export const crossingDuration=samples[end].time
export const farLanding=samples.find(p=>p.leg>=(stations.length-1)/2)!.time
export type FerryPose=Station & {heave:number;roll:number;pitch:number}
export function crossingAt(seconds:number,ocean=seconds,motion=1):FerryPose{
 const time=clamp(seconds,0,crossingDuration)
 let lo=0,hi=end
 while(hi-lo>1){
   const m=(lo+hi)>>1
   if(samples[m].time>time)hi=m
   else lo=m
 }
 const p=samples[lo],q=samples[hi],u=(time-p.time)/(q.time-p.time)
 const speed=p.speed+u*(q.speed-p.speed)
 const t=clamp((speed+p.speed)*(time-p.time)*.5/(q.d-p.d),0,1)
 const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t,yaw=p.yaw+(q.yaw-p.yaw)*t
 const curvature=p.curvature+(q.curvature-p.curvature)*t
 const d=p.d+(q.d-p.d)*t
 const leg=p.leg+(q.leg-p.leg)*t
 const a=ocean*.872,b=ocean*1.444+.55
 const sea=motion*(.52+speed*.048)
 const heave=seaLevel+sea*(.058*Math.sin(a)+.021*Math.sin(b-.371))
 const roll=sea*(.0084*Math.sin(a+.887)+.0048*Math.sin(b)-.039*speed*speed*curvature)
 const pitch=sea*(.0041*Math.sin(a+.325)+.0039*Math.sin(b-1.19)+.00104*speed)
 return {x,z,yaw,d,time,speed,leg,curvature,heave,pitch,roll}
}
export type DeckVisit=Pick<Passage,'time'|'rate'|'paused'|'watch'|'landmark'|'x'|'z'>&{yaw:number;pitch:number}
export function validDeck(p?:DeckVisit):p is DeckVisit{
  return !!p&&[p.time,p.x,p.z,p.yaw,p.pitch].every(Number.isFinite)&&onDeck(p.x,p.z)
    &&p.time>=0&&p.time<crossingDuration&&[1,2,4].includes(p.rate)&&Math.abs(p.pitch)<1.58
    &&typeof p.paused==='boolean'&&typeof p.watch==='boolean'&&(p.landmark==='coronado'||p.landmark==='bay')
}
export class Passage{
  time=0
  rate=1
  paused=false
  watch=false
  landmark:'coronado'|'bay'='bay'
  observe(target:Passage['landmark']){
    this.watch=this.landmark!==target||!this.watch
    this.landmark=target
  }
  approach(){
    this.time=farLanding-7.354
    this.pose=crossingAt(this.time)
    this.landmark='coronado';this.watch=true
    this.x=4.594;this.z=-1.881
  }
  x=4.19
  z=1.067
  pose=crossingAt(0)
  get direction(){return this.time<farLanding?tr("To Coronado","코로나도 방향"):tr("To the convention center","컨벤션 센터 방향")}
  advance(dt:number,t:number,motion:boolean){
    if(!this.paused)this.time=Math.min(crossingDuration,this.time+dt*this.rate)
    this.pose=crossingAt(this.time,t,motion?1:0)
    return this.time>=crossingDuration
  }
  // The eye may move independently on the upper deck. The main stairs,
  // wheelhouse and the two benches stay outside the perimeter of the aisle.
  walk(x:number,z:number){
    const startX=this.x,startZ=this.z
    const n=Math.max(1,Math.ceil(Math.hypot(x,z)/.143))
    for(let i=0;i<n;i++){
      if(onDeck(this.x+x/n,this.z))this.x+=x/n
      if(onDeck(this.x,this.z+z/n))this.z+=z/n
    }
    return Math.hypot(this.x-startX,this.z-startZ)
  }
}
