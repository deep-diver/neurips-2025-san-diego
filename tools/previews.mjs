// Build each preview directly from its public poster sheet. This offline step is optional.
// Only official, publicly listed image URLs are used. Nothing is authenticated.
// Requests are serial, with no automated retries on rate-limit responses.
import sharp from 'sharp'
import fs from 'node:fs/promises'
import {existsSync} from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import https from 'node:https'
// Reuse a single TLS connection when permitted by the origin. Leave the
// crawl delay *after* the final byte before considering another sheet.
const agent=new https.Agent({keepAlive:true,keepAliveMsecs:15000,maxSockets:1,maxFreeSockets:1})
const fetchSheet=url=>new Promise((resolve,reject)=>{
  const req=https.get(url,{agent,signal:AbortSignal.timeout(110000),headers:{'user-agent':'NeurIPS-SD-Local-Viewer/1.0 (personal exhibition previews)'}},res=>{
    let size=0
    const chunks=[]
    res.on('data',buf=>{
      size+=buf.byteLength
      if(size>52000000){res.destroy(new Error('excessive file size'));return}
      chunks.push(buf)
    })
    res.once('error',reject)
    res.once('end',()=>resolve({code:res.statusCode,data:Buffer.concat(chunks)}))
  })
  req.once('error',reject)
})
const dir='tmp/preview',large='tmp/full'
await Promise.all([fs.mkdir(dir,{recursive:true}),fs.mkdir(large,{recursive:true})])
const cat=JSON.parse(await fs.readFile('static/data/program.json','utf8'))
let x=cat.posters.filter(p=>p.image)
const full=process.argv.includes('--full')
// Thumbnail files can contain only the authors' teaser figure or a logo.
// For an offline exhibition always derive previews from the actual sheet.
const refresh=process.argv.includes('--refresh')
const rejected=new Set((await fs.readFile('tmp/previews.log','utf8').catch(()=>'' )).split('\n')
  .map(line=>Number(line.match(/^File error (\d+) Unexpected image/)?.[1])).filter(Boolean))
const only=process.argv.find(a=>a.startsWith('--papers='))?.slice(9).split(',').map(Number)
if(only){
  if(!only.length||only.some(id=>!x.some(p=>p.id===id)))throw Error('Unknown public paper id')
  x=x.filter(p=>only.includes(p.id))
}
if(full||refresh)x=x.filter(p=>!p.cached&&!existsSync(large+'/'+p.id+'.webp'))
function priority(p){return (rejected.has(p.id)?-140:0)+(full&&p.image===1?-76:0)+(p.id===119944||p.id===118937||p.id===119100?-100:0)+(p.award?-60:p.talk?-30:0)+(p.session===1?0:5+p.session)+Math.abs(p.number/100-36)*.04}
x.sort((a,b)=>priority(a)-priority(b))
let next=0,total=0,completed=0,fail=0,stopped=false
const limit=Number(process.argv.slice(2).find(s=>/^\d+$/.test(s))||x.length)
if(full&&!only&&limit===x.length)throw Error('Choose a small explicit count of full-size sheets')
const guard='tmp/previews.next'
if(existsSync(guard))next=Number(await fs.readFile(guard,'utf8'))||0
process.once('SIGINT',()=>{stopped=true})
process.once('SIGTERM',()=>{stopped=true})
for(const p of x){
 if(stopped)break
 const out=dir+'/'+p.id+'.webp'
 if(!full&&!refresh&&existsSync(out))continue
 const raw='tmp/posters/'+p.id+'.png'
 const index='./static/posters/'+p.id+'-sm.webp'
 let input
 if((!full&&existsSync(index))||existsSync(raw))input=(!full&&existsSync(index))?index:raw
 else{
  if(total>=limit)break
  const url='https://neurips.cc/media/PosterPDFs/NeurIPS%202025/'+p.id+'.png'
  if(next>Date.now())await delay(next-Date.now())
  if(stopped)break
  total++
  try{
   const {code,data}=await fetchSheet(url)
   if([403,429].includes(code)){console.log('Paused after HTTP '+code);break}
   if(code!==200)throw new Error('HTTP '+code)
   input=data
  }catch(e){console.log('Request error',p.id,e.code,e.message.trim().slice(-90));if(++fail>6)break;continue}
  finally{next=Date.now()+10080;await fs.writeFile(guard,String(next))}
 }
 try{
  const img=sharp(input,{limitInputPixels:80e6})
  const meta=await img.metadata()
  if(!['png','jpeg','webp','avif'].includes(meta.format)||meta.width<64)throw new Error('Unexpected image '+meta.format+' '+meta.width+'x'+meta.height)
  if(!p.cached&&meta.width>540){
   // Save the legible version now, avoiding any second request in the hall.
   const name=large+'/'+p.id
   await img.clone().resize({width:3000,height:2400,fit:'inside',withoutEnlargement:true}).flatten({background:'#fff'})
    .webp({quality:91,smartSubsample:true}).toFile(name+'.partial')
   await fs.rename(name+'.partial',name+'.webp')
   if(existsSync(out)){
     // Derive both display sizes from the same source, even for authors
     // whose search tile was created from a different graphical abstract.
     const small=out+'.new'
     await img.clone().resize({width:416,height:312,fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).webp({quality:88}).toFile(small)
     await fs.rename(small,out)
   }
  }
  if(!existsSync(out)){
   await img.resize({width:416,height:312,fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).webp({quality:88}).toFile(out+'.partial')
   await fs.rename(out+'.partial',out)
  }
  console.log(new Date().toISOString().slice(11,19),++completed,p.id,p.session,p.number,meta.width,meta.height,typeof input==='string'?'cached':input.length)
  fail=0
 }catch(e){console.log('File error',p.id,e.message.slice(0,110));if(++fail>6)break}
}
agent.destroy()
console.log('Completed',completed,'previews with',total,'requests')
