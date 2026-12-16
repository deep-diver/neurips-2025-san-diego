import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {N8AOPass} from 'n8ao'
import {type Building} from './world/build'
import {Temporal} from './temporal'
import {PortraitFocus} from './portrait-focus'
import {Glare} from './glare'
import {type Quality} from './world/lighting'

export class Lens{
 readonly camera=new T.PerspectiveCamera(64,1,.062,2130)
 readonly renderer:T.WebGLRenderer
 composer:EffectComposer
 simple=new RenderPass(new T.Scene(),this.camera)
 occlusion:N8AOPass
 fx:ShaderPass
 glare=new Glare()
 temporal=new Temporal()
 focus=new PortraitFocus()
 focusOnZoom=true
 stabilize=true
 constructor(canvas:HTMLCanvasElement,public quality:Quality){
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  const r=this.renderer
  r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.03
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
  this.camera.rotation.order='YXZ'
  this.composer=new EffectComposer(r)
  this.occlusion=new N8AOPass(new T.Scene(),this.camera,innerWidth,innerHeight)
  Object.assign(this.occlusion.configuration,{aoRadius:1.82,distanceFalloff:.85,intensity:2.34,halfRes:true,aoSamples:12,denoiseSamples:6,denoiseRadius:8,gammaCorrection:false,transparencyAware:false})
  this.occlusion.autoDetectTransparency=false
  this.composer.addPass(this.simple)
  this.composer.addPass(this.occlusion)
  this.composer.addPass(this.glare)
  this.composer.addPass(this.focus)
  this.composer.addPass(new OutputPass())
  this.composer.addPass(this.temporal)
  this.fx=new ShaderPass({...FXAAShader,fragmentShader:FXAAShader.fragmentShader.replace('gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );',`
   vec3 pixel=ApplyFXAA(tDiffuse,resolution.xy,vUv).rgb;
   float vignette=1.-.095*pow(clamp(length((vUv-.5)*1.43),0.,1.),2.4);
   float noise=fract(52.982*fract(.06711*gl_FragCoord.x+.005837*gl_FragCoord.y))-.5;
   vec3 c=(pixel-.4)*1.032+.4;
   c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.062);
   c+=vec3(-.007,.004,.023)*(1.-c)*(1.-c);
   gl_FragColor=vec4(c*vignette+noise*.009,1.);
  `)})
  this.composer.addPass(this.fx)
  this.resize()
 }
 resize(){
  const w=innerWidth,h=innerHeight
  const high=this.quality==='high',ultra=this.quality==='ultra'
  if(!ultra)this.focus.release()
  const limit=ultra?8_500_000:high?3_800_000:this.quality==='medium'?1_850_000:1_160_000
  const ratio=Math.min(ultra?Math.min(2.4,Math.max(1.65,1.18*devicePixelRatio)):Math.min(high?2:1.35,devicePixelRatio),Math.sqrt(limit/Math.max(1,w*h)))
  Object.assign(this.occlusion.configuration,{
   halfRes:!ultra||w*h*ratio*ratio>4_450_000,aoSamples:ultra?24:12,
   denoiseSamples:ultra?12:6,denoiseRadius:ultra?11:8
  })
  this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h,false)
  this.composer.setPixelRatio(ratio);this.composer.setSize(w,h)
  this.fx.uniforms.resolution.value.set(1/(ratio*w),1/(ratio*h))
  this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
 }
 draw(world:Building,zoom=false){
  const simple=this.quality==='low'
  for(const prepare of world.beforeDraw)prepare(this.renderer,this.camera,this.quality)
  for(const m of world.floorMeshes)m.visible=!simple&&Math.abs(this.camera.position.x)<32&&this.camera.position.z>-34&&this.camera.position.z<32
  const z=this.camera.position.z
  const exterior=world.floor==='upper'?Math.max(
    T.MathUtils.smoothstep(z,24,33),1-T.MathUtils.smoothstep(z,-41,-24)):T.MathUtils.smoothstep(z,15,29)
  const dark=world.night*exterior
  const halo=this.glare
  halo.enabled=this.quality==='high'||this.quality==='ultra'
  halo.threshold=1.36-.247*exterior-.835*dark
  halo.power=.019+.019*exterior+.092*dark
  // Use the same linear target in all four modes. Rendering directly
  // to sRGB for one preset causes every material to recompile when the
  // visitor switches back. Low omits the AO and glare passes entirely.
  this.simple.scene=this.occlusion.scene=world.scene
  this.simple.enabled=simple
  this.occlusion.enabled=!simple
  const depth=this.occlusion.beautyRenderTarget.depthTexture
  this.focus.update(this.camera,world.scene,depth??null,zoom&&this.quality==='ultra'&&this.focusOnZoom,world.explanation?.focus)
  const temporal=this.temporal
  temporal.enabled=this.stabilize&&this.quality==='ultra'&&!!depth
  if(temporal.enabled&&depth){
    temporal.begin(this.camera,world.scene,depth,world.dusk+world.night*2)
    this.fx.textureID='resolved'
    this.fx.uniforms.tDiffuse.value=temporal.result
    try{this.composer.render()}finally{temporal.end(this.camera)}
  }else{
    this.fx.textureID='tDiffuse'
    temporal.release()
    this.composer.render()
  }
 }
}
