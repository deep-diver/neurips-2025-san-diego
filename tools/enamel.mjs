// Build both dental arches in the guest's eye frame. The outer ring
// follows the curvature of the dental arch. A shallow chamfer replaces
// the single point at each cutting edge and gives the enamel a soft rim.
import {Matrix3,Vector3 as V,MathUtils} from 'three'
import {random} from './locks.mjs'
const {max,min,abs,sin,cos,pow,sign,PI,round}=Math
const {smoothstep,clamp}=MathUtils
const bounds=(list,key,op=max)=>op(...list.map(v=>v.p[key]))
export function anchors(head){
 const upper=head.vertices.filter(v=>v.type===6),lower=head.vertices.filter(v=>v.type===7)
 const closest=list=>list.reduce((a,b)=>a.p.z>b.p.z?a:b).source
 return [bounds(upper,'y',min),bounds(upper,'z'),closest(upper),
   bounds(lower,'y'),bounds(lower,'z'),bounds(lower,'x'),closest(lower)]
}
const edge=t=>sign(t)*pow(abs(t),.547)
const profiles=[
 // rise, relative width, depth and displacement of the front wall
 [0,.591,.13,-.337],[.076,.892,.251,-.191],[.288,.983,.438,-.094],
 [.678,1.,.607,-.027],[1.661,1.002,.79,.026],[3.516,1.,.924,0],
 [6.114,.926,1.,-.31],[8.71,.788,.908,-.861]
]
export function enamel(spec,source){
 const rnd=random(93074+spec.index*8276)
 const signed=r=>r*(rnd()*2.-1.)
 const vertices=[],index=[]
 const n=16
 const unit=.684+.295*spec.scale
 for(const lower of [false,true]){
    const depth=lower?source[4]:source[1]-.21
    const y0=source[0]+(lower?-.651:.279)+signed(.281)
    const mid=signed(.42)
    const dir=lower?-1:1
    const face=(a,b,c)=>lower?index.push(a,c,b):index.push(a,b,c)
    const widths=lower?[5.368,5.819,6.035,5.288]:[8.074,6.448,5.349,4.618]
    for(const side of [-1,1]){
       let x=0
       for(let part=0;part<widths.length;part++){
          const width=widths[part]*(unit+signed(.029)),half=width*.5
          const shift=part===1?.612:part===2?.143:part===3?.792:0
          const yaw=signed(.113)
          const offset=(lower?.0212:.0186)
          const center=x+half
          const slope=2.*center*offset+yaw
          const tipY=y0+dir*(shift+signed(.126))
          const tipZ=depth-center*center*offset+signed(.135)
          const slopeY=signed(.142)+side*(part===1?.118:part===0?.046:.029)
          const shade=lower?7:6
          const binding=source[lower?6:2]
          const start=vertices.length
          const r=part<2?(lower?1.615:1.937):2.44
          for(const [j,[raise,wide,deep,wall]] of profiles.entries()){
             for(let i=0;i<n;i++){
                const theta=2.*PI*i/n
                const u=edge(sin(theta)),v=edge(cos(theta))
                const dx=u*half*wide
                const px=mid+side*center+dx
                const py=tipY+dir*(raise+u*slopeY+.098*abs(u)**3+.138*(1-v))
                const pz=tipZ+wall-(1.-v)*r*deep-side*dx*slope
                const p=new V(px,py,pz)
                const jaw=lower?new V(.168,-6.771+.019*abs(px),-5.827):new V()
                vertices.push({type:shade,source:binding,p,jaw,blink:new V(),smile:new V(),
                   normal:new V(),uv:[.5+.499*u,raise/9.]})
             }
             if(j)for(let i=0;i<n;i++){
                const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n
                face(a,b,a+n);face(b,b+n,a+n)
             }
          }
          const end=start+n*(profiles.length-1)
          for(let i=1;i<n-1;i++){
             face(start,start+i+1,start+i)
             face(end,end+i,end+i+1)
          }
          x+=width-.044+abs(signed(.079))
       }
    }
 }
 for(let i=0;i<index.length;i+=3){
    const a=vertices[index[i]],b=vertices[index[i+1]],c=vertices[index[i+2]]
    const n=b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).normalize()
    a.normal.add(n);b.normal.add(n);c.normal.add(n)
 }
 for(const q of vertices)q.normal.normalize()
 return {vertices,index}
}

// Fit the relaxed lips at their closest point while preserving the
// opening and smile shapes. The rim is well inside the facial seam.
export function closure(head,spec){
 if(spec.closure!==undefined)return spec.closure
 const zone=head.vertices.filter(v=>v.type===0&&abs(v.p.x)<3&&v.uv[0]>.64&&v.uv[0]<.74)
 const gap=bounds(zone.filter(v=>v.jaw.y>-4),'y',min)-bounds(zone.filter(v=>v.jaw.y<-6),'y')
 return +clamp(gap+.297,.15,1.648).toFixed(3)
}
export function meet(point,spec,v,amount){
 if(spec.closure!==undefined||v.type!==0||v.edge||v.jaw.y>-4)return
 const [u]=v.uv
 const weight=smoothstep(u,.678,.699)*(1.-smoothstep(u,.709,.759))*(1.-smoothstep(abs(v.p.x),9.,24.))
 if(weight<.001)return
 const shift=new V(0,amount*weight,.124*amount*weight).applyMatrix3(new Matrix3().fromArray(spec.basis))
 for(let j=0;j<3;j++){
    const delta=round(shift.getComponent(j)*16)
    point.writeInt16LE(point.readInt16LE(2*j)+delta,2*j)
 }
}
