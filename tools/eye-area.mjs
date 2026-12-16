import {Vector3} from 'three'
export function raster(head,{blink=0,smile=0,jaw=0,yaw=0,scale=2}={}){
 const {index:t,vertices}=head
 const size=176*scale,off=size*size
 const z=new Float32Array(off).fill(-200)
 const part=new Int8Array(off).fill(-1)
 const u=new Float32Array(off),v=new Float32Array(off)
 const w=new Vector3(0,1,0)
 const points=vertices.map(a=>{
    const p=a.p.clone().addScaledVector(a.blink,blink).addScaledVector(a.smile,smile).addScaledVector(a.jaw,jaw)
    p.applyAxisAngle(w,yaw)
    p.x=(p.x+88)*scale;p.y=(42-p.y)*scale
    return p
 })
 for(let k=0;k<t.length;k+=3){
    const A=vertices[t[k]],B=vertices[t[k+1]],C=vertices[t[k+2]]
    if(A.type===3)continue
    const a=points[t[k]],b=points[t[k+1]],c=points[t[k+2]]
    const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y
    const area=dx*ey-dy*ex
    if(area>=-.00001)continue
    const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(size-1,Math.max(a.x,b.x,c.x))
    const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))),y1=Math.min(size-1,Math.max(a.y,b.y,c.y))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       const m=((x-a.x)*ey-(y-a.y)*ex)/area,n=((y-a.y)*dx-(x-a.x)*dy)/area
       if(m<0||n<0||m+n>1)continue
       const d=a.z*(1-m-n)+b.z*m+c.z*n
       const j=y*size+x
       if(d<=z[j])continue
       z[j]=d;part[j]=A.type
       u[j]=A.uv[0]*(1-m-n)+B.uv[0]*m+C.uv[0]*n
       v[j]=A.uv[1]*(1-m-n)+B.uv[1]*m+C.uv[1]*n
    }
 }
 return {z,part,u,v,size,scale}
}
export function visible(view){
 const {part,size,scale,u,v}=view
 const count=[0,0,0,0,0,0,0,0],eye=[0,0]
 let holes=0,peak=0
 const xy=[0,0,0,0],s=1/(scale*scale)
 for(let j=0;j<part.length;j++){
    const x=(j%size)/scale-88,y=42-Math.floor(j/size)/scale
    const surface=part[j]
    if(surface<0){
       if(Math.abs(x)<30&&y> -84&&y<9)holes++
       continue
    }
    count[surface]+=s
    if(surface!==1)continue
    const k=+(x>0);eye[k]+=s
    xy[2*k]+=s*(u[j]-.5)*44
    xy[2*k+1]+=s*(v[j]-.5)*44
    peak=Math.max(peak,y)
 }
 return {eye,peak,count,holes,center:xy.map((x,k)=>x/(eye[k>>1]||1))}
}
