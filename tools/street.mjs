// Repack CC0 scan channels at a consistent metres-per-texel density.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
await mkdir('tmp/road',{recursive:true})
for(const slug of ['clean_asphalt','asphalt_02']){
 for(const type of ['diff','nor_gl','rough']){
   const size=type==='rough'?'1k':'2k',id=slug+'_'+type+'_'+size+'.jpg'
   const url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/'+size+'/'+slug+'/'+id
   const path='tmp/road/'+id
   if(!existsSync(path))execFileSync('curl',['-fsSL','--max-time','75','-A','SD2025OfflineWalk/1.0',url,'-o',path])
   const rgb=sharp(path)
   console.log(id,(await rgb.stats()).channels.map(c=>Math.round(c.mean)+' ± '+Math.round(c.stdev)))
   await rgb.webp({quality:type==='diff'?91:83}).toFile('static/materials/'+slug+'-'+type+'.webp')
 }
}
