import * as T from 'three'
import sharp from 'sharp'
import {surfaces,cast} from './rig-face.mjs'
import {visibility} from './ambient-skin.mjs'
import {writeFile} from 'node:fs/promises'
const {smoothstep}=T.MathUtils
const steps=+(process.env.AMBIENT_SAMPLES||160)
for(const [id,name] of cast.entries()){
 const {list}=surfaces(id)
 const {vertices:src,index}=list[2]
 const map=new Map()
 const vertices=[],tri=[]
 const alpha=await sharp('static/people/'+name+'-fine.webp').extractChannel('alpha').raw().toBuffer()
 const fade=uv=>alpha[Math.round(uv[0]*4095)+Math.round(uv[1]*2047)*4096]/255
 function pick(j){
   if(!map.has(j)){
      const v=src[j]
      v.shell=v.type===4
      v.near=new Set()
      map.set(j,vertices.length);vertices.push(v)
   }
   return map.get(j)
 }
 for(let j=0;j<index.length;j+=3){
    const i=index[j],v=src[i]
    if(![2,4,8,9,10].includes(v.type)||v.p.y< -128||v.p.z< -233)continue
    if(v.type===4){
       const u=src[index[j+1]].uv,w=src[index[j+2]].uv
       if(fade([(u[0]+w[0]+v.uv[0])/3,(u[1]+w[1]+v.uv[1])/3])<.297)continue
    }
    const a=pick(i),b=pick(index[j+1]),c=pick(index[j+2])
    tri.push(a,b,c)
    vertices[a].near.add(b).add(c)
    vertices[b].near.add(a).add(c)
    vertices[c].near.add(a).add(b)
 }
 let vis=visibility(vertices,tri,steps,512,new T.Vector3(0,0,-92))
 for(let pass=0;pass<2;pass++)vis=vis.map((u,i)=>{
    const {near}=vertices[i]
    let w=0
    for(const k of near)w+=vis[k]
    return u*.597+.403*w/near.size
 })
 const key=p=>p.toArray().map(x=>Math.round(x*160)).join('.')
 const samples=new Map()
 for(const [i,{p,type}] of vertices.entries())if(type===2)
    samples.set(key(p),vis[i])
 const lights=[]
 for(const {vertices,n} of list){
    const output=Buffer.alloc(n,255)
    let missing=0,count=0
    for(const {i,p,type} of vertices){
       if(type!==2||p.y< -119||p.z< -190)continue
       count++
       const value=samples.get(key(p))
       if(value===undefined){missing++;continue}
       const roll=smoothstep(p.y,-119,-91)
       output[i]=Math.round(255*(1-roll+roll*value))
    }
    console.log(name,n,missing,'unmatched /',count)
    lights.push(output)
 }
 await writeFile('static/people/'+name+'-light.bin',Buffer.concat(lights))
}
