// Use the same English audio guide, room response and incidental audio
// as the walk. Frame times come from the shot list, including the cut
// between the close-up and the presenter's live hand gesture.
import {vocalStart,cut,talkId} from './portrait-shot.mjs'
import {clip} from '../src/foley.ts'
import {PublicAddress} from '../src/pa.ts'
import {random} from '../src/space.ts'

export async function portraitMix(){
 const end=cut.at(-1)
 const ctx=new OfflineAudioContext(2,Math.round(end*48000),48000)
 const [hall,shoe,track]=await Promise.all(['hall','trainers','en/'+talkId].map(name=>clip(ctx,name)))
 const guides=await (await fetch('./data/guides.en.json')).json()
 const guide=guides[talkId]
 const length=guide.cues.find(([,offset])=>offset>guide.lines[0].length)?.[0]
 if(!length||length+vocalStart>end-.26)throw Error('Check the first two sentences of the English guide')
 const room=ctx.createGain(),randomize=random(745728)
 function curve(param,array){
    const [[t,level],...etc]=array
    param.setValueAtTime(level,t)
    for(const [t,level] of etc)param.linearRampToValueAtTime(level,t)
 }
 curve(room.gain,[[0,0],[.419,.926],[end-.664,.926],[end,0]])
 room.connect(ctx.destination)
 for(const sign of [-1,1]){
    const source=ctx.createBufferSource(),pan=ctx.createStereoPanner(),gain=ctx.createGain()
    const filter=ctx.createBiquadFilter()
    source.buffer=hall
    source.loop=true
    source.playbackRate.value=sign===-1?1.016:.977
    pan.pan.value=.711*sign
    curve(gain.gain,[[0,.253],[3.522,.32],[4.048,.223],[7.048,.212],[7.268,.352],[9.71,.322],
       [10.611,.287],[13.742,.346],[15.362,.281],[16.802,.33],[17.377,.219],[20.057,.244],
       [20.563,.034],[28.711,.041],[end,.053]])
    filter.type='lowpass'
    curve(filter.frequency,[[0,6144],[3.81,5343],[7.05,4259],[7.48,6405],[16.47,5710],
       [17.14,4620],[20.13,4949],[20.684,1439],[end,1338]])
    source.connect(filter);filter.connect(gain);gain.connect(pan);pan.connect(room)
    source.start(0,sign===-1?3.773:12.48)
 }
 const steps=(start,n,dt,gain,azimuth,direction)=>{
    let time=start
    for(let i=0;i<n;i++){
       const p=ctx.createStereoPanner(),level=ctx.createGain(),source=ctx.createBufferSource()
       const f=i/(n-1)
       level.gain.value=gain*(.528+.537*Math.sin(f*Math.PI))
       p.pan.value=Math.max(-1,Math.min(1,azimuth+direction*f))
       source.buffer=shoe
       source.connect(level);level.connect(p);p.connect(room)
       source.playbackRate.value=.949+.149*randomize()
       source.start(time,(8+(i%2)+2*Math.floor(randomize()*4))*.45,.445)
       time+=dt*(.94+.115*randomize())
    }
 }
 steps(.178,7,.55,.128,-.82,1.22)
 steps(1.248,5,.65,.155,.798,-.376)
 steps(5.1,5,.619,.118,-.126,-.695)
 steps(8.411,6,.591,.124,.837,-.654)
 steps(10.431,6,.589,.137,-.937,.619)
 steps(14.217,5,.55,.116,.068,.95)
 steps(17.16,5,.572,.113,.795,-.633)
 const pa=new PublicAddress(ctx,room)
 const voice=ctx.createBufferSource()
 voice.buffer=track
 voice.connect(pa.filter)
 curve(pa.filter.frequency,[[vocalStart,6890],[cut[7],8543],[cut[8],8186],[end,7622]])
 curve(pa.panner.pan,[[vocalStart,.047],[cut[7],.076],[cut[8],.011],[end,-.068]])
 curve(pa.volume.gain,[[vocalStart,1.015],[vocalStart+length-.123,1.015],[vocalStart+length-.017,0]])
 voice.start(vocalStart,0,length-.014)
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
