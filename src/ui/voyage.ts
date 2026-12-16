import {tr} from '../language'
import {crossingDuration,farLanding,type Passage} from '../crossing'
import {destinations} from '../space'
import type {Venue} from '../venue'
import {$,action,duration,ic} from './dom'

export const voyageHTML=`<section id="voyage" class="glass" aria-label="${tr("Coronado ferry","코로나도 페리")}" hidden>
  <div class="crossing">
   ${ic('Ship',20)}
   <div><strong></strong><small></small></div>
  </div>
  <div class="helm">
   ${action('sail','Pause',tr("Pause ferry (Space)","운항 일시 정지 (Space)"),'throttle',17)}
   <button data-act="rate" class="rate" aria-label="${tr("Ferry speed","운항 속도")}" title="${tr("Ferry speed (1, 2, 3)","운항 속도 (1 · 2 · 3)")}">1×</button>
   <button data-act="watchBay" class="aim" aria-pressed="false" title="${tr("View the venue (R)","학회장 전망 카메라 (R)")}" aria-label="${tr("View the venue","학회장 전망 카메라")}">${ic('LocateFixed',18)}<span>${tr("Venue","학회장")}</span></button>
   <button data-act="watchIsland" class="aim island" aria-pressed="false" title="${tr("View Coronado (C)","코로나도 전망 카메라 (C)")}" aria-label="${tr("View Coronado","코로나도 전망 카메라")}">${ic('MapPin',18)}<span>${tr("Coronado","코로나도")}</span></button>
   <button data-act="disembark" class="leave" title="${tr("Return to the dock (Esc)","선착장으로 돌아가기 (Esc)")}">${tr("Disembark","하선")}</button>
  </div>
  <div class="elapsed"><div></div><i style="left:${100*farLanding/crossingDuration}%"></i></div>
</section>`

export class Voyage{
 private controls=$('#voyage')
 private destination=$('.crossing strong',this.controls)
 private clock=$('.crossing small',this.controls)
 private gauge=$('.elapsed div',this.controls)
 private pause=$('.throttle',this.controls)
 private rate=$('.rate',this.controls)
 private aim=$('[data-act="watchBay"]',this.controls)
 private island=$('.island',this.controls)
 private current=''
 private counter=-1
 constructor(private v:Venue){}
 show(){
   const r=this.v.passage
   this.controls.hidden=!r
   document.body.classList.toggle('sailing',!!r)
   if(r)this.update(r)
 }
 update(r:Passage){
   const key=r.direction+' '+r.rate+' '+r.paused+' '+r.watch+' '+r.landmark
   if(this.current!==key){
     this.current=key;this.counter=-1
     this.destination.textContent=r.direction
     this.pause.title=r.paused?tr("Resume ferry (Space)","운항 계속하기 (Space)"):tr("Pause ferry (Space)","운항 일시 정지 (Space)")
     this.pause.setAttribute('aria-label',this.pause.title)
     this.pause.innerHTML=ic(r.paused?'Play':'Pause',17)
     this.aim.setAttribute('aria-pressed',String(r.watch&&r.landmark==='bay'))
     this.island.setAttribute('aria-pressed',String(r.watch&&r.landmark==='coronado'))
     this.rate.textContent=r.rate+'×'
   }
   const n=Math.ceil((crossingDuration-r.time)/r.rate)
   if(this.counter!==n){
     this.clock.textContent=r.paused?tr("Ferry paused","운항 일시 정지"):duration(n)+(' '+tr("until return","후 선착장 복귀"))
     this.counter=n
   }
   this.gauge.style.transform='scaleX('+(r.time/crossingDuration).toFixed(5)+')'
 }
 command(name:string){
    const r=this.v.passage
    if(!r)return false
    switch(name){
      case 'watchBay':r.observe('bay');break
      case 'watchIsland':r.observe('coronado');break
      case 'sail':r.paused=!r.paused;break
      case 'normal':r.rate=1;break
      case 'twice':r.rate=2;break
      case 'quick':r.rate=4;break
      case 'rate':r.rate=r.rate===4?1:r.rate*2;break
      case 'disembark':void this.v.travel(destinations.landing);break
      default:return false
    }
    return true
 }
 hotkey(e:KeyboardEvent){
    const cmd=({Escape:'disembark',Space:'sail',KeyE:'disembark',KeyR:'watchBay',KeyC:'watchIsland',Digit1:'normal',Digit2:'twice',Digit3:'quick'} as Record<string,string>)[e.code]
    return !!cmd&&(e.repeat||this.command(cmd))
 }
}
