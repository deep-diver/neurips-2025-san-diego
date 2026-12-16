import * as T from 'three'
import {C,V,type Builder,type Building} from './build'
import {cityOffsetX,cityOffsetZ,levelHeight} from '../grand'

const offset=V(-cityOffsetX,-levelHeight,cityOffsetZ)
export type Lamp={x:number;y:number;z:number;color:number;power:number;reach:number;beam:number;size:number;event?:boolean}
const sources=new WeakMap<Building,Lamp[]>()
// Beam 0 is a globe, positive values point down and negatives point up.
// A zero size is a recessed source. Zero power is a distant signal only.
export function lamp(k:Builder,x:number,y:number,z:number,color:number,power:number,reach:number,beam=0,size=.167,event=false){
 let list=sources.get(k.b)
 if(!list){list=[];sources.set(k.b,list)}
 if(k.b.floor==='ground'){x+=offset.x;y+=offset.y;z+=offset.z}
 list.push({x,y,z,color,power,reach,beam,size,event})
}

// Every view of the harbour uses one coordinate frame. Encode the bank of
// lamps after four horizontal slices of the scene. Two 12-bit indices fit
// exactly in a 32-bit float mantissa. A shaded fragment does a single
// lookup, followed by two fetches per light crossing this cell.
const pitch=4.5,columns=456,rows=304,layers=4,left=-1026,back=-891,header=rows*layers
const heights=[-11.7,-5.5,.9,8.5]
const extent=[3.5,3.1,3.55,5.61]
const depth=[-8.49,-2.461,4.23]
export function bakeField(list:Lamp[]){
 const lights=list.filter(l=>l.power>0&&l.reach>0)
 if(lights.length>4095)throw Error('Light address overflow')
 const height=header+Math.ceil(2*(lights.length+1)/columns)
 const data=new Float32Array(columns*height*4)
 const cells=new Map<number,{cost:number;id:number}[]>()
 let maxOverlap=0
 for(let j=0;j<lights.length;j++){
    const {x,y,z,color,power,reach,beam}=lights[j]
    const id=j+1,at=header*columns*4+id*8
    data.set([x,y,z,1/(reach*reach)],at)
    C(color).multiplyScalar(power).toArray(data,at+4);data[at+7]=beam+(lights[j].event?4:0)
    const cellX=(x-left)/pitch,cellZ=(z-back)/pitch,d=reach/pitch
    const x1=Math.max(0,Math.floor(cellX-d)),x2=Math.min(columns-1,Math.floor(cellX+d))
    const z1=Math.max(0,Math.floor(cellZ-d)),z2=Math.min(rows-1,Math.floor(cellZ+d))
    for(let h=0;h<layers;h++){
      const dh=y-heights[h],dy=Math.max(0,Math.abs(dh)-extent[h])
      if(dy>=reach||h===0&&y< -18)continue
      if(beam>.07&&dh< -extent[h]-1.3||beam< -.07&&dh>extent[h]+1.3)continue
      for(let i=z1;i<=z2;i++)for(let k=x1;k<=x2;k++){
        const dx=Math.abs(k+.5-cellX)*pitch,dz=Math.abs(i+.5-cellZ)*pitch
        const min2=Math.max(0,dx-pitch*.5)**2+Math.max(0,dz-pitch*.5)**2+dy*dy
        if(min2>=reach*reach)continue
        const key=(h*rows+i)*columns+k
        const values=cells.get(key)??[]
        const dist2=dx*dx+dz*dz+dh*dh
        const cost=power*(1-min2/(reach*reach))**2/(1.1+.46*dist2+.54*min2)
        values.push({cost,id});cells.set(key,values)
      }
    }
 }
 for(const [key,values] of cells){
   maxOverlap=Math.max(values.length,maxOverlap)
   if(values.length>8)values.sort((a,b)=>b.cost-a.cost)
   for(let i=0;i<Math.min(8,values.length);i++)data[key*4+(i>>1)]+=values[i].id*(i%2?4096:1)
 }
 const texture=new T.DataTexture(data,columns,height,T.RGBAFormat,T.FloatType)
 texture.needsUpdate=true
 return {texture,count:lights.length,cells:cells.size,maxOverlap}
}

const fieldGLSL=`
 uniform sampler2D lampField;
 uniform mat4 deckSpace;
 // These two screened fittings move with the boat. Transform only stations
 // above the water, and do the inexpensive bounding test before any BRDF.
 vec3 deckLight(vec3 wp,vec3 normal,vec3 albedo){
   if(wp.z> -143.||wp.y< -11.862||wp.y> -5.182)return vec3(0.);
   vec3 p=(deckSpace*vec4(wp,1.)).xyz;
   if(abs(p.z)>3.22||abs(p.x)>7.716)return vec3(0.);
   vec3 n=mat3(deckSpace)*normal;
   vec3 light=vec3(0.);
   for(int i=0;i<2;i++){
      vec3 origin=i==0?vec3(1.976,6.147,1.409*sign(p.z)):vec3(-4.278,5.427,0.);
      vec3 l=origin-p;
      float r=dot(l,l),a=max(.0,1.-r*.049);
      float wrap=.191+.90*max(dot(n,l)*inversesqrt(r+.0001),0.);
      float power=(i==0?4.707:2.775)*a*a/(r+1.43);
      light+=albedo*vec3(1.,.741,.482)*power*wrap;
   }
   return light;
 }
 uniform vec4 lampFrame;
 uniform float receptionOn;
 vec3 localLights(vec3 pos,vec3 N,vec3 V,vec3 albedo,float shine) {
    ivec2 cell=ivec2(floor((pos.xz-vec2(${left}.,${back}.))/${pitch}));
    if(cell.x<0||cell.x>=${columns}||cell.y<0||cell.y>=${rows}||pos.y>33.)return vec3(0.);
    int h=pos.y<${depth[0]}?0:pos.y<${depth[1]}?1:pos.y<${depth[2]}?2:3;
    cell.y+=h*${rows};
    vec4 packedIDs=texelFetch(lampField,cell,0);
    if(packedIDs.x==0.)return vec3(0.);
    vec3 sum=vec3(0.);
    vec3 mirror=reflect(-V,N);
    for(int i=0;i<8;i++) {
       int pair=int(packedIDs[i>>1]);
       int id=(i&1)==0?pair&4095:pair>>12;
       if(id==0)break;
       ivec2 entry=ivec2((id*2)%${columns},${header}+(id*2)/${columns});
       vec4 a=texelFetch(lampField,entry,0);
       vec3 dir=a.xyz-pos;
       float d2=dot(dir,dir);
       float falloff=1.-d2*a.w;
       if(falloff<=.0)continue;
       vec4 light=texelFetch(lampField,entry+ivec2(1,0),0);
       if(light.w>2.){
          if(receptionOn<.5)continue;
          light.w-=4.;
       }
       dir*=inversesqrt(d2+.00006);
       float cone=light.w==.0?1.:smoothstep(-.083,abs(light.w),sign(light.w)*dir.y);
       // A small, non-directional component approximates pavement bounce.
       float side=max(.0,dot(dir,N));
       float n=side*cone+.044+.087*cone;
       float t=max(.0,dot(dir,mirror));
       t*=t;t*=t;t*=t;
       float spec=shine*t*t*cone*(.153+t*t*t);
       sum+=light.rgb*(albedo*n+spec)*(falloff*falloff/(d2+1.103));
    }
    return sum;
 }
`

function stars(list:Pick<Lamp,'x'|'y'|'z'|'color'|'size'>[],frame:T.IUniform<T.Vector4>){
 const p=[],luminance=[],size=[]
 for(const o of list)if(o.size>0){
   p.push(o.x,o.y,o.z)
   const col=C(o.color)
   luminance.push(col.r,col.g,col.b)
   size.push(o.size)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('luminance',new T.Float32BufferAttribute(luminance,3))
 g.setAttribute('sourceSize',new T.Float32BufferAttribute(size,1))
 const material=new T.ShaderMaterial({
   uniforms:{lampFrame:frame},blending:T.AdditiveBlending,transparent:true,depthTest:true,depthWrite:false,
   vertexShader:`
     uniform vec4 lampFrame;
     attribute vec3 luminance;
     attribute float sourceSize;
     varying vec3 color;
     varying float core;
     void main(){
        vec4 q=viewMatrix*vec4((modelMatrix*vec4(position,1.)).xyz-lampFrame.xyz,1.);
        float range=length(q.xyz);
        // Pull the halo a few centimetres towards the lens, clear of the
        // opaque diffuser but still hidden by any intervening railing.
        q.xyz*=max(.872,1.-sourceSize*1.281/max(.0001,range));
        gl_Position=projectionMatrix*q;
        float pixels=sourceSize*abs(projectionMatrix[1].y)*871./max(1.,range);
        bool mirrored=cameraPosition.y< -13.38;
        float halo=clamp(12.4*pow(pixels,.42),5.,98.);
        if(mirrored)halo=max(halo,12.71);
        gl_PointSize=halo;
        core=mirrored?.173:clamp(pixels*.291/halo,.077,.134);
        float haze=1.-smoothstep(365.,1329.,range);
        float power=mirrored?min(7.22,pixels*5.781):min(2.762,pixels*7.633);
        color=luminance*haze*lampFrame.w*power;
     }`,
   fragmentShader:`
    varying vec3 color;
    varying float core;
    void main(){
       vec2 uv=gl_PointCoord-.5;
       float r2=dot(uv,uv);
       float hot=exp(-r2/(core*core));
       float thin=exp(-r2*29.);
       gl_FragColor=vec4(color*(4.12*hot+.182*thin+.069*exp(-r2*15.)),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
    }`
 })
 const points=new T.Points(g,material)
 points.name='Harbor lights'
 points.frustumCulled=false;points.renderOrder=909
 return points
}
// Local-frame lenses on moving vessels share one buffer per set.
export function runningLights(b:Building,positions:[number,number,number,number,number][]){
 const frame={value:new T.Vector4()}
 const bulbs=stars(positions.map(([x,y,z,color,size])=>({x,y,z,color,size})),frame)
 bulbs.name='Running lights'
 b.onFrame.push(()=>{
   frame.value.w=b.night+.117*b.dusk**2
   bulbs.visible=frame.value.w>.0001
 })
 return bulbs
}

export function illuminate(up:Building,down:Building,city:Building){
 const list=[...sources.get(up)??[],...sources.get(down)??[],...sources.get(city)??[]]
 const {texture,count,cells,maxOverlap}=bakeField(list)
 const frame={value:new T.Vector4()}
 const reception={value:0}
 const deck={value:new T.Matrix4().makeTranslation(0,0,3982)}
 const points=stars(list,frame)
 points.userData={total:list.length,count,cells,maxOverlap}
 const patched=new Set<T.Material>()
 for(const b of [up,down,city]){
   b.scene.traverse(mesh=>{
      if(!(mesh instanceof T.Mesh))return
      const mat=mesh.material
      if(!(mat instanceof T.MeshStandardMaterial||mat instanceof T.MeshLambertMaterial)||patched.has(mat))return
      patched.add(mat)
      const old=mat.onBeforeCompile,key=mat.customProgramCacheKey()
      mat.customProgramCacheKey=()=>key+'-lanterns'
      mat.onBeforeCompile=function(shader,renderer){
        old.call(this,shader,renderer)
        const end='#include <opaque_fragment>'
        if(!shader.fragmentShader.includes(end))return
        shader.uniforms.lampField={value:texture}
        shader.uniforms.lampFrame=frame
        shader.uniforms.deckSpace=deck
        shader.uniforms.receptionOn=reception
        shader.fragmentShader=fieldGLSL+shader.fragmentShader.replace(end,`
          if(lampFrame.w>.0001){
            vec3 toEye=vViewPosition*mat3(viewMatrix);
            vec3 wp=cameraPosition-toEye+lampFrame.xyz;
            vec3 ld=localLights(wp,normal*mat3(viewMatrix),normalize(toEye),diffuseColor.rgb,
               ${mat instanceof T.MeshStandardMaterial?'mix(.144,.014,roughnessFactor)':'.009'});
            ld+=deckLight(wp,normal*mat3(viewMatrix),diffuseColor.rgb);
            outgoingLight+=ld*lampFrame.w;
          }
          #include <opaque_fragment>
        `)
      }
   })
 }
 for(const b of [up,down])b.onFrame.push(()=>{
   frame.value.set(0,0,0,b.night?b.night+.091:b.dusk*b.dusk*.088)
   if(b===down){frame.value.x=offset.x;frame.value.y=offset.y;frame.value.z=offset.z}
   reception.value=b.reception?1:0
   if(b.vessel&&frame.value.w>.0001){
      b.vessel.updateMatrix()
      deck.value.copy(b.vessel.matrix).invert()
   }
   points.visible=frame.value.w>.0001
   if(points.parent!==b.scene)b.scene.add(points)
 })
}
