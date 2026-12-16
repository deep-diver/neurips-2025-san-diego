// Stereo recording of the hall, a short passage of the in-app English
// commentary through the PA, then the sounds of the deck and promenade.
export async function conferenceMix(){
 const {clip}=await import('/src/foley.ts')
 const {PublicAddress}=await import('/src/pa.ts')
 const {random}=await import('/src/space.ts')
 const rng=random(5891),hz=48000,length=48
 const ctx=new OfflineAudioContext(2,hz*length,hz)
 const [voices,trainers,swell,docks,halyards,guide]=await Promise.all(
  ['hall','trainers','swell','docks','halyards','en/121422'].map(name=>clip(ctx,name)))
 const master=ctx.createGain()
 master.connect(ctx.destination)
 function curve(parameter,points){
   parameter.setValueAtTime(points[0][1],points[0][0])
   for(const [time,level] of points.slice(1))parameter.linearRampToValueAtTime(level,time)
 }
 curve(master.gain,[[0,0],[.462,.81],[46.812,.81],[48,0]])
 function stream(buffer,start,offset,duration,rate,pan,levels,cutoff){
    const voice=ctx.createBufferSource(),spatial=ctx.createStereoPanner()
    const gain=ctx.createGain(),filter=ctx.createBiquadFilter()
    voice.buffer=buffer;voice.playbackRate.value=rate
    spatial.pan.value=pan
    filter.type='lowpass';filter.Q.value=-3
    curve(gain.gain,levels)
    curve(filter.frequency,cutoff)
    voice.connect(filter);filter.connect(gain);gain.connect(spatial);spatial.connect(master)
    voice.start(start,offset,duration)
    return spatial
 }
 const indoor=[[0,.25],[4,.31],[4.8,.411],[14.93,.42],[15.56,.31],[19.2,.41],[23.73,.26],[24.74,.066],[27.8,.051],[30.9,.043],[36.54,.048],[37.1,.089],[41.85,.052],[42.57,0]]
 for(const p of indoor)p[1]*=.827
 const room=[[0,4980],[3.9,4462],[5,6844],[14.9,5650],[15.6,6642],[23.7,5160],[24.8,1490],[34.41,1270],[37.3,3050],[42.6,910]]
 stream(voices,0,0,44,1.018,.672,indoor,room)
 stream(voices,0,4,44,.97,-.698,indoor,room)
 const foot=(begin,count,period,level,pan=0,outside=false,soft=false)=>{
   let time=begin,previous=-1
   for(let i=0;i<count;i++){
      let p=Math.floor(rng()*4)
      if(p===previous)p=(p+1)%4
      previous=p
      const side=i%2?1:-1
      const slot=(outside?0:8)+2*p+(side>0?1:0)
      stream(trainers,time,slot*.45,.447,.933+.126*rng(),pan+.135*side,[[time,(.802+.294*rng())*level]],[[time,soft?1710:8580]])
      time+=period*(.962+.074*rng())
   }
 }
 foot(.21,7,.632,.242)
 foot(1.47,5,.552,.152,-.611)
 foot(4.52,6,.549,.219,.57,false,true)
 foot(8.56,4,.618,.182,-.54,false,true)
 foot(12.156,6,.512,.171,.325,false,true)
 foot(15.437,6,.674,.281)
 foot(16.17,3,.516,.175,-.732)
 foot(19.806,3,.701,.182)
 foot(23.5,2,.54,.147,.51)
 foot(24.688,5,.639,.096,.031,false,true)
 const stage=new PublicAddress(ctx,master)
 stage.volume.gain.value=1.054
 stage.filter.frequency.value=7810
 stage.panner.pan.value=-.152
 const line=ctx.createBufferSource()
 line.buffer=guide
 line.connect(stage.filter)
 // Cut at the silent gap between the opening questions and the third sentence.
 const guideInfo=await (await fetch('./data/guides.en.json')).json()
 const gap=guideInfo[121422].cues.find(([,start])=>guideInfo[121422].lines[0].slice(start).startsWith('On questions'))?.[0]
 if(!gap||gap<3||gap>5.71)throw Error('Check timing of the English opening')
 line.start(30.98,0,gap-.039)
 const ocean=[[36,0],[37.1,.158],[41.9,.178],[42.975,.77],[48,.731]]
 stream(swell,36,4.539,12,1,-.197,ocean,[[36,7420]])
 stream(halyards,36,7.651,12,1,.513,[[36,0],[37.7,.264],[41.7,.272],[42.83,.043]],[[36,6500]])
 stream(docks,36,9.213,12,1,.148,[[36,0],[37.45,.254],[41.8,.149],[43.8,.485]],[[36,7700]])
 foot(38.14,3,.614,.152,-.46,true)
 foot(42.54,7,.787,.303,.015,true)
 foot(43.49,5,.573,.236,.582,true)
 const rendered=await ctx.startRendering()
 const samples=new Float32Array(rendered.length*2)
 for(let i=0;i<2;i++){
    const track=rendered.getChannelData(i)
    for(let j=0;j<track.length;j++)samples[j*2+i]=track[j]
 }
 const blob=new Blob([samples]),reader=new FileReader()
 await new Promise((ok,no)=>{reader.onload=ok;reader.onerror=no;reader.readAsDataURL(blob)})
 return reader.result.split(',')[1]
}
