// Compare identical full frames with and without panel culling. This catches
// issues that are hard to see from a single still, such as people visible
// below a poster board while looking down from the cross aisle.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--force-device-scale-factor=1','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:800,height:500}})
 const app=server.resolvedUrls.local[0],errors=[]
 page.on('pageerror',e=>errors.push(String(e).slice(0,140)))
 await page.route(/^https?:/,r=>r.request().url().startsWith(app)?r.continue():r.abort())
 await page.goto(app+'?inspect')
 await page.waitForSelector('body[data-ready=true]',{timeout:45000})
 const result=await page.evaluate(async n=>{
    v.ready=false
    v.quality('medium')
    const {destinations,random,atPoster}=await import('/src/space.ts')
    const {booths}=await import('/src/exhibitors.ts')
    const {Sightlines}=await import('/src/world/sightlines.ts')
    const unmodified=Sightlines.prototype.hidden
    const renderer=v.lens.renderer,context=renderer.getContext()
    const test=[destinations.expo,destinations.posters]
    const rand=random(3031)
    for(const b of booths){
      if([10,18,32,46,36,2,39,24,51,5,62].includes(b.i))test.push(b.aim)
    }
    for(let j=0;j<n;j++){
      const p=j%2?booths[Math.floor(rand()*booths.length)].aim:atPoster(100*(1+Math.floor(rand()*55))+Math.floor(rand()*12))
      test.push({...p,pitch:(rand()-.5)*1.122,yaw:rand()*Math.PI*2})
    }
    const pixels=new Uint8Array(v.canvas.width*v.canvas.height*4)
    const offscreen=pixels.slice()
    const sample=(t,buf)=>{
      v.draw(t)
      context.readPixels(0,0,v.canvas.width,v.canvas.height,context.RGBA,context.UNSIGNED_BYTE,buf)
    }
    const count=(a,b)=>{
      let changed=0
      for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>8)changed++
      return changed
    }
    let saved=0,total=0
    const mismatches=[]
    const spent=renderer.info
    spent.autoReset=false
    for(const [j,p] of test.entries()){
       v.placeAt(p)
       const t=30644+j*631
       v.draw(t)
       await new Promise(r=>setTimeout(r,189))
       // Discard one warmup, force the same time and resident maps.
       v.draw(t)
       Sightlines.prototype.hidden=()=>false
       spent.reset();sample(t,pixels)
       const raw=spent.render.triangles
       Sightlines.prototype.hidden=unmodified
       spent.reset();sample(t,offscreen)
       const optimized=spent.render.triangles
       saved+=raw-optimized;total+=raw
       const changed=count(pixels,offscreen)
       if(changed>0)mismatches.push({j,p,changed})
    }
    return {views:test.length,saved,percent:100*saved/total,mismatches}
 },Number(process.argv[2])||26)
 console.log(result.views,'views, saved',result.saved,'triangles',result.percent.toFixed(2)+'%, changed views',result.mismatches.length)
 console.log(JSON.stringify(result.mismatches.slice(0,4)))
 assert.equal(errors.length,0,errors.join('\n'))
 assert.ok(result.saved>500000)
 assert.equal(result.mismatches.length,0)
}finally{await browser.close();await server.close()}
