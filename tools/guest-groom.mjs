// Use the stored pupil axes to transfer each hairstyle between local and
// world coordinates. This step requires only the bundled meshes and maps.
import {Matrix3,Vector3 as V,MathUtils} from 'three'
import {actor} from './face-check.mjs'
import {refine} from './crown.mjs'
import {NodeIO} from '@gltf-transform/core'
import {readFile,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import {headMap} from './groom-map.mjs'
import {comb,pack} from './groom.mjs'
import {lockGuide} from './strand-guide.mjs'
import {character} from './slices.mjs'
const io=new NodeIO()
const records=JSON.parse(await readFile('content/faces.json','utf8'))
const {smoothstep}=MathUtils
const {abs,min}=Math
const long=[1,2,7,8,9,19,21,22,24,27]
const tied=[5,20,23]
// Luminance ceilings distinguish hair from ears and the hairline.
const ceiling=[83,92,79,157,93,116,193,143,77,85,81,121,94,164,186,
 0,123,172,117,104,106,83,95,119,156,87,84,194]
const flow=[.746,.093,-.123,.726,.961,.143,-.148,.358,-.184,-.647,.61,.096,-1.281,-1.17,-1.,0,.319,-.617,0,.181,.281,-.1,-.09,.138,-.087,.218,.83,.064]
const front=[41,35,31,45,50,39,35,43,34,29,38,44,47,42,42,0,51,42,26,31,38,38,36,41,36,44,42,36]
const apply=(a,b,c,u,v,t,k)=>a.p[k]*u+b.p[k]*v+c.p[k]*t
const parts=[],anchors=[],patches=[]
for(const [id,record] of records.entries()){
 const {name,tri,pts}=await character(id)
 const doc=await io.read('static/people/guest'+id+'.glb')
 const source=doc.getRoot().listMeshes()[0].listPrimitives()[0]
 const normals=source.getAttribute('NORMAL').getArray()
 const tex=source.getAttribute('TEXCOORD_0').getArray()
 const pivot=new V().fromArray(record.pivot),basis=new Matrix3().fromArray(record.basis)
 const inverse=basis.clone().transpose()
 const vertices=pts.map((point,i)=>({
    i,p:point.clone().multiplyScalar(1000).sub(pivot).applyMatrix3(inverse),
    normal:new V().fromArray(normals,i*3).applyMatrix3(inverse),uv:[tex[2*i],tex[2*i+1]]
 }))
 const exclude=new Set(actor(id).skip)
 const crown=refine(vertices,tri,exclude,basis,long.includes(id))
 patches.push(crown.bytes)
 if(process.argv.includes('--check')){
    console.log(id,crown.vertices.length-vertices.length,crown.removed.length,crown.added.length)
    continue
 }
 const skip=id===15
 const full=long.includes(id),tail=tied.includes(id),curl=id===18
 if(skip){
    parts.push(Buffer.alloc(8))
    anchors.push(Buffer.alloc(0))
    continue
 }
 const texture=await sharp('static/people/close/'+id+'.jpg').raw().toBuffer({resolveWithObject:true})
 const center=new V(0,10,-92)
 function hairAt(r,g,blue,a,b,c,u,v,t){
    const y=apply(a,b,c,u,v,t,'y')
    const x=abs(apply(a,b,c,u,v,t,'x'))
    const z=apply(a,b,c,u,v,t,'z')
    // Leave the central face and outer ear clear even under deep shadow.
    if(y<front[id]-.162*x&&x<57&&z> -43)return false
    if(y<13&&x<52&&z> -68)return false
    if(y<11&&z> -134&&!full)return false
    if(y< -68||z< -233||x>124)return false
    if(y<82&&x<68&&z> -51){
       if(blue>121&&r>176)return false
       if(id===18&&r>82)return false
    }
    if(y>75&&r<249)return true
    if(id===27)return r-g>43&&blue<148
    if(id===18&&y>22)return true
    const intensity=.235*r+.651*g+.114*blue
    return intensity<ceiling[id]*(1+.19*smoothstep(y,23,68))
 }
 const map=headMap(crown.vertices,crown.tri,center,texture,()=>true,a=>a.p.y> -97&&abs(a.p.x)<152&&a.p.z> -264,hairAt)
 map.name=id+'/'+name;map.n=record.n+crown.vertices.length+128
 if(process.argv.includes('--preview')){
    await map.sheet().resize(393).jpeg({quality:88}).toFile('tmp/cap'+id+'.jpg')
    continue
 }
 function aim(index,n,p){
   const top=smoothstep(n.y,.168,.784)
   if(tail)return new V(-p.x,(id===5?157:17)-p.y,-196-p.z)
   if(full){
     const part=id===9?-27:2
     const separate=smoothstep(p.x-part,-31,31)*2-1
     const back=-smoothstep(-p.z,34,161)
     return new V(separate*.96*top+flow[id]*.44,-1.04+.59*top,-.061+top*(.631+1.18*back))
   }
   const face=smoothstep(n.z,-.54,.56)
   const side=smoothstep(abs(n.x),.33,.87)
   return new V(-flow[id]*face*(1.-.57*side)+.24*n.x,
     -1.48+top+.971*face,-.394-.749*top-.338*face)
 }
 function resolve(index,rgb){
   if(curl)return [44,32,25]
   return rgb.map(x=>min(255,x*.944+6.45))
 }
 const count=curl?784:tail?426:full?596:526
 const options={id:4+id,curly:curl,count,aim,resolve,reach:full?1.243:tail?1.06:.958,
   follow:curl?null:lockGuide(id,full||id===20),
   height:full?.994:tail?.973:curl?.846:1.006,sink:curl?-.424:-.289,edge:!curl,roll:.817,
   // Keep the longer strips tucked up in the crown. The shorter wisps
   // can cross the hairline, staying clear of the eyebrows and glasses.
   safe:(p,edge)=>p.y> -51&&(p.z< -52||abs(p.x)>(full?57:76)||
     p.y>(curl?41:edge?Math.max(24,front[id]-6.69-.114*abs(p.x)):front[id]+1.417)),
   filter:({point:p})=>p.y> -48&&(p.z< -45||p.y>front[id]-.115*abs(p.x)||full&&abs(p.x)>56)}
 const strips=comb(map,options)
 const nearby=vertices.filter(a=>a.p.y> -84&&a.p.z> -237&&abs(a.p.x)<152)
 const refs=Buffer.alloc(strips.vertices.length*2)
 for(const [i,{xyz:p}] of strips.vertices.entries()){
    let distance=Infinity,closest=0
    for(const {p:q,i:j} of nearby){
       const d=p.distanceToSquared(q)
       if(d<distance){distance=d;closest=j}
    }
    refs.writeUInt16LE(closest,i*2)
 }
 parts.push(pack(strips,({xyz,normal})=>({xyz:xyz.clone().applyMatrix3(basis).add(pivot),normal:normal.clone().applyMatrix3(basis).normalize()})))
 anchors.push(refs)
}
if(!process.argv.includes('--preview')&&!process.argv.includes('--check')){
 await writeFile('static/people/crown.bin',Buffer.concat(patches))
 await writeFile('static/people/fringe.bin',Buffer.concat(parts))
 await writeFile('static/people/fringe-weights.bin',Buffer.concat(anchors))
}
