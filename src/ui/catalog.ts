import {tr} from '../language'
import {deckFor} from '../decks'
import {hasPoster, dayString, shortDate, isTalk, labels, norm, paperKey, roomName, rooms, sessions, shortAuthors, type Poster, type Program, type Room, type Session, type Talk} from '../program'
import {action, closeButton, esc, hasAward, ic, kbd, num, $, $$, tag, type Work} from './dom'
import type {Library} from './library'

type BookTab='saved'|'notes'|'recent'
export type Page='poster'|'talk'|'book'
function opt(key:string|number,label:string,value:string|number){
 return '<option value="'+esc(key)+'" '+(value===key?'selected':'')+'>'+esc(label)+'</option>'
}
export function bookmark(p:Work,lib:Library,cls=''){
 const yes=lib.has(p)
 return action('save:'+paperKey(p),'Bookmark',yes?tr("Remove bookmark","보관함에서 빼기"):tr("Save paper","논문 저장"),'mark '+(yes?'is-saved ':'')+cls)
}
export function infoLine(p:Work,program:Program,place=true){
 if(isTalk(p))return dayString(p.day)+' · '+p.start+' – '+p.end+(place?' · '+roomName[p.room]:' PST')
 const s=program.sessions[p.session]
 return dayString(s.day)+' · '+s.start+' – '+s.end+(' '+tr("· Session","· 세션")+' ')+p.session
}
const hintMap:Record<string,string>={'대규모언어모델':'llm','언어모델':'language model','거대언어모델':'llm','학습':'learning','추론':'reasoning','로봇':'robot','강화학습':'reinforcement learning','생성':'generat','평가':'evaluat','멀티모달':'multimodal','최적화':'optimization','확산':'diffusion','정렬':'alignment','압축':'compress','그래프':'graph','안전':'safety','에이전트':'agent','트랜스포머':'transformer','어텐션':'attention','이미지':'image','비디오':'video','검색':'retrieval','인공지능':'ai','보상':'reward','수학':'math','양자화':'quantiz','표현':'representation','음성':'speech','의료':'medical'}

export function query(program:Program,rows:Work[],search:string,library?:Library){
 if(!search)return rows
 const number=search.match(/^(?:#|poster\s*#?\s*|board\s*#?\s*)(\d+)$/i)
 if(number)return rows.filter(x=>!isTalk(x)&&x.number===Number(number[1]))
 const clean=norm(search)
 const terms=clean.split(' ').filter(Boolean)
 const translated=hintMap[search.replace(/\s/g,'')]?.split(' ')||terms.map(x=>hintMap[x]??x)
 const notes=library?.notes
 return rows.filter(p=>program.match(p,terms)||program.match(p,translated)||!!notes?.[paperKey(p)]&&norm(notes[paperKey(p)]).includes(clean))
}
export class CatalogPane {
 page:Page='poster'
 sub:BookTab='saved'
 session:Session|0=0
 room:Room|''=''
 topic=''
 feature=''
 search=''
 matches:Work[]=[]
 limit=32
 scroll=0
 private host!:HTMLElement
 constructor(public program:Program,public lib:Library){}
 open(page:Page,room?:Room,session?:Session){
   this.page=page;this.room=room??'';this.session=session??0
   this.feature=this.search=this.topic='';this.sub='saved';this.limit=32;this.scroll=0
 }
 private results(){
  const c=this.program
  const all=this.session===0
  let rows:Work[]
  if(this.page==='poster'){
   const options=c.posters.filter(p=>(all||p.session===this.session)&&(!this.topic||(p.topic.split(' / ')[0]||'other')===this.topic)&&(!this.feature||this.feature==='award'&&p.award||this.feature==='images'&&hasPoster(p)||this.feature==='spotlight'&&p.kind==='spotlight'||this.feature==='oral'&&p.talk||this.feature==='slides'&&p.talk&&deckFor(p.talk)||this.feature===p.track))
   const sorted=query(c,options,this.search.trim())
   const n=Number(this.search)
   const priority=(p:Poster)=>(p.number===n?-100:0)+(p.award?-12:0)+(p.talk?-4:0)+(hasPoster(p)?-1:0)
   rows=sorted.sort((a,b)=>priority(a as Poster)-priority(b as Poster))
  }else if(this.page==='talk'){
   rows=query(c,c.talks.filter(t=>(all||t.session===this.session)&&(!this.room||t.room===this.room)&&(!this.feature||this.feature==='award'&&t.award||this.feature==='slides'&&deckFor(t.id))),this.search.trim())
  }else rows=query(c,this.lib.list(this.sub),this.search.trim(),this.lib)
  return rows
 }
 private select(){
   const p=this.page
   const s=('<label class="filter"><select data-field="session" aria-label="'+tr("Session","세션")+'">')+opt(0,tr("All sessions","모든 세션"),this.session)+sessions.map(j=>{
     const q=this.program.sessions[j]
     return opt(j,'S'+j+' · '+shortDate(q.day)+' '+(p==='talk'?(j%2?'10:00':'15:30'):q.start),this.session)
   }).join('')+'</select>'+ic('ChevronDown',14)+'</label>'
   const t=p==='talk'?('<label class="filter"><select data-field="room" aria-label="'+tr("Room","발표실")+'">')+opt('',tr("All rooms","전체 발표실"),this.room)+rooms.map(r=>opt(r,r+' · '+roomName[r],this.room)).join('')+'</select>'+ic('ChevronDown',14)+'</label>':('<label class="filter"><select data-field="topic" aria-label="'+tr("Topic","연구 분야")+'">')+opt('',tr("All topics","전체 분야"),this.topic)+Object.entries(labels).map(([k,v])=>opt(k||'other',v,this.topic)).join('')+'</select>'+ic('ChevronDown',14)+'</label>'
   const special=p==='talk'?'':[['images',tr("Poster available","원본 포스터")],['oral',tr("Oral","구두 채택")],['spotlight',tr("Spotlight","스포트라이트")],['Datasets & Benchmarks',tr("Datasets","데이터셋")],['Position',tr("Position","포지션")],['Journal',tr("Journal","저널")]].map(([k,v])=>opt(k,v,this.feature)).join('')
   const f=('<label class="filter"><select data-field="feature" aria-label="'+tr("Track","유형")+'">')+opt('',tr("All tracks","전체 유형"),this.feature)+opt('award',tr("Awards","수상작"),this.feature)+opt('slides',tr('Author slides','저자 슬라이드'),this.feature)+special+'</select>'+ic('ChevronDown',14)+'</label>'
   return s+t+f
 }
 html(){
   return `<section class="catalog">
    <div class="cap"><h2>${tr("Conference program","학회 프로그램")}</h2>${closeButton()}</div>
    <div class="tabs index-tabs">
     <button data-act="browse:poster" class="${this.page==='poster'?'selected':''}">${tr("Posters","포스터")} <small>${num(this.program.posters.length)}</small></button>
     <button data-act="browse:talk" class="${this.page==='talk'?'selected':''}">${tr("Talks","구두 발표")} <small>${this.program.talks.length}</small></button>
     <button data-act="browse:book" class="${this.page==='book'?'selected':''}">${ic('NotebookPen',17)} ${tr("Notebook","연구 노트")}</button>
    </div>
    ${this.page==='book'?`<div class="researcher"><div class="id-ring">${ic('UserRound',23)}</div><div><input maxlength="32" id="nickname" aria-label="${tr("Researcher name","연구자 이름")}" value="${esc(this.lib.name)}"><span>NeurIPS 2025 · SAN DIEGO</span></div>${action('export','Download',tr("Export notebook","연구 노트 내보내기"))}</div>`:''}
    <label class="query">${ic('Search',20)}<input id="query" enterkeyhint="search" type="search" autocomplete="off" spellcheck="false" aria-label="${tr("Search papers","논문 검색")}" placeholder="${this.page==='poster'?tr("Title, author, topic or poster number","제목, 저자, 분야, #포스터 번호"):this.page==='talk'?tr("Talk title, speaker or keyword","발표 제목, 저자, 키워드"):tr("Search papers and notes","논문 또는 메모 내용")}" value="${esc(this.search)}"></label>
    <div class="filters">${this.page==='book'?([['saved',tr("Saved","보관함")],['notes',tr("Notes","메모")],['recent',tr("Recent","최근 본 논문")]] as const).map(([k,v])=>'<button data-act="sub:'+k+'" class="chip '+(this.sub===k?'selected':'')+'">'+v+' '+this.lib.list(k).length+'</button>').join(''):this.select()}</div>
    <div class="summaryline"><b id="total" aria-live="polite"></b>${this.page!=='book'?'<button data-act="reset" class="text-button">'+ic('RotateCcw',14)+(tr("Reset filters","필터 초기화")+'</button>'):('<small>'+tr("Saved on this device","이 기기에 저장됨")+'</small>')}</div>
    <div id="results" class="results scroller" tabindex="-1"></div>
   </section>`
 }
 bind(host:HTMLElement,focus=false){
   this.host=host
   const input=$<HTMLInputElement>('#query',host)
   input.addEventListener('input',()=>{this.search=input.value;this.refresh()})
   input.addEventListener('keydown',e=>{
    if(e.code==='Enter'&&!e.isComposing)$('#results .result-open',host)?.click()
   })
   const nickname=$<HTMLInputElement>('#nickname',host)
   nickname?.addEventListener('change',()=>this.lib.setName(nickname.value))
   for(const el of $$<HTMLSelectElement>('select',host)){
    el.addEventListener('change',()=>{
     const field=el.dataset.field
     if(field==='session')this.session=+el.value as Session|0
     if(field==='room')this.room=el.value as Room|''
     if(field==='topic')this.topic=el.value
     if(field==='feature')this.feature=el.value
     this.refresh()
    })
   }
   const list=$('#results',host)
   list.addEventListener('scroll',()=>{
     this.scroll=list.scrollTop
     if(list.scrollTop>0&&list.scrollHeight-list.scrollTop-list.clientHeight<340&&this.matches.length>this.limit)this.more()
   },{passive:true})
   this.refresh(true);list.scrollTop=this.scroll
   if(focus&&innerWidth>760)input.focus({preventScroll:true})
 }
 more(){
   const old=this.limit
   this.limit+=32
   $('#more',this.host)?.remove()
   $('#results',this.host).insertAdjacentHTML('beforeend',this.draw(old))
 }
 refresh(restore=false){
   if(!restore){this.limit=32;this.scroll=0}
   this.matches=this.results()
   const list=$('#results',this.host)
   $('#total',this.host).textContent=tr(num(this.matches.length)+(this.matches.length===1?' result':' results'),(this.search?'검색 결과 ':'')+num(this.matches.length)+'편')
   list.innerHTML=this.draw(0)
   if(!restore)list.scrollTop=0
 }
 draw(start:number){
  const {matches,program,lib}=this
  if(!matches.length){
    const noentries=this.page==='book'&&!this.search.trim()
    const text=noentries?{saved:tr("Use the bookmark on a paper to save it here.","논문에서 북마크를 눌러 보관하세요."),notes:tr("Open a paper to jot down a note.","논문을 읽으며 메모를 남겨 보세요."),recent:tr("Papers you open will appear here.","열어 본 논문이 여기에 표시됩니다.")}[this.sub]:tr("Try another search or a different session.","다른 키워드나 세션으로 검색해 보세요.")
    return '<div class="empty">'+ic(noentries?'BookOpen':'Search',34)+'<h3>'+(noentries?tr("Nothing here yet","아직 기록이 없습니다"):tr("No matching papers","일치하는 논문이 없습니다"))+'</h3><p>'+text+'</p><button class="soft" data-act="'+(noentries?'browse:poster':'reset')+'">'+(noentries?tr("Browse papers","논문 둘러보기"):tr("Clear search","검색 초기화"))+'</button></div>'
  }
  const list=matches.slice(start,this.limit).map(p=>{
    const talk=isTalk(p),key=paperKey(p),note=lib.notes[key],title=talk?program.guides[p.id]?.title:null
    const label=talk?infoLine(p,program):shortDate(program.sessions[p.session].day)+(' '+tr("· Session","· 세션")+' ')+p.session
    const id=talk?p.id:p.talk
    const deck=id&&deckFor(id)
    const slides=deck?'<span class="page-count">'+ic('Presentation',14)+(deck.pages===1?tr('1 slide','슬라이드 1장'):tr(deck.pages+' slides','슬라이드 '+deck.pages+'장'))+'</span>':''
    return `<article class="result">
     <button class="result-open" data-act="paper:${key}">
      <div class="factors"><strong>${tag(p)}</strong><span>${label}</span>${hasAward(p)}${slides}</div>
      <h3>${esc(p.title)}</h3>
      ${title?'<div class="guide-heading">'+ic('Headphones',14)+esc(title)+'</div>':''}
      <p>${esc(shortAuthors(p.authors,3))}</p>
      ${note&&this.page==='book'?'<small class="note-line">'+ic('NotebookPen',14)+esc(note.slice(0,116))+'</small>':''}
     </button>
     <div class="row-controls">${bookmark(p,lib)}${action((talk?'listen:':'jump:')+key,talk?'CirclePlay':'LocateFixed',talk?tr("Listen to AI guide","한국어 해설 듣기"):tr("Go to poster","포스터 앞으로 이동"),'shortcut',19)}</div>
    </article>`
  }).join('')
  return list+(matches.length>this.limit?('<button data-act="more" id="more" class="soft">'+tr("Show more","더 보기")+' ')+ic('ChevronDown',14)+'</button>':'<div class="spacer"></div>')
 }
}
