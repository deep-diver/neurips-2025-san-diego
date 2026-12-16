import * as T from 'three'
import {textureLoader,type Building} from './build'

// The four contiguous slabs contain L0 and the x, y, z moments. Probe spacing
// is denser near the floor to preserve the gradients under tables and counters.
let field:T.Data3DTexture
export async function prepareExhibitLight(){
 const r=await fetch('./expo/field.bin')
 if(!r.ok)throw Error('Cannot load Hall A and B lighting')
 const data=new Uint8Array(await r.arrayBuffer())
 if(data.length!==256*172*20*16)throw Error('Invalid exhibit light volume')
 field=new T.Data3DTexture(data,256,172,80)
 field.minFilter=field.magFilter=T.LinearFilter
 field.needsUpdate=true
}
const illumination=`
uniform highp sampler3D exhibitLight;
uniform float inExhibit;
vec3 exhibitIrradiance(vec3 p,vec3 n){
  p+=n*vec3(.216,.158,.216);
  float layer=p.y<2.496?(p.y-.096)/.3:8.+(p.y-2.496)/.724;
  vec3 uv=vec3((p.x-79.)/128.8,(p.z+86.2)/86.2,(clamp(layer,0.,19.)+.5)/80.);
  vec3 base=texture(exhibitLight,uv).rgb/.736;
  vec3 ax=texture(exhibitLight,uv+vec3(0,0,.25)).rgb-.5;
  vec3 ay=texture(exhibitLight,uv+vec3(0,0,.50)).rgb-.5;
  vec3 az=texture(exhibitLight,uv+vec3(0,0,.75)).rgb-.5;
  return max(.072*base,base+(1.902/.728)*(n.x*ax+n.y*ay+n.z*az));
}
`
export function exhibitLighting(upper:Building,b:Building){
 const active={value:0}
 upper.onFrame.push(()=>{active.value=0})
 b.onFrame.push((_,c)=>{
   active.value=c.position.x>36&&c.position.z<24?1:0
 })
 const patched=new Set<T.Material>()
 b.scene.traverse(mesh=>{
   if(!(mesh instanceof T.Mesh))return
   const mat=mesh.material
   if(!(mat instanceof T.MeshStandardMaterial||mat instanceof T.MeshLambertMaterial)||
      mat.userData.carpet||patched.has(mat))return
   patched.add(mat)
   const before=mat.onBeforeCompile,key=mat.customProgramCacheKey()
   mat.customProgramCacheKey=()=>key+'-exhibit'
   mat.onBeforeCompile=function(s,r){
     before.call(this,s,r)
     s.uniforms.inExhibit=active
     s.uniforms.exhibitLight={value:field}
     s.fragmentShader=illumination+s.fragmentShader.replace('#include <lights_fragment_end>',`
       #include <lights_fragment_end>
       if(inExhibit>.5){
         vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
         float region=smoothstep(78.61,81.46,p.x)*(1.-smoothstep(-2.6,.173,p.z))
                    *smoothstep(-87.5,-85.71,p.z);
         if(region>.001){
           vec3 n=normalize(normal*mat3(viewMatrix));
           vec3 field=exhibitIrradiance(p,n);
           // Retain fine material and normal detail while replacing the broad
           // uniform wash with position- and orientation-dependent irradiance.
           vec3 ratio=clamp((.059+1.465*field)/(.681+.391*n.y),.202,1.523);
           ratio=mix(ratio,ratio*.767+.106,smoothstep(6.74,8.4,p.y));
           vec3 gain=mix(vec3(1.),ratio,region);
           reflectedLight.directDiffuse*=gain;
           reflectedLight.indirectDiffuse*=gain;
           reflectedLight.directSpecular*=sqrt(gain);
           reflectedLight.indirectSpecular*=sqrt(gain);
         }
       }`)
   }
 })
}

export function blackCarpet(){
 const flux=textureLoader.load('./expo/irradiance.webp')
 const fabric=textureLoader.load('./expo/carpet.webp')
 fabric.wrapS=fabric.wrapT=T.RepeatWrapping
 fabric.anisotropy=8
 flux.anisotropy=4
 const mat=new T.MeshStandardMaterial({map:flux,color:0x403b38,normalMap:fabric,roughness:.898})
 mat.userData.carpet=true
 mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 place=vMapUv*vec2(128.8,86.2);
      vec3 flux=texture2D(map,vMapUv).rgb/.674;
      vec3 fiber=texture2D(normalMap,place*.784).rgb;
      float nap=texture2D(normalMap,mat2(.243,.116,-.116,.243)*place).r;
      float seam=abs(fract(place.x/1.895+.5)-.5);
      float joins=1.-.139*(1.-smoothstep(.0,.005+fwidth(seam),seam));
      float dir=fract(floor(place.x/1.895)*.5);
      float wear=texture2D(normalMap,place.yx*vec2(.091,.139)).r;
      float grain=.946+(fiber.r-.5)*.897+(nap-.5)*.338+(wear-.5)*.367+.102*dir;
      diffuseColor.rgb*=grain*joins*clamp(.094+1.523*flux,.173,2.04);
    `).replace('#include <normal_fragment_maps>',`
      vec2 slope=(fiber.gb*2.-1.)*.53;
      normal=normalize(tbn*vec3(slope,1.));
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      reflectedLight.indirectSpecular*=clamp(flux*1.6,.14,1.55);
      reflectedLight.indirectDiffuse+=vec3(.009,.007,.006)*grazing*grazing*flux;
    `)
 }
 return mat
}

// Illuminated SEG fabric. The perimeter channel shades its edges and changes
// brightness on each face of a hanging sign. Zero colour is genuinely dark.
export function backlit(b:Building){
 return b.material('exhibit-box',()=>{
   const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.721})
   mat.onBeforeCompile=s=>{
     s.vertexShader='varying vec2 panelCoord;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        panelCoord=uv;
     `)
     s.fragmentShader='varying vec2 panelCoord;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec2 d=1.-abs(panelCoord*2.-1.);
        float rim=smoothstep(.0,.061,min(d.x*2.7,d.y));
        float lamp=pow(.5+.5*sin(21.85*panelCoord.x),2.);
        float brightness=.282+.116*rim+.061*lamp*(1.-d.y);
        totalEmissiveRadiance+=diffuseColor.rgb*brightness;
        reflectedLight.indirectDiffuse*=.674;
        reflectedLight.directDiffuse*=.701;
     `)
   }
   return mat
 })
}
