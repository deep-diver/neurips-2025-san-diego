// 48 kHz stereo preview. Run the deck sound components through Web Audio
// with the simulated boat speed of each camera shot.
export async function boatMix(){
 const {clip,Propellers,shorelineMix}=await import('/src/foley.ts')
 const {crossingAt}=await import('/src/crossing.ts')
 const {random}=await import('/src/space.ts')
 const hz=48000,len=32
 const ctx=new OfflineAudioContext(2,hz*len,hz)
 const gain=ctx.createGain()
 gain.connect(ctx.destination)
 gain.gain.setValueAtTime(0,0)
 gain.gain.linearRampToValueAtTime(.82,.51)
 gain.gain.setValueAtTime(.82,len-1.3)
 gain.gain.linearRampToValueAtTime(0,len)
 const noise=ctx.createBuffer(1,hz*2,hz),rand=random(2525)
 const pixels=noise.getChannelData(0)
 for(let j=0;j<pixels.length;j++)pixels[j]=rand()*2-1
 const motor=new Propellers(ctx,gain,noise)
 const tracks=await Promise.all(['swell','docks','halyards'].map(async(name,i)=>{
    const buffer=await clip(ctx,name),s=ctx.createBufferSource()
    const pan=ctx.createStereoPanner(),g=ctx.createGain()
    g.gain.value=0
    s.buffer=buffer;s.loop=true;s.connect(g);g.connect(pan);pan.connect(gain)
    s.start(0,[3.714,1.158,8.5][i])
    return {name,g,pan}
 }))
 const waves=ctx.createGain()
 waves.gain.value=.029;waves.connect(gain)
 for(const frequency of [300,1160]){
    const source=ctx.createBufferSource(),cut=ctx.createBiquadFilter()
    source.buffer=noise;source.loop=true;source.playbackRate.value=frequency===300?.611:.93
    cut.type='bandpass';cut.frequency.value=frequency;cut.Q.value=.74
    source.connect(cut);cut.connect(waves);source.start()
 }
 const shots=[[0,7.2,.81],[4.6,33.682,-1.91],[9.4,47.91,1.85],[14.1,84.51,-1.76],[18.7,126.482,.46],[26,41.776,-1.53]]
 const pass=t=>{
    const [start,time,yaw]=shots.findLast(([s])=>s<=t)
    const boat=crossingAt(t-start+time,t)
    motor.update(boat.speed)
    const env=shorelineMix('pier',boat.x,boat.z,boat.yaw+yaw)
    for(const {name,g,pan} of tracks){
      g.gain.setTargetAtTime(env[name],t,.414)
      pan.pan.setTargetAtTime(env.pan*(name==='swell'?.68:1),t,.139)
    }
    waves.gain.setTargetAtTime(.029+.009*Math.sin(t*.67)+.003*Math.sin(t*1.34),t,.42)
 }
 const pauses=Array.from({length:len*5-1},(_,i)=>ctx.suspend((i+1)/5))
 const rendered=ctx.startRendering()
 for(const [j,p] of pauses.entries()){
    await p;pass((j+1)/5);await ctx.resume()
 }
 const audio=await rendered
 const raw=new Float32Array(2*audio.length)
 for(let k=0;k<2;k++){
    const src=audio.getChannelData(k)
    for(let i=0;i<audio.length;i++)raw[i*2+k]=src[i]
 }
 const blob=new Blob([raw]),reader=new FileReader()
 await new Promise((ok,no)=>{reader.onload=ok;reader.onerror=no;reader.readAsDataURL(blob)})
 return reader.result.split(',')[1]
}
