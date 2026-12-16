// Bake two index buffers sharing the same CC0 character vertices, normals
// and texture. Near the visitor the original silhouette and hands are kept.
import {NodeIO} from '@gltf-transform/core'
import {prune,textureCompress,weld} from '@gltf-transform/functions'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import sharp from 'sharp'
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises'

const sources=JSON.parse(await readFile('content/guests.json','utf8'))
const io=new NodeIO()
await simplify.ready
await mkdir('static/people',{recursive:true})
await mkdir('tmp/bake',{recursive:true})
const paths=[]
for(const [i,[name]] of sources.entries()){
 const doc=await io.read('tmp/people/'+name+'.glb')
 const root=doc.getRoot()
 for(const mat of root.listMaterials()){
   mat.setMetallicRoughnessTexture(null).setNormalTexture(null).setRoughnessFactor(.815).setMetallicFactor(.012)
 }
 await doc.transform(prune(),weld(),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[1024,1024],quality:89}))
 const mesh=root.listMeshes()[0]
 if(root.listMeshes().length!==1||mesh.listPrimitives().length!==1)throw Error(name+' has more than one surface')
 const source=mesh.listPrimitives()[0]
 const index=source.getIndices()
 const [lod,error]=simplify.simplify(Uint32Array.from(index.getArray()),source.getAttribute('POSITION').getArray(),3,8310,.024,['Prune'])
 const target=doc.createPrimitive()
 target.setIndices(doc.createAccessor('far',index.getBuffer()).setType('SCALAR').setArray(Uint16Array.from(lod)))
 for(const k of source.listSemantics())target.setAttribute(k,source.getAttribute(k))
 target.setMaterial(source.getMaterial())
 mesh.addPrimitive(target)
 const file='guest'+i+'.glb'
 await io.write('tmp/bake/'+file,doc)
 paths.push(file)
 console.log(name,index.getCount()/3,lod.length/3,error.toFixed(4))
}
for(const file of paths)await rename('tmp/bake/'+file,'static/people/'+file)
const rigged=(await readFile('tools/fetch-people.sh','utf8')).split('\n').filter(s=>s.startsWith('sit-')).map(s=>'https://www.innerscene.com/tools/library/3d-parts/'+s.split(' ')[1])
const attendees=sources.map(([name])=>'https://mint.gg/free-3d-models/'+name)
await writeFile('static/people/sources.json',JSON.stringify({rigged,attendees},null,2)+'\n')
