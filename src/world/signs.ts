import {tr} from '../language'
import * as T from 'three'
import {painter,picture,PI,V,texture,WHITE,type Builder,type Building} from './build'
import {random} from '../space'
import {mark,fullLogo} from './identity'
export {mark,fullLogo}
export const typeface='"Inter Variable", Inter, Arial, sans-serif'
export const display='"Manrope Variable", "Inter Variable", Arial, sans-serif'
export type Pen=CanvasRenderingContext2D
export function txt(c:Pen,text:string,x:number,y:number,px:number,weight=640,color='#fff',align:CanvasTextAlign='left',max?:number,family=typeface){
 c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+px+'px '+family
 if(max)c.fillText(text,x,y,max)
 else c.fillText(text,x,y)
}
export function wrap(c:Pen,text:string,w:number){
 const a=text.split(/\s+/),out:string[]=[]
 let line=''
 for(const s of a){
  if(line&&c.measureText(line+' '+s).width>w){out.push(line);line=s}else line=line?line+' '+s:s
 }
 if(line)out.push(line)
 return out
}
export function graphic(c:Pen,w:number,h:number,variant=0){
 const g=c.createLinearGradient(0,0,w*.6,h)
 const colors=variant===1?['#1b2058','#323c94','#2978ad','#36b6c1','#90e0c0']:variant===2?['#26154e','#472380','#913387','#f9637e','#ffae69']:['#1c174e','#322478','#6232b4','#a553c2','#fc8591']
 colors.forEach((color,i)=>g.addColorStop([0,.36,.62,.82,1][i],color));c.fillStyle=g;c.fillRect(0,0,w,h)
 c.save();c.scale(w,h)
 const g2=c.createRadialGradient(1,.12,.04,.93,.12,.78)
 g2.addColorStop(0,'rgba(129,142,255,.67)');g2.addColorStop(1,'rgba(118,40,197,0)')
 c.fillStyle=g2;c.fillRect(0,0,1,1)
 for(let i=0;i<68;i++){
  const f=i/67
  c.strokeStyle=i%7?'rgba(252,246,255,.28)':'rgba(255,255,255,.48)'
  c.lineWidth=.0014;c.beginPath()
  c.moveTo(-.08,.7+.38*f)
  c.bezierCurveTo(.36,.31+f*.91,.64,1.2-f*.28,1.08,.06+f*.64)
  c.stroke()
 }
 const rng=random(725)
 for(let i=0;i<130;i++){
  const x=rng(),y=rng()
  c.fillStyle='rgba(251,237,255,'+rng()*.48+')'
  c.fillRect(x,y,.0017,.0017*w/h)
 }
 c.restore()
}
export function sign(b:Building,key:string,w:number,h:number,draw:(c:Pen,w:number,h:number)=>void,gain=.92){
 return b.material('sign'+key,()=>picture(painter(w,h,draw),gain))
}
export function conference(b:Building,vertical=false,variant=0,ratio=vertical?3/7:3.2){
 const width=vertical?768:2048
 return sign(b,'conference'+vertical+variant+'-'+ratio,width,Math.round(width/ratio),(c,w,h)=>{
  graphic(c,w,h,variant)
  if(vertical){
   const py=(v:number)=>h*(v/1792)
   mark(c,w/2,py(313),193)
   txt(c,'NeurIPS',w/2,py(696),155,790,'white','center',w*.88,display)
   txt(c,'2025',w/2,py(865),177,490,'white','center',w*.88,display)
   txt(c,'SAN DIEGO',w/2,py(1132),77,710,'white','center',w*.82)
   txt(c,'DECEMBER   2 — 7',w/2,py(1231),44,500,'white','center')
   fullLogo(c,w/2,py(1574),579,'white')
  }else{
   mark(c,269,317,184)
   txt(c,'NeurIPS 2025',512,250,208,760,'white','left',1445,display)
   txt(c,'SAN DIEGO     /     DECEMBER  2–7',519,466,69,560,'#fdf5ff','left',1410)
  }
 },1.12)
}
export function header(b:Building,title:string,subtitle='',arr='',variant=0){
 return sign(b,'h'+title+subtitle+arr+variant,1536,320,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h)
  g.addColorStop(0,variant===1?'#102b49':'#191449');g.addColorStop(1,variant===1?'#106884':'#51349a')
  c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle=variant===1?'#5ae1db':'#b2a1ff';c.fillRect(0,h-11,w,11)
  if(arr)txt(c,arr,157,135,194,500,'#fff','center',236,'Arial')
  else mark(c,144,150,87)
  txt(c,title,293,subtitle?119:155,subtitle?114:139,710,'#fff','left',w-363)
  if(subtitle)txt(c,subtitle,300,239,55,480,'#dddcff','left',w-370)
 },1.04)
}
export function runningSign(k:Builder,x:number,y:number,z:number,w:number,mat:T.Material,ceiling:number,ry=0,ratio=4.8,back?:T.Material){
 const h=w/ratio,sin=Math.sin(ry),cos=Math.cos(ry)
 k.box(x,y,z,w+.052,h+.052,.112,0x25262c,'metal',ry)
 k.panel(x+.06*sin,y,z+.06*cos,w,h,mat,ry)
 k.panel(x-.06*sin,y,z-.06*cos,w,h,back||mat,ry+PI)
 for(const s of [-1,1]){
  const px=x+s*w*.43*cos,pz=z-s*w*.43*sin
  k.beam(V(px,y+h*.5,pz),V(px,ceiling,pz),.012,0x33343a,'metal')
  k.box(px,y+h*.51,pz,.085,.08,.075,0x292935,'steel',ry)
 }
}
export function exitSign(k:Builder,x:number,y:number,z:number,ry=0){
 const m=sign(k.b,'exit',256,92,(c,w,h)=>{
  c.fillStyle='#fcfffa';c.fillRect(0,0,w,h);txt(c,'EXIT',128,48,81,850,'#e12a24','center',224)
 },1.4)
 k.box(x,y,z,.61,.245,.093,0x595960,'metal',ry)
 k.panel(x+.049*Math.sin(ry),y,z+.049*Math.cos(ry),.57,.21,m,ry)
}
export function fabric(b:Building,kind:'carpet'|'wool'|'perforated'|'roof'|'curtain'|'wall',x=1,y=1){
 const map=b.material('raw'+kind,()=>{
  const canvas=painter(512,512,(c,w,h)=>{
   const rand=random(142)
   c.fillStyle='#dfdfdf';c.fillRect(0,0,w,h)
   if(kind==='perforated'){
    for(let i=0;i<512;i+=6)for(let j=0;j<512;j+=6){c.fillStyle='#777';c.fillRect(i,j,3,3)}
   }else if(kind==='roof'){
    c.fillStyle='#fcf7ed';c.fillRect(0,0,w,h)
    c.fillStyle='rgba(95,89,96,.28)';c.fillRect(0,0,3,h);c.fillRect(0,0,w,2)
   }else if(kind==='curtain'){
    for(let i=0;i<512;i++){
     c.fillStyle='rgb('+Math.floor(145+65*Math.sin(i*PI/32)+22*Math.sin(i*PI/16))+'  '+Math.floor(150+66*Math.sin(i*PI/32)+18*Math.sin(i*PI/16))+'  '+Math.floor(175+68*Math.sin(i*PI/32))+')'
     c.fillRect(i,0,1,512)
    }
   }else if(kind==='carpet'){
    c.fillStyle='#aaa8ac';c.fillRect(0,0,w,h)
    for(let i=0;i<5700;i++){
     const a=rand()
     c.fillStyle=(['#403a4a','#e4e7e6','#485975','#d9c08b','#9395a0','#878992'])[Math.floor(rand()*6)]
     c.globalAlpha=rand()*.58
     c.fillRect((rand()*w)|0,a*h|0,1+rand()*3,rand()*66)
    }
   }
   c.globalAlpha=1
   const im=c.getImageData(0,0,w,h),data=im.data
   for(let i=0;i<data.length;i+=4){
    const d=(rand()+rand()-1)*(kind==='roof'?13:kind==='wall'?18:kind==='wool'?90:53)
    for(let j=0;j<3;j++)data[i+j]+=d
   }
   c.putImageData(im,0,0)
  })
  return new T.MeshBasicMaterial({map:texture(canvas,1)})
 }).map!.clone()
 map.repeat.set(x,y);map.needsUpdate=true
 return b.material('textile'+kind+x+'x'+y,()=>new T.MeshStandardMaterial({map,roughness:.88,side:T.DoubleSide}))
}
export function glow(k:Builder,x:number,y:number,z:number,w:number,h:number,color:number,brightness=.39,ry=0,rx=0){
 const light=k.b.material('glow'+brightness,()=>{
  const m=texture(painter(128,128,(c)=>{
   const g=c.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,'#fff');g.addColorStop(.24,'rgba(255,255,255,.47)');g.addColorStop(.62,'rgba(255,255,255,.115)');g.addColorStop(1,'rgba(255,255,255,0)')
   c.fillStyle=g;c.fillRect(0,0,128,128)
  }))
  return new T.MeshBasicMaterial({map:m,color:new T.Color().setScalar(brightness),blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide})
 })
 k.panel(x,y,z,w,h,light,ry,rx,color)
}
export function kiosk(k:Builder,x:number,z:number,ry=0,poster=false){
 const sx=Math.sin(ry),sz=Math.cos(ry)
 const mat=sign(k.b,'kiosk'+poster,768,1600,(c,w,h)=>{
  graphic(c,w,h)
  c.save();c.translate(123,127);c.scale(1,1600/768*1.025/2.32);mark(c,0,0,70);c.restore()
  txt(c,'NeurIPS 2025',228,129,68,710)
  txt(c,'SAN DIEGO CONVENTION CENTER',65,287,36,650,'#cdbef5')
  txt(c,poster?'Poster Hall':'Welcome',57,417,131,780,'white','left',670,display)
  txt(c,poster?'Exhibit Hall  C · D · E':'December 2 – 7',65,553,57,550)
  const list=poster?['Paper search','Sessions  1 – 6','Oral schedule','Saved papers']:['Poster Hall','Oral Sessions','Sails Pavilion','Bay Terrace']
  for(let i=0;i<4;i++){
   const y=740+146*i
   c.fillStyle='#ffffff56';c.fillRect(68,y-65,633,2);txt(c,list[i],68,y,59,640);txt(c,'↗',672,y,67,460,'#fff','right')
  }
  c.fillStyle='#fff';c.beginPath();c.roundRect(61,1378,647,139,35);c.fill()
  txt(c,poster?'Search papers':'Explore the venue',384,1447,54,750,'#302361','center',580)
 },1.2)
 k.rounded(x,1.19,z,1.025,2.32,.18,.066,0x23242c,'metal',ry)
 k.panel(x+sx*.093,1.264,z+sz*.093,.972,2.025,mat,ry)
 k.box(x,.044,z,1.2,.085,.7,0x272933,'metal',ry)
 k.shade(x,z,1.7,1.25,.67,ry)
 k.block(x,z,1.15,.63,2.38)
 k.b.markers.push({x:x+sx*.18,z:z+sz*.18,y:1.4,type:poster?'posters':'map',range:4,name:poster?tr("Papers","논문 찾기"):tr("Venue information","행사장 안내"),hint:poster?tr("Find a poster or talk","포스터와 구두 발표 검색"):tr("Choose a destination","지도에서 장소 선택")})
}
