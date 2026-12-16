// Offline San Diego tour delivery, using the same 10-bit source for both
// outputs. Run alongside cinema.mjs with the same directory name.
// Use --trim to discard scratch raw data after decoding each pair of reels.
import {spawn,execFileSync} from 'node:child_process'
import {createWriteStream,existsSync} from 'node:fs'
import {mkdir,readFile,writeFile,stat,unlink,rename} from 'node:fs/promises'
import {setTimeout as wait} from 'node:timers/promises'
import {once} from 'node:events'
import {join} from 'node:path'

const name=process.argv[2]||'tour8'
if(!/^[a-z0-9_-]+$/i.test(name))throw Error('Invalid render folder')
const root='tmp/'+name,dir=root+'/reels',trim=process.argv.includes('--trim')
const ff=process.env.FFMPEG||execFileSync('.venv/bin/python',['-c','import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())']).toString().trim()
const log=(...args)=>console.log(new Date().toISOString().slice(11,19),...args)
const {width,height,cuts,frames}=JSON.parse(await readFile(root+'/settings.json','utf8'))
const requested=process.argv.find(x=>x.startsWith('--scene='))
const firstShot=requested?Number(requested.slice(8))-1:0
const endShot=requested?firstShot+1:cuts.length-1
if(!Number.isInteger(firstShot)||firstShot<0||endShot>=cuts.length||width!==7680||height!==4320||cuts.at(-1)!==2880)throw Error('Bad scene or resolution')
const selected=new Set(frames)
for(let f=cuts[firstShot];f<cuts[endShot];f++)if(!selected.has(f))throw Error('Incomplete render sequence at '+f)
const raw=i=>join(root,String(i).padStart(4,'0')+'.rgb10')
const size=4*width*height
const codec={
  '8k':'-c:v hevc_videotoolbox -prio_speed 0 -q:v 72 -g 120 -profile:v main10 -tag:v hvc1 -pix_fmt p010le -maxrate:v 416M -bufsize:v 416M -bsf:v hevc_metadata=level=6.1',
  '4k':'-c:v libx264 -preset medium -crf 11.5 -pix_fmt yuv420p -profile:v high -level:v 5.2 -tag:v avc1 -maxrate 164M -bufsize 164M -x264-params threads=5:lookahead-threads=1:keyint=120:min-keyint=1:open-gop=0:aq-mode=3:aq-strength=0.83:deblock=-1,-1'
}
// Wave highlights, distant foliage, and the rigging in the final two
// shots need additional bandwidth to survive interframe compression.
// Keep QP settings identical across clips so every sample uses the same
// avcC or hvcC parameter sets when the reels are joined without transcoding.
const coast={
 '8k':'-c:v hevc_videotoolbox -prio_speed 0 -q:v 72 -g 120 -profile:v main10 -tag:v hvc1 -pix_fmt p010le -maxrate:v 636M -bufsize:v 636M -bsf:v hevc_metadata=level=6.1',
 '4k':'-c:v libx264 -preset medium -crf 11.5 -pix_fmt yuv420p -profile:v high -level:v 5.2 -tag:v avc1 -maxrate 222M -bufsize 222M -x264-params threads=5:lookahead-threads=1:keyint=120:min-keyint=1:open-gop=0:aq-mode=3:aq-strength=0.83:deblock=-1,-1'
}
const color='-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -chroma_sample_location left -movflags +faststart+write_colr -video_track_timescale 60000'
const scale8='zscale=matrixin=gbr:matrix=709:rangein=full:range=limited:chromal=left:filter=spline36:dither=ordered,format=yuv420p10le,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709,format=p010le'
const scale4='zscale=w=3840:h=2160:matrixin=gbr:matrix=709:rangein=full:range=limited:chromal=left:filter=lanczos:param_a=3:dither=ordered,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709'
const filters='[0:v]format=gbrp10le,split=2[hi][lo];[hi]'+scale8+'[8k];[lo]'+scale4+'[4k]'
const profiles=Object.keys(codec)
const reel=(index,fmt)=>join(dir,'shot-'+String(index+1).padStart(2,'0')+'-'+fmt+'.mp4')
const args=s=>s.trim().split(/\s+/)
const start=['-nostdin','-hide_banner','-nostats','-xerror','-y']
async function run(options,path,inputs=[]){
 const stream=createWriteStream(path)
 const child=spawn('nice',['-n','13',ff,...start,...options],{stdio:['pipe','ignore','pipe']})
 child.stderr.pipe(stream)
 const end=once(stream,'finish')
 const closed=once(child,'close')
 if(inputs.length){
   const reader=spawn('cat',inputs,{stdio:['ignore','pipe','inherit']})
   child.stdin.on('error',e=>{if(e.code==='EPIPE')reader.kill();else throw e})
   reader.stdout.pipe(child.stdin)
   const [code]=await once(reader,'close')
   if(code!==0)log('Frame pipe stopped',code)
 }else child.stdin.end()
 const [code]=await closed
 await end
 const body=await readFile(path,'utf8')
 if(code!==0)throw Error('ffmpeg exited '+code+' '+body.slice(-880))
 return body
}
async function check(file,count,fmt){
 const record=await run(['-threads','4','-i',file,'-an','-f','null','-'],file+'.check')
 const info=record.split('\n').find(s=>s.includes('Video:'))
 const n=Number(record.match(/frame=\s*(\d+)/)?.[1])
 if(n!==count||!info?.includes(fmt==='8k'?'7680x4320':'3840x2160')||!info?.includes('60 fps')||!info.includes('bt709')||!info.includes(fmt==='8k'?'Main 10':'High'))throw Error('Decode check failed '+file+' '+info+' '+n)
 const bytes=(await stat(file)).size
 log('Checked',file,n+' frames',(bytes*8*60/n/1e6).toFixed(1)+' Mb/s')
}
await mkdir(dir,{recursive:true})
const samples=[120,350,612,815,1030,1370,1585,1750,2020,2388,2720]
for(let index=firstShot;index<endShot;index++){
 const settings=index>=9?coast:codec
 const first=cuts[index],last=cuts[index+1]-1,count=last-first+1
 const files=Array.from({length:count},(_,i)=>raw(first+i))
 if(profiles.every(fmt=>existsSync(reel(index,fmt))))continue
 log('Waiting for scene',index+1,'through frame',last)
 let recent=Date.now(),progress=0
 while(!existsSync(raw(last))){
   const pending=files.filter(existsSync).length
   if(pending!==progress){progress=pending;recent=Date.now()}
   if(Date.now()-recent>210000)throw Error('Stopped receiving render frames')
   await wait(3000)
 }
 for(const f of files)if((await stat(f)).size!==size)throw Error('Bad frame '+f)
 const processStart=Date.now()
 const output=profiles.flatMap(fmt=>['-map','['+fmt+']','-an',...args(settings[fmt]),...args(color),reel(index,fmt)+'.tmp.mp4'])
 log('Encoding scene',index+1,count+' frames')
 await run(['-benchmark',...args('-f rawvideo -pixel_format x2rgb10le -video_size 7680x4320 -framerate 60'),'-i','-','-filter_complex_threads','5','-filter_complex',filters,...output],join(dir,'scene-'+index+'.log'),files)
 for(const fmt of profiles)await check(reel(index,fmt)+'.tmp.mp4',count,fmt)
 for(const fmt of profiles)await rename(reel(index,fmt)+'.tmp.mp4',reel(index,fmt))
 log('Scene',index+1,'ready in',((Date.now()-processStart)/1000).toFixed(1),'s')
 if(trim){
   const keep=new Set([first,first+1,last-1,last,samples[index],Math.floor((first+last)/2)])
   for(let i=first;i<=last;i++)if(!keep.has(i))await unlink(raw(i))
 }
}
log('Selected reels ready in both formats')
