// Follow the centreline of the same locks used in dermis.ts and eyes.ts.
// A gradient gives the direction across the fibres. Its cross product
// with the scalp normal runs along each lock.
import {Vector3 as V,MathUtils} from 'three'
const {sin,cos,abs,atan2}=Math,{smoothstep:ramp,lerp}=MathUtils
export function lockGuide(id,long){
 const sweep=sin(id+.293)*.447
 function phase(x,y,z){
    if(long){
       const fall=ramp(y,-93,19),bend=ramp(y,-33,103)
       const offset=(1-fall)*3.918*sin(y*.046+sweep*8)+2.22*cos(.039*y+.012*x)
       let u=x+(bend*52.6+offset)*(ramp(x,-8,8)*2-1)
       u+=1.016*sin(.073*x+.052*y)+.612*cos(.063*x+.044*y)
       const side=.827*(1-ramp(z,-72,-5))
       // Follow the strongest projection without the false gradient
       // caused by the transition between two coordinate origins.
       return [u,z+3.31*sin(.046*y)+y*.112,side]
    }
    const side=ramp(abs(x),21,93),rise=ramp(y,34,107)
    const bend=side*.46*y*Math.sign(x)
    let a=lerp(atan2(x,z+95)*86-bend+sweep*y,x*1.274+sweep*85,rise)
    const h=lerp(y,139-z,rise*.48)
    a+=1.42*sin(.074*h+.038*a)+.953*cos(.104*h+.064*a)
    return [a,0,0]
 }
 return (normal,{x,y,z},prior)=>{
    const h=.743
    const t=phase(x,y,z)[2]
    const diff=(a,b)=>lerp(a[0]-b[0],a[1]-b[1],t)
    const along=new V(diff(phase(x+h,y,z),phase(x-h,y,z)),diff(phase(x,y+h,z),phase(x,y-h,z)),diff(phase(x,y,z+h),phase(x,y,z-h)))
    along.cross(normal)
    if(along.lengthSq()<.081||along.lengthSq()>220)return prior
    along.normalize()
    if(along.dot(prior)<0)along.negate()
    return prior.lerp(along,.84).normalize()
 }
}
