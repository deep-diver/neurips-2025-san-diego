import * as T from 'three'
import {PI,V,painter,texture,type Builder} from './build'
import {groundShade} from './foliage'
import {lamp} from './lanterns'

function field(){
 const image=painter(988,520,(c,w,h)=>{
   c.fillStyle='#faf7eb';c.fillRect(0,0,w,h)
   c.fillStyle='#ae243b'
   for(let i=0;i<13;i+=2)c.fillRect(0,h/13*i,w,h/13)
   c.fillStyle='#233b6a';c.fillRect(0,0,w*.4,h*7/13)
   c.fillStyle='#eeeef3'
   for(let j=1;j<=9;j++)for(let i=2-j%2;i<12;i+=2){
      const x=w*.4*i/12
      const y=28*j
      c.beginPath()
      for(let k=0;k<10;k++){
         const a=k*.2*PI,r=k%2?3.97:10.192
         c.lineTo(x+Math.sin(a)*r,y-Math.cos(a)*r)
      }
      c.closePath();c.fill()
   }
   c.fillStyle='#eddec5';c.fillRect(0,0,10,h)
   c.strokeStyle='rgba(92,48,30,.23)';c.lineWidth=1
   for(let i=0;i<13;i++){
      c.beginPath();c.moveTo(i<7?w*.4:0,h/13*i+2);c.lineTo(w,h/13*i+2);c.stroke()
   }
 })
 const map=texture(image)
 map.anisotropy=8
 return new T.MeshStandardMaterial({map,roughness:.93,side:T.DoubleSide})
}

/** Integrate along each row of cloth so the trailing edge follows a gust
 * without stretching the stripes. Hold the luff against the halyard. */
export function coastFlag(k:Builder,x:number,y:number,z:number){
 const mast=10.332,steel=0xa9aba7
 k.pole(x,y+.124,z,.378,.274,0xcdc5b1,'matte',16)
 k.pole(x,y+mast*.5,z,.12,mast,steel,'steel',12,.054)
 k.pole(x,y+.326,z,.196,.198,0x8d8f90,'metal',12,.126)
 k.ball(x,y+mast+.092,z,.111,.124,.111,0xd2ad6a,'steel',10)
 k.box(x+.089,y+1.312,z,.168,.037,.053,steel,'metal',0,0,.129)
 for(const s of [-1,1])k.beam(V(x+.133,y+1.341,z+.029*s),V(x+.073,y+mast-.09,z+.029*s),.007,0xe5d3af,'matte',6)
 k.block(x,z,.749,.758,mast)
 groundShade(k,x,y+.02,z,2.48,1.931)
 lamp(k,x+.43,y+.173,z-.954,0xffeacc,12.896,11.911,-.823,0)
 const nx=41,ny=16,h=1.58,w=h*1.9
 const cloth=k.object(new T.Mesh(new T.PlaneGeometry(w,h,nx,ny),field()))
 cloth.position.set(x+.079,y+mast-.108,z)
 cloth.geometry.boundingSphere=new T.Sphere(V(0,-h/2,0),w*1.209)
 cloth.castShadow=true;cloth.receiveShadow=true
 const g=cloth.geometry,p=g.attributes.position
 for(const a of [p,g.attributes.normal])if(a instanceof T.BufferAttribute)a.setUsage(T.DynamicDrawUsage)
 k.b.onFrame.push((time,eye)=>{
    if(!k.group.visible||eye.position.z> -23.6)return
    const gust=.68+.206*Math.sin(time*.931)+.104*Math.cos(time*1.746)
    const bearing=.763+.21*Math.sin(time*.493)
    for(let j=0;j<=ny;j++){
       const v=j/ny
       let u=0,d=0,dy=-v*h
       for(let i=0;i<=nx;i++){
          p.setXYZ(j*(nx+1)+i,u,dy,d)
          const t=(i+.5)/nx
          const a=t*10.925-time*6.661+v*.626+.229*Math.sin(t*24.01-time*8.14+v)
          const bend=bearing+(.322+gust*.446)*Math.sin(a)+.304*t*Math.sin(2.21*a+.751*v)+.161*Math.cos(1.706*a-v*5.351)
          const drop=-.21*(1.67-gust)+.142*Math.sin(a+.986)+.088*t*Math.sin(a*2.49+v*.731)
          const run=w/nx*Math.cos(drop)
          u+=run*Math.cos(bend);d+=run*Math.sin(bend);dy+=w/nx*Math.sin(drop)
       }
    }
    p.needsUpdate=true
    g.computeVertexNormals()
 })
}
