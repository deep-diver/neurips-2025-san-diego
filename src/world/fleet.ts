import * as T from 'three'
import {runningLights} from './lanterns'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {C,PI,V,type Building,type Builder} from './build'
import {surfaceGLSL} from './waves'
import {seaLevel as level,currentNoise,type Footprints} from './water'
import {random} from '../space'
import {shipping,shipPosition} from '../shipping'

const fleet:T.BufferGeometry[]=[]
let boats:T.MeshStandardMaterial
const clock={value:0}
export async function prepareFleet(){
 const model=await new GLTFLoader().loadAsync('./marina/fleet.glb')
 model.scene.traverse(o=>{
    if(o instanceof T.Mesh){
      const index=Number(o.name.slice('vessel'.length))
      fleet[index]=o.geometry
      o.geometry.name='boat'+index
      boats=o.material as T.MeshStandardMaterial
    }
 })
 if(fleet.filter(Boolean).length!==9)throw Error('Sailor geometry missing')
 boats.map!.anisotropy=6
 boats.onBeforeCompile=s=>{
  s.uniforms.tide=clock
  s.vertexShader='uniform float tide;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     float phase=instanceMatrix[3].x+instanceMatrix[3].z*.296;
     float wave=sin(tide*.697+phase);
     float roll=.0114*wave+.004*sin(tide*1.72+phase*1.367);
     transformed.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*transformed.yz;
     transformed.y+=.0021*sin(tide*.975+phase);
    #endif
  `)
 }
}

export function berthed(k:Builder,shade:Footprints|undefined,index:number,x:number,z:number,l:number,yaw:number,id:number,offshore=false){
 const r=random(267801+id*721)
 const bright=.856+r()*.186
 const c=C([0xfffbf8,0xf3f5ff,0xf5f9ff,0xfffefd,0xfff4e3,0xebf1f2][id%6]).multiplyScalar(bright)
 const m=new T.Matrix4().makeRotationY(yaw).scale(V(l*(1+r()*.015),l*(.937+.113*r()),l)).setPosition(x,level,z)
 k.piece('fleet-'+index,()=>fleet[index],m,c,boats)
 const span=[.244,.293,.293,.296,.484,.323][index]*l
 if(offshore)return
 shade?.cast(x,z,l*1.25,span*1.71,.915,yaw)
 const edge=.44*span
 const local=(a:number,b:number,p:number)=>V(x+Math.cos(yaw)*a*l+Math.sin(yaw)*p,level+b*l,z-Math.sin(yaw)*a*l+Math.cos(yaw)*p)
 const wire=0x767673
 if(index===2||index===3||index===4){
  const mast=index===2?.031:index===3?.063:.185
  const height=index===2?.96:index===3?.915:.904
  for(const s of [-1,1]){
    k.beam(local(-.063,.114,s*edge),local(mast,height*.89,0),.016,wire,'metal',4)
    k.beam(local(mast,.637*height,0),local(mast,.645*height,edge*s*.81),.03,0xd7dbd9,'metal',5)
  }
  k.beam(local(mast,height*.946,0),local(-.444,.083,0),.018,wire,'matte',5)
  if(index!==4&&id%4!==1){
    const p=local(-.155,index===2?.313:.339,0)
    const cover=[0x0d2c4e,0xd1d2c7,0x1a3c5f,0x233049,0x3d5564][id%5]
    k.box(p.x,p.y,p.z,l*.386,l*.022,l*.028,cover,'matte',yaw)
    k.beam(local(-.336,index===2?.313:.339,0),local(-.343,.105,0),.019,0x928774,'matte',5)
  }
 }
 if(index===2||index===3||index===0){
   for(const s of [-1,1]){
     const end=index?.086:.108
     for(let j=0;j<9;j++){
       const f=(j-5)*.079
       const a=(t:number)=>edge*s*(.94-.36*(t+.069)**2)
       k.beam(local(f,end,a(f)),local(f,end+.033,a(f)),.019,wire,'matte',4)
       k.beam(local(f,end+.033,a(f)),local(f+.079,end+.033,a(f+.079)),.017,0xf0efe8,'matte',4)
     }
     for(const n of [-.345,-.169]){
       const p=local(n,.044,s*edge*1.055)
       k.pole(p.x,p.y,p.z,l*.009,l*.049,id%4===0?0x143054:0xf9faf7,'matte',8)
     }
   }
 }
}

// Trail the pressure wave from the bow and a second, aerated track
// from the propellers. Noise is attached to the water in world metres.
// Even while a boat turns, broken patches of foam linger behind it.
export function wake(length:number,speed:number,own=false){
 const uniforms={seconds:clock,loa:{value:length},amount:{value:own?0:Math.min(1,.162*speed+.231)},
   bend:{value:0},fizz:{value:currentNoise()},dusk:{value:0},night:{value:0}}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,
   vertexShader:surfaceGLSL+`
   uniform float loa,bend;
   varying vec4 trail;
   void main(){
    float age=1.-uv.x;
    float aft=age*4.145-.345;
    float side=(2.*uv.y-1.)*(.247+1.465*age);
    float turn=bend*max(aft,0.);
    float bow=sin(turn*.5);
    float mag=abs(turn)>.0001?2.*bow/turn:1.;
    vec2 track=vec2(-aft*mag*cos(turn*.5),-aft*mag*bow);
    track+=side*vec2(-sin(turn),cos(turn));
    vec3 pos=(modelMatrix*vec4(loa*track.x,0.,loa*track.y,1.)).xyz;
    vec2 slope;
    vec3 d=gravityWaves(pos.xz,slope)*exposureToWind(pos.xz);
    d*=1.-smoothstep(17.,42.,length(cameraPosition.xz-pos.xz));
    pos.y=${level}+.026+d.z;
    pos.xz+=d.xy;
    trail=vec4(aft,side,pos.xz);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
   fragmentShader:`
   uniform float seconds,loa,amount,dusk,night;
   uniform sampler2D fizz;
   varying vec4 trail;
   float band(float dx,float sigma){
     return exp2(-2.42*dx*dx/(sigma*sigma));
   }
   void main(){
    float aft=trail.x,side=trail.y;
    vec2 world=trail.zw;
    vec4 m=texture2D(fizz,(world*1.437+seconds*vec2(.277,-.454))/256.);
    vec4 h=texture2D(fizz,(world*5.573+m.bg*2.2+seconds*vec2(-.573,.224))/256.);
    vec4 g=texture2D(fizz,(world*23.3+h.rb*2.7+seconds*vec2(.965,.571))/256.);
    float age=max(aft+.21,.0);
    float noise=(m.r-.5)*.113+(h.g-.5)*.07+(g.b-.5)*.034;
    float grain=.53*m.b+.582*h.r+.713*g.g;
    float d=abs(side+noise*(.46+.312*age));
    float edge=d-.088-.304*age;
    float wavePhase=23.*edge-1.922*age+noise*17.3;
    float curls=band(edge-.028*sin(wavePhase),.067+.025*age)
                +.44*band(edge+.058+.047*age,.042+.013*age);
    float rolling=smoothstep(-.32,-.047,aft)*exp(-.596*age);
    float rim=(.96*curls+.261*band(edge,.228))*rolling;
    float stern=max(0.,aft-.381);
    float spread=.067+stern*.116;
    float churn=(.68+.32*band(d-.045,.049))*band(d,.114+spread);
    float center=churn*smoothstep(.257,.496,aft)*exp(-.743*stern);
    float crossWave=.095*band(d,.2+.206*age)*smoothstep(.327,.86,aft)*
                   (.5+.5*cos(24.*aft-37.*d*d+noise*62.-seconds*1.476));
    float worn=1.-smoothstep(2.38,3.74,aft);
    float mass=amount*worn*(rim+center+crossWave);
    float foam=smoothstep(.535,1.53,grain+.167*mass+noise*2.793);
    float alpha=min(.893,mass*(.321+foam*.837));
    vec3 wash=mix(vec3(.107,.414,.442),vec3(.865,.938,.976),.271+foam*.729);
    wash*=mix(vec3(1.),vec3(.724,.593,.562),dusk);
    wash*=mix(vec3(1.),vec3(.124,.171,.214),night);
    gl_FragColor=vec4(wash,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 mat.forceSinglePass=true
 const shape=new T.PlaneGeometry(1,1,own?97:19,own?46:12)
 shape.boundingSphere=new T.Sphere(V(-1.67*length,0,0),2.95*length)
 return new T.Mesh(shape,mat)
}

// Leisure craft in the basin and the channel beyond the breakwater. Tracks
// have disjoint water corridors so that the boats do not meet on a crossing.
export function bayTraffic(b:Building){
 const group=new T.Group()
 b.scene.add(group)
 b.onFrame.push((t,cam)=>{clock.value=t;group.visible=cam.position.z< -19})
 let lastVoyage=false,epoch=0
 b.onFrame.push(t=>{
   if(lastVoyage&&!b.passage)epoch=t
   lastVoyage=!!b.passage
 })
 for(const o of [...shipping,{model:5,velocity:1.067,length:7.8,start:0,reverse:false,lane:-1}]){
    const i=o.model,l=o.length,v=o.velocity
    const hull=new T.Mesh(fleet[i],boats)
    hull.scale.setScalar(l);hull.castShadow=false
    const boat=new T.Group()
    const foam=wake(l,Math.abs(v))
    const mastLight=runningLights(b,[
       [-.391*l,.134*l,0,0xffe9c2,.099],
       [.18*l,.102*l,-.111*l,0xff5641,.07],[.18*l,.102*l,.111*l,0x39ff86,.07]
    ])
    boat.add(hull,foam,mastLight)
    group.add(boat)
    b.onFrame.push(t=>{
     const y=level
     foam.material.uniforms.dusk.value=b.dusk
     foam.material.uniforms.night.value=b.night
     hull.rotation.x=.025*Math.sin(t*.981+i);hull.position.y=.047*Math.sin(t*.91+i)
     hull.rotation.z=.009*Math.sin(t*.735+i)
     if(o.lane<0){
       const a=t*.043+.389
       boat.position.set(110+24*Math.sin(a),y,-232+14*Math.cos(a))
       boat.rotation.y=Math.atan2(14*Math.sin(a),24*Math.cos(a))
     }else{
       const p=shipPosition(o,b.passage?.time??t-epoch)
       boat.position.set(p.x,y,p.z)
       boat.rotation.y=p.yaw
     }
    })
 }
}
