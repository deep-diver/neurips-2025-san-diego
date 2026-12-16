import {lamp} from './lanterns'
import * as T from 'three'
import {PI,V,C,WHITE,textureLoader,type Building,type Builder} from './build'
import {cityHeight,stairX,halfWidth,topEdge,levelHeight,rails,going,rise,rest,flights,flightRun,steps,stairBase} from '../grand'
import {random} from '../space'
import {glass} from './lighting'
import {paving} from './street'

const inset=0x867f77,cream=0xd5d1c5,silver=0xe5e9eb
const sideRailing=halfWidth-.23
function stairStone(b:Building){
 return b.material('grand-stone',()=>{
   const load=(kind:string)=>{
    const t=textureLoader.load('./materials/concrete-'+kind+'.webp')
    if(kind==='diff')t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
    t.repeat.set(6.1,.13)
    return t
   }
   const m=new T.MeshStandardMaterial({map:load('diff'),normalMap:load('nor_gl'),normalScale:new T.Vector2(.14,.14),
     roughness:.83,vertexColors:true})
   m.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       float aggregate=dot(diffuseColor.rgb,vec3(.299,.587,.114));
       diffuseColor.rgb=vec3(.415,.445,.462)*(.85+.46*aggregate);
     `)
   }
   return m
 })
}
function planting(k:Builder,x:number,y:number,z:number,seed:number){
 const r=random(seed)
 k.pole(x,y+.217,z,.343,.416,0xd5d2ca,'paint',22,.4)
 k.pole(x,y+.439,z,.421,.059,0xedece7,'paint',22)
 k.pole(x,y+.473,z,.361,.017,0x483729,'matte',18)
 k.pole(x,y+.038,z,.357,.073,0x918c83,'steel',18)
 const h=.338+.573*r()
 k.pole(x,y+.45+h/2,z,.064,h,0x75513b,'matte',8,.046)
 const base=y+.45+h
 for(let i=0;i<23;i++){
   const a=i*2.399+.116*r(),l=.45+.147*r(),rise=.04+.625*i/23
   const dx=l*Math.sin(a),dz=l*Math.cos(a)
   const color=C([0x384733,0x435531,0x547354,0x6f803f,0x70734a][i%5])
   k.patch(2,4,(u,t)=>{
     const along=(1.06-rise)*t,w=(u-.5)*.216*(1-t*t)
     return V(x+dx*along+dz*w,base+.11*t+rise*t-.298*(1-rise)*t*t+.026*Math.sin(PI*u)*(1-t),z+dz*along-dx*w)
   },(u,t)=>color.clone().multiplyScalar(.66+.91*t+.23*u),'leaves',false)
 }
}
function handrail(k:Builder,x:number,start:number,low:number,last:boolean,side:boolean){
 const end=start+flightRun,high=low+rise*steps
 const a=V(x,high+.94,start),b=V(x,low+.94,end)
 const mid=(v:number)=>a.clone().lerp(b,v)
 // Inclined primary rail, smaller rail and return bends on each flight.
 k.beam(a,b,.032,silver,'steel',14)
 k.beam(mid(.02).add(V(0,0,.091)),mid(.98).add(V(0,0,.091)),.024,silver,'steel',10)
 for(const i of [0,5,10,15]){
   const delta=(i+.55)/steps,q=mid(delta)
   k.pole(x,q.y-.466,q.z,.029,.989,silver,'steel',10)
   k.pole(x,q.y-.925,q.z,.077,.034,0xb3b2aa,'steel',12)
   if(i%10===0&&!side){
     k.box(x,q.y-.695,q.z,.094,.162,.087,0xbcc2cd,'steel')
     k.box(x,q.y-.708,q.z,.1,.044,.094,0xfeebd3,'light')
     lamp(k,x,q.y-.709,q.z,0xffda9e,.712,1.703,.35,.066)
   }
 }
 for(const top of [false,true]){
   const pt=top?a:b
   const s=top?-1:1
   if(side){
     const tail=last&&!top||top&&start===topEdge?.22:rest/2+.015
     k.beam(pt,pt.clone().add(V(0,0,tail*s)),.03,silver,'steel')
     continue
   }
   const endpoint=pt.clone().add(V(0,0,s*.213))
   k.beam(pt,endpoint,.032,silver,'steel',12)
   const radius=.158
   let p=endpoint
   for(let i=1;i<=11;i++){
     const angle=i*PI/11
     const q=endpoint.clone().add(V(0,-radius*(1-Math.cos(angle)),s*radius*Math.sin(angle)))
     k.beam(p,q,.032,silver,'steel',10);p=q
   }
   const v=mid(top?.55/steps:1-.45/steps);v.y=p.y
   k.beam(p,v,.03,silver,'steel',12)
 }
}
export function grandStaircase(b:Building){
 const k=b.section(p=>Math.abs(p.x-stairX)<185&&(p.z>=17.706||(p as T.Vector3).y>6.1))
 const w=halfWidth*2
 const rng=random(26468)
 const stone=stairStone(b)
 k.box(stairX,levelHeight-.221,topEdge*.5,w,.44,topEdge,cream)
 paving(k,stairX,levelHeight,topEdge*.5,w,topEdge)
 for(let bay=0;bay<flights;bay++){
   const start=topEdge+bay*(flightRun+rest),end=start+flightRun,last=bay===flights-1
   const high=levelHeight-bay*steps*rise,low=high-steps*rise
   for(let i=0;i<steps;i++){
      const z=start+going*i,y=high-(i+.5)*rise
      const tint=C(0xf0eeec).multiplyScalar(.908+.11*rng())
      k.box(stairX,y-rise*.608,z+going*.5,w,rise*1.216,going+.004,tint,stone)
      k.box(stairX,y-.008,z+going-.018,w,.019,.047,0xb1b3af,'steel')
      k.box(stairX,y-.018,z+going-.104,w,.043,.021,inset,'matte')
      k.box(stairX,y-.022,z+going+.004,w,.013,.01,0x796f62,'matte')
      if(i%2===1)for(const dx of [-7.98,-4.79,-1.607,1.607,4.79,7.98]){
        k.box(stairX+dx,y-.087,z+going+.006,.075,.066,.012,0x857e75,'steel')
      }
   }
   k.girder(V(stairX,high-.26,start-.032),V(stairX,low-.26,end+.032),w,.269,0xafa89d)
   if(!last){
     k.box(stairX,low-.239,end+rest/2,w,.476,rest+.028,0xc1bdb1)
     paving(k,stairX,low,end+rest/2,w,rest,false,.894)
   }
   for(const dx of rails)handrail(k,stairX+dx,start,low,last,false)
   for(const side of [-1,1]){
     const x=stairX+side*halfWidth
     handrail(k,stairX+side*sideRailing,start,low,last,true)
     const a=V(x,high+.1,start),q=V(x,low+.1,end)
     k.girder(a,q,.328,.626,cream)
     if(!last)k.box(x,low+.07,end+rest/2,.33,.63,rest+.392,cream)
     const dx=side*.826
     for(let j=0;j<4;j++){
       const p=start+flightRun*(j+.5)/4,h=cityHeight(p)
       const blockH=Math.max(.493,h-(p<18?Math.min(h-.682,7.01):0))
       const volume=side===-1?1.396:1.083
       k.box(x+dx,h-blockH*.5,p,volume,blockH,flightRun/4+.007,cream)
       k.box(x+dx,h,p,volume+.063,.103,flightRun/4+.053,0xc7c3bb)
       planting(k,x+dx,h+.058,p,bay*36+j+(side===1?233:148))
     }
     if(!last){
       const h=low>7&&end<18?low-7:low
       k.box(x+dx,low-h/2,end+rest*.5,1.323,h,rest+.02,cream)
       planting(k,x+dx,low,end+rest*.5,bay*419+side)
     }
     if(side===1){
       const xp=x+1.49
       const p=V(xp,high+.9,start),r=V(xp,low+.9,end)
       k.girder(p,r,.115,2,0x5c7b84,glass(b,.446))
       k.girder(p.add(V(0,.837,0)),r.add(V(0,.837,0)),.13,.076,silver,'metal')
       k.pole(xp,high+.947,start,.064,2.1,silver,'metal',12)
       k.pole(xp,low+.947,end,.064,2.1,silver,'metal',12)
       if(!last){
         k.box(xp,low+.9,end+rest*.5,.085,1.63,rest,0x749cb1,glass(b,.42))
         k.box(xp,low+1.737,end+rest*.5,.125,.076,rest,silver,'metal')
       }
     }
   }
 }
 // Short plinths at the head. The overhang bridges the sidewalk below.
 for(const s of [-1,1]){
   const x=stairX+s*(halfWidth+.007)
   k.box(x,levelHeight+.39,topEdge/2,.296,1.22,topEdge,cream)
   for(const z of [2.61,8.51,14.75,21.02,27.54,33.11]){
      const h=cityHeight(z)
      k.pole(x,h+3.175,z,.069,6.35,0x777b84,'metal',12,.043)
      k.pole(x,h+5.737,z,.107,1.142,0x50a0ab,'steel',16)
      lamp(k,x,h+5.737,z,0x80c9fc,17.391,10.369,.289,.147)
      k.pole(x,h+6.367,z,.112,.153,silver,'metal',16)
   }
   k.shade(x,stairBase+.14,3.03,2.7,.327)
 }
 k.box(stairX,.037,stairBase-.092,w,.074,.213,0xb9b1a2)
 k.box(stairX,-.013,stairBase+.167,w,.04,.42,0xbaafa1)
 k.box(stairX,4.568,18.612,w,9.16,1.12,0xd2c9bb)
 k.finish()
}
