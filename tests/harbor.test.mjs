import {moduleFor} from './load.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

const {island,bridgeLine,islandEdge}=await moduleFor('src/channel.ts')
const {slips,fingers}=await moduleFor('src/berths.ts')
const {towerWall,westX,westZ}=await moduleFor('src/harbor-plan.ts')

test('the island, bridge crest and slopes keep their positions across the channel',()=>{
 assert.equal(bridgeLine.length,146)
 const crest=Math.max(...bridgeLine.map(p=>p.y))
 assert.ok(crest>34&&crest<36)
 for(const [i,p] of bridgeLine.entries()){
   const prev=bridgeLine[i-1]
   if(prev){
     const d=Math.hypot(prev.x-p.x,prev.z-p.z)
     assert.ok(d>4&&d<27)
     assert.ok(Math.abs((prev.y-p.y)/d)<.073)
   }
 }
 assert.ok(Math.min(...island.map(p=>-p.z))>636)
 for(const q of island)assert.ok(Math.abs(islandEdge(q.x)-q.z)<1e-5)
})

test('the arc ends of each tower meet and have the surveyed width',()=>{
 for(const north of [false,true]){
   for(let j=0;j<=70;j++){
     const t=j/70
     const a=towerWall(north,true,t),b=towerWall(north,false,t)
     const w=Math.hypot(westX(a.x)-westX(b.x),westZ(a.z)-westZ(b.z))
     if(!north)assert.ok(w>11.4&&w<13.45)
     else if(j===0||j===70)assert.ok(w<1.46)
     else if(j===35)assert.ok(w>17.8&&w<23.6)
   }
 }
})

test('occupied slips have room between neighbours, pilings and the main walk',()=>{
 const occupied=slips()
 assert.equal(fingers.length,10)
 assert.ok(occupied.length>360)
 const keys=new Set()
 for(const [idx,a] of occupied.entries()){
    assert.ok(!keys.has(a.id));keys.add(a.id)
    const f=fingers[a.row]
    const sine=Math.abs(Math.sin(a.yaw))
    const halfBeam=(a.width+sine*a.length)/2
    const clearance=Math.abs(a.x-f.x)-a.length*.5
    assert.ok(clearance>1.28)
    assert.ok(a.z-halfBeam>f.far)
    assert.ok(a.z+halfBeam<f.near)
    for(let j=idx+1;j<occupied.length;j++){
       const b=occupied[j]
       const dx=Math.abs(a.x-b.x),dz=Math.abs(a.z-b.z)
       if(dx>(a.length+b.length)*.512)continue
       assert.ok(dz>halfBeam+(b.width+Math.abs(Math.sin(b.yaw))*b.length)*.5)
    }
 }
})

test('survey relief covers all bearings and the open Pacific stays below Point Loma',async()=>{
 const {readBasin}=await moduleFor('src/world/ranges.ts')
 const src=await (await import('node:fs/promises')).readFile('static/marina/ranges.bin')
 const data=src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength)
 const {pos,land,slope,faces}=readBasin(data)
 assert.throws(()=>readBasin(data.slice(0,-8)),/relief/)
 const count=pos.length/3
 assert.ok(count>18000&&count<65536)
 assert.ok(land.length===4*count&&slope.length===3*count)
 assert.ok(faces.every(i=>i<count))
 const horizon=new Float32Array(72).fill(-Infinity)
 let water=0,urban=0,forest=0
 for(let i=0;i<count;i++){
    const x=pos[3*i]/.604,z=(pos[3*i+2]+139)/.617,h=(pos[3*i+1]+13.38)/.617
    const radius=Math.hypot(x,z)
    assert.ok(radius>=1679.99&&radius<74000.01)
    assert.ok(h> -410&&h<1900)
    const az=(Math.atan2(x,-z)*180/Math.PI+220+360)%360
    const bin=Math.floor(az/5)
    horizon[bin]=Math.max(horizon[bin],(h-6)/radius)
    if(land[i*4]>121)urban++
    if(land[i*4+1]>64)forest++
    if(land[i*4+2]>180)water++
 }
 assert.ok(horizon.every(Number.isFinite))
 assert.ok(horizon[54]>.009&&horizon[54]<.021)
 assert.ok(horizon[44]<.007)
 assert.ok(horizon[18]>.018)
 assert.ok(water>500&&urban>900&&forest>500)
})

test('the Tenth Avenue waterfront has the open apron, two high booms and an unobstructed cargo berth',async()=>{
 const {craneStations,sheds,freighter,station,mooring,apron}=await moduleFor('src/terminal.ts')
 assert.equal(sheds.length,2)
 for(const [,,x,,height] of sheds)assert.ok(x< -343&&height<16)
 for(const [,z] of sheds)assert.ok(z> -360)
 const booms=craneStations.filter(c=>c.crest>80)
 assert.equal(booms.length,2)
 for(const c of booms){
   assert.ok(c.z>apron(c.x)+85&&c.z< -364)
   const p=station(c.headX,c.headZ,c.crest)
   assert.ok(p.y>40&&p.y<42)
 }
 for(let x=freighter.bow;x<freighter.stern;x+=3){
    assert.ok(mooring(x)+freighter.beam/2<apron(x)-2)
 }
})

test('the far shore retains ten surveyed towers, their equipment and the hotel roofline',async()=>{
 const {readFile}=await import('node:fs/promises')
 const {towers,hotel,groves}=JSON.parse(await readFile('content/shores.json','utf8'))
 const {acrossX,acrossZ}=await moduleFor('src/channel.ts')
 assert.equal(towers.length,10)
 let square=0
 for(const [i,t] of towers.entries()){
    assert.equal(t.length,11)
    assert.ok(t.every(Number.isFinite))
    const [x,z,w,d,yaw,h,u,v,a,b,top]=t
    assert.ok(w>=d&&d>24&&w<80&&yaw>=0&&yaw<=Math.PI)
    if(w/d<1.25)square++
    assert.ok(h>49&&h<52&&top>h+4&&top<h+8)
    assert.ok(2*Math.abs(u)+a<w&&2*Math.abs(v)+b<d&&a>13&&b>9)
    const ax=acrossX(x),az=acrossZ(z)
    assert.ok(ax< -592&&ax> -955&&az< -1930&&az> -2110)
    for(const [xx,zz] of towers.slice(0,i))assert.ok(Math.hypot(x-xx,z-zz)>70)
 }
 assert.equal(square,4)
 assert.equal(hotel.ridge.length,7)
 assert.ok(hotel.caps[0][4]>52&&hotel.caps[0][4]<57)
 for(const [x,z,r,wall,tip] of hotel.caps){
    assert.ok(acrossX(x)> -462&&acrossZ(z)< -1860&&r>3&&tip>wall+8)
 }
 assert.ok(groves.length>75&&groves.some(([,,h])=>h>49))
 for(const p of groves){
    assert.ok(p.every(Number.isFinite))
    assert.ok(p[2]>18&&p[2]<55&&p[3]>2&&p[3]<9)
 }
})

test('the wide shadow tile includes both ends of the coast in all lighting directions',async()=>{
 const {districtProjection,islandBounds}=await moduleFor('src/world/shadow-tile.ts')
 const {OrthographicCamera,Matrix4,Vector3}=await import('three')
 const camera=new OrthographicCamera(),matrix=new Matrix4()
 for(let az=0;az<Math.PI*2;az+=Math.PI/8){
   for(const h of [.026,.1058,.2255,.75,.836,1.34]){
     const sun=new Vector3(Math.sin(az)*Math.cos(h),Math.sin(h),-Math.cos(az)*Math.cos(h))
     districtProjection(camera,sun,matrix)
     assert.ok(camera.near>0)
     for(const x of islandBounds[0])for(const y of islandBounds[1])for(const z of islandBounds[2]){
       const p=new Vector3(x,y,z),q=p.clone().applyMatrix4(matrix)
       for(const n of q.toArray())assert.ok(n>.009&&n<.991)
       const r=p.addScaledVector(sun,1).applyMatrix4(matrix)
       assert.ok(Math.abs(q.x-r.x)+Math.abs(q.y-r.y)<1e-9&&q.z>r.z)
     }
     for(const {x,z} of island){
       const p=new Vector3(x,-10.5,z).applyMatrix4(matrix)
       assert.ok(Math.min(p.x,1-p.x,p.y,1-p.y,p.z,1-p.z)>.029)
     }
   }
 }
})

test('Coronado resort wings and trees stay inland, with a pier reaching the water',async()=>{
 const {hotelWings,tidalGroves,hotelPier,tidalWidth}=await moduleFor('src/tidelands.ts')
 const {islandEdge}=await moduleFor('src/channel.ts')
 assert.equal(hotelWings.length,32)
 assert.equal(hotelWings.filter(w=>w.resort).length,12)
 const setback=(x,z)=>islandEdge(x)-z-tidalWidth(x)
 for(const {x,z,length,depth,angle,index,height} of hotelWings){
    assert.ok(height>5&&height<9)
    const c=Math.cos(angle),s=Math.sin(angle)
    for(const i of [-.5,.5])for(const j of [-.5,.5]){
       const u=i*length,v=j*depth
       assert.ok(setback(x+c*u+s*v,z-s*u+c*v)>4,'wing '+index)
    }
 }
 assert.equal(tidalGroves.length,326)
 for(const tree of tidalGroves)assert.ok(setback(tree.x,tree.z)>.3,'tree '+tree.index)
 assert.equal(hotelPier.length,4)
 const distance=hotelPier.map(p=>p.z-islandEdge(p.x))
 assert.ok(distance[0]<0&&distance[3]>50)
 for(let i=1;i<4;i++)assert.ok(distance[i]>distance[i-1]&&hotelPier[i].y<=hotelPier[i-1].y)
})

test('Tidelands moorings have clear water between boats and stay outside every sailing route',async()=>{
 const {moorings}=await moduleFor('src/tidelands.ts')
 const {islandEdge}=await moduleFor('src/channel.ts')
 const {shipping,shipPosition}=await moduleFor('src/shipping.ts')
 const {crossingAt,crossingDuration}=await moduleFor('src/crossing.ts')
 const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)-.5*(p.length+q.length)
 assert.equal(moorings.length,40)
 for(const a of moorings){
   assert.ok(a.z-islandEdge(a.x)>92)
   for(const b of moorings)if(a.id!==b.id)assert.ok(gap(a,b)>6)
 }
 for(const boat of shipping)for(let t=0;t<1800;t+=4){
   const {x,z}=shipPosition(boat,t)
   for(const fixed of moorings)assert.ok(gap(fixed,{x,z,length:boat.length})>170)
 }
 for(let t=0;t<crossingDuration;t+=.45){
    const {x,z}=crossingAt(t)
    for(const fixed of moorings)assert.ok(gap(fixed,{x,z,length:25})>600)
 }
})
