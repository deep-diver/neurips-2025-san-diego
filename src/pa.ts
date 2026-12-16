import {narration} from './language'
import {clamp} from './space'

export interface StageMix {
 volume:number
 pan:number
 cutoff:number
}
/** Speaker banks either side of the projection screen. Diffuse sound reflected
 * from the walls keeps the opposite ear audible at the edges of the room. */
export function stageMix(dx:number,dz:number,yaw:number,entranceDepth:number,large:boolean):StageMix{
 const distance=Math.hypot(dx,dz)
 const near=1/(1+(distance/(large?44:21))**2)
 const entry=clamp(entranceDepth/(large?12:7),0,1)
 return {
   volume:(.215+.785*entry)*(.46+.61*near),
   pan:.71*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(5,distance),
   cutoff:1900+entry*(2600+4200*near)
 }
}

/** A short synthetic stereo room response, with early reflections followed
 * by a decay tail. Reused for every voice and mixed behind the dry signal. */
function auditorium(c:AudioContext){
 const convolver=c.createConvolver()
 const rate=c.sampleRate,buffer=c.createBuffer(2,Math.floor(rate*1.35),rate)
 for(let ch=0;ch<2;ch++){
   const d=buffer.getChannelData(ch)
   for(let i=0;i<d.length;i++){
     const t=i/rate
     if(t>.032)d[i]=(Math.random()-.5)*Math.exp(-5.63*t)
   }
   for(const [ms,amp] of [[18+ch*5,7],[35-ch*3,5],[54+ch*7,3]])d[Math.round(rate*ms*.001)]=amp
 }
 convolver.buffer=buffer
 return convolver
}

export class PublicAddress {
 private filter:BiquadFilterNode
 private panner:StereoPannerNode
 private volume:GainNode
 private source?:AudioBufferSourceNode
 private cache?:AudioBuffer
 private loading?:AbortController
 private requested=0
 private started=0
 private lastMix=-1
 get speaking(){return this.source?this.requested:0}
 constructor(private c:AudioContext,mixer:AudioNode){
   this.filter=c.createBiquadFilter()
   this.filter.type='lowpass';this.filter.Q.value=-3
   this.volume=c.createGain();this.volume.gain.value=0
   this.panner=c.createStereoPanner()
   this.filter.connect(this.volume)
   this.volume.connect(this.panner);this.panner.connect(mixer)
   const hall=auditorium(c),level=c.createGain()
   level.gain.value=.169
   this.volume.connect(hall);hall.connect(level);level.connect(mixer)
 }
 private async load(id:number){
   this.loading?.abort()
   const ac=this.loading=new AbortController()
   this.requested=id;this.cache=undefined
   try{
     const res=await fetch(narration(id),{signal:ac.signal})
     if(!res.ok)return
     const buffer=await this.c.decodeAudioData(await res.arrayBuffer())
     if(!ac.signal.aborted)this.cache=buffer
   }catch{/* A seat can still play the MP3 via the native media element. */}
 }
 private ramp(param:AudioParam,target:number,seconds:number){
   const now=this.c.currentTime
   param.cancelScheduledValues(now)
   param.setTargetAtTime(target,now,seconds)
 }
 stop(){
   if(!this.source)return
   this.ramp(this.volume.gain,0,.018)
   this.source.stop(this.c.currentTime+.063)
   this.source=undefined
   this.lastMix=-1
 }
 follow(id:number,elapsed:number,mix:StageMix){
   const c=this.c
   if(this.requested!==id){
     this.stop()
     void this.load(id)
     return
   }
   const buffer=this.cache
   if(!buffer||elapsed<0||elapsed>=buffer.duration||c.state!=='running'){
     this.stop()
     return
   }
   const now=c.currentTime
   if(this.source&&Math.abs(now-this.started-elapsed)>.31)this.stop()
   if(!this.source){
     const node=this.source=c.createBufferSource()
     node.buffer=buffer;node.connect(this.filter)
     this.started=now-elapsed
     node.onended=()=>{node.disconnect();if(this.source===node)this.source=undefined}
     node.start(now,elapsed)
   }
   if(now-this.lastMix<.052)return
   this.lastMix=now
   this.ramp(this.volume.gain,mix.volume,.095)
   this.ramp(this.filter.frequency,mix.cutoff,.11)
   this.ramp(this.panner.pan,mix.pan,.066)
 }
}
