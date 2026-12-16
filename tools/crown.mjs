// Refine the coarse outlines without opening a crack at a UV seam. Two
// vertices can have the same position and different atlas coordinates.
// Compute one displacement for each geometric edge but keep both UVs.
import {Vector3 as V,MathUtils} from 'three'
const {smoothstep}=MathUtils
const {min,max,round,abs}=Math
const edge=(i,j)=>min(i,j)*65536+max(i,j)
export function refine(vertices,tri,exclude,axes,long){
 const n=vertices.length
 const groups=new Map(),edges=new Map(),links=[],points=[]
 function weight({x,y,z}){
    const side=max(smoothstep(abs(x),53,78),1.-smoothstep(z,-112,-49))
    const back=1.-smoothstep(z,-104,-40)
    return max(smoothstep(y,29,75),side*smoothstep(y,long?-61:6,long?-.01:47),
       back*smoothstep(y,-57,2))
 }
 for(let i=0;i<n;i++){
    const v=vertices[i],p=v.p
    if(p.y< -83||p.z< -253||abs(p.x)>162){links.push(null);continue}
    const key=p.toArray().map(a=>round(a*1000)).join('.')
    let point=groups.get(key)
    if(!point){
       point={id:groups.size,p,normal:new V(),weight:weight(p)}
       groups.set(key,point)
    }
    point.normal.add(v.normal)
    links.push(point)
 }
 for(const v of groups.values())v.normal.normalize()
 for(let j=0;j<tri.length;j+=3){
    for(let a=0;a<3;a++){
       const u=links[tri[j+a]],v=links[tri[j+(a+1)%3]]
       if(!u||!v||min(u.weight,v.weight)<.026)continue
       const k=edge(u.id,v.id)
       if(!edges.has(k))edges.set(k,{u,v,keep:true,neighbors:0})
       const e=edges.get(k)
       e.neighbors++
       if(exclude.has(j/3))e.keep=false
    }
 }
 for(const e of edges.values()){
    const {u,v,keep,neighbors}=e
    if(!keep||neighbors!==2)continue
    const t=v.p.clone().sub(u.p)
    if(t.lengthSq()<16||t.lengthSq()>51**2)continue
    const a=u.normal,b=v.normal,dot=a.dot(b)
    if(dot<.24)continue
    const k=.126*min(u.weight,v.weight)
    const delta=b.clone().multiplyScalar(t.dot(b)*k).addScaledVector(a,-t.dot(a)*k)
    // Limit corrections where one neighbouring triangle is an ear or a
    // deep fold. Curvature should be subtle even at the very top.
    const r=delta.length()
    if(r<.09)continue
    const limit=min(3.831,.132*t.length())
    if(r>limit)delta.multiplyScalar(limit/r)
    e.delta=delta
 }
 const created=new Map()
 function split(i,j){
    const a=links[i],b=links[j]
    if(!a||!b)return -1
    const e=edges.get(edge(a.id,b.id))
    if(!e?.delta)return -1
    const key=edge(i,j)
    if(created.has(key))return created.get(key)
    const nr=n+points.length
    const [x,y,z]=e.delta.clone().applyMatrix3(axes).toArray().map(v=>round(32*v))
    points.push([i,j,x,y,z]);created.set(key,nr)
    return nr
 }
 const removed=[],added=[],view=[]
 for(let j=0;j<tri.length;j+=3){
    const id=j/3
    if(exclude.has(id))continue
    const a=tri[j],b=tri[j+1],c=tri[j+2]
    const x=split(a,b),y=split(b,c),z=split(c,a)
    if(x+y+z===-3){view.push(a,b,c);continue}
    const from=added.length
    const cut=(a,b,c,x,y,z)=>{
       if(y===-1)added.push(a,x,c,x,b,c)
       else if(z===-1)added.push(a,x,c,x,y,c,x,b,y)
       else added.push(a,x,z,x,b,y,x,y,z,z,y,c)
    }
    if(x!==-1&&(z===-1||y!==-1))cut(a,b,c,x,y,z)
    else if(y!==-1&&x===-1)cut(b,c,a,y,z,x)
    else cut(c,a,b,z,x,y)
    removed.push(id);view.push(...added.slice(from))
 }
 // A repeated output record is bounded by the 16-bit index format.
 const out=Buffer.alloc(12+points.length*8+2*(removed.length+added.length))
 out.writeUInt16LE(n);out.writeUInt16LE(points.length,2)
 out.writeUInt32LE(removed.length,4);out.writeUInt32LE(added.length,8)
 const inverse=axes.clone().transpose()
 const nodes=vertices.slice()
 let k=12
 for(const [a,b,x,y,z] of points){
    out.writeUInt16LE(a,k);out.writeUInt16LE(b,k+2)
    out.writeInt8(x,k+4);out.writeInt8(y,k+5);out.writeInt8(z,k+6)
    k+=8
    const p=vertices[a].p.clone().lerp(vertices[b].p,.5).add(new V(x,y,z).applyMatrix3(inverse).divideScalar(32))
    const uv=vertices[a].uv.map((v,j)=>(v+vertices[b].uv[j])*.5)
    nodes.push({p,uv})
 }
 for(const arr of [removed,added])for(const x of arr){out.writeUInt16LE(x,k);k+=2}
 if(nodes.length>=65535)throw Error('Hair refinement too dense')
 return {removed,added,vertices:nodes,tri:view,bytes:out}
}
