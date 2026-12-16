// The UV window on the MakeHuman hm08 base surrounding the brows,
 // cheeks, nose, and lips. Only facial material goes into this atlas.
import {readdir,writeFile,readFile,mkdir} from 'node:fs/promises'
import sharp from 'sharp'
const base='tmp/heads/'
export const sources=['young_asian_male','young_asian_female','young_caucasian_male2','young_caucasian_female2','young_caucasian_male','young_caucasian_female',
 'middleage_asian_male','middleage_asian_female','middleage_caucasian_male','middleage_caucasian_female','young_african_male','young_african_female',
 'middleage_african_male','middleage_african_female','old_caucasian_male','old_caucasian_female']
export const tiles=[0,1,3,2,6,5,4,3,1,1,0,2,4,4,8,2,4,2,2,3,5,1,7,3,5,6,0,3]
export const browType=[8,2,7,1,4,2,1,7,2,1,8,4,11,8,1,8,2,8,1,1,2,7,10,2,7,8,4,2]
export const lashType=[1,1,2,1,1,2,1,2,2,1,1,1,1,1,1,1,1,1,1,2,2,2,1,2,1,1,1,2]
const left=1592,top=874,size=392
export const skinUV=([s,t])=>[(s*2048-left)/size,((1-t)*2048-top)/size]
export function browUV(type,[s,t]){
   const tile=type-1
   return [(tile%4+s)*.25,(Math.floor(tile/4)+1-t)*.25]
}
async function build(){
 const canvas=[],samples=[]
 for(const [i,name] of sources.entries()){
   const dir=base+'skins/'+name+'/'
   const file=dir+(await readdir(dir)).find(f=>f.endsWith('.png'))
   const source=sharp(file)
   const data=await source.metadata()
   if(data.width!==2048||data.height!==2048)throw Error('Face UV size')
   const buffer=await source.extract({left,top,width:size,height:size}).removeAlpha().raw().toBuffer()
   const samplesRGB=[]
   for(let j=-1;j<=1;j+=2)for(let u=-7;u<=7;u++)for(let v=-7;v<=7;v++){
     const [x,y]=skinUV([.869,.483+j*.032])
     const off=3*(Math.round(x*size+u)+size*Math.round(y*size+v))
     samplesRGB.push(Array.from(buffer.subarray(off,off+3)))
   }
   const mean=[0,1,2].map(k=>samplesRGB.map(p=>p[k]).sort((a,b)=>a-b)[samplesRGB.length/2])
   samples.push(mean)
   const input=await sharp(buffer,{raw:{width:size,height:size,channels:3}}).resize(512,512).png().toBuffer()
   canvas.push({input,left:i%8*512,top:Math.floor(i/8)*512})
 }
 for(let j=0;j<16;j++){
    const key=j<12?'eyebrow'+String(j+1).padStart(3,'0'):'eyelashes0'+(j-11)
    const root=j<12?'eyebrows':'eyelashes'
    // Straight alpha is a material coverage channel. Keeping it in red
    // lets the strand shader choose its own hair pigment at draw time.
    const input=await sharp(base+root+'/'+key+'/'+key+'.png').extractChannel('alpha').resize(256,256).png().toBuffer()
    canvas.push({input,left:(j%4)*256,top:1024+Math.floor(j/4)*256})
 }
 const out='static/people/'
 await mkdir(out,{recursive:true})
 const regions=await Promise.all([0,1].map(async i=>{
   const layers=canvas.filter(l=>i?l.top>=1024:l.top<1024).map(l=>({...l,top:l.top-1024*i}))
   const width=i?1024:4096
   const region=sharp({create:{width,height:1024,channels:3,background:'#000'}}).composite(layers)
   const bytes=await region.webp({quality:97,effort:5,smartSubsample:true}).toBuffer()
   await writeFile(out+(i?'brows':'skin')+'.webp',bytes)
   return bytes.length
 }))
 await writeFile(base+'cheeks.json',JSON.stringify(samples))
 console.log('face materials and strand coverage',regions,'bytes')
}
if(process.argv[1]?.endsWith('/skin-atlas.mjs'))await build()
