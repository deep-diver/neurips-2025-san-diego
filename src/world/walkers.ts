import * as T from 'three'
import {alternate} from './guest-detail'
import {walkingWeights} from './faces'
import {shadowOutline} from './detail'
import records from '../../content/walkers.json'
import {clothing,tailor} from './attire'
import {passTexture,type dress} from './passes'
import {random} from '../space'
import type {PedestrianFlow} from './walking'
import type {Actor} from './build'

type Guest=ReturnType<typeof dress>&{texture:T.Texture;height:number}
type Style={i:number;palette:T.DataTexture;joints:T.BufferAttribute;weights:T.BufferAttribute}

async function load(){
 const bytes=await (await fetch('./people/walking.bin')).arrayBuffer()
 let offset=0
 const result:Style[]=[]
 for(const {i,vertices} of records){
   const rows=73,cols=16*4
   const matrix=new Uint16Array(bytes,offset,rows*cols*4)
   offset+=matrix.byteLength
   const palette=new T.DataTexture(matrix,cols,rows,T.RGBAFormat,T.HalfFloatType)
   palette.needsUpdate=true
   const joint=new Uint8Array((vertices+256)*4),weight=new Uint8Array(joint.length)
   const src=new Uint8Array(bytes,offset,vertices*8)
   for(let j=0;j<vertices;j++){
     for(let n=0;n<4;n++){
       joint[j*4+n]=src[j*8+n];weight[j*4+n]=src[j*8+4+n]
     }
   }
   // The printed pass and ribbon vertices, appended by dress(), follow
   // the chest. This also keeps the pass attached to a raised jacket.
   for(let j=vertices;j<vertices+256;j++){
     joint[j*4]=3;weight[j*4]=255
   }
   result.push({i,palette,joints:new T.BufferAttribute(joint,4),weights:new T.BufferAttribute(weight,4,true)})
   offset+=src.byteLength
 }
 if(offset!==bytes.byteLength)throw new Error('Incorrect walking library')
 return result
}
let available:Promise<Style[]>|undefined
export function prepareWalking(){
 return available??=load()
}

export function arrangeStyles(flow:PedestrianFlow){
 const models=new Map<Actor,number>()
 const rand=random(4129883)
 const lookup=new Map(records.map((r,index)=>[r.i,index]))
 // Prefer other silhouettes along the entire lane, including its return
 // side, so a reader and someone walking past rarely look identical.
 const nearby=flow.people.filter(a=>!a.end&&!a.room)
 for(const p of flow.walkers){
   const family=p.a.skin%4
   const encounters=new Map<number,number>()
   for(const a of nearby){
      const style=a.action==='stand'?lookup.get(a.skin):a.skin===family?-1:undefined
      if(style===undefined)continue
      const gap=(a.x-p.x)**2+(a.z-p.z)**2
      const along=p.lane.clearance(a)
      const avoid=Math.min(gap*1.42,along*along*2.94+24)
      if(avoid<(encounters.get(style)??169))encounters.set(style,avoid)
   }
   for(const q of flow.walkers){
      if(q===p)break
      const style=models.get(q.a)!
      if(style===-1&&q.a.skin!==p.a.skin)continue
      const gap=(q.x-p.x)**2+(q.z-p.z)**2
      if(gap<(encounters.get(style)??169))encounters.set(style,gap)
   }
   let best=-1,score=(encounters.get(-1)??169)*rand()*.775
   records.forEach((cfg,index)=>{
      if(cfg.kind!==family)return
      const gap=encounters.get(index)??169,weight=gap*(.116+.884*rand())
      if(weight>score){best=index;score=weight}
   })
   models.set(p.a,best)
 }
 return models
}
function renderGuest(g:T.BufferGeometry,guest:Guest,style:Style,header:string,capacity:number,near:boolean,support:T.DataTexture){
 const scaled=new T.BufferGeometry()
 for(const [name,data] of Object.entries(g.attributes))scaled.setAttribute(name,data)
 scaled.setIndex(g.index)
 if(g.attributes.position.count>style.joints.count)throw Error('Unbound lanyard '+style.i)
 scaled.setAttribute('boneId',style.joints);scaled.setAttribute('weight4',style.weights)
 const pose=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 const reaction=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
 scaled.setAttribute('settings',pose)
 scaled.setAttribute('reaction',reaction)
 const mat=new T.MeshStandardMaterial({map:guest.texture,roughness:.82})
 mat.onBeforeCompile=s=>{
   s.uniforms.palette={value:style.palette}
   s.uniforms.footwork={value:support}
   s.uniforms.passes={value:passTexture()}
   s.uniforms.humanHeight={value:guest.height}
   s.vertexShader=header+'uniform float humanHeight; varying float cloth;\n'+s.vertexShader
     .replace('#include <beginnormal_vertex>',`
       #include <beginnormal_vertex>
       mat4 joints=skin();
       vec3 posed=(joints*vec4(position,1.)).xyz;
       mat3 look=glance(posed);
       objectNormal=look*mat3(joints)*objectNormal;
     `).replace('#include <begin_vertex>',`
       vec3 transformed=look*posed;
       float u=position.y/humanHeight;
       cloth=u;
       if(uv.x>1.5){
         transformed.z+=.009*(1.-smoothstep(.68,.819,u))*(.97+sin(settings.x*.174533));
       }
     `)
    s.fragmentShader='uniform sampler2D passes; varying float cloth;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        if(vMapUv.x>1.5){
          diffuseColor=texture2D(passes,vMapUv-vec2(2.,0.));
        }else{
          ${clothing}
        }
      `)
 }
 tailor(mat,style.i,near,'walking')
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 depth.onBeforeCompile=s=>{
    s.uniforms.palette={value:style.palette}
   s.uniforms.footwork={value:support}
    s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed=(skin()*vec4(position,1.)).xyz; transformed=glance(transformed)*transformed;')
 }
 const mesh=new T.InstancedMesh(scaled,mat,capacity)
 if(near)shadowOutline(mesh,guest.reduced.index)
 mesh.customDepthMaterial=depth;mesh.frustumCulled=false;mesh.castShadow=near;mesh.receiveShadow=true;mesh.count=0
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.name='mobile-guest-'+style.i+(near?'-near':'-far')
 return {mesh,pose,reaction}
}
export function movingGuests(guests:Guest[],styles:Style[],header:string,capacity:number,support:T.DataTexture){
 return styles.map(style=>{
   const g=guests[style.i]
   style.joints=walkingWeights(style.i,style.joints)
   style.weights=walkingWeights(style.i,style.weights)
   return [g.geo,g.reduced].flatMap((body,i)=>{
      const full=renderGuest(body,g,style,header,capacity,i===0,support)
      const mesh=alternate(full.mesh)
      const pose=mesh.geometry.getAttribute('settings') as T.InstancedBufferAttribute
      const reaction=mesh.geometry.getAttribute('reaction') as T.InstancedBufferAttribute
      return [full,{mesh,pose,reaction}]
   })
 })
}
export const mobileFeet=records.map(r=>r.feet)
