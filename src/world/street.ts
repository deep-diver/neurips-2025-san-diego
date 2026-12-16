import * as T from 'three'
import {C,PI,V,WHITE,textureLoader,type Builder,type Building} from './build'
import {random} from '../space'
import {streetAngle,streetHeight} from '../marina-park-way'
import {Road} from '../traffic'
import {crossings} from '../seafront'
import {car,renderCars} from './vehicles'

export function pavingMaterial(k:Builder,lawn=false){
 const file=lawn?'leafy_grass':'concrete_pavement'
 return k.b.material('paving-'+file,()=>{
   const tile=(kind:string)=>{
     const t=textureLoader.load('./materials/'+file+'-'+kind+'.webp')
     t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=6
     if(kind==='diff')t.colorSpace=T.SRGBColorSpace
     return t
   }
   const tint=lawn?C(0x669475).multiplyScalar(2.42):C(0xfff4e9).multiplyScalar(1.61)
   return new T.MeshStandardMaterial({map:tile('diff'),normalMap:tile('nor_gl'),normalScale:new T.Vector2(.219,.219),roughness:.92,color:tint,vertexColors:true})
 })
}
export function paving(k:Builder,x:number,y:number,z:number,width:number,depth:number,lawn=false,tone=1,tint=WHITE){
 const mat=pavingMaterial(k,lawn)
 const geo=new T.PlaneGeometry(width,depth)
 const uv=geo.getAttribute('uv'),rep=lawn?4.16:5.47
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/rep,uv.getY(i)*depth/rep)
 geo.rotateX(-PI/2).translate(x,y,z)
 k.addGeometry(geo,C(tint).multiplyScalar(tone),mat,false)
}
export function asphaltMaterial(k:Builder){
 return k.b.material('asphalt',()=>{
   const scan=(name:string,channel:string)=>{
      const t=textureLoader.load('./materials/'+name+'-'+channel+'.webp')
      t.wrapS=t.wrapT=T.RepeatWrapping
      t.anisotropy=8
      if(channel==='diff')t.colorSpace=T.SRGBColorSpace
      return t
   }
   const m=new T.MeshStandardMaterial({
      map:scan('clean_asphalt','diff'),normalMap:scan('clean_asphalt','nor_gl'),
      normalScale:new T.Vector2(.675,.675),roughnessMap:scan('clean_asphalt','rough'),
      roughness:1.038,side:T.DoubleSide,color:C(0xfdeee3).multiplyScalar(1.374),vertexColors:true
   })
   const wear=scan('asphalt_02','diff'),channel=scan('asphalt_02','nor_gl'),grit=scan('asphalt_02','rough')
   m.onBeforeCompile=s=>{
     const params={oldAsphalt:{value:wear},wearNormal:{value:channel},oldRoughness:{value:grit}}
     Object.assign(s.uniforms,params)
     s.fragmentShader='uniform sampler2D oldAsphalt,wearNormal,oldRoughness;\n'+s.fragmentShader
       .replace('#include <map_fragment>',`
        vec2 lot=vMapUv;
        vec2 world=(cameraPosition-vViewPosition*mat3(viewMatrix)).xz;
        float fade=.5+.25*sin(world.x*.379+world.y*.936)+.25*cos(world.x*.412-world.y*.176);
        float age=.147+.584*smoothstep(.25,.905,fade);
        vec2 cracks=mat2(.735,.155,-.155,.735)*world*.204;
        vec3 old=texture2D(oldAsphalt,cracks).rgb;
        vec3 fresh=texture2D(map,lot*1.947).rgb;
        float patchTone=.88+.20*texture2D(oldRoughness,world*.039).x;
        diffuseColor.rgb*=mix(fresh,.729*old,age)*patchTone;
       `)
       .replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,texture2D(oldRoughness,cracks).x,age);
       `)
       .replace('#include <normal_fragment_maps>',`
          vec2 normalA=texture2D(normalMap,lot*1.947).xy*2.-1.;
          vec2 normalB=texture2D(wearNormal,cracks).xy*2.-1.;
          vec2 offset=mix(normalA,normalB*.739,age)*normalScale;
          normal=normalize(tbn*vec3(offset,1.));
       `)
   }
   return m
 })
}
export function asphalt(k:Builder,x:number,y:number,z:number,width:number,depth:number,rot=0){
 const mat=asphaltMaterial(k)
 const geo=new T.PlaneGeometry(width,depth,2,2)
 const uv=geo.getAttribute('uv')
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/6,uv.getY(i)*depth/6)
 geo.rotateX(-PI/2).rotateY(rot).translate(x,y,z)
 k.addGeometry(geo,WHITE,mat,false)
}

export function traffic(b:Building,z:number,y:number,span:number,count:number){
 const r=random(65892)
 const lane=new Road(z,span,b.floor==='upper'?crossings:[],streetAngle)
 b.onFrame.push((t,camera)=>lane.advance(t,camera.position))
 for(let j=0;j<count;j++){
   const s=j%2?1:-1,offset=span*(j+.712*r())/count
   const driver=lane.add(s*(offset-span*.5),s,s===1?5.25:6.55)
   car(b,driver.x,y,z+s*1.914,s===1?0:PI,8+j*3,driver,1,(o,x)=>{
      const a=streetAngle(x),d=s*1.936
      o.x=x+Math.sin(a)*d;o.z=z+streetHeight(x)+Math.cos(a)*d
      o.yaw=(s===1?0:PI)+a
      o.steer=streetAngle(x+s*1.62)-streetAngle(x-s*1.62)
    })
 }
 renderCars(b,-30)
}
