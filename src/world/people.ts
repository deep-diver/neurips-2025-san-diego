import * as T from 'three'
import {relayLayer} from './production'
import {placeSettings} from './catering'
import {listeners,prepareAudience} from './audience'
import {eyeFringe} from './eye-fringe'
import {prepareDetail,distant,outline,shadowOutline,mirrorOutline} from './detail'
import {fitFace} from './faces'
import {alternate,includeSleeves,tierOf} from './guest-detail'
import {styleHair} from './groom'
import {foldedArms} from './cuffs'
import {glasses} from './glasses'
import {hikingGear,clipFrame} from './packs'
import {expressionAt,eyeLine,facialWeights,portraitShading,rigMouth} from './expression'
import {Attention} from './attention'
import {conversations,exchangeAt} from './discussion'
import {Footwork} from './footwork'
import {PedestrianFlow} from './walking'
import {bindFabric,clothing,tailor,watchClothing} from './attire'
import {arrangeStyles,mobileFeet,movingGuests,prepareWalking} from './walkers'
import {heightAt} from '../seafront'
import {Sightlines} from './sightlines'
import {ViewSector} from '../view-sector'
import {islandLife,islandPose} from './island-life'
import {landingDeck} from '../crossing'
import {dress,passTexture} from './passes'
import feet from './feet.json'
import motions from './motion.json'
import type {ReceptionLayout} from './pavilion'
import profiles from '../../content/guests.json'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {C, PI, V, painter, texture, type Actor, type Building} from './build'
import {random, clamp, distance, TAU, roomAt, type Point} from '../space'
import type {Room} from '../program'

const shirts=[0x263854,0x323033,0x36204c,0x19365f,0xadbdc8,0x9c3439,0x326e64,0x909aa0,0xf0e8db,0xc4ad90,0x5d3e77,0x7b913a,0xd57946,0x242932,0x3f576f,0x155da4,0x576053,0x29404a,0x584c49,0x442f47].map(C)
const poseRows=Math.max(...Object.values(motions).map(([start,count])=>start+count))
export type Guests=Awaited<ReturnType<typeof guests>>
const express=new T.Vector4()
type Resources={name:string;portrait:number;texture:T.Texture;normal:T.Texture;fine:()=>Promise<T.Texture>;palette:T.DataTexture;geos:T.BufferGeometry[]}
const glb=new GLTFLoader(),loader=new T.TextureLoader()
async function readPerson(name:string,portrait:number):Promise<Resources>{
 const path='./people/'+name
 const [tex,normal,bin,visibility]=await Promise.all([loader.loadAsync(path+'.webp'),loader.loadAsync(path+'-normal.webp').catch(()=>{
  const flat=new T.DataTexture(new Uint8Array([128,128,255,255]),1,1)
  flat.needsUpdate=true;return flat
 }),fetch(path+'.bin').then(r=>r.arrayBuffer()),fetch(path+'-light.bin').then(r=>r.arrayBuffer())])
 tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4
 normal.flipY=false;normal.anisotropy=4
 let full:Promise<T.Texture>|undefined
 const fine=()=>full??=loader.loadAsync(path+'-fine.webp').then(map=>{
   map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=8;return map
 }).catch(()=>tex)
 let offset=0
 const get=<A extends Uint8Array|Uint16Array|Uint32Array|Int8Array|Float32Array>(c:{new(b:ArrayBuffer,s:number,n:number):A},count:number)=>{
  const a=new c(bin,offset,count)
  offset+=(a.byteLength+3)&~3;return a
 }
 const pixels=get(Uint16Array,224*poseRows*4)
 const palette=new T.DataTexture(pixels,224,poseRows,T.RGBAFormat,T.HalfFloatType);palette.needsUpdate=true
 const geos:T.BufferGeometry[]=[]
 const ambient=new Uint8Array(visibility)
 let lightOffset=0
 for(let i=0;i<3;i++){
  const [n,count]=get(Uint32Array,2)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(get(Float32Array,n*3),3))
  g.setAttribute('normal',new T.BufferAttribute(get(Int8Array,n*3),3,true))
  g.setAttribute('uv',new T.BufferAttribute(get(Uint16Array,n*2),2,true))
  const pigment=get(Uint8Array,n*4)
  for(let j=0;j<n;j++){
     const shade=1-ambient[lightOffset++]/255
     if(shade===0)continue
     // Light penetrates the skin more strongly at red wavelengths.
     for(let k=0;k<3;k++)pigment[j*4+k]=Math.round(pigment[j*4+k]*(1-shade*(k===0?.347:.434)))
  }
  g.setAttribute('swatch',new T.BufferAttribute(pigment,4,true))
  g.setAttribute('boneId',new T.BufferAttribute(get(Uint8Array,n*4),4))
  g.setAttribute('weight4',new T.BufferAttribute(get(Uint8Array,n*4),4,true))
  g.setIndex(new T.BufferAttribute(get(Uint16Array,count),1))
  geos.push(g)
 }
 if(lightOffset!==ambient.length)throw Error('Stale portrait lighting '+name)
 await Promise.all([prepareDetail(),styleHair(geos[2],portrait)])
 geos.push(distant(name,geos[1]))
 for(const i of [0,2])facialWeights(geos[i],portrait)
 await Promise.all([0,2].map(i=>eyeFringe(geos[i],portrait,rigMouth(portrait),i===2)))
 return {name,portrait,texture:tex,normal,fine,palette,geos}
}
async function readExtra(i:number){
 const model=await glb.loadAsync('./people/guest'+i+'.glb')
 const parts:T.Mesh[]=[]
 model.scene.traverse(o=>{if((o as T.Mesh).isMesh)parts.push(o as T.Mesh)})
 const mesh=parts[0],geo=mesh.geometry
 geo.computeBoundingBox()
 const b=geo.boundingBox!,size=b.getSize(V()),center=b.getCenter(V())
 geo.translate(-center.x,-b.min.y,-center.z)
 const s=Number(profiles[i][1])/size.y
 geo.scale(s,s,s)
 const m=mesh.material as T.MeshStandardMaterial
 m.roughness=.78;m.metalness=.015
 const dressed=dress(geo,parts[1]?.geometry.index,i)
 await bindFabric(i,dressed.geo,dressed.reduced)
 await fitFace(dressed.geo,i,dressed.reduced)
 const standing=i===22?await foldedArms(dressed.geo):dressed.geo
 includeSleeves(dressed.geo,standing)
 return {...dressed,standing,texture:m.map!,height:Number(profiles[i][1])}
}
let skinPromise:Promise<[Resources[],Awaited<ReturnType<typeof readExtra>>[]]>|undefined
export function preparePeople(){
 void prepareWalking()
 void prepareAudience()
 return skinPromise??=Promise.all([Promise.all(['sam','maya','harper','jordan'].map(readPerson)),Promise.all(profiles.map((_,i)=>readExtra(i)))])
}
const shaderHeader=`
 attribute vec4 swatch, boneId, weight4, settings, outfit, reaction;
 uniform highp sampler2D palette,footwork;
 mat4 joint(int i,int y){
   int x=i*4;
   if(y<0){
      y=-y-1;
      return mat4(texelFetch(footwork,ivec2(x,y),0),texelFetch(footwork,ivec2(x+1,y),0),texelFetch(footwork,ivec2(x+2,y),0),texelFetch(footwork,ivec2(x+3,y),0));
   }
   return mat4(texelFetch(palette,ivec2(x,y),0),texelFetch(palette,ivec2(x+1,y),0),texelFetch(palette,ivec2(x+2,y),0),texelFetch(palette,ivec2(x+3,y),0));
 }
 mat4 deform(int t){
   vec4 w=weight4/max(dot(weight4,vec4(1.)),.0001);
   mat4 m=w.x*joint(int(boneId.x),t);
   if(w.y>.001)m+=w.y*joint(int(boneId.y),t);
   if(w.z>.001)m+=w.z*joint(int(boneId.z),t);
   if(w.w>.001)m+=w.w*joint(int(boneId.w),t);
   return m;
 }
 mat4 skin(){
  if(reaction.z>.5)return deform(-int(reaction.z));
  mat4 a=deform(int(settings.x));
  if(fract(settings.x)>.001)a=a*(1.-fract(settings.x))+deform(int(settings.y))*fract(settings.x);
  if(reaction.x>.005)a=(1.-reaction.x)*a+reaction.x*deform(0);
  return a;
 }
 mat3 glance(vec3 p){
  float angle=reaction.y*smoothstep(1.245,1.57,p.y);
  float c=cos(angle),s=sin(angle);
  return mat3(c,0.,-s, 0.,1.,0., s,0.,c);
 }
`
const colors=`
  int section=int(swatch.w*255.+.5);
  vec3 tint=pow(swatch.rgb, vec3(2.2));
  if(section==1)tint=outfit.rgb;
  if(section==2)tint*=vec3(1.,.97,.96)*settings.w;
  if(section==3)tint*=.679+1.816*outfit.rgb;
  if(section==4)tint*=.3+1.17*settings.w;
  if(section==11)tint*=.3+1.17*settings.w;
  if(section==5)tint*=.62+settings.w;
  if(section==6)tint*=.592+outfit.brg*2.432;
  if(section==8)tint*=1.27;
  tint*=mix(.56,1.,smoothstep(.01,1.02,transformed.y));
  tint*=outfit.w;
  vGuestColor=vec4(tint,float(section));`
export function instancedPerson(r:Resources,level:number,capacity:number,support=r.palette){
 const far=level===1||level===3
 const geo=r.geos[level].clone()
 const pose=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const outfit=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const reaction=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const expression=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const speech=new T.InstancedBufferAttribute(new Uint8Array(capacity*4),4,true).setUsage(T.DynamicDrawUsage)
 if(!far){
   geo.setAttribute('expression',expression)
   geo.setAttribute('speech',speech)
 }
 geo.setAttribute('settings',pose);geo.setAttribute('outfit',outfit);geo.setAttribute('reaction',reaction)
 const mat=new T.MeshStandardMaterial({map:r.texture,roughness:.8,alphaTest:.38,side:T.DoubleSide})
 if(!far){mat.normalMap=r.normal;mat.normalScale.set(.462,-.462)}
 mat.onBeforeCompile=shader=>{
  shader.uniforms.palette={value:r.palette}
  shader.uniforms.footwork={value:support}
  shader.vertexShader=shaderHeader+'varying vec4 vGuestColor;\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n mat4 rigPose=skin(); objectNormal=glance((rigPose*vec4(position,1.)).xyz)*mat3(rigPose)*objectNormal;')
    .replace('#include <begin_vertex>',`vec3 transformed=(rigPose*vec4(position,1.)).xyz;
      transformed=glance(transformed)*transformed;
      if(swatch.a>.021568&&swatch.a<.0294&&settings.z<.5)transformed=vec3(0.);
    `+colors)
  shader.fragmentShader='varying vec4 vGuestColor;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 tint=vGuestColor.rgb;
      if(abs(vGuestColor.a-3.)<.5){
        float shirt=smoothstep(.147,.559,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));
        tint=mix(tint,vec3(dot(tint,vec3(.264,.486,.25))),shirt*.899);
      }
      diffuseColor.rgb*=tint;
    `)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n if(vGuestColor.a>7.5)roughnessFactor=.183;')
  if(!far)portraitShading(shader,r.portrait)
 }
 mat.customProgramCacheKey=()=>far?'distant-person':'portrait-person'
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:r.texture,alphaTest:.4})
 depth.onBeforeCompile=shader=>{
  shader.uniforms.palette={value:r.palette}
  shader.uniforms.footwork={value:support}
  shader.vertexShader=shaderHeader+shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed=(skin()*vec4(position,1.)).xyz; transformed=glance(transformed)*transformed; if(swatch.a>.021568&&swatch.a<.0294&&settings.z<.5)transformed=vec3(0.);')
 }
 const mesh=new T.InstancedMesh(geo,mat,capacity)
 if(!far){
    const coarse=outline('shade-'+r.name+'-'+level)
    shadowOutline(mesh,coarse)
    mirrorOutline(mesh,coarse)
 }
 mesh.customDepthMaterial=depth;mesh.castShadow=!far;mesh.receiveShadow=true;mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.count=0
 return {mesh,pose,outfit,reaction,expression,speech}
}
const shadeMap=()=>texture(painter(96,96,(c)=>{
 const g=c.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#160f13eb');g.addColorStop(.42,'#160f1398');g.addColorStop(1,'#211b2500');c.fillStyle=g;c.fillRect(0,0,96,96)
}))
const matrix=new T.Matrix4(),rotation=new T.Quaternion(),scale=V(),where=V()
const vertical=V(0,1,0),forward=V(0,0,1),lean=new T.Quaternion()
function separateLookalikes(actors:Actor[]){
 const fixed:Actor[]=[],conversations:Actor[]=[]
 for(const a of actors){
   if(a.end||a.room)continue
   const waiting=a.action==='stand'
   const list=waiting?fixed:conversations
   const available=waiting?profiles.length:4
   const space=new Float32Array(available).fill(waiting?98:22)
   for(const q of list){
     const dx=a.x-q.x,dz=a.z-q.z
     const gap=dx*dx+dz*dz
     if(gap<space[q.skin])space[q.skin]=gap
   }
   const first=a.skin
   for(let i=1;i<available;i++){
     const k=(first+i*11)%available
     if(space[k]>space[a.skin])a.skin=k
   }
   list.push(a)
 }
}
const audience=[motions.seat,motions.relaxed,motions.listening,motions.considering,motions.looking,motions.seat,motions.listening]
const crossingClips=[motions.looking,motions.considering,motions.relaxed,motions.idle,motions.idle]
// The deck's local coordinates are shared with the benches. A passenger's
// balance point, feet, contact shadow and shadow caster move with the hull.
function passengers(b:Building,vessel:T.Group,rigs:Resources[]){
 const party=new T.Group()
 party.name='ferry-passengers'
 vessel.add(party)
 const spots=[
  [-2.492,landingDeck,.703,0,1,5,1],
  [-.581,landingDeck,.696,0,3,8,.992],
  [-1.542,landingDeck,-.69,PI,0,9,.984],
  [-6.379,1.456,1.307,-1.04,2,4,.951],
  [-6.561,1.46,-1.382,-1.989,0,12,.99],
 ] as const
 const people=spots.map(([x,y,z,yaw,index,swatch,size],i)=>{
   const rig=rigs[index],shirt=shirts[swatch]
   const batches=[0,2,3].map(lod=>{
     const o=instancedPerson(rig,lod,1)
     o.mesh.count=1
     // Fixed passenger locations in the vessel's local coordinate system.
     // A bounding sphere encloses the seated pose and all hand gestures,
     // even when the opposite end of the deck is out of view.
     o.mesh.boundingSphere=new T.Sphere(V(x,y+.924,z),1.38)
     o.mesh.frustumCulled=true
     o.mesh.setMatrixAt(0,matrix.compose(where.set(x,y+.007,z),rotation.setFromAxisAngle(vertical,yaw),scale.set(size,size,size)))
     o.outfit.setXYZW(0,shirt.r,shirt.g,shirt.b,i>2?.61:.961)
     party.add(o.mesh)
     return o
   })
   return {batches,rig,motion:crossingClips[i]}
 })
 const smudges=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:shadeMap(),transparent:true,depthWrite:false,opacity:.693}),spots.length)
 smudges.frustumCulled=false
 spots.forEach(([x,y,z],i)=>smudges.setMatrixAt(i,matrix.compose(where.set(x,y+.011,i<3?z*.756:z),rotation.identity(),scale.set(1.25,1,.842))))
 party.add(smudges)
 let fine=false
 b.onFrame.push((t,c)=>{
   const d=vessel.position.distanceToSquared(c.position)
   if(!(party.visible=d<242*242))return
   const near=d<21*21&&b.ultra
   if(near&&!fine){
     fine=true
     for(const p of people)void p.rig.fine().then(texture=>{p.batches[1].mesh.material.map=texture})
   }
   const level=d>64*64?2:near?1:0
   for(let i=0;i<people.length;i++){
     const {motion:[start,count,duration],batches}=people[i]
     const f=((t*(.893+.062*i)/duration+i*.7167)%1)*count
     for(let j=0;j<batches.length;j++)batches[j].mesh.visible=j===level
     const o=batches[level]
     o.pose.setXYZW(0,start+f,start+(Math.floor(f)+1)%count,0,.814+.051*i)
     if(level!==2){
       const seed=13.43+i*.834
       expressionAt(t,seed,false,express)
       o.expression.setXYZW(0,express.x,express.y,express.z,express.w)
       o.reaction.setW(0,eyeLine(t,seed))
       o.reaction.needsUpdate=o.expression.needsUpdate=true
     }
     o.pose.needsUpdate=true
   }
 })
}
function ferryQueue(b:Building,rigs:Resources[]){
 const island=b.scene.getObjectByName('Coronado')
 const moored=b.scene.getObjectByName('Coronado mooring')
 if(!island||!moored)return
 const list=islandLife(),view=new ViewSector()
 const bodies=rigs.map(r=>[1,3].map(level=>instancedPerson(r,level,list.length)))
 const group=new T.Group()
 group.name='Coronado visitors'
 island.add(group)
 const all=bodies.flat()
 for(const o of all)group.add(o.mesh)
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({
   map:shadeMap(),transparent:true,depthWrite:false,opacity:.634,polygonOffset:true,polygonOffsetFactor:-1
 }),list.length)
 shadow.frustumCulled=false
 group.add(shadow)
 const tint=[0x356195,0x8f5338,0xa6afbc,0x435f56,0xadb9c2,0x913e49,0x4c7993,0xb5b8ac,0xddd1ad,0xb13827,0x2f3945,0x7c923d,0xdc5e39,0x273853,0x727974,0x22356b,0xaf9172,0x465772,0x883130,0x67514b].map(C)
 b.onFrame.push((t,c)=>{
   if(!(group.visible=c.position.z< -419))return
   moored.updateMatrix()
   for(const o of all)o.mesh.count=0
   shadow.count=0
   view.changed(c,'')
   // Choose a rig by the apparent height on screen. Only the nearest
   // rail passengers need the medium mesh when zooming toward the pier.
   const fine=clamp(16.37/Math.tan(c.fov*PI/360),26,98)
   for(const p of list){
     const phase=islandPose(t,p)
     where.set(p.x,p.y,p.z)
     rotation.setFromAxisAngle(vertical,p.yaw)
     matrix.compose(where,rotation,scale.setScalar(p.size))
     if(p.aboard)matrix.premultiply(moored.matrix)
     const dist=where.setFromMatrixPosition(matrix).distanceToSquared(c.position)
     if(!view.includes(where.x,where.z,1.35))continue
     const o=bodies[p.family][dist<fine*fine?0:1]
     const i=o.mesh.count++
     o.mesh.setMatrixAt(i,matrix)
     const f=p.count*phase
     o.pose.setXYZW(i,p.start+f,p.start+(Math.floor(f)+1)%p.count,p.shade%4===1?1:0,.902+.045*(p.shade%3))
     const h=tint[p.shade]
     o.outfit.setXYZW(i,h.r,h.g,h.b,.934)
     if(dist<139**2){
       matrix.elements[13]+=.023
       matrix.scale(scale.set(.873,1,.733))
       shadow.setMatrixAt(shadow.count++,matrix)
     }
   }
   shadow.visible=shadow.count>0;shadow.instanceMatrix.needsUpdate=true
   for(const {mesh,pose,outfit} of all){
     mesh.visible=mesh.count>0
     if(mesh.visible)mesh.instanceMatrix.needsUpdate=pose.needsUpdate=outfit.needsUpdate=true
   }
 })
}
export async function guests(b:Building,reception?:ReceptionLayout){
 const [rigs,extras]=await preparePeople()
 const blockers=b.floor==='ground'?new Sightlines().collect(b):undefined
 if(b.vessel){passengers(b,b.vessel,rigs);ferryQueue(b,rigs)}
 const service=reception?await placeSettings():undefined
 const audienceSeats=await listeners(b,extras,shirts)
 const day=new PedestrianFlow(b.map,b.actors)
 separateLookalikes(day.people)
 const dinner=reception?new PedestrianFlow(reception.map,reception.guests):undefined
 b.crowd=day
 const maxActors=Math.max(b.actors.length,reception?.guests.length??0)
 const maxWalking=Math.max(day.walkers.length,dinner?.walkers.length??0)
 const cap=Math.max(96,Math.ceil(maxActors*.5))
 const styles=arrangeStyles(day)
 if(dinner){
    separateLookalikes(dinner.people)
    for(const [actor,id] of arrangeStyles(dinner))styles.set(actor,id)
 }
 const chatting=conversations(day.people,q=>b.map.free(q,.074))
 if(dinner&&reception)for(const [a,p] of conversations(dinner.people,q=>reception.map.free(q,.074)))chatting.set(a,p)
 const gesture=new T.Vector4(),articulation=new T.Vector3()
 const attention=new Attention((a,q)=>b.map.clear(a,q,.014,1.48))
 const walking=await prepareWalking()
 const bags=hikingGear(b.floor==='ground'?448:207),eyewear=glasses()
 const support=new Footwork()
 const moving=movingGuests(extras,walking,shaderHeader,Math.max(48,Math.ceil(maxWalking*.175)),support.texture)
 const mobile=moving.flat()
 const models=rigs.map(r=>[0,1,2,3].map(lod=>instancedPerson(r,lod,cap,support.texture)))
 // The relay uses a separate draw of the speaker so seated spectators and
 // people crossing near the stage cannot appear in the broadcast.
 const lectern=b.floor==='ground'?rigs.map(r=>[0,2].map(lod=>instancedPerson(r,lod,1))):undefined
 for(const batch of lectern?.flat()??[])batch.mesh.layers.enable(relayLayer)
 let fine=false
 const standing=extras.flatMap(({standing:figure,reduced,texture,height},id)=>[figure,reduced].flatMap((surface,i)=>{
  const geometry=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(surface.attributes))geometry.setAttribute(name,attribute)
  geometry.setIndex(surface.index)
  const remarks=new T.InstancedBufferAttribute(new Float32Array(Math.ceil(cap*.16)*4),4)
  geometry.setAttribute('remarks',remarks.setUsage(T.DynamicDrawUsage))
  if(i===0)geometry.setAttribute('eyeTarget',new T.InstancedBufferAttribute(new Float32Array(remarks.count*4),4).setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('vowels',new T.InstancedBufferAttribute(new Uint8Array(remarks.count*3),3,true).setUsage(T.DynamicDrawUsage))
  const m=new T.MeshStandardMaterial({map:texture,roughness:.82})
  m.onBeforeCompile=shader=>{
   shader.uniforms.t={value:0}
   shader.uniforms.badges={value:passTexture()}
   shader.uniforms.heightM={value:height}
   m.userData.time=shader.uniforms.t
   shader.vertexShader='attribute vec4 remarks; attribute vec3 vowels; uniform float t,heightM; varying float cloth;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>',`
    #include <beginnormal_vertex>
    float p=instanceMatrix[3].x*2.+instanceMatrix[3].z;
    float slow=t*(.793+.128*sin(p*5.708));
    float breath=sin(t*(1.51+.28*sin(p*3.542))+p);
    float u=position.y/heightM;
    float head=smoothstep(.796,.911,u);
    float change=smoothstep(-.63,.563,sin(.628*slow+p*.713));
    float turn=(remarks.w+.102*sin(slow*1.39+p)+.226*(change-.418)+.034*sin(2.267*slow+p*3.))*head;
    float nod=head*remarks.z+.065*head*(sin(slow*1.12+p)+smoothstep(.54,.843,cos(slow*.964+p*.925))*sin(slow*9.77));
    mat2 tiltHead=mat2(cos(nod),sin(nod),-sin(nod),cos(nod));
    mat2 turnHead=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    objectNormal.yz=tiltHead*objectNormal.yz;
    objectNormal.xz=turnHead*objectNormal.xz;
   `).replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 front=transformed.yz-vec2(heightM*.846,.037);
    transformed.yz=tiltHead*front+vec2(heightM*.846,.037);
    transformed.xz=turnHead*transformed.xz;
    float hip=smoothstep(.074,.591,u);
    float shift=.027*sin(.752*slow+p)+.009*cos(.977*slow+p*1.755);
    transformed.z+=.009*sin(slow*.861+3.*p)*hip+.004*breath*smoothstep(.542,.687,u);
    transformed.y+=.0031*breath*smoothstep(.549,.773,u);
    transformed.x+=shift*hip*(1.-.779*head);
    cloth=u;
   `)
   shader.fragmentShader='uniform sampler2D badges; varying float cloth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    if(vMapUv.x>3.5){
      diffuseColor.rgb=pow(vAttire.rgb,vec3(2.2));
    }else if(vMapUv.x>1.5){
      diffuseColor=texture2D(badges,vMapUv-vec2(2.,0.));
    }else{
      ${clothing}
    }
   `)
  }
  tailor(m,id,i===0,'standing')
  const mesh=new T.InstancedMesh(geometry,m,Math.ceil(cap*.16))
  if(i===0)shadowOutline(mesh,reduced.index)
  mesh.frustumCulled=false;mesh.castShadow=i===0;mesh.receiveShadow=true;mesh.count=0
  return [mesh,alternate(mesh)]
 }))
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.66,map:shadeMap(),polygonOffset:true,polygonOffsetFactor:-2}),maxActors*2+maxWalking*2)
 shadows.frustumCulled=false
 const grouped=[...models.flat(),...lectern?.flat()??[]],meshes=[...grouped.map(s=>s.mesh),...standing,...mobile.map(m=>m.mesh),...service?.meshes??[],shadows]
 const group=new T.Group()
 group.name='attendees'
 group.add(...meshes,bags.root,eyewear.root)
 b.root.add(group)
 const seating=(r:Room|undefined)=>r?new Set([r]):new Set<Room>()
 function update(t:number,c:T.PerspectiveCamera,street=false){
  if(b.ultra&&!fine){
   fine=true
   rigs.forEach((r,i)=>void r.fine().then(map=>{
     models[i][2].mesh.material.map=map
     if(lectern)lectern[i][1].mesh.material.map=map
   }))
  }
  const room=roomAt(b.floor,c.position)
  const inside=seating(room)
  const origin=c.position
  blockers?.update(origin)
  const shadowsVisible=b.sun?.visible&&b.sun.castShadow
  // Keep offscreen shadow casters. Reflection on a horizontal floor
  // preserves yaw, so both render passes can use the same horizontal cone.
  const tangent=Math.tan(c.fov*PI/360),tilt=Math.abs(c.rotation.x)
  // At 15 metres a person fills only about 130 vertical pixels. Reserve
  // dense meshes for details the visitor can see. Zoom moves all cutoffs
  // outwards, so a camera trained on a distant booth retains the faces.
  const projected=clamp(.62486*c.zoom/tangent,1,2.45)
  const halls=b.floor==='ground'&&origin.z<1.42&&!room
  const actorScale=projected*(halls?.648:1)
  const figureRange=((b.ultra?15.086:10.699)*actorScale)**2
  const chestRange=((b.ultra?22.845:14.36)*actorScale)**2
  const outerRange=((b.ultra?27.36:19.843)*actorScale)**2
  const nearRange=(8.17*actorScale)**2
  const closeSkin=((b.ultra?4.157:3.31)*clamp(.625*c.zoom/tangent,1,5.36))**2
  const farSkin=((b.ultra?22.181:17.206)*projected)**2
  const half=Math.atan2(c.aspect*tangent,Math.cos(tilt)-tangent*Math.sin(tilt))+.051
  const cosine=Math.cos(half),sine=Math.sin(half),vx=-Math.sin(c.rotation.y),vz=-Math.cos(c.rotation.y)
  const sun=b.sunVector,ratio=1.97/Math.max(.08,sun.y)
  const throwX=-ratio*sun.x,throwZ=-ratio*sun.z
  const inView=(x:number,z:number,r:number)=>Math.abs(x*vz-z*vx)*cosine-(x*vx+z*vz)*sine<r
  bags.begin();eyewear.begin();support.begin()
  for(const m of meshes)m.count=0
  const flow=b.crowd!
  flow.update(t,origin)
  const guide=b.explanation
  for(let j=guide?-1:0;j<flow.people.length;j++){
   const a=j<0?guide!.speaker:flow.people[j]
   const explaining=j<0
   if(a.room&&audienceSeats.has(a))continue
   if(room&&!a.room&&Math.abs(a.x-origin.x)>17)continue
   if(a.room&&!inside.has(a.room)&&distance(a,origin)>14)continue
   const w=a.end?flow.poses.get(a):undefined
   let x=w?.x??a.x,time=w?.phase??t
   const z=w?.z??a.z,yaw=w?.yaw??a.yaw
   if(guide&&!explaining&&guide.inFront(x,z))continue
   const dx=x-origin.x,dz=z-origin.z,dist2=dx*dx+dz*dz
   if(explaining)time=guide!.elapsed
   const speaker=!!a.room&&a.action==='talk'&&a.room===room
   if(a.size===0||!speaker&&dist2>60*60||dist2<.43*.43)continue
   // On the upper level, only share people near the exterior doors.
   if(street&&z<.05&&origin.y>4.1)continue
   if(!speaker&&dist2>9&&half<PI/2&&!inView(dx,dz,1.13)&&
       (!shadowsVisible||!inView(dx+throwX,dz+throwZ,1.984)&&!inView(dx+throwX*.5,dz+throwZ*.5,2.781)))continue
   if(!a.room&&blockers?.hidden(x,z))continue
   const isSeated=a.action==='seat',serving=a.action==='carry'||a.action==='serve'
   const size=isSeated?.96+((a.size??1)-.892)*.556:a.size||1,sel=a.style
   const color=shirts[sel%shirts.length],dim=a.room?(isSeated?(a.room==='A'?.553:.292):1.038):.91
   const y=a.room&&!isSeated?(a.elevation??(a.room==='A'?1.05:.76)):heightAt(b.floor,w??a)
   rotation.setFromAxisAngle(vertical,yaw)
   if(w)rotation.multiply(lean.setFromAxisAngle(forward,w.tilt))
   where.set(x,y,z)
   scale.set(serving?size:size*(.91+(.17*(a.seed%1))),size,size)
   matrix.compose(where,rotation,scale)
   const pair=chatting.get(a)
   if(pair)exchangeAt(t,a,pair,gesture,a.action==='stand'?articulation:undefined)
   else{gesture.set(0,-1,0,0);articulation.setScalar(0)}
   const variant=w?styles.get(a)??-1:-1
   let planted=w&&dist2<Math.min(29,17.42*projected)**2?
      support.write(w,variant>=0?4+variant:a.skin%4,variant>=0?walking[variant].palette:rigs[a.skin%4].palette,scale.x/size):0
   if(w&&variant>=0){
    const batch=moving[variant][tierOf(dist2,closeSkin,figureRange,farSkin)]
    const m=batch.mesh
    if(m.count>=m.instanceMatrix.count)continue
    const i=m.count++,frame=(time%1)*72
    m.setMatrixAt(i,matrix);m.setColorAt(i,color)
    batch.pose.setXYZW(i,1+frame,1+(Math.floor(frame)+1)%72,a.seed,0)
    batch.reaction.setXYZW(i,w.idle,w.look,planted,0)
    if(dist2<26**2){
      const style=walking[variant],torso=clipFrame(style.palette,frame,w.idle,w.look,planted?support.current:undefined)
      bags.wear(style.i,a,matrix,dist2,t,torso)
      eyewear.wear(style.i,a,extras[style.i].height,matrix,dist2,t,torso)
    }
   }else if(a.action==='stand'){
    const m=standing[(a.skin%profiles.length)*4+tierOf(dist2,closeSkin,figureRange,farSkin)]
    if(m.count>=m.instanceMatrix.count)continue
    const i=m.count++
    m.setMatrixAt(i,matrix)
    m.setColorAt(i,color)
    const target=m.geometry.getAttribute('eyeTarget'),id=a.skin%profiles.length
    if(target){
       if(dist2<9.36**2){
          const look=attention.update(t,a,id,extras[id].height,y,origin,gesture,pair?.other)
          target.setXYZW(i,look.x,look.y,look.z,look.w)
       }else target.setXYZW(i,0,0,0,0)
    }
    m.geometry.getAttribute('remarks').setXYZW(i,gesture.x,gesture.y,gesture.z,gesture.w)
    m.geometry.getAttribute('vowels').setXYZ(i,articulation.x,articulation.y,articulation.z)
    bags.wear(a.skin%profiles.length,a,matrix,dist2,t)
    eyewear.wear(a.skin%profiles.length,a,extras[a.skin%profiles.length].height,matrix,dist2,t,undefined,gesture)
   }else{
    const close=b.ultra&&(a.room&&!isSeated||dist2<(isSeated?(3.72*projected)**2:nearRange))
    const far=!speaker&&!close&&dist2>(isSeated?((b.ultra?12:8)*projected)**2:chestRange)
    const outer=far&&dist2>(isSeated?((b.ultra?21.5:17.85)*projected)**2:outerRange)
    const o=speaker&&lectern?lectern[a.skin%4][close?1:0]:models[a.skin%4][close?2:outer?3:far?1:0],m=o.mesh
    if(m.count>=cap)continue
    const i=m.count++
    m.setMatrixAt(i,matrix)
    const clip=a.action!=='talk'?a.action:a.room||explaining?'lecture':a.seed%1>.42?'discussion':'talk'
    const [start,n,duration]=isSeated?audience[Math.floor(a.seed*7)%audience.length]:motions[clip]
    const frame=((a.action==='walk'?time:time/duration*(.868+.197*(a.seed*.71%1))+a.seed)%1)*n
    const sample=far&&a.action!=='walk'?Math.floor(frame):frame
    if(a.action==='serve'||a.action==='carry')service?.place(a.skin%4,sel,a.action,sample,matrix,a.pan)
    const second=start+(Math.floor(frame)+1)%n
    if(explaining){
       guide!.address(rigs[a.skin].palette,start+sample,second,matrix,c)
       planted=support.pose(guide!.pose.data)
    }
    o.pose.setXYZW(i,start+sample,second,explaining?-3:speaker?(a.room==='A'?-1:-2):sel%3&&!isSeated&&!a.room?1:0,.7+(a.seed*.47%1)*.42)
    o.outfit.setXYZW(i,color.r,color.g,color.b,dim)
    const slide=pair?clamp(pair.angle*5.82,-2.468,2.468):0
    let line=far?0:eyeLine(t,a.seed,w?.look)+slide
    if(explaining)line=guide!.glance+.391*line
    o.reaction.setXYZW(i,w?.idle??0,w?.look??0,planted,line)
    if(!far){
      expressionAt(t,a.seed,a.action==='talk'||!!pair,express)
      if(pair){
        express.y=gesture.x;express.z=gesture.y
        express.w*=.914*T.MathUtils.smoothstep(gesture.x,.0,.176)
      }
      o.speech.setXYZW(i,0,0,0,0)
      if(explaining||a.room&&a.action==='talk'){
        const voice=explaining||b.voice?.room===a.room?b.voice:undefined
        if(!voice||voice.mouth>=0){
          express.y=voice?.mouth??0
          express.w=voice?.rounded??0
          if(voice)o.speech.setXYZW(i,voice.press,voice.bite,voice.tongue,voice.wide)
          express.z*=.57+.38*express.y
        }
      }
      o.expression.setXYZW(i,express.x,express.y,express.z,express.w)
    }
   }
   if(isSeated&&dist2>100)continue
   if(w)rotation.setFromAxisAngle(vertical,yaw)
   for(let layer=0;layer<2;layer++){
    const width=layer?.77:1.39,d=layer?.42:.93
    where.y=y+.014
    if(isSeated)where.z=z-Math.cos(yaw)*.21
    scale.set(width,1,d)
    shadows.setMatrixAt(shadows.count++,matrix.compose(where,rotation,scale))
   }
   if(w&&dist2<18**2){
    // The dark contact follows the supporting shoe. The lifted shoe loses
    // its contact patch between toe-off and the next heel strike.
    const clip=variant>=0?mobileFeet[variant]:feet[a.skin%4],f=(time%1)*clip.length
    const i=Math.floor(f),next=(i+1)%clip.length,u=f-i
    const offset=(k:number)=>(clip[i][k]*(1-u)+clip[next][k]*u)*.001
    for(const k of [0,3]){
     const supportPoint=planted?support.marks[k/3]:undefined
     const dx=supportPoint?supportPoint.x*size:(offset(k)*(1-w.idle)+w.idle*(k?-.123:.123))*size
     const dz=supportPoint?supportPoint.z*size:(offset(k+1)*(1-w.idle)+w.idle*.039)*size
     const pressure=supportPoint?.pressure??Math.max(0,1-offset(k+2)*13.4*(1-w.idle))
     if(pressure<.035)continue
     where.set(x+Math.cos(yaw)*dx+Math.sin(yaw)*dz,y+.013,z+Math.cos(yaw)*dz-Math.sin(yaw)*dx)
     rotation.setFromAxisAngle(vertical,yaw+(supportPoint?.angle??0))
     scale.set(.247*size*pressure,1,.433*size*pressure)
     shadows.setMatrixAt(shadows.count++,matrix.compose(where,rotation,scale))
    }
   }
  }
  bags.end();eyewear.end();support.end()
  for(const {pose,outfit,reaction,expression,speech,mesh} of grouped)if(mesh.count){
    pose.needsUpdate=outfit.needsUpdate=reaction.needsUpdate=true
    if(mesh.geometry.hasAttribute('expression'))expression.needsUpdate=speech.needsUpdate=true
  }
  for(const {pose,reaction,mesh} of mobile)if(mesh.count){pose.needsUpdate=true;reaction.needsUpdate=true}
  for(const m of standing)if(m.count){
    const target=m.geometry.getAttribute('eyeTarget')
    if(target instanceof T.InstancedBufferAttribute){
       target.clearUpdateRanges();target.addUpdateRange(0,m.count*4);target.needsUpdate=true
    }
    m.geometry.getAttribute('remarks').needsUpdate=true
    m.geometry.getAttribute('vowels').needsUpdate=true
    if(m.material.userData.time)m.material.userData.time.value=t
  }
  for(const m of meshes){
   m.visible=m.count>0
   if(m.count){
    m.instanceMatrix.clearUpdateRanges()
    m.instanceMatrix.addUpdateRange(0,m.count*16)
    m.instanceMatrix.needsUpdate=true
    if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
  }
 }
 b.onFrame.push(update)
 watchClothing(b)
 return {update,group,dinner}
}
export function walkway(b:Building,x:number,z:number,x1:number,z1:number,n:number,offset=0,radius?:number){
 const y=Math.atan2(x1-x,z1-z),length=Math.hypot(x1-x,z1-z)
 for(let i=0;i<n;i++){
  const shift=(b.rng()-.5)*offset,dx=Math.cos(y)*shift,dz=-Math.sin(y)*shift
  b.actor(x+dx,z+dz,y,'walk',{radius,end:{x:x1+dx,z:z1+dz},seed:(i+b.rng()*.23)*(2*length+2)/n})
 }
}
export function chatting(b:Building,x:number,z:number,rot=0,count=3,rad=.946){
 for(let i=0;i<count;i++){
  const angle=rot+i*TAU/count+(b.rng()-.5)*.32
  const a=x+Math.sin(angle)*rad,d=z+Math.cos(angle)*rad
  if(!b.map.free({x:a,z:d},.364))continue
  b.actor(a,d,angle+PI+(b.rng()-.5)*.48,i===0?'talk':(b.rng()>.65?'idle':'stand'))
 }
}
export function sailVisitors(b:Building){
 const r=random(741)
 // Leave the main route from the cityside entrance unobstructed.
 for(const [x,z,t,n] of [[-6.8,10,.3,3],[5.48,9,.9,3],[-12.6,-6,.2,4],[15.8,5.68,1.5,3],[17.1,-18,.08,5],[-9.5,-15,.6,3],[3.8,-12,.1,3],[8,-20,2,3],[-16.3,12,.18,4],[17.45,17,.7,2],[6,22,.42,3],[-19.6,21,.3,2],[-1,-25,2.2,3]])chatting(b,x,z,t,n)
 for(let i=0;i<17;i++){
  const x=((i%5)-2)*2.04+(r()-.5)*.65,z=-1.28+Math.floor(i/5)*1.53+(r()-.5)*.51
  b.actor(x,z,PI+(r()-.5)*.23,i%4===0?'idle':'stand',{skin:[0,14,10,2,3,9,4,16,2,21,1,25,0,11,7,22,1][i]})
 }
 for(const s of [-1,1]){
  walkway(b,10.58*s,-19.4,10.58*s,15,5,.079,.549)
  walkway(b,22.3*s,-22,22.3*s,21,7,.71,.986)
  walkway(b,31.4*s,-21,31.4*s,19,4,.595,.847)
 }
 walkway(b,-18.63,8.762,19,8.762,5,.496,.769)
 walkway(b,-16,-9.2,16,-9.2,6,.61,.883)
 walkway(b,-2.3,-35,-2.3,-6,4,.724)
 walkway(b,18,20.9,-18,20.9,6,.57)
 b.actor(-4.91,12.5,2.37,'stand',{skin:6})
 b.actor(-4.03,11.58,-.76,'talk',{skin:0,style:6})
 b.actor(2.84,6.82,-.32,'idle',{skin:1,style:9})
}
