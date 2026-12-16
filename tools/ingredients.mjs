// Relief materials for the reception and outdoor lunch. All lengths are
// in millimetres. Bake the actual silhouettes, height, ambient accessibility
// and fine surface normals of the ingredients into a common 2K sheet.
import sharp from 'sharp'
import {writeFile} from 'node:fs/promises'
const {max,min,floor,ceil,round,sqrt,sin,cos,hypot,abs,pow,PI}=Math
let seed=928371
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const pick=(...a)=>a[floor(rnd()*a.length)]
const byte=(v)=>max(0,min(255,round(v)))
const sq=u=>u*u
const TAU=2*PI
const N=2048,height=new Float32Array(N*N).fill(-100)
const diffuse=Buffer.alloc(N*N*4),normal=Buffer.alloc(N*N*3)
const geom=[]
const descriptors=[]
const leaf=0,tomato=1,cucumber=2,meat=3,grain=4,rotini=5,cube=6,olive=7,onion=8,sprig=9,pepper=10
function palette(menu,garnish=false){
 const herbs=[sprig,0x577428,3,5,.88]
 if(garnish&&rnd()<.63)return herbs
 if(menu===0){
   const n=rnd()
   if(n<.78)return [leaf,pick(0x9ab456,0x5e913b,0x6e983b,0x77912a,0xb4c35d,0x76943b),17,23,6]
   if(n<.9)return [tomato,0xc93414,11,12,9]
   if(n<.96)return [onion,0xcc87a1,25,18,4]
   return [cube,0xc8823a,6,8,6]
 }
 if(menu===1){
   if(garnish)return [pepper,pick(0xca3b17,0xe7a616,0x4c8522),5,16,3]
   return [meat,pick(0xb66a30,0xba6b29,0xd9924a,0xce813b,0xc4752d),21,36,12]
 }
 if(menu===2){
   if(garnish)return rnd()<.5?[cube,0xdd6613,3,3.5,3.2]:[tomato,0x6f982c,4,4,4]
   return [grain,pick(0xf7e4ab,0xeac880,0xffe096,0xf2ca75,0xf2d385,0xe0b662),1.44,4.57,1.38]
 }
 if(menu===3){
   if(garnish)return [leaf,pick(0xd0ba71,0xf3dfad,0x46691b),2.8,8,1.2]
   return rnd()<.12?[tomato,0xbb2f0d,9,9,8]:[rotini,pick(0xc64d1a,0xc44b1b,0xe26519,0xe17820),6.8,17,6.4]
 }
 const k=rnd()
 if(k<.311)return [tomato,0xc83114,10.7,13,10.4]
 if(k<.483)return [cube,0xfaf0cf,8,9.2,6.7]
 if(k<.784)return [cucumber,0xb8d372,17,13,4]
 if(k<.92)return [olive,0x39232a,8.5,9,7.4]
 return [onion,0xcc88a7,26,16,4]
}
function fill(id,plate){
 const ox=plate?24+400*id:(id%2)*1024+60
 const oz=plate?1640:floor(id/2)*544+8
 const w=plate?396:904,h=plate?396:528
 const unit=plate?1.86:1.68
 const half=w/(2*unit),depth=h/(2*unit)
 const indexes=(x,z)=>ox+x+N*(oz+z)
 const write=(i,level,rgb,c=1)=>{
    if(height[i]>level)return
    height[i]=level
    diffuse[i*4]=byte((rgb>>16)*c)
    diffuse[i*4+1]=byte(((rgb>>8)&255)*c)
    diffuse[i*4+2]=byte((rgb&255)*c)
    diffuse[i*4+3]=255
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i/unit-half,z=j/unit-depth,l=hypot(x,z)
   if(plate)continue
   // A darker layer between the grains prevents white pinholes.
   const mass=2+3.1*(.7+.3*sin(x*.05+z*.067))
   write(indexes(i,j),mass,[0x364721,0x773312,0xd2a748,0x8a250a,0x5e2a13][id],.74+.23*rnd())
 }
 const draw=(x,z,mid,type,color,a,b,u)=>{
    const scale=(plate?.776:1)*(.68+.57*rnd())
    a*=scale;b*=scale;u*=scale
    const angle=rnd()*TAU,c=cos(angle),s=sin(angle)
    const left=(x+half)*unit,top=(z+depth)*unit
    const span=hypot(a,b)*unit+1
    const I=max(0,floor(left-span)),J=max(0,floor(top-span)),U=min(w,ceil(left+span)),V=min(h,ceil(top+span))
    const phase=rnd()*TAU,phase2=rnd()*TAU
    const tilt=.47*(rnd()-.5),factor=.813+rnd()*.264
    const cut=type===tomato&&a>4&&rnd()<.44
    for(let j=J;j<V;j++){
       for(let i=I;i<U;i++){
         let dx=(i-left)/unit,dz=(j-top)/unit
         let p=(c*dx-s*dz)/a,q=(c*dz+s*dx)/b
         if(abs(p)>1.2||abs(q)>1.23)continue
         const k=indexes(i,j)
         let rr=p*p+q*q,col=color,h=0,shade=1,noise=rnd()-.5
         if(type===leaf||type===sprig){
            const fold=sin(7*p+3*q+phase+2.4*cos(6*q+phase2))*sin(q*7+phase2+.91*sin(3.1*p+q))
            if(rr+.19*fold+.09*sin(18*q+phase)>1)continue
            const d=abs(p+.091*sin(q*4))
            const rib=Math.max(0,1-d*17)+.28*max(0,cos((q-d*.694)*26)-.618)*2.64
            h=.33*sin(q*5+phase2)+.37*sin(3.4*p+phase)+.405*fold-.44*abs(q)+.62*d+.09*noise
            shade=.77+.19*(p+q)+.27*rib+.13*fold+.181*noise
         }else if(type===meat){
            const wave=q+.098*sin(p*5.1+phase),row=p+.063*sin(q*6+phase2)
            const edge=pow(row,4)+pow(wave,4)+.068*sin(q*13-4*p)+.079*noise
            if(edge>1)continue
            h=.6*pow(1-edge,.346)+.29*sin(row*5+q)+.224*sin(q*8+phase)+.071*noise
            const fire=sin((q+.18*p+.034*sin(p*6+phase))*8+phase2)
            const rind=fire+.23*noise>.718||edge>.824+noise*.256
            shade=(rind?.528:.982)+.22*h+.247*noise+.082*sin(27*row+phase)
            if(rnd()<.018)shade*=.3
         }else if(type===cube||type===pepper){
            if(type===pepper)p+=.285*sin(2.9*q+phase)
            const e=pow(p,6)+pow(q,6)+noise*.068
            if(e>1)continue
            h=pow(1-e,.38)+.088*noise
            shade=.806+.14*h+.097*p+.135*noise
         }else if(type===onion){
            if(rr>1||rr<.714||q< -.253)continue
            h=1-24*sq(rr-.848)
            shade=rr>.871?.827:1.163
         }else if(type===rotini){
            const f=sin(q*14.67+phase+1.41*p)
            const t=(p+.12*cos(13*q))*(1-.136*f)
            const e=t*t+pow(q,8)
            if(e>1)continue
            h=.679*sqrt(1-e)+.31*f+.09*noise
            shade=.927+.159*f+.211*noise+.178*sin(q+phase2)
         }else if(type===cucumber||cut){
            if(rr>1)continue
            const ring=type===cucumber
            h=.731-.188*pow(rr,6)+.083*noise
            if(ring&&rr>.79){col=0x426b21;h+=.131}
            if(rr<.76){
               const angle=Math.atan2(q,p),radius=sqrt(rr)
               const inside=radius*(.76+.34*cos(3*angle+phase))<.413&&rr>.037
               if(inside){
                  col=ring?0xb0c454:0xeb5c1a
                  h-=.172
                  if(cos(angle*18+rr*7)>.623&&rr>.087&&rr<.347){col=0xf6db85;h+=.117}
               }
               if(!ring&&rr>.551)col=0xfe7844
            }
            shade=.88+.17*noise+.057*sin(15*p+phase)
         }else{
            if(rr>1)continue
            h=sqrt(1-rr)
            shade=.686+.337*h+.104*p+.13*noise
            if(type===olive&&sq(p+.221)+q*q<.055){h*=.218;shade=.371}
         }
         let y=mid+u*(h+tilt*q+.085*p)
         if(plate){
            const dist=hypot(i-w*.5,j-depth*unit)/unit
            if(dist>99.8||y<=1)continue
            y*=max(.248,min(1,(102-dist)/26))
         }
         write(k,y,col,shade*factor)
       }
    }
 }
 const add=(x,z,d,menu,garnish=false)=>{
    let [type,col,a,b,u]=palette(menu,garnish)
    const value=7.2*sin(.061*x+.052*z)+6*cos(.046*z+.037*x)+2.72*cos(z*.163)
    const mid=plate?5+d*(21-.00194*(x*x+z*z))+.347*value:
      9+d*(28.3-11.6*(sq(x/half)+sq(z/depth)))+.768*value
    draw(x,z,mid,type,col,a,b,u)
 }
 const variants=[[0,4,2],[1,2,0],[2,4,1],[3,0,4],[4,1,3]]
 const counts=[711,222,27618,993,683]
 for(let sector=0;sector<(plate?3:1);sector++){
   const menu=plate?variants[id][sector]:id
   const n=round(counts[menu]*(plate?.09:1))
   const g=round([128,216,584,236,110][menu]*(plate?.058:1))
   for(let i=0;i<n+g;i++){
     let x=(2*rnd()-1)*half,z=(2*rnd()-1)*depth
     if(plate){
       const a=(sector+1.43*rnd()-.713)*TAU/3+id
       const r=86*sqrt(rnd())
       x=r*cos(a);z=r*sin(a)
     }
     add(x,z,(i<n?.13+.8*i/n:1.024)+.052*rnd(),menu,i>=n)
   }
 }
 const sample=(x,z)=>height[indexes(min(w-1,max(0,x)),min(h-1,max(0,z)))]
 // A short horizon search estimates the occlusion of each grain by its
 // neighbours. Bake it separately from the moving light in the venue.
 const dirs=Array.from({length:8},(_,i)=>[cos(TAU*i/8),sin(TAU*i/8)])
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const at=indexes(i,j)
   const m=height[at]
   if(m<=-99)continue
   let ambient=0
   for(const [x,z] of dirs){
      let horizon=0
      for(const r of [3,8,21,38]){
         const dh=(sample(round(i+r*x),round(j+r*z))-m)*unit
         if(dh>0)horizon=max(horizon,dh/sqrt(dh*dh+r*r))
      }
      ambient+=horizon*.125
   }
   const occlusion=.933-.529*ambient
   for(let k=0;k<3;k++)diffuse[at*4+k]=byte(diffuse[at*4+k]*occlusion)
   const nx=(sample(i-1,j)-sample(i+1,j))*.448*unit
   const nz=(sample(i,j+1)-sample(i,j-1))*.448*unit
   const inv=1/sqrt(1+nx*nx+nz*nz)
   normal[3*at]=byte(128+127*nx*inv)
   normal[3*at+1]=byte(128+127*nz*inv)
   normal[3*at+2]=byte(128+127*inv)
 }
 // Separate the topological footprint from the high-frequency shading.
 // Distant place settings use the identical material on a coarser mesh.
 const mesh=(name,n,m,radius,depth,ratio,edge,mask=false)=>{
    const surface=[]
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
       const u=i/n*2-1,v=j/m*2-1
       const x=mask?u*sqrt(1-.5*v*v):u,z=mask?v*sqrt(1-.5*u*u):v
       const px=round(w*.5+x*radius*unit),pz=round(h*.5+z*depth*unit)
       const side=round(.68*unit*radius/n)
       let y=0
       for(const a of [-side,0,side])for(const b of [-side,0,side])y+=max(0,sample(px+a,pz+b))/9
       y*=ratio
       if(!plate){
         const r=mask?Math.hypot(x,z):Math.max(Math.abs(x),Math.abs(z))
         y*=Math.min(1,.15+(1-r)*(mask?2.57:6.12))
       }
       if(i===0||i===n||j===0||j===m)y=edge
       surface.push(round(y*100))
    }
    descriptors.push({name,ox:ox+w/2,oz:oz+h/2,n,m,radius,depth,unit,mask,at:geom.length})
    geom.push(...surface)
 }
 if(plate){
   mesh('plate'+id,33,33,101,101,1,0,true)
   mesh('table'+id,11,11,101,101,.92,0,true)
 }else{
   mesh('pan'+id,58,35,268,156,1,1)
   mesh('bowl'+id,23,23,116,116,.879,1,true)
   mesh('spoon'+id,14,18,28,41,.418,0,true)
 }
}
for(let i=0;i<5;i++){fill(i,false);fill(i,true)}
const out='static/materials/food'
await sharp(diffuse,{raw:{width:N,height:N,channels:4}}).webp({quality:92,smartSubsample:true,alphaQuality:96}).toFile(out+'.webp')
await sharp(normal,{raw:{width:N,height:N,channels:3}}).webp({quality:91,smartSubsample:true}).toFile(out+'-normal.webp')
await writeFile(out+'.bin',Buffer.from(new Int16Array(geom).buffer))
await writeFile('content/ingredients.json',JSON.stringify(descriptors)+'\n')
