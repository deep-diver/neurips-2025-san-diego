import {tr} from '../language'
import {deckFor} from '../decks'
import {articleURL, shortDate, authorOf, eventURL, hasPoster, imageURL, originalSheet, isTalk, localPoster, official, paperKey, roomName, videoURL, type Poster, type Program, type Talk} from '../program'
import {clamp, distance} from '../space'
import {titleSlide} from '../world/theaters'
import {action, $, closeButton, duration, esc, hasAward, ic, link, tag, type Work} from './dom'
import {bookmark, infoLine} from './catalog'
import type {Library} from './library'

export const recording=(t:Talk,cls='secondary')=>'<a class="'+cls+'" aria-label="'+tr('Official recording','공식 녹화')+'" data-act="video:'+t.id+'" target="_blank" rel="noopener noreferrer" href="'+esc(videoURL(t))+'">'+ic('MonitorPlay',18)+tr("Official recording","공식 녹화")+ic('ArrowUpRight',15)+'</a>'
function publication(program:Program,p:Work){
 const poster=isTalk(p)?program.byId.get(p.poster??-1):p
 const talk=isTalk(p)?p:program.byTalk.get(p.talk??-1)
 const extra=poster&&authorOf(poster)
 const pub=poster?.review,slide=p.slides??poster?.slides??talk?.slides
 const article=articleURL(p)
 return '<div class="publications">'+
   (article?link(article,p.article?(p.article.includes('arxiv.org')?tr("arXiv","arXiv 원문"):tr("Journal article","학술지 원문")):tr("Paper PDF","논문 PDF"),'FileText','original-paper'):'')+
   link(eventURL(p),'NeurIPS')+
   (pub?link('https://openreview.net/forum?id='+encodeURIComponent(pub),'OpenReview'):'')+
   (slide?link(official+slide,tr("Slides","슬라이드")):extra?.slides?link(extra.slides,tr("Author’s slides","저자 공개 슬라이드")):'')+
   (poster&&hasPoster(poster)?link(originalSheet(poster),extra?.poster?tr("Author’s poster","저자 공개 포스터"):tr("Full poster","포스터 원본")):'')+
   (extra?link(extra.source,tr("Author’s materials","저자 자료실")):'')+'</div>'
}
export function listenButton(program:Program,t:Talk){
 const g=program.guides[t.id]
 return g?'<button class="primary" data-act="listen:t'+t.id+'">'+ic('Headphones',18)+(tr("Listen to AI guide","한국어 해설 듣기")+' <small>')+duration(g.length)+'</small></button>':''
}
function slideButton(t:Talk){
 const deck=deckFor(t.id)
 if(!deck)return ''
 return '<button class="secondary browse-slides" data-act="slides:t'+t.id+'">'+ic('Presentation',18)+tr('Browse author slides','저자 슬라이드 보기')+'<small>'+deck.pages+'</small></button>'
}
function referral(program:Program,p:Work){
 const t=isTalk(p)?program.byId.get(p.poster??-1):program.byTalk.get(p.talk??-1)
 return t?`<button class="related" data-act="paper:${paperKey(t)}"><i>${ic(isTalk(p)?'Presentation':'Mic',20)}</i><div><small>${isTalk(p)?tr("Poster for this talk","같은 연구의 포스터"):tr("Oral presentation","이 논문의 구두 발표")}</small><strong>${tag(t)} · ${shortDate(program.sessions[t.session].day)}${isTalk(t)?' '+t.start:''}</strong></div>${ic('ChevronRight',16)}</button>`:''
}
export function posterSurface(p:Poster,playing=false){
 if(!hasPoster(p))return `<div class="unprinted scroller">
  <div class="abstract-page"><div class="abstract-mast"><img src="./icon.svg" alt=""><span>NeurIPS 2025</span><b>SAN DIEGO</b></div>
   <strong>${p.id===122014?'RESEARCH SUMMARY':'ABSTRACT'}　/　#${p.number}</strong><h2>${esc(p.title)}</h2><p>${esc(p.authors)}</p>
   <div class="abstract-text">${tr("Loading abstract…","초록을 여는 중…")}</div>
   <small>${p.id===122014?tr("The official program has no abstract or poster for this entry. This summary is based on the published paper.","공식 프로그램에 초록과 포스터 이미지가 없어 출판 논문을 토대로 요약했습니다."):tr("No poster was posted in the program. The board shows the official abstract.","공식 프로그램에 포스터 이미지가 없어 등록된 초록을 전시합니다.")}</small>
  </div></div>`
 return zoomSurface(p.title,playing)
}
export function zoomSurface(title:string,playing:boolean,slide=false){
 return `<div class="image-area">
   <div class="zoom-layer" tabindex="0" aria-label="${slide?tr("Zoom and pan slide","슬라이드 확대 및 이동"):tr("Zoom and pan poster","포스터 확대 및 이동")}">
    <img draggable="false" alt="${esc(title)}" id="${slide?'slide-page':playing?'guide-art':'poster-art'}" referrerpolicy="no-referrer">
    <div class="image-status"><span class="spinner"></span>${slide?tr("Loading slide","슬라이드를 여는 중"):tr("Opening poster","포스터를 여는 중")}</div>
   </div>
   <div class="image-tools glass">${action(playing?'shrink-sheet':'down','Minus',tr("Zoom out","축소"))}<button class="zoom-fit" data-act="${playing?'fit-sheet':'fit'}" title="${tr("Fit to screen","화면에 맞추기")}">100%</button>${action(playing?'magnify-sheet':'up','Plus',tr("Zoom in","확대"))}<i></i>${action(playing?'fit-sheet':'fit','Expand',tr("Fit to screen","화면에 맞추기"))}${playing?'':action('wide','Maximize',tr("Enlarge poster","포스터 크게 보기"),'wide-toggle')}</div>
 </div>`
}
function talkSurface(t:Talk,c:Program){
 const g=c.guides[t.id]
 return `<div class="synopsis scroller"><div>
 <canvas id="preview-slide" width="1600" height="900" aria-label="${esc(t.title)}"></canvas>
 ${g?`<div class="korean-summary"><span>${ic('Headphones',15)} ${tr("English guide · AI narration","한국어 해설 · AI 합성 음성")}</span>
 <h2>${esc(g.title)}</h2>${g.lines.map((l,i)=>'<h4>'+[tr("Question","연구 질문"),tr("Approach","접근 방법"),tr("Findings","주요 결과")][i]+'</h4><p>'+esc(l)+'</p>').join('')}</div>`:''}
 </div></div>`
}
function byBoard(p:Poster,program:Program,resume:boolean){
 const t=p.talk&&program.byTalk.get(p.talk)
 if(!t||!program.guides[t.id])return ''
 if(resume)return `<div class="listen-actions"><button class="primary" data-act="explain:p${p.id}">${ic('Headphones',18)} ${tr("Return to poster guide","포스터 해설로 돌아가기")}</button></div>`
 return `<div class="listen-actions"><button class="primary" data-act="explain:p${p.id}">${ic('Headphones',18)} ${tr("Hear the poster guide","포스터 앞에서 해설 듣기")} <small>${duration(program.guides[t.id].length)}</small></button>${slideButton(t)}</div>
 <small class="source-note">${tr("A virtual presenter gives the AI-narrated summary beside this board.","가상의 발표자가 이 보드 앞에서 AI 음성으로 논문을 요약합니다.")}</small>`
}
export function readerHTML(p:Work,program:Program,lib:Library,back:boolean,active?:Poster){
 const talk=isTalk(p),key=paperKey(p)
 return `<div class="reader ${talk?'for-talk':'for-poster'}">
  <header class="reader-head">
    ${back?action('back','ArrowLeft',tr("Back","돌아가기")):''}<b>${tag(p)}</b><span>${esc(talk?p.track:'Exhibit Hall C·D·E')}</span>
    <div class="grow"></div>
    ${action('previous','ChevronLeft',talk?tr("Previous talk","이전 발표"):tr("Previous poster","이전 포스터"))}${action('next','ChevronRight',talk?tr("Next talk","다음 발표"):tr("Next poster","다음 포스터"))}
    <i></i>${bookmark(p,lib)}${action('copy','Copy',tr("Copy a link to this paper","이 논문으로 가는 링크 복사"),'copy')}${closeButton()}
  </header>
  <div class="reader-body">
   <section class="sheet">${talk?talkSurface(p,program):posterSurface(p)}</section>
   <aside class="metadata scroller">
    <div class="details">
     <div class="factors"><strong>${talk?tr("Oral presentation","구두 발표"):hasPoster(p)?(authorOf(p)?.poster?tr("Poster · Author’s copy","포스터 · 저자 공개본"):tr("Poster","포스터")):tr("Abstract","논문 초록")}</strong>${hasAward(p)}${!talk&&p.kind==='spotlight'?'<span>SPOTLIGHT</span>':''}</div>
     <h2>${esc(p.title)}</h2>
     ${p.publishedAs?('<p class="published-as">'+tr("Published title","논문집 수록 제목")+'　')+esc(p.publishedAs)+'</p>':''}
     <p class="authors">${esc(p.authors)}</p>
     <div class="moments"><span>${ic('Clock3',16)}${esc(infoLine(p,program,false))}</span><span>${ic('MapPin',16)}${talk?esc(roomName[p.room]):'Exhibit Hall C·D·E　#'+p.number}</span></div>
     ${talk?`<div class="listen-actions">${listenButton(program,p)}${slideButton(p)}${recording(p)}</div><small class="source-note">${tr("This AI-narrated guide summarizes the public abstract. The official recording opens on the NeurIPS website.","해설은 공개 초록을 바탕으로 쓴 한국어 요약입니다. 공식 녹화는 NeurIPS 사이트에서 재생됩니다.")}</small>`:byBoard(p,program,active===p)}
     <div class="go-actions">
      <button class="${talk||p.talk&&program.guides[p.talk]?'soft':'primary'}" data-act="jump:${key}">${ic('LocateFixed',17)}${talk?tr("Go to talk","발표장으로 이동"):tr("Go to poster","보드 앞으로 이동")}</button>
      ${action('path:'+key,'Footprints',tr("Walk there","걸어가기"),'soft')}
      ${action('locate:'+key,'Map',tr("Show on map","지도에서 보기"),'soft')}
     </div>
     ${referral(program,p)}
     ${publication(program,p)}
     <div class="notes"><label for="memo">${ic('NotebookPen',17)}${tr("Notes","메모")}</label><span id="memo-flag"></span>
      <textarea id="memo" rows="3" maxlength="7000" placeholder="${tr("Ideas, related work, questions for the authors…","떠오른 아이디어, 관련 연구, 저자에게 물어볼 점")}">${esc(lib.notes[key]||'')}</textarea></div>
     ${talk||hasPoster(p)?('<h3>Abstract</h3><div class="abstract-text">'+tr("Loading abstract…","초록을 여는 중…")+'</div>'):''}
     ${!talk&&p.topic?'<div class="topic">'+esc(p.topic)+'</div>':''}
    </div>
   </aside>
  </div>
 </div>`
}

interface Finger {x:number;z:number}
const center=(list:Map<number,Finger>)=>{
 const a=[...list.values()]
 const x=a[0],y=a[1]??x
 return {x:(x.x+y.x)/2,z:(x.z+y.z)/2,length:distance(x,y)}
}
/** Zoom is relative to the fitted poster so the same interactions work
 * on portrait sheets, landscape sheets, and phones. */
export class Zoom {
 ratio=1
 dx=0
 dy=0
 private area:HTMLElement
 private image:HTMLImageElement
 private output:HTMLElement
 private status:HTMLElement
 private fingers=new Map<number,Finger>()
 private size=new ResizeObserver(()=>this.render())
 private seen=false
 private disposed=false
 constructor(public host:HTMLElement,p?:Poster){
   const box=this.area=$('.zoom-layer',host)
   const img=this.image=$<HTMLImageElement>('img',box)
   this.output=$('.zoom-fit',host);this.status=$('.image-status',box)
   this.size.observe(box)
   if(p)this.loadPoster(p,img)
   box.addEventListener('pointerdown',e=>{
    if((e.target as Element).closest('a,button')||e.button!==0)return
    box.setPointerCapture(e.pointerId);box.classList.add('grabbing')
    this.fingers.set(e.pointerId,{x:e.clientX,z:e.clientY})
   })
   box.addEventListener('pointermove',e=>{
    if(!this.fingers.has(e.pointerId))return
    const prev=center(this.fingers)
    this.fingers.set(e.pointerId,{x:e.clientX,z:e.clientY})
    const next=center(this.fingers)
    this.dx+=next.x-prev.x;this.dy+=next.z-prev.z
    this.by(prev.length>1?next.length/prev.length:1,next.x,next.z)
   })
   const end=(e:PointerEvent)=>{this.fingers.delete(e.pointerId);if(!this.fingers.size)box.classList.remove('grabbing')}
   box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);box.addEventListener('lostpointercapture',end)
   box.addEventListener('dblclick',e=>{if(this.ratio>1.14)this.fit();else this.by(2.6,e.clientX,e.clientY)})
   box.addEventListener('wheel',e=>{e.preventDefault();this.by(Math.exp(-clamp(e.deltaY,-180,180)*(e.ctrlKey?.019:.00285)),e.clientX,e.clientY)},{passive:false})
 }
 private loadPoster(p:Poster,img:HTMLImageElement){
   const small=p.cached?localPoster(p,true):p.preview?'./previews/'+p.id+'.webp':''
   const load=(url:string,preview:boolean)=>new Promise<boolean>(resolve=>{
    const el=new Image()
    el.referrerPolicy='no-referrer';el.decoding='async'
    el.onload=()=>{
     if(!this.disposed){
      img.src=url;this.seen=true;this.render(el)
      img.onload=()=>this.render()
      if(preview){
       this.status.className='image-status stripe';this.status.innerHTML=('<span class="spinner"></span>'+tr("Loading full resolution","고해상도 불러오는 중"))
      }else this.status.hidden=true
     }
     resolve(true)
    }
    el.onerror=()=>resolve(false);el.src=url
   })
   const start=async()=>{
     if(small)await load(small,true)
     if(this.disposed)return
     let ok=false
     if(p.cached)ok=await load(localPoster(p),false)
     if(!ok&&p.image&&!this.disposed)ok=await load(imageURL(p.id),false)
     if(!ok&&!this.disposed){
       this.status.className='image-status'+(this.seen?' stripe':'')
       this.status.innerHTML=this.seen?tr("Offline preview","오프라인 미리보기"):('<b>'+tr("The poster could not load.","이미지를 불러오지 못했습니다.")+'</b>'+tr("Read the abstract or check your connection.","오른쪽 초록을 읽거나 네트워크 연결을 확인하세요."))+link(originalSheet(p),tr("Full poster","포스터 원본"))
     }
   }
   void start()
 }
 page(image:HTMLImageElement,alt:string){
   if(this.disposed)return
   this.image.alt=alt
   this.image.src=image.src
   this.seen=true
   this.status.hidden=true
   this.ratio=1;this.dx=this.dy=0
   this.image.onload=()=>this.render()
   this.render(image)
 }
 dispose(){this.size.disconnect();this.disposed=true}
 fit(){this.ratio=1;this.dx=this.dy=0;this.render()}
 by(f:number,x?:number,y?:number){
  const r=this.area.getBoundingClientRect()
  const tx=x===undefined?0:x-r.left-r.width/2,ty=y===undefined?0:y-r.top-r.height/2
  const ratio=clamp(this.ratio*f,1,12)
  this.dx=tx+(this.dx-tx)*ratio/this.ratio;this.dy=ty+(this.dy-ty)*ratio/this.ratio
  this.ratio=ratio;this.render()
 }
 render(img=this.image){
  if(!this.seen||!img.naturalWidth)return
  const {clientWidth:w,clientHeight:h}=this.area
  if(w<28||h<34)return
  const fit=Math.min((w-26)/img.naturalWidth,(h-32)/img.naturalHeight)
  const width=Math.max(1,img.naturalWidth*fit*this.ratio),height=img.naturalHeight*width/img.naturalWidth
  const tx=Math.max((width-w)/2+22,0),ty=Math.max((height-h)/2+22,0)
  this.dx=clamp(this.dx,-tx,tx);this.dy=clamp(this.dy,-ty,ty)
  Object.assign(this.image.style,{width:width+'px',height:height+'px',transform:'translate3d('+Math.round((w-width)/2+this.dx)+'px,'+Math.round((h-height)/2+this.dy)+'px,0)'})
  this.output.textContent=Math.round(this.ratio*100)+'%'
 }
}
export function bindReader(dialog:HTMLElement,p:Work,program:Program,lib:Library){
 const memo=$<HTMLTextAreaElement>('#memo',dialog)
 const flag=$('#memo-flag',dialog)
 memo.addEventListener('input',()=>{
   lib.note(p,memo.value)
   flag.textContent=lib.failed?tr("Check device storage","저장 공간을 확인해 주세요"):memo.value.trim()?tr("Saved on this device","기기에 저장됨"):''
 })
 const abstract=$('.abstract-text',dialog)
 if(abstract)program.abstract(p).then(s=>abstract.textContent=s)
 if(isTalk(p))titleSlide($<HTMLCanvasElement>('#preview-slide',dialog).getContext('2d')!,p,1600,900)
 else if(hasPoster(p))return new Zoom(dialog,p)
}
