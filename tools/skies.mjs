// Encode just the upper hemisphere of the CC0 Poly Haven skies. Log encoding
// keeps clear gradients from the zenith all the way down to the marine haze.
import {readFile} from 'node:fs/promises'
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
import {FloatType} from 'three'
import sharp from 'sharp'
const sets=[
 ['cloud','kloofendal_48d_partly_cloudy',.79],
 ['clear','kloofendal_43d_clear',.965],
 ['late','table_mountain_1',1.14],
 ['sunset','qwantani_sunset',.295],
 ['dusk','qwantani_dusk_2',.2511]
]
for(const [label,name,scale] of sets){
 if(process.argv.length>2&&!process.argv.includes(label))continue
 const v=await readFile('tmp/bayref/'+name+'_puresky_4k.hdr')
 const {data,width,height:h}=new RGBELoader().setDataType(FloatType).parse(v.buffer.slice(v.byteOffset,v.byteOffset+v.byteLength))
 const height=h/2
 const rgb=Buffer.alloc(width*height*3)
 let max=0,peak=0
 for(let j=0;j<width*height;j++){
   if(data[j*4+1]>max){peak=j;max=data[j*4+1]}
   for(let i=0;i<3;i++)rgb[j*3+i]=Math.min(255,Math.round(Math.log2(1+24*scale*data[j*4+i])*32))
 }
 console.log(label,'solar azimuth', (peak%width/width).toFixed(5),'altitude',(Math.PI*(.5-Math.floor(peak/width)/h)).toFixed(4))
 await sharp(rgb,{raw:{width,height,channels:3}}).webp({quality:96,smartSubsample:true}).toFile('static/materials/sky-'+label+'.webp')
}
