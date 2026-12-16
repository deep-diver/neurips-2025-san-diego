// Check real Canvas text metrics with the same fonts and drawing code as
// the five rooms. Uses scripts so that this also works during audio baking.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await server.listen()
const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome'})
mkdirSync('tmp/guides',{recursive:true})
try{
 for(const lang of ['en','ko']){
  const page=await browser.newPage()
  const scripts=readFileSync('content/guides'+(lang==='en'?'.en':'')+'.txt','utf8')
   .split('\n').filter(l=>/^\d/.test(l)).map(s=>s.split('|'))
  await page.goto(base+'credits.html?lang='+lang)
  await page.exposeFunction('sample',(name,data)=>writeFileSync('tmp/guides/'+lang+name+'.jpg',Buffer.from(data,'base64')))
  const result=await page.evaluate(async scripts=>{
   await import('/node_modules/@fontsource-variable/inter/index.css')
   await import('/node_modules/@fontsource-variable/manrope/index.css')
   const {guideSlide}=await import('/src/world/slides.ts')
   await document.fonts.load('710 32px "Inter Variable"')
   await document.fonts.load('810 64px "Manrope Variable"')
   await document.fonts.ready
   const {talks}=await fetch('./data/program.json').then(r=>r.json())
   const canvas=document.createElement('canvas'),poster=document.createElement('img')
   canvas.width=1600;canvas.height=900
   poster.src='./icon.svg'
   await poster.decode()
   const c=canvas.getContext('2d')
   const draw=c.fillText.bind(c)
   const issues=[],small=[],stretch=[],parts=[]
   let id,part
   c.fillText=(s,x,y,max)=>{
    const size=parseFloat(c.font.match(/([\d.]+)px/)[1])
    const width=c.measureText(s).width,at=Math.min(max??Infinity,width)
    const left=c.textAlign==='center'?x-.5*at:c.textAlign==='right'?x-at:x
    if(left<0||left+at>1600||y<.44*size||y+.44*size>900)issues.push([id,part,'outside',y,s])
    if(max&&at<.895*width)stretch.push([Math.round(at/width*100),id,part,Math.round(y),s])
    if(y>=318&&y<=803&&size<=29)small.push([size,id,part,s])
    if(y>319&&y<803&&c.fillStyle==='#273154'){
       if(y-size*.64<324||y+size*.64>802)issues.push([id,part,'vertical',y,s])
       parts.push(s)
    }
    if(max)draw(s,x,y,max);else draw(s,x,y)
   }
   for(const [key,title,...lines] of scripts){
     id=+key
     const talk=talks.find(t=>t.id===id)
     for(const step of [0,1,2]){
        part=step;parts.length=0
        const withArt=step===0&&id!==117680
        guideSlide(c,talk,{title,lines},step,withArt?{number:3610}:undefined,withArt?poster:undefined)
        if(parts.join(' ')!==lines[step])issues.push([id,part,'missing lines',parts.join(' ')])
        if([121422,116347,117509,116693,118938,117790,115787,116706,120217].includes(id))
           await window.sample(id+'-'+step,canvas.toDataURL('image/jpeg',.93).split(',')[1])
     }
   }
   return {issues,small,stretch:stretch.sort(([a],[b])=>a-b)}
  },scripts)
  writeFileSync('tmp/guides/check-'+lang+'.json',JSON.stringify(result))
  console.log(lang,'slides',scripts.length*3,'layout issues',result.issues.length,'small text',result.small.length,'squeezed',result.stretch.length)
  console.log(result.issues.slice(0,2),result.stretch.slice(0,3))
  if(!process.env.REVIEW){
    assert.deepEqual(result.issues,[])
    assert.deepEqual(result.small,[])
    assert.deepEqual(result.stretch,[])
  }
  await page.close()
 }
}finally{await browser.close();await server.close()}
