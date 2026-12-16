import * as T from 'three'
import frames from '../../content/observations.json'
import {PI,V,textureLoader,type Building} from './build'

import type {Reception} from '../reception'
export type {Reception}
export type StarTime=keyof typeof frames
export const frameAt=(dark:boolean,session:number,reception?:Reception):StarTime=>
 reception??((dark?'night':'dusk')+(3+Math.floor((session-1)*.5))) as StarTime

// The positive local x axis follows the centre's long north-west wall.
// Horizontal angles in the tables run clockwise from true north. At
// azimuth 220 degrees the view looks straight out across the marina.
const rad=PI/180
const latitude=32.706*rad
const heading=140*rad
export function horizontal(az:number,el:number){
 const a=heading+az*rad,h=el*rad
 return V(Math.cos(h)*Math.sin(a),Math.sin(h),-Math.cos(h)*Math.cos(a))
}
const polar=horizontal(0,32.706)
export function skyOrientation(sidereal:number){
 const meridian=horizontal(180,90-latitude/rad)
 const east=horizontal(90,0)
 return new T.Matrix3().set(
   meridian.x,east.x,polar.x,
   meridian.y,east.y,polar.y,
   meridian.z,east.z,polar.z
 ).multiply(new T.Matrix3().makeRotation(-sidereal))
}
const moonImages=new Map<number,T.Texture>()
function moonImage(frame:number){
 let tex=moonImages.get(frame)
 if(!tex){
   tex=textureLoader.load('./marina/moon/'+frame+'.jpg')
   tex.anisotropy=4
   moonImages.set(frame,tex)
 }
 return tex
}
export function lunarFrame(key:StarTime){
 const record=frames[key]
 const [az,el,,size]=record.moon
 const axis=horizontal(az,el),right=V(-axis.z,0,axis.x).normalize()
 const up=right.clone().cross(axis)
 const north=new T.Vector2(polar.dot(right),polar.dot(up)).normalize()
 return {record,axis,right,up,north,diameter:size*rad/3600}
}

export const lunarGLSL=`
 uniform vec3 lunarAxis,lunarRight,lunarUp;
 uniform vec2 lunarNorth;
 uniform float lunarDiameter;
 uniform sampler2D lunarImage;
 // Project the true angular size onto the local tangent plane. Rotate
 // celestial north into the observer's frame before reading the LRO map.
 vec3 moonlight(vec3 dir,float night){
    float front=dot(dir,lunarAxis);
    vec2 v=vec2(dot(dir,lunarRight),dot(dir,lunarUp));
    float r=length(v),limb=.5*lunarDiameter;
    vec2 t=vec2(dot(v,vec2(lunarNorth.y,-lunarNorth.x)),dot(v,lunarNorth));
    vec2 dp=t*(.96/lunarDiameter);
    vec2 dx=dFdx(dp),dy=dFdy(dp);
    if(front<.946||lunarAxis.y<0.)return vec3(0.);
    float low=1.-smoothstep(0.,.428,lunarAxis.y);
    vec3 tint=mix(vec3(.843,.928,1.),vec3(1.,.728,.51),low);
    float mist=smoothstep(.0,.999,night);
    vec3 light=tint*mist*(.041*exp(-r*15.)+.125*exp(-r*72.)+.44*exp(-abs(r-limb)*373.));
    if(r<limb*1.437){
       vec3 lunar=textureGrad(lunarImage,.5+dp,dx,dy).rgb;
       light+=lunar*lunar*tint*(4.172+2.527*mist);
    }
    return light;
 }`

let data:Promise<T.BufferGeometry>|undefined
async function preparePoints(){
  const res=await fetch('./marina/stars.json')
  if(!res.ok)throw Error('Missing catalogue')
  const {stars}=await res.json() as {stars:number[][]}
  const geometry=new T.BufferGeometry()
  const loc=[],photometry=[]
  for(const [x,y,z,mag,bv] of stars){
     loc.push(x,y,z)
     photometry.push(mag,bv)
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(loc,3))
  geometry.setAttribute('bv',new T.Float32BufferAttribute(photometry,2))
  return geometry
}

export function skyLights(b:Building){
 const skyToWorld=new T.Matrix3()
 const probe={
    night:{value:0},cloudTime:{value:0},lunarImage:{value:null as T.Texture|null},
    lunarAxis:{value:V(0,-1,0)},lunarUp:{value:V()},lunarRight:{value:V()},
    lunarNorth:{value:new T.Vector2()},lunarDiameter:{value:.0097}
 }
 const mat=new T.ShaderMaterial({
   depthTest:true,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   uniforms:{transformSky:{value:skyToWorld},night:probe.night,seconds:probe.cloudTime},
   vertexShader:`
    attribute vec2 bv;
    uniform mat3 transformSky;
    uniform float night,seconds;
    varying vec3 starlight;
    void main(){
      vec3 v=transformSky*position;
      float above=smoothstep(.089,.511,v.y);
      float scintillation=.951+.049*cos(seconds*1.99+v.z*1446.);
      float lum=exp2(-.911*bv.x)*(.072+.637*above)*scintillation;
      float brightness=smoothstep(.48,.979,night);
      starlight=mix(vec3(.648,.746,1.),vec3(1.,.757,.524),smoothstep(-.218,1.55,bv.y));
      starlight*=lum*brightness*smoothstep(.018,.19,v.y);
      vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*v,1.);
      gl_Position=p.xyww;
      gl_PointSize=3.94+min(3.,lum*2.947);
    }`,
   fragmentShader:`
    varying vec3 starlight;
    void main(){
      vec2 uv=gl_PointCoord-.5;
      float q=dot(uv,uv);
      gl_FragColor=vec4(starlight*(exp(-53.*q)+.127*exp(-13.*q)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 })
 const lights=new T.Points(new T.BufferGeometry(),mat)
 lights.name='San Diego night sky'
 lights.renderOrder=982;lights.visible=false;lights.frustumCulled=false
 b.scene.add(lights)
 b.onFrame.push(t=>{probe.cloudTime.value=t})
 let loaded=false
 const time=(e?:StarTime)=>{
    lights.visible=!!e
    if(!e||!(e in frames))return
    if(!loaded){
       loaded=true
       data??=preparePoints()
       data.then(g=>{lights.geometry=g}).catch(()=>{lights.visible=false})
    }
    const {record,axis,north,right,up,diameter}=lunarFrame(e)
    probe.lunarDiameter.value=diameter
    probe.lunarAxis.value.copy(axis)
    probe.lunarRight.value.copy(right)
    probe.lunarUp.value.copy(up)
    probe.lunarNorth.value.copy(north)
    probe.lunarImage.value=record.frame?moonImage(record.frame):null
    skyToWorld.copy(skyOrientation(record.clock))
    return record
 }
 return {probe,time}
}
