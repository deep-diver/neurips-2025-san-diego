// Project the lids in the same millimetre frame used for the cornea.
// A smile lifts both the cheek and its lower lid, even during a blink.
import {raster} from './eye-area.mjs'
import {Vector3,MathUtils} from 'three'

const {max,min,abs,exp,sign}=Math
const ramp=MathUtils.smoothstep
export const width=384
export function edged(head,blink){
 return {...head,vertices:head.vertices.map(v=>{
  if(v.type!==0||v.edge||abs(v.p.y)>21)return v
  const {x,y,z}=v.p,dx=abs(x)-34
  const side=ramp(abs(x),8,22)*(1-ramp(abs(x),38,55))
  const lid=side*ramp(y,-16,-7)*(1-ramp(y,-2,0))*(1-blink)
  const cheek=exp(-.00281*dx*dx-.00294*(y+26)*(y+26))*ramp(z,-44,-19)
  const gesture=new Vector3(sign(x)*1.026*cheek,2.318*cheek+.79*lid,1.542*cheek+.343*lid)
  return {...v,smile:v.smile.clone().add(gesture)}
 })}
}
export function trace(head,blink=0,smile=0,scale=12){
 const {size,part}=raster(smile?edged(head,blink):head,{scale,blink,smile})
 const top=[],bottom=[]
 for(let x=0;x<width;x++){
   let hi=0,lo=0,count=0
   for(let j=-1;j<=1;j++){
      const col=88*scale+(x-192)*scale/3+j
      let a=-20,b=20
      for(let i=31*scale;i<=53*scale;i++){
         if(part[i*size+col]!==1)continue
         const y=42-i/scale
         a=max(a,y);b=min(b,y)
      }
      if(a<b)continue
      hi+=a;lo+=b;count++
   }
   if(count){
     top[x]=hi/count+.5/scale
     bottom[x]=lo/count-.5/scale
   }
 }
 function smooth(y,x){
   let w=0,f=0
   for(let dx=-3;dx<=3;dx++){
      const k=x+dx
      if(y[k]===undefined)continue
      const a=(4-abs(dx))**2
      w+=a;f+=a*y[k]
   }
   return w?f/w:0
 }
 const line=[]
 for(let x=0;x<width;x++){
    if(top[x]===undefined)continue
    let extent=0
    for(let d=-4;d<=4;d++)if(top[x+d]!==undefined)extent++
    line[x]=[smooth(top,x),smooth(bottom,x),min(1,max(0,(extent-5)/4))]
 }
 return line
}
