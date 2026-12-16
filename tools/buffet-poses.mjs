// Offline inverse kinematics for guests carrying supper. The dish and
// spoon paths are the constraints, not separate hand-tuned animations.
import * as T from 'three'
import {legSolve} from './gait.mjs'
const V=(...v)=>new T.Vector3(...v),M=()=>new T.Matrix4()
const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const diff=(a,b)=>a.clone().sub(b),aim=(a,b)=>new T.Quaternion().setFromUnitVectors(a.normalize(),b.normalize())
const pos=(p,m)=>p.clone().applyMatrix4(m)
const around=(point,target,rot)=>M().makeRotationFromQuaternion(rot).setPosition(target.clone().sub(point.clone().applyQuaternion(rot)))
const {smootherstep:ease}=T.MathUtils
const basis=(forward,side)=>{
 const z=forward.normalize(),y=z.clone().cross(side).normalize()
 return new T.Quaternion().setFromRotationMatrix(M().makeBasis(y.clone().cross(z),y,z))
}

export const serviceClips=[['serve',152,7.48],['carry',96,6.231]]
export const hosts=['sam','maya','harper','jordan']
const angle=(angle,s)=>new T.Quaternion().setFromAxisAngle(s,angle)
const mix=(f,keys)=>{
 for(let j=1;j<keys.length;j++){
   const [a,x,y,z]=keys[j-1],[b,u,v,w]=keys[j]
   if(f<=b)return V(x,y,z).lerp(V(u,v,w),ease(f,a,b))
 }
 throw Error('Missing wrist key')
}
const folded=['index','middle','ring','pinky']
function palm(j,put,wrist,axis,side,s,handle){
 const source=basis(diff(j('middle_01'),j('hand')),diff(j('pinky_01'),j('index_01')).multiplyScalar(s))
 const grip=basis(axis,side)
 const orientation=grip.clone().multiply(source.invert())
 const hand=around(j('hand'),wrist,orientation)
 put('hand',hand)
 // The reference fingers already curl. Extend the supporting hand into
 // a shelf, and close the other hand around the serving spoon's shaft.
 const u=V(1,0,0).applyQuaternion(grip)
 if(handle){
   // Each finger curls independently around the shaft. Aim each successive
   // phalanx at a tangent of the grip without changing its measured length.
   const {along,up,origin,width}=handle
   const rim=up.clone().cross(along)
   for(const [i,finger] of [...folded,'thumb'].entries()){
     let turn=orientation.clone(),m=hand
     const thumb=finger==='thumb'
     const x=[-.031,-.009,.013,.033][i]
     const targets=thumb?[[-.055,-.026,.002],[-.028,-.023,.028],[-.006,-.009,.026]]:
       i===3?[[x,-.002,-.017],[x,.016,-.009],[x,.012,.011]]:
       i===2?[[x,.015,-.013],[x,.017,.011],[x,-.009,.021]]:
       [[x,.022,.004],[x,.003,.022],[x,-.02,.007]]
     for(let b=1;b<=3;b++){
        const id=finger+'_0'+b,a=pos(j(id),m)
        const [p,q,r]=targets[b-1]
        const target=origin.clone().addScaledVector(along,p*width).addScaledVector(up,q*width).addScaledVector(rim,r*width)
        const toe=b<3?diff(j(finger+'_0'+(b+1)),j(id)):diff(j(id),j(finger+'_02'))
        turn=aim(toe.applyQuaternion(turn),diff(target,a)).multiply(turn)
        m=around(j(id),a,turn)
        put(id,m)
     }
   }
   return orientation
 }
 // Raise the supporting thumb over the rolled rim.
 const thumb=pos(j('thumb_01'),hand)
 const turn=angle(.212,u).multiply(orientation.clone())
 put('thumb_01',around(j('thumb_01'),thumb,turn))
 for(const finger of folded){
   let turn=orientation.clone(),m=hand
   for(let index=1;index<=3;index++){
     const id=finger+'_0'+index
     const a=pos(j(id),m)
     const flex=[-.255,-.413,-.213][index-1]
     turn=angle(flex,u).multiply(turn)
     m=around(j(id),a,turn)
     put(id,m)
   }
 }
 return orientation
}
export function serve(r,name,clip,props,inspect){
 const [key,n]=clip
 const serving=key==='serve',id=hosts.indexOf(name),short=id===1||id===2
 const base=r.pose(0)
 const ref=Object.fromEntries(r.bones.map(b=>[b.name,r.world(b.name)]))
 const source=r.bones.map((b,j)=>M().fromArray(base,j*16))
 const result=[],root=ref.pelvis
 const handWidth=short?.858:1
 for(let i=0;i<n;i++){
   const f=i/n,t=f*2*Math.PI,phase=t+id*1.342
   const shift=Math.sin(phase),sway=Math.cos(phase*2+.94)
   const reach=serving?ease(f,.066,.259)*(1-ease(f,.361,.56)):0
   const transfer=serving?ease(f,.335,.59)*(1-ease(f,.786,.936)):0
   const profile=serving?1:0
   const tension=reach+.382*transfer
   const side=(id%2===0?-1:1)
   const pelvis=Q(.019+reach*.066,shift*.086-.102*reach,.028*sway)
   const chest=Q(.068+.029*sway+.218*reach+.079*transfer,.078*shift+.165*reach+.195*transfer,-.017+shift*.028+.072*transfer)
   const center=root.clone().add(V(.021*shift-.011*transfer,-.014-.012*reach+.006*Math.sin(t*3),.011*shift+.027*reach))
   const mat={pelvis:around(root,center,pelvis)}
   for(const [k,above,u] of [['spine_01','pelvis',.367],['spine_02','spine_01',.743],['spine_03','spine_02',1]]){
      mat[k]=around(ref[k],pos(ref[k],mat[above]),pelvis.clone().slerp(chest,u))
   }
   const view=Q(.267+.182*reach+.314*transfer+.091*Math.cos(phase*2),-.175*reach+.146*transfer+.283*shift+.083*Math.sin(phase*3),-.067*sway)
   for(const [k,above,u] of [['neck_01','spine_03',.47],['head','neck_01',1]]){
      mat[k]=around(ref[k],pos(ref[k],mat[above]),chest.clone().slerp(view,u))
   }
   const dish=V((serving?.152:.088)+.019*shift-.087*transfer,root.y+.116+(short?.075:.023)+.021*sway+.014*tension,
      .348+.019*profile+.031*transfer+.008*shift)
   let end=V(),spoon=V(0,0,1),held=0,roll=0
   for(const dir of ['l','r']){
      const s=dir==='l'?1:-1,j=k=>ref[k+'_'+dir],put=(k,v)=>mat[k+'_'+dir]=v
      const hip=pos(j('thigh'),mat.pelvis)
      const ankle=V(s*(.141+.006*side),j('foot').y,s*(.035*side-.047*profile))
      const knee=legSolve(hip,ankle,V(.208*s,0,1),j('thigh').distanceTo(j('calf')),j('calf').distanceTo(j('foot')))
      put('thigh',around(j('thigh'),hip,aim(diff(j('calf'),j('thigh')),diff(knee,hip))))
      put('calf',around(j('calf'),knee,aim(diff(j('foot'),j('calf')),diff(ankle,knee))))
      put('foot',around(j('foot'),ankle,Q(0,.138*s,0)))
      put('ball',mat['foot_'+dir])
      const shoulder=pos(j('upperarm'),mat.spine_03)
      let wrist,axis,lateral,guide,handle
      const a=j('upperarm').distanceTo(j('lowerarm')),b=j('lowerarm').distanceTo(j('hand'))
      const holding=serving&&dir==='r'
      if(holding){
        // At table +0.93 m. Duck the shoulder and extend the forearm
        // before reaching into the near side of the pan. Bring the
        // loaded spoon back over the tray before rolling the wrist.
        const grab=V(-.171,1.193,.784),deposit=dish.clone().add(V(-.036,.073,.019))
        const rest=V(-.144,1.186,.591+.031*shift),apex=V(-.142,1.331,.759)
        const move=(t,p)=>[t,p.x,p.y,p.z]
        end=mix(f,[move(0,rest),move(.117,apex),move(.238,grab),move(.306,grab.clone().add(V(.043,.011,.031))),
          move(.422,apex.clone().add(V(.022,.013,-.006))),move(.543,deposit.clone().add(V(-.038,.143,.084))),
          move(.649,deposit),move(.737,deposit.clone().add(V(.015,.018,.01))),move(.845,V(-.055,1.289,.521)),move(1,rest)])
        spoon=mix(f,[[0,.418,-.589,.711],[.208,.174,-.383,.923],[.39,.231,-.417,.882],
          [.52,.598,-.533,.614],[.659,.790,-.49,.437],[.739,.81,-.497,.428],[.872,.645,-.427,.642],[1,.418,-.589,.711]]).normalize()
        roll=1.18*ease(f,.603,.685)*(1-ease(f,.732,.808))
        // The shaft passes across the fingers. Use a diagonal power grip
        // so the hand continues the bend of the forearm, including during
        // supination at the plate.
        const upright=V(0,1,0).projectOnPlane(spoon).normalize().applyAxisAngle(spoon,roll*.394)
        const slant=1.088-.162*reach+.034*transfer
        handle={origin:end.clone().addScaledVector(spoon,-.242),along:spoon,up:upright.clone(),width:handWidth}
        axis=spoon.clone().multiplyScalar(Math.cos(slant)).addScaledVector(upright,Math.sin(slant))
        lateral=upright.multiplyScalar(Math.cos(slant)).addScaledVector(spoon,-Math.sin(slant))
        const grip=basis(axis.clone(),lateral.clone())
        guide=V(-.771,-1,-.533)
        wrist=end.clone().addScaledVector(spoon,-.242)
            .sub(V(-.003,-.026,.102).multiplyScalar(handWidth).applyQuaternion(grip))
        held=ease(f,.252,.322)*(1-ease(f,.661,.709))
      }else{
        // The supporting thumb rests along the lip. The other hand
        // steadies the opposite rim when there is no serving spoon.
        const direction=.652+s*.029
        axis=V(-direction*s,.009,.761).normalize()
        lateral=V(-.761,0,-direction*s)
        const span=(serving?.202:.212)-(1-handWidth)*.079
        wrist=dish.clone().addScaledVector(axis,-span).add(V(0,-.028,0))
        guide=V(.685*s,-1,-.853)
      }
      // Preserve both measured bone lengths. Solve from the collar if
      // the arm would extend beyond the comfortable elbow limit.
      const extension=shoulder.distanceTo(wrist)-a-b+.005
      if(extension>0){
        const collar=pos(j('clavicle'),mat.spine_03)
        const target=shoulder.clone().addScaledVector(diff(wrist,shoulder).normalize(),Math.min(.118,extension*1.27))
        put('clavicle',around(j('clavicle'),collar,aim(diff(j('upperarm'),j('clavicle')),diff(target,collar))))
        shoulder.copy(pos(j('upperarm'),mat['clavicle_'+dir]))
      }
      const actual=diff(wrist,shoulder).clampLength(.072,a+b-.005).add(shoulder)
      const delta=diff(actual,wrist)
      if(holding)end.add(delta)
      else if(s===1)dish.add(delta)
      const elbow=legSolve(shoulder,actual,guide,a,b)
      const hand=palm(j,put,actual,axis,lateral,s,handle)
      const upper=diff(j('lowerarm'),j('upperarm')),fore=diff(j('hand'),j('lowerarm'))
      const upperTarget=diff(elbow,shoulder),foreTarget=diff(actual,elbow)
      const align=(from,to,rotation)=>aim(from.clone().applyQuaternion(rotation),to.clone()).multiply(rotation)
      const arm=aim(upper,upperTarget)
      const distal=align(fore,foreTarget,hand)
      const proximal=align(fore,foreTarget,arm)
      // The cuffs include a second joint at the elbow specifically for
      // distributing axial wrist rotation over the entire radius.
      put('upperarm',around(j('upperarm'),shoulder,arm))
      put('lowerarm',around(j('lowerarm'),elbow,distal))
      put('lowerarm_prox',around(j('lowerarm'),elbow,proximal.slerp(distal,.376)))
      if(inspect)inspect({f,i,name,serving,side:s,dish,end,shoulder,elbow,actual,delta,held,ref,mat})
   }
   const resolve=b=>mat[b.name]??(b.parent?.isBone?resolve(b.parent):M())
   for(const [j,b] of r.bones.entries())result.push(...resolve(b).clone().multiply(source[j]).elements)
   props.push(...dish.toArray(),...end.toArray(),...spoon.toArray(),held,roll)
 }
 return result
}
