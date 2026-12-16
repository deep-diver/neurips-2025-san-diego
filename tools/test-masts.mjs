// Move the view by fractions of a pixel. Compare a fixed band of masts,
// railings and rigging after registering the frames by their viewing rays.
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--force-device-scale-factor=1','--mute-audio']})
const base=server.resolvedUrls.local[0]
const results=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message.slice(-150)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-310))})
 await page.route(/^https?:/,r=>r.request().url().startsWith(base)?r.continue():r.abort())
 await page.goto(base+'?inspect#bay/cloud')
 await page.waitForSelector('[data-ready=true]',{timeout:46000})
 await page.evaluate(async()=>{
   const {destinations}=await import('/src/space.ts')
   v.ready=false;v.quality('ultra');v.daylight='cloud'
   v.placeAt(destinations.terrace)
   v.draw(11440)
 })
 await page.waitForTimeout(1580)
 await mkdir('tmp/edge',{recursive:true})
 for(const mode of process.argv.length>2?process.argv.slice(2):['single','temporal']){
   const item=await page.evaluate(async mode=>{
     const c=v.c,b=lens.occlusion.beautyRenderTarget,r=lens.renderer
     const count=mode==='msaa'||mode==='hybrid'?4:0
     if(b.samples!==count){b.dispose();b.samples=count}
     if(lens.temporal){lens.stabilize=mode==='temporal'||mode==='hybrid';lens.temporal.reset()}
     const gl=r.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     const width=882,height=112,left=Math.floor(w*.426),top=Math.floor(h*.391)
     const clip=new Uint8Array(width*height*4)
     const origin=-.324,step=.362/(.5*h*c.projectionMatrix.elements[5])
     const f=.5*h*c.projectionMatrix.elements[5],pitch=c.rotation.x,co=Math.cos(pitch),si=Math.sin(pitch)
     const sum=new Float64Array(width*height),sum2=new Float64Array(sum.length)
     const tap=(x,y)=>{const k=4*(y*width+x);return .232*clip[k]+.695*clip[k+1]+.073*clip[k+2]}
     let n=0,still,pan
     for(let frame=-15;frame<38;frame++){
       const offset=Math.max(0,frame)*step
       c.rotation.y=origin+offset
       v.draw(13441)
       if(frame<0)continue
       gl.readPixels(left,h-top-height,width,height,gl.RGBA,gl.UNSIGNED_BYTE,clip)
       if(frame===0||frame===32){
         const image=v.canvas.toDataURL('image/jpeg',.994).split(',')[1]
         if(!frame)still=image;else pan=image
       }
       // Rotate the original viewing ray into the current camera frame.
       const cs=Math.cos(offset),sn=Math.sin(offset)
       for(let y=1;y<height-1;y++){
         const y0=(h*.5-top-height+y+.5)/f
         const wy=co*y0+si,wz=si*y0-co
         for(let x=4;x<width-32;x++){
           const x0=(left+x+.5-w*.5)/f
           const vx=cs*x0-sn*wz,vz=sn*x0+cs*wz
           const denom=si*wy-co*vz
           const xx=w*.5+f*vx/denom-left-.5
           const yy=f*(co*wy+si*vz)/denom-h*.5+top+height-.5
           const i=Math.floor(xx),j=Math.floor(yy)
           if(i<0||j<0||i>=width-1||j>=height-1)continue
           const u=xx-i,q=yy-j
           const value=(1-q)*(tap(i,j)*(1-u)+u*tap(i+1,j))+q*(tap(i,j+1)*(1-u)+u*tap(i+1,j+1))
           sum[y*width+x]+=value;sum2[y*width+x]+=value*value
         }
       }
       n++
     }
     const variation=[]
     for(let y=5;y<height-5;y++)for(let x=8;x<width-40;x++){
       const k=y*width+x
       variation.push(Math.sqrt(Math.max(0,sum2[k]/n-(sum[k]/n)**2)))
     }
     variation.sort((a,b)=>a-b)
     const err=gl.getError()
     return {still,pan,summary:{mode,dimensions:[w,h],samples:n,mean:variation.reduce((a,b)=>a+b,0)/variation.length,
       p95:variation[Math.floor(variation.length*.95)],p99:variation[Math.floor(variation.length*.99)],err}}
   },mode)
   results.push(item.summary)
   console.log(JSON.stringify(item.summary))
   for(const k of ['still','pan']){
     const file='tmp/edge/'+mode+'-'+k
     const b=Buffer.from(item[k],'base64')
     await writeFile(file+'.jpg',b)
     await sharp(b).extract({top:478,left:724,width:1220,height:318}).jpeg({quality:98}).toFile(file+'-crop.jpg')
   }
   if(errors.length||item.summary.err)throw Error(errors.slice(-4).join('\n')||'WebGL error')
 }
 await writeFile('tmp/edge/results.json',JSON.stringify(results,null,2))
}finally{await browser.close();await server.close()}
