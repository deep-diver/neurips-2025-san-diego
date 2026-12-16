// Render the actual close-up shaders for every head at three angles.
// The hair, headphones and clothes must stay put when the guest blinks.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const folder='tmp/portraits'
await mkdir(folder,{recursive:true})
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,watch:null,hmr:false}})
await server.listen()
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'chrome',args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--mute-audio']})
const page=await browser.newPage({viewport:{width:990,height:800},deviceScaleFactor:1})
const base=server.resolvedUrls.local[0]
const errors=[]
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(-550))})
page.on('pageerror',e=>errors.push(e.message))
try {
 await page.route(/^https?:/,r=>r.request().url().startsWith(base)?r.continue():r.abort('blockedbyclient'))
 await page.goto(base+'tools/faces.html')
 await page.waitForFunction(()=>window.ready,{},{timeout:32000})
 const data=[],layers=[]
 const width=301,height=357
 for(let id=-4;id<28;id++){
    const checks=await page.evaluate(async id=>{
       const W=472,H=564
       const canvas=document.querySelector('canvas')
       const gl=canvas.getContext('webgl2')
       const read=()=>{
         const bytes=new Uint8Array(W*H*4)
         gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
         return bytes
       }
       const result=[]
       let image
       for(const angle of [0,-.791,1.068]){
          const opts={ids:[id],fit:true,width:W,height:H,span:.337,focus:id<0?.011:.003,
            wardrobe:0x284a5b,smile:.246,angle,blink:0,dump:!angle}
          const jpg=await window.show(opts)
          if(!angle)image=jpg
          const a=read()
          await window.show({...opts,blink:.51,dump:false})
          const b=read()
          await window.show({...opts,blink:1,dump:false})
          const c=read()
          if(id>=0)await window.show({...opts,dump:false,detail:false})
          const middle=id>=0?read():a
          const errors=gl.getError()
          // Top-left is always the clear color, including in a profile view.
          const bg=a.subarray(4*W*(H-1),4*W*(H-1)+3)
          const stats={moved:0,closing:0,silhouette:0,crown:0,gl:errors}
          for(let i=0;i<a.length;i+=4){
             const y=Math.floor(i/(4*W))
             const diff=Math.abs(a[i]-c[i])+Math.abs(a[i+1]-c[i+1])+Math.abs(a[i+2]-c[i+2])
             if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>43)stats.closing++
             if(diff>43){
                stats.moved++
                if(y>H*.767)stats.crown++
             }else if(y>H*.767&&Math.max(Math.abs(a[i]-bg[0]),Math.abs(a[i+1]-bg[1]),Math.abs(a[i+2]-bg[2]))>9)stats.silhouette++
          }
          // Compare at a 59 x 70 footprint, around the largest visible
          // size of the lighter head on a normal walk past a booth.
          let mean=0,area=0,changed=0
          for(let y=0;y+8<=H;y+=8)for(let x=0;x<W;x+=8){
             let delta=0
             for(let q=0;q<3;q++){
                let channel=0
                for(let j=y;j<y+8;j++)for(let i=4*(j*W+x)+q;i<4*(j*W+x+8);i+=4)channel+=a[i]-middle[i]
                delta+=Math.abs(channel)/(64*3)
             }
             if(delta>43)changed++
             mean+=delta
             area++
          }
          result.push({id,angle,...stats,mean:mean/area,changed})
       }
       return {image,result}
    },id)
    data.push(...checks.result)
    const src=Buffer.from(checks.image,'base64')
    await writeFile(folder+'/'+id+'.jpg',src)
    const input=await sharp(src).resize(width,height).png().toBuffer()
    layers.push({input,left:(id+4)%8*width,top:Math.floor((id+4)/8)*height})
    if((id+5)%8===0)console.log('Rendered',id+5,'heads')
 }
 // Check actual lit pixels, including upper/lower contact, a rounded
 // vowel, a tongue gesture and a broad vowel from either side.
 const guests=await page.evaluate(async()=>{
    const W=328,H=216,gl=document.querySelector('canvas').getContext('webgl2')
    const read=async opts=>{
       await window.show(opts)
       const bytes=new Uint8Array(W*H*4)
       gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
       return bytes
    }
    let count=0,least=1e9,most=0
    for(let id=0;id<28;id++)for(const angle of [0,.394,-.551]){
       const opts={ids:[id],width:W,height:H,span:.083,focus:-.066,fit:true,angle,smile:.23}
       const parted=await read({...opts,talk:.298}),rest=await read(opts)
       for(const [base,pose] of [[parted,{talk:.298,pout:.758}],[parted,{talk:.298,sounds:[0,0,0,.765]}],[rest,{sounds:[.81,0,0,0]}]]){
          const now=await read({...opts,...pose})
          let changed=0
          for(let j=0;j<base.length;j+=4){
             let delta=Math.abs(now[j]-base[j])+Math.abs(now[j+1]-base[j+1])+Math.abs(now[j+2]-base[j+2])
             if(delta>24)changed++
          }
          least=Math.min(least,changed)
          most=Math.max(most,changed)
          count++
       }
    }
    return {count,least,most,gl:gl.getError()}
 })
 console.log('Guest lip movement at equal jaw opening',guests)
 assert.equal(guests.gl,0)
 assert.equal(guests.count,252)
 assert.ok(guests.least>=100&&guests.most>5000)
 const articulation=await page.evaluate(async()=>{
    const W=390,H=304,gl=document.querySelector('canvas').getContext('webgl2')
    let green=0,least=1e9,most=0,tests=0
    for(const id of [-1,-2,-3,-4])for(const angle of [0,-.428,.63]){
       const base=new Uint8Array(W*H*4),current=new Uint8Array(W*H*4)
       const opts={ids:[id],width:W,height:H,span:.099,focus:-.045,tilt:-.054,angle,smile:.046}
       await window.show(opts)
       gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,base)
       for(const [talk,pout,a,b,c,d] of [[.016,0,1,0,0,0],[.24,0,0,1,0,0],[.476,0,0,0,1,0],
          [.463,0,0,0,0,.94],[.953,0,0,0,0,0],[.438,.95,0,0,0,0]]){
         await window.show({...opts,talk,pout,sounds:[a,b,c,d]})
         gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,current)
         let moved=0
         for(let j=0;j<base.length;j+=4){
           const diff=Math.abs(current[j]-base[j])+Math.abs(current[j+1]-base[j+1])+Math.abs(current[j+2]-base[j+2])
           if(diff<41)continue
           if(current[j+1]>current[j]+19&&current[j+1]>current[j+2]+12)green++
           moved++
         }
         tests++
         least=Math.min(least,moved)
         most=Math.max(most,moved)
       }
    }
    return {tests,green,least,most,gl:gl.getError()}
 })
 console.log('Speech poses',articulation)
 assert.equal(articulation.gl,0)
 assert.equal(articulation.green,0)
 assert.ok(articulation.least>=50&&articulation.most>2500)
 const optic=await page.evaluate(async()=>{
   const canvas=document.querySelector('canvas')
   const gl=canvas.getContext('webgl2'),w=512,h=188
   let smallest=100,eyes=0,ears=0,least=Infinity,most=0
   const bytes=new Uint8Array(w*h*4)
   const read=async opt=>{
      await window.show({fit:true,width:w,height:h,wardrobe:0x284a5b,...opt})
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
      let count=0
      for(let i=0;i<bytes.length;i+=4)if(bytes[i]>128&&(opt.debug!=='ear'||bytes[i+1]<6&&bytes[i+2]<6))count++
      return count
   }
   for(let id=0;id<28;id++){
      const opts={ids:[id],span:.038,debug:'pupil'}
      const sun=await read({...opts,room:'bay'}),dim=await read({...opts,room:'A'})
      if(sun<99||dim<sun*1.51)throw Error('Fixed or occluded pupils on guest '+id+' '+[sun,dim])
      smallest=Math.min(smallest,dim/sun)
      eyes+=2
   }
   const {earUniforms}=await import('/src/world/ear.ts')
   for(let id=0;id<28;id++){
      const area=earUniforms(id).pinna.value
      if(!area.z)continue
      for(const sign of [-1,1]){
         const count=await read({ids:[id],span:.086,angle:-sign*1.427,offset:[72*sign,area.y,area.x],debug:'ear'})
         least=Math.min(least,count);most=Math.max(most,count)
         if(count<686||count>13478)throw Error('Ear relief coverage on guest '+id+' = '+count)
         ears++
      }
   }
   return {eyes,ears,smallest,least,most,gl:gl.getError()}
 })
 assert.equal(optic.eyes,56)
 assert.equal(optic.ears,28)
 assert.equal(optic.gl,0)
 console.log('Pupil dilation and ear coverage',optic)
 await writeFile(folder+'/checks.json',JSON.stringify(data,null,1))
 await sharp({create:{width:width*8,height:height*4,channels:3,background:'#bfc5d3'}}).composite(layers).jpeg({quality:94,mozjpeg:true}).toFile(folder+'/heads.jpg')
 assert.deepEqual(errors,[])
 for(const q of data){
    const message=JSON.stringify(q)
    assert.equal(q.gl,0,message)
    assert.ok(q.moved>154&&q.closing>85,message)
    assert.ok(q.crown<4,message)
    assert.ok(q.silhouette>2300,message)
 }
 const variants=data.filter(q=>q.id>=0)
 const worst=variants.reduce((a,b)=>a.mean>b.mean?a:b)
 console.log('Distance check',variants.length,'poses. Highest mean difference',worst.mean.toFixed(2),'of 255. Model',worst.id)
 assert.ok(worst.mean<7.8,JSON.stringify(worst))
 console.log('Passed',data.length,'blinks. Maximum moving pixels on crown',Math.max(...data.map(q=>q.crown)))
}finally{
 await page.unrouteAll({behavior:'wait'}).catch(()=>{})
 await page.close();await Promise.all([browser.close(),server.close()])
}
