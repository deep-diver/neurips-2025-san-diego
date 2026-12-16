import * as T from 'three'
import {districtProjection} from './shadow-tile'
import {V,type Builder} from './build'

// The walker's high resolution shadow camera only spans the terrace.
// A second, wider depth pass contains the static harbour. A new image
// is needed only when the sun or the selected resolution changes.
export const shadeGLSL=`
uniform mat4 fromSun,districtSun;
uniform float twoTiles;
uniform sampler2D marinaDepth;
uniform vec2 texel;
uniform float shadowOn;
float edgeMask(vec3 light) {
 vec3 edge=min(light,vec3(1.)-light);
 return smoothstep(.0,.039,min(edge.x,min(edge.y,edge.z)));
}
float shadowAt(vec3 light,float fade,float depthBias) {
 if(fade<=.002)return .0;
 // Evaluate depth on the local receiver plane at each texel centre.
 // A constant bias produces bands across the quay at grazing sun angles.
 vec3 dx=dFdx(light),dy=dFdy(light);
 float determinant=dx.x*dy.y-dx.y*dy.x;
 vec2 gradient=vec2(dx.z*dy.y-dx.y*dy.z,dx.x*dy.z-dx.z*dy.x);
 gradient=clamp(gradient/(abs(determinant)>.00000000001?determinant:.00000000001),-12.,12.);
 float distanceToSun=light.z-depthBias-.000095*(1.-shadowOn);
 // Quadratic B-spline PCF. Adjacent texels trade weights continuously as
 // a foot, rock or rail crosses a texel boundary in the wide depth map.
 vec2 location=light.xy/texel;
 vec2 cell=floor(location)+.5;
 float sum=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 o=vec2(float(i),float(j));
  vec2 uv=(cell+o)*texel;
  vec2 offset=abs(cell+o-location);
  vec2 tail=vec2(1.5)-offset;
  vec2 w=mix(vec2(.75)-offset*offset,.5*tail*tail,step(.5,offset));
  float adjust=clamp(dot(gradient,uv-light.xy),-.006,.006);
  sum+=w.x*w.y*step(texture2D(marinaDepth,uv).r,distanceToSun+adjust);
 }
 return sum*fade;
}
float harbourShadow(vec3 point) {
 if(shadowOn<.01)return 0.;
 vec3 light=(fromSun*vec4(point,1.)).xyz;
 float nearWeight=edgeMask(light);
 if(twoTiles<.5)return shadowAt(light,nearWeight,.000049);
 light.y*=.5;
 float value=shadowAt(light,nearWeight,.000049);
 if(nearWeight>.998)return value;
 vec3 district=(districtSun*vec4(point,1.)).xyz;
 float farWeight=edgeMask(district)*(1.-nearWeight);
 district.y=.5+.5*district.y;
 return value+shadowAt(district,farWeight,.000046);
}
`
export function harborLight(k:Builder,prepareShadow:()=>void,landing=false){
 const b=k.b,scene=b.scene
 const span=landing?166:242,depthSpan=landing?90:127
 const camera=new T.OrthographicCamera(-span,span,depthSpan,-depthSpan,5,655)
 camera.layers.set(landing?8:7)
 const fromSun=new T.Matrix4(),depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 depth.magFilter=depth.minFilter=T.NearestFilter
 const target=new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthTexture:depth,depthBuffer:true})
 const district=new T.OrthographicCamera(),wideClip=new T.Matrix4()
 district.layers.set(8)
 const u={districtSun:{value:wideClip},twoTiles:{value:Number(landing)},fromSun:{value:fromSun},marinaDepth:{value:null as T.DepthTexture|null},texel:{value:new T.Vector2(1,1)},shadowOn:{value:0}}
 const fit=new T.Matrix4().makeScale(.5,.5,.5).setPosition(.5,.5,.5)
 const last=V(),center=landing?V(15,-9.1,-734):V(8,-7.42,-179.4)
 const casters:{mesh:T.Mesh;solid:T.Material;depth:T.Material}[]=[]
 const mats=new Map<T.Material,T.Material>()
 const plain=new T.MeshDepthMaterial({colorWrite:false,side:T.DoubleSide})
 k.group.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   // Static structures cast into the large cached map. They still
   // receive the close moving shadows of walkers on the dock and paths.
   o.castShadow=false;o.receiveShadow=true
   const base=o.material
   if(!(base instanceof T.MeshLambertMaterial||base instanceof T.MeshStandardMaterial)||base.transparent)return
   let solid=mats.get(base)
   if(!solid){
     solid=base.clone()
     // A material clone has its own emission scalar. Keep time-varying
     // window and sign luminance in sync across the two passes.
     if(base.emissiveMap||base.emissive.r||base.emissive.g||base.emissive.b){
       const copy=solid as T.MeshStandardMaterial|T.MeshLambertMaterial
       b.onFrame.push(()=>{
         copy.emissiveIntensity=base.emissiveIntensity
         copy.emissive.copy(base.emissive)
       })
     }
     const old=base.onBeforeCompile
     const key='bay-shadow-'+base.customProgramCacheKey()
     solid.customProgramCacheKey=()=>key
     solid.onBeforeCompile=function(shader,renderer){
       old.call(this,shader,renderer)
       Object.assign(shader.uniforms,u)
       shader.vertexShader='varying vec3 shadowWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',`
         #include <project_vertex>
         vec4 wp=vec4(transformed,1.);
         #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;
         #endif
         shadowWorld=(modelMatrix*wp).xyz;
       `)
       shader.fragmentShader='varying vec3 shadowWorld;\n'+shadeGLSL+shader.fragmentShader.replace('#include <lights_fragment_end>',`
         #include <lights_fragment_end>
         float shadowFactor=harbourShadow(shadowWorld);
         reflectedLight.directDiffuse*=mix(vec3(1.),vec3(.052,.101,.191),shadowFactor);
         reflectedLight.directSpecular*=1.-.97*shadowFactor;
         reflectedLight.indirectDiffuse*=1.-.182*shadowFactor;
       `)
     }
     mats.set(base,solid)
   }
   o.material=solid
   o.layers.enable(landing?8:7)
   const cut=base.alphaTest>0?new T.MeshDepthMaterial({map:base.map,side:T.DoubleSide,alphaTest:base.alphaTest,colorWrite:false}):plain
   casters.push({mesh:o,solid,depth:cut})
 })
 b.beforeDraw.push((renderer,eye,quality)=>{
   if(quality==='low'||eye.position.z> -16||!k.group.visible){u.shadowOn.value=0;return}
   const width=landing?(quality==='ultra'?3072:quality==='high'?2048:1536):(quality==='ultra'?4096:quality==='high'?3072:1536)
   u.shadowOn.value=width/(landing?3072:4096)
   if(last.equals(b.sunVector)&&target.width===width)return
   const height=width>>1
   // The two maps share a depth attachment. The lower half resolves the
   // shops, railings and pier close to the ferry. The upper half covers
   // the entire coastline, also visible across the water from the terrace.
   target.setSize(width,landing?width:height)
   u.texel.value.set(1/width,1/target.height)
   if(landing)districtProjection(district,b.sunVector,wideClip)
   camera.position.copy(center).addScaledVector(b.sunVector,334)
   camera.lookAt(center);camera.updateMatrixWorld()
   fromSun.copy(fit).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
   const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate
   try{
     renderer.shadowMap.autoUpdate=false
     prepareShadow()
     for(const p of casters)p.mesh.material=p.depth
     // Clear once. A second auto-clear would erase the other viewport.
     const autoClear=renderer.autoClear
     try{
       renderer.autoClear=false
       target.viewport.set(0,0,width,height)
       renderer.setRenderTarget(target);renderer.clear()
       renderer.render(scene,camera)
       if(landing){
          target.viewport.set(0,height,width,height)
          renderer.setRenderTarget(target)
          renderer.render(scene,district)
       }
     }finally{renderer.autoClear=autoClear}
     u.marinaDepth.value=target.depthTexture
     last.copy(b.sunVector)
   }finally{
     renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=shadow
     for(const p of casters)p.mesh.material=p.solid
   }
 })
 return u
}
