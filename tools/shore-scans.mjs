// CC0 scans from Poly Haven. Keep the source GLTF and its exact included
// textures in the ignored workspace to allow reproducible LOD generation.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,existsSync,readFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {NodeIO,getBounds} from '@gltf-transform/core'
import {KHRTextureTransform} from '@gltf-transform/extensions'
const io=new NodeIO().registerExtensions([KHRTextureTransform])
const download=(src,path,md5)=>{
  mkdirSync(dirname(path),{recursive:true})
  if(!existsSync(path))execFileSync('curl',['-fsSL','--compressed','--max-time','150','-H','User-Agent: SD2025OfflineWalk/1.0',src,'-o',path])
  if(md5&&createHash('md5').update(readFileSync(path)).digest('hex')!==md5)throw Error(path+' checksum')
}
const scans=['coast_land_rocks_02','coast_rocks_05','island_tree_02','grass_medium_01','tree_small_02']
for(const slug of (process.argv.length>2?process.argv.slice(2):scans)){
 try{
  const dir='tmp/coast/'+slug
  download('https://api.polyhaven.com/files/'+slug,dir+'.json')
  const file=JSON.parse(readFileSync(dir+'.json')).gltf['1k'].gltf
  download(file.url,dir+'/model.gltf',file.md5)
  for(const [name,q] of Object.entries(file.include)){
    if(!/^[a-z0-9_.-]+$/.test(name)&&!/^textures\/[a-z0-9_.-]+$/.test(name))throw Error(name)
    download(q.url,dir+'/'+name,q.md5)
  }
  const doc=await io.read(dir+'/model.gltf')
  const r=doc.getRoot(),meshes=r.listMeshes()
  const box=getBounds(r.listScenes()[0])
  console.log(slug,'bounds',box.min.map(x=>x.toFixed(3)),box.max.map(x=>x.toFixed(3)),meshes.length,'meshes')
  for(const m of meshes.slice(0,3)){
    for(const p of m.listPrimitives())console.log(m.getName(),p.getMaterial().getName(),p.getAttribute('POSITION').getCount(),p.getMaterial().getAlphaMode())
  }
 }catch(e){console.log(slug,'failed',e.message.substring(0,221))}
}
