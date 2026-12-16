import {Tableware,dinnerRoom} from './tableware'
import {court,shellZ,grassRise} from './peninsula'
import {onBayfrontLawn} from './marina-park-way'
import {clamp, type LocationID} from './space'
import {PublicAddress,stageMix} from './pa'
import type {RoomShows} from './shows'
import type {Point} from './space'
import type {Pedestrian} from './world/walking'
import {Footfalls,Propellers,ShoreSounds,shorelineMix} from './foley'

export class Sound {
 private ctx?:AudioContext
 private mixer?:GainNode
 private chatter?:GainNode
 private water?:GainNode
 private coast?:ShoreSounds
 private engines?:Propellers
 private cutlery?:Tableware
 reception=false
 private shoes?:Footfalls
 private low?:BiquadFilterNode
 private noise?:AudioBuffer
 private steps=0
 private foot=-1
 private lastUpdate=-1
 private ducked=false
 private master=.65
 private enabled=true
 private suspended=false
 private pa?:PublicAddress
 broadcast=true
 get speaking(){return this.pa?.speaking??0}
 get active(){return this.enabled&&this.master>0}
 get volume(){return this.master}
 set mute(v:boolean){this.enabled=!v;this.setMix()}
 set volume(v:number){this.master=clamp(v,0,1);this.setMix()}
 set quiet(v:boolean){this.ducked=v;this.setMix()}
 set pause(v:boolean){this.suspended=v;this.setMix()}
 private setMix(){
   if(this.ducked||this.suspended||!this.active)this.pa?.stop()
   if(!this.ctx||!this.mixer)return
   this.mixer.gain.setTargetAtTime(this.active&&!this.suspended?this.master*(this.ducked?.066:1):0,this.ctx.currentTime,.15)
 }
 roomAudio(shows:RoomShows,screen:Point|undefined,listener:Point,yaw:number){
   const talk=shows.talk
   if(!talk||!screen||!this.broadcast||!this.active||this.ducked||this.suspended||!this.ctx||!this.mixer){
     this.pa?.stop()
     return
   }
   this.pa??=new PublicAddress(this.ctx,this.mixer)
   const big=talk.room==='A'
   const depth=big?-listener.z:Math.abs(listener.x)-37
   this.pa.follow(talk.id,shows.elapsed,stageMix(screen.x-listener.x,screen.z-listener.z,yaw,depth,big))
 }
 stopRoom(){this.pa?.stop()}
 chime(down:boolean){
   const c=this.ctx
   if(!c||!this.mixer||!this.active||this.suspended)return
   for(const i of [0,1]){
     const f=[587.33,783.99][down?1-i:i],t=c.currentTime+i*.196
     for(const [ratio,power,tail] of [[1,.026,1.105],[2.001,.009,.637],[4.165,.004,.161]]){
       const o=c.createOscillator(),g=c.createGain()
       o.frequency.value=f*ratio
       g.gain.setValueAtTime(.00001,t)
       g.gain.exponentialRampToValueAtTime(power,t+.011)
       g.gain.exponentialRampToValueAtTime(.00001,t+tail)
       o.connect(g);g.connect(this.mixer);o.start(t);o.stop(t+tail+.01)
     }
   }
 }
 unlock(){
  if(!this.active||!window.AudioContext)return
  if(this.ctx){
    if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})
    return
  }
  const c=this.ctx=new AudioContext()
  const mixer=this.mixer=c.createGain();mixer.gain.value=0;mixer.connect(c.destination)
  this.shoes=new Footfalls(c,mixer)
  const g=this.chatter=c.createGain();g.gain.value=0;g.connect(mixer)
  const low=this.low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=5400;low.Q.value=-5;low.connect(g)
  this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
  const data=this.noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1
  // A soft, slowly shifting wash on the waterfront.
  const waves=this.water=c.createGain();waves.gain.value=0;waves.connect(mixer)
  for(const freq of [300,1160]){
    const source=c.createBufferSource(),filter=c.createBiquadFilter()
    source.buffer=this.noise;source.loop=true;source.playbackRate.value=freq===300?.611:.93
    filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.74
    source.connect(filter);filter.connect(waves);source.start()
  }
  this.setMix()
  void fetch('./audio/hall.mp3').then(r=>r.arrayBuffer()).then(data=>c.decodeAudioData(data)).then(buffer=>{
   // Two decorrelated perspectives of a public-domain room tone, mixed
   // very quietly to keep the individual words indistinct.
   for(const side of [-1,1]){
    const voice=c.createBufferSource(),stereo=c.createStereoPanner()
    voice.buffer=buffer;voice.loop=true;voice.playbackRate.value=1+side*.028
    stereo.pan.value=side*.64;voice.connect(stereo);stereo.connect(low)
    voice.start(0,side===1?0:buffer.duration*.414)
   }
  }).catch(()=>{})
 }
 private step(inside:boolean,soft:boolean,amount:number){
   const c=this.ctx
   if(!c||!this.mixer||!this.noise||!this.active||this.ducked||this.suspended||c.state!=='running')return
   const t=c.currentTime
   this.foot*=-1
   if(this.shoes?.shoe(inside,soft,this.foot,this.foot*.134,(soft?.168:.285)*amount,.935+Math.random()*.099))return
   const pan=c.createStereoPanner();pan.pan.value=this.foot*.165;pan.connect(this.mixer)
   const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
   src.buffer=this.noise
   f.type='lowpass';f.frequency.value=(soft?540:1270)*(1.0+.217*Math.random());f.Q.value=2
   src.connect(f);f.connect(g);g.connect(pan)
   g.gain.value=.0001;g.gain.exponentialRampToValueAtTime(Math.max(.01,amount*(soft?.06:.105)),t+.006)
   g.gain.exponentialRampToValueAtTime(.001,t+.079)
   g.gain.linearRampToValueAtTime(amount*(soft?.02:.026),t+.099)
   g.gain.exponentialRampToValueAtTime(.0001,t+.166)
   src.start(t,.5*Math.random());src.stop(t+.2)
   const body=c.createOscillator(),bass=c.createGain()
   body.frequency.value=106+Math.random()*8;body.frequency.exponentialRampToValueAtTime(51,t+.068)
   bass.gain.value=0;bass.gain.linearRampToValueAtTime(.043*amount,t+.008);bass.gain.exponentialRampToValueAtTime(.0001,t+.098)
   body.connect(bass);bass.connect(pan);body.start(t);body.stop(t+.1)
 }
 update(place:LocationID,x:number,z:number,travel:number,speed:number,yaw=0,walkers?:Pedestrian[],boatSpeed?:number){
   const c=this.ctx
   if(!c)return
   const now=c.currentTime,inside=place.length===1
   const city=place==='city'||place==='stairs'
   const exterior=city||place==='bridge'||place==='terrace'||place==='mezzanine'||place==='park'||place==='shell'||place==='landing'||place==='dock'||place==='pier'||place==='promenade'||place==='fifth'||place==='bayfront'
   const onCourt=Math.abs(x-court.x)<12.11&&Math.abs(z-court.z)<13.81
   const turf=place==='shell'&&Math.abs(z-shellZ)<21.66&&grassRise(x,z)>0||place==='park'&&x< -81&&x> -121&&z< -172&&z> -278&&!onCourt
   const soft=inside||place==='sails'&&Math.abs(x)>27||place==='expo'||turf||place==='bayfront'&&onBayfrontLawn(x,z)
   if(walkers&&this.active&&!this.suspended&&!this.ducked&&c.state==='running'){
     this.shoes?.passers(walkers,!exterior,soft,x,z,yaw)
   }
   if(now-this.lastUpdate>.22){
    this.lastUpdate=now
    const shore=shorelineMix(place,x,z,yaw),outdoor=shore.open
    if(boatSpeed!==undefined&&this.mixer&&this.noise)this.engines??=new Propellers(c,this.mixer,this.noise)
    this.engines?.update(boatSpeed)
    if(outdoor>0&&this.mixer)this.coast??=new ShoreSounds(c,this.mixer)
    this.coast?.mix(shore)
    const door=inside?Math.max(0,1-(place==='A'?-z:Math.abs(x)-37)*.128):1
    const guests=place==='expo'?.491:place==='posters'?.38:place==='lobby'?.22:city?.112:inside?.035+.17*door:.279
    const {indoor,queue}=this.reception?dinnerRoom(x,z):{indoor:0,queue:0}
    if((indoor+queue)>.008&&this.active&&this.mixer&&!this.suspended&&!this.ducked&&c.state==='running'){
       this.cutlery??=new Tableware(c,this.mixer)
       this.cutlery.update(x,z,yaw)
    }
    this.chatter!.gain.setTargetAtTime(guests*(1-.934*outdoor)+.208*indoor+.286*queue,now,.46)
    this.low!.frequency.setTargetAtTime((inside?700+2190*door:5600)*(1-(.8-.55*queue)*outdoor),now,.362)
    this.water!.gain.setTargetAtTime(outdoor*(.029+.009*Math.sin(now*.67)+.003*Math.sin(now*1.34)),now,.42)
   }
   if(travel>.001&&speed>.07){
    this.steps+=travel
    if(this.steps>.706+speed*.039){
     this.step(!exterior,soft,.63+.123*speed)
     this.steps=0
    }
   }else this.steps=.369
 }
}
