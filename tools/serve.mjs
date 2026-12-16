// Small loopback-only static server, including HTTP Range for audio scrubbing.
// No npm dependencies are required to run the prebuilt dist folder.
import http from 'node:http'
import path from 'node:path'
import {createReadStream} from 'node:fs'
import {realpath,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
const root=await realpath(path.join(path.dirname(fileURLToPath(import.meta.url)),'../dist'))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg','.bin':'application/octet-stream','.hdr':'application/octet-stream','.glb':'model/gltf-binary','.txt':'text/plain; charset=utf-8','.webm':'video/webm'}
const port=Number(process.env.PORT??5196)
const server=http.createServer(async(req,res)=>{
 function status(s,txt){res.writeHead(s,{'Content-Type':'text/plain; charset=utf-8'});res.end(txt)}
 try{
   if(req.method!=='GET'&&req.method!=='HEAD')return status(405,'GET only')
   if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(req.headers.host??''))return status(403,'Loopback host only')
   const url=new URL(req.url,'http://127.0.0.1')
   const input=decodeURIComponent(url.pathname)
   if(input.includes('\0')||input.includes('\\')||input.split('/').some(v=>v.startsWith('.')))return status(404,'Not found')
   const name=await realpath(path.join(root,input==='/'?'index.html':input))
   if(!name.startsWith(root+path.sep))return status(404,'Not found')
   const info=await stat(name)
   if(!info.isFile())return status(404,'Not found')
   const mime=types[path.extname(name)]||'application/octet-stream'
   const meta={'Content-Type':mime,'Accept-Ranges':'bytes','Cache-Control':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'SAMEORIGIN'}
   const tag='"'+info.size.toString(16)+'-'+Math.trunc(info.mtimeMs).toString(16)+'"'
   meta.ETag=tag
   if(req.headers['if-none-match']===tag&&!req.headers.range){
     res.writeHead(304,meta);res.end();return
   }
   let start=0,end=info.size-1,code=200
   if(req.headers.range){
     const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range)
     if(!range||!range[1]&&!range[2])return status(416,'Unsatisfiable range')
     if(range[1]){
       start=Number(range[1])
       if(range[2])end=Math.min(end,Number(range[2]))
     }else start=Math.max(0,info.size-Number(range[2]))
     if(end<start||start>=info.size){res.writeHead(416,{'Content-Range':'bytes */'+info.size});res.end();return}
     meta['Content-Range']='bytes '+start+'-'+end+'/'+info.size;code=206
   }
   res.writeHead(code,{...meta,'Content-Length':end-start+1})
   if(req.method==='HEAD'||info.size===0)return res.end()
   const stream=createReadStream(name,{start,end})
   stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
 }catch(e){if(!res.headersSent)status(404,'Not found');else res.destroy()}
})
server.listen(port,'127.0.0.1',()=>console.log('NeurIPS 2025   http://127.0.0.1:'+port+'/'))
