// Work in cylindrical coordinates around the scalp, in the bind pose.
// The hairline is measured against the actual opaque strands of each wig.
import sharp from 'sharp'
import {ribbons} from './locks.mjs'
import {cast,surfaces} from './rig-face.mjs'
import {writeFile} from 'node:fs/promises'
const W=1024,H=512,n=W*H,span=360,height=180,vertical=145,zCenter=-95
const density=W/span
const project=p=>{
 const dist=Math.hypot(p.x,p.z-zCenter)
 return {x:W/2+density*100*Math.atan2(p.x,p.z-zCenter),y:density*(vertical-p.y),z:dist}
}
const {abs,max,min,sqrt,floor,ceil,round,hypot,pow,sin,cos,exp}=Math
const clamp=t=>max(0,min(1,t))
const step=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const lerp=(a,b,u)=>a+(b-a)*u
const byte=x=>round(255*clamp(x))
const field=()=>new Float32Array(n)
async function projectScalp(id){
 const {list,name}=surfaces(id)
 const {vertices,index}=list[2]
 const {data,info:{width:w,height:h}}=await sharp('static/people/'+name+'-fine.webp').raw().toBuffer({resolveWithObject:true})
 const guide=vertices.map(v=>project(v.p))
 const skin=field(),hair=field(),heat=field()
 const color=Buffer.alloc(n*3)
 for(let j=0;j<index.length;j+=3){
    const i=index[j],k=index[j+1],l=index[j+2]
    const a=vertices[i],b=vertices[k],c=vertices[l]
    const layer=a.type===4?hair:skin
    if(![2,4].includes(a.type)||a.p.y< -69)continue
    const p=guide[i],q=guide[k],r=guide[l]
    const ux=q.x-p.x,uy=q.y-p.y,vx=r.x-p.x,vy=r.y-p.y
    const area=ux*vy-uy*vx
    if(abs(area)<.001||max(abs(ux),abs(vx))>160)continue
    const x0=max(0,ceil(min(p.x,q.x,r.x))),x1=min(W-1,max(p.x,q.x,r.x))
    const y0=max(0,ceil(min(p.y,q.y,r.y))),y1=min(H-1,max(p.y,q.y,r.y))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       const u=((x-p.x)*vy-(y-p.y)*vx)/area,v=((y-p.y)*ux-(x-p.x)*uy)/area
       if(u<0||v<0||u+v>1)continue
       const d=p.z*(1-u-v)+q.z*u+r.z*v
       const s=y*W+x
       if(layer[s]>d)continue
       const coord=j=>a.uv[j]*(1-u-v)+b.uv[j]*u+c.uv[j]*v
       const pixel=4*(round((h-1)*coord(1))*w+round((w-1)*coord(0)))
       if(data[pixel+3]<105)continue
       layer[s]=d
       if(d+.00005>=max(skin[s],hair[s])){
          for(let q=0;q<3;q++)color[3*s+q]=data[pixel+q]
       }
    }
 }
 const root=new Float32Array(W)
 for(let x=0;x<W;x++){
    let coverage=0
    const dx=(x-W/2)/density
    const top=vertical-lerp(38,-14,step(abs(dx),65,121))
    let deepest=-1
    for(let y=min(H-1,floor(top*density));y>=0;y--){
       const s=y*W+x
       const front=hair[s]>0&&hair[s]>=skin[s]-.51
       coverage=front?coverage+1:max(coverage-1,0)
       if(front)heat[s]=1
       if(coverage===5&&deepest<0)deepest=y+4
    }
    root[x]=deepest
 }
 return {root,skin,hair,heat,color}
}
export {projectScalp}
if(process.argv[1]?.endsWith('/roots.mjs')&&!process.argv.includes('--build')){
 const raw=Buffer.alloc(n*3*4)
 for(let id=0;id<4;id++){
    const {root,color}=await projectScalp(id)
    const samp=[]
    for(let k=0;k<W;k++){
       if(k%32===0)samp.push(round(vertical-root[k]/density))
       if(root[k]<0)continue
       const q=round(root[k])*W+k
       color[3*q]=255;color[3*q+1]=50;color[3*q+2]=70
    }
    console.log(id,samp.join(' '))
    color.copy(raw,n*3*id)
 }
 await sharp(raw,{raw:{width:W,height:4*H,channels:3}}).jpeg({quality:94}).toFile('tmp/scalp.jpg')
}

// Finer hairs grow into the first few millimetres of the hairline.
// Measure across the local hair direction to keep the width at the
// temples consistent with the width across the forehead.
let seed=913817
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function dab(canvas,x,y,width,opacity,tile=false){
 const r=width+.56
 if(!tile&&(x<-2||x>W+2||y<-2||y>H+2))return
 for(let v=ceil(y-r);v<=y+r;v++)for(let u=ceil(x-r);u<=x+r;u++){
    if(!tile&&(u<0||v<0||u>=W||v>=H))continue
    const dist=sqrt((x-u)**2+(y-v)**2)
    const coverage=step(r-dist,0,min(1.46,r))*opacity
    const p=(u&(W-1))+(v&(H-1))*W
    canvas[p]+=coverage*(1-canvas[p])
 }
}
function blur(root,r){
 return root.map((v,i)=>{
   let sum=0,total=0
   for(let j=max(0,i-r);j<min(W,i+r+1);j++){
      if(root[j]<0)continue
      const w=exp(-((j-i)**2)/(r*r*.343))
      total+=w;sum+=w*root[j]
   }
   return total?sum/total:v
 })
}
async function roots(id){
 const {root:raw,skin}=await projectScalp(id)
 const root=blur(raw,12),slopes=blur(root,19)
 const at=x=>slopes[min(W-1,max(x,0))]
 const slope=x=>(at(x+6)-at(x-6))/12
 const line=field(),fine=field(),fluff=field()
 line.fill(72)
 for(let x=0;x<W;x++){
    const y=root[x]
    for(let u=max(0,x-53);u<=min(W-1,x+53);u++)for(let v=max(0,floor(y-52));v<min(H,y+52);v++){
       const i=v*W+u
       line[i]=min(line[i],sqrt((x-u)**2+(y-v)**2))
    }
 }
 for(let i=0;i<line.length;i++)line[i]*=(floor(i/W)<root[i%W]?-1:1)/density
 for(let j=0;j<4310;j++){
    const k=floor(rand()*W)
    const m=slope(k),h=hypot(m,1),x=k,y=root[k]
    const d=1.33+rand()*3.9+4.17*pow(rand(),6)
    const dominance=[.49,.91,.37,.09][id],length=(6+rand()*11)*density
    const scale=lerp(.66,1.14,rand())
    const direction=(x-W/2)/W
    const wave=dominance*2.05*direction+.354*sin(x*.024+id)+.189*sin(x*.098)+(rand()-.5)*.647
    const ring=id===3
    const count=1+floor(3*rand())
    for(let c=0;c<count;c++){
       const reach=d*scale*rand()**.739*density,phase=rand()*4.73
       const fraction=.849+rand()*.294,offsetX=(rand()-.5)*4.31
       const strength=.348+rand()*.486
       const r=.097+.334*rand(),L=length*fraction
       for(let s=0;s<L+reach;s+=.619){
          const t=s/(L+reach)
          const across=ring?1.378*sin(.723*s+phase)+wave*.726*s:s*(wave-.227*t)+sin(t*4.38+phase)*.918
          const height=s-reach+(ring?1.22*cos(.831*s):0)
          const px=x+(across+m*height+offsetX)/h,py=y+(m*across-height)/h
          dab(fine,px,py,r*(.354+.649*step(t,0,.345)),strength*step(t,.019,.27))
       }
    }
 }
 for(let j=0;j<4619;j++){
    const x=floor(rand()*W),y=root[x]+(rand()-.5)*43
    dab(fluff,x,y,.281+.592*rand(),.327*rand())
 }
 const out=Buffer.alloc(n*3)
 for(let i=0;i<n;i++){
    const x=i%W,y=floor(i/W)
    const d=line[i]+.626*sin(x*.118+y*.041)+.387*cos(x*.346+y*.098)
    const edge=step(abs(x-W*.5),W*.5-72,W*.5)
    const above=1-step(y/density,139,168)
    const fade=(1-edge)*above
    const soft=(1-step(d,-3,id===3?6.814:5.154))*.361
    const strand=clamp(fine[i]*1.637+fluff[i]*.632)
    const border=step(d,-7.,-1.)*(1-step(d,6,12))
    const coverage=1-(1-soft)*(1-strand*.85*border)
    out[3*i]=byte(fade*coverage)
    out[3*i+1]=byte(fade*strand*border)
    out[3*i+2]=byte((1-step(d,-9.,2.9))*fade)
 }
 return out
}
function locks(){
 const curl=field(),sheen=field(),under=field()
 // Draw tightly curled locks in clusters with a highlight on a
 // different portion of each strand. All channels wrap on both axes.
 for(let j=0;j<2960;j++){
    const x=rand()*W,y=rand()*H,t=rand()*6.28,r=4+rand()*13
    const count=3+floor(rand()*7)
    const shrink=.49+rand()*.87
    const drift=(rand()-.5)*12
    const light=rand()**2
    dab(under,x,y,r*.99,.23*light)
    for(let k=0;k<count;k++){
       const u=x+rand()*4-2,v=y+rand()*5-2,radius=r*(.74+rand()*.426)
       const end=4.38+rand()*6.71
       const onset=t+rand()*.42
       const wide=.133+rand()*.773
       for(let a=0;a<end;a+=.734/radius){
          const scale=radius*(1-a/end*.336)
          const px=u+scale*cos(onset+a)+drift*a/end
          const py=v+scale*shrink*sin(onset+a)
          const opacity=.763*step(a,0,.382)*(1-step(a,end*.61,end))
          dab(curl,px,py,wide,opacity,true)
          dab(sheen,px,py,wide,opacity*light*pow(.5+.5*cos(onset+a*.828),4),true)
       }
    }
 }
 const out=Buffer.alloc(n*3)
 for(let i=0;i<n;i++){
    out[3*i]=byte(curl[i]*.931+.079*rand())
    out[3*i+1]=byte(sheen[i]*.947+.033*rand())
    out[3*i+2]=byte(under[i]*.929+.066*rand())
 }
 return out
}
function straight(){
 const fine=field(),sheen=field(),volume=field()
 for(let i=0;i<6418;i++){
    const x=rand()*W,y=rand()*H
    const length=98+rand()*311,flow=rand()-.52
    const amp=rand()*5,r=.211+.944*rand(),phase=rand()*3.156
    const glow=rand()**3
    for(let l=0;l<=length;l++){
       const u=l/length,px=x+amp*sin(phase+u*5.127)+flow*l*.119
       const strength=sin(u*Math.PI)
       dab(fine,px,y+l,r,.043+.634*strength,true)
       dab(sheen,px,y+l,r,glow*strength*.869,true)
       if(i%17===0)dab(volume,px,y+l,r*4,.064*strength,true)
    }
 }
 const out=Buffer.alloc(n*3)
 for(let i=0;i<n;i++){
    out[3*i]=byte(fine[i])
    out[3*i+1]=byte(sheen[i])
    out[3*i+2]=byte(volume[i])
 }
 return out
}
if(process.argv[1]?.endsWith('/roots.mjs')&&process.argv.includes('--build')){
 const raw=Buffer.alloc(n*3*8)
 for(let i=0;i<4;i++)(await roots(i)).copy(raw,n*3*i)
 locks().copy(raw,n*3*4)
 straight().copy(raw,n*3*5)
 ribbons().copy(raw,n*3*6)
 await sharp(raw,{raw:{width:W,height:8*H,channels:3}}).webp({lossless:true,effort:4}).toFile('static/people/roots.webp')
}
