// Project the pigment of each eyebrow and the fine hairs at the temples
// onto the exact surface that is shown in close-up. All distances in mm.
import {Vector3,Matrix3,MathUtils} from 'three'
import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {records,actor} from './face-check.mjs'
import {random} from './locks.mjs'
import {character} from './slices.mjs'
const {sin,cos,abs,round,floor,min,max,ceil,hypot}=Math
const {lerp,smoothstep,clamp}=MathUtils
const contours=readFileSync('static/people/crown.bin')
const line=readFileSync('static/people/hairline.bin')
const charts=JSON.parse(readFileSync('content/brows.json','utf8'))
const {data:coverage,info:map}=await sharp('static/people/brows.webp').raw().toBuffer({resolveWithObject:true})
if(map.width!==1024||map.height!==1024)throw Error('Unexpected brow map')
const v=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const palette=t=>[16,8,0].map(k=>(t>>k)&255)

// Blend the new skin into the old skull. Insert the curvature corrections
// measured on the original mesh before projecting any off-surface detail.
let offset=0
async function face(id,basis,pivot){
 const head=actor(id),{pts,tri}=await character(id)
 const skip=new Set(head.skip)
 const base=contours.readUInt16LE(offset),count=contours.readUInt16LE(offset+2)
 const cuts=contours.readUInt32LE(offset+4),indices=contours.readUInt32LE(offset+8)
 if(base!==pts.length)throw Error('Stale hair mesh')
 const inv=basis.clone().transpose()
 const vertices=pts.map((p,source)=>({p:p.multiplyScalar(1000).sub(pivot).applyMatrix3(inv),source}))
 offset+=12
 for(let j=0;j<count;j++,offset+=8){
    const a=contours.readUInt16LE(offset),b=contours.readUInt16LE(offset+2)
    const delta=v(...[4,5,6].map(i=>contours.readInt8(offset+i)/32)).applyMatrix3(inv)
    const p=vertices[a].p.clone().lerp(vertices[b].p,.5).add(delta)
    vertices.push({p,source:a})
 }
 for(let j=0;j<cuts;j++,offset+=2)skip.add(contours.readUInt16LE(offset))
 const triangles=[]
 const add=(a,b,c)=>{
    if(max(a.p.y,b.p.y,c.p.y)<2||min(a.p.y,b.p.y,c.p.y)>104||max(a.p.z,b.p.z,c.p.z)<-69)return
    triangles.push([a,b,c])
 }
 for(let i=0;i<tri.length;i+=3)if(!skip.has(i/3))add(vertices[tri[i]],vertices[tri[i+1]],vertices[tri[i+2]])
 for(let i=0;i<indices;i+=3,offset+=6)add(...[0,2,4].map(j=>vertices[contours.readUInt16LE(offset+j)]))
 for(let i=0;i<head.index.length;i+=3){
    const a=head.vertices[head.index[i]]
    if(!a.type)add(a,head.vertices[head.index[i+1]],head.vertices[head.index[i+2]])
 }
 return triangles
}

// Intersect a ray through the face. Projecting the vertices first allows
// an inexpensive scan across a row of the forehead or around each brow.
function surface(triangles,around){
 const rows=new Map()
 for(const [a,b,c] of triangles){
    const ab=b.p.clone().sub(a.p),ac=c.p.clone().sub(a.p)
    const normal=ab.clone().cross(ac).normalize()
    if(normal.z<(around?-.47:.124))continue
    const t={a,b,c,ab,ac,normal}
    const low=floor(min(a.p.y,b.p.y,c.p.y)),high=ceil(max(a.p.y,b.p.y,c.p.y))
    for(let y=max(1,low);y<=min(high,105);y++){
       if(!rows.has(y))rows.set(y,[])
       rows.get(y).push(t)
    }
 }
 return (x,y)=>{
    const angle=around?x*.01:0,cs=cos(angle),sn=sin(angle)
    let hit,distance=-Infinity
    for(const {a,b,c,ab,ac,normal} of rows.get(floor(y))??[]){
       const ax=cs*a.p.x-sn*(a.p.z+95),bx=cs*ab.x-sn*ab.z,cx=cs*ac.x-sn*ac.z
       const area=bx*ac.y-cx*ab.y
       if(area<.0001)continue
       const dx=(around?0:x)-ax,dy=y-a.p.y
       const u=(dx*ac.y-dy*cx)/area,w=(dy*bx-dx*ab.y)/area,m=1.-u-w
       if(min(m,u,w)<-.00001)continue
       const px=a.p.x+ab.x*u+ac.x*w,pz=a.p.z+ab.z*u+ac.z*w
       const z=sn*px+cs*(pz+95)
       if(z<=distance)continue
       distance=z
       const source=(m>u?(m>w?a:c):(u>w?b:c)).source
       hit={p:v(px,y,pz),normal,source}
    }
    return hit
 }
}

function style(id,triangles){
 const brow=surface(triangles,false),hair=surface(triangles,true)
 const rnd=random(291631+id*2723),between=(a,b)=>lerp(a,b,rnd())
 const vertices=[],index=[]
 function fibre(path,color,width,top,rise,drift){
    const steps=[0,.286,.623,1]
    const local=path.map(({p,normal},j)=>p.clone().addScaledVector(normal,[-.078,rise*.819,rise,drift][j]))
    const start=vertices.length
    const direction=local[3].clone().sub(local[0]).normalize()
    // The tiny fan around a tapered end works with backface culling.
    // It stays attached even when its parent turns in a walking clip.
    for(let j=0;j<4;j++){
       const t=steps[j],normal=path[j].normal.clone().lerp(path[0].normal,.405).normalize()
       const side=normal.clone().cross(direction).normalize().multiplyScalar(width*(1.-.62*t))
       const count=j===3?1:2
       for(let k=0;k<count;k++){
          const sign=j===3?0:k===0?-1:1
          vertices.push({p:local[j].clone().addScaledVector(side,sign),n:normal.clone().addScaledVector(side,sign*1.377).normalize(),
            source:path[0].source,color,t,top})
       }
       if(j<3){
          const a=start+j*2
          index.push(a,a+2,a+1)
          if(j<2)index.push(a+2,a+3,a+1)
       }
    }
 }
 const [tile,base,strength,h,stretch,slant]=charts[id]
 const pigment=palette(records[id].brow)
 const female=[1,2,5,7,8,9,19,20,21,22,23,24,27].includes(id)
 const fringe=x=>{
    if(id===9&&x>-23)return true
    if(id===27&&abs(x)>37)return true
    if(id===18&&abs(x)>47)return true
    return id===23&&abs(x)>45
 }
 const intensity=(u,row)=>{
    const x=tile%4*256+floor(u*256),y=(tile>>2)*256+floor(row)
    const a=coverage[(y*1024+x)*map.channels]/255
    return a**.697*smoothstep(u,0,.108)*(1.-smoothstep(u,.851,.99))*strength
 }
 // Estimate the direction of growth from the measured arch. Near
 // the nose the hairs stand up, then sweep toward the outer tail.
 const heights=[]
 for(let i=0;i<128;i++){
    let total=0,center=0
    for(let row=base-30;row<=base+30;row++){
       const wt=intensity((i+.5)/128,row)
       total+=wt
       center+=row*wt
    }
    heights.push(total>.08?(base-center/total)/stretch:NaN)
 }
 function crest(u){
    let total=0,value=0
    const x=128*u-.5
    for(let i=max(0,round(x)-9);i<=min(127,round(x)+9);i++){
       if(!Number.isFinite(heights[i]))continue
       const k=1.-abs(x-i)*.099
       total+=k
       value+=heights[i]*k
    }
    return h+slant*(u-.5)+(total>0?value/total:0)
 }
 for(const sign of [-1,1]){
    const n=round((female?122:167)*between(.937,1.08))
    let fitted=0
    for(let trial=0;trial<n*82&&fitted<n;trial++){
       const u=between(.003,.99),row=base+between(-29,30)
       const density=intensity(u,row)
       if(density<.127||rnd()>density**.803)continue
       const x=9.63+u*44.52,y=h+(u-.5)*slant+(base-row)/stretch
       if(fringe(sign*x))continue
       const tangent=Math.atan((crest(u+.062)-crest(u-.032))/4.185)
       const entry=1.-smoothstep(u,.009,.267)
       const scatter=female?.161:.273
       const lift=clamp((crest(u)-y)*.176,-.539,.519)
       const angle=tangent+.981*entry+lift+.134+between(-scatter,scatter)
       const length=between(2.21,5.136)*(1.-.423*smoothstep(u,.57,.956))*(1.-.32*entry)
       const curve=between(-.337,.143)-.336*entry
       const path=[0,.286,.623,1].map(t=>brow(sign*(x+cos(angle+curve*t)*length*t),y+sin(angle+curve*t)*length*t))
       if(path.some(p=>!p||p.p.z<-37||p.p.z>21||p.normal.z<.322))continue
       if(path[0].p.distanceTo(path[3].p)>length*2.)continue
       const weight=between(.767,1.21)*(.767+.213*min(1,density))
       const color=pigment.map(c=>c*weight+between(2.,10.))
       fibre(path,color,between(.062,.108)*(female?.876:1),false,between(.28,.759),between(.237,1.36))
       fitted++
    }
 }
 const count=vertices.length/7
 if(id!==15&&id!==18){
    const root=k=>line[1536*id+k*4]/3
    const flow=sin(id+.293)*.447
    const fall=female?.41:.273
    for(let i=7;i<377;i++){
       const y=root(i)
       if(y<23.2||abs(root(i-1)-y)>3.1||abs(root(i+1)-y)>3.1)continue
       if((id===24||id===27)&&abs(i-192)>73)continue
       const u=(i-192)/1.92
       const boundary=(root(i+1)-root(i-1))*.96
       const steep=1./hypot(1,boundary)
       const tangent=clamp(.038*u,-1,1)
       const slope=-boundary*steep
       const roll=.084*sin(u*.759)+.163*cos(u*.194)
       const wind=flow*.69+roll+fall*tangent
       const group=floor(between(1.18,2.86))
       for(let k=0;k<group;k++){
          const loose=rnd()<.046
          const angle=clamp(Math.atan2(slope+.456*wind,steep)+between(-.646,.582),-1.279,1.279)
          const length=loose?between(5.13,10.73):between(3.14,9.127)
          const lead=loose?between(1.3,3.91):between(-3.389,.184)
          const shear=between(-.463,.48)+wind*.257
          const x=u+between(-.324,.324)
          const path=[0,.286,.623,1].map(t=>{
             const r=length*t*(loose?-1:1)
             return hair(x+sin(angle+shear*t)*r+lead*slope,y+cos(angle+shear*t)*r+lead*steep)
          })
          if(path.some(p=>!p||p.p.z<-58||p.p.length()>142))continue
          const actual=path[0].p.distanceTo(path[3].p)
          if(actual>length*1.84||actual<length*.591)continue
          const fog=between(.761,1.214)
          const color=[1,2,3].map(c=>line[1536*id+i*4+c]*fog+3.86)
          fibre(path,color,between(.061,.107),true,between(.38,loose?1.963:1.119),between(.288,loose?1.618:.912))
       }
    }
 }
 return {vertices,index,count}
}

const buffers=[]
for(const spec of records){
 const id=spec.index,basis=new Matrix3().fromArray(spec.basis),origin=v(...spec.pivot)
 const triangles=await face(id,basis,origin)
 const {vertices,index,count}=style(id,triangles)
 console.log(id,count,vertices.length/7-count)
 const chunk=Buffer.alloc(8+16*vertices.length)
 chunk.writeUInt32LE(vertices.length,0);chunk.writeUInt32LE(index.length,4)
 for(const [j,{p,n,source,color,t,top}] of vertices.entries()){
    const b=8+j*16
    p.applyMatrix3(basis).add(origin)
    n.applyMatrix3(basis)
    for(let i=0;i<3;i++){
       chunk.writeInt16LE(round(16*p.getComponent(i)),b+i*2)
       chunk.writeInt8(round(127*n.getComponent(i)),b+6+i)
       chunk[b+9+i]=clamp(round(color[i]),0,255)
    }
    chunk.writeUInt16LE(source,b+12)
    chunk[b+14]=round(255*t)
    chunk[b+15]=Number(top)
 }
 buffers.push(chunk,Buffer.from(Uint16Array.from(index).buffer))
}
if(offset!==contours.length)throw Error('Truncated crown')
writeFileSync('static/people/eyebrows.bin',Buffer.concat(buffers))
