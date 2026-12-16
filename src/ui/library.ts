import {tr} from '../language'
import {paperKey, type Paper, type Program} from '../program'
import {tag} from './dom'
const root='neurips-sd25.'
export function read<T>(name:string,fallback:T):T{
 try{return JSON.parse(localStorage.getItem(root+name)??'null')??fallback}catch{return fallback}
}
export function save(name:string,value:unknown){
 try{localStorage.setItem(root+name,JSON.stringify(value));return true}catch{return false}
}
export class Library{
 keys=new Set<string>(read('saved',[]))
 recent=read<string[]>('recent',[])
 notes=read<Record<string,string>>('notes',{})
 name=String(read('name',tr("Researcher","연구자")))
 failed=false
 constructor(public program:Program){
   for(const k of this.keys)if(!program.find(k))this.keys.delete(k)
   this.recent=this.recent.filter(k=>program.find(k))
 }
 private write(k:string,v:unknown){if(!save(k,v))this.failed=true}
 has(p:Paper){return this.keys.has(paperKey(p))}
 toggle(p:Paper){
   const key=paperKey(p)
   if(this.keys.has(key))this.keys.delete(key)
   else this.keys.add(key)
   this.write('saved',Array.from(this.keys))
   return this.keys.has(key)
 }
 visit(p:Paper){
   const key=paperKey(p)
   this.recent=[key,...this.recent.filter(x=>x!==key)].slice(0,100)
   this.write('recent',this.recent)
 }
 setName(n:string){this.name=n.trim().slice(0,32)||tr("Researcher","연구자");this.write('name',this.name)}
 note(p:Paper,text:string){
   const key=paperKey(p)
   if(text.trim())this.notes[key]=text
   else delete this.notes[key]
   this.write('notes',this.notes)
 }
 list(mode:'saved'|'recent'|'notes'){
   const a=mode==='saved'?Array.from(this.keys).reverse():mode==='recent'?this.recent:Object.keys(this.notes).reverse()
   return a.filter(k=>this.program.find(k)).map(k=>this.program.find(k)!)
 }
 markdown(){
   const keys=new Set([...this.keys,...Object.keys(this.notes)])
   return ['# NeurIPS 2025 · '+this.name+tr("’s notebook","의 연구 노트"),...Array.from(keys).map(k=>{
    const p=this.program.find(k)
    if(!p)return ''
    const uri='https://neurips.cc/virtual/2025/loc/san-diego/'+(k.charAt(0)==='p'?'poster':'oral')+'/'+p.id
    return ['## '+p.title,tag(p)+' · Session '+p.session,p.authors,'[NeurIPS]('+uri+')',this.notes[k]??''].join('\n\n')
   })].join('\n\n')
 }
}
