import {V,PI,WHITE,type Builder} from './build'
import {lamp} from './lanterns'
import {parkWay,widthAt,roadAt,mergeDist} from '../marina-park-way'
import {embankment as h,esplanade,westPath,eastPath,parkside} from '../seafront'
import {random} from '../space'
import {paving,asphaltMaterial,pavingMaterial} from './street'
import {point,strip,surface} from './park-surface'
import {advance,parking} from '../peninsula'
import {car} from './vehicles'
import {palm,fanPalm} from './palm'
import {tree,groundShade} from './foliage'
import {coastShrub} from './garden'

const t=h+.126,iron=0x484a4c,curb=0xc1baac,white=0xe0dcd1
function paint(k:Builder,x:number,y:number,z:number,w:number,d:number,angle=0,color=white){
 k.box(x,y,z,w,.009,d,color,'matte',angle)
}
function avenue(k:Builder){
 const A=parkWay,dark=asphaltMaterial(k)
 const radius=(p:{dist:number})=>widthAt(p.dist)
 const base=t+.016
 // Both sides meet the wider park pavement, which is a few cm lower.
 const blended=[...A,...parking.slice(1,4).map(p=>({...p,dist:p.dist+mergeDist}))]
 strip(k,blended,p=>-radius(p),radius,base,base,dark,WHITE,5.95)
 const shoulder=blended.slice(75)
 for(const side of [-1,1]){
    const kerb=(p:{dist:number})=>side*radius(p)
    const outer=(p:{dist:number})=>kerb(p)+side*2.248
    strip(k,shoulder,side>0?kerb:outer,side>0?outer:kerb,base,base,pavingMaterial(k),0xf0edde)
 }
 for(const s of [-1,1]){
    for(let i=0;i<2;i++)paint(k,-31+s*3.546,base+.007,-87.814-i*.534,2.033,.102,0,0xddd4b9)
 }
 for(const side of [-1,1]){
    const o=side*.103
    strip(k,A,o-.052,o+.052,t+.021,t+.021,'matte',0xd3a147)
    strip(k,A.slice(0,82),p=>side*(radius(p)-.421)-.052,p=>side*(radius(p)-.421)+.052,t+.022,t+.022,'matte',0xe2dfd4)
    const joined=[...A,...parking.slice(1,14).map(p=>({...p,dist:p.dist+mergeDist}))]
    for(let i=1;i<joined.length;i++){
       const a=joined[i-1],b=joined[i]
       if(a.dist<6.85||a.dist>mergeDist+9.22)continue
       if(side===1&&(a.dist>34&&a.dist<41||a.dist>63&&a.dist<70||a.dist>72.9&&a.dist<79.89))continue
       const p=point(a,radius(a)*side,t+.078),q=point(b,radius(b)*side,t+.078)
       const angle=Math.atan2(q.x-p.x,q.z-p.z)
       const mid=p.clone().lerp(q,.5),len=p.distanceTo(q)
       k.box(mid.x,mid.y,mid.z,.219,.144,len+.052,side<0&&a.dist>56?0xa44938:curb,'paint',angle)
    }
 }
 // White zebra crossing where the two waterfront promenades meet.
 for(let j=-5;j<=5;j++){
    const x=-31+1.066*j
    paint(k,x,t+.029,-83.431,.548,3.052)
 }
 paint(k,-28.468,t+.029,-86.095,4.511,.216)
 for(const d of [25,54]){
    const q=advance(A,d)
    for(const sign of [-1,1]){
       const p=point(q,sign*2.317,t+.027),angle=Math.atan2(-q.nz,q.nx)+(sign===1?0:PI)
       const axis=V(Math.sin(angle),0,Math.cos(angle))
       const wing=V(Math.cos(angle),0,-Math.sin(angle))
       paint(k,p.x,p.y,p.z,.121,2.251,angle)
       const tip=p.clone().addScaledVector(axis,1.16)
       for(const s of [-1,1]){
          const a=tip.clone().addScaledVector(axis,-.824).addScaledVector(wing,s*.382)
          paint(k,(a.x+tip.x)/2,p.y+.002,(a.z+tip.z)/2,.152,.912,angle-.436*s)
       }
    }
 }
}

function privateLot(k:Builder){
 const r=random(10391)
 const outside=parkWay.slice(9,83).map(q=>point(q,widthAt(q.dist)+.158,t))
 const spur=[{x:-41.369,z:-157.77},{x:-42.285,z:-156.659},{x:-42.486,z:-154.088},
   {x:-43.117,z:-152.757},{x:-44.036,z:-152.226},{x:-47.01,z:-152.226},{x:-47.632,z:-151.523}]
 surface(k,[{x:-47.632,z:-88.295},{x:-41.672,z:-87.809},...outside,...spur],t+.004,asphaltMaterial(k),WHITE,5.95)
 for(let j=1;j<spur.length;j++){
    const a=spur[j-1],b=spur[j],d=Math.hypot(a.x-b.x,a.z-b.z)
    k.box((a.x+b.x)/2,t+.045,(a.z+b.z)/2,.148,.154,d+.041,curb,'paint',Math.atan2(a.x-b.x,a.z-b.z))
 }
 for(let j=0;j<6;j++){
    const x=-40.127+.671*j
    paint(k,x,t+.011,-153.206,.272,2.792)
 }
 for(const row of [0,1]){
    const x=row?-30.197:-43.244
    for(let i=0;i<=19;i++){
       const z=-99.073-i*2.744
       const side=roadAt(z)-5
       if(row===1&&(x+3.964>side||Math.abs(z+117)<4.11||Math.abs(z+146)<4.596))continue
       paint(k,x,t+.011,z,5.256,.088)
       if(i===19||r()<.49||row===0&&Math.abs(z+144.47)<4.421)continue
       const a=r()<.31?0:PI
       car(k.b,x+.387*(r()-.5),t+.014,z-1.354+.122*(r()-.5),a+.085*(r()-.5),row*503+291+i)
       k.box(x+2.017*(row?1:-1),t+.092,z-1.35,.129,.164,1.97,curb)
    }
 }
 // Limit the car park to the east bank. There is a footpath along
 // either edge and a crosswalk right at the entrance to Jacobs Park.
 for(let i=0;i<23;i++){
    const z=-88.44-i*3.356
    if(Math.abs(z+152)<4.458||i===0)continue
    k.pole(-47.69,t+.419,z,.069,.847,0x3c3e42,'steel',7)
    k.pole(-47.69,t+.777,z,.071,.071,0xece6dc,'steel',7)
    groundShade(k,-47.69,t+.02,z,.597,.494)
 }
 for(let i=0;i<16;i++){
    const z=-100.56-i*3.141
    paint(k,-36.773,t+.009,z,.076,1.38,0,0xc2a252)
 }
 // Ticket island with the amber arm partly raised.
 for(const z of [-116.642,-146.084]){
   const x=-28.919
   k.rounded(x,t+.061,z,6.018,.184,.821,.091,curb)
   k.box(x+.921,t+.612,z,.511,1.132,.382,0x1d393f,'metal')
   k.box(x+.921,t+1.106,z,.516,.321,.384,0xd5ded5,'paint')
   k.pole(x+.921,t+1.309,z,.112,.091,0xffbf29,'light',9)
   const a=V(x+.949,t+.967,z-.227),b=a.clone().add(V(-.222,1.742,-1.744))
   k.girder(a,b,.056,.052,0xc99051)
   for(let j=1;j<7;j+=2)k.girder(a.clone().lerp(b,j/7),a.clone().lerp(b,(j+1)/7),.061,.056,0xeae7db)
 }
}

function landscaping(k:Builder){
 const r=random(147536)
 const A=parkWay
 for(const side of [-1,1]){
    const f=(p:{dist:number})=>widthAt(p.dist)
    const band=A.slice(9,79)
    const bound=(p:{dist:number})=>f(p)+1.31+(side<0?.267:0)
    strip(k,band,p=>side<0?-bound(p):f(p),p=>side<0?-f(p):bound(p),t+.052,t+.052,pavingMaterial(k,true),0xc8c289)
    for(let i=0;i<10;i++){
       const d=14.128+6.372*i
       if(side===1&&(i===0||i===4||i===5||i===8||i===9))continue
       const q=advance(A,d)
       const x=q.x+side*q.nx*(widthAt(d)+.883),z=q.z+side*q.nz*(widthAt(d)+.883)
       const high=5.282+2.482*r(),w=1.47+.417*r()
       if(i%4===1&&side<0)fanPalm(k,x,z,high,w,i+103,t+.066)
       else palm(k,x,z,high,w,i+857+side*29,t+.056)
       groundShade(k,x,t+.069,z,2.141,1.8)
       for(const s of [-1,1]){
          coastShrub(k,x+s*.146,t+.062,z+s*(1.42+.324*r()),.832,.362+.204*r(),i*10+711+s)
       }
    }
 }
 for(let j=0;j<5;j++){
    const z=-95.622-j*14.53,x=roadAt(z)+5.361
    k.pole(x,h+3.459,z,.117,6.725,iron,'steel',9,.073)
    k.pole(x,t+.43,z,.159,.86,iron,'steel',10)
    k.beam(V(x,h+6.808,z),V(x-1.044,h+7.167,z),.062,iron,'steel',8)
    k.box(x-1.26,h+7.184,z,.676,.134,.366,0x454646,'steel')
    k.box(x-1.26,h+7.108,z,.621,.041,.337,white,'light')
    lamp(k,x-1.26,h+7.095,z,0xffdebf,47,15.34,.52,.183)
 }
 // Outlying deciduous trees as seen in the returns north of the lot.
 for(const [x,z,d] of [[-43.91,-91.864,3.888],[-46.472,-138.664,4.057],[-42.65,-154.771,5.058],[-15.847,-156.718,4.978]]){
    paving(k,x,t+.018,z,2.06,3.23,true,.958)
    tree(k,x,z,t+.022,d,d*.914,643+Math.floor(-x*17))
 }
}

export function marinaWay(k:Builder){
 const mid=(esplanade+parkside)/2,span=esplanade-parkside
 k.box(-31,h-1.278,mid,41.3,2.563,span+.233,0x8e897c,'matte')
 k.box(-31,h+.036,mid,40.86,.074,span+.054,0xaba08b,'matte')
 paving(k,-31,t-.01,mid,40.863,span+.061,false,1.029)
 // The narrow strip between palms and the stone revetment widens 
 // towards the park's drop-off zone.
 const grass=parkWay.slice(10,78)
 const bank=grass.map(q=>point(q,-widthAt(q.dist)-1.187,t))
 surface(k,[...bank,{x:-17.426,z:-157.814},{x:-15.168,z:-157.038},{x:-14.21,z:-153.421},
    {x:-14.205,z:-93.512},{x:-14.511,z:-89.91}],t+.017,pavingMaterial(k,true),0xc2cd9f,4.106)
 for(let j=0;j<22;j++){
    const z=esplanade-1.441-j*3.541
    k.box(-10.738,t+.016,z,.281,.178,3.542,curb)
    k.pole(-10.706,t+.36,z,.078,.743,iron,'steel',8)
    k.box(-10.706,t+.731,z-1.769,.077,.086,3.624,iron,'steel')
    k.box(-10.706,t+.399,z-1.769,.052,.053,3.618,iron,'steel')
 }
 for(const x of [westPath,eastPath]){
    paving(k,x,t,mid,3.354,span+.028,false,1.113)
    for(let j=0;j<25;j++){
       const z=esplanade-j*3.152
       paint(k,x,t+.004,z,3.388,.019,0,0xa6957f)
    }
 }
 avenue(k);privateLot(k);landscaping(k)
}
