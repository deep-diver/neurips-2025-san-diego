// Fit clothing and limb landmarks once, in the scan's standing reference.
// Walking and seated deformation use the same seam welding and contour cuts.
import * as T from 'three'
import {sources} from './gait.mjs'
const vec=(...a)=>new T.Vector3(...a)
const {clamp,lerp}=T.MathUtils
const ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
export const trials=['sam','maya','harper','jordan']
export const joints=['pelvis','spine_01','spine_02','spine_03','neck_01','head',
 'thigh_l','calf_l','foot_l','upperarm_l','lowerarm_l',
 'thigh_r','calf_r','foot_r','upperarm_r','lowerarm_r']
// Last two values describe how free the right and left sleeves are. Models
// with a hand in a pocket, across the chest or on a strap keep that grip.
export const profiles=[
 [0,0,.502,.62,.62],[3,0,.508,.78,.78],[4,2,.508,.76,0],
 [5,1,.531,0,0],[6,3,.529,0,.484],[7,1,.511,0,0],[11,2,.506,0,0],
 [12,0,.509,1,1],[13,3,.517,.9,0],[14,3,.502,1,0],
 [16,2,.515,.78,.78],[17,2,.515,0,0],[18,3,.516,0,0],
 [20,1,.528,1,1],[2,2,.517,.53,.53],[25,3,.526,0,0],
 [26,0,.508,1,1],[27,1,.518,1,1],[15,2,.504,0,0]
]
// Different takes preserve the phase relationship between hip shift, the
// shoulders and head for each silhouette. Length is calibrated to the
// lane's stride category so that changing appearance never changes priority.
// Values are trial, left mid-stance, next left mid-stance and swing gain.
export const takes={
 0:['07_02',107,237,.98],   3:['07_07',110,248,.924], 4:['39_02',69,196,.79],
 5:['16_16',147,292,1.14],  6:['35_09',156,288,1.28], 7:['35_05',100,239,1.04],
 11:['16_22',80,196,1.12],  12:['39_10',130,252,.817],13:['07_08',66,216,.77],
 14:['07_10',170,292,.746], 16:['07_05',76,267,1.04], 17:['08_08',140,247,.86],
 18:['08_06',98,205,.83],   20:['35_02',90,223,1.32], 2:['08_04',78,236,.732],
 25:['16_21',65,179,1.1],   26:['39_07',165,290,.861],27:['35_12',150,282,1.42],
 15:['08_01',109,230,.728]
}
export const DY=.053
const select=(cc,s)=>cc.filter(({p})=>s*p.x>.017&&s*p.x<.224).sort((a,b)=>b.size.z-a.size.z)[0]
const at=(p,y)=>vec(p.x,y,p.z)
export function bind(c,profile){
 const {h}=c
 const [,kind,hipY,freeR,freeL]=profile
 const ref={pelvis:vec(0,hipY*h,0),spine_01:vec(0,h*.578,0),spine_02:vec(0,h*.634,0),spine_03:vec(0,h*.69,0),
   neck_01:vec(0,h*.832,0),head:vec(0,h*.902,0)}
 const yaw={},arm={},foot=[]
 const axis=vec(0,1,0),cuts=Array.from({length:41},(_,i)=>c.slice(h*(i+40)*.01,.019))
 for(const [dir,s,free] of [['l',1,freeL],['r',-1,freeR]]){
   const set=(part,v)=>ref[part+'_'+dir]=v
   const ankle=select(c.slice(h*.081),s).p
   const knee=select(c.slice(h*.273),s).p
   const thigh=select(c.slice(h*.34),s).p
   const shoeCenter=select(c.slice(h*.021),s).p
   const f=at(ankle,h*DY)
   set('foot',f);set('calf',at(knee,h*(.274+.25*(hipY-.51))).add(vec(0,0,.011)))
   set('thigh',vec(lerp(thigh.x,s*h*.046,.74),h*hipY,thigh.z-.011))
   const sole=c.pts.filter(p=>p.y<.061*h&&s*p.x>0)
   // Undo toe-out in the standing scan before solving the gait. Align
   // all four plantar contacts with the recovered sole in this local frame.
   const covariance=sole.reduce((v,p)=>v+(p.x-shoeCenter.x)*(p.z-shoeCenter.z),0)
   const variance=sole.reduce((v,p)=>v+(p.z-shoeCenter.z)**2,0)
   const angle=yaw[dir]=clamp(Math.atan2(covariance,variance),-.519,.519)
   for(const p of sole)foot.push(p.clone().sub(f).applyAxisAngle(axis,-angle).add(f))
   // Observe disconnected sleeve contours. Their junction with the torso
   // varies several centimetres between a T-shirt and a puffer jacket.
   const sleeve=[]
   for(const [index,curves] of cuts.entries()){
     const y=(index+40)/100
     const branch=curves.filter(({p,size})=>s*p.x>h*.101&&size.x<.162&&size.z<.218)
      .sort((a,b)=>b.size.z*b.size.x-a.size.z*a.size.x)[0]
     if(branch)sleeve.push({y,p:branch.p,min:s===1?branch.box.min.x:-branch.box.max.x,r:branch.size.x/2})
   }
   const high=sleeve.filter(a=>a.y<=.728).at(-1)
   const reach=clamp(high?.y??.612,.495,.684)
   const elbow=clamp(reach-.012,.576,.645)
   const near=(wanted,fallback)=>{
     const match=sleeve.sort((a,b)=>Math.abs(wanted-a.y)-Math.abs(wanted-b.y))[0]
     return match?at(match.p,wanted*h):vec(s*h*.144,wanted*h,fallback)
   }
   set('upperarm',vec(s*h*.103,.797*h,-.017))
   set('lowerarm',near(elbow,-.021))
   set('hand',near(.492,.028))
   arm[dir]={free,elbow,reach,sleeve:sleeve.sort((a,b)=>a.y-b.y)}
 }
 // Emit the same small rest skeleton expected by the existing retargeter.
 const rig={
   references:ref,
   bones:joints.map(name=>({name})),
   mesh:[{name:'shoes',geometry:{attributes:{position:{count:foot.length,getX:i=>foot[i].x,getY:i=>foot[i].y,getZ:i=>foot[i].z}}}}],
   pose:()=>new Float32Array(joints.flatMap(()=>new T.Matrix4().elements)),
   world:name=>ref[name].clone()
 }
 const width=clamp(h*.022+(ref.calf_l.x-ref.calf_r.x)*.185,.061,.083)
 const [trial,a,b,gain]=takes[c.index]??takes[0]
 const source=[trial,a,b,sources[trials[kind]][3],gain,width]
 return {arm,rig,ref,options:{yaw,source,swing:(freeR+freeL===0?.69:Math.max(freeR,freeL)),width}}
}

function torso(y){
 if(y>.829)return [4,5,ramp(y,.825,.881)]
 if(y>.761)return [3,4,ramp(y,.761,.829)]
 if(y>.63)return [2,3,ramp(y,.63,.731)]
 if(y>.567)return [1,2,ramp(y,.567,.63)]
 return [0,1,ramp(y,.496,.567)]
}
// Carve off distal arms using connectivity at a horizontal cut through
// the sleeves. A fingertip can be closer to the thigh than to the wrist.
// Distance fields alone leave rubbery slivers behind at those vertices.
export function forearms(c,arms){
 const {pts,h,tri}=c,limbs=new Int8Array(pts.length).fill(-1)
 if(!arms.l.free&&!arms.r.free)return limbs
 const cut=Math.min(...Object.values(arms).filter(a=>a.free).map(a=>a.reach-.018))
 const welded=new Map()
 const surface=pts.map((p,i)=>{
    if(p.y/h>cut)return
    const key=p.toArray().map(x=>Math.round(x*4216)).join(' ')
    if(!welded.has(key))welded.set(key,{p,ids:[],neighbours:new Set()})
    const node=welded.get(key);node.ids.push(i);return node
 })
 for(let j=0;j<tri.length;j+=3)for(let k=0;k<3;k++){
    const a=surface[tri[j+k]],b=surface[tri[j+(k+1)%3]]
    if(a&&b){a.neighbours.add(b);b.neighbours.add(a)}
 }
 for(const root of welded.values()){
   if(root.visited)continue
   const stack=[root],component=[]
   let low=1
   while(stack.length){
     const item=stack.pop()
     if(!item.visited){
        item.visited=true;component.push(item)
        low=Math.min(low,item.p.y/h)
        stack.push(...item.neighbours)
     }
   }
   const outside=low>.284&&component.every(a=>Math.abs(a.p.x)>.073*h)
   for(const node of component)for(const j of node.ids)limbs[j]=+outside
 }
 return limbs
}
export function weights(c,pose,hip,p,forearm){
 const {h}=c,y=p.y/h,s=p.x>0?1:-1,side=s>0?'l':'r',base=s>0?6:11
 const arm=pose.arm[side],x=Math.abs(p.x)
 const current=new Float64Array(joints.length)
 const split=(a,b,t,w)=>{current[a]+=w*(1-t);current[b]+=w*t}
 let sleeve=0
 if(arm.free&&x>.077*h&&y>.344&&y<.839&&arm.sleeve.length){
   const row=arm.sleeve
   const j=row.findIndex(k=>k.y>y)
   const l=j<0?row.at(-1):row[Math.max(0,j-1)],r=j<0?l:row[j]
   const t=l===r?0:clamp((y-l.y)/(r.y-l.y),0,1)
   const shoulder=ramp(y,arm.reach-.016,.79),width=lerp(lerp(l.min,r.min,t),h*.071,shoulder)
   const delta=lerp(.008,.067,shoulder)
   const xarm=lerp(lerp(l.p.x,r.p.x,t)*s,h*.132,shoulder)
   const zarm=lerp(lerp(l.p.z,r.p.z,t),-.02,shoulder)
   const fall=ramp(Math.abs(p.z-zarm),.068,.158)
   sleeve=ramp(x,width-delta*2.2,width+delta*.41)*(1-ramp(y,.754,.845))*(1-fall)
   if(y<arm.reach-.026&&Math.abs(x-xarm)<.088&&x>width-.007)sleeve=Math.max(sleeve,1-fall)
   if(forearm>=0)sleeve=forearm
   split(base+4,base+3,ramp(y,arm.elbow-.058,arm.elbow+.053),sleeve)
 }
 const body=1-sleeve
 if(y<.156){
    split(base+2,base+1,ramp(y,.068,.14),body)
 }else if(y<.348){
    split(base+1,base,ramp(y,.222,.335),body)
 }else{
    // Ease trouser folds into the pelvis and keep one connected crotch.
    const offset=ramp(x/(h*.102),0,1)
    const fade=ramp(y,hip-.184+.101*offset,hip-.089+.118*offset)
    current[base]+=body*(1-fade)
    split(...torso(y),body*fade)
 }
 return current
}

export function smooth(pts,tri,w){
 const welded=new Map()
 const refs=pts.map((p,j)=>{
   const key=p.toArray().map(x=>Math.round(x*4216)).join(' ')
   if(!welded.has(key))welded.set(key,{ids:[],next:new Set(),blend:w[j],ref:w[j]})
   const q=welded.get(key);q.ids.push(j);return q
 })
 for(let j=0;j<tri.length;j+=3)for(let t=0;t<3;t++){
    const a=refs[tri[j+t]],b=refs[tri[j+(t+1)%3]]
    a.next.add(b);b.next.add(a)
 }
 const list=Array.from(welded.values())
 for(let step=0;step<8;step++){
   for(const v of list){
     v.out=v.ref.map(x=>x*.073)
     const scale=.927/Math.max(1,v.next.size)
     for(const n of v.next)for(let b=0;b<v.out.length;b++)v.out[b]+=n.blend[b]*scale
   }
   for(const v of list)v.blend=v.out
 }
 return refs.map(v=>v.blend)
}
export function pack(w){
 const a=Array.from(w,(n,i)=>[i,n]).sort((a,b)=>b[1]-a[1]).slice(0,4)
 const total=a.reduce((n,[,v])=>n+v,0)
 const bytes=a.map(([,v])=>Math.round(v/total*255))
 bytes[0]+=255-bytes.reduce((a,b)=>a+b,0)
 return [...a.map(row=>row[0]),...bytes]
}
