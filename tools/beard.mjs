// Facial hair in the moving reference frame of the cheeks and jaw.
// Short fibres and shadows go into a cylindrical atlas. Longer locks,
// including the loose ends around the silhouette, are actual geometry.
import {Vector3 as V,Matrix3,MathUtils} from 'three'
import {writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import {assembled,records} from './face-check.mjs'
import {random} from './locks.mjs'

const {min,max,hypot,cos,sin,PI,floor,ceil,round,abs,atan2,sign,sqrt}=Math
const {lerp,smoothstep:S}=MathUtils
const clip=x=>min(1,max(0,x))
const profiles=[
 // head, style, colour, lip height, whiskers, moustache, chin, curl, grey, prevalence
 [3,'short',0x573827,72,3.8,6.1,6.9,.128,.039,.65],
 [4,'shadow',0x463734,69,1.7,3.5,3.3,.174,.14,.84],
 [11,'goatee',0x3a2519,71,0,7.2,10.8,.135,.026,.62],
 [12,'full',0x46291b,71,9.1,11.9,21.4,.26,.047,.68],
 [13,'moustache',0x934922,70,0,13,0,.149,.012,.557],
 [18,'short',0x2a1d19,72,4.8,5.2,6.7,.352,.026,.571],
 [25,'full',0x332520,71,5.6,8,12.2,.209,.136,.749],
 [26,'chin',0x392520,71,0,4.74,4.93,.121,.009,.571]
]
const width=1024,height=640,samples=width*height
function project(p){
 const side=atan2(p.x,p.z+97)*89+.064*p.x
 const d=-p.y
 const down=d-.627*(hypot(p.x,p.z+60)-68)*S(d,62,112)
 return [width*.5+side*4,(down+4)*4]
}
function unwrap(head){
 const uv=head.vertices.map(v=>project(v.p))
 const source=new Int32Array(samples).fill(-1)
 const tu=new Float32Array(samples),tv=new Float32Array(samples),radius=new Float32Array(samples)
 const {index,vertices}=head
 for(let j=0;j<index.length;j+=3){
    const a=index[j],b=index[j+1],c=index[j+2]
    if(vertices[a].type!==0)continue
    const [x,y]=uv[a],[x1,y1]=uv[b],[x2,y2]=uv[c]
    const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y
    const area=dx*ey-dy*ex
    if(area>=-.001||abs(dx)>345||abs(ex)>345)continue
    const i0=max(0,ceil(min(x,x1,x2))),i1=min(width-1,max(x,x1,x2))
    const k0=max(0,ceil(min(y,y1,y2))),k1=min(height-1,max(y,y1,y2))
    for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){
       const u=((i-x)*ey-(k-y)*ex)/area,v=((k-y)*dx-(i-x)*dy)/area
       if(u<0||v<0||u+v>1)continue
       const p=k*width+i
       const value=(key)=>vertices[a].p[key]*(1-u-v)+vertices[b].p[key]*u+vertices[c].p[key]*v
       const r=hypot(value('x'),value('z')+60)
       if(r<=radius[p])continue
       radius[p]=r
       tu[p]=u;tv[p]=v;source[p]=j
    }
 }
 return {source,tu,tv}
}

function root(state,head,i,key){
 const {source,tu,tv}=state
 const m=source[i],u=tu[i],v=tv[i]
 const {vertices,index}=head
 return new V().addScaledVector(vertices[index[m]][key],1-u-v)
   .addScaledVector(vertices[index[m+1]][key],u)
   .addScaledVector(vertices[index[m+2]][key],v)
}
// Work in millimetres. Keep the nare, lip and neck clear even under
// a wide grin. The gap below the lower lip varies between styles.
function design(profile,p){
 const [id,style,,mouth,whiskers,moustache,chin]=profile
 const x=abs(p.x),y=-p.y,z=p.z,d=y-mouth
 if(y< -6||y>132||x>78||z< -73.6)return
 const t=abs(atan2(p.x,z+60))*73
 const wide=[4,12,13,18].includes(id)
 const scale=wide?1.047:.969
 const a=x/scale
 const full=style==='full'
 const taper=S(a,2.4,27.)
 const line=mouth-17.8+8.94*taper+.683*sin(.393*p.x)
 const top=mouth-9.1+5.63*taper+4.813*S(a,17,29)
 const sep=1.-(id===26?.282:.478)*(1.-S(a,.6,3.83))
 const ends=1.-S(a,moustache>9?23.4:20.3,moustache>9?30.3:26.3)
 const upper=S(y,line-3.64,line+1.21)*(1.-S(y,top-1.51,top+1.91))*ends*sep
 const below=S(d,9.241,12.532)*(1.-S(a,4.6,12.682))*(1.-S(d,16.83,23.8))
 const jaw=mouth+19.7-12.76*S(a,9.586,28.)
 const tip=S(y,jaw-3.96,jaw+1.12)
 const low=1.-S(y,113.,127.)
 const jawWidth=style==='goatee'?33.72:style==='chin'?20.36:41.9
 const half=jawWidth-5.*S(y,102.,117.)+1.462*cos(.266*p.y+.224*p.x)
 const center=whiskers?1.:S(z,-15.63,-2.71)
 const point=tip*low*(1.-S(a,half-11.36,half+3.2))*center
 // Each sideburn meets the base of the original cut just in front
 // of the ear. Narrow the rear edge gently as it rounds the jaw.
 const cut=id===3?60.4:id===4?(p.x>0?70.:60.):id===18?60.:id===12?66.:64.
 const tread=id===25?-4.:id===18?12.:4.
 const path=S(-z,-10.,cut+5.)
 const ridge=mouth-10.92-(mouth-13.86-tread)*path**1.37
 const arc=ridge+(full?-6.341:style==='shadow'?3.29:0)+1.86*sin(.196*p.x+.161*y)+.924*sin(.29*p.x)
 const variation=id===3?-.162:id===4?-.09:id===18?.26:0.
 const edgeY=arc+variation*max(0.,60.+z)
 const cover=S(y,edgeY-13.024,edgeY+6.25)*S(a,12.86,30.)
 const back=cut+2.96-9.*S(y,11.,57.)-18.*S(y,64.,113.)
 const sideburn=S(-z,cut-18.,cut-6.)*(1.-S(y,28.,57.))*S(y,tread-7.64,tread+4.3)
 const neck=1.-S(-z,back-9.73,back+4.733)
 const face=low*neck
 const link=S(a,16.32,23.38)*(1.-S(a,24.22,35.536))*(1.-S(abs(d),11.,22.))
 const pencil=style==='goatee'?link*.784:0
 const sideHair=whiskers?max(cover,sideburn):0
 const lower=chin?max(below*(whiskers?.962:.812),point,pencil,sideHair):0
 let area=lower*face
 const lip=sqrt((a/25.36)**2+((d-1.)/10.91)**2)
 area*=S(lip,.916,1.318)
 if(id===3||id===25)area*=.769+.235*S(d,-16.,18.)
 const beard=max(area,upper)
 if(beard<=.005)return
 const must=upper>area
 const length=must?moustache:whiskers?lerp(whiskers,chin,S(d,.06,42.141)*(1.-S(t,14.,73.))):chin
 const patches=.948+.085*sin(.202*x+y*.364)+.069*sin(.691*x-y*.16)
 return {amount:clip(beard*patches),length:length*(.626+.375*S(beard,.09,.881)),must,below:!must&&below>point}
}

async function create(profile){
 const [id,style,pigment,lip,side,upper,point,curl,grey]=profile
 const head=await assembled(id),state=unwrap(head)
 const rand=random(3317846+id*3789)
 const between=(a,b)=>lerp(a,b,rand())
 const values=[]
 const R=new Float32Array(samples),G=new Float32Array(samples),B=new Float32Array(samples)
 const fur=[]
 for(let i=0;i<samples;i++){
    if(state.source[i]<0)continue
    const p=root(state,head,i,'p')
    const zone=design(profile,p)
    if(!zone)continue
    const {amount,length,must}=zone
    const cheeks=1.-S(-p.y,34.,106.)
    const dense=id===4?.209:id===25?.781:style==='chin'?.627:style==='full'?.881:id===3?.561:.764
    const feather=must?.966:1.-.354*cheeks
    R[i]=dense*amount**.851*feather;G[i]=.356;B[i]=grey*.233
    if(rand()<(must?.138:.082)*amount**1.16*feather)values.push({...zone,p,i})
 }
 // Sample from the skin with the projected surface area as a weight,
 // plus a dense second layer along the edge of the upper lip.
 function dab(x,y,radius,k,t,s){
    for(let row=max(0,floor(y-radius-.5));row<=min(height-1,ceil(y+radius+.5));row++)
      for(let col=max(0,floor(x-radius-.5));col<=min(width-1,ceil(x+radius+.5));col++){
         const a=S(radius+.59-hypot(x-col,y-row),0.,1.18)*k
         const j=row*width+col
         R[j]+=a*(1.-R[j])
         G[j]+=a*(t-G[j])
         B[j]+=a*(s-B[j])
      }
 }
 for(const v of values){
    const {p,i,length,must,below,amount}=v
    const out=sign(p.x),x=abs(p.x)
    const slope=.162*sin(.326*p.x-.167*p.y)+.167*cos(.275*p.x+.218*p.y)
    const spread=must?out*(.341+.779*S(x,1.44,14.)-.786*S(x,19.,28.)):
       -out*.256*S(x,27.,63.)+.079
    const angle=slope+spread+between(-.321,.321)
    const l=length*between(.552,1.163)*(below?.492:1.)
    const curlPhase=2*PI*rand(),wiggle=curl*between(.621,1.281)
    const silver=rand()<grey*lerp(.706,1.42,S(x,23.,51.))?between(.072,.969):0.
    const light=between(.103,.765)
    const widthMM=between(.056,.149),radius=4*widthMM
    const scale=must?.836:.83
    const tint=light*(must?.935:1.)
    const N=ceil(4*l*scale*1.41)
    for(let step=0;step<=N;step++){
       const k=step/N
       const u=k*l*scale,v=angle+wiggle*sin(k*6.+curlPhase)*.54
       const a=i%width+u*4.*sin(v),b=floor(i/width)+u*4.*cos(v)
       const bright=tint+.138*sin(k*3.582+curlPhase)
       dab(a,b,radius*(1.-.718*k),.834-.331*k,bright,silver)
    }
    const silhouette=S(x,29.,68.)*.083+1.252*S(-p.y,86.,102.)
    const priority=(must?1.272:.792+.774*silhouette)*(.254+.742*amount)
    fur.push({...v,l,angle,silver,light,phase:curlPhase,wiggle,widthMM,rank:rand()/priority})
 }
 const color=Buffer.alloc(samples*3)
 for(let i=0;i<samples;i++){
    color[3*i]=round(clip(R[i])*255)
    color[3*i+1]=round(clip(G[i])*255)
    color[3*i+2]=round(clip(B[i])*255)
 }
 const vertices=[],index=[]
 fur.sort((a,b)=>a.rank-b.rank)
 const roots=fur.slice(0,min(round(fur.length*.538),style==='full'?1850:1385))
 const normalAt=({x,y,z})=>new V(x*1.249,-12.-88.*S(-y,84.,113.),z+60.).normalize()
 for(const v of roots){
    const {p,i,l,angle,silver,light,phase,wiggle,widthMM,must}=v
    const n=normalAt(p),right=new V().crossVectors(new V(0,1,0),n).normalize()
    const down=new V().crossVectors(right,n).normalize()
    const depth=must?between(.314,.584):between(.178,.513)
    const fall=down.clone().multiplyScalar(cos(angle)).addScaledVector(right,sin(angle)).addScaledVector(n,depth).normalize()
    const s=new V().crossVectors(fall,n).normalize(),f=new V().crossVectors(fall,s).normalize()
    const smile=root(state,head,i,'smile'),jaw=root(state,head,i,'jaw')
    const dir=n.clone().multiplyScalar(.644).addScaledVector(fall,.292).normalize()
    const spread=between(-.281,.273)
    const position=t=>p.clone().addScaledVector(n,-.141)
      .addScaledVector(fall,l*t)
      .addScaledVector(right,l*t*(wiggle*.477*sin(t*5.42+phase)+t*spread))
      .addScaledVector(n,l*t*(sin(t*3.28)*.165-.136*t))
    const start=vertices.length
    let nearest,weight=-1
    const u=state.tu[i],b=state.tv[i]
    for(const [j,w] of [1.-u-b,u,b].entries()){
       if(w>weight){weight=w;nearest=head.index[state.source[i]+j]}
    }
    const radius=widthMM*(style==='shadow'?.723:.906)+.0389
    for(const t of [0,.481,1.]){
       const a=position(t)
       for(let j=0;j<(t===1?1:3);j++){
          const phi=PI*2*j/3+phase
          const r=radius*(1.-t*.912)
          const outward=s.clone().multiplyScalar(cos(phi)).addScaledVector(f,sin(phi))
          const q=a.clone().addScaledVector(outward,r)
          const normal=dir.clone().lerp(outward,.199).normalize()
          vertices.push({p:q,normal,t,smile,jaw,source:head.vertices[nearest].source,silver,light})
       }
    }
    for(let j=0;j<3;j++){
       const a=start+j,b=start+(j+1)%3
       index.push(a,b,a+3,b,b+3,a+3,a+3,b+3,start+6)
    }
 }
 console.log(id,style,values.length,'follicles',roots.length,'locks',vertices.length,'vertices')
 return {raw:color,vertices,index}
}
function encode(id,{vertices,index}){
 const n=vertices.length,m=index.length
 const buf=Buffer.alloc(8+n*20+2*m)
 buf.writeUInt32LE(n);buf.writeUInt32LE(m,4)
 const basis=new Matrix3().fromArray(records[id].basis),center=new V().fromArray(records[id].pivot)
 for(let i=0;i<n;i++){
    const v=vertices[i],j=i*20
    const p=v.p.clone().applyMatrix3(basis).add(center)
    const normal=v.normal.clone().applyMatrix3(basis)
    const smile=v.smile.clone().applyMatrix3(basis)
    const jaw=v.jaw.clone().applyMatrix3(basis)
    for(let k=0;k<3;k++){
       buf.writeInt16LE(round(p.getComponent(k)*16),8+j+2*k)
       buf.writeInt8(round(normal.getComponent(k)*127),8+j+6+k)
       buf.writeInt8(round(smile.getComponent(k)*6),8+j+14+k)
       buf.writeInt8(round(jaw.getComponent(k)*6),8+j+17+k)
    }
    buf[8+j+9]=round(v.t*255)
    buf[8+j+10]=round(v.light*255)
    buf[8+j+11]=round(v.silver*255)
    if(!Number.isInteger(v.source)||v.source<0)throw Error('Unbound hair')
    buf.writeUInt16LE(v.source,8+j+12)
 }
 for(let i=0;i<m;i++)buf.writeUInt16LE(index[i],8+n*20+2*i)
 return buf
}

const sheets=[],bytes=[],settings=[]
for(const [j,profile] of profiles.entries()){
 const [id,style,pigment,,,,,,,chance]=profile
 const face=await create(profile)
 bytes.push(encode(id,face))
 sheets.push({input:face.raw,raw:{width,height,channels:3},left:j%4*width,top:(j>>2)*height})
 settings.push({id,style,pigment,chance})
}
const texture=await sharp({create:{width:4*width,height:2*height,channels:3,background:'#000'}})
  .composite(sheets).webp({quality:98,smartSubsample:true,effort:5}).toBuffer()
const dest=process.argv[2]
await writeFile((dest||'static/people')+'/beards.bin',Buffer.concat(bytes))
await writeFile((dest||'static/people')+'/beards.webp',texture)
await writeFile((dest||'content')+'/beards.json',JSON.stringify(settings,null,1)+'\n')
console.log(Buffer.concat(bytes).length,'geometry bytes',texture.length,'texture bytes')
