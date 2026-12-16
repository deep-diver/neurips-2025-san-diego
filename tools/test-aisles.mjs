// Use the latest test-browser snapshot. Isolate the people on each
// poster aisle and approach both sides of each end and the centre at
// different speeds and times, then stay in place while everyone passes.
// Optional arguments are a snapshot file, trials, seconds, and a case ID.
import assert from 'node:assert/strict'
import {moduleFor} from '../tests/load.mjs'
import {readFile} from 'node:fs/promises'
const {WorldMap,distance,atPoster,centerZ,centerX,rowLengths}=await moduleFor('src/space.ts')
const {PedestrianFlow}=await moduleFor('src/world/walking.ts')
const {VisitorMotion}=await moduleFor('src/visitor.ts')
const {WalkGraph}=await moduleFor('src/path.ts')
const src=JSON.parse(await readFile(process.argv[2]||'tmp/venues.json'))
const {actors,walls}=src.ground
const trials=process.argv[5]?20:+(process.argv[3]||10)
let blocked=0,paused=0,contacts=0,total=0,max=0,record=[]
const pick=process.argv[5]
const cutoff=+(process.argv[4]||48)
for(let row=0;row<rowLengths.length-1;row++){
 const x=centerX(row)
 for(let col of [0,10]){
   const near=actors.filter(a=>!a.room&&Math.abs(a.x-(x-2.55))<4.2&&Math.abs(a.z-(centerZ(col)-11))<14&&(!a.end||a.radius===.561))
   if(near.filter(a=>a.end).length!==3)continue
   const map=new WorldMap('ground')
   for(let b of walls)if(b.x1<x+2&&b.x2>x-7&&b.z1<centerZ(col)+3&&b.z2>centerZ(col)-25)map.add((b.x1+b.x2)*.5,(b.z1+b.z2)*.5,b.x2-b.x1,b.z2-b.z1,b.height)
   const poses=[1,7,4,0,8]
   for(const s of [0,1])for(const i of poses)for(let n=0;n<trials;n++){
      if(pick&&pick!==[row,col,i,s,n].join('.'))continue
      if(col+i>=rowLengths[row+s])continue
      const target=atPoster((2*row+2+s)*100+col+i)
      if(target.x<x-4||target.x>x-1)continue
      const f=new PedestrianFlow(map,near)
      if(pick)console.log("static",JSON.stringify(f.people.filter(a=>!a.end&&distance(a,target)<2.55).map(a=>[+(a.x-x+2.55).toFixed(3),+(a.z-target.z).toFixed(3)])))
      const g=new WalkGraph(map);g.avoid(f.fixed)
      const hz=[18,30,60][(n+row+col+i)%3]
      const time=(row*535+i*9+col*83+n*7)%23
      const steps=Math.floor(time*hz)
      let eye={x:x-2.55,z:target.z+(i>4?4:-4)}
      let shortest=100,mobile=100,stopped=0
      const rest=f.walkers.map(()=>0)
      for(let j=0;j<steps;j++)f.update(j/hz,{x:0,z:100})
      const v=new VisitorMotion()
      const path=g.route(eye,target)
      f.arrive(eye)
      assert.ok(path,'No path for '+[row,col,i,s,n].join('.'))
      let frame=0
      const pace=n%2?2.873:4.6
      for(;frame<cutoff*hz;frame++){
        if(path.length)v.follow(eye,path,pace,1/hz,f,g)
        f.update(time+frame/hz,eye)
        if(pick&&frame%Math.floor(hz*.5)===0){
          const state=f.walkers.map(w=>[w.x-x+2.55,w.z-target.z,w.speed,w.side,w.avoid,w.brake,w.here.heading].map(q=>+q.toFixed(2)))
          console.log('P',+(frame/hz).toFixed(2),+(eye.x-x+2.55).toFixed(3),+(eye.z-target.z).toFixed(3),JSON.stringify(state))
        }
        for(let a=0;a<f.walkers.length;a++){
          const p=f.walkers[a]
          shortest=Math.min(shortest,distance(p,eye))
          for(let b=a+1;b<f.walkers.length;b++)mobile=Math.min(mobile,distance(p,f.walkers[b]))
          if(Math.hypot(p.vx,p.vz)<.17)rest[a]+=1/hz
          else rest[a]=0
          stopped=Math.max(stopped,rest[a])
        }
      }
      const good=distance(eye,target)<.242&&!path.length
      if(!good)blocked++
      if(stopped>4)paused++
      if(mobile<.492||shortest<.48)contacts++
      if(!good||stopped>4||mobile<.492||shortest<.48){
        const bad=[row,col,i,s,n,hz,+shortest.toFixed(3),+mobile.toFixed(3),+stopped.toFixed(2),distance(eye,target).toFixed(3)]
        if(record.length<21||mobile<.492||shortest<.48||!good)console.log('bad',JSON.stringify(bad))
        record.push(bad)
      }
      max=Math.max(stopped,max)
      total++
   }
 }
}
if(!pick)(await import("node:fs")).writeFileSync("tmp/end-metrics.json",JSON.stringify(record))
console.log({total,blocked,paused,contacts,max})
assert.ok(total>0&&!blocked&&!paused&&!contacts)
