import * as T from 'three'
import {rowPlace,type Point} from '../space'
import {boardY,numberW,numberH,numberX,numberY,printLayout,sheetFit,printLimit} from '../notice'
import {makeTags,makeTopics} from './noticeboards'
import {hasPoster, localPoster, posterURL, type Program, type Poster, type Session} from '../program'
import {painter, texture, C, PI, V, type Building} from './build'
import {txt,type Pen} from './signs'
import {abstractCard} from './abstract'

export type Board=Point & {paper:Poster;dir:number}

function plate(p:Poster,c:Pen,x:number,y:number,w:number,h:number){
 c.fillStyle='#fcfcf9';c.fillRect(x,y,w,h)
 txt(c,String(p.number),x+w/2,y+h*.529,h*.417,721,'#201f20','center',w*.827,'Arial')
}
const imageRequest=(url:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{
 const img=new Image();img.decoding='async';img.crossOrigin='anonymous';img.referrerPolicy='no-referrer'
 img.onload=()=>resolve(img);img.onerror=reject;img.src=url
})
type Slot={
 mesh:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;canvas:HTMLCanvasElement
 id:number;waiting:boolean;pixelLimit:number;target:number
 preview?:HTMLImageElement;description?:string
}
// A slight bow between tacks breaks the perfectly flat specular reflection.
const panel=new T.PlaneGeometry(1,1,32,16)
const pp=panel.getAttribute('position')
for(let i=0;i<pp.count;i++){
 const u=pp.getX(i),v=pp.getY(i)
 const bow=(1-16*u*u*v*v)*(.0029+.00119*Math.sin(24*u+6*v)+.00106*Math.cos(31*u-3*v))
 pp.setZ(i,bow)
}
panel.computeVertexNormals()
function makeSlot():Slot{
 const canvas=painter(896,490,()=>{}),map=texture(canvas)
 const mat=new T.MeshBasicMaterial({map,color:C(0xf7f7f7),alphaTest:.426})
 mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec2 st=vMapUv;
     float bend=.019*sin(st.x*24.+st.y*4.029)+.015*sin(st.x*32.-st.y*5.119);
     float sheen=pow(max(0.,sin(st.x*4.956+.421*st.y)),6.);
     diffuseColor.rgb*=vec3(1.,.997,.982)*(.824+.166*st.y+bend);
     diffuseColor.rgb+=.007*sheen;
   `)
 }
 const mesh=new T.Mesh(panel,mat)
 return {mesh,canvas,id:-1,waiting:false,pixelLimit:0,target:0}
}
const forward=V()
export class Posters {
 boards:Board[]=[]
 byNumber=new Map<number,Board>()
 current!:Session
 private root=new T.Group()
 private signs?:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>
 private slots:Slot[]=[]
 private offsets=new Map<number,number>()
 private shown=new Map<number,Slot>()
 private pool=new Map<number,HTMLImageElement>()
 private unavailable=new Set<number>()
 private pending=new Set<number>()
 private lastRefresh= -1
 private picked:Board[]=[]
 private detail=new Set<number>()
 private tags:(p:Poster[])=>void
 private topics:(p:Poster[])=>void
 constructor(public b:Building,public program:Program){
  this.tags=makeTags(b)
  this.topics=makeTopics(b)
  b.root.add(this.root)
  b.onFrame.push((t,cam)=>this.update(t,cam))
 }
 select(session:Session){
  if(this.current===session)return
  this.current=session
  this.byNumber.clear();this.releaseAll();this.offsets.clear()
  const papers=this.program.inSession(session)
  this.tags(papers);this.topics(papers)
  this.boards=papers.map(paper=>{
   const pos=rowPlace(paper.number),board={paper,x:pos.x+.042*pos.dir,z:pos.z,dir:pos.dir}
   this.byNumber.set(paper.number,board)
   return board
  })
  const old=this.signs
  if(old){this.root.remove(old);old.material.map?.dispose();old.material.dispose();old.geometry.dispose()}
  // One atlas and one draw call for distant sheets and their actual board numbers.
  const tileW=128,tileH=128,span=32,aw=tileW*span,ah=tileH*span
  const tex=painter(aw,ah,()=>{}),c=tex.getContext('2d')!
  const pos:number[]=[],uv:number[]=[],idx:number[]=[]
  let i=0
  const quad=(x:number,y:number,z:number,d:number,w:number,h:number,px:number,py:number,pw:number,ph:number,angle=0)=>{
   const j=pos.length/3
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    const dx=(a-.5)*w,dy=(b-.5)*h,sin=Math.sin(angle),cos=Math.cos(angle)
    pos.push(x,y+dx*sin+dy*cos,z-(dx*cos-dy*sin)*d)
    uv.push((px+1+(pw-2)*a)/aw,1-(py+1+(ph-2)*(1-b))/ah)
   }
   idx.push(j,j+1,j+2,j,j+2,j+3)
  }
  for(const {x,z,dir,paper} of this.boards){
   const left=i%span*tileW,top=Math.floor(i/span)*tileH
   this.offsets.set(paper.id,i)
   c.save();c.translate(left,top);abstractCard(c,128,70,paper,'');c.restore()
   plate(paper,c,left,top+74,60,50)
   const layout=printLayout(paper)
   quad(x,layout.y,z-dir*layout.x,dir,layout.w,layout.h,left,top,128,70,layout.angle)
   quad(x+.005*dir,numberY,z-dir*numberX,dir,numberW,numberH,left,top+74,60,50);i++
  }
  const map=texture(tex),g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  this.signs=new T.Mesh(g,new T.MeshBasicMaterial({map,color:C(0xeeeae7),alphaTest:.425}))
  this.root.add(this.signs)
  if(this.program.sessions[session].atlas){
    imageRequest('./previews/session-'+session+'.webp').then(img=>{
     if(this.signs?.material.map!==map)return
     for(let j=0;j<papers.length;j++){
       const p=papers[j]
       if(p.preview||p.cached)c.clearRect((j%span)*tileW,Math.floor(j/span)*tileH,tileW,70)
     }
     for(let j=0;j<32;j++)c.drawImage(img,0,j*70,4096,70,0,j*tileH,4096,70)
     map.needsUpdate=true
    }).catch(()=>{})
  }
  this.lastRefresh=-1
 }
 // The atlas batches the sheets and the white ID plates in pairs. Only
 // suppress the sheet when a close mesh replaces it. A narrower print must
 // never reveal the edges of the distant atlas or its abstract placeholder.
 private showAtlas(id:number,visible:boolean){
  const i=this.offsets.get(id),index=this.signs?.geometry.index
  if(i===undefined||!index)return
  const corners=[0,1,2,0,2,3]
  for(let j=0;j<6;j++)index.setX(i*12+j,i*8+(visible?corners[j]:0))
  index.needsUpdate=true
 }
 private release(slot:Slot){
  const id=slot.id
  this.showAtlas(id,true)
  slot.id=-1;slot.mesh.visible=false;slot.preview=undefined;slot.description=undefined
  if(slot.pixelLimit){
    slot.mesh.material.map!.dispose()
    slot.canvas.width=slot.canvas.height=1
    slot.mesh.material.map=texture(slot.canvas)
  }
  slot.target=slot.pixelLimit=0
  this.shown.delete(id)
 }
 private releaseAll(){
  for(const s of this.shown.values())this.release(s)
  this.picked=[]
  this.lastRefresh=-1
 }
 private fill(slot:Slot,p:Poster,img?:HTMLImageElement,limit=0){
  if(slot.id!==p.id)return
  const el=slot.canvas,layout=printLayout(p)
  const w0=slot.description&&limit?Math.min(1920,limit):896
  const {w,h,width,height}=img
    ?sheetFit(layout,img.naturalWidth,img.naturalHeight,limit)
    :{...layout,width:w0,height:Math.round(w0*layout.h/layout.w)}
  if(el.width!==width||el.height!==height){
    slot.mesh.material.map!.dispose()
    el.width=width;el.height=height
    slot.mesh.material.map=texture(el)
  }
  slot.mesh.scale.set(w,h,1)
  slot.pixelLimit=limit
  const c=el.getContext('2d')!
  c.clearRect(0,0,width,height)
  if(img){
    c.imageSmoothingQuality='high'
    c.drawImage(img,0,0,width,height)
  }else abstractCard(c,width,height,p,slot.description??'')
  const r=Math.max(1.06,width*.00271*layout.w/w)
  for(const x of [-1,1])for(const y of [-1,1]){
    const u=width*.5+x*(width*.5-r*2.1),v=height*.5+y*(height*.5-r*2.3)
    const g=c.createRadialGradient(u-r*.314,v-r*.321,.081*r,u,v,r)
    g.addColorStop(0,'#f9faf4');g.addColorStop(.404,'#bbc0c2');g.addColorStop(1,'#4d4b4c')
    c.save()
    c.beginPath();c.arc(u,v,r,0,2*PI)
    c.fillStyle=g;c.shadowColor='#2627298a';c.shadowOffsetY=r*.72;c.shadowBlur=r*.51;c.fill()
    c.restore()
  }
  slot.mesh.material.map!.needsUpdate=true
 }
 private description(slot:Slot,p:Poster){
  this.program.abstract(p).then(a=>{
   if(slot.id!==p.id||slot.preview)return
   slot.description=a
   this.fill(slot,p,undefined,slot.target)
  })
 }
 private show(item:Board){
  if(this.shown.has(item.paper.id))return
  let slot=this.slots.find(s=>s.id===-1)
  if(!slot){slot=makeSlot();this.slots.push(slot);this.root.add(slot.mesh)}
  const p=item.paper
  this.shown.set(p.id,slot)
  slot.id=p.id;slot.preview=this.pool.get(p.id);slot.waiting=false
  const layout=printLayout(p)
  slot.mesh.position.set(item.x+.0037*item.dir,layout.y,item.z-layout.x*item.dir)
  slot.mesh.rotation.set(0,item.dir*PI/2,layout.angle,'YXZ')
  slot.mesh.visible=true
  this.fill(slot,p,slot.preview)
  this.showAtlas(p.id,false)
  if(!slot.preview&&((!p.cached&&!p.preview)||this.unavailable.has(p.id)))this.description(slot,p)
 }
 private request(p:Poster){
  if(this.pending.has(p.id))return
  this.pending.add(p.id)
  imageRequest(posterURL(p,true)).then(img=>{
   const m=this.pool
   m.set(p.id,img)
   const s=this.shown.get(p.id)
   if(s){s.preview=img;this.fill(s,p,img)}
   if(m.size>96)m.delete(m.keys().next().value!)
  }).catch(()=>{
    this.unavailable.add(p.id)
    const slot=this.shown.get(p.id)
    if(slot)this.description(slot,p)
  }).finally(()=>{this.pending.delete(p.id)})
 }
 private upgrade(p:Poster){
  if(this.detail.has(p.id)||this.detail.size>=2)return
  this.detail.add(p.id)
  imageRequest(localPoster(p)).then(img=>{
    const slot=this.shown.get(p.id)
    if(slot?.target&&slot.preview)this.fill(slot,p,img,slot.target)
  }).catch(()=>{const s=this.shown.get(p.id);if(s)s.waiting=true}).finally(()=>this.detail.delete(p.id))
 }
 update(t:number,camera:T.PerspectiveCamera){
  const p=camera.position
  this.root.visible=p.z<8&&p.x>=-79.5&&p.x<80
  if(!this.root.visible||!this.boards.length){
    if(this.shown.size)this.releaseAll()
    return
  }
  if(t-this.lastRefresh<.127)return
  this.lastRefresh=t;camera.getWorldDirection(forward)
  const visible:{item:Board;score:number}[]=[]
  for(const item of this.boards){
   const dx=item.x-p.x,dz=item.z-p.z,dist=dx*dx+dz*dz
   if(dx*item.dir>0||dist>17*17)continue
   const facing=(dx*forward.x+dz*forward.z)/Math.sqrt(dist)
   if((facing<.18&&dist>12)||Math.abs(dx)>9.04)continue
   if(!this.b.map.clear(p,{x:item.x+item.dir*.13,z:item.z},0,1.27))continue
   visible.push({item,score:dist*(1.18-.78*facing)})
  }
  this.picked=visible.sort((a,b)=>a.score-b.score).slice(0,19).map(x=>x.item)
  const keep=new Set(this.picked.map(b=>b.paper.id))
  for(const [id,s] of this.shown)if(!keep.has(id))this.release(s)
  for(const [rank,item] of this.picked.entries()){
   this.show(item)
   const paper=item.paper,slot=this.shown.get(paper.id)!
   const dist=Math.hypot(item.x-p.x,item.z-p.z)
   slot.target=printLimit(this.b.printQuality,rank,dist,slot.target>0)
   if(slot.target!==slot.pixelLimit){
    if(!slot.target||slot.description)this.fill(slot,paper,slot.preview,slot.target)
    else if(slot.preview&&paper.cached&&!slot.waiting)this.upgrade(paper)
   }
   if(!hasPoster(paper)||slot.preview||this.pending.has(paper.id)||this.unavailable.has(paper.id))continue
   // Walking through a row must never fetch full-sized images over the network.
   if(!paper.cached&&!paper.preview)continue
   this.request(paper)
  }
 }
 hit(ray:T.Ray,limit=6.6){
  let selected:Board|undefined,nearest=limit
  for(const item of this.boards){
   if(ray.direction.x*item.dir>=-.01)continue
   const t=(item.x-ray.origin.x)/ray.direction.x
   if(t<=0||t>nearest)continue
   const z=ray.origin.z+t*ray.direction.z,y=ray.origin.y+t*ray.direction.y
   if(Math.abs(z-item.z)>1.25||y<boardY-.664||y>boardY+.688)continue
   if(!this.b.map.clear(ray.origin,{x:item.x+item.dir*.06,z},0))continue
   nearest=t;selected=item
  }
  return selected
 }
}

