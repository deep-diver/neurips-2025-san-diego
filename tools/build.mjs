// Leave the running local viewer available while a new bundle is built.
// All work occurs under tmp on the same volume. A failed build leaves the
// previous exhibition intact.
import {build} from 'vite'
import {cp,readFile,copyFile,rename,mkdir,mkdtemp,rm} from 'node:fs/promises'
import {constants,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
await mkdir('tmp',{recursive:true})
const tmp=await mkdtemp('tmp/new-viewer-')
const out=path.join(tmp,'web')
let cleanup=true
try {
 await build({build:{outDir:out,copyPublicDir:false,emptyOutDir:true}})
 await cp('static',out,{recursive:true,mode:constants.COPYFILE_FICLONE,filter:s=>path.basename(s)!=='.DS_Store'})
 const html=await readFile(path.join(out,'index.html'),'utf8')
 const refs=html=>Array.from(html.matchAll(/(?:src|href)="\.\/(assets\/[a-zA-Z0-9_.-]+)"/g),m=>m[1])
 const program=JSON.parse(await readFile(path.join(out,'data/program.json'),'utf8'))
 if(!html.includes('<script type="module"')||!refs(html).length||!refs(html).every(f=>existsSync(path.join(out,f)))||program.posters.length!==5630)throw Error('Incomplete exhibition')
 if(existsSync('dist/index.html')){
    // Let a tab finish fetching resources for an index it read immediately
    // before the exchange. Do not accumulate unrelated old chunks.
    const old=await readFile('dist/index.html','utf8')
    for(const f of refs(old))if(!existsSync(path.join(out,f))&&existsSync(path.join('dist',f)))await copyFile(path.join('dist',f),path.join(out,f))
 }
 if(!existsSync('dist'))await rename(out,'dist')
 else{
    let exchanged=false
    if(['linux','darwin'].includes(process.platform)){
       try{
          execFileSync(process.platform==='darwin'?'/usr/bin/python3':'python3',['tools/swap.py',out,'dist'])
          exchanged=true
       }catch(e){
          if(e.code!=='ENOENT'&&process.platform==='darwin')throw e
       }
    }
    if(!exchanged){
       const backup=path.join(tmp,'prior')
       await rename('dist',backup)
       try{await rename(out,'dist')}catch(e){
          cleanup=false
          await rename(backup,'dist')
          throw e
       }
    }
 }
 console.log('Installed local viewer at dist/')
}finally{
 if(cleanup)await rm(tmp,{recursive:true,force:true})
}
