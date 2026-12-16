// Use the production floor and crowd snapshot taken by test-browser. Advance
// time without drawing so long journeys are reproducible even on a slow GPU.
// Arguments are journeys per level, frequency in Hz and scenario seed.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {moduleFor} from '../tests/load.mjs'

const {WalkGraph}=await moduleFor('src/path.ts')
const {PedestrianFlow}=await moduleFor('src/world/walking.ts')
const {VisitorMotion}=await moduleFor('src/visitor.ts')
const {WorldMap,distance,atPoster,destinations,rowLengths,random}=await moduleFor('src/space.ts')
const {booths}=await moduleFor('src/exhibitors.ts')
const scene=JSON.parse(await readFile('tmp/venues.json','utf8'))
const cases=+process.argv[2]||18,fps=+process.argv[3]||30,rng=random(+process.argv[4]||36733)
for(const [floor,{actors,walls}] of Object.entries(scene)){
 const map=new WorldMap(floor)
 const poses=Object.fromEntries(Object.entries(destinations).filter(([,p])=>p.floor===floor))
 const main=Object.keys(poses)
 for(const b of walls)map.add((b.x1+b.x2)/2,(b.z1+b.z2)/2,b.x2-b.x1,b.z2-b.z1,b.height)
 const flow=new PedestrianFlow(map,actors),graph=new WalkGraph(map),visitor=new VisitorMotion()
 graph.avoid(flow.fixed)
 let time=0,metres=0,closest=Infinity,stop=0
 const dt=1/fps
 if(floor==='ground'){
   for(const [j,n] of rowLengths.entries())for(let k=0;k<n;k++)for(let side=1;side<=2;side++){
      const no=100*(2*j+side)+k
      poses['p'+no]=atPoster(no)
   }
   for(const {aim,key} of booths)poses['b'+key]=aim
 }
 const names=Object.keys(poses)
 const pick=()=>names[Math.floor(rng()*names.length)]
 const pairs=floor==='ground'?
   [['lobby','expo'],['expo','b1533'],['b1533','p3610'],['p3610','A'],['A','lobby'],['lobby','posters'],['city','lobby'],['expo','city'],['city','p3610']]:
   [['sails','promenade'],['promenade','bayfront'],['bayfront','fifth'],['fifth','bridge'],['bridge','mezzanine'],['promenade','mezzanine'],['mezzanine','terrace'],['promenade','terrace'],['terrace','park'],['park','pier'],['pier','shell'],['shell','promenade'],['pier','sails'],['B','C'],['D','E'],['stairs','pier'],['terrace','stairs']]
 while(pairs.length<cases){
   const a=pick(),b=rng()<.28?main[Math.floor(rng()*main.length)]:pick()
   if(a!==b)pairs.push([a,b])
 }
 for(const [start,end] of pairs){
   const eye={...poses[start]},goal=poses[end],path=graph.route(eye,goal)
   const msg=floor+' '+start+' to '+end
   assert.ok(path,msg)
   const speed=rng()<.2?4.6:2.873
   flow.arrive(eye);visitor.reset()
   let waited=0
   for(let i=0;path.length&&i<fps*340;i++){
     const prev={x:eye.x,z:eye.z}
     if(!visitor.follow(eye,path,speed,dt,flow,graph))break
     flow.update(time,eye)
     time+=dt
     const step=distance(eye,prev)
     assert.ok(step<=speed*dt+.0001,msg+' exceeds speed limit')
     waited=step<.0001?waited+dt:0
     stop=Math.max(stop,waited)
     metres+=step
     for(const q of flow.walkers)closest=Math.min(closest,(q.x-eye.x)**2+(q.z-eye.z)**2)
     assert.ok(waited<2.58,msg+' blocked at '+JSON.stringify(eye))
     assert.ok(map.free(eye,.269)&&flow.fixed.clear(eye,.48),msg+' collision')
   }
   assert.ok(!path.length&&distance(eye,goal)<.242,msg+' missed target')
 }
 assert.ok(closest>=.48**2,'intersected a moving pedestrian')
 console.log(floor,pairs.length,'trips',Math.round(metres),'metres, closest approach',
  Math.sqrt(closest).toFixed(3),'m, longest pause',stop.toFixed(3),'s')
}
