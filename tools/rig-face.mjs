import {readFileSync} from 'node:fs'
import * as T from 'three'
const strips=JSON.parse(readFileSync('src/world/motion.json'))
const rows=Math.max(...Object.values(strips).map(([start,count])=>start+count))
export const cast=['sam','maya','harper','jordan']
const eyesY=[1655.59,1552.42,1558.29,1701.41],eyesZ=[145.59,132.65,148.26,154.32]
export function surfaces(id){
 const name=cast[id]
 const bytes=readFileSync('static/people/'+name+'.bin')
 const y=eyesY[id],z=eyesZ[id]
 let off=rows*224*8
 function next(Type,count){
   const a=new Type(bytes.buffer,bytes.byteOffset+off,count)
   off+=Math.ceil(a.byteLength/4)*4
   return a
 }
 const list=Array.from({length:3},()=>{
    const [n,draw]=next(Uint32Array,2)
    const pos=next(Float32Array,n*3),norm=next(Int8Array,n*3),coord=next(Uint16Array,n*2)
    const color=next(Uint8Array,n*4),joint=next(Uint8Array,n*4),weight=next(Uint8Array,n*4)
    const index=next(Uint16Array,draw)
    const vertices=Array.from({length:n},(_,i)=>{
       const p=new T.Vector3().fromArray(pos,i*3).multiplyScalar(1000)
       p.y-=y;p.z-=z
       const normal=new T.Vector3().fromArray(norm,i*3).normalize()
       const uv=[coord[2*i]/65535,coord[2*i+1]/65535]
       const section=color[4*i+3]
       let type=section
       if(section===0&&uv[0]>.5&&uv[0]<.75&&uv[1]>.5){
          if(uv[0]<.625&&uv[1]>.75)type=12 // brows
          else if(uv[0]>.625&&uv[1]<.75)type=13 // lashes
          else if(uv[0]>.625&&uv[1]>.75)type=14 // hairline
       }
       return {i,p,normal,uv,section,type,weight:weight.slice(4*i,4*i+4),joint:joint.slice(4*i,4*i+4)}
    })
    return {vertices,index,n,draw}
 })
 if(off!==bytes.length)throw Error('Unexpected rig length '+id)
 return {name,y,z,list}
}
if(process.argv[1]?.endsWith('/rig-face.mjs')){
 for(const [id,name] of cast.entries()){
    const {list}=surfaces(id)
    const {vertices,index}=list[2]
    const top=vertices.filter(v=>v.p.y> -125)
    const types=new Set(top.map(k=>k.type))
    console.log(name,list.map(s=>s.n))
    for(const type of types){
       const v=top.filter(q=>q.type===type)
       const limits=['x','y','z'].map(k=>[Math.round(Math.min(...v.map(q=>q.p[k]))),Math.round(Math.max(...v.map(q=>q.p[k])))])
       console.log(type,v.length,limits.map(a=>a.join(':')).join(' '))
    }
 }
}
