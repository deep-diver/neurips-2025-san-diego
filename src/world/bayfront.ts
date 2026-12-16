import * as T from 'three'
import {V,PI,C,type Builder} from './build'
import {random,TAU} from '../space'
import {bayfront as park,fifth as lot} from '../marina-park-way'
import {quay as y,embankment,seaLevel} from '../seafront'
import {marinaX} from '../harbor-plan'
import {paving,pavingMaterial} from './street'
import {groundShade,tree} from './foliage'
import {lamp} from './lanterns'
import {fanPalm,palm} from './palm'
import {flowerbed} from './garden'
import {sign,txt} from './signs'
import {chatting,walkway} from './people'
import {tuft} from './landscape'
import {shoreMaterial} from './pier'
import {coastFlag} from './coast-flag'

const granite=0xc5bdb2,iron=0x454f51,blue=0x466683,pale=0xf1ede2,white=0xf7f6ee
const right=lot.east,left=park.east,edge=lot.edge,front=park.walk,back=park.inside
const width=right-left,cx=(left+right)*.5

// The face of the quay is a sloping band of broken stone. The little
// concrete mole west of the hotel was not yet an event deck in 2025.
function revetment(k:Builder){
 const span=width+18
 k.box(cx-9,embankment-1.747,(edge+back)/2,span,3.611,back-edge,0x928679,'matte')
 k.box(cx-9,y-.426,edge,span,.773,.47,granite)
 const m=marinaX(-96),deck=y-.618
 k.box(m,deck-1.585,edge-12.131,11.116,3.147,33.447,0x75716c,'matte')
 paving(k,m,deck,edge-16.3,11.204,33.227,false,.782)
 for(const s of [-1,1]){
   const x=m+5.546*s
   k.box(x,deck-.259,edge-16.314,.183,.604,33.217,0x978e80)
   for(let i=1;i<7;i++){
      const z=edge-4.861*i
      k.box(x,deck-.853,z,.134,1.862,.644,0x52504b,'matte')
      k.pole(x-s*.326,deck+.073,z,.121,.183,iron,'steel')
   }
 }
 k.box(m,deck-.351,edge-32.918,11.283,.754,.187,0xa89f96)
 const stone=shoreMaterial(k,'gravel')
 const r=random(192162)
 for(const [a,b] of [[left-18,m-5.58],[m+5.58,right]]){
   const dx=b-a
   const g=new T.PlaneGeometry(dx,5.829,2,1)
   const slope=Math.asin((y-seaLevel+.26)/5.829)
   const uv=g.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*dx/1.876,uv.getY(j)*3.446)
   g.rotateX(-PI/2-slope).translate((a+b)/2,(y+seaLevel-.593)/2,edge-2.411)
   k.addGeometry(g,C(0xc2af98),stone)
   for(let i=0;i<dx*3.26;i++){
     const u=(r()+r()*.177)*5.003,x=a+.396+(dx-.81)*r(),t=.239+r()*.388
     const color=C(0x8c7d71).lerp(C(0x515355),u/6.251).multiplyScalar(.73+r()*.563)
     k.box(x,y-.34-u*.449,edge-u-.185,t*2.65,t*1.691,t*2.074,color,'matte',r()*PI,-.63+r()*.763,r()*.956)
   }
 }
}

function railing(k:Builder){
 const count=Math.ceil(width/2.578),d=width/count,z=edge+.077
 k.box(cx,y+.037,z,width+.056,.126,.239,granite)
 for(const h of [.179,1.087])k.box(cx,y+h,z,width,.049,.064,white,'paint')
 k.beam(V(left,y+1.19,z),V(right,y+1.19,z),.058,pale,'paint',10)
 for(let i=0;i<=count;i++){
    const x=right-i*d
    k.pole(x,y+.586,z,.045,1.171,white,'paint',8)
    k.pole(x,y+.139,z,.086,.119,pale,'paint',8)
    if(i<count)for(let j=1;j<20;j++){
      k.box(x-d*j/20,y+.623,z,.022,.878,.027,0xe4e1d7,'paint')
    }
 }
}

// White, disk-shaped luminaires and long perforated blue benches alternate
// next to the waterside railing. Leave the rest of the path unobstructed.
function fixture(k:Builder,x:number,z:number){
 k.pole(x,y+.047,z,.166,.092,pale,'paint',9)
 k.pole(x,y+1.483,z,.071,2.958,white,'paint',10,.057)
 k.pole(x,y+2.789,z,.091,.228,pale,'steel',10,.106)
 k.pole(x,y+3.051,z,.119,.397,0xfff4d8,'light',9,.146)
 k.pole(x,y+3.26,z,.466,.053,white,'paint',18,.378)
 k.pole(x,y+3.337,z,.237,.108,granite,'metal',16,.096)
 for(let j=0;j<3;j++){
    const a=j*TAU/3
    k.beam(V(x+Math.cos(a)*.103,y+2.846,z+Math.sin(a)*.103),V(x+Math.cos(a)*.175,y+3.238,z+Math.sin(a)*.175),.014,iron,'steel',6)
 }
 k.block(x,z,.22,.22,3.408)
 groundShade(k,x,y+.017,z,1.026,1.331)
 lamp(k,x,y+3.045,z,0xffebc7,26.54,11.75,.421,.137)
}
function blueBench(k:Builder,x:number,z:number){
 for(const s of [-1,1]){
    const xx=x+s*.936
    for(const t of [-1,1]){
       const zz=z+.197*t
       k.beam(V(xx,y+.071,zz),V(xx,y+.491,zz),.032,blue,'steel')
       k.box(xx,y+.045,zz,.141,.068,.138,blue,'metal')
       k.beam(V(xx,y+.711,zz),V(xx,y+.456,zz),.022,blue,'steel')
    }
    k.beam(V(xx,y+.707,z-.197),V(xx,y+.707,z+.28),.032,blue,'steel')
    k.beam(V(xx,y+.104,z+.207),V(xx,y+1.029,z+.372),.036,blue,'steel')
    k.box(xx,y+.419,z,.064,.077,.594,blue,'steel')
 }
 for(let j=0;j<11;j++){
   const color=j%2?0x416782:0x496d87
   k.box(x,y+.467,z-.243+j*.048,1.886,.035,.041,color,'metal')
   k.box(x,y+.577+j*.043,z+.284+j*.008,1.876,.036,.023,color,'metal',0,.176)
 }
 k.beam(V(x-.961,y+1.036,z+.369),V(x+.961,y+1.036,z+.369),.032,blue,'steel')
 k.block(x,z+.043,2,.729,1.069)
 groundShade(k,x,y+.017,z,3.611,1.784)
}
function bin(k:Builder,x:number,z:number){
 k.pole(x,y+.422,z,.256,.803,0x1e2528,'matte',14)
 for(let j=0;j<25;j++){
    const a=j*TAU/25
    k.box(x+.277*Math.sin(a),y+.447,z+.277*Math.cos(a),.049,.796,.027,0x566058,'paint',a)
 }
 k.pole(x,y+.855,z,.313,.079,iron,'steel',16)
 k.pole(x,y+.899,z,.191,.016,0x20201d,'matte',16)
 k.pole(x,y+.074,z,.294,.117,iron,'matte',16)
 groundShade(k,x,y+.018,z,1.54,1.099)
 k.block(x,z,.623,.623,.904)
}

function pavingAndLights(k:Builder){
 paving(k,cx,y,(edge+front)*.5,width,front-edge,false,1.122)
 const face=front-.828
 for(let j=0;j<48;j++){
    const x=right-2.773*j
    if(x<left)break
    k.box(x,y+.003,(edge+front)*.5,.022,.007,front-edge,0x968f85,'matte')
    if(j%9===3){
       k.box(x-1.319,y+.005,face,.776,.01,.549,0x5b5b54,'steel')
       for(let p=0;p<16;p++)k.box(x-1.653+p*.044,y+.012,face,.021,.006,.506,0x343730,'matte')
    }
 }
 for(const z of [edge+.479,edge+1.832,edge+3.913,front-.053])k.box(cx,y+.002,z,width,.008,.027,0x9f988c,'matte')
 for(let i=0;i<11;i++){
   const x=right-3.681-11.092*i
   fixture(k,x,edge+1.639)
   if(i%3===0)bin(k,x-2.791,edge+1.447)
   if(i%3===1){
      blueBench(k,x-3.549,edge+1.672)
      blueBench(k,x-6.143,edge+1.672)
   }
 }
}
function directory(k:Builder,x:number,z:number){
 const panel=sign(k.b,'bayfront-directory',564,1472,(c,w,h)=>{
   const grad=c.createLinearGradient(0,0,w,h)
   grad.addColorStop(0,'#117fba');grad.addColorStop(1,'#1a416e')
   c.fillStyle=grad;c.fillRect(0,0,w,h)
   c.fillStyle='#058fab';c.beginPath()
   c.moveTo(0,h*.28);c.quadraticCurveTo(w*.5,h*.142,w,h*.217);c.lineTo(w,0);c.lineTo(0,0);c.fill()
   txt(c,'SAN DIEGO',44,61,29,791,'#eafbff')
   txt(c,'Bayfront',38,145,82,513,'#fff')
   txt(c,'Park',40,226,82,513,'#fff')
   for(const [i,[a,b]] of [['Hilton Bayfront','↑'],['Park Boulevard','↑'],['Fifth Avenue Landing','↓'],['Convention Center','↓'],['Ferry to Coronado','↓'],['Embarcadero Park','↓'],['The Rady Shell','↓']].entries()){
      const y=482+97*i
      c.fillStyle='#6f98b6';c.fillRect(34,y+46,w-67,2)
      txt(c,a,34,y,32,561,'#f2f5ff')
      txt(c,b,w-39,y,36,761,'#fff','right')
   }
   txt(c,'South Embarcadero',38,1256,29,639,'#c4f4ff')
   txt(c,'1 Park Boulevard',38,1307,27,501,'#dae1ff')
   c.fillStyle='#dee7e6';c.beginPath();c.moveTo(0,h*.917);c.quadraticCurveTo(w*.32,h*.968,w,h*.927);c.lineTo(w,h);c.lineTo(0,h);c.fill()
 })
 k.box(x,y+1.023,z,.123,1.949,.793,0x255689,'paint')
 k.box(x,y+.093,z,.172,.186,.849,white)
 k.panel(x+.069,y+1.023,z,.775,1.923,panel,PI/2)
 k.panel(x-.069,y+1.023,z,.775,1.923,panel,-PI/2)
 groundShade(k,x,y+.014,z,1.141,1.441)
 k.block(x,z,.21,.873,2.058)
}
function lawn(k:Builder){
 const left=park.gate+1.39,right=lot.east-1.347,width=right-left
 const depth=back-front-.217
 const surface=new T.PlaneGeometry(width,depth,151,47).rotateX(-PI/2).translate((left+right)*.5,y-.016,front+depth/2)
 const attr=surface.attributes,p=attr.position
 const shades=[]
 const r=random(62201)
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)
   const age=Math.sin(x*.219+z*.197)*.26+Math.cos(z*.471-x*.395)*.15+.387
   const stripe=Math.sin(x*2.26+.1*Math.cos(z*.367))
   const color=C(0xd5e9a1).lerp(C(0xffdb8b),age*.58).multiplyScalar(1.45+.154*r()+.056*stripe)
   shades.push(color.r,color.g,color.b)
   p.setY(i,y-.018+(r()-.32)*.027)
   attr.uv.setXY(i,x*.254,-z*.254)
 }
 surface.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 surface.computeVertexNormals()
 const grass=k.object(new T.Mesh(surface,pavingMaterial(k,true)))
 grass.receiveShadow=true
 paving(k,(park.gate+lot.east)*.5,y-.052,front+depth/2,lot.east-park.gate,depth,false,.986)
 for(const x of [left-.687,right+.67]){
    paving(k,x,y-.009,(back+front)/2,1.395,back-front)
    for(let i=0;i<11;i++)k.box(x,y-.004,front+.358+i*2.178,1.411,.01,.026,0xb5aa98)
 }
 k.box((park.gate+lot.east)*.5,y-.008,back+.29,lot.east-park.gate,.169,.916,granite)
 groundShade(k,right,y+.012,front+1.379,5.171,3.94)
 directory(k,-199.614,front+.827)
}
function garden(k:Builder){
 const r=random(262471)
 for(let i=0;i<15;i++){
   const x=-240.33+i*5.294,z=back-.766-r()
   const h=4.838+r()*3.536
   if(i%3===0)palm(k,x,z,h,2.132+r(),i+5721,y-.081)
   else tree(k,x,z,y-.086,h,4.183+r()*2.573,i+2451,true)
   k.block(x,z,.619,.632,h)
   for(let j=0;j<6;j++)tuft(k,x+(r()-.5)*3.711,y-.056,z+(r()-.5)*1.061,.339+r()*.472,1417+i*6+j)
   if(i%3===1)lamp(k,x+.372,y+.282,z-.442,0xffc875,9.616,6.017,-.553,.048)
 }
 // The public plaza and planted beds in front of the hotel.
 paving(k,-263.284,y-.019,-75.304,50.104,34.24,false,1.126)
 paving(k,-229.584,y-.038,-54.299,36.651,25.286,true,.88)
 for(let i=0;i<19;i++){
   const x=-246.918+5.565*(i%5)-r()*2.219,z=back+.727+Math.floor(i/5)*3.598
   if(x> -240&&z> -63)continue
   tree(k,x,z,y-.045,4.26+r()*4.89,3.28+r()*3.376,i+7621,true)
 }
 for(let i=0;i<7;i++){
    const x=-240.64-6.984*i
    k.rounded(x,y+.257,-87.201,5.654,.556,3.918,.193,granite)
    k.box(x,y+.532,-87.201,5.131,.054,3.512,0x5a5648,'matte')
    ;(i%3===1?fanPalm:palm)(k,x,-87.201,6.481+2.939*r(),3.074,i+5532,y+.542)
    for(const s of [-1,1])flowerbed(k,x+s*1.692,y+.543,-87.201,1.546,2.952,i*11+s+119)
    k.block(x,-87.201,5.654,3.918,1.019)
    lamp(k,x-.415,y+.761,-88.147,0xffdd99,19.61,7.76,-.471,.083)
 }
 // A low planted line runs along the edge of the lawn with climbing
 // ground cover. Do not plant a crown between the grass and the bay.
 for(let i=0;i<5;i++){
   const z=-81.113+2.641*i
   k.box(-242.632,y+.327,z,7.247,.673,2.695,granite)
   k.box(-242.632,y+.657,z,7.094,.048,2.634,0x534739,'matte')
   flowerbed(k,-239.891,y+.693,z,1.568,2.426,241+i)
   if(i%2===0)tree(k,-241.759-.854*r(),z,y+.689,3.511+1.782*r(),3.52,i+2713+Math.floor(i/2),true)
   k.block(-242.632,z,7.247,2.695,.979)
 }
 for(let j=0;j<14;j++){
    const x=-273.25+r()*27.71,z=-66.14+19*r()
    tree(k,x,z,y-.024,6.819*r()+4.132,6.376*r()+5.218,4161+j,true)
 }
}
export function bayfrontPark(k:Builder){
 revetment(k)
 pavingAndLights(k)
 railing(k)
 lawn(k)
 garden(k)
 coastFlag(k,-158.977,y,-89.526)
 // The green is open to the promenade. The seating faces the water.
 walkway(k.b,-258.83,-94.258,right-1.585,-94.258,8,.481,.692)
 walkway(k.b,-228.226,-72.441,-161.981,-72.441,4,.614,.628)
 chatting(k.b,-162.453,-83.542,1.281,3,.882)
 chatting(k.b,-190.391,-90.41,.782,2,.601)
 chatting(k.b,-222.548,-77.417,2.051,4,.95)
 chatting(k.b,-244.106,-97.53,1.445,2,.546)
 k.b.actor(-237.61,-91.162,2.591,'idle',{skin:23})
 k.b.actor(-180.694,-97.328,3.022,'idle',{skin:12})
}
