// Run after the poster queue, never concurrently. Only public PDF
// entries in the supplied San Diego program are requested.
import {setTimeout as delay} from 'node:timers/promises'
import {existsSync} from 'node:fs'
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises'
import https from 'node:https'
import {slides} from './slide-sources.mjs'
const list=slides.filter(s=>s.conference)
if(!process.argv.includes('--fetch')){
 console.log(list.map(s=>s.id+'  '+s.url).join('\n'))
 process.exit(0)
}
await mkdir('tmp/presentations',{recursive:true})
const guard='tmp/previews.next'
const agent=new https.Agent({keepAlive:true,maxSockets:1,maxFreeSockets:1})
let stopped=false
process.once('SIGINT',()=>{stopped=true})
process.once('SIGTERM',()=>{stopped=true})
async function request(url){
 return new Promise((resolve,reject)=>{
   const q=https.get(url,{agent,signal:AbortSignal.timeout(112000),
      headers:{'user-agent':'NeurIPS-SD-Local-Viewer/1.0 (personal lecture viewer)'}},r=>{
      const chunks=[]
      let n=0
      r.on('data',b=>{
         n+=b.byteLength
         if(n>78000000)r.destroy(new Error('File exceeds budget'))
         else chunks.push(b)
      })
      r.once('end',()=>resolve([r.statusCode,Buffer.concat(chunks)]))
      r.once('error',reject)
   })
   q.once('error',reject)
 })
}
let consecutive=0
try{
 for(const {id,url,input} of list){
    if(stopped)break
    if(existsSync(input))continue
    const wait=Number(await readFile(guard,'utf8').catch(()=>'0'))-Date.now()
    if(wait>0)await delay(wait)
    if(stopped)break
    try{
       const [code,data]=await request(url)
       if([403,429].includes(code)){console.log('Paused after response',code);break}
       if(code!==200||data.subarray(0,5).toString()!=='%PDF-')throw Error('No PDF at response '+code)
       await writeFile(input+'.partial',data)
       await rename(input+'.partial',input)
       console.log(new Date().toISOString(),id,data.length)
       consecutive=0
    }catch(e){
       console.log('File unavailable',id,e.message.slice(0,110))
       if(++consecutive>2)break
    }finally{await writeFile(guard,String(Date.now()+10080))}
 }
}finally{agent.destroy()}
