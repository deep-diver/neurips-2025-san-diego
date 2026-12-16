import test from 'node:test'
import assert from 'node:assert/strict'
import {moduleFor} from './load.mjs'
const {VisitorMotion}=await moduleFor('src/visitor.ts')
const {WorldMap,distance}=await moduleFor('src/space.ts')
const {WalkGraph}=await moduleFor('src/path.ts')
const {PedestrianFlow}=await moduleFor('src/world/walking.ts')
const bystander=(x,z)=>({x,z,seed:0,action:'stand',yaw:0,skin:1})
const moving=(x,z,end,seed=0)=>({x,z,yaw:Math.atan2(end.x-x,end.z-z),action:'walk',end,seed,radius:.82,skin:2,size:1})
test('A visitor can pass someone standing directly on the line of travel without turning the camera',()=>{
 for(const hz of [18,30,60,120]){
   const map=new WorldMap('upper'),visitor=new VisitorMotion()
   const f=new PedestrianFlow(map,[bystander(0,0),bystander(0,2.14),bystander(-.72,-2.41)])
   const p={x:-4,z:0},dt=1/hz
   for(let i=0;i<4*hz;i++){
     visitor.advance(p,2.17*dt,0,dt,f)
     for(const a of f.people)assert.ok(distance(p,a)>.49)
   }
   assert.ok(p.x>3.27&&Math.abs(p.z)<1.26)
   map.add(p.x+.41,p.z,.244,10)
   const prev={...p}
   for(let i=0;i<hz;i++)visitor.advance(p,.15,0,dt,f)
   assert.ok(distance(p,prev)<.02)
 }
})
test('Navigation shortcuts clear a stationary conversation and still connect through a doorway',()=>{
 const map=new WorldMap('upper'),g=new WalkGraph(map),visitor=new VisitorMotion()
 map.add(-2.3,0,2.4,.15)
 map.add(2.3,0,2.4,.15)
 const f=new PedestrianFlow(map,[bystander(0,2.35),bystander(-.75,2.61),bystander(0,-1.97)])
 const p={x:0,z:6.1},dest={x:.03,z:-5.2}
 assert.equal(g.route(p,dest).length,1)
 g.avoid(f.fixed)
 const route=g.route(p,dest)
 assert.ok(route.length>=3)
 for(const target of route){
   assert.ok(f.fixed.line(p,target,.49))
   for(let i=0;i<550&&distance(p,target)>.014;i++){
      const k=Math.min(1,2.87/30/distance(p,target))
      visitor.advance(p,k*(target.x-p.x),k*(target.z-p.z),1/30,f,target)
   }
   assert.ok(distance(p,target)<.016)
 }
})
test('Both head-on and crossing encounters preserve personal space at different frame rates',()=>{
 for(const hz of [17,24,30,60,90]){
   const map=new WorldMap('upper')
   const f=new PedestrianFlow(map,[moving(-9,0,{x:9,z:0},1.91),moving(1,9,{x:1,z:-9},5.4)])
   const v=new VisitorMotion(),p={x:6,z:-.82},dt=1/hz
   f.update(0,p)
   for(let i=1;i<=hz*5;i++){
     const prev={...p}
     v.advance(p,-2.17*dt,0,dt,f)
     f.update(i*dt,p)
     assert.ok(distance(p,prev)<=2.171*dt)
     for(const w of f.walkers)assert.ok(distance(p,w)>.49)
   }
   assert.ok(p.x< -3.2)
 }
})
test('On a cut to a viewpoint, leave landing room and restart on a valid pose',()=>{
 const f=new PedestrianFlow(new WorldMap('upper'),[moving(-9,0,{x:9,z:0},2)])
 const w=f.walkers[0],p={x:w.x,z:w.z}
 f.arrive(p)
 assert.ok(distance(p,w)>1)
 assert.ok(w.phase>0&&Math.abs(w.phase*w.stride-w.travel)<.000001)
})

test('A sidestep preserves an unobstructed way back to the original aisle',()=>{
 const map=new WorldMap('upper')
 const f=new PedestrianFlow(map,[moving(-9,0,{x:9,z:0},1.5),bystander(-2,-1.51)])
 const w=f.walkers[0]
 for(let i=0;i<=720;i++){
   const p=i<148?{x:-3.17,z:-.76}:{x:15,z:2}
   f.update(i/60,p)
   const home=w.lane.point(w.travel,{})
   assert.ok(f.fixed.line(home,w,.553))
   assert.ok(f.fixed.clear(w,.553))
 }
 assert.ok(w.travel>12&&Math.abs(w.side)<.08)
})
test('An occupied waypoint can be bypassed without writing temporary people into the permanent graph',()=>{
 const map=new WorldMap('upper'),g=new WalkGraph(map)
 const a={x:0,z:-4},goal={x:0,z:5},guard={x:0,z:0}
 const path=g.bypass(a,goal,[guard])
 assert.ok(path.length>1)
 assert.deepEqual(g.route(a,goal),[goal])
 const p={...a}
 for(const q of path){
    const steps=Math.ceil(distance(p,q)*60),origin={...p}
    for(let i=1;i<=steps;i++){
      p.x=origin.x+(q.x-origin.x)*i/steps
      p.z=origin.z+(q.z-origin.z)*i/steps
      assert.ok(distance(p,guard)>.51)
    }
 }
})

test('People round a narrow end panel without walking through someone reading a poster',()=>{
 for(const hz of [18,30,60,90]){
   const map=new WorldMap('ground')
   const a=moving(-38.78,-27.88,{x:-38.78,z:-9.004},7.126)
   a.radius=.561
   const flow=new PedestrianFlow(map,[a])
   const target={x:-39.41,z:-10.61},walker=flow.walkers[0]
   let arc=false,previous={...walker.here},length=0
   flow.update(0,target)
   for(let i=1;i<=hz*59;i++){
     flow.update(i/hz,target)
     const step=distance(previous,walker)
     assert.ok(step<1.65/hz,'a turn must keep the same stride')
     assert.ok(distance(target,walker)>.524)
     if(walker.here.curve&&walker.z> -16&&walker.z< -11.7)arc=true
     length+=step
     previous.x=walker.x;previous.z=walker.z
   }
   assert.ok(arc&&length>54)
 }
})
test('Accessibility extends beyond the reading mark at both ends of each poster aisle',async()=>{
 const {readingSpace,atPoster,rowLengths}=await moduleFor('src/space.ts')
 for(const [i,n] of rowLengths.entries())for(let j=0;j<n;j++)for(let side=1;side<=2;side++){
    const q=atPoster(100*(i*2+side)+j)
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6
      assert.ok(readingSpace({x:q.x+.657*Math.cos(a),z:q.z+.657*Math.sin(a)}))
    }
 }
})

test('A guided observer can back out of a tight group at the K23 aisle without circling',()=>{
 const people=[[113.703117,-20.355815],[115.090691,-20.467818],[113.069006,-19.63077],[113.64061,-21.173254]]
 for(const hz of [18,30,60,90]){
   const map=new WorldMap('ground'),g=new WalkGraph(map),visitor=new VisitorMotion()
   const flow=new PedestrianFlow(map,[])
   map.add(108.58,-19.2455,5.996,.167)
   for(const [x,z] of people)flow.fixed.add({x,z})
   // Hold the oncoming pedestrian at the pinch point. Their neighbour
   // and the conversation behind the viewer obstruct both shoulders.
   flow.walkers.push({x:114.562084,z:-20.662641,vx:0,vz:0})
   g.avoid(flow.fixed)
   const p={x:114.069004,z:-20.706364},goal={x:114.8,z:-16.26}
   const path=[{x:114.38,z:-20.26},goal]
   let count=0
   while(path.length&&count++<hz*4){
      const prev={...p}
      visitor.follow(p,path,2.873,1/hz,flow,g)
      assert.ok(distance(p,prev)<=2.874/hz)
      assert.ok(flow.fixed.clear(p,.49))
      assert.ok(distance(p,flow.walkers[0])>=.49)
   }
   assert.ok(distance(p,goal)<.045,'expected a short detour at '+hz+'Hz')
 }
})
