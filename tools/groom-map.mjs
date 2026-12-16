// Stereographic lookup for the surface of a head of hair. Distances
// throughout are in millimetres, with +Z towards the nose in the rest pose.
import {Vector3 as V,Ray} from 'three'
import sharp from 'sharp'
import {surfaces,cast} from './rig-face.mjs'
const {round,min,max,floor,ceil,sqrt,hypot,abs,exp}=Math
const width=960,R=width/2,scale=197,N=width**2
const blank=()=>new Float32Array(N)
const valid=(x,y)=>min(x,y)>0&&max(x,y)<width-1
const project=(x,y,z)=>{
 const d=sqrt(x*x+y*y+z*z)
 const k=scale/max(.01,d+y)
 return [R+k*x,R-k*z,d]
}
function ray(x,y){
 const u=(x-R)/scale,v=(y-R)/scale,k=2/(1+u*u+v*v)
 return new V(k*u,k-1,-k*v)
}
function smooth(layer,range){
 const i1=blank(),i2=blank()
 const steps=Array.from({length:range+1},(_,j)=>exp(-((j/range)**2)*3.27))
 let f=steps[0]
 for(let k=1;k<=range;k++)f+=2*steps[k]
 for(let m=range;m<width-range;m++)for(let n=range;n<width-range;n++){
    const j=m*width+n
    let sum=layer[j]
    for(let a=1;a<=range;a++)sum+=steps[a]*(layer[j+a]+layer[j-a])
    i1[j]=sum/f
 }
 for(let m=range;m<width-range;m++)for(let n=range;n<width-range;n++){
    const j=m*width+n
    let sum=i1[j]
    for(let a=1;a<=range;a++)sum+=steps[a]*(i1[j+a*width]+i1[j-a*width])
    i2[j]=sum/f
 }
 return i2
}
const interpolate=(a,k,u,v)=>(1-v)*((1-u)*a[k]+u*a[k+1])+v*((1-u)*a[k+width]+u*a[k+width+1])
export function headMap(vertices,index,center,tex,isHair,region,hairAt){
 const fronts=new Int32Array(N),rayTest=new Ray(center),exact=new V()
 const cloth=blank(),solid=blank(),root=blank(),RED=blank(),GREEN=blank(),BLUE=blank()
 const {data,info:{width:w,height:h,channels}}=tex
 const coords=vertices.map(({p})=>project(p.x-center.x,p.y-center.y,p.z-center.z))
 for(let j=0;j<index.length;j+=3){
    const i=index[j],k=index[j+1],l=index[j+2]
    const a=vertices[i],b=vertices[k],c=vertices[l]
    if(!region(a))continue
    const [x,y,z]=coords[i],[qx,qy,qz]=coords[k],[rx,ry,rz]=coords[l]
    const ux=qx-x,uy=qy-y,vx=rx-x,vy=ry-y
    const area=ux*vy-uy*vx
    if(abs(area)<.001||max(abs(ux),abs(vx),abs(uy),abs(vy))>211)continue
    const x0=max(0,ceil(min(x,qx,rx))),x1=min(width-1,max(x,qx,rx))
    const y0=max(0,ceil(min(y,qy,ry))),y1=min(width-1,max(y,qy,ry))
    for(let m=y0;m<=y1;m++)for(let n=x0;n<=x1;n++){
       const v=((n-x)*vy-(m-y)*vx)/area,t=((m-y)*ux-(n-x)*uy)/area,u=1-v-t
       if(v<0||t<0||u<0)continue
       const d=z*u+qz*v+rz*t,s=m*width+n
       const coord=r=>a.uv[r]*u+b.uv[r]*v+c.uv[r]*t
       const pixel=channels*(round((h-1)*coord(1))*w+round((w-1)*coord(0)))
       if(channels===4&&data[pixel+3]<100)continue
       const r=data[pixel],g=data[pixel+1],blue=data[pixel+2]
       if(!isHair(a,b,c,u,v,t)||hairAt&&!hairAt(r,g,blue,a,b,c,u,v,t)){
          if(d>solid[s])solid[s]=d
          continue
       }
       if(cloth[s]>d)continue
       fronts[s]=j+1
       cloth[s]=d;RED[s]=r;GREEN[s]=g;BLUE[s]=blue
    }
 }
 for(let k=0;k<N;k++){
   if(cloth[k]&&cloth[k]>=solid[k]-.35)root[k]=1
   else cloth[k]=RED[k]=GREEN[k]=BLUE[k]=0
 }
 const coverage=smooth(root,7),surface=smooth(cloth,7)
 const density=smooth(cloth,2)
 const support=smooth(root,2)
 const color=[RED,GREEN,BLUE].map(layer=>smooth(layer,7))
 function at(v){
    const [x,y]=project(v.x,v.y,v.z)
    if(!valid(x,y))return null
    const a=floor(x),b=floor(y),k=b*width+a
    const sample=d=>interpolate(d,k,x-a,y-b)
    const weight=sample(coverage)
    if(weight<.009)return null
    const normal=v.clone().normalize(),point=normal.clone()
    const d=sample(surface)/weight
    const fine=sample(support)
    let near=sample(density)/max(.01,fine)
    if(fine<.08)near=d
    const rgb=color.map(c=>sample(c)/weight)
    let r=d+.36*min(1.5,max(-1.5,near-d))
    // The scanned meshes have broad triangles. Interpolation in the
    // spherical chart would otherwise suspend the roots above the head.
    if(hairAt){
       rayTest.direction.copy(normal)
       for(const off of [0,1,width,width+1,-width,-1,-2,2,-2*width,2*width]){
          const j=fronts[k+off]-1
          if(j<0)continue
          const hit=rayTest.intersectTriangle(vertices[index[j]].p,vertices[index[j+1]].p,vertices[index[j+2]].p,false,exact)
          if(hit){r=hit.distanceTo(center);break}
       }
    }
    point.multiplyScalar(r).add(center)
    return {point,normal,weight,skin:sample(solid),d:r,rgb}
 }
 function sheet(){
    const out=Buffer.alloc(N*3)
    for(let k=0;k<N;k++){
       if(root[k]){
         out[k*3]=RED[k];out[k*3+1]=GREEN[k];out[k*3+2]=BLUE[k]
       }else if(solid[k]){
         const v=round(solid[k]*.474)
         out[k*3]=v;out[k*3+1]=v+13;out[k*3+2]=v+47
       }else out[k*3]=out[k*3+1]=out[k*3+2]=176
    }
    return sharp(out,{raw:{width,height:width,channels:3}}).jpeg({quality:95})
 }
 return {at,center,sheet,ray}
}
export async function articulated(id){
 const {list,name,y,z}=surfaces(id)
 const {vertices,index}=list[2]
 const center=new V(0,[13,17,12,19][id],[-102,-91,-88,-103][id])
 const map=await sharp('static/people/'+name+'-fine.webp').raw().toBuffer({resolveWithObject:true})
 const head=headMap(vertices,index,center,map,a=>a.type===4,a=>[2,4].includes(a.type)&&a.p.y> -111)
 return {...head,offset:new V(0,y,z),name,n:vertices.length}
}
if(process.argv[1]?.endsWith('/groom-map.mjs')){
 for(const [id,name] of cast.entries()){
    const m=await articulated(id)
    await m.sheet().toFile('tmp/shape-'+name+'.jpg')
    const examples=[new V(0,1,0),new V(0,.76,.65),new V(.98,.16,0),new V(-.47,.922,.12)]
    console.log(id,name,examples.map(q=>m.at(q)?.rgb.map(round).join(',')))
 }
}
