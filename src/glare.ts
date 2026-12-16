import * as T from 'three'
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

const vertexShader=`
  varying vec2 coord;
  void main(){
    coord=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`

const shader=(fragment:string,combine=false)=>{
 const mat=new T.ShaderMaterial({
   vertexShader,depthTest:false,depthWrite:false,toneMapped:false,
   transparent:combine,blending:combine?T.AdditiveBlending:T.NoBlending,
   uniforms:{image:{value:null},stepUV:{value:new T.Vector2()},gain:{value:1},threshold:{value:1}},
   fragmentShader:`
     varying vec2 coord;
     uniform sampler2D image;
     uniform vec2 stepUV;
     uniform float threshold,gain;
     vec3 tap(float x,float y){return texture2D(image,coord+stepUV*vec2(x,y)).rgb;}
     `+fragment})
 return mat
}

// Extract highlights in linear HDR before filmic tonemapping. Sample four
// disjoint bilinear footprints so that even subpixel lamps retain energy.
// The shoulder limits a single hot texel's contribution to the wide lobe.
const extract=`
   vec3 scatter(vec3 c){
     float y=max(c.r,max(c.g,c.b));
     float excess=max(.0,y-threshold*.541);
     float l=excess*excess/(excess+threshold*.78);
     return c*(l/(y+.004))/(1.+.069*l);
   }
   void main(){
      vec3 sum=scatter(tap(-1.,-1.))+scatter(tap(1.,-1.))
             +scatter(tap(-1., 1.))+scatter(tap(1., 1.));
      gl_FragColor=vec4(sum*.25,1.);
   }`

const decimate=`
   void main(){
      vec3 sum=tap(0.,0.)*4.+tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.);
      gl_FragColor=vec4(sum*.125,1.);
   }`

const combine=`
   void main(){
     vec3 edge=tap(-1.,0.)+tap(0.,1.)+tap(1.,0.)+tap(0.,-1.);
     vec3 centre=tap(-.5,-.5)+tap(.5,-.5)+tap(-.5,.5)+tap(.5,.5);
     gl_FragColor=vec4((edge+2.*centre)*(gain/12.),1.);
   }`

export class Glare extends Pass{
 private readonly levels=Array.from({length:5},()=>new T.WebGLRenderTarget(1,1,{
   depthBuffer:false,stencilBuffer:false,type:T.HalfFloatType,
   minFilter:T.LinearFilter,magFilter:T.LinearFilter
 }))
 private readonly first=shader(extract)
 private readonly shrink=shader(decimate)
 private readonly mix=shader(combine,true)
 private readonly quad=new FullScreenQuad()
 threshold=1
 power=.048
 constructor(){
   super()
   this.needsSwap=false
 }
 setSize(w:number,h:number){
   for(const [i,target] of this.levels.entries()){
     const scale=4*2**i
     target.setSize(Math.max(1,Math.round(w/scale)),Math.max(1,Math.round(h/scale)))
   }
 }
 render(renderer:T.WebGLRenderer,_out:T.WebGLRenderTarget,scene:T.WebGLRenderTarget){
    const old=renderer.autoClear
    renderer.autoClear=false
    const draw=(source:T.WebGLRenderTarget,dest:T.WebGLRenderTarget,shader:T.ShaderMaterial,gain=1)=>{
       shader.uniforms.image.value=source.texture
       shader.uniforms.stepUV.value.set(1/source.width,1/source.height)
       shader.uniforms.gain.value=gain
       this.quad.material=shader
       renderer.setRenderTarget(dest)
       this.quad.render(renderer)
    }
    try{
       this.first.uniforms.threshold.value=this.threshold
       draw(scene,this.levels[0],this.first)
       for(let i=1;i<this.levels.length;i++)draw(this.levels[i-1],this.levels[i],this.shrink)
       for(let i=this.levels.length-1;i>0;i--)draw(this.levels[i],this.levels[i-1],this.mix,.741)
       draw(this.levels[0],scene,this.mix,this.power)
    }finally{renderer.autoClear=old}
 }
 dispose(){
   for(const target of this.levels)target.dispose()
   this.first.dispose();this.shrink.dispose();this.mix.dispose();this.quad.dispose()
 }
}
