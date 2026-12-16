// Offline mix for the three camera takes. Footfalls come from the actual
// animation phases recorded alongside the frames by tools/capture.mjs.
export async function walkMix(takes){
 const {clip}=await import('/src/foley.ts')
 const {random}=await import('/src/space.ts')
 const rng=random(81522),hz=48000,length=takes.reduce((t,s)=>t+s.seconds,0)
 const ctx=new OfflineAudioContext(2,Math.round(length*hz),hz)
 const [voices,trainers,swell,docks,halyards]=await Promise.all(
   ['hall','trainers','swell','docks','halyards'].map(name=>clip(ctx,name)))
 function stream(buffer,when,offset,duration,pan,rate,levels,cutoff){
    const s=ctx.createBufferSource(),p=ctx.createStereoPanner()
    const g=ctx.createGain(),filter=ctx.createBiquadFilter()
    s.buffer=buffer;s.playbackRate.value=rate
    filter.type='lowpass';filter.frequency.value=cutoff
    filter.Q.value=-3;p.pan.value=pan
    g.gain.setValueAtTime(levels[0][1],levels[0][0])
    for(const [t,a] of levels.slice(1))g.gain.linearRampToValueAtTime(a,t)
    s.connect(filter);filter.connect(g);g.connect(p);p.connect(ctx.destination)
    s.start(when,offset,duration)
 }
 const change=takes[0].seconds+takes[1].seconds
 const inside=[[0,0],[.384,.229],[change-.15,.23],[change+.313,0]]
 stream(voices,0,3,change+.53,-.684,1.007,inside,5045)
 stream(voices,0,10,change+.61,.653,.966,inside,5824)
 const out=level=>[[change-.3,0],[change+.19,level],[length-.38,level],[length,0]]
 stream(swell,change-.3,4.739,10,-.25,1,out(.565),7163)
 stream(docks,change-.3,6.311,10,.325,1,out(.475),5584)
 stream(halyards,change-.3,3.292,10,.54,1,out(.13),7340)
 let offset=0,last=-1
 for(const take of takes){
    const outdoor=take.file==='walkbay'
    for(const [time,index,r,pan,speed] of take.steps){
      if(take.seconds-time<.097)continue
      const t=offset+time
      const side=index?1:-1
      let pair=Math.floor(rng()*4)
      if(pair===last)pair=(pair+1)%4
      last=pair
      const slot=(outdoor?0:8)+pair*2+(side>0?1:0)
      const level=(.865+.27*rng())*(outdoor?.385:.345)*Math.min(1,2.938/r)*Math.min(1,speed/.912)
      const end=Math.min(t+.443,offset+take.seconds)
      stream(trainers,t,slot*.45,.446,Math.min(1,Math.max(-1,pan+.125*side)),.956+rng()*.122,[[t,level],[end-.092,level],[end,0]],8980)
    }
    offset+=take.seconds
 }
 const rendered=await ctx.startRendering()
 const data=new Float32Array(rendered.length*2)
 for(let i=0;i<2;i++){
    const channel=rendered.getChannelData(i)
    for(let j=0;j<channel.length;j++)data[j*2+i]=channel[j]
 }
 const reader=new FileReader()
 await new Promise((ok,no)=>{reader.onload=ok;reader.onerror=no;reader.readAsDataURL(new Blob([data]))})
 return reader.result.split(',')[1]
}
