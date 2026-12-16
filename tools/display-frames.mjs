// Pack one draw call for all distant monitors without delaying startup.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import sharp from 'sharp'
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await server.listen()
const url=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const page=await browser.newPage()
 await page.route(url+'capture',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Displays</title>'}))
 await page.goto(url+'capture')
 const data=await page.evaluate(async()=>{
    const {sheet}=await import('/tools/display-frames.ts')
    await document.fonts.load('667 20px "Inter Variable"')
    return sheet().image.toDataURL('image/png').split(',')[1]
 })
 const out=await sharp(Buffer.from(data,'base64')).removeAlpha().webp({quality:94,smartSubsample:true}).toFile('static/expo/demos.webp')
 console.log(out.width,out.height,out.size)
}finally{await browser.close();await server.close()}
