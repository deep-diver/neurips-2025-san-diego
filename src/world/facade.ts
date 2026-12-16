import {lamp} from './lanterns'
import * as T from 'three'
import {V,C,WHITE,PI,texture,painter,type Building,type Builder,type Surface} from './build'
import {glass} from './lighting'
import {conference,sign,txt} from './signs'
import {lobbyDoors,random} from '../space'
import {eastEdge} from '../exhibitors'
import {stairX,halfWidth} from '../grand'

const limestone=0xd4cdbf,cap=0xe2ddd0,trim=0xe5e5d8,shade=0xa0978d,steel=0x898883
const teal=0x2d6368,midnight=0x173442

function storefront(b:Building){
 return b.material('reflective-storefront',()=>{
  const m=new T.MeshStandardMaterial({roughness:.19,metalness:.55,side:T.DoubleSide,vertexColors:true})
  // A distant skyline reflected in the curved curtain wall. Keep its
  // direction anchored in world space, even on the slanted end glazing.
  const dusk={value:0},night={value:0}
  b.onFrame.push(()=>{dusk.value=b.dusk;night.value=b.night})
  m.onBeforeCompile=s=>{
   s.uniforms.dusk=dusk
   s.uniforms.night=night
   s.fragmentShader='uniform float dusk,night;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 envRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float u=atan(envRay.x,envRay.z);
    float bank=floor(u*12.);
    float line=.039+.26*pow(.5+.5*sin(bank*878.445),4.);
    float mask=smoothstep(-.004,.006,envRay.y-line);
    float sun=pow(max(0.,dot(envRay,normalize(vec3(-.47,.36,.78)))),98.);
    vec3 blue=mix(vec3(.154,.344,.475),vec3(.57,.391,.279),dusk);
    blue*=.88+.26*sin(u*12.+envRay.y*3.1)*cos(u*2.94+envRay.y*9.);
    float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    vec3 tint=blue*(mask*.52+.13+.24*max(envRay.y,0.))+.64*sun;
    float floorShade=.84+.14*sin(envRay.y*274.);
    outgoingLight=outgoingLight*(.736+.237*mask)+tint*(.36+fresnel*.69)*mix(floorShade,1.,mask);
    vec3 rayPos=cameraPosition-vViewPosition*mat3(viewMatrix);
    float bay=sin(floor(rayPos.x*.473)*543.4);
    float strip=1.-smoothstep(.0,.327,abs(fract(rayPos.y*1.149)-.64));
    vec3 lit=mix(vec3(.144,.624,.481),vec3(.93,.816,.665),smoothstep(-.36,.182,bay));
    outgoingLight+=lit*night*(.335+.145*bay+.151*strip)*(.51+.441*abs(envRay.y));
    #include <opaque_fragment>
   `)
  }
  return m
 })
}
function barrel(k:Builder,x:number,width:number,z:number,y:number,rad:number,full=false,clear=false){
 const material=clear?glass(k.b,.216):storefront(k.b)
 const max=full?PI:PI/2
 const arc=(a:number,t:number,r=rad)=>V(a,y+r*Math.sin(t),z+r*Math.cos(t))
 const count=Math.round(width/(rad<2?1.78:1.468))
 const bands=full?8:4,seg=bands*4
 const rand=random(Math.floor(Math.abs(x)*527))
 const tints=Array.from({length:count},()=>C(rand()>.15?teal:0x296378).multiplyScalar(.85+.31*rand()))
 k.patch(count*2,seg,(u,t)=>arc(x+(u-.5)*width,t*max),(u,t)=>tints[Math.min(count-1,Math.floor(u*count))].clone().multiplyScalar(.79+.37*t),material)
 for(let j=0;j<=count;j++){
   const a=x+width*(j/count-.5)
   const r=rad+.044
   for(let n=0;n<seg;n++){
     const p=arc(a,max*n/seg,r),q=arc(a,max*(n+1)/seg,r)
     k.girder(p,q,.067+(j%5===0?.058:0),.102,trim,'steel')
   }
 }
 for(let j=0;j<=bands;j++){
   const t=j/bands*max,p=arc(x,t,rad+.013)
   k.box(x,p.y,p.z,width+.05,j?.044:.116,j?.059:.125,j?0x908f89:trim,'steel',0,-t)
 }
}
function fan(k:Builder,x:number,z:number,y:number,r:number,side:number,accent:boolean){
 const point=(t:number,rad:number,offset=0)=>V(x+side*offset,y+rad*Math.sin(t),z+rad*Math.cos(t))
 const inner=r*.311
 k.patch(32,1,(u,v)=>point(PI*u,v*r),(_,v)=>C(0x265c54).multiplyScalar(.64+.33*v),storefront(k.b))
 for(const [rad,w] of [[inner,.123],[r*.74,.045],[r,.131],[r+.211,.188]]){
   for(let i=0;i<20;i++)k.beam(point(PI*i/20,rad,.063),point(PI*(i+1)/20,rad,.063),w,cap,'paint',7)
 }
 for(let i=0;i<=6;i++)k.beam(point(i*PI/6,inner,.046),point(i*PI/6,r,.046),i===3?.124:.049,trim,'steel')
 k.box(x,y-.533,z,.381,1.141,r*2.118,limestone)
 if(accent){
  k.beam(V(x,y,z),V(x+side*.276,y,z),inner,trim,'paint',32)
  k.beam(V(x+side*.2,y,z),V(x+side*.329,y,z),inner*.881,0xb12642,'steel',32)
 }
}
// The round window is a radial pattern in bottle green glass.
function rosette(k:Builder,x:number,z:number,y:number,r:number){
 const light=0x91aaa5
 k.box(x,y,z,r*2.41,r*2.45,1.118,limestone)
 for(let side of [-1,1]){
   k.box(x,y+side*r*1.21,z,r*2.46,.188,1.326,cap)
   k.box(x+side*r*1.18,y,z,.18,r*2.27,1.201,cap)
 }
 k.beam(V(x,y,z),V(x,y,z+.683),r,0x123e35,storefront(k.b),56)
 const point=(a:number,rad:number,depth=.762)=>V(x+Math.sin(a)*rad,y+Math.cos(a)*rad,z+depth)
 for(const [rad,width] of [[r*.2,.123],[r*.76,.066],[r,.096],[r+.173,.152]]){
    for(let j=0;j<48;j++)k.beam(point(j*PI/24,rad),point((j+1)*PI/24,rad),width,rad>r?cap:light,'steel')
 }
 for(let j=0;j<32;j++){
   const a=j*PI/16
   k.beam(point(a,j%2?r*.76:r*.22),point(a,r),j%4?.039:.094,light,'steel')
 }
 k.beam(V(x,y,z+.685),V(x,y,z+.746),r*.186,0x306154,'metal',24)
}
function west(b:Building){
 const k=b.section(p=>p.x> -128&&(p.z>=17.62||(p as T.Vector3).y>6.1))
 const left=stairX+halfWidth+1.769
 const bays=11,span=(eastEdge-left)/bays,x0=left+bays*span/2
 // Two stepped galleries above the public concourse.
 k.box(x0,13.26,-3.12,bays*span+.95,5.15,8.196,0xbcb3a5)
 k.box(x0,10.684,4.89,bays*span+.87,2.66,6.46,limestone)
 k.box(x0,13.875,7.33,bays*span+.753,3.768,1.131,teal,storefront(b))
 k.box(x0,9.48,14.23,bays*span+.882,3.54,.56,limestone)
 k.box(x0,7.286,17.453,bays*span+1,1.65,1.485,limestone)
 k.box(x0,14.034,1.888,bays*span+.91,3.305,13.885,limestone)
 k.box(x0,4.205,21.99,bays*span+.623,.778,8.146,limestone)
 k.box(x0,3.782,22.027,bays*span+.665,.146,8.209,shade)
 k.box(x0,4.036,26.024,bays*span+.658,.428,.255,0xb1a99b)
 k.box(x0,4.432,26.034,bays*span+.711,.22,.223,cap)
 k.box(x0,4.691,18.16,bays*span+.794,1.531,.18,0x245067,storefront(b))
 for(let i=0;i<bays;i++){
   const start=left+span*i,x=start+span/2
   barrel(k,x,span-.403,4.09,15.287,4.151,true)
   barrel(k,x,span-.397,14.047,7.94,3.872,true)
   barrel(k,x,span-.123,23.88,4.522,2.082,true)
   k.box(x,12.056,8.54,span-.4,.517,1.452,cap)
   k.box(x,8.101,17.909,span-.4,.351,.74,cap)
   k.box(x,14.4,9.02,span-.33,3.683,.09,teal,storefront(b))
   for(let j=1;j<6;j++)k.box(start+j*span/6,14.34,9.134,.072,3.68,.103,trim,'steel')
   for(let j=0;j<4;j++)k.box(x,12.57+.77*j,9.149,span-.43,.074,.113,trim,'steel')
   if(i%3!==0){
     k.box(x,12.029,11.416,span-.82,.858,2.162,0x7a7763)
     for(let j=0;j<16;j++){
       k.ball(x+(j-7.5)*(span-1.43)/16,12.52+.184*Math.sin(67*j+i),11.72,.76,.526,.656,j%2?0x667b38:0x596934,'matte',7)
     }
   }else{
     k.girder(V(x,15.207,9.04),V(x,11.468,14.068),span-.492,.193,0x205364,storefront(b))
     for(let j=0;j<6;j++)k.girder(V(start+.37+j*(span-.74)/5,15.281,9.088),V(start+.37+j*(span-.74)/5,11.658,14.037),.075,.122,cap)
   }
   for(let j=0;j<5;j++){
     k.box(x+(j-2)*3.13,3.679,22.707,.306,.17,7.224,shade)
     k.pole(x+(j-2)*3.13,3.575,23.27,.182,.052,0xffebd3,'light',12)
     lamp(k,x+(j-2)*3.13,3.475,23.27,0xffdda6,7.52,7.358,.686,.142)
   }
 }
 for(let i=0;i<=bays;i++){
   const x=left+span*i
   const rear=V(x,26.817,1.958),front=V(x,4.548,26.069)
   const frontWeb=(z:number)=>V(x,26.817-(z-1.958)*.924,z)
   // Sloped paired beams, stopped cylindrical end cap, cross braces and
   // the smaller triangular aperture above each fanlight.
   for(const s of [-1,1]){
     const shift=V(s*.386,0,0)
     k.girder(rear.clone().add(shift),front.clone().add(shift),.446,1.078,cap)
     k.girder(V(x+s*.388,16.766,2.003),V(x+s*.386,27.022,2.003),.447,1.063,limestone)
     k.beam(V(x+s*.41,4.69,25.928),V(x+s*.616,4.69,25.928),.43,0xbeb8ac,'paint',20)
     k.beam(V(x+s*.61,4.69,25.928),V(x+s*.63,4.69,25.928),.218,0xa39f97,'metal',16)
   }
   k.girder(rear,front,.437,.791,shade)
   k.box(x,22.116,4.315,.843,.647,4.691,limestone)
   k.girder(V(x,18.892,2.11),frontWeb(6.767),.813,.656,limestone)
   k.box(x,18.524,6.32,.779,1.139,8.608,limestone)
   k.girder(V(x,11.548,9.083),frontWeb(11.38),.861,.698,limestone)
   k.box(x,13.54,9.349,.792,8.92,.78,limestone)
   k.girder(V(x,12.535,10.011),frontWeb(14.69),.73,.619,limestone)
   k.box(x,10.786,13.891,.829,.934,9.341,limestone)
   k.box(x,6.551,18.074,.902,5.73,.845,limestone)
   k.girder(V(x,5.267,18.82),frontWeb(20.183),.685,.575,limestone)
   k.box(x,5.592,21.058,.812,.848,6.12,limestone)
   k.pole(x,8.172,9.647,.61,7.104,cap,'paint',20)
   for(const side of [-1,1]){
     if(i===0&&side>0||i===bays&&side<0)continue
     fan(k,x+.423*side,5.139,15.416,3.601,side,i===0)
     fan(k,x+.431*side,13.964,7.982,3.716,side,i===0)
   }
 }
 rosette(k,left+span*5.5,15.278,14.841,4.76)
 for(const s of [-1,1]){
    const x=left+span*5.5+s*5.31
    k.girder(V(x,20.74,15.06),V(x,16.248,9.56),.891,.876,limestone)
 }
 k.finish()
}
function east(b:Building){
 const k=b.section(p=>p.x<176&&(p.z>=17.62||(p as T.Vector3).y>6.1))
 const begin=-133.33,end=stairX-halfWidth-1.58,width=end-begin,center=(begin+end)/2
 // The expansion on the other side of the stairs has a continuous
 // silver barrel behind a folded glass roof, without the diagonal piers.
 const top=(u:number)=>V(0,13.746+9.39*Math.sqrt(Math.max(0,1-u*u)),1.32+8.96*u)
 k.patch(5,36,(u,v)=>{
   const p=top(v);p.x=begin+u*width;return p
 },(_,v)=>C(0xb1b6be).multiplyScalar(.863+.162*v),'fabric')
 for(let j=1;j<30;j++){
  const p=top(Math.sin(.5*PI*j/30))
  k.box(center,p.y,p.z,width,.04,.126,0xaab0b8,'steel')
 }
 k.box(center,13.266,4.33,width,3.301,11.846,0xaba99e)
 k.box(center,14.355,10.579,width,3.466,.85,midnight,storefront(b))
 k.box(center,7.27,18.254,width,2.31,.76,limestone)
 k.box(center,4.315,20.655,width,.401,5.392,limestone)
 k.box(center,4.12,23.342,width,.158,.124,0x948d81,'steel')
 const count=9,span=width/count
 barrel(k,center,width,8.282,15.278,4.043)
 k.box(center,15.204,12.314,width,.375,.511,cap)
 k.box(center,13.42,11.29,width,2.957,.171,0x255162,storefront(b))
 k.box(center,11.939,12.01,width,.461,2.612,limestone)
 for(let i=0;i<count;i++){
   const x=begin+span*(i+.5)
   barrel(k,x,span-1.043,14.201,8.19,4.423,true)
   k.box(x,7.723,18.497,span-.92,.972,.099,0x1a404d,storefront(b))
   k.box(x,5.241,18.458,span-.93,1.803,.177,0x1f4856,storefront(b))
   k.box(x,6.535,18.6,span-.86,.722,.19,cap)
   for(let j=0;j<=6;j++){
    k.box(x+span*(j/6-.5),13.508,11.403,.082,3.082,.123,trim,'steel')
    k.box(x+span*(j/6-.5),5.323,18.565,.081,1.51,.061,trim,'steel')
    k.box(x+span*(j/6-.5),7.712,18.564,.063,.971,.061,trim,'steel')
   }
   for(let j=0;j<4;j++){
    k.box(x,12.403+j*.782,11.422,span,.042,.077,0xaaaead,'steel')
   }
   for(let j=0;j<8;j++){
    const a=x+span*(j/8-.5)+span/16
    k.box(a,4.507,20.817,.163,.254,5.611,trim,'steel',0,.083)
    k.box(a,4.031,20.967,.12,.196,5.264,cap,'steel')
    k.box(a,3.916,20.934,.073,.039,1.265,0xfff9df,'light')
    lamp(k,a,3.868,20.934,0xfff5df,6.815,6.08,.475,0)
   }
 }
 for(let i=0;i<=count;i++){
    const x=begin+span*i
    k.box(x,9.82,14.997,1.16,6.165,7.144,limestone)
    k.box(x,14.039,11.826,1.151,3.989,1.66,limestone)
    k.box(x,10.1,18.573,.626,5.321,.218,0xbeb7a9)
    k.box(x,10.1,18.692,.052,5.312,.046,shade)
    k.box(x,13.167,11.39,1.462,.437,2.914,cap)
 }
 // Slanted blue glass sawteeth stepping down next to the grand staircase.
 const g=end+.412
 for(let i=0;i<3;i++){
    const z=2.041+i*5.94,y=21.693-i*3.611
    const a=V(g,y,z),q=V(g,y-13.497,z+16.178)
    k.girder(a,q,1.299,1.143,0xb3b5b7,'steel')
    const low=V(g,y-3.555,z+.534),high=V(g,y-16.782,z+16.428)
    k.girder(low,high,1.35,4.462,teal,storefront(b))
    for(let j=0;j<=6;j++){
      const p=a.clone().lerp(q,j/6).add(V(.73,-.33,0))
      k.girder(p,p.clone().add(V(0,-2.82,-2.235)),.127,.187,0x9dabad,'steel')
    }
 }
 const incline=(z:number)=>9.04-.508*(z-18.42)
 k.girder(V(end,9.323,18.061),V(end,.534,35.633),.924,1.054,0xb8b8b5)
 for(let j=0;j<10;j++){
   const z=18.42+j*1.728,h=incline(z)
   k.box(end,h/2,z,.613,h,1.764,teal,storefront(b))
   k.box(end-.089,h/2,z-.81,.622,h+.516,.115,trim,'steel')
   k.box(end,h+.131,z,.686,.941,1.765,0xadb1b2,'steel')
   for(let i=1;i<h;i++)k.box(end-.076,i,z,.535,.038,1.729,steel,'metal')
 }
 k.finish()
}
function hallNames(b:Building){
 const k=b.section(p=>p.z> -2)
 for(const [i,x] of lobbyDoors.entries()){
    const west=x>stairX
    const label=['F','E','D','C','B2','B1','A'][i],z=west?26.23:23.54
    const signFace=sign(b,'entrance-'+label,640,400,(c,w,h)=>{
      c.fillStyle='#8f193b';c.beginPath();c.ellipse(320,200,313,192,0,0,2*PI);c.fill()
      txt(c,label,320,202,label.length>1?261:296,750,'#fff','center',441)
    },.79)
    signFace.alphaTest=.415
    k.beam(V(x,3.913,z-.127),V(x,3.913,z),1.026,0x761d39,'steel',32)
    k.panel(x,3.913,z+.018,3.302,2.078,signFace)
    k.box(x,3.494,18.162,7.915,.512,.236,0xd3cfc6)
    const legend=sign(b,'entrance-'+label+'-word',2176,153,(c,w,h)=>{
      c.fillStyle='#ddd8cb';c.fillRect(0,0,w,h)
      txt(c,'LOBBY  '+label,w/2,h/2,111,680,'#312f36','center',1168)
    },.76)
    k.panel(x,3.498,18.293,7.89,.488,legend)
    for(const s of [-1,1]){
      k.box(x+s*5.074,1.851,18.421,1.031,3.702,.109,midnight,'metal')
      k.panel(x+s*5.074,1.857,18.496,1.014,3.328,conference(b,true,s>0?2:1,1.014/3.328))
    }
 }
 k.finish()
}
export function frontage(b:Building){
 west(b);east(b);hallNames(b)
 // The stair crosses in front of the foyer. Its two service wings taper
 // down to the public plaza, leaving the entire bottom flight accessible.
 for(const s of [-1,1]){
   const x=stairX+s*(halfWidth+.933)
   b.map.add(x,(18+39.87)/2,1.84,21.87,6)
 }
}
