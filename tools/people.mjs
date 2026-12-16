// Prepare a shared GPU skinning palette and three mesh detail levels per guest.
// All animation is in metres. The source CC0 rigs have a common bind pose for
// each actor, even across files. Per-frame matrices preserve the authored IK.
import {symbolAt} from './identity.mjs'
import {walkCapture} from './gait.mjs'
import {conversation,gesture} from './conversation.mjs'
import {seated,seatClips} from './sitting.mjs'
import {teeth} from './dentition.mjs'
import {contacts} from './footprints.mjs'
import { rig } from './rig.mjs'
import { MeshoptSimplifier as opt } from 'meshoptimizer'
import { writeFile,mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import * as T from 'three'
import {equipment} from './baggage.mjs'
await opt.ready
await mkdir('static/people',{recursive:true})
const badge=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="320"><rect width="256" height="320" fill="#fffcf4"/><rect width="256" height="6" y="91" fill="#68448B"/>${symbolAt(46,47,68)}<text x="91" y="45" font-family="Arial" font-size="36" fill="#323539" font-weight="bold">NeurIPS</text><text x="93" y="73" font-family="Arial" font-size="16" fill="#68448B" font-weight="bold">2025 SAN DIEGO</text><text x="16" y="156" font-family="Arial" font-size="35" fill="#1a123c" font-weight="bold">Attendee</text><path fill="#888" d="M17 182h172v9H17zM17 201h117v8H17z"/><path fill="#1f1831" d="M16 230h46v46H16zM72 230h18v46H72zM99 230h4v46H99zM107 230h12v46h-12zM122 230h5v46h-5zM134 230h24v46h-24zM163 230h10v46h-10z"/><rect y="296" width="256" height="24" fill="#67d3d0"/></svg>`)
const mats={body:[0,0,1024,1024],hair:[1024,0,512,512],suit:[1536,0,512,512],eyes:[1024,512,256,256],brow:[1024,768,256,256],lashes:[1280,512,256,256],base:[1280,768,256,256],shoes:[1536,512,256,256],tag:[1792,512,205,256],top:[1536,0,512,512],trousers:[1536,768,256,256]}
Object.assign(mats,{weave:[1920,768,128,256],ribbon:[1792,895,128,129],blank:[1792,768,128,128]})
function rect(type){const [x,y,w,h]=mats[type]||mats.blank;return [(x+1)/2048,(y+1)/1024,(w-2)/2048,(h-2)/1024]}
async function textile(seed,w=256,h=512,cotton=false){
 const out=Buffer.alloc(w*h)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   const yarn=Math.cos(i*1.53+.27*(j%5))*Math.sin(j*1.65)
   const stria=Math.cos(i*.23+j*.05+Math.sin(j*.23))*Math.sin(j*.076)
   const soft=Math.sin(j*.88+Math.sin(i*.031)+Math.cos(j*.095))
   const wrinkles=cotton?4*Math.sin(i*.07+j*.04+2*stria):0
   out[w*j+i]=Math.min(255,Math.floor((cotton?237:223)+8*yarn+6*stria+4*soft+(seed/4294967296-.5)*17+wrinkles))
 }
 return sharp(out,{raw:{width:w,height:h,channels:1}}).png().toBuffer()
}
const nylon=await textile(1337)
const cotton=await textile(3221,1024,1024,true),denim=await textile(45192,512,512)
const logoTape=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="1552">
<rect width="256" height="1552" fill="#f6f4ef"/>
<path d="M9,0 V1552 M121,0 V1552 M137,0 V1552 M247,0 V1552" stroke="#d1cdca" stroke-width="5"/>
<g fill="#282039" font-family="Arial" font-weight="bold">${[0,1,2,3,4,5,6].map(i=>
  '<g transform="translate(0,'+(i*221)+')">'+symbolAt(64,29,51)+symbolAt(192,192,51)+
  '<text transform="translate(49,61) rotate(90)" font-size="39">NeurIPS</text><text transform="translate(207,159) rotate(-90)" font-size="39">NeurIPS</text></g>'
 ).join('')}</g></svg>`)
function empty(){return {pos:[],norm:[],uv:[],color:[],joint:[],weight:[],idx:[]}}
function add(o,geo,ratio,atlas,color,part,rigidskin=-1){
 const {position:p,normal:n,uv,skinIndex:j,skinWeight:w}=geo.attributes
 let indices=geo.index?Uint32Array.from(geo.index.array):Uint32Array.from({length:p.count},(_,i)=>i)
 if(ratio<.999)indices=opt.simplify(indices,p.array,3,Math.max(18,Math.floor(indices.length/3*ratio)*3),.06,['Prune'])[0]
 const [remap,count]=opt.compactMesh(indices),base=o.pos.length/3
 const src=new Uint32Array(count)
 remap.forEach((to,from)=>{if(to<count)src[to]=from})
 const r=rect(atlas)
 for(const i of src){
  o.pos.push(p.getX(i),p.getY(i),p.getZ(i))
  o.norm.push(...[n.getX(i),n.getY(i),n.getZ(i)].map(c=>Math.round(c*127)))
  const u=uv?.getX(i)||0,v=uv?.getY(i)||0
  o.uv.push(Math.round((r[0]+r[2]*T.MathUtils.clamp(u,0,1))*65535),Math.round((r[1]+r[3]*T.MathUtils.clamp(atlas==='tag'?1-v:v,0,1))*65535))
  o.color.push(...color.map(c=>Math.round(255*c)),part)
  if(rigidskin>=0){o.joint.push(rigidskin,0,0,0);o.weight.push(255,0,0,0)}
  else {for(let z=0;z<4;z++){o.joint.push(j.getComponent(i,z));o.weight.push(Math.round(w.getComponent(i,z)*255))}}
 }
 for(const index of indices)o.idx.push(base+index)
}
function pack(o){
 if(o.pos.length/3>65535)throw new Error('mesh has too many vertices')
 return [new Uint32Array([o.pos.length/3,o.idx.length]),new Float32Array(o.pos),new Int8Array(o.norm),new Uint16Array(o.uv),new Uint8Array(o.color),new Uint8Array(o.joint),new Uint8Array(o.weight),new Uint16Array(o.idx)]
}
const strides=[],footprints=[],actions={}
for(const name of ['sam','maya','harper','jordan']){
 const r=await rig('sit-'+name),walk=await walkCapture(name,r)
 strides.push(walk.stride)
 footprints.push(contacts(walk))
 const poses=[]
 let frame=0
 const addClip=(key,bones,duration)=>{
  const n=bones.length/(224*4)
  if(!Number.isInteger(n)||!bones.every(Number.isFinite))throw new Error('Bad animation '+key)
  actions[key]=[frame,n,duration]
  poses.push(bones);frame+=n
 }
 for(const key of ['idle','walk','talk','discussion','lecture']){
  if(key==='walk')addClip(key,walk.frames,1)
  else addClip(key,await gesture(r,name,key),conversation[key][2])
 }
 for(const clip of seatClips)addClip(clip[0],seated(r,name,clip),clip[2])
 const matrices=Uint16Array.from(poses.flat(),T.DataUtils.toHalfFloat)
 const body=empty(),lod=empty(),close=empty(),pictures={},normal=[]
 const layers=[{left:1792,top:768,input:await sharp({create:{width:128,height:128,channels:4,background:"white"}}).png().toBuffer()}]
 for(const m of r.mesh){
  const id=Number(m.material.name.slice(4)),mat=r.material[id],key=m.name.toLowerCase()
  const p=mat.pbrMetallicRoughness||{}
  if(key.includes('teeth')){
    teeth(m.geometry,(g,section)=>{
      add(close,g,1,'blank',[1,1,1],section)
      add(body,g,.34,'blank',[1,1,1],section)
    })
    continue
  }
  if(key.includes('accessory'))continue
  let type=null,color=[1,1,1],part=0
  if(key.includes('anatomical')){type='body';part=2}
  else if(key.includes('hairline'))type='base'
  else if(key.includes('eyebrow'))type='brow'
  else if(key.includes('eyelash'))type='lashes'
  else if(key.includes('low-poly')){type='eyes';part=8}
  else if(key.includes('elegantsuit')){type='suit';part=3}
  else if(key.includes('short01')||key.includes('afro')||key.includes('ponytail')){type='hair';part=4}
  else if(key.includes('shoes')){type='shoes';part=5}
  else if(key.includes('casualsuit')&&key.endsWith('_1')){part=1}
  else if(key.includes('casualsuit'))color=[.195,.212,.23]
  else color=[.12,.13,.14]
  if(type&&p.baseColorTexture){
   const tex=r.json.textures[p.baseColorTexture.index]
   pictures[type]=r.blobs[tex.source]
  }else if(type){color=(p.baseColorFactor||[.03,.03,.03,1]).slice(0,3).map(c=>Math.sqrt(c));type=null}
  if(key.includes('casualsuit')){
   type=part===1?'top':'trousers'
   pictures[type]=type==='top'?cotton:denim
  }
  if(type&&mat.normalTexture){
   const [left,top,w,h]=mats[type]
   const idx=r.json.textures[mat.normalTexture.index].source
   normal.push({left,top,input:await sharp(r.blobs[idx]).resize(w,h,{fit:'fill'}).png().toBuffer()})
  }
  const ratio=type==='body'?.21:type==='base'?.12:type==='hair'?.48:part===5?.38:part===3?.7:1
  const far=type==='body'?.016:type==='base'?.02:type==='hair'?.1:part===5?.09:part===3?.18:.23
  const detail=type==='body'?.762:type==='base'?.32:1
  add(close,m.geometry,detail,type,color,part)
  add(body,m.geometry,ratio,type,color,part)
  if(!['brow','lashes','eyes'].includes(type))add(lod,m.geometry,far,type,color,part)
 }
 const mid=r.bones.findIndex(x=>x.name==='spine_03')
 const inv=new T.Matrix4().fromArray(r.pose(0),mid*16).invert()
 const neck=r.world('neck_01').y
 const gear=(g,col,part=0,atlas,far=true)=>{
  g.applyMatrix4(inv)
  if(far!=='distant'){add(body,g,1,atlas,col,part,mid);add(close,g,1,atlas,col,part,mid)}
  if(far)add(lod,g,1,atlas,col,part,mid)
 }
 equipment(name,neck,gear)
 pictures.weave=nylon
 pictures.ribbon=logoTape
 pictures.tag=badge
 for(const [type,bytes] of Object.entries(pictures)){
  const [left,top,w,h]=mats[type]
  layers.push({left,top,input:await sharp(bytes).resize(w,h,{fit:'fill'}).png().toBuffer()})
 }
 await sharp({create:{width:2048,height:1024,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(layers).webp({quality:91}).toFile('static/people/'+name+'.webp')
 await sharp({create:{width:2048,height:1024,channels:3,background:{r:128,g:128,b:255}}}).composite(normal).webp({quality:94}).toFile('static/people/'+name+'-normal.webp')
 const fine=[]
 const white=async (w,h)=>sharp({create:{width:w,height:h,channels:3,background:'white'}}).png().toBuffer()
 for(const key of [...Object.keys(pictures),'blank']){
  const [x,y,w,h]=mats[key]||[1792,768,256,256]
  const input=pictures[key]?await sharp(pictures[key]).resize(w*2,h*2,{fit:'fill'}).png().toBuffer():await white(w*2,h*2)
  fine.push({left:x*2,top:y*2,input})
 }
 await sharp({create:{width:4096,height:2048,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(fine).webp({quality:94}).toFile('static/people/'+name+'-fine.webp')
 const chunks=[]
 for(const arr of [matrices,...pack(body),...pack(lod),...pack(close)]){
  chunks.push(Buffer.from(arr.buffer))
  if(arr.byteLength%4)chunks.push(Buffer.alloc(4-arr.byteLength%4))
 }
 await writeFile('static/people/'+name+'.bin',Buffer.concat(chunks))
 console.log(name,body.idx.length/3,lod.idx.length/3,close.idx.length/3,close.pos.length/3,matrices.length)
}

await writeFile('src/world/strides.json',JSON.stringify(strides)+'\n')
await writeFile('src/world/feet.json',JSON.stringify(footprints)+'\n')
await writeFile('src/world/motion.json',JSON.stringify(actions)+'\n')

await import('./bake-service.mjs')
