import {rememberVisit,resumeVisit} from './switch'
import {language,chooseLanguage,tr} from '../language'
import {atPoster, clamp, destinations, stairsPoint, type Floor, type LocationID, type Position} from '../space'
import {hasPoster, dayString, eventURL, isTalk, paperKey, roomName, type Poster, type Room, type Session, type Talk} from '../program'
import {type Focus, type Venue} from '../venue'
import type {Quality} from '../world/lighting'
import {$, $$, action, duration, esc, ic, kbd, num, setBar, type Work, webkitPlayer} from './dom'
import {receptions,serviceLine} from '../reception'
import {isDaylight} from '../world/sky'
import {Voyage} from './voyage'
import {shell, calendar, prefs} from './chrome'
import {CatalogPane, bookmark, type Page} from './catalog'
import {floorPlan, MiniMap} from './map'
import {outdoors} from './waterfront-map'
import {bindReader, readerHTML, type Zoom} from './viewer'
import {Library, read, save} from './library'
import {Listening} from './listen'
import {deckFor} from '../decks'
import {Exhibition} from './expo'
import {boothMap,boothLabel} from '../exhibitors'

type View='plan'|'prefs'|'schedule'|'list'|'read'|'exhibitors'
type Pane={kind:View,paper?:Work}
type Target={dest:Position;name:string;label?:LocationID;paper?:Work}
const resolve=(p:Work):Target=>isTalk(p)?{dest:destinations[p.room],name:(tr("Room","발표실")+' ')+p.room,label:p.room,paper:p}:{dest:atPoster(p.number),name:tr("Poster #"+p.number,'#'+p.number+" 포스터"),label:'posters',paper:p}
const at=(k:LocationID):Target=>({dest:destinations[k],name:destinations[k].name,label:k})
export class Interface {
 private lib:Library
 private catalog:CatalogPane
 private expo:Exhibition
 private player:Listening
 private dialog:HTMLDialogElement
 private mini:MiniMap
 private voyage:Voyage
 private prompt:HTMLElement
 private cal:HTMLElement
 private hint:HTMLElement
 private trip:HTMLElement
 private here:HTMLElement
 private target!:Target
 private backdrop=false
 private fromVideo?:Position
 private lastDialog=false
 private stack:Pane[]=[]
 private toastTimer=0
 private zoom?:Zoom
 private last='-'
 private lastName=''
 private skipIntro=false
 private errorShown=false
 private get pane(){return this.stack[this.stack.length-1]}
 private get paper(){return this.pane?.paper}
 private get program(){return this.v.program}
 private byKey(k:string){return this.program.find(k)!}
 constructor(public v:Venue){
   $('#app').innerHTML=shell
   this.lib=new Library(v.program);this.catalog=new CatalogPane(v.program,this.lib)
   this.expo=new Exhibition(v.program)
   this.player=new Listening($('#watch'),v,this.lib)
   this.dialog=$<HTMLDialogElement>('#window')
   this.voyage=new Voyage(v)
   this.mini=new MiniMap($<HTMLCanvasElement>('#radar'))
   this.prompt=$('#context');this.cal=$('#cal');this.hint=$('#guide');this.trip=$('#trip');this.here=$('#here')
   v.lens.stabilize=read('stabilize',true)
   v.lens.focusOnZoom=read('focusOnZoom',true)
   v.bob=read('bob',!matchMedia('(prefers-reduced-motion:reduce)').matches)
   v.sensitivity=read('sensitivity',1)
   v.daylight=read('daylight','auto')
   v.sound.volume=read('volume',.65);v.sound.mute=read('muted',false)
   v.sound.broadcast=read('broadcast',true)
   this.bind()
   $('#perf').hidden=!read('fps',false)
   this.iconSound();this.refresh()
   if(resumeVisit(v)){this.dismiss();this.refresh()}
   else if(location.hash)void this.permalink()
   window.setTimeout(()=>this.dismiss(),19500)
 }
 private bind(){
   const v=this.v,dialog=this.dialog
   document.addEventListener('click',e=>{
     const el=e.target instanceof Element?e.target.closest<HTMLElement>('[data-act]'):null
     if(!el||v.busy)return
     const [name,arg]=el.dataset.act!.split(':')
     if(name==='video'){
      v.sound.quiet=true;this.player.pause()
      const bridge=webkitPlayer()
      if(bridge){
       e.preventDefault()
       const talk=v.program.byTalk.get(Number(arg))
       if(!talk)return
       this.lastDialog=dialog.open
       if(this.lastDialog)dialog.close()
       if(!v.seated){
        this.fromVideo=v.position
        v.sit(talk)
       }
       v.stopMovement();v.recording=true
       document.body.classList.add('streaming')
       bridge.postMessage(talk.id)
      }
      else setTimeout(()=>{if(!v.seated)v.sound.quiet=false},1200)
      return
     }
     if(el.tagName==='A')return
     if(e.detail>0&&el instanceof HTMLButtonElement)el.blur()
     this.dismiss()
     this.act(name,arg,el)
   })
   window.addEventListener('recordingclosed',()=>{
    v.recording=false
    document.body.classList.remove('streaming')
    if(this.fromVideo){v.stand(this.fromVideo);this.fromVideo=undefined}
    if(!v.seated)v.sound.quiet=false
    if(this.lastDialog){this.lastDialog=false;dialog.showModal()}
    else v.canvas.focus()
   })
   dialog.addEventListener('cancel',e=>{e.preventDefault();this.close()})
   dialog.addEventListener('pointerdown',e=>{this.backdrop=e.target===dialog})
   dialog.addEventListener('click',e=>{if(this.backdrop&&e.target===dialog)this.close();this.backdrop=false})
   window.addEventListener('hashchange',()=>{void this.permalink()})
   v.onshortcut=e=>this.keys(e)
   v.onstep=()=>{if(!this.skipIntro){this.skipIntro=true;window.setTimeout(()=>this.dismiss(),3500)}}
   v.onactivate=f=>this.activate(f)
   v.ontravel=()=>this.refresh()
   v.ontoast=s=>this.toast(s)
   v.onfocus=f=>this.focus(f)
   let perfTime=-1
   v.onframe=dt=>{
    if(!$('#perf').hidden&&performance.now()-perfTime>480){
      perfTime=performance.now()
      $('#perf').textContent=(v.fps||'…')+' FPS  ·  '+v.canvas.width+' × '+v.canvas.height
    }
    if(v.seated){this.player.sync();return}
    if(v.paused)return
    if(v.passage){this.voyage.update(v.passage);return}
    this.mini.draw(v)
    if(this.lastName!==v.place){
     this.lastName=v.place
     this.here.textContent=destinations[v.place].name
     $('#level-tag').textContent=outdoors(v.place)?tr("Bayside","베이사이드"):v.floor==='ground'?tr("Ground floor","지상층"):tr("Upper floor","위층")
    }
    if(v.trip)$('small',this.trip).textContent=Math.ceil(v.trip.remaining)+' m'
   }
   document.addEventListener('fullscreenchange',()=>{
    $('.fullscreen').innerHTML=ic(document.fullscreenElement?'Minimize':'Maximize',19)
   })
   document.addEventListener('visibilitychange',()=>{if(document.hidden&&v.seated)this.player.pause()})
   const stick=$('#joystick'),nub=$('div',stick)
   let id=-1
   const move=(e:PointerEvent)=>{
     if(id!==e.pointerId)return
     const b=stick.getBoundingClientRect()
     const x=(e.clientX-b.left-b.width/2)/36,z=(e.clientY-b.top-b.height/2)/36
     const k=Math.max(1,Math.hypot(x,z))
     v.stick.x=x/k;v.stick.y=z/k
     nub.style.transform='translate('+v.stick.x*33+'px,'+v.stick.y*33+'px)'
   }
   stick.addEventListener('pointerdown',e=>{
    id=e.pointerId;v.cancel();stick.setPointerCapture(id);move(e)
   })
   stick.addEventListener('pointermove',move)
   stick.addEventListener('lostpointercapture',()=>{id=-1;v.stick.x=v.stick.y=0;nub.style.transform=''})
 }
 private async permalink(){
   const hash=location.hash.slice(1)
   if(hash==='slides'){
     this.close();this.player.stop();this.v.cancel();this.dismiss()
     this.catalog.open('talk');this.catalog.feature='slides'
     this.show({kind:'list'})
     return
   }
   if(hash==='map'){this.map(at(this.v.place));return}
   const [place,sky]=hash.split('/')
   if(place==='welcome'||place==='farewell'||place==='buffet'){
      this.close();this.player.stop();this.v.cancel();this.dismiss()
      await this.v.attend(place==='farewell'?'farewell':'welcome',true,place==='buffet'?serviceLine:undefined)
      return
   }
   const booth=place[0]==='b'?boothMap.get(place.slice(1).toUpperCase()):undefined
   if(booth&&!booth.estimated){
    this.close();this.player.stop();this.v.cancel();this.dismiss()
    this.v.leaveReception()
    this.v.placeAt(booth.aim);this.refresh()
    return
   }
   const ferry=place==='ferry'||place==='coronado'
   const dest=place==='bay'?'terrace':ferry?'landing':place as LocationID
   if(Object.hasOwn(destinations,dest)){
    this.close();this.player.stop();this.v.cancel();this.dismiss()
    this.v.leaveReception()
    if(isDaylight(sky))this.v.daylight=sky
    this.v.placeAt(destinations[dest]);this.refresh()
    if(ferry)void this.v.board(true,place==='coronado')
    return
   }
   const deck=/^t(\d+)\/slides(?:\/(\d+))?$/.exec(hash)
   if(deck){
     const talk=this.program.byTalk.get(+deck[1])
     if(talk&&deckFor(talk.id)){
       this.close();this.player.stop();this.v.cancel();this.dismiss()
       this.hear(talk,0,Number(deck[2]??1))
       return
     }
   }
   const p=this.program.find(hash)
   if(!p)return
   this.close();this.player.stop();this.v.cancel()
   this.v.changeSession(p.session)
   if(isTalk(p))this.v.projectors.set(p)
   this.v.placeAt(resolve(p).dest)
   this.refresh();this.openPaper(p)
 }
 private iconSound(){
   const el=$('.speaker'),a=this.v.sound
   el.innerHTML=ic(a.active?(a.volume>.44?'Volume2':'Volume1'):'VolumeX',19)
   el.setAttribute('aria-pressed',String(a.active))
   el.title=a.active?tr("Mute ambience","현장음 끄기"):tr("Turn on ambience","현장음 켜기")
 }
 private refresh(){
   document.body.classList.remove('panorama')
   const v=this.v,s=v.session,q=v.program.sessions[s]
   const event=v.reception?receptions[v.reception]:undefined
   this.cal.innerHTML=event?
    ic('Sparkles',18)+'<span><b>'+event.day+' · '+event.short+'</b><small>'+event.hours+' PST</small></span>':
    ic('CalendarDays',18)+'<span><b>'+dayString(q.day)+' · S'+s+('</b><small>'+tr("Posters","포스터")+' ')+q.start+' – '+q.end+' PST</small></span>'
   this.voyage.show()
   if(!v.passage)this.mini.draw(v,true)
   this.trip.hidden=!v.trip
   if(v.trip)$('span',this.trip).textContent=tr("Walking to "+v.trip.label,v.trip.label+"까지 걷는 중")
   document.body.classList.toggle('walking',!!v.trip)
   this.last='-'
   this.focus(v.focus)
 }
 private toast(msg:string){
  const hud=$('#toast')
  hud.hidden=true
  let t=hud
  if(this.dialog.open){
   t=this.dialog.querySelector<HTMLElement>('.modal-toast')??document.createElement('output')
   t.className='modal-toast'
   t.setAttribute('role','status')
   this.dialog.append(t)
  }
  t.textContent=msg;t.hidden=false
  clearTimeout(this.toastTimer);this.toastTimer=window.setTimeout(()=>{t.hidden=true},2360)
 }
 private dismiss(){this.hint.hidden=true}
 private focus(f?:Focus){
   let key='',title='',sub='',button='E',icon='Info'
   const v=this.v
   if(f&&(!v.trip||f.kind==='sign'&&f.m.type==='lift')){
    if(f.kind==='poster'){
     const p=f.p
     const source=f.booth&&boothMap.get(f.booth)
     const guide=p.talk&&this.program.guides[p.talk]
     title=(source?boothLabel(source)+' · ':'')+(hasPoster(p)?tr("Poster","포스터"):tr("Abstract","논문 초록"))+' #'+p.number
     if(guide)title+=matchMedia('(pointer:coarse)').matches?tr(' · AI guide',' · AI 해설'):tr(' · G for AI guide',' · G로 AI 해설')
     sub=p.title;key='p'+p.id+(f.booth??'')
    }else if(f.kind==='room'){
     const t=v.projectors.topics.get(f.room)
     const playing=t&&v.sound.speaking===t.id
     title=t?(tr("Oral session","구두 발표")+' ')+t.session+f.room+(playing?(' '+tr("· Sit and keep listening","· AI 해설 앉아서 이어 듣기")):(' '+tr("· Sit for the AI guide","· 앉아서 AI 해설 듣기"))):tr("Session break · Choose a talk","휴식 시간 · 발표 고르기")
     sub=t?.title??roomName[f.room];key='r'+f.room+(t?.id??'')+(playing?'+':'')
    }else{
     const m=f.m
     title=m.name;sub=m.hint;key='m'+m.x+m.z
    }
   }
   if(key===this.last)return
   this.last=key
   this.prompt.hidden=!key
   document.body.classList.toggle('target',!!key)
   if(key)this.prompt.innerHTML='<span class="e-key">'+button+'</span><span><strong>'+esc(title)+'</strong><small>'+esc(sub)+'</small></span>'+ic('ChevronRight',16)
 }
 private activate(f:Focus){
   this.dismiss()
   if(f.kind==='poster'){
     if(f.booth){this.exhibit(f.booth);this.expo.papersView(true,this.dialog)}
     this.openPaper(f.p)
   }
   else if(f.kind==='room'){
     const t=this.v.projectors.topics.get(f.room)
     if(t&&this.program.guides[t.id])this.hear(t,this.v.sound.speaking===t.id?this.v.projectors.shows.elapsed:0)
     else if(t)this.openPaper(t)
     else this.browse('talk',f.room)
   }else{
    const m=f.m
    if(m.type==='ferry')void this.v.board()
    else if(m.ride)void this.v.takeLift(m.ride)
    else if(m.type==='lift'){
     const l=this.v.floor==='upper'?'ground':'upper'
     void this.v.travel(stairsPoint(l,m.x))
    }else if(m.type==='talk')this.browse('talk',m.to as Room)
    else if(m.type==='posters')this.browse('poster')
    else if(m.type==='program')this.browse('poster')
    else if(m.type==='map')this.map(at(this.v.place))
    else if(m.type==='expo'||m.type==='exhibitor')this.exhibit(m.booth)
    else if(m.to)this.jump(at(m.to))
   }
 }
 private keys(e:KeyboardEvent){
   const code=e.code,d=this.dialog
   const consumer=e.target instanceof HTMLElement&&e.target.closest('input,textarea,select,[contenteditable]')
   if(d.open){
    if(code==='Escape'){
      if(this.zoom&&$('.reader',d)?.classList.contains('wide'))this.act('wide')
      else if(this.pane.kind==='exhibitors'&&this.expo.research)this.expo.papersView(false,d)
      else if(this.pane.kind==='read'&&this.stack[this.stack.length-2]?.kind==='exhibitors')this.back()
      else this.close()
      return true
    }
    if(consumer)return false
    if((code==='Enter'||code==='Space')&&e.target instanceof SVGElement&&e.target.closest('[data-act]')){
      e.target.closest('[data-act]')!.dispatchEvent(new MouseEvent('click',{bubbles:true}));return true
    }
    if(code==='Slash'&&this.pane.kind==='list'){$('#query',d)?.focus();return true}
    if(code==='Slash'&&this.pane.kind==='exhibitors'){this.expo.index(d);$('#booth-search',d)?.focus();return true}
    if(this.paper){
     if(code==='KeyG'&&!isTalk(this.paper)&&this.paper.talk){
       if(!e.repeat)this.explain(this.paper)
       return true
     }
     if(code==='ArrowLeft'||code==='ArrowRight'){this.switch(code==='ArrowLeft'?-1:1);return true}
     if(['Equal','NumpadAdd','Minus','NumpadSubtract','Digit0'].includes(code)){this.act(code==='Digit0'?'fit':['Equal','NumpadAdd'].includes(code)?'up':'down');return true}
     if(code==='KeyB'){this.act('save',paperKey(this.paper));return true}
    }
    if(code==='KeyM'&&this.pane.kind==='plan'){this.close();return true}
    return false
   }
   // Seeking with a slider keeps focus. Preserve its arrow/home keys while
   // allowing the other keyboard shortcuts to work immediately afterwards.
   if(consumer&&code!=='Escape'&&!(this.v.seated&&consumer.matches('input[type=range]')&&!code.startsWith('Arrow')))return false
   if(this.v.seated){
     if(e.repeat&&['Space','KeyZ','KeyP','KeyC','KeyE','KeyK','KeyV','KeyS'].includes(code))return true
     if(this.player.readingSlides){
       const page=({Home:'first-slide',End:'last-slide',PageDown:'next-slide',PageUp:'prev-slide'} as Record<string,string>)[code]
       if(page)return this.player.handle(page)
     }
     if(this.v.explanation||this.player.readingSlides){
       const view=({KeyP:'portrait',Equal:'magnify-sheet',NumpadAdd:'magnify-sheet',Minus:'shrink-sheet',NumpadSubtract:'shrink-sheet',Digit0:'fit-sheet'} as Record<string,string>)[code]
       if(view)return this.player.handle(view)
     }
     const cmd=({Space:'play',KeyS:'toggle-deck',KeyK:'play',KeyV:'controls',KeyZ:'enlarge',Digit1:'chapter0',Digit2:'chapter1',Digit3:'chapter2',ArrowLeft:'rewind',ArrowRight:'advance',Escape:'stand',KeyC:'cc',KeyE:'stand'} as Record<string,string>)[code]
     if(cmd)return this.player.handle(cmd)
     if(code==='KeyF')this.act('full')
     return false
   }
   if(code==='KeyV'){
     if(!e.repeat){this.dismiss();document.body.classList.toggle('panorama')}
     return true
   }
   if(code==='Escape'&&document.body.classList.contains('panorama')){
     document.body.classList.remove('panorama')
     return true
   }
   if(this.v.passage&&this.voyage.hotkey(e))return true
   if(e.repeat)return false
   if(code==='Enter'&&document.activeElement===this.v.canvas){this.v.activate();return true}
   switch(code){
    case 'Slash':if(e.shiftKey)this.show({kind:'prefs'});else this.browse('poster');break
    case 'KeyG':{
      const focus=this.v.focus
      if(focus?.kind!=='poster'||!focus.p.talk)return false
      this.explain(focus.p)
      break
    }
    case 'KeyM':this.map(at(this.v.place));break
    case 'KeyB':this.browse('book');break
    case 'KeyO':this.browse('talk');break
    case 'KeyX':this.exhibit();break
    case 'KeyH':this.show({kind:'prefs'});break
    case 'KeyF':this.act('full');break
    case 'KeyL':void this.v.lock();break
    case 'KeyT':this.show({kind:'schedule'});break
    case 'Escape':this.dismiss();return false
    default:return false
   }
   this.dismiss();return true
 }
 private show(p:Pane,replace=false){
   if(replace)this.stack.pop()
   if(!this.dialog.open){this.v.inputLock(true);this.player.popup(true)}
   this.stack.push(p);this.render()
 }
 private render(restore=false){
   this.zoom?.dispose();this.zoom=undefined
   const dialog=this.dialog,{kind,paper}=this.pane
   dialog.className=kind+'-dialog'
   if(kind==='plan'){
     const {dest,label,paper}=this.target
     dialog.innerHTML=floorPlan(this.v,dest.floor,label??(dest.floor==='ground'?'lobby':'sails'),paper&&!isTalk(paper)?paper:undefined)
   }
   if(kind==='prefs')dialog.innerHTML=prefs(this.v)
   if(kind==='schedule')dialog.innerHTML=calendar(this.v)
   if(kind==='list')dialog.innerHTML=this.catalog.html()
   if(kind==='exhibitors')dialog.innerHTML=this.expo.html(this.v.position,this.stack.length>1)
   if(kind==='read'&&paper)dialog.innerHTML=readerHTML(paper,this.program,this.lib,this.stack.length>1,this.v.explanation?.paper)
   if(!dialog.open)dialog.showModal()
   if(kind==='list')this.catalog.bind(dialog,!restore)
   if(kind==='exhibitors')this.expo.bind(dialog,!restore)
   if(kind==='prefs')this.settings()
   if(kind==='read'&&paper)this.zoom=bindReader(dialog,paper,this.program,this.lib)
 }
 private back(){
   if(this.stack.length<2){this.close();return}
   this.stack.pop();this.render(true)
 }
 private close(){
   if(!this.dialog.open)return
   this.stack=[];this.zoom?.dispose();this.zoom=undefined
   this.dialog.close();this.dialog.innerHTML=''
   this.v.inputLock(false);this.player.popup(false)
   this.v.canvas.focus({preventScroll:true})
 }
 private map(target:Target,replace=false){
   this.target=target;this.show({kind:'plan'},replace)
 }
 private browse(page:Page,r?:Room,s?:Session){
   this.catalog.open(page,r,s)
   this.show({kind:'list'},this.pane?.kind==='list')
 }
 private exhibit(id?:string){
   this.expo.open(id)
   this.show({kind:'exhibitors'},this.pane?.kind==='exhibitors')
 }
 private openPaper(p:Work,replace=false){
   this.lib.visit(p)
   this.show({kind:'read',paper:p},replace)
 }
 private switch(by:number){
   const p=this.paper
   if(!p)return
   const c=this.catalog
   const a=this.stack[this.stack.length-2]
   const items:Work[]=a?.kind==='list'&&c.matches.includes(p)?c.matches:
     a?.kind==='exhibitors'&&!isTalk(p)&&this.expo.papers.includes(p)?this.expo.papers:
     isTalk(p)?this.program.inRoom(p.room):this.program.inSession(p.session)
   const i=items.indexOf(p)
   if(items.length&&i>=0)this.openPaper(items[(i+by+items.length)%items.length],true)
 }
 private resolution(){
   const v=this.v
   const detail=v.lens.quality==='ultra'?tr("Ultra adds more detailed reflections and shadows. It may lower the frame rate.","울트라에서는 반사와 그림자가 정교해집니다. 기기에 따라 움직임이 느려질 수 있습니다."):''
   $('#anti-aliasing',this.dialog).hidden=v.lens.quality!=='ultra'
   $('#lens-blur',this.dialog).hidden=v.lens.quality!=='ultra'
   $('#resolution',this.dialog).textContent=(tr("Render resolution","렌더링 해상도")+' ')+v.canvas.width+' × '+v.canvas.height+(detail?'　'+detail:'')
 }
 private settings(){
   const v=this.v
   for(const el of $$<HTMLInputElement>('input[type=range]',this.dialog)){
     setBar(el)
     el.oninput=()=>{
       setBar(el)
       if(el.id==='ambient'){
        v.sound.volume=+el.value/100;v.sound.mute=false;v.sound.unlock()
        save('volume',v.sound.volume);save('muted',false);this.iconSound()
       }else{v.sensitivity=+el.value;save('sensitivity',v.sensitivity)}
     }
   }
   this.resolution()
   const fps=$<HTMLInputElement>('#fps')
   fps.checked=!$('#perf').hidden
   fps.onchange=()=>{save('fps',fps.checked);$('#perf').hidden=!fps.checked}
   const stabilization=$<HTMLInputElement>('#stabilize')
   stabilization.onchange=()=>{v.lens.stabilize=stabilization.checked;save('stabilize',v.lens.stabilize)}
   const bokeh=$<HTMLInputElement>('#focus-zoom')
   bokeh.onchange=()=>{v.lens.focusOnZoom=bokeh.checked;save('focusOnZoom',v.lens.focusOnZoom)}
   const motion=$<HTMLInputElement>('#motion')
   motion.onchange=()=>{v.bob=motion.checked;save('bob',v.bob)}
   const pa=$<HTMLInputElement>('#broadcast')
   pa.onchange=()=>{v.sound.broadcast=pa.checked;save('broadcast',v.sound.broadcast)}
 }
 private explain(p:Poster){
    const t=p.talk&&this.program.byTalk.get(p.talk)
    if(!t||!this.program.guides[t.id])return
    if(this.v.explanation?.paper===p){this.close();return}
    this.dismiss();this.player.pause();this.close()
    this.player.listen(t,0,p)
 }
 private hear(t:Talk,offset=0,page?:number){
    if(!this.program.guides[t.id]){this.openPaper(t,this.pane?.kind==='read');return}
    this.player.pause();this.close()
    this.player.listen(t,offset,undefined,page)
 }
 private async jump(target:Target,walk=false){
   this.player.stop();this.close();this.dismiss()
   const {dest,paper:p,name}=target,v=this.v
   const t=p&&isTalk(p)?p:undefined
   if(walk){
     if(p)v.changeSession(p.session)
     if(t)v.projectors.set(t)
     v.walkTo(dest,name,()=>this.toast(tr("Arrived at "+name+".",name+"에 도착했습니다.")))
     return
   }
   if(await v.travel(dest,{session:p?.session,talk:t})){
     if(p)this.lib.visit(p)
     this.toast(name+(p?(' '+tr("· E to","· E로")+' ')+(t?tr("listen","해설 듣기"):tr("open","열기")):'' ))
   }
 }
 private async change(s:Session){
   this.close()
   this.v.cancel()
   if(this.v.passage){this.v.changeSession(s);this.refresh()}
   else await this.v.travel(this.v.position,{session:s})
   const total=num(this.program.inSession(s).length)
   this.toast(tr("Session","세션")+' '+s+' · '+dayString(this.program.sessions[s].day)+' · '+tr(total+' posters','포스터 '+total+'편'))
 }
 private async share(){
   const p=this.paper!
   const link=location.protocol.startsWith('http')?location.origin+location.pathname+'#'+paperKey(p):eventURL(p)
   try{
    const clipboard=(window as any).webkit?.messageHandlers?.copyURL
    if(clipboard)clipboard.postMessage(link)
    else await navigator.clipboard.writeText(link)
    this.toast(tr("Link copied.","링크를 복사했습니다."))
    const el=$('.copy',this.dialog)
    if(el){el.innerHTML=ic('Check',18);setTimeout(()=>{el.innerHTML=ic('Copy',19)},1500)}
   }catch{window.prompt(tr("Paper link","논문 링크"),link)}
 }
 private download(){
   const name='NeurIPS-2025-notes.md',value=this.lib.markdown()
   const bridge=(window as any).webkit?.messageHandlers?.exportNotes
   if(bridge){bridge.postMessage(value);return}
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([value],{type:'text/markdown;charset=utf-8'}))
   a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1800)
 }
 private act(name:string,arg='',el?:HTMLElement){
  const v=this.v
  if(this.player.handle(name)||this.voyage.command(name))return
  switch(name){
   case 'back':this.back();break
   case 'close':this.close();break
   case 'dismiss':this.dismiss();break
   case 'focus':v.activate();break
   case 'home':void this.jump(at('sails'));break
   case 'lock':this.close();void v.lock();break
   case 'canceltrip':v.cancel();break
   case 'prefs':this.show({kind:'prefs'});break
   case 'schedule':this.show({kind:'schedule'});break
   case 'map':this.map(at(v.place));break
   case 'expo':this.exhibit(arg);break
   case 'booth':this.expo.select(arg,this.dialog);break
   case 'exhibitorPapers':this.expo.papersView(!this.expo.research,this.dialog);break
   case 'directory':this.expo.index(this.dialog);break
   case 'entrance':void this.jump(at('expo'));break
   case 'walkbooth':case 'visitbooth':{
     const b=boothMap.get(arg)
     if(b)void this.jump({dest:b.aim,name:boothLabel(b)},name==='walkbooth')
     break
   }
   case 'floor':this.map(at(arg==='bay'?(outdoors(v.place)?v.place:'promenade'):arg===v.floor&&!outdoors(v.place)?v.place:arg==='upper'?'sails':'posters'),true);break
   case 'location':this.map(at(arg as LocationID),true);break
   case 'stairs':{
     const floor=this.target.dest.floor
     const p=stairsPoint(floor,+arg)
     this.map({dest:{...p,yaw:Math.PI},name:floor==='upper'?tr("Escalator to ground floor","지상층으로 내려가는 에스컬레이터"):tr("Escalator to upper floor","위층으로 올라가는 에스컬레이터")},true)
     break
   }
   case 'jumpmap':case 'startpath':void this.jump(this.target,name==='startpath');break
   case 'browse':this.browse(arg as Page);break
   case 'sub':this.catalog.sub=arg as 'saved'|'notes'|'recent';this.catalog.search='';this.catalog.scroll=0;this.render(true);break
   case 'reset':this.browse(this.catalog.page);break
   case 'more':this.catalog.more();break
   case 'paper':this.openPaper(this.byKey(arg),this.stack.length>=4);break
   case 'locate':this.map(resolve(this.byKey(arg)));break
   case 'next':case 'previous':this.switch(name==='next'?1:-1);break
   case 'up':case 'down':this.zoom?.by(name==='up'?1.37:1/1.37);break
   case 'fit':this.zoom?.fit();break
   case 'wide':{
     const expanded=$('.reader',this.dialog).classList.toggle('wide')
     const icon=$('.wide-toggle',this.dialog)
     icon.innerHTML=ic(expanded?'Minimize':'Maximize',19)
     icon.title=expanded?tr("Show paper details","논문 정보 표시"):tr("Enlarge poster","포스터 크게 보기")
     break
   }
   case 'copy':void this.share();break
   case 'export':this.download();break
   case 'explain':this.explain(this.byKey(arg) as Poster);break
   case 'slides':{
     const talk=this.byKey(arg)
     if(!talk||!isTalk(talk)||!deckFor(talk.id))break
     if(!v.explanation&&this.player.current===talk){
       this.player.pause();this.close()
       if(!this.player.readingSlides)this.player.slides()
     }else this.hear(talk,0,1)
     break
   }
   case 'listen':this.hear(this.byKey(arg) as Talk);break
   case 'jump':case 'path':void this.jump(resolve(this.byKey(arg)),name==='path');break
   case 'save':{
    const p=this.byKey(arg),saved=this.lib.toggle(p)
    for(const elem of $$('[data-act="save:'+arg+'"]')){
     elem.classList.toggle('is-saved',saved)
     elem.title=saved?tr("Remove bookmark","보관함에서 빼기"):tr("Save paper","논문 저장");elem.setAttribute('aria-label',elem.title)
    }
    if(this.pane?.kind==='list'&&this.catalog.page==='book')this.render(true)
    this.toast(this.lib.failed?tr("Check the available storage on this device.","이 기기의 저장 공간을 확인해 주세요."):saved?tr("Saved to your notebook.","연구 노트에 저장했습니다."):tr("Bookmark removed.","보관함에서 뺐습니다."))
    break
   }
   case 'reception':
    if(arg==='welcome'||arg==='farewell'){
      this.close();this.player.stop();this.dismiss()
      void v.attend(arg).then(ok=>{if(ok)this.toast(receptions[arg].name+(' '+tr("· Sails Pavilion and Bayside Terrace","· 세일스 파빌리온과 베이사이드 테라스")))})
    }
    break
   case 'buffetWalk':
    if(v.reception)void this.jump({dest:serviceLine,name:tr("Terrace buffet","베이사이드 뷔페")},true)
    break
   case 'buffet':
    this.close();this.player.stop();this.dismiss()
    void v.attend(v.reception??'welcome',false,serviceLine)
    break
   case 'session':case 'minus':case 'plus':
    void this.change((name==='session'?+arg:v.reception?(name==='plus'?1:6):(v.session+(name==='plus'?0:4))%6+1) as Session)
    break
   case 'daylight':
    v.leaveReception()
    v.daylight=arg as Venue['daylight'];save('daylight',arg)
    $$('[data-act^="daylight:"]',this.dialog).forEach(e=>e.classList.toggle('selected',e===el))
    break
   case 'language':
    if((arg==='en'||arg==='ko')&&arg!==language){
      rememberVisit(v,arg)
      chooseLanguage(arg)
    }
    break
   case 'quality':
    v.quality(arg as Quality);save('quality',arg);this.resolution()
    $$('[data-act^="quality:"]',this.dialog).forEach(e=>e.classList.toggle('selected',e===el))
    break
   case 'sound':{
    const on=v.sound.active
    if(!on&&v.sound.volume===0)v.sound.volume=.65
    v.sound.mute=on;save('muted',on);save('volume',v.sound.volume)
    if(!on)v.sound.unlock()
    this.iconSound();this.toast(on?tr("Ambience off","현장음 꺼짐"):tr("Ambience on","현장음 켜짐"))
    break
   }
   case 'full':{
    const bridge=(window as any).webkit?.messageHandlers?.fullscreen
    if(bridge)bridge.postMessage('toggle')
    else if(document.fullscreenElement)void document.exitFullscreen()
    else if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>this.toast(tr("Full screen is unavailable.","전체 화면을 사용할 수 없습니다.")))
    else this.toast(tr("This browser does not support full screen.","이 브라우저에서는 전체 화면을 지원하지 않습니다."))
    break
   }
  }
 }
}
