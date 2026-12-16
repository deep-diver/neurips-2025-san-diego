// Offline glTF reader. Three loads the rig without image decoding. Images
// are packed separately so each character can render in one instanced draw.
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
export async function rig(name){
 const bin=await readFile('tmp/people/'+name+'.glb'),end=20+bin.readUInt32LE(12)
 const json=JSON.parse(bin.subarray(20,end).toString('utf8'))
 const material=structuredClone(json.materials)
 for(let i=0;i<json.materials.length;i++)json.materials[i]={name:'part'+i}
 const blobs=json.images.map(im=>{const view=json.bufferViews[im.bufferView],start=end+8+(view.byteOffset??0);return bin.subarray(start,start+view.byteLength)})
 const textures=json.textures;delete json.images;delete json.textures;delete json.extensionsRequired;delete json.extensionsUsed
 const str=Buffer.from(JSON.stringify(json))
 if(str.length>end-20)throw new Error('glTF header too long')
 bin.fill(32,20,end);str.copy(bin,20)
 const gl=await new GLTFLoader().parseAsync(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength),'')
 const mesh=[];gl.scene.traverse(o=>{if(o.isSkinnedMesh)mesh.push(o)})
 const skeleton=mesh[0].skeleton,bones=skeleton.bones
 const mixer=new T.AnimationMixer(gl.scene),clip=gl.animations[0]
 mixer.clipAction(clip).play()
 function pose(t,adjust){
   mixer.setTime(t)
   if(adjust)adjust(gl.scene)
   gl.scene.updateMatrixWorld(true)
   skeleton.update()
   return new Float32Array(skeleton.boneMatrices)
 }
 function world(b){return bones.find(o=>o.name==b).getWorldPosition(new T.Vector3())}
 return {json:{...json,textures},material,blobs,gl,mesh,skeleton,bones,mixer,clip,pose,world}
}
