import fs from 'node:fs'
import sharp from 'sharp'
const data=fs.readFileSync('tmp/city/sample.raw'),arr=new Float32Array(data.buffer,data.byteOffset,data.length/4)
const w=3125,h=2675
const p=Buffer.alloc(w*h*3)
for(let i=0;i<arr.length;i+=3){
 const y=arr[i],intensity=arr[i+1]/65535,d=arr[i+2],hill=arr[i-3-w*3]-y
 const u=Math.max(.72,Math.min(1.14,1+hill*.166))
 const c=d<.052?[54,85,118]:y<.9?[51,96,137]:y<4.29?[156,160,152]:y<9.65?[111,161,122]:y<13.85?[131,208,156]:y<17?[243,213,159]:y<22?[255,176,106]:y<30?[223,122,84]:[220,82,144]
 for(let j=0;j<3;j++)p[i+j]=Math.min(255,c[j]*u*(d<.05?1:.273+intensity*.928))
}
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'
for(let i=-8;i<16;i++)for(let j=-17;j<=5;j++){
 const x=750+i*125,z=2000+j*125
 svg+='<path d="M'+x+' '+z+'h125m-125 0v125" stroke="#1a212b" stroke-opacity=".371"/>'
 svg+='<text x="'+(x+2)+'" y="'+(z+14)+'" font-size="12" fill="white" stroke="#0d1a24" stroke-width="2" paint-order="stroke">'+(i*50)+' '+(j*50)+'</text>'
}
await sharp(p,{raw:{width:w,height:h,channels:3}}).composite([{input:Buffer.from(svg+'</svg>')}]).png().toFile('tmp/city/survey24.png')
