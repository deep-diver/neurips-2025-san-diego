import * as T from 'three'
import {C,PI,V,type Building} from './build'
import {clamp,normalize,random,TAU} from '../space'
import {seaLevel} from '../seafront'

function plumage(){
 const positions:number[]=[],colors:number[]=[],index:number[]=[],skin:number[]=[]
 const white=0xecece6,back=0x555e6c,primary=0x20232b
 const surface=(n:number,m:number,point:(u:number,v:number)=>T.Vector3,paint:(u:number,v:number)=>number,wing=false)=>{
   const base=positions.length/3
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const p=point(i/n,j/m)
    positions.push(p.x,p.y,p.z)
    C(paint(i/n,j/m)).toArray(colors,colors.length)
    skin.push(wing?Math.sign(p.z):0)
    if(i&&j){
     const a=base+j*(n+1)+i
     index.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
    }
   }
 }
 function body(x:number,y:number,z:number,w:number,h:number,d:number,col:number,top?:number){
   surface(14,9,(u,v)=>{
     const l=Math.sin(v*PI)
     return V(x+w*l*Math.cos(u*TAU),y+h*Math.cos(v*PI),z+d*l*Math.sin(u*TAU))
   },(_,v)=>v<.39&&top?top:col)
 }
 body(-.027,0,0,.198,.082,.078,white,back)
 body(.099,.018,0,.096,.068,.064,white)
 body(.175,.038,0,.078,.062,.052,white)
 body(.255,.037,0,.051,.013,.016,0xe5a027)
 body(.29,.029,0,.009,.01,.012,0xce4824)
 for(const side of [-1,1]){
   body(.186,.058,side*.049,.0068,.006,.0048,0x191718)
   // Curved airfoil with pale coverts on the underside and dark primaries.
   // The hand sweeps back towards the tip where the feathers separate.
   const wing=(u:number,v:number,lower:boolean)=>{
     const edge=Math.max(0,(v-.43)/.57)
     const chord=.189*(1+.115*Math.sin(PI*v))*(1-Math.pow(v,5.3)*.967)
     const spread=.046+.662*v
     const lead=.096+.053*Math.sin(v*PI*1.39)-.126*edge*edge
     const camber=.0162*Math.sin(u*PI)*(1-v*.82)
     const furrow=.006*Math.sin(137*v)*u**5
     const high=.039+.137*Math.sin(PI*v*.94)
     return V(lead-chord*u+furrow,high+camber*(lower?-.34:1.3)-.019*u,side*spread)
   }
   for(const lower of [true,false]){
    surface(6,39,(u,v)=>wing(u,v,lower),(u,v)=>{
      if(v>.868-u*.195)return v>.968&&u>.17?white:primary
      if(u>.9)return white
      return lower?0xcaced1:u*3>1+v?0x77818f:back
    },true)
   }
   for(let i=0;i<6;i++){
     const v=.68+.05*i
     surface(2,4,(a,b)=>{
       const p=wing(.613+.37*a,v+.052*a,false)
       p.z+=side*b*(.041+.008*i)*(.91+.09*Math.sin(a*PI))
       p.x-=b*(.071-.004*i)-Math.sin(a*PI)*.008
       p.y-=b*.033
       return p
     },(_,b)=>b>.93&&i>2?white:primary,true)
   }
 }
 for(let j=0;j<12;j++){
   const a=(j-5.5)*.057
   surface(3,4,(u,v)=>V(-.139-.19*v*Math.cos(a)+.0034*Math.cos(u*TAU),-.007+.031*v+.004*Math.sin(u*PI),
    .281*v*Math.sin(a)+.029*(u-.5)),()=>white)
 }
 const model=new T.BufferGeometry()
 model.setIndex(index)
 model.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 model.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 model.setAttribute('feather',new T.Float32BufferAttribute(skin,1))
 model.computeVertexNormals()
 return model
}

// The two joints have separate timing. Flex the hand on the recovery
// stroke and hold the tips slightly above the wrist when soaring.
const wingsGLSL=`
  uniform float elapsedAir;
  attribute float feather;
  attribute vec3 beats;
  mat2 twist(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void fly(inout vec3 p,inout vec3 n){
    if(abs(feather)<.5)return;
    float h=elapsedAir*beats.y+beats.x;
    float flap=smoothstep(.389,.83,sin(.57*elapsedAir+beats.z)+.24*sin(elapsedAir*1.28+beats.z));
    float wrist=smoothstep(.247,.543,abs(p.z));
    float angle=(.061+.124*sin(h*.324))*(1.-flap)+.594*flap*sin(h);
    float tip=.069*sin(h*.533)+flap*(.421*sin(h-1.22)-.213);
    vec2 shoulder=vec2(.027,feather*.041);
    vec2 bend=vec2(.168,feather*.369);
    mat2 a=twist(-angle*feather);
    mat2 b=twist(-wrist*tip*feather);
    p.yz=shoulder+a*(b*(p.yz-bend)+bend-shoulder);
    p.x-=.038*wrist*flap*(1.+cos(h));
    n.yz=a*b*n.yz;
  }
`
function circuit(points:number[][]){
 const p=new T.CatmullRomCurve3(points.map(([x,h,z])=>V(x,seaLevel+h,z)),true)
 p.arcLengthDivisions=520
 p.updateArcLengths()
 return p
}
function orbit(x:number,z:number,w:number,d:number,h:number,dir:number){
 return circuit(Array.from({length:14},(_,j)=>{
    const a=j*TAU/14*dir
    return [x+w*Math.cos(a),h+1.84*Math.cos(a*3+.42),z+d*Math.sin(a)]
 }))
}
export function gulls(b:Building){
 const routes=[
   circuit([[-98,18,-89],[-69,13,-73],[-32,11,-75],[17,8,-72],[56,10,-73],[92,17,-78],[108,27,-109],[63,29,-146],[-26,25,-139],[-94,25,-130]]),
   orbit(73,-136,42,51,27.4,-1),
   orbit(175,-192,39,30,25.1,1),
   orbit(-68,-156,44,32,27.6,-1),
   circuit([[-146,9,-311],[-114,6,-297],[-74,7,-291],[-17,7.9,-293],[33,13,-296],[76,6,-304],[102,16,-326],[79,21,-351],[26,26,-360],[-78,24,-349],[-141,20,-337]]),
   orbit(-25,-365,66,21,26.9,1)
 ]
 const rand=random(3590577)
 const birds=[0,0,1,1,1,2,2,3,3,4,4,4,5,5,5].map((id,j)=>{
   const route=routes[id]
   return {route,period:route.getLength()/(7.73+2.57*rand()),start:j===0?.192:j===9?.177:rand(),size:.89+.18*rand()}
 })
 const g=plumage(),beats=new T.InstancedBufferAttribute(new Float32Array(birds.length*3),3)
 birds.forEach((_,i)=>beats.setXYZ(i,rand()*TAU,15.18+rand()*3.23,rand()*TAU))
 g.setAttribute('beats',beats)
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const elapsedAir={value:0}
 material.onBeforeCompile=s=>{
   s.uniforms.elapsedAir=elapsedAir
   s.vertexShader=wingsGLSL+s.vertexShader.replace('#include <beginnormal_vertex>',
    '#include <beginnormal_vertex>\nvec3 shape=position; fly(shape,objectNormal);')
     .replace('#include <begin_vertex>','vec3 transformed=shape;')
 }
 const flock=new T.InstancedMesh(g,material,birds.length)
 flock.frustumCulled=false;flock.name='Western gulls';flock.instanceMatrix.setUsage(T.DynamicDrawUsage)
 b.scene.add(flock)
 const pose=new T.Object3D(),delta=V(),before=V(),after=V()
 b.onFrame.push((time,cam)=>{
   flock.visible=cam.position.z< -18
   if(!flock.visible)return
   elapsedAir.value=time
   birds.forEach(({route,period,start,size},i)=>{
     const u=(start+time/period)%1,step=.261/period
     route.getPointAt(u,pose.position)
     route.getPointAt((u+1-step)%1,before)
     route.getPointAt((u+step)%1,after)
     before.subVectors(pose.position,before);after.sub(pose.position)
     delta.addVectors(after,before).normalize()
     const bend=normalize(Math.atan2(after.z,after.x)-Math.atan2(before.z,before.x))
     const bank=clamp(Math.atan(bend*route.getLength()/(period*9.81*.261)),-.729,.729)
     pose.rotation.set(bank,-Math.atan2(delta.z,delta.x),Math.asin(delta.y),'YZX')
     pose.position.y+=.032*Math.sin(time*2.67+i)
     pose.scale.setScalar(size)
     pose.updateMatrix();flock.setMatrixAt(i,pose.matrix)
   })
   flock.instanceMatrix.needsUpdate=true
 })
}
