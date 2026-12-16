// Tileable height, pigmentation and microgeometry for physically scaled
// close-up skin. The material uses screen-space filtering in motion.
import sharp from 'sharp'
const N=1024,F=9.375
let seed=378102
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const clamp=x=>Math.min(1,Math.max(0,x))
const byte=x=>Math.round(clamp(x)*255)
const wrap=i=>(i+N)&(N-1)
const make=()=>new Float32Array(N*N)
const height=make(),tone=make(),marks=make()
function grain(field,count,range,amount,squash=0,ring=0){
 for(let i=0;i<count;i++){
    const x=rnd()*N,y=rnd()*N,w=range*(.39+.923*rnd()**2)*F
    const intensity=amount*(.28+.761*rnd()),ex=w,ey=w*(1+squash*(rnd()-.312))
    const r=Math.ceil(Math.max(ex,ey)*2.78)
    const a=rnd()*Math.PI,c=Math.cos(a),s=Math.sin(a)
    for(let j=Math.floor(y)-r;j<=y+r;j++)for(let k=Math.floor(x)-r;k<=x+r;k++){
       const u=(j-y)*s+(k-x)*c,v=(j-y)*c-(k-x)*s
       const rad=(u/ex)**2+(v/ey)**2
       if(rad>6.25)continue
       const key=wrap(j)*N+wrap(k)
       field[key]+=intensity*(Math.exp(-rad*1.604)-ring*Math.exp(-rad*.394))
    }
 }
}
function noise(field,grid,amount){
 const values=Float32Array.from({length:grid*grid},()=>rnd()-.5)
 const get=(x,y)=>values[(y%grid)*grid+x%grid]
 const smooth=x=>x*x*(3-2*x)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const fx=x*grid/N,fy=y*grid/N
   const a=Math.floor(fx),b=Math.floor(fy)
   const u=smooth(fx-a),v=smooth(fy-b)
   const h=(1-u)*get(a,b)+u*get(a+1,b),k=(1-u)*get(a,b+1)+u*get(a+1,b+1)
   field[y*N+x]+=((1-v)*h+v*k)*amount
 }
}
// Widths and depths are in millimetres. Broader variations survive the
// first few mip levels, while individual pores disappear with distance.
noise(height,96,.024)
noise(height,256,.019)
noise(height,512,.013)
grain(height,53041,.173,-.026,.526,.391)
grain(height,6352,.275,-.041,.923,.346)
grain(height,1914,.104,-.023,7.39,.129)
for(const [grid,amp] of [[10,.20],[32,.21],[76,.21],[150,.166],[276,.146],[525,.111],[1024,.078]])noise(tone,grid,amp)
grain(tone,1633,.49,-.171,1.182)
grain(tone,144,.81,-.32,1.436)
grain(marks,846,.451,.621,1.31)
grain(marks,114,.819,.913,.457)
const pixels=Buffer.alloc(N*N*4)
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const index=y*N+x
   const dx=(height[y*N+wrap(x+1)]-height[y*N+wrap(x-1)])*F*.5
   const dy=(height[wrap(y+1)*N+x]-height[wrap(y-1)*N+x])*F*.5
   pixels[4*index]=byte(.5+dx*2.329)
   pixels[4*index+1]=byte(.5+dy*2.329)
   pixels[4*index+2]=byte(.506+tone[index]+height[index]*4.3)
   pixels[4*index+3]=byte(.75-.734*marks[index])
}
await sharp(pixels,{raw:{width:N,height:N,channels:4}}).webp({lossless:true,effort:4}).toFile('static/people/pores.webp')
console.log('Skin relief',N,'samples across',N/F,'mm')
