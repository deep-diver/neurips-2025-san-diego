// Register an adult face to the original head, keeping both temples,
// the hairstyle, ears and the outline of the jaw from the clothed mesh.
import {readFileSync} from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import * as T from 'three'
import {body,component,faceSource,expression} from './head-source.mjs'
import {character} from './slices.mjs'
const io=new NodeIO()
const portraits=JSON.parse(readFileSync('content/portraits.json'))
const point=(...p)=>new T.Vector3(...p)
const key=p=>p.toArray().map(x=>Math.round(x*1000)).join(',')
export const mirror=(p,q,r)=>point().subVectors(q,p).cross(point().subVectors(r,p))
export const mean=list=>list.reduce((v,p)=>v.add(p),point()).multiplyScalar(1/list.length)
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const {smoothstep,lerp}=T.MathUtils
const jaw=[71,65,64,72,69,62,69,67,65,65,69,71,71,70,72,68,68,69,72,67,68,66,63,66,66,71,71,66]
const top=[46,39,41,46,44,42,45,38,37,28,42,42,38,42,41,31,41,43,27,38,40,39,35,37,39,44,46,39]
const width=[67,64,62,66,66,60,67,58,62,62,64,65,69,67,67,65,66,66,63,59,63,61,60,61,61,68,65,61]
function registration(index){
 const spec=portraits[index]
 const [p,q]=spec.eyes.map(e=>point(...e.center))
 const center=mean([p,q])
 // The measured line through the eyes is a more stable frontal
 // direction than the axis of the bounding box, especially for hoods.
 const horizontal=q.clone().sub(p).normalize()
 const forward=horizontal.clone().cross(point(0,1,0)).normalize()
 const up=forward.clone().cross(horizontal)
 const rot=new T.Matrix4().makeBasis(horizontal,up,forward)
 const world=rot.clone().setPosition(center),inverse=world.clone().invert()
 const span=q.distanceTo(p)
 const X=width[index],Y=top[index],D=jaw[index]
 const polar=p=>{
   const x=p.x/X,g=1+clamp(p.z,-47,21)/227
   const y=(p.y/g+19)/(p.y> -19?Y+19:D*1.459-19)
   return {x:x/g,y,d:Math.hypot(x/g,y,Math.min(0,p.z+14)/56)}
 }
 return {center,inverse,world,rot,span,polar,X,Y,D,spec}
}

// Extract a contiguous disc of faces. Weld split normals and UV seams for
// connectivity only. Corner indices on the surrounding mesh stay unchanged.
function disc(xyz,faces,criterion){
 const welded=new Map(),refs=[]
 for(const p of xyz){
    const id=key(p)
    if(!welded.has(id))welded.set(id,welded.size)
    refs.push(welded.get(id))
 }
 const edge=(x,y)=>Math.min(x,y)*50000+Math.max(x,y)
 const touch=new Map(),items=[]
 for(const [index,face] of faces.entries()){
   const v=face.ids
   const nodes=v.map(k=>refs[k])
   const pick=criterion(v.map(k=>xyz[k]),index)
   if(!pick)continue
   const item={index,nodes,v,adj:[],seen:false}
   for(let i=0;i<nodes.length;i++){
     const code=edge(nodes[i],nodes[(i+1)%nodes.length])
     const neighbor=touch.get(code)
     if(neighbor){neighbor.adj.push(item);item.adj.push(neighbor)}
     touch.set(code,item)
   }
   items.push(item)
 }
 const groups=[]
 for(const item of items)if(!item.seen){
   const group=[item];item.seen=true
   for(const v of group)for(const item of v.adj)if(!item.seen){
     item.seen=true;group.push(item)
   }
   groups.push(group)
 }
 const selection=groups.sort((a,b)=>b.length-a.length)[0]
 if(!selection)throw Error('No facial region')
 const half=new Map()
 for(const {v,nodes} of selection)for(let i=0;i<v.length;i++){
    const j=(i+1)%v.length,id=edge(nodes[i],nodes[j])
    if(half.has(id))half.delete(id)
    else half.set(id,{a:nodes[i],b:nodes[j],u:v[i],v:v[j]})
 }
 const ring=[],chains=new Map()
 for(const {a,b,u,v} of half.values()){
   if(!chains.has(a))chains.set(a,[])
   chains.get(a).push({a,b,u,v})
 }
 for(const entry of chains.values()){
   while(entry.length){
     let a=entry[0].a,first=a
     const list=[]
     do{
       const n=chains.get(a)?.pop()
       if(!n)throw Error('Broken boundary '+a)
       list.push(n.u);a=n.b
     }while(a!==first)
     ring.push(list)
   }
 }
 ring.sort((x,y)=>y.length-x.length)
 return {ring,selected:new Set(selection.map(v=>v.index)),faces:selection.map(a=>a.v),refs}
}

export async function jacket(index){
 const frame=registration(index)
 const {pts,tri,name}=await character(index)
 const doc=await io.read('static/people/guest'+index+'.glb')
 const source=doc.getRoot().listMeshes()[0].listPrimitives()[0]
 const tex=source.getAttribute('TEXCOORD_0').getArray()
 const raw=source.getAttribute('NORMAL').getArray()
 const rot=new T.Matrix3().setFromMatrix4(frame.rot).transpose()
 const normals=pts.map((_,i)=>point().fromArray(raw,3*i).applyMatrix3(rot).normalize())
 const uv=pts.map((_,i)=>[tex[2*i],tex[2*i+1]])
 const xyz=pts.map(p=>p.clone().multiplyScalar(1000).applyMatrix4(frame.inverse))
 const faces=[],start=[]
 for(let i=0;i<tri.length;i+=3){
   const a=xyz[tri[i]]
   if(a.y< -154||a.z< -97||a.y>115)continue
   faces.push({ids:Array.from(tri.subarray(i,i+3))});start.push(i)
 }
 const patch=disc(xyz,faces,verts=>{
   const p=mean(verts)
   const brow=p.y> -6&&p.y<frame.Y*.753&&Math.hypot(p.x/60,(p.y-11)/40)<1&&p.z> -27
   return p.z> -42&&p.y<frame.Y+1&&(frame.polar(p).d<1||brow)
 })
 const cut=Array.from(patch.selected,q=>start[q]).sort((a,b)=>a-b)
 return {frame,xyz,normals,uv,pts,tri,name,patch,cut,index}
}

function template(){
 const center=point(0,728.42,140.538)
 const local=body.xyz.map(p=>p.clone().sub(center))
 const patch=disc(local,body.faces,v=>{
   const {x,y,z}=mean(v)
   const u=Math.abs(x),deep=u<32.4&&y< -40&&y> -92&&z> -64
   const d=Math.hypot(x/54.4,(y+21)/(y> -21?56:76),Math.min(0,z+11)/55)
   return deep||d<1&&z> -35
 })
 return {center,local,patch}
}
export const mask=template()
export function match(index,frame){
 const head=faceSource(index),xyz=head.xyz
 const eyes=component('eyes/high-poly',xyz)
 const front=eyes.xyz.filter(p=>p.x>0).sort((p,q)=>q.z-p.z)[0]
 const anchor=point(0,front.y,front.z)
 const sx=clamp(frame.span/(front.x*2),.908,1.194)
 const sy=frame.D/(anchor.y-xyz[493].y)
 const sz=lerp(sx,sy,.45)
 const apply=p=>{
    const v=p.clone().sub(anchor)
    v.x*=sx;v.y*=sy;v.z*=sz
    return v
 }
 const mapped=xyz.map(apply)
 const blink=expression(head,{'eye-left-closure':1,'eye-right-closure':1}).map(apply)
 return {head,apply,eyes,anchor,front,sx,sy,sz,mapped,blink}
}
if(process.argv[1]?.endsWith('/head-fit.mjs')){
 const loopInfo=(patch,xyz)=>{
   const loop=patch.ring[0]
   const samples=loop.map(i=>xyz[i])
   const span=['x','y','z'].map(k=>[Math.min(...samples.map(p=>p[k])),Math.max(...samples.map(p=>p[k]))].map(Math.round))
   return [patch.faces.length,patch.ring.map(a=>a.length).join('/'),...span.map(s=>s.join(':'))].join(' ')
 }
 console.log('template',loopInfo(mask.patch,mask.local))
 for(let i=0;i<28;i++){
   const v=await jacket(i),p=match(i,v.frame)
   console.log(i,loopInfo(v.patch,v.xyz),p.sx.toFixed(2),p.sy.toFixed(2))
 }
}
