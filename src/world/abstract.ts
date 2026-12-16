import qrCode from 'qrcode-generator'
import {eventURL,type Poster} from '../program'
import {mark,txt,typeface,wrap,type Pen} from './signs'
import {painter} from './build'

const accents=['#2d397d','#106381','#293e63','#672d62','#285445','#864237','#274f7d']
const black='#111528',paper='#fefdfb'
const codes=new Map<number,HTMLCanvasElement>()
function qr(p:Poster){
 const old=codes.get(p.id)
 if(old)return old
 const data=qrCode(0,'M')
 data.addData(eventURL(p));data.make()
 const size=data.getModuleCount()
 const tile=painter(size+8,size+8,(c,w,h)=>{
   c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#111322'
   for(let j=0;j<size;j++)for(let i=0;i<size;i++)if(data.isDark(j,i))c.fillRect(i+4,j+4,1,1)
 })
 if(codes.size>80)codes.delete(codes.keys().next().value!)
 codes.set(p.id,tile)
 return tile
}

// A mounted abstract is deliberately labelled. It doesn't stand in for
// an author-designed poster in the catalogue or the original-image link.
export function abstractCard(c:Pen,w:number,h:number,p:Poster,description:string){
 c.save()
 c.scale(w/960,h/525)
 const accent=accents[p.id%accents.length],band=p.id%4===1
 c.fillStyle=paper;c.fillRect(0,0,960,525)
 c.fillStyle=accent;c.fillRect(0,0,960,band?134:8)
 const track=p.topic||p.track||'San Diego Poster Session'
 const authors=p.authors.split(' · ')
 const names=authors.slice(0,9).join(', ')+(authors.length>9?'  et al.':'')
 let title=p.title.replace(/\$(.*?)\$/g,'$1'),size=35
 let lines:string[]
 do{
   c.font='730 '+size+'px '+typeface
   lines=wrap(c,title,872)
   if(lines.length<=2||size<=23)break
   size-=2
 }while(true)
 const titleColor=band?'#fff':black
 if(lines.length>3)lines=[lines[0],lines[1],lines.slice(2).join(' ')]
 const step=lines.length<3?size*1.123:26
 lines.forEach((line,i)=>txt(c,line,34,57+(i-(lines.length-1)*.5)*step,size,730,titleColor,'left',891))
 txt(c,names,35,110,17,510,band?'#ece9fd':'#414959','left',892)
 c.fillStyle=accent;c.fillRect(33,135,894,2)
 c.fillStyle=accent+'10';c.fillRect(742,153,186,329)
 const accentTitle=p.id===122014?'Research summary':'Abstract'
 txt(c,accentTitle,34,166,23,746,accent)
 txt(c,track,712,166,16,603,accent,'right',488)
 if(description){
   let font=16
   let body:string[]=[]
   let rows=0
   const copy=description.replace(/\s+/g,' ').trim()
   do{
     c.font='435 '+font+'px '+typeface
     body=wrap(c,copy,326)
     rows=Math.ceil(body.length*.5)
     if(rows*font*1.321<=285||font<=10)break
     font-=.75
   }while(true)
   rows=Math.min(rows,Math.floor(285/(font*1.321)))
   for(let j=0;j<Math.min(body.length,2*rows);j++){
     const line=body[j]+(j===2*rows-1&&body.length>2*rows?'…':'')
     txt(c,line,34+352*Math.floor(j/rows),201+(j%rows)*font*1.321,font,435,black,'left',328)
   }
   c.save()
   c.imageSmoothingEnabled=false
   c.drawImage(qr(p),764,267,140,140)
   c.restore()
   txt(c,'NeurIPS.cc',835,426,15,680,black,'center')
   txt(c,'Conference record',835,449,13,580,accent,'center')
 }else if(w<200){
   // At the atlas scale only, show two grey text blocks until a nearby
   // board acquires the actual copy. No generated research text is used.
   c.fillStyle='#70767c91'
   for(let col=0;col<2;col++)for(let j=0;j<16;j++){
     c.fillRect(34+col*352,198+j*17,(j+col)%6===4?225:324,6)
   }
 }else txt(c,track,34,277,23,530,'#3f4f70','left',667)
 txt(c,'SESSION '+p.session,835,186,16,710,accent,'center')
 txt(c,String(p.number),835,230,44,710,black,'center')
 c.fillStyle=accent;c.fillRect(0,491,960,34)
 if(w>320)mark(c,47,508,12)
 txt(c,'NeurIPS   2025     /     SAN DIEGO',67,508,13,690,'#fefefe')
 txt(c,p.id===122014?'JOURNAL ARTICLE SUMMARY':p.image?'PAPER INFORMATION':'ABSTRACT CARD',921,508,13,700,'#fefefe','right')
 c.restore()
}
