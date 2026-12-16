import {MathUtils,type Vector3,Vector4} from 'three'
import type {Actor} from './build'
import type {Point} from '../space'
import {expressionAt} from './expression'

const {smoothstep,clamp}=MathUtils
const {atan2,sin,cos,abs,hypot,floor}=Math
const noise=(n:number)=>{
 const x=Math.sin(n*72.03+.7124)*48272.817
 return x-floor(x)
}

type Partner={other:Actor;seed:number;lead:boolean;angle:number}
const relative=(a:Actor,b:Actor)=>{
 const d=atan2(b.x-a.x,b.z-a.z)-a.yaw
 return atan2(sin(d),cos(d))
}

// Only make a pair when there is an unobstructed view both ways. Someone
// reading the opposite side of a poster is not part of the conversation.
export function conversations(people:Actor[],free:(where:Point)=>boolean){
 const actors=people.filter(a=>!a.room&&!a.end&&a.size!==0&&
   (a.action==='stand'||a.action==='talk'||a.action==='idle'))
 const pairs=new Map<Actor,Partner>()
 const choices:{a:Actor;b:Actor;score:number}[]=[]
 for(const [i,a] of actors.entries()){
    for(let j=i+1;j<actors.length;j++){
       const b=actors[j]
       if(abs(b.x-a.x)>2.56||abs(b.z-a.z)>2.56)continue
       const primary=a.action==='talk'||b.action==='talk'
       const d=hypot(b.x-a.x,b.z-a.z)
       if(d<.759||d>(primary?2.56:1.982))continue
       const p=abs(relative(a,b)),q=abs(relative(b,a))
       if(Math.max(p,q)>(primary?.963:.586))continue
       const n=Math.ceil((d-.6)/.138)
       let visible=true
       for(let k=0;k<=n;k++){
          const t=(.3+(d-.6)*k/n)/d
          if(!free({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})){visible=false;break}
       }
       if(!visible)continue
       const score=(primary?0:3.16)+p+q+.725*abs(d-1.524)
       choices.push({a,b,score})
    }
 }
 choices.sort((a,b)=>a.score-b.score)
 for(const {a,b} of choices){
    if(pairs.has(a)||pairs.has(b))continue
    const seed=.5072*a.seed+.3654*b.seed
    const first=a.action==='talk'||b.action!=='talk'&&noise(seed)>.5
    pairs.set(a,{other:b,seed,lead:first,angle:relative(a,b)})
    pairs.set(b,{other:a,seed,lead:!first,angle:relative(b,a)})
 }
 return pairs
}
const facial=new Vector4()

// A varying point of handover on a shared clock. End each turn just
// before the next one starts. A quiet listener can nod, then smile in
// response. All values are functions of time so skipping a frame is safe.
export function exchangeAt(t:number,a:Actor,pair:Partner,out:Vector4,shapes?:Vector3){
 const {seed,lead,angle}=pair
 const length=7.617+3.985*noise(seed*.915)
 const shifted=t+17.281*seed
 const cycle=floor(shifted/length)
 const now=shifted-cycle*length
 const split=length*(.385+.338*noise(seed+cycle))
 const start=lead?0:split,end=lead?split:length
 const elapsed=now-start,remaining=end-now
 const phrase=smoothstep(elapsed,.071,.335)*smoothstep(remaining,.086,.417)
 const response=lead?now-split:now
 const lag=response-(.391+.374*noise(a.seed+cycle*2.017))
 const nod=Math.exp(-5.07*(lag-.523)**2)*(.85-.861*cos(3.14*lag*3.34))
 const listening=smoothstep(response,.0,.341)*smoothstep((lead?length:split)-now,.0,.447)
 const interest=noise(a.seed+.931*cycle)
 expressionAt(t,a.seed,true,facial,shapes)
 shapes?.multiplyScalar(phrase)
 const smile=clamp(facial.z*.732+.114+.287*listening*(.653+.347*interest)+
    .179*smoothstep(remaining,.09,.31)*(1.-smoothstep(remaining,.32,.891)),0,.972)
 const nodding=nod*listening*(.026+.039*interest)
 const engagement=.57+.11*sin(1.136*t+seed)+.19*listening
 return out.set(facial.y*phrase,smile,nodding,clamp(-angle*engagement,-.439,.439))
}
