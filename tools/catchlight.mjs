// Render the actual venue in six directions per area. Read linear light
// before tone mapping and store a small latitude-longitude map for eyes.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'

const views=[
 ['upper',-2.17,1.737,7.24],['ground',-14.8,1.71,-41.55],
 ['ground',113.429,1.72,-66.417],['ground','A'],
 ['upper','D'],['ground',3.21,1.824,7.36],
 ['upper',5.82,1.71,-42.29],['upper',5.82,1.71,-42.29,'night'],
 ['upper',-.69,1.721,12.66,'night'],['ground',-9.18,1.762,77.35]
]
const folder='tmp/catchlight/'
await mkdir(folder,{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--mute-audio']})
const page=await browser.newPage({viewport:{width:512,height:512}})
const base=server.resolvedUrls.local[0],width=384,height=192,cache=[]
page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(-385))})
page.on('pageerror',e=>console.error(e.message))
try {
 await page.route(/^https?:/,r=>r.request().url().startsWith(base)?r.continue():r.abort('blockedbyclient'))
 await page.goto(base+'?inspect')
 await page.waitForSelector('body[data-ready=true]',{timeout:39000})
 await page.evaluate(()=>{
    v.ready=false
    v.quality('high')
    lens.stabilize=false
    c.fov=92;c.aspect=1;c.updateProjectionMatrix()
    for(const {building:b} of v.levels.values()){
       b.scene.traverse(o=>{if(o.name==='attendees')o.visible=false})
    }
 })
 for(const [id,settings] of views.entries()){
    const {data,stats}=await page.evaluate(async({settings,width,height})=>{
       const [floor,x0,y0,z0,daylight='cloud']=settings
       const {sin,cos,tan,min,max,PI,floor:integer,pow,sqrt,log2}=Math
       const actor=typeof x0==='string'?v.levels.get(floor).building.crowd.people.find(a=>a.room===x0&&a.action==='talk'):null
       const [x,y,z]=actor?[actor.x,actor.elevation??(x0==='A'?1.05:.76),actor.z]:[x0,y0,z0]
       const directions=[[0,0],[-PI/2,0],[PI,0],[PI/2,0],[0,PI/2],[0,-PI/2]]
       v.floor=floor;v.daylight=daylight
       c.position.set(x,actor?y+1.623:y,z)
       const frames=[]
       const time=26670
       for(const [yaw,pitch] of directions){
          c.rotation.set(pitch,yaw,0,'YXZ')
          c.updateProjectionMatrix();c.updateMatrixWorld()
          v.draw(time)
          await new Promise(r=>setTimeout(r,110))
          v.draw(time)
          const target=lens.occlusion.beautyRenderTarget
          const size=target.width,arr=new Uint16Array(4*size*size)
          await lens.renderer.readRenderTargetPixelsAsync(target,0,0,size,size,arr)
          frames.push({size,arr,axis:c.matrixWorld.elements.slice()})
       }
       const unpack=Float32Array.from({length:65536},(_,x)=>{
          if(x>=31744)return 0
          return x<1024?x/16777216:pow(2,(x>>10)-15)*(1+x%1024/1024)
       })
       const target=new Uint8Array(width*height*3)
       const k=1/tan(c.fov*PI/360)
       const maxColor=[0,0,0]
       let high=0,mean=0
       const sample=(az,el,peak,avg)=>{
          const dx=sin(az)*cos(el),dy=sin(el),dz=cos(az)*cos(el)
          let choice,bright=-1
          const dot=(a,i)=>dx*a[i]+dy*a[i+1]+dz*a[i+2]
          for(const s of frames){
            const d=-dot(s.axis,8)
            if(d>bright){choice=s;bright=d}
          }
          const {size,axis,arr}=choice
          const u=integer(.5*size*(1+k*dot(axis,0)/bright))
          const v=integer(.5*size*(1+k*dot(axis,4)/bright))
          for(let ch=0;ch<3;ch++){
             const q=unpack[arr[4*(u+v*size)+ch]]
             peak[ch]=max(peak[ch],q);avg[ch]+=q
          }
       }
       const peak=new Float32Array(3),avg=new Float32Array(3)
       for(let j=0;j<height;j++)for(let i=0;i<width;i++){
          const pos=3*(j*width+i)
          peak.fill(0);avg.fill(0)
          for(let u=0;u<4;u++)for(let w=0;w<4;w++)sample(((i+(w+.5)/4)/width-.5)*2*PI,(.5-(j+(u+.5)/4)/height)*PI,peak,avg)
          for(let ch=0;ch<3;ch++){
             // Keep some energy from sub-pixel lamps in a small cornea.
             const q=.413*peak[ch]+.587*avg[ch]/16
             maxColor[ch]=max(maxColor[ch],q)
             target[pos+ch]=min(255,Math.round(255*log2(1+q*4)/8))
             if(ch===1){mean+=q;if(q>1.)high++}
          }
       }
       let out=''
       for(let i=0;i<target.length;i+=45000)out+=String.fromCharCode(...target.subarray(i,i+45000))
       const stats=[mean/(width*height),high,...maxColor]
       if(mean===0||!Number.isFinite(mean))throw Error('Lost a scene')
       return {data:btoa(out),stats}
    },{settings,width,height})
    const pixels=Buffer.from(data,'base64')
    cache.push(pixels)
    console.log(id,settings.slice(0,2).join('/'),stats.map(x=>+x.toFixed(3)).join(' '))
    await sharp(pixels,{raw:{width,height,channels:3}}).linear(2.3,5).jpeg({quality:91}).toFile(folder+id+'.jpg')
 }
 await sharp(Buffer.concat(cache),{raw:{width,height:height*cache.length,channels:3}})
    .webp({lossless:true,effort:5}).toFile('static/people/reflections.webp')
} finally{
 await page.unrouteAll({behavior:'wait'}).catch(()=>{})
 await page.close()
 await Promise.all([browser.close(),server.close()])
}
