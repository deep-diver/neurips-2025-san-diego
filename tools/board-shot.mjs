// A continuous, unabridged in-engine demonstration. The figures in the
// reading shots are static details of the submitted poster. The animated
// guest is the application's fictional presenter.
import {phraseAt} from '../src/voice.ts'
import {localPoster} from '../src/program.ts'
export const cut=[0,6.48,9.94,14.57,20.21,23.89,27.82,31.27,34.18,38.8]
export const vocalStart=.45
export const talkId=118938
const images=[
  [2,241,72,313,194],
  [4,205,269,193,173],
  [7,398,269,159,173]
]
const control='#141421'
const white='#f7f6fc',muted='#dcdcea'
const regular='Inter Variable',heading='Manrope Variable'
function pill(ctx,x,y,w,h,r){
   ctx.beginPath();ctx.roundRect(x,y,w,h,r)
   ctx.fillStyle='rgba(14,15,30,.842)';ctx.fill()
   ctx.strokeStyle='rgba(226,231,255,.21)';ctx.lineWidth=1.5;ctx.stroke()
}
export async function boardCameras(v,c,hz){
 const {lens,program}=v
 const talk=program.byTalk.get(talkId),p=program.byId.get(talk.poster)
 const guide=program.guides[talkId]
 const clock={paused:false,currentTime:0}
 if(!p.cached||p.number!==4210||v.voice.stride!==6)throw Error('Expected the local sheet and aligned voice')
 const sheet=new Image();sheet.src=localPoster(p)
 await sheet.decode()
 await document.fonts.load('650 36px "'+regular+'"')
 await document.fonts.load('780 38px "'+heading+'"')
 let current=-1,display=0,voiceTime=0
 const run=lens.composer.render.bind(lens.composer)
 lens.composer.render=()=>run(1/hz)
 lens.focusOnZoom=true
 v.daylight='cloud'
 v.commentary=clock
 v.sit(talk,p)
 function crop(ctx,box){
   const [,x,y,w,h]=box,scale=sheet.naturalWidth/890
   ctx.fillStyle=control
   ctx.fillRect(0,0,1920,1080)
   const fit=Math.min(1638/w,769/h)
   const width=w*fit,height=h*fit
   const x0=960-width*.5,y0=521-height*.5
   ctx.fillStyle='white'
   ctx.beginPath();ctx.roundRect(x0-8,y0-8,width+16,height+16,22);ctx.fill()
   ctx.drawImage(sheet,x*scale,y*scale,w*scale,h*scale,x0,y0,width,height)
 }
 function title(ctx,box){
   if(!box)pill(ctx,39,35,519,63,17)
   ctx.textAlign='left';ctx.textBaseline='middle'
   ctx.font='730 22px "'+regular+'"'
   ctx.fillStyle='#c0b1ff';ctx.fillText('POSTER #4210',62,67)
   ctx.fillStyle=white;ctx.fillText('PlayerOne',250,67)
   ctx.fillStyle=muted;ctx.font='510 22px "'+regular+'"'
   ctx.fillText('AI narration',397,67)
   if(box){
      ctx.font='710 31px "'+heading+'"'
      ctx.textAlign='right';ctx.fillStyle=white
      ctx.fillText('PlayerOne: Egocentric World Simulator',1860,69)
   }
 }
 function subtitle(ctx,box){
   const text=phraseAt(guide,voiceTime)
   ctx.font='582 37px "'+regular+'"'
   const width=ctx.measureText(text).width
   if(!box)pill(ctx,960-width/2-32,944,width+64,80,17)
   ctx.fillStyle=white;ctx.textAlign='center'
   ctx.fillText(text,960,985)
 }
 return {boundaries:cut,render(index,t,u,world){
    if(index!==current){
       v.posterCamera([1,3,6].includes(index))
       lens.focus.valid=false
       lens.temporal.reset()
       current=index
    }
    display=world
    voiceTime=clock.currentTime=Math.max(0,world-vocalStart)
    v.draw((32.33+world)*1000)
 },overlay(ctx){
    const box=images.find(a=>a[0]===current)
    if(box)crop(ctx,box)
    title(ctx,box)
    if(voiceTime>0&&voiceTime<guide.length-.548)subtitle(ctx,box)
    let fade=Math.max(0,1-display/.28,1-(cut.at(-1)-display)/.55)
    if(fade>0){ctx.fillStyle='rgba(8,9,15,'+fade+')';ctx.fillRect(0,0,1920,1080)}
 }}
}
