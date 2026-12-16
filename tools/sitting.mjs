// Offline constraints for an audience. Seat, knees and shoes have separate
// contact conditions. Each elbow and knee is solved with its two bone lengths.
import * as T from 'three'
import {legSolve} from './gait.mjs'
const V=(...x)=>new T.Vector3(...x),M=()=>new T.Matrix4()
const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const diff=(a,b)=>a.clone().sub(b),aim=(a,b)=>new T.Quaternion().setFromUnitVectors(a.normalize(),b.normalize())
const around=(point,target,rot)=>M().makeRotationFromQuaternion(rot).setPosition(target.clone().sub(point.clone().applyQuaternion(rot)))
const pos=(p,m)=>p.clone().applyMatrix4(m)
const {clamp}=T.MathUtils
const basis=(forward,side)=>{
  const z=forward.normalize(),y=z.clone().cross(side).normalize()
  return new T.Quaternion().setFromRotationMatrix(M().makeBasis(y.clone().cross(z),y,z))
}
export const seatClips=[
 ['seat',84,9.72],['listening',76,8.25],['considering',91,10.12],['relaxed',79,9.37],['looking',93,11.12]
]
const tailoring={
 // Height to bring the compressed seat of the pants to the cushion.
 // Wrist height at 2/3 thigh, in the character's own scale.
 sam:[.056,.658,-.014],
 maya:[.094,.615,.014],
 harper:[.084,.645,.004],
 jordan:[.074,.674,-.018]
}
function fingers(j,hand,ax,lateral,s){
 const side=diff(j('pinky_01'),j('index_01')).multiplyScalar(s)
 const pose=basis(diff(j('middle_01'),j('hand')),side)
 const facing=basis(ax,lateral)
 const turn=facing.multiply(pose.invert())
 return around(j('hand'),hand,turn)
}
export function seated(r,name,clip,inspect){
 const [kind,n]=clip
 const base=r.pose(3)
 const ref=Object.fromEntries(r.bones.map(b=>[b.name,r.world(b.name)]))
 const transforms=r.bones.map((b,i)=>M().fromArray(base,i*16))
 const result=[]
 const [dy,palm,zFix]=tailoring[name]
 const bias=name==='maya'||name==='sam'?-1:1
 const p=ref.pelvis
 const attentive=kind==='listening',ponder=kind==='considering',rest=kind==='relaxed',view=kind==='looking'
 for(let i=0;i<n;i++){
   const phase=2*Math.PI*i/n
   const wave=(k,delta=0)=>Math.sin(k*phase+delta)
   const pulse=(center,width)=>Math.exp((Math.cos(phase-center)-1)/(width*width))
   const inhale=wave(2)+.31*wave(3,.29),shift=(pulse(3.62,.67)-.41*pulse(1.263,.34))*bias
   const seat=V(p.x+.006*shift,p.y+dy,p.z+zFix)
   const yaw=(ponder?.063:rest?-.043:0)*bias+.029*shift+(view?.131*(pulse(2.47,.643)-.89*pulse(5.749,.821)):0)
   const tip=attentive?.217:ponder?.149:rest?.004:view?.042:.075
   const lean=tip+.041*pulse(4.2,.373)+.0087*inhale
   const roll=(ponder?-.054:rest?.11:0)*bias+shift*.031
   const hip=Q(0,yaw*.15,roll*.036)
   const mat={pelvis:around(p,seat,hip)}
   const spine=Q(lean,yaw,roll)
   for(const [key,parent,f] of [['spine_01','pelvis',.428],['spine_02','spine_01',.668],['spine_03','spine_02',1]]){
     mat[key]=around(ref[key],pos(ref[key],mat[parent]),hip.clone().slerp(spine,f))
   }
   const chest=mat.spine_03
   const turnToLook=pulse(1.129,.425)-.822*pulse(3.851,.52)
   const nod=pulse(4.96,.135)+.61*pulse(5.295,.106)
   const turns=yaw*.611+(view?.519:rest?.287:ponder?.068:.152)*turnToLook*bias+.023*wave(4,.253)
   const attitude=(ponder?-.154:attentive?-.122:view?-.063:-.105)+.058*nod+.015*wave(3)
   for(const [key,parent,f] of [['neck_01','spine_03',.501],['head','neck_01',1]]){
     const rot=Q(attitude,turns,roll*.621+.043*shift)
     mat[key]=around(ref[key],pos(ref[key],mat[parent]),spine.clone().slerp(rot,f))
   }
   for(const dir of ['l','r']){
     const s=dir==='l'?1:-1,side=bias*s
     const j=k=>ref[k+'_'+dir],set=(k,m)=>mat[k+'_'+dir]=m
     const a=j('thigh'),k=j('calf'),foot=j('foot')
     const hipPos=pos(a,mat.pelvis)
     const span=rest?.184:attentive?.128:view?.139:ponder?.114:.151
     const ankle=V(s*(span+.006*side),foot.y,(rest?.124:attentive?-.034:view?.048:.007)+side*(ponder?.075:.034))
     const knee=legSolve(hipPos,ankle,V(s*(attentive?.12:rest?.18:.157),0,1),a.distanceTo(k),k.distanceTo(foot))
     set('thigh',around(a,hipPos,aim(diff(k,a),diff(knee,hipPos))))
     set('calf',around(k,knee,aim(diff(foot,k),diff(ankle,knee))))
     set('foot',around(foot,ankle,Q(0,s*(rest?.194:.084),0)))
     set('ball',mat['foot_'+dir])
     const shoulder=pos(j('upperarm'),chest)
     const arm=j('upperarm').distanceTo(j('lowerarm')),fore=j('lowerarm').distanceTo(j('hand'))
     const knuckle=attentive?.093:ponder?.128:rest?.173:view?.155:.151
     const dst=V(s*knuckle,palm+dy*.298,-.109+(attentive?.084:ponder?.011:rest?-.026:0)+.018*side)
     let guide=V(s*.412,-.34,-.87),forward=V(-s*.197,-.326,1),lateral=V(1,.079*s,.23*s)
     if(attentive){
       dst.y+=.014+.014*wave(2)
       forward=V(-s*.359,-.35,1)
       lateral=V(1,s*.312,s*.435)
     }
     if(ponder&&side===1){
       // Knuckles just below the chin. The head may still glance sideways.
       const jaw=pos(ref.head,mat.head)
       const at=V(.106*s,-.17,.071).applyQuaternion(Q(attitude,turns,roll))
       dst.copy(jaw).add(at)
       guide=V(s*.088,-.782,.846)
       forward=V(-s*.242,.982,-.176);lateral=V(.169,.271*s,s)
     }else if(rest&&side<0){
       dst.set(.254*s,.574,-.235)
       // Depress the supporting shoulder just enough to rest the palm
       // on the cushion, including the two rigs with a shorter reach.
       const anchor=pos(j('clavicle'),chest)
       const extension=clamp(shoulder.distanceTo(dst)-arm-fore+.011,0,.075)
       const target=shoulder.clone().add(V(0,-extension*1.17,.014))
       const rotation=aim(diff(j('upperarm'),j('clavicle')),diff(target,anchor))
       const collar=around(j('clavicle'),anchor,rotation)
       set('clavicle',collar)
       shoulder.copy(pos(j('upperarm'),collar))
       forward=V(-s*.172,-.138,1)
       lateral=V(1,.06*s,.114*s)
     }
     if(view){
       dst.z+=.022*pulse(3.86,.29)*side
       dst.y+=.028*pulse(3.86,.29)
     }
     const hand=diff(dst,shoulder).clampLength(Math.abs(arm-fore)+.062,arm+fore-.004).add(shoulder)
     const elbow=legSolve(shoulder,hand,guide,arm,fore)
     const upperRot=aim(diff(j('lowerarm'),j('upperarm')),diff(elbow,shoulder))
     const foreRot=aim(diff(j('hand'),j('lowerarm')),diff(hand,elbow))
     set('upperarm',around(j('upperarm'),shoulder,upperRot))
     set('lowerarm',around(j('lowerarm'),elbow,foreRot))
     set('lowerarm_prox',mat['lowerarm_'+dir])
     set('hand',fingers(j,hand,forward,lateral,s))
   }
   const resolve=bone=>mat[bone.name]??(bone.parent?.isBone?resolve(bone.parent):M())
   for(const [j,bone] of r.bones.entries())result.push(...resolve(bone).clone().multiply(transforms[j]).elements)
   if(inspect)inspect(i,Object.fromEntries(r.bones.map(b=>[b.name,pos(ref[b.name],resolve(b))])),mat)
 }
 return result
}
