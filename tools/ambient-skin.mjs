import * as T from 'three'
// Project from a Fibonacci sphere. The mouth cavity and nose have a
// narrower visible hemisphere than the cheek even in fully diffuse light.
export function visibility(vertices,triangles,steps=64,N=256,center=new T.Vector3(0,-27,-4)){
 const length=vertices.length
 const x=new Float32Array(length),y=x.slice(),z=x.slice(),hit=x.slice(),total=x.slice()
 const depth=new Float32Array(N*N)
 const axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),up=new T.Vector3(0,1,0)
 for(let i=0;i<steps;i++){
   const h=1-(i+.5)*2/steps,a=i*2.399963,r=Math.sqrt(1-h*h)
   axis.set(r*Math.cos(a),h,r*Math.sin(a));u.crossVectors(up,axis).normalize();v.crossVectors(axis,u)
   const tx=N*.5-center.dot(u),ty=N*.5-center.dot(v)
   for(let j=0;j<length;j++){
     const p=vertices[j].p
     x[j]=tx+p.dot(u);y[j]=ty+p.dot(v);z[j]=p.dot(axis)
   }
   depth.fill(-1e4)
   for(let j=0;j<triangles.length;j+=3){
     const a=triangles[j],b=triangles[j+1],c=triangles[j+2]
     if(vertices[a].ignore)continue
     const xa=x[a],ya=y[a],dx=x[b]-xa,dy=y[b]-ya,ex=x[c]-xa,ey=y[c]-ya
     const area=dx*ey-dy*ex
     if(area<.008&&(!vertices[a].shell||area>-.008))continue
     const x1=Math.ceil(Math.min(xa,x[b],x[c])),x2=Math.floor(Math.max(xa,x[b],x[c]))
     const y1=Math.ceil(Math.min(ya,y[b],y[c])),y2=Math.floor(Math.max(ya,y[b],y[c]))
     for(let py=y1;py<=y2;py++)for(let px=x1;px<=x2;px++){
        const s=((px-xa)*ey-(py-ya)*ex)/area,t=((py-ya)*dx-(px-xa)*dy)/area
        if(s<0||t<0||s+t>1)continue
        const k=py*N+px
        depth[k]=Math.max(depth[k],z[a]+(z[b]-z[a])*s+(z[c]-z[a])*t)
     }
   }
   for(let j=0;j<length;j++){
     const dot=vertices[j].normal.dot(axis)
     if(dot<=0)continue
     const behind=depth[Math.round(y[j])*N+Math.round(x[j])]-z[j]
     if(behind>Math.min(3,.42/dot+.227))hit[j]+=dot
     total[j]+=dot
   }
 }
 return Array.from(hit,(n,i)=>1-n/Math.max(.0001,total[i]))
}
