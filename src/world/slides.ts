import {tr,english} from '../language'
import type {Guide,Poster,Talk} from '../program'
import {type Pen,mark,txt,wrap,typeface,display} from './signs'
import {schematic} from './figures'
import englishCards from '../../content/diagrams.en.json'
import tables from '../../content/diagrams.json'

const cards:Record<string,string[]>=english?englishCards:tables
const accents=['#4835c0','#057771','#a73654']
const ink='#151b37'
const editions=[tr("Question","연구 질문"),tr("Approach","접근 방법"),tr("Findings","주요 결과")]

/** A single canvas feeds all the screens in the room and the seat's
 * accessible enlargement. Repaint only when a chapter or illustration changes. */
export function guideSlide(c:Pen,t:Talk,g:Guide,part:number,paper?:Poster,art?:HTMLImageElement){
 const values=cards[t.id]
 const tone=accents[part]
 const accent=c.createLinearGradient(0,0,1600,0)
 accent.addColorStop(0,'#30246f');accent.addColorStop(.62,'#4734b5');accent.addColorStop(1,'#165893')
 c.save()
 c.fillStyle='#fafbff';c.fillRect(0,0,1600,900)
 c.fillStyle=accent;c.fillRect(0,0,1600,108)
 mark(c,86,54,37)
 txt(c,'NeurIPS  2025',152,56,39,790,'#fff','left',342,display)
 txt(c,'ORAL  '+t.session+t.room,508,56,32,600,'#e6e2fa')
 txt(c,tr("ENGLISH GUIDE    /    AI VOICE","한국어 해설    /    AI 음성"),1525,56,32,590,'#fff','right')
 const heading=t.track.startsWith('Position')&&part===2?tr("Proposal","저자 제안"):editions[part]
 txt(c,'0'+(part+1)+'    /    '+heading,87,173,36,750,tone)
 for(let i=0;i<3;i++){
   c.fillStyle=i<=part?tone:'#dce0ee';c.fillRect(1311+73*i,164,65,10)
 }
 let titleSize=68
 for(;titleSize>44;titleSize-=1){
  c.font='780 '+titleSize+'px '+typeface
  if(c.measureText(g.title).width<1440)break
 }
 txt(c,g.title,82,260,titleSize,780,ink,'left',1441)
 const body=g.lines[part]
 function lines(x:number,y:number,w:number,h:number,high:number){
   let px=high,out:string[]=[]
   while(px>=26){
     c.font='545 '+px+'px '+typeface
     out=wrap(c,body,w)
     if(out.length*px*1.4<h)break
     px--
   }
   const step=px*1.4
   for(const [i,s] of out.entries())txt(c,s,x,y+(i-(out.length-1)/2)*step,px,545,'#273154','left',w)
 }
 // Keep an even type size within a row, including longer English labels.
 let labelSize=40
 for(;labelSize>29;labelSize--){
    c.font='710 '+labelSize+'px '+typeface
    if(values.slice(0,3).every(v=>c.measureText(v.slice(v.indexOf(' ')+1)).width<=391))break
 }
 function concept(i:number,x:number,y:number,w:number,size:number){
   const val=values[i],at=val.indexOf(' ')
   schematic(c,val.slice(0,at),x,y,size,t.id+i)
   txt(c,val.slice(at+1),x,y+size*.49+.5*size*.16,part===1?labelSize:40,710,ink,'center',w)
 }
 function arrow(x:number,y:number,w:number){
   c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x+w/2,y)
   c.moveTo(x+w/2-w*.22,y-w*.196);c.lineTo(x+w/2,y);c.lineTo(x+w/2-w*.22,y+w*.196)
   c.strokeStyle='#929cb7';c.lineWidth=6;c.stroke()
 }
 c.fillStyle='#d8ddeb';c.fillRect(85,321,1430,2)
 if(part===0){
   if(art?.naturalWidth&&paper){
     lines(84,553,715,411,49)
     const fit=Math.min(671/art.naturalWidth,384/art.naturalHeight)
     const width=fit*art.naturalWidth,height=fit*art.naturalHeight
     const x=1180-width/2,y=527-height/2
     c.save()
     c.shadowColor='#12194333';c.shadowBlur=20;c.shadowOffsetY=8
     c.fillStyle='white';c.fillRect(x,y,width,height)
     c.restore()
     c.drawImage(art,x,y,width,height)
     c.strokeStyle='#a6afc6';c.lineWidth=1.7;c.strokeRect(x,y,width,height)
     txt(c,tr("Author poster    #","저자 포스터    #")+paper.number,1180,757,31,630,'#494b71','center')
   }else{
     lines(85,554,893,413,48)
     concept(0,1254,507,485,345)
   }
 }else if(part===1){
   for(let i=0;i<3;i++)concept(i,349+i*449,448,391,194)
   arrow(571,447,101);arrow(1020,447,101)
   lines(86,701,1425,184,41)
 }else{
   const emphasis=c.createLinearGradient(79,0,702,0)
   emphasis.addColorStop(0,'#302798');emphasis.addColorStop(1,tone)
   let big=136
   for(;big>51;big-=2){
     c.font='810 '+big+'px '+display
     if(c.measureText(values[3]).width<=661)break
   }
   c.fillStyle=emphasis;c.font='810 '+big+'px '+display;c.textAlign='center';c.textBaseline='middle'
   c.fillText(values[3],425,482,655)
   c.font='600 36px '+typeface
   const description=wrap(c,values[4],634)
   description.forEach((a,i)=>txt(c,a,424,628+(i-(description.length-1)/2)*49,36,600,'#494b71','center',644))
   c.fillStyle='#d8ddeb';c.fillRect(787,388,2,334)
   lines(838,553,676,431,45)
 }
 c.fillStyle='#d8ddeb';c.fillRect(85,803,1430,2)
 c.font='610 26px '+typeface
 if(c.measureText(t.title).width<=1198)txt(c,t.title,86,849,26,610,'#4c5773')
 else{
   c.font='610 24px '+typeface
   const lines=wrap(c,t.title,1188)
   lines.forEach((s,i)=>txt(c,s,86,849+(i-(lines.length-1)/2)*29,24,610,'#4c5773','left',1198))
 }
 txt(c,part===1?tr("Diagram","개념도"):tr("Paper summary","논문 요약"),1514,849,25,670,tone,'right')
 c.restore()
}
