// Usage: node tools/benchmark.mjs high ultra
// Run on a fresh browser profile. Focused camera, indoor and outdoor.
import {createServer} from 'vite'
import {chromium} from 'playwright'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--force-device-scale-factor=1','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 page.on('pageerror',e=>console.log('err',String(e).slice(0,110)))
 await page.route(/^https?:/,route=>route.request().url().startsWith(server.resolvedUrls.local[0])?route.continue():route.abort('blockedbyclient'))
 await page.goto(server.resolvedUrls.local[0]+'?inspect')
 await page.waitForSelector('[data-ready=true]',{timeout:24000})
 await page.waitForTimeout(1400)
 for(const q of (process.argv.length>2?process.argv.slice(2):['high','ultra'])){
 const result=await page.evaluate(async q=>{
  const {destinations}=await import('/src/space.ts')
  const {boothMap}=await import('/src/exhibitors.ts')
  let results={}
  v.quality(q)
  for(const k of ['sails','posters','expo','A','B','terrace','mezzanine','promenade','park','shell','pier','landing','ferry','coronado','return','city','stairs','lobby','welcome','buffet','farewell']){
   if(k.startsWith('b')&&boothMap.has(k.slice(1))){v.leaveReception();v.placeAt(boothMap.get(k.slice(1)).aim)}
   else if(k==='welcome'||k==='farewell')await v.attend(k,true)
   else if(k==='buffet')await v.attend('welcome',true,(await import('/src/reception.ts')).serviceLine)
   else{v.leaveReception();v.placeAt(destinations[k]??destinations.landing)}
   if(k==='coronado')await v.board(true,true)
   else if(k==='ferry'||k==='return'){
     await v.board(true)
     v.passage.time=k==='ferry'?34:144
     v.passage.watch=k==='return'
   }
   const tick=()=>new Promise(r=>requestAnimationFrame(r))
   const info=lens.renderer.info
   info.autoReset=false
   await new Promise(r=>setTimeout(r,1300))
   const values=[];let t=await tick(),start=t
   let n=0,triangles=0,calls=0
   while(t-start<2300){
    v.lastMoved=performance.now()
    if(!v.passage)v.destYaw+=.00175
    info.reset()
    const next=await tick()
    values.push(next-t)
    triangles+=info.render.triangles
    calls+=info.render.calls
    t=next;n++
   }
   const avg=n*1000/(t-start)
   const p95=values.sort((a,b)=>a-b)[Math.floor(values.length*.95)]
   results[k]={fps:+avg.toFixed(1),ms:+p95.toFixed(1),tri:Math.round(triangles/n/1e3),calls:Math.round(calls/n),textures:info.memory.textures}
   info.autoReset=true
  }
  return results
 },q)
 console.log(q,JSON.stringify(result))
 }
}finally{await browser.close();await server.close()}
