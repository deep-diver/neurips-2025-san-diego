import {tr} from '../language'
import {address,booths,boothMap,boothLabel,depthOf,eastEdge,expoDoors,expoHall,matchingBooths,rear,widthOf,type Booth} from '../exhibitors'
import {type Program,shortAuthors,type Poster} from '../program'
import type {Position} from '../space'
import { $, $$, esc, action, ic, link, closeButton, onMobile } from './dom'
import coords from '../../content/marks.json'

const marks:Record<number,number[]>=coords
function stamp(b:Booth){
 const [x,y,w,h]=marks[b.i],s=Math.min(84/w,41/h)
 return '<i class="booth-logo" aria-hidden="true"><i style="width:'+w*s+'px;height:'+h*s+'px;background-size:'+s*4096+'px;background-position:-'+x*s+'px -'+y*s+'px"></i></i>'
}
const at=(b:Booth)=>expoHall(b)+' · '+address(b)
const px=(x:number)=>Math.round((x-79)*10)+18,py=(z:number)=>Math.round((z-rear)*10)+8
const dirUrl='https://neurips.cc/virtual/2025/loc/san-diego/sponsor_list'
function plan(pos:Position){
 const w=px(eastEdge)-18,h=py(0)-8
 const svg=[('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1324 938" class="showfloor" aria-label="'+tr("Exhibit hall booth map","기업 전시홀 부스 배치도")+'">'),
   '<rect x="18" y="8" rx="13" width="'+w+'" height="'+h+'" fill="#fff" stroke="#c4c7d4" stroke-width="3"/>',
   '<path d="M'+px(163.2)+' 9v860" stroke="#d5d9e3" stroke-width="2" stroke-dasharray="8 8"/>']
 const label=(s:string,x:number,z:number,size:number,col='#6e748a',bold=690)=>'<text text-anchor="middle" dominant-baseline="central" font-size="'+size+'" font-weight="'+bold+'" fill="'+col+'" x="'+px(x)+'" y="'+py(z)+'">'+esc(s)+'</text>'
 svg.push(label('HALL B',119.6,-81.46,26),label('HALL A',185,-81.46,26))
 for(const [i,x] of expoDoors.entries()){
  svg.push('<path d="M'+(px(x)-45)+' '+py(0)+'h90" stroke="#bac1d5" stroke-width="10"/>')
  svg.push(label('↑  Lobby '+['B2','B1','A'][i],x,3.76,22,'#4f5468'))
 }
 for(const x of [expoDoors[0],expoDoors[1]])for(const z of [-22.854,-45.31,-68.472]){
   svg.push('<rect x="'+(px(x)-7)+'" y="'+(py(z)-7)+'" width="14" height="14" rx="1" fill="#a1a6bb"/>')
 }
 for(const e of booths){
   const x=px(e.x),y=py(e.z),w=widthOf(e)*10,h=depthOf(e)*10
   const name=boothLabel(e)+' · '+address(e)
   svg.push('<g class="stall '+e.kind+(e.estimated?' approx':'')+'" data-id="'+e.key+'" data-act="booth:'+e.key+'" role="button" aria-label="'+esc(name)+'"><title>'+esc(name)+'</title>'+
    '<rect rx="'+(w<30?2:4)+'" x="'+(x-w*.5)+'" y="'+(y-h*.5)+'" width="'+w+'" height="'+h+'"/>')
   if(w>=28&&h>=28&&!e.estimated){
     const tall=e.kind==='peninsula'&&h>w
     svg.push('<text text-anchor="middle" dominant-baseline="central" transform="translate('+x+' '+y+') rotate('+(tall?-90:0)+')" font-size="'+(w>=56||tall?16:11)+'" font-weight="710">'+esc(e.key)+'</text>')
   }
   svg.push('</g>')
 }
 if(pos.floor==='ground'&&pos.x>=79&&pos.z<=0){
   svg.push('<g pointer-events="none" transform="translate('+px(pos.x)+' '+py(pos.z)+') rotate('+(-pos.yaw*180/Math.PI)+')"><circle r="25" fill="#ff82223a"/><path d="M0 -18L14 14L0 8L-14 14Z" fill="#fd7826" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></g>')
 }
 return svg.join('')+'<g class="booth-pin" pointer-events="none"><path d="M-21 -32a21 21 0 1 1 42 0Q21 -18 0 2Q-21 -18 -21 -32" fill="#5633bf" stroke="white" stroke-width="4"/><circle cy="-32" r="7.5" fill="white"/></g></svg>'
}
function button(e:Booth){
 const more=e.papers?.length
 return '<button type="button" data-act="booth:'+e.key+'" data-key="'+e.key+'"><span><strong>'+esc(boothLabel(e))+'</strong><small>'+esc(at(e))+(more?tr(' · '+more+(more===1?' paper':' papers'),'　·　논문 '+more+'편'):'')+'</small></span>'+ic('ChevronRight',16)+'</button>'
}
export class Exhibition{
 focus?:Booth
 query=''
 scroll=0
 researchScroll=0
 research=false
 detail=false
 constructor(readonly program:Program){}
 open(id?:string){
   this.focus=id?boothMap.get(id):undefined
   this.research=this.detail=false
   this.query='';this.scroll=this.researchScroll=0
   this.detail=!!this.focus
 }
 get papers(){
   return (this.focus?.papers??[]).map(id=>this.program.byId.get(id)).filter((p):p is Poster=>!!p)
 }
 html(pos:Position,back:boolean){
   return `<section class="expo-panel" style="--sheet:url(./expo/marks.webp)">
    <div class="cap">${back?action('back','ArrowLeft',tr("Back","돌아가기")):''}<h2>${tr("Exhibit hall","기업 전시홀")}</h2><small>Exhibit Hall A · B</small><div class="grow"></div>${closeButton()}</div>
    <div class="expo-body">
     <section class="expo-index">
      <label class="query">${ic('Search',17)}<input id="booth-search" type="search" placeholder="${tr("Company or booth number","기업명 또는 부스 번호")}" autocomplete="off" aria-label="${tr("Company or booth number","기업명 또는 부스 번호")}" value="${esc(this.query)}"></label>
      <div class="expo-count"><span aria-live="polite"></span>${link(dirUrl,tr("Official exhibitors","공식 참가사"))}</div>
      <div class="booth-rows scroller"></div>
     </section>
     <section class="expo-lookup">
       <div class="expo-return"><button class="text-button" data-act="directory">${ic('ArrowLeft',16)}${tr("Booth directory","부스 목록")}</button></div>
       <div class="expo-map">${plan(pos)}
        <div class="expo-caption"><span>${tr("Based on the on-site map","현장 안내판 기준 약도")}</span><span><b></b>${tr("Selected booth","선택한 부스")}</span><span><b></b>${tr("Approximate location","위치 추정")}</span></div>
       </div>
       <div class="expo-research" hidden></div>
       <div class="expo-card"></div>
     </section>
    </div>
   </section>`
 }
 bind(d:HTMLElement,fresh:boolean){
   const input=$<HTMLInputElement>('#booth-search',d),list=$('.booth-rows',d)
   const rows=()=>{
    const all=matchingBooths(this.query)
    $('.expo-count span',d).textContent=all.length+tr(this.query.trim()?(all.length===1?' match':' matches'):(all.length===1?' exhibitor':' exhibitors'),this.query.trim()?'곳 검색됨':'곳')
    list.innerHTML=all.length?all.map(button).join(''):('<div class="no-booths"><b>'+tr("No matching booths.","일치하는 부스가 없습니다.")+'</b><p>'+tr("Try an exhibitor name if you don’t know the booth number.","번호가 불확실한 부스는 기업명으로 찾아보세요.")+'</p><button class="chip" data-act="expo">'+tr("All booths","전체 목록")+'</button></div>')
    const hits=new Set(all.map(b=>b.key))
    $$('.stall',d).forEach(el=>el.classList.toggle('lowlight',!hits.has(el.dataset.id!)))
    if(!this.focus||!hits.has(this.focus.key))this.focus=this.query.trim()?all[0]:undefined
    this.paint(d)
   }
   rows()
   if(fresh&&this.focus)this.reveal(d)
   else list.scrollTop=this.scroll
   list.onscroll=()=>{this.scroll=list.scrollTop}
   input.oninput=()=>{
    this.query=input.value;this.focus=undefined
    this.research=this.detail=false
    rows();list.scrollTop=0
   }
   input.onkeydown=e=>{
    if(e.isComposing)return
    if(e.code==='Enter'||e.code==='ArrowDown'){
      const first=$<HTMLButtonElement>('button[data-key]',list)
      if(!first)return
      if(e.code==='Enter'){first.click();input.blur()}else first.focus()
      e.preventDefault()
    }
   }
   if(fresh&&!this.focus&&!onMobile())input.focus()
 }
 private reveal(d:HTMLElement){
   const selected=$('button[data-key].chosen',d)
   selected?.scrollIntoView({block:'nearest'})
 }
 select(id:string,d:HTMLElement){
   this.research=false;this.researchScroll=0
   this.focus=boothMap.get(id);this.detail=true
   if(this.query&&this.focus&&!matchingBooths(this.query).includes(this.focus)){
      this.query=''
      this.bind(d,false);$<HTMLInputElement>('#booth-search',d).value=''
   }else this.paint(d)
   this.reveal(d)
 }
 papersView(visible:boolean,d:HTMLElement){
   this.research=visible;this.researchScroll=0;this.paint(d)
 }
 index(d:HTMLElement){
   this.research=false;this.detail=false;this.paint(d)
   this.reveal(d)
 }
 private paint(d:HTMLElement){
   const e=this.focus
   $('.expo-panel',d).classList.toggle('expanded',this.detail)
   for(const item of $$('[data-key],.stall',d)){
     const sel=(item.dataset.key||item.dataset.id)===e?.key
     item.classList.toggle('chosen',sel)
     item.setAttribute('aria-pressed',String(sel))
   }
   const pin=$('.booth-pin',d)
   pin.style.display=e?'':'none'
   if(e)pin.setAttribute('transform','translate('+px(e.x)+' '+(py(e.z)-depthOf(e)*2.44)+')')
   const card=$('.expo-card',d),panel=$('.expo-research',d)
   panel.hidden=!this.research
   $('.expo-map',d).hidden=this.research
   if(!e){
    card.innerHTML=('<div class="expo-welcome"><b>'+tr("Select a booth number or company.","부스 번호나 기업을 선택하세요.")+'</b><p>'+tr("This layout draws on signs in San Diego and exhibitor information. Estimated positions have no booth number.","샌디에이고 현장의 안내판과 참가사 자료를 참고했습니다. 위치를 추정한 부스는 번호를 생략했습니다.")+'</p></div><button class="primary" data-act="entrance">')+ic('Navigation',17)+(tr("Exhibit entrance","전시홀 입구")+'</button>')
    return
   }
   const count=e.papers?.length
   const more=count?'<button class="soft" data-act="exhibitorPapers">'+(this.research?ic('Map',16)+tr("Floor plan","배치도"):ic('FileText',16)+tr('Related papers ('+count+')','관련 논문 '+count+'편'))+'</button>':''
   card.innerHTML=`<div class="expo-brand">${stamp(e)}
    <div><small>${esc(at(e))}</small><h3>${esc(e.name)}</h3>${link(e.url,e.conference?tr("Event details","행사 관련 자료"):tr("Exhibitor website","참가사 웹사이트"))}</div></div>
    <div class="expo-visit">${more}<button class="secondary" data-act="walkbooth:${e.key}">${ic('Footprints',17)}${tr("Walk there","걸어가기")}</button><button class="primary" data-act="visitbooth:${e.key}">${ic('Navigation',17)}${tr("Go now","바로 이동")}</button></div>`
   if(!this.research){panel.innerHTML='';return}
   panel.innerHTML=('<div class="expo-results"><b>'+tr('Related papers ('+count+')','관련 논문 '+count+'편')+'</b><small>'+tr("The exhibitor listed these papers, which also have entries in the San Diego poster program.","참가사가 공개한 목록에서 샌디에이고 포스터와 연결된 논문입니다.")+'</small></div><div class="scroller">')+this.papers.map(p=>
    '<article class="result"><button class="result-open" data-act="paper:p'+p.id+'"><div class="factors"><strong>POSTER #'+p.number+'</strong><span>S'+p.session+(' '+tr("· Dec","· 12월")+' ')+this.program.sessions[p.session].day+(tr("","일")+'</span></div><h3>')+esc(p.title)+'</h3><p>'+esc(shortAuthors(p.authors,4))+'</p></button></article>'
   ).join('')+'</div>'
   const research=$('.scroller',panel);research.scrollTop=this.researchScroll
   research.onscroll=()=>this.researchScroll=research.scrollTop
 }
}
