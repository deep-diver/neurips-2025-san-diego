// Run against a short-lived local Vite server. Outbound traffic is disabled,
// so reading, wayfinding, graphics and narration cannot depend on the website.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder='tmp/screens'
await mkdir(folder,{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await server.listen()
const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({
 channel:process.env.CHROMIUM_CHANNEL||'chrome',
 args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--force-device-scale-factor=1','--mute-audio']
})
const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1})
const errors=[],report={}
const page=await ctx.newPage()
const log=(name,result=true)=>{report[name]=result;console.log(name,JSON.stringify(result).slice(0,320))}
const shot=s=>page.screenshot({path:folder+'/'+s+'.jpg',quality:94,type:'jpeg',animations:'disabled'})
const key=k=>page.keyboard.press(k),q=s=>page.locator(s).first()
const click=action=>q('[data-act="'+action+'"]:visible').click()
const until=(fn,timeout=12000)=>page.waitForFunction(fn,undefined,{timeout})
const zzz=ms=>page.waitForTimeout(ms)
const open=async(link='')=>{
 await page.goto(base+'?inspect'+link,{waitUntil:'domcontentloaded'})
 await page.waitForSelector('[data-ready=true]',{timeout:42000})
 await page.waitForSelector('#loading',{state:'detached'})
}
page.setDefaultTimeout(11200)
page.on('console',msg=>{if(msg.type()==='error'&&!msg.text().includes('Failed to load resource'))errors.push(msg.text().slice(-510))})
page.on('pageerror',e=>errors.push(String(e.stack).slice(0,440)))
page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url().slice(-90))})
await ctx.route(/^https?:/,route=>route.request().url().startsWith(base)?route.continue():route.abort('blockedbyclient'))
try {
 await open()
 await until(()=>window.v?.place==='sails')
 assert.equal(await page.locator('html').getAttribute('lang'),'en')
 assert.equal(await q('#here').innerText(),'Sails Pavilion')
 assert.equal(await page.evaluate(()=>Object.keys(v.program.guides).length),87)
 assert.match(await q('.hud-oral').innerText(),/Talks/)
 const layout=await page.evaluate(()=>Object.fromEntries(Array.from(v.levels,([floor,{building:b}])=>[
   floor,{actors:b.actors,walls:b.map.walls}
 ])))
 await writeFile('tmp/venues.json',JSON.stringify(layout))
 // Every chair has to clear the stair guards, lift shaft and planters.
 const away=layout.upper.walls.filter(a=>a.z2<-43.61&&a.z1>=-61.25)
 const rounds=away.filter(a=>a.height===1.152)
 assert.equal(rounds.length,40)
 for(const a of rounds)for(const b of away){
    if(a===b)continue
    const gap=Math.max(a.x1-b.x2,b.x1-a.x2,a.z1-b.z2,b.z1-a.z2)
    assert.ok(gap>.005,`mezzanine table at ${a.x1},${a.z1} overlaps ${b.x1},${b.z1}`)
 }
 log('mezzanine table clearances',rounds.length)
 const initial=await page.evaluate(()=>[v.position.x,v.position.z,lens.quality,document.getElementById('world').width])
 assert.equal(initial[2],'high')
 const moving=await page.evaluate(async()=>{
  // Check a real instance transform as well as the simulation clock.
  const b=v.level.building
  const sample=()=>{
   const result=[]
   b.root.traverseVisible(mesh=>{
    const attr=mesh.geometry?.getAttribute('settings')
    if(!attr)return
    for(let i=0;i<mesh.count;i++){
     const j=i*16+12,p=mesh.instanceMatrix.array
     const gait=attr.getX(i)
     if(mesh.name.startsWith('mobile-guest-')?gait<1||gait>=73:gait<99||gait>=171)continue
     const match=b.crowd.walkers.findIndex(w=>Math.abs(w.x-p[j])+Math.abs(w.z-p[j+2])<.001)
     if(match>=0)result[match]=[p[j],p[j+2],gait]
    }
   })
   return result
  }
  const a=sample()
  await new Promise(r=>setTimeout(r,760))
  const next=sample()
  return a.filter((q,i)=>next[i]&&Math.abs(q[2]-next[i][2])>.12&&Math.hypot(q[0]-next[i][0],q[1]-next[i][1])>.19).length
 })
 assert.ok(moving>5,'visible passers-by must move and advance the gait animation')
 log('animated human instances',moving)
 await page.keyboard.down('w');await zzz(760);await page.keyboard.up('w')
 await until(()=>v.position.z<17.15)
 await page.mouse.move(604,488);await page.mouse.down();await page.mouse.move(422,518,{steps:9});await page.mouse.up()
 await until(()=>v.position.yaw>0)
 await page.keyboard.down('z');await until(()=>v.c.fov<52);await page.keyboard.up('z')
 await until(()=>v.c.fov>61)
 log('keyboard and mouse')
 await key('h')
 await click('quality:ultra')
 await until(()=>lens.quality==='ultra'&&v.level.building.ultra)
 const ultra=await page.evaluate(()=>[v.canvas.width,v.canvas.height,v.level.building.sun.shadow.mapSize.x])
 assert.ok(ultra[0]>initial[3]&&ultra[2]===4096)
 await until(()=>lens.temporal.enabled&&lens.temporal.valid)
 assert.equal(await q('#stabilize').isChecked(),true)
 assert.equal(await q('#focus-zoom').isChecked(),true)
 await q('#focus-zoom').uncheck()
 await until(()=>!lens.focusOnZoom)
 await q('#focus-zoom').check()
 await until(()=>lens.focusOnZoom)
 await q('#stabilize').uncheck()
 await until(()=>!lens.temporal.enabled&&!lens.temporal.valid)
 await q('#stabilize').check()
 await until(()=>lens.temporal.enabled&&lens.temporal.valid)
 assert.ok(await page.evaluate(()=>v.c.projectionMatrix.elements[8]===0&&v.c.projectionMatrix.elements[9]===0))
 log('temporal resolve and camera restoration')
 await shot('quality')
 for(const [weather,night] of [['dusk',.616],['night',1],['auto',0]]){
    await click('daylight:'+weather)
    await page.waitForFunction(value=>v.level.building.night===value,night)
    const lit=await page.evaluate(()=>{
       const scene=v.level.building.scene
       return [lens.glare.enabled,scene.getObjectByName('Harbor lights')?.userData.count,scene.getObjectByName('San Diego night sky')?.visible]
    })
    assert.ok(lit[0]&&lit[1]>700&&lit[2]===(night>0),'switching weather should update lamps, glare and the sky')
 }
 log('dusk, night and daytime lighting')
 for(let level of ['low','medium','high','ultra']){
  const start=performance.now()
  await q('[data-act="quality:'+level+'"]:visible').click({timeout:30000})
  assert.equal(await page.evaluate(()=>lens.quality),level)
  assert.equal(await q('#stabilize').isVisible(),level==='ultra')
  assert.equal(await q('#focus-zoom').isVisible(),level==='ultra')
  console.log('graphics switch',level,Math.round(performance.now()-start),'ms')
 }
 await click('home')
 await until(()=>!v.paused&&!v.busy)
 await zzz(750);await shot('entrance')
 log('quality',ultra)
 await page.keyboard.down('z')
 await until(()=>v.c.fov<36&&lens.focus.enabled&&lens.focus.valid)
 const plane=await page.evaluate(async()=>{
  const f=lens.focus,sample=new Uint16Array(4)
  await lens.renderer.readRenderTargetPixelsAsync(f.history[f.index],0,0,1,1,sample)
  return Array.from(sample.slice(0,2),x=>1/(2**((x>>10)-15)*(1+x%1024/1024)))
 })
 assert.ok(plane.every(x=>x>=.299&&x<=2140),'expected a finite depth reading on zoom')
 await page.keyboard.up('z')
 await until(()=>v.c.fov>61&&!lens.focus.enabled&&!lens.focus.valid)
 log('zoom focus and release, metres',plane)
 await key('v')
 await until(()=>document.body.classList.contains('panorama')&&getComputedStyle(document.querySelector('#hud')).display==='none')
 await key('Escape')
 await until(()=>!document.body.classList.contains('panorama')&&!v.paused)
 log('clean camera and restoration')
 const plan=await page.evaluate(()=>{
   const b=v.level.building;return [b.map.walls.length,b.markers.length,b.crowd.people.length]
 })
 await key('t');await click('reception:welcome')
 await until(()=>!v.paused&&!v.busy&&v.reception==='welcome'&&v.level.building.night===1)
 await shot('welcome')
 const event=await page.evaluate(async()=>{
   const {serviceLine,receptions}=await import('/src/reception.ts')
   const {destinations}=await import('/src/space.ts')
   const l=v.level,b=l.building,scene=b.scene
   const seats=scene.getObjectByName('audience')
   const line=b.crowd.people.filter(a=>a.action==='serve')
   if(line.length!==12||b.crowd.people.filter(a=>a.action==='carry').length<9)throw Error('Missing service queue')
   for(const a of line){
      const s=a.z< -34.681?-1:1
      const station=(a.x+.171*s-Math.sign(a.x)*17.693)/.879+5.5
      if(Math.abs(a.z+34.681-s*.941)>.004||Math.abs(station-Math.round(station))>.001||
          Math.round(station)%5!==a.pan)throw Error('Serving animation lost its tray')
   }
   const routes=[serviceLine,receptions.farewell.place,destinations.terrace,destinations.landing,destinations.stairs]
   return [scene.getObjectByName('Evening reception').visible,b.crowd.blocked.length,
     seats.children.reduce((sum,m)=>sum+m.count,0),routes.map(p=>!!v.calculate(p,'check')),
     b.diners.filter(a=>a.table==='pavilion').length]
 })
 assert.ok(event[0]&&event[1]===0&&event[2]>145&&event[3].every(Boolean)&&event[4]>350,JSON.stringify(event))
 await key('m');await q('.reception-layout').waitFor({state:'attached'});await shot('party-map')
 await click('buffetWalk')
 await until(()=>v.trip?.label==='Terrace buffet')
 await key('Escape')
 await key('t');await click('buffet')
 await until(()=>!v.busy&&v.reception==='welcome'&&v.place==='terrace'&&v.position.x< -8)
 await zzz(510);await shot('buffet')
 await key('t');await click('reception:farewell')
 await until(()=>!v.busy&&v.reception==='farewell'&&v.position.z< -22)
 await key('t');await click('session:1')
 await until(()=>!v.reception&&!v.paused&&!v.busy&&v.level.building.night===0)
 assert.deepEqual(await page.evaluate(()=>{
   const b=v.level.building
   if(b.scene.getObjectByName('Evening reception').visible||v.sound.reception||!b.map.free(v.position))return null
   return [b.map.walls.length,b.markers.length,b.crowd.people.length]
 }),plan)
 log('reception, meal seating, service line and daytime restoration',event)
 await key('/')
 await q('#query').fill('#3610')
 await q('[data-act="paper:p119372"]').waitFor()
 assert.equal(await page.locator('.result-open').count(),6)
 await click('paper:p119372')
 assert.match(await q('.original-paper').getAttribute('href'),/proceedings\.neurips\.cc.*-Paper-Conference\.pdf$/)
 await until(()=>document.querySelector('#poster-art')?.naturalWidth>1700)
 await click('up')
 await until(()=>document.querySelector('.zoom-fit').innerText!=='100%')
 await click('fit')
 await click('save:p119372')
 assert.match(await q('.modal-toast').innerText(),/Saved/)
 await q('#memo').fill('확산 모델의 암기 현상 · 포스터 3610')
 await shot('paper')
 await click('jump:p119372')
 await until(()=>!v.busy&&v.place==='posters'&&v.getFocus()?.p?.id===119372)
 await until(()=>posters.shown.get(119372)?.canvas.width>1200)
 for(const [quality,limit] of [['ultra',3000],['high',1792],['medium',1152],['low',0],['ultra',3000]]){
    await page.evaluate(q=>v.quality(q),quality)
    await page.waitForFunction(cap=>posters.shown.get(119372)?.pixelLimit===cap,limit)
    const sheet=await page.evaluate(()=>{
       const s=posters.shown.get(119372),index=posters.signs.geometry.index.array,i=posters.offsets.get(119372)*12
       return [s.canvas.width,s.canvas.height,s.mesh.scale.x/s.mesh.scale.y,
        posters.slots.filter(s=>s.pixelLimit).length,new Set(index.slice(i,i+6)).size,new Set(index.slice(i+6,i+12)).size]
    })
    const [width,height,aspect,large,print,plate]=sheet
    if(limit)assert.equal(width,limit)
    else assert.ok(width<960)
    assert.ok(Math.abs(aspect-1.5)<.01&&Math.abs(aspect-width/height)<.01)
    assert.ok(large<=(limit>=1792?2:limit?1:0))
    assert.equal(print,1)
    assert.equal(plate,4)
 }
 log('Board 3610 full and reduced print quality, aspect ratio and number plate')
 await until(()=>{
   let loaded=false
   v.level.building.root.traverseVisible(m=>{
      if(m.material?.userData.suit!==undefined&&m.material.map?.image?.naturalWidth===2048&&m.material.normalMap?.image?.naturalWidth>1000)loaded=true
   })
   return loaded
 })
 const audience=await page.evaluate(()=>{
    const b=v.level.building
    const count=name=>b.root.getObjectByName(name).children.reduce((v,m)=>v+(m.visible?m.count:0),0)
    const activity=b.crowd.people.filter(p=>!p.room&&p.z<0&&Math.abs(p.x)<78).length
    return [activity,count('conference-bags'),count('spectacles')]
 })
 assert.ok(audience[0]>1800&&audience[1]>5&&audience[2]>1)
 log('poster conversations, detailed clothing, packs and eyewear',audience)
 await zzz(439);await shot('posters')
 await key('e')
 await q('.read-dialog[open]').waitFor()
 assert.match(await q('#memo').inputValue(),/확산/)
 await key('Escape')
 await key('b')
 await q('#nickname').fill('산책하는 연구자')
 await click('sub:notes')
 await q('[data-act="paper:p119372"]').waitFor()
 await key('Escape')
 await key('t');await click('session:5')
 await until(()=>v.session===5&&posters.current===5)
 const snapshot=()=>page.evaluate(()=>[v.position.x,v.position.z,v.position.yaw,v.position.pitch,v.floor,v.session,v.daylight,ui.lib.keys.has('p119372'),ui.lib.notes.p119372,ui.lib.name])
 const atSession=await snapshot()
 for(const choice of ['ko','en']){
    await key('h')
    await click('language:'+choice)
    await page.waitForSelector('html[lang="'+choice+'"] body[data-ready=true]',{timeout:54000})
    await page.waitForSelector('#loading',{state:'detached'})
    const after=await snapshot()
    assert.ok(Math.hypot(after[0]-atSession[0],after[1]-atSession[1])<.67)
    assert.ok(Math.abs(after[2]-atSession[2])+Math.abs(after[3]-atSession[3])<.03)
    assert.deepEqual(after.slice(4),atSession.slice(4))
    assert.equal(await page.evaluate(()=>localStorage.getItem('neurips-sd25.language')),choice)
    assert.equal(await q('.hud-oral').innerText(),choice==='en'?'Talks':'구두 발표')
    assert.equal(await page.evaluate(()=>/[가-힣]/.test(v.program.guides[121422].title)),choice==='ko')
 }
 log('languages keep session, local notes, bookmark, name and location')
 await page.reload({waitUntil:'domcontentloaded'})
 await until(()=>document.body.dataset.ready==='true',35000)
 await until(()=>lens.quality==='ultra'&&ui.lib.notes.p119372.includes('확산')&&ui.lib.keys.has('p119372'))
 log('paper, notes, session, persistence')
 if(await page.evaluate(()=>v.paused))await key('Escape')
 await key('o')
 await q('#query').fill('PlayerOne')
 await click('paper:t118938')
 const video=await q('[data-act="video:118938"]').getAttribute('href')
 assert.match(video,/^https:\/\/neurips\.cc\/virtual\/2025\/loc\/san-diego\/oral\/118938#presentation-embed-\d+$/)
 await click('listen:t118938')
 await until(()=>v.seated&&v.showing.id===118938&&!ui.player.audio.paused&&ui.player.audio.currentTime>.35)
 await until(()=>v.voice.room===v.showing.room&&v.voice.mouth>.25)
 await until(()=>v.level.building.voice?.mouth>.227)
 await key('Space')
 await until(()=>ui.player.audio.paused&&v.voice.mouth===0)
 await click('cc');await click('speed')
 await q('#scrub').evaluate(el=>{el.value=String(v.program.guides[118938].times[1]+.875);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))})
 await until(()=>ui.player.lastSlide===1&&ui.player.audio.currentTime>v.program.guides[118938].times[1])
 await zzz(400)
 assert.equal(await page.evaluate(()=>v.voice.mouth),0)
 const phrase=await q('.underline').textContent()
 assert.ok(phrase?.length>2&&phrase.length<=60&&!/[가-힣]/.test(phrase))
 assert.ok(await page.evaluate(line=>v.program.guides[v.showing.id].lines[1].includes(line),phrase))
 assert.match(await page.evaluate(()=>ui.player.audio.currentSrc),/audio\/en\/118938\.mp3/)
 log('synchronised voice, silence on pause, and caption seek',phrase)
 await shot('listen')
 await key('z')
 await until(()=>ui.player.large&&document.querySelector('.stage-slide canvas')===pr.canvas(v.showing.room))
 await key('3');await until(()=>ui.player.lastSlide===2)
 await click('chapter1')
 await until(()=>ui.player.lastSlide===1)
 await shot('diagram')
 await key('z')
 await click('skipforward')
 await until(()=>v.showing.id!==118938&&ui.player.audio.currentTime>0)
 await key('Escape')
 await until(()=>!v.seated)
 log('audio, captions, seek, next, original link',video)
 await page.evaluate(()=>{location.hash='#B'})
 await until(()=>v.room==='B'&&pr.shows.elapsed>1.35&&v.sound.speaking===pr.shows.talk?.id)
 const pa=await page.evaluate(()=>[v.sound.speaking,pr.shows.elapsed,pr.shows.part])
 assert.equal(pa[2],0)
 const listeners=await page.evaluate(()=>{
  const b=v.level.building,g=b.root.getObjectByName('audience')
  const models=new Set(g.children.filter(o=>o.visible&&o.count).map(o=>o.name))
  let screens=0
  const panel=b.theaters.find(t=>t.room===v.room).screens[0]
  b.root.traverseVisible(o=>{if(o.isInstancedMesh&&o.count>1&&o.material===panel)screens+=o.count})
  return [models.size,screens]
 })
 assert.ok(listeners[0]>=16&&listeners[1]>2)
 log('seated clothing and synchronized laptop screens',listeners)
 await shot('auditorium')
 await key('e')
 await until(()=>v.seated&&v.sound.speaking===0&&!ui.player.audio.paused)
 const seated=await page.evaluate(()=>[v.showing.id,ui.player.audio.currentTime])
 assert.equal(seated[0],pa[0])
 assert.ok(seated[1]>=pa[1]-.08)
 await key('Escape')
 await until(()=>!v.seated&&!v.sound.speaking&&!pr.shows.talk)
 await key('h')
 await q('#broadcast').uncheck()
 await key('Escape')
 await page.evaluate(()=>{location.hash='#D'})
 await until(()=>v.room==='D'&&pr.shows.elapsed>.32)
 assert.equal(await page.evaluate(()=>v.sound.speaking),0)
 await key('h');await q('#broadcast').check();await key('Escape')
 await until(()=>v.sound.speaking===pr.shows.talk?.id)
 log('PA, transfer to seat, preference',pa)
 await page.evaluate(()=>{location.hash='#A'})
 await until(()=>v.room==='A'&&v.focus?.kind==='room'&&pr.shows.talk?.room==='A')
 await zzz(850)
 await shot('exhibit-fgh')
 const sync=await page.evaluate(async()=>{
   const {relayLayer}=await import('/src/world/production.ts')
   const b=v.level.building
   const t=b.theaters.find(t=>t.room==='A')
   const mats=new Set(t.screens.map(m=>m.map))
   const spot=b.actors.find(a=>a.room==='A'&&a.action==='talk')
   const capture=()=>{
     let n=0
     b.root.traverseVisible(o=>{
       if(o.isInstancedMesh&&o.geometry.getAttribute('settings')&&o.layers.isEnabled(relayLayer))n+=o.count
     })
     return n
   }
   const first=capture(),skin=spot.skin
   const talk=pr.shows.talk
   pr.shows.advance('A',120)
   v.draw(performance.now())
   const second=capture()
   const ret=[t.screens.length,mats.size,first,second,skin!==spot.skin,pr.shows.talk!==talk]
   pr.shows.select(talk)
   return ret
 })
 assert.deepEqual(sync,[4,1,1,1,true,true])
 log('live lectern camera and synchronized projectors',sync)
 await until(()=>v.focus?.kind==='room'&&pr.shows.part===0)
 await key('e')
 await until(()=>v.seated&&v.showing.room==='A'&&!ui.player.audio.paused)
 await zzz(450)
 await shot('plenary-seat')
 await page.setViewportSize({width:390,height:844})
 await zzz(560)
 await shot('plenary-portrait')
 await page.setViewportSize({width:1440,height:900})
 await key('Escape')
 await until(()=>!v.seated)
 await page.evaluate(()=>{location.hash='#D'})
 await until(()=>v.room==='D'&&!v.busy)
 await key('m');await click('floor:upper')
 await q('.maplist[data-act="location:terrace"]').click();await shot('map')
 await click('jumpmap');await until(()=>v.place==='terrace'&&!v.busy)
 await zzz(510);await shot('terrace')
 await key('m');await click('floor:bay')
 await q('.maplist[data-act="location:promenade"]').click()
 await shot('map-bay')
 await click('startpath')
 await until(()=>v.trip&&!v.busy)
 const coast=await page.evaluate(async()=>{
   const {heightAt}=await import('/src/seafront.ts')
   const {destinations}=await import('/src/space.ts')
   const stats=[]
   // Advance movement deterministically without waiting for five minutes of RAF.
   let now=performance.now()
   for(const id of ['promenade','mezzanine','bridge','terrace','fifth','bayfront','landing','dock','park','shell','pier','sails']){
     if(!v.trip&&!v.walkTo(destinations[id],id))throw Error('No path to '+id)
     let distance=0,maxRise=0,steps=0
     while(v.trip&&steps<13000){
       const p=v.position
       now+=1000/48
       v.move(1/48,now)
       const q=v.position
       v.level.building.crowd.update(now/1000,q)
       maxRise=Math.max(maxRise,Math.abs(heightAt(p.floor,p)-heightAt(q.floor,q)))
       distance+=Math.hypot(p.x-q.x,p.z-q.z)
       steps++
     }
     if(v.place!==id||v.trip||maxRise>.05)throw Error('Interrupted trip to '+id+' '+v.place+' '+maxRise)
     stats.push([id,Math.round(distance),+maxRise.toFixed(3)])
   }
   v.placeAt(destinations.promenade)
   return stats
 })
 log('continuous walk to water, park, and back',coast)
 const through=await page.evaluate(async()=>{
    const {destinations}=await import('/src/space.ts')
    v.placeAt(destinations.expo)
    if(!v.walkTo(destinations.bayfront,'힐튼 앞 잔디공원')||v.trip.stair===undefined)throw Error('No two-level route to lawn')
    const portal=v.trip.stair,step=1/30
    let t=performance.now(),previous=v.floor,landings=0,distance=0,n=0
    while((v.trip||v.busy)&&n++<12000){
       if(v.busy){
           await new Promise(resolve=>requestAnimationFrame(resolve))
           continue
       }
       if(v.floor!==previous){previous=v.floor;landings++}
       const p=v.position
       v.move(step,t+=step*1000)
       if(v.busy)continue
       const q=v.position
       v.level.building.crowd.update(t/1000,q)
       distance+=Math.hypot(q.x-p.x,q.z-p.z)
    }
    const arrived=v.place==='bayfront'&&!v.trip&&landings===1
    v.placeAt(destinations.promenade)
    return {portal,landings,distance:Math.round(distance),arrived}
 })
 log('exhibits to Bayfront Park across floors',through)
 assert.ok(through.arrived)
 await zzz(590);await shot('marina')
 await key('m');await click('floor:bay')
 await q('.maplist[data-act="location:fifth"]').click()
 await click('jumpmap')
 await until(()=>v.place==='fifth'&&!v.busy)
 await zzz(390);await shot('fifth')
 await key('m')
 await q('.maplist[data-act="location:landing"]').click()
 await click('jumpmap')
 await until(()=>v.place==='landing'&&!v.busy&&v.focus?.m?.type==='ferry')
 await shot('ferry-terminal')
 await key('e')
 await until(()=>v.passage&&!v.busy&&v.passage.time>.14)
 await key('Space')
 const paused=await page.evaluate(()=>v.passage.time)
 await zzz(260)
 assert.equal(await page.evaluate(()=>v.passage.time),paused)
 await key('3');await key('r')
 await until(()=>v.passage.watch&&v.passage.rate===4)
 await page.evaluate(()=>{v.passage.time=121})
 await zzz(1100)
 await shot('ferry')
 await page.keyboard.down('w')
 await until(()=>!v.passage.watch&&v.passage.x!==4.19)
 await page.keyboard.up('w')
 await click('sail')
 await until(()=>v.passage.time>122)
 await key('h')
 const frozen=await page.evaluate(()=>v.passage.time)
 await zzz(240);assert.equal(await page.evaluate(()=>v.passage.time),frozen)
 await key('Escape')
 await page.waitForFunction(t=>v.passage.time>1+t,frozen)
 await key('Escape')
 await until(()=>v.place==='landing'&&!v.passage&&!v.busy)
 await page.evaluate(()=>{location.hash='#coronado/cloud'})
 await until(()=>v.passage?.watch&&v.passage.landmark==='coronado'&&v.passage.time>=92&&!v.busy)
 await key('Space')
 await zzz(524)
 await shot('coronado')
 const sight=await page.evaluate(()=>({time:v.passage.time,range:v.c.position.z,width:v.c.fov}))
 assert.ok(sight.range< -584&&sight.width>20&&sight.width<48)
 await click('watchBay')
 await until(()=>v.passage.watch&&v.passage.landmark==='bay')
 await key('c')
 await until(()=>v.passage.watch&&v.passage.landmark==='coronado')
 await key('c')
 await until(()=>!v.passage.watch)
 assert.equal(await page.evaluate(()=>v.passage.time),sight.time)
 await page.setViewportSize({width:320,height:669})
 const controls=await q('#voyage').boundingBox()
 assert.ok(controls.x>=0&&controls.x+controls.width<=320)
 await page.setViewportSize({width:1440,height:900})
 await key('Escape')
 await until(()=>v.place==='landing'&&!v.passage&&!v.busy)
 log('Coronado overlook, landmark tracking, back to the deck and narrow controls',sight)
 await page.evaluate(()=>{location.hash='#ferry/sunset'})
 await until(()=>v.passage&&v.daylight==='sunset')
 await page.evaluate(()=>{v.passage.time=195.819})
 await until(()=>!v.passage&&v.place==='landing'&&!v.busy)
 log('ferry boarding, pause, speed, lookout, deck walk, disembarking and return')
 const landings=await page.evaluate(async()=>{
   const {liftStop,liftDuration}=await import('/src/lift.ts')
   const {destinations}=await import('/src/space.ts')
   const markers=v.level.building.markers.filter(m=>m.ride)
   if(markers.length!==4)throw Error('Missing lift landing')
   const report=[]
   for(const m of markers){
     const {descending,shaft}=m.ride
     const door=liftStop(shaft,descending,false),out=liftStop(shaft,!descending,true)
     if(!v.level.graph.route(destinations.terrace,door)||!v.level.graph.route(out,destinations.sails))throw Error('No lift access at '+m.name)
     v.placeAt(door)
     if(v.getFocus()?.m!==m)throw Error('No marker at '+m.name)
     await v.takeLift(m.ride)
     if(!v.elevator)throw Error('No car')
     const started=v.elevator.start
     v.updateLift(started+3683)
     if(Math.abs(v.c.position.y-1.656-(shaft.top+shaft.base)/2)>.31)throw Error('Lift stopped early')
     v.updateLift(started+liftDuration*1000+2)
     if(Math.abs(v.position.z-out.z)>.01||v.busy||v.elevator)throw Error('Lift exit blocked at '+m.name)
     report.push(v.place)
   }
   v.placeAt(destinations.promenade)
   return report
 })
 assert.deepEqual(landings,['mezzanine','promenade','terrace','mezzanine'])
 log('glass lift entrances and exits',landings)
 await key('m');await click('floor:ground')
 await q('.maplist[data-act="location:posters"]').click()
 await click('startpath');await until(()=>v.trip?.stair!=null)
 await key('Escape');await until(()=>!v.trip)
 await page.evaluate(async()=>{
  const {stairsPoint}=await import('/src/space.ts')
  const p=stairsPoint('upper',-30)
  v.placeAt({...p,x:-29,z:22.48})
  v.walkTo({...stairsPoint('ground',-30),z:4.5},'로비')
 })
 await until(()=>v.floor==='ground'&&!v.trip&&!v.busy&&v.position.z<4.58,36000)
 await zzz(485);await shot('lobby')
 log('map, guided walking via escalator')
 await key('m')
 await q('.maplist[data-act="location:city"]').click()
 await shot('map-city')
 await click('jumpmap');await until(()=>v.place==='city'&&!v.busy)
 await zzz(580);await shot('city')
 const entrance=await page.evaluate(async()=>{
   const {cityCoords,levelHeight,midPoint}=await import('/src/grand.ts')
   const {destinations}=await import('/src/space.ts')
   let now=performance.now(),transitions=0,step=0,climb=0
   const sample=()=>{
     const {floor}=v,p=cityCoords(floor,v.position)
     const h=c.position.y+(floor==='upper'?levelHeight:0)
     now+=1000/48
     v.move(1/48,now)
     v.level.building.crowd.update(now/1000,c.position)
     const q=cityCoords(v.floor,v.position),y=c.position.y+(v.floor==='upper'?levelHeight:0)
     step=Math.max(step,Math.hypot(p.x-q.x,p.z-q.z))
     climb=Math.max(climb,Math.abs(y-h))
     if(v.floor!==floor)transitions++
     if(v.busy||step>.14||climb>.059)throw Error('Jump on stairs '+JSON.stringify([p,q,h,y]))
   }
   for(const id of ['stairs','city']){
     if(!v.walkTo(destinations[id],id)||v.trip.stair!==0)throw Error('Incorrect way to '+id)
     for(let n=0;n<6800&&v.trip;n++)sample()
     if(v.place!==id||v.trip)throw Error('Missed '+id)
   }
   v.placeAt(destinations.stairs)
   v.input=4
   for(let n=0;n<1100&&!(v.floor==='ground'&&v.position.z>40.2);n++)sample()
   if(v.floor!=='ground'||v.position.z<40)throw Error('Cannot walk down the stairs')
   v.input=8
   for(let n=0;n<1200&&!(v.floor==='upper'&&v.position.z<29);n++)sample()
   v.stopMovement()
   if(v.floor!=='upper'||v.position.z>=30||transitions!==4)throw Error('Cannot walk up the stairs')
   v.placeAt(destinations.lobby)
   return [transitions,+step.toFixed(3),+climb.toFixed(3)]
 })
 log('city to Sails, manual and guided',entrance)
 await zzz(485);await shot('atrium')
 await key('x')
 await q('#booth-search').fill('구글')
 assert.equal(await page.locator('.booth-rows [data-key]').count(),2)
 assert.equal(await q('.expo-card .out').getAttribute('href'),'https://research.google/conferences-and-events/google-at-neurips-2025/')
 await shot('booth-search')
 await click('exhibitorPapers')
 assert.equal(await page.locator('.expo-research .result').count(),162)
 await q('.expo-research .result-open').click()
 await until(()=>ui.paper?.number>0)
 const boothPaper=await page.evaluate(()=>ui.paper.id)
 await key('ArrowRight')
 assert.notEqual(await page.evaluate(()=>ui.paper.id),boothPaper)
 await click('back')
 await until(()=>ui.expo.research)
 await click('walkbooth:1533')
 await until(()=>v.trip?.label==='Google')
 await key('Escape')
 await open('#expo')
 await until(()=>v.focus?.m?.type==='expo')
 await shot('hall-b')
 await key('e')
 await until(()=>ui.pane?.kind==='exhibitors')
 await page.locator('.showfloor [data-id="1533"]').click()
 await click('visitbooth:1533')
 await until(()=>!v.busy&&v.focus?.m?.booth==='1533')
 await shot('google')
 await key('e')
 await until(()=>ui.expo.focus?.key==='1533')
 await key('Escape')
 log('exhibitor directory, map, guided route, booth and related posters')
 await until(()=>v.displays.active.some(s=>s.booth.key==='1533'&&s.seq===0&&s.reading))
 await page.evaluate(()=>{
   const lcd=v.displays.active.find(s=>s.booth.key==='1533'&&s.seq===0)
   v.placeAt({floor:'ground',x:lcd.pos.x,z:lcd.pos.z+2.136,yaw:0,pitch:.179})
 })
 await until(()=>v.focus?.kind==='poster'&&v.focus.booth==='1533')
 const screen=await page.evaluate(()=>{
    const lcd=v.displays.active.find(s=>s.booth.key==='1533'&&s.seq===0)
    const current=lcd.reading.id
    lcd.on-=21
    return [current,lcd.pool.mesh.userData.paper,v.displays.screens.length,v.displays.slots.length]
 })
 assert.equal(screen[0],screen[1])
 assert.ok(screen[2]>=23&&screen[3]<=9)
 await zzz(490)
 assert.equal(await page.evaluate(()=>v.focus?.p?.id),screen[0])
 await shot('demo-board')
 await key('e')
 await until(()=>ui.paper?.number>0)
 assert.equal(await page.evaluate(()=>ui.paper.id),screen[0])
 await click('back')
 await until(()=>ui.expo.research&&ui.expo.focus?.key==='1533')
 await key('Escape')
 log('LCD paper stays in focus during slide change and opens its own entry',{paper:screen[0],screens:screen[2]})
 // Test all reading positions against the same circulation graph.
 const unreadable=await page.evaluate(async()=>{
   const {building:b,graph}=v.levels.get('ground')
   const {destinations}=await import('/src/space.ts')
   const cam=v.c.clone(),devices=v.displays,failed=[]
   let clock=performance.now()*.001
   for(const screen of devices.screens){
     let found=false
     check:for(let d=1.16;d<=3.15;d+=.231)for(const delta of [0,-.417,.417,-.729,.729,1.116,-1.116]){
       const p=screen.pos.clone().addScaledVector(screen.n,d).addScaledVector(screen.right,delta)
       p.y=1.659
       if(!b.map.free(p,.342)||!b.crowd.fixed.clear(p,.654))continue
       cam.position.copy(p);cam.lookAt(screen.pos);cam.updateMatrixWorld()
       devices.update(clock+=.151,cam,1)
       v.raycaster.setFromCamera({x:0,y:0},cam)
       if(devices.hit(v.raycaster.ray)!==screen)continue
       if(graph.route(destinations.expo,p)){
         found=true;break check
       }
     }
     if(!found)failed.push(screen.booth.key+' / '+screen.seq)
   }
   return failed
 })
 log('every research display has a reachable sightline',unreadable)
 assert.deepEqual(unreadable,[])
 const routes=await page.evaluate(async()=>{
  const {destinations,atPoster,stairsPoint,distance}=await import('/src/space.ts')
  const {booths}=await import('/src/exhibitors.ts')
  const {watchSpot}=await import('/src/world/theaters.ts')
  const bad=[],seen=new Set(),people=[]
  for(const [floor,{building:b,graph:g}] of v.levels.entries()){
   const m=b.map
   const check=(from,goal,label)=>{
     const steps=g.route(from,goal)
     if(!m.free(goal)||!steps){bad.push('no route '+label);return}
     const a={x:from.x,z:from.z}
     for(const pt of steps){
       m.walk(a,pt.x-a.x,pt.z-a.z)
       if(distance(a,pt)>.02){bad.push('collision '+label);break}
     }
   }
   for(const [k,p] of Object.entries(destinations)){
    if(p.floor!==floor)continue
    for(const x of [-30,0,30])check(stairsPoint(floor,x),p,k)
    if(k.length===1)for(const r of [2.1,1.6,1,.42]){
     const q=watchSpot(k,r)
     if(!m.free(q))bad.push('seat '+k+' '+r)
    }
   }
   if(floor==='ground')for(const p of program.posters){
    if(seen.has(p.number))continue
    seen.add(p.number)
    check(destinations.posters,atPoster(p.number),p.number)
   }
   if(floor==='ground')for(const booth of booths){
     check(destinations.expo,booth.aim,'booth '+booth.key)
     v.placeAt(booth.aim)
     v.c.updateMatrixWorld()
     const focused=v.getFocus()
     if(focused?.m?.booth!==booth.key)bad.push('marker '+booth.key+' → '+focused?.m?.booth)
   }
   const f=b.crowd
   people.push([f.people.length,f.walkers.length,f.blocked.length])
  }
  return {total:seen.size,stands:booths.length,bad,people}
 })
 log('walkable poster positions',routes)
 assert.equal(routes.total,950);assert.deepEqual(routes.bad,[])
 for(let a of routes.people)assert.equal(a[2],0)
 await open('#p119372')
 await until(()=>v.floor==='ground'&&ui.paper?.id===119372)
 await page.setViewportSize({width:390,height:844})
 await zzz(500)
 await shot('portrait-paper')
 await key('Escape');await key('m')
 await q('.plan-dialog[open]').waitFor()
 await zzz(485);await shot('portrait-map')
 await key('Escape')
 await open('#b1103')
 await until(()=>v.focus?.m?.booth==='1103')
 await key('e')
 await q('.expo-card h3').waitFor()
 await shot('portrait-exhibitor')
 await click('directory')
 await q('#booth-search').fill('네이버')
 await key('Enter')
 await until(()=>ui.expo.focus?.i===46&&ui.expo.detail)
 await click('exhibitorPapers')
 await shot('portrait-directory')
 await key('Escape');await key('Escape')
 await open('#t118938')
 await click('listen:t118938')
 await until(()=>v.showing?.id===118938&&ui.player.audio.currentTime>.15)
 await shot('portrait-talk')
 await click('enlarge');await shot('portrait-slide');await click('enlarge')
 log('deep links and small viewports')
 if(errors.length)throw new Error(errors.slice(0,4).join('\n'))
 log('verified')
} catch(error){
 await shot('failure').catch(()=>{})
 console.error('Movement',await page.evaluate(()=>({dt:performance.now()-v.last,focused:document.hasFocus(),hidden:document.hidden,position:v.position,trip:v.trip,busy:v.busy,fps:v.fps})).catch(()=>null))
 console.error('Current state:',await page.evaluate(()=>document.body.innerText.slice(-300)).catch(()=>''),errors.slice(0,4))
 throw error
} finally {
 await writeFile('tmp/verification.json',JSON.stringify({report,errors},null,2))
 // Drain request interception before disconnecting Chrome. A late image
 // decode should not leave a Vite connection open after the final check.
 await ctx.unrouteAll({behavior:'wait'}).catch(()=>{})
 await ctx.close()
 await Promise.all([browser.close(),server.close()])
}
