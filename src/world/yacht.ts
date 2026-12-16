import * as T from 'three'
import {V,C,PI,texture,painter,type Builder,type Building,type Paint} from './build'
import {longBerths,type Berth} from '../berths'
import {seaLevel as sea} from '../seafront'
import {daylightUniforms} from './sky'
import {lamp} from './lanterns'
import type {Footprints} from './water'

// Assemble each near-shore yacht into one indexed draw. Use the same hull
// stations for deck edges, portlights, scuppers, cleats, fenders and lifelines.
const ivory=0xf3f0e8,silver=0xb6b5af,teak=0xc89a68,glass=0x183140,
 steel=0x898e93,navy=0x162c43,shade=0x605140,grille=0x2b3134
const paints=[0x163c40,0xf5f5f2,navy,0xe8edf0,0x283445,0xf0ece1]
const canvas=[0x263d3b,0x374257,0x9c663b,0xd5a76a,0xd7cfb3,0x316476]
const enamel=0,pane=1,planks=2,chrome=3,upholstery=4,led=5,type=6
type Vec=T.Vector3
const Y=V(0,1,0)
const norm=(f:number)=>Math.min(1,Math.max(0,f))
const smooth=(v:number)=>{const t=norm(v);return t*t*(3-2*t)}

class Yard{
 private coords:number[]=[]
 private albedo:number[]=[]
 private traits:number[]=[]
 private main:number[]=[]
 private finish:number[]=[]
 private color=C(0)
 detail=false
 grid(n:number,m:number,point:(u:number,v:number)=>Vec,col:Paint,surface=enamel,row=0){
   const offset=this.coords.length/3,c=this.color.set(col)
   const indices=this.detail?this.finish:this.main
   for(let j=0;j<=m;j++){
     for(let i=0;i<=n;i++){
        const p=point(i/n,j/m)
        this.coords.push(p.x,p.y,p.z)
        this.albedo.push(c.r,c.g,c.b)
        this.traits.push(surface,i/n,(row+j/m)/9)
        if(i&&j){
          const a=offset+j*(n+1)+i
          indices.push(a-n-2,a-n-1,a,a,a-1,a-n-2)
        }
     }
   }
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,col:Paint,s=enamel,angle=0,bank=0){
   const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(bank,0,angle,'ZXY')).scale(V(w,h,d)).setPosition(x,y,z)
   const p=(u:number,v:number,q:number)=>V(u-.5,v-.5,q-.5).applyMatrix4(m)
   for(let a=0;a<=1;a++){
     const f=(u:number)=>a?u:1-u
     this.grid(1,1,(u,v)=>p(f(u),v,a),col,s)
     this.grid(1,1,(u,v)=>p(a,f(u),v),col,s)
     this.grid(1,1,(u,v)=>p(v,a,f(u)),col,s)
   }
 }
 tube(a:Vec,b:Vec,r:number,col:Paint,s=chrome,n=6,rt=r){
   const d=b.clone().sub(a).normalize()
   const up=Math.abs(d.y)>.93?V(1,0,0):Y
   const x=d.clone().cross(up).normalize(),z=d.clone().cross(x)
   this.grid(n,1,(u,v)=>{
     const w=r+(rt-r)*v
     return a.clone().lerp(b,v).addScaledVector(x,w*Math.cos(PI*2*u)).addScaledVector(z,w*Math.sin(PI*2*u))
   },col,s)
 }
 oval(x:number,y:number,z:number,w:number,h:number,d:number,col:Paint,s=enamel,n=12){
   this.grid(n,6,(u,v)=>{
      const phi=u*2*PI,theta=(v-.5)*PI,r=Math.cos(theta)
      return V(x+Math.sin(phi)*r*w,y+h*Math.sin(theta),z+Math.cos(phi)*r*d)
   },col,s)
 }
 mesh(k:Builder,index:number,berth:Berth){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.coords,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.albedo,3))
    geo.setAttribute('finish',new T.Float32BufferAttribute(this.traits,3))
    geo.setIndex(this.main.concat(this.finish))
    geo.computeVertexNormals();geo.computeBoundingSphere()
    const boat=k.object(new T.Mesh(geo,yachtMaterial(k.b)))
    boat.name='Fifth Avenue • '+berth.name
    const {x,z,yaw}=berth,phase=index*7.838
    const reduced=this.main.length,full=reduced+this.finish.length
    boat.position.set(x,sea,z);boat.rotation.set(0,yaw,0,'YXZ')
    k.b.onFrame.push((time,cam)=>{
       const near=(cam.position.x-x)**2+(cam.position.z-z)**2<(k.b.ultra?125:76)**2
       geo.setDrawRange(0,near?full:reduced)
       const t=time+phase
       boat.position.y=sea+.028*Math.sin(t*1.317)+.018*Math.sin(1.809*t)
       boat.rotation.x=.01*Math.cos(t*.748)+.0036*Math.sin(t*1.774)
       boat.rotation.z=.0025*Math.sin(t*.813)
    })
 }
}

function yachtMaterial(b:Building){
 return b.material('fifth-yachts',()=>{
  const names=texture(painter(1024,1440,(c,w)=>{
    c.fillStyle='#f4f0e7';c.fillRect(0,0,w,1440)
    for(const [i,boat] of longBerths.entries()){
       c.setTransform(1,0,0,1,0,i*160)
       c.textAlign='center';c.fillStyle='#1a242a'
       c.font='bold 88px Georgia,serif';c.fillText(boat.name.split('').join(' '),w/2,92,966)
       c.font='bold 31px Arial';c.fillText('S A N   D I E G O',w/2,139)
    }
  }))
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.342,metalness:.058,envMapIntensity:1.63,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    const u=daylightUniforms(b)
    Object.assign(s.uniforms,{names:{value:names},marineSky:u.skyMap,heading:u.turn,twilight:u.late,winNight:u.night,sunPos:u.sun})
    const parts='varying vec3 vFinish,vBoard;\n'
    s.vertexShader='attribute vec3 finish;\n'+parts+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vFinish=finish;vBoard=position;
    `)
    s.fragmentShader=parts+`
      uniform sampler2D names,marineSky;
      uniform float winNight,twilight,heading;
      uniform vec3 sunPos;
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float id=floor(vFinish.x+.5);
      float glass=1.-step(.5,abs(id-1.));
      float rail=1.-step(.5,abs(id-3.));
      if(id==2.){
        vec2 tc=vBoard.xz*vec2(1./2.04,9.6);
        tc.x+=mod(floor(tc.y),4.)*.2296;
        vec2 edge=.5-abs(fract(tc)-.5);
        vec2 aa=max(fwidth(tc)*.72,vec2(.0001));
        vec2 gap=1.-smoothstep(vec2(0.),aa+vec2(.001,.03),edge);
        float split=max(gap.x*(1.-smoothstep(.006,.059,aa.x)),gap.y*(1.-smoothstep(.103,.54,aa.y)));
        float grain=.977+.039*sin(tc.x*8.3+tc.y*76.+sin(tc.x*7.)*.23);
        diffuseColor.rgb*=grain*(.94+.06*sin(floor(tc.y)*.89))*(1.-.614*split);
      }
      if(id==6.)diffuseColor.rgb=texture2D(names,vec2(vFinish.y,1.-vFinish.z)).rgb;
      float patina=1.-smoothstep(.04,.714,vBoard.y);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.597,.631),patina);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.091,glass+rail);
      if(id==2.||id==4.)roughnessFactor=.758;
    `).replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor=clamp(metalnessFactor+.71*rail+.189*glass,0.,.938);
    `).replace('#include <opaque_fragment>',`
      if(rail+glass>.5){
        vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float angle=atan(r.x,-r.z);
        vec2 skyUV=vec2(angle*.15915494+heading,max(.002,asin(clamp(r.y,-1.,1.))*.63661977));
        vec3 hdr=(exp2(textureLod(marineSky,skyUV,1.72).rgb*7.96875)-1.)/24.;
        float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        float line=.03+.018*cos(angle*35.)+.012*sin(angle*19.);
        float shore=smoothstep(-.024,.018,r.y)*(1.-smoothstep(line,line+.018,r.y));
        vec3 tint=mix(vec3(.024,.11,.178),hdr,smoothstep(-.149,.137,r.y));
        tint*=mix(vec3(.831,.972,1.04),vec3(1.119,.683,.443),twilight);
        float glint=pow(max(0.,dot(r,sunPos)),582.);
        outgoingLight+=((1.-.871*shore)*tint*(.09+rim*.329+rail*.425)+vec3(1.,.874,.651)*glint*2.41)*(1.-.943*winNight);
        float blinds=.74+.26*smoothstep(.05,.25,abs(fract(vBoard.x*1.367)-.5));
        float light=step(.061,diffuseColor.g);
        outgoingLight+=vec3(.613,.307,.124)*glass*winNight*(.031+light*.761)*blinds;
      }
      if(id==5.)outgoingLight+=vec3(1.,.763,.513)*(.321+3.528*winNight);
      #include <opaque_fragment>
    `)
  }
  return m
 })
}

function fairedHull(k:Yard,b:Berth,index:number){
 const l=b.length,w=b.width/2,high=1.183+l*.032
 const paint=paints[index]
 const accent=paint===navy||index===0?0xe0ddcf:0x263945
 const top=(u:number)=>high+.045*Math.cos(u*PI*2)+.047*l*u**5
 const width=(u:number)=>w*(.996-.115*(1-u)**3)*Math.sqrt(Math.max(.00017,1-u**4.7))
 const nose=(u:number,v:number)=>(u-.5)*l-.057*l*u**4*(1-v)+.032*l*(1-v)*(1-u)**5
 const side=(u:number,v:number,s:number,off=0)=>{
    const a=.795+.205*(1-(1-norm(v))**2)-.35*norm(-v)
    return V(nose(u,v),v*top(u),s*(width(u)*a+off))
 }
 const deck=(u:number,v:number,y=0)=>side(u,1,v).add(V(0,y))
 const foot=(u:number)=>.711+(high-.711)*smooth((u-.005)/.109)
 // Continuous colour bands and an inset stern platform.
 for(const s of [-1,1]){
   const strake=(a:number,d:number,col:number,n=1)=>{
     k.grid(44,n,(u,v)=>side(u,(a+(d-a)*v)*foot(u)/high,s),col)
   }
   strake(-.409,.067,0x192932)
   strake(.067,.088,accent)
   strake(.088,.142,paint)
   strake(.142,.162,accent)
   strake(.162,.947,paint,5)
   strake(.947,.983,accent)
   strake(.983,1,ivory)
   k.grid(6,1,(u,v)=>side(0,v*.711/high,s*u),paint)
   // Dark inlaid glazing with an alloy surround, faired into the hull.
   for(let i=0;i<(l>25?6:4);i++){
     const a=.229+.087*i
     const window=(u:number,v:number,f:number)=>{
       const rounded=.05+.95*Math.sqrt(Math.max(0,1-(2*u-1)**8))
       const span=(.035+.004*(index%2))*f
       return side(a+span*(2*u-1),.584+rounded*f*(v-.5)*.181,s,.026*f)
     }
     k.grid(14,1,(u,v)=>window(u,v,1.078),silver,chrome)
     k.grid(14,1,(u,v)=>window(u,v,1).add(V(0,0,s*.008)),glass,pane)
   }
   k.detail=true
   for(const u of [.173,.787,.833]){
      const a=side(u,.858,s,.03),p=a.clone().add(V(0,0,.016*s))
      k.oval(a.x,a.y,a.z,.196,.092,.057,silver,chrome)
      k.oval(p.x,p.y,p.z,.158,.076,.064,grille)
   }
   const anchor=side(.904,.596,s,.005)
   k.box(anchor.x,anchor.y,anchor.z,.218,.542,.227,steel,chrome,-.481)
   k.tube(anchor.clone().add(V(-.243,-.15,s*.082)),anchor.clone().add(V(.481,-.142,-s*.07)),.06,silver)
   k.detail=false
 }
 // The centre of the bathing platform and its side flights lead up
 // to the sheltered aft saloon. The name is typeset on the transom.
 k.grid(10,2,(u,v)=>V(l*(-.5+u*.133),.723,(v*2-1)*width(u*.13)*.938),teak,planks)
 k.grid(1,1,(u,v)=>V(-.5*l,.584+.139*v,w*(2*u-1)*.829),ivory)
 for(const s of [-1,1])k.grid(10,1,(u,v)=>V(l*(-.5+u*.119),.584+.139*v,s*.938*width(.117*u)),paint)
 k.grid(7,3,(u,v)=>V(l*(-.386+v*.025),.685+(high-.674)*v,(u*2-1)*w*.927),paint)
 k.box(-.389*l,(.704+high)*.5,0,.032*l,high-.68,w*1.079,ivory)
 k.box(-.393*l,high-.034,0,.031*l,.071,w*1.083,teak,planks)
 k.box(-.405*l,high-.776,0,.024,.017,w*.978,silver,chrome)
 k.grid(1,1,(u,v)=>V(-.405*l-.012,high-.766+(1-v)*.577,(u-.5)*w*.954),ivory,type,index)
 k.grid(47,2,(u,v)=>deck(.12+u*.88,(2*v-1)*.985,.015),teak,planks)
 for(const s of [-1,1]){
   k.grid(42,1,(u,v)=>deck(.115+.885*u,s*(.927+.073*v),.028),ivory)
   const steps=Math.max(6,Math.round((high-.69)/.18))
   for(let j=0;j<steps;j++){
      const x=l*(-.465+.106*(j+.5)/steps),y=.714+(high-.704)*(j+1)/steps
      const h=y-.675
      k.box(x,.679+h/2,w*.723*s,l*.109/steps,h,w*.266,ivory)
      k.box(x,y+.01,w*.723*s,l*.106/steps,.026,w*.251,teak,planks)
   }
   for(const m of [.59,.884]){
     const x=-.46*l,z=w*m*s
     k.tube(V(x,.722,z),V(x,1.418,z),.034,silver)
     k.tube(V(x,1.421,z),V(x+.106*l,high+.74,z),.032,silver)
     k.tube(V(x+.106*l,high+.74,z),V(x+.106*l,high+.005,z),.034,silver)
   }
   const n=Math.ceil(.865*l/1.47)
   const point=(i:number,y:number)=>deck(.124+.876*i/n,s*.969,y)
   for(let j=0;j<n;j++){
      k.tube(point(j,0),point(j,.904),.029,silver)
      k.tube(point(j,.906),point(j+1,.906),.039,index%3===1?teak:silver,index%3===1?enamel:chrome)
      k.detail=true
      for(const h of [.298,.633])k.tube(point(j,h),point(j+1,h),.013,silver,chrome,5)
      k.detail=false
   }
   k.tube(point(0,.906),deck(.124,s*.65,.906),.035,silver)
   k.tube(deck(.124,s*.65,.006),deck(.124,s*.65,.906),.034,silver)
   const cleat=(u:number)=>{
     const q=deck(u,.863*s,.192)
     k.tube(q.clone().add(V(-.189,0,0)),q.clone().add(V(.189,0,0)),.039,silver)
     for(const i of [-1,1])k.tube(q.clone().add(V(.086*i,-.192)),q.clone().add(V(.086*i,0)),.041,steel)
     return q
   }
   for(const u of [.157,.498,.827])cleat(u)
   for(const i of [.21,.38,.572,.699]){
      const p=deck(i,s,0)
      const x=p.x,z=p.z+s*.176,y=p.y-1.181
      const hue=index%2===0?0xeee9e2:navy
      k.tube(deck(i,s*.968,.845),V(x,y+.39,z),.012,shade,upholstery,5)
      k.tube(V(x,y-.392,z),V(x,y+.388,z),.152,hue,enamel,8)
      for(const a of [-1,1])k.oval(x,y+.388*a,z,.152,.129,.152,hue,enamel,8)
      k.tube(V(x,y+.227,z),V(x,y+.296,z),.154,accent,enamel,8)
   }
 }
 k.tube(deck(1,0,0),deck(1,0,.903),.042,silver)
 return {high,deck}
}

function cabin(k:Yard,x0:number,x1:number,deck:number,h:number,beam:number,shape:number,shadeTint:number){
 // Curved windscreen with a rear rake at the wheelhouse. A separate
 // perimeter keeps the bay and the reflectors visible around each mullion.
 const sweep=(u:number,d:number)=>{
   const a=(u-.5)*PI
   const reach=beam*(.589+.232*shape)
   return V(x1+Math.cos(a)*reach-h*(.248+.154*shape)*d,deck+h*d,
      Math.sin(a)*beam*(1-.09*d))
 }
 const end=(d:number,s:number)=>V(x0-.331*d,deck+h*d,s*beam*(1-.09*d))
 const side=(u:number,d:number,s:number)=>end(d,s).lerp(sweep(s<0?0:1,d),u)
 const base=(a:number,b:number,c:number)=>{
   k.grid(21,1,(u,v)=>sweep(u,a+v*(b-a)),c)
   for(const s of [-1,1])k.grid(1,1,(u,v)=>side(u,a+v*(b-a),s),c)
   k.grid(1,1,(u,v)=>end(a+v*(b-a),2*u-1),c)
 }
 const lower=shape===0?.233:.293
 base(0,lower,ivory)
 base(lower,.835,0x132631)
 base(.835,.948,ivory)
 base(.948,1,0xbcc3c4)
 const n=Math.max(4,Math.ceil((x1-x0)/1.69))
 for(const s of [-1,1]){
   for(let i=0;i<n;i++){
      const q=(u:number,v:number)=>side((i+.032+u*.946)/n,lower+.04+v*(.742-lower),s).add(V(0,0,s*.027))
      k.grid(1,2,q,(i+shape)%4===2?0x46605d:glass,pane)
      const a=side(i/n,lower,s),b=side(i/n,.848,s)
      for(const p of [a,b])p.z+=s*.045
      k.tube(a,b,.031,steel)
      if(i>0&&i<n-1&&i%4===0)k.tube(a,b,.153,ivory,enamel,8)
   }
 }
 // Curved nose windscreens and end doors.
 const count=beam>2.627?9:7
 for(let j=0;j<count;j++){
   const q=(u:number,v:number)=>{
      const t=(j+.028+u*.944)/count
      return sweep(t,lower+.032+v*(.768-lower)).add(V(Math.sin(t*PI)*.022,0,-Math.cos(t*PI)*.023))
   }
   k.grid(4,1,q,glass,pane)
   k.tube(q(0,0),q(0,1),.027,j%2?silver:grille)
 }
 for(let i=0;i<4;i++){
   const panel=(u:number,v:number)=>end(.047+v*.813,-.948+.474*(i+.057+u*.89)).add(V(-.018,0,0))
   k.grid(1,1,panel,i===1||i===2?0x446360:0x233848,pane)
   if(i===1||i===2)k.tube(panel(i===1?.94:.05,.341).add(V(-.057)),panel(i===1?.94:.05,.622).add(V(-.057)),.024,silver)
 }
 // Swept roof with a thin contrasting lip.
 const y=deck+h
 for(const s of [-1,1]){
    if(s===1)k.grid(16,1,(u,v)=>sweep(u,.976).add(V(.259*Math.sin(u*PI),.023+v*.164,-.122*Math.cos(u*PI))),shadeTint)
    if(s===1)k.grid(16,1,(u,v)=>sweep(u,.976).add(V(.259*Math.sin(u*PI),.187,-.122*Math.cos(u*PI))).lerp(V(x1-h*.51,y+.12,0),v),ivory)
    const back=x0-.486
    k.tube(V(back,y-.04,s*beam*.99),V(x1-.183*h,y-.04,s*beam*.99),.081,ivory,enamel,7)
 }
 k.box((x0+x1)/2-.324,y-.003,0,x1-x0+.387,.204,beam*2.056,ivory)
}

function lounge(k:Yard,x:number,y:number,z:number,w:number,tint:number){
 k.box(x,y+.182,z,.716,.382,w,ivory)
 k.box(x-.031,y+.573,z,.132,.643,w,tint,upholstery,-.176)
 for(const side of [-1,1])k.box(x+.127,y+.342,z+side*(w/2-.078),.801,.702,.156,ivory)
 const n=Math.ceil(w/.882)
 for(let i=0;i<n;i++){
    const p=z+(i+.5-n/2)*(w-.281)/n
    k.box(x+.163,y+.441,p,.623,.163,(w-.327)/n-.007,tint,upholstery)
    k.box(x+.004,y+.742,p,.16,.449,(w-.327)/n-.009,tint,upholstery,.087)
 }
}
function upperDeck(k:Yard,b:Berth,index:number,y:number,level:number){
 const l=b.length,beam=b.width*(level===0?.416:.347)
 const start=level===0?-.362*l:-.257*l,end=level===0?.157*l:.106*l
 const h=level? .227:.292
 const at=(u:number,v:number)=>V(start+(end-start)*u,y,beam*v)
 k.box((start+end)/2,y-.5*h,0,end-start,h,beam*2,ivory)
 k.box((start+end)/2,y+.008,0,end-start-.041,.023,beam*1.96,teak,planks)
 for(const s of [-1,1]){
   const n=Math.ceil((end-start)*.682)
   k.box((start+end)/2,y-h*.931,s*beam,end-start,.039,.087,0x77818a,chrome)
   for(let j=0;j<=n;j++){
      const p=at(j/n,s*.971)
      k.tube(p,p.clone().add(V(0,.865)),.025,silver)
      if(j===n)break
      const q=at((j+1)/n,s*.971)
      k.tube(p.clone().add(V(0,.867)),q.clone().add(V(0,.867)),.042,teak,enamel)
      k.detail=true
      k.tube(p.clone().add(V(0,.437)),q.clone().add(V(0,.437)),.0135,steel)
      k.detail=false
   }
 }
 for(const x of [start,end]){
   const aft=x===start
   for(let i=-3;i<=3;i++){
      const p=V(x,y,i/3*.969*beam)
      k.tube(p,p.clone().add(V(0,.87)),.024,silver)
   }
   for(const h of [.413,.871]){
      k.tube(V(x,y+h,-.971*beam),V(x,y+h,.971*beam),h>.5?.038:.019,aft?teak:silver,aft?enamel:chrome)
   }
 }
 const seats=Math.min(3.2,beam*1.33)
 lounge(k,start+.592,y,0,seats,canvas[index])
 const table=start+1.782
 k.tube(V(table,y),V(table,y+.637),.051,silver)
 k.oval(table,y+.671,0,.419,.043,seats*.372,teak,planks)
 for(const s of [-1,1]){
    const z=s*beam*.904
    k.tube(V(start+.594,y-.267,z),V(start+1.337,y-2.577,z),.133,ivory,enamel,9,.183)
    k.oval(start+.989,y-h-.004,z*.814,.092,.018,.092,0xfff2dc,led)
 }
}
function aerials(k:Yard,x:number,y:number,beam:number,tint:number){
 const crown=V(x-.48,y+1.397,0)
 k.tube(V(x,y,0),crown,.309,ivory,enamel,12,.219)
 k.tube(crown,crown.clone().add(V(0,2.381,0)),.051,ivory,enamel,8,.023)
 k.box(crown.x,crown.y,0,.551,.105,beam*1.457,silver)
 k.box(crown.x+.227,crown.y+.158,0,.261,.172,beam,ivory)
 k.tube(crown.clone().add(V(0,.253)),crown.clone().add(V(0,.617)),.096,grille)
 k.box(crown.x,crown.y+.67,0,.158,.166,2.054,ivory)
 k.box(crown.x,crown.y+1.43,0,.076,.069,.872,steel)
 k.oval(crown.x,crown.y+2.346,0,.066,.112,.067,ivory,led)
 for(const s of [-1,1]){
   const a=V(x-.482,y+1.446,s*beam*.568)
   const size=Math.min(.396,beam*.193)
   k.oval(a.x,a.y+size*.863,a.z,size,size,size,ivory,enamel,14)
   k.tube(a,a.clone().add(V(0,.095)),size*.92,silver,enamel,12)
   k.tube(V(x+.228,y,s*beam*.532),a,.057,silver)
   const p=V(x-.882,y+.114,s*beam*.867)
   k.tube(p,p.clone().add(V(-.217,2.966+s*.338,0)),.024,silver,chrome,6,.012)
   k.box(x+.385,y+.109,s*.482,.534,.195,.369,tint,upholstery)
 }
}
export function motorYacht(k:Builder,ambient:Footprints,berth:Berth,index:number){
 const {x,z,length:l,width:w,yaw}=berth
 const yard=new Yard()
 const {high,deck}=fairedHull(yard,berth,index)
 const tint=canvas[index],wide=l>25,long=l>31
 const mainHeight=wide?2.568:2.351
 const first=high+mainHeight
 const second=first+2.237
 cabin(yard,l*(long?-.246:-.207),l*(index===2?.18:.143),high,mainHeight,w*(long?.382:.39),index%3===0?0:1,tint)
 const rear=-.344*l
 lounge(yard,rear,high,0,w*.558,tint)
 const a=rear+.937
 yard.box(a,high+.647,0,.534,.083,w*.411,teak,planks)
 for(const s of [-1,1]){
   yard.tube(V(a,high+.01,s*w*.133),V(a,high+.638,s*w*.133),.046,silver)
   const step=V(l*.108,high-.007,s*w*.412)
   yard.tube(step,step.clone().add(V(-1.292,mainHeight,0)),.12,ivory,enamel,8)
   const y0=deck(.783,1,.013).y
   for(let i=0;i<(long?6:3);i++){
     const p=V(l*.231+i*.273,y0+.143*i,s*w*.204)
     yard.box(p.x,p.y,p.z,.298,.223,w*.091,ivory)
     yard.box(p.x,p.y+.115,p.z,.269,.021,w*.083,teak,planks)
   }
   const winch=deck(.858,.32*s,.227)
   yard.tube(winch.clone().add(V(0,-.238)),winch,.137,steel,chrome,10)
   yard.oval(winch.x,winch.y,winch.z,.172,.072,.172,silver,chrome)
 }
 const bow=deck(.842,0,.124)
 yard.box(bow.x,bow.y,0,l*.107,.194,w*.353,ivory,enamel,.102)
 for(const s of [-1,1])yard.box(bow.x,bow.y+.186,s*w*.083,l*.093,.135,w*.155,tint,upholstery,.104)
 upperDeck(yard,berth,index,first,0)
 if(wide){
    cabin(yard,l*(long?-.161:-.142),l*.079,first,2.219,w*.315,1,0xa9b6c1)
    if(long){
      upperDeck(yard,berth,index,second,1)
      const roof=second+2.012
      const cx=-.028*l
      for(const s of [-1,1]){
         yard.tube(V(-.086*l,second,w*.22*s),V(-.137*l,roof,w*.211*s),.15,ivory,enamel,9)
         yard.tube(V(.046*l,second,w*.198*s),V(.029*l,roof,w*.19*s),.109,ivory,enamel,7)
         yard.box(cx,second+.233,w*.255*s,l*.206,.416,.244,ivory)
         yard.box(cx-.433,second+.493,w*.25*s,l*.137,.181,.63,tint,upholstery)
      }
      yard.box(cx-.689,roof,0,l*.239,.137,w*.498,ivory)
      yard.oval(cx-.689,roof+.026,0,l*.147,.158,w*.319,ivory,enamel,24)
      aerials(yard,cx-.437,roof+.142,w*.243,tint)
    }else aerials(yard,-.023*l,second+.041,w*.238,tint)
 }else{
    const slim=index===2||index===5
    const roof=first+(slim?1.967:2.241)
    for(const s of [-1,1]){
       yard.tube(V(-.061*l,first,w*.259*s),V(-.132*l,roof,w*.266*s),.174,ivory,enamel,9)
       yard.tube(V(.062*l,first,w*.257*s),V(.041*l,roof,w*.252*s),.057,silver)
       const a=V(-.07*l,first+.131,s*w*.33)
       yard.tube(a,a.clone().add(V(-.756,1.84,0)),.09,steel)
       yard.box(.048*l,first+.466,w*.112*s,.56,.876,.632,ivory)
       yard.box(.048*l,first+.958,w*.112*s,.595,.147,.681,tint,upholstery)
    }
    yard.box(.133*l,first+.723,0,.124,.756,w*.583,glass,pane,.318)
    yard.oval(-.064*l,roof,0,l*.189,.11,w*.358,slim?tint:ivory,enamel,26)
    aerials(yard,-.104*l,roof+.064,w*.234,tint)
 }
 // One signal above the swim step and two lights under the afterdeck.
 const c=Math.cos(yaw),s=Math.sin(yaw)
 for(const side of [-1,1]){
    const local=-l*.348
    const px=x+c*local+s*w*.298*side,pz=z-s*local+c*w*.298*side
    lamp(k,px,sea+first-.374,pz,0xffd2a8,6.436,5.937,.789,.097)
    lamp(k,px,sea+.159,pz,0x338cce,2.654,3.233,.427,.06)
 }
 ambient.cast(x,z,l*1.204,w*1.524,.961,yaw)
 yard.mesh(k,index,berth)
}
