import {Vector3 as V} from 'three'
const {PI,sin,cos,min,exp}=Math

// A soft dorsum behind the lower arch, with its rest pose set by the two
// central incisors. The tip moves less than the base as the jaw drops.
// UVs below .46 in material 4 distinguish the tongue from the throat.
export function tongue(head,seat){
 const y=seat[3],z=seat[4],x=min(19.87,seat[5]*.81)
 const index=[],vertices=[]
 const w=22,h=13
 for(let j=0;j<=h;j++){
    const v=j/h,theta=(v-.5)*PI
    const r=cos(theta)
    for(let i=0;i<w;i++){
       const phi=2.*PI*i/w,s=r*sin(phi),t=r*cos(phi)
       const front=(t+1)*.5,left=1.-exp(-s*s*56.)
       const height=y-3.38+sin(theta)*7.38-1.94*front+.621*left
       const point=new V(s*x,height,z-24.87+19.43*t)
       const normal=new V(s/x,sin(theta)/7.38,t/19.43).normalize()
       vertices.push({p:point,normal,source:seat[6],uv:[.09+.32*front,.5+.476*s],type:4,
         blink:new V(),smile:new V(.364*s,.528*front,-.442*front),
         jaw:new V(.167,-10.7+4.74*front,-6.34+2.26*front)})
       if(j===0)continue
       const a=(j-1)*w+i,b=(j-1)*w+(i+1)%w
       if(j>1)index.push(a,b,a+w)
       if(j<h)index.push(b,b+w,a+w)
    }
 }
 return {vertices,index}
}
