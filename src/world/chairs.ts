import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {C,V,PI,type Builder} from './build'
import {roomData} from './production'
import {random,positionInRoom,roomYaw} from '../space'
import type {Room} from '../program'

const shapes=new Map<string,T.BufferGeometry>()
// Instanced folding chairs in F–H and steel-framed banquet chairs upstairs.
// Build each tubular frame only once, including feet and seat cushion.
export function chair(hall:boolean,red:boolean){
 const key=hall?'hall':red?'ballroom20':'ballroom6'
 const cached=shapes.get(key)
 if(cached)return cached
 const pieces:T.BufferGeometry[]=[]
 const add=(g:T.BufferGeometry,color:number)=>{
   const geo=g.index?g.toNonIndexed():g
   const p=geo.getAttribute('position')
   const c=C(color),tint=new Float32Array(p.count*3)
   for(let i=0;i<p.count;i++){
     const occlusion=.334+.666*T.MathUtils.smoothstep(p.getY(i),-.074,.704)
     tint[3*i]=c.r*occlusion;tint[3*i+1]=c.g*occlusion;tint[3*i+2]=c.b*occlusion
   }
   geo.setAttribute('color',new T.BufferAttribute(tint,3))
   geo.deleteAttribute('uv')
   pieces.push(geo)
 }
 const metal=hall?0x414044:red?0xbebcb8:0x999589,seat=hall?0x77777a:red?0x672833:0x43444b
 const rod=(a:T.Vector3,b:T.Vector3,r:number,color=metal)=>{
   const d=b.clone().sub(a)
   const m=new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),V(r,d.length(),r))
   add(new T.CylinderGeometry(1,1,1,6,1,true).applyMatrix4(m),color)
 }
 const segment=(a:number,b:number,z:number,y:number)=>rod(V(a,y,z),V(b,y,z),.014)
 const w=hall?.534:.544
 add(new RoundedBoxGeometry(w,.093,.483,1,.038).translate(0,.463,-.014),seat)
 const cross=new T.Shape()
 cross.moveTo(-.251,0);cross.lineTo(.251,0)
 if(hall){
   cross.lineTo(.251,.139);cross.bezierCurveTo(.249,.41,-.249,.41,-.251,.139)
 }else{
   cross.lineTo(.251,.417);cross.quadraticCurveTo(.25,.466,.201,.466);cross.lineTo(-.201,.466);cross.quadraticCurveTo(-.251,.466,-.251,.417)
 }
 cross.closePath()
 const backing=new T.ExtrudeGeometry(cross,{depth:hall?.025:.044,steps:1,curveSegments:7,bevelEnabled:true,bevelSegments:1,bevelSize:.009,bevelThickness:.013})
 add(backing.rotateX(.103).translate(0,hall?.726:.598,.219),hall?0x151519:seat)
 for(const side of [-1,1]){
   const x=side*.261
   const base=V(x,.031,.25),other=V(x,.031,-.252)
   const peak=V(x,.76,.245)
   if(hall){
      rod(base,V(x,.51,-.178),.0128)
      rod(other,V(x,.485,.16),.0161)
      rod(V(x,.433,-.236),V(x,.462,.184),.013)
      rod(V(x,.436,.128),peak,.016)
   }else{
      rod(base,V(x,.471,.162),.015)
      rod(other,V(x,.471,-.19),.015)
      rod(V(x,.443,-.211),V(x,.443,.222),.016)
      rod(V(x,.441,.222),V(x,1.045,.291),.016)
      rod(V(x,1.045,.291),V(x*.891,1.083,.293),.016)
   }
   for(const z of [-.252,.25])rod(V(x,.003,z),V(x,.062,z),.019,0x24232b)
 }
 if(hall){
   let a=V(.261,.759,.245)
   for(let j=1;j<=12;j++){
     const f=j*PI/12,v=V(.265*Math.cos(f),.763+.315*Math.sin(f),.247+.045*Math.sin(f))
     rod(a,v,.015);a=v
   }
   segment(-.25,.25,.26,.745)
 }else segment(-.244,.244,.294,1.083)
 segment(-.257,.257,-.164,.424)
 segment(-.254,.254,.165,.421)
 const result=mergeGeometries(pieces,false)
 if(!result)throw Error('Chair geometry')
 shapes.set(key,result)
 return result
}
function cameraPosition(k:Builder){
 const x=2.22,z=-38.63,y=2.789
 const iron=0x303034,grip=0x17181a
 k.box(x,.346,z+.27,1.787,.692,2.11,0x1b1c21,'fabric')
 k.box(x,.694,z+.27,1.804,.032,2.114,0x454143,'dark')
 k.block(x,z+.27,1.81,2.13,2.95)
 for(let i=0;i<3;i++){
    const angle=i*PI*2/3+.3
    const axis=(d:number,h:number)=>V(x+d*Math.sin(angle),h,z-d*Math.cos(angle))
    for(const s of [-1,1])k.beam(axis(.48,.74).add(V(.019*s)),axis(.056,2.485).add(V(.042*s)),.011,iron)
    k.beam(axis(.48,.74),axis(.284,1.579),.024,grip)
    k.beam(axis(.422,.949),V(x,1.193,z),.013,iron)
    k.ball(x+.467*Math.sin(angle),.731,z-.467*Math.cos(angle),.046,.022,.054,grip)
 }
 k.pole(x,2.566,z,.086,.221,iron,'steel')
 k.box(x,y-.073,z,.244,.27,.509,grip,'dark')
 k.box(x-.158,y,z+.042,.116,.183,.214,iron,'dark')
 k.box(x,y+.12,z-.118,.034,.151,.157,iron,'dark')
 k.box(x,y+.188,z-.023,.045,.028,.314,grip,'dark')
 k.beam(V(x,y,z-.239),V(x,y,z-.682),.103,grip,'steel',18)
 k.beam(V(x,y,z-.617),V(x,y,z-.73),.128,iron,'steel',18)
 k.beam(V(x,y,z-.725),V(x,y,z-.741),.084,0x2d4354,'metal',18)
 k.box(x+.241,y-.042,z+.047,.225,.159,.035,grip,'dark')
 k.box(x+.243,y-.041,z+.071,.194,.127,.018,0x5a728a,'light')
 k.box(x,y+.033,z+.268,.047,.012,.014,0xf04728,'hot')
 k.beam(V(x+.064,2.52,z+.051),V(x+.214,2.24,z+.471),.025,grip,'steel')
 const p=positionInRoom('A',x+.064,z+.648)
 k.b.actor(p.x,p.z,PI,'stand',{room:'A',skin:18,style:1,size:1.037,elevation:.71})
}
export function seats(k:Builder,room:Room){
 const hall=room==='A',r=random(354+room.charCodeAt(0))
 const {front,rows}=roomData(room),n=hall?15:7,red=room==='C'||room==='E'
 const step=hall?1.146:1.083,seatW=hall?.638:.656
 const mesh=chair(hall,red)
 const m=new T.Matrix4()
 for(let i=0;i<rows;i++){
  const z=front+(hall?5.53:3.3)+i*step+Math.floor(i/6)*(hall?1.396:1.236)
  for(const s of [-1,1])for(let bank=0;bank<2;bank++){
   const start=1.71+(bank===0?0:n*seatW+(hall?2.52:1.568))
   const center=s*(start+(n-1)*seatW/2)
   k.block(center,z,n*seatW-.026,.843,1.15)
   k.shade(center,z,n*seatW*1.104,1.614,hall?.788:.589,0,'rect')
   for(let j=0;j<n;j++){
     const x=s*(start+j*seatW)
     if(hall&&s===1&&bank===0&&j<3&&(i===7||i===8))continue
     const yaw=(r()-.5)*.047
     k.piece('seat-'+hall+'-'+red,()=>mesh,m.makeRotationY(yaw).setPosition(x,0,z).clone(),C(0xf3f1ee).multiplyScalar(.942+.11*r()),'steel')
     const occupied=hall?.812+.052*Math.cos(j*.33+i*.641):.657+.139*Math.cos(j*.33+i*.643)
     if(r()<occupied){
       const pos=positionInRoom(room,x,z-.317)
       k.b.actor(pos.x,pos.z,roomYaw(room)+PI+yaw+(r()-.5)*.109,'seat',{room,style:Math.floor(r()*17),size:.892+r()*.126,skin:Math.floor(r()*4)})
     }
   }
  }
 }
 if(hall)cameraPosition(k)
}
