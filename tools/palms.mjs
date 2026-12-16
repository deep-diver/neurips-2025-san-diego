// Offline CC0 materials from Poly Haven. Preserve source orientation.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,existsSync,readFileSync} from 'node:fs'
import sharp from 'sharp'
const folder='tmp/city/'
mkdirSync(folder,{recursive:true})
const fetchOnce=(url,path,md5)=>{
 if(!existsSync(path))execFileSync('curl',['-fsSL','--compressed','--max-time','140','-A','SD2025OfflineWalk/1.0',url,'-o',path])
 if(md5&&createHash('md5').update(readFileSync(path)).digest('hex')!==md5)throw Error('Hash mismatch on '+path)
}
for(const id of ['palm_tree_bark','palm_bark']){
 const info=folder+id+'.json'
 fetchOnce('https://api.polyhaven.com/files/'+id,info)
 const spec=JSON.parse(readFileSync(info))
 for(const key of ['Diffuse','nor_gl']){
   const q=spec[key]['1k'].jpg
   const name=id+'-'+key
   fetchOnce(q.url,folder+name+'.jpg',q.md5)
   const result=await sharp(folder+name+'.jpg').resize({width:768,height:1536,fit:'inside'}).webp({quality:86,effort:6}).toFile('static/materials/'+name+'.webp')
   console.log(name,result.width,result.height,result.size)
 }
}
