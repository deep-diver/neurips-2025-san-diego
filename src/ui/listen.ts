import {tr,narration} from '../language'
import {hasPoster,type Poster,type Talk} from '../program'
import {phraseAt} from '../voice'
import {deckFor} from '../decks'
import {SlideReader} from './deck'
import {chapter} from '../shows'
import {atPoster,destinations, type Position} from '../space'
import type {Venue} from '../venue'
import {ic, action, $, esc, duration, setBar} from './dom'
import {bookmark} from './catalog'
import {recording,posterSurface,Zoom} from './viewer'
import type {Library} from './library'
/** The commentary is local, with matching time-coded chapter boundaries on
 * the 3D projector. Original recordings always play on the conference site. */
export class Listening {
 readonly audio=new Audio()
 private back?:Position
 private sheet?:Zoom
 private deck?:SlideReader
 private readingPosition=new Map<number,number>()
 get readingSlides(){return !!this.deck}
 private lastSlide=-1
 private speed=1
 private index=0
 private caption=innerWidth<820
 private peers:Talk[]=[]
 private pausedByDialog=false
 private token=0
 private large=false
 private gain=.95
 private scrub?:HTMLInputElement
 private clock?:HTMLElement
 private line?:HTMLElement
 private prevTime=-1
 private finished=false
 private controlsTimer=0
 private suppress=false
 get current(){return this.v.showing}
 constructor(public host:HTMLElement,public v:Venue,public lib:Library){
  const el=this.audio
  this.v.commentary=el
  // During a talk the full projector can occupy the window. A single tap
  // restores controls without also leaving the enlarged view on touchscreens.
  host.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&(e.movementX||e.movementY))this.wake()})
  host.addEventListener('pointerdown',()=>{this.suppress=host.classList.contains('immersed');this.wake()})
  host.addEventListener('click',e=>{
    if(this.suppress&&e.detail>0){this.suppress=false;e.preventDefault();e.stopPropagation()}
  })
  host.addEventListener('focusin',()=>this.wake())
  host.addEventListener('focusout',()=>this.wake())
  host.addEventListener('pointerup',()=>this.wake())
  host.addEventListener('wheel',()=>this.wake(),{passive:true})
  window.addEventListener('keydown',e=>{if(this.current&&e.code!=='KeyV')this.wake()},true)
  el.preload='auto'
  el.addEventListener('timeupdate',()=>this.sync())
  el.addEventListener('play',()=>{this.finished=false;this.wake();this.drawState()})
  el.addEventListener('pause',()=>{this.wake();this.drawState()})
  el.addEventListener('ended',()=>{this.finished=true;this.drawState()})
  el.addEventListener('error',()=>{
    if(this.current)this.v.ontoast(tr("The audio could not load. You can still read the guide in the paper details.","해설을 열지 못했습니다. 논문 정보에서 해설 원고를 읽을 수 있습니다."))
  })
 }
 private wake(){
   clearTimeout(this.controlsTimer)
   this.host.classList.remove('immersed')
   if(this.audio.paused||!this.current)return
   this.controlsTimer=window.setTimeout(()=>{
     if(!this.current||this.audio.paused||this.host.querySelector(':focus-visible:not(.zoom-layer),.grabbing'))return
     if(matchMedia('(hover:hover)').matches&&this.host.querySelector('.transport:hover,.listening-top .glass:hover,.image-tools:hover'))return
     this.host.classList.add('immersed')
   },3350)
 }
 private get guide(){return this.current&&this.v.program.guides[this.current.id]}
 listen(t:Talk,offset=0,poster?:Poster,page?:number){
  const g=this.v.program.guides[t.id]
  if(!g){this.v.ontoast(tr("The English guide for this talk is unavailable.","이 발표의 한국어 해설을 준비 중입니다."));return}
  const v=this.v,a=this.audio,n=++this.token
  this.closeDeck()
  this.sheet?.dispose();this.sheet=undefined
  if(!!v.explanation!==!!poster)this.large=false
  this.back=poster?atPoster(poster.number):v.room===t.room&&!v.seated?v.position:!v.explanation&&this.current?.room===t.room&&this.back?this.back:destinations[t.room]
  if(v.locked)document.exitPointerLock()
  this.finished=false;this.lastSlide=-1;this.prevTime=-1
  this.pausedByDialog=false
  this.peers=poster?v.program.inSession(poster.session).flatMap(p=>{
     const talk=p.talk&&v.program.byTalk.get(p.talk)
     return talk&&v.program.guides[talk.id]?[talk]:[]
  }):v.program.inRoom(t.room,t.session)
  this.index=this.peers.findIndex(x=>x.id===t.id)
  this.lib.visit(poster??t)
  document.body.classList.add('seated')
  v.sit(t,poster)
  const depart=poster?tr("Back to poster","포스터로 돌아가기"):tr("Leave seat","자리에서 일어나기")
  const paper=poster?'p'+poster.id:'t'+t.id
  const topic=poster?'POSTER #'+poster.number:'ORAL '+t.session+t.room
  const slides=!poster&&deckFor(t.id)?action('toggle-deck','Presentation',tr("Browse author slides (S)","저자 슬라이드 보기 (S)"),'deck-toggle'):''
  const close=poster?action('portrait','UserRound',tr("See presenter up close (P)","발표자 가까이 보기 (P)"),'portrait'):''
  const notes=poster?tr("Paper and notes","논문과 메모"):tr("Paper and transcript","논문과 해설 원고")
  const previous=poster?tr("Previous poster guide","이전 포스터 해설"):tr("Previous talk in this session","같은 세션 이전 발표")
  const next=poster?tr("Next poster guide","다음 포스터 해설"):tr("Next talk in this session","같은 세션 다음 발표")
  this.host.classList.toggle('by-board',!!poster)
  this.host.hidden=false
  this.host.innerHTML=`<div class="stage-slide" ${poster?'':'data-act="enlarge"'} hidden></div>
   <div class="listening-top">
   <button class="glass depart" data-act="stand" aria-label="${depart} (Esc)">${ic('ArrowLeft',19)}<span>${depart}</span><kbd>Esc</kbd></button>
   <div class="player-actions glass">${recording(t,'stream')}${slides}${action('enlarge','Expand',tr("Enlarge screen (Z)","해설 화면 확대 (Z)"),'enlarge')}${close}${action('paper:'+paper,'FileText',notes)}${bookmark(poster??t,this.lib)}</div></div>
   <div class="underline" hidden></div>
   <div class="transport guide-player glass">
   <div class="music"><span class="voice-logo">${ic('Headphones',21)}</span><div class="track"><span>${topic}　${tr("·　English guide","·　한국어 해설")}　<span class="ai-tag">${tr("AI voice","AI 합성 음성")}</span></span><b>${esc(g.title)}</b></div>
   <div class="main-keys">${action('skipback','SkipBack',previous,'',18)}${action('play','Play',tr("Play the guide","해설 재생"),'big-play',20)}${action('skipforward','SkipForward',next,'',18)}</div>
   <div class="extras"><button type="button" data-act="speed" title="${tr("Playback speed","재생 속도")}">1×</button><button data-act="cc" title="${tr("English captions","한국어 자막")}" aria-pressed="${this.caption}">CC</button><label class="soundbar">${ic('Volume2',16)}<input type="range" min="0" max="1" step=".05" value="${this.gain}" aria-label="${tr("Guide volume","해설 음량")}" id="gain"></label></div>
   </div>
   <div class="chapters" hidden>${[tr("Question","연구 질문"),tr("Approach","접근 방법"),t.track.startsWith('Position')?tr("Proposal","저자 제안"):tr("Findings","주요 결과")].map((name,i)=>'<button data-act="chapter'+i+'">'+duration(g.times[i])+'　'+name+'</button>').join('')}</div>
   <div class="seek">
   <small id="elapsed">0:00</small><input aria-label="${tr("Playback position","해설 재생 위치")}" id="scrub" type="range" min="0" max="${g.length}" step=".01" value="0"><small>${duration(g.length)}</small></div>
   </div>`
  this.line=$('.underline',this.host);this.line.hidden=!this.caption
  this.clock=$('#elapsed',this.host)
  const scrub=this.scrub=$<HTMLInputElement>('#scrub',this.host)
  scrub.addEventListener('input',()=>{a.currentTime=+scrub.value;this.sync(true)})
  const gain=$<HTMLInputElement>('#gain',this.host);setBar(gain)
  gain.addEventListener('input',()=>{a.volume=this.gain=+gain.value;setBar(gain)})
  $('[data-act=speed]',this.host).textContent=this.speed+'×'
  a.pause();a.src=narration(t.id);a.volume=this.gain;a.playbackRate=this.speed
  if(offset>0&&offset<g.length-.7)a.currentTime=offset
  this.screen()
  this.sync(true)
  this.drawState()
  if(page!==undefined&&this.slides(page))return
  a.play().catch(()=>{if(n===this.token){this.v.ontoast(tr("Press play to start the guide.","재생 버튼을 누르면 해설이 시작됩니다."));this.drawState()}})
 }
 private closeDeck(){
  if(!this.deck)return
  this.readingPosition.set(this.deck.talk.id,this.deck.page)
  this.deck.dispose();this.deck=undefined
 }
 slides(page?:number){
  const t=this.current,deck=t&&deckFor(t.id)
  if(!t||!deck||this.v.explanation)return false
  if(this.deck){if(page!==undefined)this.deck.go(page);return true}
  const resume=!this.audio.paused
  this.pause()
  this.deck=new SlideReader(this.host,this.v,t,deck,page??this.readingPosition.get(t.id)??1,resume)
  this.screen()
  return true
 }
 private backToGuide(play:boolean){
  if(!this.deck)return
  this.closeDeck()
  if(this.line)this.line.hidden=!this.caption
  this.sync(true)
  this.screen()
  if(play)void this.audio.play().catch(()=>this.drawState())
 }
 private screen(){
  const frame=$('.stage-slide',this.host)
  const button=$('.enlarge',this.host)
  const chapterBar=$('.chapters',this.host)
  frame.hidden=!this.large
  chapterBar.hidden=!this.large||!!this.deck
  this.host.classList.toggle('focused',this.large)
  button.setAttribute('aria-pressed',String(this.large))
  const tour=this.v.explanation
  button.title=tour?(this.large?tour.portrait?tr("Return to presenter (Z)","발표자로 돌아가기 (Z)"):tr("Return to the board (Z)","보드로 돌아가기 (Z)"):
    hasPoster(tour.paper)?tr("Enlarge poster (Z)","포스터 크게 보기 (Z)"):tr("Read abstract (Z)","초록 읽기 (Z)")):
    this.large?tr("Return to seat view (Z)","객석에서 보기 (Z)"):tr("Enlarge screen (Z)","해설 화면 확대 (Z)")
  button.setAttribute('aria-label',button.title)
  button.innerHTML=ic(this.large?'Minimize':'Expand',19)
  if(this.deck)return
  if(tour){
    const camera=$('.portrait',this.host)
    const close=tour.portrait&&!this.large
    camera.setAttribute('aria-pressed',String(close))
    camera.title=close?tr("Show the whole board (P)","포스터와 발표자 보기 (P)"):tr("See presenter up close (P)","발표자 가까이 보기 (P)")
    camera.setAttribute('aria-label',camera.title)
    if(this.large&&!frame.firstElementChild){
      const p=tour.paper
      frame.innerHTML=posterSurface(p,true)
      if(hasPoster(p))this.sheet=new Zoom(frame,p)
      else{
         const body=$('.abstract-text',frame)
         void this.v.program.abstract(p).then(content=>body.textContent=content)
      }
    }
    return
  }
  const screen=this.current&&this.v.projectors.canvas(this.current.room)
  if(screen&&this.large){
    screen.setAttribute('aria-label',this.guide?.title??tr("Presentation screen","발표 화면"))
    const text=document.createElement('p');text.className='slide-summary'
    const g=this.guide
    if(g)text.textContent=g.lines[Math.max(0,this.lastSlide)]
    frame.replaceChildren(screen,text)
  }
 }
 private drawState(){
  if(!this.current)return
  const b=$('.big-play',this.host)
  b.title=this.finished?tr("Replay from the start","처음부터 다시 듣기"):this.audio.paused?tr("Play","재생"):tr("Pause","일시 정지")
  b.setAttribute('aria-label',b.title)
  b.innerHTML=ic(this.finished?'RotateCcw':this.audio.paused?'Play':'Pause',20)
 }
 sync(force=false){
  const t=this.current,g=this.guide
  if(!t||!g||this.deck||!this.clock||!this.scrub||!this.line)return
  const now=this.audio.currentTime||0
  if(!force&&Math.abs(now-this.prevTime)<.036)return
  this.prevTime=now
  this.scrub.value=String(now);setBar(this.scrub)
  this.clock.textContent=duration(now)
  const part=chapter(g,now)
  if(part!==this.lastSlide||force){
    if(!this.v.explanation)this.v.projectors.redraw(t.room,part)
    const summary=this.host.querySelector('.slide-summary')
    if(summary)summary.textContent=g.lines[part]
    $('.chapters',this.host).querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===part)))
    this.lastSlide=part
  }
  const line=phraseAt(g,now)
  if(this.line.textContent!==line)this.line.textContent=line
 }
 popup(open:boolean){
  if(!this.current)return
  if(open){
    if(!this.audio.paused){this.pausedByDialog=true;this.audio.pause()}
  }else if(this.pausedByDialog){
    this.pausedByDialog=false
    void this.audio.play().catch(()=>{})
  }
 }
 pause(){this.pausedByDialog=false;this.audio.pause()}
 stop(){
  if(!this.current)return
  this.token++;this.pause()
  clearTimeout(this.controlsTimer)
  this.closeDeck()
  this.sheet?.dispose();this.sheet=undefined
  this.host.hidden=true;this.host.innerHTML='';this.large=false;this.host.classList.remove('focused','immersed','by-board')
  document.body.classList.remove('seated')
  this.v.stand(this.back??destinations[this.current.room])
  this.audio.removeAttribute('src');this.audio.load()
  this.back=this.scrub=this.line=this.clock=undefined
 }
 handle(act:string){
   if(!this.current)return false
   const a=this.audio
   if(this.deck){
      switch(act){
       case 'toggle-deck':this.backToGuide(this.deck.resume);return true
       case 'resume-guide':case 'play':this.backToGuide(true);return true
       case 'prev-slide':case 'rewind':this.deck.turn(-1);return true
       case 'next-slide':case 'advance':this.deck.turn(1);return true
       case 'first-slide':this.deck.go(1);return true
       case 'last-slide':this.deck.go(Number.MAX_SAFE_INTEGER);return true
       case 'cc':case 'chapter0':case 'chapter1':case 'chapter2':return true
      }
   }
   switch(act){
    case 'toggle-deck':return this.slides()
    case 'controls':
      if(this.host.classList.contains('immersed'))this.wake()
      else{clearTimeout(this.controlsTimer);this.host.classList.add('immersed')}
      break
    case 'stand':this.stop();break
    case 'portrait':{
      const tour=this.v.explanation
      if(!tour)return false
      this.v.posterCamera(this.large||!tour.portrait)
      this.large=false;this.screen();break
    }
    case 'magnify-sheet':case 'shrink-sheet':case 'fit-sheet':{
      const sheet=this.deck?.zoom??this.sheet
      if(!this.large||!sheet)return false
      if(act==='fit-sheet')sheet.fit()
      else sheet.by(act==='magnify-sheet'?1.37:1/1.37)
      break
    }
    case 'enlarge':this.large=!this.large;this.screen();break
    case 'chapter0':case 'chapter1':case 'chapter2':a.currentTime=this.guide!.times[Number(act.at(-1))];this.sync(true);break
    case 'play':if(a.paused)void a.play().catch(()=>{});else a.pause();break
    case 'speed':{
      const rates=[1,1.15,1.3,1.5,.85]
      this.speed=rates[(rates.indexOf(this.speed)+1)%rates.length];a.playbackRate=this.speed
      $('[data-act=speed]',this.host).textContent=this.speed+'×';break
    }
    case 'cc':
      this.caption=!this.caption;this.line!.hidden=!this.caption
      $('[data-act=cc]',this.host).setAttribute('aria-pressed',String(this.caption));this.sync(true);break
    case 'skipback':case 'skipforward':{
      const next=this.peers[(this.index+(act==='skipback'?-1:1)+this.peers.length)%this.peers.length]
      const board=this.v.explanation&&next.poster?this.v.program.byId.get(next.poster):undefined
      const close=this.v.explanation?.portrait
      this.listen(next,0,board)
      if(board&&close){this.v.posterCamera(true);this.screen()}
      break
    }
    case 'rewind':a.currentTime=Math.max(0,a.currentTime-5);this.sync(true);break
    case 'advance':a.currentTime=Math.min(a.duration||0,a.currentTime+5);this.sync(true);break
    default:return false
   }
   return true
 }
}
