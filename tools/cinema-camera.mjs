import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {conferenceCameras} from './conference-shot.mjs'
import {load as loadSuit} from '../src/world/attire.ts'

const wait=ms=>new Promise(r=>setTimeout(r,ms))
const material=(uniforms,fragmentShader,blend=false)=>new T.ShaderMaterial({
 uniforms,vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,
 blending:blend?T.CustomBlending:T.NoBlending,blendEquation:T.AddEquation,
 blendSrc:T.OneFactor,blendDst:T.OneFactor,transparent:blend
})
// Use the app's ACES and sRGB output. Composite subpixel samples in a
// light-linearized domain. No FXAA, history interpolation or 8-bit display.
const add=`
 varying vec2 st;
 uniform sampler2D frame;
 uniform float amount;
 void main(){
   vec3 c=clamp(texture2D(frame,st).rgb,0.,1.);
   gl_FragColor=vec4(pow(c,vec3(1.72))*amount,amount);
 }`
// One RGB10 pixel per RGBA8 texel. The first output row is the top scanline.
// Pack explicitly for ffmpeg x2rgb10le, keeping all 10 bits of each channel.
const pack=`
 varying vec2 st;
 uniform sampler2D film;
 void main(){
   vec2 p=vec2(st.x,1.-st.y);
   vec3 c=pow(max(texture2D(film,p).rgb,vec3(0.)),vec3(1./1.72));
   float vignette=1.-.095*pow(clamp(length((p-.5)*1.43),0.,1.),2.4);
   c=(c-.4)*1.032+.4;
   c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.062);
   c+=vec3(-.007,.004,.023)*(1.-c)*(1.-c);
   float dither=fract(52.982*fract(.06711*gl_FragCoord.x+.005837*gl_FragCoord.y))-.5;
   highp uvec3 q=uvec3(clamp(floor(c*vignette*1023.+.5+dither*.91),0.,1023.));
   highp uint rgb=(q.r<<20u)|(q.g<<10u)|q.b;
   gl_FragColor=vec4(uvec4(rgb,rgb>>8u,rgb>>16u,rgb>>24u)&uvec4(255u))/255.;
 }`
const taps={
 1:[[0,0]],
 2:[[-.25,.25],[.25,-.25]],
 4:[[1,-3],[-3,-1],[3,1],[-1,3]].map(p=>p.map(x=>x/8)),
 8:[[-1,3],[7,-7],[-5,5],[-3,-5],[3,7],[1,-3],[-7,-1],[5,1]].map(p=>p.map(x=>x/16))
}
export async function mount({width,height,samples,shutter,url}){
 const {v,c,lens,posters}=window
 const {renderer:r,composer}=lens
 const gl=r.getContext()
 const cap=r.capabilities
 console.log('Device',cap.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_VIEWPORT_DIMS)[0],document.documentElement.lang)
 if(width>Math.min(cap.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)))throw Error('8K render target is too large')
 let lost=false
 v.canvas.addEventListener('webglcontextlost',()=>{lost=true})
 v.ready=false
 lens.quality='ultra'
 lens.stabilize=false
 lens.fx.enabled=false
 composer.renderToScreen=false
 const shoot=lens.draw.bind(lens)
 lens.draw=()=>{}
 const rig=conferenceCameras(v,c)
 c.aspect=width/height
 const cuts=rig.boundaries.map(t=>Math.round(t*60))
 const shotAt=i=>cuts.findIndex(n=>n>i)-1
 function pose(i,offset=0){
   const j=shotAt(i),f=i-cuts[j]+offset
   rig.render(j,f/60,f/(cuts[j+1]-cuts[j]),(i+offset)/60)
 }
 const uniforms={amount:{value:1/samples},frame:{value:null}}
 const sum=new T.WebGLRenderTarget(width,height,{depthBuffer:false,type:T.HalfFloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const out=new T.WebGLRenderTarget(width,height,{depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const acc=new FullScreenQuad(material(uniforms,add,true))
 const scan=new FullScreenQuad(material({film:{value:sum.texture}},pack))
 const data=new Uint8Array(width*height*4)
 const pattern=taps[samples]
 const draw=(world,zoom)=>{
   const m=c.projectionMatrix
   m.elements[8]+=2*dx/width;m.elements[9]+=2*dy/height
   c.projectionMatrixInverse.copy(m).invert()
   shoot(world,zoom)
   const input=composer.readBuffer
   if(input.width!==width||input.height!==height||lens.occlusion.beautyRenderTarget.width!==width||lens.occlusion.beautyRenderTarget.height!==height)throw Error('Unexpected composer size')
   uniforms.frame.value=input.texture
   r.setRenderTarget(sum)
   const prev=r.autoClear
   r.autoClear=false
   if(first)r.clear(true,false,false)
   acc.render(r)
   r.autoClear=prev
   r.setRenderTarget(null)
 }
 let dx=0,dy=0,first=true
 // Prime streaming textures and shaders before the film clock starts.
 // Neither wall time nor the video encoder controls the simulation.
 const clothes=Promise.all(Array.from({length:28},(_,i)=>loadSuit(i)))
 let previous=-1,writing=Promise.resolve()
 const upload=async i=>{
   // fetch snapshots the typed array before returning. Let the loopback
   // write overlap the next exposure with at most one frame in flight.
   const res=await fetch(url+'/'+i,{method:'POST',body:data})
   await res.arrayBuffer()
   if(!res.ok)throw Error('Frame write '+i+' HTTP '+res.status)
 }
 const preview=async i=>{
   pose(i)
   await wait(90)
   for(let j=0;j<16;j++){
     posters.lastRefresh=-1
     pose(i)
     if(!posters.pending.size&&!posters.detail.size)break
     await wait(90)
   }
   if(posters.shown.size)console.log('Print',i,JSON.stringify([...posters.shown.values()].slice(0,3).map(a=>[a.id,a.canvas.width,a.canvas.height])))
   await wait(136)
 }
 await Promise.all([document.fonts.ready,clothes])
 Object.assign(lens.occlusion.configuration,{halfRes:true,aoSamples:32,denoiseSamples:16,denoiseRadius:14})
 composer.setPixelRatio(1);composer.setSize(width,height)
 lens.fx.uniforms.resolution.value.set(1/width,1/height)
 const tracks=[...v.levels.values()].map(({building})=>building.crowd)
 for(const flow of tracks)flow.prev=undefined
 const render=async i=>{
   const shot=shotAt(i)
   if(i<=previous||shot<0)throw Error('Out of sequence '+i)
   lens.draw=()=>{}
   // Advance the real simulation when seeking between proof frames.
   for(let skipped=previous+1;skipped<i;skipped++)pose(skipped)
   if(previous<0||shot!==shotAt(previous)||i!==previous+1)await preview(i)
   lens.draw=draw
   const start=performance.now()
   for(let j=0;j<samples;j++){
     ;[dx,dy]=pattern[j]
     first=j===0
     const dt=shutter*((j+.5)/samples-.5)
     pose(i,Math.max(dt,cuts[shot]-i))
   }
   r.setRenderTarget(out)
   scan.render(r);r.setRenderTarget(null)
   r.readRenderTargetPixels(out,0,0,width,height,data)
   const elapsed=performance.now()-start
   if(lost||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL failed on frame '+i)
   let sumBytes=0
   for(let p=0;p<data.length;p+=1772)sumBytes+=data[p]+data[p+1]+data[p+2]
   if(!sumBytes)throw Error('Empty frame')
   await writing
   writing=upload(i)
   previous=i
   return [i,shot,Math.round(elapsed),Math.round(performance.now()-start-elapsed),sumBytes,r.info.memory.textures]
 }
 window.renderFilm=render
 window.flushFilm=()=>writing
 return cuts
}
