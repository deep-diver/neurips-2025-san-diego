// Local Chrome integration check for close-up controls and lens metering.
// Use the same geometry, skinning, poster textures and GL passes as a visit.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder='tmp/focus'
await mkdir(folder,{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
await server.listen()
const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({
 channel:process.env.CHROMIUM_CHANNEL||'chrome',
 args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--mute-audio']
})
const context=await browser.newContext({viewport:{width:1440,height:900},hasTouch:true,deviceScaleFactor:1})
const page=await context.newPage(),events=await context.newCDPSession(page)
const errors=[]
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-500))})
page.on('pageerror',e=>errors.push(String(e.stack).slice(-500)))
const shot=label=>page.screenshot({path:folder+'/'+label+'.jpg',quality:94,type:'jpeg'})
await context.route(/^https?:/,r=>r.request().url().startsWith(base)?r.continue():r.abort('blockedbyclient'))
const touch=(type,x,y)=>events.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]})
const wait=fn=>page.waitForFunction(fn,undefined,{timeout:9200})
const opened=()=>wait(()=>v.zoomed&&v.c.fov<35&&lens.focus.enabled&&lens.focus.valid)
const released=async()=>{
 await wait(()=>!v.zoomed&&!v.pressed&&v.c.fov>63&&!lens.focus.enabled)
 assert.ok(await page.evaluate(()=>!v.trip&&v.active&&!document.querySelector('dialog[open]')))
}
try{
 await page.goto(base+'?inspect')
 await page.waitForSelector('[data-ready=true]',{timeout:44000})
 await page.waitForSelector('#loading',{state:'detached'})
 await page.evaluate(()=>{
    v.quality('ultra')
    const {x,z}=v.posters.byNumber.get(3610)
    v.placeAt({x:x-2.414,z,floor:'ground',yaw:-Math.PI/2,pitch:-.005})
 })
 await wait(()=>v.focus?.kind==='poster'&&v.focus.p.id===119372)
 await page.mouse.move(720,450)
 await page.mouse.down({button:'right'})
 await opened()
 const original=await page.evaluate(()=>v.position.yaw)
 await page.mouse.move(853,459,{steps:7})
 await wait(()=>Math.abs(v.position.yaw+Math.PI/2)>.09)
 assert.ok(Math.abs(await page.evaluate(()=>v.position.yaw)-original)>.09)
 // Release over another element. Pointer capture still owns this event.
 await page.mouse.move(1380,42)
 await page.mouse.up({button:'right'})
 await released()
 console.log('Right drag and release over HUD passed')
 await page.evaluate(()=>{
   const {x,z}=v.posters.byNumber.get(3610)
   v.placeAt({x:x-2.414,z,floor:'ground',yaw:-Math.PI/2,pitch:-.005})
 })
 await touch('touchStart',720,450);await opened()
 await touch('touchEnd');await released()
 await touch('touchStart',720,450);await opened()
 await touch('touchMove',617,478)
 await wait(()=>Math.abs(v.position.yaw+Math.PI/2)>.081)
 await touch('touchCancel');await released()
 await touch('touchStart',720,450)
 await touch('touchMove',744,463)
 await page.waitForTimeout(432)
 assert.ok(await page.evaluate(()=>v.pressed?.drag&&!v.zoomed&&v.c.fov>63))
 await touch('touchEnd');await released()
 console.log('Touch hold over a poster, aim, cancel, and direct pan passed')
 await page.evaluate(()=>{
   // Turn a reproducible instant of the crowd into a controlled crossing.
   // At 1.23 m/s a walker passes 1.19 m from the reader of board 3610.
   v.ready=false
   document.querySelector('#app').style.display='none'
   v.zoom=true
   const p=v.posters.byNumber.get(3610)
   const crowd=v.level.building.crowd
   const w=crowd.walkers.find(a=>a.a.size>.991&&a.a.skin===2)
   crowd.update=()=>{}
   v.c.position.set(p.x-2.414,1.5,p.z)
   v.c.rotation.set(-.005,-Math.PI/2,0,'YXZ')
   v.c.fov=34;v.c.updateProjectionMatrix();v.c.updateMatrixWorld()
   v.lens.focus.valid=false
   // Advance by fixed steps even when a screenshot is being encoded.
   const render=lens.composer.render.bind(lens.composer)
   window.cross=async (j,hz)=>{
      lens.composer.render=()=>render(1/hz)
      if(j===0)lens.focus.valid=false
      Object.assign(w.here,{x:p.x-1.22,z:p.z+.773-j*.041,heading:Math.PI,curve:0,approach:0})
      Object.assign(w,{yaw:Math.PI,phase:1+j*.041/w.stride,idle:0,tilt:0,look:0,vz:-1.23,vx:0,speed:1.23})
      v.draw(27300+j*1000/30)
      const f=v.lens.focus,pixels=new Uint16Array(4)
      await v.lens.renderer.readRenderTargetPixelsAsync(f.history[f.index],0,0,1,1,pixels)
      const distance=x=>1/(2**((x>>10)-15)*(1+x%1024/1024))
      return [j,distance(pixels[0]),distance(pixels[1])]
   }
 })
 for(const hz of [30,60,120]){
  const rows=[]
  const ratio=hz/30
  for(let j=0;j<=40*ratio;j++){
    const step=j/ratio
    rows.push(await page.evaluate(([frame,hz])=>window.cross(frame,hz),[step,hz]))
    if(hz===30&&[10,14,18,20,23,27,40].includes(step))await shot('frame-'+step)
  }
  await writeFile(folder+'/focus-'+hz+'.json',JSON.stringify(rows))
  const near=rows.filter(r=>r[2]<1.6)
  const end=near.at(-1)?.[0]
  assert.ok(near.length>=4*ratio&&near.length<=13*ratio)
  assert.ok(near.some(([,plane,target])=>Math.abs(target-plane)<.037))
  assert.ok(rows[3][1]>2.39&&rows[3][1]<2.43)
  const recovered=rows.find(([j,focus])=>j>end&&Math.abs(focus-rows[3][1])<.025)
  console.log(hz,'Hz, poster, pedestrian, recovery (metres, metres, ms)',rows[3][1],Math.min(...near.map(r=>r[1])),(recovered?.[0]-end)*1000/30)
  assert.ok(recovered&&recovered[0]-end<=6,'poster should return to focus within 200 ms')
 }
 assert.equal(await page.evaluate(()=>lens.renderer.getContext().getError()),0)
 assert.deepEqual(errors,[])
}finally{
 await context.unrouteAll({behavior:'wait'}).catch(()=>{})
 await context.close()
 await Promise.all([browser.close(),server.close()])
}
