// Three additional displacements per moving vertex, in 1/13 mm units.
// Each pair of unused alpha bytes in the original face texture points
// at a triplet of texels. Zero means the point never articulates.
type Block={length:number;vertices:number;data:DataView}
export function readVisemes(bytes:ArrayBuffer){
 const blocks:Block[]=[]
 const view=new DataView(bytes)
 let p=0
 while(p<bytes.byteLength){
    const id=view.getUint16(p,true)
    const vertices=view.getUint16(p+2,true),length=view.getUint32(p+4,true)
    if(id!==blocks.length||!length||length>vertices)throw Error('Invalid speech block '+id)
    blocks.push({vertices,length,data:new DataView(bytes,p+8,length*11)})
    p+=8+length*11
 }
 return blocks
}
export function facePixels(block:Block,n:number){
 const start=Math.ceil(n/128)*128
 if(n!==block.vertices||block.length+start>65536)throw Error('The speech poses and facial mesh differ')
 const rows=Math.ceil((start+block.length)/128)
 // Extra rows for lid motion, the hairline, and the resting lid edge.
 const pixels=new Uint8Array((rows+3)*384*4)
 let last=-1
 for(let j=0;j<block.length;j++){
    const at=j*11,i=block.data.getUint16(at,true)
    if(i<=last||i>=n)throw Error('Invalid speech vertex')
    last=i
    const next=j+start
    pixels[12*i+7]=next&255
    pixels[12*i+11]=next>>8
    for(let k=0;k<3;k++)for(let a=0;a<3;a++){
       pixels[12*next+4*k+a]=128+block.data.getInt8(at+2+3*k+a)
    }
 }
 return {pixels,rows}
}
