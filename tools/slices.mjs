import {NodeIO} from '@gltf-transform/core'
import {readFile} from 'node:fs/promises'
import * as T from 'three'

const io=new NodeIO()
export const people=JSON.parse(await readFile('content/guests.json','utf8'))
const vec=(...v)=>new T.Vector3(...v)
export async function character(index){
 const [name,h]=people[index]
 const doc=await io.read('static/people/guest'+index+'.glb')
 const mesh=doc.getRoot().listMeshes()[0].listPrimitives()[0]
 const pos=mesh.getAttribute('POSITION').getArray()
 const tri=mesh.getIndices().getArray()
 const pts=Array.from({length:pos.length/3},(_,i)=>vec().fromArray(pos,i*3))
 const bounds=new T.Box3().setFromPoints(pts)
 const scale=h/(bounds.max.y-bounds.min.y)
 const center=bounds.getCenter(vec());center.y=bounds.min.y
 for(const p of pts)p.sub(center).multiplyScalar(scale)
 function slice(y,min=.012){
   const nodes=new Map()
   const clip=(a,b)=>{
     const t=(y-a.y)/(b.y-a.y)
     const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
     const id=Math.round(x*20000)*100000+Math.round(z*20000)
     if(!nodes.has(id))nodes.set(id,{p:vec(x,y,z),next:[],used:false})
     return nodes.get(id)
   }
   for(let j=0;j<tri.length;j+=3){
    const a=pts[tri[j]],b=pts[tri[j+1]],c=pts[tri[j+2]]
    const x=a.y<y,b0=b.y<y,c0=c.y<y
    if(x===b0&&x===c0)continue
    const e=x!==b0?clip(a,b):clip(a,c)
    const f=b0!==c0?clip(b,c):clip(a,c)
    e.next.push(f);f.next.push(e)
   }
   const curves=[]
   for(const n of nodes.values()){
     if(n.used)continue
     const stack=[n],path=[]
     while(stack.length){
       const p=stack.pop()
       if(!p.used){p.used=true;path.push(p.p);stack.push(...p.next)}
     }
     const box=new T.Box3().setFromPoints(path),size=box.getSize(vec())
     if(size.x<min||size.z<min)continue
     const p=box.getCenter(vec())
     curves.push({p,path,size,box})
   }
   return curves.sort((a,b)=>a.p.x-b.p.x)
 }
 return {name,h,pts,tri,slice,index}
}
if(process.argv[1]?.endsWith('/slices.mjs')){
 for(const [i] of people.entries()){
   if(process.argv.length>2&&!process.argv.slice(2).includes(String(i)))continue
   const c=await character(i)
   const cuts=[.02,.05,.09,.15,.25,.34,.4,.435,.46,.52,.56,.61,.655,.71,.74,.78,.81]
   const slices=cuts.map(a=>c.slice(a*c.h,.032))
   console.log(i,c.pts.length,slices.slice(0,9).map(a=>a.length).join(''),slices.slice(9).map(a=>a.length).join(''),c.name)
   if(process.argv.length>2)for(const [i,row] of slices.entries())console.log('  ',cuts[i],row.map(({p,size})=>[p.x,p.z,size.x,size.z].map(q=>Math.round(q*1000)).join(' ')).join(' / '))
 }
}
