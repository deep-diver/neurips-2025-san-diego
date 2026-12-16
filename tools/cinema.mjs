// node tools/cinema.mjs proof 7680 4 0.21 120,349,615,815,1030,1370,1590,1750,2020,2388,2720
import {createServer} from 'vite'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {createWriteStream} from 'node:fs'
import {mkdir,writeFile,stat,rename,statfs} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {pipeline} from 'node:stream/promises'
import {cinemaScene} from './cinema-scene.mjs'

const [name='proof',w='7680',n='4',angle='0.22',list='127,1350,1750,2720']=process.argv.slice(2)
const width=Number(w),height=width*9/16,samples=Number(n),shutter=Number(angle)
const frames=list.split(',').flatMap(token=>{
 const [a,b=a]=token.split('-').map(Number)
 return Array.from({length:b-a+1},(_,i)=>a+i)
})
if(!/^[a-zA-Z0-9_-]+$/.test(name)||![1,2,4,8].includes(samples)||![1280,1920,3840,5760,7680].includes(width)||!(shutter>=0&&shutter<=1)||!frames.length||frames.some((x,i)=>!(Number.isInteger(x)&&x>=0&&x<2880&&(i===0||x>frames[i-1]))))throw Error('Invalid command')
const root='tmp/'+name,url='/__frame_'+randomUUID()
const size=width*height*4
await mkdir(root,{recursive:true})
const target=i=>root+'/'+String(i).padStart(4,'0')+'.rgb10'
const settings={width,height,samples,shutter}
const log=(...info)=>console.log(new Date().toISOString().slice(11,19),...info)
let cursor=0,start,finish,fail
const done=new Promise((yes,no)=>{finish=yes;fail=no})
const timer=setTimeout(()=>fail(Error('No frames for 120 s')),120000)
const startScript=`
import {mount} from '/tools/cinema-camera.mjs'
const options=${JSON.stringify({...settings,url})}
const log=async (...items)=>{
 const res=await fetch(options.url+'/event',{method:'POST',body:JSON.stringify(items)})
 if(!res.ok)throw Error('Log rejected')
}
try{
 window.addEventListener('error',e=>{log('error',String(e.message))})
 const frames=${JSON.stringify(frames)}
 while(document.body.dataset.ready!=='true')await new Promise(ok=>setTimeout(ok,100))
 const cuts=await mount(options)
 await log('ready',cuts)
 let count=0
 for(const frame of frames){
    const info=await window.renderFilm(frame)
    count++
    if(count%12===0||count<=4||frames.length<80||cuts.includes(frame)||frame===frames.at(-1)){
      await window.flushFilm()
      await log('frame',...info)
    }
 }
 await window.flushFilm()
 await log('done',count)
}catch(e){await log('error',e.stack||String(e))}
` 
const output={name:'offline-frames',transformIndexHtml(){return [{tag:'script',attrs:{type:'module'},children:startScript,injectTo:'body'}]},configureServer(server){
  server.middlewares.use(async (req,res,next)=>{
    if(!req.url?.startsWith(url+'/'))return next()
    if(req.method!=='POST'||req.headers.origin!==server.resolvedUrls.local[0].slice(0,-1)){res.writeHead(403).end();return}
    if(req.url===url+'/event'&&Number(req.headers['content-length'])<65000){
       try{
         let body=''
         for await(const chunk of req)body+=chunk
         const [type,...args]=JSON.parse(body)
         if(type==='ready'){
           const cuts=args[0]
           log('Started',name,JSON.stringify(settings),cuts.join(','))
           await writeFile(root+'/settings.json',JSON.stringify({...settings,cuts,frames}))
           start=Date.now()
         }else if(type==='frame')log('frame',...args,'avg',Math.round((Date.now()-start)/cursor),'ms')
         else if(type==='error')fail(Error(args[0]))
         else if(type==='done'&&cursor===frames.length&&cursor===args[0])finish()
         res.writeHead(200).end()
       }catch(e){fail(e);res.writeHead(400).end()}
       return
    }
    if(req.url!==url+'/'+frames[cursor]||Number(req.headers['content-length'])!==size){
       res.writeHead(400).end();return
    }
    const file=target(frames[cursor])
    try{
      timer.refresh()
      if(cursor%12===0){
         const {bavail,bsize}=await statfs(root)
         if(bavail*bsize<80*1024**3)throw Error('Low disk space')
      }
      await pipeline(req,createWriteStream(file+'.part'))
      if((await stat(file+'.part')).size!==size)throw Error('Short write')
      await rename(file+'.part',file)
      cursor++
      res.writeHead(200).end()
    }catch(e){console.error(e);res.writeHead(500).end()}
  })
}}
const server=await createServer({logLevel:'error',plugins:[cinemaScene(),output],server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null,headers:{'Content-Security-Policy':"default-src 'self' blob: data: 'unsafe-inline' 'unsafe-eval'"}}})
await server.listen()
const base=server.resolvedUrls.local[0]
// Standalone Chrome keeps raw pixels off the debugging protocol. Use a new
// profile for each export, with no access to the visitor's browser storage.
const profile=await mkdtemp(join(tmpdir(),'tour-'))
const app=process.env.CHROME_PATH??(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'google-chrome')
const browser=spawn(app,[
  '--headless=new','--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-background-networking',
  '--disable-component-update','--disable-extensions','--disable-sync','--disable-renderer-backgrounding','--mute-audio','--enable-webgl',
  '--use-angle='+(process.platform==='darwin'?'metal':'default'),'--window-size=1280,720',base+'?inspect&lang=en'
],{stdio:['ignore','ignore','pipe']})
browser.stderr.on('data',b=>{const msg=String(b);if(/WebGL|CONSOLE|out of memory|exception/i.test(msg))console.log(msg.slice(0,220))})
browser.once('error',fail)
const exited=once(browser,'exit')
exited.then(()=>fail(Error('Browser closed')),fail)
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>fail(Error(signal)))
try{
 await done
 log('Complete',cursor,'frames in',((Date.now()-start)/1000).toFixed(1),'s')
}finally{
 clearTimeout(timer)
 if(browser.pid){browser.kill('SIGTERM');await exited}
 await server.close()
 await rm(profile,{recursive:true,force:true,maxRetries:3})
}
