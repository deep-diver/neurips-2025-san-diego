import {lamp} from './lanterns'
import {V,PI,C,type Builder} from './build'
import {embankment as ground} from '../seafront'
import {shellX,shellZ,grassRise} from '../peninsula'
import {groundShade} from './foliage'
import {glass} from './lighting'
import {paving} from './street'

// A raked, open shell with a rolled leading edge, three tensile bays,
// exposed radial trusses and the white line-array towers along the lawn.
export function rady(root:Builder){
 const k=root.b.section(),dx=shellX-55.6
 root.group.add(k.group);k.group.position.x=dx
 const z=shellZ,white=0xeae9e4,frame=0xcacac8,slate=0x32383d
 const theta=(u:number)=>(u-.5)*2*PI
 function surface(u:number,v:number,inset=0){
   const a=theta(u),c=Math.cos(a),s=Math.sin(a)
   const bow=1-.239*v-.027*(1-Math.cos(v*PI*6))-.06*inset
   return V(55.6+v*23.1-4.83*c*(1-v)-.75*Math.sin(a*2)*v,
     ground+1.27+(6+7.07*c+1.07*c*c)*bow+.37*inset,
     z+16.55*s*(1-.087*c)*bow)
 }
 k.patch(96,54,surface,(u,v)=>C(0xfaf6ea).multiplyScalar(.83+.1*Math.cos(v*PI*6)+.051*Math.cos(PI*74*u)),'fabric')
 // The opening has a deep edge reveal, lit underneath by soft reflected light.
 for(const s of [-1,1])for(const j of [0,1,2]){
    const u=.5+s*(.163+.099*j)
    const a=surface(u,.055,2)
    const color=[0x6eabff,0x735bff,0xa77eff][j]
    lamp(k,a.x+dx-.547,a.y-1.39,a.z,color,18.11,9.81,-.27,0)
    lamp(k,dx+57+j*7,ground+.993,z+s*(18.05-j*1.76),color,28,13.391,-.151,.069)
 }
 k.patch(96,4,(u,v)=>{
   const p=surface(u,0,v*1.15);p.x+=v*.115-.178*Math.sin(v*PI);return p
 },(u,v)=>C(white).multiplyScalar(.78+.21*Math.sin(v*PI)),'fabric')
 k.patch(96,6,(u,v)=>surface(u,v*.186,1.15),(_,v)=>C(0xf8f6f3).multiplyScalar(.52+.15*v),'fabric')
 k.patch(72,4,(u,v)=>{
   const p=surface(u,.984)
   p.x=77.8
   return p.lerp(V(77.8,ground+5.7,z),v)
 },(u,v)=>C(0xe8e5df).multiplyScalar(.73+.25*Math.sin(u*2*PI)),'fabric')
 for(const v of [0,.333,.667,1]){
   for(let i=0;i<64;i++)k.beam(surface(i/64,v),surface((i+1)/64,v),.139,white,'matte',9)
 }
 for(let i=0;i<38;i++){
   for(let j=0;j<3;j++)k.beam(surface(i/38,j/3,.03),surface(i/38,(j+1)/3,.03),.03,0xe5e4e3,'matte',5)
 }
 for(let j=0;j<4;j++){
   const v=.19+j*.217
   for(let i=0;i<40;i++){
     const u=.146+i*.708/40,end=u+.708/40
     const a=surface(u,v,1.12),b=surface(end,v,1.12),c=surface(u,v,2.22),d=surface(end,v,2.22)
     k.beam(a,b,.129,white,'matte')
     k.beam(c,d,.103,frame,'matte')
     k.beam(i%2?a:c,i%2?d:b,.055,frame,'matte',5)
     k.beam(c,a,.043,frame,'matte',5)
     if(i%4===0&&j<3){
       k.beam(c,surface(u,v+.217,2.23),.107,white,'matte',8)
       k.beam(a,surface(u,v+.217,2.23),.079,white,'matte',7)
     }
     if(i%2===0&&i>7&&i<33){
       const p=c.lerp(d,.49)
       k.box(p.x, p.y-.21,p.z,.48,.493,.42,0x21252d,'matte')
       k.ball(p.x-.221,p.y-.167,p.z,.059,.115,.115,j%2===0?0xb1bccd:0x50596d,'steel',8)
     }
   }
 }
 // Reflections on the rear glazing and exposed fly rig are visible
 // through the arched opening in the public, daytime configuration.
 const glazed=k.b.material('jacobs-backdrop',()=>glass(k.b,.437))
 for(let j=-6;j<=6;j++){
   const offset=j*1.41
   const h=3.747+4.694*Math.sqrt(1-(j/6.14)**2)
   const y=ground+1.71
   k.box(73.29,y+h*.5,z+offset,.167,h,1.439,j%2?0x61838e:0x566b75,'metal')
   k.panel(73.13,y+h*.5,z+offset,1.342,h,glazed,-PI*.5)
   k.box(73.022,y+h*.5,z+offset-.683,.188,h,.093,frame,'steel')
   for(const t of [.184,2.367,4.029,h-.186]){
      if(t>h)continue
      k.box(72.981,y+t,z+offset,.253,.126,1.424,white,'steel')
   }
   if(Math.abs(j)<5){
     k.box(73.045,y+4.97,z+offset,.044,1.495,1.26,0x343941,'metal')
     k.box(72.961,y+1.112,z+offset,.098,.073,1.094,frame,'metal')
   }
 }
 k.box(65.28,ground+1.037,z,25,1.082,20.65,0x45474a,'matte')
 k.box(65.28,ground+1.568,z,25.23,.224,20.73,0x5c5e61)
 k.box(52.666,ground+1.508,z,.073,.175,22.1,white)
 k.box(65.34,ground+.362,z,25.03,.566,22.36,0x24272c,'matte')
 for(let i=-5;i<=5;i++){
   k.box(52.639,ground+.818,z+i*1.921,.133,1.14,.148,0x363c43,'steel')
   k.box(54,ground+1.826,z+i*1.72,.425,.37,.76,0x171c24,'dark',0,0,-.236)
 }
 for(const s of [-1,1]){
   for(let j=0;j<7;j++)k.box(53.72,ground+.12+j*.222,z+s*(12.3-j*.265),2.23,.236,.276,0xc6c6c4)
   k.box(72.981,ground+2.814,z+s*7.4,.18,2.404,1.546,slate)
   const screenZ=z+s*17.65
   k.pole(49.27,ground+2.37,screenZ,.413,4.64,white,'matte',24,.88)
   k.box(49.28,ground+6.038,screenZ,.415,3.394,5.977,0x33393d)
   k.box(49.058,ground+6.038,screenZ,.053,3.282,5.829,0x101219,'dark')
   k.block(49.27,screenZ,1.05,1.05)
   for(let j=0;j<11;j++){
     const y=ground+10.74-j*.328,pz=z+s*7.661,tilt=(j/10)**2*-.334
     k.box(56.889,y,pz,.694,.315,1.206,0xe8e8e4,'paint',0,0,tilt)
     k.box(56.529,y+.041,pz,.008,.251,1.138,0x93999e,'metal',0,0,tilt)
     k.box(56.52,y+.041,pz,.028,.283,.035,white,'paint',0,0,tilt)
   }
 }
 for(let i=-4;i<=4;i++){
    const p=surface(.5+i*.031,.19,2.31)
    k.beam(p,V(p.x,ground+10.62,p.z),.039,0x77777b)
 }
 // Two low, ribbed wings wrap behind the stage. Machine rooms and
 // roll-up loading doors face the narrow public path round the headland.
 for(const s of [-1,1]){
    const pitch=(t:number,u:number)=>{
      const theta=1.816*t
      const x=55.788+(19.713+7.187*u)*Math.sin(theta)
      const dz=(16.943+5.233*u)*Math.cos(theta*.856)
      const y=ground+3.59+1.775*Math.sin(PI*u)+.716*Math.abs(Math.sin(PI*t*6))
      return V(x,y,z+s*dz)
    }
    const lower=(u:number,h:number)=>{
       const p=pitch(u,1);p.y=ground+h;return p
    }
    k.patch(78,17,pitch,(t,u)=>C(0xeeeae0).multiplyScalar(.759+.213*Math.abs(Math.sin(PI*t*6))+.122*Math.sin(PI*u)),'fabric')
    k.patch(78,1,(u,v)=>pitch(u,1).lerp(lower(u,.011),v),()=>C(0x999aa0),'fabric')
    k.patch(17,1,(u,v)=>{
       const p=pitch(0,u);p.y+=(ground-p.y)*v;return p
    },()=>C(0xdddcd7),'fabric')
    for(let j=0;j<=6;j++){
       for(let i=0;i<10;i++)k.beam(pitch(j/6,i/10),pitch(j/6,(i+1)/10),.073,white,'paint',8)
       k.beam(pitch(j/6,1),lower(j/6,0),.115,white,'steel',9)
       if(j===6)continue
       for(let t=0;t<6;t++){
         const u=(j+t/6)/6,b=u+1/36
         k.beam(pitch(u,1),pitch(b,1),.154,white,'steel',9)
         k.beam(lower(u,.268),lower(b,.268),.177,0x858580,'matte')
         if(j%2||j===4)for(let i=0;i<16;i++){
            const h=.494+i*.155
            const a=lower(u,h),c=lower(b,h)
            a.z+=s*.044;c.z+=s*.044
            k.beam(a,c,.048,0x5f696d,'matte',5)
         }
       }
       const p=lower((j+.5)/6,3.34)
       k.box(p.x,p.y,p.z,.611,.113,.463,0xfff4de,'light')
       lamp(k,p.x+dx,p.y-.135,p.z,0xffc982,11.7,6.251,.12,.152)
    }
    const curb=(n:number)=>lower(n/52,.164)
    for(let i=0;i<52;i++){
       const a=curb(i),b=curb(i+1)
       k.block((a.x+b.x)/2,(a.z+b.z)/2,Math.abs(a.x-b.x)+.326,Math.abs(a.z-b.z)+.326,4.33)
    }
 }
 // The platform, stage equipment and side wings are closed. Leave the
 // concourse and the lawn usable as on a public, non-performance day.
 k.block(64.74,z,24.35,26.78,12.11)
 for(const s of [-1,1])k.block(63.63,z+s*17.684,15.991,8.963,4.421)
 for(const s of [-1,1]){
   for(let t=0;t<3;t++)k.box(51.675+t*.384,ground+.246+t*.297,z+s*8.72,.414,.41,2.934,0x737375,'matte')
   k.block(51.882,z+s*8.72,1.358,2.93,.876)
 }
 for(const side of [-1,1])for(let i=0;i<4;i++){
   const px=3.71+i*13,pz=z+side*16.107
   const lift=grassRise(px+dx,pz)
   k.block(px,pz,1.161,1.14)
   k.pole(px,ground+lift+.169,pz,.71,.394,0xd0c9b9,'paint',17)
   if(lift>.027)groundShade(k,px,ground+lift+.205,pz,3.695,2.834)
   k.pole(px,ground+4.11,pz,.493,8.18,0xedeae0,'matte',16,.32)
   k.box(px-.276,ground+4.011,pz,.461,8.06,.724,white,'matte')
   lamp(k,px+dx-.728,ground+lift+.57,pz+side*.538,0xffdfa5,4.631,7.06,-.467,.047)
   for(let j=0;j<14;j++)k.pole(px,ground+4.55+j*.234,pz,.416-.005*j,.211,j%4?0xd5dce0:0xb7bfc4,'metal',12)
   k.box(px-.181,ground+7.75,pz-side*.976,.509,.18,2.256,frame,'steel')
   for(let j=0;j<6;j++){
     k.box(px-.148,ground+7.44-j*.243,pz-side*1.534,.522,.22,.811,0xc5cbce,'matte',side*.4,0,-.11*j)
   }
   for(let j=0;j<4;j++)k.box(px-.535,ground+6.5+j*.192,pz,.057,.134,.549,slate,'matte')
   groundShade(k,px,ground+.109,pz,3.9,3.4)
 }
 k.finish()
}
