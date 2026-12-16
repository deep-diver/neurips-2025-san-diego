import {cmu} from './cmu.mjs'
import {readdir} from 'node:fs/promises'

const list=(await readdir('tmp/gait')).filter(n=>n.endsWith('.amc')&&!n.startsWith('18')&&!n.startsWith('19'))
for(const file of list.sort()){
 const id=file.slice(0,-4)
 const {data}=await cmu(id)
 const rootY=data.map(m=>(m.lhipjoint.y+m.rhipjoint.y)*.5)
 const rootZ=data.map(m=>(m.lhipjoint.z+m.rhipjoint.z)*.5)
 const frames=['l','r'].map(s=>{
   const series=data.map((m,j)=>rootZ[j]-m[s+'tibia'].z)
   return series.reduce((list,v,j)=>{
     if(j>0&&series[j-1]<0&&v>=0)list.push(series[j-1]+v>0?j-1:j)
     return list
   },[])
 })
 const options=[]
 for(let j=1;j<frames[0].length;j++){
    const a=frames[0][j-1],b=frames[0][j],len=b-a
    const right=frames[1].find(f=>a<f&&f<b)
    const delta=rootZ[b]-rootZ[a]
    const height=Math.max(...rootY.slice(a,b))-Math.min(...rootY.slice(a,b))
    const timing=right===undefined?100:Math.abs(right-a-len*.5)
    const drift=Math.abs(data[b].root.x-data[a].root.x)
    const speed=delta/(len/120)
    const upper=data.slice(a,b).map(m=>(m.lhumerus.z-m.lclavicle.z)/m.lhumerus.distanceTo(m.lclavicle))
    const swap=data.slice(a,b).map(m=>(m.rhumerus.z-m.rclavicle.z)/m.rhumerus.distanceTo(m.rclavicle))
    const amp=(Math.max(...upper)-Math.min(...upper)+Math.max(...swap)-Math.min(...swap))*.25
    const score=timing*.1+drift*2+Math.abs(speed-1.28)*.36+Math.abs(height-.04)*7+(a<48||b>data.length-34?.138:0)
    options.push({a,b,len,delta,drift,timing,height,speed,amp,score})
 }
 const op=options.sort((a,b)=>a.score-b.score)[0]
 if(op)console.log(id,op.a,op.b,op.delta.toFixed(3),'vel',op.speed.toFixed(2),'rise',op.height.toFixed(3),'x',op.drift.toFixed(3),'error',op.timing,'arm',op.amp.toFixed(3))
 else console.log(id,'NO WALK',data.length)
}
