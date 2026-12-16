// Measure the final quantised skin, including welded seams and shoe soles.
import {readFile} from 'node:fs/promises'
import {DataUtils} from 'three'
import {character} from './slices.mjs'

const [bin,records]=await Promise.all([readFile('static/people/walking.bin'),
 readFile('content/walkers.json','utf8').then(JSON.parse)])
let offset=0
function scanClip(c,rec){
 const {pts,tri}=c
 const rows=73*16*16
 const data=Float32Array.from(new Uint16Array(bin.buffer,bin.byteOffset+offset,rows),DataUtils.fromHalfFloat)
 offset+=rows*2
 const weights=bin.subarray(offset,offset+pts.length*8)
 offset+=weights.length
 if(weights.length!==rec.vertices*8||!data.every(Number.isFinite))throw Error('Skin data for '+c.name)
 const posed=new Float32Array(pts.length*3)
 const lengths=new Float32Array(tri.length),ends=new Uint16Array(tri.length)
 for(let i=0;i<tri.length;i++){
   ends[i]=tri[i%3===2?i-2:i+1]
   lengths[i]=pts[tri[i]].distanceTo(pts[ends[i]])
 }
 let worst=0,where,lowest=2,highest=-2,air=-2,wide=0,delta=0
 for(let f=0;f<72;f++){
   const row=(f+1)*256,feet=[1,1]
   for(let j=0;j<pts.length;j++){
     const p=pts[j],b=j*8
     let x=0,y=0,z=0,sum=0
     for(let a=0;a<4;a++){
        const w=weights[b+a+4]
        if(w===0)continue
        sum+=w
        const m=row+weights[b+a]*16
        x+=w*(data[m]*p.x+data[m+4]*p.y+data[m+8]*p.z+data[m+12])
        y+=w*(data[m+1]*p.x+data[m+5]*p.y+data[m+9]*p.z+data[m+13])
        z+=w*(data[m+2]*p.x+data[m+6]*p.y+data[m+10]*p.z+data[m+14])
     }
     if(sum!==255||!Number.isFinite(x+y+z))throw Error('Incorrect weight '+j)
     x/=sum;y/=sum;z/=sum
     const side=p.x>0?0:1
     feet[side]=Math.min(feet[side],y)
     posed[j*3]=x;posed[j*3+1]=y;posed[j*3+2]=z
   }
   const floor=Math.min(...feet)
   lowest=Math.min(lowest,floor);highest=Math.max(highest,floor);air=Math.max(air,...feet)
   for(const side of [0,1])delta=Math.max(delta,Math.abs(feet[side]-(.0015+rec.feet[f][side*3+2]*.001)))
   for(let j=0;j<tri.length;j++){
      const u=tri[j]*3,v=ends[j]*3
      const dx=posed[u]-posed[v],dy=posed[u+1]-posed[v+1],dz=posed[u+2]-posed[v+2]
      const stretch=Math.sqrt(dx*dx+dy*dy+dz*dz)-lengths[j]
      if(stretch>worst){worst=stretch;where=[f,...pts[tri[j]].toArray().map(x=>Math.round(x*1000))]}
      if(stretch>.037)wide++
   }
 }
 const mm=v=>Math.round(v*1000)
 return {i:rec.i,min:mm(lowest),max:mm(highest),lift:mm(air),delta:mm(delta),stretch:mm(worst),wide,where:where.join('@')}
}
const stats=[]
for(const rec of records)stats.push(scanClip(await character(rec.i),rec))
if(offset!==bin.byteLength)throw Error('Unexpected binary length')
console.table(stats)
for(const s of stats){
 if(s.min<0||s.max>4||s.lift<18||s.lift>110||s.delta>4||s.stretch>40)
    throw Error('Foot contact or surface distortion in walking mesh '+s.i)
}

// The gesturing characters have different buffers, joint counts and
// inverse binds. Evaluate what actually goes to WebGL for every shoe.
const motions=JSON.parse(await readFile('src/world/motion.json','utf8'))
const total=Math.max(...Object.values(motions).map(([a,n])=>a+n))
const [first,count]=motions.walk
const footwear=[]
for(const name of ['sam','maya','harper','jordan']){
  const data=await readFile('static/people/'+name+'.bin')
  let offset=0
  const take=(Ctor,n)=>{
     const a=new Ctor(data.buffer,data.byteOffset+offset,n)
     offset+=(a.byteLength+3)&~3
     return a
  }
  const palette=Float32Array.from(take(Uint16Array,896*total),DataUtils.fromHalfFloat)
  for(const lod of ['medium','distant','close']){
    const [length,indices]=take(Uint32Array,2)
    const pos=take(Float32Array,length*3)
    take(Int8Array,length*3);take(Uint16Array,length*2)
    const ids=take(Uint8Array,length*4),joint=take(Uint8Array,length*4),weight=take(Uint8Array,length*4)
    take(Uint16Array,indices)
    const soles=Array.from({length},(_,i)=>i).filter(i=>ids[4*i+3]===5)
    const floor=[]
    for(let f=first;f<first+count;f++){
      let y=Infinity
      for(const j of soles){
        let sy=0,n=0
        for(let k=4*j;k<4*j+4;k++){
          const m=f*896+joint[k]*16
          sy+=weight[k]*(pos[3*j]*palette[m+1]+pos[3*j+1]*palette[m+5]+pos[3*j+2]*palette[m+9]+palette[m+13])
          n+=weight[k]
        }
        y=Math.min(y,sy/n)
      }
      floor.push(y)
    }
    const min=Math.min(...floor),max=Math.max(...floor)
    footwear.push({name,lod,soles:soles.length,min:+(1000*min).toFixed(2),max:+(1000*max).toFixed(2)})
  }
  if(offset!==data.length)throw Error('Mismatched rig size for '+name)
}
console.table(footwear)
for(const s of footwear)if(!s.soles||!Number.isFinite(s.min+s.max)||s.min< -2||s.max>(s.lod==='distant'?10:4))
   throw Error('Shoe contact for '+s.name+' at '+s.lod+' detail')
