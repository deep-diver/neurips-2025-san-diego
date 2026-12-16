// Frame fittings for the 28 synthetic guests, in the standing bind frame.
import {character,people} from './slices.mjs'
import {writeFile} from 'node:fs/promises'
const frames=[]
for(const [i,[name,h]] of people.entries()){
 const {pts}=await character(i)
 const profile=pts.filter(p=>p.y>.881*h&&p.y<h*.958&&Math.abs(p.x)<.069)
 const tip=profile.sort((a,b)=>b.z-a.z)[0]
 const shape=pts.filter(p=>Math.abs(p.y-tip.y)<.035&&Math.abs(p.x)<.092&&p.z>tip.z-.18)
 const l=Math.min(...shape.map(p=>p.x)),r=Math.max(...shape.map(p=>p.x))
 const mid=(r+l)*.5
 const yaw=Math.asin(Math.max(-.314,Math.min(.314,(tip.x-mid)/.121)))
 const top=Math.round((h-tip.y)*1e3)
 const mm=v=>Math.round(1e3*v)
 const y=tip.y+(i===22?.029:.035),z=tip.z+([1,5,22].includes(i)?.002:-.005),x=tip.x-.005*Math.sin(yaw)
 const label=top<93||top>186?'?':''
 console.log(i,label,mm(x),mm(y),mm(z),top,Math.round(yaw*57.3),mm(r-l))
 const width=(h/1.76)*.144
 frames.push([x,y,z,i===22?.031:yaw,width].map(mm))
}
await writeFile('content/glasses.json',JSON.stringify(frames)+'\n')
