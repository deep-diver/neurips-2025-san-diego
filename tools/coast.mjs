// Public CC0 PBR scans used by the pedestrian paths around the building.
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
import sharp from 'sharp'
await mkdir('tmp/coast',{recursive:true})
for(const a of ['concrete_pavement','leafy_grass','wood_floor_deck','gravel']){
 for(const map of ['diff','nor_gl']){
    const size=a==='wood_floor_deck'?'2k':'1k'
    const name=a+'_'+map+'_'+size+'.jpg',file='tmp/coast/'+name
    const url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/'+size+'/'+a+'/'+name
    if(!existsSync(file))execFileSync('curl',['-fsSL','--max-time','60','-H','User-Agent: SD2025OfflineWalk/1.0',url,'-o',file])
    const mat=sharp(file)
    console.log(name,(await mat.stats()).channels.map(c=>Math.round(c.mean)))
    await mat.webp({quality:map==='diff'?87:77}).toFile('static/materials/'+a+'-'+map+'.webp')
 }
}
