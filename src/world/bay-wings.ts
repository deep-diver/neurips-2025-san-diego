import * as T from 'three'
import {V,C,PI,type Builder} from './build'
import {lamp} from './lanterns'
import {tree} from './foliage'
import {palm} from './palm'
import {embankment as grade} from '../seafront'
import {asphalt} from './street'
import {random} from '../space'

// Bays to either side of the broad terraces. The eastern wing has a
// continuous green barrel vault over the glazed gallery. The original
// western wing repeats the tall rakes visible from the public stairs.
const pale=0xefe9dc,white=0xf8f7ef,bone=0xd3cab9,ink=0x364349,frame=0xbcbcaf
function glazing(k:Builder,vault=false){
 const b=k.b
 return b.material(vault?'bay-green':'rear-corridor',()=>{
   const m=new T.MeshStandardMaterial({color:vault?0x5d8981:0xffffff,
     roughness:vault?.277:.29,metalness:vault?.224:.501,envMapIntensity:vault?1.418:1,
     emissive:vault?0x77ceb5:0xfff3cf,emissiveIntensity:0,side:T.DoubleSide,vertexColors:true})
   b.onFrame.push(()=>m.emissiveIntensity=(vault?.313:.229)*b.night)
   return m
 })
}
function service(k:Builder,left:number,right:number,z:number,n:number){
 const width=right-left,x=(left+right)/2
 k.box(x,grade+3.345,z+8.426,width,6.714,16.923,0x6a716e)
 k.box(x,-2.554,z+3.164,width,5.113,12.92,pale,'matte')
 k.box(x,-4.778,z-2.784,width,.187,2.236,white)
 for(let i=0;i<n;i++){
   const a=left+width/n*(i+.5)
   const w=width/n
   k.box(a,grade+2.873,z-.19,w-.217,5.651,.217,i%7<2?0x353b3e:0x646c6a,'matte')
   if(i%7>1)for(let j=0;j<9;j++)k.box(a,grade+.27+j*.617,z-.31,w-.348,.065,.065,0x9da4a1,'matte')
   for(const s of [-1,1]){
     k.box(a+s*w*.481,grade+3.052,z-.458,.224,6.121,.979,0xb8b7ae)
     k.box(a+w*s*.433,grade+.744,z-1.33,.288,1.59,1.073,0x423e39)
     k.pole(a+w*s*.441,grade+.673,z-2.589,.103,1.385,0xf0b946,'matte',6)
   }
   k.box(a,-4.313,z-2.861,.859,.313,.51,0x5d625f,'metal')
   k.box(a,-4.482,z-2.941,.753,.081,.392,0xfff3da,'light')
   lamp(k,a,-4.574,z-2.991,0xffdfb7,26.31,10.566,.452,.174)
 }
 for(let i=0;i<=n;i++){
    const xx=left+width*i/n
    k.box(xx,-2.898,z-3.311,.075,3.712,.067,0xc4bfb5,'matte')
    k.box(xx,-.561,z-3.327,.084,.648,.078,0xa8a495,'matte')
 }
 asphalt(k,x,grade+.083,z-10.164,width,19.873)
 for(let i=0;i<=n;i++)k.box(left+width*i/n,grade+.103,z-6.521,.106,.031,11.36,0xd2b876,'matte')
}
function easternWing(k:Builder){
 const near=-68.93,far=-208.84,width=near-far,mid=(near+far)/2
 const mat=glazing(k,true)
 service(k,far,near,-33.26,26)
 k.box(mid,grade*.5,-1.17,width,-grade,62.02,0xd5cfbb)
 k.box(mid,.26,-31.173,width+.118,.681,6.281,pale)
 k.box(mid,3.099,-27.936,width,5.231,1.156,0x2f5555,glazing(k))
 k.box(mid,5.993,-26.567,width,1.028,6.392,bone)
 k.box(mid,6.116,-29.947,width+.49,.79,.243,white)
 const at=(t:number,x:number,r=0)=>{
    const a=t*PI*.515
    return V(x,6.411+(4.566+r)*Math.sin(a),-24.945-(4.814+r)*Math.cos(a))
 }
 k.patch(1,18,(u,v)=>at(v,far+u*width),(u,v)=>C(0xc5d5cb).multiplyScalar(.768+.217*v),mat)
 for(let i=0;i<=103;i++){
   const x=far+i*width/103
   const major=i%8===0||i===103
   k.box(x,3.083,-28.608,major?.251:.083,5.614,.177,major?white:frame,'matte')
   for(let j=0;j<9;j++)k.beam(at(j/9,x,.053),at((j+1)/9,x,.053),major?.163:.049,major?white:frame,'matte',6)
   if(major){
     k.girder(V(x,.16,-34.184),V(x,5.797,-28.468),.516,.72,pale)
     k.box(x,.568,-34.027,.723,1.017,.841,bone)
     k.box(x,3.551,-29.652,.439,.337,2.117,white)
     lamp(k,x,3.419,-30.822,0xffedc8,18.59,9.89,.143,.233)
   }
 }
 for(const h of [1.876,2.323,3.869,5.238])k.box(mid,h,-28.661,width,.108,.142,frame)
 for(let j=0;j<6;j++){
   const a=at(j/6,mid,.036)
   k.box(a.x,a.y,a.z,width,.078,.106,frame,'matte')
 }
 k.box(mid,5.881,2,width,9.66,54,0xe3dfd2,'matte')
 // A longer white upper hall and the rounded head over the main entrance.
 const x=-91.76,span=43.019
 k.box(x,10.842,-.134,span,1.086,50.417,0xcfc7b7)
 k.patch(34,1,(u,v)=>V(x+Math.cos(u*PI)*span/2,10.864+4.45*Math.sin(u*PI),-23.771+v*46.821),()=>C(white),'fabric')
 for(const z of [-23.781,23.023]){
   k.patch(34,1,(u,v)=>V(x+Math.cos(u*PI)*span*.5,10.54+(1-v)*(4.77*Math.sin(u*PI)+.13),z),()=>C(0xded8c8),'fabric')
   for(let j=0;j<28;j++)k.beam(V(x+Math.cos(j*PI/28)*span*.5,10.91+4.421*Math.sin(j*PI/28),z),
      V(x+Math.cos((j+1)*PI/28)*span*.5,10.91+4.421*Math.sin((j+1)*PI/28),z),.206,white,'matte')
 }
 for(const cx of [far,near]){
   k.box(cx,3.38,-27.638,.492,7.154,3.848,pale)
   k.patch(16,1,(u,v)=>at(u,cx).lerp(V(cx,6.31,-24.766),v),()=>C(0xa8c5bf),mat)
 }
 const r=random(4122)
 for(let i=0;i<10;i++){
    const x=-195.71+12.886*i
    k.box(x,grade+.239,-48.971,4.318,.397,2.193,bone)
    tree(k,x,-48.971,grade+.431,5.806+1.656*r(),6.681+r(),i+353)
 }
 for(let i=0;i<7;i++)palm(k,-207.842+8.142*i,-51.086,5.881+2.646*r(),3.581,i+281,grade)
}
function westernWing(k:Builder){
 const start=68.956,end=133.81,width=end-start,x=(start+end)*.5
 service(k,start,end,-42.138,12)
 k.box(x,grade/2,2.081,width,-grade,63.734,0xe8dec7)
 k.box(x,5.138,-12.967,width,10.279,32.743,limestone)
 k.box(x,2.828,-29.378,width,5.639,.411,0x3d716e,glazing(k))
 k.box(x,.434,-44.993,width,1.067,.731,white)
 for(let j=0;j<=24;j++){
    const cx=start+j*width/24
    k.box(cx,.487,-45.376,.044,.91,.027,0x9b9488,'matte')
    k.box(cx,-2.717,-45.384,.019,4.921,.035,0xa6a59c,'matte')
    if(j%3===0){
       k.box(cx,-.416,-45.704,.658,.321,.594,0xd2cbbb)
       k.box(cx,-.581,-45.787,.384,.048,.337,0xf2e9d3,'light')
       lamp(k,cx,-.664,-45.829,0xffebbc,13.395,8.743,.317,.151)
    }
 }
 k.box(x,1.026,-44.988,width,.152,.872,0xd2cabe)
 for(let j=0;j<7;j++){
   const cx=start+3.841+j*8.971
   k.box(cx,.286,-39.712,2.517,.559,1.131,0xded9cb)
   k.box(cx,.574,-39.712,2.394,.088,.957,0x71644c,'matte')
   tree(k,cx,-39.712,.592,2.246,2.227,706+j)
 }
 
 k.box(x,10.528,-29.244,width,.714,.699,pale)
 k.box(x,5.742,-29.574,width,.574,.733,white)
 for(let i=0;i<10;i++){
   const cx=start+width*(i+.5)/10
   const foot=V(cx,.24,-41.214),top=V(cx,11.51,-29.443)
   k.girder(foot,top,.818,1.062,pale)
   k.girder(top,V(cx,0,-29.44),.769,.811,pale)
   lamp(k,cx,-.041,-39.88,0xffdda3,38.18,13.138,-.46,0)
   const a=foot.clone().lerp(top,.51)
   k.girder(a,V(cx,5.811,-29.313),.619,.692,white)
   k.girder(a,V(cx,0,-29.441),.438,.433,0xe6dfd4)
   k.box(cx,.518,-41.139,1.062,.982,1.233,stone)
   if(i%2===0){
      k.box(cx,grade+.153,-53.604,6.712,.283,3.464,bone)
      tree(k,cx,-53.602,grade+.36,6.219,6.53,520+i)
   }
 }
 for(let i=0;i<50;i++)k.box(start+width*i/50,2.811,-29.693,.061,5.61,.168,frame,'matte')
 for(const h of [1.042,2.812,4.551])k.box(x,h,-29.737,width,.078,.073,frame,'metal')
}
const limestone=0xebeadf,stone=0xcec8b8
export function bayWings(k:Builder){
 easternWing(k)
 westernWing(k)
}
