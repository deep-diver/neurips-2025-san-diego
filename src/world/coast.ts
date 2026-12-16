import {partitionBlocks} from './blocks'
import {bay} from './bay'
import {PI, V, C, type Builder, type Building} from './build'
import {drawGardens} from './garden'
import {random, TAU} from '../space'
import {chatting} from './people'

import {palm} from './palm'
import {bayside} from './bayside'
import {steppedTerraces} from './terrace-steps'
function shrub(k:Builder,x:number,z:number,h:number,radius:number,seed:number,flowers:boolean){
 const r=random(seed)
 const stem=V(x,h,z)
 for(let i=0;i<175;i++){
  const t=r()*TAU,l=radius*(.38+.64*r()),x1=x+Math.cos(t)*l,z1=z+Math.sin(t)*l
  const y1=h+Math.sqrt(Math.max(0,radius*radius-l*l))*.72+r()*.122
  const dx=x1-x,dz=z1-z
  const tint=C([0x537137,0x7c9b3f,0x46743e,0x486a2e,0x86aa50][i%5]).multiplyScalar(.48+r()*.98)
  k.patch(2,2,(u,v)=>V(x1+(u-.5)*dz*.254+dx*(v-.5)*.38,y1+.119*v+.038*Math.sin(PI*u),z1-(u-.5)*dx*.254+dz*(v-.5)*.38),()=>tint,'leaves',false)
  if(flowers&&i%7===0)k.ball(x1,y1+.11,z1,.073,.065,.062,i%2?0xcb335e:0xed87a0,'leaves',6)
 }
 k.ball(x,h+.17,z,radius*.88,radius*.53,radius*.88,0x345221,'matte',12)
}
export function planter(k:Builder,x:number,z:number,seed:number,h=1.92,width=1.12,flowers=false){
 k.pole(x,.404,z,.374,.792,0xd8d3c4,'paint',28,.532)
 k.pole(x,.792,z,.554,.066,0xcfc9bd,'steel',28)
 k.pole(x,.826,z,.501,.025,0x38291e,'matte',28)
 k.pole(x,.057,z,.42,.097,0x63615d,'steel')
 k.block(x,z,.94,.94,1.15);k.shade(x,z,2.51,2.51,.64)
 if(h>0)palm(k,x,z,h,width,seed,.81)
 if(flowers||h===0)shrub(k,x,z,.95,.647,seed+716,flowers)
}
const aluminum=0xbcc4cb
export function cocktailTable(k:Builder,x:number,z:number,seed:number,shade=false){
 const r=random(seed)
 k.pole(x,.032,z,.343,.056,0x444953,'metal')
 k.pole(x,.537,z,.054,1.068,0x8f949b,'foil')
 k.pole(x,1.091,z,.582,.056,0xe3dfd3,'paint',36)
 k.pole(x,1.058,z,.56,.032,aluminum,'metal')
 k.shade(x,z,1.83,1.83,.53);k.block(x,z,1.08,1.08,1.13)
 for(let i=0;i<2;i++){
  const s=i?1:-1
  k.pole(x+.23*s,1.188,z+.113*s,.041,.144,i===1?0xc39770:0xe7e0d5,'paint',14,.056)
  k.pole(x+.23*s,1.265,z+.113*s,.058,.019,0x2c2b2a,'paint',14)
 }
 k.box(x-.124,1.133,z+.218,.19,.028,.26,0x444468,'paint',r()*.9)
 if(shade){
  k.pole(x,1.88,z,.039,1.66,aluminum,'steel')
  k.pole(x,2.63,z,1.84,.131,0x3059a8,'fabric',12)
  k.pole(x,2.921,z,1.89,.457,0x3469a6,'fabric',12,.22)
  k.pole(x,3.181,z,.063,.16,0xddd1c1,'paint')
  for(let i=0;i<12;i++)k.beam(V(x,2.33,z),V(x+Math.cos(i*TAU/12)*1.59,2.72,z+Math.sin(i*TAU/12)*1.59),.017,aluminum)
 }
}
export function terrace(b:Building){
 bay(b)
 const k=b.section(p=>p.z< -29.6||Math.abs(p.x)<37.1)
 steppedTerraces(k)
 bayside(k)
 k.finish()
 partitionBlocks(k.group,16)
 drawGardens(b)
}
export function lounges(b:Building){
 const k=b.section()
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
    const x=18.82*s,z=-19+i*12.8
    cocktailTable(k,x,z,i+9)
    chatting(b,x,z,i*1.722,3,1.125)
  }
  for(let i=0;i<5;i++)planter(k,s*25.38,-20+10*i,i+41,1.53,1.24)
  for(let i=0;i<3;i++){
   const x=s*(8.9+i*7.36)
   planter(k,x,-28.31,68+i,1.94,1.34)
   planter(k,x,28.7,76+i,2.14,1.25)
  }
  for(let j=0;j<2;j++){
   const x=s*13.28,z=-15.27+j*28
   const color=j===0?0x6a738b:0x817886
   k.rounded(x,.318,z,3.27,.505,.901,.086,color,'fabric')
   k.rounded(x,.686,z-.388,3.174,.68,.228,.088,color,'fabric',0,-.074)
   for(let i=-1;i<=1;i++)k.rounded(x+i*1.067,.563,z+.062,1.052,.157,.761,.05,0x918fa0,'fabric')
   for(let i of [-1,1])k.rounded(x+i*1.594,.555,z,.177,.525,.89,.06,color,'fabric')
   k.block(x,z,3.39,1,.97);k.shade(x,z,4.34,1.66,.7,0,'rect')
   k.rounded(x,.343,z+1.6,1.664,.129,.815,.056,0xb69a7c,'paint')
   for(let i of [-1,1])k.box(x+i*.719,.152,z+1.6,.057,.31,.75,0x424650,'metal')
   k.block(x,z+1.6,1.67,.813,.412);k.shade(x,z+1.6,2.7,1.36,.51,0,'rect')
   k.box(x,.429,z+1.6,.32,.038,.232,0x57467e,'paint',.32)
   planter(k,x+2.32*s,z,17+j,1.28,.93)
  }
  planter(k,9.12*s,6.03,65,1.45,1.09)
  planter(k,6.12*s,-2.75,25,1.55,1.23)
 }
 k.finish()
}
