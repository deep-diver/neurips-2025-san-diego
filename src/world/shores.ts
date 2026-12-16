import * as T from 'three'
import {acrossX,acrossZ} from '../channel'
import {seaLevel} from '../seafront'
import {random} from '../space'
import {C,PI,V,type Builder} from './build'
import {daylightUniforms} from './sky'
import {foliageMap} from './foliage'
import relief from '../../content/shores.json'

// Beyond the landing the high-rise group and the Victorian roof are
// visible against the Pacific. Keep their actual projected bearings as
// the observer moves between the hotel terrace, pier and ferry deck.
export function oceanfront(k:Builder){
 const vertices:number[]=[],normals:number[]=[],albedo:number[]=[],pane:number[]=[]
 const point=(x:number,z:number,h:number)=>V(acrossX(x),seaLevel+(h-1.27)*.617,acrossZ(z))
 const rnd=random(641227)
 const face=(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,hex:number,floors=0,span=1)=>{
    const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    const base=C(hex)
    const bays=floors<0?1:Math.max(1,Math.round(a.distanceTo(b)/span)),seed=rnd()*79
    for(const p of [a,b,c,a,c,d]){
       vertices.push(p.x,p.y,p.z)
       normals.push(n.x,n.y,n.z)
       albedo.push(base.r,base.g,base.b)
       pane.push(p===b||p===c?bays:0,p===c||p===d?floors:0,floors,seed)
    }
 }
 const wall=(x:number,z:number,yaw:number)=>{
    const co=Math.cos(yaw),si=Math.sin(yaw)
    return (a:number,b:number,h:number)=>point(x+co*a+si*b,z-si*a+co*b,h)
 }
 const block=(at:ReturnType<typeof wall>,w:number,d:number,low:number,high:number,col:number,floors=0,x=0,z=0)=>{
    const p=(i:number,t:number)=>at(x+((i%4===0||i%4===3)?-1:1)*w*.5,z+(i%4<2?-1:1)*d*.5,t)
    for(let i=0;i<4;i++)face(p(i,low),p(i+1,low),p(i+1,high),p(i,high),col,floors,floors>5?2.064:1.656)
    face(p(0,high),p(3,high),p(2,high),p(1,high),col)
 }
 for(const [x,z,w,d,yaw,roof,u,v,sx,sz,top] of relief.towers){
    const at=wall(x,z,yaw)
    block(at,w+8,d+8,1,7,0xb7aea2)
    block(at,w,d,6.9,roof,0x437b9b,15)
    // Recessed service bays interrupt the glass on the short sides.
    for(const s of [-1,1]){
        block(at,.342,3.34,6.906,roof,0x43566a,0,s*(w*.5+.018),0)
        for(const side of [-1,1])block(at,.61,.725,6.92,roof,0xd9d8d3,0,s*(w*.5+.072),side*1.742)
    }
    block(at,w+.6,d+.6,roof-.05,roof+1.04,0xd2d5ce)
    block(at,sx,sz,roof+.57,top,0xe3e0d2,0,u,v)
    block(at,sx*1.075,sz*1.075,top-.62,top,0x9b9690,0,u,v)
 }
 const red=0xa1361a
 for(const [x,z,w,d,yaw,eave,peak] of relief.hotel.ridge){
    const at=wall(x,z,yaw)
    block(at,w,d,2.87,eave,0xeadfc8,4)
    const a=w/2+.265,b=d/2+.62
    for(const s of [-1,1]){
       face(at(-a,b*s,eave),at(a,b*s,eave),at(a-3,0,peak),at(-a+3,0,peak),red)
       face(at(a*s,-b,eave),at(a*s,b,eave),at((a-3)*s,0,peak),at((a-3)*s,0,peak),0xbb4624)
    }
 }
 const cap=(at:ReturnType<typeof wall>,lo:number,hi:number,r:number,rt:number,col:number,count=14,lit=false)=>{
    const p=(i:number,t:boolean)=>at((t?rt:r)*Math.sin(2*PI*i/count),(t?rt:r)*Math.cos(2*PI*i/count),t?hi:lo)
    for(let i=0;i<count;i++)face(p(i,false),p(i+1,false),p(i+1,true),p(i,true),col,lit?1:0)
 }
 for(const [i,[x,z,r,wallTop,h]] of relief.hotel.caps.entries()){
    const at=wall(x,z,0),rise=h-wallTop
    cap(at,4,wallTop,r*.976,r*.976,0xf2e3c4,16,true)
    if(i<2){
       cap(at,wallTop-.48,h-rise*.37,r,r*.268,red,18)
       cap(at,h-rise*.37,h-rise*.2,r*.298,r*.298,0xf8e3bf,14,true)
       cap(at,h-rise*.2,h,r*.31,.21,red,16)
       cap(at,h-.6,h+3.42,.183,.112,0xe2dfd6,5)
    }else cap(at,wallTop-.4,h,r,.183,red,16)
 }
 skylineTrees(cap,wall,rnd,(p,u,v,y,w,h,tint)=>{
    face(p(u-w*.5,v,y-h*.5),p(u+w*.5,v,y-h*.5),p(u+w*.5,v,y+h*.5),p(u-w*.5,v,y+h*.5),tint,-1)
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('paint',new T.Float32BufferAttribute(albedo,3))
 g.setAttribute('pane',new T.Float32BufferAttribute(pane,4))
 const sky=daylightUniforms(k.b)
 const m=new T.ShaderMaterial({
   uniforms:{night:sky.night,sun:sky.sun,late:sky.late,horizon:sky.skyMap,turn:sky.turn,leaves:{value:foliageMap(0)}},
   side:T.DoubleSide,
   vertexShader:`
    attribute vec3 paint;
    attribute vec4 pane;
    varying vec3 surface,wp,normalWorld;
    varying vec4 bay;
    void main(){
      surface=paint;
      wp=position;
      normalWorld=normal;
      bay=pane;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      // Match the depth convention of the surrounding relief, leaving
      // the oblique reflection plane and screen-space size unchanged.
      float w=gl_Position.w;
      if(w>1560.){
         float q=(w-1560.)/(w+1790.);
         gl_Position.z=min(gl_Position.z,w*(.9999814+.0000178*q));
      }
    }`,
   fragmentShader:`
    uniform vec3 sun;
    uniform sampler2D horizon,leaves;
    uniform float night,late,turn;
    varying vec3 surface,wp,normalWorld;
    varying vec4 bay;
    float rand(vec2 p){
      vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
      a+=dot(a,a.yzx+19.19);
      return fract((a.x+a.y)*a.z);
    }
    void main(){
      vec3 delta=wp-cameraPosition;
      vec3 ray=normalize(delta),n=normalize(gl_FrontFacing?normalWorld:-normalWorld);
      float glow=max(dot(ray,sun),0.);
      float lit=max(dot(n,sun),0.);
      vec3 base=surface;
      vec3 lamps=vec3(0.),coast=vec3(0.);
      vec2 filterSize=fwidth(bay.xy);
      if(bay.z<0.){
         vec4 crown=texture2D(leaves,vec2(bay.x,-bay.y));
         if(crown.a<.34)discard;
         base*=crown.rgb/max(.41,crown.a);
         lit=.31+.275*sun.y+.138*bay.y;
      }
      if(bay.z>0.){
         vec2 window=fract(bay.xy);
         vec2 edge=min(window,1.-window);
         vec2 grid=smoothstep(-.46*filterSize,.46*filterSize+.006,edge-vec2(.046,.085));
         vec2 coverage=mix(grid,vec2(.908,.83),smoothstep(.27,.98,filterSize));
         float glass=coverage.x*coverage.y;
         vec2 cell=floor(bay.xy)+bay.w;
         vec2 room=vec2(floor(.25*bay.x),floor(bay.y))+bay.w;
         float u=rand(room)*.753+rand(cell)*.247,v=rand(room.yx+.31);
         float fade=1.-.71*smoothstep(.54,1.39,max(filterSize.x,filterSize.y));
         float light=.412+.116*bay.y/max(1.,bay.z)+fade*(u-.5)*.807;
         vec3 trim=bay.z>5.?vec3(.749,.732,.672):surface;
         vec3 panel=bay.z>5.?base*light:vec3(.146,.103,.062)*light;
         if(bay.z>5.){
            vec3 refl=reflect(ray,n);
            float skyU=atan(refl.x,-refl.z)*.15915494+turn;
            vec3 sky=(exp2(textureLod(horizon,vec2(skyU,.021),3.18).rgb*7.96875)-1.)/24.;
            vec3 color=mix(vec3(.53,.782,1.2),vec3(1.12,.652,.422),late);
            float fresnel=pow(1.-abs(dot(n,ray)),2.819);
            float grade=smoothstep(.06,.91,bay.y/bay.z);
            float shade=rand(vec2(bay.w,1.72))*.64+.503;
            float covered=smoothstep(.54,.64,v)*fade;
            float hit=dot(refl,sun);
            vec3 skySpec=sky*color*(.058+.33*fresnel)*(.18+.61*grade)*shade;
            skySpec+=color*.484*pow(max(0.,hit),173.);
            coast=skySpec*glass*(1.-covered*.811);
            panel=mix(panel,vec3(.384,.355,.307)*(.232+.644*u),covered);
            panel*=shade;
         }
         base=mix(trim,panel,glass);
         float hit=smoothstep(.688,.787,u);
         lamps=mix(vec3(.511,.676,.89),vec3(1.,.498,.18),v);
         lamps*=glass*night*(.027+1.027*hit)*(.593+.387*fade);
      }
      vec3 rgb=base*(vec3(.48,.538,.68)*(1.-.42*late)+lit*mix(vec3(1.4,1.29,1.11),vec3(1.58,.67,.264),late));
      rgb+=coast;
      vec3 haze=mix(vec3(.378,.503,.661),vec3(.843,.423,.256),late);
      float fog=1.-exp(-length(delta)*(.000185+.000071*late));
      rgb=mix(rgb,haze,fog);
      rgb+=mix(vec3(1.,.96,.84),vec3(1.,.432,.178),late)*(.064*pow(glow,8.)+.174*pow(glow,93.)+.606*pow(glow,478.));
      if(night>.0){
         float deep=smoothstep(.6,.996,night);
         vec3 sky=mix(vec3(.093,.081,.118),vec3(.013,.014,.026),deep);
         rgb=mix(base*vec3(.212,.236,.382)*(.544+.37*lit)*(1.-.9*deep),sky,fog);
         rgb+=lamps*(1.-fog);
      }
      gl_FragColor=vec4(rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 })
 const city=k.object(new T.Mesh(g,m))
 city.name='Coronado Shores and Victorian roof'
 city.frustumCulled=false
 city.renderOrder=976
}

type Place=(u:number,v:number,h:number)=>T.Vector3
type Canopy=(at:Place,lo:number,hi:number,r:number,rt:number,col:number,count:number)=>void
type Leaves=(at:Place,u:number,v:number,y:number,w:number,h:number,tint:number)=>void
function skylineTrees(part:Canopy,at:(x:number,z:number,a:number)=>Place,r:()=>number,leaves:Leaves){
 for(const [x,z,h,radius] of relief.groves as number[][]){
   const p=at(x,z,r()*PI)
   const color=[0x455937,0x3a4b39,0x3f572f,0x435133][Math.floor(r()*4)]
   if(h>=39){
     for(let j=0;j<9;j++){
        const b=1-j/9
        const level=h-32.403*b
        const width=(.073+b*.883)*radius*(.92+r()*.417)
        part(p,level-1.33*b,level+1.683*b,width*.45,width,color,9)
        part(p,level+1.683*b,level+3.7,width,width*.15,color,9)
     }
     part(p,2.51,h,.56,.158,0x685443,5)
     continue
   }
   const shoulder=h-radius*.836
   part(p,2.51,shoulder,.455,.264,0x685443,4)
   for(let j=0;j<4;j++){
      const angle=j*2.376
      const dx=j?Math.sin(angle)*radius*.668:0,dz=j?Math.cos(angle)*radius*.668:0
      const width=radius*(j?1.42+r()*.73:2.317)
      const height=width*(j?.625+.294*r():.91)
      const f=j?shoulder-(.141+r()*.494)*radius:shoulder
      const tint=[0x849a71,0x72906c,0x91a877,0x8d8b59][Math.floor(r()*4)]
      leaves(p,dx,dz,f,width,height,tint)
      leaves((a,b,y)=>p(b,-a,y),-dz,dx,f,width,height,tint)
   }
 }
}
