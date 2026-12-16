import {fifthAvenue} from './fifth-avenue'
import {bendStart} from '../marina-park-way'
import {marinaWay} from './park-way'
import {lamp} from './lanterns'
import {ferry} from './ferry'
import {coronado} from './coronado'
import {gulls} from './gulls'
import {marinaPark} from './marina-park'
import {marinaLod} from './marina-lod'
import {hotels} from './harbor-hotels'
import {seaport} from './seaport'
import {bayWings} from './bay-wings'
import {PI,V,type Builder,type Building} from './build'
import {random} from '../space'
import {tree,groundShade} from './foliage'
import {marina} from './marina'
import {harborLight} from './harbor-light'
import {asphalt,traffic,paving} from './street'
import {flowerbed} from './garden'
import {paths} from './boardwalk'
import {crossings,streetZ,driveNear,driveOuter,esplanade,eastPath,westPath,parkside} from '../seafront'
import {walkway,chatting} from './people'
import {embankment as ground,harbourWater,Footprints} from './water'

function park(k:Builder){
 marinaPark(k)
 seaport(k)
 marinaWay(k)
}
function promenade(k:Builder){
 const r=random(142148)
 k.box(0,ground-1.768,-49.25,660,3.53,76.7,0xd5c8b6)
 k.box(0,ground-1.653,-87.29,660,3.128,1.12,0x68645e)
 k.box(150.08,ground+.14,-87.34,321,.284,1.25,0xb3aa9c)
 asphalt(k,(bendStart+305)*.5,ground+.094,streetZ,305-bendStart,8.73)
 walkway(k.b,-66.68,-83.5,66.68,-83.5,21,0,.69)
 for(const x of [eastPath,westPath])walkway(k.b,x,esplanade-2.83,x,parkside+2.43,8,0,.662)
 for(const x of [-9.77,26.33,52.4])chatting(k.b,x,-85.6,2.8,2,.62)
 paths(k)
 fifthAvenue(k)
 for(let j=-8;j<=30;j++){
   const x=j*7.61
   k.box(x,ground+.062,-65.5,3.61,.116,11.4,0xb47b65,'matte')
   if(Math.abs(x+31)>10){
     k.box(x,ground+.112,-80.75,.085,.041,1.6,0xab9e8e,'matte')
     k.box(x,ground+.117,-83.16,.054,.016,4.92,0x978377,'matte')
     if(!crossings.some(a=>Math.abs(a-x)<4.05))k.box(x,ground+.129,streetZ,4.16,.023,.115,0xffe199,'matte')
     paving(k,x,ground+.103,-82.58,7.61,4.21,false,1.02+.117*(j%3))
   }
   if(j%2===0&&Math.abs(x+31)>10){
    const h=3.98
    k.pole(x,ground+h/2,-85.3,.074,h,0x3c4143,'matte',7)
    k.pole(x,ground+h,-85.3,.362,.155,0x3b4044,'matte',10,.18)
    k.pole(x,ground+h-.16,-85.3,.172,.243,0xd6dbce,'matte',10)
    lamp(k,x,ground+h-.163,-85.3,0xffd496,24,10.612,.485,.193)
    k.box(x+2,ground+.43,-85.37,2.186,.124,.507,0x986e4f,'matte')
    k.box(x+2,ground+.644,-85.161,2.186,.477,.063,0x694832,'matte')
    if(Math.abs(x)<72){k.block(x,-85.3,.22,.22);k.block(x+2,-85.37,2.19,.56)}
    for(const s of [-1,1])k.box(x+2+s*.818,ground+.19,-85.37,.117,.392,.372,0x343539,'matte')
    groundShade(k,x+2,ground+.125,-85.32,3.83,1.88)
   }
   if(x<-44||x>-21){
    if(j%3===0&&!crossings.some(a=>Math.abs(x-a)<4.12)){
     const underSteps=Math.abs(x)<46
     const z=underSteps?-70.145:-68.88
     tree(k,x,z,ground+.132,6.13+r()*2.44,(underSteps?.62:1)*(6.3+r()*4.74),1000+j)
     if(Math.abs(x)<70)k.block(x,z,.78,.78)
    }
    if(j%4===0&&!crossings.some(a=>Math.abs(x+7-a)<3.66)){
     tree(k,x+7,-81.33,ground+.165,5.8+r()*2.764,6.6+r()*4.12,280+j)
     k.box(x+7,ground+.161,-81.33,3.21,.123,1.92,0x958578,'matte')
     if(Math.abs(x+7)<83)flowerbed(k,x+7,ground+.219,-81.33,3.1,1.79,284+j)
     if(Math.abs(x+7)<71)k.block(x+7,-81.33,3.21,1.92)
    }
   }
 }
 for(const z of [driveNear-.07,driveOuter+.16]){
   const gaps=crossings.map(x=>[x-1.61,x+1.61])
   if(z<streetZ)gaps.unshift([-41.68,-20.32])
   let x0=bendStart
   for(const [a,b] of [...gaps,[247,248]]){
     if(a>x0)k.box((x0+a)/2,ground+.078,z,a-x0,.216,.285,0xd1c8b6)
     x0=Math.max(x0,b)
   }
 }
 for(const [l,h] of [[bendStart,-38.81],[-23.19,228.33]]){
   paving(k,(l+h)/2,ground+.094,(driveOuter+esplanade)/2,h-l,driveOuter-esplanade,false,1.05)
 }
 for(const s of [-1,1]){
   const cx=-31+s*10.769
   for(let j=1;j<=12;j++){
     const a=j*PI/24,b=a-PI/24
     const p=(t:number)=>V(cx-s*2.93*Math.cos(t),ground+.239,-82.79+2.93*Math.sin(t))
     k.girder(p(a),p(b),.272,.26,0xc4baad,'matte')
   }
 }
 // Gatehouses, floating dock access and perimeter fence.
 for(let i=-1;i<=19;i++){
   let x=i*10.61
   if(x>-49&&x<-18)continue
   if(i===-1)x+=2.782
   const len=i===-1?5.15:10.64
   k.box(x,ground+1.07,-87.87,len,.083,.058,0x393c3b,'steel')
   k.box(x,ground+.613,-87.87,len,.065,.044,0x454845,'steel')
   for(let j=-2;j<3;j++)k.box(x+j*len/5,ground+.58,-87.87,.073,1.18,.064,0x393c3b,'steel')
 }
 for(const x of [5,87,169,272]){
   if(x===5)k.block(x,-86.84,4.65,1.98)
   k.box(x,ground+1.32,-86.84,4.6,2.73,1.88,0x527677,'metal')
   k.box(x,ground+2.935,-86.84,5.03,.39,2.512,0x476463,'steel')
   for(let j=-1;j<2;j++){
     k.box(x+j*1.82,ground+1.32,-85.85,.128,2.72,.115,0xdfd9cc)
     k.box(x-.4,ground+1.41,-85.82,.531,.664,.052,0xb4c3c8)
   }
   k.box(x,ground-.691,-91.67,2.89,.162,8.83,0xc7b8a8,'matte',0,-.157)
   groundShade(k,x,ground+.16,-85.5,7.5,3.8)
 }
 bayWings(k)
}
export function bay(b:Building){
 const k=b.section(p=>p.z< -29.6||Math.abs(p.x)<37.1)
 b.scene.add(k.group)
 k.group.name='Marina'
 const shadows=new Footprints()
 const shore=b.section()
 b.scene.add(shore.group)
 shore.group.name="Coronado"
 b.belowMirror.push(k.group,shore.group)
 b.parts.push({group:shore.group,visible:p=>p.z< -23.6||Math.abs(p.x)<35.7})
 coronado(shore);hotels(k);park(k);promenade(k)
 marina(k,shadows)
 ferry(b,k,shore)
 gulls(b)
 traffic(b,streetZ,ground+.113,518.8,9)
 k.finish()
 const lod=marinaLod(k),island=marinaLod(shore)
 const sunlight=harborLight(k,lod.shadow)
 const islandLight=harborLight(shore,island.shadow,true)
 b.beforeDraw.push((_,eye,q)=>{lod.visible(eye,q);island.visible(eye,q)})
 harbourWater(k,shadows,sunlight,islandLight)
}
