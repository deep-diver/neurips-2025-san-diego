// Join the hm08 central face to each existing head with a transition ring.
// A small harmonic solve spreads the change of curvature over the outer
// cheek and forehead. The eyelids, lips and nose keep their sculpted form.
import * as T from 'three'
import {jacket,match,mask,mean,mirror,clamp} from './head-fit.mjs'
import {body,component,expression} from './head-source.mjs'
import {skinUV,browUV,browType,lashType,tiles} from './skin-atlas.mjs'
const {smoothstep,lerp}=T.MathUtils
const pt=(...p)=>new T.Vector3(...p)
const tau=Math.PI*2
const qzero=()=>pt(0,0,0)
const browProjection=[7,9,4,11,8,1,11,3,6,5,4,8,5,9,6,7,6,7,0,6,0,2,5,2,1,7,13,-3]
const lowerProjection=[8,3,0,11,4,-4,7,-5,3,2,3,6,0,7,3,6,1,7,-9,0,-5,-2,-1,-1,-3,6,7,-9]
const shapeMask=mask.patch.faces.flat()
const inner=mask.patch.ring[0]
const onEdge=new Set(inner)
const near=new Map()
for(const ids of mask.patch.faces){
 for(let i=0;i<4;i++){
    const a=ids[i]
    if(!near.has(a))near.set(a,new Set())
    near.get(a).add(ids[(i+1)%4]).add(ids[(i+3)%4])
 }
}

// Angular order can reverse briefly at an irregular edge. Restrict those
// reversals to their common arc so each boundary remains a simple loop.
function arc(loop,point,project){
 const angle=k=>{const p=project(point(k));return Math.atan2(p.y,p.x)}
 const start=loop.findIndex(i=>angle(i)>-Math.PI*.76&&angle(i)<-Math.PI*.38)
 const values=loop.slice(start).concat(loop.slice(0,start))
 let prev=angle(values[0])
 const a=values.map((i,j)=>{
   const q=angle(i)
   const t=q+tau*Math.round((prev-q)/tau)
   prev=t
   return {i,p:point(i),t}
 })
 const m=a.length
 const at=i=>a[(i+m)%m].t+Math.floor(i/m)*tau
 const blend=a.map(({t},i)=>.612*t+.194*(at(i-1)+at(i+1)))
 for(let j=0;j<9;j++)for(let k=0;k<m;k++){
    const n=(k+1)%m,d=blend[n]-blend[k]+(n===0?tau:0)
    if(d<.012){
       blend[k]-=(.012-d)*.5
       blend[n]+=(.012-d)*.5
    }
 }
 return a.map((v,i)=>({...v,t:blend[i]})).sort((a,b)=>a.t-b.t)
}
function align(list,t){
 const a=list.map(p=>({...p,t:t+((p.t-t+tau*4)%tau)})).sort((a,b)=>a.t-b.t)
 a.unshift({...a.at(-1),t:a.at(-1).t-tau})
 a.push({...a[1],t:a[1].t+tau})
 return a
}
function evaluate(list,t){
 const arc=align(list,t),a=arc[0],b=arc[1]
 return a.p.clone().lerp(b.p,(t-a.t)/Math.max(.0001,b.t-a.t))
}
function bridge(first,second){
 const low=-Math.PI
 const a=align(first,low),b=align(second,low)
 let i=0,j=0
 const result=[]
 // Join the two closed loops with minimum span triangles. The starting
 // edge is shared by both ends of the strip.
 while(i<first.length||j<second.length){
   const u=a[i],v=b[j],x=a[i+1],y=b[j+1]
   if(i<first.length&&(j===second.length||x.t<y.t)){
      result.push([u.i,v.i,x.i]);i++
   }else{
      result.push([u.i,v.i,y.i]);j++
   }
 }
 return result
}

const set=new Set(shapeMask)
function settle(j,m){
 const {frame,index}=j
 const projection=p=>{
   const t=smoothstep(-p.y,5,89)
   const slope=lerp(browProjection[index],lowerProjection[index],t)
   return slope*(1-.671*smoothstep(Math.abs(p.x),12,59))
 }
 const fixed=p=>p.clone().add(pt(0,0,projection(p)))
 const mapped=m.mapped.map(fixed)
 const outer=arc(j.patch.ring[0],i=>j.xyz[i],frame.polar)
 const rim=arc(inner,i=>mapped[i],frame.polar)
 const delta=new Map(),skin=new Map()
 for(const {i,t,p} of rim){
    const q=evaluate(outer,t)
    const avg=mean([evaluate(outer,t-.147),evaluate(outer,t+.147),q,q])
    q.lerp(avg,.678)
    q.x*=.886
    q.y=(q.y+17)*.883-17
    q.z+=1.617+.108*Math.abs(q.x)
    delta.set(i,q.sub(p))
 }
 for(const i of set){
    const p=mask.local[i]
    const d=Math.hypot(p.x/55,(p.y+21)/(p.y> -21?56:76))
    const around=Math.hypot((Math.abs(p.x)-31)/18.9,(p.y-1.3)/13.4)
    const stop=smoothstep(d,.61,.964)*smoothstep(around,.966,1.26)
    if(!onEdge.has(i)){
       delta.set(i,pt())
       if(stop>0&&p.z> -21)skin.set(i,.501+.495*Math.min(1,stop*2.6))
    }
 }
 const temp=pt()
 for(let pass=0;pass<42;pass++)for(const [i,amt] of skin){
    const links=near.get(i)
    temp.setScalar(0)
    for(const n of links)temp.add(delta.get(n))
    delta.get(i).copy(temp).multiplyScalar(amt/links.size)
 }
 const pts=mapped.map((p,i)=>delta.has(i)?p.clone().add(delta.get(i)):p)
 // The nearest original surface point supplies the motion of each added
 // vertex. A sewn vertex on the edge keeps its exact original source.
 const weights=(i,p)=>{
    const slope=mask.local[i]
    const d=Math.hypot(slope.x/55,(slope.y+21)/(slope.y> -21?55:76))
    return onEdge.has(i)?0:1-smoothstep(d,.75,1.045)
 }
 return {fixed,pts,delta,weights,rim,outer}
}
const emit=(o,v)=>{
 const n=o.vertices.length
 o.vertices.push({normal:pt(),rgb:[0,0,0],coverage:1,blink:pt(),smile:pt(),jaw:pt(),source:-1,uv:[.5,.5],...v})
 return n
}
const polygon=(o,ids)=>{
 if(ids.length===3)o.triangles.push(...ids)
 else if(ids.length===4)o.triangles.push(ids[0],ids[1],ids[2],ids[2],ids[3],ids[0])
 else throw Error('Not a quad or triangle')
}
function nearest(vertices,region,p){
 let n=-1,d=Infinity
 for(const i of region){
    const d2=vertices[i].distanceToSquared(p)
    if(d2<d){n=i;d=d2}
 }
 return n
}
function projectSkin(j){
 const {xyz,normals,patch}=j
 const tri=patch.faces.map(([i,k,l])=>{
   const a=xyz[i],b=xyz[k],c=xyz[l]
   const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y
   const area=dx*ey-ex*dy
   return {i,k,l,a,b,c,dx,dy,ex,ey,area}
 }).filter(q=>q.area>1e-4)
 return p=>{
   let best=1e5,r
   for(const v of tri){
      const {a,dx,dy,ex,ey,area}=v
      const s=((p.x-a.x)*ey-(p.y-a.y)*ex)/area
      const t=((p.y-a.y)*dx-(p.x-a.x)*dy)/area
      const d=Math.max(0,-s,-t,s+t-1)*Math.sqrt(area)
      if(d>=best)continue
      best=d;r={v,s,t}
      if(d===0)break
   }
   let {v:{i,k,l,a,b,c},s,t}=r
   s=clamp(s,0,1);t=clamp(t,0,1-s)
   return {z:a.z*(1-s-t)+b.z*s+c.z*t,normal:normals[i].clone().multiplyScalar(1-s-t)
            .addScaledVector(normals[k],s).addScaledVector(normals[l],t).normalize()}
 }
}

function relax(o,j){
 const project=projectSkin(j)
 const {vertices:v,triangles:t}=o
 const rings=v.map(()=>new Set())
 for(let j=0;j<t.length;j+=3)for(let k=0;k<3;k++){
    const a=t[j+k],b=t[j+(k+1)%3]
    rings[a].add(b);rings[b].add(a)
 }
 const bound=v.map((node,i)=>{
    if(node.edge||node.type!==0)return
    const q=mask.local[node.bind],p=node.p.clone()
    const d=Math.hypot(q.x/55,(q.y+21)/(q.y> -21?56:76))
    const protectEye=Math.hypot((Math.abs(q.x)-31)/19.5,(q.y-1.3)/13.41)
    const protectLip=Math.hypot(q.x/29,(q.y+66)/14)
    const free=smoothstep(protectEye,.969,1.465)*smoothstep(protectLip,.883,1.392)
    const ramp=smoothstep(d,.576,.89)*free
    if(ramp<=.0001||q.z< -25)return
    const links=Array.from(rings[i],k=>v[k])
    return {node,p,ramp,links,keep:free,contact:null}
 }).filter(Boolean)
 const sum=pt()
 // Redistribute only the tangential coordinates. Keep the eye rim
 // intact, and return all points near the join to the old convex hull.
 for(let iter=0;iter<11;iter++)for(const {node,p,ramp,links} of bound){
    sum.setScalar(0)
    for(const q of links)sum.add(q.p)
    sum.multiplyScalar(1/links.length)
    const a=.652*ramp
    node.p.x+=a*(lerp(p.x,sum.x,.698)-node.p.x)
    node.p.y+=a*(lerp(p.y,sum.y,.698)-node.p.y)
 }
 for(const q of bound){
    const {node,ramp}=q
    q.contact=project(node.p)
    node.p.z=lerp(node.p.z,q.contact.z,ramp)
    q.goal=node.p.z
 }
 for(let iter=0;iter<11;iter++)for(const q of bound){
    let total=0,z=0
    for(const v of q.links){
       const w=1/(.371+q.node.p.distanceTo(v.p))
       z+=v.p.z*w;total+=w
    }
    q.node.p.z=lerp(q.goal,z/total,1.874*q.ramp*(1-q.ramp))
 }
 return ()=>{
    for(const {node,ramp,contact} of bound)node.normal.lerp(contact.normal,Math.sqrt(ramp)).normalize()
    for(let iter=0;iter<2;iter++)for(const {node,ramp,links} of bound){
       sum.setScalar(0)
       for(const v of links)sum.add(v.normal)
       node.normal.lerp(sum.normalize(),ramp*(1.-ramp)*1.58).normalize()
    }
 }
}
export async function buildFace(index,poses=[]){
 const j=await jacket(index)
 const m=match(index,j.frame)
 const {fixed,pts,delta,weights,rim,outer}=settle(j,m)
 const o={vertices:[],triangles:[],index,cut:j.cut,frame:j.frame}
 const region=Array.from(new Set(j.patch.faces.flat()))
 const closed=expression(m.head,{'eye-left-closure':1,'eye-right-closure':1,'eyebrows-left-down':.075,'eyebrows-right-down':.075})
 const smile=expression(m.head,{'mouth-corner-puller':.417,'mouth-upward-retraction':.177,'eyebrows-left-up':.233,'eyebrows-right-up':.199})
 const jaw=expression(m.head,{'mouth-open':.487,'mouth-parling':.147})
 const targets=poses.map(weights=>expression(m.head,weights))
 const morph=(i,v,xyz)=>{
    const strength=weights(i,v)
    const shift=(q,k=strength)=>fixed(m.apply(q)).sub(fixed(m.apply(xyz))).multiplyScalar(k)
    const blink=shift(closed[i],onEdge.has(i)?0:1)
    if(blink.y< -1.3)blink.y*=1.037
    return {blink,smile:shift(smile[i]),jaw:shift(jaw[i]),targets:targets.map(target=>shift(target[i]))}
 }
 const skin=new Map(),shared=new Map()
 const vertex=(i,tv)=>{
    const st=body.uv[tv]
    const type=st[1]<.25?4:st[0]<.7?5:0
    const key=i+'-'+type
    if(!shared.has(key)){
       const p=pts[i]
       const n=emit(o,{p,bind:i,type,uv:type===0?skinUV(st):[.5,.5],...morph(i,p,m.head.xyz[i])})
       shared.set(key,n)
       if(type===0)skin.set(i,n)
    }
    return shared.get(key)
 }
 for(const i of mask.patch.selected){
   const f=body.faces[i]
   polygon(o,f.ids.map((j,k)=>vertex(j,f.tv[k])))
 }
 if(rim.some(p=>!skin.has(p.i)))throw Error('Cut outside face map')
 const lower=rim.map(q=>({t:q.t,i:skin.get(q.i)}))
 const border=outer.map(({p,i,t})=>{
   const nearest=align(rim,t)
   const q=nearest[1].t-t<t-nearest[0].t?nearest[1]:nearest[0]
   const n=emit(o,{p,type:0,uv:o.vertices[skin.get(q.i)].uv,source:i,coverage:0,edge:true})
   return {t,i:n}
 })
 for(const face of bridge(lower,border))polygon(o,face)
 const skinEnd=o.triangles.length
 const blendNormals=relax(o,j)
 // Close the back opening of the oral cavity so the background can never
 // be visible through the lips, even with the head tilted up.
 const behind=mask.patch.ring[1].map(i=>shared.get(i+'-4'))
 if(behind.some(i=>i==null))throw Error('Back of mouth')
 const cap=emit(o,{p:pt(0,-55,-62),type:4})
 for(let i=0;i<behind.length;i++)polygon(o,[behind[i],behind.at(i-1),cap])
 // The contact of the clear cornea with the rim is modelled in the same
 // rest frame as the lids. The pupil and sclera are drawn by the shader.
 const eye=m.eyes
 const centers=[]
 for(const sign of [-1,1]){
   const v=eye.xyz.filter(p=>p.x*sign>0).map(p=>m.apply(p)).sort((a,b)=>b.z-a.z)[0]
   centers.push(fixed(v))
 }
 function object(mesh,type,correct=()=>({})){
   const map=new Map()
   for(const {ids,tv} of mesh.faces){
     const f=ids.map((i,k)=>{
       const key=i+':'+tv[k]
       if(!map.has(key)){
         const p=fixed(m.apply(mesh.xyz[i]))
         const uv=mesh.uv[tv[k]]
         map.set(key,emit(o,{p,type,uv:[.5,.5],...correct(i,p,uv)}))
       }
       return map.get(key)
     })
     polygon(o,f)
   }
 }
 object(eye,1,(i,p)=>{
   const ref=centers[+(p.x>0)]
   return {blink:pt(0,0,-.834),uv:[clamp(.5+(p.x-ref.x)/44,0,1),clamp(.5+(p.y-ref.y)/44,0,1)]}
 })
 for(const [type,path,n] of [[3,'eyelashes/eyelashes',lashType[index]]]){
   const file=path+String(n).padStart(type===2?3:2,'0')
   const shape=component(file,m.head.xyz)
   const blink=component(file,closed),raise=component(file,smile)
   object(shape,type,(i,p,uv)=>{
     const under=nearest(pts,set,p)
     const shift=delta.get(under).clone()
     const q=type===2?.44:0
     const base=()=>shift.clone().add(pt(0,0,q))
     const key=type===2?n:12+n
     const result={
       uv:browUV(key,uv),
       blink:fixed(m.apply(blink.xyz[i])).sub(p),
       smile:fixed(m.apply(raise.xyz[i])).sub(p)
     }
     p.add(base())
     return result
   })
 }
 // The eight front teeth in each arch are fully behind the lips. Both
 // share the same occlusion as the oral cavity. Only the lower row moves.
 const teeth=component('teeth/teeth_base',m.head.xyz)
 for(const type of [6,7]){
    const lo=type===7
    const pair=teeth.faces.slice(lo?1768:2664,lo?2664:undefined)
    const mesh={...teeth,faces:pair.filter(f=>{
       const p=m.apply(teeth.xyz[f.ids[0]])
       return Math.abs(p.x)<24&&p.z> -22
    })}
    const incisors=new Set(mesh.faces.flatMap(f=>f.ids))
    const start=Array.from(incisors,i=>fixed(m.apply(teeth.xyz[i])))
    const y=lo?Math.max(...start.map(p=>p.y)):Math.min(...start.map(p=>p.y))
    const z=Math.max(...start.map(p=>p.z))
    const offset=pt(0,pts[474].y-y-(lo?3.656:2.871),pts[474].z-z-(lo?8.125:5.656))
    object(mesh,type,(i,p)=>{
       p.add(offset)
       return {jaw:lo?pt(0,-14.87,-9.511):pt(0,0,0),uv:[.5,.5]}
    })
 }
 // Accumulate normals on each smooth patch. Keep duplicates
 // at the wet rims so eyes can have a different specular response.
 const {vertices,triangles}=o
 let flipped=0
 for(let k=0;k<triangles.length;k+=3){
   const [a,b,c]=triangles.slice(k,k+3).map(i=>vertices[i])
   const n=mirror(a.p,b.p,c.p)
   if(k>=skinEnd-(lower.length+border.length)*3&&k<skinEnd&&n.z<0)flipped++
   n.normalize()
   a.normal.add(n);b.normal.add(n);c.normal.add(n)
 }
 for(const v of vertices){
    if(v.normal.lengthSq()<1e-10)v.normal.set(0,0,1)
    v.normal.normalize()
    if(v.source<0)v.source=nearest(j.xyz,region,v.p)
 }
 blendNormals()
 return {o,j,m,pts,region,skinEnd,flipped}
}
if(process.argv[1]?.endsWith('/face-shell.mjs')){
 for(let i=0;i<28;i++){
   const {o,flipped}=await buildFace(i)
   const {vertices:v,triangles:t}=o
   const range=k=>Math.max(...v.map(e=>e[k].length())).toFixed(1)
   console.log(i,v.length,t.length/3,flipped,range('blink'),range('smile'),range('jaw'))
 }
}
