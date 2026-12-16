// Nine CC0 leisure craft. Normalize to one metre along local +X with a
// fitted waterline at y=0, so each berth can scale to its mooring.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdir,writeFile} from 'node:fs/promises'
import {Document,NodeIO} from '@gltf-transform/core'
import {prune,weld} from '@gltf-transform/functions'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import sharp from 'sharp'
const craft=[
 ['luxury-motor-yacht',1,.113,.244,.369],
 ['sport-fishing-yacht',-1,.181,.293,.661],
 ['large-sailing-yacht',-1,.113,.293,1.112],
 ['blue-hull-sailing-yacht',1,.109,.296,1.052],
 ['catamaran-sailboat',1,.048,.484,.986],
 ['center-console-fishing-boat',1,.183,.323,.498],
 ['white-sailboat',1,.085,.294,1.238],
 ['sightseeing-tour-boat',-1,.126,.329,.226],
 ['red-sailboat',1,.086,.317,1.152]
]
const folder='static/marina'
await Promise.all([simplify.ready,mkdir('tmp/boats',{recursive:true}),mkdir(folder,{recursive:true})])
const io=new NodeIO(),doc=new Document()
const buffer=doc.createBuffer()
const root=doc.createScene('fleet')
const images=[]
const attr=(array,type)=>doc.createAccessor('',buffer).setType(type).setArray(array)
const geoMat=doc.createMaterial('sunlit hull').setRoughnessFactor(.556).setMetallicFactor(.071).setDoubleSided(true)
for(const [index,[key,side,submerged,beam,rise]] of craft.entries()){
 const file='tmp/boats/'+key+'.glb'
 if(!existsSync(file))execFileSync('curl',['-fsSL','--max-time','120','https://mint.gg/free-3d-models/download/'+key,'-o',file])
 const src=await io.read(file)
 await src.transform(weld())
 const mesh=src.getRoot().listMeshes()[0],p=mesh.listPrimitives()[0]
 const pos=p.getAttribute('POSITION'),count=pos.getCount(),min=pos.getMin([]),max=pos.getMax([])
 const scales=[beam/(max[0]-min[0]),rise/(max[1]-min[1]),1/(max[2]-min[2])]
 const left=(index%3)*682+4,top=Math.floor(index/3)*682+4
 const vertices=new Float32Array(count*3),normals=new Float32Array(count*3),uv=new Float32Array(count*2)
 for(let i=0;i<count;i++){
    const [x,y,z]=pos.getElement(i,[])
    const [nx,ny,nz]=p.getAttribute('NORMAL').getElement(i,[])
    const [u,v]=p.getAttribute('TEXCOORD_0').getElement(i,[])
    vertices.set([side*((z-min[2])*scales[2]-.5),(y-min[1])*scales[1]-submerged*rise,-side*((x-min[0])*scales[0]-.5*beam)],i*3)
    const a=side*nz/scales[2],b=ny/scales[1],c=-side*nx/scales[0],d=Math.hypot(a,b,c)||1
    normals.set([a/d,b/d,c/d],i*3);uv.set([(left+u*674)/2048,(top+v*674)/2048],i*2)
 }
 const indices=Uint32Array.from(p.getIndices().getArray())
 const [lod,error]=simplify.simplify(indices,vertices,3,index>5?11520:22704,.007,['Prune'])
 const result=doc.createPrimitive().setIndices(attr(new Uint16Array(lod),'SCALAR')).setMaterial(geoMat)
 result.setAttribute('POSITION',attr(vertices,'VEC3')).setAttribute('NORMAL',attr(normals,'VEC3')).setAttribute('TEXCOORD_0',attr(uv,'VEC2'))
 const target=doc.createMesh('boat'+index).addPrimitive(result)
 root.addChild(doc.createNode('vessel'+index).setMesh(target))
 const map=p.getMaterial().getBaseColorTexture()
 images.push({input:await sharp(map.getImage()).resize(674,674).png().toBuffer(),left,top})
 console.log(key,lod.length/3,error.toFixed(5))
}
const atlas=await sharp({create:{width:2048,height:2048,channels:3,background:'#b1b5bb'}}).composite(images).jpeg({quality:91}).toBuffer()
geoMat.setBaseColorTexture(doc.createTexture().setImage(atlas).setMimeType('image/jpeg'))
await doc.transform(prune({keepAttributes:true}))
await io.write(folder+'/fleet.glb',doc)
const list=craft.map(([slug])=>'https://mint.gg/free-3d-models/'+slug)
await writeFile(folder+'/sources.json',JSON.stringify(list,null,2)+'\n')
