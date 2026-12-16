// Build curved hair strips against the actual cutout geometry. They share
// the head's rest frame and move in the existing skinned draw call.
import {Vector3 as V,MathUtils} from 'three'
import {writeFile} from 'node:fs/promises'
import {articulated} from './groom-map.mjs'
import {random} from './locks.mjs'
import {cast} from './rig-face.mjs'
const {floor,round,cos,sin,min,max,abs,sqrt,PI}=Math
const {smoothstep,lerp:mix}=MathUtils
const tangent=(n,t)=>t.addScaledVector(n,-n.dot(t)).normalize()
const limit=(x,a,b)=>max(a,min(b,x))
function towards(id,n,point){
 const top=smoothstep(n.y,.291,.907),front=smoothstep(n.z,-.419,.76)
 if(id===1)return new V(-point.x,53-point.y,-173-point.z)
 const part=id===0?.936:-.49
 const side=smoothstep(abs(n.x),.46,.89),temple=side*(1.-top)
 const t=part*front*(1.-side*.71)+n.x*.217
 return new V(t,-.9+1.27*front-temple*.64,-.325-.871*top-.323*front)
}
function baseColor(id,rgb){
 switch(id){
   case 0: return rgb.map((c,k)=>mix(c,[33,30,28][k],.382))
   case 1: return rgb.map((c,k)=>mix(c,[98,58,37][k],.281))
   case 2: return rgb.map(c=>c*.896)
   case 3: return [37,26,21]
 }
 return rgb
}
function edgeOf(map,origin){
 // Find an outward tangent at a hairline. A thin lock can extend a
 // little beyond the measured edge without changing the whole cut.
 const n=origin.normal,u=tangent(n,new V(1,.3,0)),v=n.clone().cross(u)
 let lowest=1,out
 for(let j=0;j<7;j++){
   const a=j*2*PI/7,dir=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
   const relative=n.clone().addScaledVector(dir,.052)
   const at=map.at(relative)
   if(!at)return dir
   if(at.weight<lowest){lowest=at.weight;out=dir}
 }
 return lowest<.232?out:null
}
const byte=x=>limit(round(x),0,255)
export function comb(map,options){
 const {id,curly=false,mesh=map.n,aim=towards,resolve=baseColor}=options
 const rand=random((id+3593)*37261)
 const range=(low,hi)=>mix(low,hi,rand())
 const samples=curly?4:6
 const vertices=[],index=[]
 let cap=min(options.count??(curly?1032:id===1?396:718),floor((65534-mesh)/(samples*2)))
 const stats=[0,0,0,0]
 const picks=[]
 const add=(kind,number,edge=false)=>{
   let placed=0
   for(let tries=0;tries<number*280&&placed<number;tries++){
     // Sample the sphere by solid angle. The projection only supplies
     // the radial distance and colour, so the crown keeps its density.
     const y=range(-.805,.99999)
     const a=range(-PI,PI),r=sqrt(1-y*y)
     const n=new V(sin(a)*r,y,cos(a)*r)
     const rel=map.at(n)
     if(!rel||rel.weight<(edge?.52:.817))continue
     const {point,d,rgb,skin}=rel
     if(d<skin-1.71||d<61||d>167||point.y<(options.low??-68))continue
     if(options.filter&&!options.filter(rel))continue
     if(id===1&&point.z< -181)continue
     if(edge&&(n.z<-.524||point.y< -24))continue
     const threshold=(edge?.91:kind===0?5.2:kind===1?3.7:kind===2?2.42:4.75)**2
     if(picks.some(v=>v.distanceToSquared(point)<threshold))continue
     const out=edge?edgeOf(map,rel):null
     if(edge&&!out)continue
     if(!edge&&!curly&&kind<2&&point.y<18&&rand()<.628)continue
     let tangent0=tangent(n,aim(id,n,point))
     if(tangent0.lengthSq()<.58)continue
     if(!edge&&options.follow)options.follow(n,point,tangent0)
     const axis=n.clone().cross(tangent0).normalize()
     if(curly){
        const angle=rand()*PI*2
        tangent0.multiplyScalar(cos(angle)).addScaledVector(axis,sin(angle))
     }else tangent0.addScaledVector(axis,range(-.142,.142)).normalize()
     if(edge){
       if(tangent0.dot(out)<0)tangent0.negate()
       tangent0.addScaledVector(out,curly?.503:.381).normalize()
     }
     const free=kind===2,soft=kind===1
     const width=edge?(curly?range(5.6,11.52):range(2.61,6.748)):curly?range(7.246,17.12):free?range(3.691,8.714):range(3.58,9.59)
     const length=edge?range(5.36,9.141):curly?range(12.8,21.1):range(17.36,34.58)*(options.reach??(id===1?1.43:1))
     const lift=(edge?range(1.31,2.462):curly?range(1.87,5.14):free?range(2.091,5.448):soft?range(1.27,3.291):range(1.168,2.55))*(options.height??(id===1?.675:1))
     const tilt=range(-.59,.59)*(options.roll??1)
     const curl=range(-.64,.64)
     const heightBias=range(-.537,.31)
     const lane=8*kind+floor(rand()*8)
     const color=resolve(id,rgb,rel)
     const value=range(.947,1.066)
     const path=[],t=tangent0.clone(),dir=n.clone()
     let previous=d
     for(let j=0;j<samples;j++){
        const u=j/(samples-1)
        if(j>0)dir.addScaledVector(t,length/(samples-1)/previous).normalize()
        const sample=map.at(dir)
        if((!sample||sample.weight<.43||sample.d>166||Math.abs(sample.d-previous)>9.48)&&!edge)break
        const next=!sample||sample.weight<.3?previous:sample.d
        const radius=previous=limit(next,previous-4.841,previous+5.53)
        const side=dir.clone().cross(t).normalize()
        const fall=edge?.49:free?.342:1
        const top=sin(PI*u)**.742
        const depth=heightBias+top*lift-2.284*(1-top)*mix(1,fall,u)
        const p=map.center.clone().addScaledVector(dir,radius+depth+(options.sink??0))
        if(options.safe&&!options.safe(p,edge,free))break
        const turn=tilt+curl*u
        const w=width*.5*(.641+.27*top-.219*u)
        const across=side.multiplyScalar(w*cos(turn)).addScaledVector(dir,w*sin(turn))
        const diffuse=value*(.945+.037*top+.059*u)
        for(let side of [-1,1]){
           const xyz=p.clone().addScaledVector(across,side)
           const normal=dir.clone().multiply(new V(1.285,.926,1.))
           normal.addScaledVector(across,.024*side).normalize()
           const base=sample&&sample.weight>.41?resolve(id,sample.rgb,sample):color
           path.push({xyz,normal,rgb:base.map((x,k)=>byte(mix(x,color[k],.19)*diffuse)),u:(lane%8+(side>0?.996:.004))*.125,v:.75+(floor(lane/8)+.005+.99*u)/16})
        }
        tangent(dir,t).addScaledVector(across,curl*.015).normalize()
        if(!edge&&options.follow&&j+1<samples){
           const lock=options.follow(dir,p,t.clone())
           t.lerp(lock,free?.235:.46).normalize()
        }
     }
     if(path.length<2*samples)continue
     const i=vertices.length
     vertices.push(...path)
     for(let j=i;j<i+2*(samples-1);j+=2)index.push(j,j+2,j+1,j+2,j+3,j+1)
     picks.push(point);placed++
     stats[kind]++
   }
 }
 if(curly){
    const tips=round(cap*.176)
    add(3,cap-tips)
    add(3,tips,options.edge??true)
 }else{
    add(0,round(cap*.371))
    add(1,round(cap*.286))
    add(2,round(cap*.208))
    add(2,cap-picks.length,options.edge??true)
 }
 console.log(map.name,'strips',stats.join(' '),'vertices',vertices.length,'total',mesh+vertices.length)
 return {vertices,index}
}
export function pack({vertices,index},place){
 const out=Buffer.alloc(8+vertices.length*16+index.length*2)
 out.writeUInt32LE(vertices.length);out.writeUInt32LE(index.length,4)
 for(const [i,v] of vertices.entries()){
    const s=8+16*i
    const {rgb,u,v:t}=v
    const {xyz,normal}=place(v)
    for(const [j,key] of ['x','y','z'].entries()){
       out.writeInt16LE(round(xyz[key]*16),s+j*2)
       out.writeInt8(round(normal[key]*127),s+6+j)
       out.writeUInt8(rgb[j],s+9+j)
    }
    out.writeUInt16LE(round(u*65535),s+12)
    out.writeUInt16LE(round(t*65535),s+14)
 }
 for(const [k,x] of index.entries())out.writeUInt16LE(x,8+16*vertices.length+2*k)
 return out
}
if(process.argv[1]?.endsWith('/groom.mjs')){
 const parts=[]
 for(const [id,name] of cast.entries()){
    const map=await articulated(id)
    const strips=comb(map,{id,curly:id===3})
    parts.push(pack(strips,({xyz,normal})=>({xyz:xyz.clone().add(map.offset),normal})))
 }
 await writeFile('static/people/groom.bin',Buffer.concat(parts))
}
