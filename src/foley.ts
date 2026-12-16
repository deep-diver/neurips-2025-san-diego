import type {Pedestrian} from './world/walking'
import {clamp,type LocationID} from './space'
import {shoreline} from './peninsula'
import {eastPath,westPath,parkside,esplanade} from './seafront'

export async function clip(ctx:AudioContext,name:string){
  const r=await fetch('./audio/'+name+'.mp3')
  if(!r.ok)throw new Error('Missing sound '+name)
  return ctx.decodeAudioData(await r.arrayBuffer())
}

export function shorelineMix(place:LocationID,x:number,z:number,yaw:number){
 const exterior=place==='bridge'||place==='terrace'||place==='mezzanine'||place==='sails'||place==='promenade'||place==='fifth'||place==='park'||place==='shell'||place==='landing'||place==='dock'||place==='pier'||place==='bayfront'
 const open=exterior?clamp((-z-27)/7,0,1):0
 if(!open)return {open,docks:0,halyards:0,swell:0,pan:0}
 // The quayside faces the bay. On the narrow causeway either edge can be
 // the nearest water. Pan relative to the listener even on a guided walk.
 const slip=z>parkside&&z<esplanade-.49&&place!=='bayfront'&&place!=='fifth'
 const inPark=place==='park'||place==='shell'
 let seaX=!slip?0:Math.abs(x-eastPath)<Math.abs(x-westPath)?-1:1
 let seaZ=slip?0:-1,outer=place==='pier'?1:place==='bayfront'?clamp((-z-66)/33,0,1):0
 if(inPark){
    // Project onto the nearest breakwater segment, not just a vertex.
    let best=Infinity
    for(let i=1;i<shoreline.length;i++){
       const a=shoreline[i-1],b=shoreline[i],dx=b.x-a.x,dz=b.z-a.z
       const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1)
       const vx=a.x+dx*t-x,vz=a.z+dz*t-z,l2=vx*vx+vz*vz
       if(l2>=best)continue
       best=l2
       const n=Math.max(.2,Math.sqrt(l2))
       seaX=vx/n;seaZ=vz/n
    }
    outer=clamp(1-Math.sqrt(best)/34,0,1)
 }
 const harbour=place==='pier'?0:clamp((z-parkside+45.1)/44,0,1)
 const nearby=slip?1:clamp((-z-44)/34,0,1)*harbour
 const pan=clamp((seaX*Math.cos(yaw)-seaZ*Math.sin(yaw))*.686,-.72,.72)
 return {open,pan,docks:open*(.078+.096*nearby+.13*outer),
         halyards:open*harbour*(.031+.238*nearby)*(place==='bayfront'?clamp((x+191)/35,0,1):1),
         swell:open*(.047+.208*outer+.034*nearby)}
}

export class ShoreSounds{
 private groups:Record<'docks'|'halyards'|'swell',{gain:GainNode;pan:StereoPannerNode}>
 constructor(private ctx:AudioContext,mixer:GainNode){
   const track=(name:string)=>{
     const gain=ctx.createGain(),pan=ctx.createStereoPanner()
     gain.gain.value=0
     gain.connect(pan);pan.connect(mixer)
     void clip(ctx,name).then(buffer=>{
       const s=ctx.createBufferSource()
       s.buffer=buffer;s.loop=true;s.connect(gain)
       s.start(0,Math.random()*buffer.duration)
     }).catch(()=>{})
     return {gain,pan}
   }
   this.groups={docks:track('docks'),halyards:track('halyards'),swell:track('swell')}
 }
 mix(q:ReturnType<typeof shorelineMix>){
   const now=this.ctx.currentTime
   for(const id of ['docks','halyards','swell'] as const){
     const {gain,pan}=this.groups[id]
     gain.gain.setTargetAtTime(q[id],now,.44)
     pan.pan.setTargetAtTime((id==='swell'?.68:1)*q.pan,now,.139)
   }
 }
}

// Shoe libraries are stored as one gapless stream of alternating left and
// right feet. Reserve the second half for interior early reflections.
export class Footfalls{
 private samples?:AudioBuffer
 private hits=new WeakMap<Pedestrian,number>()
 private nextEffect=0
 private last=-1
 constructor(private ctx:AudioContext,private output:GainNode){
   void clip(ctx,'trainers').then(samples=>{this.samples=samples}).catch(()=>{})
 }
 shoe(indoors:boolean,soft:boolean,side:number,pan:number,level:number,pitch:number){
    if(!this.samples)return false
    const ctx=this.ctx,s=ctx.createBufferSource(),stereo=ctx.createStereoPanner()
    const g=ctx.createGain(),low=ctx.createBiquadFilter()
    let pair=Math.floor(Math.random()*4)
    if(pair===this.last)pair=(pair+1)%4
    this.last=pair
    const slot=(indoors?8:0)+pair*2+(side>0?1:0)
    s.buffer=this.samples;s.playbackRate.value=pitch
    low.type='lowpass';low.Q.value=-3;low.frequency.value=soft?1350:level<.095?4120:9620
    stereo.pan.value=clamp(pan,-1,1)
    g.gain.value=level*(.83+.22*Math.random())
    s.connect(low);low.connect(g);g.connect(stereo);stereo.connect(this.output)
    s.onended=()=>{s.disconnect();low.disconnect();g.disconnect();stereo.disconnect()}
    s.start(0,slot*.45,.446)
    return true
 }
 passers(walkers:Pedestrian[],indoors:boolean,soft:boolean,x:number,z:number,yaw:number){
   const now=this.ctx.currentTime
   if(!this.samples)return
   const cs=Math.cos(yaw),sn=Math.sin(yaw)
   let best:Pedestrian|undefined,closest=4.87**2
   for(const p of walkers){
     const dx=p.x-x,dz=p.z-z,d2=dx*dx+dz*dz
     if(d2>25)continue
     // Sole contact at frames 23 and 59 of the 72-sample gait. Trigger
     // a few frames early for the measured attack in the recorded steps.
     const index=Math.floor((p.phase-20.5/72)*2)
     const prev=this.hits.get(p)
     this.hits.set(p,index)
     if(prev===undefined||index!==prev+1||p.speed<.528||d2>closest)continue
     best=p;closest=d2
   }
   if(!best||now<this.nextEffect)return
   this.nextEffect=now+.061
   const dx=best.x-x,dz=best.z-z,r=Math.sqrt(closest)
   const direction=(dx*cs-dz*sn)/Math.max(.42,r)
   const level=.145*(1-r/5.01)**1.41
   this.shoe(indoors,soft,this.hits.get(best)!%2?1:-1,direction*.91,level,.934+.218*(best.a.seed%1))
 }
}

// Two slightly detuned engines heard through the deck. Only the low
// harmonics reach the listener. Air and bow wash grow with boat speed.
export class Propellers{
 private gain:GainNode
 private wind:GainNode
 private notes:{o:OscillatorNode;ratio:number}[]=[]
 constructor(private ctx:AudioContext,mixer:GainNode,noise:AudioBuffer){
   this.gain=ctx.createGain()
   this.wind=ctx.createGain()
   this.gain.gain.value=this.wind.gain.value=0
   this.gain.connect(mixer);this.wind.connect(mixer)
   for(const s of [-1,1]){
     const pan=ctx.createStereoPanner()
     pan.pan.value=.461*s
     pan.connect(this.gain)
     for(const [n,l] of [[1,.615],[2,.223],[3,.152],[5,.062],[6,.038]]){
        const o=ctx.createOscillator(),g=ctx.createGain(),ratio=n*(1+.0077*s)
        this.notes.push({o,ratio})
        o.frequency.value=ratio*32
        g.gain.value=l
        o.connect(g);g.connect(pan);o.start()
     }
     const wash=ctx.createBufferSource(),cut=ctx.createBiquadFilter(),stereo=ctx.createStereoPanner()
     cut.type='bandpass';cut.frequency.value=s<0?242:437;cut.Q.value=.66
     stereo.pan.value=s*.566
     wash.buffer=noise;wash.loop=true;wash.playbackRate.value=1.03+s*.067
     wash.connect(cut);cut.connect(stereo);stereo.connect(this.wind);wash.start()
   }
 }
 update(speed?:number){
    const p=clamp((speed??0)/10.5,0,1),t=this.ctx.currentTime
    this.gain.gain.setTargetAtTime(speed===undefined?0:.009+.026*p,t,.46)
    this.wind.gain.setTargetAtTime(p*(.063+.013*Math.sin(t*.756)),t,.4)
    for(const {o,ratio} of this.notes)o.frequency.setTargetAtTime((32+27*Math.sqrt(p)+.263*Math.cos(.59*t))*ratio,t,.321)
 }
}
