import {tr} from '../language'
import {bayfront,fifth,parkWay} from '../marina-park-way'
import {bounds, centerX, centerZ, clamp, destinations, escalators, lobbyDoors, rowLengths, rowPlace, type Floor, type LocationID, type Point, type Position} from '../space'
import {tables,serviceTents,receptions,type Reception} from '../reception'
import {rooms,type Poster} from '../program'
import {ic, action, closeButton, esc} from './dom'
import type {Venue} from '../venue'
import {booths,depthOf,eastEdge,rear,widthOf} from '../exhibitors'
import {perimeterPath,lotPath,court,shellX,shellZ} from '../peninsula'
import {waterfrontMap,outdoors} from './waterfront-map'
import {frontCrossings,driveEdge,driveFar,pavement,stairX,stairBase,upperX,upperLimit,halfWidth,cityLimit} from '../grand'
import {pontoon,ferryZ,crossings,eastPath,westPath,landing,waterfront,pierX,pierEdge,pierInner,pierHalf,pierStem,parkEdge,
 sideAccess,sideWidth,sideStart,topLength,mezzEdge,upperEdge,lowerStairs,frontEdge,driveNear,driveOuter,
 esplanade,amphitheatre,lookout,parkside} from '../seafront'

const purple='#7556ee'
const levelName=(f:Floor)=>f==='upper'?tr("Upper floor","위층"):tr("Ground floor","지상층")
export const mapTab=(f:Floor)=>f==='upper'?'UPPER LEVEL':'GROUND LEVEL'
function point(x:number,z:number){return x+' '+z}
function card(k:LocationID){
 const d=destinations[k]
 return '<button class="maplist" data-act="location:'+k+'"><i>'+ic(k.length===1?'Mic':k==='posters'?'Presentation':'MapPin',17)+'</i><span><b>'+d.name+'</b><small>'+d.sub+'</small></span>'+ic('ChevronRight',15)+'</button>'
}
export function blueprint(f:Floor,current:Position,selected?:LocationID,pin?:Poster,event?:Reception){
 if(selected&&outdoors(selected))return waterfrontMap(current,selected)
 const upper=f==='upper'
 const m=upper?{...bounds[f],x1:-69,z1:-49.8}:bounds[f]
 const factor=upper?4.72:2.755
 const px=(x:number)=>500+factor*(x-(m.x1+m.x2)/2)
 const py=(z:number)=>260+factor*(z-(m.z1+m.z2)/2)
 let parts:string[]=[]
 const line=(x1:number,z1:number,x2:number,z2:number,color:string,width=2)=>parts.push('<path d="M'+point(px(x1),py(z1))+'L'+point(px(x2),py(z2))+'" stroke="'+color+'" stroke-width="'+width+'"/>')
 const box=(x:number,z:number,w:number,h:number,color:string,rad=3,border='#c2c6d9')=>parts.push('<rect x="'+px(x-w/2)+'" y="'+py(z-h/2)+'" width="'+w*factor+'" height="'+h*factor+'" fill="'+color+'" rx="'+rad+'" stroke="'+border+'" stroke-width="2"/>')
 const text=(x:number,z:number,s:string,size=20,c='#555a72',weight=650)=>parts.push('<text text-anchor="middle" x="'+px(x)+'" y="'+py(z)+'" fill="'+c+'" font-size="'+size+'" font-weight="'+weight+'" dominant-baseline="central">'+s+'</text>')
 const hall=(id:LocationID,x:number,z:number,w:number,h:number,title:string,sub:string,tz=z)=>{
  const sel=selected===id
  parts.push('<g data-act="location:'+id+'" class="plot" role="button" tabindex="0" aria-label="'+esc(destinations[id].name)+'">')
  box(x,z,w,h,sel?'#dfd7ff':id==='terrace'?'#d6ecec':id.length===1?'#e6e3f8':'#fbfbff',5,sel?'#7f5cff':'#c7c8db')
  if(id==='posters'){
   for(let i=0;i<rowLengths.length;i++)for(const s of [[-7,-32],[-38.1,centerZ(rowLengths[i]-1)-1.1]])line(centerX(i),s[0],centerX(i),s[1],'#c9cbdc',3.9)
   box(0,tz,81,27,'#ffffff',10,'#d5d5e3')
  }else if(id==='sails'&&event){
   parts.push('<g fill="#aca1df" pointer-events="none" class="reception-layout">')
   for(const t of tables){
      parts.push('<circle cx="'+px(t.x)+'" cy="'+py(t.z)+'" r="6.9"/>')
   }
   parts.push('</g>')
   box(0,tz,44,14,'#fffeff',9,'none')
  }else if(id==='expo'){
   for(const p of booths)box(p.x,p.z,widthOf(p),depthOf(p),p.kind==='island'?'#b3dbe9':p.kind==='inline'?'#f2d27c':'#dfdfe9',2,'none')
   box(x,tz,76,27,'#ffffff',10,'#d5d5e3')
  }
  const tx=id==='lobby'?0:id==='city'?82:id==='terrace'?-9.716:x
  text(tx,tz-16/factor,title,id==='terrace'?21:id==='stairs'?19:id.length===1?22:24,sel?'#492eb0':'#272946',790)
  text(event&&id==='terrace'?0:tx,tz+15/factor,sub,id==='terrace'?15:17,sel?'#593bba':'#62647e')
  parts.push('</g>')
 }
 if(upper){
  box(0,0,74,61,'#eff0f7')
  parts.push('<circle cx="'+px(lookout.x)+'" cy="'+py(lookout.z)+'" r="'+lookout.r*factor+'" fill="#d6ecec" stroke="#c7c8db" stroke-width="2" data-act="location:terrace" class="plot"/>')
  hall('terrace',0,-37.5,137,12.95,tr("Bayside Terrace","베이사이드 테라스"),event?tr("Dinner buffet","저녁 뷔페"):'San Diego Bay')
  for(const x of sideAccess.concat([amphitheatre.x])){
    parts.push(('<g class="plot" role="button" tabindex="0" data-act="location:mezzanine" aria-label="'+tr("Outdoor mezzanine stairs","메자닌 야외 계단")+'">'))
    box(x,-43,8,8,'#394762',8,'white');text(x,-43,'↗',25,'white')
    parts.push('</g>')
  }
  hall('sails',0,0,53.2,59.8,event?receptions[event].name:tr("Sails Pavilion","세일스 파빌리온"),event?tr("Sails Pavilion","세일스 파빌리온"):tr('Upper level','Sails Pavilion'),event?0:-5)
  for(const r of rooms.slice(1)){
    const d=destinations[r]
    hall(r,Math.sign(d.x)*53,d.z,31.4,29.04,'Oral '+r,d.sub)
    line(Math.sign(d.x)*37,d.z-2.23,Math.sign(d.x)*37,d.z+2.23,'#efeff9',6)
    line(Math.sign(d.x)*26.5,d.z-2.5,Math.sign(d.x)*26.5,d.z+2.5,'#efeff9',6)
  }
  line(-4.5,-30,4.5,-30,'#d6ecec',6)
  hall('stairs',upperX,40.72,35.5,19.4,tr("Grand staircase","정문 대계단"),destinations.stairs.sub)
  line(upperX-3.38,30.5,upperX+3.38,30.5,'#dfdcf3',7)
  if(!event){
    box(0,1,18,2.3,'#dcd8f0',2)
    text(0,6,tr("Information","안내 데스크"),16)
    for(let s of [-1,1])for(let z of [-24,-14,15,24])box(s*18,z,6,3.5,'#eef0f6',5,'#e1e3ed')
  }else{
    for(const {x,z,width,depth} of serviceTents){
       parts.push(('<g class="plot" role="button" tabindex="0" data-act="buffetWalk" aria-label="'+tr("Walk to the buffet","뷔페로 걸어가기")+'">'))
       box(x,z,width,depth,'#faf8ff',3,'#b4adcc')
       line(x-width*.43,z+.09,x+width*.43,z+.09,'#d9c8ef',3)
       parts.push('</g>')
    }
  }
 }else{
   const mid=(eastEdge-133)/2
   hall('city',mid,46.7,eastEdge+133,56.42,tr("Main entrance","컨벤션 센터 정문"),'West Harbor Drive',33.22)
   parts.push(('<g class="plot" role="button" tabindex="0" data-act="location:city" aria-label="'+tr("Street entrance","정문 앞 도로")+'">'))
   box(mid,59.17,eastEdge+132.3,driveFar-driveEdge,'#e1e5ef',1,'#d3d6e2')
   for(const x of frontCrossings){
     for(let i=0;i<7;i++)line(x-pavement/2,driveEdge+1+i*2.8,x+pavement/2,driveEdge+1+i*2.8,'white',4)
   }
   text(102,59.3,tr("Trolley platform","트롤리 승강장"),16)
   parts.push('</g>')
   parts.push(('<g class="plot" role="button" tabindex="0" data-act="location:stairs" aria-label="'+tr("Grand staircase","정문 대계단")+'">'))
   box(stairX,32,halfWidth*2,21.76,'#68657b',2,'#f3f2fa')
   for(let i=0;i<5;i++)line(stairX-7,25+i*3.33,stairX+7,25+i*3.33,'#b4b6cf',2)
   text(stairX,31.6,'↑',22,'white')
   parts.push('</g>')
   hall('lobby',mid,9.1,eastEdge+133,17.5,tr("Main lobby","메인 로비"),'Ground Level',9)
   hall('A',-106,-34.5,53.3,68.4,'Oral A','Exhibit Hall F·G·H',-35)
   hall('posters',0,-34.5,157.3,68.4,tr("Poster hall","포스터홀"),'Exhibit Hall C·D·E',-35)
   hall('expo',(79+eastEdge)/2,rear/2,eastEdge-79.38,-rear-.34,tr("Exhibit hall","기업 전시홀"),'Exhibit Hall A·B')
   for(const x of lobbyDoors){
     line(x-4.4,0,x+4.4,0,'#fbfbff',7)
     line(x-3.27,18,x+3.27,18,'#fbfbff',6)
   }
 }
 for(const x of escalators){
   const z=upper?25:9
   parts.push('<g class="plot" role="button" tabindex="0" data-act="stairs:'+x+('" aria-label="'+tr("Escalators","에스컬레이터")+'">'))
   box(x,z,38/factor,38/factor,'#40455f',9,'#fff')
   text(x,z,upper?'↘':'↗',25,'white')
   parts.push('</g>')
 }
 if(pin&&!upper){
   const p=rowPlace(pin.number),x=px(p.x),y=py(p.z)
   parts.push('<g transform="translate('+point(x,y)+')" pointer-events="none"><circle cy="0" r="8" fill="#fb8958" stroke="white" stroke-width="3"/><rect x="-46" y="-44" width="92" height="32" rx="9" fill="#b84120"/><text text-anchor="middle" y="-22" font-weight="730" font-size="18" fill="white">#'+pin.number+'</text></g>')
 }
 if(f===current.floor&&(!upper||!waterfront(current))){
  parts.push('<g pointer-events="none" transform="translate('+point(px(current.x),py(current.z))+') rotate('+(-current.yaw*180/Math.PI)+')"><circle r="27" fill="'+purple+'" fill-opacity=".18"/><path d="M0 -19L14 13L0 8L-14 13Z" stroke="white" stroke-width="3.5" stroke-linejoin="round" fill="'+purple+'"/></g>')
 }
 return '<svg class="plan" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 530">'+parts.join('')+'</svg>'
}
export function floorPlan(v:Venue,f:Floor,selected:LocationID,pin?:Poster){
 const places=Object.keys(destinations) as LocationID[]
 const bay=outdoors(selected)
 const nearby=(k:LocationID)=>bay?outdoors(k)||k==='terrace':destinations[k].floor===f&&!outdoors(k)
 const title=pin?tr("Poster #","포스터 #")+pin.number:destinations[selected].name
 const subtitle=pin?pin.title:destinations[selected].sub
 return `<div class="map-dialog">
  <div class="cap"><h2>${tr("Venue map","행사장 지도")}</h2>${closeButton()}</div>
  <div class="map-body"><div class="map-zone">
    <div class="tabs map-tabs">${(['upper','ground'] as Floor[]).map(l=>'<button data-act="floor:'+l+'" class="'+(!bay&&l===f?'selected':'')+'">'+levelName(l)+'</button>').join('')}<button data-act="floor:bay" class="${bay?'selected':''}">${tr("Bayside","베이사이드")}</button></div>
    <div class="planwrap">${blueprint(f,v.position,selected,pin,v.reception)}</div>
    <div class="keyline"><span><span class="you"></span>${tr("You are here","현재 위치")}</span><span><span class="lift">${bay?'↕':'↗'}</span>${bay?tr("Outdoor elevators","옥외 엘리베이터"):f==='upper'?tr("Change floors","층간 이동"):tr("Escalators","에스컬레이터")}</span><small>${tr("Wayfinding map","동선 안내용 약도")}</small></div>
  </div>
  <div class="map-dir"><h3>${tr("Destinations","주요 장소")}</h3>${v.reception&&!bay&&f==='upper'?'<button class="maplist" data-act="buffetWalk"><i>'+ic('Footprints',17)+('</i><span><b>'+tr("Terrace buffet","베이사이드 뷔페")+'</b><small>'+tr("Walk to the terrace","테라스까지 걸어가기")+'</small></span>')+ic('ChevronRight',15)+'</button>':''}${places.filter(nearby).map(k=>card(k)).join('')}
   <h3>${tr("More locations","다른 구역")}</h3>${places.filter(k=>!nearby(k)).map(k=>card(k)).join('')}</div></div>
  <div class="dest-bar">
   <div><b>${esc(title)}</b>${selected==='expo'?('<button class="text-button" data-act="expo">'+tr("Find a booth","부스 찾기")+' ')+ic('ChevronRight',14)+'</button>':'<span>'+esc(subtitle)+'</span>'}</div>
   <button data-act="startpath" class="secondary">${ic('Footprints')}${tr("Walk there","걸어가기")}</button>
   <button data-act="jumpmap" class="primary">${ic('Navigation')}${tr("Go now","바로 이동")}</button>
  </div>
 </div>`
}
export class MiniMap {
 private lastTime=-1
 private ctx:CanvasRenderingContext2D
 constructor(public el:HTMLCanvasElement){
  el.width=404;el.height=256
  this.ctx=el.getContext('2d')!
 }
 draw(v:Venue,force=false){
   const t=performance.now()
   if(!force&&t-this.lastTime<97)return
   this.lastTime=t
   const c=this.ctx
   const pos=v.position,up=pos.floor==='upper',hall=v.place==='posters'
   const scale=(v.place==='expo'?2.61:hall?2.06:v.place==='dock'?2.725:up?1.67:1.26)
   c.setTransform(2,0,0,2,0,0)
   c.clearRect(0,0,202,128)
   c.save()
   c.translate(101,64);c.scale(scale,scale)
   const shore=up&&pos.z>parkside&&pos.z<bayfront.inside&&pos.x< -51
   const cx=up?clamp(pos.x*(shore?.953:pos.z<parkside?.937:.87),pos.z<parkside?-106:shore?bounds.upper.x1+8:-51,51):clamp(pos.x,-124,eastEdge-10)
   const cz=up?clamp(pos.z>8?pos.z-7:Math.min(pos.z*.36,pos.z+17*clamp((pos.z+85)/32,0,1)),pierEdge+14,36):clamp(pos.z,rear+8,60)
   c.translate(-cx,-cz)
   const rect=(x1:number,z1:number,x2:number,z2:number,fill:string,border?:string,width=.8)=>{
     c.fillStyle=fill;c.fillRect(x1,z1,x2-x1,z2-z1)
     if(border){c.lineWidth=width;c.strokeStyle=border;c.strokeRect(x1,z1,x2-x1,z2-z1)}
   }
   const label=(txt:string,x:number,z:number,size=9,alpha=.81)=>{
     c.font='670 '+size/scale+'px "Inter Variable",sans-serif';c.textAlign='center';c.textBaseline='middle'
     c.fillStyle='rgba(248,248,255,'+alpha+')';c.fillText(txt,x,z)
   }
   const wall='#e7e6ff85',accent='#a49cff52',path='#edf1ff24'
   if(up){
     rect(bayfront.east-75,pierEdge-31,84,esplanade,'#3ebed93b')
     const outline=(path:Point[])=>{
        c.beginPath()
        for(const [i,p] of path.entries())if(i)c.lineTo(p.x,p.z);else c.moveTo(p.x,p.z)
     }
     outline(perimeterPath);c.fillStyle='#74bd7666';c.fill()
     c.strokeStyle=wall;c.lineWidth=.878;c.stroke()
     outline(lotPath);c.strokeStyle='#20203f8f';c.lineWidth=14.8;c.stroke()
     rect(court.x-12.11,court.z-13.78,court.x+12.11,court.z+13.78,'#ede2cf65',wall)
     rect(-26,shellZ-20,shellX,shellZ+20,'#7cb04d6e',wall)
     c.beginPath();c.ellipse(shellX,shellZ,24.133,21.41,0,-1.571,1.571)
     c.fillStyle='#e4e7f8c2';c.fill()
     label('SHELL',3,shellZ,7.5,.76)
     rect(pierX-pierStem,pierInner,pierX+pierStem,parkEdge,'#e4c2a066',wall)
     rect(pierX-pierHalf,pierEdge,pierX+pierHalf,pierInner,'#e4c2a074',wall)
     label('PIER',pierX-18,pierEdge+3,7.5,.79)
     outline(parkWay);c.strokeStyle='#20203f8f';c.lineWidth=9.287;c.stroke()
     rect(fifth.east,fifth.edge,fifth.west,fifth.curb,path,wall)
     rect(bounds.upper.x1,fifth.edge,fifth.east,bayfront.walk,path,wall)
     rect(bayfront.garden,bayfront.walk,fifth.east,bayfront.inside,'#74bd7666',wall)
     rect(-263.73,-120.5,-252.54,fifth.edge,'#bbb7a240')
     label('BAYFRONT',-202,-78,8,.83)
     rect(fifth.access,fifth.curb,fifth.west,fifth.inner,path,wall)
     rect(-155.739,-102.9,fifth.west,-101.1,'#baa67568')
     for(const x of [-146.027,-131.419,-116.2,-102.758,-89.572,-54.74])rect(x-.81,x<-143?-126.96:x<-99?-134.91:x>-70?-129.4:-125.71,x+.81,-102.5,'#baa67568')
     rect(pontoon.right,ferryZ-pontoon.half,pontoon.inner,ferryZ+pontoon.half,path,wall)
     rect(pontoon.left,pontoon.far,pontoon.right,pontoon.near,path,wall)
     rect(-79,-162.016,-56.698,-143.186,'#ffffff31','#f2f1e569')
     label('FERRY',-77,ferryZ-6,7.17,.813)
     label('FIFTH AVE',-87,-109,7.25,.81)
     rect(-69,esplanade,69,driveOuter,path,wall)
     rect(-69,driveNear,69,frontEdge,path,wall)
     for(const x of [eastPath,westPath])rect(x-1.55,parkside,x+1.55,esplanade,path,wall)
     for(const a of lowerStairs)rect(a.start-a.sign*landing,frontEdge,a.end,mezzEdge,'#d0eeee70',wall)
     for(const x of crossings)rect(x-1.5,driveOuter,x+1.5,driveNear,'#e9ececae')
     label('MARINA',19,-105,8,.62)
     label('PARK',-95,-254,8,.68)
     label('BAY',10,-301,8,.84)
     rect(-37,-30,37,30,path,wall)
     rect(-69,mezzEdge,69,upperEdge,'#dfbbe034',wall)
     c.fillStyle='#63d8e941';c.beginPath();c.arc(lookout.x,lookout.z,lookout.r,Math.PI+.48,-.48);c.fill()
     rect(-69,upperEdge,69,-31,'#6acfdd32','#99e4e272')
     for(const x of sideAccess)rect(x-sideWidth/2,sideStart-topLength,x+sideWidth/2,sideStart,'#d0eeee70',wall)
     c.fillStyle='#d0eeee70';c.beginPath()
     c.arc(amphitheatre.x,amphitheatre.z,amphitheatre.r,1.21,1.93)
     c.arc(amphitheatre.x,amphitheatre.z,amphitheatre.r-topLength,2.25,.89,true)
     c.closePath();c.fill();c.stroke()
     label('M',-3,-54,7.5,.83)
     rect(-27,-30,27,30,v.place==='sails'?accent:'#b2b2dc2f',wall)
     if(v.reception){
        c.fillStyle='#f0d9ff86'
        c.beginPath()
        for(const {x,z} of tables){c.moveTo(x+1.053,z);c.arc(x,z,1.053,0,2*Math.PI)}
        c.fill()
        for(const {x,z,width,depth} of serviceTents)rect(x-width/2,z-depth/2,x+width/2,z+depth/2,'#f3ebd9ac')
     }else rect(-7,-3.2,7,-1.87,'#d8d9eb92')
     for(const side of [-1,1]){
       for(const z of [-15,15]){
        const id=side>0?(z<0?'B':'D'):(z<0?'C':'E')
        rect(side*37,z-14.6,side*69,z+14.6,v.place===id?accent:'#b2b2dc36',wall)
        label(id,side*51,z,10,.85)
        for(const x of [27,37])rect(x*side-.7,z-2.15,x*side+.7,z+2.15,'#3c3c53')
       }
       if(!v.reception)for(const z of [-21,-13,15,22])rect(side*20,z,side*17,z+2.7,'#ffffff54')
     }
     rect(-4.55,-31.2,4.55,-29.35,'#55536a')
     label('BAY',0,-37,8,.68)
     rect(upperX-halfWidth,30,upperX+halfWidth,upperLimit,path,wall)
     for(let j=0;j<7;j++)rect(upperX-8.75,33+2.81*j,upperX+8.75,33.728+2.81*j,wall)
     label('CITY',upperX+20.3,40,8,.68)
   }else{
     rect(-133,-69,79,18,path,wall)
     rect(79,0,eastEdge,18,path,wall)
     rect(79,rear,eastEdge,0,v.place==='expo'?'#8bd6e632':path,wall)
     if(pos.x> -5)for(const b of booths){
       const w=widthOf(b)/2,d=depthOf(b)/2
       rect(b.x-w,b.z-d,b.x+w,b.z+d,b.kind==='island'?'#a0d4ef9c':b.kind==='inline'?'#f8d68cb0':'#f0f0f47a')
     }
     label('B',117,-6,10)
     label('A',184,-6,10)
     rect(-79,-69,79,0,v.place==='posters'?'#a49cff27':path,wall)
     rect(-133,-69,-79,0,v.place==='A'?accent:path,wall)
     label('A',-106,-34,11)
     for(let i=0;i<28;i++){
       const x=centerX(i)
       rect(x-.62,centerZ(rowLengths[i]-1)-1.22,x+.62,-38,'#e4e7ff77');rect(x-.62,-32,x+.62,-7,'#e4e7ff77')
     }
     rect(-133,18,eastEdge,driveEdge,path,wall)
     rect(-133,driveFar,eastEdge,cityLimit,path,wall)
     rect(stairX-halfWidth,18,stairX+halfWidth,stairBase,path,wall)
     for(let j=0;j<7;j++)rect(stairX-8.75,22+2.67*j,stairX+8.75,22.782+2.67*j,wall)
     for(const x of frontCrossings)rect(x-pavement/2,driveEdge,x+pavement/2,driveFar,'#ececfea0')
     for(const x of lobbyDoors){
       rect(x-4,-.7,x+4,.7,'#383848')
       rect(x-3,17.3,x+3,18.7,'#383848')
     }
     if(v.place==='city')label('HARBOR DR',pos.x,60.72,8,.65)
   }
   for(const x of escalators)label(up?'↘':'↗',x,up?25:11,12,1)
   if(v.trip){
    c.lineJoin='round';c.lineCap='round';c.lineWidth=2.6/scale;c.strokeStyle='#a4f7f1'
    c.beginPath();c.moveTo(pos.x,pos.z)
    for(const p of v.trip.path)c.lineTo(p.x,p.z)
    c.stroke()
   }
   c.translate(pos.x,pos.z);c.rotate(-pos.yaw);c.scale(1/scale,1/scale)
   const beam=c.createRadialGradient(0,0,2,0,0,24);beam.addColorStop(0,'#73fff3ac');beam.addColorStop(1,'#73fff300')
   c.fillStyle=beam;c.beginPath();c.moveTo(0,0);c.arc(0,0,24,-2.34,-.81);c.fill()
   c.lineWidth=1.3;c.strokeStyle='#102f39';c.fillStyle='#82ffea'
   c.beginPath();c.moveTo(0,-7.7);c.lineTo(5.65,5);c.lineTo(0,3.23);c.lineTo(-5.65,5);c.closePath()
   c.fill();c.stroke()
   c.restore()
 }
}
