import * as T from 'three'
import {PI,V,C,painter,texture,textureLoader,type Builder} from './build'
import {random} from '../space'

const leafMap=()=>{
 const r=random(42)
 const map=texture(painter(512,1024,(c,w,h)=>{
  // Thin curving pinnae with gaps in the blade. Alpha testing also gives the
  // sun shadow a ragged silhouette instead of a stack of solid triangles.
  for(const s of [1,-1])for(let i=0;i<77;i++){
   const t=i/77,span=Math.pow(Math.sin(PI*(.075+t*.923)),.61)*(.706+r()*.31)
   const y=t*h*.92,dx=s*w*.483*span,dy=h*(.075+.068*(1-t)+r()*.045)
   const bw=4+r()*8
   c.beginPath();c.moveTo(256,y);c.bezierCurveTo(256+dx*.39,y+dy*.104,256+dx*.87,y+dy*.556,256+dx,y+dy)
   c.bezierCurveTo(256+dx*.87,y+dy*.556+bw*.79,256+dx*.39,y+dy*.104+bw*1.28,256,y+bw*.67)
   c.closePath()
   const val=Math.floor(110+r()*100)
   c.fillStyle='rgb('+val+','+(val+29)+','+Math.floor(val*.68)+')';c.fill()
  }
  c.beginPath();c.moveTo(250,0);c.lineTo(256,1014);c.lineTo(262,0);c.closePath();c.fillStyle='#d8da83';c.fill()
 }))
 map.anisotropy=6;return map
}
function stem(k:Builder,trunk:(v:number)=>T.Vector3,h:number,radius:number,seed:number){
 const dark=(Math.abs(seed)%4)<2
 const mat=k.b.material('palm-trunk'+dark,()=>{
   function tile(diffuse:boolean){
     const path=dark?'palm_bark':'palm_tree_bark'
     const t=textureLoader.load('./materials/'+path+(diffuse?'-Diffuse':'-nor_gl')+'.webp')
     if(diffuse)t.colorSpace=T.SRGBColorSpace
     t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6
     return t
   }
   return new T.MeshStandardMaterial({roughness:.94,map:tile(true),normalMap:tile(false),vertexColors:true,
       color:C(0xfff8eb).multiplyScalar(dark?1.84:.85),normalScale:new T.Vector2(.66,.66)})
 })
 const n=h>4?14:9,m=Math.max(6,Math.ceil(h/.924)),r=random(seed*153+4936)
 const pos=[],uv=[],col=[],faces=[],offset=r()
 const circumference=2*PI*radius,scale=dark?1.09:1.03
 for(let j=0;j<=m;j++){
   const t=j/m,p=trunk(t),w=radius*(1.02+.528*(1-t)**9+.189*t**8)*(.96+.077*r())
   const hue=.746+.246*Math.sin(t*3.1415)+.084*r()
   for(let i=0;i<=n;i++){
     const a=i*2*PI/n+seed*.618,d=w*(1+.032*Math.sin(a*5+t*3))
     pos.push(p.x+Math.sin(a)*d,p.y,p.z+Math.cos(a)*d)
     uv.push(i/n+offset,t*h/(circumference*(dark?1:2))*scale)
     col.push(hue,hue,hue)
     if(i<n&&j<m){
       const q=j*(n+1)+i
       faces.push(q,q+1,q+n+1,q+n+1,q+1,q+n+2)
     }
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(faces);geo.computeVertexNormals()
 k.addGeometry(geo,0xffffff,mat)
}
export function palm(k:Builder,x:number,z:number,h:number,width:number,seed:number,base=0){
 const mat=k.b.material('palm',()=>{
  const m=new T.MeshStandardMaterial({roughness:.89,map:leafMap(),vertexColors:true,side:T.DoubleSide,alphaTest:.322})
  const time={value:0}
  k.b.onFrame.push(t=>{time.value=t})
  m.onBeforeCompile=q=>{
    q.uniforms.breeze=time
    q.vertexShader='uniform float breeze;\n'+q.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float wind=(1.-uv.y)*(1.-uv.y)*(sin(breeze*1.585+position.x*.93+position.z*.74)+.46*sin(breeze*3.158+position.z*2.44));
     transformed+=vec3(.051,.03,.049)*wind;
    `)
  }
  return m
 })
 const r=random(seed),tall=h>4
 const lean=width*.24*r(),radius=width*(tall?.062:.048)
 const trunk=(f:number)=>V(x+lean*f*f,base+f*h,z+lean*f*.57)
 stem(k,trunk,h,radius,seed)
 const apex=trunk(1)
 k.ball(apex.x,apex.y-.13,apex.z,radius*1.56,radius*1.97,radius*1.51,0x785636,'matte')
 for(let j=0;j<(tall?26:18);j++){
  const theta=j*2.399+.39*r(),size=width*(.7+.31*r()),rise=((j/(tall?26:18))**1.27)*1.48
  const dx=Math.sin(theta),dz=Math.cos(theta)
  const color=C([0x779530,0x94a340,0x537c31,0x508243,0x7d923e,0x6a8b35][j%6]).multiplyScalar(.79+r()*.52)
  k.patch(2,7,(u,v)=>{
   const f=v
   const radius=size*Math.cos(rise)*f*(.95+.2*(1-f))
   const y=size*(f*(.415+rise*.78)-f*f*(1.17-.46*rise)) + (.5-Math.abs(u-.5))*size*.18
   return V(apex.x+dx*radius+dz*(u-.5)*size*.41,apex.y+y,apex.z+dz*radius-dx*(u-.5)*size*.41)
  },(_,t)=>color.clone().multiplyScalar(.43+t*.8),mat,true)
 }
}

// Fan palms along Harbor Drive have a very different crown from the date
// palms by the quay. Each bending fan has palmately divided leaves.
function leaflet(){
 const r=random(4036)
 const map=texture(painter(512,512,c=>{
   const point=(a:number,l:number)=>[256+Math.sin(a)*l,508-Math.cos(a)*l] as const
   const p0=point(0,0)
   for(let i=0;i<59;i++){
     const angle=(i-29)*.0442
     const l=(.78+.227*Math.cos(angle))*(.801+r()*.193)
     const s=point(angle-.0326,126),t=point(angle+.0324,126)
     const tip=point(angle,446*l),mid=point(angle-.018,273*l),tail=point(angle+.0188,282*l)
     c.fillStyle='hsl('+(62+21*r())+','+(14+18*r())+'%,'+(43+30*r())+'%)'
     c.beginPath();c.moveTo(...p0);c.lineTo(...s);c.lineTo(...mid);c.lineTo(...tip);c.lineTo(...tail);c.lineTo(...t);c.closePath();c.fill()
     c.strokeStyle='#5a6633a8';c.lineWidth=.92;c.beginPath();c.moveTo(...p0);c.lineTo(...tip);c.stroke()
   }
 }),1)
 return map
}
export function fanPalm(k:Builder,x:number,z:number,h:number,width:number,seed:number,base=0){
 const mat=k.b.material('fans',()=>{
   const m=new T.MeshStandardMaterial({roughness:.88,map:leaflet(),vertexColors:true,side:T.DoubleSide,alphaTest:.318})
   const time={value:0}
   k.b.onFrame.push(t=>{time.value=t})
   m.onBeforeCompile=q=>{
     q.uniforms.breeze=time
     q.vertexShader='uniform float breeze;\n'+q.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float wind=uv.y*uv.y*(sin(breeze*2.1+position.x*.61+position.z*.43)+.5*sin(breeze*3.6+position.z*1.79));
       transformed+=vec3(.104,.041,.078)*wind;
     `)
     // A waxy fan is translucent at grazing angles. Let light reach the
     // underside of the leaf even with its face turned away from the sun.
     q.fragmentShader=q.fragmentShader.replace('#include <lights_fragment_end>',`
       #include <lights_fragment_end>
       float back=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.66);
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.284,.323,.124)*(.81+back*.473);
     `)
   }
   return m
 })
 const r=random(seed*382+784)
 const lean=width*(r()-.5)*.67
 const trunk=(v:number)=>V(x+lean*v*v,base+h*v,z+lean*v*.392)
 const radius=width*(.068+r()*.014)
 stem(k,trunk,h,radius,seed)
 const p=trunk(1)
 k.ball(p.x,p.y-.18,p.z,radius*1.916,radius*3.51,radius*1.964,0x62412a,'matte',9)
 const leafCount=33+Math.floor(r()*9)
 for(let j=0;j<leafCount;j++){
  const a=j*2.399+seed*.31+.242*r(),dx=Math.cos(a),dz=Math.sin(a)
  const t=(j+.45*r())/leafCount
  const size=width*(.636+r()*.458)
  const slope=t*2.164-.532+.267*(r()-.5)
  const len=size*(t>.24?.407:.299)
  const root=p.clone().add(V(dx*len*Math.cos(slope),len*Math.sin(slope)*1.244-.206+.43*t,dz*len*Math.cos(slope)))
  const green=t>.107
  k.beam(p,root,.037,green?0x768046:0x805a43,'matte',5)
  const tint=C(green?[0xa0b060,0x93ad59,0x7a9442,0x8aa65c,0x859d51,0xa0af55][j%6]:0xa0815f).multiplyScalar(green?1.264+r()*1.37:1.04)
  k.patch(4,4,(u,v)=>{
    const s=1-v,d=(u-.5)*size*.906
    const angle=slope-s*(.271+.448*(1-t))-.22
    const l=s*size*.886
    const sag=-((u-.5)**2)*size*.54+.078*size*Math.cos(u*4*PI)*s
    return V(root.x+l*dx*Math.cos(angle)+d*dz,root.y+l*Math.sin(angle)+sag,root.z+l*dz*Math.cos(angle)-d*dx)
  },(u,v)=>tint.clone().multiplyScalar((.64+.521*(1-v))*(.851+.19*Math.sin(u*PI))),mat,true)
 }
}
