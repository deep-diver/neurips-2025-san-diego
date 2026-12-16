// Reproject the face once. The source models have many UV islands along
// their hairlines and jawlines, so a single affine UV transform will bridge
// unrelated parts of the clothing atlas. Leave the edges of the crop padded.
import sharp from 'sharp'
import {earTiles} from './ear-detail.mjs'
import {jacket,clamp} from './head-fit.mjs'
import {writeFile} from 'node:fs/promises'
import {MathUtils} from 'three'
const {smoothstep}=MathUtils
const side=256
// A smooth, distance-based transition from the new details into the
// original complexion. Its width in millimetres is independent of mesh
// density and of the irregular triangles around the forehead.
function coverage(j,c){
 const edge=j.patch.ring[0].map(i=>j.xyz[i])
 const data=Buffer.alloc(side*side)
 const id=j.index
 const hair=[1,2,5,7,8,9,15,18,19,21,22,23,24,27].includes(id)
 for(let v=0;v<side;v++)for(let u=0;u<side;u++){
    const x=((u+.5)/side-.5)*176,y=65-(v+.5)/side*202,w=Math.abs(x)
    const n=v*side+u
    let d2=1e6,inside=false
    for(let k=0;k<edge.length;k++){
       const a=edge[k],b=edge.at(k-1),dx=b.x-a.x,dy=b.y-a.y
       const du=x-a.x,dv=y-a.y
       const t=clamp((du*dx+dv*dy)/(dx*dx+dy*dy),0,1)
       d2=Math.min(d2,(du-dx*t)**2+(dv-dy*t)**2)
       if((y>a.y)!==(y>b.y)&&x<a.x+dx*dv/dy)inside=!inside
    }
    const lens=1-smoothstep(Math.hypot((w-31)/25,(y-2)/16),.479,1.047)
    const mouth=1-smoothstep(Math.hypot(x/40,(y+j.frame.D-2)/18),.727,1.122)
    const center=1-smoothstep(Math.hypot(x/56,(y+22)/(y> -22?54:74)),.646,1.113)
    const arch=smoothstep(y,1,9)*(1-smoothstep(y,21,32))*(1-smoothstep(w,46,55))
    let q=Math.max(center,lens,arch,mouth)
    const fine=Math.max(lens,mouth,arch*.687)
    const margin=20.7-15.6*fine
    const near=inside?smoothstep(Math.sqrt(d2),.292,margin):0
    q=Math.min(q,near)
    if(hair){
       let hairline=smoothstep(y,16,29)
       if(id===9)hairline=Math.max(hairline,smoothstep(y,8,14)*smoothstep(x,-39,-12))
       if(id===18)hairline=Math.max(hairline,smoothstep(y,9,16))
       hairline=Math.max(hairline,smoothstep(w,41,52))
       const l=.23*c[n*3]+.548*c[n*3+1]+.222*c[n*3+2]
       const loc=(1-smoothstep(l,48,id===27?178:147))
       q*=1-hairline*loc
    }
    data[n]=Math.round(102+153*q)
 }
 return data
}
async function capture(i){
 const j=await jacket(i)
 const {data:d,info:{width:w,height:h}}=await sharp('static/people/close/'+i+'.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true})
 const n=side*side,depth=new Float32Array(n).fill(-200)
 const out=Buffer.alloc(n*3)
 const screen=j.xyz.map(p=>[(.5+p.x/176)*side-.5,(65-p.y)*side/202-.5,p.z])
 for(let l=0;l<j.tri.length;l+=3){
   const a=j.tri[l],b=j.tri[l+1],c=j.tri[l+2]
   const [x0,y0,z0]=screen[a]
   if(x0< -52||x0>side+52||y0< -72||y0>side+72||z0< -86)continue
   const [x1,y1,z1]=screen[b],[x2,y2,z2]=screen[c]
   const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0
   const denom=dx*ey-dy*ex
   if(denom>-.00001)continue
   const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(side-1,Math.max(x0,x1,x2))
   const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),bottom=Math.min(side-1,Math.max(y0,y1,y2))
   const A=j.uv[a],B=j.uv[b],C=j.uv[c]
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
     const u=((x-x0)*ey-(y-y0)*ex)/denom,v=((y-y0)*dx-(x-x0)*dy)/denom
     if(u<0||v<0||u+v>1)continue
     const p=y*side+x,z=z0*(1-u-v)+z1*u+z2*v
     if(z<=depth[p])continue
     depth[p]=z
     const s=clamp((A[0]*(1-u-v)+B[0]*u+C[0]*v)*w-.5,0,w-1.001)
     const t=clamp((A[1]*(1-u-v)+B[1]*u+C[1]*v)*h-.5,0,h-1.001)
     const fs=s%1,ft=t%1,q=3*(Math.floor(t)*w+Math.floor(s))
     for(let k=0;k<3;k++)out[p*3+k]=Math.round((1-ft)*((1-fs)*d[q+k]+fs*d[q+3+k])+ft*((1-fs)*d[q+3*w+k]+fs*d[q+3*w+3+k]))
   }
 }
 for(let y=0;y<side;y++){
    for(const sign of [-1,1]){
       let p=y*side+side/2
       for(let x=0;x<side/2-(sign===1?1:0);x++){
         const k=p+sign
         if(depth[k]< -81)out.copy(out,k*3,p*3,p*3+3)
         p=k
       }
    }
 }
 const alpha=coverage(j,out)
 const input=await sharp(out,{raw:{width:side,height:side,channels:3}}).joinChannel(alpha,{raw:{width:side,height:side,channels:1}}).png().toBuffer()
 return {input,left:i%8*side,top:Math.floor(i/8)*side}
}
const tiles=[]
for(let i=0;i<28;i++)tiles.push(await capture(i))
// The four spare cells in the last row are used for the ear relief.
tiles.push(...await earTiles(side))
const sheet=await sharp({create:{width:8*side,height:4*side,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(tiles).webp({quality:97,smartSubsample:true,effort:5}).toBuffer()
await writeFile('static/people/temples.webp',sheet)
console.log('Temple and jaw projection',sheet.length)
