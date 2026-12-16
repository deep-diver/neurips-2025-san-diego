// Derive cross-links, not hosted copies of conference pages or presentations.
// To repeat: cache the linked lists as tmp/expo/related-I-J.html and extract
// the poster page of the NVIDIA agenda with pdftotext -f 2 -raw.
import {readFile,writeFile} from 'node:fs/promises'
const read=async path=>JSON.parse(await readFile(path,'utf8'))
const exhibitors=await read('content/exhibitors.json')
const {posters}=await read('static/data/program.json')
const titles=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
const extra={
  18:['related-18-1.html'],
  49:['nvraw.txt'],
  86:['related-86-0.html','related-86-1.html']
}
const fromSony=[119898,117215,116068,116874,121382,121489,121535,121870,121841,121740]
const all=new Set()
for(const company of exhibitors){
 const fileList=extra[company.i]
 if(fileList||company.i===56){
    const list=new Set()
    if(fileList)for(const file of fileList){
       const src=await readFile('tmp/expo/'+file,'utf8')
       const words=titles(src.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#[0-9]+;|&[a-z]+;/gi,''))
       for(const p of posters){
          const title=titles(p.title)
          if(title.length>20&&words.includes(title))list.add(p.id)
       }
    }
    else for(const id of fromSony)if(posters.some(p=>p.id===id))list.add(id)
    if(!list.size)throw Error('No matching posters for '+company.name)
    company.papers=Array.from(list)
    console.log(company.key,company.name,list.size)
 }
 if(company.papers)for(const id of company.papers)all.add(id)
}
console.log('Distinct posters',all.size)
if(process.argv.includes('--write'))await writeFile('content/exhibitors.json','[\n'+exhibitors.map(e=>' '+JSON.stringify(e)).join(',\n')+'\n]\n')
