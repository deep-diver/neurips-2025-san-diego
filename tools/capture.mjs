import {chromium} from 'playwright'
import fs from 'node:fs'
import {createServer} from 'vite'
import {execFileSync} from 'node:child_process'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--force-device-scale-factor=1','--mute-audio']})
const file=process.argv[2]||'walk',seconds=Number(process.argv[3]||6),hz=Number(process.argv[4]||48)
if(!/^[a-z0-9_-]+$/i.test(file))throw Error('bad file')
const name='tmp/'+file,handle=fs.createWriteStream(name+'.h264')
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})
page.on('console',m=>{if(m.type()!=='debug')console.log('Web',m.text().slice(-160))})
page.on('pageerror',e=>console.log('issue',String(e).slice(-200)))
await page.exposeFunction('storeSegment',b=>new Promise((resolve,reject)=>handle.write(Buffer.from(b,'base64'),e=>e?reject(e):resolve())))
try{
 await page.route(/^https?:/,r=>r.request().url().startsWith(server.resolvedUrls.local[0])?r.continue():r.abort('blockedbyclient'))
 await page.goto(server.resolvedUrls.local[0]+'?inspect')
 await page.waitForSelector('[data-ready=true]',{timeout:45000})
 await page.evaluate(()=>{v.ready=false;v.quality('ultra');v.draw(0)})
 await page.waitForTimeout(1500)
 const steps=await page.evaluate(async({file,seconds,hz})=>{
  const {destinations,lookAt}=await import('/src/space.ts')
  const {PedestrianFlow}=await import('/src/world/walking.ts')
  const {heightAt}=await import('/src/seafront.ts'); if(file==='walkbay')v.daylight='sunset';const scene=v.level.building
  const crowd=scene.crowd
  const code={codec:'avc1.64002a',width:1920,height:1080,bitrate:17500000,framerate:hz,latencyMode:'quality',avc:{format:'annexb'}}
  if(!(await VideoEncoder.isConfigSupported(code)).supported)throw Error('H264 unavailable')
  let chunks=[],failed,frames=0,dataSize=0
  const flush=async()=>{
    const b=new Blob(chunks),r=new FileReader()
    chunks=[];dataSize=0
    await new Promise((ok,no)=>{r.onload=ok;r.onerror=no;r.readAsDataURL(b)})
    await window.storeSegment(r.result.slice(r.result.indexOf(',')+1))
  }
  const encoder=new VideoEncoder({output(chunk){const bytes=new Uint8Array(chunk.byteLength);chunk.copyTo(bytes);chunks.push(bytes);frames++;dataSize+=bytes.length},error(e){failed=e}})
  encoder.configure(code)
  const out=document.createElement('canvas');out.width=code.width;out.height=code.height
  const draw=out.getContext('2d',{alpha:false})
  draw.imageSmoothingQuality='high'
  let voyage
  if(file==='poster'){
    const {boardCameras}=await import('/tools/board-shot.mjs')
    voyage=await boardCameras(v,c,hz)
  }
  if(file==='people'){
    const {portraitCameras}=await import('/tools/portrait-shot.mjs')
    voyage=portraitCameras(v,c,hz)
  }
  if(file==='harbor'){
    const {voyageCameras}=await import('/tools/voyage-shot.mjs')
    voyage=await voyageCameras(v,c)
  }
  if(file==='conference'||file==='turn'){
    const {conferenceCameras,turnCamera}=await import('/tools/conference-shot.mjs')
    voyage=(file==='conference'?conferenceCameras:turnCamera)(v,c)
  }
  let guide
  if(file.startsWith('walk')||file.startsWith('strides')){
   const traverse=crowd.walkers.filter(w=>w.a.x<-18&&w.a.z>7&&w.a.z<10&&w.a.end.x>18)
   const pier=crowd.walkers.filter(w=>w.a.z< -307&&w.a.end.x-w.a.x>82)
   guide=file==='walkbay'?pier[3]:file==='walkhall'?traverse[2]:traverse[1]
   if(!guide)throw Error('Missing the central crossing')
   const off=Number(file.slice(7))
   if(Number.isFinite(off)&&file.startsWith('strides')){
    guide.a.skin=off;guide.stride=[1.343,1.167,1.264,1.398][off]*guide.a.size
    guide.pace=guide.stride*.917;guide.a.style=4+off
   }
   guide.travel=file==='walkbay'?56.831:13
   guide.yaw=guide.lane.point(guide.travel,guide.here).heading
   guide.phase=guide.travel/guide.stride
   guide.speed=guide.pace
   crowd.prev=0
   console.log('following',guide.a.skin,guide.x,guide.z)
  }
  const pose=(floor,x,y,z,yaw,pitch)=>{
   v.floor=floor
   c.position.set(x,y,z)
   c.rotation.set(pitch,yaw,0,'YXZ');c.updateMatrixWorld()
  }
  let sceneIndex=-1
  const track=guide??voyage?.walker,steps=[]
  let lastStep
  function observeStep(t){
     if(!track)return
     const index=Math.floor((track.phase-20.5/72)*2)
     if(index===lastStep+1&&track.speed>.48){
       const dx=track.x-c.position.x,dz=track.z-c.position.z,r=Math.hypot(dx,dz)
       const pan=(dx*Math.cos(c.rotation.y)-dz*Math.sin(c.rotation.y))/Math.max(r,.3)
       steps.push([t,index%2,r,pan,track.speed])
     }
     lastStep=index
  }
  const render=t=>{
    if(voyage){
      const {boundaries}=voyage
      const time=t/seconds*boundaries.at(-1)
      const j=boundaries.findIndex(x=>x>time)-1
      const dt=time-boundaries[j]
      const u=dt/(boundaries[j+1]-boundaries[j])
      sceneIndex=j
      voyage.render(j,dt,u,time)
    }else if(guide){
     const angle=(.99-(t/seconds)*1.7),r=2.76+.84*Math.cos(t/seconds*Math.PI/2)
     const x=guide.x+r*Math.sin(angle),z=guide.z+r*Math.cos(angle)
     pose('upper',x,1.214+heightAt('upper',guide),z,angle-.055,-.117)
    }else{
     if(file==='arrive')pose('upper',-3.3+.39*t,1.64,19.12-1.31*t,-.168+.013*t,.127-.016*t)
     else if(file==='board')pose('ground',-21.31+.298*t,1.64,-36.67-.394*t,-.949-.078*t,-.05-.014*t)
     else if(file==='bay')pose('upper',3.1,1.65,-33.74-.9*t,.86-t*.16,-.044)
     else throw Error(file)
    }
    if(!voyage)v.draw(t*1000)
    draw.drawImage(v.canvas,0,0,out.width,out.height)
    voyage?.overlay?.(draw)
  }
  if(voyage)for(const t of voyage.boundaries.slice(0,-1)){
    render((t+.1)/voyage.boundaries.at(-1)*seconds)
    await new Promise(r=>setTimeout(r,235))
  }
  render(0)
  await new Promise(r=>setTimeout(r,200))
  for(let i=0;i<Math.round(seconds*hz);i++){
    const previous=sceneIndex
    render(i/hz)
    observeStep(i/hz)
    const frame=new VideoFrame(out,{timestamp:Math.round(i*1000000/hz),duration:Math.round(1000000/hz)})
    encoder.encode(frame,{keyFrame:previous!==sceneIndex||i%(hz*2)===0})
    frame.close()
    if(encoder.encodeQueueSize>4)await new Promise(ok=>encoder.addEventListener('dequeue',ok,{once:true}))
    if(i%8===0)await new Promise(ok=>setTimeout(ok,0))
    if(failed)throw failed
    if(dataSize>620000)await flush()
  }
  await encoder.flush();encoder.close()
  if(chunks.length)await flush()
  console.log('encoded',frames)
  return steps
 },{file,seconds,hz})
 if(steps.length)fs.writeFileSync(name+'.steps.json',JSON.stringify({file,seconds,hz,steps}))
 await page.unrouteAll({behavior:'wait'});await page.close()
} finally{await new Promise(r=>handle.end(r));await browser.close();await server.close()}
const ff=execFileSync('.venv/bin/python',['-c','import imageio_ffmpeg as ff;print(ff.get_ffmpeg_exe())']).toString().trim()
execFileSync(ff,['-hide_banner','-loglevel','error','-y','-r',String(hz),'-i',name+'.h264','-c','copy','-movflags','+faststart',name+'.mp4'])
execFileSync(ff,['-hide_banner','-loglevel','error','-y','-i',name+'.mp4','-vf','fps='+(8/seconds)+',scale=346:-2,tile=4x2','-frames:v','1',name+'-strip.jpg'])
console.log(name+'.mp4',fs.statSync(name+'.mp4').size)
