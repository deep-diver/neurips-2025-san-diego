import {presenter} from '../poster-guide'
import {tr} from '../language'
import * as T from 'three'
import {C,V,PI,WHITE,painter,picture,texture,type Building,type Builder} from './build'
import {fabric,glow,mark,sign,txt,wrap} from './signs'
import {positionInRoom,random,roomAt,roomYaw} from '../space'
import {roomName,type Room,type Talk,type Guide} from '../program'

export const roomData=(r:Room)=>r==='A'?
 {w:54,len:69,height:11.875,front:-54,screen:-60.65,sw:17.28,sy:5.836,step:1.05,rows:34}:
 {w:28.9,len:32,height:8.97,front:-24.11,screen:-28.67,sw:11.11,sy:5.212,step:.76,rows:15}
export const satelliteX=11.583
export const relayLayer=9
const graphite=0x1b1a20,frame=0x4a4750,brass=0x999897
const tau=2*PI

// A wood lectern, the center's triangular plaque and a short pair of
// gooseneck microphones. Keep the timber grain vertical on all four sides.
function podium(k:Builder,x:number,y:number,z:number){
 const wood=k.b.material('podium-oak',()=>{
    const map=texture(painter(512,768,(c,w,h)=>{
       const rand=random(1943)
       const image=c.createImageData(w,h)
       const band=Array.from({length:w},()=>rand()*23)
       for(let i=0;i<w;i++)for(let j=0;j<h;j++){
          const u=i+3.851*Math.sin(i*.044+j*.005)+1.366*Math.sin(j*.0121+i*.043)
          const grain=band[i]+7*Math.sin(u*.73)+4*Math.cos(u*.186)+2.7*Math.sin(i*1.42+j*.125)
          const a=(i%101<51?8:0)+13*Math.cos(i*.027)+grain+rand()*7
          image.data.set([146+a,74+.839*a,28+.474*a,255],(j*w+i)*4)
       }
       c.putImageData(image,0,0)
    }))
    return new T.MeshStandardMaterial({map,roughness:.453,bumpMap:map,bumpScale:.012})
 })
 k.box(x,y+.593,z,.717,1.168,.544,WHITE,wood)
 for(const s of [-1,1]){
    k.rounded(x+.367*s,y+.584,z,.052,1.174,.571,.018,0xa66537,'steel')
    k.box(x,y+.035,z+s*.33,.781,.059,.081,graphite,'dark')
 }
 k.box(x,y+.618,z+.286,.651,.031,.073,0x62331e)
 k.box(x,y+1.138,z-.021,.747,.048,.594,0x332a28,'steel',0,-.119)
 k.box(x,y+1.212,z-.024,.398,.238,.024,graphite,'metal',0,.352)
 k.box(x,y+.821,z+.291,.491,.389,.029,0xbb7436)
 const seal=sign(k.b,'podium-sign',608,480,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,w,0)
    grad.addColorStop(0,'#955529');grad.addColorStop(.312,'#c87a37');grad.addColorStop(.772,'#ae5c24');grad.addColorStop(1,'#9f5727')
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    const rand=random(992)
    for(let i=0;i<510;i++){
       c.fillStyle='rgba(255,230,176,'+rand()*.091+')';c.fillRect(rand()*w,0,.85,h)
    }
    c.strokeStyle=c.fillStyle='#241912';c.lineWidth=11
    c.beginPath()
    for(let j=0;j<3;j++){
       const p=83+j*117
       c.moveTo(p,262);c.lineTo(p,71);c.lineTo(p+191,262);c.closePath()
       c.moveTo(p,252);c.lineTo(p+85,155);c.moveTo(p,165);c.lineTo(p+94,258)
    }
    c.stroke()
    txt(c,'S A N   D I E G O',w*.5,334,61,680,'#251710','center',451)
    txt(c,'C O N V E N T I O N   C E N T E R',w*.5,395,31,570,'#251710','center',466)
 },1.356)
 k.panel(x,y+.821,z+.306,.486,.383,seal)
 for(const s of [-1,1]){
   k.pole(x+.269*s,y+1.183,z+.156,.024,.075,frame,'metal',12)
   k.beam(V(x+.269*s,y+1.204,z+.156),V(x+.206*s,y+1.46,z-.063),.007,graphite,'metal')
   k.beam(V(x+.206*s,y+1.46,z-.063),V(x+.177*s,y+1.49,z-.144),.018,graphite,'dark',12)
   k.ball(x+.177*s,y+1.49,z-.144,.023,.028,.045,graphite,'dark')
 }
 k.pole(x+.258,y+1.264,z-.161,.036,.139,0xbbc4ca,'metal',12)
 k.pole(x+.258,y+1.338,z-.161,.026,.038,0x5c7494,'paint')
}
function riser(k:Builder,room:Room){
 const {w,height,front,screen,step}=roomData(room),hall=room==='A'
 const width=hall?9.21:21.792,depth=hall?6.19:4.391
 const deckY=step-.024
 const cloth=fabric(k.b,'wool',width*.638,depth*.69)
 k.box(0,step*.5-.041,front-depth*.5,width,step-.031,depth,graphite,'fabric')
 k.panel(0,step+.002,front-depth*.5,width,depth,cloth,0,-PI/2,0xa9a8a6)
 for(let j=-5;j<=5;j++){
   k.panel(j*(width/11),step+.003,front-depth*.5,.012,depth,'ink',0,-PI/2,0x373439)
 }
 k.box(0,deckY,front,width,.046,.064,frame,'metal')
 const fabricMat=k.b.material('stage-skirt',()=>new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.877}))
 // The black valance is gathered under the stage deck.
 k.patch(Math.floor(width*28),7,(u,v)=>V((u-.5)*width,step*v,front+.031+.026*Math.sin(tau*u*Math.floor(width*5.591)+v*.4)),
    (u,v)=>C(0x282630).multiplyScalar(.517+.401*v+.237*Math.cos(u*tau*Math.floor(width*5.591))),fabricMat)
 const backdrop=screen-.663
 const bg=k.b.material('theater-cloth-'+hall,()=>{
   const hem=fabric(k.b,'curtain',hall?18:10,1)
   return new T.MeshBasicMaterial({map:hem.map,vertexColors:true,side:T.DoubleSide})
 })
 const heightM=height-(hall?2.593:1.06)
 const folds=hall?93:51
 k.patch(folds*5,30,(u,v)=>V((.5-u)*w,.026+heightM*v,backdrop+.067*Math.sin(tau*folds*u+.354*v)),(u,v)=>{
    const x=(u-.5)*w,stepX=hall?3.533:3.214
    const dx=x-Math.round(x/stepX)*stepX
    const rise=Math.exp(-Math.max(0,v-.207)*2.231)
    const beam=Math.exp(-dx*dx/(.143+3.874*v*v))
    const right=.91+.09*Math.sin(3.551*x)
    const base=C(hall?0x201e2d:0x33344d).multiplyScalar(.68+.316*v)
    const color=C(hall?0x203597:0x304bd7)
    return base.lerp(color,Math.min(.977,(.056+beam)*rise*right))
 },bg,false)
 k.box(0,heightM+.064,backdrop,w,.163,.147,0x212122,'dark')
 for(const side of [-1,1]){
   const hand=side*(width*.5-.093),at=front-depth+.135
   const stairs=hall?hand-side*1.318:hand,base=hall?front+2.076:front
   for(let j=0;j<3;j++){
     const x=hand*(1-j*.5)
     k.pole(x,step+.508,at,.023,1.045,frame,'steel',8)
     if(j>0)k.box(x+hand*.25,step+1.01,at,Math.abs(hand)*.475,.047,.043,0x5c606a,'metal')
   }
   const n=hall?6:4
   for(let j=1;j<=n;j++){
     const rise=step*j/n
     k.box(stairs+side*.659,.5*rise,base-.125-j*.308,1.158,rise,.309,0x322f39,'fabric')
     k.box(stairs+side*.659,rise+.005,base-.309*j,1.105,.02,.033,0xc1bbb8,'steel')
   }
   for(const d of [.176,1.171]){
      const x=stairs+side*d
      k.beam(V(x,.933,base-.25),V(x,step+.944,base-n*.308-.32),.023,frame,'steel')
      for(const j of [0,n])k.pole(x,j*step/n+.481,base-.292-j*.308,.023,.94,frame,'steel',8)
   }
   for(let j=0;j<(hall?2:3);j++){
     const x=side*(width*.178+(hall?1.121:1.58)*j)
     k.box(x,step+.137,front-.611,.657,.253,.523,0x1b1c21,'dark',0,-.206)
     k.box(x,step+.151,front-.378,.58,.193,.076,0x0e1013,'dark',0,-.206)
   }
 }
 const tableX=hall?-2.393:5.644
 const tableZ=front-(hall?3.22:2.54)
 k.box(tableX,step+.394,tableZ,3.78,.791,.873,0x716e76,'fabric')
 k.box(tableX,step+.799,tableZ,3.795,.029,.889,0xc4c1c2,'paint')
 k.patch(170,4,(u,v)=>V(tableX+3.796*(u-.5),step+.031+.75*v,tableZ+.448+.016*Math.cos(223*u)),
     (u,v)=>C(hall?0xb1b1b2:0x867f83).multiplyScalar(.681+.192*v+.123*Math.sin(u*223)),fabricMat)
 for(let j=-2;j<=2;j++){
    const x=tableX+j*.752
    k.rounded(x,step+.805,tableZ-.757,.552,.593,.118,.056,hall?0xdcdbe1:0x782637,'fabric',0,.095)
    k.pole(x+.082,step+.89,tableZ-.094,.033,.186,0xb5b9c4,'metal',12)
    k.pole(x+.082,step+.998,tableZ-.094,.021,.041,0x313c78,'paint',10)
    k.box(x+.136,step+.823,tableZ+.075,.249,.054,.148,0xe9ebed,'paint',0,-.46)
 }
 const deskX=hall?.934:-5.749,deskZ=front-1.632
 podium(k,deskX,step,deskZ)
 const speaker=positionInRoom(room,deskX+.453,deskZ-.716)
 const skin=({A:1,B:0,C:2,D:3,E:1} as const)[room]
 const person=k.b.actor(speaker.x,speaker.z,roomYaw(room)-.131,'talk',{room,skin,style:hall?17:8,size:1.016})
 glow(k,deskX+.44,step+.012,deskZ-.604,5.731,4.34,0xffefd9,.219,0,-PI/2)
 k.panel(deskX+.446,step+.019,deskZ-.737,.835,.496,k.b.material('lectern-contact',()=>{
   return new T.MeshBasicMaterial({map:texture(painter(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,61)
      g.addColorStop(0,'#13101dd1');g.addColorStop(1,'#1d112100');c.fillStyle=g;c.fillRect(0,0,128,128)
   })),transparent:true,depthWrite:false})
 }),0,-PI/2)
 return person
}

// Separate render layer for the anonymous, synthetic presenter. This
// camera never sees its own output or any of the audience seats.
function relay(b:Building,scenery:T.Group){
 const camera=new T.PerspectiveCamera(4.98,1.191,1,35)
 camera.position.set(-103.78,2.789,-38.63)
 camera.lookAt(-104.854,2.39,-56.14)
 camera.layers.set(relayLayer)
 scenery.traverse(o=>o.layers.enable(relayLayer))
 b.scene.traverse(o=>{if(o instanceof T.Light)o.layers.enable(relayLayer)})
 const target=new T.WebGLRenderTarget(560,470,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const mat=new T.MeshBasicMaterial({map:target.texture,color:C(WHITE).multiplyScalar(1.051)})
 let time=0,prev=-10
 b.onFrame.push(t=>{time=t})
 b.beforeDraw.push((r,c,quality)=>{
    if(roomAt('ground',c.position)!=='A')return
    const fps=quality==='ultra'?30:quality==='high'?24:15
    if(time>=prev&&time-prev<.986/fps)return
    prev=time
    const old=r.getRenderTarget(),enabled=r.shadowMap.autoUpdate,clear=r.autoClear
    try{
      r.autoClear=true;r.shadowMap.autoUpdate=false;r.setRenderTarget(target);r.clear();r.render(b.scene,camera)
    }finally{r.setRenderTarget(old);r.shadowMap.autoUpdate=enabled;r.autoClear=clear}
 })
 return mat
}
function banner(b:Building){
 const label=picture(painter(1536,150,()=>{}),.932)
 const logo=sign(b,'relay-graphics',720,272,(c,w,h)=>{
    c.fillStyle='#17141d';c.fillRect(0,0,w,h)
    c.lineWidth=1.97
    for(let j=0;j<13;j++){
      c.strokeStyle='rgba(151,136,237,'+(.58-.027*j)+')'
      c.beginPath();c.moveTo(0,j*12+17);c.bezierCurveTo(190,j*12+82,472,j*13-132,w,18+j*19);c.stroke()
    }
    mark(c,84,195,48)
    txt(c,'NeurIPS  2025',165,198,65,721,'#ffffff')
 })
 const update=(t?:Talk,g?:Guide,part=-1)=>{
   const canvas=label.map!.image as HTMLCanvasElement,c=canvas.getContext('2d')!
   c.fillStyle='#15131a';c.fillRect(0,0,1536,150)
   const line=t?t.title:roomName.A
   c.font='610 35px Arial'
   const lines=wrap(c,line,1356)
   lines.slice(0,2).forEach((s,i)=>txt(c,s,34,36+i*41,35,607,'#f5f6f8','left',1469))
   const authors=t?.authors.split(' · ').slice(0,4).join('    ·    ')??''
   const legend=part>=0&&g?[tr("Question","연구 질문"),tr("Approach","접근 방법"),tr("Findings","주요 결과")][part]+'     '+g.title:authors
   txt(c,legend,35,114,27,526,'#b4bdda','left',1462)
   label.map!.needsUpdate=true
 }
 return {label,logo,update}
}
export function production(k:Builder,room:Room){
 const b=k.b,hall=room==='A'
 const {front,height,screen,sw,sy,step,w}=roomData(room)
 const deck=b.section(p=>hall?p.x<-78:Math.abs(p.z-k.group.position.z)<24&&Math.sign(p.x)===Math.sign(k.group.position.x)&&Math.abs(p.x)>16)
 deck.group.position.copy(k.group.position);deck.group.rotation.copy(k.group.rotation)
 const speaker=riser(deck,room);deck.finish()
 if(hall)for(const s of [-1,1])k.block(s*3.863,front+.978,1.178,1.959,1.19)
 k.block(0,(front+screen)/2,w,front-screen+.02,1.1)
 const frame=hall?relay(b,deck.group):undefined
 const text=hall?banner(b):undefined
 const screens:T.MeshBasicMaterial[]=[]
 const projections:T.Vector3[]=[]
 const project=(x:number,y:number,z:number,width:number)=>{
   const h=width*9/16
   const mat=picture(painter(16,9,()=>{}),1.151)
   const pos=V(x,y,z).applyEuler(k.group.rotation).add(k.group.position)
   projections.push(pos)
   screens.push(mat)
   k.box(x,y,z-.091,width+.197,h+.202,.142,0x101016,'dark')
   k.panel(x,y,z,width,h,'ink',0,0,0x16141e)
   if(frame&&text){
     k.panel(x+width*.131,y+width*.029,z+.034,width*.729,width*.729*9/16,mat)
     k.panel(x-width*.367,y+width*.034,z+.034,width*.254,width*.213,frame)
     k.panel(x-width*.367,y+width*.191,z+.034,width*.254,width*.095,text.logo)
     k.panel(x,y-width*.228,z+.035,width*.981,width*.0958,text.label)
   }else{
     k.panel(x,y,z+.032,width,h,mat)
   }
   for(const s of [-1,1]){
     const dy=height-y-h/2-.19
     k.box(x+s*width*.431,height-dy*.5-.086,z,.027,dy,.023,brass,'metal')
     k.box(x+s*width*.431,y+h/2+.14,z,.22,.174,.179,graphite,'dark')
   }
   glow(k,x,y,z-.308,width*1.51,h*1.68,0x5751aa,.11)
 }
 if(hall)for(const s of [1,-1]){
    project(s*13.53,sy,screen,sw)
    project(s*11.168,7.986,-23.78,9.354)
 }else project(0,sy,screen,sw)
 for(const s of [-1,1]){
    const x=s*(hall?23.3:10.81)
    for(let j=0;j<6;j++){
       const z=front+.586-.023*j*j
       const y=height-1.78-j*.373
       k.box(x,y,z,1.087,.348,.762,0x19191c,'dark',s*-.215,-j*.039)
       k.box(x-.081*s,y+.037,z+.385,1.018,.301,.039,0x27282b,'matte',s*-.215,-j*.039)
       for(const side of [-1,1])k.box(x+side*.545,y,z,.025,.081,.51,frameColor,'metal',s*-.215,-j*.039)
    }
 }
 const caption=(t?:Talk,g?:Guide,part=-1)=>{
   text?.update(t,g,part)
   // Anonymous guest lecturers. Rotate the rig, outfit and lecture phase
   // between talks. The player opens the actual recording separately.
   if(t)Object.assign(speaker,presenter(t,g))
   else speaker.size=0
 }
 const spot=k.object(new T.Object3D())
 spot.position.set(0,sy,screen)
 const center=V(0,sy,screen).applyEuler(k.group.rotation).add(k.group.position)
 b.theaters.push({room,screens,projections,aspect:16/9,screenCenter:center,width:sw,height:sw*9/16,stageZ:front,spot,caption})
}
const frameColor=0x4a4750
