import {lamp} from './lanterns'
import * as T from 'three'
import {C,V,PI,WHITE,textureLoader,type Building,type Builder,type Surface} from './build'
import {concrete} from './lighting'
import {random,TAU} from '../space'
import {upperEdge,mezzanine,mezzEdge,frontEdge,quay,amphitheatre,amphZ,sideAccess,sideWidth,sideStart,lookout,
  lipAt,lookWidth,lowerStairs,landing,exitWidth,crossings,topRun,topLength,topSteps,run,tread,bottomSteps,flat,stairLength} from '../seafront'
import {paving} from './street'
import {terracePlanter} from './terrace-plants'
import {agave,mulch} from './garden'
import {upperLiftX,liftWidth} from '../lift'
import {sign,txt} from './signs'

const rail=0xbfc4c4,white=0xf3ede0,trim=0xbdb3a6,slate=0x53605d
const arch=amphitheatre
const ampStart=arch.x-arch.half,ampEnd=arch.x+arch.half
const left=lookout.x-lookWidth,right=lookout.x+lookWidth
const lo=sideAccess[0],hi=sideAccess[1],hw=sideWidth*.5

/** Cast concrete with holes for the formwork ties. Evaluate texture
 * coordinates on the wall plane to keep the aggregate at metre scale. */
export function limestone(b:Building){
 return b.material('facade-stone',()=>{
  const map=textureLoader.load('./materials/concrete-diff.webp')
  map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=7
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.893,map,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 stonePos;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 point=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     point=instanceMatrix*point;
    #endif
    stonePos=(modelMatrix*point).xyz;
   `)
   s.fragmentShader='varying vec3 stonePos;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     vec3 n0=normalize(abs(cross(dFdx(stonePos),dFdy(stonePos))));
     vec2 uv0=n0.y>.75?stonePos.xz:vec2(n0.x>n0.z?stonePos.z:stonePos.x,stonePos.y);
     vec3 cement=texture2D(map,uv0*.39).rgb;
     float v=dot(cement,vec3(.36,.51,.13));
     vec2 size=vec2(2.746,1.386);
     vec2 uv1=uv0/size;
     vec2 panel=fract(uv1);
     vec2 seam=min(panel,1.-panel)*size;
     vec2 holes=abs(fract(uv1*vec2(3.,2.))-.5)*vec2(.915,.693);
     float aa=max(.0005,length(fwidth(uv0))*.411);
     float tie=1.-smoothstep(.015-aa,.018+aa,length(holes));
     float cut=1.-smoothstep(.001-aa,.006+aa,min(seam.x,seam.y));
     float tone=fract(sin(dot(floor(uv1),vec2(7.147,68.117)))*256.31);
     diffuseColor.rgb=vec3(.905+.451*(v-.32)+.041*tone)*(1.-.311*cut*min(1.,.008/aa)-.34*tie*min(1.,.021/aa));
   `)
  }
  return mat
 })
}
function treadLight(b:Building){
 return b.material('amphitheatre-gold',()=>{
   const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,color:0xffffff})
   b.onFrame.push(()=>m.color.copy(C(0xffd395)).multiplyScalar(.603+4.6*b.dusk**2))
   return m
 })
}
function deck(k:Builder){
 // A single concave concrete slab over the meeting rooms. The floor edge
 // follows the first curved tread and all three stair mouths exactly.
 const shape=new T.Shape()
 shape.moveTo(-69,30)
 const add=(x:number,z:number)=>shape.lineTo(x,-z)
 add(-69,upperEdge);add(lo-hw,upperEdge);add(lo-hw,sideStart);add(lo+hw,sideStart)
 add(lo+hw,upperEdge)
 for(let j=0;j<=62;j++){
   const x=left+2*lookWidth*j/62
   add(x,lipAt(x))
 }
 add(ampStart,upperEdge)
 for(let j=0;j<=56;j++){
   const x=ampStart+arch.half*2*j/56
   add(x,amphZ(x,0))
 }
 add(ampEnd,upperEdge)
 add(hi-hw,upperEdge);add(hi-hw,sideStart);add(hi+hw,sideStart);add(hi+hw,upperEdge)
 add(69,upperEdge);add(69,-30);shape.closePath()
 concrete(k.b,k,0,0,1,1,'terrace',shape)
 for(let j=-16;j<=16;j++){
   const x=j*4
   const z=Math.abs(x-arch.x)<arch.half?amphZ(x,0):sideAccess.some(a=>Math.abs(x-a)<hw)?sideStart:lipAt(x)
   k.box(x,.002,(z-30)/2,.011,.004,-30-z,0x9c998e,'matte')
 }
}
function roundBalcony(k:Builder){
 const a=Math.acos((lookout.z-upperEdge)/lookout.r)
 const point=(t:number,y:number,extra=0)=>{
   const angle=(2*t-1)*a
   return V(lookout.x+(lookout.r+extra)*Math.sin(angle),y,lookout.z-(lookout.r+extra)*Math.cos(angle))
 }
 for(const [low,top,r,tint,style] of [
   [mezzanine,-1.189,-.194,0xa39787,limestone(k.b)],
   [-1.2,-.946,-.049,0xb3aba1,'steel'],[-.957,-.074,.022,0xe2ddd5,limestone(k.b)],[-.082,.061,.074,white,'fabric']
 ] as [number,number,number,number,Surface][]){
   k.patch(60,1,(u,v)=>point(u,top*(1-v)+low*v,r),(u,v)=>C(tint).multiplyScalar(.842+.158*v),style)
 }
 for(const [h,back,outer] of [[-1.191,-.249,-.031],[-.952,-.064,.032],[-.078,.014,.084],[.058,-.212,.081]]){
   k.patch(60,1,(u,v)=>point(u,h,back+v*(outer-back)),()=>C(white),'fabric')
 }
 // The structural slab returns under the rail and overlaps the recessed
 // cylindrical wall. The face and its underside are visible from below.
 k.patch(60,1,(u,v)=>point(u,-.94,-.127).lerp(V(lookout.x,-.94,upperEdge+.921),v),()=>C(trim),limestone(k.b))
 for(const side of [0,1])k.patch(1,1,(u,v)=>point(side,-1.22*v,.033-u*.6),()=>C(trim),'fabric')
 const w=2*a*lookout.r
 for(let j=0;j<24;j++){
   const a=point(j/24,0),b=point((j+1)/24,0)
   for(const [h,r] of [[.112,.031],[.847,.024],[1.107,.075]])k.beam(a.clone().setY(h),b.clone().setY(h),r,white,'steel',12)
   if(j%6===0){
     k.pole(a.x,.573,a.z,.131,1.146,white,'steel')
     k.pole(a.x,1.11,a.z,.152,.067,slate,'steel')
     k.ball(a.x,1.231,a.z,.133,.192,.133,0xfff2dd,'light')
     lamp(k,a.x,1.231,a.z,0xffdfaa,2.414,4.236,.1,.164)
     for(let m=0;m<3;m++)for(let v=0;v<6;v++){
       const cage=(n:number)=>V(a.x+.151*Math.cos(n*PI/6)*Math.cos(m*PI/3),1.16+.256*Math.sin(n*PI/6),a.z+.151*Math.cos(n*PI/6)*Math.sin(m*PI/3))
       k.beam(cage(v),cage(v+1),.011,trim,'steel',5)
     }
   }
   const count=Math.round(w/24/.121)
   for(let i=0;i<count;i++){
     const p=point((j+i/count)/24,0)
     k.pole(p.x,i?.486:.546,p.z,i?.016:.041,i?.742:1.083,white,'paint',9)
   }
 }
 for(let i=0;i<144;i++){
   const p=point(i/144,0),q=point((i+1)/144,0)
   k.block((p.x+q.x)/2,(p.z+q.z)/2,q.x-p.x+.079,Math.abs(q.z-p.z)+.074,1.124)
 }
 // Rings embedded in the shaded drum below the overlook.
 for(const h of [-1.486,-2.869,-4.268]){
   k.patch(58,1,(u,v)=>point(u,h+v*.026,-.182),()=>C(0x827b71),'fabric')
 }
}
type Path=(progress:number,level:number,cross:number)=>T.Vector3
function handrail(k:Builder,point:Path,start:number,span:number,top:number,drop:number,off:number,edge:boolean){
 const at=(t:number,h:number)=>point(start+t*span,top-drop*t+h,off)
 const length=at(0,0).distanceTo(at(1,0))
 const n=Math.ceil(length/1.678)
 for(let j=0;j<n;j++){
    const t=j/n,v=(j+1)/n
    k.beam(at(t,1.021),at(v,1.021),.033,rail,'steel',12)
    if(edge){
      k.beam(at(t,.722),at(v,.722),.021,rail,'steel',8)
      k.beam(at(t,.44),at(v,.44),.019,rail,'steel',8)
    }
 }
 for(let i=0;i<=n;i++){
   const t=(.114+i*(n-.228)/n)/n
   k.beam(at(t,-.04),at(t,1.028),.031,rail,'steel',9)
   const p=at(t,.033)
   k.pole(p.x,p.y,p.z,.069,.048,slate,'metal',9)
 }
 if(!edge)for(const s of [-1,1]){
   const t=s===1?1:0
   const anchor=at(t,1.021)
   const normal=at(t+s*.03,1.021).sub(anchor);normal.y=0;normal.normalize()
   let prev=anchor
   for(let j=1;j<=9;j++){
     const a=PI*j/9
     const p=anchor.clone().addScaledVector(normal,.146*Math.sin(a));p.y-=.146*(1-Math.cos(a))
     k.beam(prev,p,.031,rail,'steel',8);prev=p
   }
   k.beam(prev,at(t-s*.114/n,.729+s*drop*.114/n),.031,rail,'metal',8)
 }
}
function flights(k:Builder,point:Path,width:number,upper:boolean,arc:boolean){
 const top=upper?0:mezzanine,bottom=upper?mezzanine:quay
 const count=upper?topSteps:bottomSteps,r=(top-bottom)/(count*2),len=upper?topRun:run
 const split=arc?36:1
 const light=treadLight(k.b)
 const layer=(a:number,y:number,b:number,y2:number,col:number,mat:Surface='fabric',edge=0)=>{
    k.patch(split,1,(u,v)=>point(a+v*(b-a),y+v*(y2-y),(u-.5)*(width-edge)),()=>C(col),mat,mat!==light)
 }
 // Horizontal treads, short vertical risers and recessed amber LED channels.
 for(let f=0;f<2;f++){
   const start=f*(len+flat),y=top-r*count*f
   for(let j=0;j<count;j++){
     const p=start+tread*j,h=y-j*r,s=p+tread
     layer(p,h,s,h,j%2===0?0xd6cdc0:0xded8cb)
     layer(s,h,s,h-r-.002,arc?0xb39d82:0xc2b9aa)
     layer(s-.003,h+.004,s-.072,h+.004,0xaaa294)
     layer(s+.009,h-.016,s+.009,h-.031,0x79756d)
     if(arc||j%3===0)layer(s+.01,h-.044,s+.01,h-.081,WHITE,light,.26)
     if(j%4===1){
       const n=Math.ceil(width/3.66)
       for(let i=0;i<n;i++){
          const q=point(s+.135,h+.22,width*((i+.5)/n-.5))
          lamp(k,q.x,q.y,q.z,0xffc87e,1.21,2.814,0,0)
       }
     }
   }
   if(f===0)layer(len,y-r*count,len+flat,y-r*count,0xdbd3c3)
   const rails=[-.5,.5]
   for(const side of rails){
      const off=side*(width-.264)
      handrail(k,point,start,len,y,r*count,off,true)
      if(!f)handrail(k,point,len,flat,y-r*count,0,off,true)
   }
   if(upper)handrail(k,point,start,len,y,r*count,0,false)
 }
 // Side caps conceal the backs of the risers. The top line follows the
 // stair profile and the lower half closes against the terrace beneath.
 for(const s of [-1,1]){
   const offset=s*(width/2-.012)
   for(let j=0;j<3;j++){
     const d=[0,len,len+flat][j],delta=j===1?flat:len
     const y=j===0?top:(top+bottom)/2,rise=j===1?0:(top-bottom)/2
     const pos=(u:number,h:number)=>point(d+delta*u,y-rise*u+h,offset)
     k.patch(arc?8:1,1,(u,v)=>pos(u,v?(bottom-y+rise*u):.226),()=>C(0xcec3b4),limestone(k.b))
     k.girder(pos(0,.169),pos(1,.169),.239,.133,0xe9e2d5)
   }
 }
}

function lip(k:Builder,from:number,to:number,z:number,top:number,floor:number,room:number){
 const stone=limestone(k.b)
 const mid=(from+to)/2,w=to-from,h=top-floor
 if(w<=.001)return
 k.block(mid,z,w,.266,1.15)
 // Reveal, continuous parapet, coping and inset service bays.
 k.box(mid,(top+floor)/2,z+1.226,w,h-.066,2.031,0xa29782,stone)
 k.box(mid,top-.583,z+.024,w,1.091,.723,0xe6dbcc,stone)
 k.box(mid,top-.082,z,w+.024,.161,.827,0xf4ecda)
 k.box(mid,top-1.115,z+.037,w,.051,.813,slate,'steel')
 const cap=room?.847:.809
 k.box(mid,top+cap*.5,z,w+.094,cap,.719,0xf5eddf,stone)
 k.box(mid,top+cap,z,w+.126,.076,.846,0xe9dfd3)
 k.box(mid,top+cap+.042,z,w-.094,.019,.536,0x574337,'matte')
 mulch(k,mid,top+cap+.051,z,w-.132,.528)
 for(const side of [-1,1])k.box(mid,top+cap+.044,z+side*.289,w,.071,.061,0xe3dacc)
 const count=Math.floor(w/3.98)
 for(let j=0;j<count;j++){
   const x=from+(j+.5)*w/count
   if(room&&j%2===0){
      k.box(x,top-.861,z-.436,.44,.069,.274,slate,'metal')
      k.box(x,top-.903,z-.474,.36,.045,.171,0xffefd9,'light')
      lamp(k,x,top-1.02,z-.625,0xffd6a9,16.148,8.726,.295,.152)
   }
   k.box(x,top-.58,z-.355,.713,.289,.038,0x6d7070,'steel')
   k.box(x,top-.581,z-.378,.568,.189,.034,0x343b39,'metal')
   for(let a=-1;a<2;a++)k.box(x,top-.581+a*.056,z-.397,.562,.017,.02,trim,'steel')
 }
 terracePlanter(k,from,to,top+cap+.055,z)
 if(w<5)return
 const span=w-.92,qty=Math.max(1,Math.round(span/3.3))
 const exposed=h-1.127,glassH=exposed-.32
 const window=k.b.material('mezzanine-glass',()=>new T.MeshStandardMaterial({roughness:.21,metalness:.331,color:0x446a6e,envMapIntensity:1.97,vertexColors:true}))
 for(let i=0;i<qty;i++){
   const x=mid-span/2+(i+.5)*span/qty,width=span/qty
   const lower=floor+.143
   const y=lower+glassH/2
   const color=room?[0x8ea19f,0xaac0ad,0x9aafaf,0x8ca6aa][i%4]:0x414856
   if(room){
    k.box(x,y,z+.146,width-.062,glassH,.193,color,window)
    for(let j=0;j<8;j++){
      const px=x+width*.1*(j-3.5)
      k.box(px,y,z+.04,.016,glassH,.021,0x657878,'metal')
    }
    k.box(x,y,z+.029,.074,glassH,.106,rail,'steel')
    for(const s of [-1,1])k.box(x+s*(width/2-.033),y,z+.029,.088,glassH,.127,rail,'steel')
    for(const dy of [0,.853,2.391,glassH])k.box(x,lower+dy,z+.029,width,.061,.133,0x9baca8,'steel')
    for(const s of [-1,1]){
     k.box(x+s*width*.25,lower+1.041,z-.054,width*.411,.04,.056,trim,'steel')
     k.box(x+s*.115,lower+1.076,z-.068,.038,.633,.044,rail,'metal')
    }
    if(i===Math.floor(qty/2)){
      const plate=sign(k.b,'mezz-room-'+room,524,155,(c,w,h)=>{
        c.fillStyle='#154539';c.fillRect(0,0,w,h);txt(c,'ROOM '+room,w/2,h/2,92,650,'white','center',485)
      })
      k.panel(x,lower+2.717,z-.08,1.149,.339,plate,PI)
    }
   }else{
     // Glazed lobby entrances and shadowed loading-dock panels.
     k.box(x,y,z+.136,width-.032,glassH,.179,0x585955,window)
     for(let j=0;j<10;j++)k.box(x,lower+.143+j*(glassH-.3)/9,z+.032,width,.025,.079,0x56605d,'steel')
     k.box(x-width/2,y,z+.052,.116,glassH+.19,.197,0xacac9d,'steel')
     if(i%3===1)k.box(x,top-1.263,z-.08,.583,.08,.251,0xffe7b8,'light')
     if(i%3===1)lamp(k,x,top-1.369,z-.39,0xffdb95,17.92,9.387,.305,.153)
   }
 }
 const posts=Math.max(1,Math.round(qty/3))
 for(let j=0;j<=posts;j++){
   const x=mid+(j/posts-.5)*(w-.498)
   k.box(x,floor+exposed*.493,z-.017,.544,exposed,.611,0xe1d9c6,stone)
   k.box(x,floor+.144,z-.017,.596,.292,.689,0x9d9990,'steel')
 }
}
function upperFlights(k:Builder){
 const stone=limestone(k.b)
 for(const center of [lo,arch.x,hi]){
   const arc=center===arch.x,half=arc?arch.half:hw
   const at:Path=(d,h,x)=>V(center+x,h,arc?amphZ(center+x,d):sideStart-d)
   flights(k,at,half*2,true,arc)
   const z0=at(0,0,half).z,z1=at(topLength,mezzanine,half).z
   for(const s of [-1,1]){
     const x=center+half*s
     k.block(x,(z1+z0)*.5,.298,z0-z1+.249,1.1)
     // Wedge-shaped concrete planter along each staircase cheek wall.
     const outer=x+.487*s,inner=x+.114*s
     const start=z0+.15,end=z1+.033
     const top=(t:number)=>.261+mezzanine*t
     const pos=(v:number,h:number,offset:number)=>V(x+s*offset,top(v)+h,start+(end-start)*v)
     for(const dx of [.111,.866]){
       k.patch(1,1,(u,v)=>pos(u,v?mezzanine-top(u)-.058:0,dx),()=>C(0xddd4bf),stone)
     }
     k.patch(1,1,(u,v)=>pos(u,.024,.112+.761*v),()=>C(0x635445),'fabric')
     for(const dx of [.121,.831])k.girder(pos(0,.043,dx),pos(1,.043,dx),.117,.108,0xe3daca)
     for(let j=0;j<23;j++){
       const q=pos((j+.5)/23,.06,.491)
       agave(k,q.x,q.y,q.z,.626+j%4*.058,.325+.084*(j%3),j*111+Math.floor(center*57))
     }
     const len=upperEdge-end
     k.block(outer,end+len*.5,.913,len+.226,1.33)
     k.box((inner+outer)/2,.007,upperEdge,.383,.339,.26,white)
     // Fill the triangular section between the elevated floor and the slope.
     k.patch(1,1,(u,v)=>V(inner-.037*s,v?mezzanine:.004,start+u*(upperEdge-start)),()=>C(white),stone)
   }
   k.block(center,(at(0,0,0).z+at(topLength,0,0).z)*.5,.139,topLength-.136,1.02)
 }
}
function bottomFlights(k:Builder){
 const stone=limestone(k.b)
 const depth=mezzEdge-frontEdge,mid=(mezzEdge+frontEdge)/2
 let begin=-69
 const side=(left:number,right:number)=>{
    if(right<=left)return
    k.block((left+right)/2,mid,right-left,depth,7.183)
    // Pull the wall out to the foot of the stairs beneath the terrace.
    lip(k,left,right,frontEdge,mezzanine,quay,0)
    k.box((left+right)/2,(mezzanine+quay)/2,mid+1.014,right-left,mezzanine-quay-.048,depth-1.922,0xc2b6a9,stone)
    k.box((left+right)/2,mezzanine-.056,mid,right-left,.112,depth,0xc8c1af)
    for(const j of [-1,1]){
      k.box((left+right)/2,mezzanine+.098,mid+j*1.441,right-left,.261,.364,0xe4dec8)
    }
    if(right-left>6){
      k.box((left+right)/2,mezzanine+.076,mid,right-left-.89,.245,2.74,0x756450,'matte')
      for(let i=0;i<(right-left-1.37)/.67;i++){
        agave(k,left+.567+i*.67,mezzanine+.209,mid+.682*Math.sin(i*2.397),1.347,.78+.18*Math.sin(i*5.72),765+i*531)
      }
    }
 }
 for(const center of crossings){
    const extent=exitWidth+stairLength
    side(begin,center-extent-landing)
    begin=center+extent+landing
    k.block(center,mezzEdge-.081,extent*2,.196,1.137)
    k.box(center,mezzanine-.223,mezzEdge,extent*2,.433,.427,white,stone)
    k.box(center,(mezzanine+quay)/2,mezzEdge+.17,2*extent,mezzanine-quay,.337,0xc9c0ae,stone)
    for(let i=0;i<3;i++){
       const y=mezzanine+.362+.339*i
       if(center===crossings[0]){
         for(const s of [-1,1])k.box(center+s*(extent+liftWidth)/2,y,mezzEdge,extent-liftWidth,.046,.046,rail,'steel')
       }else k.box(center,y,mezzEdge,extent*2,.046,.046,rail,'steel')
    }
    for(let j=0;j<=28;j++){
       const off=extent*(j/14-1)
       if(center!==crossings[0]||Math.abs(off)>liftWidth)k.pole(center+off,mezzanine+.518,mezzEdge,.032,1.086,rail,'steel',10)
    }
    for(const s of [-1,1]){
       const cx=center+s*(extent+landing/2)
       k.box(cx,(mezzanine+quay)*.5,mid,landing,mezzanine-quay,depth,0xddd5c6,stone)
       k.block(center+s*(extent+landing),mid,.194,depth,1.06)
       const frontX=center+s*(exitWidth+(stairLength+landing)*.5)
       k.block(frontX,frontEdge+.074,stairLength+landing,.196,1.06)
       k.box(cx,mezzanine+.059,frontEdge+.061,landing,.184,.253,trim)
       for(const h of [.426,.716,1.041])k.box(cx,mezzanine+h,frontEdge+.061,landing,.046,.048,rail,'steel')
       for(let j=-2;j<=2;j++)k.pole(cx+j*.794,mezzanine+.521,frontEdge+.06,.036,1.044,rail,'steel',10)
       k.box(cx,mezzanine+.009,mid,.361,.018,depth-.6,0xc6ad8d)
       for(let j=0;j<35;j++)k.box(cx,mezzanine+.023,mid+(j-17)*.145,.316,.013,.042,0xe0cda1)
    }
    // The plaza below the lift and between the mirror-image flights.
    paving(k,center,quay+.004,mid,exitWidth*2,depth,false,1.19)
 }
 side(begin,69)
 for(const {start,sign} of lowerStairs){
   const at:Path=(d,h,a)=>V(start+d*sign,h,mid+a)
   flights(k,at,depth-.167,false,false)
 }
}
export function steppedTerraces(k:Builder){
 deck(k);roundBalcony(k)
 const stone=limestone(k.b)
 k.box(0,mezzanine-.963,(mezzEdge-30)/2,138,1.917,-30-mezzEdge,0xdbd0c5,stone)
 const split:[[number,number,number],...[number,number,number][]]=[
   [-69,lo-hw,18],[lo+hw,upperLiftX-liftWidth,17],[upperLiftX+liftWidth,left,17],[right,ampStart,16],[ampEnd,hi-hw,15],[hi+hw,69,14]
 ]
 for(const [a,b,n] of split)lip(k,a,b,upperEdge,0,mezzanine,n)
 upperFlights(k);bottomFlights(k)
}
