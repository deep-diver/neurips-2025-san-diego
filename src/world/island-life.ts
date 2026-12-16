import {ShoreWalk} from './shore-walk'
import {Lane} from './walking'
import {acrossX as X,acrossZ as Z,islandEdge,resortWidth} from '../channel'
import {seaLevel} from '../seafront'
import {landingDeck} from '../crossing'
import strides from './strides.json'
import motions from './motion.json'
import {random} from '../space'
const pi=Math.PI,ground=seaLevel+1.73
type Visitor={
 x:number;y:number;z:number;yaw:number;size:number;family:number;shade:number;aboard:boolean;
 start:number;count:number;period:number;phase:number;lane?:Lane;trail?:ShoreWalk;pace:number
}

// Separate from the navigable convention crowd. The ramps, observation
// pier and the beach use different grade profiles. Boat coordinates remain
// local so passengers and their deck contact patches rise with the tide.
export function islandLife(){
 const r=random(6651),people:Visitor[]=[]
 const add=(x:number,y:number,z:number,yaw:number,clip:keyof typeof motions='idle',aboard=false)=>{
   const family=Math.floor(4*r())
   const size=(aboard?1:.735)*(.943+.094*r())
   const [start,count,period]=motions[clip]
   const q:Visitor={x,y,z,yaw,size,family,shade:Math.floor(r()*20),aboard,start,count,period,phase:r(),pace:.846+.119*r()}
   people.push(q)
   return q
 }
 const on=(x:number,z:number,yaw:number,action:keyof typeof motions,y=landingDeck+.014)=>add(x,y,z,yaw,action,true)
 for(const side of [-1,1]){
   on(-1.581,side*.689,side<0?pi:0,'considering')
   on(-.657,side*.691,side<0?pi:0,'relaxed')
   on(-4.481,side*1.714,side<0?pi+.18:.32,'idle')
   on(4.893,side*1.54,side<0?pi-.44:.69,'idle')
 }
 on(-2.515,.679,.38,'listening')
 on(-1.572,1.751,pi-.64,'talk')
 on(3.749,.177,.419,'discussion')
 on(3.893,1.147,pi+.12,'idle')
 on(-7.101,1.153,-.672,'idle',1.435)
 on(-6.15,-.612,-2.94,'talk',1.449)
 const process=(a:number,b:number,u:number,v:number,height:number,width:number,n:number)=>{
   const x=X(a),z=Z(b),end={x:X(u),z:Z(v)},yaw=Math.atan2(end.x-x,end.z-z)
   const lane=new Lane({x,z,end,yaw,action:'walk',skin:0,style:1,radius:width,seed:1})
   for(let j=0;j<n;j++){
     const p=add(x,height,z,yaw,'walk')
     p.lane=lane
     p.phase=(j+.117*r())/n*2*lane.half
     p.pace=.846
   }
 }
 process(341,-1148.66,398.1,-1111.91,seaLevel+1.555,.528,12)
 process(408.71,-1109.252,440.14,-1109.962,seaLevel+1.551,.457,6)
 for(const [a,b,heading] of [[418,-1106.7,.1],[420,-1106.73,-.542],[432,-1112.81,3.54],[412,-1112.29,2.933],
   [439,-1107.179,.226],[438,-1112.94,-2.381],[403.33,-1109.23,2.74],[401.287,-1108.91,1.775]]){
    add(X(a),seaLevel+1.553,Z(b),heading)
 }
 for(let j=0;j<9;j++){
   const a=390.547+j*1.542
   add(X(a),seaLevel+.551,Z(-1082.879+j%2*1.861),-.373+.736*r(),j%3?'idle':'talk')
 }
 const beach=[303.56,313.118,321.636,326.573,333.913,362.14,368.019,385.741,398.165,416.782]
 for(const [j,a] of beach.entries()){
   const t=j%4===0?.779:j%4===1?.552:.386+.308*r()
   const f=r()*pi
   for(let n=0;n<(j%3===0?3:2);n++){
     const h=f+(n-1)*2.4
     const x=X(a)+.522*Math.sin(h),u=t+.051*Math.cos(h)
     const y=ground-.073-2.221*((u+.019)/1.258)**1.139
     const z=islandEdge(x)-resortWidth(x)*(1-u)
     add(x,y,z,h+pi,n===1?'discussion':'idle')
   }
 }
 for(let j=0;j<24;j++){
   const x=X(269+r()*187)
   add(x,ground+.009,islandEdge(x)-resortWidth(x)-.921-r()*1.323,(r()-.36)*pi)
 }
 // West of the landing, the path curves past the apartments and the hotel.
 for(const [a,b,n,speed] of [[-220,-92,6,.814],[-86,16,5,.847],[22,82,5,.778]]){
    const route=new ShoreWalk(a,b)
    for(let j=0;j<n;j++){
      const p=add(0,ground+.047,0,0,'walk')
      p.trail=route
      p.phase=(j+(.03+.713*r()))*route.length/n
      p.pace=speed
      route.pose(p.phase,p)
    }
 }
 return people
}
const sample={x:0,z:0,heading:0,curve:0,approach:0}
export function islandPose(t:number,p:Visitor){
 if(p.trail){
   const d=p.phase+t*p.pace
   p.trail.pose(d,p)
   return d/(strides[p.family]*p.size)%1
 }
 if(!p.lane)return (p.phase+t*p.pace/p.period)%1
 const d=p.phase+t*p.pace,l=p.lane
 l.point(d,sample)
 p.x=sample.x;p.z=sample.z;p.yaw=sample.heading
 p.y=seaLevel+1.552+(l.length>31?.14*(1-Math.min(1,Math.max(0,(p.x-X(336))/(X(403)-X(336))))):0)
 return d/(strides[p.family]*p.size)%1
}
