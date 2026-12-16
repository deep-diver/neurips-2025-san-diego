import {BufferAttribute,SphereGeometry,type BufferGeometry} from 'three'
import {decodeStrips} from './groom'

const tip=new SphereGeometry(1,24,12)
let request:Promise<ReturnType<typeof decodeStrips>>|undefined

// Preserve the body indices used by the simpler shadow silhouette. Only
// the Ultra mesh replaces the original flat lash and brow cards. Two heads
// exceed 65,534 vertices after adding the new strips, so promote their
// visible element buffers while retaining the original 16-bit contours.
export async function eyeFringe(g:BufferGeometry,id:number,mouth:{height:number;front:number;width:number},detail:boolean){
 const list=await (request??=fetch('./people/eye-fringe.bin').then(r=>r.arrayBuffer()).then(decodeStrips))
 const {bytes}=list[id]
 const indices=detail?list[id].indices:[]
 const fibres=detail?list[id].count:0
 const local=tip.attributes.position
 const count=fibres+local.count
 const n=g.attributes.position.count
 for(const [name,original] of Object.entries(g.attributes)){
   const attr=original as BufferAttribute
   const extended=new (attr.array.constructor as typeof Uint8Array)((n+count)*attr.itemSize)
   extended.set(attr.array)
   g.setAttribute(name,new BufferAttribute(extended,attr.itemSize,attr.normalized))
 }
 const {position,normal,swatch,uv,boneId,weight4,face}=g.attributes
 const isOld=(i:number)=>{
   if(!detail||swatch.getW(i)>.001)return false
   const x=uv.getX(i),y=uv.getY(i)
   return x>.5&&x<.625&&y>.75||x>.625&&x<.75&&y>.5&&y<.75
 }
 const source=g.index!.array
 const ArrayType=n+count>65534?Uint32Array:Uint16Array
 const visible=new ArrayType(source.length+indices.length+tip.index!.count)
 let k=0
 for(let i=0;i<source.length;i+=3){
   if(isOld(source[i]))continue
   visible[k++]=source[i];visible[k++]=source[i+1];visible[k++]=source[i+2]
 }
 for(let j=0;j<fibres;j++){
   const h=j*16,i=n+j,kind=bytes.getUint8(h+6)
   const x=bytes.getInt16(h,true)/64000
   position.setXYZ(i,x,1.5+bytes.getInt16(h+2,true)/64000,bytes.getInt16(h+4,true)/64000)
   normal.setXYZ(i,x*6.71,kind===13?-.182:.274,.908)
   swatch.setXYZW(i,bytes.getUint8(h+7)/255,0,0,kind/255)
   face.setXYZW(i,bytes.getInt8(h+8)/127,bytes.getInt8(h+9)/127,bytes.getInt8(h+10)/127,bytes.getInt8(h+11)/127)
   uv.setXY(i,bytes.getUint16(h+12,true)/65535,bytes.getUint16(h+14,true)/65535)
   boneId.setX(i,51);weight4.setX(i,1)
 }
 for(const j of indices)visible[k++]=n+j
 // The mobile tip sits behind the lower incisors at rest. Its base
 // stays under the palate while the front can rise and move forward.
 for(let j=0;j<local.count;j++){
   const i=n+fibres+j,x=local.getX(j),y=local.getY(j),z=local.getZ(j)
   position.setXYZ(i,x*mouth.width*.588*.001,(mouth.height-6.932+4.657*y-.77*z)*.001,(mouth.front-26.91+12.2*z)*.001)
   normal.setXYZ(i,x,y,z)
   swatch.setXYZW(i,1,1,1,15/255)
   uv.setXY(i,.5+.5*x,.5+.5*z)
   boneId.setX(i,51);weight4.setX(i,1)
 }
 for(const j of tip.index!.array)visible[k++]=n+fibres+j
 g.setIndex(new BufferAttribute(visible.subarray(0,k),1))
}
