// Match the grid in indirect.cpp and the lookup in src/world/expo-light.ts.
import sharp from 'sharp'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
await mkdir('static/expo',{recursive:true})
const read=(name,count)=>readFile('tmp/indirect/'+name+'.raw').then(data=>{
 if(data.length!==count)throw new Error('Incomplete irradiance volume '+name)
 return data
})
const field=await read('probes',256*172*20*4*4)
const ground=await read('ground',1288*862*4)
await writeFile('static/expo/field.bin',field)
await sharp(ground,{raw:{width:1288,height:862,channels:4}}).removeAlpha()
 .blur(.864).webp({quality:96,smartSubsample:true}).toFile('static/expo/irradiance.webp')

// Pack achromatic reflectance in R and the tangent-space detail in GB.
// Source scans CC0, https://polyhaven.com/a/dirty_carpet
const carpet=async name=>{
  const file='tmp/cloth/dirty_carpet_'+name+'_2k.jpg'
  const buf=await readFile(file).catch(async()=>{
    const dl=await fetch('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/dirty_carpet/dirty_carpet_'+name+'_2k.jpg')
    if(!dl.ok)throw Error('Carpet source unavailable')
    const bytes=Buffer.from(await dl.arrayBuffer())
    await mkdir('tmp/cloth',{recursive:true});await writeFile(file,bytes)
    return bytes
  })
  return sharp(buf).removeAlpha().resize(2048,2048).raw().toBuffer()
}
const rgb=await carpet('diff'),normal=await carpet('nor_gl')
for(let i=0;i<rgb.length;i+=3){
 const value=(rgb[i]*.213+rgb[i+1]*.715+rgb[i+2]*.072)
 rgb[i]=Math.min(255,Math.max(12,Math.round(128+(value-47.5)*1.936)))
 rgb[i+1]=normal[i];rgb[i+2]=normal[i+1]
}
await sharp(rgb,{raw:{width:2048,height:2048,channels:3}}).webp({quality:92,smartSubsample:true}).toFile('static/expo/carpet.webp')
