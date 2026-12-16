// Posters linked by the authors from the NeurIPS 2025 entry on their
// publications page. Rasterize the locally saved single-page PDF. Keep
// the whole sheet, including author attribution, aspect ratio and QR codes.
import sharp from 'sharp'
import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
const extra=JSON.parse(await readFile('content/author-material.json','utf8'))
const {posters}=JSON.parse(await readFile('static/data/program.json','utf8'))
for(const [id,item] of Object.entries(extra)){
 if(!item.poster)continue
 const paper=posters.find(p=>p.id===Number(id))
 if(!paper||paper.image||!item.poster.endsWith('.pdf'))throw Error('Unexpected source '+id)
 const filename='tmp/authors/'+id+'.pdf'
 const pixels=execFileSync(process.env.PYTHON||'.venv/bin/python',['-c',`
import sys,pymupdf
doc=pymupdf.open(sys.argv[1])
assert len(doc)==1,'Expected a single sheet'
p=doc[0]
assert p.rect.width>p.rect.height>700
s=3000/p.rect.width
sys.stdout.buffer.write(p.get_pixmap(matrix=pymupdf.Matrix(s,s),alpha=False).tobytes('png'))
`,filename],{maxBuffer:48*1024*1024})
 const out=sharp(pixels)
 const stem='static/posters/'+id
 const {width,height}=await out.clone().webp({quality:94,smartSubsample:true}).toFile(stem+'.webp')
 await out.clone().resize(416,312,{fit:'inside'}).webp({quality:87,smartSubsample:true}).toFile(stem+'-sm.webp')
 console.log('Author sheet',id,'#'+paper.number,width,height)
}
