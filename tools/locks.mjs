// Strand coverage, melanin variation and longitudinal highlights for
// the arched strips used at the outlines of the hairstyles.
import sharp from 'sharp'
const {floor,round,ceil,sin,cos,min,max,hypot,pow,PI,abs}=Math
const width=128,height=256
export function random(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
export function ribbons(){
 const out=Buffer.alloc(1024*1024*3)
 for(let i=0;i<32;i++){
   const rand=random(18270937+i*17371)
   const row=i>>3,col=i%8
   const between=(a,b)=>a+(b-a)*rand()
   const clip=x=>max(0,min(1,x))
   const fade=x=>clip(x)*clip(x)*(3-2*clip(x))
   const channel=()=>new Float32Array(width*height)
   const density=channel(),tint=channel(),reflection=channel()
   function dab(x,y,r,k,t,s){
      for(let v=max(0,floor(y-r-1));v<=min(height-1,ceil(y+r+1));v++)
        for(let u=max(0,floor(x-r-1));u<=min(width-1,ceil(x+r+1));u++){
           const a=fade((r+.71-hypot(x-u,y-v))/1.28)*k
           const p=v*width+u
           density[p]+=a*(1-density[p])
           tint[p]+=(t-tint[p])*a
           reflection[p]+=(s-reflection[p])*a
        }
   }
   const clump=between(-.18,.18)
   const flow=between(-.24,.24)
   const bow=between(-.28,.28)
   const phase=rand()*PI
   const wave=col%3===0?.197:col%3===1?.061:.121
   const gloss=between(.25,.83)
   const layers=row===3?8+floor(rand()*6):row===2?2+floor(rand()*2):row===1?5:8
   for(let layer=0;layer<layers;layer++){
      const base=row===3?between(-.573,.573):between(-.852,.852)
      const loop=between(0,2*PI)
      const comb=between(-.56,.56)
      const reach=between(.57,.99)
      const filaments=row===3?2+floor(rand()*4):row===2?1+floor(rand()*3):row===1?3+floor(rand()*3):4+floor(rand()*4)
      for(let j=0;j<filaments;j++){
         const dx=between(-.056,.056)
         const curve=between(-.102,.102),offset=between(-.26,.26)
         const pigment=between(.26,.864),shine=pow(rand(),2.5)
         const r=between(.451,.954)*(row===2?1.388:1)
         const lift=between(-.05,.05)
         const end=min(.993,reach+between(-.07,.048))
         const curl=between(.257,.412)
         const freq=between(2.63,3.31)
         for(let q=0;q<end;q+=row===3?.00142:.00216){
            const u=q/end
            const fadeIn=fade(q*22),fadeOut=fade((1-u)*4)
            let x,y
            if(row===3){
               const t=(loop+offset+q*freq*2*PI)
               x=base*.826+dx+q*comb*.256+(curl+curve*.29)*(sin(t)+.19*sin(t*1.85))
               y=.182+.594*u+(curl*.339)*cos(t)+lift
            }else{
               x=base*(.53+.561*q)+clump*(1.-q)
               x+=dx+(flow+offset)*q+comb*q*q*.317
               x+=sin((q+.061*offset)*PI*1.78+phase)*wave+bow*sin(q*PI)
               x+=curve*sin(q*4.391+offset)+.013*cos(q*12.9+loop)
               y=q
            }
            const g=gloss+offset*.16+.085*x
            const sheen=shine*max(.008,1-abs(q-g)*6)**2
            const thickness=r*(.57+.47*fade((1.-u)*3.3))
            dab(64+54*x,y*height,thickness,.931*fadeIn*(.29+.71*fadeOut),pigment,sheen)
         }
      }
   }
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const k=y*width+x,m=3*((row*height+y)*1024+col*width+x)
      const a=density[k]
      const keep=fade(min(x-3,width-4-x)/13)*fade(min(y-4,height-5-y)/13)
      out[m]=round(255*a*keep)
      out[m+1]=round(255*clip(tint[k]/max(a,.01)))
      out[m+2]=round(255*clip(reflection[k]/max(a,.01)))
   }
 }
 return out
}
if(process.argv[1]?.endsWith('/locks.mjs')){
 const raw=ribbons()
 await sharp(raw,{raw:{width:1024,height:1024,channels:3}}).extractChannel('red').png().toFile('tmp/locks.png')
}
