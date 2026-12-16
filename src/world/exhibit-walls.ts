import * as T from 'three'
import {PI,C,V,type Builder} from './build'
import {eastEdge,expoDoors,rear} from '../exhibitors'
import {txt,sign} from './signs'
import {random} from '../space'

const depth=-rear
const rubber=0x333130,steel=0x575759
const metal=0x858481

// Movable acoustic divider along the line of publisher tables, as seen
// behind the NAVER tower. Paired panels, horizontal reveals and a kick rail.
function operable(k:Builder){
 const x=79.196
 const cloth=k.b.material('hall-divider',()=>{
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.947})
   m.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 wall=cameraPosition-vViewPosition*mat3(viewMatrix);
       float d=abs(fract((wall.z+2.11)/-4.768+.5)-.5)*4.768;
       float drop=9.37-wall.y;
       float spot=exp(-d*d*.82*pow(5./max(2.,drop),.85)-.104*pow(drop-3.8,2.));
       float line=1.-smoothstep(0.,.159,abs(wall.y-4.809));
       float thread=.5+.5*cos(1525.*wall.z+sin(wall.y*1991.));
       thread=mix(thread,.5,smoothstep(.0005,.005,length(fwidth(wall))));
       diffuseColor.rgb*=(.823+spot*.467+thread*.134)*(1.-.144*line);
     `)
   }
   return m
 })
 const rng=random(928)
 for(let i=0;i<54;i++){
   const d=(depth-.29)/54,z=-.211-d*(i+.5)
   const tone=C(0x776c61).multiplyScalar(.951+rng()*.097)
   k.box(x,5.009,z,.05,10.006,d,tone,cloth)
   k.box(x+.03,4.925,z+d*.5,.023,9.84,.014,0xb3a794,'steel')
   k.box(x+.032,4.925,z+d*.5-.01,.012,9.84,.0045,0x5c554d,'steel')
 }
 for(const y of [.116,4.809,9.759])k.box(x+.036,y,-depth*.5,.021,.018,depth-.2,0xc6bcb6,'steel')
 k.box(x,.073,-depth*.5,.096,.145,depth-.3,rubber,'metal')
 k.box(x,9.914,-depth*.5,.24,.312,depth-.3,rubber,'steel')
 // Pipe-and-drape behind the narrow tables. Offset the pleats and
 // compress the fabric randomly at the ends of each 10-foot section.
 for(let i=0;i<23;i++){
   const z=-8.89-3.035*i
   const h=2.429+rng()*.041
   const wave=(u:number,v:number)=>.49+.5*Math.sin(119*u+.481*Math.sin(88*u)+.42*v+5*i)
   k.patch(96,4,(u,v)=>V(79.382+.064*wave(u,v),.025+(h-.025)*(1-v)-.036*Math.sin(PI*u),z+3.036*(.5-u)),
     (u,v)=>C(0x222023).multiplyScalar(.603+.53*wave(u,v)), 'fabric',false)
   k.beam(V(79.404,h,z-1.519),V(79.404,h,z+1.519),.017,0x554f49,'steel',6)
   k.pole(79.436,h*.5,z-1.517,.021,h+.014,steel,'metal',6)
 }
 k.block(79.32,-42.276,.319,69.989,2.46)
}
function nozzle(k:Builder,x:number,z:number,y:number,n:number){
 // Circular supply registers project from the high bulkheads.
 const center=V(x,y,z),axis=V(0,-.401,n).normalize()
 const along=(d:number)=>center.clone().addScaledVector(axis,d)
 k.beam(along(-.18),along(.459),.514,0x928b81,'steel',24)
 k.beam(along(.356),along(.489),.562,0xb8b4ac,'steel',24)
 k.beam(along(.491),along(.498),.493,0x1c1c22,'dark',24)
 k.beam(along(.495),along(.503),.373,0x272829,'dark',24)
 for(let j=-3;j<=3;j++){
   const w=Math.sqrt(.46**2-(j*.114)**2)
   k.box(x,y+axis.y*.508+j*.106,z+axis.z*.508+j*n*.042,w*2,.019,.039,0x49494c,'steel',0,n*.38)
 }
}
function disposal(k:Builder,x:number,z:number){
 const ink=sign(k.b,'recycling',512,128,(c,w,h)=>{
   c.fillStyle='#355f8e';c.fillRect(0,0,w,h)
   txt(c,'RECYCLING',w/2,67,55,730,'white','center')
 })
 for(let j=0;j<2;j++){
   const a=x+(j-.5)*.642
   k.box(a,.456,z,.591,.872,.573,j?0x314b73:0x333434,'dark')
   k.box(a,.076,z,.598,.065,.59,rubber,'steel')
   k.box(a,.893,z,.619,.064,.614,0x505458,'steel')
   k.box(a,.929,z,.442,.01,.278,0x101115,'dark')
   if(j)k.panel(a,.756,z-.291,.474,.114,ink,PI)
 }
 k.block(x,z,1.25,.62,.94)
 k.shade(x,z,1.943,1.086,.65,0,'rect')
}
export function exhibitWalls(k:Builder){
 operable(k)
 const width=eastEdge-79
 // Cap the slot between the movable walls and the roof deck.
 for(const x of [79.11,eastEdge-.151])k.box(x,10.422,-depth*.5,.243,.998,depth,0x292827,'steel')
 for(const z of [-.094,rear+.12])k.box(79+width/2,10.435,z,width,1.072,.186,0x242325,'steel')
 for(let j=0;j<23;j++){
   const z=-2.416-3.694*j
   k.box(eastEdge-.211,4.685,z,.018,9.35,.027,0x938b81,'metal')
 }
 k.box(eastEdge-.237,.137,-depth*.5,.092,.273,depth,rubber,'steel')
 for(const y of [3.861,7.348]){
   k.box(eastEdge-.209,y,-depth*.5,.029,.029,depth,metal)
   for(let j=0;j<3;j++){
     const a=j===0?79:expoDoors[j-1]+4.361,b=expoDoors[j]-4.361
     k.box(.5*(a+b),y,-.197,b-a,.021,.015,0xb1a99e)
   }
 }
 for(let j=0;j<47;j++){
   const x=79+width*(j+.5)/47
   if(!expoDoors.some(t=>Math.abs(t-x)<4.399))k.box(x,4.921,-.184,.016,9.834,.022,0xb3aba2)
   k.box(x,8.728,rear+5.583,.023,3.254,.024,0xa69e96)
 }
 for(let bank=0;bank<6;bank++){
   const x=85.587+bank*21.659
   for(let j=0;j<5;j++){
      nozzle(k,x+2.624*j,-.182,7.904,-1)
      nozzle(k,x+2.624*j,rear+5.565,7.924,1)
   }
 }
 for(const x of [89.128,131.835,175.07]){
   const m=sign(k.b,'facilities',1152,172,(c,w,h)=>{
     c.fillStyle='#363330';c.fillRect(0,0,w,h)
     txt(c,'RESTROOMS',w*.428,87,106,675,'#f7f5ef','center')
     txt(c,'→',w*.89,79,134,570,'#ffecdc','center')
   },1.46)
   k.box(x,3.639,-.28,5.996,.931,.128,steel,'metal')
   k.panel(x,3.639,-.351,5.923,.882,m,PI)
   for(const i of [-1,1])k.box(x+i*1.628,1.33,-.195,2.931,2.611,.051,rubber)
   disposal(k,x+4.42,-.589)
 }
 for(const x of expoDoors){
   for(const side of [-1,1]){
     const a=x+side*6.48
     k.box(a,1.543,-.322,.049,3.077,.056,metal,'metal')
     k.box(a,1.016,-.359,2.12,.079,.088,0x999893,'metal')
     for(const s of [-1,1])k.box(a+s*.556,1.921,-.32,.436,.823,.034,0x656970,'steel')
   }
 }
}
