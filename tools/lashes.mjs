// Eyelash roots follow the silhouette of the moving lids. Fit the fibres
// to the final, quantised face, then pack the moving oral surface with it.
import {Vector3 as V,Matrix3,MathUtils} from 'three'
import {records,raster,actor} from './face-check.mjs'
import {tongue} from './tongue.mjs'
import {anchors,closure,enamel,meet} from './enamel.mjs'
import {random} from './locks.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const {lerp}=MathUtils
const {floor,round,sin,cos,PI,min,max,abs}=Math
const scale=10
function sections(head){
 const {index}=head
 // Carry the rest height through rasterisation to tell the two lids apart
 // when the eyeball is fully occluded.
 const vertices=head.vertices.map(v=>({...v,uv:[v.p.y,v.p.x]}))
 const base=[]
 function trace(blink,smile){
    const {part,u,z,size}=raster({vertices,index},{scale,blink,smile})
    const data=[]
    for(let x= -52*scale;x<=52*scale;x++){
       const column=x+88*scale
       if(abs(x)<14*scale)continue
       const ref=base[x]
       if((blink||smile)&&!ref)continue
       let hi=Infinity,lo=-Infinity
       for(let row=33*scale;row<54*scale;row++){
          const j=row*size+column
          if(part[j]===1){
             hi=min(hi,row);lo=max(lo,row)
          }
       }
       if(hi>lo){
          if(!ref)continue
          const mid=.5*(ref.high.y+ref.low.y)
          for(let row=round((42-ref.high.y-2.84)*scale);row<round((42-ref.low.y+4.127)*scale);row++){
             const j=row*size+column
             if(u[j]>=mid&&u[j+size]<mid){hi=row+1;lo=row;break}
          }
          if(hi>size)continue
       }
       const position=(q,d)=>{
         const row=q+d*3
         let depth=-Infinity
         for(let h=-4;h<=4;h++)depth=max(depth,z[(row+h)*size+column])
         return new V(x/scale,42-row/scale,depth+.132)
       }
       const record={high:position(hi,-1),low:position(lo,1)}
       data[x]=record
       if(!ref)base[x]=record
    }
    return data
 }
 const open=trace(0,0),half=trace(.5,0),closed=trace(1,0),smile=trace(0,1)
 const states=[open,half,closed,smile]
 const range=sign=>{
    let first=100,last=0
    for(let j=14*scale;j<52*scale;j++){
       const row=open[sign*j]
       if(!row||row.high.y-row.low.y<1.73)continue
       first=min(first,j/scale);last=max(last,j/scale)
    }
    return [first+.228,last-.213]
 }
 const roots=(x,key)=>{
    const k=round(x*scale)
    return states.map(data=>{
       const p=new V()
       let total=0
       for(let s=-6;s<=6;s++){
          const q=data[k+s]?.[key]
          if(!q)continue
          const w=1-abs(s)/7
          p.addScaledVector(q,w);total+=w
       }
       if(total===0)throw Error('Could not reach lid '+head.i+' '+x)
       p.divideScalar(total);p.x=x
       return p
    })
 }
 return {range,roots}
}
export function groomEyes(head){
 const rand=random(2972519+head.i*79871)
 const between=(a,b)=>lerp(a,b,rand())
 const {range,roots}=sections(head)
 const extended=[1,2,5,7,8,19,20,21,23,24,27].includes(head.i)
 const vertices=[],index=[]
 for(const side of [-1,1]){
   const [left,right]=range(side)
   if(right-left<14)throw Error('Narrow eye '+head.i)
   for(const upper of [true,false]){
     const count=(upper?extended?72:61:extended?36:29)+floor(5*rand())
     const phase=rand()*6
     for(let j=0;j<count;j++){
        const t=(j+.49+.301*sin(j*2.01+phase)+between(-.188,.188))/count
        const x=lerp(left,right,t)*side
        const anchors=roots(x,upper?'high':'low')
        const rest=anchors[0]
        const scale=(.567+.438*sin(PI*t*.812))*between(.809,1.162)
        const length=(upper?extended?5.85:4.67:2.764)*scale
        const radius=(upper?extended?.113:.096:.079)*between(.791,1.162)
        const spread=side*(.434*t-.077+between(-.13,.135))
        const tilt=between(-.072,.087)
        const shade=between(.383,.986)
        const start=vertices.length
        // Four tapered sections. A triangular cross section is visible
        // from the side and underside without a two-sided material.
        const center=(at,u,blink)=>{
           const fall=upper?(.072+u*(extended?.377:.268)-blink*(.794-.19*u)):-.586-.181*u-.261*blink
           return at.clone().addScaledVector(new V(spread*(.825+u*.252),fall+tilt,.909-u*.246),length*u)
        }
        // Choose the original head binding nearest to this root.
        let distance=Infinity,binding=0
        for(const v of head.vertices)if(v.type===0){
           const d=rest.distanceToSquared(v.p)
           if(d<distance){distance=d;binding=v.source}
        }
        for(let k=0;k<4;k++){
           const u=k/3
           const positions=anchors.map((a,j)=>center(a,u,j===3?0:j*.5))
           for(let i=0;i<(k===3?1:3);i++){
              const theta=2*PI*i/3
              const dir=new V(cos(theta),sin(theta),.157).normalize()
              const p=positions[0].clone().addScaledVector(dir,radius*(1-u*.829))
              const blink=positions[2].clone().sub(positions[0])
              const bend=positions[1].clone().sub(positions[0]).addScaledVector(blink,-.5)
              const smile=positions[3].clone().sub(positions[0])
              vertices.push({p,blink,smile,jaw:bend,type:3,source:binding,
                 normal:new V(dir.x*.487,dir.y*.532,1).normalize(),
                 uv:[u,(upper?.01:.51)+shade*.48]})
           }
        }
        for(let k=0;k<3;k++)for(let i=0;i<3;i++){
           const a=start+3*k+i,b=start+3*k+(i+1)%3
           if(k===2)index.push(a,b,start+9)
           else index.push(a,b,a+3,b,b+3,a+3)
        }
     }
   }
 }
 return {vertices,index}
}
if(process.argv[1]?.endsWith('/lashes.mjs')){
 const input=readFileSync('static/people/faces.bin')
 const parts=[],header=[]
 let offset=0
 for(const spec of records){
    const head=actor(spec.index)
    const seat=spec.seat??anchors(head),seal=closure(head,spec)
    const eyelashes=groomEyes(head),mouth=tongue(head,seat),teeth=enamel(spec,seat)
    const partsToFit=[...eyelashes.vertices,...mouth.vertices,...teeth.vertices]
    const remap=[],survivors=[]
    for(const [k,v] of head.vertices.entries())if(v.type!==3&&v.type<6&&!(v.type===4&&v.uv[0]<.46)){
       remap[k]=survivors.length
       const b=spec.start+k*32
       const point=Buffer.from(input.subarray(b,b+32))
       meet(point,spec,v,seal)
       survivors.push(point)
    }
    const base=survivors.length
    const index=Array.from(head.index).filter(i=>remap[i]!==undefined).map(i=>remap[i])
    for(const i of eyelashes.index)index.push(i+base)
    for(const i of mouth.index)index.push(i+base+eyelashes.vertices.length)
    for(const i of teeth.index)index.push(i+base+eyelashes.vertices.length+mouth.vertices.length)
    const axes=new Matrix3().fromArray(spec.basis)
    const origin=new V().fromArray(spec.pivot)
    const n=base+partsToFit.length
    const block=Buffer.alloc(32*partsToFit.length)
    for(const [i,v] of partsToFit.entries()){
       const b=i*32,p=v.p.clone().applyMatrix3(axes).add(origin)
       const normal=v.normal.clone().applyMatrix3(axes)
       for(let a=0;a<3;a++){
          block.writeInt16LE(round(16*p.getComponent(a)),b+2*a)
          block.writeInt8(round(127*normal.getComponent(a)),b+8+a)
          block[b+16+a]=128+round(127*normal.getComponent(a))
       }
       block.writeUInt16LE(v.source,b+6);block[b+11]=v.type
       for(let k=0;k<2;k++)block.writeUInt16LE(round(65535*v.uv[k]),b+12+2*k)
       block[b+19]=255
       for(let k=0;k<3;k++){
          const d=v[['blink','smile','jaw'][k]].clone().applyMatrix3(axes)
          if(d.length()>20.86)throw Error('Excessive motion in '+spec.index+' '+d.toArray())
          for(let a=0;a<3;a++)block.writeInt8(round(6*d.getComponent(a)),b+20+k*4+a)
       }
       block[b+23]=255
    }
    const end=spec.start+spec.n*32
    const joined=Buffer.concat([...survivors,block,input.subarray(end,end+2*spec.remove),Buffer.from(Uint16Array.from(index).buffer)])
    header.push({...spec,n,draw:index.length,start:offset,seat,closure:seal})
    offset+=joined.length;parts.push(joined)
    console.log(spec.index,n,eyelashes.vertices.length/10,'fibres')
 }
 const folder=process.argv[2]
 writeFileSync((folder||'static/people')+'/faces.bin',Buffer.concat(parts))
 writeFileSync((folder||'content')+'/faces.json',JSON.stringify(header)+'\n')
}
