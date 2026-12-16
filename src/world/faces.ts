import * as T from 'three'
import {facePixels,readVisemes} from './visemes'
import {skinDetail,useBrows} from './dermis'
import {beards} from './beard'
import {guestHair} from './groom'
import {guestLevels,loadGuestLevels} from './guest-detail'
import records from '../../content/faces.json'

const loader=new T.TextureLoader()
let source:ReturnType<typeof read>|undefined
async function read(){
 const [bytes,skin,strands,temples,hair,lids,beard,lines,detail,poses]=await Promise.all([
   fetch('./people/faces.bin').then(r=>r.arrayBuffer()),
   loader.loadAsync('./people/skin.webp'),loader.loadAsync('./people/brows.webp'),
   loader.loadAsync('./people/temples.webp'),guestHair(),
   fetch('./people/eyelids.bin').then(r=>r.arrayBuffer()),beards(),
   fetch('./people/hairline.bin').then(r=>r.arrayBuffer()),loadGuestLevels(),fetch('./people/visemes.bin').then(r=>r.arrayBuffer()).then(readVisemes),skinDetail()
 ])
 skin.colorSpace=temples.colorSpace=T.SRGBColorSpace
 skin.flipY=strands.flipY=temples.flipY=false
 skin.anisotropy=strands.anisotropy=temples.anisotropy=4
 useBrows(strands)
 return {bytes,skin,strands,temples,hair,lids,beard,lines,detail,poses}
}

type Face={start:number;source:Uint16Array;deltas:T.DataTexture;skin:T.Texture;strands:T.Texture;temples:T.Texture;seated:T.Matrix3}
export const faces:Face[]=[]

// Keep the seam exactly on the existing vertices even after a change of
// pose. Leave the original triangles and attributes intact in the far LOD.
// Negative U selects a face material. This frees up an attribute slot on
// machines where the animated hands use the last available vertex input.
export async function fitFace(geo:T.BufferGeometry,id:number,lod:T.BufferGeometry){
 const {bytes,skin,strands,temples,hair,lids,beard,lines,detail,poses}=await (source??=read())
 const locks=hair[id]
 const {crown,brow}=locks
 const trim=beard.get(id),root=trim?.count??0
 const spec=records[id]
 const {n,start,remove,draw}=spec
 const view=new DataView(bytes,start,n*32)
 const cut=new Uint16Array(bytes,start+32*n,remove)
 const extra=new Uint16Array(bytes,start+32*n+2*remove,draw)
 const v=geo.attributes
 const base=v.position.count,fringe=base+n+root
 const first=fringe+locks.count,arch=first+crown.count,count=arch+brow.count
 const index=geo.index!.array
 if(count>65535||cut[remove-1]*3>=index.length)throw Error('Stale facial mesh '+id)
 const triangles=new Uint16Array(index.length+draw-3*(remove+crown.cut.length)+locks.indices.length+crown.index.length+brow.indices.length+(trim?.index.length??0))
 let k=0,skip=0,patch=0
 for(let j=0;j<index.length;j+=3){
   if(j===cut[skip]*3){skip++;continue}
   if(j===crown.cut[patch]*3){patch++;continue}
   triangles[k++]=index[j];triangles[k++]=index[j+1];triangles[k++]=index[j+2]
 }
 if(skip!==remove||patch!==crown.cut.length)throw Error('Invalid cut '+id)
 for(const i of extra)triangles[k++]=base+i
 for(const i of crown.index)triangles[k++]=i<crown.base?i:first+i-crown.base
 for(const i of locks.indices)triangles[k++]=fringe+i
 for(const i of brow.indices)triangles[k++]=arch+i
 if(trim)for(const i of trim.index)triangles[k++]=base+n+i
 const pos=new Float32Array(count*3),normal=new Float32Array(count*3)
 const uv=new Float32Array(count*2),color=new Uint8Array(count*4)
 pos.set(v.position.array);normal.set(v.normal.array)
 uv.set(v.uv.array);color.set(v.garment.array)
 const {pixels,rows}=facePixels(poses[id],n+root)
 pixels.set(new Uint8Array(lids,id*3072,1536),rows*1536)
 pixels.set(new Uint8Array(lines,id*1536,1536),(rows+1)*1536)
 pixels.set(new Uint8Array(lids,id*3072+1536,1536),(rows+2)*1536)
 const refs=new Uint16Array(count-base)
 for(let j=0;j<n;j++){
   const at=j*32,d=base+j
   const src=refs[j]=view.getUint16(at+6,true)
   const edge=view.getUint8(at+19)===0
   for(let i=0;i<3;i++){
      pos[3*d+i]=edge?pos[3*src+i]:view.getInt16(at+2*i,true)/16000
      normal[3*d+i]=edge?normal[3*src+i]:view.getInt8(at+8+i)/127
      for(let l=0;l<3;l++)pixels[12*j+4*l+i]=view.getInt8(at+20+4*l+i)+128
   }
   pixels[12*j+3]=view.getUint8(at+23)
   uv[2*d]=-1-2*view.getUint8(at+11)-view.getUint16(at+12,true)/65535
   uv[2*d+1]=view.getUint16(at+14,true)/65535
   for(let i=0;i<4;i++)color[4*d+i]=view.getUint8(at+16+i)
 }
 // The same three displacement slots are available on the whiskers.
 // A follicle shares the cheek or jaw displacement of its root triangle.
 if(trim){
    const t=trim.points
    for(let j=0;j<root;j++){
       const at=j*20,r=n+j,d=base+r
       refs[r]=t.getUint16(at+12,true)
       for(let i=0;i<3;i++){
          pos[d*3+i]=t.getInt16(at+i*2,true)/16000
          normal[d*3+i]=t.getInt8(at+6+i)/127
          pixels[r*12+i]=128
          pixels[r*12+4+i]=128+t.getInt8(at+14+i)
          pixels[r*12+8+i]=128+t.getInt8(at+17+i)
       }
       pixels[r*12+3]=255
       uv[2*d]=-17-t.getUint8(at+9)/255
       uv[2*d+1]=t.getUint8(at+10)/255
       color[4*d]=t.getUint8(at+11)
       color[4*d+3]=255
    }
 }
 // The hair follows the same joints as the nearest original vertex.
 // A separate UV range keeps these strips out of the morph texture.
 refs.set(locks.anchors,n+root)
 for(let j=0;j<locks.count;j++){
   const offset=16*j,i=fringe+j,b=locks.bytes
   for(let a=0;a<3;a++){
     pos[3*i+a]=b.getInt16(offset+2*a,true)/16000
     normal[3*i+a]=b.getInt8(offset+6+a)/127
     color[4*i+a]=b.getUint8(offset+9+a)
   }
   color[4*i+3]=255
   uv[i*2]=-19-b.getUint16(offset+12,true)/65535
   uv[i*2+1]=b.getUint16(offset+14,true)/65535
 }
 // The new vertices are midpoints with a small curvature correction.
 // Average the material coordinates separately on each side of a seam.
 const t=crown.points,unit=new T.Vector3()
 for(let j=0;j<crown.count;j++){
   const d=first+j,a=t.getUint16(j*8,true),b=t.getUint16(j*8+2,true)
   refs[d-base]=a
   for(let q=0;q<3;q++){
     pos[d*3+q]=(pos[a*3+q]+pos[b*3+q])*.5+t.getInt8(j*8+4+q)/32000
     unit.setComponent(q,normal[a*3+q]+normal[b*3+q])
   }
   unit.normalize().toArray(normal,d*3)
   for(let q=0;q<2;q++)uv[d*2+q]=(uv[a*2+q]+uv[b*2+q])*.5
   for(let q=0;q<4;q++)color[d*4+q]=Math.round((color[a*4+q]+color[b*4+q])*.5)
 }
 // Individual eyebrow and hairline fibres store a common root binding
 // instead of atlas coordinates. The second UV selects the region.
 for(let j=0;j<brow.count;j++){
    const i=arch+j,b=brow.bytes,d=j*16
    refs[i-base]=b.getUint16(d+12,true)
    for(let q=0;q<3;q++){
       pos[3*i+q]=b.getInt16(d+2*q,true)/16000
       normal[3*i+q]=b.getInt8(d+6+q)/127
       color[4*i+q]=b.getUint8(d+9+q)
    }
    color[4*i+3]=255
    uv[2*i]=-21-b.getUint8(d+14)/255
    uv[2*i+1]=b.getUint8(d+15)
 }
 const deltas=new T.DataTexture(pixels,384,rows+3)
 deltas.needsUpdate=true
 faces[id]={start:base,source:refs,deltas,skin,strands,temples,seated:new T.Matrix3()}
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.BufferAttribute(normal,3))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2))
 geo.setAttribute('garment',new T.BufferAttribute(color,4,true))
 geo.setIndex(new T.BufferAttribute(triangles,1))
 guestLevels(geo,lod,base,detail[id])
}

export function walkingWeights(id:number,old:T.BufferAttribute){
 const {start,source}=faces[id]
 if(old.count>=start+source.length)return old
 if(start>old.count)throw Error('Detached head '+id)
 const array=new Uint8Array(4*(start+source.length))
 array.set(old.array)
 for(let j=0;j<source.length;j++){
    const offset=4*source[j]
    array.copyWithin((start+j)*4,offset,offset+4)
 }
 return new T.BufferAttribute(array,4,old.normalized)
}

// Find the best rigid fit between the rest and seated head. The orthogonal
// factor of the covariance drops the small distortions near the neck. A
// separate solve per face lets actors incline their heads by different amounts.
export function seatFace(id:number,geo:T.BufferGeometry,pos:Float32Array,normal:Float32Array){
 const {start,source,seated}=faces[id]
 const {position:p,normal:n,garment}=geo.attributes
 const samples=new Set(source.slice(0,records[id].n))
 const a=new T.Vector3(),b=new T.Vector3()
 const left=new T.Vector3(),right=new T.Vector3()
 for(const j of samples){
   left.add(a.fromBufferAttribute(p,j))
   right.add(b.fromArray(pos,j*3))
 }
 left.divideScalar(samples.size);right.divideScalar(samples.size)
 const m=seated.elements
 m.fill(0)
 for(const j of samples){
   a.fromBufferAttribute(p,j).sub(left)
   b.fromArray(pos,3*j).sub(right)
   for(let l=0;l<3;l++)for(let k=0;k<3;k++)m[k+l*3]+=a.getComponent(l)*b.getComponent(k)
 }
 seated.multiplyScalar(1/Math.hypot(...m))
 if(seated.determinant()<=0)throw Error('Invalid seated head '+id)
 const inverse=new T.Matrix3()
 for(let iter=0;iter<12;iter++){
   inverse.copy(seated).invert().transpose()
   for(let j=0;j<9;j++)m[j]=(m[j]+inverse.elements[j])*.5
 }
 for(let j=start;j<start+source.length;j++){
    if(!garment.getW(j)){
       const original=3*source[j-start]
       pos.copyWithin(3*j,original,original+3)
       normal.copyWithin(3*j,original,original+3)
    }else{
       a.fromBufferAttribute(p,j).sub(left).applyMatrix3(seated).add(right).toArray(pos,j*3)
       a.fromBufferAttribute(n,j).applyMatrix3(seated).toArray(normal,j*3)
    }
 }
}
