import {PI,V,C,type Builder} from './build'
import {random} from '../space'
import {oceanfront} from './shores'
import {ranges} from './ranges'
import {acrossX as X,acrossZ as Z,island,beachFraction,resortWidth} from '../channel'
import {waterfront} from './ferry-landing'
import {lamp} from './lanterns'
import {frontWindow} from './after-hours'
import {tidelands} from './tidelands'
import {beachCove,eastShore,tidalWidth} from '../tidelands'
import {bridge} from './coronado-bridge'
import {tree} from './foliage'
import {palm} from './palm'
import {seaLevel as sea} from '../seafront'

// The long sight lines across San Diego Bay are compressed. At the scale of
// the far shore a one-metre detail is still several pixels from the park.
const ground=sea+1.73
const white=0xeee6d3

const roofColors=[0xa7543e,0xbb6b53,0xb85c46,0x967769,0x777570,0xae947b]
function roof(k:Builder,x:number,y:number,z:number,w:number,d:number,h:number,col:number,spire=false){
 const inset=spire?w/2:Math.min(w*.399,d*.432)
 for(const s of [-1,1]){
   k.patch(1,1,(u,v)=>V(x+(u-.5)*(w-inset*v*2),y+h*v,z+s*d*(1-v)/2),()=>C(col),'fabric',false)
   k.patch(1,1,(u,v)=>V(x+s*(w/2-inset*v),y+h*v,z+(u-.5)*d*(1-v)),()=>C(col).multiplyScalar(.838),'fabric',false)
 }
 k.box(x,y-.013,z,w,.109,d,0xdcc9b6,'matte')
}
function apartment(k:Builder,x:number,z:number,w:number,d:number,floors:number,j:number,rand:()=>number){
 const floor=1.74+.29*rand(),h=floors*floor
 const color=[0xddceb3,0xe8d0b6,0xe4e4de,0xf4e1cc,0xd9d3c5][j%5]
 k.box(x,ground+h*.5,z,w,h,d,color,'matte')
 roof(k,x,ground+h,z,w+.382,d+.301,Math.min(d*.247,2.22),roofColors[j%3])
 const count=Math.floor(w/2.17),spacing=w/count
 for(let f=0;f<floors;f++){
   const y=ground+floor*(f+.471)
   for(let i=0;i<count;i++){
     const px=x+(i+.5-count*.5)*spacing
     const col=[0x233545,0x434f53,0x3b5a65,0x74746a,0x2e4043][Math.floor(rand()*5)]
     k.box(px,y,z+d/2,spacing*(i%3===1?.606:.484),floor*.61,.157,col,frontWindow(k.b,j*23+i*7+f*11))
     if((i+j)%3!==0){
       k.box(px,y-.652,z+d/2+.232,spacing*.824,.127,.664,0xddcec1,'matte')
       k.box(px,y-.367,z+d/2+.511,spacing*.801,.267,.052,0x8d7768,'matte')
     }
     if(f===floors-1&&i%2===1){
       const py=ground+floor*floors
       k.box(px,py+.18,z+d*.339,1.35,.72,1.548,white,'matte')
       k.box(px,py+.242,z+d*.339+.789,.641,.571,.063,col,'matte')
       roof(k,px,py+.54,z+d*.339,1.644,1.822,.75,roofColors[j%3])
     }
   }
 }
}

// Low waterfront roofs, parks and canopy crests use conservative heights
// for each nine-metre stretch of the surveyed coast. Avoid replicating
// individual homes or treating recent rooftop equipment as a full floor.
function district(k:Builder){
 const r=random(641221)
 const count=island.length-1
 const station=(t:number)=>island[Math.round(t*count)]
 const beach=(x:number)=>eastShore(x)?beachCove(x):beachFraction(x)
 const grass=(x:number)=>island[0].x<x&&x<X(670)&&x>X(103)
 const crest=(a:typeof island[0])=>a.z-(grass(a.x)?resortWidth(a.x):eastShore(a.x)?tidalWidth(a.x):0)
 k.patch(count,1,(u,v)=>{
   const a=station(u)
   return V(a.x,ground-.093,crest(a)-(crest(a)+1590)*v)
 },u=>C(0x98936e).multiplyScalar(.851+.108*Math.sin(u*383.74)),'fabric',false)
 k.patch(count,11,(u,v)=>{
   const a=station(u),sand=beach(a.x),coast=grass(a.x)
   const near=coast?resortWidth(a.x):eastShore(a.x)?tidalWidth(a.x):4.15
   const z=crest(a)+near*(v*1.258-.019)+.316*Math.sin(5.92*u)*sand
   return V(a.x,ground-.068-2.221*v**1.139,z)
 },(u,v)=>{
   const x=station(u).x,sand=beach(x)
   const base=C(v<.324?0x868959:0x777369)
   const color=C(0xe3ccab).lerp(C(0xa38961),Math.max(0,Math.min(1,(v-.528)*3.781)))
   return base.lerp(color,sand).multiplyScalar(.868+.174*r()-.113*v)
 },'fabric',false)
 for(const [j,{x,z,heights,surveyX}] of island.entries()){
   if(eastShore(x))continue
   if(!grass(x)&&beach(x)<.25){
     if(surveyX> -650&&j%3===0){
        const q=ground+3.326+.096*Math.sin(j)
        k.pole(x,ground+1.664,z-1.731,.083,3.328,0x3d424a,'matte',5)
        k.pole(x,q,z-1.731,.149,.329,0xf1ecd1,'matte',6)
        lamp(k,x,q,z-1.731,j%9===0?0xffbd77:0xffeabd,12.511,9.41,.261,.254)
     }
     for(let i=0;i<2;i++)k.box(x-i*2.686,sea+.596,z+3.79,2.75,.862,1.72,0x736d60,'matte',r()*PI,r()*.32,r()*.5)
   }
   for(let band=0;band<3;band++){
     let mid=heights[band*2],peak=heights[band*2+1]
     if(peak<4.61)continue
     if(band<2&&grass(x)||band===2&&surveyX>213&&surveyX<582)continue
     if(surveyX< -736&&band===0)continue
     const pz=z-[11.37,39.515,88.13][band]-(5.72+6*band)*r()
     const dx=r()*2.447-1.17
     const h=Math.max(2.33,Math.min((peak-2.72)*.665,18.27))
     const color=[0xc9bca2,0xd5c1b0,0xd3cfb9,0xeae2d1,0xb2b5b0,0xe1d9c2][j%6]
     if(peak-mid>5.984||peak>21||mid<5.2){
       if(band<2||j%2===0)tree(k,x+dx,pz,ground-.17,h,4.302+h*.513,j*3+band+712)
       if(j%4===1&&band===0)palm(k,x,z-2.226,5.33+h*.54,2.773,j+510,ground)
     }
     if(mid<5.172||band===2&&j%2)continue
     const H=Math.max(2.304,Math.min(h,(mid-1.47)*.63))
     const d=band===0?9.463:12.37,w=band===0?6.169:7.56
     if(band===0&&j%3===1&&h>5.54){
        apartment(k,x+dx,pz,w+2.09,d,Math.min(4,Math.max(2,Math.round(H*.5))),j,r)
     }else{
        k.box(x+dx,ground+H*.5,pz,w,H,d,color,'matte')
        roof(k,x+dx,ground+H,pz,w+.412,d+.197,.79+.206*r(),roofColors[(j+band)%6])
        for(let i=0;i<3;i++)k.box(x+dx+(i-1)*1.996,ground+H*.66,pz+d/2,1.536,H*.366,.274,0x506270,frontWindow(k.b,j*19+i+band*2))
     }
     if(j%5===2&&band===0)tree(k,x+dx,z-4.552,ground,4.81+r()*2.11,5.994,j+578)
   }
 }
 // Low island tails either side of the area covered by the survey.
 for(const end of [island[0],island[count]]){
   const s=Math.sign(end.x)
   k.patch(15,2,(u,v)=>V(end.x+s*u*743,ground-3.931*v,end.z+u*238),()=>C(0x7c8063),'fabric',false)
   for(let j=0;j<38;j++){
     const p=j/38
     tree(k,end.x+s*p*743,end.z+p*238-5,ground-2.354,8.51+4.156*r(),22.63,j+338)
   }
 }
}

export function coronado(k:Builder){
 district(k)
 oceanfront(k)
 tidelands(k)
 waterfront(k)
 bridge(k)
 ranges(k)
 k.finish()
}
