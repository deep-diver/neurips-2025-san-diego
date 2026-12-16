// The last row of each motion texture holds the resting eyelids. The
// preceding motion row contains their responses to blinking and smiling.
import {actor,records} from './face-check.mjs'
import {trace,width} from './lid-profile.mjs'
import {writeFile} from 'node:fs/promises'
const {min,max,round}=Math
const encode=(y,k)=>min(255,max(0,round(128+y*k)))
const rows=records.map(({index})=>{
 const head=actor(index)
 const rest=trace(head),blink=trace(head,.42),smile=trace(head,0,.79)
 const out=Buffer.alloc(4*width*2)
 const inside=[Infinity,Infinity]
 rest.forEach((_,x)=>{
   const side=+(x>=width/2)
   inside[side]=min(inside[side],Math.abs(x-width/2))
 })
 for(let x=0;x<width;x++){
   if(!rest[x])continue
   const [hi,lo,coverage]=rest[x],k=x*4,j=k+4*width
   // Fall back to the original fractional closure at the two corners
   // where the upper and lower lid are already in contact.
   for(let i=0;i<2;i++){
     const close=(lo-hi)*(i===0?.824:-.138)
     const a=blink[x]?(blink[x][i]-rest[x][i])/.42:close
     const b=smile[x]?(smile[x][i]-rest[x][i])/.79:0
     out[k+i]=encode(a,8)
     out[k+2+i]=encode(b,32)
   }
   out[j]=encode(hi,12)
   out[j+1]=encode(lo,12)
   out[j+2]=round(255*coverage)
   const inward=Math.abs(x-width/2)-inside[+(x>=width/2)]
   out[j+3]=min(255,round(inward*255/18))
 }
 return out
})
await writeFile('static/people/eyelids.bin',Buffer.concat(rows))
