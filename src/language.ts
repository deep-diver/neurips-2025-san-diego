// Language is selected at the start of a visit. English is the default on
// every device. Explicit links may override the saved interface preference
// without changing it or the shared notebook.
export type Language='en'|'ko'
export const languageKey='neurips-sd25.language'
function select():Language{
 try{
   const query=new URL(location.href).searchParams.get('lang')
   if(query==='ko'||query==='en')return query
   return localStorage.getItem(languageKey)==='ko'?'ko':'en'
 }catch{return 'en'}
}
export const language=select()
export const english=language==='en'
export const tr=(en:string,ko:string)=>english?en:ko
export const guideFile=tr('./data/guides.en.json','./data/guides.json')
export const speechFile=tr('./data/voices.en.bin','./data/voices.bin')
export const narration=(id:number)=>tr('./audio/en/','./audio/talks/')+id+'.mp3'
export function chooseLanguage(value:Language){
 if(value===language)return
 const dest=new URL(location.href)
 try{
   localStorage.setItem(languageKey,value)
   dest.searchParams.delete('lang')
 }catch{dest.searchParams.set('lang',value)}
 if(dest.href===location.href)location.reload()
 else location.replace(dest)
}
