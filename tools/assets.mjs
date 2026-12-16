// Resize unmodified public poster sheets and PBR textures for WebGL. Originals
// remain available from the conference directly in the inspected poster view.
import sharp from 'sharp'
import { mkdir, readdir, access, copyFile } from 'node:fs/promises'
const exists=path=>access(path).then(()=>true,()=>false)
await mkdir('static/posters',{recursive:true})
await mkdir('static/materials',{recursive:true})
if(!await exists('static/materials/lighting.hdr')){
 await copyFile('tmp/materials/lighting.hdr','static/materials/lighting.hdr')
 for(const map of ['diff','nor_gl','rough'])await sharp('tmp/materials/concrete-'+map+'.jpg').resize(map==='diff'?1536:1024).webp({quality:86}).toFile('static/materials/concrete-'+map+'.webp')
}
for(const path of await readdir('tmp/posters')){
 if(!/^\d+\.png$/.test(path))continue
 const name='static/posters/'+path.slice(0,-4)
 if(await exists(name+'.webp'))continue
 try{
   const file=sharp('tmp/posters/'+path).flatten({background:'white'})
   await file.clone().resize(576,448,{fit:'inside',withoutEnlargement:true}).webp({quality:85}).toFile(name+'-sm.webp')
   await file.resize(3000,2400,{fit:'inside',withoutEnlargement:true}).webp({quality:92,smartSubsample:true}).toFile(name+'.webp')
 }catch(e){console.warn(path,e.message)}
}
