import {tr} from '../language'
import * as T from 'three'
import {type Building, type Builder, C,V,PI,WHITE} from './build'
import {conference, header, runningSign, sign, txt, fullLogo, graphic, kiosk, exitSign, glow, fabric} from './signs'
import {duringSessions} from './pavilion'
import {canopyLight} from './after-hours'
import {glass,concrete} from './lighting'
import {clamp,escalators} from '../space'
import {entryMin,entryMax,upperX} from '../grand'
import {roomName,type Room} from '../program'

const white=0xe8e4da, aluminium=0xabb1b6,iron=0x424854
const arch=(x:number)=>6.39+7.586*(1-Math.pow(Math.abs(x)/27,1.344))
const mastX=4.713
// Span a double-curved skin between the compression struts and the
// scalloped glass clerestories. The fabric is taut along each diagonal.
const rib=(x:number)=>Math.max(0,(Math.abs(x)-mastX)/(27-mastX))
const roof=(x:number,z:number)=>{
 const p=Math.abs(((z+30)%12)/6-1)
 const r=rib(x),center=Math.min(1,Math.abs(x)/mastX)
 const peak=3.376*(1-Math.max(p,r))**1.63*(.221+.779*center**2.618)
 const rise=(.674+2.732*r**3.8)*(1-p**1.87)
 const sag=.167*Math.sin(p*PI)*Math.sin(r*PI)
 return arch(x)+peak+rise-sag
}
function sailShade(u:number,v:number){
 const x=u*54-27,r=rib(x),p=Math.abs(v-.5)*2
 const back=v<.5
 const seam=Math.exp(-Math.abs(r-p)*36)
 const outer=clamp((r-p)*17+.5,0,1)
 const daylight=back?.91:1.19
 const blue=back?0xe1e5f7:0xfffaf0
 const shade=(.79+.25*daylight)+(.102-.48*Number(back))*(1-outer)+.17*outer
 const ivory=C(0xfffbf6).lerp(C(blue),.23+.5*(1-outer))
 const edge=1-.26*Math.pow(p,12)-.054*Math.pow(r,12)-.04*seam
 const gradient=1-.155*r+.07*(1-u)+.08*Math.cos(v*PI*2)
 return ivory.multiplyScalar(shade*edge*gradient)
}
// The pendant grid is reflected in the dark upper lights of the hall.
// Project the eye through the glazing to the lamp grid, including the
// fall in the cable heights towards each end of the pavilion.
function pavilionGlass(b:Building,opacity:number){
 return b.material('pavilion-window-'+opacity,()=>{
    const m=glass(b,opacity).clone()
    const amount={value:0}
    b.onFrame.push(()=>{amount.value=b.reception?1:0})
    m.onBeforeCompile=s=>{
      s.uniforms.afterDark=amount
      s.fragmentShader='uniform float afterDark;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(afterDark>.0){
           vec3 eye=vViewPosition*mat3(viewMatrix);
           vec3 point=cameraPosition-eye;
           vec3 ray=reflect(-eye,normal*mat3(viewMatrix));
           float top=smoothstep(3.1,5.57,point.y);
           vec3 front=vec3(.013,.029,.022)+.062*outgoingLight;
           float weight=0.;
           if(ray.y>.024){
              vec2 stepXZ=vec2(4.326,5.69);
              float y=9.436;
              for(int j=0;j<4;j++){
                 vec2 aim=point.xz+ray.xz*((y-point.y)/ray.y);
                 vec2 light=floor(aim/stepXZ+.5);
                 float h=9.436-abs(light.y)*.783;
                 vec2 err=point.xz+ray.xz*((h-point.y)/ray.y)-light*stepXZ;
                 float lobe=length(err*vec2(1.,.693));
                 if(h>point.y&&abs(light.x)<=5.&&abs(light.y)<=4.){
                    weight=max(weight,1.37*exp(-lobe*lobe*29.)+.081*exp(-lobe*lobe*1.4));
                 }
                 y-=.783;
              }
           }
           vec3 lamps=vec3(.89,1.,.821)*weight;
           outgoingLight=mix(outgoingLight,front,.803+.168*top)+lamps;
           diffuseColor.a=mix(.512,.79,top);
        }
        #include <opaque_fragment>`)
    }
    return m
 })
}
function canopy(b:Building){
 const k=b.section()
 // Surveyed in the fall 2014 offshore point cloud. Five pairs of masts
 // run east to west. Build in transverse coordinates with the original
 // glazing and walking boundaries kept in the local convention frame.
 k.group.rotation.y=PI/2
 k.group.scale.set(30/27,1,27/30)
 // Five fabric bays. The high ridges and low cable attachment points follow
 // different curves, creating a tensioned surface with double curvature.
 const membrane=b.material('membrane',()=>{
  const m=fabric(b,'roof',18,4)
  return canopyLight(b,m.map!)
 })
 for(let i=0;i<5;i++){
  const z=-30+i*12
  k.patch(104,38,(u,v)=>V((u-.5)*54,roof((u-.5)*54,z+v*12),z+v*12),sailShade,membrane,false)
  for(let sign of [-1,1]){
   const x=sign*27
   for(let j=0;j<14;j++){
    const zz=z+j*12/14
    k.beam(V(x,roof(x,zz),zz),V(x,roof(x,zz+12/14),zz+12/14),.085,aluminium)
    if(j%2===1)k.beam(V(x,5.12,zz),V(x,roof(x,zz),zz),.034,aluminium)
   }
   k.panel(x,5.92,z+6,12,1.72,pavilionGlass(b,.16),PI/2)
   k.box(x,5.1,z+6,.21,.21,12,white)
   for(const offset of [3,6,9]){
    k.beam(V(x,5.2,z+offset),V(x,roof(x,z+offset),z+offset),.044,white)
   }
   const mast=sign*mastX,high=roof(mast,z+6)-.089
   const bottom=10.82,low=V(mast,bottom,z+6)
   // Paired white king posts, collar bands, cable clevises and foot plates.
   k.pole(mast,(high+bottom)/2,z+6,.119,high-bottom,0xedece5,'paint',22,.173)
   for(const h of [bottom+.26,bottom+1.17,bottom+3.2,high-.28]){
     k.pole(mast,h,z+6,h<bottom+1.22?.149:.175,.063,0x989898,'metal',18)
     k.pole(mast,h-.043,z+6,h<bottom+1.22?.146:.164,.022,iron,'steel',18)
   }
   k.pole(mast,bottom+.025,z+6,.228,.085,iron,'steel',18)
   k.pole(mast,bottom+.14,z+6,.096,.19,iron,'metal')
   k.pole(mast,bottom-.123,z+6,.06,.22,aluminium,'metal')
   for(const dz of [0,12]){
    const y=z+dz
    const terminals=[V(x,6.33,y),V(sign*3.6,arch(3.6)-.2,y),V(sign*15.3,arch(15.3)-.3,y),V(0,10.75,y)]
    for(const endpoint of terminals){
     k.beam(low,endpoint,.012,0x686871,'steel',6)
     k.beam(low.clone().lerp(endpoint,.008),low.clone().lerp(endpoint,.045),.028,0x63636a,'metal',8)
    }
    // Stitching along the diagonal edge of the tensioned triangles.
    const crease=(t:number)=>{const q=mast+(x-mast)*t,w=z+6+(dz-6)*t;return V(q,roof(q,w)-.032,w)}
    for(let j=0;j<16;j++){
      const p=crease(j/16),q=crease((j+1)/16)
      k.beam(p,q,.046,0xb3b4b8,'steel',6)
      const a=V(0,-.119,0)
      k.beam(p.clone().add(a),q.clone().add(a),.018,0x8b8c94,'metal',6)
      k.beam(j%2?p:q,(j%2?q:p).clone().add(a),.012,0x77787e,'metal',5)
    }
   }
   k.beam(low,V(0,bottom,z+6),.023,0x5c606c)
   k.beam(low,V(mast,arch(mast)-.3,z),.011,0x636571)
   k.beam(low,V(mast,arch(mast)-.3,z+12),.011,0x636571)
   // The curved windows sit just above the side corridors.
   k.patch(16,2,(u,v)=>{
     const h=z+12*u
     return V(x+.31*sign*Math.sin(v*PI),6.35+(roof(x,h)-6.35)*v,h)
    },()=>C(0xe0effb),pavilionGlass(b,.264),false)
   for(let j=0;j<4;j++){
     const a=z+j*3,h=a+3
     k.beam(V(x,roof(x,a),a),V(x,6.36,h),.045,aluminium)
     k.beam(V(x,6.36,a),V(x,roof(x,h),h),.045,aluminium)
   }
   // Flared end canopy. Cables terminate beyond the glass at the
   // outer tip and return to the glulam along the two curved edges.
   const tip=(u:number,v:number)=>{
     const h=z+u*12,f=Math.sin(u*PI)
     return V(x+sign*v*(.27+2.317*f*f),roof(x,h)-v*(.357-.31*f),h)
   }
   k.patch(32,6,tip,(u,v)=>C(0xfdfaf5).multiplyScalar(.88+.074*v+.133*Math.sin(PI*u)),membrane,false)
   for(let j=0;j<16;j++){
     const p=tip(j/16,1),q=tip((j+1)/16,1)
     k.beam(p,q,.054,aluminium)
     k.beam(p,tip(j/16,.03),.027,0xc1bec3,'metal',6)
   }
   for(const dz of [0,12]){
     const p=tip(.5,1)
     k.beam(p,V(x,6.32,z+dz),.037,0x84848f,'steel')
     k.beam(p,V(mast,high+.127,z+6),.014,0x6c6971,'metal')
   }
  }
 }
 for(let i=0;i<=5;i++){
  const z=-30+i*12
  for(let j=0;j<32;j++){
   const x=-27+j*54/32,xx=x+54/32
   k.beam(V(x,arch(x)-.04,z),V(xx,arch(xx)-.04,z),.102,white,'steel')
   k.beam(V(x,arch(x)-.41,z),V(xx,arch(xx)-.41,z),.032,iron)
   k.beam(V(x,arch(x)-.43,z),V(x,arch(x),z),.036,aluminium)
   if(j%5===0&&j!==0){
    const h=arch(x)-2.72
    k.beam(V(x,arch(x)-.32,z),V(x,h+.24,z),.012,iron)
    k.pole(x,h,z,.235,.31,aluminium,'steel',16,.087)
    k.pole(x,h+.258,z,.105,.213,white)
    k.pole(x,h-.152,z,.222,.022,0xfff6df,'hot')
    glow(k,x,h-.174,z,1.38,1.38,0xfffaf1,.23,0,-PI/2)
   }
  }
  k.beam(V(-27,6.4,z),V(0,10.75,z),.022,iron)
  k.beam(V(27,6.4,z),V(0,10.75,z),.022,iron)
  k.beam(V(0,arch(0)-.05,z),V(0,10.75,z),.089,white)
  for(const side of [-1,1]){
    const x=side*26.88
    k.pole(x,3.196,z,.37,6.392,white,'paint',32,.315)
    k.pole(x,.155,z,.391,.31,aluminium,'steel')
    k.pole(x,5.85,z,.444,.58,iron,'steel')
    k.beam(V(x,5.87,z),V(.91*x,arch(.91*x)-.56,z),.136,0x797678)
    b.map.add(z*.9,-x*30/27,.762,.814,6.4);k.shade(x,z,2.8,2.22,.56)
  }
 }
 for(let x of [-.87,0,.87]){
  k.beam(V(x,11.88,-30),V(x,11.88,30),.39,0xd2cfc8,'paint',32)
  for(let z=-29;z<30;z+=2.5){
   k.beam(V(x,11.88,z),V(x,11.88,z+.066),.423,aluminium,'steel',24)
   if(x!==0)k.box(x,11.52,z+.6,.22,.07,.54,0xa5a7a3,'metal')
  }
 }
 for(const side of [-1,1]){
  const x=side*26.6
  k.beam(V(x,4.51,-30),V(x,4.51,30),.52,0xd9d6cf,'paint',32)
  for(let i=-29;i<30;i+=2){
   k.beam(V(x,4.51,i),V(x,4.51,i+.046),.535,aluminium,'metal',20)
   k.box(x-side*.502,4.44,i+.92,.084,.24,.63,white)
   k.box(x-side*.554,4.44,i+.92,.026,.18,.58,0x565c60,'metal')
  }
 }
 for(const side of [-1,1]){
   const z=side*30
   k.patch(52,1,(u,v)=>{
     const x=(u-.5)*54
     return V(x,5.118+(arch(x)-5.14)*v,z)
   },(_,v)=>C(0xc3d3e2).multiplyScalar(.617+.592*v),pavilionGlass(b,.373),false)
   for(let x=-26;x<=26;x+=2){
     k.beam(V(x,5.226,z),V(x,arch(x),z),.037,aluminium,'steel')
   }
   for(let h=5.647;h<13.907;h+=1.201){
     const w=h<6.39?54:54*Math.pow((13.976-h)/7.586,1/1.344)
     k.box(0,h,z,w,.062,.097,aluminium,'metal')
   }
   k.box(0,5.041,z,54,.69,.557,white)
   k.box(0,4.298,z,54,.93,.125,0xe1ded5)
 }
 k.finish()
}
function endWalls(b:Building){
 const k=b.section()
 for(const side of [-1,1]){
  const z=side*30
  for(let ix=-12;ix<=12;ix++){
   const x=ix*2.25,h=5.74
   const gap=side===1&&x>entryMin&&x<entryMax
   k.box(x,h*.5+(gap?1.57:0),z,.102,h-(gap?3.14:0),.116,white,'steel')
   if(ix===12)continue
   const x0=x+1.125,top=h
   k.panel(x0,(top+3.15)/2,z,2.23,top-3.15,pavilionGlass(b,.205))
   if(side===1?x<entryMin||x>=entryMax:x<-4.5||x>=4.5){
    for(const delta of [-.56,.56]){
     k.box(x0+delta,1.54,z,.043,3.08,.092,aluminium,'metal')
     k.box(x0+delta,1.15,z-side*.048,1.04,.076,.07,aluminium,'metal')
     k.box(x0+delta,.15,z,1.065,.27,.092,white,'steel')
    }
    k.panel(x0,1.55,z,2.23,3.1,pavilionGlass(b,.26))
   }
   if(!gap&&ix%3===0&&Math.abs(x)>4.3){
     k.pole(x,2.008,z-side*.44,.224,4.016,white,'steel')
     k.block(x,z-side*.44,.5,.5);k.shade(x,z-side*.44,1.7,1.7)
   }
  }
  for(const h of [3.15,4.931,5.764])k.box(0,h,z,54,.087,.13,white,'metal')
  k.box(0,3.44,z,54,.445,.77,white)
  for(let x=-21;x<=21;x+=10.5)if(side<0||x>entryMax)exitSign(k,x,3.5,z-side*.4,side===1?PI:0)
  if(side>0){
    const plaque=header(b,'Grand Staircase','West Harbor Drive','↑',1)
    k.panel(upperX,3.72,z-.43,5.41,1.136,plaque,PI)
    k.panel(upperX,3.72,z+.43,5.41,1.136,header(b,'Sails Pavilion','Ballrooms 6 & 20','↑'))
  }else{
    k.block(-36,z,63,.21);k.block(36,z,63,.21)
    k.box(0,3.085,z,9.1,.17,.07,aluminium,'metal')
    const m=header(b,'Bay Terrace','San Diego Bay','↑',1)
    k.panel(0,3.56,z+.42,4.54,.95,m)
    const back=header(b,'Sails Pavilion','Ballrooms 6 & 20','↑')
    k.panel(0,3.56,z-.42,4.54,.95,back,PI)
  }
 }
 for(const s of [-1,1]){
  for(let j=0;j<6;j++){
   const z=-25+j*10,x=s*27
   k.box(x,1.98,z+3.84,.21,3.96,2.32,0xe5e1d9)
   k.box(x,1.98,z-3.84,.21,3.96,2.32,0xe5e1d9)
   k.box(x,3.47,z,.41,.87,5.38,white)
   k.block(x,z+3.84,.27,2.32);k.block(x,z-3.84,.27,2.32)
   if(j%3===0||j%3===2){
    k.panel(x,1.55,z,5.4,3.1,pavilionGlass(b,.32),PI/2)
    for(let i=-2;i<=2;i++)k.box(x,1.53,z+1.22*i,.096,3.06,.064,aluminium,'metal')
    k.block(x,z,.27,5.38)
   }else{
    const r:Room=(s===1?(j<3?'B':'D'):(j<3?'C':'E'))
    k.panel(x-s*.22,3.5,z,4.7,.98,header(b,roomName[r],'Oral '+r+'   /   Upper Level','↑'),-s*PI/2)
   }
  }
  // A dedicated east/west pre-function corridor leads to each pair of rooms.
  k.box(32*s,5.33,0,10.2,.34,60,0xe6e3df)
  k.panel(32*s,.003,0,10,60,fabric(b,'carpet',5,30),0,-PI/2)
  k.box(s*37,5.03,0,.3,10.06,3.8,white);k.block(s*37,0,.3,3.8)
  for(let i=0;i<15;i++){
    const z=-28+4*i
    k.pole(32*s,5.15,z,.217,.11,0xffedcd,'hot')
    glow(k,32*s,5.078,z,3.23,3.23,0xffe4bc,.54,0,-PI/2)
  }
  k.box(32*s,2.6,-30,10,.9,.23,white)
  k.panel(32*s,1.3,-30,10,2.6,glass(b,.34));k.block(32*s,-30,10,.22)
  k.box(32*s,2.62,30,10,5.22,.26,white)
 }
 k.finish()
}
function frontDesk(b:Building){
 const k=b.section()
 const z=-2.6
 const brand=conference(b)
 runningSign(k,0,6.58,z,11.7,brand,11.82,0,3.2)
 // Graphics are lit fabric, with powder-coated edge rails and real suspension points.
 for(const side of [-1,1]){
  const x=side*11.25
  runningSign(k,x,5.34,2.7,2.83,conference(b,true,side===1?1:2),14,side*-.31,3/7)
  runningSign(k,side*18.9,4.43,-10,2.25,conference(b,true),10.85,side*-.48,3/7)
  runningSign(k,side*18.9,4.43,15.6,2.25,conference(b,true),10.85,side*-.48,3/7)
  const hx=side*10.64
  runningSign(k,hx,3.51,-7.7,5.21,header(b,side>0?'Poster Hall':'Oral Sessions',side>0?'C · D · E     /     Ground Level':'F · G · H    /    Ballrooms 6 & 20',side>0?'↗':'↖',side>0?1:0),13)
  b.markers.push({x:hx,y:3.45,z:-7.65,range:12,name:side>0?tr("Enter the poster hall","포스터홀로 이동"):tr("Choose a talk","구두 발표 선택"),type:side>0?'go':'talk',to:side>0?'posters':undefined,hint:side>0?tr("Halls C, D and E · Ground floor","지상층 C · D · E홀"):tr("Schedules for all five rooms","5개 발표실 일정")})
  k.pole(7.8*side,1.461,z-1.26,.059,2.932,iron,'metal')
  k.box(7.8*side,.053,z-1.26,.71,.104,.67,iron,'steel')
  k.panel(7.8*side,1.99,z-1.26,1.72,.95,sign(b,'way'+side,700,380,(c,w,h)=>{
   c.fillStyle='#221c50';c.fillRect(0,0,w,h)
   txt(c,side>0?'POSTERS  ↗':'↖  ORALS',350,141,101,730,'white','center',614)
   txt(c,side>0?'Hall C · D · E':'HALL F–H   /   6 & 20',350,267,52,570,'#beb8ff','center')
  }),0)
  k.block(side*7.8,z-1.26,.72,.68)
 }
 const desk=sign(b,'desk',2803,245,(c,w,h)=>{
  graphic(c,w,h);fullLogo(c,311,119,469,'white')
  txt(c,'INFORMATION',748,122,145,760)
  txt(c,'NeurIPS  2025',2682,122,109,670,'white','right',841)
 })
 for(let i=-2;i<=2;i++){
  const x=i*2.032
  k.box(x,.521,z,2.025,.983,.867,0xe6e5da,'paint')
  k.box(x,.053,z,1.99,.106,.75,0x404047,'metal')
  k.box(x,1.037,z,2.056,.074,.965,0xf5f2e8,'steel')
  k.box(x,1.087,z,.43,.037,.28,0x353438,'metal')
  k.box(x,1.182,z,.071,.195,.055,0x424148,'metal')
  k.rounded(x,1.37,z,.586,.341,.054,.017,0x25272d,'dark',0,-.094)
  k.box(x,1.35,z+.032,.047,.048,.008,0xa9aaab,'steel')
  k.box(x+.612,1.102,z+.182,.311,.056,.218,0xc9bef8,'paint',.11*i)
  k.box(x-.55,1.185,z+.235,.15,.218,.022,0x344e86,'paint',0,-.23)
  k.pole(x+.407,1.145,z-.12,.043,.147,0xd9d3c7,'paint',12,.05)
  k.pole(x+.407,1.222,z-.12,.052,.019,0x49464b,'paint',12)
  b.actor(x+.21,z-1.07,PI*.05*i,'talk',{skin:(i+6)%4,style:2})
 }
 k.panel(0,.553,z+.438,10.147,.887,desk)
 k.block(0,z,10.24,.986,1.44);k.shade(0,z,12.6,2.63,.68,0,'rect')
 b.markers.push({x:0,z:z+.51,y:1.2,name:tr("Information desk","학회 안내 데스크"),hint:tr("Schedule and paper search","전체 일정과 논문 찾기"),type:'program',range:5.5})
 for(let s of [-1,1]){
  const x=s*5.36
  for(let j=0;j<4;j++){
   const zz=z+1.3+j*1.87
   k.pole(x,.492,zz,.033,.96,0x38383f,'steel')
   k.pole(x,.974,zz,.062,.139,0x24242c,'dark')
   k.pole(x,.032,zz,.182,.063,0x444349,'metal',22,.127)
   k.shade(x,zz,.66,.66,.55)
   if(j)k.box(x,.975,zz-.935,.021,.079,1.821,0x42327c,'fabric')
  }
  k.block(x,z+4.1,.125,5.735,1.01)
 }
 kiosk(k,7.98,6.75,-.41,true);kiosk(k,-8.44,6.43,.36,false)
 // Suspended directional boards face back toward the city-side stairs.
 for(const side of [-1,1]){
   runningSign(k,side*11.48,4.14,23.75,5.78,header(b,'Poster Hall','Ground Level  /  Escalators',side<0?'↗':'↖',1),8.54,PI,4.8,header(b,'Sails Pavilion','Bay Terrace     •     Ballrooms','↑'))
 }
 k.finish()
}
export function lifts(b:Building){
 const upper=b.floor==='upper',z=upper?27.1:13
 for(let x of escalators){
  const k=b.section()
  const signMat=header(b,upper?'Poster & Oral Halls':'Sails Pavilion',upper?'Ground Level    /    Halls C — H':'Upper Level   /   Ballrooms 6 & 20',upper?'↓':'↑',1)
  const y=upper?5.04:7.56
  const approachZ=z-(upper?1.4:2.6)
  runningSign(k,x,3.51,approachZ,5.83,signMat,y,PI)
  k.block(x,z+.52,5.28,upper?5.63:7.9)
  const length=upper?4.8:7.4
  for(const s of [-1,1]){
    const xx=x+s*1.129
    const stairCount=upper?15:25
    const start=z-length*.5+.63
    k.box(xx,.056,start-.235,2.21,.123,.58,0x8b8d8d,'steel')
    for(let i=0;i<stairCount;i++){
     const f=i/stairCount,zz=start+length*f
     const h=upper?.09:.078+f*4.76
     k.box(xx,h,zz,1.9,upper?.107:.219,length/stairCount+.01,upper?0x313441:0x4f535a,'steel')
     k.box(xx,h+(upper?.062:.112),zz-length/stairCount*.46,1.87,.018,.046,i===0?0xfbdc78:0x939395,'metal')
    }
    for(const t of [-1,1]){
     const sx=xx+t*.985
     k.box(sx,upper?.48:2.86,start+length/2,.12,upper?.94:1.02,upper?length+.25:Math.hypot(length,4.76),0xffffff,glass(b,.35),0,upper?0:-Math.atan2(4.76,length))
     k.girder(V(sx,1.02,start-.36),V(sx,upper?1.02:5.96,start+length),.123,.131,0x25252c,'dark')
     k.girder(V(sx,.165,start-.36),V(sx,upper?.165:5.105,start+length),.231,.311,0xb7bdc5,'metal')
    }
    k.box(xx,.178,start-.622,.861,.005,.086,0x48edb2,'hot')
  }
  b.markers.push({x,z:approachZ,y:1.36,range:5.75,type:'lift',name:upper?tr("Go downstairs","지상층 내려가기"):tr("Go upstairs","위층 올라가기"),hint:upper?tr("Posters and Hall FGH","포스터홀 · FGH 발표장"):tr("Sails Pavilion and Ballrooms 6 & 20","세일스 파빌리온 · 볼룸 6 & 20")})
  k.finish()
 }
}
export function buildSails(b:Building){
 const k=b.section()
 concrete(b,k,0,0,54,60,'sails')
 for(let x=-24;x<=24;x+=6){
   for(let d of [-.128,.128]){
     k.box(x+d,.003,0,.029,.006,60,0x727577,'steel')
   }
   for(let z=-25;z<30;z+=10){
    k.box(x,.005,z,.59,.007,.36,0x77797b,'steel');k.box(x,.011,z,.54,.004,.31,0xa0a2a3,'metal')
   }
 }
 for(let z=-20;z<30;z+=10)k.box(0,.003,z,54,.008,.034,0x717478,'metal')
 k.finish()
 const start=b.root.children.length
 canopy(b);endWalls(b)
 for(const g of b.root.children.slice(start))g.name='upper-shell'
 duringSessions(b,()=>frontDesk(b));lifts(b)
}
