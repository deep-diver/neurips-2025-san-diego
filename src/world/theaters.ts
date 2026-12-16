import {slideBox} from '../decks'
import {house} from './ballrooms'
import {seats} from './chairs'
import {production,roomData,satelliteX} from './production'
import {roomName,posterURL, type Program,type Talk,type Room, type Session} from '../program'
import {RoomShows} from '../shows'
import {guideSlide} from './slides'
import {PI,type Building,type Theater,painter,texture} from './build'
import {positionInRoom,roomYaw, type Position} from '../space'
import {mark,fullLogo,graphic,txt,wrap,typeface,display, type Pen} from './signs'

export function watchSpot(r:Room,aspect:number):Position{
 const {screen,sw,sy}=roomData(r)
 const front=Math.max((sw*.5)/(Math.tan(28*PI/180)*Math.max(.57,aspect)*.66),sw*1.01)
 const z=screen+Math.min(front,r==='A'?46:24)
 const pos=positionInRoom(r,r==='A'?satelliteX:0,z)
 return {floor:r==='A'?'ground':'upper',...pos,yaw:roomYaw(r)-(r==='A'?Math.atan2(2.265,z-screen):0),pitch:Math.atan2(sy-1.29,z-screen)-.037}
}
export function theaters(b:Building){
 const rooms:Room[]=b.floor==='ground'?['A']:['B','C','D','E']
 for(const r of rooms){
  const big=r==='A'
  const origin=positionInRoom(r,0,0)
  const k=b.section(p=>big?p.x<-78:(Math.abs(p.z-origin.z)<24&&Math.sign(p.x)===Math.sign(origin.x)&&Math.abs(p.x)>16))
  k.group.position.set(origin.x,0,origin.z)
  k.group.rotation.y=roomYaw(r)
  house(k,r);production(k,r);seats(k,r)
  k.finish()
 }
}

export function titleSlide(c:Pen,t:Talk,w:number,h:number){
 const scale=w/1600;c.save();c.scale(scale,scale)
 graphic(c,1600,900)
 mark(c,124,104,53)
 txt(c,'NeurIPS 2025',222,101,56,725,'#fff','left',530,display)
 txt(c,'ORAL  '+t.session+t.room+'    /    '+roomName[t.room],1512,103,36,620,'#eadbff','right',743)
 c.fillStyle='#ffffff73';c.fillRect(80,191,1440,2)
 let size=86,lines:string[]=[]
 do{
  c.font='735 '+size+'px '+typeface;lines=wrap(c,t.title,1418);if(lines.length<=3||size<=58)break
  size-=4
 }while(true)
 const block=lines.length*(size*1.171)
 lines.forEach((line,i)=>txt(c,line,83,412-block/2+size*.47+i*size*1.171,size,735,'#fff','left',1438))
 const authors=t.authors.split(' · ')
 c.font='540 35px '+typeface
 const show=wrap(c,authors.slice(0,10).join('   ·   ')+(authors.length>10?'   et al.':''),1400)
 show.slice(0,2).forEach((l,i)=>txt(c,l,87,663+i*47,35,540,'#f1eaff','left',1410))
 txt(c,'SAN DIEGO    /    DEC '+t.day+'    •    '+t.start+' – '+t.end+'  PST',86,820,32,590)
 if(t.award)txt(c,t.award.toUpperCase(),1512,818,35,720,'#ffe7b4','right',584)
 c.restore()
}
export class Projectors {
 byRoom=new Map<Room,Theater>()
 readonly shows:RoomShows
 get topics(){return this.shows.topics}
 private paperArt=new Map<Room,{id:number;image:HTMLImageElement}>()
 private last=new Map<Room,string>()
 constructor(public program:Program){
   this.shows=new RoomShows(program,(r,part)=>this.redraw(r,part))
 }
 install(b:Building){
  for(const s of b.theaters){
   this.byRoom.set(s.room,s)
   const canvas=painter(1600,900,()=>{})
   const map=texture(canvas)
   for(const m of s.screens){m.map?.dispose();m.map=map;m.needsUpdate=true}
   this.redraw(s.room)
  }
 }
 setSession(session:Session){this.shows.setSession(session)}
 set(t:Talk){this.shows.select(t)}
 canvas(r:Room){return this.byRoom.get(r)?.screens[0].map?.image as HTMLCanvasElement|undefined}
 project(t:Talk,page:number,image:HTMLImageElement){
   const r=t.room,stage=this.byRoom.get(r),canvas=this.canvas(r)
   if(!stage||!canvas||this.topics.get(r)?.id!==t.id||!image.naturalWidth)return
   // Invalidate any pending cover image from the narrated introduction.
   this.last.set(r,'deck-'+t.id+'-'+page)
   const c=canvas.getContext('2d')!
   c.fillStyle='#080914';c.fillRect(0,0,canvas.width,canvas.height)
   c.imageSmoothingQuality='high'
   c.drawImage(image,...slideBox(image.naturalWidth,image.naturalHeight,canvas.width,canvas.height))
   stage.caption?.(t,this.program.guides[t.id],-1)
   stage.screens[0].map!.needsUpdate=true
 }
 redraw(r:Room,part=-1){
  const s=this.byRoom.get(r)
  if(!s)return
  const t=this.topics.get(r)
  const key=(t?.id||0)+'-'+part
  if(this.last.get(r)===key)return
  this.last.set(r,key)
  s.caption?.(t,t?this.program.guides[t.id]:undefined,part)
  const map=s.screens[0].map!,el=map.image as HTMLCanvasElement
  const c=el.getContext('2d')!
  c.clearRect(0,0,1600,900)
  if(!t){
   graphic(c,1600,900);fullLogo(c,800,226,775,'white')
   txt(c,roomName[r],800,499,103,710,'#fff','center')
   txt(c,'Session break',800,665,59,550,'#eee','center')
  }else if(part<0||!this.program.guides[t.id]){
   titleSlide(c,t,1600,900)
  }else{
   const paper=part===0&&t.poster?this.program.byId.get(t.poster):undefined
   let art=this.paperArt.get(r)
   if(paper&&(paper.cached||paper.preview)&&art?.id!==paper.id){
     const image=new Image()
     art={id:paper.id,image};this.paperArt.set(r,art)
     image.onload=()=>{
       if(this.last.get(r)!==key)return
       this.last.delete(r);this.redraw(r,part)
     }
     image.src=posterURL(paper,!paper.cached)
   }
   guideSlide(c,t,this.program.guides[t.id],part,paper,paper&&art?.id===paper.id?art.image:undefined)
  }
  map.needsUpdate=true
 }
}
