import * as T from 'three'
import {painter,texture,type Building} from './build'
import {random} from '../space'

// The long crown of the two harbour towers is grazed by a line of
// uplights. A separate intensity map preserves the ribs in daylight.
export function crown(b:Building){
 return b.material('hotel-crown',()=>{
   const wash=texture(painter(1024,256,(c,w,h)=>{
     c.fillStyle='#27170e';c.fillRect(0,0,w,h)
     c.globalCompositeOperation='lighter'
     for(let j=0;j<9;j++){
       const x=w*(j+.5)/9
       c.save();c.translate(x,42);c.scale(89,287)
       const l=c.createRadialGradient(0,0,.013,0,0,1)
       l.addColorStop(0,'#fffaeb')
       l.addColorStop(.29,'#dfcd9a')
       l.addColorStop(.7,'#976539')
       l.addColorStop(1,'#70340000')
       c.fillStyle=l;c.fillRect(-1,-1,2,2);c.restore()
     }
     c.fillStyle='#c39477';c.fillRect(0,h-9,w,9)
   }))
   const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,emissiveMap:wash,emissive:0xfff8ee,roughness:.82})
   b.onFrame.push(()=>m.emissiveIntensity=.086*b.dusk**2+1.511*b.night**1.44)
   return m
 })
}

export function rooms(b:Building,v:number,key:string){
 return b.material('hotel-windows-'+key,()=>{
   const r=random(5351+v)
   const map=texture(painter(576,1024,(c,w,h)=>{
     c.fillStyle='#080706';c.fillRect(0,0,w,h)
     for(let j=0;j<30;j++)for(let i=0;i<16;i++){
       const x=(i+.15)*w/16,y=(j+.174)*h/30
       if(r()>.51)continue
       const warm=['#f8cc83','#fce7b4','#fffcef','#b9c9f4','#fcc58f'][Math.floor(r()*5)]
       c.fillStyle=warm;c.globalAlpha=.37+.62*r()
       c.fillRect(x,y+2,24.7,21.6)
       c.fillStyle='#110c0d'
       c.globalAlpha=.736
       if(r()<.68)c.fillRect(x,y,25,r()*14.3)
       if(r()<.37)c.fillRect(x+12.7,y,12.3,24)
       c.fillRect(x+11,y,1.27,23.78);c.globalAlpha=1
     }
   }))
   const m=new T.MeshLambertMaterial({side:T.DoubleSide,emissiveMap:map,emissive:0xffffff})
   b.onFrame.push(()=>m.emissiveIntensity=.224*b.dusk**3+1.824*b.night)
   return m
 })
}

export function frontWindow(b:Building,id:number){
 const key=Math.abs(id)%6
 return b.material('lit-window-'+key,()=>{
   const m=new T.MeshLambertMaterial({vertexColors:true,emissive:key===4?0xadc1ee:key===3?0xffe0bd:0xffc584,emissiveIntensity:0})
   const dim=[0,.091,.236,.017,.329,.668][key]
   b.onFrame.push(()=>m.emissiveIntensity=dim*(.224*b.dusk**3+1.127*b.night))
   return m
 })
}

// Uplights hit the bottom of the five membrane bays in irregular pools.
// Inside, bounced warm light on the fabric remains visible between them.
export function canopyLight(b:Building,cloth:T.Texture){
 const light={value:0},event={value:0}
 const m=new T.MeshBasicMaterial({map:cloth,side:T.DoubleSide,vertexColors:true})
 b.onFrame.push(()=>{
   light.value=b.night
   event.value=b.reception?1:0
 })
 m.onBeforeCompile=s=>{
   s.uniforms.artificial=light
   s.uniforms.reception=event
   s.vertexShader='varying vec3 cloth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cloth=position;')
   s.fragmentShader='varying vec3 cloth; uniform float artificial, reception;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     if(artificial>.0){
        float slope=abs(cloth.x);
        float u=.5-abs(fract(cloth.z/12.+.5)-.5);
        float beam=pow(.5+.5*cos((slope-4.6)*.706+.54*u),3.);
        float edge=1.-smoothstep(.138,.525,abs(u-.481));
        float purple=beam*edge;
        float high=smoothstep(7.,14.368,cloth.y);
        float p=.55+.45*sin(cloth.z*.31-slope*.122);
        vec3 linen=vec3(.244,.212,.168)*(.939-.284*high);
        vec3 accent=mix(vec3(.115,.046,1.004),vec3(.184,.099,.951),p);
        vec3 indoor=linen+accent*(.076+.962*purple)*(.733+.267*high);
        vec3 outside=vec3(.097,.083,.133)+mix(vec3(.086,.522,.726),vec3(.423,.123,.874),p)*(.56+.784*edge+.332*high);
        float above=smoothstep(.22,1.048,cameraPosition.y-14.42);
        float outdoor=max(above,smoothstep(25.8,34.991,max(abs(cameraPosition.x),abs(cameraPosition.z))));
        vec3 colored=mix(indoor,mix(outside,indoor*1.52,reception),outdoor);
        outgoingLight*=mix(vec3(1.),colored,smoothstep(.18,.998,artificial));
     }
     #include <opaque_fragment>`)
 }
 return m
}
