import * as T from 'three'
import {C,PI,V,WHITE,painter,texture,type Builder} from './build'
import {centerX,centerZ,rowLengths,random} from '../space'
import {downlights} from './lighting'
import {exitSign,sign,txt} from './signs'

const pale=0xe7e3db,iron=0x26252a,trim=0x716d68
const pillars=[-61.95,-22.02,25.65,62.51]
const nozzle=0x873f3d

/** The aisles have a heather grey nap. Leave the polished concrete exposed
 * under the black T-feet and around the perimeter of the carpet. */
export function runners(k:Builder){
 const mat=k.b.material('poster-aisle',()=>{
   const map=texture(painter(1024,1024,(c,w,h)=>{
     const rand=random(913),img=c.createImageData(w,h),d=img.data
     const tones=Float32Array.from({length:w},()=>rand()-.5)
     for(let i=0,u=0;i<w*h;i++,u+=4){
       const x=i%w,y=(i/w)|0
       const a=(rand()+rand()+rand()-1.5)*34+tones[x]*11
       const threads=2.6*Math.sin(.559*x-.681*y)+1.5*Math.cos(.335*x-y*.234)
       const brightness=171+a+threads+rand()*10
       d[u]=brightness+1;d[u+1]=brightness-1;d[u+2]=brightness-3;d[u+3]=255
     }
     c.putImageData(img,0,0)
     for(let j=0;j<43276;j++){
       c.fillStyle=rand()<.5?'#2921201e':'#e9dccd35';c.fillRect(rand()*w,rand()*h,rand()*2.5+1,rand()*4.5+1)
     }
   }),1)
   const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0047,roughness:.942,color:0xb4b4bb})
   m.onBeforeCompile=q=>{
     q.vertexShader='varying vec3 floorPoint;\n'+q.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       floorPoint=(instanceMatrix*vec4(transformed,1.)).xyz;
       vMapUv=floorPoint.xz*.342;
       vBumpMapUv=vMapUv;
     `)
     q.fragmentShader='varying vec3 floorPoint;\n'+q.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       vec2 cell=fract((floorPoint.xz+vec2(0.,3.36))/vec2(4.,5.09)+.5)-.5;
       float spot=exp(-6.386*dot(cell,cell));
       vec2 roll=fract(floorPoint.xz/vec2(9.097,7.282));
       float seam=1.-smoothstep(0.,.00183,min(roll.x,roll.y));
       float ply=sin(dot(floor(floorPoint.xz/vec2(9.097,7.282)),vec2(5.25,10.11)));
       diffuseColor.rgb*=(.841+spot*.121+ply*.033)*(1.-seam*.327);
     `)
   }
   return m
 })
 const edge=0x817f7a
 const roll=(x:number,z:number,w:number,d:number,top:boolean)=>{
   k.panel(x,top?.005:.0029,z,w,d,mat,0,-PI/2,WHITE)
   for(const side of [-1,1]){
     if(top)k.box(x,.004,z+side*(d*.5-.008),w,.0035,.019,edge,'matte')
     else k.box(x+side*(w*.5-.012),.003,z,.024,.002,d,edge,'matte')
   }
 }
 for(let i=0;i<rowLengths.length-1;i++){
   const x=(centerX(i)+centerX(i+1))*.5
   const w=centerX(i)-centerX(i+1)-2.151
   const far=centerZ(Math.max(rowLengths[i],rowLengths[i+1])-1)-1.246
   roll(x,(-5.23+far)*.5,w,-5.23-far,false)
 }
 for(const z of [-4.289,-35.306,-65.324])roll(0,z,156,z===-35.306?3.178:3.459,true)
}

function rearDoors(k:Builder,x:number){
 const z=-68.613
 k.box(x,1.342,z,2.989,2.681,.17,0x413f43,'steel')
 for(const side of [-1,1]){
   k.box(x+.701*side,1.292,z+.089,1.391,2.571,.073,0x666568)
   k.box(x+.703*side,1.037,z+.16,1.049,.074,.077,0xaaa7a6,'metal')
   k.box(x+.873*side,2.413,z+.152,.276,.123,.091,0x494747,'steel')
   k.box(x+1.229*side,2.166,z+.148,.176,.27,.06,0x373333,'steel')
   k.box(x+.719*side,.103,z+.13,1.391,.146,.034,0x767877,'metal')
 }
 const light=k.b.material('green-door',()=>new T.MeshBasicMaterial({color:0xcbffe2}))
 k.panel(x,2.999,z+.101,.611,.217,light)
 k.panel(x,2.999,z+.119,.528,.19,sign(k.b,'way-out',320,112,(c,w,h)=>{
    c.fillStyle='#6bd69a';c.fillRect(0,0,w,h)
    txt(c,'EXIT',160,56,91,806,'#fff','center',294,'Arial')
 },1.524))
}

function cafe(k:Builder,x:number){
 const z=-68.358
 const banner=sign(k.b,'express',1300,306,(c,w,h)=>{
   c.fillStyle='#d7d2c7';c.fillRect(0,0,w,h)
   txt(c,'CAFÉ EXPRESS',618,168,126,519,'#384540','center',1031,'Georgia')
   c.strokeStyle='#384540';c.lineWidth=7
   c.beginPath();c.moveTo(1059,113);c.lineTo(1148,22);c.lineTo(1244,119);c.lineTo(1087,119);c.lineTo(1087,76);c.stroke()
   c.lineWidth=3;c.beginPath();c.moveTo(88,241);c.lineTo(1194,241);c.stroke()
 },.863)
 k.box(x,2.43,z-.163,10.061,4.862,.422,0xc7c3bb)
 k.panel(x,3.83,z+.055,8.499,2.001,banner)
 k.box(x,1.232,z+.112,8.213,2.521,.219,iron,'dark')
 for(let j=0;j<14;j++){
    k.box(x,1.216+j*.088,z+.266,8.042,.076,.134,j%3===1?0x908d8b:0x979391,'steel')
 }
 for(let j=-4;j<=4;j++)k.box(x+j*.894,.505,z+.238,.886,1.079,.311,0x78675b)
 k.box(x,1.082,z+.272,8.633,.086,.993,0x414345,'steel')
 k.box(x,2.674,z+.276,8.692,.159,.824,0x635d57)
 for(let s=-1;s<=1;s++)k.box(x+2.719*s,2.592,z+.462,2.256,.027,.139,0xfff1d7,'light')
 k.block(x,-68.174,10.091,.891,2.704)
}

export function perimeter(k:Builder){
 k.box(0,5,-69,158,10,.3,0xbebcb4)
 k.box(-79,5,-34.5,.38,10,69,0xbebdb8);k.block(-79,-34.5,.38,69,9.95)
 for(let j=0;j<53;j++){
   const x=-77.5+j*2.98
   k.box(x,4.851,-68.803,2.965,9.65,.089,0xd6d3cc,'matte')
   k.box(x,.105,-68.753,2.985,.211,.068,0x757474,'steel')
 }
 for(const x of [-73,-54,-18,0,18,54,72]){
   k.box(x,2.379,-68.719,7.254,4.778,.218,0x4c484b,'steel')
   for(let j=0;j<33;j++){
     const y=.143*j+.071
     k.box(x,y,-68.586,7.066,.138,.157,0x858686,'steel')
     k.box(x,y-.059,-68.485,7.063,.021,.037,0x656264,'metal')
   }
   k.box(x,4.947,-68.488,7.376,.427,.742,0xc5c2bb,'steel')
   for(const s of [-1,1]){
     k.box(x+3.622*s,2.368,-68.435,.137,4.737,.239,0x6a6666,'steel')
     k.pole(x+s*3.879,.49,-68.236,.091,.942,0xc29d33,'metal')
   }
 }
 for(const x of [-63,-45,-27,-9,9,27,45,63])rearDoors(k,x)
 for(const x of [-36,36])cafe(k,x)
 // Moveable insulated partitions at the two ends of C–E.
 for(const d of [-1,1]){
   const x=d*78.72
   for(let j=0;j<27;j++){
     const z=-(j+.5)*69/27
     k.box(x,4.579,z,.094,9.062,69/27-.019,0xd4d2cd,'matte')
     k.box(x-.072*d,.144,z,.057,.287,69/27,0x73716e,'steel')
     if(j%9===5){
        k.box(x-d*.127,1.261,z,.086,2.551,2.343,0x565457,'steel')
        for(const s of [-1,1])k.box(x-d*.182,1.03,z+.616*s,.117,.078,.976,0xb8b4ad,'metal')
        exitSign(k,x-d*.173,2.867,z,-d*PI/2)
     }
   }
 }
 k.box(0,6.115,-68.547,158,.286,.773,0xcecbc2)
 k.box(0,5.957,-68.278,158,.071,.055,0x696665,'metal')
 for(let i=0;i<25;i++){
   const x=-75.862+i*6.322
   k.box(x,5.815,-68.225,1.323,.227,.331,0x4d4944,'metal')
   k.box(x,5.748,-68.057,1.166,.117,.041,0xffeed6,'light')
 }
 for(const x of [-52,0,52]){
   const label=x<0?'E':x>0?'C':'D'
   const signPanel=sign(k.b,'poster-lobby-'+label,1152,254,(c,w,h)=>{
     c.fillStyle='#ebe8df';c.fillRect(0,0,w,h)
     c.fillStyle='#753552';c.fillRect(874,0,w,h)
     txt(c,'LOBBY',426,136,146,535,'#464347','center')
     txt(c,label,1013,133,176,660,'white','center',230)
   })
   k.panel(x,4.844,-.193,5.476,1.207,signPanel,PI)
 }
}
function column(k:Builder,x:number,z:number){
 const square=x>60||x===25.65
 if(square){
   k.box(x,3.926,z,1.233,7.853,1.239,0xdad4c9)
   k.pole(x,8.231,z,.983,1.683,0xdbd5ce,'paint',4,2.964)
   k.pole(x,9.096,z,2.975,.125,pale,'paint',4,3.094)
   k.box(x,.16,z,1.271,.322,1.264,0x79736b,'steel')
 }else{
   k.pole(x,4.592,z,.578,9.198,pale,'paint',28,.577)
   k.pole(x,.244,z,.603,.484,0x96948f,'steel',28)
   k.pole(x,9.035,z,.776,.531,0xccc7c0,'steel',28,.806)
 }
 k.block(x,z,1.3,1.3,10)
 k.shade(x,z,4.694,4.632,.532)
 k.box(x-.17,1.101,z+.605,.344,.415,.071,0x797676,'metal')
 for(let i=-1;i<=1;i++)k.box(x-.17+i*.097,1.092,z+.65,.063,.221,.029,0x444343,'steel')
 k.box(x+.108,3.062,z+.611,.151,.223,.083,nozzle,'paint')
 k.box(x+.108,3.094,z+.659,.126,.078,.028,0xf6faf9,'light')
}

export function canopy(k:Builder){
 const lamps:T.Vector3[]=[],r=random(73298)
 k.box(0,10.688,-34.5,158,1.013,69,0x222329,'dark')
 for(let x=-76;x<79;x+=4){
   k.box(x,9.957,-34.5,.088,.48,69,iron,'steel')
   k.box(x,9.738,-34.5,.273,.048,69,0x38383a,'steel')
   k.box(x+.355,9.891,-34.5,.093,.113,69,0x2d2d38,'metal')
   if(x%12===0)k.beam(V(x+1.47,9.612,-69),V(x+1.47,9.612,0),.191,0x363638,'metal',10)
   for(let i=0;i<13;i++){
     const z=-3.36-i*5.09
     if(pillars.some(p=>Math.abs(x-p)<.852)||Math.abs(z+35.34)<.502)continue
     const on=(r()>.029)
     const tint=r()
     k.pole(x,9.603,z,.027,.431,0x302d33,'metal',5)
     k.pole(x,9.373,z,.162,.242,0x38373c,'metal',10,.125)
     k.pole(x,9.245,z,.174,.049,0x555356,'metal',12)
     k.pole(x,9.211,z,.158,.031,on?(tint<.233?0xfff4d8:tint>.68?0xe3ebfb:0xfffaef):0x757780,on?'hot':'steel',12)
     if(on)lamps.push(V(x,9.136,z))
     if(i%3===0&&x%8===0){
        k.box(x-.48,9.724,z,.366,.311,.221,0x6d6866,'steel')
        k.box(x-.479,9.637,z+.118,.313,.119,.046,0x454349,'metal')
        k.beam(V(x-.364,9.574,z),V(x,9.433,z),.022,0x3b3a3f,'metal',5)
     }
   }
 }
 downlights(k,lamps,1.726)
 for(let i=0;i<9;i++){
   const z=-3.49-i*7.74
   k.box(0,9.322,z,158,.117,.138,iron,'steel')
   k.box(0,9.927,z,158,.099,.141,0x383639,'steel')
   for(let x=-79,j=0;x<79;x+=1.505,j++)k.beam(V(x,9.319+.602*(j%2),z),V(x+1.505,9.319+.602*((j+1)%2),z),.044,0x383639,'steel',6)
   k.beam(V(-79,9.71,z+1.137),V(79,9.71,z+1.137),.237,0x343338,'metal',12)
   if(i%2===0)k.beam(V(-79,9.668,z-1.21),V(79,9.668,z-1.21),.062,0x462e2b,'metal')
 }
 for(const x of pillars){
   k.box(x,9.834,-34.5,.801,1.219,69,pale)
   k.box(x,9.202,-34.5,.904,.114,69,0xdfdad3)
   k.box(x,9.137,-34.5,.122,.027,69,0x353438,'metal')
   for(let i=0;i<15;i++){
     const z=-1.28-i*4.653
     k.box(x,9.473,z,.929,.546,.146,0xddd8ce)
     k.box(x+.489,9.39,z,.157,.194,.217,0xcfcac3,'metal')
   }
   for(const z of [-4.21,-35.34,-64.39])column(k,x,z)
 }
 for(const z of [-.78,-35.34,-68.33]){
   k.box(0,9.747,z,158,1.383,.674,0xe3ded4)
   k.box(0,9.029,z,158,.093,.838,pale)
   k.box(0,8.972,z,158,.023,.217,0x38373c,'steel')
   for(let j=0;j<26;j++){
     const x=-75.915+j*6.067
     k.box(x,9.416,z,.166,.817,.862,0xece6dc)
   }
 }
}
