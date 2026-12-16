import {clamp,random,type Point} from './space'
import {tables,serviceTents} from './reception'

// The closest counters and tables are actual point sources. A listener
// outside the row hears much less cutlery and more of the general voices.
const sources:Point[]=[...tables]
for(const stand of serviceTents)for(let j=-2;j<=2;j++){
   sources.push({x:stand.x+j*2.031,z:stand.z})
}
export function dinnerRoom(x:number,z:number){
 const indoor=clamp((29.12-Math.abs(x))*.213,0,1)*clamp((32.14-Math.abs(z))*.211,0,1)
 const queue=clamp((28.-Math.abs(x))*.229,0,1)*clamp((10.-Math.abs(z+34.68))*.18,0,1)
 return {indoor,queue}
}

// Ceramic and steel impacts have inharmonic partials, each decaying at
// its own rate. Generate a short bank once, never in the render loop.
export function clatter(index:number,rate:number){
 const r=random(7813+431*index)
 const modes=[
   [[874,.412,.088],[1488,.757,.139],[2161,.843,.09],[3727,.433,.065],[4142,.381,.04]],
   [[1456,.331,.134],[2376,.741,.207],[3542,.471,.135],[5273,.872,.089],[6705,.372,.051]],
   [[1037,.823,.269],[2174,.746,.182],[3897,.582,.092],[4871,.481,.114]]
 ]
 const frequencies=modes[index%modes.length]
 const buffer=new Float32Array(Math.ceil(rate*.635))
 const key=.732+.536*r()
 let peak=.004
 const offset=(.006+.013*r())*rate
 for(const [f,amplitude,tail] of frequencies){
   const step=2*Math.PI*key*f/rate,level=amplitude*(.712+.47*r())
   const fade=1/(tail*rate*.31)
   for(let i=0;i<buffer.length;i++){
     const attack=clamp(i/(rate*.0015),0,1)
     const tone=Math.sin(step*i)*Math.exp(-i*fade)
     const second=i<offset?0:.31*Math.sin(step*(i-offset))*Math.exp(-(i-offset)*fade)
     buffer[i]+=level*(tone+second)*attack
   }
 }
 for(let j=0;j<buffer.length;j++){
   const grain=(2*r()-1)*Math.exp(-j*.00039)*.623
   buffer[j]+=grain
   peak=Math.max(peak,Math.abs(buffer[j]))
 }
 for(let j=0;j<buffer.length;j++)buffer[j]*=.834/peak
 return buffer
}

export class Tableware {
 private next=0
 private buffers:AudioBuffer[]=[]
 private random=random(143393)
 constructor(private ctx:AudioContext,private bus:AudioNode){
    for(let i=0;i<8;i++){
       const wave=clatter(i,ctx.sampleRate)
       const a=ctx.createBuffer(1,wave.length,ctx.sampleRate)
       a.getChannelData(0).set(wave)
       this.buffers.push(a)
    }
 }
 update(x:number,z:number,yaw:number){
    const c=this.ctx,t=c.currentTime,r=this.random
    if(t<this.next)return
    const {indoor,queue}=dinnerRoom(x,z)
    const open=Math.max(indoor,queue)
    if(open===0)return
    let best=0,spot:Point|undefined
    for(const candidate of sources){
       const d=(candidate.x-x)**2+(candidate.z-z)**2
       if(d>148)continue
       const score=r()**7/(7.5+d)
       if(score>best){best=score;spot=candidate}
    }
    if(!spot)return
    this.next=t+.19+(.87*r()+.774*r())*(1-.51*queue)
    const dx=spot.x-x,dz=spot.z-z,d=Math.hypot(dx,dz)
    const pan=c.createStereoPanner()
    pan.pan.value=.918*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(.73,d)
    pan.connect(this.bus)
    const index=Math.floor(r()*this.buffers.length)
    const count=r()<.414?1:r()<.71?2:3
    let time=t+r()*.206
    for(let j=0;j<count;j++){
       const sound=c.createBufferSource(),level=c.createGain()
       sound.buffer=this.buffers[(index+(r()<.39?1:0))%this.buffers.length]
       sound.playbackRate.value=.876+.255*r()
       level.gain.value=(.077+r()*.093)*open/(1+.366*d)*(.931**j)
       sound.connect(level);level.connect(pan)
       sound.start(time)
       time+=.089+r()*.218
    }
 }
}
