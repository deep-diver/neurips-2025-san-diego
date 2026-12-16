import * as T from 'three'

// Each alternate surface shares its complete vertex layout (including
// UV seams, joints and material identifiers) with the high resolution mesh.
const indices=new Map<string,Uint16Array>()
let job:Promise<void>|undefined
export function prepareDetail(){
 return job??=fetch('./marina/distance.bin').then(r=>r.arrayBuffer()).then(bytes=>{
   const d=new DataView(bytes),decoder=new TextDecoder()
   let start=0
   while(start<bytes.byteLength){
     const name=decoder.decode(new Uint8Array(bytes,start,28)).split('\0')[0]
     const n=d.getUint32(start+28,true)
     start+=32
     indices.set(name,new Uint16Array(bytes,start,n))
     start+=2*n
   }
   if(start!==bytes.byteLength||indices.size!==29)throw Error('Invalid distance meshes')
 })
}
const elements=new Map<string,T.BufferAttribute>()
export function outline(name:string){
 const indicesForMesh=indices.get(name)
 if(!indicesForMesh)throw Error('Missing detail for '+name)
 if(!elements.has(name))elements.set(name,new T.BufferAttribute(indicesForMesh,1))
 return elements.get(name)!
}

// The shadow pass uses the exact same joint matrices and vertex buffers.
// At the 16.6 mm texel size of the close sun map, a second index buffer
// with millimetre silhouette tolerance avoids shading hidden details.
export function shadowOutline(mesh:T.Mesh,coarse:T.BufferAttribute|null){
 const geo=mesh.geometry
 const original=geo.index
 if(!original||!coarse||coarse.count>=original.count)return
 mesh.onBeforeShadow=()=>{geo.index=coarse}
 mesh.onAfterShadow=()=>{geo.index=original}
}
// The floor is strongly roughened. Draw the moving silhouette without
// the pores, teeth or strands that would be lost in the reflection.
export function mirrorOutline(mesh:T.Mesh,coarse:T.BufferAttribute){
 const geo=mesh.geometry,original=geo.index!
 if(original.count<=coarse.count)return
 mesh.onBeforeRender=(_renderer,_scene,camera)=>{geo.index=camera.userData.roughFloor?coarse:original}
 mesh.onAfterRender=()=>{geo.index=original}
}
export function distant(name:string,geometry:T.BufferGeometry){
 const a=new T.BufferGeometry()
 for(const [key,attr] of Object.entries(geometry.attributes))a.setAttribute(key,attr)
 a.setIndex(outline(name))
 return a
}
