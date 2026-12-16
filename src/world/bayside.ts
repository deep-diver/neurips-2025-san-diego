import {tr} from '../language'
import {terraceDining} from './terrace-dining'
import {patioChair} from './patio'
import {diner,setting} from './meals'
import {duringSessions} from './pavilion'
import {lamp} from './lanterns'
import * as T from 'three'
import {V,PI,C,WHITE,type Builder} from './build'
import {amphitheatre as bowl,sideAccess,sideWidth,upperEdge,mezzanine as mid,mezzEdge,crossings,quay} from '../seafront'
import {shaft,liftWidth,type LiftState} from '../lift'
import {paving} from './street'
import {random,TAU} from '../space'
import {walkway,chatting} from './people'
import {glass} from './lighting'
import {limestone} from './terrace-steps'
import {groundShade} from './foliage'
import {flowerbed,agave} from './garden'
import {palm} from './palm'
import {sign,txt} from './signs'

const bone=0xf3ede1,stone=0xccc4b8,iron=0x586266,steel=0xafb8b1,frame=0xeaeee6
// Repeated triangular rakes on the bay facade. The first row is structural,
// the second shades the barrel glazing over the public meeting rooms.
function rake(k:Builder,x:number,side:number){
 const concrete=limestone(k.b)
 const foot=V(x,.21,-38.381),top=V(x,11.762,-27.575)
 const beam=(off:number,a:T.Vector3,b:T.Vector3,w:number,h:number,color:number)=>{
   const aa=a.clone(),bb=b.clone()
   aa.x+=off;bb.x+=off
   k.girder(aa,bb,w,h,color,concrete)
 }
 const at=(t:number)=>foot.clone().lerp(top,t)
 beam(0,foot,top,.676,1.074,bone)
 beam(0,V(x,0,top.z),top,.668,.811,bone)
 k.beam(top.clone().add(V(-.341,0,0)),top.clone().add(V(.341,0,0)),.393,bone,concrete,12)
 for(const t of [.318,.699]){
   const a=at(t)
   beam(0,a,V(x,a.y,top.z),.637,.567,bone)
   beam(0,a,V(x,Math.max(.173,a.y-4.375),top.z),.591,.617,0xe1dcca)
 }
 for(const s of [-1,1]){
   k.beam(at(.04).add(V(.326*s,.29,-.257)),at(.993).add(V(.326*s,.29,-.257)),.031,0xcac3af,'steel')
   k.beam(at(.125).add(V(.35*s,.43,-.381)),at(.61).add(V(.35*s,.43,-.381)),.014,trimColor,'steel')
 }
 k.block(x,-37.329,.766,3.078,3.74)
 k.box(x,.364,-38.167,1.118,.744,1.053,0xd3ccbd,concrete)
 k.box(x,.425,-38.591,2.457,.831,.917,0xebe7dd,concrete)
 k.block(x,-38.591,2.473,.938,1.361)
 k.box(x,.851,-38.591,2.183,.048,.674,0x463828,'matte')
 for(let j=-2;j<=2;j++){
   const cx=x+.417*j
   agave(k,cx,.856,-38.59,.68,.514+.062*Math.cos(j),Math.round(x*46)+j)
 }
 const cable=at(.917)
 if(Math.abs(x)<61)k.beam(cable,cable.clone().add(V(6.7*side,0,0)),.016,0x9f9e98,'steel')
 groundShade(k,x,.013,-38.335,3.884,2.152)
}
const trimColor=0x9f9a90
function skylight(k:Builder,x:number,z:number,y:number,w:number,h:number,d:number){
 const metal=k.b.material('terrace-curtain',()=>new T.MeshStandardMaterial({roughness:.263,metalness:.281,
   envMapIntensity:1.463,color:0x447b78,side:T.DoubleSide,vertexColors:true}))
 const from=z-d,to=z+d
 const at=(u:number,depth:number,off=0)=>V(x+(w+off)*Math.cos(u*PI),y+(h+off)*Math.sin(u*PI),depth)
 k.patch(60,6,(u,v)=>at(u,from+v*2*d),(u,v)=>C(v>.65?0x8b9584:0xa7bcae).multiplyScalar(.913+.298*Math.sin(PI*u)),metal)
 for(let i=0;i<=5;i++)for(let j=0;j<28;j++){
   const f=from+i*2*d/5
   k.beam(at(j/28,f,.049),at((j+1)/28,f,.049),i%5===0?.164:.073,bone,'steel',9)
 }
 k.patch(56,1,(u,v)=>at(u,from-.02).lerp(V(x,y,from-.02),v),(u,v)=>C(0xadd5c9).multiplyScalar(.744+.387*v),metal)
 for(let j=0;j<12;j++){
   const p=at(j/12,from-.072)
   k.beam(p,V(x,y,from-.072),.047,frame,'steel')
 }
 for(let j=0;j<36;j++){
   const ring=(a:number)=>V(x+.584*w*Math.cos(a*PI),y+.584*h*Math.sin(a*PI),from-.103)
   k.beam(ring(j/36),ring((j+1)/36),.068,frame,'steel')
 }
 for(let j=0;j<=12;j++)k.beam(at(j/12,from,.021),at(j/12,to,.021),.032,frame,'metal')
 k.box(x,y-.196,from,w*2+.38,.398,.426,bone)
}
function backdrop(k:Builder){
 const concrete=limestone(k.b),b=k.b
 const porthole=skylight
 for(const s of [-1,1]){
   k.box(48*s,5.261,-29.686,42,10.584,.683,0xddd6c6,concrete)
   k.box(48*s,10.547,-29.917,42,.217,.547,0xf2ece0,'steel')
   k.box(48*s,5.696,-30.212,42,.462,.592,bone,concrete)
   k.block(48*s,-29.938,42,.523,10.373)
   for(let i=0;i<63;i++){
     const x=s*(27.333+i*.666)
     k.box(x,2.844,-30.062,.666,5.527,.143,i%3?0x3f6462:0x446a6c,'metal')
     if(i%3===0)k.box(x,2.837,-30.196,.052,5.545,.059,steel,'steel')
     if(i%4===0){
       k.box(x,1.203,-30.201,.589,.081,.094,bone,'steel')
       k.box(x,1.193,-30.26,.068,.338,.04,iron,'steel')
     }
   }
   for(const y of [.185,.989,2.427,3.09,4.448])k.box(48*s,y,-30.19,42,.073,.103,frame,'steel')
   for(let i=0;i<6;i++){
     const x=s*(31.72+i*6.7)
     const skipped=sideAccess.some(c=>Math.abs(x-c)<sideWidth*.5+1.184)
     if(!skipped)rake(k,x,s)
     else{
        k.box(x,5.427,-30.329,.593,10.826,.484,bone,concrete)
        k.box(x,5.214,-30.529,.914,1.561,.298,0x355b88,'metal')
        k.block(x,-30.314,.64,.618)
     }
     k.beam(V(x-.28,5.712,-30.018),V(x-.28,5.712,-31.249),.056,steel,'metal')
     k.box(x-.28,5.606,-31.117,.384,.193,.616,0x777774,'steel')
     k.box(x-.28,5.488,-31.117,.292,.047,.519,0xfff3d2,'light')
     lamp(k,x-.28,5.4,-31.117,0xffdcaa,31,11.086,.476,.219)
   }
   k.box(s*68.961,.541,-36.843,.174,1.082,13.692,bone,concrete)
   porthole(k,s*48.41,-29.62,6.355,3.74,4.087,1.386)
 }
 // The arched green-glass landing behind the amphitheatre.
 skylight(k,bowl.x,-30.61,5.446,5.47,3.174,1.468)
 k.box(bowl.x,5.242,-31.186,11.364,.438,2.008,bone,concrete)
 for(const s of [-1,1]){
   const x=bowl.x+s*5.262
   k.pole(x,2.599,-31.695,.265,5.129,bone,concrete,16)
   k.block(x,-31.684,.541,.581,5.323)
 }
 for(let i=0;i<=9;i++){
   const x=bowl.x-4.988+i*1.109
   if(i!==9)k.panel(x+.553,2.418,-31.729,1.111,4.814,glass(b,.294),PI)
   k.box(x,2.411,-31.798,.053,4.921,.089,frame,'steel')
 }
 for(const h of [.154,1.028,2.383,3.48,4.819])k.box(bowl.x,h,-31.817,10.401,.059,.104,frame,'steel')
 k.block(bowl.x,-30.965,10.414,1.916,5.321)
}
function bistro(k:Builder,x:number,y:number,z:number,blue:boolean,seed:number){
 const r=random(seed)
 const canopy=blue?0x12519e:0xf6f3e8
 k.pole(x,y+.037,z,.423,.074,0xb5bcc2,'metal',16)
 k.pole(x,y+.397,z,.057,.793,iron,'metal')
 k.pole(x,y+.771,z,.702,.066,bone,'paint',32)
 k.pole(x,y+.735,z,.681,.052,steel,'metal',24)
 groundShade(k,x,y+.021,z,3.974,3.877)
 if(blue||seed%3===0){
   k.pole(x,y+1.493,z,.032,2.92,bone,'steel')
   const center=V(x,y+3.054,z)
   for(let j=0;j<8;j++){
     const t=j*PI/4,a=t+PI/4
     const rib=(u:number)=>V(x+Math.cos(u)*1.774,y+2.479,z+Math.sin(u)*1.774)
     k.beam(center,rib(t),.022,steel,'steel',6)
     k.beam(V(x,y+2.188,z),center.clone().lerp(rib(t),.484),.018,steel,'steel',5)
     k.patch(4,3,(u,v)=>{
       const p=center.clone().lerp(rib(t).lerp(rib(a),u),v)
       p.y+=.066*Math.sin(v*PI)+.081*v*Math.sin(u*PI)
       return p
     },(u,v)=>C(canopy).multiplyScalar(.74+.157*Math.sin(u*PI)+.347*v),'fabric')
   }
   k.pole(x,y+3.069,z,.061,.103,iron,'metal')
 }
 const theta=r()*PI
 const table=random(seed*301)
 const occupied=table()>.176?[3,4,2,3,2,4][seed%6]:0
 for(let j=0;j<4;j++){
   const t=theta+j*PI*.5,dist=.981+.13*r()
   const point=(a:number,h:number,d:number)=>V(x+Math.sin(t)*(dist+d)+Math.cos(t)*a,y+h,z+Math.cos(t)*(dist+d)-Math.sin(t)*a)
   const p=point(0,.47,0)
   const m=new T.Matrix4().makeRotationY(t).setPosition(p.x,y,p.z)
   const white=y===0,tone=white?0xfdfdfa:0xf0f5ff
   k.piece(white?'patio-white':'patio-blue',()=>patioChair(white),m,C(tone).multiplyScalar(.906+.114*Math.sin(seed*21+j*37)),'paint')
   groundShade(k,p.x,y+.019,p.z,.946,.91)
   if((j+seed)%4<occupied){
     diner(k,p.x,y,p.z,t+PI,seed*4+j,'terrace')
     const place=point(0,.805,.482-dist)
     if(table()<.527)setting(k,place.x,place.y,place.z,t,seed+j,table()>.167)
   }
   if(r()<.54&&(j+seed)%4>=occupied){
     const a=point(.073,.878,-.648)
     k.pole(a.x,a.y,a.z,.044,.142,r()>.38?0xe6dec6:0x935d3b,'paint',14,.055)
     k.pole(a.x,a.y+.078,a.z,.056,.014,0x40362f,'matte',14)
   }
 }
 k.block(x,z,2.611,2.611,1.083)
}

/** Green glass through-car lifts with a landing on each side. The prompts
 * are on the doors, so a visitor on one level cannot call the other one. */
function elevator(k:Builder,high:boolean){
 const layout=shaft(high)
 const {x,z,top,base,depth:d}=layout,cap=top+3.648
 const brush=0x73928d,deep=0x345852,w=liftWidth
 const moveable=()=>{
   const group=k.b.section()
   k.group.add(group.group)
   return group
 }
 const car=moveable()
 car.box(x,-.074,z,2.157,.148,2*d-.22,0x53575a,'paint')
 car.box(x,2.703,z,2.212,.217,2*d-.217,iron,'metal')
 car.box(x,2.565,z,1.427,.031,1.679,0xfff7ee,'light')
 for(const s of [-1,1]){
   car.panel(x+s*1.059,1.289,z,2*d-.28,2.622,glass(k.b,.121),PI*.5)
   car.box(x+s*1.056,.159,z,.042,.318,2*d-.272,brush,'steel')
   car.box(x+s*1.056,2.436,z,.042,.318,2*d-.272,brush,'steel')
   car.box(x,2.397,z+s*(d-.163),2.143,.369,.056,steel,'metal')
   car.box(x,.038,z+s*(d-.169),2.112,.076,.226,0xc5c6be,'metal')
   car.beam(V(x+s*.987,.967,z-(d-.226)),V(x+s*.987,.967,z+(d-.226)),.038,steel,'foil',14)
   for(const t of [-1,1]){
     car.box(x+s*1.035,1.296,z+t*(d-.164),.087,2.586,.073,steel,'metal')
     car.box(x+s*1.025,.969,z+t*(d-.324),.102,.067,.054,steel,'metal')
   }
 }
 car.finish()
 car.group.position.y=base
 const doors:{s:number;dir:number;leaf:T.Group}[]=[]
 const pose=(state:LiftState)=>{
   car.group.position.y=state.height
   for(const {s,dir,leaf} of doors)leaf.position.x=dir*.788*(s>0?state.upper:state.lower)
 }
 const sides=glass(k.b,.284)
 const back=k.b.material('lift-steel',()=>new T.MeshStandardMaterial({roughness:.263,metalness:.56,color:0x879f9e,envMapIntensity:1.321}))
 k.block(x,z,w*2,d*2,cap-base)
 for(const s of [-1,1]){
   for(const t of [-1,1]){
     k.box(x+s*w,(cap+base)/2,z+t*d,.203,cap-base,.203,brush,'steel')
     k.box(x+s*(w-.172),(cap+base)/2,z+t*(d-.199),.077,cap-base,.079,deep,'metal')
   }
   k.panel(x+s*w,(cap+base)/2,z,d*2,cap-base,sides,PI/2)
   k.box(x+s*w,(cap+base)/2,z,.109,cap-base,.107,steel,'steel')
   // Counterweight cable and vertical guide shoe behind the glass.
   for(let i=0;i<4;i++)k.pole(x+s*(w-.31),(cap+base)/2,z+.029*(i-1.5),.012,cap-base,iron,'metal',6)
   k.box(x+s*(w-.39),top-1.09,z,.116,1.93,.519,deep,'metal')
   const upper=s===1,y=upper?top:base,face=z+s*d,angle=upper?0:PI
   const target=upper?(high?'Mezzanine':'Ground Level'):(high?'Upper Level':'Mezzanine')
   const name=upper?(high?tr("Mezzanine terrace","메자닌 테라스"):tr("Promenade","해안 보행로")):(high?tr("Pavilion terrace","파빌리온 테라스"):tr("Mezzanine terrace","메자닌 테라스"))
   const opening=y+2.412
   k.panel(x,(cap+opening)/2,face-s*.081,2*w,cap-opening,sides,angle)
   if(upper)k.box(x,(base+top)/2,face-s*.079,2*w,top-base,.117,0x53706d,'metal')
   for(const t of [-1,1]){
     k.box(x+t*1.137,y+1.246,face,.488,2.492,.264,deep,'metal')
     k.box(x+t*.855,y+1.22,face+s*.047,.136,2.44,.213,0xb4bab6,'steel')
     const door=moveable(),px=x+t*.395
     door.box(px,y+.123,face+s*.123,.79,.246,.092,bone,back)
     door.box(px,y+2.147,face+s*.123,.79,.447,.092,bone,back)
     door.box(px,y+.953,face+s*.123,.79,.06,.092,steel,'steel')
     for(const j of [-1,1])door.box(px+j*.358,y+1.112,face+s*.113,.074,1.86,.104,bone,back)
     door.panel(px,y+1.101,face+s*.098,.717,1.784,glass(k.b,.237),angle)
     door.finish();doors.push({s,dir:t,leaf:door.group})
   }
   k.box(x,y+2.471,face,1.846,.221,.282,deep,'metal')
   k.box(x,y+.002,face,1.806,.028,.52,0xb4bab6,'steel')
   k.box(x+s*1.086,y+1.148,face+s*.154,.174,.592,.074,steel,'metal')
   k.ball(x+s*1.086,y+1.151,face+s*.193,.046,.046,.022,0xd6fde3,'hot',18)
   k.box(x,y+2.838,face+s*.106,2.321,.563,.194,deep,'paint')
   const notice=sign(k.b,'bay-lift-'+s+target,872,166,(c,w,h)=>{
     c.fillStyle='#203e42';c.fillRect(0,0,w,h)
     c.fillStyle='#eff8f7';c.fillRect(0,0,144,h)
     txt(c,upper?'↓':'↑',72,h/2,103,740,'#234547','center')
     txt(c,'E L E V A T O R',187,45,34,571,'#9fd5c7')
     txt(c,target,184,110,68,620,'#f6fffa','left',654)
   })
   k.panel(x,y+2.838,face+s*.208,2.22,.421,notice,angle)
   k.b.markers.push({type:'elevator',x,y:y+1.645,z:face+s*.163,range:4.53,
    name,hint:upper?tr("Take the elevator down","엘리베이터로 내려가기"):tr("Take the elevator up","엘리베이터로 올라가기"),
    ride:{shaft:layout,descending:upper,pose}})
   for(let i=0;i<6;i++){
     const h=base+1.513*i
     if(h>cap)break
     k.box(x+s*w,h,z,.149,.126,d*2,brush,'steel')
     if(h>y+.06&&h<y+3.19)continue
     k.box(x,h,face,2*w,.125,.134,brush,'steel')
   }
 }
 k.box(x,cap,z,w*2+.28,.236,d*2+.288,brush,'steel')
 k.box(x,cap+.16,z,w*2+.375,.126,d*2+.411,bone,'metal')
 k.box(x,cap+.318,z,w*1.76,.219,d*1.817,0x577d78,'metal')
 for(let j=-2;j<=2;j++)k.box(x+j*.573,cap+.416,z,.073,.092,d*1.806,steel,'metal')
}
function palmBox(k:Builder,x:number,y:number,z:number,seed:number){
 const r=random(seed*7291)
 const h=2.73+r()*2.031
 k.rounded(x,y+.342,z,1.47,.685,1.47,.063,bone,limestone(k.b))
 k.box(x,y+.68,z,1.406,.035,1.416,0x46392c,'matte')
 k.box(x,y+.045,z,1.515,.097,1.512,0xd8d4c5)
 groundShade(k,x,y+.023,z,2.65,2.65)
 palm(k,x,z,h,1.789+r()*.63,seed+1,y+.701)
 flowerbed(k,x,y+.709,z,1.345,1.337,731+seed)
 lamp(k,x+.447,y+.933,z+.225,0xffcf86,6.5,6.19,-.517,.057)
 k.block(x,z,1.508,1.508,h+.7)
}
function inlay(k:Builder){
 const cx=bowl.x,cz=-52.873
 for(let i=0;i<4;i++){
   const r=1.482+i*1.243,w=i%2?.674:.136
   const arc=new T.RingGeometry(r,r+w,112,1).rotateX(-PI/2).translate(cx,mid+.014,cz)
   const p=arc.attributes.position
   for(let j=0;j<p.count;j++)arc.attributes.uv.setXY(j,(p.getX(j)-cx)/5.47,(p.getZ(j)-cz)/5.47)
   const tint=i%2?0xe9b6ad:0xe8cebe
   k.addGeometry(arc,C(tint).multiplyScalar(1.087),k.b.storage.get('paving-concrete_pavement')!,false)
 }
 for(let j=0;j<28;j++){
    const t=j*TAU/28
    const pos=(r:number)=>V(cx+Math.cos(t)*r,mid+.018,cz+Math.sin(t)*r)
    k.beam(pos(1.48),pos(5.902),.006,0xb2a390,'metal',5)
 }
}

export function bayside(k:Builder){
 const b=k.b
 backdrop(k)
 // Lights above the Sails Pavilion exit.
 for(const x of [-24.782,-18.436,-12.134,-6.317,0,6.382,12.319,18.227,24.523]){
   k.girder(V(x,4.926,-30.032),V(x,4.859,-30.843),.119,.121,iron)
   k.box(x,4.858,-30.812,.377,.177,.48,iron,'steel')
   k.box(x,4.741,-30.861,.274,.061,.335,0xfff3d4,'light')
   lamp(k,x,4.632,-30.861,0xffe4ba,24.86,9.211,.309,.131)
 }
 paving(k,0,mid,(mezzEdge+upperEdge)/2,138,upperEdge-mezzEdge,false,1.124)
 for(let i=-11;i<=11;i++){
   const x=i*5.734
   if(Math.abs(x-bowl.x)<8.781)continue
   paving(k,x,mid+.009,-51.977,3.211,14.187,false,1.187,0xe7b9b3)
   for(const s of [-1,1])k.box(x+1.66*s,mid+.011,-51.977,.029,.005,14.23,0x947b69,'matte')
 }
 inlay(k)
 for(let i=-1;i<=1;i++)k.box(0,mid+.013,-60.041+i*.632,138,.006,.079,0xc6a096,'matte')
 for(const high of [false,true])elevator(k,high)
 for(const s of [-1,1]){
    k.box(68.982*s,mid+.437,-52.3,.308,.873,17.157,bone,limestone(b))
    for(let i=0;i<4;i++)k.pole(68.979*s,mid+.792,-45-i*4.37,.058,.542,steel,'metal')
    k.box(68.982*s,mid+1.06,-52.305,.112,.075,17.131,steel,'metal')
 }
 terraceDining(k)
 let index=4
 for(const x of [-11,-5.22,1.336,7.16,34.33,40.184,46.1,51.64,65.72]){
    bistro(k,x,mid,-47.693,index%5!==3,104+index++)
 }
 bistro(k,-10.88,mid,-58.454,true,219)
 bistro(k,62.08,mid,-58.454,true,223)
 index=22
 for(const x of [-39.342,-26.6,-15.916,-1.824,10.08,30.663,39.128,52.521,65.31]){
   const z=x===-15.916?-49.733:x===-26.6?-46.982:x< -33?-45.009:-44.981
   palmBox(k,x,mid,z,911+index++)
 }
 for(const x of [-63.59,-56.17,-35.21,-25.14,-14.22,-6.18,6.48,34.76,48.91,66.431]){
    const z=x===-14.22||x===-25.14?-40.194:-41.036
    bistro(k,x,0,z,index%4!==2,344+index++)
 }
 // A pair of unshaded tables on the semicircular overlook leaves
 // the centreline and its uninterrupted view of the bay open.
 bistro(k,-24.586,0,-44.393,false,422)
 bistro(k,-16.326,0,-44.481,false,419)
 for(const x of [-61.56,-51.54,-38.683,-28.62,-10.464,10.044,31.287,52.416,64.833]){
    palmBox(k,x,0,-42.128,188+index++)
 }
 for(const x of [-24.62,-16.58,-9.638,9.413])palmBox(k,x,0,-31.258,280+index++)
 walkway(b,-65.2,-54.84,66.177,-54.84,17,1.261,.979)
 duringSessions(b,()=>walkway(b,-29.41,-36.481,29.33,-36.481,9,.752,.731))
 for(const [x,z,t] of [[-29.42,-46.76,2.1],[-14.003,-50.99,.1],[-22.18,-49.825,1.7],[9.061,-50.98,.55],[29.844,-51.45,2],[53.26,-51,.3],[-36.845,-58.006,1.1],[-5.41,-58,.4],[22.315,-58,.1],[46.024,-58,.5],[-21,-39,.64],[1.8,-41.747,2],[14.233,-35.13,3.9],[-19.93,-33.658,2.04],[-12.71,-34,1.33],[35,-35,3.1],[-41.33,-34.8,.28]]){
   if(Math.abs(x)<25&&Math.abs(z+34.5)<2.13)duringSessions(b,()=>chatting(b,x,z,t,3))
   else chatting(b,x,z,t,3)
 }
 b.actor(-22.084,-47.178,3.44,'stand',{skin:3})
 b.actor(-23.147,-46.694,3.784,'idle',{skin:1})
 b.actor(-15.907,-46.031,2.661,'stand',{skin:6})
}
