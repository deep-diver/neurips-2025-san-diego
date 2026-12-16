// Offline artwork factory. Run node tools/display-frames.mjs after changing the directory.
import '@fontsource-variable/inter/index.css'
import {painter,texture} from '../src/world/build'
import {cell,forTone,format,cols,rows} from '../src/world/expo-displays'
import {random,TAU} from '../src/space'
import {booths,boothLabel,type Booth} from '../src/exhibitors'
import {txt,type Pen} from '../src/world/signs'
const width=336,height=189
function chart(c:Pen,r:()=>number){
 const tile=['#70ea8c','#fe8e27','#fbb932','#7bbcff','#fc745c']
 c.fillStyle='#040912';c.fillRect(0,0,width,height)
 c.fillStyle='#174065';c.fillRect(4,29,328,12)
 c.fillStyle='#f87b32';c.fillRect(5,32,38,6)
 for(let i=0;i<20;i++){
    if(i%2===0){c.fillStyle='#121b29';c.fillRect(4,43+7*i,328,7)}
    for(let j=0;j<7;j++)txt(c,((r()-.5)*1019).toFixed(4),8+j*47,47+i*7,5.43,565,tile[(j+i)%5],'left',44,'monospace')
 }
 if(r()>.274){
   c.fillStyle='#070f1c';c.fillRect(10,72,217,102)
   for(let q=0;q<7;q++){
     c.beginPath();c.strokeStyle=tile[q%5];c.lineWidth=.66
     let a=r()*31
     for(let j=0;j<180;j++){
       a=a*.974+(r()-.43)*7
       c.lineTo(17+1.13*j,121+23*Math.sin(j*.029+q*.315)+a*.79-.081*j)
     }
     c.stroke()
   }
 }
}
function editor(c:Pen,r:()=>number,i:number,fg:string){
 const white=i%5===2||i%5===0
 c.fillStyle=white?'#f1f5f9':'#0a121d';c.fillRect(0,0,width,height)
 c.fillStyle=white?'#e2e6eb':'#1a2233';c.fillRect(0,0,76,height)
 c.fillStyle=i%2?'#172039':'#112d46';c.fillRect(0,0,width,27)
 const ink=white?'#243447':'#9da9b6'
 for(let j=0;j<15;j++){
   c.fillStyle=fg;c.fillRect(7,36+9.67*j,4,4)
   txt(c,['Projects','Model registry','Dashboard','Jobs','Datasets','History','Runs','Experiments','Environment','Documentation','Logs','Settings','Workspace','Preview','Resources'][j],15,38+j*9.67,5.7,611,ink)
 }
 if(i%3===1){
    for(let j=0;j<24;j++){
      const k=j%7
      let u=96+(k>3?7:0)+Math.floor(r()*3)*5
      txt(c,String(j+1),82,35+6.1*j,4.6,533,ink)
      for(let p=0;p<3+Math.floor(r()*5);p++){
        c.fillStyle=[fg,ink,'#e4a763','#5282bc','#548c61'][Math.floor(r()*5)]
        const w=r()*26+2
        c.fillRect(u,34+6.12*j,w,1.85);u+=w+1+r()*4
      }
    }
    return
 }
 for(let j=0;j<4;j++){
   const x=j%2*123+84,y=34+75*Math.floor(j/2)
   c.strokeStyle=white?'#c0cad4':'#3c475f';c.lineWidth=.65;c.strokeRect(x,y,115,65)
   txt(c,['Training loss','Throughput','Iteration','Accuracy'][j],x+6,y+8,6.2,643,ink)
   for(let n=0;n<3;n++){
     c.strokeStyle=[fg,'#d87854','#66bc71'][n];c.beginPath()
     for(let a=0;a<100;a++){
       const z=(j===0||j===3?Math.exp(-a*(.021+n*.008)):r()*.2+.26*n+.17*Math.sin(.09*a+.16*n))+(r()-.5)*.16
       c.lineTo(x+8+a,y+17+41*(j===0?.91-z:z))
     }
     c.stroke()
   }
 }
}
function lidar(c:Pen,r:()=>number,i:number,fg:string){
 c.fillStyle=i%2?'#081422':'#051731';c.fillRect(0,0,width,height)
 const sin=Math.sin(i),cos=Math.cos(i)
 const pt=(x:number,y:number,z:number,color:string)=>{
    const d=20-.27*(sin*x+cos*z)
    const size=18/d
    c.fillStyle=color;c.fillRect(165+(cos*x-sin*z)*size*8,122+(-y+.31*(sin*x+cos*z))*size*8,size,size)
 }
 for(let j=0;j<4600;j++){
   const x=38*r()-19,z=28*r()-14
   pt(x,0,z,Math.abs(x)>2.32&&Math.abs(z)>2.32?'#28485c':'#8aa1ad')
 }
 for(let j=0;j<24;j++){
   const x=(j%6-2.5)*4.2,z=(Math.floor(j/6)-1.5)*5.095
   const h=2+r()*8,d=r()*1+.78
   for(let k=0;k<188;k++){
     let u=r()*2-1,v=r()*2-1,y=h*r()
     if(k%3===0)u=Math.round(r())*2-1
     else if(k%3===1)v=Math.round(r())*2-1
     else y=h
     pt(x+u*d,y,z+v*d,[fg,'#5f9bfa','#7bf1c8','#ffe977'][Math.floor(y*.369)%4])
   }
 }
}
function plot(c:Pen,r:()=>number,i:number,fg:string){
 const g=c.createRadialGradient(238,108,5,211,111,208)
 g.addColorStop(0,fg);g.addColorStop(.76,i%3===0?'#2a193f':'#132245');g.addColorStop(1,'#0d0e1a')
 c.fillStyle=g;c.fillRect(0,0,width,height)
 const n=3+Math.floor(r()*5)
 if(i%2===0){
    for(let j=0;j<32;j++){
      c.lineWidth=j%6?.51:1.2;c.strokeStyle=j%3?'#ffffff8c':fg
      c.beginPath()
      for(let k=0;k<=100;k++){
        const a=TAU*k/100,v=j/32,rho=52+13*Math.sin(n*a+v*6)+6*v
        c.lineTo(239+rho*Math.cos(a+.141*v),102+rho*Math.sin(a)*(.691+.312*Math.cos(v*TAU)) +20*Math.sin(a+v*TAU))
      }
      c.stroke()
    }
 }else{
    const dots=Array.from({length:79},(_,j)=>{
       const a=j/79*TAU
       return [242+71*Math.cos(a)*r(),95+76*Math.sin(a)*r()]
    })
    c.strokeStyle='#b8f9ff88';c.lineWidth=.5
    for(const [x,y] of dots){
       for(const [u,v] of dots){
          if(Math.hypot(u-x,v-y)>22)continue
          c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
       }
       c.fillStyle='#fff';c.beginPath();c.arc(x,y,r()**3*2.61+.64,0,TAU);c.fill()
    }
 }
 const topics=['Research','Machine learning','AI systems','Models','Deep learning','Inference']
 txt(c,topics[i%topics.length],14,105,22,672,'#fff','left',156)
 c.fillStyle=fg;c.fillRect(15,127,51,2.5)
}
export function sheet(){
 return texture(painter(width*cols,height*rows,c=>{
   const stamp=(e:Booth,j:number)=>{
     const x=(j%cols)*width,y=Math.floor(j/cols)*height
     c.save();c.translate(x,y);c.beginPath();c.rect(0,0,width,height);c.clip()
     const i=e.i,r=random(236129+i*41),fg=forTone(e)
     const f=format(i)
     if(f===1)chart(c,r)
     else if(f===2)editor(c,r,i,fg)
     else if(f===3)lidar(c,r,i,fg)
     else plot(c,r,i,fg)
     const header=f===1?'#ffcf85':'#f1f6ff'
     txt(c,boothLabel(e),10,14,11,726,header,'left',213)
     txt(c,'NeurIPS 2025',width-9,14,8,640,header,'right')
     c.restore()
   }
   for(const e of booths)if(e.i<=143||e.i===151)stamp(e,cell(e.i))
 }))
}

