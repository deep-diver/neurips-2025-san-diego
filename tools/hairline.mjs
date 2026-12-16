// Trace the boundary between forehead and hair around the measured
// eye frame. Store millimetres and the local strand colour in one row.
import {NodeIO} from '@gltf-transform/core'
import {readFile,writeFile} from 'node:fs/promises'
import {Matrix3,Vector3 as V,MathUtils} from 'three'
import sharp from 'sharp'
import {character} from './slices.mjs'
const frames=JSON.parse(await readFile('content/faces.json','utf8'))
const io=new NodeIO()
const {atan2,hypot,min,max,floor,ceil,round,abs}=Math
const {smoothstep}=MathUtils
const width=384,height=256
const ceilL=[105,97,93,142,113,132,177,157,109,116,106,123,103,149,153,0,132,153,106,128,118,112,119,112,159,111,105,193]

async function roots(id){
 const {tri,pts}=await character(id)
 const mesh=(await io.read('static/people/guest'+id+'.glb')).getRoot().listMeshes()[0].listPrimitives()[0]
 const uv=mesh.getAttribute('TEXCOORD_0').getArray()
 const {data,info:{width:w,height:h}}=await sharp('static/people/close/'+id+'.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true})
 const {basis,pivot}=frames[id]
 const rot=new Matrix3().fromArray(basis).transpose(),eye=new V().fromArray(pivot)
 const view=pts.map(v=>{
   const p=v.multiplyScalar(1000).sub(eye).applyMatrix3(rot)
   const x=192+192*atan2(p.x,p.z+95)
   const y=2.5*(92-p.y)
   return {x,y,z:hypot(p.x,p.z+95)}
 })
 const distance=new Float32Array(width*height)
 const image=Buffer.alloc(width*height*3)
 const inside=new Uint8Array(width*height)
 for(let j=0;j<tri.length;j+=3){
   const i=tri[j],b=tri[j+1],c=tri[j+2]
   const a=view[i],q=view[b],r=view[c]
   if(a.y< -129||a.y>height+190||a.x< -122||a.x>width+122)continue
   const dx=q.x-a.x,dy=q.y-a.y,ex=r.x-a.x,ey=r.y-a.y
   const area=dx*ey-dy*ex
   if(area>-.00001||abs(dx)>168||abs(ex)>168)continue
   const x0=max(0,ceil(min(a.x,q.x,r.x))),x1=min(width-1,max(a.x,q.x,r.x))
   const y0=max(0,ceil(min(a.y,q.y,r.y))),y1=min(height-1,max(a.y,q.y,r.y))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((x-a.x)*ey-(y-a.y)*ex)/area,v=((y-a.y)*dx-(x-a.x)*dy)/area,t=1-u-v
      if(u<0||v<0||t<0)continue
      const d=t*a.z+u*q.z+v*r.z,k=y*width+x
      if(distance[k]>d)continue
      distance[k]=d
      const tex=shift=>t*uv[i*2+shift]+u*uv[b*2+shift]+v*uv[c*2+shift]
      const m=3*(round((h-1)*tex(1))*w+round((w-1)*tex(0)))
      const R=data[m],G=data[m+1],B=data[m+2]
      image[k*3]=R;image[k*3+1]=G;image[k*3+2]=B
      const l=R*.29+G*.608+B*.102
      const light=id===27?R-G>46&&B<148:l<ceilL[id]
      inside[k]=Number(light)
   }
 }
 const raw=[],row=Buffer.alloc(width*4)
 for(let x=0;x<width;x++){
    let seen=0
    const angle=abs(x-192)
    const low=26.6-smoothstep(angle,66.,152.)*20.
    for(let y=floor((92-low)*2.5);y>=0;y--){
       const i=y*width+x
       seen=inside[i]?seen+1:max(seen-1,0)
       if(seen>=8){raw[x]=y+7;break}
    }
 }
 for(let x=0;x<width;x++){
    const trends=[]
    for(let j=x-4;j<=x+4;j++)if(raw[j])trends.push(raw[j])
    if(trends.length===0||id===15)continue
    const sorted=trends.sort((a,b)=>a-b)
    const y=sorted[sorted.length>>1]
    if(y>157||inside[(y+12)*width+x]||distance[(y+13)*width+x]===0)continue
    const levels=[[],[],[]]
    for(let j=max(0,x-5);j<=min(width-1,x+5);j++)for(let k=max(y-29,0);k<=y-8;k++){
       const m=k*width+j
       if(!inside[m])continue
       for(let s=0;s<3;s++)levels[s].push(image[m*3+s])
    }
    if(levels[0].length<5)continue
    for(const [k,list] of levels.entries())row[x*4+k+1]=list.sort((a,b)=>a-b)[floor(list.length*.394)]
    row[x*4]=min(255,max(1,round((92-y/2.5)*3)))
    const marker=(y*width+x)*3
    image[marker]=30;image[marker+1]=255;image[marker+2]=169
 }
 // The probe can touch forehead where the part descends nearly
 // vertically. Keep the local colour unless it is much brighter than
 // the measured roots of this head, in which case bias it toward them.
 if(id!==15){
    const roots=Array.from({length:width},(_,i)=>i*4)
       .filter(p=>row[p]).sort((a,b)=>row[a+2]-row[b+2])
    if(roots.length<10)throw Error('No roots on head '+id)
    const base=roots[floor(roots.length*.253)]
    const level=row[base+2]
    for(const p of roots){
       const stray=smoothstep(row[p+2]-level,5.5,level*.288+12)
       for(let c=1;c<=3;c++)row[p+c]=round(row[p+c]*(1-stray)+row[base+c]*stray)
    }
 }
 return {row,image}
}
const out=[],layers=[]
for(let i=0;i<frames.length;i++){
 const {row,image}=await roots(i)
 out.push(row)
 layers.push({input:image,raw:{width,height,channels:3},left:i%4*width,top:(i>>2)*height})
 console.log(i,Array.from({length:9},(_,j)=>round(row[(64+32*j)*4]/3)).join(','))
}
if(process.argv.includes('--preview')){
 await sharp({create:{width:width*4,height:height*7,channels:3,background:'#345'}})
     .composite(layers).jpeg({quality:94}).toFile('tmp/hairline.jpg')
}
await writeFile('static/people/hairline.bin',Buffer.concat(out))
