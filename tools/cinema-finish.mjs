// Final assembly does not re-encode picture. Preserve the 60 Hz shot cuts,
// navigation points and the original English mix at 48 kHz.
import {execFileSync,spawnSync} from 'node:child_process'
import {open,readFile,writeFile,stat,rename} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'

const name=process.argv[2]??'tour8',n=Number(process.argv[3]??11)
if(!/^[a-z0-9_-]+$/i.test(name)||!Number.isInteger(n)||n<1||n>11)throw Error('Bad export name or scene count')
const root=join('tmp',name),out=n===11?'gallery':root
const {width,height,cuts}=JSON.parse(await readFile(join(root,'settings.json'),'utf8'))
if(width!==7680||height!==4320||cuts.length!==12||cuts.at(-1)!==2880)throw Error('Wrong camera program')
const ff=process.env.FFMPEG||execFileSync('.venv/bin/python',['-c','import imageio_ffmpeg as f;print(f.get_ffmpeg_exe())']).toString().trim()
const exec=(cmd,args)=>{
 const run=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:1024*1024*5})
 if(run.status!==0)throw Error(String(run.error??'')+' '+run.stdout?.slice(-400)+' '+run.stderr?.slice(-1200))
 if(run.stdout)console.log(run.stdout.trim())
 if(run.stderr)console.log(run.stderr.trim().slice(-940))
}
const encode=(args)=>exec(ff,['-v','warning','-xerror','-nostdin','-y',...args])
const audio='tmp/conference.f32'
if(!existsSync(audio))await regenerateMix()
if((await stat(audio)).size!==48000*48*8)throw Error('Incomplete 48 kHz stereo mix')
const titles=['Sails Pavilion','Exhibit hall','NAVER','Google','Poster hall','Poster 3610 · Why Diffusion Models Don’t Memorize','Oral session · Exhibit Hall F·G·H','Artificial Hivemind','Why do different models sound alike?','Bay terrace','Sunset on the pier']
const chapters=titles.slice(0,n).map((title,i)=>
 '[CHAPTER]\nTIMEBASE=1/60000\nSTART='+cuts[i]*1000+'\nEND='+cuts[i+1]*1000+'\ntitle='+title).join('\n')
const metadata=join(root,'chapters.ffmeta')
await writeFile(metadata,';FFMETADATA1\n'+chapters+'\n')
const check=join(root,'check-tour')
if(process.platform==='darwin'){
 exec('xcrun',['swiftc','-parse-as-library','-O','tools/cinema-check.swift','-o',check])
}
// Both tracks use out-of-band parameter sets. A changed initial QP can
// otherwise give a plausible yet incorrect picture after a transition.
async function decoderSetup(file,mode){
 const f=await open(file,'r')
 try{
   const {buffer,bytesRead}=await f.read(Buffer.alloc(65536))
   const bytes=buffer.subarray(0,bytesRead)
   const i=bytes.indexOf(mode==='8k'?'hvcC':'avcC')-4
   if(i<0)throw Error('Missing fast-start decoder configuration in '+file)
   const length=bytes.readUInt32BE(i)
   if(length<12||i+length>bytesRead)throw Error('Bad decoder configuration in '+file)
   return bytes.subarray(i,i+length)
 }finally{await f.close()}
}
for(const mode of ['4k','8k']){
 let previous
 for(let i=1;i<=n;i++){
    const path=join(root,'reels','shot-'+String(i).padStart(2,'0')+'-'+mode+'.mp4')
    const config=await decoderSetup(path,mode)
    if(previous&&!previous.equals(config))throw Error('Re-encode with matching video parameters before joining '+path)
    previous=config
 }
}
for(const mode of ['4k','8k']){
 const file=join(root,'conference-'+mode+(n===11?'':('-preview-'+n))+'.mp4')
 const deliver=join(out,'conference-'+mode+'.mp4')
 const recipe=join(root,mode+'.ffconcat')
 const parts=titles.slice(0,n).map((_,i)=>"file 'reels/shot-"+String(i+1).padStart(2,'0')+"-"+mode+".mp4'\nduration "+((cuts[i+1]-cuts[i])/60).toFixed(6))
 await writeFile(recipe,'ffconcat version 1.0\n'+parts.join('\n')+'\n')
 const master=mode==='8k',label=mode.toUpperCase()+'60'
 const title='A walk through NeurIPS 2025 · San Diego · '+label
 encode([
  '-f','concat','-safe','1','-i',recipe,
  '-f','f32le','-ar','48000','-ac','2','-channel_layout','stereo','-t',String(cuts[n]/60),'-i',audio,
  '-f','ffmetadata','-i',metadata,
  '-map','0:v:0','-map','1:a:0','-map_chapters','2','-map_metadata','2',
  '-c:v','copy','-tag:v',master?'hvc1':'avc1',
  '-video_track_timescale','60000','-movie_timescale','60000',
  '-c:a','aac','-b:a','320k','-ar','48000','-af','volume=3.35dB',
  '-metadata:s:a:0','language=eng','-metadata:s:a:0','handler_name=English · Stereo',
  '-metadata:s:v:0','handler_name='+label+' · San Diego',
  '-metadata','title='+title,
  '-metadata','comment=Independent 3D reconstruction of the San Diego conference. The Artificial Hivemind excerpt uses a synthesized English summary.',
  '-movflags','+faststart+write_colr',file
 ])
 if(process.platform==='darwin')exec(check,n===11?[file]:[file,String(cuts[n])])
 const count=(await stat(file)).size
 if(n===11){
   await rename(file,deliver)
   console.log('Delivered',resolve(deliver),count)
 }else console.log('Checked edit',file,count)
}
async function regenerateMix(){
 const {createServer}=await import('vite')
 const {chromium}=await import('playwright')
 const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
 await server.listen()
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
   const page=await browser.newPage()
   const base=server.resolvedUrls.local[0]
   await page.route(/^https?:/,r=>r.request().url().startsWith(base)?r.continue():r.abort())
   await page.goto(base+'credits.html')
   const pcm=await page.evaluate(async()=>await (await import('/tools/conference-mix.mjs')).conferenceMix())
   await writeFile(audio,Buffer.from(pcm,'base64'))
 }finally{await browser.close();await server.close()}
}
