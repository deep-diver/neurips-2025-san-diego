import * as T from 'three'
import {V,PI} from './build'
import {dish,utensil} from './meals'
import {foodSurface,servedFood} from './food'
import motions from './motion.json'

function spoon(){
 return utensil(add=>{
    const profile=[[0,-.012],[.017,-.009],[.033,.002],[.034,.005],[.032,.006],[.016,-.006],[0,-.01]]
    add(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),16).scale(1,1,1.572).rotateX(-.449),0xdad6cc)
    add(new T.CylinderGeometry(.005,.007,.256,9).rotateX(PI*.5).translate(0,-.005,-.166),0xe2d9ce)
    add(new T.CylinderGeometry(.008,.011,.129,9).scale(1.266,1,.798).rotateX(PI*.5).translate(0,-.005,-.239),0xbab8af)
    add(new T.SphereGeometry(.011,9,6).scale(1.25,.734,1.122).translate(0,-.005,-.302),0xd4cabd)
 })
}

// The same fractional frame drives both the skin palette and the objects
// in the hands. The serving spoon rotates about its shaft to tip the food.
export async function placeSettings(){
 const res=await fetch('./people/service.bin')
 const values=new Float32Array(await res.arrayBuffer())
 const rows=motions.serve[1]+motions.carry[1]
 if(values.length!==4*11*rows)throw Error('Invalid buffet tracks')
 const batch=(geo:T.BufferGeometry,metal=false,meal=false)=>{
   const mat=meal?servedFood:new T.MeshStandardMaterial({vertexColors:true,roughness:metal?.292:.683,metalness:metal?.473:.042})
   const m=new T.InstancedMesh(geo,mat,40)
   m.count=0;m.frustumCulled=false;m.receiveShadow=true
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   return m
 }
 const tray=batch(dish(true))
 const portions=[0,1,2,3,4].map(i=>batch(foodSurface('plate'+i),false,true))
 const silver=batch(spoon(),true)
 const fillings=[0,1,2,3,4].map(i=>batch(foodSurface('spoon'+i),false,true))
 const bowl=new T.Matrix4().makeRotationX(-.449).setPosition(0,-.003,0)
 const axis=V(),right=V(),up=V(),gravity=V(0,1,0)
 const spoonMatrix=new T.Matrix4(),local=new T.Matrix4()
 return {
   meshes:[tray,...portions,silver,...fillings],
   place(skin:number,style:number,clip:'serve'|'carry',frame:number,root:T.Matrix4,pan=0){
     const [start,count]=motions[clip],k=Math.floor(frame),u=frame-k
     const base=skin*rows+start-motions.serve[0]
     const from=(base+k)*11,to=(base+(k+1)%count)*11
     const at=(i:number)=>values[from+i]*(1-u)+values[to+i]*u
     local.makeTranslation(at(0),at(1),at(2)).premultiply(root)
     tray.setMatrixAt(tray.count++,local)
     const meal=portions[style%portions.length]
     local.makeTranslation(at(0),at(1)+.01,at(2)).premultiply(root)
     meal.setMatrixAt(meal.count++,local)
     if(clip==='carry')return
     axis.set(at(6),at(7),at(8)).normalize()
     right.crossVectors(gravity,axis).normalize().applyAxisAngle(axis,at(10))
     up.crossVectors(axis,right)
     spoonMatrix.makeBasis(right,up,axis).setPosition(at(3),at(4),at(5)).premultiply(root)
     silver.setMatrixAt(silver.count++,spoonMatrix)
     const size=at(9)
     if(size>.012){
        const food=fillings[pan]
        local.makeScale(size,size,size).premultiply(bowl).premultiply(spoonMatrix)
        if(frame/count>.6)local.elements[13]-=.046*(1-size)
        food.setMatrixAt(food.count++,local)
     }
   }
 }
}
