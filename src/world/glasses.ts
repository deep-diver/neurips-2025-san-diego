import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {C,V,PI,type Actor} from './build'
import heads from '../../content/faces.json'
import fits from '../../content/glasses.json'
import {boneMatrix,type clipFrame} from './packs'
import {headPose} from './attention'
import {reflectedLight} from './reflections'

const palette=[0x1f2024,0x212121,0x2b2929,0x45494c,0x64615b,0x343434,0x6f4c3a,0x333345,0x745845,0x9d907c].map(C)
const {smoothstep}=T.MathUtils
function makeFrame(kind:number){
 const r=kind===0?.001917:kind===1?.000951:.001279
 const rx=kind===0?.028:.0265,ry=kind===0?.0181:kind===1?.023:.0199
 const round=kind===0?.582:kind===1?.929:.706
 const pieces:T.BufferGeometry[]=[],lenses:T.BufferGeometry[]=[]
 const shape=(x:number)=>Math.sign(x)*Math.abs(x)**round
 const tube=(pts:T.Vector3[],radius:number,n:number,loop=false)=>{
   pieces.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts,loop),n,radius,7,loop))
 }
 const edge=.034
 for(const sign of [1,-1]){
   const segments=48
   const coords=Array.from({length:segments},(_,j)=>{
     const a=j*2*PI/segments
     const x=rx*shape(Math.cos(a)),y=ry*shape(Math.sin(a))
     return V(sign*edge+x,y,y*.091-.0039*(x*sign/rx+1))
   })
   tube(coords,r,segments,true)
   // The outer ring shares its exact coordinates with the acetate
   // channel. Form a shallow convex lens inside that same rim.
   const lens=new T.BufferGeometry(),rings=6
   const front=[.00237,.00209,.00241][kind]
   const pos=[sign*edge,0,front-.0039],index:number[]=[]
   const at=(i:number,j:number)=>1+(i-1)*segments+j%segments
   for(let i=1;i<=rings;i++){
     const t=i/rings
     for(let j=0;j<segments;j++){
        const p=coords[j]
        pos.push(T.MathUtils.lerp(sign*edge,p.x,t),p.y*t,T.MathUtils.lerp(-.0039,p.z,t)+front*(1-t*t))
        if(i===1)index.push(0,at(i,j),at(i,j+1))
        else index.push(at(i-1,j),at(i,j),at(i,j+1),at(i-1,j),at(i,j+1),at(i-1,j+1))
     }
   }
   lens.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   lens.setIndex(index)
   lens.computeVertexNormals()
   lenses.push(lens)
   tube([V(sign*(edge+rx*.937),.006,-.0068),V(sign*.067,.008,-.011),
         V(sign*.077,.007,-.046),V(sign*.079,.007,-.093),V(sign*.076,.004,-.118),V(sign*.07,-.012,-.135)],r*1.09,12)
   pieces.push(new T.BoxGeometry(.009,r*2.589,.021).translate(sign*.066,.007,-.018))
   tube([V(sign*.009,-.006,-.001),V(sign*.008,-.007,-.006),V(sign*.0098,-.008,-.0105)],.00074,7)
   pieces.push(new T.SphereGeometry(1,10,6).scale(.00135,.00521,.00293).rotateZ(sign*.308).translate(sign*.0104,-.0098,-.0119))
 }
 tube([V(-.009,.004,0),V(-.004,.007,.002),V(.004,.007,.002),V(.009,.004,0)],r*.976,6)
 return {frames:mergeGeometries(pieces),lenses:mergeGeometries(lenses)}
}
const surface=new T.MeshStandardMaterial({roughness:.271,metalness:.449})
const optic=new T.MeshStandardMaterial({color:0x6286a3,metalness:.215,roughness:.181,transparent:true,opacity:.089,envMapIntensity:.676,depthWrite:false})
optic.onBeforeCompile=s=>{
 reflectedLight(s)
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float angle=1.-max(.0,dot(normal,normalize(vViewPosition)));
   float edge=angle*angle*angle;
   float blur=clamp(.238+.389*length(vViewPosition),.26,3.77);
   vec3 room=lightField(vViewPosition,vNormal,blur);
   vec3 reflection=room*vec3(.719,.943,1.019);
   float shine=dot(room,vec3(.238,.686,.076));
   float strength=smoothstep(.142,1.38,shine);
   outgoingLight=.286*outgoingLight+min(vec3(1.92),reflection)*.623;
   diffuseColor.a=min(.436,.038+.162*strength+.364*edge);
   #include <opaque_fragment>
 `)
}
const models=[0,1,2].map(makeFrame)
// Fit in the same measured eye frame as the skin. The bridge standoff
// is measured on the sculpted central face, not on the tip of the nose.
export const fittings=heads.map(({basis,pivot,bridge},id)=>{
   const width=fits[id][4]/137
   const plane=new T.Matrix4().setFromMatrix3(new T.Matrix3().fromArray(basis))
   plane.setPosition(V().fromArray(pivot).multiplyScalar(.001))
   return plane.multiply(new T.Matrix4().makeTranslation(0,-.003,bridge*.001)).scale(V(width,width,width))
})
const piece=new T.Matrix4(),a=new T.Matrix4()
const axis=V(0,1,0)

export function glasses(cap=84){
 const root=new T.Group()
 const pairs=models.map(({frames,lenses},i)=>{
   const f=new T.InstancedMesh(frames,surface,cap)
   const l=new T.InstancedMesh(lenses,optic,cap)
   for(const m of [f,l]){
     root.add(m)
     m.name='glasses-'+i;m.frustumCulled=false;m.count=0;m.visible=false
   }
   return {f,l}
 })
 function begin(){for(const {f,l} of pairs)f.count=l.count=0}
 function wear(id:number,person:Actor,height:number,m:T.Matrix4,dist:number,clock:number,frame?:ReturnType<typeof clipFrame>,gesture?:T.Vector4){
   if(dist>14*14||id===18||person.seed*3.509%1>.344)return
   const kind=Math.floor(person.seed*3.724)%3
   const {f,l}=pairs[kind]
   if(f.count>=cap)return
   piece.copy(m)
   if(frame){
     const yaw=frame.look*smoothstep(heads[id].pivot[1]*.001,1.245,1.57)
     piece.multiply(a.makeRotationAxis(axis,yaw)).multiply(boneMatrix(a,frame,5))
   }else{
     const pose=headPose(clock,person,height,heads[id].pivot[1]*.001)
     const yaw=((gesture?.w??0)+pose.turn)*pose.factor
     const nod=((gesture?.z??0)+pose.nod)*pose.factor
     // GLSL rotates the xz pair counterclockwise. A three.js Y
     // rotation takes the opposite sign in this coordinate plane.
     piece.multiply(a.makeTranslation(pose.shift*(1-.779*pose.factor),pose.breath*.0031,pose.z))
       .multiply(a.makeRotationY(-yaw)).multiply(a.makeTranslation(0,height*.846,.037))
       .multiply(a.makeRotationX(nod)).multiply(a.makeTranslation(0,-height*.846,-.037))
   }
   piece.multiply(fittings[id])
   f.setMatrixAt(f.count,piece)
   f.setColorAt(f.count,palette[Math.floor(person.seed*6.897)%palette.length]);f.count++
   if(dist<8.5**2)l.setMatrixAt(l.count++,piece)
 }
 function end(){
    for(const {f,l} of pairs)for(const m of [f,l]){
       m.visible=m.count>0
       if(m.visible){
          m.instanceMatrix.needsUpdate=true
          if(m.instanceColor)m.instanceColor.needsUpdate=true
       }
    }
 }
 root.name='spectacles'
 return {root,begin,wear,end}
}
