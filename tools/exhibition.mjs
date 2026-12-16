// Make one local WebGL atlas of sponsor marks. Input is the personal cache
// of the NeurIPS 2025 San Diego exhibitor page. No remote SVG is executed.
import sharp from 'sharp'
import {access,readFile,writeFile,mkdir} from 'node:fs/promises'
const data=JSON.parse(await readFile('content/exhibitors.json','utf8'))
const pack=[],atlas={}
const path='static/expo'
const W=4096,H=4096
await mkdir(path,{recursive:true})
const special=label=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="194">'+label+'</svg>')
for(const {i:id,name} of data){
 if(atlas[id])continue
 let src='tmp/expo/logo/'+id+'.svg'
 if(id===25)src=special('<text x="40" y="141" font-size="152" fill="#282f34" font-family="Helvetica" font-weight="bold" font-style="italic">shopify</text>')
 if(id===151)src=special('<path fill="none" stroke="#1374ee" stroke-width="17" stroke-linecap="round" d="M32 130 C29 90 53 42 75 42 C111 42 160 191 192 147 C211 116 177 43 157 43 C118 43 47 211 32 130"/><text x="231" y="145" font-size="146" font-family="Helvetica" font-weight="500" fill="#142a36">Meta</text>')
 if(typeof src==='string'&&!await access(src).then(()=>true,()=>false)){
  if(!process.argv.includes('--partial'))throw Error('Needs a cached exhibitor mark for '+name)
  console.log('not ready',id)
  continue
 }
 const m=await sharp(src).metadata()
 const density=Math.min(2600,Math.max(3,Math.floor(72*995/Math.max(m.width,m.height))))
 const {data:rgba,info:p}=await sharp(src,{density,limitInputPixels:25e6}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 let left=p.width,right=0,top=p.height,bottom=0
 for(let i=0;i<rgba.length;i+=4){
   // Some supplied marks include an opaque white artboard.
   if([0,19,52,107,131,133].includes(id)){
      const white=Math.min(...rgba.subarray(i,i+3))
      if(white>215)rgba[i+3]=Math.min(rgba[i+3],(255-white)*6)
   }
   if(rgba[i+3]<63)continue
   const x=(i/4)%p.width,y=Math.floor(i/4/p.width)
   top=Math.min(top,y);bottom=Math.max(bottom,y)
   left=Math.min(left,x);right=Math.max(right,x)
 }
 const out=await sharp(rgba,{raw:{width:p.width,height:p.height,channels:4}}).extract({left,top,width:1+right-left,height:1+bottom-top})
   .resize({width:492,height:184,fit:'inside'}).png().toBuffer({resolveWithObject:true})
 const x=(id%8)*512+Math.floor((512-out.info.width)/2)
 const y=Math.floor(id/8)*204+Math.floor((204-out.info.height)/2)
 atlas[id]=[x,y,out.info.width,out.info.height]
 pack.push({input:out.data,left:x,top:y})
}
await sharp({create:{width:W,height:H,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(pack).webp({lossless:true,effort:4}).toFile(path+'/marks.webp')
await writeFile('content/marks.json',JSON.stringify(atlas))
console.log('Packed',pack.length,'exhibitor marks')
