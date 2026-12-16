import * as T from 'three'

// Keep the original vertex numbers. A shorter element list can then
// continue to use the same vertex buffer when drawing sun shadows.
type Strips={bytes:DataView,count:number,indices:Uint16Array}
export function decodeStrips(bytes:ArrayBuffer){
 const data=new DataView(bytes),list:Strips[]=[]
 for(let i=0;i<bytes.byteLength;){
   const count=data.getUint32(i,true),n=data.getUint32(i+4,true)
   const end=i+8+count*16
   list.push({bytes:new DataView(bytes,i+8,count*16),count,indices:new Uint16Array(bytes,end,n)})
   i=end+2*n
 }
 return list
}
let heads:Promise<Strips[]>|undefined
export async function styleHair(g:T.BufferGeometry,id:number){
 const strips=await (heads??=fetch('./people/groom.bin').then(r=>r.arrayBuffer()).then(decodeStrips))
 const {bytes,count,indices}=strips[id]
 const n=g.attributes.position.count
 if(n+count>65534)throw Error('Hair index overflow')
 for(const [name,original] of Object.entries(g.attributes)){
    const attr=original as T.BufferAttribute
    const extended=new (attr.array.constructor as typeof Uint8Array)((n+count)*attr.itemSize)
    extended.set(attr.array)
    g.setAttribute(name,new T.BufferAttribute(extended,attr.itemSize,attr.normalized))
 }
 const {position,normal,uv,swatch,boneId,weight4}=g.attributes
 for(let j=0;j<count;j++){
    const k=j*16,i=n+j
    position.setXYZ(i,bytes.getInt16(k,true)/16000,bytes.getInt16(k+2,true)/16000,bytes.getInt16(k+4,true)/16000)
    normal.setXYZ(i,bytes.getInt8(k+6)/127,bytes.getInt8(k+7)/127,bytes.getInt8(k+8)/127)
    swatch.setXYZW(i,bytes.getUint8(k+9)/255,bytes.getUint8(k+10)/255,bytes.getUint8(k+11)/255,11/255)
    uv.setXY(i,bytes.getUint16(k+12,true)/65535,bytes.getUint16(k+14,true)/65535)
    boneId.setX(i,51)
    weight4.setX(i,1)
 }
 const original=g.index!,order=new Uint16Array(original.count+indices.length)
 order.set(original.array)
 for(let i=0;i<indices.length;i++)order[original.count+i]=n+indices[i]
 g.setIndex(new T.BufferAttribute(order,1))
}

export function contours(buffer:ArrayBuffer){
 const data=new DataView(buffer),patches=[]
 for(let i=0;i<buffer.byteLength;){
    const base=data.getUint16(i,true),count=data.getUint16(i+2,true)
    const r=data.getUint32(i+4,true),n=data.getUint32(i+8,true)
    const points=new DataView(buffer,i+12,count*8)
    const cut=new Uint16Array(buffer,i+12+count*8,r)
    const index=new Uint16Array(buffer,i+12+count*8+2*r,n)
    patches.push({base,count,points,cut,index})
    i+=12+count*8+2*(r+n)
 }
 return patches
}
async function readGuests(){
 const [strips,sources,patches,brows]=await Promise.all([
    fetch('./people/fringe.bin').then(r=>r.arrayBuffer()).then(decodeStrips),
    fetch('./people/fringe-weights.bin').then(r=>r.arrayBuffer()),
    fetch('./people/crown.bin').then(r=>r.arrayBuffer()).then(contours),
    fetch('./people/eyebrows.bin').then(r=>r.arrayBuffer()).then(decodeStrips)
 ])
 let offset=0
 const list=strips.map((h,i)=>{
    const anchors=new Uint16Array(sources,offset,h.count)
    offset+=h.count*2
    return {...h,anchors,crown:patches[i],brow:brows[i]}
 })
 if(offset!==sources.byteLength||list.length!==28||patches.length!==28||brows.length!==28)throw Error('Invalid hair bindings')
 return list
}
let guests:ReturnType<typeof readGuests>|undefined
export function guestHair(){
 return guests??=readGuests()
}
