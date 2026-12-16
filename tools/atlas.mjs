// Build session atlases in the exact same order as the conference index.
// Posters without public artwork retain the title card behind the atlas.
import sharp from 'sharp'
import {copyFile,readFile,readdir,writeFile,rename,mkdir,rm} from 'node:fs/promises'
const catalog=JSON.parse(await readFile('static/data/program.json','utf8'))
const dir='static/previews',cache='tmp/preview'
await mkdir(dir,{recursive:true})
const ids=new Set((await readdir(cache).catch(()=>[])).filter(s=>s.endsWith('.webp')).map(x=>Number(x.split('.')[0])))
const known=new Set(await readdir(dir))
const extra=JSON.parse(await readFile('content/author-material.json','utf8'))
const installed=new Set(await readdir('static/posters'))
// A search thumbnail may be a logo, slide or single chart. Only accept a
// previous preview if it has not been withdrawn during the visual audit.
const withdrawn=new Set(JSON.parse(await readFile('tmp/inspect/redo.json','utf8').catch(()=>'[]')))
const high=new Set(await readdir('tmp/full').catch(()=>[]))
// One poster was supplied as a sideways portrait on a landscape sheet.
// Rotate the display texture only. The link to the submitted PNG is intact.
const oriented=new Map([[119100,90]])
async function install(p,suffix,input){
 const out='static/posters/'+p.id+suffix+'.webp'
 const turn=oriented.get(p.id)
 if(turn)await sharp(input).rotate(turn).webp({quality:suffix?90:95,smartSubsample:true}).toFile(out)
 else await copyFile(input,out)
}
const width=4096,height=2240,span=32
for(let s=1;s<=6;s++){
 const list=catalog.posters.filter(p=>p.session===s)
 const cells=[]
 for(let i=0;i<list.length;i++){
   const p=list[i]
   if(extra[p.id]?.poster&&installed.has(p.id+'.webp')&&installed.has(p.id+'-sm.webp')){
     if(p.image)throw Error('Author sheet already available in conference program '+p.id)
     p.cached=true
     delete p.preview
   }
   if(!p.cached&&ids.has(p.id)&&high.has(p.id+'.webp')){
    await install(p,'','tmp/full/'+p.id+'.webp')
    await install(p,'-sm',cache+'/'+p.id+'.webp')
    delete p.preview
    p.cached=true
   }
   const file=p.id+'.webp'
   if(!p.cached&&!ids.has(p.id)&&(withdrawn.has(p.id)||!p.preview||!known.has(file))){
    if(known.has(file))await rm(dir+'/'+file,{force:true})
    delete p.preview
    continue
   }
   const src=p.cached?'static/posters/'+p.id+'-sm.webp':(ids.has(p.id)?cache:dir)+'/'+file
   if(p.cached&&known.has(file))await rm(dir+'/'+file,{force:true})
   let buf
   try{
     buf=await sharp(src).resize(128,70,{fit:'contain',background:{r:0,g:0,b:0,alpha:0}}).ensureAlpha().raw().toBuffer()
   }catch(e){throw new Error('Unreadable preview '+p.id,{cause:e})}
   cells.push({input:buf,raw:{width:128,height:70,channels:4},left:(i%span)*128,top:Math.floor(i/span)*70})
   if(!p.cached&&ids.has(p.id))await copyFile(src,dir+'/'+file)
   if(!p.cached)p.preview=true
 }
 const atlas=dir+'/session-'+s
 if(cells.length){
  await sharp({create:{width,height,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(cells).webp({quality:88}).toFile(atlas+'.partial.webp')
  await rename(atlas+'.partial.webp',atlas+'.webp')
 }
 catalog.sessions[s].atlas=cells.length
 console.log('session',s,cells.length,'of',list.length,'detailed',list.filter(p=>p.cached).length)
}
await writeFile('static/data/program.partial.json',JSON.stringify(catalog))
await rename('static/data/program.partial.json','static/data/program.json')
