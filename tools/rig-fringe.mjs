// Trace the actual visible eyelid boundary of each presenting rig. Each
// fibre carries its root's signed morph weights and the head's bone index.
import {BufferAttribute,BufferGeometry,Vector3,MathUtils} from 'three'
import {writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {surfaces,cast} from './rig-face.mjs'
import {moduleFor} from '../tests/load.mjs'
import {raster} from './eye-area.mjs'
import {random} from './locks.mjs'

const {facialWeights,browLines}=await moduleFor('src/world/expression.ts')
const {lerp,clamp,smoothstep}=MathUtils
const {sin,abs,min,max,PI,round}=Math
const V=(...v)=>new Vector3(...v)
const scale=10
const atlas=await sharp('static/people/brows.webp').extractChannel(0).raw().toBuffer()
function anatomy(id){
 const {list,y,z}=surfaces(id)
 const {vertices,index,n}=list[2]
 const g=new BufferGeometry()
 const xyz=new Float32Array(n*3),swatch=new Uint8Array(n*4),uv=new Float32Array(n*2)
 const v=V()
 for(const a of vertices){
    v.copy(a.p);v.y+=y;v.z+=z
    v.multiplyScalar(.001).toArray(xyz,3*a.i);swatch[4*a.i+3]=a.section
    uv.set(a.uv,a.i*2)
 }
 g.setAttribute('position',new BufferAttribute(xyz,3))
 g.setAttribute('swatch',new BufferAttribute(swatch,4,true))
 g.setAttribute('uv',new BufferAttribute(uv,2))
 facialWeights(g,id)
 const f=g.attributes.face,zero=V()
 const geo=vertices.map(({i,p,section})=>({
    p,blink:zero,smile:zero,jaw:zero,uv:[f.getX(i),f.getY(i)],type:section===2?0:section===8?1:3
 }))
 const scan=raster({vertices:geo,index},{scale})
 return {scan,center:V(0,y,z)}
}
function trace(scan){
 const {u,v,size,part,z}=scan
 function edge(side,x,top){
   const column=round(size*.5+side*x*scale)
   const begin=top?30:54,s=top?1:-1
   for(let k=0;k<24*scale;k++){
      const j=column+size*(begin*scale+k*s)
      if(part[j]!==1)continue
      const row=j-3*size*s
      if(part[row]!==0)return
      return {y:42-Math.floor(row/size)/scale,z:z[row],blink:u[row],roll:v[row]}
   }
 }
 function border(side,x,top){
   let total=0
   const a={y:0,z:0,blink:0,roll:0}
   for(let j=-4;j<=4;j++){
      const b=edge(side,x+j/scale,top)
      if(!b)continue
      const w=1-abs(j)/5
      for(const k in a)a[k]+=w*b[k]
      total+=w
   }
   if(!total)return
   for(const k in a)a[k]/=total
   return a
 }
 function surface(x,y){
   const row=(42-y)*scale,col=x*scale+.5*size
   const i=Math.floor(row),j=Math.floor(col),k=i*size+j
   if(part[k]!==0)return
   return lerp(lerp(z[k],z[k+1],col-j),lerp(z[k+size],z[k+1+size],col-j),row-i)
 }
 return {border,surface}
}
if(process.argv.includes('--measure'))for(const id of [0,1,2,3]){
 const {scan}=anatomy(id)
 const {border}=trace(scan)
 console.log(cast[id])
 for(const t of [true,false]){
    console.log(Array.from({length:14},(_,j)=>{
       const a=border(1,18+j*2,t)
       return a?[a.y.toFixed(1),a.z.toFixed(1),round(a.blink*127),round(a.roll*127)].join('/'):'-'
    }).join(' '))
 }
}

function build(id){
 const {scan,center}=anatomy(id)
 const {border,surface}=trace(scan)
 const rand=random(1361643+id*8639),range=(a,b)=>lerp(a,b,rand())
 const vertices=[],indices=[]
 function strip(nodes,pigment,kind,radius,slope,control){
   const start=vertices.length
   for(const [j,node] of nodes.entries()){
     const {at,t,weight,drop}=node
     const width=(1-t**1.5)*radius
     for(const dir of j===nodes.length-1?[0]:[-1,1]){
       const p=at.clone().addScaledVector(slope,dir*width)
       vertices.push({kind,p,pigment,weight:control??weight,drop,t})
     }
     if(j){
       const a=start+2*(j-1)
       indices.push(a,a+1,a+2)
       if(j!==nodes.length-1)indices.push(a+1,a+3,a+2)
     }
   }
 }
 for(const side of [-1,1]){
   const valid=[]
   for(let x=15;x<51;x+=.1){
      const top=border(side,x,true),bottom=border(side,x,false)
      if(top&&bottom&&top.y-bottom.y>1.86)valid.push(x)
   }
   const lo=valid[0]+.24,hi=valid.at(-1)-.36
   if(hi-lo<15)throw Error('Unusable eye '+id)
   for(const upper of [true,false]){
     const n=upper?[78,89,72,76][id]:[34,41,30,37][id]
     const distribution=range(0,2*PI)
     for(let j=0;j<n;j++){
        const t=(j+.5+.21*sin(distribution+j*2.4)+range(-.22,.22))/n
        const x=lerp(lo,hi,t),root=border(side,x,upper)
        const bend=(.084+.346*t+range(-.145,.119))*side
        const radius=range(.071,.107)*(id===1?1.105:1)*(upper?1:.826)
        const length=range(.82,1.14)*(.47+.532*sin(PI*t*.767))*(upper?[5.22,6.33,4.64,5.46][id]:2.794)
        const sway=range(-.096,.128)
        const nodes=[0,.337,.698,1].map(u=>{
           const w=length*u
           const tilt=upper?-.067+.542*u:-.657-.168*u
           const at=V(side*x+w*bend*(.721+.37*u),root.y+w*(tilt+sway),root.z-.154+w*(.939-.287*u))
           return {t:u,at,drop:w*(upper?.928-.177*u:.224)}
        })
        const slope=V(.954,-.416*bend,.149)
        strip(nodes,range(.25,.984),upper?12:13,radius,slope,[root.blink,root.roll,0,0])
     }
   }
   // Sample the existing eyebrow coverage to preserve each arch. Soft
   // flyaway hairs can extend a little past its edge, especially medially.
   const [tx,ty,cy,skew]=browLines.axis[id],[,base,stretch]=browLines.line[id]
   function bounds(t){
     const col=tx*256+clamp(round(256*t),0,255)
     let first=256,last=-1,weight=0
     for(let i=round(cy-31);i<=cy+30;i++){
        const a=atlas[(ty*256+i)*1024+col]
        if(a<16)continue
        first=min(i,first);last=max(i,last);weight+=a/255
     }
     const y=v=>base+(t-.5)*skew-(v-cy)/stretch
     return {low:y(last),high:y(first),weight}
   }
   let total=0
   for(let j=0;j<3000&&total<[169,157,135,174][id];j++){
       const t=range(.026,.928),b=bounds(t)
       if(b.weight<.684||b.weight<range(0,9))continue
       const x=9.7+44.1*t,y=lerp(b.low-.343,b.high+.241,rand()**1.64)
       const rise=1-smoothstep(t,.037,.395)
       const step=range(2.477,5.022)*(.36+.68*(1-rise))
       const limit=bounds(t+step/44.1)
       const end=limit.weight<.1?y-range(.2,2.02):lerp(limit.low,limit.high,range(.371,1.212))+rise*range(.36,1.106)
       const arc=range(.227,.92)-.321*rise,depth=range(.184,.832)
       const nodes=[0,.34,.713,1].map(q=>{
          const col=x+step*q*(1-.381*rise*(1-q))
          const row=lerp(y,end,q)+arc*4*q*(1-q)
          const d=surface(col*side,row)
          const height=d-.177+smoothstep(q,0,.54)*.272+depth*4*q*(1-q)
          const flex=smoothstep(row,6,10)*(1-smoothstep(row,13,24))*(1-smoothstep(abs(col-[31.92,31.11,30.02,33][id]),17,25))
          return {at:V(col*side,row,height),t:q,weight:[0,0,0,-112/127*flex],drop:0}
       })
       if(nodes.some(n=>!Number.isFinite(n.at.z)||n.at.z< -43))continue
       const slope=V((y-end)*side,step,range(-.48,.62)).normalize()
       strip(nodes,range(.087,.982),14,range(.047,.094),slope)
       total++
   }
 }
 const data=Buffer.alloc(8+vertices.length*16+indices.length*2)
 data.writeUInt32LE(vertices.length);data.writeUInt32LE(indices.length,4)
 for(const [j,a] of vertices.entries()){
    const k=8+16*j
    const p=a.p.add(center)
    for(const [axis,v] of p.toArray().entries())data.writeInt16LE(round((v-(axis===1?1500:0))*64),k+axis*2)
    data[k+6]=a.kind;data[k+7]=round(a.pigment*255)
    for(let h=0;h<4;h++)data.writeInt8(round(127*a.weight[h]),k+8+h)
    data.writeUInt16LE(round(65535*a.t),k+12)
    data.writeUInt16LE(round(65535*a.drop/8),k+14)
 }
 Buffer.from(new Uint16Array(indices).buffer).copy(data,8+16*vertices.length)
 console.log(cast[id],vertices.length/7,'fibres',vertices.length,'vertices')
 return data
}
if(!process.argv.includes('--measure'))writeFileSync('static/people/eye-fringe.bin',Buffer.concat(cast.map((_,id)=>build(id))))
