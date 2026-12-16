import * as T from 'three'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { C, PI, V, textureLoader, type Building, type Builder } from './build'
import { clamp } from '../space'
import {makeDome, type Daylight} from './sky'
export type Quality='high'|'medium'|'low'|'ultra'
const maps:Record<string,T.Texture>={}
function tile(name:string,color=false){
 if(maps[name])return maps[name]
 const t=textureLoader.load('./materials/'+name+'.webp')
 if(color)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 return maps[name]=t
}
let env:Promise<T.DataTexture>|undefined
export function lights(b:Building){
 const upper=b.floor==='upper',scene=b.scene
 const setSky=makeDome(b)
 if(!env){
  env=new RGBELoader().loadAsync('./materials/lighting.hdr')
 }
 env.then(map=>{map.mapping=T.EquirectangularReflectionMapping;scene.environment=map}).catch(()=>{})
 scene.environmentRotation.y=-.39
 scene.environmentIntensity=upper?.32:.16
 scene.fog=new T.FogExp2(upper?0xd1e4f0:0x8e98b0,upper?.004:.0035)
 const ambient=new T.HemisphereLight(upper?0xfff9f2:0xfff8e8,upper?0xc4b6b0:0xc8c1bd,upper?1.6:1.62)
 scene.add(ambient)
 const bounce=new T.DirectionalLight(upper?0xd8eaff:0xfff5e0,upper?.64:.69)
 bounce.position.set(7,14,-4);scene.add(bounce)
 const wash=upper?null:new T.DirectionalLight(0xfff7ec,0)
 if(wash){wash.position.set(-6,15,7);scene.add(wash)}
 const sun=b.sun=new T.DirectionalLight(0xffe3b9,upper?3.6:2.45)
 sun.position.set(-54,39,-31);sun.castShadow=true
 sun.shadow.mapSize.set(3072,3072)
 sun.shadow.camera.near=1;sun.shadow.camera.far=162
 sun.shadow.bias=-.000075;sun.shadow.normalBias=.028;sun.shadow.radius=2.3
 scene.add(sun,sun.target)
 let prev=V(0,500,0),level='',previousSun=V(),lastOut=-1
 const adjust=(cam:T.Camera,quality:Quality,daylight:Daylight,session:number)=>{
  const daylightProfile=setSky(daylight,session)
  const city=T.MathUtils.smoothstep(cam.position.z,upper?25:9,upper?33:18)
  if(upper){
    const out=Math.max(city,1-T.MathUtils.smoothstep(cam.position.z,-36,-18))
    const dim=b.reception?1-out:0
    sun.color.set(daylightProfile.color)
    ambient.intensity=T.MathUtils.lerp(1.6-.1*b.dusk,daylightProfile.ambient,out)-.569*dim
    ambient.color.set(0xfff9f2).lerp(C(0xfff3da),dim).lerp(C(0xffcec6),out*b.dusk*.45).lerp(C(0x8eaff7),out*b.night)
    bounce.intensity=.64-.26*out*b.dusk-.269*b.night*out-.267*dim
    scene.environmentIntensity=.32-.137*dim-(.13*b.dusk+.119*b.night)*out
    ;(scene.fog as T.FogExp2).density=T.MathUtils.lerp(.00209,.000558+.000203*b.dusk+.000041*b.night,out)
  }
  const lobby=!upper&&cam.position.z> -1.2
   if(!upper&&wash){
     const hall=T.MathUtils.smoothstep(cam.position.x,-79,-66)*(1-T.MathUtils.smoothstep(cam.position.z,-7,2))
     const show=T.MathUtils.smoothstep(cam.position.x,78,82)*hall
     wash.intensity=hall*1.054+show*.419
     ambient.intensity=T.MathUtils.lerp(1.63+hall*.386-show*.113,daylightProfile.ambient,city)
     ambient.color.set(0xfff8e8).lerp(C(0xfff9f2).lerp(C(0xffcec6),b.dusk*.45).lerp(C(0x8eaff7),b.night),city)
     bounce.intensity=T.MathUtils.lerp(.69,.64-.26*b.dusk-.269*b.night,city)
     bounce.color.set(0xfff5e0).lerp(C(0xd8eaff),city)
     scene.environmentIntensity=T.MathUtils.lerp(.179+hall*.064+show*.055,.32-.13*b.dusk-.119*b.night,city)
     sun.color.set(0xffe3b9).lerp(C(daylightProfile.color),city)
     const fog=scene.fog as T.FogExp2
     fog.density=T.MathUtils.lerp(.0035-show*.0011,.001157+.00041*b.dusk,city)
     fog.color.set(0x8e98b0).lerp(C(0xa99686),show).lerp(C(daylightProfile.fog),city)
   }
  sun.intensity=upper?daylightProfile.energy:(lobby?T.MathUtils.lerp(2.7,daylightProfile.energy,city):0)
  sun.visible=upper||lobby
  const focus=V(b.passage?cam.position.x:clamp(cam.position.x,upper?-129:-132,upper?68:206),upper||city>0?cam.position.y+1.34:3,upper?cam.position.z:Math.max(cam.position.z,10))
  if(focus.distanceTo(prev)<3&&quality===level&&previousSun.equals(b.sunVector)&&Math.abs(lastOut-city)<.032&&city!==0&&city!==1)return
  if(focus.distanceTo(prev)<3&&quality===level&&previousSun.equals(b.sunVector)&&lastOut===city)return
  lastOut=city
  previousSun.copy(b.sunVector)
  const size=quality==='ultra'?4096:quality==='high'?3072:quality==='low'?768:2048
  b.ultra=quality==='ultra'
  b.printQuality=quality
  if(sun.shadow.mapSize.x!==size){
   sun.shadow.mapSize.setScalar(size)
   sun.shadow.map?.dispose();sun.shadow.map=null
  }
  const span=quality==='high'||b.ultra?34:28
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span})
  sun.shadow.camera.updateProjectionMatrix()
  sun.target.position.copy(focus)
  sun.position.copy(focus).add(upper?b.sunVector.clone().multiplyScalar(76):V(-42,37,50).normalize().lerp(b.sunVector,city).normalize().multiplyScalar(76))
  prev.copy(focus);level=quality
 }
 return {adjust}
}
// The floor combines diffuse and normal scans, a staggered tile grid, shadows,
// and a rough planar reflection. Only the Sails Pavilion needs a mirror camera.
export function concrete(b:Building,k:Builder,x:number,z:number,w:number,d:number,kind:'sails'|'terrace'|'exhibit'|'assembly',outline?:T.Shape){
 const mirror=kind==='sails'
 const geo=outline?new T.ShapeGeometry(outline):new T.PlaneGeometry(w,d)
 const mat=new T.MeshStandardMaterial({roughness:mirror?.43:.72,metalness:.045,color:kind==='exhibit'?0xd8cfc1:0xf1eff2,
   map:tile('concrete-diff',true),normalMap:tile('concrete-nor_gl'),roughnessMap:tile('concrete-rough'),normalScale:new T.Vector2(.085,.085)})
 const uv=geo.getAttribute('uv')
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/4.68,uv.getY(i)*d/4.68)
 let reflect:Reflector|undefined
 const uniform={value:mirror?1:0}
 const dinner={value:0}
 if(mirror){
  reflect=new Reflector(new T.PlaneGeometry(w,d),{textureWidth:448,textureHeight:256,multisample:0,clipBias:.001})
  reflect.camera.userData.roughFloor=true
  const rt=reflect.getRenderTarget()
  rt.texture.generateMipmaps=true;rt.texture.minFilter=T.LinearMipmapLinearFilter
  reflect.renderOrder=-100;reflect.rotation.x=-PI/2;reflect.position.set(x,.002,z)
  const m=reflect.material as T.ShaderMaterial
  m.colorWrite=false;m.depthWrite=false
  k.object(reflect)
  b.floorMeshes.push(reflect)
  const before=reflect.onBeforeRender
  b.onFrame.push(()=>{
    dinner.value=b.reception?1:0
    // The slab only samples low mips. Skip the first high-resolution
    // image and lower the sampling level by one to preserve the same blur.
    const width=b.ultra?960:448
    if(rt.width!==width){rt.setSize(width,b.ultra?540:256);last=-1}
  })
  const mirrorCamera=new T.PerspectiveCamera()
  let last=-1,px=1000,pz=1000,py=1000,qa=new T.Quaternion()
  reflect.onBeforeRender=function(...args){
    const cam=args[2],now=performance.now()
    // The stored matrix is a world-space projection, so a small pure
    // pan can reuse the previous image without swimming. The guard band
    // keeps taps near the border valid while the camera turns.
    if(now-last<(b.ultra?33:63)&&Math.abs(px-cam.position.x)<.012&&Math.abs(pz-cam.position.z)<.012&&Math.abs(py-cam.position.y)<.008&&qa.angleTo(cam.quaternion)<.025)return
    last=now;px=cam.position.x;pz=cam.position.z;py=cam.position.y;qa.copy(cam.quaternion)
    mirrorCamera.copy(cam as T.PerspectiveCamera,false)
    mirrorCamera.projectionMatrix.elements[0]*=.953
    mirrorCamera.projectionMatrix.elements[5]*=.953
    args[2]=mirrorCamera
    // The reflected eye points up from below the slab. Its rays cannot
    // see the quays or curbs. Keep the skyline and upper pavilion, and
    // restore all visibility before drawing the direct view.
    const hidden=b.belowMirror.filter(g=>g.visible)
    mesh.visible=false
    for(const root of hidden)root.visible=false
    try{before.apply(this,args)}finally{
       mesh.visible=true
       for(const root of hidden)root.visible=true
    }
  }
  b.onFrame.push((_,cam)=>{uniform.value=reflect!.visible&&Math.abs(cam.position.x)<33&&cam.position.z>-34?1:0})
 }
 mat.onBeforeCompile=shader=>{
  const m=reflect?.material as T.ShaderMaterial
  if(reflect){
   Object.assign(shader.uniforms,{reflectMap:m.uniforms.tDiffuse,projectionMirror:m.uniforms.textureMatrix,mirrorStrength:uniform,banquet:dinner})
   shader.vertexShader='uniform mat4 projectionMirror; varying vec4 floorUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n floorUV = projectionMirror * vec4(position,1.0);')
   shader.fragmentShader='uniform sampler2D reflectMap;uniform float mirrorStrength,banquet;varying vec4 floorUV;\n'+shader.fragmentShader
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 tileUV=vMapUv*1.8;
   vec2 edge=(0.5-abs(fract(tileUV)-0.5))/max(fwidth(tileUV),vec2(.00005));
   float grout=1.-smoothstep(.0,1.08,min(edge.x,edge.y));
   float tileID=fract(sin(dot(floor(tileUV),vec2(2.29,154.62)))*2736.5);
   vec3 concrete=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.30,.58,.12))),.78);
   diffuseColor.rgb=mix(concrete,vec3(.435,.438,.443),.56)*(.927+tileID*.092)*(1.-grout*.29);
   diffuseColor.rgb *= ${kind==='assembly'?'.572':kind==='exhibit'?'.952':kind==='terrace'?'1.25':'1.04'};
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=.27+roughnessFactor*.94;
  `)
  if(kind==='exhibit')shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
   #include <metalnessmap_fragment>
   vec2 positionXZ=vMapUv*4.68-vec2(79.,0.);
   vec2 cell=fract((positionXZ-vec2(0.,3.36))/vec2(4.,5.09)+.5)-.5;
   float spot=exp(-5.72*dot(cell,cell));
   diffuseColor.rgb *= vec3(.979,.958,.947)*(.913+.214*spot)*(1.+.28*grout);
  `)
  // Mirror the high-bay fixtures in the burnished slab. A ray to the floor
  // reprojects to the overhead grid, softened by the concrete's grain.
  if(kind==='exhibit')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 eye=cameraPosition.xz;
   vec2 ray=(vec2(positionXZ.x,-positionXZ.y)-eye)/max(.25,cameraPosition.y);
   vec2 target=vec2(positionXZ.x,-positionXZ.y)+ray*9.16;
   vec2 stepXZ=vec2(4.,5.09);
   vec2 loc=(target+vec2(0.,3.36))/stepXZ;
   vec2 delta=(fract(loc+.5)-.5)*stepXZ+2.074*(texture2D(normalMap,vNormalMapUv).rg-.5);
   float inside=smoothstep(-70.,-64.,target.y)*(1.-smoothstep(-2.,.5,target.y))*(1.-smoothstep(75.,79.,abs(target.x)));
   float high=.091*exp(-dot(delta,delta)*4.58)+.074*exp(-dot(delta,delta)*.346);
   outgoingLight+=vec3(.931,.902,.911)*high*inside*(.72+.11*tileID);
   #include <opaque_fragment>
  `)
  if(kind==='assembly')shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 floorPt=vec2(vMapUv.x*4.68-27.,-vMapUv.y*4.68);
   vec2 incident=(floorPt-cameraPosition.xz-vec2(106.,0.))/max(.3,cameraPosition.y);
   vec2 lamp=floorPt+incident*10.44;
   vec2 stepXZ=vec2(5.06,4.743);
   vec2 index=(lamp+vec2(0.,2.381))/stepXZ;
   vec2 d=(fract(index+.5)-.5)*stepXZ;
   vec2 wear=texture2D(normalMap,vNormalMapUv).rg-.5;
   d+=wear*2.21;
   float off=abs(mod(floor(index.x+.5)-5.*floor(index.y+.5)+3.,7.));
   float inRoom=smoothstep(-70.,-64.,lamp.y)*(1.-smoothstep(-2.,.5,lamp.y))*(1.-smoothstep(25.,28.,abs(lamp.x)));
   float lobe=.194*exp(-dot(d,d)*6.63)+.107*exp(-dot(d,d)*.415);
   outgoingLight+=vec3(.853,.772,.72)*lobe*inRoom*step(.5,off)*(.331+.679*min(1.,length(incident)*.75))*(1.-.77*grout);
   #include <opaque_fragment>
  `)
  if(reflect)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight*=mix(vec3(1.),vec3(1.24,1.201,.984),banquet);
   if(mirrorStrength>.0){
     vec2 screenUv=floorUV.xy/floorUV.w;
     vec2 relief=texture2D(normalMap,vNormalMapUv).rg-.5;
     float fresnel=1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.);
     float blur=.9+roughnessFactor*1.7;
     vec3 ref=textureLod(reflectMap,screenUv+relief*.017,blur).rgb;
     outgoingLight=mix(outgoingLight,clamp(ref,vec3(.0),vec3(2.7)),(.038+banquet*.031+(.225+.127*banquet)*pow(fresnel,2.8))*(1.-.7*grout));
   }
   #include <opaque_fragment>
  `)
 }
 mat.customProgramCacheKey=()=>kind
 const mesh=new T.Mesh(geo,mat)
 mesh.position.set(x,0,z);mesh.rotation.x=-PI/2;mesh.receiveShadow=true;k.object(mesh)
}
export function glass(b:Building,opacity=.13){
 return b.material('glass'+opacity,()=>new T.MeshPhysicalMaterial({color:0x91c8db,roughness:.125,metalness:.24,clearcoat:.62,opacity,transparent:true,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.9}))
}

// One draw for the spill visible around hundreds of overhead fixtures.
// The quads are depth-tested against beams, backs of signs and other lamps.
export function downlights(k:Builder,centers:T.Vector3[],intensity=1){
 const b=k.b
 const base=new T.PlaneGeometry(1,1)
 const geometry=new T.InstancedBufferGeometry()
 geometry.setAttribute('position',base.getAttribute('position'))
 geometry.setAttribute('uv',base.getAttribute('uv'))
 geometry.setIndex(base.index)
 geometry.setAttribute('center',new T.InstancedBufferAttribute(new Float32Array(centers.flatMap(c=>[c.x,c.y,c.z])),3))
 geometry.instanceCount=centers.length
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
   uniforms:{quality:{value:0},intensity:{value:intensity}},
   vertexShader:`
    attribute vec3 center;
    varying vec2 flare;
    varying float power;
    void main(){
     flare=uv*2.-1.;
     vec4 p=modelViewMatrix*vec4(center,1.);
     float d=max(1.,-p.z);
     float radius=1.67+.023*d;
     float level=.91+.08*sin(dot(center,vec3(5.7,.9,11.57)));
     power=level*mix(.82,.49,smoothstep(9.,51.,d));
     p.xy+=position.xy*radius;
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec2 flare;
    varying float power;
    uniform float quality,intensity;
    void main(){
     float d=length(flare);
     float glow=.8*exp(-d*d*50.)+.192*exp(-d*d*8.3);
     float star=.074*exp(-abs(flare.x+flare.y*.36)*32.-d*2.);
     star+=.05*exp(-abs(flare.y-flare.x*.36)*31.-d*2.);
     float halo=(glow+quality*star)*(1.-smoothstep(.66,1.,d));
     gl_FragColor=vec4(vec3(1.,.959,.845)*power*halo*intensity,1.);
     #include <colorspace_fragment>
    }`
 })
 const mesh=new T.Mesh(geometry,mat)
 mesh.frustumCulled=false;mesh.renderOrder=6
 k.object(mesh)
 b.onFrame.push(()=>{mat.uniforms.quality.value=b.ultra?1:.28})
}
