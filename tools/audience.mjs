// Build shape constraints for the seated participants. The seating solver
// retains the actual topology, texture coordinates, lanyard and fingers.
import * as T from 'three'
import {mkdir,writeFile} from 'node:fs/promises'
import {profiles,bind,forearms,weights,smooth} from './binding.mjs'
import {legSolve} from './gait.mjs'
import {character} from './slices.mjs'
const V=(...a)=>new T.Vector3(...a),M=()=>new T.Matrix4()
const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const diff=(a,b)=>a.clone().sub(b)
const aim=(a,b)=>new T.Quaternion().setFromUnitVectors(a.normalize(),b.normalize())
const around=(p,q,rot)=>M().makeRotationFromQuaternion(rot).setPosition(q.clone().sub(p.clone().applyQuaternion(rot)))
const {smoothstep:ramp,clamp}=T.MathUtils
// Index the right and left hand separately. A few cm of difference
// determine whether a palm brushes the leading or trailing knee.
const rest=[[.009,-.034],0,0,[-.019,.009],[.032,0],0,0,0,0,0,0,0,
 [.021,-.014],[-.008,0],[.018,0],0,[-.012,-.009],0,0,0,[-.037,-.039],
 0,0,0,0,0,[.008,-.033],[-.048,-.021]]
const typing=[16,20]
const support=[7]
const course=process.argv.includes('--table')?'table':process.argv.includes('--chat')?'chat':'audience'
const dinner=course!=='audience'
const emphasize=course==='chat'
const leads={0:-1,3:1,4:-1,7:-1,12:1,13:-1,14:-1,26:-1,27:1}
const sources=profiles.filter(p=>![2,6].includes(p[0])).concat([[22,1,.515,0,0]])
   .filter(([i])=>!dinner||i in leads)
const root='tmp/'+course
await mkdir(root,{recursive:true})
const mm=v=>Math.round(v*1000)
const target=(p,M)=>p.clone().applyMatrix4(M)
function pose(c,setup,profile){
 const {ref:r,options,arm}=setup
 const [i,kind]=profile,h=c.h
 const laptop=typing.includes(i),hands={}
 const slack=i%5*.016
 const left=i%2?1:-1
 const step=kind===1?.111:.144
 const ankleSplay=step+.024*Math.cos(i*7.67)
 const height=.606+(h-1.712)*.1
 const hipsIn=V().lerpVectors(r.thigh_l,r.thigh_r,.5)
 const seated=V(0,height,-.34)
 const incline=Q(laptop?.211:.027+.137*(.5+.5*Math.sin(i*8.214)),.041*left,.038*left)
 const chest=around(hipsIn,seated,incline)
 const mat=[chest,chest,chest,chest]
 const neck=target(r.neck_01,chest)
 const gaze=Q(laptop?.345:-.104+.064*Math.sin(i*24.14),.038*left,-.033*Math.sin(i))
 mat.push(around(r.neck_01,neck,gaze),around(r.neck_01,neck,gaze))
 for(const [s,dir,base] of [[1,'l',6],[-1,'r',11]]){
    const j=part=>r[part+'_'+dir]
    const a=j('thigh'),k=j('calf'),f=j('foot')
    const hip=target(a,chest)
    const ankle=V(s*(ankleSplay+.009*s),f.y+.003,s*left*.041+slack-.039)
    const knee=legSolve(hip,ankle,V(s*.139,0,1),a.distanceTo(k),k.distanceTo(f))
    mat[base]=around(a,hip,aim(diff(k,a),diff(knee,hip)))
    mat[base+1]=around(k,knee,aim(diff(f,k),diff(ankle,knee)))
    mat[base+2]=around(f,ankle,Q(0,s*(.083+slack)-options.yaw[dir],0))
    if(!arm[dir].free){
      mat[base+3]=mat[base+4]=chest
      continue
    }
    const shoulder=j('upperarm'),elbow=j('lowerarm'),wrist=j('hand')
    const top=target(shoulder,chest)
    const brace=support.includes(i)
    const low=kind===1
    const hand=laptop?V(.093*s,.705,-.091-.009*s):brace?V(.239*s,.564,-.264):
       V(s*(.149+slack*.464),low?.639:.653,-.082-.027*left*s)
    hand.y+=rest[i]?.[s===1?1:0]??0
    // Wrist and elbow targets in the chair frame, with +z pointing
    // across the place setting. The back arm can stay in the lap.
    const lead=dinner&&s===leads[i]
    const attend=lead||dinner&&[3,12,26].includes(i)
    const animate=lead&&emphasize
    if(attend){
       const sideways=.154+.059*Math.cos(1.83*i)
       hand.set(s*sideways,.922+.017*Math.cos(2.144*i),.062+.043*Math.sin(i+2.1))
       if(animate){
          if(i===0||i===7||i===14){
             hand.set(s*.104,1.069,-.032)
          }else if(i===26||i===4||i===13){
             hand.set(s*.245,1.014,.123)
          }else{
             hand.set(s*.139,1.139,-.061)
          }
       }
    }
    const upper=shoulder.distanceTo(elbow),lower=elbow.distanceTo(wrist)
    hand.sub(top).clampLength(Math.abs(upper-lower)+.047,upper+lower-.009).add(top)
    const bent=legSolve(top,hand,attend?V(.422*s,-.91,-.31):V(.329*s,-.644,-1),upper,lower)
    const rotA=aim(diff(elbow,shoulder),diff(bent,top))
    const rotB=aim(diff(wrist,elbow),diff(hand,bent))
    mat[base+3]=around(shoulder,top,rotA)
    mat[base+4]=around(wrist,hand,rotB)
    const pitch=animate?-.43:attend?.133:laptop?.241:brace?.476:.441
    const facing=Q(pitch,s*(animate?-.552:attend?-.319:laptop?-.247:brace?.039:-.132),0)
    facing.multiply(Q(0,0,s*(animate?-.553:attend?.944:laptop?1.511:brace?.279:1.274))).multiply(Q(-Math.PI/2,0,0))
    hands[base]={wrist,hand,rotB,facing}
 }
 return {mat,hands,neck,hip:seated,head:target(r.head,mat[5])}
}
const filter=process.argv.slice(2).map(Number).filter(Number.isFinite)
for(const profile of sources){
 const [i,kind,hips]=profile
 if(filter.length&&!filter.includes(i))continue
 const c=await character(i),{pts,tri,h}=c
 const setup=bind(c,profile)
 if(i===7){
    setup.arm.r.free=1
    setup.arm.r.sleeve.push({y:.54,p:V(-.22,.54*h,0),min:.174,r:.049})
    setup.arm.r.elbow=.626
    setup.ref.lowerarm_r=V(-.219,.628*h,-.015)
    setup.ref.hand_r=V(-.226,.493*h,.044)
 }
 const arms=forearms(c,setup.arm)
 if(i===7)for(let j=0;j<pts.length;j++){
    const p=pts[j],u=p.y/h
    if(p.x>0)continue
    const limit=.156-.043*ramp(u,.512,.683)+.04*ramp(u,.699,.824)
    arms[j]=clamp(.5+(-p.x-limit)/.042,0,1)*ramp(u,.397,.443)*(1-ramp(u,.71,.816))
 }
 const raw=pts.map((pt,j)=>weights(c,setup,hips,pt,arms[j]))
 const w=smooth(pts,tri,raw)
 const {mat,hands,neck,hip,head}=pose(c,setup,profile)
 const placed=[],control=[]
 const tmp=V()
 for(let j=0;j<pts.length;j++){
    const p=pts[j],q=V()
    const side=p.x>0?6:11
    for(let n=0;n<w[j].length;n++)if(w[j][n]>.000001){
       const limb=hands[side]
       if(limb&&n===side+4&&p.y<h*.606){
          const f=ramp(p.y/h,.465,.603)
          const handRotation=limb.facing.clone().slerp(limb.rotB,f)
          const posed=tmp.copy(p).sub(limb.wrist).applyQuaternion(handRotation).add(limb.hand)
          q.addScaledVector(posed,w[j][n])
       }else q.addScaledVector(tmp.copy(p).applyMatrix4(mat[n]),w[j][n])
    }
    const sleeve=w[j][9]+w[j][10]+w[j][14]+w[j][15]
    const legs=w[j][6]+w[j][11]
    // Keep a chair-height plateau below the rear half of the trousers.
    if(p.y/h>.286&&p.y/h<.602&&sleeve<.34&&q.z<-.046){
       q.y=Math.max(.495,q.y)
       q.z=Math.max(-.514,q.z)
    }
    placed.push(...q.toArray())
    // Confidence values for the local rigidity solve. At bends the pose is
    // approximate. Away from them it defines a well-conditioned handle.
    const u=p.y/h,stem=Math.min(w[j][side+3],w[j][side+4])
    const hold=.004+1.42*ramp(u,.653,.874)+1.14*(1-ramp(u,.117,.226))
        +.189*ramp(Math.abs(u-.275),.016,.079)*(1-ramp(u,.332,.396))
        +.226*ramp(sleeve,.556,.927)*(1-ramp(stem,.13,.355))
        +.137*ramp(u,.568,.649)*(1-ramp(sleeve,.023,.12))
    control.push(hold,sleeve,legs)
 }
 const points=pts.flatMap(p=>p.toArray())
 if(!placed.every(Number.isFinite))throw Error(c.name)
 const meta={i,typing:typing.includes(i),n:pts.length,tri:tri.length,torso:mat[3].toArray(),neck:neck.toArray().map(mm),head:head.toArray().map(mm),hip:hip.toArray().map(mm)}
 await writeFile(root+'/'+i+'.json',JSON.stringify(meta))
 const bytes=Buffer.concat([points,placed,control,Array.from(tri)].map(a=>Buffer.from(Float32Array.from(a).buffer)))
 await writeFile(root+'/'+i+'.bin',bytes)
 if(process.argv.includes('--lab'))await writeFile('tools/seatlab/'+i+'-0.bin',Buffer.from(Float32Array.from(placed).buffer))
}
if(!filter.length)await writeFile(root+'/ids.json',JSON.stringify(sources.map(p=>p[0])))
