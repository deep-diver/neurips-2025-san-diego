import {islandStone} from './landscape'
import {C,V,PI,type Builder} from './build'
import {acrossX as X,acrossZ as Z,islandEdge} from '../channel'
import {islandGround as floor,beachCove,tidalWidth,trailStart as start,trailEnd as end,pathBend,tidalGroves,moorings} from '../tidelands'
import {car} from './vehicles'
import {asphalt} from './street'
import {random} from '../space'
import {tree} from './foliage'
import {palm} from './palm'
import {resort} from './resort'
import {berthed} from './fleet'
import {lamp} from './lanterns'

const crest=(x:number)=>islandEdge(x)-tidalWidth(x)

function seaside(k:Builder){
 const r=random(69587)
 const xAt=(t:number)=>start+t*(end-start)
 const strip=(from:number,to:number,y:number,color:number)=>{
   k.patch(261,1,(u,v)=>{
     const x=xAt(u)
     return V(x,floor+y,crest(x)-from-v*(to-from)+pathBend(u))
   },()=>C(color).multiplyScalar(.881+.193*r()),'leaves')
 }
 // The path turns inland at the small beach and re-joins the embankment.
 // A band of faded grass separates the paved path from the stone apron.
 k.patch(260,27,(u,v)=>{
   const x=xAt(u),depth=(x<X(-447)?161:86)
   return V(x,floor-.068+.009*Math.sin(v*43+u*133),crest(x)-v*depth)
 },(u,v)=>{
   const x=xAt(u),beach=beachCove(x)
   const green=x<X(-401)?0x6d8c45:0x68863c
   let c=C(green).lerp(C(0xb49664),.278+.158*Math.sin(u*98.4+v*73))
   if(v===0)c=c.lerp(C(0xe5c69c),beach)
   return c.multiplyScalar(.789+.301*r())
 },'leaves')
 strip(.48,2.893,.038,0xc9baa6)
 strip(2.98,3.21,.026,0xe3dac2)
 strip(.207,.456,.036,0x796f66)
 const rock=random(191782)
 for(let j=0;j<726;j++){
    const u=(j+.5)/726,x=xAt(u)
    const sand=beachCove(x)
    if(j%19===0&&x>X(-669)){
       const at=crest(x)-3.577
       k.pole(x,floor+1.428,at,.077,2.974,0x484440,'matte',6)
       k.pole(x,floor+2.971,at,.243,.151,0xf8f1cf,'matte',7,.163)
       lamp(k,x,floor+2.989,at,j%4===3?0xffdeb9:0xffc389,9.71,7.44,.21,.228)
    }
    if(sand>.116+r()*.879)continue
    // Run the granite toe along the measured point of the embankment.
    // Denser clusters near the ferry are reduced to one shell offshore.
    const clusters=x>X(-226)?2:1
    for(let a=0;a<clusters;a++)for(let i=0;i<4;i++){
       const t=(i+rock()*.892)*.247
       const cx=x+((a+rock())/clusters-.5)*.872
       const scale=(.57+rock()*.532)*(clusters===2?1:1.192)
       islandStone(k,cx,floor-.338-1.62*t,crest(cx)+.324+2.516*t,scale,t,23171+j*8+a*4+i)
    }
 }
 // Pier-side public apron and a few low beach walls below the apartments.
 const point=(x:number,z:number,h=.034)=>V(X(x),floor+h,Z(z))
 const line=(from:number[],to:number[],w=.98,y=.037,col=0xc7ba9d)=>{
   const a=point(from[0],from[1],y),b=point(to[0],to[1],y)
   k.box((a.x+b.x)/2,a.y-.036,(a.z+b.z)/2,Math.hypot(a.x-b.x,a.z-b.z)+.122,.072,w,col,'matte',-Math.atan2(b.z-a.z,b.x-a.x))
 }
 for(const chain of [
   [[-804,-1653],[-682,-1635],[-574,-1643],[-547,-1619],[-474,-1603]],
   [[-454,-1436],[-543,-1394],[-612,-1504],[-609,-1562]],
   [[-372,-1281],[-280,-1243],[-237,-1189],[-214,-1194]],
   [[-194,-1163],[-167,-1173],[-142,-1159],[-153,-1136]],
   [[-108,-1114],[-92,-1124],[-58,-1103],[-19,-1089],[15,-1083]]
 ])for(let j=1;j<chain.length;j++)line(chain[j-1],chain[j],1.444,.059)
 landingParking(k)
}

// The strip facing the bay was still open ground in the survey. Keep
// the parking behind it, with access lanes parallel to the waterfront.
function landingParking(k:Builder){
 const x=X(73),z=Z(-1146),yaw=.217,r=random(58095)
 const co=Math.cos(yaw),sn=Math.sin(yaw)
 const at=(u:number,v:number)=>({x:x+u*co+v*sn,z:z-u*sn+v*co})
 const road=floor+.076
 asphalt(k,x,road,z,53.51,23.872,yaw)
 k.box(X(65),floor+.029,Z(-1099),42.01,.116,14.97,0xbcae95,'matte',yaw)
 for(const side of [-1,1]){
    const edge=at(0,side*11.961)
    k.box(edge.x,road+.043,edge.z,53.51,.15,.115,0xd6cbb9,'matte',yaw)
    for(const row of [0,1]){
       const t=side*(row?9.515:1.924)
       for(let i=0;i<=24;i++){
         const line=at((i-12)*1.769,t)
         k.panel(line.x,road+.018,line.z,.065,3.458,'matte',yaw,-PI/2,0xcfcbc1)
         if(i===24)continue
         const p=at((i-11.5)*1.769,t+side*(row?1:-1)*1.524)
         k.box(p.x,road+.049,p.z,1.016,.098,.13,0xb1a89b,'matte',yaw)
         if(r()<(row?.36:.51))continue
         const a=at((i-11.5)*1.769+(r()-.5)*.111,t+(r()-.5)*.155)
         if(tidalGroves.some(g=>(g.x-a.x)**2+(g.z-a.z)**2<2.163**2))continue
         const direction=(row?side:-side)*(r()<.29?-1:1)
         car(k.b,a.x,road+.016,a.z,yaw+direction*PI*.5+(r()-.5)*.068,Math.floor(164*r()),undefined,.633)
       }
    }
    for(const u of [-16,0,16]){
       const a=at(u,side*.146)
       k.pole(a.x,road+1.814,a.z,.058,3.643,0x4a5150,'matte',6)
       k.box(a.x,road+3.647,a.z,.249,.123,.588,0x3c484c,'matte',yaw)
       lamp(k,a.x,road+3.593,a.z,0xffe7cc,10.3,8.6,.162,.192)
    }
 }
}

function grounds(k:Builder){
 const r=random(45527)
 // Lines of eucalyptus crowns and taller palms, gaps over the play fields.
 for(const {x,z,height:h,width:w,palm:tall,index} of tidalGroves){
   if(z>=crest(x)-1.59)continue
   const seed=index+16637
   if(tall)palm(k,x,z,h*.93,Math.min(2.372,.426*w+.211),seed,floor-.132)
   else tree(k,x,z,floor-.071,h*.922,Math.min(h*1.491,w*.886),seed,x>X(-258)&&z>crest(x)-65)
 }
 // Infield soil and a set of low backstops behind the outer lawn.
 const x=X(-514),z=Z(-1491)
 for(let j=0;j<3;j++){
    const a=j*PI*2/3-1.35,cx=x+Math.sin(a)*10.56,cz=z+Math.cos(a)*10.56
    const field=(t:number,r:number,h:number)=>V(cx+r*Math.sin(a+t),floor+h,cz+r*Math.cos(a+t))
    k.patch(18,1,(u,v)=>field((u-.5)*1.868,1.12+v*18,.019),()=>C(0xb8835f),'leaves')
    for(let i=-4;i<=4;i++){
       const p=field(PI+i*.266,3.311,.023)
       k.pole(p.x,p.y+1.623,p.z,.061,3.27,0x5a6361,'matte',4)
       if(i<4)k.beam(field(PI+i*.266,3.311,3.268),field(PI+(i+1)*.266,3.311,3.268),.058,0x575d56,'matte',4)
    }
 }
 for(let n=0;n<4;n++){
   const x=X(-343+n*28.8),z=Z(-1363-n*18.09)
   k.box(x,floor-.017,z,15.04,.179,25.5,n%2?0x456e65:0x45667b,'matte',.563)
   k.box(x,floor+.344,z,15.2,.464,.098,0x314544,'matte',.563)
 }
 for(const [a,b,h] of [[-454,-1313,5.8],[-356,-1256,7.1],[-289,-1231,6.4],[-247,-1216,6.3],[-236,-1201,8.13],[-203,-1172,7.48],[-50,-1103,7.293],[11,-1089,7.482],[33,-1088,9.264],[86,-1092,8.79]]){
    palm(k,X(a),Z(b),h,1.89+.431*r(),Math.floor(7524+a),floor-.09)
 }
}

export function tidelands(k:Builder){
 seaside(k)
 grounds(k)
 resort(k)
 // The masts are visible against the bridge span. Individual vessel paint
 // and rigging are illustrative, fitted to lengths and axes from the survey.
 for(const b of moorings)berthed(k,undefined,b.model,b.x,b.z,b.length,b.angle,b.id+4721,true)
}
