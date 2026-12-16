import * as T from 'three'
import {boardWidth,boardHeight,boardY,rowTopics} from '../notice'
import {centerX,centerZ,rowCount,rowLengths,random,rowPlace} from '../space'
import type {Poster} from '../program'
import {C,PI,V,type Building,painter,texture} from './build'
import {txt,sign} from './signs'

const frame=0x212023
function felt(b:Building){
 return b.material('poster-felt',()=>{
  const map=texture(painter(1024,512,(c,w,h)=>{
   const r=random(4712),img=c.createImageData(w,h)
   // A single roll of needled grey cloth, with slight bands of loose nap.
   for(let v=0;v<h;v++)for(let u=0;u<w;u++){
     const grain=(r()+r()+r()-1.5)*32
     const a=208+grain+3*Math.cos(u*.105)+4*Math.sin(v*.062+u*.035)
     const i=(v*w+u)*4
     img.data[i]=a;img.data[i+1]=a-1;img.data[i+2]=a-4;img.data[i+3]=255
   }
   c.putImageData(img,0,0)
   for(let i=0;i<21200;i++){
     c.strokeStyle=r()<.52?'#21181126':'#ffffff2d'
     const u=r()*w,v=r()*h
     c.lineWidth=.912
     c.beginPath();c.moveTo(u,v);c.lineTo(u+2*r()-1,v-3.5*r());c.stroke()
   }
   const shade=(x:number,y:number)=>{
     const g=c.createLinearGradient(0,0,x*w,y*h)
     for(const n of [0,.011,.038,.5,.958,.99,1]){
       g.addColorStop(n,'rgba(29,27,25,'+(n===0||n===1?.485:n<.012||n>.98?.135:n===.5?0:.049)+')')
     }
     c.fillStyle=g;c.fillRect(0,0,w,h)
   }
   shade(1,0);shade(0,1)
  }))
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.008,roughness:.926,metalness:.003})
 })
}
export function buildBoards(b:Building){
 const k=b.section(p=>p.z<=10&&p.x>=-79.5&&p.x<80)
 const cloth=felt(b),rand=random(428)
 const w=boardWidth,h=boardHeight
 for(let row=0;row<rowCount;row++){
  const x=centerX(row)
  for(let col=0;col<rowLengths[row];col++){
    const z=centerZ(col)
    k.box(x,boardY,z,.071,h,w-.022,frame,'steel')
    for(const s of [-1,1]){
     const baseZ=z+s*(w*.5-.028)
     const tone=C(0xada9aa).multiplyScalar(.746+rand()*.245)
     k.panel(x+s*.037,boardY,z,w-.061,h-.066,cloth,s*PI/2,0,tone)
     k.box(x,boardY,z+s*(w*.5-.018),.089,h+.005,.036,frame,'metal')
     k.box(x,boardY+s*(h*.5-.018),z,.091,.036,w-.052,frame,'steel')
     k.box(x,.412,baseZ,.041,.749,.036,0x242326,'steel')
     k.box(x,.181,baseZ,.055,.281,.049,frame,'metal')
     k.box(x,.024,baseZ,.707,.036,.051,0x29282c,'steel')
     k.box(x,.315,baseZ,.074,.021,.063,0x3c393b,'metal')
     for(const side of [-1,1])k.box(x+.324*side,.008,baseZ,.061,.016,.054,0x19181b,'dark')
    }
    k.shade(x,z,1.788,3.373,.41,0,'rect')
    k.block(x,z,.152,2.47,boardY+h/2)
  }
 }
 k.finish()
}

function category(text:string){
 if(text==='General Machine Learning')return ['GENERAL MACHINE','LEARNING']
 if(text==='Probabilistic Methods')return ['PROBABILISTIC','METHODS']
 if(text==='Reinforcement Learning')return ['REINFORCEMENT','LEARNING']
 if(text==='Computer Vision')return ['COMPUTER VISION']
 return [text.toUpperCase()]
}
export function makeTopics(b:Building){
 const k=b.section(p=>p.z<8&&Math.abs(p.x)<80)
 const signs=Array.from({length:rowCount},(_,j)=>{
   const mat=sign(b,'aisle-heading-'+j,1024,340,()=>{},1.068)
   const x=centerX(j),last=rowLengths[j]-1
   const center=(centerZ(last)+centerZ(0))*.5
   const wide=3.114,h=.982,y=4.267
   for(const z of [-6.28,center-.077,centerZ(last)-1.457]){
     k.box(x,y,z,wide+.037,h+.038,.056,0x15161d,'steel')
     k.box(x,y+h/2,z,wide+.058,.025,.071,0x35333a,'metal')
     for(const s of [-1,1]){
       const px=x+s*wide*.447
       k.panel(x,y,z+.03*s,wide,h,mat,s===1?0:PI)
       k.beam(V(px,y+.5,z),V(px,9.742,z),.0057,0x414044,'steel',5)
       k.box(px,y+.53,z,.017,.087,.016,0x9999a1,'metal')
     }
   }
   return mat
 })
 k.finish()
 let last:string[]=[]
 return (papers:Poster[])=>{
   const topics=rowTopics(papers,rowCount)
   for(const [j,name] of topics.entries()){
      if(last[j]===name)continue
      const canvas=signs[j].map!.image as HTMLCanvasElement
      const c=canvas.getContext('2d')!
      c.fillStyle='#29282f';c.fillRect(0,0,1024,340)
      const grad=c.createLinearGradient(0,0,0,340)
      grad.addColorStop(0,'#aea5c321');grad.addColorStop(1,'#00000017')
      c.fillStyle=grad;c.fillRect(0,0,1024,340)
      const lines=category(name)
      lines.forEach((l,i)=>txt(c,l,512,153+(i-(lines.length-1)*.5)*104,lines.length===2?100:107,721,'#fdfdfd','center',945,'Arial'))
      const a=(j*2+1)*100,end=a+(j===27?0:100)+rowLengths[j]-1
      txt(c,a+' – '+end,512,291,37,540,'#e6e4eb','center',690)
      signs[j].map!.needsUpdate=true
   }
   last=topics
 }
}

// Only rows in the active session receive pennants. Keep one draw for the
// cloth, another for the dowels, and one for the oral cards.
export function makeTags(b:Building){
 const group=b.section(p=>p.z<8&&Math.abs(p.x)<80).group
 const pennant=sign(b,'spotlight-flag',640,328,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,h*.171)
    for(const [pos,col] of [[0,'#0f0f17'],[.361,'#373540'],[.694,'#191820'],[.920,'#25232c'],[1,'#0c0c16']] as const)grad.addColorStop(pos,col)
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    c.fillStyle='#c0b8aa';c.fillRect(0,0,9,h)
    c.strokeStyle='#a19e9a6b';c.lineWidth=1;c.setLineDash([6,5]);c.strokeRect(13,11,w-24,h-22)
    txt(c,'S P O T L I G H T',w/2,h*.5,59,710,'#fff','center',w*.842,'Arial')
 },1.072)
 const oral=sign(b,'oral-tag',448,336,(c,w,h)=>{
    c.fillStyle='#1d1635';c.fillRect(0,0,w,h)
    c.strokeStyle='#fefbff';c.lineWidth=8;c.strokeRect(12,12,w-24,h-24)
    txt(c,'ORAL',w/2,h*.5,132,720,'#fefbff','center',w*.833,'Arial')
 },1.03)
 const flag=new T.PlaneGeometry(.243,.117,12,5)
 const p=flag.getAttribute('position')
 for(let i=0;i<p.count;i++){
    const u=p.getX(i)/.243+.5,v=p.getY(i)/.117
    p.setXYZ(i,p.getX(i),p.getY(i)-.009*u*u,.008*Math.sin(u*8+v*.5)*u)
 }
 flag.computeVertexNormals()
 function batch(g:T.BufferGeometry,m:T.Material,n:number){
    const instances=new T.InstancedMesh(g,m,n)
    group.add(instances)
    return instances
 }
 const fabric=batch(flag,pennant,200)
 const pins=batch(new T.CylinderGeometry(.0037,.0041,.337,6),new T.MeshStandardMaterial({color:0xe1ceb0,roughness:.72}),200)
 const oralTags=batch(new T.PlaneGeometry(.203,.156),oral,64)
 const all=[fabric,pins,oralTags]
 const axis=V(0,1,0),turn=new T.Matrix4(),m=new T.Matrix4()
 return (papers:Poster[])=>{
   for(const obj of all)obj.count=0
   for(const paper of papers){
     if(paper.kind!=='spotlight'&&paper.kind!=='oral')continue
     const {dir,x,z}=rowPlace(paper.number)
     turn.makeRotationAxis(axis,PI/2*dir).setPosition(x,0,z)
     const skew=(paper.number%79)/79-.5
     if(paper.kind==='spotlight'){
       const angle=-.491+skew*.236
       const pole=.183+angle
       const cx=.832,cy=1.651
       const px=cx-.083*Math.sin(pole),py=cy+.083*Math.cos(pole)
       m.makeRotationZ(pole).setPosition(cx,cy,.056)
       pins.setMatrixAt(pins.count++,m.premultiply(turn))
       m.makeRotationZ(angle).setPosition(px+.121*Math.cos(angle),py+.121*Math.sin(angle),.069)
       fabric.setMatrixAt(fabric.count++,m.premultiply(turn))
     }else{
       m.makeRotationZ(.024+skew*.064).setPosition(-1.046,1.844,.064)
       oralTags.setMatrixAt(oralTags.count++,m.premultiply(turn))
     }
   }
   for(const obj of all){
     obj.instanceMatrix.needsUpdate=true
     obj.visible=obj.count>0
     if(obj.visible)obj.computeBoundingSphere()
   }
 }
}
