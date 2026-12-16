import {readFileSync} from 'node:fs'

const {posters,talks}=JSON.parse(readFileSync('static/data/program.json','utf8'))
const sites=JSON.parse(readFileSync('content/author-material.json','utf8'))
// Prefer the file on the oral entry. A few speakers attached their
// presentation only to the matching San Diego poster.
export const slides=talks.flatMap(t=>{
 const p=t.poster&&posters.find(p=>p.id===t.poster)
 const file=t.slides||p?.slides,source=p&&sites[p.id]?.slides
 // Public author links may point to a PDF viewer. Both paths require
 // the local PDF, manual page review and an approved SHA-256.
 if(!file&&!source)return []
 if(!file&&(!source.startsWith('https://')||!source.endsWith('.pdf')&&!/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/.test(source)))throw Error('Unexpected author URL '+t.id)
 if(file&&!/^\/media\/neurips-2025\/Slides\/[0-9A-Za-z_\-]+\.pdf$/.test(file))throw Error('Unexpected slide URL '+file)
 const url=file?'https://neurips.cc'+file:source
 const input=file?'tmp/presentations/'+t.id+'.pdf':'tmp/authors/'+p.id+'-slides.pdf'
 return [{id:t.id,title:t.title,url,input,conference:!!file,authors:t.authors}]
})
