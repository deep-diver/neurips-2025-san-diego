// Four-season beds on Harbor Drive and at the breakwater. The alpha
// channel for each Poly Haven asset is supplied separately from the GLTF.
import {Document,NodeIO} from '@gltf-transform/core'
import {KHRTextureTransform} from '@gltf-transform/extensions'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import * as T from 'three'

const plants=[
 ['flower_gazania',4,2030],['periwinkle_plant',5,3590],
 ['shrub_sorrel_01',4,580],['flower_empodium',2,677],
 ['wild_rooibos_bush',1,2544],['crystalline_iceplant',0,1358]
]
const path='static/city'
mkdirSync(path,{recursive:true})
await opt.ready
const io=new NodeIO().registerExtensions([KHRTextureTransform])
const doc=new Document(),buffer=doc.createBuffer(),root=doc.createScene('gardens')
function attr(a,t){return doc.createAccessor('',buffer).setType(t).setArray(a)}
const mat=doc.createMaterial('Garden').setMetallicFactor(0).setRoughnessFactor(.829).setDoubleSided(true).setAlphaMode('MASK').setAlphaCutoff(.403)
const images=[]
for(const [id,[slug,item,limit]] of plants.entries()){
 const dir='tmp/coast/'+slug,alpha=dir+'/alpha.png'
 if(!existsSync(dir+'/model.gltf'))execFileSync(process.execPath,['tools/shore-scans.mjs',slug])
 const api=JSON.parse(readFileSync(dir+'.json'))
 const source=(api.Alpha??api.opacity)['1k'].png
 if(!existsSync(alpha))execFileSync('curl',['-fsSL','--max-time','300','-H','User-Agent: SD2025OfflineWalk/1.0',source.url,'-o',alpha])
 if(createHash('md5').update(readFileSync(alpha)).digest('hex')!==source.md5)throw Error('alpha integrity '+slug)
 const d=await io.read(dir+'/model.gltf')
 const mesh=d.getRoot().listMeshes()[item]
 const node=d.getRoot().listNodes().find(n=>n.getMesh()===mesh)
 const m=new T.Matrix4().fromArray(node.getWorldMatrix()),normalMatrix=new T.Matrix3().getNormalMatrix(m)
 const box=new T.Box3(),positions=[],normals=[],coords=[],faces=[]
 const ps=mesh.listPrimitives()
 const map=ps[0].getMaterial().getBaseColorTexture().getImage()
 const tile=682,sz=672,left=(id%3)*tile+5,top=Math.floor(id/3)*tile+5
 const a=await sharp(alpha).greyscale().resize(sz,sz).raw().toBuffer()
 let rgb=await sharp(map).resize(sz,sz).removeAlpha().raw().toBuffer()
 const pixels=Buffer.alloc(sz*sz*4)
 for(let j=0;j<sz*sz;j++){
   pixels.set([rgb[j*3],rgb[j*3+1],rgb[j*3+2],a[j]],j*4)
 }
 images.push({input:await sharp(pixels,{raw:{width:sz,height:sz,channels:4}}).png().toBuffer(),left,top})
 for(const p of ps){
   const start=positions.length/3
   const pos=p.getAttribute('POSITION'),ns=p.getAttribute('NORMAL'),uv=p.getAttribute('TEXCOORD_0')
   const tf=p.getMaterial().getBaseColorTextureInfo().getExtension('KHR_texture_transform')
   const [du,dv]=tf?.getScale()||[1,1],[ox,oy]=tf?.getOffset()||[0,0]
   for(let n=0;n<pos.getCount();n++){
     const pt=new T.Vector3().fromArray(pos.getElement(n,[])).applyMatrix4(m)
     const norm=new T.Vector3().fromArray(ns.getElement(n,[])).applyMatrix3(normalMatrix).normalize()
     const [u,v]=uv.getElement(n,[])
     positions.push(...pt.toArray());normals.push(...norm.toArray())
     // Stems wrap three times down a single unbroken strip of bark. Fit
     // this strip inside the plant's own cell before packing the atlas.
     const stem=slug==='periwinkle_plant'&&u<.079
     const s=stem?.008+.892*u:Math.max(.001,du*u+ox),t=stem?.729+v*.251:dv*v+oy
     coords.push((left+s*sz)/2048,(top+t*sz)/1366)
     box.expandByPoint(pt)
   }
   for(const ix of p.getIndices().getArray())faces.push(start+ix)
 }
 const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
 const width=Math.max(size.x,size.z)
 const xyz=new Float32Array(positions)
 for(let j=0;j<xyz.length;j+=3){
    xyz[j]=(xyz[j]-center.x)/width
    xyz[j+1]=(xyz[j+1]-box.min.y)/width
    xyz[j+2]=(xyz[j+2]-center.z)/width
 }
 const indices=Uint32Array.from(faces)
 const [tri]=opt.simplify(indices,xyz,3,limit*3,.019,['Prune'])
 const [remap,count]=opt.compactMesh(tri)
 const v=new Float32Array(count*3),ns=v.slice(),uv=new Float32Array(count*2),light=v.slice()
 for(let j=0;j<remap.length;j++){
   const t=remap[j]
   if(t>=count)continue
   const p=new T.Vector3().fromArray(xyz,j*3)
   p.toArray(v,t*3)
   const height=p.y*width/size.y
   const out=new T.Vector3(p.x,height-.19,p.z).normalize()
   const n=new T.Vector3().fromArray(normals,j*3)
   if(n.y<0)n.negate()
   n.lerp(out,.58).normalize().toArray(ns,t*3)
   uv[t*2]=coords[j*2];uv[t*2+1]=coords[j*2+1]
   light.fill(.49+.812*height,t*3,t*3+3)
 }
 const target=doc.createPrimitive().setMaterial(mat).setIndices(attr(new Uint16Array(tri),'SCALAR'))
 target.setAttribute('POSITION',attr(v,'VEC3')).setAttribute('NORMAL',attr(ns,'VEC3'))
 target.setAttribute('TEXCOORD_0',attr(uv,'VEC2')).setAttribute('COLOR_0',attr(light,'VEC3'))
 const name='herb'+id
 root.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(target)))
 console.log(name,slug,tri.length/3,'tri, height',(size.y/width).toFixed(3))
}
const atlas=await sharp({create:{width:2048,height:1366,channels:4,background:'#20242600'}}).composite(images).png({palette:true,colours:242,dither:.46}).toBuffer()
mat.setBaseColorTexture(doc.createTexture().setImage(atlas).setMimeType('image/png'))
await io.write(path+'/garden.glb',doc)
writeFileSync(path+'/flowers.json',JSON.stringify(plants.map(([slug])=>'https://polyhaven.com/a/'+slug),null,2)+'\n')
