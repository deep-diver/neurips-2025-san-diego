import {random} from '../space'
import {type Pen,txt} from './signs'

export const symbols=['audio','path','scene','net','overlap','tune','points','flow','loop','noise','image','talk','merge','choice','layers','scale','cluster','trend','chip','tokens','function','grid','sparse','branch','bars','cube','echo'] as const
const ink='#142652',blue='#4538c4',pink='#df4a69',sky='#9693e7',paper='#fcfdff',aqua='#008487',tint='#d4d7fa'
const palette=[blue,aqua,pink]
/** Original schematic motifs. They illustrate operations, never measured values. */
export function schematic(c:Pen,icon:string,x:number,y:number,size:number,seed:number){
 c.save()
 c.translate(x,y);c.scale(size/230,size/230)
 c.lineCap='round';c.lineJoin='round'
 const rng=random(seed*38+203)
 function path(d:string,color=ink,width=5,fill?:string){
   const v=new Path2D(d)
   if(fill){c.fillStyle=fill;c.fill(v)}
   if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke(v)}
 }
 function round(x:number,y:number,w:number,h:number,color:string,r=5){
   c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function dot(x:number,y:number,r:number,color:string){
   c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill()
 }
 function line(x:number,y:number,a:number,b:number,col:string,width=4){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=width;c.strokeStyle=col;c.stroke()
 }
 function diamond(y:number,base:string){
   path('M-92 '+y+'l92 -37l92 37l-92 37z',ink,4,base)
 }
 function cube(x:number,y:number,w:number,h:number,accent=blue){
   c.save();c.translate(x,y)
   const v=w*.435
   path('M0 0l'+(-w)+' '+(-v)+'v'+(-h)+'l'+w+' '+v+'Z',ink,3,tint)
   path('M0 0l'+w+' '+(-v)+'v'+(-h)+'l'+(-w)+' '+v+'Z',ink,3,accent)
   path('M0 '+(-h)+'l'+w+' '+(-v)+'l'+(-w)+' '+(-v)+'l'+(-w)+' '+v+'Z',ink,3,paper)
   c.restore()
 }
 function pointCloud(n:number,rad:number,dx:number,dy:number,col:string){
   for(let i=0;i<n;i++){
     const t=i*2.399,r=rad*Math.sqrt(i/n)*(.68+rng()*.33)
     dot(dx+r*Math.cos(t),dy+r*Math.sin(t)*.78,4+rng()*1.88,col)
   }
 }
 function smallGrid(x:number,y:number,n:number,delta:number,hot=false){
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
     const focus=hot?j===2||i===n-2&&j===n-1:rng()>.7
     round(x+i*delta,y+j*delta,delta-4,delta-4,focus?palette[(i+2*j+(hot?1:0))%3]:rng()>.59&&!hot?sky:tint,3)
   }
 }
 switch(icon){
 case 'image':
  round(-96,-67,192,134,ink,12);round(-90,-61,180,122,'#dcecff',7)
  path('M-90 25l50 -55l73 91h-112q-11 0-11 -11Z',blue,0,blue)
  path('M-39 61l74 -70l55 39v20q0 11-11 11Z',aqua,0,aqua)
  dot(48,-31,17,pink);break
 case 'noise':
  for(let j=-6;j<6;j++)for(let i=-9;i<9;i++){
    round(i*11,j*11,11.35,11.35,[blue,sky,tint,pink,ink,'#b8c5d3','#5d7096','#6e78bd'][Math.floor(rng()*8)],0)
  }
  break
 case 'audio':
  for(let i=-12;i<13;i++){
   const h=(.36+rng()*.68)*(12+52*Math.pow(Math.sin(i*.23+1.15),2))
   line(i*8,-h,i*8,h,i<0?blue:i<6?pink:aqua,5.5)
  }
  break
 case 'grid':case 'sparse':
  smallGrid(-73,-73,6,25,icon==='sparse');break
 case 'chip':
  for(let i=-3;i<=3;i++)for(const s of [-1,1]){
    line(i*17,s*62,i*17,s*76,ink)
    line(s*68,i*16,s*86,i*16,ink)
  }
  round(-73,-66,146,132,ink,14);round(-68,-61,136,122,paper,10)
  smallGrid(-48,-48,5,20)
  break
 case 'net':{
   const points=[[-82,-43],[-82,44],[0,-67],[0,0],[0,67],[82,-38],[82,40]]
   for(let i=2;i<=4;i++)for(let j of [0,1,5,6])line(points[i][0],points[i][1],points[j][0],points[j][1],sky,3)
   points.forEach(([a,b],j)=>{dot(a,b,14,paper);dot(a,b,11,j<2?aqua:j>4?pink:blue)})
   break
 }
 case 'path':
  path('M-88 52C-20 52-67 -64 0 -37S8 83 89 -30',tint,17)
  c.setLineDash([6,9]);path('M-88 52C-20 52-67 -64 0 -37S8 83 89 -30',blue,4.8);c.setLineDash([])
  dot(-88,52,12,blue);dot(-88,52,4,paper)
  path('M89 -25Q56 -59 77 -75A21 21 0 0 1 105 -47Z',pink,4,pink)
  dot(89,-60,8,paper)
  break
 case 'layers':
  diamond(38,sky);diamond(4,tint);diamond(-29,blue)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)dot((i-j)*14,-29+(i+j)*5.4,2.7,(i+j)%4?paper:'#ff8d9c')
  break
 case 'cube':
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const lift=i===1&&!j?24:0
    cube((i-j)*32,39+(i+j)*14-lift,29,49,(i+j===1)?pink:blue)
  }
  break
 case 'scene':
  diamond(27,tint)
  cube(-3,8,42,54);cube(-44,40,30,24,aqua);cube(42,50,26,63,pink)
  dot(0,47,5,ink)
  break
 case 'points':
  for(let j=0;j<43;j++)dot((rng()-.5)*182,(rng()-.5)*138,4.75,palette[j%3])
  break
 case 'cluster':
  pointCloud(19,46,-52,20,blue);pointCloud(20,45,52,28,pink);pointCloud(19,43,10,-47,aqua)
  break
 case 'merge':
  path('M-94 -59C-36 -59-42 -9 -3 -2M-94 59C-36 59-42 9 -3 2',blue,5)
  path('M-94 0H2',pink,5);pointCloud(43,57,48,0,aqua)
  break
 case 'flow':
  for(let j=-2;j<=2;j++){
   const a=j*20
   const b=23-j*9
   path('M-100 '+a+' Q-50 '+(a+b*1.32)+' 0 '+a+'T100 '+a,[aqua,sky,blue,ink,pink][j+2],4)
   dot(7*j,a-(j*3.04),6,ink)
  }
  break
 case 'loop':
  path('M52 -41A67 67 0 0 0 -64 22M-52 41A67 67 0 0 0 64 -22',blue,8)
  path('M30 -41H55V-66M-30 41H-55V66',blue,8)
  dot(0,0,14,pink)
  break
 case 'overlap':
  c.globalAlpha=.68;dot(-33,0,66,blue);dot(33,0,66,pink);c.globalAlpha=1
  path('M0 -57Q66 0 0 57Q-66 0 0 -57Z',ink,0,ink)
  break
 case 'tune':
  for(let i=-1;i<=1;i++){
   line(-84,i*46,84,i*46,sky,5)
   const u=51*Math.sin(i*2.48+.7)
   dot(u,i*46,16,paper);dot(u,i*46,14,palette[i+1])
  }
  break
 case 'trend':case 'function':
  path('M-89 -65V58H99',ink,4)
  if(icon==='function')path('M-76 38C-29 38-11 47 3 -9S41 -67 88 -67',blue,7)
  else{
    path('M-76 50C-53 -45 12 -46 92 -62',blue,6)
    for(let i=0;i<5;i++){const dx=i*36-69;dot(dx,35-Math.log(i*9+1)*25,7,pink)}
  }
  break
 case 'branch':case 'choice':
  for(let i=-1;i<=1;i++){
    const col=i===1&&icon==='choice'?pink:sky
    path('M-74 0C11 0-15 '+i*58+' 68 '+i*58,col,5)
    dot(78,i*58,14,icon==='branch'?palette[i+1]:col)
  }
  dot(-76,0,18,blue);dot(-76,0,5,paper)
  break
 case 'scale':
  path('M0 59V-46M-36 63H36M-72 -44H72',ink,5)
  for(const i of [-1,1]){
    c.save();c.translate(i*64,-44)
    path('M-35 64L0 0 35 64',sky,4)
    path('M-35 64A36 28 0 0 0 35 64Z',ink,3,i===-1?blue:pink)
    c.restore()
  }
  dot(0,-44,8,pink)
  break
 case 'bars':
  for(let i=-2;i<=2;i++){
    const h=[58,95,81,135,113][i+2];round(i*40-15,63-h,30,h,i===1?pink:i<0?sky:blue,4)
  }
  break
 case 'talk':
  path('M-56 -18H78Q99 -18 99 5V33Q99 55 78 55H64L76 78L30 55H-56Z',aqua,2,aqua)
  path('M-74 -74H34Q57 -74 57 -50V-8Q57 17 34 17H-29L-67 42L-58 17H-74Q-99 17-99 -7V-50Q-99 -74-74 -74Z',blue,2,blue)
  for(let i=-1;i<=1;i++)dot(-20+i*29,-28,6.5,paper);break
 case 'echo':
  for(let i=0;i<=2;i++){
    round(-95+i*12,-66+i*47,169,39,palette[i],10)
    line(-80+i*12,-47+i*47,47+i*12,-47+i*47,paper,4)
  }
  break
 case 'tokens':
  for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++)round(i*40-17,j*45-17,34,34,(i+j===1)?pink:Math.abs(i+j)%2?sky:blue,6)
  break
 default:txt(c,'?',0,0,108,750,blue,'center')
 }
 c.restore()
}
