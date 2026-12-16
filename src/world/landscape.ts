import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {C,PI,V,type Builder,type Paint} from './build'
import {distant} from './detail'
import {random,TAU} from '../space'
import {advance,shoreline,coastLength} from '../peninsula'
import {embankment,pierStem,pierX,seaLevel,parkEdge} from '../seafront'
import type {ViewSector} from '../view-sector'

type Scan=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
const source=new Map<string,Scan>()
type Instance={x:number;z:number;at:T.Matrix4;col:T.Color}
const placed=new WeakMap<Builder,Map<string,Instance[]>>()

// Keep a single tidal mark through the near, distant and convex rock
// meshes. Local height alone would put the stain up on rotated boulders.
function granite(m:T.MeshStandardMaterial){
 m.customProgramCacheKey=()=> 'tidal-granite'
 m.onBeforeCompile=s=>{
    s.vertexShader='varying float aboveBay;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      aboveBay=(modelMatrix*instanceMatrix*vec4(position,1.)).y- float(${seaLevel});
    `)
    s.fragmentShader='varying float aboveBay;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      float luma=dot(diffuseColor.rgb,vec3(.247,.672,.081));
      float h=aboveBay+clamp(1.124*luma,.0,.217);
      float wet=1.-smoothstep(.256,.587,h);
      float salt=smoothstep(.49,.727,h)*(1.-smoothstep(.713,1.046,h));
      vec3 mineral=mix(vec3(1.043,1.011,.968)*luma,diffuseColor.rgb,.484);
      diffuseColor.rgb=mineral*(vec3(1.)-wet*vec3(.47,.403,.418))+.013*salt;
    `)
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.336,wet);
    `)
 }
}

export async function prepareLandscape(){
 const model=await new GLTFLoader().loadAsync('./marina/landscape.glb')
 model.scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const m=o.material as T.MeshStandardMaterial
  if(m.map)m.map.anisotropy=5
  if(m.normalMap)m.normalMap.anisotropy=3
  if(o.name.startsWith('stone')||o.name.startsWith('pebble'))granite(m)
  if(o.name.includes('leaves')){
    // Billboard clusters use normals derived from the volume of the tree.
    // Keep those normals for both sides of a leaf.
    m.customProgramCacheKey=()=> 'canopy-volume'
    m.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
       #include <normal_fragment_begin>
       normal *= faceDirection;
      `)
    }
  }
  source.set(o.name,o as Scan)
 })
 if(source.size!==21)throw Error('Missing shore scenery')
}
function scan(k:Builder,id:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw:number,color:Paint,rx=0,rz=0){
 let contents=placed.get(k)
 if(!contents){contents=new Map();placed.set(k,contents)}
 let list=contents.get(id)
 if(!list){list=[];contents.set(id,list)}
 const at=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,yaw,rz,'YXZ')).scale(V(sx,sy,sz)).setPosition(x,y,z)
 list.push({x,z,at,col:C(color)})
}

export function scannedTree(k:Builder,x:number,z:number,y:number,h:number,w:number,seed:number){
 const r=random(seed+6746),which=seed%2===0?0:1
 const sy=h/(which?3.44:4.6),sx=Math.min(sy*1.18,w/(which?4.17:3.53))
 const yaw=TAU*r()
 const leaf=C([0xe3dbbc,0xbbc4bf,0xc0c892,0xd7c689,0xa7bdb2][Math.abs(seed)%5]).multiplyScalar(1.012+r()*.327)
 for(const piece of ['leaves','limb','trunk']){
   scan(k,'tree'+which+piece,x,y-.081,z,sx,sy,sx,yaw,piece==='leaves'?leaf:0xf1e6d3)
 }
}
export function tuft(k:Builder,x:number,y:number,z:number,s:number,seed:number){
 const r=random(seed)
 scan(k,'grass'+Math.floor(r()*3),x,y,z,s*2.21,s,s*2.21,TAU*r(),C(0xd5d4a2).multiplyScalar(.98+r()*.58))
}
// Reuse low-poly versions of the granite scans on the far breakwater.
// Keep the wet toe darker. World-space spacing matches the beach mesh.
export function islandStone(k:Builder,x:number,y:number,z:number,scale:number,t:number,seed:number){
 const r=random(8171+seed)
 const name='stone1'
 const tint=C([0xb3c1d1,0xc3c2bf,0x91a0ae,0xc5bdb7,0xabb0b8][seed%5]).multiplyScalar((1.856+2.546*r())*(1-.542*t))
 scan(k,name,x,y,z,scale*(.331+.156*r()),scale*(.623+.419*r()),scale*(.365+.104*r()),r()*TAU,tint,r()*.617,r()*.594)
}
export function breakwater(k:Builder){
 const r=random(10791)
 const at=(d:number,offset:number,skip:number)=>{
   const p=advance(shoreline,d,offset)
   if(p.z<parkEdge+1.82&&Math.abs(p.x-pierX)<pierStem+skip)return
   return p
 }
 for(let d=2;d<coastLength-2;d+=7.955){
   const p=at(d,1.905,5.62)
   if(!p)continue
   const a=Math.atan2(-p.nz,p.nx)+.27*(r()-.5)
   scan(k,'stone0',p.x,seaLevel+.121,p.z,1.21,.942+r()*.86,1.07+.22*r(),a,0xeae7e1,0,.023)
 }
 for(let d=.51;d<coastLength;d+=2.391+r()*.264){
   const p=at(d,1.15+r()*.738,1.68)
   if(!p)continue
   const y=embankment+(r()-.5)*.386-.534
   scan(k,'stone1',p.x,y,p.z,.811+r()*.478,.818+r()*.496,.821+r()*.382,r()*TAU,C(0xe9eef9).multiplyScalar(1.32+r()*.735),.34*(r()-.5),.41*(r()-.5))
 }
 for(let d=.184;d<coastLength;d+=.476+r()*.215){
   const p=at(d,.423+.366*r(),.11)
   if(!p)continue
   const size=.143+.153*r()
   scan(k,'pebble',p.x,embankment-.039,p.z,size*.974,size*1.33,size*.85,r()*TAU,C(0xf4f6ff).multiplyScalar(1.14+r()*1.86),r()*.21,r()*.33)
 }
 const colors=[0xdadfea,0xabafab,0xeee3dd,0xe2e4ff]
 for(let j=0;j<3;j++)for(let d=r();d<coastLength;d+=.956+r()*.433){
   const off=.23+j*1.169+r()*.667
   const p=at(d,off+1.171,.25)
   if(!p)continue
   const scale=.32+r()*.51,y=embankment-off*.675-.237+(r()-.5)*.316
   const tint=C(colors[Math.floor(r()*4)]).multiplyScalar((1.521+r()*1.898)*(j===2?.48:1))
   scan(k,'pebble',p.x,y,p.z,scale,scale*1.286,scale,r()*TAU,tint,r()*.51,r()*.393)
 }
}

export function assembleLandscape(k:Builder,write:((view?:ViewSector)=>void)[]){
 const lists=placed.get(k)
 if(!lists)return
 for(const [name,items] of lists){
   const near=source.get(name+'_near')!,far=source.get(name+'_far')
   const batch=(prefab:Scan)=>{
     const o=new T.InstancedMesh(prefab.geometry,prefab.material,items.length)
     o.count=0;o.frustumCulled=false
     o.instanceMatrix.setUsage(T.DynamicDrawUsage)
     o.name='shore-'+name
     k.object(o)
     return o
   }
   const high=batch(near),low=far&&batch(far),grass=name.startsWith('grass')
   const remote=far&&name.startsWith('stone')?batch(new T.Mesh(distant(name+'_far',far.geometry),far.material)):undefined
   // At the convention centre the opposite breakwater spans only a few
   // pixels in height. Its small clusters share the convex granite shell.
   const island=items.every(q=>q.z< -480)
   const tiny=island&&remote?batch(source.get('pebble_far')!):undefined
   const radius=grass?1.1:name.startsWith('tree')?11:6.5
   write.push(view=>{
     const {x,z,quality}=view??{x:0,z:0,quality:'ultra'}
     const detail=(quality==='ultra'?38:quality==='high'?27:quality==='low'?8:18)*(grass?.68:1)
     high.count=0
     if(low)low.count=0
     if(remote)remote.count=0
     if(tiny)tiny.count=0
     for(const instance of items){
       if(view&&!view.includes(instance.x,instance.z,radius))continue
       const d2=(instance.x-x)**2+(instance.z-z)**2
       const pebble=name==='pebble'
       // The irregular rock mesh under the loose stones continues to
       // the horizon. Cull individual pebbles below a few pixels.
       if(view&&pebble&&d2>(quality==='ultra'?137:91)**2)continue
       if(view&&grass&&d2>(quality==='ultra'?171:128)**2)continue
       const remoteCoast=island&&tiny&&view&&d2>(157+32*Math.sin(instance.x*91))**2
       if(remoteCoast&&d2>317**2&&(Math.abs(Math.sin(instance.x*71))>.49))continue
       const mesh=remoteCoast?tiny:!view&&island?(remote??low):view&&remote&&d2>detail*detail*4.32?remote:pebble?(view&&d2<detail*detail*.076?high:low):view?d2<=detail*detail?high:low:grass?undefined:high
       if(!mesh)continue
       mesh.setMatrixAt(mesh.count,instance.at)
       mesh.setColorAt(mesh.count++,instance.col)
     }
     for(const m of [high,low,remote,tiny])if(m){
       if(!m.instanceColor)m.setColorAt(0,C(0xffffff))
       m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
     }
   })
 }
}
