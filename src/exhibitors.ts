import {tr} from './language'
import directory from '../content/exhibitors.json'
import type {Point,Position} from './space'
import {norm} from './program'

export type Type='island'|'peninsula'|'inline'|'kiosk'|'table'
export interface Exhibitor {
 i:number;name:string;short?:string;key:string;estimated?:boolean;kind:Type
 url:string;conference:boolean;color?:string;papers?:number[]
}
export interface Booth extends Exhibitor,Point {width:number;depth:number;yaw:number;aim:Position}
export const gutter=9.42
export const column=(prefix:number)=>89.74+(17-prefix)*gutter
export const row=(slot:number)=>-11.48-Math.floor((slot-3)/10)*15.274-(slot%10===9?7.637:0)-(slot===29?.583:0)
export const expoDoors=[column(14),column(10),196.45]
export const eastEdge=207.8
export const rear=-86.2
const PI=Math.PI
// Reconstructed from the on-site Exhibitor Map and public company agendas.
// Keys with estimated=true exist for navigation only. Never display them
// as historical booth numbers or index them as a confirmed match.
function locate(e:Exhibitor):Booth{
 const n=Number(e.key.slice(1)),prefix=Math.floor(+e.key/100),suffix=+e.key%100
 const size=6.096
 let x=column(prefix),z=row(suffix),width=size,depth=size,yaw=0
 if(e.kind==='table'){
   x=80.97;z=-8.89-(n-1)*3.035;width=2.65;depth=1.37;yaw=PI/2
 }else if(e.kind==='kiosk'){
   const quadrant=(n-1)%4,group=Math.floor((n-1)/4)
   x=column(8+4*(group%3))+(quadrant%2?1:-1)*1.43
   z=(group>=3?-65.79:-20.86)+(quadrant<2?1:-1)*1.85
   width=1.792;depth=1.413;yaw=quadrant<2?0:PI
 }else if(e.kind==='inline'){
   width=depth=size*.5
   if(e.key==='U64'){
     // The public sponsor directory lists this exhibitor without an identifiable
     // plan number. Keep a neutral navigation key and use the open end bay.
     x=column(17);z=row(43)
   }else if(prefix<8){
     const side=prefix===6?1:-1
     const i=Math.floor((suffix-16)/2)
     x=column(6)+side*1.524
     z=-30.484-3.048*i-(i>=5?3.048:0)-(i>=10?3.048:0)
     yaw=side*PI/2
   }else{
    const side=prefix%2===0?1:-1
    x=column(prefix+Number(prefix%2===1)*-1)+side*1.524
    z=row(3)+(suffix<=3?1:-1)*1.524
    yaw=side*PI/2
   }
 }else if(e.kind==='peninsula'){
   depth=size*.5
   if(prefix===6){
     x=202.82;yaw=-PI/2
     z=-31.37-[616,622,628,634,642].indexOf(+e.key)*9.488
   }
 }
 const distance=depth*.5+(e.kind==='island'?1.834:1.281)
 const aim:Position={floor:'ground',x:x+Math.sin(yaw)*distance,z:z+Math.cos(yaw)*distance,yaw,pitch:e.kind==='island'?.172:.061}
 return {...e,x,z,width,depth,yaw,aim}
}
export const booths=(directory as Exhibitor[]).map(locate)
export const boothMap=new Map(booths.map(b=>[b.key,b]))
export const widthOf=(b:Booth)=>Math.abs(Math.sin(b.yaw))>.5?b.depth:b.width
export const depthOf=(b:Booth)=>Math.abs(Math.sin(b.yaw))>.5?b.width:b.depth
export const address=(b:Booth)=>b.estimated?tr("Approximate location","위치 추정"):b.key.startsWith('K')?(tr("Kiosk","키오스크")+' ')+b.key.slice(1):b.key.startsWith('T')?(tr("Table","테이블")+' ')+b.key.slice(1):'#'+b.key
export const boothLabel=(b:Booth)=>b.short||b.name
export const expoHall=(b:Booth)=>b.x>163.2?'Hall A':'Hall B'
const korean:Record<number,string>={
 0:'아마존 aws',1:'앤트그룹',2:'애플',4:'바이트댄스 틱톡',5:'시타델',6:'파이토치 pytorch',9:'제너럴모터스 GM',10:'구글 구글리서치 구글딥마인드 딥마인드 deepmind research',11:'핸드셰이크',12:'허드슨 리버 트레이딩',13:'제인 스트리트',14:'점프 트레이딩',15:'람다',17:'mbzuai',18:'마이크로소프트 ms 마소',19:'올라마',20:'옵티버',21:'풀사이드',22:'퀄컴',24:'르네상스',25:'쇼피파이',27:'테슬라',29:'튜링',31:'암',32:'블룸버그',34:'코히어',35:'데이터브릭스',39:'지 리서치',40:'그록',41:'아이비엠',45:'젯브레인',46:'네이버 클로바 clova',47:'네비우스',48:'넷플릭스',49:'엔비디아 엔비디아 코스모스 cosmos',50:'오라클',51:'퀄컴',53:'세일즈포스',54:'스케일',55:'스노우플레이크',56:'소니',59:'웨이모',60:'완드비',64:'알리바바',69:'세레브라스',75:'피그마',78:'인텔',83:'링크드인',92:'런팟',97:'업워크',110:'퓨리오사 에이아이 한국',118:'엔티티',123:'스포티파이',134:'레노버',142:'우버',151:'메타 페이스북'
}
export function matchingBooths(q:string){
 const terms=norm(q.trim()).split(' ').filter(Boolean)
 return booths.filter(b=>{
  const hay=norm([b.name,b.short,b.estimated?'':b.key,korean[b.i],expoHall(b)].join(' '))
  return terms.every(t=>hay.includes(t))
 }).sort((a,b)=>a.name.localeCompare(b.name,'en')||a.key.localeCompare(b.key))
}
