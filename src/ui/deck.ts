import {tr} from '../language'
import type {Talk} from '../program'
import type {Venue} from '../venue'
import {deckPage,slideNumber,type Deck} from '../decks'
import {$,ic,action,setBar,esc} from './dom'
import {Zoom,zoomSurface} from './viewer'

/** A manual reading mode. Decoding and changing the projected page are
 * independent of the clock used for the guide and of the official video. */
export class SlideReader {
 readonly bar=document.createElement('div')
 readonly zoom:Zoom
 private frame:HTMLElement
 private counter:HTMLElement
 private input:HTMLInputElement
 private next:HTMLButtonElement
 private prev:HTMLButtonElement
 private pending=0
 private requested=1
 get page(){return this.requested}
 private images=new Map<number,HTMLImageElement>()
 constructor(readonly host:HTMLElement,private venue:Venue,readonly talk:Talk,private deck:Deck,first:number,readonly resume:boolean){
   host.classList.add('reading-slides')
   this.frame=$('.stage-slide',host)
   this.frame.removeAttribute('data-act')
   this.frame.innerHTML=zoomSurface(talk.title,true,true)
   this.zoom=new Zoom(this.frame)
   const name=tr('Author slides','저자 슬라이드')
   const pdf=tr('Open source PDF','원본 PDF 열기')
   const guide=tr('Play AI guide','AI 해설 듣기')
   const bar=this.bar
   bar.className='deck-panel transport glass'
   bar.innerHTML=`<div class="slide-label">${ic('Presentation',20)}<div><b>${name}</b><a href="${esc(deck.url)}" title="${pdf}" target="_blank" rel="noopener noreferrer">${deck.conference?'NeurIPS PDF':tr('Author PDF','저자 PDF')}${ic('ArrowUpRight',13)}</a></div></div>
   <div class="pagination">${action('prev-slide','ChevronLeft',tr('Previous slide (←)','이전 슬라이드 (←)'))}<output aria-live="polite"></output>${action('next-slide','ChevronRight',tr('Next slide (→)','다음 슬라이드 (→)'))}</div>
   <input type="range" min="1" max="${deck.pages}" step="1" value="1" aria-label="${tr('Slide number','슬라이드 번호')}" ${deck.pages<2?'hidden':''}>
   <button type="button" class="guide-resume" data-act="resume-guide" aria-label="${guide}" title="${guide}">${ic('Headphones',17)}<span>${guide}</span></button>`
   // Mount zoom next to the scrubber so the controls never mask the
   // author's footer. Zoom keeps a direct reference to its readout.
   const controls=$('.image-tools',this.frame)
   controls.className='deck-zoom'
   controls.querySelector('i')?.remove()
   controls.querySelector('[data-act=fit-sheet].icon')?.remove()
   bar.insertBefore(controls,$('.guide-resume',bar))
   this.input=$<HTMLInputElement>('input',bar)
   this.counter=$('output',bar)
   this.next=$<HTMLButtonElement>('[data-act=next-slide]',bar)
   this.prev=$<HTMLButtonElement>('[data-act=prev-slide]',bar)
   this.input.addEventListener('input',()=>this.go(+this.input.value))
   host.append(bar)
   $('.deck-toggle',host).setAttribute('aria-pressed','true')
   $('.underline',host).hidden=true
   this.go(first)
 }
 private image(page:number){
   let img=this.images.get(page)
   if(!img){
      img=new Image()
      img.decoding='async'
      img.src=deckPage(this.talk.id,page)
      this.images.set(page,img)
   }
   return img
 }
 turn(by:number){this.go(this.requested+by)}
 go(n:number){
   const t=this.talk,last=this.deck.pages
   const page=slideNumber(n,last),version=++this.pending
   this.requested=page
   this.prev.disabled=page<=1
   this.next.disabled=page>=last
   this.input.value=String(page)
   if(last>1)setBar(this.input)
   this.counter.textContent=page+' / '+last
   this.bar.setAttribute('aria-busy','true')
   for(const old of this.images.keys())if(Math.abs(old-page)>1)this.images.delete(old)
   const image=this.image(page)
   void image.decode().then(()=>{
     if(version!==this.pending||this.venue.showing!==t)return
     this.venue.projectors.project(t,page,image)
     this.zoom.page(image,t.title+' · '+this.counter.textContent)
     this.bar.setAttribute('aria-busy','false')
     this.bar.dataset.page=String(page)
     if(page<last)this.image(page+1)
     if(page>1)this.image(page-1)
   }).catch(()=>{
     if(version!==this.pending)return
     this.images.delete(page)
     this.bar.setAttribute('aria-busy','false')
     this.counter.textContent='— / '+last
     this.venue.ontoast(tr('Could not open this page. The original PDF is linked in the slide controls.','이 페이지를 열지 못했습니다. 슬라이드 아래의 원본 PDF를 확인해 주세요.'))
   })
 }
 dispose(){
   this.pending++
   this.zoom.dispose();this.images.clear()
   this.host.classList.remove('reading-slides')
   this.frame.innerHTML=''
   this.frame.dataset.act='enlarge'
   this.bar.remove()
   $('.deck-toggle',this.host).setAttribute('aria-pressed','false')
 }
}
