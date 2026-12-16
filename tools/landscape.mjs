// Produce a small, offline package from the Poly Haven sources in tmp/coast.
// Keep measured trunks, branch skeletons, grass and stone, and reconstruct
// low-overdraw crowns on the 3D distribution of the original foliage.
import {NodeIO,Document} from '@gltf-transform/core'
import {KHRTextureTransform} from '@gltf-transform/extensions'
import {MeshoptSimplifier as sm} from 'meshoptimizer'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import * as T from 'three'
import {ConvexHull} from 'three/addons/math/ConvexHull.js'
const io=new NodeIO().registerExtensions([KHRTextureTransform])
await sm.ready
const doc=new Document(),buffer=doc.createBuffer(),root=doc.createScene('shore')
const attr=(a,t)=>doc.createAccessor('',buffer).setType(t).setArray(a)
let seed=7319
const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const assets=['coast_land_rocks_02','coast_rocks_05','tree_small_02','island_tree_02','grass_medium_01']
const sheet='tmp/coast/tree_small_02/textures/tree_small_02_leaves_diff_1k.jpg'
function embed(bytes,alpha=false){
 return doc.createTexture().setMimeType(alpha?'image/png':'image/jpeg').setImage(bytes)
}
async function cutout(file,w,stretch=1){
 const rgb=await sharp(file).resize(w).removeAlpha().raw().toBuffer({resolveWithObject:true})
 const px=rgb.data,n=rgb.info.width*rgb.info.height,c=Buffer.alloc(n*4)
 for(let i=0;i<n;i++){
  const r=px[3*i],g=px[3*i+1],b=px[3*i+2]
  let alpha=Math.max(0,Math.min(1,(Math.max(g,r)-11)/23))
  c[i*4]=Math.min(255,r*stretch);c[i*4+1]=Math.min(255,g*stretch);c[i*4+2]=Math.min(255,b*stretch)
  c[i*4+3]=Math.round(255*alpha)
 }
 return embed(await sharp(c,{raw:{width:rgb.info.width,height:rgb.info.height,channels:4}}).png({palette:true,colours:162}).toBuffer(),true)
}
const leaves=doc.createMaterial('canopy').setMetallicFactor(0).setRoughnessFactor(.882).setDoubleSided(true).setAlphaMode('MASK').setAlphaCutoff(.412).setBaseColorTexture(await cutout(sheet,768,1.615))
function add(name,indices,pos,norm,uv,m,color){
 const p=doc.createPrimitive().setMaterial(m)
 if(pos.length/3>=65535)throw Error(name+' too many verts')
 p.setIndices(attr(Uint16Array.from(indices),'SCALAR'))
 p.setAttribute('POSITION',attr(Float32Array.from(pos),'VEC3'))
 p.setAttribute('NORMAL',attr(Float32Array.from(norm),'VEC3'))
 p.setAttribute('TEXCOORD_0',attr(Float32Array.from(uv),'VEC2'))
 if(color)p.setAttribute('COLOR_0',attr(Float32Array.from(color),'VEC3'))
 root.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)))
 console.log(name,indices.length/3+' triangles')
}
function canopy(input,name,cell,center,height,depth){
 const ix=new Map()
 for(let i=0;i<input.length;i+=3){
   const x=input[i],y=input[i+1],z=input[i+2]
   const id=Math.floor(x/cell)*1e6+Math.floor(y/cell)*1000+Math.floor(z/cell)
   let p=ix.get(id)
   if(!p)ix.set(id,p=[0,0,0,0])
   p[0]+=x;p[1]+=y;p[2]+=z;p[3]++
 }
 const pos=[],norm=[],uv=[],indices=[],rgb=[]
 for(let [x,y,z,n] of ix.values()){
   if(n<16)continue
   x/=n;y/=n;z/=n
   const theta=rng()*Math.PI
   const outward=new T.Vector3(x-center[0],y-center[1]+.48,z-center[2]).normalize()
   const density=.568+.392*Math.min(1,(y-height*.38)/(height*.53))+.143*rng()
   const groups=depth?3:2
   for(let side=0;side<groups;side++){
     const base=pos.length/3
     const a=theta+side*Math.PI/groups
     const pitch=(rng()-.36)*1.667+(side===2?.36:0)
     const up=new T.Vector3(Math.sin(a)*Math.sin(pitch),Math.cos(pitch),Math.cos(a)*Math.sin(pitch))
     const r=new T.Vector3(Math.cos(a),0,-Math.sin(a))
     const anchor=new T.Vector3(x,y,z)
     const w=cell*(.79+.52*rng()),h=cell*(.85+.68*rng())
     const flip=rng()<.5
     // The bottom right of the atlas is opaque bark. Keep the two
     // groups on their own branch, including when a leaf is mirrored.
     const short=rng()<.45
     for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
       const p=anchor.clone().addScaledVector(up,(v-.47)*h*1.653).addScaledVector(r,(u-.5)*w)
       const normal=outward.clone().addScaledVector(up,(v-.5)*.63).addScaledVector(r,(u-.5)*.59)
       normal.y+=.53;normal.normalize()
       pos.push(...p.toArray());norm.push(...normal.toArray())
       const s=flip?1-u:u
       uv.push(short?.451+.348*s:.004+.393*s,v?.021:short?.573:.984)
       rgb.push(density*.98,density,density*.963)
     }
     indices.push(base,base+1,base+2,base,base+2,base+3)
   }
 }
 add(name,indices,pos,norm,uv,leaves,rgb)
}
function restore(primitive,indices,material,name){
 const original=primitive.getAttribute('POSITION').getArray()
 const normals=primitive.getAttribute('NORMAL').getArray()
 const coords=primitive.getAttribute('TEXCOORD_0').getArray()
 const transform=primitive.getMaterial().getBaseColorTextureInfo().getExtension('KHR_texture_transform')
 const scale=transform?.getScale()||[1,1],offset=transform?.getOffset()||[0,0]
 const [remap,count]=sm.compactMesh(indices)
 const pos=new Float32Array(count*3),norm=new Float32Array(count*3),uv=new Float32Array(count*2)
 for(let i=0;i<remap.length;i++){
   const j=remap[i]
   if(j>=count)continue
   for(let c=0;c<3;c++){
     pos[3*j+c]=original[3*i+c]
     norm[3*j+c]=normals[3*i+c]
   }
   uv[2*j]=coords[2*i]*scale[0]+offset[0]
   uv[2*j+1]=coords[2*i+1]*scale[1]+offset[1]
 }
 add(name,indices,pos,norm,uv,material)
}
for(let index=0;index<assets.length;index++){
 const asset=assets[index]
 const scene=await io.read('tmp/coast/'+asset+'/model.gltf')
 const main=scene.getRoot().listMeshes()
 if(index===4){
    const material=main[0].listPrimitives()[0].getMaterial()
    const map=await cutout(material.getBaseColorTexture().getImage(),512,1.12)
    const grass=doc.createMaterial('grass').setMetallicFactor(0).setRoughnessFactor(.93).setBaseColorTexture(map).setDoubleSided(true).setAlphaMode('MASK').setAlphaCutoff(.486)
    for(const [j,m] of [main[3],main[5],main[6]].entries()){
      const p=m.listPrimitives()[0]
      const high=Uint32Array.from(p.getIndices().getArray())
      const pos=p.getAttribute('POSITION').getArray()
      const [reduced]=sm.simplify(high,pos,3,Math.min(high.length,960),.01,['Prune'])
      restore(p,reduced,grass,'grass'+j+'_near')
    }
    continue
 }
 for(const p of main[0].listPrimitives()){
   const source=p.getMaterial()
   const wood=source.getName().includes('branch')
   const leaf=source.getName().includes('leaves')
   const rock=index<2
   const name=rock?'stone'+index:'tree'+(index-2)+(leaf?'leaves':wood?'limb':'trunk')
   const pos=p.getAttribute('POSITION').getArray()
   if(leaf){
     const m=p.getAttribute('POSITION').getMin([]),M=p.getAttribute('POSITION').getMax([])
     const center=m.map((a,i)=>(a+M[i])*.5)
     canopy(pos,name+'_near',.183,center,M[1],true)
     canopy(pos,name+'_far',.432,center,M[1],false)
     continue
   }
   const mat=doc.createMaterial(name).setMetallicFactor(0).setDoubleSided(wood).setRoughnessFactor(.929)
   mat.setBaseColorTexture(embed(await sharp(source.getBaseColorTexture().getImage()).resize(rock?1024:512).jpeg({quality:88}).toBuffer()))
   if(rock||!wood)mat.setNormalTexture(embed(await sharp(source.getNormalTexture().getImage()).resize(rock?1024:512).jpeg({quality:83}).toBuffer())).setNormalScale(rock?.76:.41)
   const src=Uint32Array.from(p.getIndices().getArray())
   const hi=rock?index===0?8712:3800:wood?2416:1836
   const [high]=sm.simplify(src,pos,3,hi*3,.071,['Prune'])
   const [low]=sm.simplify(high,pos,3,(rock?832:wood?197:172)*3,.287,['Prune'])
   if(name==='stone1'){
    // Preserve the measured silhouette without thousands of triangles
    // of UV seams. Find support points over a Fibonacci sphere.
    const ids=new Set()
    for(let i=0;i<104;i++){
      const a=2.399963*i,b=(i+.5)/52-1
      const scale=Math.sqrt(1-b*b),x=scale*Math.cos(a),z=scale*Math.sin(a)
      let index=-1,m=-Infinity
      for(const j of low){
        const dot=x*pos[j*3]+b*pos[j*3+1]+z*pos[j*3+2]
        if(dot>m){index=j;m=dot}
      }
      ids.add(index)
    }
    const points=Array.from(ids,j=>Object.assign(new T.Vector3().fromArray(pos,3*j),{i:j}))
    const faces=new ConvexHull().setFromPoints(points).faces
    const tiny=Uint32Array.from(faces.flatMap(f=>[f.edge,f.edge.next,f.edge.next.next].map(e=>e.head().point.i)))
    restore(p,Uint32Array.from(low),mat,'pebble_near')
    restore(p,tiny,mat,'pebble_far')
   }
   restore(p,high,mat,name+'_near')
   restore(p,low,mat,name+'_far')
 }
}
await mkdir('static/marina',{recursive:true})
await io.write('static/marina/landscape.glb',doc)
await writeFile('static/marina/landscape.json',JSON.stringify(assets.map(k=>'https://polyhaven.com/a/'+k),null,2)+'\n')
