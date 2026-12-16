import * as T from 'three'
import {C,PI,V,type Builder,type Surface} from './build'
import {random} from '../space'
import {islandGround as floor,hotelWings,hotelPier} from '../tidelands'
import {acrossX as X,acrossZ as Z} from '../channel'
import {seaLevel} from '../seafront'
import {groundShade} from './foliage'
import {lamp} from './lanterns'

// A whole bay, including the pale wall, shares one surface. Offset glass
// decals can alternately vanish and reappear at the far side of the bay.
// The instance color stores curtain position, occupancy and opening width.
function rooms(k:Builder){
 return k.b.material('bay-room',()=>{
   const m=new T.MeshLambertMaterial({vertexColors:true})
   const light={value:0}
   k.b.onFrame.push(()=>light.value=.191*k.b.dusk**3+1.241*k.b.night**1.26)
   m.onBeforeCompile=s=>{
     s.uniforms.windowLight=light
     s.vertexShader='varying vec2 grid;\n'+s.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\n grid=uv;')
     s.fragmentShader='varying vec2 grid;uniform float windowLight;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 params=diffuseColor.rgb;
       vec2 d=clamp(fwidth(grid)*.57,vec2(.002),vec2(.78));
       float u=grid.x,v=grid.y;
       float x=abs(u-.5),y=abs(v-.493);
       float edge=params.b*.5;
       float glass=(1.-smoothstep(edge-d.x,edge+d.x,x))*(1.-smoothstep(.413-d.y,.413+d.y,y));
       float join=1.-smoothstep(.012-d.x,.012+d.x,x);
       float frameX=1.-smoothstep(.014-d.x,.014+d.x,abs(x-edge));
       float frameY=1.-smoothstep(.011-d.y,.011+d.y,abs(y-.416));
       float seed=params.r,level=params.g;
       float draw=fract(.633+seed*7.23);
       float left=mix(.04,.95,draw*draw)*edge;
       float right=mix(.13,.83,fract(5.71*level))*edge;
       float curtains=1.-smoothstep(.5-edge+left-d.x,.5-edge+left+d.x,u)
                +smoothstep(.5+edge-right-d.x,.5+edge-right+d.x,u);
       float pleat=.947+.053*cos(146.*u+seed*5.)*(1.-smoothstep(.012,.052,d.x));
       float view=abs(dot(normalize(vViewPosition),normalize(vNormal)));
       float reflection=(1.-view)*(1.-view);
       float openSky=smoothstep(.495-d.y,.653+d.y,v+.14*seed);
       vec3 sky=mix(vec3(.029,.071,.077),vec3(.144,.199,.248),openSky);
       vec3 glassTone=sky*(.47+.43*seed+1.08*reflection);
       vec3 drapes=vec3(.298,.285,.262)*pleat*(.49+seed*.371);
       vec3 interior=mix(glassTone,drapes,curtains*.911);
       vec3 wall=mix(vec3(.557,.517,.473),vec3(.746,.706,.668),seed);
       vec3 glazing=mix(interior,vec3(.216,.258,.278),join*.73);
       vec3 sill=mix(vec3(.057,.101,.124),vec3(.561,.571,.59),v);
       vec3 bay=mix(wall,glazing,glass);
       float trim=max(frameX*glass,frameY*glass);
       float patio=1.-smoothstep(.36-d.y,.36+d.y,v);
       bay=mix(bay,sill,.51*patio);
       float rail=1.-smoothstep(.016-d.y,.016+d.y,abs(v-.47));
       bay=mix(bay,vec3(.531,.527,.505),min(.79,trim+.586*rail));
       diffuseColor.rgb=bay*(.866-.397*pow(v,4.));
       // Seen through a curtain the bedside lamp reads as a soft warm
       // patch. A smaller number of rooms have cool TV light.
       float lampX=.18+.64*fract(level*13.937);
       vec2 delta=vec2(u-lampX,v-.462);
       float pool=1./(1.+32.*dot(delta,delta));
       float shade=mix(.23,.81,curtains*pleat)+.672*pool;
       float opening=glass*(1.-.834*join)*(1.-.925*trim)*(1.-.518*patio)*(1.-.89*rail);
       vec3 glow=seed>.81?vec3(.386,.535,.86):mix(vec3(1.,.511,.19),vec3(1.,.836,.602),seed);
       totalEmissiveRadiance+=windowLight*glow*opening*shade*level*level*.89;
      `)
   }
   return m
 })
}

function row(k:Builder,wing:typeof hotelWings[number]){
 const {x,z,angle,length:l,height:h,depth:d,levels,index,resort}=wing
 const r=random(51083+index*937)
 const c=Math.cos(angle),s=Math.sin(angle)
 const pos=(u:number,v:number,y:number)=>V(x+c*u+s*v,floor+y,z-s*u+c*v)
 const box=(u:number,v:number,y:number,w:number,b:number,a:number,col:number,style:Surface='matte')=>{
   const p=pos(u,v,y)
   k.box(p.x,p.y,p.z,w,b,a,col,style,angle)
 }
 const cream=resort?0xe4e2d9:[0xdbd2bf,0xe6d9ce,0xd1c7b6,0xeee7d7][index%4],white=0xeae7e0
 const story=h/levels,n=Math.max(2,Math.round(l/(resort?2.677:2.943)))
 const unit=l/n,balcony=resort?.876:.481
 const flat=resort&&index===4
 const facade=rooms(k)
 const window=random(42307+index*1803)
 const tint=(span:number)=>{
   const seed=window(),occupied=window(),intensity=window()
   const level=occupied<(resort?.43:.308)?.38+.62*intensity:.102*intensity
   return C(0).setRGB(seed,level,span)
 }
 groundShade(k,x,floor+.043,z,1.17*l,d*1.287,angle)
 const core=flat?0:1.21
 box(0,0,(h-.193)/2,l-core,h+.05,d-core,cream)
 box(0,0,.025,l+.081,.157,d+.057,resort?0x847f76:0xa6977b)
 box(0,0,h-.121,l+.238,.223,d+balcony*2+.074,white)
 box(0,0,h+.012,l-.182,.106,d-.125,flat?0xd9d5cb:0x838686)
 const sheet=l*.418
 for(const side of [-1,1]){
   box(0,side*(d/2-.06),h+.065,l+.028,.311,.17,white)
   box(side*(l/2-.074),0,h+.065,.174,.311,d,white)
   if(resort&&!flat){
     box(side*(l/2-.097),0,h*.502,.239,h+.18,d+balcony*2,cream)
     box(0,d*.366*side,h-.081,l+.117,.283,d*.322,0x596a70)
     box(0,side*(d*.5+.221),h-.337,l+.138,.266,1.007,0xdedcd5)
   }
   if(flat)continue
   for(let i=0;i<=n;i++){
     const u=(i-n*.5)*unit
     const bay=i>0&&i<n
     box(u,side*(d*.5+balcony*.492),h*.477,bay?(resort?.143:.205):.183,h*.962,balcony+.061,cream)
   }
   for(let j=0;j<levels;j++){
     const y=story*(j+.019)
     box(0,side*(d*.5+balcony*.516),y+.069,l+.146,.151,balcony+.258,white)
     box(0,side*(d*.5+balcony*.997),y+.833,l+.015,.057,.078,0x625e57)
     for(let i=0;i<n;i++){
       const u=(i+.5-n*.5)*unit,corner=i===0||i===n-1
       const w=(resort?.94:corner?.55:.812)*unit
       const p=pos(u,side*d*.5,story*(j+.5))
       k.panel(p.x,p.y,p.z,unit,story,facade,angle+(side===1?0:PI),0,tint(w/unit))
       if(j>0&&(resort||!corner)){
          box(u,side*(d*.5+balcony*.983),y+.396,unit-.121,.491,.086,r()<.76?0x57727a:0x485c62)
       }
     }
   }
   const count=Math.max(2,Math.round(d/2.84))
   for(let j=0;j<levels;j++)for(let i=0;i<count;i++){
     const u=(i+.5-count*.5)*d/count
     const p=pos(side*l*.5,u,story*(j+.5))
     if((index+i)%3===2)k.panel(p.x,p.y,p.z,d/count,story,'matte',angle+side*PI/2,0,cream)
     else k.panel(p.x,p.y,p.z,d/count,story,facade,angle+side*PI/2,0,tint(.521))
   }
 }
 for(let j=0;j<(flat?5:2);j++){
    const a=(2*r()-1)*sheet,b=(r()-.5)*d*.666
    box(a,b,h+.195,.84+r(),.284,.75+.6*r(),0xc1bfb7)
 }
 if(flat)box(-1,.217,h+.436,l*.287,.653,d*.231,white)
 if(index<12&&index%3===0)for(const t of [-.329,.329]){
   const p=pos(l*t,d*.5+balcony+.294,.34)
   lamp(k,p.x,p.y,p.z,0xffd49e,9.62,6.73,-.213,.114)
 }
}

function hotelWharf(k:Builder){
 const colors=[0x9e9178,0x9ea1a1,0xb1a896]
 for(let j=1;j<hotelPier.length;j++){
   const from=hotelPier[j-1],to=hotelPier[j],dx=to.x-from.x,dz=to.z-from.z
   const angle=-Math.atan2(dz,dx),len=Math.hypot(dx,dz)
   const w=j===3?4.263:j===2?1.689:2.268
   const mid=(t:number,a:number,b:number)=>V(from.x+dx*t+Math.sin(angle)*a,from.y+(to.y-from.y)*t+b,from.z+dz*t+Math.cos(angle)*a)
   const p=mid(.5,0,-.084)
   k.box(p.x,p.y,p.z,len+.17,.322,w,colors[j-1],'matte',angle,0,Math.atan2(to.y-from.y,len))
   const n=j===2?9:j===3?4:5
   for(const side of [-1,1]){
     const rail=side*(w*.5-.094)
     if(j<3)for(const h of [.441,.886])k.beam(mid(0,rail,h),mid(1,rail,h),.049,0xc2c5bb,'matte',4)
     for(let q=0;q<=n;q++){
       const foot=mid(q/n,rail,0)
       if(j!==2||q===0||q===n){
         k.pole(foot.x,seaLevel+1.17,foot.z,.135,2.584,0x4a4440,'matte',6)
         k.pole(foot.x,seaLevel+2.535,foot.z,.144,.173,0xe4d8b8,'matte',6,.041)
       }else k.pole(foot.x,foot.y+.487,foot.z,.053,.951,0xc5c2bd,'matte',4)
     }
     if(j===2)for(const c of [-1,1]){
       const base=mid(.58,rail+c*.12,0)
       k.box(base.x,base.y-.109,base.z,len*.729,.474,.19,0x818b8a,'metal',angle,0,Math.atan2(to.y-from.y,len))
     }
   }
 }
}

export function resort(k:Builder){
 for(const w of hotelWings)row(k,w)
 // Single-storey villas behind the western curve of the public path.
 const units=[[-426,-1317],[-449,-1336],[-461,-1356],[-486,-1377],[-457,-1391],[-415,-1377],[-392,-1364],[-406,-1331]]
 for(const [j,[x,z]] of units.entries()){
   const d=8.431,w=9.77,y=floor+2.58,yaw=[.43,-.468,.686,.497,-.445,.358,.617,.141][j]
   k.box(X(x),floor+1.226,Z(z),w,2.643,d,0xdfcebb,'matte',yaw)
   const point=(u:number,v:number,b:number)=>V(X(x)+Math.cos(yaw)*u+Math.sin(yaw)*v,y+b,Z(z)+Math.cos(yaw)*v-Math.sin(yaw)*u)
   for(const s of [-1,1]){
     k.patch(1,1,(u,v)=>point((u-.5)*(w+.744-v*6.7),s*(d+.76)*(1-v)*.5,v*1.70),()=>C(0x6a6158),'leaves')
     k.patch(1,1,(u,v)=>point(s*((w+.744)*.5-v*3.35),(u-.5)*(d+.76)*(1-v),v*1.7),()=>C(0x766a60),'leaves')
     const p=point(0,s*(d*.5+.026),-1.2)
     k.panel(p.x,p.y,p.z,w*.634,1.744,rooms(k),yaw+(s===1?0:PI),0,C(0).setRGB(.68,.374,.889))
   }
 }
 hotelWharf(k)
}
