// Read original author slides in the seat and in the enlarged reader.
// No external access is required, including for companion oral guides.
import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
import {createServer} from 'vite'
const folder='tmp/slide-reader'
await mkdir(folder,{recursive:true})
const app=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await app.listen()
const base=app.resolvedUrls.local[0]
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'chrome',args:[
 '--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--mute-audio'
]})
const ctx=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,locale:'ko-KR',hasTouch:true})
await ctx.route(/^https?:/,route=>route.request().url().startsWith(base)?route.continue():route.abort('blockedbyclient'))
const errors=[]
const index=JSON.parse(await readFile('content/deck-pages.json','utf8'))
const program=JSON.parse(await readFile('static/data/program.json','utf8'))
const page=await ctx.newPage()
page.setDefaultTimeout(20000)
page.on('pageerror',e=>errors.push(e.stack))
page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push('HTTP '+r.status()+' '+r.url().slice(-90))})
const q=s=>page.locator(s).first()
const click=act=>q('[data-act="'+act+'"]:visible').click()
const key=k=>page.keyboard.press(k)
const shot=name=>page.screenshot({path:folder+'/'+name+'.jpg',quality:94,type:'jpeg'})
const goto=hash=>page.evaluate(hash=>location.hash=hash,hash)
const slide=async n=>{
  await q('#watch .deck-panel[data-page="'+n+'"][aria-busy=false]').waitFor({state:'attached'})
  assert.equal(await page.evaluate(()=>v.projectors.last.get(v.showing.room)),'deck-'+await page.evaluate(()=>v.showing.id)+'-'+n)
  assert.ok(await page.evaluate(()=>ui.player.audio.paused))
}
const fit=async (width,height)=>{
  await page.setViewportSize({width,height})
  // Give ResizeObserver time to refit the complete source page.
  await page.waitForFunction(()=>{
   const box=s=>document.querySelector(s).getBoundingClientRect(),p=box('#slide-page'),b=box('.deck-panel'),t=box('.listening-top')
   return p.width>96&&p.left>=0&&p.right<=innerWidth&&p.top>t.bottom&&p.bottom<b.top&&b.bottom<=innerHeight
  })
  const outside=await page.evaluate(()=>{
   const visible=s=>[...document.querySelectorAll(s)].filter(x=>x.clientWidth)
   return visible('#watch input,#watch button,#watch a,#watch output,#watch .slide-label b').map(x=>[x.getBoundingClientRect(),x.outerHTML.slice(0,80)])
    .filter(([b])=>b.left<-.1||b.right>innerWidth+.1||b.top<-.1||b.bottom>innerHeight+.1).map(([,label])=>label)
  })
  assert.deepEqual(outside,[])
}
try{
 await page.goto(base+'?inspect#t115066/slides/6')
 await page.waitForSelector('[data-ready=true]',{timeout:69000})
 await page.waitForSelector('#loading',{state:'detached'})
 await slide(6)
 assert.equal(await q('.deck-panel output').innerText(),'6 / 31')
 assert.equal(await q('.deck-panel a').getAttribute('href'),'https://wuhaixu2016.github.io/pdf/NeurIPS2025_PhySense.pdf')
 await shot('seat')
 await key('ArrowRight');await slide(7)
 await key('End');await slide(31)
 assert.ok(await q('[data-act=next-slide]').isDisabled())
 await key('Home');await slide(1)
 assert.ok(await q('[data-act=prev-slide]').isDisabled())
 await key('s')
 assert.ok(await page.evaluate(()=>!ui.player.readingSlides&&ui.player.audio.paused&&!v.projectors.last.get(v.showing.room).startsWith('deck')))
 await key('Space')
 await page.waitForFunction(()=>!v.commentary.paused&&v.commentary.currentTime>.8)
 await key('s');await slide(1)
 const saved=await page.evaluate(()=>v.commentary.currentTime)
 await click('next-slide');await slide(2)
 await key('z')
 await fit(1440,900)
 await key('Equal')
 assert.equal(await q('.deck-zoom .zoom-fit').innerText(),'137%')
 await key('0')
 assert.equal(await q('.deck-zoom .zoom-fit').innerText(),'100%')
 await key('v')
 assert.ok(await q('.deck-panel').isHidden())
 await key('v')
 await key('s')
 assert.ok(await page.evaluate(t=>!v.commentary.paused&&v.commentary.currentTime>=t&&v.commentary.currentTime<t+1.2,saved))
 await key('s');await slide(2)
 console.log('Restored paused/playing state, time and page on mode change')
 await page.evaluate(()=>{
   const input=document.querySelector('.deck-panel input')
   for(const n of [7,4,12,19,1,22,6]){input.value=String(n);input.dispatchEvent(new Event('input'))}
 })
 await slide(6)
 await shot('full')
 for(const size of [[820,658],[612,320],[550,324],[375,694],[320,560]])await fit(...size)
 await slide(6);await shot('phone')
 await fit(1440,900)
 await click('resume-guide')
 await page.waitForFunction(()=>!v.commentary.paused&&!ui.player.readingSlides)
 await key('Escape')
 assert.equal(await page.evaluate(()=>v.seated),false)
 console.log('Checked rapid page changes, fit, zoom, keyboard and six window sizes')
 await goto('t115789/slides/999')
 await slide(18)
 const pixel=await page.evaluate(()=>Array.from(v.projectors.canvas(v.showing.room).getContext('2d').getImageData(3,143,1,1).data))
 assert.deepEqual(pixel,[8,9,20,255])
 await key('z');await fit(1277,780)
 await shot('narrow')
 for(const id of ['t115787','p115786']){
    await goto(id)
    await click('slides:t115787');await slide(1)
    assert.equal(await q('.deck-panel output').innerText(),'1 / 19')
 }
 await goto('t121422/slides/33')
 await slide(33)
 assert.equal(await q('.deck-panel output').innerText(),'33 / 72')
 assert.match(await q('.deck-panel a').getAttribute('href'),/^https:\/\/drive\.google\.com\/file\/d\//)
 await shot('hivemind')
 await key('End');await slide(72)
 await key('Home');await slide(1)
 await goto('slides')
 await q('dialog[open] .catalog .page-count').waitFor()
 assert.equal(await q('select[data-field=feature]').inputValue(),'slides')
 const total=Object.keys(index).length
 assert.equal(await q('#total').innerText(),total+' results')
 assert.equal(await page.locator('.catalog .page-count').count(),total)
 await shot('index')
 await q('#query').fill('PhySense')
 await click('paper:t115066')
 assert.ok(await q('.browse-slides').isVisible())
 await key('Escape')
 await click('browse:poster')
 await q('select[data-field=feature]').selectOption('slides')
 assert.equal(await q('#total').innerText(),program.talks.filter(t=>t.poster&&index[t.id]).length+' results')
 assert.equal(await q('[data-act="paper:p115065"] .page-count').innerText(),'31 slides')
 await page.setViewportSize({width:320,height:640})
 await page.waitForFunction(()=>!document.querySelector('dialog').getAnimations({subtree:true}).some(a=>a.playState==='running'))
 assert.ok(await q('select[data-field=feature]').evaluate(e=>e.clientWidth>=113))
 await shot('index-small')
 await page.setViewportSize({width:1440,height:900})
 await goto('t'+program.talks.find(t=>!index[t.id]).id)
 await q('dialog[open]').waitFor()
 assert.equal(await page.locator('dialog .browse-slides').count(),0)
 assert.deepEqual(errors,[])
 assert.equal(await page.evaluate(()=>lens.renderer.getContext().getError()),0)
 console.log('Passed 4:3 projection, oral and poster entry points, graceful fallback and offline playback')
}catch(error){
 console.error(errors,await page.evaluate(()=>[location.hash,window.v?.showing?.id,document.querySelector('.deck-panel')?.dataset.page,innerWidth,document.activeElement?.outerHTML.slice(0,90)]).catch(()=>null))
 await shot('failure').catch(()=>{})
 throw error
}finally{await browser.close();await app.close()}
