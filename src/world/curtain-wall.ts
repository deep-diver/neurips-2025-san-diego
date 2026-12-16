import * as T from 'three'
import {type Building,PI} from './build'
import {daylightUniforms} from './sky'
import {levelHeight,cityOffsetX,cityOffsetZ} from '../grand'
import {seaLevel} from '../seafront'
import outlines from '../../content/downtown.json'

// A cylindrical depth / elevation field, rasterised at the tower from the
// neighbouring building footprints. The oblique ray reflected by each pane
// samples the field at the pane's own height, including the curved facades.
// No copies of the crowd, the moving camera, or the rest of the scene.
const angularSamples=2048
type Outline=[number,[number,number][],number,number]
type Landmark=[number,number,number,number,number]
function panorama(x:number,z:number,landmarks:Landmark[]){
 const rays=new Uint8Array(angularSamples*4)
 const gradients=new Float32Array(angularSamples)
 const column=(dx:number,dz:number,h:number,id:number)=>{
   const i=Math.round(Math.atan2(dx,-dz)*angularSamples/(2*PI))&(angularSamples-1)
   const d=Math.hypot(dx,dz)
   if(d<6||d>965||gradients[i]>h/d)return
   gradients[i]=h/d
   rays[i*4]=Math.min(255,Math.round(d/3.811))
   rays[i*4+1]=Math.min(255,Math.round(h*2))
   rays[i*4+2]=id&255
   rays[i*4+3]=Math.min(255,Math.floor(182+42*Math.sin((id+dx*.046)*1.06)))
 }
 const trace=(ring:number[][],h:number,id:number)=>{
   for(let i=0;i<ring.length;i++){
     const [px,pz]=ring[i],[qx,qz]=ring[i?i-1:ring.length-1]
     const a=px-x,b=pz-z,c=qx-x,d=qz-z
     const width=Math.abs(Math.atan2(a*d-b*c,a*c+b*d))
     const n=Math.ceil(width*(angularSamples/PI))+1
     for(let j=0;j<=n;j++){
       const t=j/n
       column(a+(c-a)*t,b+(d-b)*t,h,id)
     }
   }
 }
 for(const [seed,ring,y] of outlines as Outline[]){
    trace(ring.map(([u,v])=>[u-cityOffsetX,v+cityOffsetZ]),y-levelHeight-seaLevel,seed)
 }
 for(const [i,[cx,cz,w,d,h]] of landmarks.entries()){
  if(Math.hypot(cx-x,cz-z)<19)continue
  trace([[cx-w/2,cz-d/2],[cx+w/2,cz-d/2],[cx+w/2,cz+d/2],[cx-w/2,cz+d/2]],h,153+i*3)
 }
 const map=new T.DataTexture(rays,angularSamples,1,T.RGBAFormat)
 map.wrapS=T.RepeatWrapping;map.needsUpdate=true
 return map
}

export function curtainWall(b:Building,key:string,site:[number,number],landmarks:Landmark[],bays:number,floors:number,clear=false){
 return b.material('curtain-'+key,()=>new T.ShaderMaterial({
  uniforms:{
   ...T.UniformsUtils.clone(T.UniformsLib.fog),...daylightUniforms(b),
   towerMap:{value:panorama(...site,landmarks)},
   grid:{value:new T.Vector2(bays,floors)},
   clearGlass:{value:Number(clear)}
  },
  side:T.DoubleSide,fog:true,
  vertexShader:`
   #include <fog_pars_vertex>
   varying vec3 P, N;
   varying vec2 pane;
   uniform vec2 grid;
   void main(){
      P=(modelMatrix*vec4(position,1.)).xyz;
      N=normalize(mat3(modelMatrix)*normal);
      pane=uv*grid;
      vec4 mvPosition=viewMatrix*vec4(P,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   uniform sampler2D towerMap, skyMap;
   uniform float late, stretch, turn,clearGlass,night;
   uniform vec3 sun;
   varying vec3 P,N;
   varying vec2 pane;
   float rand(vec2 p){
     vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
     a+=dot(a,a.yzx+33.33);
     return fract((a.x+a.y)*a.z);
   }
   void main(){
     vec3 n=normalize(N);
     vec2 fw=max(fwidth(pane),vec2(.0001)),coord=fract(pane);
     vec2 id=floor(pane);
     float room=rand(floor(id*vec2(.3333333,1.))+.035);
     float r=rand(id+11.73);
     float dist=length(cameraPosition-P);
     vec3 v=(cameraPosition-P)/dist;
     n.y+=.0047*(r-.53)+.0061*(coord.y-.5);
     n.xz+=vec2(-n.z,n.x)*.008*(rand(vec2(id.x,13.23))-.5);
     n=normalize(n);
     vec3 ray=reflect(-v,n);
     float a=atan(ray.x,-ray.z)*.15915494;
     float el=asin(clamp(ray.y,-1.,1.));
     float hor=max(.002,.63661977*(el+(stretch-1.)*el*(1.-smoothstep(.63,1.54,el))));
     vec2 q=vec2(a+turn,hor);
     vec3 hdr=(exp2(textureLod(skyMap,q,2.15).rgb*7.96875)-1.)/24.;
     vec3 sky=mix(hdr*vec3(.78,.99,1.35),hdr*vec3(1.12,.752,.682),late);
     sky=mix(sky,mix(vec3(.49,.68,.87),vec3(1.55,.685,.384),late),.24*(1.-smoothstep(-.03,.34,el)));
     vec4 mask=texture2D(towerMap,vec2(a,.5));
     float h=P.y+13.38+ray.y*mask.r*971.805/max(.001,length(ray.xz));
     float high=mask.g*127.5;
     float street=mask.b*127.;
     vec3 other=mix(vec3(.051,.112,.145),vec3(.36,.297,.251),fract(street));
     float lights=step(.31,fract(h*.486+street));
     other=mix(other,vec3(.031,.051,.066),lights*.482);
     other*=mask.a*(.8+.29*fract(street*4.8));
     other=mix(sky*.68,other,.854);
     other=mix(other,other*vec3(1.24,.61,.45),late);
     sky=mix(sky,other,(1.-smoothstep(high-.6,high+.6,h))*step(.002,mask.r));
     float spec=max(.0,dot(ray,sun));
     float shimmer=(pow(spec,291.)*.73+pow(spec,6523.)*14.3);
     sky+=shimmer*mix(vec3(1.,.978,.777),vec3(1.,.53,.248),late);
     if(night>.0){
       float dark=smoothstep(.616,.99,night);
       vec3 remainingLight=mix(vec3(.202,.281,.564),vec3(.024,.035,.096),dark);
       vec3 streetlights=vec3(.017,.017,.018)*pow(1.-smoothstep(.0,.28,el),2.);
       sky=mix(sky*vec3(.242,.338,.571),hdr*remainingLight+streetlights,dark);
     }
     vec3 tint=mix(vec3(.139,.223,.331),vec3(.246,.366,.397),clearGlass);
     vec3 col=sky*tint*(.713+.385*r+.326*room);
     float cosEye=abs(dot(v,n));
     col*=.883+.716*pow(1.-cosEye,4.);
     // Alternate drawn curtains, spandrel glass, frame caps and lights.
     float cabin=smoothstep(.727,.843,room)*(.58+.32*rand(id));
     float draw=1.-smoothstep(.424,.483,abs(coord.x-.5));
     col+=vec3(.069,.073,.061)*cabin*draw;
     float warm=smoothstep(.756,.851,room)*smoothstep(.163,.605,r)*late*late;
     col+=vec3(.516,.262,.097)*warm*draw;
     if(night>.0){
        float group=rand(floor(id*vec2(.5,1.))+vec2(2.312,7.713));
        float lit=smoothstep(.453,.691,group);
        float ceiling=1.-smoothstep(.28-fw.y*.43,.34+fw.y*.41,coord.y);
        float curtains=1.-.72*smoothstep(.63,.775,r);
        vec3 temperature=mix(vec3(1.,.542,.239),vec3(.797,.879,1.),smoothstep(.79,.99,room));
        vec3 light=temperature*(.151+.72*pow(group,5.)+ceiling*.347);
        col+=light*lit*night*curtains*mix(draw,1.,smoothstep(.174,.683,fw.x));
     }
     float wy=min(.34,fw.y*.56);
     float apron=mix(.353,.141,clearGlass);
     float band=1.-smoothstep(apron-wy,apron+wy,coord.y);
     col=mix(col,col*.193+vec3(.005,.008,.011),mix(band,apron,smoothstep(.22,.71,fw.y)));
     vec2 seam=min(coord,1.-coord);
     vec2 width=mix(vec2(.036,.010),vec2(.034,.027),clearGlass);
     vec2 edge=1.-smoothstep(width-.5*fw,width+.5*fw,seam);
     edge=mix(edge,width*2.,smoothstep(vec2(.262),vec2(1.),fw));
     col=mix(col,mix(vec3(.02,.034,.05),vec3(.239,.26,.272),clearGlass)*(1.-.691*night),max(edge.x,edge.y));
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     #include <fog_fragment>
   }`
 }))
}
