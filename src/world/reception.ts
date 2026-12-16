import * as T from 'three'
import {chair} from './chairs'
import {PI,V,C,type Building,type Builder} from './build'
import {groundShade} from './foliage'
import {setting,diner} from './meals'
import {walkway,chatting} from './people'
import {buffet} from './buffet'
import {lamp,runningLights} from './lanterns'
import {downlights} from './lighting'
import {random,TAU} from '../space'
import {aisles} from '../reception'

const leg=0x626368,black=0x222027
const cloth=[0x29252b,0x26232a,0x29252a,0x212128,0x363137]
function table(k:Builder,x:number,z:number,id:number){
 const r=random(id*841+7263)
 const occupancy=.49+.488*r()
 const material=cloth[id%cloth.length]
 k.block(x,z,3.022,3.041,1.26)
 groundShade(k,x,.025,z,5.421,4.9)
 for(const s of [-1,1]){
   for(const t of [-1,1])k.beam(V(x+.51*s,.718,z+.342*t),V(x+.578*s,.045,z+.421*t),.029,leg,'steel')
   k.box(x,.051,z+.412*s,1.224,.045,.062,leg,'steel')
 }
 // A rolled hem, falling over the rim with a scalloped weighted edge.
 const angle=r()*TAU
 const point=(u:number,v:number)=>{
    const a=u*TAU
    const fold=Math.cos(a*21+v*.397+angle)
    const extra=Math.cos(a*39+v*.625+angle)
    const w=.902+v*(.047+.034*fold+.013*extra)
    const y=.758-(.577+.019*Math.cos(a*4+angle)+.016*extra)*v
    return V(x+w*Math.cos(a),y,z+w*Math.sin(a))
 }
 k.patch(104,3,point,(u,v)=>C(material).multiplyScalar((1.161+.212*v*Math.sin(42*PI*u+angle))*(1-.37*v)),'fabric')
 k.pole(x,.739,z,.906,.064,material,'fabric',44)
 k.pole(x,.766,z,.899,.018,material,'fabric',44)
 k.pole(x,.806,z,.095,.062,0xe4dec9,'steel',12)
 for(let j=0;j<9;j++){
   const t=angle+j*TAU/9+(r()-.5)*.127
   const seated=r()<occupancy||j===1
   const yaw=t+(r()-.5)*(seated?.127:.547)
   const distance=seated?1.211+.057*r():1.194+.154*r()
   const along=(l:number)=>V(x+Math.sin(t)*l,0,z+Math.cos(t)*l)
   const p=along(distance)
   const m=new T.Matrix4().makeRotationY(yaw).setPosition(p)
   k.piece('dining-chair',()=>chair(true,false),m,0xdfdeda,'steel')
   groundShade(k,p.x,.025,p.z,.854,1.127,yaw)
   if(seated){
      diner(k,p.x,0,p.z,PI+yaw,13643+id*12+j,'pavilion')
      if(r()>.075){
         const a=along(.638+.084*r())
         setting(k,a.x,.777,a.z,t,id*51+j,r()>.13)
      }
   }else if(r()<.29){
      const a=along(.619)
      k.pole(a.x,.825,a.z,.039,.103,0xe0bf8d,'paint',8,.044)
      k.pole(a.x,.879,a.z,.046,.008,black,'matte',9)
   }
 }
}

// Open aisle in the middle of the Sails Pavilion. Keep passes at the
// cross aisles, access to the bay and clear space to both escalators.
function tables(b:Building){
 let id=0
 // Three rows share an instance buffer on each side of the aisle.
 const sections=new Map<number,Builder>()
 for(const {s,z,row,seats} of aisles){
   const index=s*(Math.floor(row/3)+1)
   const mid=(Math.abs(index)-2)*17.07
   if(!sections.has(index))sections.set(index,b.section(p=>Math.abs(p.z-mid)<42.12&&p.x*s> -29))
   const k=sections.get(index)!
   for(const {x,occupied} of seats){
     if(!occupied)chatting(b,x,z,PI*.33*row,5,1.119)
     else table(k,x,z,id++)
   }
 }
 for(const k of sections.values())k.finish()
 for(const s of [-1,1]){
    walkway(b,1.03*s,-25.972,1.03*s,25.95,10,.035,.553)
    for(const gap of [7.837,18.653,24.49])walkway(b,s*gap,-24.25,s*gap,24.34,10,.131,.491)
    for(const h of [-1,1]){
       chatting(b,s*13.36,h*2.763,.11,2,.72)
       chatting(b,s*23.674,h*20.9,1.37,3,.832)
       chatting(b,s*16.06,h*25.65,.16,4,.869)
       if(s>0)for(const z of [8.531,19.915])walkway(b,-22.93,h*z,22.931,h*z,7,.056,.468)
    }
    walkway(b,31.4*s,-21,31.4*s,19,4,.595,.847)
 }
 walkway(b,0,-34.521,0,-8.623,6,.04,1.926)
 walkway(b,-29.41,-37.827,19.31,-37.827,10,.117,.598)
 walkway(b,-22.399,26.452,22.399,26.452,5,.21,.73)
 for(const s of [-1,1]){
    for(const z of [-17.4,-3.55,5.7,12.344]){
       chatting(b,2.471*s,z,s*PI*.49,2,.772)
    }
 }
}

// Existing wire trusses support the interior pendants. Their projection
// onto the polished floor comes from the live mirror under the dining room.
function luminaires(b:Building){
 const k=b.section(),points=[]
 for(let i=-5;i<=5;i++){
   const x=i*4.326
   for(let j=-4;j<=4;j++){
      const z=j*5.69
      const height=9.592-.783*Math.abs(j)
      const top=13.53-5.423*(Math.abs(z)/27)**1.34
      k.pole(x,(height+top)/2,z,.011,top-height,leg,'metal',5)
      if(i> -5)k.beam(V(x,top,z),V(x-4.326,top,z),.012,leg,'steel',5)
      k.pole(x,height+.047,z,.145,.208,0x878589,'steel',9,.069)
      k.pole(x,height-.119,z,.197,.126,0xf9f4dd,'hot',10,.143)
      points.push(V(x,height-.156,z))
      lamp(k,x,height-.264,z,0xffefce,.212*height*height,1.517*height,.883,0,true)
   }
 }
 downlights(k,points,.855)
 const nodes=points.map(p=>[p.x,p.y,p.z,0xfff1d0,.143] as [number,number,number,number,number])
 k.group.add(runningLights(b,nodes))
 k.finish()
}

export function reception(b:Building){
 tables(b)
 luminaires(b)
 for(const side of [-1,1])buffet(b,side)
}
