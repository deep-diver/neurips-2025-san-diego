import * as T from 'three'
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// Eight stratified sample locations. The projection is restored immediately
// after rendering, preserving all picking rays, signs and the minimap.
const pattern=[[1,-3],[-1,3],[5,1],[-3,-5],[-5,5],[-7,-1],[3,7],[7,-7]]
const vertexShader=`
 varying vec2 coord;
 void main(){
   coord=uv;
   gl_Position=vec4(position.xy,0.,1.);
 }`

const fragmentShader=`
 varying vec2 coord;
 uniform vec2 px,depthRange;
 uniform mat4 oldClip;
 uniform float retention;
 uniform sampler2D fresh,history,distanceMap;

 // Luma and colour differences have very different distributions around
 // high-contrast lines. Limit history in that space to avoid coloured trails.
 vec3 encode(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,c.g-.5*(c.r+c.b));}
 vec3 decode(vec3 c){return vec3(c.x-.5*c.z+.5*c.y,c.x+.5*c.z,c.x-.5*c.z-.5*c.y);}
 vec3 tap(float u,float v){return encode(texture2D(fresh,coord+vec2(u,v)*px).rgb);}
 // A bilinear history tap repeatedly blurs a slow pan. Collapse the
 // centre of a Catmull-Rom footprint into one bilinear tap, with four
 // negative lobes preserving edges. Keep depth monotone.
 vec4 historyAt(vec2 uv){
    vec2 centre=floor(uv/px-.5)+.5;
    vec2 f=uv/px-centre;
    vec2 left=-.5*f*(1.-f)*(1.-f);
    vec2 right=-.5*f*f*(1.-f);
    vec2 w=1.-left-right;
    vec2 c=(centre+f*(.5+f*(2.-1.5*f))/w)*px;
    vec2 l=(centre-1.)*px,r=(centre+2.)*px;
    vec4 mainTap=texture2D(history,c);
    vec3 rgb=mainTap.rgb*(w.x*w.y);
    rgb+=w.y*(left.x*texture2D(history,vec2(l.x,c.y)).rgb+right.x*texture2D(history,vec2(r.x,c.y)).rgb);
    rgb+=w.x*(left.y*texture2D(history,vec2(c.x,l.y)).rgb+right.y*texture2D(history,vec2(c.x,r.y)).rgb);
    return vec4(rgb/(w.x+w.y-w.x*w.y),mainTap.a);
 }
 void main(){
    vec3 now=tap(0.,0.);
    float d=texture2D(distanceMap,coord).x;
    float distanceNow=1./(depthRange.x+(1.-d)*depthRange.y);
    vec4 prior=oldClip*vec4(coord*2.-1.,2.*d-1.,1.);
    vec2 old=.5+.5*prior.xy/max(prior.w,.001);
    vec3 color=now;
    if(retention>.0&&prior.w>.013&&all(greaterThan(old,px))&&all(lessThan(old,1.-px))){
       vec4 sampleOld=historyAt(old);
       vec3 last=encode(sampleOld.rgb);
       float displacement=length((old-coord)/px);
       float error=abs(sampleOld.a-distanceNow*prior.w)/(distanceNow+.307);
       float far=smoothstep(6.4,42.,distanceNow);
       float moving=smoothstep(2.3,38.,displacement);

       vec3 n=tap(0.,1.),s=tap(0.,-1.),e=tap(1.,0.),w=tap(-1.,0.);
       vec3 ne=tap(1.,1.),sw=tap(-1.,-1.),nw=tap(-1.,1.),se=tap(1.,-1.);
       vec3 plus=n+s+w+e,corners=ne+sw+nw+se;
       vec3 mean=(now*4.+2.*plus+corners)*.0625;
       vec3 m2=(now*now*4.+2.*(n*n+s*s+e*e+w*w)+ne*ne+sw*sw+nw*nw+se*se)*.0625;
       vec3 dev=sqrt(max(vec3(0.),m2-mean*mean));
       float match=1.-smoothstep(.023,.151,error);
       float agree=1.-smoothstep(.129,.463,abs(now.x-last.x));
       float staticSurface=mix(match,.971+.029*match,far);
       float support=staticSurface*mix(agree,.951+.049*agree,far);
       vec3 window=(1.23+.547*far-.306*moving)*dev+vec3(.006,.005,.005);
       vec3 centre=mix(mean,now,.19+.624*(1.-support));
       vec3 box=max(abs(last-centre)/window,vec3(1.));
       last=centre+(last-centre)/max(max(box.x,box.y),box.z);
       // Favour current coverage where nearby people have moved. Distant
       // one-pixel geometry legitimately alternates between mast and sky.
       float weight=retention*support*(.774+.124*far-.128*moving);
       color=mix(now,last,weight);
       float detail=.013+.029*moving;
       color+=clamp(now-mean,vec3(-.141),vec3(.141))*detail;
    }
    gl_FragColor=vec4(clamp(decode(color),vec3(0.),vec3(1.)),distanceNow);
 }`

/** Reproject between the unjittered camera matrices, in clip space. Keeping
 * the matrix product in CPU doubles prevents cancellation at the far shore.
 * The two history buffers contain display RGB and eye-space depth in metres. */
export class Temporal extends Pass{
 private history=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{
   depthBuffer:false,stencilBuffer:false,type:T.HalfFloatType,
   minFilter:T.LinearFilter,magFilter:T.LinearFilter
 }))
 private u={
   px:{value:new T.Vector2()},depthRange:{value:new T.Vector2()},
   oldClip:{value:new T.Matrix4()},retention:{value:0},
   fresh:{value:null as T.Texture|null},history:{value:null as T.Texture|null},
   distanceMap:{value:null as T.DepthTexture|null}
 }
 private m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.u,depthTest:false,
       depthWrite:false,toneMapped:false,blending:T.NoBlending})
 private quad=new FullScreenQuad(this.m)
 private projection=new T.Matrix4()
 private inverse=new T.Matrix4()
 private previous=new T.Matrix4()
 private previousPosition=new T.Vector3()
 private previousTurn=new T.Quaternion()
 private position=0
 private valid=false
 private scene?:T.Scene
 private sky=-1
 private current=0
 private width=1
 private height=1
 constructor(){
   super()
   this.needsSwap=false
 }
 get result(){return this.history[this.current].texture}
 reset(){
    this.valid=false
    this.position=0
 }
 setSize(width:number,height:number){
   this.width=Math.max(1,Math.floor(width))
   this.height=Math.max(1,Math.floor(height))
   this.u.px.value.set(1/this.width,1/this.height)
   this.reset()
 }
 begin(camera:T.PerspectiveCamera,scene:T.Scene,depth:T.DepthTexture,sky:number){
    if(this.scene!==scene||this.sky!==sky||this.previousTurn.angleTo(camera.quaternion)>.223||
       this.previousPosition.distanceToSquared(camera.position)>1.4)this.reset()
    this.scene=scene;this.sky=sky
    this.previousPosition.copy(camera.position);this.previousTurn.copy(camera.quaternion)
    const [x,y]=pattern[this.position%pattern.length]
    const p=camera.projectionMatrix
    this.projection.copy(p)
    this.inverse.copy(camera.projectionMatrixInverse)
    // History is stored at pixel centres. Only the incoming coverage
    // samples are jittered. Reproject between stable camera matrices so
    // stationary writing does not drift between adjacent texels.
    camera.updateMatrixWorld()
    this.u.oldClip.value.multiplyMatrices(this.previous,camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    this.previous.multiplyMatrices(p,camera.matrixWorldInverse)
    p.elements[8]+=x/(this.width*8)
    p.elements[9]+=y/(this.height*8)
    camera.projectionMatrixInverse.copy(p).invert()
    this.u.depthRange.value.set(1/camera.far,1/camera.near-1/camera.far)
    this.u.distanceMap.value=depth
    // Limit the memory of a newly created history to the number of
    // samples acquired so far. Never sample an unallocated texture.
    this.u.retention.value=this.valid?Math.min(1,this.position/(this.position+1.3)*1.21):0
    this.current=1-this.current
    for(const target of this.history)target.setSize(this.width,this.height)
 }
 end(camera:T.PerspectiveCamera){
    camera.projectionMatrix.copy(this.projection)
    camera.projectionMatrixInverse.copy(this.inverse)
 }
 render(r:T.WebGLRenderer,_out:T.WebGLRenderTarget,input:T.WebGLRenderTarget){
   const target=this.history[this.current]
   this.u.fresh.value=input.texture
   this.u.history.value=this.valid?this.history[1-this.current].texture:input.texture
   r.setRenderTarget(target)
   this.quad.render(r)
   this.position++
   this.valid=true
 }
 release(){
    if(this.valid){
       this.reset()
       for(const t of this.history)t.setSize(1,1)
    }
 }
 dispose(){
   for(const t of this.history)t.dispose()
   this.m.dispose();this.quad.dispose()
 }
}
