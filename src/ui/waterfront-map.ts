import {tr} from '../language'
import {ferryZ,crossings,eastPath,westPath,waterfront,lowerStairs,frontEdge,upperEdge,mezzEdge,parkEdge,pierX,
  pierHalf,pierEdge,parkside,esplanade,streetZ,sideStart,sideAccess,topLength,amphitheatre,amphZ,lookout} from '../seafront'
import {bayfront,fifth,parkWay,streetHeight} from '../marina-park-way'
import {perimeterPath,lotPath,shellX,shellZ,court} from '../peninsula'
import {type LocationID,type Position} from '../space'
export function outdoors(id:LocationID){return id==='dock'||id==='fifth'||id==='bayfront'||id==='landing'||id==='mezzanine'||id==='bridge'||id==='promenade'||id==='park'||id==='shell'||id==='pier'}

/** Diagrammatic. Give each of the three terrace levels extra room while
 * keeping the marker and paths on the same continuous projection. */
export function waterfrontMap(current:Position,selected:LocationID){
 const x=(a:number)=>200+(a+69)*(a< -69?.899:5.36)
 const z=(b:number)=>b<parkEdge?85+(b-parkEdge)*48/(parkEdge-pierEdge):
   b<parkside?85+(b-parkEdge)*132/(parkside-parkEdge):
   b<esplanade?217+(b-parkside)*73/(esplanade-parkside):290+(b-esplanade)*3.848
 const p=(a:number,b:number)=>x(a)+' '+z(b)
 const path=(d:string,color:string,w:number)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" fill="none"/>'
 const label=(a:number,b:number,str:string,size=17,color='#254760',weight=620)=>'<text x="'+a+'" y="'+b+'" fill="'+color+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="middle">'+str+'</text>'
 const area=(id:LocationID,title:string,w:number,c:string,a:number,b:number,sub:string,shapes='')=>{
   const active=id===selected
   return '<g class="plot" tabindex="0" role="button" aria-label="'+title+'" data-act="location:'+id+'">'+shapes+
     '<rect x="'+(a-w/2)+'" y="'+(b-30)+'" width="'+w+'" height="60" rx="14" fill="'+(active?'#5040ba':c)+'" stroke="'+(active?'#4839ae':'#afb8cd')+'" stroke-width="2"/>'+
     label(a,b-4,title,22,active?'white':'#20344d',740)+label(a,b+17,sub,15,active?'#eeeafd':'#536981')+'</g>'
 }
 let svg='<svg class="plan" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 530"><rect x="14" y="12" width="972" height="498" fill="#d6edf1" rx="22"/>'
 svg+=label(811,50,'S A N   D I E G O   B A Y',15,'#367783',650)
 const outline=(line:{x:number;z:number}[])=>line.map((q,i)=>(i?'L':'M')+p(q.x,q.z)).join('')
 svg+='<path d="'+outline(perimeterPath)+'Z" fill="#c5e4cc" stroke="#eff1dc" stroke-width="6"/>'
 svg+='<rect x="'+x(court.x-11.9)+'" y="'+z(court.z-11.9)+'" width="48" height="28" fill="#ede1c3" stroke="#eadad1" stroke-width="2"/>'
 svg+='<path d="M'+p(shellX,shellZ-22)+'a93 25 0 0 1 0 50Z" fill="#fbffff" stroke="#a1bcb6" stroke-width="3"/>'
 const a=x(eastPath),b=x(westPath)
 svg+='<path d="M'+(a-12)+' 214H'+(b+12)+'V310H'+(a-12)+'Z" fill="#c8e1c3"/>'
 svg+=path(outline(parkWay),'#b7bec8',21)+path(outline(parkWay),'#f9f3e4',2)
 svg+=path(outline(lotPath),'#b7bec8',26)+path(outline(lotPath),'#fff6e6',3)
 svg+=path('M'+a+' 214V310M'+b+' 214V310','#fff9e5',18)
 svg+='<path d="M14 '+z(fifth.edge)+'H'+a+'V296H14Z" fill="#eee9d9"/>'
 svg+=path('M18 '+z(fifth.edge+1)+'H'+a,'#fff6da',8)
 for(const x0 of [129,144,158,170,182,277,511,578,645,725,807,903]){
   if(x0<279){svg+=path('M'+x0+' 276V'+(x0<139?252:242),'#fff6dc',6);continue}
   svg+=path('M'+x0+' 283V182','#fff6dc',8)
   for(let i=0;i<5;i++)svg+=path('M'+(x0-28)+' '+(192+18*i)+'H'+(x0+26),'#fff6dc',4)
 }
 svg+='<path d="M14 290H986V496Q986 510 962 510H38Q14 510 14 486Z" fill="#ebe5d6"/>'
 svg+='<path d="M14 '+z(mezzEdge)+'H986V'+z(upperEdge)+'H14Z" fill="#efd7cf"/>'
 svg+='<path d="M14 '+z(upperEdge)+'H986V493Q986 510 966 510H34Q14 510 14 493Z" fill="#e6eef8"/>'
 svg+='<ellipse cx="'+x(lookout.x)+'" cy="'+z(lookout.z)+'" rx="53" ry="32" fill="#e6eef8"/>'
 svg+='<path d="M'+p(bayfront.garden,bayfront.walk)+'H'+x(fifth.east)+'V'+z(bayfront.inside)+'H'+x(bayfront.garden)+'Z" fill="#bcdfbb"/>'
 const road=outline(Array.from({length:65},(_,j)=>{const x=-222+j*2.391;return {x,z:streetZ+streetHeight(x)}}))+'H986'
 svg+=path(road,'#bbc2d3',19)+path(road,'#fff',1)
 const center=(frontEdge+mezzEdge)*.5
 for(const c of crossings){
   svg+=path('M'+p(c,esplanade)+'V'+z(center),'#fffcf4',19)
   svg+=path('M'+p(c,esplanade)+'V'+z(center),'#6666bb',3)
 }
 for(const s of lowerStairs){
   const c=crossings[+ (s.end>0)]
   const line='M'+p(s.start-s.sign*1.62,mezzEdge+2.98)+'V'+z(center)+'H'+x(c)
   svg+=path(line,'#fffcf4',18)+path(line,'#6666bb',3)
   for(let i=0;i<=9;i++)svg+=path('M'+x(s.start+(s.end-s.start)*i/9)+' '+(z(center)-7)+'v14','#8c8883',2)
 }
 for(const c of sideAccess){
   const line='M'+p(c,sideStart+4.153)+'V'+z(sideStart-topLength-3.78)
   svg+=path(line,'#fffdf3',46)
   for(let i=0;i<=9;i++)svg+=path('M'+p(c-3,sideStart-topLength*i/9)+'h38','#8c8883',1.5)
 }
 const arc=amphitheatre
 for(let i=0;i<=10;i++){
    const a=arc.x-arc.half,b=arc.x+arc.half,t=topLength*i/10
    const line='M'+p(a,amphZ(a,t))+'Q'+p(arc.x,2*amphZ(arc.x,t)-amphZ(a,t))+' '+p(b,amphZ(b,t))
    svg+=path(line,'#fffdf3',6)+path(line,'#948884',1.6)
 }
 for(const [x0,z0] of [[-32.32,upperEdge],[crossings[0],mezzEdge]]){
   svg+='<rect x="'+(x(x0)-17)+'" y="'+(z(z0)-17)+'" width="34" height="34" rx="8" fill="#394762" stroke="white" stroke-width="2"/>'
   svg+=label(x(x0),z(z0)+7,'↕',23,'white')
 }
 svg+=area('pier',tr("Fishing pier","마리나 공원 부두"),247,'#fff7e6',285,47,'Embarcadero Park Pier',path('M'+p(pierX-pierHalf,pierEdge)+'H'+x(pierX+pierHalf)+'M'+p(pierX,pierEdge)+'V97','#bd957a',14))
 svg+=area('park',tr("Marina Park South","베이사이드 공원"),249,'#f6fff7',217,143,'Embarcadero Marina Park South')
 svg+=area('shell',tr("The Rady Shell","래디 셸 야외무대"),199,'#f9fcfc',632,116,'The Rady Shell')
 svg+=area('landing',tr("Ferry landing","페리 선착장"),182,'#f6fff7',396,246,'Fifth Avenue Landing')
 svg+=area('dock',tr("Boarding dock","페리 탑승 데크"),177,'#fff8ec',118,213,'Ferry Dock',path('M'+p(eastPath,ferryZ)+'H'+x(-87.05),'#b5996e',11))
 svg+=area('fifth',tr("Fifth Avenue Landing","피프스 애비뉴 부두"),209,'#f4fff8',324,319,'Fifth Avenue Landing Marina',path('M'+p(-93,-95.779)+'L264 301','#958774',3))
 svg+=area('bayfront',tr("Bayfront Park","힐튼 앞 잔디공원"),188,'#ecffef',111,351,'San Diego Bayfront Park',path('M'+p(-189,-87)+'L108 324','#698d68',3))
 svg+=area('promenade',tr("Marina promenade","마리나 산책로"),268,'#fff',693,248,'Embarcadero Promenade','<rect x="28" y="287" width="942" height="25" fill="transparent"/>')
 svg+=area('mezzanine',tr("Mezzanine terrace","메자닌 테라스"),166,'#fffbf2',574,417,'Outdoor Amphitheatre')
 svg+=area('terrace',tr("Bayside Terrace","베이사이드 테라스"),186,'#fcfcff',512,484,'Sails Pavilion')
 svg+=area('bridge',tr("Coronado Bridge lookout","코로나도 다리 전망"),202,'#fffbf2',134,448,'Coronado Bridge View',path('M224 448H'+x(sideAccess[0]),'#6666bb',3))
 svg+=label(798,460,tr("Stairs","계단"))
 if(current.floor==='upper'&&(waterfront(current)||current.z<=-29.9)){
    svg+='<g transform="translate('+p(current.x,current.z)+') rotate('+(-current.yaw*180/Math.PI)+')" pointer-events="none"><circle r="25" fill="#7157ee" opacity=".18"/><path d="M0 -19L14 13L0 8L-14 13Z" fill="#7157ee" stroke="white" stroke-width="3.5"/></g>'
 }
 return svg+'</svg>'
}
