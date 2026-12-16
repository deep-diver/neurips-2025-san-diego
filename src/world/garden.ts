import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {V,C,PI,WHITE,textureLoader,type Building,type Builder} from './build'
import {distant,shadowOutline} from './detail'
import {ViewSector} from '../view-sector'
import {groundShade} from './foliage'
import {random,TAU} from '../space'

const covers:T.BufferGeometry[]=[]
let leaves:T.MeshStandardMaterial
const wind={value:0}
export async function prepareGarden(){
 const scene=await new GLTFLoader().loadAsync('./city/garden.glb')
 scene.scene.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   covers[Number(o.name.slice(4))]=o.geometry
   leaves=o.material
 })
 if(covers.filter(Boolean).length!==6)throw Error('Incomplete flowerbed')
 covers.push(rosette())
 leaves.map!.anisotropy=6
 leaves.onBeforeCompile=s=>{
   s.uniforms.flutter=wind
   s.vertexShader='uniform float flutter;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float x=instanceMatrix[3].x+instanceMatrix[3].z*.629;
     float f=sin(x*1.936+flutter*1.629)+.371*sin(x*3.651+flutter*4.91);
     transformed.xz+=vec2(.024,.013)*f*position.y*position.y;
   `)
   s.fragmentShader=s.fragmentShader
    .replace('#include <normal_fragment_begin>',`
     #include <normal_fragment_begin>
     normal*=faceDirection;
    `)
    .replace('#include <lights_fragment_end>',`
     #include <lights_fragment_end>
     reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.136,.149,.068);
    `)
 }
}
type Stem={x:number;z:number;mat:T.Matrix4;color:T.Color;distance:number}
const planted=new WeakMap<Building,Stem[][]>()
function plant(k:Builder,id:number,x:number,y:number,z:number,d:number,h:number,a:number,col:T.Color,range:number){
 let lists=planted.get(k.b)
 if(!lists){lists=covers.map(()=>[]);planted.set(k.b,lists)}
 const mat=new T.Matrix4().makeRotationY(a).scale(V(d,h,d)).setPosition(x,y-.028,z)
 lists[id].push({x,z,mat,color:col,distance:range})
}
export function flowerbed(k:Builder,x:number,y:number,z:number,length:number,depth:number,seed:number){
 const r=random(12494+7919*seed)
 mulch(k,x,y,z,length,depth)
 const w=Math.floor(length/.382)
 for(let j=0;j<w;j++){
   const px=x+length*((j+.5)/w-.5)
   const size=.531+.255*r(),a=r()*TAU
   const scale=depth<.85?.68:1
   const tint=C((j+seed)%3?0xe2debb:0xc3d6b8).multiplyScalar(1.48+.46*r())
   const height=scale*(.389+.31*r())
   const dz=z+depth*(r()-.5)*.315
   plant(k,j%4===0?1:4,px,y,dz,size,height,a,tint,105)
   if(j%2===1)agave(k,px,y,dz+.139*(r()-.5),.618+r()*.52,.391+.251*r(),seed+j*59)
   groundShade(k,px,y+.022,z,size*1.761,depth*.978)
   for(const s of [-1,1]){
     const pz=z+(depth*.5-.202)*s
     const q=(j+seed*2+(s===1?1:0))%6
     const kind=q<2?0:q===2?1:q===3?3:q===4?2:5
     const size=.407+.237*r()
     const rise=kind===0||kind===5?size*1.29:size*.764
     const shade=C([0xffd4ae,0xfae0e7,0xfcf3cc,0xffeeac,0xdbd6ad,0xe2ddc5][kind]).multiplyScalar(1.21+.774*r())
     plant(k,kind,px+.044*(r()-.5),y,pz,size,rise,a+s*r(),shade,s===1?57:43)
     if(j%3!==2)agave(k,px+.073,y,pz,.426+r()*.18,.17+.11*r(),(s+4)*seed+874*j)
   }
 }
}
// A rosette is made of folded blades. The older leaves turn down towards
// the soil. The tight inner blades catch a narrow line of light at the tip.
function rosette(steps=5){
 const r=random(13649)
 const vertices=[],colors=[],indices=[]
 for(let i=0;i<24;i++){
   const a=2.399*i+.176*r(),c=Math.cos(a),s=Math.sin(a)
   const t=i/24,d=.477*(1-t**1.6)*(.866+.317*r())
   const h=(.367+.685*t)*(.819+.207*r()),bend=.35*(1-t)**2
   const tint=.78+.3*r()
   const base=vertices.length/3
   for(let j=0;j<=steps;j++)for(let u=-1;u<=1;u++){
     const f=j/steps,span=.058*(1-.427*t)*Math.sin((f*.815+.185)*PI)
     const x=d*(f**1.58+.183*f),y=h*f-bend*f**3+Math.abs(u)*span*.414
     vertices.push(c*x-s*u*span,y,s*x+c*u*span)
     const v=(.286+.972*f)*tint*(u?.961:.691)
     colors.push(v*(u?1.035:.81),v,v*(f>.5?.787:.919))
     if(u<1&&j<steps){
       const k=base+3*j+u+1
       indices.push(k,k+1,k+3,k+3,k+1,k+4)
     }
   }
 }
 const g=new T.BufferGeometry().setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}
export function agave(k:Builder,x:number,y:number,z:number,d:number,h:number,seed:number){
 const tint=[0x53916d,0x8a973c,0x4d7022,0x59876f,0x6f804f,0x43733d][Math.abs(seed)%6]
 plant(k,6,x,y-.011,z,d,h,seed*2.354,C(tint),d>1.26?97:64)
}
export function lowFlowers(k:Builder,x:number,y:number,z:number,seed:number){
 const r=random(seed*3823)
 const tone=C(seed%3?0xfce6b3:0xf9e9bc).multiplyScalar(1.108+r()*.637)
 const kind=seed%5===4?5:seed%4===1?1:seed%3===2?3:0
 plant(k,kind,x,y,z,.408+.216*r(),.267+.17*r(),TAU*r(),tone,35)
}
export function mulch(k:Builder,x:number,y:number,z:number,length:number,d:number){
 const mat=k.b.material('mulch',()=>{
   const tex=(id:string)=>{
     const m=textureLoader.load('./materials/gravel-'+id+'.webp')
     m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=6
     if(id==='diff')m.colorSpace=T.SRGBColorSpace
     return m
   }
   return new T.MeshStandardMaterial({map:tex('diff'),normalMap:tex('nor_gl'),normalScale:new T.Vector2(1.27,1.27),
     color:C(0xc39d7b).multiplyScalar(1.275),roughness:.99})
 })
 const g=new T.PlaneGeometry(length,d)
 const uv=g.attributes.uv
 for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*length/1.448,uv.getY(i)*d/1.448)
 k.addGeometry(g.rotateX(-PI/2).translate(x,y+.004,z),WHITE,mat,false)
}
// Small coastal hedges have wide bases, with a smaller number of branches
// against the road and lower, spreading succulents along the sunny side.
export function coastShrub(k:Builder,x:number,y:number,z:number,d:number,h:number,seed:number){
 const r=random(103+seed*619)
 const color=C([0xc9c989,0xc5d6a8,0xa5b687,0xd4d6ab][seed%4]).multiplyScalar(1.22+.762*r())
 for(let i=0;i<4;i++){
   const a=i*TAU/4+.53*r(),f=.256*d
   const v=.776+r()*.398
   plant(k,i===3&&seed%4===0?1:4,x+f*Math.cos(a),y,z+f*Math.sin(a),d*.558*v,h*v,a+TAU*r(),color,i<2?119:59)
   if(i%2)plant(k,5,x+1.699*f*Math.cos(a),y,z+1.699*f*Math.sin(a),d*.478,.819,a,C(0xe7e6cc).multiplyScalar(1.511),32)
 }
 agave(k,x,y,z,d*.921,h*.731,seed*2841)
 groundShade(k,x,y+.018,z,d*1.544,d*1.19)
}
export function drawGardens(b:Building){
 const lists=planted.get(b)
 if(!lists)return
 planted.delete(b)
 const group=new T.Group(),view=new ViewSector()
 group.name='gardens'
 b.root.add(group)
 const meshes=lists.map((list,j)=>[covers[j],j===6?rosette(2):distant('herb'+j,covers[j])].map(geometry=>{
   const m=new T.InstancedMesh(geometry,j===6?b.mats.leaves:leaves,Math.max(1,list.length))
   m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false
   m.setColorAt(0,C(0xffffff))
   m.instanceColor!.setUsage(T.DynamicDrawUsage)
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   group.add(m)
   return m
 }))
 for(let j=0;j<6;j++)shadowOutline(meshes[j][0],meshes[j][1].geometry.index)
 b.onFrame.push((t,cam)=>{
   wind.value=t
   const y=cam.position.z
   group.visible=b.floor==='upper'?y< -9&&y> -396:y> -14
   if(!group.visible||!view.changed(cam,b.ultra?'ultra':'normal'))return
   for(let j=0;j<lists.length;j++){
     const batch=meshes[j]
     for(const m of batch)m.count=0
     const near=(b.ultra?8.94:6.39)*Math.max(1,53/cam.fov)*(j===6?1.935:1)
     for(const q of lists[j]){
       const d=(q.x-view.x)**2+(q.z-view.z)**2
       if(d>q.distance**2*(b.ultra?1:.559)||d>144&&!view.includes(q.x,q.z,2.3))continue
       const m=d>near*near&&batch.length>1?batch[1]:batch[0]
       m.setMatrixAt(m.count,q.mat)
       m.setColorAt(m.count++,q.color)
     }
     for(const m of batch){
       m.visible=m.count>0
       if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor!.needsUpdate=true
     }
   }
 })
}
