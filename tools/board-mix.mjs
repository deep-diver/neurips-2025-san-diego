// The listener is within speaking distance of the presenter. Mix the
// local narration with quiet hall ambience and a short early reflection.
import {cut,talkId,vocalStart} from './board-shot.mjs'
import {clip} from '../src/foley.ts'
export async function boardMix(){
 const end=cut.at(-1)
 const ctx=new OfflineAudioContext(2,Math.round(end*48000),48000)
 const [hall,track]=await Promise.all(['hall','en/'+talkId].map(x=>clip(ctx,x)))
 if(vocalStart+track.duration>end-.184)throw Error('Incomplete poster narration')
 const master=ctx.createGain()
 master.gain.setValueAtTime(0,0)
 master.gain.linearRampToValueAtTime(.9,.349)
 master.gain.setValueAtTime(.9,end-.614)
 master.gain.linearRampToValueAtTime(0,end)
 master.connect(ctx.destination)
 for(const s of [-1,1]){
   const source=ctx.createBufferSource(),pan=ctx.createStereoPanner(),gain=ctx.createGain()
   const filter=ctx.createBiquadFilter()
   source.buffer=hall;source.loop=true;source.playbackRate.value=1+s*.022
   pan.pan.value=.729*s
   filter.type='lowpass';filter.frequency.value=3211
   gain.gain.value=.078
   source.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(master)
   source.start(0,s===1?6.973:15.372)
 }
 const speaker=ctx.createBufferSource()
 speaker.buffer=track
 const shift=ctx.createStereoPanner()
 shift.pan.value=-.117
 for(let i=1;i<cut.length-1;i++){
    shift.pan.setTargetAtTime([5,8].includes(i)?-.117:.0,cut[i],.049)
 }
 speaker.connect(shift);shift.connect(master)
 speaker.start(vocalStart)
 for(const [seconds,retention,position] of [[.014,.082,.329],[.037,.052,-.213]]){
   const delay=ctx.createDelay(),f=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
   delay.delayTime.value=seconds;gain.gain.value=retention;pan.pan.value=position
   f.type='lowpass';f.frequency.value=4270
   speaker.connect(delay);delay.connect(f);f.connect(gain);gain.connect(pan);pan.connect(master)
 }
 const out=await ctx.startRendering()
 const stereo=new Float32Array(out.length*2)
 for(let k=0;k<2;k++){
   const data=out.getChannelData(k)
   for(let j=0;j<data.length;j++)stereo[2*j+k]=data[j]
 }
 const reader=new FileReader()
 await new Promise((yes,no)=>{reader.onload=yes;reader.onerror=no;reader.readAsDataURL(new Blob([stereo]))})
 return reader.result.split(',')[1]
}
