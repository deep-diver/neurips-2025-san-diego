import * as T from 'three'
import {deinterleaveGeometry,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import passes from '../../content/passes.json'
import {painter,texture} from './build'
import {txt,mark} from './signs'

let passSheet:T.Texture|undefined
export const passTexture=()=>passSheet??=texture(painter(1024,512,c=>{
 c.fillStyle='#161227';c.fillRect(0,0,1024,512)
 for(const [j,color] of ['#754ab3','#095b63','#493e9a'].entries()){
   c.save();c.translate(295*j,0)
   c.fillStyle='#e6e7df';c.fillRect(0,0,286,379)
   c.fillStyle='#fffef7';c.fillRect(4,4,278,372)
   c.fillStyle='#fbfbfc';c.fillRect(8,7,270,98)
   c.fillStyle=color;c.fillRect(8,106,270,6)
   mark(c,44,60,29,'color')
   txt(c,'NeurIPS',84,49,35,780,'#282337')
   txt(c,'2025    SAN DIEGO',84,80,15,655,'#69458b')
   c.fillStyle='#232436';c.fillRect(107,11,72,12)
   c.fillStyle=color;c.fillRect(7,306,272,67)
   txt(c,'ATTENDEE',143,340,32,770,'#fff','center')
   txt(c,'Conference',19,144,41,705,'#232436')
   txt(c,'San Diego, CA',21,188,24,585,'#343345')
   for(let i=0;i<17;i++)for(let j=0;j<17;j++)if((i*73+j*17+17*i*j+i*i)%53>22){
     c.fillStyle='#191923';c.fillRect(196+4*i,221+4*j,4,4)
   }
   c.fillStyle='#313241';c.fillRect(19,237,143,6);c.fillRect(19,251,89,6)
   c.fillStyle='#654091';c.fillRect(19,276,97,10)
   c.restore()
 }
 c.fillStyle='#888991';c.fillRect(915,27,61,280)
 c.fillStyle='#eaebeb';c.fillRect(925,44,9,185)
 c.fillStyle='#f3f2f1';c.fillRect(914,114,64,31)
 c.fillStyle='#adaea8';c.fillRect(0,404,1024,108)
 c.fillStyle='#f5f4f0';c.fillRect(0,416,1024,84)
 c.fillStyle='#dedede';c.fillRect(0,422,1024,8)
 for(let j=0;j<3;j++){
   txt(c,'NeurIPS',j*340+40,463,39,672,'#24232c')
   mark(c,j*340+273,460,33,'color')
 }
}))

// One continuous loop from the clip, over both shoulders, and back to
// the clip. Use the same path on the mobile and seated skeletons.
// The original and reduced meshes share vertices and the badge material.
export function dress(geo:T.BufferGeometry,secondary:T.BufferAttribute|null,i:number){
 const {left,right,back,tag}=passes[i]
 const pos:number[]=[],uv:number[]=[],ids:number[]=[]
 function put(x:number,y:number,z:number,u:number,v:number){
    pos.push(x*.001,y*.001,z*.001)
    uv.push(2+u/1024,1-v/512)
 }
 const quad=(a:number,b:number,c:number,d:number,reverse=false)=>reverse?ids.push(a,c,b,d,b,c):ids.push(a,b,c,d,c,b)
 const points=(a:number[])=>Array.from({length:a.length/3},(_,j)=>new T.Vector3().fromArray(a,3*j))
 const line=[...points(left).reverse(),...points(back).slice(1),...points(right).slice(1)]
 const n=line.length-1,shoulder=left.length/3-1
 const sparse:number[]=[]
 const edge=new T.Vector3(),tangent=new T.Vector3()
 let prev=-1
 let offset=0
 for(let j=0;j<=n;j++){
    const v=line[j]
    tangent.subVectors(line[Math.min(n,j+1)],line[Math.max(0,j-1)]).normalize()
    const a=Math.PI*T.MathUtils.clamp(1-(Math.abs(j-n/2)-8)/16,0,1)
    edge.set(0,Math.sin(a),Math.cos(a)).cross(tangent).normalize()
    const u=j<=shoulder?j/shoulder:j>n-shoulder?1-(n-j)/shoulder:(j-shoulder)/(n-2*shoulder)
    // Flip the transverse texture coordinate once so the printed text
    // reads correctly on the front of both hanging ends.
    for(const s of [-1,1]){
       const w=s*9.24
       put(v.x+w*edge.x,v.y+w*edge.y,v.z+w*edge.z,17+989*u,458-s*36)
    }
    const k=j*2+offset
    if(j)quad(k-2,k,k-1,k+1)
    if(j===0||j===n||j%4===0){
      if(prev>=0)sparse.push(prev,k,prev+1,k+1,prev+1,k)
      prev=k
    }
    if(j===shoulder||j===n-shoulder){
       pos.push(...pos.slice(-6))
       uv.push(2+17/1024,uv.at(-3)!,2+17/1024,uv.at(-1)!)
       prev=k+2;offset+=2
    }
 }
 const front=ids.length
 const [x,y,z,dx,dy]=tag
 const sheet=(width:number,top:number,height:number,x0:number,y0:number,w:number,h:number,offset:number)=>{
   const k=pos.length/3
   for(const s of [0,1])for(const j of [0,1]){
      const u=(j-.5)*width,v=top-s*height
      put(x+u,y+v,z+u*dx*.001+v*dy*.001+offset,x0+j*w,y0+s*h)
   }
   quad(k,k+2,k+1,k+3)
 }
 sheet(94,-12,123,(i%3)*295+3,4,279,369,1)
 sheet(14,14,37,919,36,56,221,6)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ids);g.computeVertexNormals()
 deinterleaveGeometry(geo)
 const merged=mergeGeometries([geo,g])
 const lod=new T.BufferGeometry()
 for(const [key,attr] of Object.entries(merged.attributes))lod.setAttribute(key,attr)
 const count=geo.attributes.position.count
 const farIndex=Array.from((secondary??geo.index!).array)
 for(const v of sparse)farIndex.push(count+v)
 for(const v of ids.slice(front))farIndex.push(count+v)
 lod.setIndex(farIndex)
 return {geo:merged,reduced:lod}
}
