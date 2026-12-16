import * as T from 'three'
import {PI,C,V,type Builder,type Paint,type Surface} from './build'
import {acrossX as X,acrossZ as Z,islandEdge} from '../channel'
import {seaLevel} from '../seafront'
import {random} from '../space'
import {tree,groundShade} from './foliage'
import {bayGlass} from './bay-glass'
import {lamp} from './lanterns'
import {palm} from './palm'

const floor=seaLevel+1.73,canvas=0xe7e1d3,plaster=0xdfd1bf,board=0xb79e8a
const glass=0x233846,iron=0x505661,blue=0x204581,tile=0x853b2c,teal=0x32677c
const randGlass=[0x213645,0x44545b,0x58717e,0x303f49,0x6f7577,0x32485b]

function roofing(k:Builder){
 return k.b.material('coronado-roof',()=>{
   const mat=new T.MeshStandardMaterial({metalness:.117,roughness:.632,vertexColors:true})
   mat.onBeforeCompile=s=>{
     s.vertexShader='varying vec2 roofUV;\n'+s.vertexShader.replace('#include <uv_vertex>',`
       #include <uv_vertex>
       roofUV=position.xz*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
     `)
     s.fragmentShader='varying vec2 roofUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       float panel=roofUV.x*3.574;
       float d=min(.492,max(.016,fwidth(panel)*.68));
       float seam=1.-smoothstep(.058-d,.058+d,abs(fract(panel)-.5));
       float roll=(fract(panel+.5)-.5)*(1.-smoothstep(.461,.883,d));
       float age=sin(floor(panel+.5)*593.)*.044+sin(roofUV.y*.88)*.069;
       diffuseColor.rgb*=1.071+roll*.147+age-seam*.419;
     `)
   }
   return mat
 })
}

// Survey-plane frame. The roof crests and gables use the 2024 elevations,
// the footprint and pitch of each wing are simplified for the view from sea.
function plot(k:Builder,near:Builder,a:number,b:number,angle:number){
 const c=Math.cos(angle),s=Math.sin(angle),cx=X(a),cz=Z(b)
 const point=(u:number,h:number,z:number)=>V(cx+c*u+s*z,floor+h,cz-s*u+c*z)
 function block(set:Builder){
   return (x:number,y:number,z:number,w:number,h:number,d:number,col:Paint,style:Surface='matte',rx=0,rz=0)=>{
    const p=point(x,y,z)
    if(typeof col==='number'&&(col===tile||col===0x884538||col===0xa85a4a))style=roofing(set)
    if(typeof col==='number'&&(col===glass||col===0x425762||col===0x243844||randGlass.includes(col)))style=bayGlass(set.b)
    set.box(p.x,p.y,p.z,w,h,d,col,style,angle,rx,rz)
   }
 }
 const frame=(x:number,y:number,z:number,w:number,h:number,d:number,col:Paint,theta=0)=>{
    const p=point(x,y,z)
    near.box(p.x,p.y,p.z,w,h,d,col,'matte',angle+theta)
 }
 const post=(x:number,y:number,z:number,r:number,h:number,col:Paint)=>{
   const p=point(x,y,z)
   k.pole(p.x,p.y,p.z,r,h,col,'matte',6)
 }
 return {k,near,point,box:block(k),small:block(near),frame,post,angle}
}
type Plot=ReturnType<typeof plot>
function gutter(p:Plot,a:number,y:number,z:number,d:number,h:number,side:number){
 // Looking through a gable at the end of the long row of shops.
 const glassPane=0x243542
 const edge=(x:number)=>p.point(a+side*.024,y+h*(1-Math.abs(x)*2),z+x*d)
 p.k.patch(1,1,(u,v)=>p.point(a,y+v*h,z+d*(u-.5)*(1-v)),()=>C(glassPane),'fabric')
 for(const t of [-.5,.5])p.k.girder(edge(t),edge(0),.147,.132,canvas,'matte')
 for(let j=-6;j<=6;j++){
   const x=j/14,H=h*(1-Math.abs(x)*2)
   p.small(a+side*.032,y+H*.5,z+d*x,.071,H,.067,canvas)
 }
 p.box(a+side*.064,y,z,.198,.166,d,canvas)
}

function pennant(p:Plot,x:number,top:number,z:number,color=blue){
 p.box(x,top+.528,z,.059,1.411,.059,canvas)
 const q=p.point(x,top+1.249,z)
 p.k.patch(5,2,(u,v)=>V(q.x-.853*u,q.y-.394*v-.061*u+.053*Math.sin(6.116*u),q.z+.34*u+.123*Math.sin(7.534*u)),
    (u,v)=>C(color).multiplyScalar(.909+.213*Math.cos(7.14*u)-.182*v),'leaves')
}
function skylight(p:Plot,x:number,y:number,z:number,w:number,h:number,side:number){
 const g=(u:number,v:number,b:number)=>p.point(x+(u-.5)*(1-v)*w,y+v*h,z-b*side)
 p.k.patch(1,1,(u,v)=>g(u,v,0),()=>C(0x283440),'fabric')
 for(const e of [0,1]){
   p.k.patch(1,1,(u,v)=>g(e,v,2.023*u),()=>C(tile),'fabric')
   p.near.girder(g(e,0,-.061),g(0,1,-.061),.103,.126,canvas,'matte')
 }
 p.small(x,y,z+.057*side,w,.074,.121,canvas)
 p.small(x,y+.5*h,z+.036*side,.069,h,.112,canvas)
}

// Repeated square red roofs, blue awnings and glazed triangle ends along
// the shopping plaza. The inner alley separates the two long buildings.
function shopping(p:Plot,units:number,pitch:number,d:number,flag:number){
 const {k,box,small,point}=p
 const r=random(flag*639),h=2.843,H=d*.302,w=units*pitch
 box(0,h*.426,0,w,h*.943,d-.518,board)
 for(const side of [1,-1]){
   const f=side*d/2
   box(0,h*.427,f-side*.239,w,h*.791,.212,glass)
   box(0,h-.29,f,w+.367,.395,.237,plaster)
   box(0,h+.5*H,f*.5,w+.33,.142,Math.hypot(d/2,H)+.189,tile,'matte',side*Math.atan(2*H/d))
   for(let i=0;i<units;i++){
     const a=(i+.5-units*.5)*pitch
     skylight(p,a,h+H*.228,side*d*.401,1.893,1.063,side)
     small(a,h-.873,f+.291*side,pitch-.398,.169,1.307,flag===1?blue:0x1a5265,'matte',side*.247)
     small(a,h-1.033,f+side*.9,pitch-.429,.182,.068,flag===1?blue:0x1a5265)
     for(let j=0;j<6;j++)small(a+(j-2.5)*pitch/6,h*.42,f-side*.104,.064,h*.835,.093,canvas)
     box(a-pitch*.5,h/2,f,.218,h,.272,canvas)
     if(side===1){
       box(a,h+H+.091,0,.551,.731,.569,board)
       small(a,h+H+.418,0,.733,.096,.727,canvas)
       pennant(p,a,h+H+.479,0)
     }
     // Awnings continue around the end of the building, where people
     // queue under the high triangular windows.
     small(a,1.583,f-side*.049,pitch-.32,.078,.127,plaster)
     small(a,.337,f-side*.076,pitch-.32,.334,.172,0xbdb5a3)
     if(i===0||i===units-1)continue
     if(r()>.53)sunshade(p,a,0,f+side*1.997,1.87,blue)
     const pt=point(a,0,f+side*2.771)
     groundShade(k,pt.x,pt.y+.047,pt.z,pitch,2.712,p.angle)
   }
   gutter(p,side*(w+.329)/2,h,0,d,H,side)
   const edge=(w+.356)*side*.5
   small(edge+side*.437,2.087,0,1.266,.156,d-.361,blue,'matte',0,-side*.253)
   small(edge+side*1.051,1.852,0,.092,.214,d-.398,blue)
   for(const j of [-1,1]){
     small(edge+side*.108,1.377,d*.238*j,.116,2.789,.382,canvas)
     if(flag===1)sunshade(p,edge+side*2.421,0,d*.284*j,1.912,blue)
   }
   box(side*(w+.11)/2,1.213,0,.214,2.517,d-.094,glass)
   for(let j=-4;j<=4;j++)small(side*(w+.337)/2,1.222,j*d/9,.081,2.513,.091,canvas)
 }
}
function sunshade(p:Plot,x:number,y:number,z:number,width:number,canvasTint:number){
 const a=p.point(x,y,z)
 p.near.pole(a.x,a.y+.763,a.z,.029,1.622,iron,'matte',5)
 const e=(f:number,t:number)=>{
   const radius=width*.5*t
   return V(a.x+Math.sin(2*PI*f)*radius,a.y+1.81-.346*t,a.z+Math.cos(2*PI*f)*radius)
 }
 p.near.patch(8,1,e,(u)=>C(canvasTint).multiplyScalar(1-.261*(Math.round(u*8)%2)),'fabric')
 p.small(x,y+.596,z,width*.407,.084,width*.409,plaster)
 for(const s of [-1,1]){
    p.small(x+width*s*.283,y+.363,z,.367,.147,.427,iron)
    p.small(x+width*s*.354,y+.571,z,.062,.514,.426,iron)
 }
}

// A glass atrium has a much lighter pitched roof than the terra-cotta
// dormers. The white ribs converge at each lantern.
function lantern(p:Plot,x:number,y:number,z:number,w:number,glassRoof:boolean){
 const h=w*(glassRoof?.493:.397)
 const {k,near}=p
 for(const s of [-1,1])for(const axis of [0,1]){
   const face=(u:number,t:number,lift=0)=>{
     const a=(u-.5)*w*(1-t),b=w*s*.5*(1-t)
     return p.point(x+(axis?a:b),y+h*t+lift,z+(axis?b:a))
   }
   const col=glassRoof?teal:tile
   k.patch(1,1,(u,v)=>face(u,v),u=>C(col).multiplyScalar(.866+.244*u),'fabric')
   if(glassRoof){
     for(let i=0;i<=6;i++)near.girder(face(i/6,0,.041),face(i/6,1,.041),.066,.079,canvas,'matte')
     for(let i=1;i<6;i++)near.girder(face(0,i/6,.054),face(1,i/6,.054),.049,.051,canvas,'matte')
   }
   const a=face(0,0,.036),b=face(1,0,.036)
   k.girder(a,b,.138,.166,canvas,'matte')
 }
 p.box(x,y+h+.08,z,.436,.38,.431,plaster)
 pennant(p,x,y+h+.26,z)
}
function pavilion(p:Plot){
 const {box,small}=p
 box(0,1.319,0,12.874,2.696,6.816,0x425762)
 box(0,.34,0,12.981,.582,6.924,board)
 for(const x of [-3.321,3.321]){
   lantern(p,x,2.65,0,7.171,x>0)
   for(let j=-2;j<=2;j++)small(x+j*1.318,1.35,3.561,.119,2.71,.192,canvas)
   small(x,2.288,3.877,6.333,.155,1.011,teal,'matte',.117)
 }
 for(const s of [-1,1])for(let i=0;i<4;i++)box(6.519*s,1.333,-2.912+i*1.941,.211,2.696,.216,canvas)
}
function restaurant(p:Plot,n:number,italian=false){
 const {k,box,small,point}=p
 const L=n*4.491
 const wall=italian?0xd9a974:0xead9c2
 box(0,.012,1.621,L+2.06,.412,16.311,0xb5ada0)
 box(0,1.764,0,L,3.65,10.357,wall)
 box(0,1.853,5.196,L-.5,2.718,.13,0x243844)
 for(const s of [-1,1]){
  const d=italian?.171:2.61
  box(0,3.548+.5*d,s*2.636,L+.298,.267,Math.hypot(5.28,d),italian?plaster:tile,'matte',s*Math.atan(d/5.28))
  if(!italian)gutter(p,(L+.299)*s/2,3.59,0,10.524,d,s)
  const x=(L+.286)*s/2
  box(x,1.896,0,.288,3.119,9.869,glass)
  box(x+s*.132,.538,0,.437,.839,10.269,italian?0x976c54:0xcac5b1)
  box(x+s*.118,3.394,0,.444,.441,10.393,italian?0xc49d71:canvas)
  for(let i=-4;i<=4;i++){
    small(x+s*.157,1.912,i*1.169,.238,2.912,i%3?.091:.312,italian?0x805346:canvas)
  }
  small(x+s*.181,2.436,0,.185,.085,9.975,italian?0x744e33:canvas)
  small(x+s*.634,3.01,0,1.187,.097,9.754,italian?0xe4dacc:0x6a8b85,'matte',0,-s*.341)
  small(x+s*.941,.925,0,.079,.066,9.917,canvas)
  for(let i=-7;i<=7;i++)small(x+s*.941,.561,i*.681,.061,.793,.052,canvas)
  for(let n=-1;n<=1;n++){
    const q=point(x+s*1.131,.037,n*3.25)
    k.ball(q.x,q.y+.501,q.z,.587,.592,1.363,0x42603c,'matte',7)
  }
 }
 const awning=italian?0xd7c7ae:0x1e70ba
 for(let i=0;i<n;i++){
    const a=4.491*(i+.5)-L/2
    box(a-2.227,1.76,5.411,.263,3.521,.369,wall)
    box(a,3.19,5.891,4.435,.143,1.961,awning,'matte',.238)
    for(const j of [-1,0,1])small(a+j*1.122,1.688,5.312,.087,2.844,.106,italian?0x835341:canvas)
    small(a,.401,5.387,4.278,.566,.18,plaster)
    if(i%2||italian)sunshade(p,a,.219,7.742,2.994,awning)
    if(!italian&&i===0)lantern(p,a,3.46,3.272,5.872,true)
    if(!italian&&(i===1||i===3)){
       const white=i===1,faces=white?0xf7f7f1:0x572e20
       const w=4.393,base=3.153,H=2.035,edge=6.371
       const tri=(u:number,v:number)=>point(a+(u-.5)*w*(1-v),base+v*H,edge)
       k.patch(1,1,tri,()=>C(faces),'leaves')
       for(const u of [0,1]){
         k.girder(tri(u,0),tri(.5,1),.173,.186,canvas,'matte')
         small(a+(u-.5)*(w/2),base+.971,4.135,w*.701,.199,4.629,tile,'matte',0,(1-2*u)*.737)
         small(a+(u-.5)*(w-.143),1.733,edge,.258,3.01,.291,faces)
       }
       small(a,3.216,edge,w,.342,.192,faces)
       small(a,2.696,edge,w-.349,.108,.08,canvas)
       for(let j=-1;j<=1;j++)small(a+j*1.77,1.468,edge,.151,2.563,.192,faces)
       if(!white){
          const o=point(a,3.958,edge+.134)
          k.pole(o.x,o.y,o.z,.043,.373,canvas,'matte',8)
          k.beam(point(a,3.958,edge+.057),point(a,3.958,edge+.14),.423,canvas,'matte',16)
          k.beam(point(a,3.958,edge+.12),point(a,3.958,edge+.19),.326,glass,'matte',16)
       }
    }
 }
 box(0,.72,9.628,L+1.991,.108,.075,canvas)
 for(let j=0;j<=n*5;j++){
    const x=(j/(n*5)-.5)*(L+1.88)
    small(x,.562,9.623,.073,.742,.072,canvas)
    if(j%3===0){
       const t=point(x,-.932,9.173)
       k.pole(t.x,t.y,t.z,.168,2.565,0x5e5146,'matte',7)
    }
 }
}

// The bayside apartments are described as groups of balconies. Change
// their recess depth and allow for the white gable ends above the eaves.
function mansard(p:Plot,units:number,n:number,shade:number,seed:number){
 const {box,small,k,point}=p
 const r=random(seed),pitch=4.932,w=units*pitch,f=2.417,h=f*n
 const roof=seed%2?0x884538:0xa85a4a
 box(0,h/2,0,w,h,12.281,shade)
 for(const s of [-1,1]){
   box(0,h+.766,s*3.198,w+.784,.253,6.817,roof,'matte',s*.277)
   box(0,h-.176,s*6.231,w+.641,.318,.531,plaster)
   box(s*w*.5,h+.549,0,.118,1.243,8.675,shade)
 }
 const glassPane=(i:number)=>randGlass[(i+Math.floor(5*r()))%randGlass.length]
 for(let j=0;j<units;j++){
    const a=(j+.5)*pitch-w*.5,projection=j%3===2?.189:j%3===0?1.298:1.012
    const z=6.078+projection,trim=seed%2===0?canvas:0xcdc6b7
    box(a,h*.5,z-projection*.5,pitch,h,projection,shade)
    if(j%3!==2){
       box(a,h-.249,z-.396,pitch*.674,1.443,2.779,shade)
       box(a,h-.29,z+1.024,pitch*.588,1.288,.093,glassPane(j))
       small(a,h-.295,z+1.074,.079,1.302,.081,trim)
       for(const side of [-1,1]){
         box(a+side*.939,h+.996,z-.444,2.464,.137,3.339,roof,'matte',0,-side*.624)
       }
       k.patch(1,1,(u,t)=>point(a+(u-.5)*3.752*(1-t),h+.399+t*1.335,z+1.123),()=>C(trim),'leaves')
       for(let i=-1;i<=1;i++){
          const H=1.097-.32*Math.abs(i)
          small(a+i*.68,h+.298+H*.5,z+1.163,.572,H,.061,glass)
       }
    }
    for(let i=0;i<n;i++){
       const y=f*(i+.535),bay=i<n-1||j%3===2
       if(bay){
         const c=glassPane(i+j)
         for(let a1=-1;a1<=1;a1++){
           box(a+a1*1.31,y,z+.066,1.128,i===0?1.638:1.324,.133,c)
           small(a+a1*1.31,y+.019,z+.141,.034,1.286,.047,trim)
         }
       }
       if(j%3!==2&&i<n-1){
          box(a,y-1.241,z+.537,pitch-.132,.189,1.474,trim)
          small(a,y-.501,z+1.273,pitch-.15,.081,.085,iron)
          small(a,y-.795,z+1.246,pitch-.24,.467,.062,0x788586)
          for(let j1=0;j1<=5;j1++)small(a+(j1-2.5)*.921,y-.873,z+1.297,.068,.756,.098,trim)
       }
    }
    box(a-pitch/2,h*.497,z+.618,.217,h,.223,trim)
    box(a-pitch/2,h-.811,-2.873,.509,3.674,.746,shade)
    if(j%2===0)box(a+1.251,h+1.549,-1.73,.806,2.672,1.029,trim)
 }
 for(const s of [-1,1])for(let i=0;i<n;i++)for(let j=-2;j<=2;j++)
   box(s*w*.5,f*(i+.528),j*2.179,.147,f*.526,1.169,glassPane(i))
}
export function islandBuildings(k:Builder,near:Builder){
 const at=(x:number,z:number,yaw:number)=>plot(k,near,x,z,yaw)
 const r=random(4744)
 shopping(at(317,-1227,-.563),4,6.381,12.456,1)
 shopping(at(355,-1206,-.562),4,6.422,12.723,1)
 shopping(at(262,-1219,-1.33),3,6.379,9.164,2)
 pavilion(at(342.9,-1172.2,.998))
 restaurant(at(244.6,-1133,.342),5)
 restaurant(at(156.83,-1127,.329),7,true)
 // Setbacks leave the sand clear east of the pier and on the return arm.
 mansard(at(446,-1247,-.496),7,4,0xe5d9ce,333)
 mansard(at(496,-1269,.222),5,4,0xe5ded4,681)
 mansard(at(564,-1246,.348),8,5,0xe9ded4,152)
 mansard(at(622,-1254,.224),6,4,0xe4dacf,467)
 mansard(at(485,-1316,0),9,4,0xd3c4b3,258)
 mansard(at(108,-1177,.211),5,3,plaster,579)
 mansard(at(159,-1197,.278),5,3,0xd6c0ab,140)
 for(const [x,z] of [[280,-1195],[284,-1152],[276,-1147],[323,-1185],[308,-1160],[256,-1159],[210,-1136],[188,-1138],[227,-1148],[243,-1149]]){
   tree(k,X(x),Z(z),floor-.024,3.945+r()*2.491,5.721,1253+Math.floor(x),true)
   lamp(k,X(x)+.884,floor+.065,Z(z)+.313,0xffbd73,6.714,5.113,-.481,0)
 }
 // Trees and lamps at the back screen the parking aisles. The high, thin
 // Washingtonia trunks are concentrated on the beach side of the shops.
 for(let i=0;i<80;i++){
   const a=123+r()*535
   const z=islandEdge(X(a))-(a<254?32:69)-r()*30
   tree(k,X(a),z,floor-.071,5.294+4.975*r(),6.817+2.373*r(),1854+i)
 }
 const row=[[247,-1147],[263,-1142],[278,-1148],[251,-1154],[215,-1148],[311,-1154],
   [314,-1152],[318,-1155],[321,-1157],[336,-1166],[369,-1170],[375,-1171],[382,-1175],
   [392,-1180],[400,-1186],[404,-1189],[411,-1191],[417,-1197],[451,-1198],[466,-1198]]
 for(const [i,[a,b]] of row.entries()){
   palm(k,X(a),Z(b),7.658+3.738*r(),1.93+.874*r(),4523+i,floor-.126)
   lamp(k,X(a)-.558,floor+.496,Z(b)+.947,i%5===0?0x85daca:0xffc396,14.486,11.072,-.316,.061)
 }
 for(let i=0;i<50;i++){
   const a=X(104+11.56*i),dist=a<X(205)?31:57
   const z=islandEdge(a)-dist-r()*4.6
   if(a>X(288)&&a<X(389)&&z>Z(-1246))continue
   tree(k,a,z,floor-.142,3.393+4.127*r(),3.493+r()*4.969,7101+i)
 }
}
