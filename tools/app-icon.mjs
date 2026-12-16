import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
import {symbolAt} from './identity.mjs'
// Artwork remains two-colour on a plain light tile. The glyph is exactly
// the symbol used by the NeurIPS program and the conference web header.
const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs><linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#f6f5fa"/></linearGradient></defs>
<rect x="95" y="105" width="834" height="834" rx="193" fill="#14172f" opacity=".15"/>
<rect x="97" y="97" width="830" height="830" rx="187" fill="url(#tile)" stroke="#ffffff" stroke-width="3"/>
${symbolAt(512,512,688)}
</svg>`)
await mkdir('tmp/AppIcon.iconset',{recursive:true})
for(const size of [16,32,128,256,512]){
 for(const scale of [1,2])await sharp(svg).resize(size*scale).png().toFile('tmp/AppIcon.iconset/icon_'+size+'x'+size+(scale===2?'@2x':'')+'.png')
}
