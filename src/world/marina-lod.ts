import * as T from 'three'
import {V,type Builder} from './build'
import {distant} from './detail'
import {assembleLandscape} from './landscape'

import {ViewSector} from '../view-sector'
type Bucket={x:number;z:number;r:number;indices:number[];start:number;end:number}
function vessels(mesh:T.InstancedMesh){
 const src=mesh.instanceMatrix.array.slice()
 const colors=mesh.instanceColor!.array.slice()
 const n=mesh.count
 const far=new T.InstancedMesh(distant(mesh.geometry.name,mesh.geometry),mesh.material,n)
 far.name=mesh.geometry.name+'-far'
 far.setColorAt(0,new T.Color(1,1,1))
 mesh.parent!.add(far)
 for(const m of [mesh,far]){
   m.frustumCulled=false
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.instanceColor!.setUsage(T.DynamicDrawUsage)
 }
 return (view?:ViewSector)=>{
   mesh.count=0;far.count=0
   const scale=view?.quality==='ultra'?6.28:view?.quality==='high'?4.67:3.21
   for(let i=0;i<n;i++){
     const j=i*16,x=src[j+12],z=src[j+14]
     const l=Math.hypot(src[j],src[j+2])
     if(view&&!view.includes(x,z,l*.69))continue
     const m=view&&(x-view.x)**2+(z-view.z)**2>l*l*scale*scale?far:mesh
     m.instanceMatrix.array.set(src.subarray(j,j+16),m.count*16)
     m.instanceColor!.array.set(colors.subarray(i*3,i*3+3),m.count*3)
     m.count++
   }
   for(const m of [mesh,far]){
     m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
   }
 }
}
function sectors(mesh:T.InstancedMesh){
 const g=mesh.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 const a=g.boundingBox!,center=a.getCenter(V()),half=a.getSize(V()).multiplyScalar(.5)
 const m=new T.Matrix4(),p=V(),groups=new Map<number,Bucket>()
 for(let j=0;j<mesh.count;j++){
   mesh.getMatrixAt(j,m)
   p.copy(center).applyMatrix4(m)
   const tx=Math.floor(p.x/16),tz=Math.floor(p.z/16),key=tx*4096+tz
   let tile=groups.get(key)
   if(!tile){tile={x:tx*16+8,z:tz*16+8,r:0,indices:[],start:0,end:0};groups.set(key,tile)}
   tile.indices.push(j)
   const extent=(n:number)=>Math.abs(m.elements[n])*half.x+Math.abs(m.elements[n+4])*half.y+Math.abs(m.elements[n+8])*half.z
   tile.r=Math.max(tile.r,Math.hypot(Math.abs(tile.x-p.x)+extent(0),Math.abs(tile.z-p.z)+extent(2)))
 }
 const chunks=Array.from(groups.values())
 if(chunks.length<2)return
 const dst=mesh.instanceMatrix,colors=mesh.instanceColor
 const matrices=new Float32Array(dst.array.length),tints=colors&&new Float32Array(colors.array.length)
 let n=0
 for(const g of chunks){
   g.start=n
   for(const j of g.indices){
    matrices.set(dst.array.subarray(16*j,16*j+16),n*16)
    if(colors&&tints)tints.set(colors.array.subarray(3*j,3*j+3),n*3)
    n++
   }
   g.end=n
   g.indices.length=0
 }
 mesh.frustumCulled=false
 dst.setUsage(T.DynamicDrawUsage);colors?.setUsage(T.DynamicDrawUsage)
 return (view?:ViewSector)=>{
   let i=0
   for(const {x,z,r,start,end} of chunks)if(!view||view.includes(x,z,r)){
     dst.array.set(matrices.subarray(start*16,end*16),i*16)
     if(colors&&tints)colors.array.set(tints.subarray(start*3,end*3),i*3)
     i+=end-start
   }
   mesh.count=i;dst.needsUpdate=true
   if(colors)colors.needsUpdate=true
 }
}

export function marinaLod(k:Builder){
 const view=new ViewSector()
 const write:((camera?:ViewSector)=>void)[]=[]
 const vesselMeshes:T.InstancedMesh[]=[]
 k.group.traverse(mesh=>{
   if(!(mesh instanceof T.InstancedMesh)||mesh.count<4)return
   if(mesh.parent!==k.group)return
   if(mesh.geometry.name.startsWith('boat')){vesselMeshes.push(mesh);return}
   const tris=mesh.count*(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3
   if(tris>8500){
    const fn=sectors(mesh)
    if(fn)write.push(fn)
   }
 })
 for(const mesh of vesselMeshes)write.push(vessels(mesh))
 assembleLandscape(k,write)
 // Each static shadow update needs the complete harbour, including
 // occluders behind the player. Restore the visible bins before drawing.
 return {
   shadow(){view.quality='';for(const fn of write)fn()},
   visible(cam:T.PerspectiveCamera,q:string){
     if(k.group.visible&&view.changed(cam,q))for(const fn of write)fn(view)
   }
 }
}
