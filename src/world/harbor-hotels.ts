import * as T from 'three'
import {C,V,PI,WHITE,texture,painter,type Builder,type Paint,type Surface} from './build'
import {rooms,crown} from './after-hours'
import {lamp} from './lanterns'
import {sign,txt} from './signs'
import {random,TAU} from '../space'
import {tree} from './foliage'
import {palm} from './palm'
import {bayGlass} from './bay-glass'
import {curtainWall} from './curtain-wall'
import {sightlines,towerWall,westX as X,westZ as Z,roofY as Y} from '../harbor-plan'
import {embankment as grade} from '../seafront'

const limestone=0xe1ddd5,white=0xf5f4ea,stone=0xd0c5b0,ink=0x364353,sea=0x517b8f
type Point=T.Vector3
function span(k:Builder,a:Point,b:Point,tall:number,deep:number,col:Paint,style:Surface='matte'){
  const dir=Math.atan2(b.z-a.z,b.x-a.x)
  k.box((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,a.distanceTo(b)+.027,tall,deep,col,style,-dir)
}
function elevated(k:Builder,x0:number,z0:number,x1:number,z1:number,y0:number,y1:number,col:Paint,style:Surface='matte'){
 const lo=Y(y0),hi=Y(y1)
 k.box(X((x0+x1)/2),(lo+hi)/2,Z((z0+z1)/2),Math.abs(X(x1)-X(x0)),hi-lo,Math.abs(Z(z1)-Z(z0)),col,style)
}
function marriott(k:Builder,north:boolean){
 const p=(side:boolean,t:number,y:number)=>{
   const {x,z}=towerWall(north,side,t)
   return V(X(x),y,Z(z))
 }
 const top=Y(north?86.19:86.31),bottom=Y(14.2)
 const full=top-bottom,n=north?56:62
 const material=curtainWall(k.b,north?'north':'south',north?[X(715),Z(-132)]:[X(623),Z(-126)],sightlines,n,21)
 const join=(a:number,b:number,t:number,y:number)=>p(false,t,y).lerp(p(true,t,y),a/b)
 for(const side of [true,false]){
   k.patch(n,1,(t,v)=>p(side,t,top-full*v),()=>C(WHITE),material)
   for(let i=0;i<n;i++){
      for(const [h,s,d,c] of [[top+.41,1.066,.294,0xf3efe7],[top-.177,.128,.236,ink],[bottom-.23,.48,.39,stone]]){
        span(k,p(side,i/n,h),p(side,(i+1)/n,h),s,d,c)
      }
   }
   for(const f of north?[.088,.789,.868]:[.044,.096,.833,.888]){
      const lo=p(side,f-.004,top-full*.5),hi=p(side,f+.004,top-full*.5)
      span(k,lo,hi,full+.23,.42,0x38546b,'metal')
      const a=lo.lerp(hi,.5)
      k.box(a.x,a.y,a.z,.091,full,.066,0xc1d1d4,'matte')
   }
 }
 // Silver end caps and the narrow black vertical mullions of the South Tower.
 for(const t of [0,1]){
    const a=p(false,t,top-full/2),b=p(true,t,top-full/2)
    if(a.distanceTo(b)<1.81){
      span(k,a,b,full+1.77,1.077,0x253b49,'metal')
    }else{
      k.patch(1,1,(u,v)=>join(u,1,t,top-v*full),()=>C(WHITE),material)
      for(let j=0;j<=8;j++){
        const q=a.clone().lerp(b,j/8)
        k.box(q.x,q.y,q.z,.278,full+.86,.51,j%4===0?0xb9bec1:0x597788,'steel')
      }
      span(k,a.clone().setY(top+.44),b.clone().setY(top+.44),1.09,.55,limestone)
    }
 }
 for(const y of [top,bottom])k.patch(n,1,(u,v)=>join(v,1,u,y),()=>C(limestone),'fabric')
 for(let i=1;i<10;i++){
   const a=join(1,2,i/11,top+1.481),b=join(1,2,(i+1)/11,top+1.481)
   span(k,a,b,2.364,4.723,0xafb1ac)
   span(k,a.clone().setY(top+2.738),b.clone().setY(top+2.738),.154,4.88,0xe6e1d8)
 }
 // Compact red lettering is drawn across individual segments of the cornice.
 const name=sign(k.b,'marriott-cornice',512,96,(c,w,h)=>{
   c.fillStyle='#e9e7de';c.fillRect(0,0,w,h)
   txt(c,'Marriott',w*.5,50,91,752,'#ad222a','center',410,'Georgia, serif')
 })
 if(north){
   const a=p(true,.361,top+.383),b=p(true,.491,top+.383)
   const q=a.clone().lerp(b,.5)
   const ry=Math.atan2(a.z-b.z,b.x-a.x)
   k.panel(q.x+.344*Math.sin(ry),q.y,q.z+.344*Math.cos(ry),6.549,1.229,name,ry)
 }else{
   const q=p(true,.428,top+.411),b=p(true,.441,top+.411)
   const ry=Math.atan2(b.z-q.z,q.x-b.x)
   k.panel(q.x+.368*Math.sin(ry),q.y,q.z+.368*Math.cos(ry),6.548,1.231,name,ry)
 }
}
function marinaHotel(k:Builder){
 const r=random(3462)
 marriott(k,false);marriott(k,true)
 // Entrance podium, waterfront restaurant, twin pool courts, palm avenue.
 elevated(k,546,-167,610,-77,3.22,17.197,limestone)
 elevated(k,545,-168,604,-84,17.18,17.64,stone)
 elevated(k,584,-131,756,-96,3.25,13.86,limestone)
 elevated(k,690,-162,808,-95,3.8,15.88,stone)
 elevated(k,692,-160,816,-57,4,14.13,limestone)
 elevated(k,760,-141,833,-62,4,24.54,0xe9ddd0)
 for(const s of [545,564,584,602,766,783,801]){
   elevated(k,s,-165,s+14,-164,10.88,14.68,0x547685)
 }
 for(const [a,b] of [[546,604],[726,806],[586,757]]){
   const z=a===586?-131:-168.09
   elevated(k,a,z,b,z-.3,6.1,9,0x476171)
   elevated(k,a,z-.93,b,z+.16,9,9.48,white)
   for(let x=a;x<b;x+=4.37)elevated(k,x,z-.53,x+.48,z,4.14,10.18,0xe3e2d6)
 }
 const decks:[[number,number,number,number],[number,number,number,number]]=[[646,-165,8,7],[684,-165,16,5]]
 for(const [xx,zz,w,d] of decks){
    k.ball(X(xx),grade+.39,Z(zz),w,.096,d,0x78caca,'metal',22)
    for(let i=0;i<18;i++){
      const a=i/18*TAU
      const x=X(xx)+(w+1.355)*Math.cos(a),z=Z(zz)+(d+1.474)*Math.sin(a)
      k.box(x,grade+.576,z,.677,.234,1.733,0xaaa59e,'matte',PI*.5-a)
      if(i%3===0){
         k.pole(x,grade+1.873,z,.922,.412,0xe1d7c1,'matte',8,.067)
         lamp(k,x,grade+1.486,z,0xffdaaa,5.612,4.753,.355,.116)
      }
    }
 }
 for(let j=0;j<3;j++)for(const s of [-1,1]){
   const x=X(668)+(20.647+j*3.74)*s,z=Z(-174)-1.567*j
   palm(k,x,z,7.94+j*.8,3.4,245+j+s*6,grade+.21)
   lamp(k,x-.118,grade+.458,z-1.182,0xffc878,19.36,11.167,-.186,.093)
 }
 const x=X(669),z=Z(-182)
 for(const [height,d,r1,r2,color] of [[.324,.623,13.691,13.771,stone],[2.611,4.122,12.243,12.243,0x547f8b],
     [4.762,.423,13.421,13.517,white],[5.417,1.1,13.442,8.88,0xb0b4ba],[6.194,.556,8.955,2.612,0xd4d4c9]]){
    k.pole(x,grade+height,z,r1,d,color,'matte',49,r2)
 }
 for(let i=0;i<33;i++){
   const a=i*TAU/33
   k.pole(x+12.243*Math.sin(a),grade+2.326,z+12.243*Math.cos(a),.116,4.809,limestone,'matte',6)
 }
 k.pole(x,grade+8.008,z,5.546,3.446,0x496169,'metal',29)
 k.pole(x,grade+10.214,z,6.824,1.343,0xc5bfab,'matte',29,1.11)
 for(let i=0;i<48;i++){
   const x=X(554+266*r()),z=Z(-171-34*r())
   if(Math.abs(x-X(669))<13.351&&z>Z(-202))continue
   const h=3.01+5.14*r()
   tree(k,x,z,grade+.027,h,3.5+r()*4.2,i+1500)
 }
}
function hilton(k:Builder){
 const lobby=bayGlass(k.b)
 const top=Y(110.82),base=Y(29.64),height=top-base
 const mat=curtainWall(k.b,'hilton',[X(-160),Z(-131)],sightlines,29,25,true)
 const label=sign(k.b,'hilton',512,138,(c,w,h)=>{
    c.fillStyle='#f5f0e2';c.fillRect(0,0,w,h)
    txt(c,'Hilton',242,76,119,761,'#2b456a','center',379,'Georgia, serif')
    c.lineWidth=5.6;c.beginPath();c.ellipse(444,74,55,41,-.28,0,TAU);c.strokeStyle='#2b456a';c.stroke()
    txt(c,'H',444,75,69,820,'#2b456a','center',72,'Georgia, serif')
 })
 // The slab is split into two long offset wings, with a stepped core.
 for(const [x0,x1,z0,z1] of [[-164.868,-145,-184.88,-110.828],[-175.37,-155.128,-145.63,-78.67]]){
    const x=X((x0+x1)/2),z=Z((z0+z1)/2),w=X(x1)-X(x0),d=Z(z1)-Z(z0)
    const h1=top+.1
    k.box(x,(h1+grade)*.5,z,w-.183,h1-grade,d-.183,0xd8d8d0,'matte')
    k.box(x,grade+8.728,z,w+.223,17.451,d+.322,0xdcd5c5,'matte')
    for(let j=0;j<7;j++){
       const xx=x+w*(j/6-.5)
       lamp(k,xx,grade+1.231,z-d/2-2.913,0x97e1fc,27.59,12.194,-.193,.228)
    }
    for(const s of [-1,1]){
       const xf=x+s*(w/2+.019)
       const face=(u:number,v:number)=>V(xf,top-v*height,z+(u-.5)*d)
       k.patch(1,1,face,()=>C(WHITE),mat)
       const blade=z+s*d*.5
       k.patch(1,1,(u,v)=>V(x+(u-.5)*w,top-v*height,blade),()=>C(WHITE),mat)
       for(let j=0;j<=6;j++){
         const a=x+(j/6-.5)*w
         k.box(a,base+height*.5,blade,.156,height,.364,limestone,'matte')
       }
       for(let j=0;j<=14;j++){
         const zz=z+(j/14-.5)*d
         const major=j===0||j===14||j===7
         k.box(xf,base+height*.5,zz,.307,height,major?.376:.152,major?white:0xd6d2c8,'matte')
       }
       // Set the podium windows outside the core but behind the limestone
       // columns. An inset from the outer envelope hid them from the water.
       for(let i=0;i<10;i++){
         const zz=z+(i/9-.5)*d
         k.box(xf+s*.282,grade+8.651,zz,.583,17.374,.745,white,'matte')
         k.box(xf+s*.281,grade+1.171,zz,.847,2.337,.901,limestone,'matte')
       }
       for(const [h,dy] of [[2.113,3.744],[6.458,3.972],[10.232,2.906],[14.616,1.832]]){
         k.box(xf+s*.147,grade+h,z,.057,dy,d-.637,0x366175,lobby)
         k.box(x,grade+h,blade+s*.205,w-.617,dy,.062,0x3a596f,lobby)
         k.box(xf+s*.198,grade+h+.114,z,.101,.114,d-.493,0x777974,'metal')
         k.box(x,grade+h+.114,blade+s*.27,w-.517,.121,.132,0x777b79,'metal')
         for(let j=0;j<9;j++)for(const f of [1/3,2/3]){
           const zz=z+((j+f)/9-.5)*d
           k.box(xf+s*.182,grade+h,zz,.083,dy,.082,0x818d8e,'steel')
         }
       }
       for(const h of [4.225,8.513,12.243,17.216]){
         k.box(xf+s*.261,grade+h,z,.59,.263,d+.684,white,'matte')
         k.box(x,grade+h,blade+s*.287,w+.739,.263,.453,limestone,'matte')
       }
       for(const dx of [-1,0,1])k.box(x+dx*3.521,grade+8.635,blade+s*.284,.551,17.273,.477,limestone)
       for(let j=0;j<=25;j++){
         const y=base+j*height/25
         k.box(x,y,blade,w+.063,j%5===0?.211:.126,.263,0xd3d1c5,'matte')
         k.box(xf,y,z,.224,j%5===0?.243:.139,d+.057,0xddd9c9,'matte')
       }
       k.box(xf,top+1.346,z,.432,2.86,d+.28,white,'matte')
       k.box(x,top+.67,blade,w+.414,1.648,.69,limestone,'matte')
       k.box(xf,top+2.811,z,.536,.226,d+.63,0xfaf9ec,'matte')
       if((x0>-165)===(s===1))k.panel(xf+s*.282,top+1.352,z-5.294,11.484,3.078,label,s*PI/2)
    }
    k.box(x,top+.767,z,w+.542,1.866,d+.18,0xe0dfd4)
    k.box(x,top+2.633,z,w*.807,2.827,d*.866,white)
    for(const s of [-1,1])k.box(x+s*w*.35,top+2.093,z,.072,1.582,d*.842,0x676f6a)
    if(z0< -164)k.panel(x,top+1.498,z-d*.5-.373,10.702,2.903,label,PI)
 }
 elevated(k,-257,-155,-169,-79,3.272,29.273,white)
 elevated(k,-256,-154,-169,-81,29.265,30.53,0xbdbfbb)
 elevated(k,-254,-167,-158,-82,3.332,18.41,limestone)
 elevated(k,-220,-64,-137,44,3.81,20.842,0xe1d9c7)
 for(let j=0;j<11;j++){
   const x=-244+7.03*j
   elevated(k,x,-168,x+5.96,-165,9.472,16.563,0x58747c)
   elevated(k,x,-169.5,x+.987,-165,4.185,18.649,white)
 }
 for(let j=0;j<2;j++){
   const x=X(-242+j*58)
   k.pole(x,grade+6.192,Z(-169.15),3.446,12.389,0xf0eadc,'matte',13)
   for(let i=0;i<6;i++)k.pole(x,grade+2.145*i+.152,Z(-169.15),3.591,1.045,0x777d78,'matte',13)
 }
 elevated(k,-134,-196,-97,-102,3.45,3.645,0x899e60)
 for(let j=0;j<16;j++){
   const u=j<9?-140.415:-97.414,z=-102-10.116*(j%9)
   palm(k,X(u),Z(z),7.218+j%5,3.342,730+j,grade)
   if(j<8)palm(k,X(-246+11.477*j),Z(-184),6.41+1.781*Math.cos(j),2.58,578+j,grade)
 }
}

function grandHyatt(k:Builder,north:boolean){
 const x0=X(north?1076.26:957.76),z0=Z(north?-132.473:-151.923)
 const height=Y(north?141.3:151.62)-grade,cap=north?12.864:13.499
 const w=north?17.624:18.883,d=north?49.1:48.442
 const a=north?.145:-.043,c=Math.cos(a),s=Math.sin(a)
 const pt=(x:number,y:number,z:number)=>V(x0+x*c+s*z,grade+y,z0-x*s+c*z)
 const top=height-cap,low=14.26,floors=north?26:30
 const rand=random(8593+Number(north))
 const box=(x:number,y:number,z:number,width:number,h:number,depth:number,col:Paint)=>{
   const q=pt(x,y,z);k.box(q.x,q.y,q.z,width,h,depth,col,'matte',a)
 }
 const mat=k.b.material('Manchester-'+north,()=>{
   const grid=texture(painter(576,1024,(ctx,w,h)=>{
      ctx.fillStyle='#dbd5cb';ctx.fillRect(0,0,w,h)
      for(let j=0;j<30;j++)for(let i=0;i<16;i++){
        const px=(i+.15)*w/16,py=(j+.174)*h/30
        ctx.fillStyle='#aaaeb3';ctx.fillRect(px,py,26.5,24.9)
        const b=Math.floor(22+63*rand())
        ctx.fillStyle='rgb('+b+','+(b+18)+','+(b+27)+')'
        ctx.fillRect(px,py,25.2,23.8)
        if(rand()<.417){
           ctx.fillStyle='#acb5be';ctx.fillRect(px+10,py+1,14.3,21.8)
        }
        ctx.fillStyle='#c5c6bd';ctx.fillRect(px+11,py,1.2,23.6)
        ctx.fillStyle='#242d33';ctx.fillRect(px,py,25,1.53)
      }
   }))
   const material=rooms(k.b,floors,'Manchester-'+north)
   material.map=grid
   return material
 })
 box(0,top*.5,0,w*.889,top,d*.977,0xd9d4c7)
 const band=(top-low)/floors
 for(const sign of [-1,1]){
   const wall=(t:number,y:number)=>{
     const f=.341+1.5*(1-Math.abs(t-.5)*2)
     return pt(sign*(w*.42+f),y,(t-.5)*d)
   }
   k.patch(8,1,(u,v)=>wall(u,top-v*(top-low)),()=>C(WHITE),mat)
   for(let j=0;j<=8;j++){
     const p=wall(j/8,(top+low)/2)
     k.box(p.x,p.y,p.z,.533,top-low,.435,white,'matte',a)
     if(j%2===1)k.box(p.x,p.y,p.z,.627,top-low,.897,limestone,'matte',a)
   }
   for(const j of [0,1,12,floors-3,floors-1,floors])for(let i=0;i<2;i++){
     const y=low+j*band
     span(k,wall(i/2,y),wall((i+1)/2,y),.391,.385,0xf1e9da)
   }
   for(const t of [.09,.22,.365,.507,.641,.778,.91]){
     const p=wall(t,top+1.082)
     k.box(p.x,p.y,p.z,.59,2.503,3.741,0x38434a,'matte',a)
     const foot=wall(t,low/2)
     k.box(foot.x,foot.y,foot.z,.42,low-.154,3.446,0x345263,'matte',a)
   }
   for(let j=0;j<6;j++){
     const x=(-.5+(j+.5)/6)*w*.856
     box(x,(low+top)/2,sign*d*.498,1.437,top-low,.254,0x728290)
   }
   for(let j=0;j<=floors;j++)box(0,low+j*band,sign*d*.499,w*.881,.648,.42,limestone)
   box(0,top+1.349,sign*d*.482,w*.903,2.824,1.755,limestone)
   const ridge=(u:number,v:number)=>pt(sign*((1-v)*w*.515+.673),top+2.185+v*(cap-2.185),(u-.5)*(d*(1-v*.153)))
   k.patch(1,1,ridge,()=>C(0xb5bdc0),crown(k.b))
   for(let j=1;j<18;j+=2){
      const p=ridge(j/18,.04)
      lamp(k,p.x+sign*.482,p.y+.18,p.z,0xffdda9,0,0,0,.431)
   }
   for(let j=0;j<=18;j++)k.girder(ridge(j/18,0),ridge(j/18,1),.24,.216,0x98a2a6,'matte')
   k.patch(1,1,(u,v)=>pt((u-.5)*((1-v)*w*1.065+1.361),top+1.561+v*(cap-1.561),sign*(d/2*(1-v*.153))),()=>C(0xe9e4d9),crown(k.b))
   box(0,height+.219,sign*.416*d,1.637,1.307,1.189,0xdfd9cc)
 }
 box(0,height,0,1.813,.39,d*.851,0xc5c1bb)
}
export function hotels(k:Builder){
 marinaHotel(k)
 hilton(k)
 elevated(k,880,-191,1084,-71,3.4,18.927,limestone)
 elevated(k,891,-189,1072,-74,18.93,20.421,stone)
 for(let j=0;j<20;j++)elevated(k,883+j*9.73,-192,890+j*9.73,-189,5.9,16.5,sea)
 grandHyatt(k,false)
 grandHyatt(k,true)
}
