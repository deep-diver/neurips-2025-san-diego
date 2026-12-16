import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {PI,V,painter,type Builder} from './build'
import {daylightUniforms} from './sky'
import {crossingAt} from '../crossing'
import {waterGrid,shoals,strand,spectrum,surfaceGLSL,capillaryGLSL} from './waves'
import {random} from '../space'
import {type harborLight,shadeGLSL} from './harbor-light'

import {seaLevel} from '../seafront'
export {embankment,seaLevel} from '../seafront'
const range=512
let noise:T.DataTexture|undefined
export function currentNoise(){
 if(noise)return noise
 const size=256,rand=random(5545)
 const pixels=new Uint8Array(size*size*4)
 for(let i=0;i<pixels.length;i++)pixels[i]=rand()*256
 const field=new T.DataTexture(pixels,size,size,T.RGBAFormat)
 field.minFilter=T.LinearMipmapLinearFilter;field.magFilter=T.LinearFilter
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.generateMipmaps=true;field.needsUpdate=true
 return noise=field
}
export class Footprints {
 // Soft waterline occlusion for moorings and floating docks, baked once.
 private canvas=painter(2048,1024,c=>{c.setTransform(4,0,0,-4,1024,0)})
 private c=this.canvas.getContext('2d')!
 cast(x:number,z:number,w:number,d:number,alpha=.8,rot=0){
  const c=this.c
  c.save();c.translate(x,z);c.rotate(-rot);c.scale(w*.7,d*.71)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'#fff');g.addColorStop(.57,'#fffa');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(-1,-1,2,2);c.restore()
 }
 map(){
  const map=new T.CanvasTexture(this.canvas)
  map.anisotropy=4
  return map
 }
}
export function harbourWater(k:Builder,shadows:Footprints,sunlight:ReturnType<typeof harborLight>,islandLight:ReturnType<typeof harborLight>){
 const b=k.b
 const surface=k.object(new Reflector(waterGrid(),{
   textureWidth:864,textureHeight:512,clipBias:.00014,multisample:0
 }))
 surface.position.set(0,seaLevel,0)
 surface.frustumCulled=false
 surface.rotation.x=-PI/2;surface.renderOrder=92
 const material=surface.material as T.ShaderMaterial
 const target=surface.getRenderTarget()
 target.texture.generateMipmaps=true
 target.texture.minFilter=T.LinearMipmapLinearFilter
 Object.assign(material.uniforms,sunlight,{
   night:daylightUniforms(b).night,moon:daylightUniforms(b).lunarAxis,
   seconds:{value:0},sun:{value:b.sunVector},dusk:{value:0},waveMap:{value:currentNoise()},shore:{value:shadows.map()},
   strength:{value:0},spectrum:{value:spectrum()},shoals:{value:shoals()},inlet:{value:strand()},hull:{value:new T.Vector4()},thrust:{value:0}
 })
 material.vertexShader=surfaceGLSL+`
  uniform mat4 textureMatrix;
  varying vec4 projected;
  varying vec3 sea;
  varying vec2 mooring;
  void main(){
    vec2 p=cameraPosition.xz+vec2(position.x,-position.y);
    vec2 slope;
    vec3 d=gravityWaves(p,slope)*exposureToWind(p);
    d*=1.-smoothstep(17.,42.,length(position.xy));
    p.y=min(p.y,-48.);
    mooring=p;
    vec3 point=vec3(p.x+d.x,-p.y-d.y,d.z);
    projected=textureMatrix*vec4(point.xy,0.,1.);
    sea=(modelMatrix*vec4(point,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
  }`
 material.fragmentShader=shadeGLSL+surfaceGLSL+capillaryGLSL+`
  uniform float strength,thrust,night;
  uniform mat4 textureMatrix;
  uniform vec3 moon;
  uniform sampler2D tDiffuse, waveMap, shore, shoals, inlet;
  uniform vec4 hull;
  uniform vec3 sun;
  varying vec4 projected;
  varying vec3 sea;
  varying vec2 mooring;
  void main(){
   vec3 look=cameraPosition-sea;
   float dist=length(look);look/=dist;
   vec2 p=sea.xz;
   vec2 swell;
   vec3 offset=gravityWaves(mooring,swell);
   vec2 micro=roughSea(p,swell,dist);
   float wind=exposureToWind(p);
   float shelter=texture2D(shore,vec2(.5,1.)+p/vec2(${range}.,${range/2}.)).a;
   shelter*=1.-smoothstep(213.,252.,max(abs(p.x),-p.y));
   vec2 slope=wind*(swell+micro)*(1.-shelter*.37);
   vec3 n=normalize(vec3(slope.x,1.,slope.y));
   vec3 reflected=reflect(-look,n);
   float mu=max(.008,dot(n,look));
   float fresnel=.023+.977*pow(1.-mu,5.);
   vec2 uv=projected.xy/max(projected.w,.0001);
   // Project the change in reflection angle through the same oblique
   // camera as the harbour. It includes focal length, heel of the boat
   // and the smaller horizontal deflection near a grazing angle.
   vec3 change=reflected-vec3(-look.x,look.y,-look.z);
   vec4 delta=textureMatrix*vec4(change.x,-change.z,change.y,0.);
   vec4 axis=textureMatrix*vec4(0.,0.,1.,0.);
   vec2 acrossRay=delta.xy-uv*delta.w;
   float coeff=.653-.277*smoothstep(.09,.961,look.y);
   acrossRay*=coeff/max(.86,projected.w/dist+delta.w*coeff);
   vec2 path=axis.xy-uv*axis.w;
   vec2 spot=uv+acrossRay;
   vec2 center=clamp(spot,.002,.998);
   vec2 w=path*(.016-.008*smoothstep(.38,.671,look.y))*wind;
   float blur=.31+.824*smoothstep(37.,198.,dist)+.41*min(length(micro)*8.,1.);
   vec3 image;
   if(night<.01){
     image=textureLod(tDiffuse,center,blur+.278).rgb*.73;
     image+=textureLod(tDiffuse,center+w,blur+1.).rgb*.135;
     image+=textureLod(tDiffuse,center-w,blur+1.).rgb*.135;
   }else{
     // Unresolved capillary waves spread high-radiance points along
     // the path to the observer. Coarser mip levels integrate the tail.
     image=textureLod(tDiffuse,center,blur).rgb*.446;
     image+=textureLod(tDiffuse,center+w,blur+1.131).rgb*.171;
     image+=textureLod(tDiffuse,center-w,blur+1.131).rgb*.171;
     image+=textureLod(tDiffuse,center-w*3.17,blur+2.271).rgb*.106;
     image+=textureLod(tDiffuse,center+w*3.17,blur+2.271).rgb*.106;
   }
   // Outside the mirror's guard band use a smaller angular sample to
   // avoid clamping the reflection to the last row of the texture.
   if(spot!=center){
     vec3 tilt=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
     vec2 bend=vec2(tilt.x*.205,tilt.y*.224-tilt.z*.509)/(1.+dist*.00171);
     vec2 distorted=uv+clamp(bend,vec2(-.064,-.115),vec2(.064,.115));
     float glow=1.-smoothstep(.0,.05,distance(center,spot));
     image=mix(textureLod(tDiffuse,distorted,blur+1.).rgb,image,glow);
   }
   vec3 fallback=mix(vec3(.27,.448,.674),vec3(.622,.459,.402),dusk);
   float dark=smoothstep(.603,.986,night);
   fallback=mix(fallback,vec3(.009,.017,.047),night);
   vec3 env=mix(fallback,clamp(image,vec3(.0),vec3(4.4+3.46*dark)),strength);
   float shoreRead=texture2D(shoals,(p+vec2(192.,352.))/vec2(384.,256.)).r;
   float shoal=shoreRead*(1.-smoothstep(175.,191.,abs(p.x)));
   vec3 bank=texture2D(inlet,vec2(.5+p.x/512.,.5)).rgb;
   float gap=p.y+864.-320.*(bank.x+bank.y/255.);
   float across=(1.-smoothstep(164.,204.,abs(p.x)))*smoothstep(-5.,-.47,gap);
   float shallow=across*(1.-smoothstep(.6,48.,gap))*(.313+.687*bank.z);
   float swash=across*(1.-smoothstep(.091,2.135+1.233*bank.z,gap));
   float sparkle=clamp(.957+dot(slope,vec2(1.43,2.22))+.653*offset.z,.421,1.431);
   vec3 deep=mix(vec3(.009,.068,.081),vec3(.016,.031,.051),dusk);
   deep+=vec3(.014,.065,.037)*shoal;
   deep+=vec3(.053,.145,.072)*shallow*(1.-.764*dusk);
   deep+=vec3(.154,.109,.039)*swash*bank.z*(1.-.685*dusk);
   float haze=1.-smoothstep(71.,887.,dist);
   vec3 body=deep*sparkle*(1.-.713*night);
   // A shadow cuts direct solar glint and scattering below the surface.
   // Sky radiance still reflects from the water on the shaded side of
   // the Rady Shell. Keep the shadow on the swell even on the flat grid.
   float shadow=harbourShadow(sea+vec3(0.,wind*offset.z*smoothstep(17.,42.,dist),0.));
   body*=1.-.483*shadow;
   vec3 color=mix(body,env,clamp(.061+(.448+.214*haze)*fresnel,.048,.812));
   float spec=max(0.,dot(reflected,night>0.?moon:sun));
   float glint=pow(spec,114.)*.116+pow(spec,811.)*1.42+pow(spec,7689.)*12.4;
   vec3 light=mix(vec3(1.,.948,.781),vec3(1.,.456,.153),dusk);
   if(night>.0){
      light=vec3(.129,.163,.205)*night*smoothstep(-.01,.121,moon.y);
      // Retain the crests of distant ribbons of light through haze.
      color+=max(env-.144,vec3(0.))*(.106+.174*fresnel)*night;
   }
   color+=light*glint*min(1.,3.27*reflected.y+.39)*smoothstep(-.057,.056,reflected.y)*(1.-shadow);
   color*=1.-.69*shelter;
   vec2 local=p-hull.xy;
   local=vec2(dot(local,vec2(hull.z,-hull.w)),dot(local,hull.wz));
   float hullShadow=1.-smoothstep(.79,1.584,length(local/vec2(8.729,2.779)));
   color*=1.-.556*hullShadow;
   // Spray and pockets of foam held by the breakwater. Incoming swell
   // periodically wets the stone edge. The cove remains sheltered.
   if(shoal>.13||swash>.012||abs(local.x)<15.&&abs(local.y)<8.){
     float coarse=texture2D(waveMap,(p*6.57+seconds*vec2(.286,1.417))/256.).b;
     float fine=texture2D(waveMap,(p*37.22+seconds*vec2(.73,3.41))/256.).a;
     float advect=sin(p.x*3.22+p.y*2.396-3.16*seconds);
     float whitewash=smoothstep(.63,.983,shoal+2.11*offset.z+.082*advect)*(.331+.336*coarse);
     float bow=local.x-8.947;
     float ridge=abs(local.y)-.457-.51*max(.0,-bow);
     float splash=(1.-smoothstep(.16,.873,abs(ridge+advect*.17)))*smoothstep(-9.,-3.,bow)*(1.-smoothstep(-.21,.33,bow));
     float edge=(1.-smoothstep(.06,.656,abs(abs(local.y)-2.751)))*smoothstep(-9.,-6.,local.x)*(1.-smoothstep(3.,6.,local.x));
     float pulse=sin(2.646*seconds+gap*3.272+1.832*coarse+.857*sin(p.x*.559));
     float spindrift=swash*(.274+.441*smoothstep(-.148,.621,pulse))*(.596+.404*bank.z);
     float foam=whitewash+spindrift+thrust*(.896*splash+.453*edge);
     color=mix(color,mix(vec3(.72,.868,.875),vec3(.547,.475,.431),dusk)*(1.-.827*night),foam*smoothstep(.41,1.416,coarse+.7*fine));
   }
   vec3 aerial=mix(vec3(.331,.481,.638),vec3(.646,.397,.313),dusk);
   aerial=mix(aerial,vec3(.005,.011,.025),night);
   color=mix(color,aerial,smoothstep(333.,1375.,dist)*.823);
   gl_FragColor=vec4(color,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 let camera:T.PerspectiveCamera|undefined,now=0,last=-10,oldFov=0,oldSky=-1,oldAspect=0
 const prev=V(0,100,0),orientation=new T.Quaternion()
 b.onFrame.push((t,cam)=>{
   now=t;camera=cam
   material.uniforms.seconds.value=t
   material.uniforms.dusk.value=b.dusk
   const q=b.passage?.pose??crossingAt(0)
   material.uniforms.hull.value.set(q.x,q.z,Math.cos(q.yaw),Math.sin(q.yaw))
   material.uniforms.thrust.value=Math.min(1,q.speed/8.45)
 })
 // The camera sees one shoreline in close detail at a time. Switch to
 // the opposite depth map out in the channel, without a second PCF lookup.
 b.beforeDraw.push((_,eye)=>{
   Object.assign(material.uniforms,eye.position.z< -464?islandLight:sunlight)
 })
 const before=surface.onBeforeRender
 const overscan=new T.PerspectiveCamera()
 surface.onBeforeRender=function(...args){
   const [renderer,,cam]=args
   // Cull only if all four corners of the frustum face inland. The old
   // centre-ray cutoff caused a dark patch when looking along the rail.
   if(!camera||cam!==camera||cam.position.z> -29){material.uniforms.strength.value=0;return}
   let inland=false
   if(cam.position.z> -68){
     const m=cam.matrixWorld.elements,t=Math.tan(camera.fov*PI/360)/camera.zoom
     inland=-m[10]>t*(Math.abs(m[2])*camera.aspect+Math.abs(m[6]))+.031
   }
   if(inland){
    material.uniforms.strength.value=0
    return
   }
   const width=b.ultra?1808:992
   const resize=target.width!==width
   if(resize)target.setSize(width,b.ultra?1144:636)
   material.uniforms.strength.value=1
   const fov=camera.getEffectiveFOV(),sky=b.dusk+2*b.night
   // The reflection is projected in world coordinates. Turning on the
   // spot leaves it valid within the guard band while the wave normals
   // and the boat wake keep animating at the display frame rate.
   if(!resize&&now>=last&&now-last<(b.ultra?.038:.082)&&fov===oldFov&&sky===oldSky&&camera.aspect===oldAspect&&
      prev.distanceToSquared(cam.position)<.000212&&orientation.angleTo(cam.quaternion)<.0248)return
   oldFov=fov;oldSky=sky;oldAspect=camera.aspect
   prev.copy(cam.position);orientation.copy(cam.quaternion);last=now
   // The reflected camera sees only the harbour and sky. In particular it
   // never re-enters the Sails Pavilion floor's own mirror pass.
   overscan.copy(cam as T.PerspectiveCamera,false)
   overscan.projectionMatrix.elements[0]*=.853
   overscan.projectionMatrix.elements[5]*=.754
   // Leave a guard band around the mirror. A wave can reflect something
   // just outside the screen without smearing the edge of the viewport.
   args[2]=overscan
   const visible=b.root.visible,wasAutoClear=renderer.autoClear
   b.root.visible=false
   try{before.apply(this,args)}finally{b.root.visible=visible;renderer.autoClear=wasAutoClear}
 }
}
