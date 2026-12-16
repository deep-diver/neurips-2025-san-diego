// Review the first and last slide of every candidate against the oral
// title before adding it to the approved list in content/decks.json.
import sharp from 'sharp'
import {existsSync,readFileSync,mkdirSync,writeFileSync,renameSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {slides} from './slide-sources.mjs'
const selected=JSON.parse(readFileSync('content/decks.json','utf8'))
const manifest={}
const check=process.argv.includes('--check')
for(const {id,title,url,input,conference} of slides){
 if(!existsSync(input)){
    if(selected[id]&&!check)throw Error('Missing source '+input)
    continue
 }
 const hash=createHash('sha256').update(readFileSync(input)).digest('hex')
 const folder='tmp/presentations/pages/'+id
 if(!check&&!selected[id])continue
 if(!check&&hash!==selected[id])throw Error('Recheck changed file for '+id)
 const out='static/decks/'+id
 const cache='tmp/presentations/'+id+'.txt'
 if(!check&&existsSync(cache)){
    const [old,n]=readFileSync(cache,'utf8').trim().split(' ')
    if(old===hash&&Number(n)>0&&Array.from({length:+n},(_,i)=>existsSync(out+'/'+(i+1)+'.webp')).every(Boolean)){
       manifest[id]={pages:+n,url,conference}
       continue
    }
 }
 const meta=JSON.parse(execFileSync(process.env.PYTHON||'.venv/bin/python',
   ['tools/slide-pages.py',input,folder,...check?['--check']:[]],{encoding:'utf8'}).trim())
 if(check){
    console.log(JSON.stringify({id,title,hash,...meta}))
    continue
 }
 mkdirSync(out,{recursive:true})
 for(let j=1;j<=meta.length;j++){
    const page=out+'/'+j+'.webp'
    await sharp(folder+'/'+j+'.png').webp({quality:92,smartSubsample:true}).toFile(page+'.part')
    renameSync(page+'.part',page)
 }
 rmSync(folder,{recursive:true})
 writeFileSync(cache,hash+' '+meta.length+'\n')
 console.log(id,meta.length,'slides')
 manifest[id]={pages:meta.length,url,conference}
}
if(!check){
 if(Object.keys(manifest).length!==Object.keys(selected).length)throw Error('Incomplete slide manifest')
 writeFileSync('content/deck-pages.json',JSON.stringify(manifest,null,2)+'\n')
}
