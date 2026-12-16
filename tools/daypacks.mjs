// Fit the shoulder webbing against each garment in the original standing
// pose. The rendered harness and the bag inherit the chest transform.
import * as T from 'three'
import {character,people} from './slices.mjs'
import {writeFile} from 'node:fs/promises'
const V=(...p)=>new T.Vector3(...p)
const {lerp,clamp}=T.MathUtils
const mm=p=>p.toArray().map(x=>Math.round(x*1e3))
const records=[]
for(let i=0;i<people.length;i++){
 if([1,2,6,9,21,22,23].includes(i)){records.push(null);continue}
 const {pts,tri,h}=await character(i)
 const geom=new T.BufferGeometry().setFromPoints(pts)
 geom.setIndex(new T.BufferAttribute(tri,1))
 const target=new T.Mesh(geom,new T.MeshBasicMaterial({side:T.DoubleSide}))
 const ray=new T.Raycaster()
 const hit=(x,y,dir=1)=>{
   ray.set(V(x,y,dir),V(0,0,-dir))
   return ray.intersectObject(target,false)[0]?.point.z
 }
 const hood=[5,15,18].includes(i)
 const center=[7].includes(i)?-.006:0
 const neck=h*(i===5?.818:.846)
 const size=h/1.758
 const low=neck-.514*size
 const depth=Math.min(...[.63,.684,.739].flatMap(u=>[-.074,.003,.074].map(x=>hit(x,h*u,-1)??0)))
 if(!(depth<=-.023&&depth>=-.245))throw Error('back '+i+' '+depth)
 const pack=V(center,neck-.286*size,depth-.084*size)
 const stripes=[]
 for(const side of [-1,1]){
   const inset=.132*size*side
   const x=center+inset,front=hit(x,neck-.103),back=hit(x,neck-.103,-1)
   // Estimate the shoulder crest just outside the neck and the hanging
   // hair. Rays through the narrower part of the strap can otherwise
   // catch the silhouette of the head, hoisting the bag towards the ears.
   const margin=center+.165*size*side
   const crest=Math.max(...pts.filter(p=>Math.abs(p.x-margin)<.009&&Math.abs(p.z)<.095&&p.y>h*.66).map(p=>p.y))
   if(!Number.isFinite(crest))throw Error('missing shoulder '+i)
   const ceiling=crest+.022*size
   const points=[]
   points.push(V(center+side*.097*size,neck-.152*size,pack.z))
   for(let j=0;j<=12;j++){
     const t=j/12,a=t*Math.PI
     const u=x+side*(.004*t-.008*Math.cos(a))
     const y0=neck-.118*size,z0=(back+front)*.5
     const o=V(u,y0,z0),v=V(0,Math.sin(a),-Math.cos(a))
     const offset=o.clone().addScaledVector(v,.322)
     const hits=[]
     for(const slide of [-.021,.0,.021]){
       ray.set(offset.clone().add(V(slide,0,0)),v.clone().negate())
       const pt=ray.intersectObject(target,false)[0]?.point
       if(pt)hits.push(pt.distanceTo(o))
     }
     const crown=Math.max(.047,ceiling-y0),reach=Math.max(.078,(front-back)*.57+.017)
     const limit=1/Math.hypot(v.y/crown,v.z/reach)
     const d=clamp(Math.max(...hits)+.009,.056,Math.min(.177,limit))
     points.push(o.addScaledVector(v,d))
   }
   for(let j=1;j<=11;j++){
     const t=j/11,y=neck-(.118+.171*t)*size
     const u=x+side*(.009+.034*t*t)
     const v=Math.max(...[-.021,0,.021].map(s=>hit(u+s,y)??-.001))
     points.push(V(u,y,clamp(v+.011,(.058-.004*t)*size,.213)))
   }
   // Bridge concavities with cloth instead of folding into a pocket.
   for(let j=0;j<7;j++){
     for(let k=2;k<points.length-1;k++){
       const p=points[k]
       const q=points[k-1].clone().lerp(points[k+1],.5)
       if(k<7)q.z=Math.min(q.z,p.z)
       if(k===7)q.y=Math.max(q.y,p.y)
       if(k>7)q.z=Math.max(q.z,p.z)
       p.lerp(q,.365)
     }
   }
   const last=points.at(-1)
   points.push(last.clone().add(V(.006*side,-.024,-.019)))
   points.push(V(center+side*.176*size,neck-.338*size,Math.min(.01,last.z*.221)))
   points.push(V(center+side*.174*size,neck-.391*size,depth+.016))
   points.push(V(center+side*.136*size,low+.045,pack.z))
   // Smooth the loaded run from the chest buckle to the lower back.
   for(let step=0;step<6;step++)for(let j=19;j<points.length-1;j++){
      const p=points[j],mid=points[j-1].clone().lerp(points[j+1],.5)
      if(j<24)mid.z=Math.max(p.z,mid.z)
      p.lerp(mid,.453)
   }
   if(points.some(p=>!Number.isFinite(p.length())))throw Error('missing harness '+i)
   stripes.push(points.flatMap(mm))
 }
 console.log(i,mm(pack).join('/'),...stripes.map(a=>Math.max(...a.filter((_,i)=>i%3===1))))
 records.push({mount:mm(pack),size:Math.round(size*1000),stripes,hood})
}
await writeFile('content/daypacks.json',JSON.stringify(records)+'\n')
