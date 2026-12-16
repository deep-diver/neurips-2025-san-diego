import fs from 'node:fs/promises'

const packages=['three','n8ao','postprocessing','lucide','@fontsource-variable/inter','@fontsource-variable/manrope']
const output=[]
for(const name of packages){
 const dir='node_modules/'+name+'/'
 const meta=JSON.parse(await fs.readFile(dir+'package.json','utf8'))
 const license=(await fs.readdir(dir)).find(s=>/^license(\.txt|\.md)?$/i.test(s))
 if(!license)throw Error('No license file for '+name)
 const notice=await fs.readFile(dir+license,'utf8')
 output.push(name+' '+meta.version+'\n'+('─'.repeat(52))+'\n'+notice.trim())
}
// This package ships the copyright notice in the header, and refers
// to the standard MIT text instead of distributing a LICENSE file.
const qr=JSON.parse(await fs.readFile('node_modules/qrcode-generator/package.json','utf8'))
if(qr.license!=='MIT')throw Error('Review QR generator license')
const mit=output[0].slice(output[0].indexOf('Permission is hereby granted'))
output.push(qr.name+' '+qr.version+'\n'+('─'.repeat(52))+'\nThe MIT License\n\nCopyright (c) 2009 Kazuhiko Arase\nCopyright (c) 2016 Kazuhiko Arase (type declarations)\n\n'+mit)
await fs.writeFile('static/notices.txt',output.join('\n\n\n')+'\n')
