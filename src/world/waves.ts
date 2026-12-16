import * as T from 'three'
import {advance,coastLength,shoreline} from '../peninsula'
import {beachFraction,islandEdge,resortWidth} from '../channel'
import {painter,texture} from './build'

let field:T.DataArrayTexture
export async function prepareWaves(){
 const r=await fetch('./marina/spectrum.bin')
 if(!r.ok)throw Error('Cannot load bay spectrum')
 const wind=new Uint8Array(await r.arrayBuffer())
 if(wind.length!==192*192*96*2)throw Error('Corrupt wave data')
 field=new T.DataArrayTexture(wind,192,192,96)
 field.format=T.RGFormat
 field.magFilter=T.LinearFilter;field.minFilter=T.LinearMipmapLinearFilter
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.generateMipmaps=true;field.anisotropy=2;field.needsUpdate=true
}
export const spectrum=()=>field

/** The water line at the foot of the sloped boulders. White = shore,
 * black = clear water. The field follows the same path as the riprap. */
export function shoals(){
 const a=texture(painter(1536,1024,(c,w,h)=>{
   c.fillStyle='#000';c.fillRect(0,0,w,h)
   c.setTransform(4,0,0,-4,768,-384)
   c.beginPath()
   for(let j=0;j<=Math.ceil(coastLength*2);j++){
     const p=advance(shoreline,Math.min(j*.5,coastLength),4.449)
     if(!j)c.moveTo(p.x,p.z);else c.lineTo(p.x,p.z)
   }
   c.lineJoin=c.lineCap='round'
   for(let j=48;j>=1;j--){
     c.strokeStyle='rgb('+Math.round(255-j*5.28)+' 0 0)'
     c.lineWidth=j*.21
     c.stroke()
   }
 }))
 a.colorSpace=T.NoColorSpace
 return a
}

// The foreshore slopes inland to the public promenade. Store the
// intersection of this surface with still water with sub-centimetre
// precision. The shader moves the wet edge above it with each small swell.
export function strand(){
 const n=1024,data=new Uint8Array(n*4)
 for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*512,t=(1.662/2.221)**(1/1.139)
   const z=islandEdge(x)+resortWidth(x)*(t*1.258-1.019)
   const d=Math.max(0,Math.min(.99999,(z+864)/320))*255
   data[i*4]=Math.floor(d)
   data[i*4+1]=Math.round((d-Math.floor(d))*255)
   data[i*4+2]=Math.round(255*beachFraction(x))
   data[i*4+3]=255
 }
 const shore=new T.DataTexture(data,n,1,T.RGBAFormat)
 shore.magFilter=shore.minFilter=T.LinearFilter
 shore.needsUpdate=true
 return shore
}

/** The near field resolves a 3 m wave at about eighteen samples. Farther
 * out the geometric waves dissolve into the continuously filtered normals.
 * No duplicated seams. The object transform stays on the reflection plane. */
export function waterGrid(){
 const n=272
 const geo=new T.PlaneGeometry(2,2,n,n),p=geo.attributes.position
 const warp=(x:number)=>21.43*x+2360*x**11
 for(let i=0;i<p.count;i++)p.setXY(i,warp(p.getX(i)),warp(p.getY(i)))
 return geo
}

// Swell, crest and two shorter oblique waves. k is the angular wavenumber.
// Phase speed depends on wavelength. Vertical movement is measured in metres.
export const surfaceGLSL=`
 uniform float seconds,dusk;
 float exposureToWind(vec2 p){
   float cove=smoothstep(135.,292.,-p.y);
   return (.56+.44*cove)*(1.-.235*dusk);
 }
 void train(vec2 p,vec2 dir,float k,float amplitude,float phase,
            inout vec3 offset,inout vec2 slope){
   float a=k*dot(dir,p)-seconds*sqrt(9.81*k)+phase;
   float c=cos(a)*amplitude;
   offset.xy-=dir*c*.48;
   offset.z+=amplitude*sin(a);
   slope-=dir*k*c;
 }
 vec3 gravityWaves(vec2 p,out vec2 slope){
   vec3 offset=vec3(0.);
   slope=vec2(0.);
   train(p,vec2(.588,.809),.284,.0375,1.425,offset,slope);
   train(p,vec2(.876,.482),.615,.0317,.523,offset,slope);
   train(p,vec2(-.238,.971),.971,.0212,4.377,offset,slope);
   train(p,vec2(.406,.914),1.426,.0189,5.09,offset,slope);
   train(p,vec2(.979,-.204),2.135,.0116,2.912,offset,slope);
   return offset;
 }
`
export const capillaryGLSL=`
 uniform highp sampler2DArray spectrum;
 vec2 ripples(vec2 p,float stepIndex){
    float frame=floor(stepIndex);
    vec2 a=texture(spectrum,vec3(p,mod(frame,96.))).rg;
    vec2 b=texture(spectrum,vec3(p,mod(frame+1.,96.))).rg;
    return (mix(a,b,fract(stepIndex))-.5)*7.226;
 }
 vec2 roughSea(vec2 p,vec2 big,float dist){
    mat2 turn=mat2(.641,.767,-.767,.641);
    vec2 q=p+big*1.83;
    vec2 h=ripples(q/12.36,seconds*20.);
    vec2 a=ripples((turn*q+vec2(54.7,132.))/5.291,seconds*30.46);
    vec2 b=ripples((q*turn+vec2(31.9,27.3))/3.27,seconds*38.883);
    // Add a broader copy to preserve glitter where the footprint of a
    // single pixel is wider than several capillary waves at the horizon.
    vec2 longWave=ripples((p+vec2(46.,194.))/42.32,seconds*10.81);
    return h*.036+(a*turn)*.021+(turn*b)*.0156+longWave*mix(.012,.023,smoothstep(46.,173.,dist));
 }
`
