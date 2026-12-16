import * as T from 'three'
import {WorldMap} from '../space'
import type {Building,Actor,Marker} from './build'
import type {Reception} from './evening'
import type {PedestrianFlow} from './walking'
import {WalkGraph} from '../path'

type Layout={objects:Set<T.Object3D>;actors:Set<Actor>;markers:Set<Marker>;walls:Set<WorldMap['walls'][number]>}
const daytime=new WeakMap<Building,Layout>()

// During the reception the information desk, suspended panels, lounge
// furniture and daytime queue are cleared away together. Mark them at
// construction so the shared shell, lift and streets need no duplicates.
export function duringSessions(b:Building,build:()=>void){
 const main=daytime.get(b)??{objects:new Set(),actors:new Set(),markers:new Set(),walls:new Set()}
 const first=b.root.children.length,actors=b.actors.length,markers=b.markers.length,blocks=b.map.walls.length
 build()
 for(const child of b.root.children.slice(first))main.objects.add(child)
 for(const a of b.actors.slice(actors))main.actors.add(a)
 for(const m of b.markers.slice(markers))main.markers.add(m)
 for(const w of b.map.walls.slice(blocks))main.walls.add(w)
 daytime.set(b,main)
}

export type ReceptionLayout=ReturnType<typeof eveningLayout>
export function eveningLayout(b:Building,build:()=>void){
 const day=daytime.get(b)!
 const rooms=b.map,regular=b.markers.slice()
 const map=new WorldMap('upper')
 for(const w of rooms.walls)if(!day.walls.has(w)){
    map.add((w.x1+w.x2)*.5,(w.z1+w.z2)*.5,w.x2-w.x1,w.z2-w.z1,w.height)
 }
 const first=b.root.children.length,actors=b.actors.length
 b.map=map
 try{build()}finally{b.map=rooms}
 const group=new T.Group()
 group.name='Evening reception'
 group.add(...b.root.children.slice(first))
 b.root.add(group)
 group.visible=false
 const eventActors=b.actors.splice(actors)
 const markers=b.markers.filter(m=>!day.markers.has(m))
 b.markers.splice(0,b.markers.length,...regular)
 const guests=b.actors.filter(a=>!day.actors.has(a)).map(a=>a.room?a:{...a})
 guests.push(...eventActors)
 const graph=new WalkGraph(map)
 // Both walk graphs and avatar populations stay live between visits, so
 // repeated changes of session need neither a geometry rebuild nor a load.
 const mount=(standard:WalkGraph,dinner:PedestrianFlow)=>{
    const flow=b.crowd!
    graph.avoid(dinner.fixed)
    return (e?:Reception)=>{
       b.reception=e
       group.visible=!!e
       for(const g of day.objects)g.visible=!e
       b.crowd=e?dinner:flow
       b.map=e?map:rooms
       b.markers.splice(0,b.markers.length,...(e?markers:regular))
       return e?graph:standard
    }
 }
 return {map,guests,mount}
}
