import {tr} from './language'
import {fifth,fifthPoint,lawnPoint} from './marina-park-way'
import {roomName, type Room} from './program'
import {eastEdge,expoDoors,rear} from './exhibitors'
import {eastLimit,fromBay,fromEast,shellZ,stageLawn} from './peninsula'
import {parkEdge,pierX,ferryZ,pierBoard,gangway,pierStem,pierEdge,parkside,baysideZone,amphitheatre,esplanade,sideAccess,sideStart,sideWidth,topRun,topLength} from './seafront'
import {cityLimit,midPoint,stairLink,upperLimit,upperX} from './grand'
export type Floor='upper'|'ground'
export type LocationID='sails'|'stairs'|'city'|'terrace'|'bridge'|'mezzanine'|'promenade'|'fifth'|'bayfront'|'landing'|'dock'|'park'|'shell'|'pier'|'lobby'|'posters'|'expo'|Room
export type Point={x:number;z:number}
export type Position=Point & {floor:Floor;yaw:number;pitch?:number}
export type Destination=Position & {name:string; sub:string}
export const destinations:Record<LocationID, Destination>={
  sails:{floor:'upper',x:-3.2,z:17.5,yaw:-.164,pitch:.088,name:tr("Sails Pavilion","세일스 파빌리온"),sub:tr("Information and seating","Sails Pavilion")},
  terrace:{floor:'upper',x:7.96,z:-43.071,yaw:-.324,pitch:-.125,name:tr("Bayside Terrace","베이사이드 테라스"),sub:'San Diego Bay'},
  bridge:{floor:'upper',x:-48.677,z:-47.407,yaw:1.228,pitch:-.108,name:tr("Coronado Bridge lookout","코로나도 다리 전망"),sub:tr("East terrace","Coronado Bridge View")},
  mezzanine:{floor:'upper',x:amphitheatre.x-2.475,z:-59.662,yaw:-2.953,pitch:.173,name:tr("Mezzanine terrace","메자닌 테라스"),sub:'Outdoor Amphitheatre'},
  promenade:{floor:'upper',x:18.24,z:esplanade+.62,yaw:-.717,pitch:-.009,name:tr("Marina promenade","마리나 산책로"),sub:'Embarcadero Promenade'},
  fifth:{...fifthPoint,name:tr("Fifth Avenue Landing","피프스 애비뉴 부두"),sub:tr("Superyacht marina","Fifth Avenue Landing Marina")},
  bayfront:{...lawnPoint,name:tr("Bayfront Park","힐튼 앞 잔디공원"),sub:tr("Lawn by the Hilton","San Diego Bayfront Park")},
  landing:{...gangway,name:tr("Coronado ferry landing","코로나도 페리 선착장"),sub:'Fifth Avenue Landing'},
  dock:{...pierBoard,name:tr("Boarding dock","페리 탑승 데크"),sub:'Convention Center Ferry Dock'},
  park:{floor:'upper',x:fromEast(212.6),z:fromBay(-472.3),yaw:-1.278,pitch:-.018,name:tr("Marina Park South","베이사이드 공원"),sub:'Embarcadero Marina Park South'},
  shell:{floor:'upper',x:stageLawn.x,z:shellZ+5.626,yaw:-1.416,pitch:.041,name:tr("The Rady Shell","래디 셸 야외무대"),sub:'The Rady Shell at Jacobs Park'},
  pier:{floor:'upper',x:pierX+1.87,z:pierEdge+.822,yaw:.294,pitch:-.024,name:tr("Fishing pier","마리나 공원 부두"),sub:'Embarcadero Park Pier'},
  stairs:{floor:'upper',x:upperX-1.61,z:32.835,yaw:Math.PI,pitch:-.196,name:tr("Grand staircase","정문 대계단"),sub:tr("To Harbor Drive","Grand Staircase")},
  city:{floor:'ground',x:-6.714,z:73.38,yaw:-.788,pitch:.214,name:tr("Main entrance","컨벤션 센터 정문"),sub:'West Harbor Drive'},
  lobby:{floor:'ground',x:3,z:9.5,yaw:.38,pitch:.07,name:tr("Main lobby","메인 로비"),sub:tr("Ground floor","Ground Level Lobby")},
  expo:{floor:'ground',x:116.04,z:-4.53,yaw:-.705,pitch:.152,name:tr("Exhibit hall","기업 전시홀"),sub:'Exhibit Hall A·B'},
  posters:{floor:'ground',x:-19.92,z:-39.648,yaw:-1.825,pitch:-.079,name:tr("Poster hall","포스터홀"),sub:'Exhibit Hall C·D·E'},
  A:{floor:'ground',x:-106,z:-28,yaw:0,pitch:.1,name:tr("Oral session A","구두 발표 A"),sub:roomName.A},
  B:{floor:'upper',x:48,z:-15,yaw:-Math.PI/2,pitch:.137,name:tr("Oral session B","구두 발표 B"),sub:roomName.B},
  C:{floor:'upper',x:-48,z:-15,yaw:Math.PI/2,pitch:.137,name:tr("Oral session C","구두 발표 C"),sub:roomName.C},
  D:{floor:'upper',x:48,z:15,yaw:-Math.PI/2,pitch:.137,name:tr("Oral session D","구두 발표 D"),sub:roomName.D},
  E:{floor:'upper',x:-48,z:15,yaw:Math.PI/2,pitch:.137,name:tr("Oral session E","구두 발표 E"),sub:roomName.E}
}
export type Box={x1:number;x2:number;z1:number;z2:number}
export type Block=Box & {height:number}
export const bounds:Record<Floor,Box>={upper:{x1:eastLimit,x2:69,z1:pierEdge,z2:upperLimit},ground:{x1:-133,x2:eastEdge,z1:rear,z2:cityLimit}}
export const positionInRoom=(room:Room,x:number,z:number):Point=>{
  if(room==='A')return {x:x-106,z}
  const side=(room==='B'||room==='D')?1:-1
  return {x:side*(37-z),z:destinations[room].z+side*x}
}
export const roomYaw=(room:Room)=>destinations[room].yaw
export function zone(floor:Floor,pos:Point):LocationID{
  const {x,z}=pos
  if(floor==='ground')return z>18.06?'city':z>=0?'lobby':x>79?'expo':x>=-79?'posters':'A'
  if(z>30)return 'stairs'
  if(Math.abs(x-sideAccess[0])<sideWidth*.5&&z<sideStart-topRun*.5&&z>sideStart-topLength)return 'bridge'
  if(z<parkEdge&&(Math.abs(x-pierX)<pierStem+.19||z<parkEdge-4))return 'pier'
  if(z<=parkside)return x> -35&&z<fromBay(-400)?'shell':'park'
  if(x<=fifth.east&&z<fifth.inner+21)return 'bayfront'
  if(x<fifth.west&&z<fifth.inner-.05&&z>fifth.edge-.16)return 'fifth'
  if(z<ferryZ+9.754&&z>ferryZ-4.787&&x< -47)return x<-51.316?'dock':'landing'
  if(z< -30)return baysideZone(pos)
  if(x< -37)return z<0?'C':'E'
  if(x>37)return z<0?'B':'D'
  return 'sails'
}
export function roomAt(floor:Floor,pos:Point):Room|undefined {
  const z=zone(floor,pos)
  if(z.length===1)return z as Room
}
export const centerX=(row:number)=>73-row*5.1-(row>=9?3.6:0)-(row>=18?3.6:0)
export const centerZ=(col:number)=>-8-col*2.61-(col>=10?5:0)
export const aisle=(n:number)=>Math.floor(n/100)
// The official board numbers are not a rectangle. Only build a bay if
// at least one presentation uses that number during the six sessions.
export const rowLengths=[17,17,16,17,17,16,15,18,16,17,16,18,18,16,17,11,19,20,20,20,12,20,20,20,20,12,20,20]
export const rowCount=rowLengths.length
export function readingSpace({x,z}:Point){
  if(z> -7||z< -64)return false
  const col=Math.round((-z-8-(z< -35.3?5:0))/2.61)
  if(col<0||col>=20||Math.abs(z-centerZ(col))>.702)return false
  // Keep the viewing mark (1.89 m from the face) and one body width
  // beyond it clear even at an aisle end where the walking lane bends.
  for(let i=0;i<rowCount;i++)if(col<rowLengths[i]&&Math.abs(centerX(i)-x)<2.574)return true
  return false
}
export const rowPlace=(n:number)=>{
  const row=Math.floor((aisle(n)-1)/2),col=n%100,dir=aisle(n)%2?1:-1
  return {x:centerX(row),z:centerZ(col),dir,row,col}
}
export function atPoster(n:number):Position{
  const {x,z,dir}=rowPlace(n)
  return {floor:'ground',x:x+dir*1.89,z,yaw:dir*Math.PI/2,pitch:-.129}
}
export const lobbyDoors=[-106,-52,0,52,...expoDoors]
export const escalators=[-30,30]
export const stairsPoint=(floor:Floor,x:number):Position=>x===stairLink?midPoint(floor):floor==='upper'?
  {floor,x,z:23.5,yaw:-Math.sign(x)*.02,pitch:.028}:{floor,x,z:6.1,yaw:Math.sign(x)*1.32,pitch:.02}
export const clamp=(x:number,min:number,max:number)=>Math.min(Math.max(x,min),max)
export const TAU=Math.PI*2
export function random(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export function normalize(angle:number){return Math.atan2(Math.sin(angle),Math.cos(angle))}
export function lookAt(pos:Point,target:Point){return Math.atan2(pos.x-target.x,pos.z-target.z)}

// An XZ spatial hash makes collision cost independent of the number of seats.
export class WorldMap {
  readonly cells=new Map<number,Block[]>()
  readonly walls:Block[]=[]
  constructor(public floor:Floor){}
  add(x:number,z:number,w:number,d:number,height=5){
    const b={x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2,height}
    this.walls.push(b)
    for(let i=Math.floor((b.x1-1)/4);i<=Math.floor((b.x2+1)/4);i++){
      for(let j=Math.floor((b.z1-1)/4);j<=Math.floor((b.z2+1)/4);j++){
        const key=i*1000+j
        if(!this.cells.has(key))this.cells.set(key,[])
        this.cells.get(key)!.push(b)
      }
    }
  }
  near({x,z}:Point){return this.cells.get(Math.floor(x/4)*1000+Math.floor(z/4))||[]}
  free(p:Point,r=.27){
    const b=bounds[this.floor]
    return p.x>b.x1+r&&p.x<b.x2-r&&p.z>b.z1+r&&p.z<b.z2-r&&
      !this.near(p).some(o=>p.x>o.x1-r&&p.x<o.x2+r&&p.z>o.z1-r&&p.z<o.z2+r)
  }
  walk(p:Point,dx:number,dz:number,r=.27){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14))
    for(let i=0;i<n;i++){
      if(this.free({x:p.x+dx/n,z:p.z+dz/n},r)){
        p.x+=dx/n;p.z+=dz/n
        continue
      }
      if(this.free({x:p.x+dx/n,z:p.z},r))p.x+=dx/n
      if(this.free({x:p.x,z:p.z+dz/n},r))p.z+=dz/n
    }
  }
  clear(a:Point,b:Point,r=0,minHeight=1.18){
    // Walk the padded spatial hash, then clip the actual line to candidate
    // rectangles. This also catches a thin panel grazing a segment corner.
    const dx=b.x-a.x,dz=b.z-a.z
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.96))
    let last=Infinity
    for(let i=0;i<=n;i++){
      const key=Math.floor((a.x+dx*i/n)/4)*1000+Math.floor((a.z+dz*i/n)/4)
      if(last===key)continue
      last=key
      const list=this.cells.get(key)
      if(!list)continue
      for(const o of list){
        if(o.height<minHeight)continue
        let t0=0,t1=1
        if(Math.abs(dx)<1e-9){
          if(a.x<=o.x1-r||a.x>=o.x2+r)continue
        }else{
          const s=(o.x1-r-a.x)/dx,e=(o.x2+r-a.x)/dx
          t0=Math.max(0,Math.min(s,e));t1=Math.min(1,Math.max(s,e))
          if(t1<=t0)continue
        }
        if(Math.abs(dz)<1e-9){
          if(a.z<=o.z1-r||a.z>=o.z2+r)continue
        }else{
          const s=(o.z1-r-a.z)/dz,e=(o.z2+r-a.z)/dz
          t0=Math.max(t0,Math.min(s,e));t1=Math.min(t1,Math.max(s,e))
          if(t1<=t0)continue
        }
        return false
      }
    }
    return true
  }
}
