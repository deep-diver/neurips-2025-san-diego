import {lamp} from './lanterns'
import * as T from 'three'
import {C,V,PI,WHITE,type Builder} from './build'
import {grade} from './park-surface'
import {landingX,stepX,steps,stepRise,stairInner,stairOuter,shellZ,grassRise} from '../peninsula'
import {sign,txt} from './signs'
import {paving} from './street'
import {limestone} from './terrace-steps'
import {agave,flowerbed} from './garden'
import {groundShade} from './foliage'
import {random} from '../space'

const bone=0xeee9de,steel=0xc4c8c2,iron=0x474646
const run=(landingX-stepX)/steps,z=shellZ
const top=grade+steps*stepRise
export function skylineTerrace(k:Builder){
 const b=k.b
 const lit=b.material('rady-led',()=>{
   const m=new T.MeshBasicMaterial({vertexColors:true})
   b.onFrame.push(()=>m.color.copy(C(0xffdd97)).multiplyScalar(.696+5.47*b.dusk**3))
   return m
 })
 // Entrance and twin stairs beneath the high end of the graded lawn.
 const mid=(landingX+stepX)*.5,width=stairOuter-stairInner
 const stone=limestone(b)
 const entry=landingX-1.188
 const back=-29.385
 const plate=sign(b,'skyline',810,128,(ctx,w,h)=>{
   ctx.fillStyle='#eee5d4';ctx.fillRect(0,0,w,h)
   txt(ctx,'SKYLINE TERRACE',w*.5,h*.5,61,757,'#393f45','center',766)
 })
 k.box(landingX-.555,(grade+top)*.5,z,1.132,top-grade,stairInner*2+.041,0xbbbec1)
 k.block(stepX,z,.247,stairInner*2,2.56)
 k.box((landingX+stepX)*.5,top-.082,z,landingX-stepX,.208,stairInner*2,0xdfd6c5)
 k.panel(stepX-.016,top-.091,z,1.271,.197,plate,-PI*.5)
 k.box(entry-.011,(grade+top)*.5,z,.066,top-grade-.205,4.221,0x253b42,'metal')
 for(let j=-2;j<=2;j++)k.box(entry-.05,grade+.975,z+j*1.037,.092,1.944,.053,steel,'steel')
 for(const s of [-1,1]){
   k.box(entry-.135,grade+.898,z+s*.096,.069,.576,.047,0xd9ddd9,'steel')
   k.box(entry-.031,grade+1.856,z+s*.59,.067,.07,1.122,0xa7b6ac,'steel')
   k.box(mid,grade+.944,z+s*(stairInner-.087),landingX-stepX,2.312,.179,bone,'paint')
   const dz=z+s*(stairInner+.5*width)
   const rail=(d:number,off:number,h:number)=>V(stepX+d*run,grade+stepRise*d+h,z+s*off)
   for(let j=0;j<steps;j++){
     const p=stepX+(j+.5)*run,h=stepRise*(j+1)
     k.box(p,grade+h/2,dz,run+.001,h,width,0xd9d2c6)
     k.box(p-run*.46,grade+h-.024,dz,.044,.038,width-.029,bone)
     k.box(p-run*.354,grade+h+.006,dz,.042,.009,width-.059,0x8b8d8e,'matte')
   }
   for(const off of [stairInner+.103,stairOuter-.103]){
     for(const [h,r] of [[1.046,.034],[.822,.021],[.391,.017]]){
       k.beam(rail(0,off,h),rail(steps,off,h),r,h>1?steel:iron,'metal',8)
     }
     for(let j=0;j<=42;j++){
       const d=j*steps/42
       k.beam(rail(d,off,.386),rail(d,off,1.041),j%7?.008:.021,iron,'metal',6)
     }
     for(let j=0;j<5;j++){
       const d=.583+(steps-1.144)*j/4
       k.beam(rail(d,off,0),rail(d,off,1.041),.031,iron,'steel')
     }
     k.beam(rail(0,off,.139),rail(steps,off,.139),.026,WHITE,lit,7)
     for(let i=1;i<steps;i+=3){
        const q=rail(i,off,.323)
        lamp(k,q.x,q.y,q.z,0xffcf81,1.238,2.46,0,0)
     }
     k.block(mid,z+s*off,landingX-stepX+.083,.139,1.078)
   }
   // Retaining wall at either side, with a gently rolled back corner.
   const end=21.43,len=end-stairOuter
   const apronX=landingX+.045
   const arc=(i:number,h:number)=>{
     const distance=stairOuter+len*i/36
     const j=Math.max(0,(distance-16.96)/4.47)
     return V(stepX+3.218*j*j,grade+h,z+s*distance)
   }
   for(let i=0;i<36;i++){
      const a=arc(i,0),d=arc(i+1,0),w=a.distanceTo(d),angle=Math.atan2(d.x-a.x,d.z-a.z)
      const h0=grassRise(landingX,a.z),h1=grassRise(landingX,d.z)
      const at=(u:number,v:number)=>V((1-u)*a.x+u*d.x,grade+(h0+(h1-h0)*u)*v,(1-u)*a.z+u*d.z)
      const roof=(u:number,v:number)=>{
        const q=at(u,1);q.x+=v*(apronX-q.x);q.y+=.028;return q
      }
      k.patch(1,1,at,()=>C(0xeee4d5),stone)
      k.patch(1,1,roof,()=>C(bone),'fabric')
      const aa=at(0,1),bb=at(1,1)
      k.beam(aa,bb,.084,bone,'paint')
      k.beam(aa.clone().add(V(-.049,-.103,0)),bb.clone().add(V(-.049,-.103,0)),.031,WHITE,lit)
      if(i%5===0&&aa.y>grade+.653)lamp(k,aa.x-.214,aa.y-.327,aa.z,0xffd389,2.434,3.397,.14,.036)
      for(const y of [.089,.512,1.034])k.beam(aa.clone().add(V(.044,y,0)),bb.clone().add(V(.044,y,0)),y>1?.031:.019,iron,'steel')
      for(let j=0;j<=3;j++){
        const p=at(j/4,1)
        k.pole(p.x+.033,p.y+.536,p.z,j===0&&i%3===0?.026:.008,.981,iron,'metal',6)
      }
      k.block((a.x+d.x)*.5,(a.z+d.z)*.5,Math.abs(a.x-d.x)+.119,Math.abs(a.z-d.z)+.077,1.153)
   }
   k.box(landingX-.198,grade+.179,z+s*21.412,1.972,.442,.181,0xb6ae9c)
   k.block((landingX+stepX)*.5,z+s*21.417,landingX-stepX,.21,1.12)
   k.box(stepX-.924,grade+.363,z+s*12.166,1.182,.721,5.989,0xded8cf)
   k.box(stepX-.924,grade+.729,z+s*12.166,1.082,.041,5.857,0x40332a,'matte')
   for(let i=0;i<10;i++)agave(k,stepX-.946,grade+.754,z+s*(9.659+.562*i),.84,.598+Math.sin(i*2.997)*.167,519+i)
   k.block(stepX-.924,z+s*12.166,1.243,6.011,1.364)
 }
 // Rail above the centre bay. The openings on its left and right
 // match the walkable width of the two flights.
 for(let j=0;j<=36;j++){
   k.pole(stepX+.027,top+.538,z+stairInner*(j/18-1),j%6?.011:.026,1.056,iron,'metal',6)
 }
 for(const h of [.099,.491,1.056])k.box(stepX+.027,top+h,z,.046,.046,stairInner*2,iron,'steel')
 for(let i=0;i<6;i++)k.pole(stepX-.612,grade+.352,z+(i-2.5)*.983,.047,.734,iron,'metal',9)
 k.block(stepX-.612,z,.145,5.035,.741)
 paving(k,stepX-4.569,grade+.025,z,9.184,21.715,false,1.087)
 paving(k,stepX+1.52,grade+.027,z,3.661,6.781,false,1.087)
}
