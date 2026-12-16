import {lamp} from './lanterns'
import {bayfront,fifth} from '../marina-park-way'
import {eastLimit} from '../peninsula'
import {V,type Builder} from './build'
import {pontoon as d,ferryZ,crossings,frontEdge,parkside,quay,westPath,eastPath,driveNear,driveOuter,streetZ,esplanade} from '../seafront'
import {paving} from './street'
import {groundShade} from './foliage'

function bollard(k:Builder,x:number,z:number){
 k.pole(x,quay+.342,z,.071,.718,0x3e4345,'steel',12)
 k.pole(x,quay+.685,z,.074,.072,0xd8d3bc,'light',12)
 lamp(k,x,quay+.685,z,0xffdfb5,.795,2.31,.51,.078)
 k.ball(x,quay+.72,z,.072,.055,.072,0x494748,'steel',9)
}
export function paths(k:Builder){
 const block=(x1:number,z1:number,x2:number,z2:number)=>k.block((x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1,1.124)
 const gap=1.52
 let x0=-69
 for(const x of [...crossings,69+gap]){
   block(x0,driveOuter,x-gap,driveNear)
   x0=x+gap
 }
 for(const x of crossings){
   for(const s of [-1,1]){
     for(const z of [driveNear+.166,driveOuter-.25])bollard(k,x+s*1.63,z)
     k.box(x,quay-.038,s===1?driveNear-.06:driveOuter+.145,3.02,.102,.58,0xb7ae98,'matte')
   }
   for(let i=-5;i<=5;i++)k.box(x,quay+.012,streetZ+i*.762,3.05,.032,.298,0xe0dcca,'matte')
 }
 const half=1.572
 block(fifth.east,esplanade,-69,78)
 block(eastLimit,bayfront.inside,fifth.east,78)
 block(eastLimit,bayfront.walk,bayfront.garden,bayfront.inside)
 block(eastLimit,parkside,d.left,fifth.edge)
 block(d.left,parkside,d.right,d.far)
 block(d.left,d.near,d.right,fifth.edge)
 block(d.right,parkside,d.inner,ferryZ-d.half)
 block(d.right,ferryZ+d.half,d.inner,fifth.edge)
 block(fifth.east,fifth.curb,fifth.access,esplanade+.012)
 block(eastPath+half,parkside,westPath-half,esplanade+.354)
 block(westPath+half,parkside,69,esplanade)
 // Expansion joints alternate between sand and red paving at the curb.
 const z=(driveNear+frontEdge)/2
 paving(k,0,quay+.001,z,138,4.37,false,1.068)
 for(let j=-8;j<=9;j++){
    const x=j*7.61
    k.box(x,quay+.008,z,3.6,.014,4.28,0xbc8174,'matte')
    k.box(x+1.82,quay+.018,z,.025,.009,4.31,0x726662,'matte')
 }
 k.box(0,quay+.011,z+.44,142,.006,.027,0x998786,'matte')
 k.box(0,quay+.006,frontEdge+.01,142,.009,.128,0xc8baa7,'matte')
 for(const x of [eastPath,westPath]){
   for(const z of [esplanade-1.79,parkside+2.04]){
     for(const s of [-1,1])bollard(k,x+s*1.434,z)
     groundShade(k,x,quay+.012,z,4.65,.43)
   }
 }
}
