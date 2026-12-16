import {rooms,type Program,type Room,type Session,type Talk,type Guide} from './program'

export const chapter=(g:Guide,time:number)=>time<0?-1:time>=g.times[2]?2:time>=g.times[1]?1:0
export const introSeconds=3.8

/** Only the room being visited runs a clock. Time stops for dialogs, seat
 * playback, and hidden tabs. There is no dependency on a live event server. */
export class RoomShows {
 readonly topics=new Map<Room,Talk>()
 private current?:Talk
 private held?:Room
 private time=-introSeconds
 private queue:Talk[]=[]
 constructor(public program:Program,private paint:(r:Room,part:number)=>void){}
 get elapsed(){return this.time}
 get talk(){return this.current}
 get part(){
   const g=this.current&&this.program.guides[this.current.id]
   return g?chapter(g,this.time):-1
 }
 setSession(session:Session){
   this.held=this.current=undefined
   for(const r of rooms){
     const first=this.program.inRoom(r,session)[0]
     if(first)this.topics.set(r,first)
     else this.topics.delete(r)
     this.paint(r,-1)
   }
 }
 select(t:Talk){
   if(this.current?.room===t.room)this.current=undefined
   this.held=undefined
   this.topics.set(t.room,t)
   this.paint(t.room,-1)
 }
 /** Leaving a seat explicitly silences the PA until the next room entry. */
 hold(room:Room){
   this.current=undefined
   this.held=room
   this.paint(room,-1)
 }
 advance(room:Room|undefined,dt:number){
   if(this.held!==room)this.held=undefined
   const t=room&&this.topics.get(room)
   if(!t||this.held||!this.program.guides[t.id]){
     this.current=undefined
     return
   }
   if(t!==this.current){
     this.queue=this.program.inRoom(t.room,t.session).filter(p=>!!this.program.guides[p.id])
     this.time=-introSeconds
     this.current=t
     this.paint(t.room,-1)
     return
   }
   const was=this.part
   this.time+=Math.max(0,dt)
   if(this.time>=this.program.guides[t.id].length){
     const next=this.queue[(this.queue.indexOf(t)+1)%this.queue.length]
     this.topics.set(t.room,next)
     this.current=next;this.time=-introSeconds
     this.paint(t.room,-1)
   }else if(was!==this.part)this.paint(t.room,this.part)
 }
}
