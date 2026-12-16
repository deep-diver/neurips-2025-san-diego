import * as T from 'three'
import {C,V,PI,painter,texture,type Builder} from './build'
import {random,TAU} from '../space'
import {scannedTree,tuft} from './landscape'

// Distant crowns use clusters of small branches with a varied silhouette.
// Each trunk has several lobes, each shaded from its own branch to the sky.
const maps=new Map<number,T.Texture>()
export function foliageMap(seed:number){
 const id=seed%3
 if(!maps.has(id))maps.set(id,branches(affix(id)))
 return maps.get(id)!
}
function branches(seed:number){
 const rand=random(seed)
 return texture(painter(384,384,(c,w,h)=>{
  const spots=Array.from({length:91},()=>{
    const a=rand()*TAU,l=Math.sqrt(rand()),x=w*(.5+Math.sin(a)*l*.377),y=h*(.5+Math.cos(a)*l*.341)
    return {x,y,l,scale:14+22*rand(),f:.74+.43*rand()}
  })
  spots.sort((a,b)=>b.y-a.y)
  for(const {x,y,scale,l,f} of spots){
   c.lineWidth=2;c.strokeStyle='#4b4332'
   c.beginPath();c.moveTo(194,244);c.lineTo(x,y);c.stroke()
   for(let i=0;i<116;i++){
    const a=rand()*TAU,ll=Math.sqrt(rand()),xx=x+Math.cos(a)*scale*ll,yy=y+Math.sin(a)*scale*ll
    const v=Math.min(220,(.57+rand()*.65)*f*(101+109*(.57-y/h)-46*Math.sin(a)*ll+18*l))
    c.fillStyle='rgb('+Math.round(v*.89)+','+Math.round(v*1.11)+','+Math.round(v*.607)+')'
    c.beginPath();c.ellipse(xx,yy,2+rand()*4,1+rand()*2,a+rand(),0,TAU);c.fill()
   }
  }
 }))
}
export function tree(k:Builder,x:number,z:number,y:number,h:number,width:number,seed:number,shore=false){
 const r=random(seed)
 if(shore||x>=-135&&x<=98&&h>2&&z> -290&&z< -51){
   scannedTree(k,x,z,y,h,width,seed)
   groundShade(k,x,y+.044,z,width*1.26,width*1.18)
   if(z<-75&&z> -281)for(let j=0;j<7;j++){
     const a=j*2.42,d=.407+.193*r()
     tuft(k,x+Math.sin(a)*d,y-.006,z+d*Math.cos(a),.51+r()*.46,j*7309+seed)
   }
   return
 }
 const mat=k.b.material('crown'+(seed%3),()=>new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.37,map:foliageMap(seed)}))
 const bark=0x705d49
 const tx=x+(r()-.5)*width*.425
 k.beam(V(x,y,z),V(tx,y+h*.58,z),h*.027,bark,'matte',7)
 for(let i=0;i<5;i++){
  const a=i*2.39+seed,arm=width*(.13+r()*.18)
  const bx=tx+Math.cos(a)*arm,bz=z+Math.sin(a)*arm
  const cy=y+h*(.635+r()*.27)
  k.beam(V(tx,y+h*.469,z),V(bx,cy,bz),h*.014,bark,'matte',5)
  const tint=C([0xb4c88f,0x88955f,0xc8ce7b,0x93b178,0xc4ad68][seed%5]).multiplyScalar(.691+.561*r())
  if(z< -480)tint.multiplyScalar(1.674)
  const size=width*(.41+r()*.596),height=Math.min(size,h*.622)
  for(let j=0;j<2;j++)k.panel(bx,cy,bz,size,height,mat,a+j*PI/2,.34*(r()-.43),tint)
  k.panel(bx,cy+h*.07,bz,size,size,mat,a,-PI/2.5,tint)
 }
 groundShade(k,x,y+.045,z,width*1.7,width*1.32)
}
function affix(x:number){return 413+x*50589}
export function groundShade(k:Builder,x:number,y:number,z:number,w:number,d:number,yaw=0){
 const mat=k.b.material('tree-shadow',()=>{
 const canvas=painter(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#111016c2');g.addColorStop(.54,'#10162461');g.addColorStop(1,'#15162400')
  c.fillStyle=g;c.fillRect(0,0,64,64)
 })
 return new T.MeshBasicMaterial({map:texture(canvas),transparent:true,depthWrite:false,opacity:.79})
 })
 k.panel(x,y,z,w,d,mat,yaw,-PI/2)
}
