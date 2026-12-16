import {lamp} from './lanterns'
import * as T from 'three'
import {PI,V,WHITE,textureLoader,type Building,type Builder} from './build'
import {embankment,parkEdge,pierX,pierStem,pierEdge,pierInner,pierHalf} from '../seafront'
import {eastLimit} from '../peninsula'
import {walkway} from './people'
import {groundShade} from './foliage'

const floor=embankment+.091
const left=pierX-pierHalf,right=pierX+pierHalf
const west=pierX+pierStem,east=pierX-pierStem
const middle=(pierEdge+pierInner)/2
const rail=0x72837e,chrome=0xc5c8c1
export function shoreMaterial(k:Builder,name:'gravel'|'wood_floor_deck'){
 const wood=name==='wood_floor_deck'
 return k.b.material('pier-'+name,()=>{
   const tile=(kind:string)=>{
    const t=textureLoader.load('./materials/'+name+'-'+kind+'.webp')
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
    if(kind==='diff')t.colorSpace=T.SRGBColorSpace
    return t
   }
   const m=new T.MeshStandardMaterial({map:tile('diff'),normalMap:tile('nor_gl'),normalScale:new T.Vector2(.78,.78),roughness:wood?.73:.912})
   m.customProgramCacheKey=()=>name
   m.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float y0=dot(diffuseColor.rgb,vec3(.313,.558,.129));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(y0),.836);
      diffuseColor.rgb*=${wood?'vec3(1.09,1.08,1.139)':'vec3(2.02,2.16,2.28)'};
    `)
   }
   return m
 })
}
export function surfaceTile(k:Builder,name:'gravel'|'wood_floor_deck',x:number,y:number,z:number,width:number,d:number,angle=0,slope=0){
 const wood=name==='wood_floor_deck',mat=shoreMaterial(k,name)
 const g=new T.PlaneGeometry(width,d)
 const uv=g.getAttribute('uv')
 const scale=wood?2.132:1.95
 for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*width/scale,uv.getY(i)*d/scale)
 g.rotateX(-PI/2+slope);g.rotateY(angle);g.translate(x,y,z)
 k.addGeometry(g,WHITE,mat)
}

function trim(k:Builder,x:number,z:number,xb:number,zb:number){
 const n=Math.round(Math.hypot(xb-x,zb-z)/1.947)
 for(let i=0;i<=n;i++){
   const px=x+(xb-x)*i/n,pz=z+(zb-z)*i/n
   k.pole(px,floor+.501,pz,.041,1.119,rail,'steel',9)
   k.box(px,floor+.031,pz,.158,.059,.158,0x747a77,'steel')
   k.box(px,floor-.178,pz,.118,.35,.116,0xb8b1a3,'steel')
 }
 for(const h of [1.051,.806,.49,.21]){
    k.beam(V(x,floor+h,z),V(xb,floor+h,zb),h>1?.044:.027,h>1?0xb9b7a8:rail,'steel',10)
 }
}
function fixture(k:Builder,x:number,z:number,dir:number){
 const dx=Math.cos(dir),dz=Math.sin(dir)
 const bronze=0x3d3c38
 k.pole(x,floor+1.806,z,.069,3.627,bronze,'steel',10,.058)
 k.pole(x,floor+.148,z,.104,.296,bronze,'steel',10)
 k.beam(V(x,floor+3.532,z),V(x+dx*.58,floor+3.532,z+dz*.58),.047,bronze,'steel',8)
 k.box(x+dx*.496,floor+3.52,z+dz*.496,.461,.164,.294,bronze,'metal',-dir)
 k.box(x+dx*.496,floor+3.431,z+dz*.496,.378,.019,.244,0xefe7d7,'light',-dir)
 lamp(k,x+dx*.496,floor+3.391,z+dz*.496,0xffdfb7,17,8.28,.482,.168)
 k.block(x,z,.18,.18)
}
function bench(k:Builder,x:number,z:number){
 for(let j=0;j<5;j++){
    const pz=z+(j-2)*.113
    k.box(x,floor+.442,pz,1.976,.066,.1,[0x6b5241,0x926a48,0x896853,0x574036,0x7f6143][j])
    for(const s of [-1,1])k.pole(x+s*.79,floor+.475,pz,.012,.006,0x898981,'steel',6)
 }
 for(const s of [-1,1]){
   const px=x+s*.79
   k.box(px,floor+.389,z,.076,.059,.562,rail,'steel')
   k.box(px,floor+.03,z,.107,.06,.533,rail,'steel')
   k.box(px,floor+.207,z,.074,.37,.07,rail,'steel')
 }
 k.block(x,z,1.95,.56,.5)
 groundShade(k,x,floor+.006,z,3.122,1.5)
}
function bin(k:Builder,x:number,z:number,index:number){
 const col=index%2?0x29537c:0x4a5053
 k.pole(x,floor+.376,z,.277,.718,col,'matte',16,.308)
 for(const h of [.057,.718,.807])k.pole(x,floor+h,z,.31,.045,0x2a3035,'matte',16)
 for(let i=0;i<4;i++)k.box(x+Math.cos(i*PI/2)*.271,floor+.91,z+Math.sin(i*PI/2)*.271,.054,.189,.054,col,'matte')
 k.pole(x,floor+.811,z,.288,.035,0x121d22,'matte',16)
 k.pole(x,floor+1.052,z,.316,.156,col,'matte',16,.152)
 k.pole(x,floor+1.138,z,.165,.039,col,'matte',16)
 k.block(x,z,.64,.64,1.1)
 groundShade(k,x,floor+.011,z,1.39,1.07)
}
export function pier(k:Builder){
 const gap=parkEdge-pierInner
 const leg=(x:number,z:number,brace=0)=>{
   for(const [off,r,h,col] of [[1.352,.192,2.604,0x676252],[2.11,.205,.686,0x393934],[.608,.274,.3,0xbdb8ae]]){
     k.pole(x,floor-off,z,r,h,col,'matte',11)
   }
   k.pole(x,floor-.531,z,.282,.061,0x6e6b67,'steel',11)
   if(brace)for(const s of [-1,1])k.beam(V(x+s*1.16,floor-2.473,z),V(x,floor-.465,z),.119,0x565144,'matte',8)
 }
 const blocker=(a:number,b:number,c:number,d:number)=>k.block((a+c)/2,(b+d)/2,c-a,d-b,1.09)
 blocker(eastLimit,pierInner,east,parkEdge)
 blocker(west,pierInner,70,parkEdge-4)
 blocker(west,parkEdge-4,west+5.255,parkEdge)
 blocker(eastLimit,pierEdge,left,pierInner)
 blocker(right,pierEdge,70,pierInner)
 // The T is one continuous deck. Leave an opening through the inner
 // rail at the stem so a guided path can use the very same walk surface.
 k.box(pierX,floor-.118,middle,2*pierHalf,.228,pierInner-pierEdge,0x504236,'matte')
 surfaceTile(k,'wood_floor_deck',pierX,floor,middle,pierInner-pierEdge,2*pierHalf,PI/2)
 const mid=(parkEdge+pierInner)*.5
 k.box(pierX,floor-.123,mid,2*pierStem,.229,gap+.51,0x685443)
 surfaceTile(k,'wood_floor_deck',pierX,floor+.009,mid+.24,2*pierStem,gap+.48)
 for(let j=0;j<=4;j++){
    const x=east+.14+(2*pierStem-.28)*j/4
    k.box(x,floor-.338,mid,.19,.273,gap,0x4c4036,'matte')
 }
 for(let j=0;j<=4;j++){
    const z=pierInner-.26-j*(pierInner-pierEdge-.52)/4
    k.box(pierX,floor-.336,z,2*pierHalf,.291,.214,0x5d4d3f,'matte')
 }
 const ballast=0x605246
 for(let j=0;j<=3;j++){
    const pz=pierInner+(j+.21)*gap/4
    for(const s of [-1,1])leg(pierX+(pierStem-.451)*s,pz,j%3===0?1:0)
    k.box(pierX,floor-.356,pz,2*pierStem,.34,.396,ballast,'matte')
 }
 for(let j=0;j<=16;j++){
   const px=left+.34+j*(pierHalf*2-.68)/16
   k.box(px,floor-.349,middle,.401,.337,pierInner-pierEdge,ballast,'matte')
   for(const s of [-1,1])leg(px,middle+s*2.27,j%4===0?1:0)
 }
 trim(k,east,parkEdge,east,pierInner)
 trim(k,west,parkEdge,west,pierInner)
 trim(k,left,pierInner,east,pierInner)
 trim(k,west,pierInner,right,pierInner)
 trim(k,left,pierEdge,right,pierEdge)
 for(const x of [left,right])trim(k,x,pierEdge,x,pierInner)
 for(let j=-4;j<=4;j++){
   const px=pierX+10.839*j
   if(j!==0){
    fixture(k,px,pierInner-.238,-PI/2)
    bench(k,px+1.68,pierInner-.677)
   }
   if(Math.abs(j)%2===0&&j!==0)bin(k,px-.67,pierInner-.499,j)
 }
 for(const s of [-1,1]){
   for(let i=0;i<3;i++)fixture(k,pierX+(pierStem-.212)*s,parkEdge-2.5-i*8.913,s===1?PI:0)
   if(s===1)for(let j=0;j<2;j++)bin(k,west-.427,parkEdge-.724-.707*j,j)
   // Shoulder bolts and kick plate at the transition to the stone path.
   k.box(pierX,floor+.018,parkEdge+s*.127,4.494,.016,.063,chrome,'steel')
   for(let i=0;i<13;i++)k.pole(pierX+(i-6)*.347,floor+.029,parkEdge+s*.127,.014,.008,0x37372e,'steel',6)
 }
 groundShade(k,pierX,floor+.014,parkEdge,6.11,.85)
}

export function pierVisitors(b:Building){
 walkway(b,pierX,parkEdge-1.26,pierX,pierInner+1.06,3,.016,.585)
 walkway(b,left+1.052,middle-.136,right-1.052,middle-.136,7,.043,.614)
 for(const [i,off] of [-39.46,-38.43,-23.01,-11.583,13.07,28.49,29.52,41.609].entries()){
   b.actor(pierX+off,pierEdge+.693,PI+Math.sin(i*4.427)*.308,i===3?'idle':'stand',{skin:i===3?2:[15,9,6,2,27,10,7,25][i]})
 }
}
