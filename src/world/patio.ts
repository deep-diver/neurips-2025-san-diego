import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {V} from './build'
import {utensil} from './meals'

// Two types of outdoor chair. The upper terrace has white slatted shells
// with armrests. Stacking chairs have a blue back and a bent tube frame.
export function patioChair(upper:boolean){
 const ivory=0xeaeae3,trim=upper?ivory:0xc6cccd
 return utensil(add=>{
    const leg=(a:T.Vector3,b:T.Vector3,r=.016,col=trim)=>{
      const m=new T.Matrix4()
      const delta=b.clone().sub(a)
      m.compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),delta.clone().normalize()),V(r,delta.length(),r))
      add(new T.CylinderGeometry(1,1,1,6,1,true).applyMatrix4(m),col)
    }
    // Slight downward bow across the seat and a rounded back edge.
    const bottom=new RoundedBoxGeometry(.477,.062,.465,1,.028).translate(0,.47,-.007)
    const vertex=bottom.getAttribute('position')
    for(let i=0;i<vertex.count;i++){
       const x=vertex.getX(i),z=vertex.getZ(i)
       vertex.setY(i,vertex.getY(i)+.225*x*x-.016*z)
    }
    bottom.computeVertexNormals()
    add(bottom,upper?0xf2f1ec:0x306196)
    for(const sign of [-1,1]){
       const x=sign*.235
       const rear=V(x,0,.239),front=V(x,0,-.234)
       const joint=V(x,.452,.147)
       leg(rear,joint);leg(joint,V(x,.449,-.192))
       leg(front,V(x,.453,-.151))
       leg(rear,V(x,.031,.232),.018,0x626268)
       leg(front,V(x,.031,-.228),.018,0x626268)
       const shoulder=V(x,.647,.183)
       leg(joint,shoulder)
       leg(shoulder,V(x,.913,.226))
       if(upper){
          const end=V(x,.636,-.162)
          leg(end,shoulder,.023)
          leg(V(x,.452,-.183),end)
          add(new T.SphereGeometry(.022,6,4).translate(x,.635,-.16),trim)
       }
    }
    const point=(x:number,h:number)=>V(x,h,.156+.155*(h-.439)+.043*(1-(x/.236)**2))
    for(const y of [upper?.663:.591,.914]){
       let a=point(-.237,y)
       for(let j=1;j<=6;j++){
          const b=point(-.237+.474*j/6,y)
          leg(a,b,.019)
          a=b
       }
    }
    if(upper){
       for(let j=-2;j<=2;j++){
         let p=point(-.237,.779+.04*j)
         for(let k=1;k<=5;k++){
           const q=point(-.237+.474*k/5,.779+.04*j)
           const d=q.clone().sub(p)
           const center=q.clone().lerp(p,.5)
           const strip=new T.BoxGeometry(d.length()+.004,.027,.023)
           strip.rotateY(-Math.atan2(d.z,d.x)).translate(center.x,center.y,center.z)
           add(strip,ivory)
           p=q
         }
       }
    }else{
       const shell=new RoundedBoxGeometry(.452,.314,.052,2,.026)
       const p=shell.getAttribute('position')
       for(let j=0;j<p.count;j++){
         const x=p.getX(j),y=p.getY(j)
         const a=point(x,y+.754)
         p.setXYZ(j,a.x,a.y,a.z+p.getZ(j))
       }
       shell.computeVertexNormals()
       add(shell,0x346ca3)
       for(const sign of [-1,1]){
          const x=sign*.189
          for(const y of [.627,.879]){
             const bolt=point(x,y)
             add(new T.CylinderGeometry(.006,.006,.008,5).rotateX(Math.PI*.5).translate(x,y,bolt.z+.026),0xbcc5ca)
          }
       }
    }
    leg(V(-.234,.435,.158),V(.234,.435,.158),.013)
    leg(V(-.235,.438,-.152),V(.235,.438,-.152),.013)
 })
}
