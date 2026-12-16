import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {C,PI,V,painter,texture,type Building} from './build'
import {ViewSector} from '../view-sector'
import cars from '../../content/vehicles.json'
import type {Road} from '../traffic'

const shapes:T.BufferGeometry[][]=cars.map(()=>[])
let shell:T.MeshStandardMaterial

export async function prepareCars(){
 const src=await new GLTFLoader().loadAsync('./city/vehicles.glb')
 src.scene.traverse(piece=>{
   if(!(piece instanceof T.Mesh))return
   const [,kind,detail]=piece.name.split('_')
   shapes[Number(kind)][Number(detail)]=piece.geometry
   shell=piece.material
 })
 if(shapes.some(pair=>!pair[0]?.getAttribute('_trim')||!pair[1]))throw Error('Incomplete street model')
 shell.map!.anisotropy=5
 shell.envMapIntensity=1.78
 // The artwork contains the head/tail lamp masks. Confine light to the
 // lens pixels around the corners and use the driver's actual deceleration.
 shell.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 _trim; varying vec3 region; varying vec3 signals;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
      region=_trim;
      signals=instanceColor;
    `)
  shader.fragmentShader='varying vec3 region; varying vec3 signals;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
      vec3 paint=diffuseColor.rgb;
      float edge=region.z-2.*step(1.,region.z);
      float tires=smoothstep(.53,1.24,region.z);
      float glass=smoothstep(.542,.762,region.y)*(1.-smoothstep(.88,.975,region.y));
      glass*=1.-smoothstep(.091,.239,dot(paint,vec3(.23,.67,.10)));
      float outer=smoothstep(.138,.248,edge)*(1.-tires);
      float redLens=smoothstep(.111,.294,paint.r)*smoothstep(.039,.118,paint.r-max(paint.g,paint.b)*1.56);
      float rear=outer*smoothstep(.372,.465,-region.x)*redLens*smoothstep(.322,.449,region.y)*(1.-smoothstep(.64,.735,region.y));
      float beam=outer*smoothstep(.401,.479,region.x)*smoothstep(.226,.307,region.y)*(1.-smoothstep(.435,.517,region.y))*smoothstep(.127,.392,paint.b);
      diffuseColor.rgb*=signals.b*mix(vec3(1.),vec3(.76,.893,1.024),glass);
    `)
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(mix(.297,.111,glass),.693,tires);
    `)
    .replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      metalnessFactor=mix(.247,.063,tires);
    `)
    .replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(1.,.026,.006)*rear*(.239+signals.r*4.75+signals.g*.916);
      totalEmissiveRadiance+=vec3(.923,.977,1.)*beam*(.137+signals.g*2.03);
    `)
 }
}

type Driver=Road['cars'][number]
type Path=(o:Placement,x:number)=>void
type Placement={x:number;y:number;z:number;yaw:number;kind:number;tint:number;scale:number;driver?:Driver;path?:Path;steer?:number}
const queue=new WeakMap<Building,Placement[]>()
export function car(b:Building,x:number,y:number,z:number,yaw:number,id:number,driver?:Driver,scale=1,path?:Path){
 let list=queue.get(b)
 if(!list){list=[];queue.set(b,list)}
 list.push({x,y,z,yaw,kind:id%cars.length,tint:.839+.278*Math.abs(Math.sin(id*1.423)),driver,scale,path})
}

// Discs, lips, spokes and lug nuts are built in the wheel plane in units of
// rim radius. One instanced draw is shared between all cars of each style.
function alloy(spokes:number,dark:boolean){
 const items:T.BufferGeometry[]=[]
 const tint=(g:T.BufferGeometry,color:number)=>{
   const data=new Float32Array(g.getAttribute('position').count*3)
   const c=C(color)
   for(let i=0;i<data.length;i+=3)c.toArray(data,i)
   g.setAttribute('color',new T.BufferAttribute(data,3))
   items.push(g)
 }
 const metal=dark?0x545960:0xd9dce2
 tint(new T.CircleGeometry(1.013,32),0x131316)
 tint(new T.CircleGeometry(.79,24).translate(0,0,.006),dark?0x484847:0x464445)
 tint(new T.TorusGeometry(.95,.057,5,32).translate(0,0,.047),metal)
 tint(new T.CylinderGeometry(.205,.278,.066,16).rotateX(PI/2).translate(0,0,.057),metal)
 for(let i=0;i<5;i++){
   const t=2*PI*i/5
   tint(new T.CylinderGeometry(.032,.038,.014,6).rotateX(PI/2).translate(.162*Math.cos(t),.162*Math.sin(t),.099),0x36383d)
 }
 tint(new T.CircleGeometry(.105,12).translate(0,0,.11),dark?0xa9afb2:0x777f8b)
 for(let j=0;j<spokes;j++){
   const a=PI*2*j/spokes
   for(const side of [-1,1]){
     const blade=new T.BoxGeometry(dark?.09:.077,.813,.05)
       .rotateZ(side*.152).translate(-.09*side,.574,.064).rotateZ(a)
     tint(blade,metal)
   }
 }
 return mergeGeometries(items)
}
function contact(){
 const map=texture(painter(128,64,(c,w,h)=>{
   const p=c.createImageData(w,h)
   for(let i=0;i<w*h;i++){
     const a=Math.abs((i%w+.5)/w*2-1),b=Math.abs((Math.floor(i/w)+.5)/h*2-1)
     const r=(a**4+b**4)**.25
     const f=T.MathUtils.smoothstep(1-r,.018,.413)
     p.data.set([15,12,17,209*f],i*4)
   }
   c.putImageData(p,0,0)
 }))
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
}
export function renderCars(b:Building,zLimit:number){
 const list=queue.get(b)
 if(!list)return
 queue.delete(b)
 const parent=new T.Group()
 parent.name='road-traffic'
 b.root.add(parent)
 const batch=(geo:T.BufferGeometry,mat:T.Material,capacity:number,cast:boolean)=>{
  const mesh=new T.InstancedMesh(geo,mat,capacity)
  mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=cast;mesh.receiveShadow=!mat.transparent
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  return mesh
 }
 const models=shapes.map((pair,idx)=>pair.map((g,q)=>{
   const m=batch(g,shell,Math.max(1,list.filter(o=>o.kind===idx).length),q===0)
   m.setColorAt(0,C(0xffffff));m.instanceColor!.setUsage(T.DynamicDrawUsage)
   return m
 }))
 const rubber=new T.MeshStandardMaterial({vertexColors:true,roughness:.291,metalness:.693,envMapIntensity:1.627})
 const rims=[batch(alloy(5,false),rubber,list.length*4,false),batch(alloy(7,true),rubber,list.length*4,false)]
 const shade=batch(new T.PlaneGeometry(1,1).rotateX(-PI/2),contact(),list.length,false)
 const all=[...models.flat(),...rims,shade]
 const T0=new T.Matrix4(),wheel=T0.clone(),tmp=T0.clone(),scale=V(),state=C(0)
 const view=new ViewSector()
 b.onFrame.push((_,cam)=>{
   const {x,y,z}=cam.position
   parent.visible=b.floor==='upper'?z<zLimit:z>zLimit
   if(!parent.visible)return
   view.changed(cam,'')
   for(const m of all)m.count=0
   for(const o of list){
    const {driver,kind}=o
    if(driver){
       if(o.path)o.path(o,driver.x)
       else o.x=driver.x
    }
    const {yaw}=o
    const d2=(o.x-x)**2+(o.z-z)**2+(o.y-y)**2
    if(d2>247**2||d2>30**2&&!view.includes(o.x,o.z,4.23))continue
    const [l,,d,rear,front,r,span,ratio]=cars[kind]
    const near=o.scale===1&&d2<(b.ultra?54:39)**2
    const m=models[kind][near?0:1]
    T0.makeRotationY(yaw).scale(scale.setScalar(o.scale)).setPosition(o.x,o.y,o.z)
    m.setMatrixAt(m.count,T0)
    state.setRGB(driver?.braking?1:0,driver?b.dusk:0,o.tint)
    m.setColorAt(m.count++,state)
    tmp.copy(T0).setPosition(o.x,o.y+.024,o.z).scale(scale.set(l*1.263,1,d*1.521))
    shade.setMatrixAt(shade.count++,tmp)
    if(!near||d2>(b.ultra?37:26)**2)continue
    const profile=rims[kind===2||kind===1||kind===6?1:0]
    const rot=driver?-driver.travel/r:.718*kind
    for(const axle of [rear,front])for(const side of [-1,1]){
      wheel.makeRotationZ(rot)
      if(axle===front&&o.steer)wheel.premultiply(tmp.makeRotationY(o.steer))
      wheel.setPosition(axle,r-.008,span*side)
      if(side<0)wheel.multiply(tmp.makeRotationY(PI))
      wheel.scale(scale.setScalar(r*ratio)).premultiply(T0)
      profile.setMatrixAt(profile.count++,wheel)
    }
   }
   for(const m of all){
     m.visible=m.count>0
     if(!m.visible)continue
     m.instanceMatrix.needsUpdate=true
     if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
 })
}
