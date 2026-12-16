// Small normal and occlusion maps from the ears of the CC0 head mesh.
// The original surface stays in place along the skull and hairline.
import {Vector3 as V} from 'three'
import {body} from './head-source.mjs'
import {jacket,match} from './head-fit.mjs'
import {visibility} from './ambient-skin.mjs'
import sharp from 'sharp'
const {abs,round,max,min,ceil,floor}=Math
const midpoint=(a,b)=>a.clone().lerp(b,.5)
const mean=points=>points.reduce((s,p)=>s.add(p),new V()).divideScalar(points.length)
function refine(pts,faces){
 const centroids=faces.map(face=>mean(face.map(i=>pts[i])))
 const around=pts.map(()=>[]),rims=pts.map(()=>new Set()),pairs=new Map()
 const code=(i,j)=>min(i,j)*65536+max(i,j)
 faces.forEach((face,k)=>face.forEach((i,a)=>{
    const j=face[(a+1)%face.length]
    around[i].push(centroids[k])
    rims[i].add(j);rims[j].add(i)
    const id=code(i,j)
    if(!pairs.has(id))pairs.set(id,{ends:[i,j],faces:[]})
    pairs.get(id).faces.push(k)
 }))
 const points=pts.map((p,i)=>{
   const f=around[i],n=f.length
   if(n!==rims[i].size||n<3)return p
   const other=Array.from(rims[i],j=>midpoint(p,pts[j]))
   return mean(f).addScaledVector(mean(other),2).addScaledVector(p,n-3).divideScalar(n)
 })
 for(const edge of pairs.values()){
   edge.key=points.length
   points.push(mean([...edge.ends.map(i=>pts[i]),...edge.faces.map(i=>centroids[i])]))
 }
 const quads=[]
 faces.forEach((face,k)=>{
   const center=points.length;points.push(centroids[k])
   face.forEach((i,a)=>{
     const prev=face[(a+face.length-1)%face.length],next=face[(a+1)%face.length]
     quads.push([i,pairs.get(code(i,next)).key,center,pairs.get(code(i,prev)).key])
   })
 })
 return [points,quads]
}
function specimen(source,center){
 const remap=new Map(),points=[],loops=[]
 for(const {ids:f} of body.faces){
   const p=mean(f.map(i=>source[i]))
   if(p.x> -38||abs(p.z-center.z)>63||abs(p.y-center.y)>69)continue
   loops.push(f.map(i=>{
     if(!remap.has(i)){remap.set(i,points.length);points.push(source[i].clone().sub(center))}
     return remap.get(i)
   }))
 }
 const [pts,quads]=refine(...refine(points,loops))
 const vertices=pts.map(p=>({p,normal:new V()})),tri=[]
 for(const [a,b,c,d] of quads){
   const normal=pts[c].clone().sub(pts[a]).cross(pts[d].clone().sub(pts[b]))
   for(const j of [a,b,c,d])vertices[j].normal.add(normal)
   tri.push(a,b,c,a,c,d)
 }
 for(const v of vertices)v.normal.normalize()
 const light=visibility(vertices,tri,128,256,new V())
 return {vertices,tri,light}
}
function render({vertices,tri,light},side){
 const cand=Buffer.alloc(side*side*3),depth=new Float32Array(side*side).fill(-500)
 const points=vertices.map(({p})=>new V((.5+p.z/52)*side,(.5-p.y/71)*side,-p.x))
 const rgb=vertices.map(({normal},i)=>new V(.5+.5*normal.z,.5+.5*normal.y,light[i]))
 const gamma=x=>round(255*max(0,min(1,x<.0031308?x*12.92:1.055*x**(1/2.4)-.055)))
 for(let i=0;i<tri.length;i+=3){
    const [j,k,l]=tri.slice(i,i+3)
    const a=points[j],b=points[k],c=points[l],dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,area=dx*ey-dy*ex
    if(area>=-.00001)continue
    const x0=max(0,ceil(min(a.x,b.x,c.x))),x1=min(side-1,floor(max(a.x,b.x,c.x)))
    const y0=max(0,ceil(min(a.y,b.y,c.y))),y1=min(side-1,floor(max(a.y,b.y,c.y)))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       const m=((x-a.x)*ey-(y-a.y)*ex)/area,n=((y-a.y)*dx-(x-a.x)*dy)/area
       if(m<0||n<0||m+n>1)continue
       const d=a.z*(1-m-n)+b.z*m+c.z*n,h=y*side+x
       if(d<=depth[h])continue
       depth[h]=d
       const value=rgb[j].clone().multiplyScalar(1-m-n).addScaledVector(rgb[k],m).addScaledVector(rgb[l],n)
       cand[h*3]=gamma(value.x);cand[h*3+1]=gamma(value.y);cand[h*3+2]=gamma(value.z)
    }
 }
 return sharp(cand,{raw:{width:side,height:side,channels:3}}).blur(.54)
}
export async function earTiles(side){
 const result=[]
 for(const [k,[id,z,y]] of [[3,-101,-18],[0,-96,-18],[12,-99,-18],[22,-94,-20]].entries()){
    const {frame}=await jacket(id)
    const source=match(id,frame).mapped
    const img=render(specimen(source,new V(-84,y,z)),side)
    result.push({input:await img.png().toBuffer(),left:side*(4+k),top:side*3})
 }
 return result
}
if(process.argv[1]?.endsWith('/ear-detail.mjs')){
 const tiles=await earTiles(256)
 for(const [i,tile] of tiles.entries())await sharp(tile.input).toFile('tmp/ear-tile-'+i+'.png')
}
