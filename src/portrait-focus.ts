import * as T from 'three'
import {FullScreenQuad,Pass} from 'three/addons/postprocessing/Pass.js'

// Work entirely in inverse metres. A perspective depth sample is affine
// in this space, and a lens changes focus at a nearly constant rate here.
const vertexShader=`
 varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const optics=`
 varying vec2 coord;
 uniform highp sampler2D distanceMap;
 uniform sampler2D image,point,filtered;
 uniform vec2 depthRange,px;
 uniform vec3 aperture;
 uniform float damping,subject;
 float diopters(vec2 p){
    float d=texture2D(distanceMap,p).r;
    return min(3.333,depthRange.x+(1.-d)*depthRange.y);
 }
 // Signed radius in half-resolution pixels. A negative value is
 // between the visitor and the surface being viewed.
 float radius(float inverseDistance,float focus){
    float scale=aperture.x/max(.652,1.-aperture.y*focus);
    float circle=(focus-inverseDistance)*scale;
    return clamp(circle,-aperture.z,aperture.z);
 }
`
const meter=`
 float median(float a,float b,float c){
    return max(min(a,b),min(max(a,b),c));
 }
 float row(float y){
    vec2 center=vec2(.5,.5+y*.0121);
    vec2 dx=vec2(.0066,0.);
    return median(diopters(center-dx),diopters(center),diopters(center+dx));
 }
 // A speaker can sway a few centimetres to one side, putting the
 // reticle on the projection behind them. Only accept this wider area
 // when the centre has gone past 3.4 metres. Require a broad continuous
 // surface on one side to avoid grabbing a lanyard or a microphone.
 float shoulder(float side,float scale){
    vec2 center=vec2(.5+side*.092*scale,.5);
    vec2 dy=vec2(.0,.036);
    float core=median(diopters(center-dy),diopters(center),diopters(center+dy));
    vec2 inner=vec2(.5+side*.045*scale,.5);
    float near=median(diopters(inner-dy),diopters(inner),diopters(inner+dy));
    if(core<.697||abs(core-near)>.163*core)return .0;
    return .5*(core+near);
 }
 void main(){
    float mid=median(row(-1.),row(.0),row(1.));
    if(mid<.291){
       float scale=min(1.1,px.x/px.y);
       mid=max(mid,max(shoulder(-1.,scale),shoulder(1.,scale)));
    }
    if(subject>.0)mid=subject;
    float previous=texture2D(point,vec2(.5)).x;
    // Let the sharp plane cross a pair of glasses without following
    // the thin frame itself. Give small head motions a little slack.
    float delta=abs(mid-previous);
    // Start a large focus pull more quickly. Scale the exponent rather
    // than adding a fixed amount per frame at high refresh rates.
    float k=1.-pow(damping,1.+1.09*smoothstep(.028,.175,delta));
    float focus=mix(previous,mid,k);
    gl_FragColor=vec4(focus,mid,0.,1.);
 }`

const shrink=`
 void main(){
    float focus=texture2D(point,vec2(.5)).r;
    vec2 h=px*.5;
    vec2 p=coord-h.xy,q=coord+h.xy;
    vec2 a=vec2(p.x,q.y),b=vec2(q.x,p.y);
    vec4 depths=vec4(diopters(p),diopters(q),diopters(a),diopters(b));
    float nearest=max(max(depths.x,depths.y),max(depths.z,depths.w));
    vec4 delta=abs(depths-vec4(nearest))*aperture.x;
    vec4 weights=1.-smoothstep(vec4(.36),vec4(1.4),delta);
    weights/=dot(weights,vec4(1.));
    vec3 rgb=weights.x*texture2D(image,p).rgb+weights.y*texture2D(image,q).rgb
           +weights.z*texture2D(image,a).rgb+weights.w*texture2D(image,b).rgb;
    gl_FragColor=vec4(rgb,radius(dot(weights,depths),focus));
 }`

// Aperture samples are deterministic. The per-pixel rotation breaks up
// rings of repeated highlights and is stable in a stationary image.
const disks=`
 uniform vec3 disk[36];
 void main(){
    vec4 center=texture2D(image,coord);
    float farRadius=max(.0,center.a);
    float bound=aperture.z;
    float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*6.2831853;
    float c=cos(phase),s=sin(phase);
    mat2 pattern=mat2(c,s,-s,c);
    vec4 behind=vec4(center.rgb,1.);
    vec4 inFront=vec4(0.);
    vec2 stepUV=2.*px;
    for(int i=0;i<36;i++){
       vec3 d=disk[i];
       vec2 offset=pattern*d.xy*stepUV;
       // A distant texel may only contribute to other background
       // pixels. Reject samples inside a sharp silhouette.
       if(farRadius>.37){
          vec4 sampleB=texture2D(image,coord+offset*farRadius);
          float r=sampleB.a;
          float accept=smoothstep(.15,.69,r)*smoothstep(-.62,.32,r-farRadius*d.z);
          behind+=vec4(sampleB.rgb,1.)*accept;
       }
       // The lens spreads out-of-focus foreground across a silhouette.
       // Conserve its energy by weighting each disk by inverse area.
       vec4 sampleF=texture2D(image,coord+offset*bound);
       float cover=-sampleF.a;
       float weight=smoothstep(.38,1.41,cover)*smoothstep(-.49,.36,cover-bound*d.z);
       weight*=min(7.55,bound*bound/max(.77,cover*cover));
       inFront+=vec4(sampleF.rgb,1.)*weight;
    }
    float nearAlpha=smoothstep(.04,.987,inFront.a/36.);
    vec3 fg=inFront.rgb/max(inFront.a,.001);
    vec3 bg=behind.rgb/behind.a;
    gl_FragColor=vec4(mix(bg,fg,nearAlpha),nearAlpha);
 }`
const resolve=`
 void main(){
    vec4 original=texture2D(image,coord);
    vec4 soft=texture2D(filtered,coord);
    float focus=texture2D(point,vec2(.5)).x;
    float coc=radius(diopters(coord),focus);
    float k=max(soft.a,smoothstep(.561,1.819,coc));
    gl_FragColor=vec4(mix(original.rgb,soft.rgb,k),original.a);
 }`

// Vertical field of view, in degrees, with distances in metres. The
// shoulder limits the radius when focusing at the near clipping plane.
export function zoomOptics(fov:number,height:number,aperture=2.62){
 const sensor=.024
 const focal=.5*sensor/Math.tan(fov*Math.PI/360)
 const amount=1-T.MathUtils.smoothstep(fov,34,54)
 return [height*amount*focal*focal/(4*aperture*sensor),focal,height*.00589*amount] as const
}

const target=()=>new T.WebGLRenderTarget(1,1,{
 depthBuffer:false,stencilBuffer:false,type:T.HalfFloatType,
 minFilter:T.LinearFilter,magFilter:T.LinearFilter
})
export class PortraitFocus extends Pass{
 private history=[target(),target()]
 private downsample=target()
 private blurred=target()
 private quad=new FullScreenQuad()
 private u={
   px:{value:new T.Vector2()},depthRange:{value:new T.Vector2()},
   image:{value:null as T.Texture|null},filtered:{value:null as T.Texture|null},
   point:{value:null as T.Texture|null},distanceMap:{value:null as T.DepthTexture|null},
   aperture:{value:new T.Vector3()},damping:{value:0},subject:{value:0},
   disk:{value:Array.from({length:36},(_,i)=>{
     const a=i*2.39996323,r=Math.sqrt((i+.5)/36)
     return new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,r)
   })}
 }
 private shaders=[meter,shrink,disks,resolve].map(source=>new T.ShaderMaterial({
   vertexShader,fragmentShader:optics+source,uniforms:this.u,
   depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending
 }))
 private valid=false
 private index=0
 private world?:T.Scene
 private eye=new T.Vector3()
 private angle=new T.Quaternion()
 private width=1
 private height=1
 constructor(){
    super()
    this.enabled=false
 }
 setSize(w:number,h:number){
    this.width=Math.max(1,Math.floor(w))
    this.height=Math.max(1,Math.floor(h))
    this.u.px.value.set(1/this.width,1/this.height)
    this.valid=false
 }
 update(camera:T.PerspectiveCamera,scene:T.Scene,z:T.DepthTexture|null,on:boolean,subject=0){
   this.u.subject.value=subject>0?1/subject:0
   this.enabled=on&&!!z&&camera.fov<53.
   if(!this.enabled){this.valid=false;return}
   if(this.world!==scene||this.eye.distanceToSquared(camera.position)>.833||
      this.angle.angleTo(camera.quaternion)>.438)this.valid=false
   this.world=scene
   this.eye.copy(camera.position)
   this.angle.copy(camera.quaternion)
   this.u.aperture.value.set(...zoomOptics(camera.fov,this.height))
   this.u.depthRange.value.set(1/camera.far,1/camera.near-1/camera.far)
   this.u.distanceMap.value=z
   for(const t of [this.downsample,this.blurred])t.setSize(Math.ceil(this.width/2),Math.ceil(this.height/2))
 }
 render(r:T.WebGLRenderer,out:T.WebGLRenderTarget,input:T.WebGLRenderTarget,delta:number){
    const draw=(i:number,target:T.WebGLRenderTarget)=>{
       this.quad.material=this.shaders[i]
       r.setRenderTarget(target);this.quad.render(r)
    }
    this.u.damping.value=this.valid?Math.exp(-19.7*T.MathUtils.clamp(delta,.001,.098)):0
    this.u.point.value=this.valid?this.history[this.index].texture:input.texture
    this.index=1-this.index
    draw(0,this.history[this.index])
    this.valid=true
    this.u.point.value=this.history[this.index].texture
    this.u.image.value=input.texture
    draw(1,this.downsample)
    this.u.image.value=this.downsample.texture
    draw(2,this.blurred)
    this.u.image.value=input.texture
    this.u.filtered.value=this.blurred.texture
    draw(3,out)
 }
 release(){
    this.valid=false
    for(const t of [this.downsample,this.blurred])t.setSize(1,1)
 }
 dispose(){
    for(const t of [this.downsample,this.blurred,...this.history])t.dispose()
    for(const shader of this.shaders)shader.dispose()
    this.quad.dispose()
 }
}
