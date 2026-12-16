import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Folded arms have a fixed relationship to the chest. Add the individual
// finger geometry and cuff to this pose only, sharing its colour attributes
// and its vertex animation, with no additional draw calls.
export async function foldedArms(base:T.BufferGeometry){
 base=base.clone()
 const points=base.attributes.position
 const ramp=T.MathUtils.smoothstep
 for(let j=0;j<points.count;j++){
   const x=points.getX(j),y=points.getY(j),z=points.getZ(j)
   const m=ramp(-x,.039,.108)*(1-ramp(-x,.153,.205))*ramp(y,1.224,1.26)*(1-ramp(y,1.287,1.339))*ramp(z,.07,.112)
   points.setXYZ(j,x,y-.012*m,z-.037*m)
 }
 const normal=base.attributes.normal.clone()
 base.computeVertexNormals()
 // The facial seams and material boundaries carry authored normals.
 for(let i=0;i<points.count;i++)if(points.getY(i)>1.382){
    base.attributes.normal.setXYZ(i,normal.getX(i),normal.getY(i),normal.getZ(i))
 }
 const data=await (await fetch('./people/cuff.bin')).arrayBuffer()
 const d=new DataView(data),n=d.getUint32(0,true),count=d.getUint32(4,true)
 const hand=new T.BufferGeometry(),p=new Float32Array(n*3)
 const tint=new Uint8Array(n*4)
 for(let j=0;j<n;j++){
   const k=8+j*12
   for(let i=0;i<3;i++){
     p[j*3+i]=d.getInt16(k+2*i,true)*.0001
     tint[j*4+i]=d.getUint8(k+6+i)
   }
   tint[j*4+3]=178
 }
 hand.setAttribute('position',new T.BufferAttribute(p,3))
 hand.setAttribute('garment',new T.BufferAttribute(tint,4,true))
 hand.setIndex(new T.BufferAttribute(new Uint16Array(data,8+n*12,count),1))
 hand.computeVertexNormals()
 const parts=[hand]
 function add(g:T.BufferGeometry,color:number,r:number){
   const mask=new Uint8Array(g.attributes.position.count*4)
   for(let k=0;k<mask.length;k+=4){
    mask[k]=color>>16;mask[k+1]=(color>>8)&255;mask[k+2]=color&255;mask[k+3]=Math.round(r*255)
   }
   g.setAttribute('garment',new T.BufferAttribute(mask,4,true));parts.push(g)
 }
 // Watch band and brushed case resting on the other sleeve.
 const watch=new T.Matrix4().makeRotationY(.268).setPosition(.122,1.224,.134)
 const band=new T.CylinderGeometry(1,1,.021,28,1,true).rotateZ(Math.PI*.5).scale(1,.041,.047)
 add(band.applyMatrix4(watch),0x312e30,.536)
 for(const [r,z,h,color,roughness] of [[.02,.046,.007,0xb9b5b4,.275],[.0178,.049,.002,0x242732,.175]]){
   const dial=new T.CylinderGeometry(r,r,h,28).rotateX(Math.PI/2).translate(0,0,z).applyMatrix4(watch)
   add(dial,color,roughness)
 }
 for(const j of [.351,-1.05]){
   const needle=new T.BoxGeometry(.0012,j>0?.014:.011,.0008).translate(0,.005,.0503).rotateZ(j).applyMatrix4(watch)
   add(needle,0xece6d2,.321)
 }
 for(const g of parts){
   const uv=new Float32Array(g.attributes.position.count*2)
   for(let j=0;j<uv.length;j+=2)uv[j]=4
   g.setAttribute('uv',new T.BufferAttribute(uv,2))
 }
 return mergeGeometries([base,...parts])
}
