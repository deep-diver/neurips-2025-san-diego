import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {Passage} from '../crossing'
import type {Ride} from '../lift'
import type {PedestrianFlow} from './walking'
import type {Quality} from './lighting'
import type {PosterGuide} from '../poster-guide'
import type {VocalTrack} from '../voice'
import type { Room,Talk,Guide } from '../program'
import { WorldMap, type Floor, type LocationID, type Point } from '../space'
import { random } from '../space'
import profiles from '../../content/guests.json'

export type Paint = number|string|T.Color
export type Actor = Point & {yaw:number; skin:number; style:number; action:'idle'|'walk'|'talk'|'seat'|'stand'|'serve'|'carry'; size?:number;elevation?:number; seed:number;pan?:number; room?:Room; end?:Point; radius?:number}
export type Diner=Actor & {table:'terrace'|'pavilion'|'cafe'}
export type Marker=Point & {y:number; range:number; name:string; hint:string; type:'go'|'program'|'talk'|'ferry'|'lift'|'posters'|'map'|'exhibitor'|'expo'|'elevator';to?:LocationID;booth?:string;ride?:Ride}
export interface Theater {room:Room; screens:T.MeshBasicMaterial[];projections:T.Vector3[];caption?:(talk?:Talk,guide?:Guide,part?:number)=>void;aspect:number; screenCenter:T.Vector3; width:number; height:number; stageZ:number; spot:T.Object3D}
export type StageStyle='paint'|'metal'|'foil'|'dark'|'fabric'|'light'|'hot'|'matte'|'ink'|'leaves'|'steel'
export type Surface=StageStyle|T.Material
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const C=(c:Paint)=>new T.Color(c)
export const PI=Math.PI
export const WHITE=0xffffff
export const textureLoader=new T.TextureLoader()
let units=0
export function texture(canvas:HTMLCanvasElement,repeat?:number){
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 if(repeat){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(repeat,repeat)}
 return map
}
export function painter(w:number,h:number,fn:(c:CanvasRenderingContext2D,w:number,h:number)=>void){
 const el=document.createElement('canvas');el.width=w;el.height=h
 const c=el.getContext('2d')!
 fn(c,w,h)
 return el
}
export function picture(el:HTMLCanvasElement|T.Texture,glow=1){
 const map=el instanceof T.Texture?el:texture(el)
 return new T.MeshBasicMaterial({map,color:C(WHITE).multiplyScalar(glow),side:T.FrontSide})
}
export class Building {
 ultra=false
 printQuality:Quality='medium'
 readonly sunVector=V(-.72,.47,-.56).normalize()
 dusk=0
 night=0
 reception?:'welcome'|'farewell'
 map:WorldMap
 readonly diners:Diner[]=[]
 readonly markers:Marker[]=[]
 readonly actors:Actor[]=[]
 readonly theaters:Theater[]=[]
 voice?:VocalTrack
 explanation?:PosterGuide
 readonly parts:{group:T.Group;visible:(p:Point)=>boolean}[]=[]
 readonly floorMeshes:T.Mesh[]=[]
 readonly belowMirror:T.Object3D[]=[]
 readonly scene=new T.Scene()
 readonly rng= random(19112025)
 readonly mats:Record<StageStyle,T.Material>
 readonly root=new T.Group()
 readonly storage=new Map<string,T.Material>()
 readonly onFrame:((time:number,cam:T.PerspectiveCamera)=>void)[]=[]
 readonly beforeDraw:((renderer:T.WebGLRenderer,eye:T.PerspectiveCamera,quality:string)=>void)[]=[]
 crowd?: PedestrianFlow
 passage?:Passage
 vessel?:T.Group
 sun?: T.DirectionalLight
 constructor(public floor:Floor,map?:WorldMap){
  this.map=map??new WorldMap(floor)
  this.scene.add(this.root)
  const surface=(roughness:number,metalness:number,side:T.Side=T.FrontSide)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side})
  this.mats={
   paint:surface(.74,.025),metal:surface(.3,.5),foil:surface(.19,.79),steel:surface(.41,.28),
   light:new T.MeshBasicMaterial({vertexColors:true}),hot:new T.MeshBasicMaterial({vertexColors:true,color:C(WHITE).multiplyScalar(4.5)}),
   ink:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
   matte:new T.MeshLambertMaterial({vertexColors:true}),dark:surface(.69,.16),fabric:surface(.86,.01,T.DoubleSide),
   leaves:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  }
 }
 material<K extends T.Material>(id:string,make:()=>K):K{
  if(!this.storage.has(id)) this.storage.set(id,make())
  return this.storage.get(id)! as K
 }
 section(fn?:(pos:Point)=>boolean){
  const group=new T.Group()
  this.root.add(group)
  if(fn)this.parts.push({group,visible:fn})
  return new Builder(this,group)
 }
 actor(x:number,z:number,yaw:number,action:Actor['action']='stand',opts:Partial<Actor>={}){
  const r=this.rng
  const skin=Math.floor(r()*(action==='stand'?profiles.length:4))
  const actor={x,z,yaw,action,skin,style:Math.floor(r()*36),seed:r()*100,size:.94+r()*.105,...opts}
  this.actors.push(actor)
  return actor
 }
 update(time:number,cam:T.PerspectiveCamera){
  for(const v of this.parts)v.group.visible=v.visible(cam.position)
  for(const f of this.onFrame)f(time,cam)
 }
}
const UP=V(0,1,0)
export class Builder{
 private batches = new Map<T.Material,T.BufferGeometry[]>()
 private cast = new Map<T.Material,boolean>()
 private instances=new Map<string,{geo:T.BufferGeometry,mat:T.Material,placements:T.Matrix4[],colors:T.Color[]}>()
 constructor(public b:Building,public group:T.Group){}
 object<M extends T.Object3D>(o:M){this.group.add(o);return o}
 use(style:Surface){return typeof style==='string'?this.b.mats[style]:style}
 block(x:number,z:number,w:number,d:number,height=3){
  const p=V(x,0,z).applyEuler(this.group.rotation).add(this.group.position)
  if(Math.abs(this.group.rotation.y)%Math.PI>1){[w,d]=[d,w]}
  this.b.map.add(p.x,p.z,w,d,height)
 }
 // Repeated structural members are submitted by instancing, per material.
 piece(key:string,geom:()=>T.BufferGeometry,m:T.Matrix4,col:Paint,style:Surface){
  const mat=this.use(style)
  const id=key+'/'+mat.uuid
  if(!this.instances.has(id))this.instances.set(id,{geo:geom(),mat,placements:[],colors:[]})
  const batch=this.instances.get(id)!
  batch.placements.push(m);batch.colors.push(C(col))
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,col:Paint,style:Surface='paint',ry=0,rx=0,rz=0){
  this.piece('box',()=>new T.BoxGeometry(),new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).scale(V(w,h,d)).setPosition(x,y,z),col,style)
 }
 rounded(x:number,y:number,z:number,w:number,h:number,d:number,r:number,col:Paint,style:Surface='paint',ry=0,rx=0){
  this.piece([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,1,r),new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,0,'YXZ')).setPosition(x,y,z),col,style)
 }
 pole(x:number,y:number,z:number,r:number,h:number,col:Paint,style:Surface='paint',n=24,rt=r){
  this.piece('cyl'+n+'-'+(rt/r).toFixed(2),()=>new T.CylinderGeometry(rt/r,1,1,n),new T.Matrix4().makeScale(r,h,r).setPosition(x,y,z),col,style)
 }
 beam(a:T.Vector3,b:T.Vector3,r:number,col:Paint,style:Surface='metal',n=8){
  const delta=b.clone().sub(a)
  this.piece('bar'+n,()=>new T.CylinderGeometry(1,1,1,n),new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(UP,delta.clone().normalize()),V(r,delta.length(),r)),col,style)
 }
 girder(a:T.Vector3,b:T.Vector3,w:number,d:number,col:Paint,style:Surface='paint'){
  const delta=b.clone().sub(a)
  this.piece('box',()=>new T.BoxGeometry(),new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(UP,delta.clone().normalize()),V(w,delta.length(),d)),col,style)
 }
 ball(x:number,y:number,z:number,rx:number,ry:number,rz:number,col:Paint,style:Surface='paint',n=10){
  this.piece('ball'+n,()=>new T.SphereGeometry(1,n,Math.max(n/2,6)),new T.Matrix4().makeScale(rx,ry,rz).setPosition(x,y,z),col,style)
 }
 panel(x:number,y:number,z:number,w:number,h:number,mat:Surface,ry=0,rx=0,col:Paint=WHITE){
  this.piece('plane',()=>new T.PlaneGeometry(),new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,0,'YXZ')).scale(V(w,h,1)).setPosition(x,y,z),col,mat)
 }
 addGeometry(geo:T.BufferGeometry,col:Paint,style:Surface='paint',cast=true){
   const mat=this.use(style)
   if(!this.batches.has(mat)){this.batches.set(mat,[]);this.cast.set(mat,cast)}
   const g=geo.index?geo.toNonIndexed():geo
   if(mat.vertexColors&&!g.hasAttribute('color')){
    const data=new Float32Array(g.getAttribute('position').count*3),c=C(col)
    for(let i=0;i<data.length;i+=3)c.toArray(data,i)
    g.setAttribute('color',new T.BufferAttribute(data,3))
   }
   this.batches.get(mat)!.push(g)
 }
 patch(n:number,m:number,point:(a:number,b:number)=>T.Vector3,color:(a:number,b:number)=>T.Color,style:Surface='fabric',cast=true){
  const geo=new T.PlaneGeometry(1,1,n,m)
  const p=geo.getAttribute('position'),colors=new Float32Array(p.count*3)
  for(let j=0,i=0;j<=m;j++)for(let k=0;k<=n;k++,i++){
   const u=k/n,v=j/m,a=point(u,v)
   p.setXYZ(i,a.x,a.y,a.z);color(u,v).toArray(colors,i*3)
  }
  geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals()
  this.addGeometry(geo,WHITE,style,cast)
 }
 shade(x:number,z:number,w:number,d:number,opacity=.4,ry=0,shape:'round'|'rect'='round'){
  const mat=this.b.material('shade'+shape+opacity,()=>{
   const canvas=painter(128,128,(c)=>{
     if(shape==='round'){
      const g=c.createRadialGradient(64,64,0,64,64,64)
      g.addColorStop(0,'rgba(27,20,25,1)');g.addColorStop(.44,'rgba(20,16,22,.52)');g.addColorStop(1,'rgba(24,22,28,0)')
      c.fillStyle=g;c.fillRect(0,0,128,128)
     }else{
      c.fillStyle='#100d14'
      for(let i=0;i<16;i++){c.globalAlpha=i*.024;c.fillRect(i,i,128-i*2,128-i*2)}
     }
   })
   return new T.MeshBasicMaterial({map:texture(canvas),transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  })
  this.panel(x,.012,z,w,d,mat,ry,-PI/2)
 }
 finish(){
  const place=(mesh:T.Mesh,mat:T.Material,cast:boolean)=>{
   const transparent=mat.transparent
   mesh.castShadow=cast&&!transparent&&!(mat instanceof T.MeshBasicMaterial)
   mesh.receiveShadow=!transparent
   mesh.name='batch-'+(units++)
   this.group.add(mesh)
  }
  for(const [mat,g] of this.batches){
   const geom=g.length===1?g[0]:mergeGeometries(g,false)
   if(!geom)throw new Error('geometry mismatch')
   place(new T.Mesh(geom,mat),mat,!!this.cast.get(mat))
   if(g.length>1)for(const geo of g)geo.dispose()
  }
  for(const [key,{geo,mat,placements,colors}] of this.instances){
   const mesh=new T.InstancedMesh(geo,mat,placements.length)
   // Instanced coloring does not require an extra vertex color attribute.
   if(mat.vertexColors&&!geo.hasAttribute('color'))geo.setAttribute('color',new T.BufferAttribute(new Float32Array(geo.getAttribute('position').count*3).fill(1),3))
   placements.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colors[i])})
   place(mesh,mat,!key.startsWith('plane')||mat.side===T.DoubleSide)
  }
  this.batches.clear();this.instances.clear()
 }
}
