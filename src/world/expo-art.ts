import {tr} from '../language'
import * as T from 'three'
import {V,C,WHITE,PI,texture,textureLoader,painter,type Builder,type Building} from './build'
import {random,TAU} from '../space'
import {txt,sign} from './signs'
import {address,boothLabel,booths,depthOf,widthOf,type Booth} from '../exhibitors'
import coords from '../../content/marks.json'

const rects:Record<number,number[]>=coords
export const rectFor=(i:number)=>rects[i]
export function arcMark(k:Builder,id:number,point:(u:number,v:number)=>T.Vector3,neg=false){
 const [x,y,w,h]=rects[id],geom=new T.PlaneGeometry(2,1,18,1)
 const p=geom.attributes.position,uv=geom.attributes.uv
 for(let j=0;j<p.count;j++){
   const u=uv.getX(j),v=1-uv.getY(j)
   const q=point(u,v)
   p.setXYZ(j,q.x,q.y,q.z)
   uv.setXY(j,(x+u*w)/4096,1-(y+v*h)/4096)
 }
 geom.computeVertexNormals()
 k.addGeometry(geom,WHITE,marks(k.b,neg),false)
}
const ink=0x1f2030
function decal(k:Builder,mat:T.Material,x:number,y:number,z:number,w:number,h:number,ry:number,uv:number[],size=4096){
 const g=new T.PlaneGeometry(w,h)
 const t=g.getAttribute('uv'),[u,v,a,b]=uv
 for(let i=0;i<4;i++)t.setXY(i,(u+t.getX(i)*a)/size,1-(v+(1-t.getY(i))*b)/size)
 g.rotateY(ry).translate(x,y,z)
 k.addGeometry(g,WHITE,mat,false)
}
function marks(b:Building,negative=false){
 return b.material('exhibitor-ink'+negative,()=>{
  const map=b.material('exhibitor-sheet',()=>{
   const map=textureLoader.load('./expo/marks.webp')
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
   return new T.MeshBasicMaterial({map})
  }).map
  const mat=new T.MeshBasicMaterial({map,alphaTest:.278,color:C(WHITE).multiplyScalar(1.28)})
  mat.customProgramCacheKey=()=>negative?'negative-exhibit-logo':'exhibit-logo'
  mat.onBeforeCompile=q=>{
   q.fragmentShader=q.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   ${negative?'diffuseColor.rgb=vec3(1.22,1.24,1.26);':`
      if(vMapUv.x<.125&&vMapUv.y>.9502&&diffuseColor.r<.22)diffuseColor.rgb=vec3(1.29);
   `}
   `)
  }
  return mat
 })
}
export function logo(k:Builder,id:number,x:number,y:number,z:number,w:number,h:number,ry=0,negative=false,icon=false){
 const region=rects[id]
 if(!region)return
 const r=region.slice()
 if(id===5&&icon){
   const center=r[0]+r[2]/2
   r[2]=r[2]*.359;r[0]=center-r[2]*.5;r[3]*=.672
 }
 const f=Math.min(w/r[2],h/r[3])
 decal(k,marks(k.b,negative&&![37,47,48,61,92,129,134,142].includes(id)),x,y,z,r[2]*f,r[3]*f,ry,r)
}
export function boothStrip(k:Builder,e:Booth,x:number,y:number,z:number,width:number,height:number,yaw:number){
 const mat=k.b.material('expo-labels',()=>new T.MeshBasicMaterial({map:texture(painter(2048,2048,(c,w,h)=>{
  c.fillStyle='#faf9f3';c.fillRect(0,0,w,h)
  for(const item of booths){
   const i=booths.indexOf(item)
   const x=i%5*408,y=Math.floor(i/5)*64
   const tag=address(item)
   c.fillStyle='#22212b';c.fillRect(x,y,408,64)
   c.fillStyle='#19161a';c.fillRect(x+1,y+1,406,62)
   c.fillStyle='#e9eaf1';c.fillRect(x+365,y+12,2,40)
   txt(c,boothLabel(item),x+17,y+32,26,610,'white','left',item.estimated?359:246)
   txt(c,item.estimated?'':tag.replace((tr("Kiosk","키오스크")+' '),'K').replace((tr("Table","테이블")+' '),'T'),x+348,y+32,26,750,'#c6c7dd','right',79)
   c.fillStyle='#c59aff';c.fillRect(x+379,y+23,13,17)
  }
 }))}))
 const i=booths.indexOf(e)
 decal(k,mat,x,y,z,width,height,yaw,[i%5*408+3,Math.floor(i/5)*64+3,402,58],2048)
}

export function mapArtwork(b:Building){
 return sign(b,'exhibitor-map',3072,1728,(c,w,h)=>{
  c.fillStyle='#4d3766';c.fillRect(0,0,w,h)
  c.fillStyle='#f3f1e9';c.fillRect(32,32,w-64,h-64)
  txt(c,'Exhibitor Map',647,135,102,810,'#4e4265','center')
  const ox=98,oy=1323,f=9.13,px=(x:number)=>ox+(x-79)*f,py=(z:number)=>oy+z*11
  c.strokeStyle='#414044';c.lineWidth=4;c.strokeRect(px(79),py(-86),129*f,86*11)
  const items=booths.slice().sort((a,b)=>a.name.localeCompare(b.name))
  for(const [i,e] of items.entries()){
    const x=px(e.x),y=py(e.z),bw=widthOf(e)*f,bd=depthOf(e)*11
    c.fillStyle=e.kind==='island'?'#94bfcb':e.kind==='inline'?'#e8c204':e.kind==='kiosk'?'#a598b0':'#d7cfc7'
    c.fillRect(x-bw/2,y-bd/2,bw,bd)
    c.strokeStyle='#686360';c.lineWidth=1.1;c.strokeRect(x-bw/2,y-bd/2,bw,bd)
    if(!e.estimated)txt(c,e.key,x,y,Math.min(14,bw*.451),770,'#13141a','center',bw*.9)
    const dx=1326+Math.floor(i/38)*417,dy=145+(i%38)*39.2
    if(i%38===0){
      txt(c,'Exhibitor',dx,98,26,776,'#302c38')
      txt(c,'Booth',dx+375,98,26,776,'#302c38','right')
    }
    c.strokeStyle='#adabb3';c.beginPath();c.moveTo(dx,dy+14);c.lineTo(dx+382,dy+14);c.stroke()
    txt(c,boothLabel(e),dx,dy,23.2,555,'#242027','left',302)
    txt(c,e.estimated?'–':e.key,dx+372,dy,21,700,'#25232a','right',57)
  }
  for(const [l,x] of [['Lobby B2',117],['Lobby B1',155],['Lobby A',196]] as const)txt(c,'↑   '+l,px(x),oy+38,24,688,'#383640','center')
  txt(c,'F & B',px(137),py(-58),21,730,'#3f3f4a','center')
  txt(c,'EXHIBIT HALLS  A + B',641,270,27,720,'#69517b','center')
  txt(c,'NeurIPS 2025      /      SAN DIEGO',ox,1515,39,765,'#493b61')
  txt(c,'Reconstructed floor plan    •    Estimated positions have no booth number.',ox,1576,21,520,'#574867')
 },.87)
}

export function pixels(b:Building){
 return sign(b,'google-spectrum',2048,256,(c,w,h)=>{
  const rand=random(8124)
  c.fillStyle='#eceade';c.fillRect(0,0,w,h)
  const spectrum=['#148ae9','#62aaea','#27a77a','#57b447','#ffdc04','#ffae06','#ff5541','#ed4832']
  for(let i=0;i<72;i++)for(let j=0;j<9;j++){
    if(i<13&&rand()<1-i/13)continue
    const n=3.78+2.86*Math.sin(.215*i-.364*j)+rand()*.81
    c.fillStyle=spectrum[Math.floor(n)]
    c.fillRect(i*w/72,j*h/9,w/72+1,h/9+1)
  }
 },1.367)
}
export function gradient(k:Builder,e:Booth){
 return sign(k.b,'gradient'+e.i,1024,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h)
  for(const [t,col] of [[0,'#152632'],[.23,'#53bfa0'],[.55,'#d2f444'],[.8,'#86cf62'],[1,'#239197']] as const)g.addColorStop(t,col)
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
}

