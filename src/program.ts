import {tr,english,guideFile} from './language'
import authorMaterials from '../content/author-material.json'

export type Room = 'A'|'B'|'C'|'D'|'E'
export type Session = 1|2|3|4|5|6
export interface Paper {
  id:number; title:string; authors:string; session:Session; award?:string; slides?:string
  file?:string; article?:string; publishedAs?:string
}
export interface Poster extends Paper {
  number:number; image:0|1|2; cached?:boolean; preview?:boolean; review?:string; talk?:number
  topic:string; track?:string; kind:'poster'|'spotlight'|'oral'
}
export interface Talk extends Paper {
  room:Room; track:string; start:string; end:string; day:number; abstract:string; poster?:number; video?:number
}
export interface Guide {
  title:string; lines:string[]; times:number[]; length:number; cues?:[number,number,number][]; avatar?:number
}
export interface Schedule {day:number; start:string; end:string; atlas?:number}
export interface Catalog {sessions:Record<Session,Schedule>; posters:Poster[]; talks:Talk[]}
export const sessions: Session[]=[1,2,3,4,5,6]
export const rooms:Room[]=['A','B','C','D','E']
export const roomName:Record<Room,string>={A:'Exhibit Hall F·G·H',B:'Ballroom 6AB',C:'Ballroom 20AB',D:'Ballroom 6CDEF',E:'Ballroom 20D'}
export const official='https://neurips.cc'
export const eventURL=(p:Paper)=>official+'/virtual/2025/loc/san-diego/'+('room' in p?'oral':'poster')+'/'+p.id
export const articleURL=(p:Poster|Talk)=>p.file?'https://proceedings.neurips.cc/paper_files/paper/2025/file/'+p.file+'.pdf':
  p.article??('review' in p&&p.review?'https://openreview.net/pdf?id='+encodeURIComponent(p.review):undefined)
export const videoURL=(t:Talk)=>eventURL(t)+(t.video?'#presentation-embed-'+t.video:'')
export const imageURL=(id:number)=>official+'/media/PosterPDFs/NeurIPS%202025/'+id+'.png'
type AuthorMaterial={source:string;poster?:string;slides?:string}
export const authorOf=(p:Poster)=>(authorMaterials as Record<number,AuthorMaterial|undefined>)[p.id]
// Keep "image" reserved for the availability flag in the official index.
export const hasPoster=(p:Poster)=>!!p.image||!!(p.cached&&authorOf(p)?.poster)
export const originalSheet=(p:Poster)=>authorOf(p)?.poster??imageURL(p.id)
export const localPoster=(p:Poster,small=false)=>'./posters/'+p.id+(small?'-sm':'')+'.webp'
export const posterURL=(p:Poster,small=false)=>p.cached?localPoster(p,small):small&&p.preview?'./previews/'+p.id+'.webp':imageURL(p.id)
export const shortAuthors=(s:string,n=2)=>{let a=s.split(' · ');return a.slice(0,n).join(', ')+(a.length>n?(' '+tr("and","외")+' ')+(a.length-n)+tr(" more","명"):'')}
export const shortDate=(d:number)=>tr('Dec '+d,'12/'+d)
export function dayString(d:number){return english?['Wed','Thu','Fri'][d-3]+', Dec '+d:'12월 '+d+'일 ('+['수','목','금'][d-3]+')'}
export const paperKey=(p:Paper)=>'room' in p?'t'+p.id:'p'+p.id
export const isTalk=(p:Paper):p is Talk=>'room' in p
export const norm=(s:string)=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
export const labels:Record<string,string>={
 'Computer Vision':tr("Computer Vision","컴퓨터 비전"),'Deep Learning':tr("Deep Learning","딥러닝"),'Reinforcement Learning':tr("Reinforcement Learning","강화학습"),'Theory':tr("Theory","이론"),
 'Data-centric AI':tr("Data-centric AI","데이터 중심 AI"),'Probabilistic Methods':tr("Probabilistic Methods","확률적 방법"),'Optimization':tr("Optimization","최적화"),'General Machine Learning':tr("General Machine Learning","일반 기계학습"),
 'Applications':tr("Applications","응용"),'Social Aspects':tr("Social Aspects","사회적 영향"),'':tr("Other","기타")
}
export class Program {
  posters:Poster[]
  talks:Talk[]
  sessions: Catalog['sessions']
  byId = new Map<number,Poster>()
  byTalk = new Map<number,Talk>()
  guides:Record<string, Guide>
  text = new Map<number,Promise<Record<string,string>>>()
  searchIndex = new Map<number,string>()
  constructor(cat:Catalog,guides:Record<string, Guide>){
    this.guides=guides
    this.sessions=cat.sessions
    this.posters=cat.posters
    this.talks=cat.talks
    for(const p of this.posters) this.byId.set(p.id,p)
    for(const t of this.talks) this.byTalk.set(t.id,t)
    for(const p of [...this.posters,...this.talks]){
      const topic=isTalk(p)?[p.track,roomName[p.room],guides[p.id]?.title??'',p.session+p.room]:[p.topic,labels[p.topic.split(' / ')[0]],p.track,p.kind,String(p.number)]
      this.searchIndex.set(p.id,norm([p.title,p.publishedAs,p.authors,...topic,p.award,p.id].join(' ')))
    }
  }
  static async load(){
    const [c,g]=await Promise.all([fetch('./data/program.json').then(r=>r.json()),fetch(guideFile).then(r=>r.json())])
    return new Program(c,g)
  }
  match(p:Paper,terms:string[]){
    const s=this.searchIndex.get(p.id)!
    return terms.every(t=>s.includes(t))
  }
  find(key:string):Poster|Talk|undefined {return key[0]==='p'?this.byId.get(+key.slice(1)):this.byTalk.get(+key.slice(1))}
  inSession(s:number){return this.posters.filter(p=>p.session===s)}
  inRoom(room:Room,s?:number){return this.talks.filter(t=>t.room===room&&(!s||s===t.session))}
  async abstract(p:Paper){
    if(isTalk(p))return p.abstract
    // One record has neither artwork nor an abstract. Label and cite this
    // separately written summary without altering the conference metadata.
    if(p.id===122014)return (tr("Journal summary · This paper extends consistency results for k-means clustering to spaces with different geometries, including Riemannian manifolds and Wasserstein spaces. It also proves strong consistency for the elbow method, which chooses the number of clusters from the data, and for k-medoids, which chooses observed points as centers.","학술지 논문 요약 · k-평균 군집화에 관한 일치성 정리를 두 방향으로 확장합니다. 리만 다양체나 바서슈타인 공간처럼 유클리드 공간과 기하 구조가 다른 곳에서 관측한 자료를 다룹니다. 군집 수를 자료에서 정하는 엘보 방법과 실제 관측값을 중심으로 정하는 k-메도이드에도 같은 이론을 적용해 강한 일치성을 보입니다.")+'\n\nAdam Quinn Jaffe, The Annals of Statistics 53(4), 1559–1586 (2025). DOI 10.1214/25-AOS2514')
    const chunk=Math.floor(p.id/250)
    try{
      if(!this.text.has(chunk)) this.text.set(chunk,fetch('./data/text-'+chunk+'.json').then(r=>r.json()))
      const block=await this.text.get(chunk)!
      return block[p.id]||tr("The official program has no abstract for this paper.","공식 프로그램에 등록된 초록이 없습니다.")
    }catch{this.text.delete(chunk);return tr("The abstract could not load. Open the paper using the NeurIPS link below.","초록을 열지 못했습니다. 아래의 NeurIPS 링크에서 논문을 확인해 주세요.")}
  }
}
