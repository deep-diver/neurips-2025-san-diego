// Public-domain Mint vehicle models. Normalized to point along +X. The
// last five fields locate the two axles, the radius at pavement contact,
// the outer edge of the wheel and its alloy hub (fraction of tire radius).
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdir,writeFile} from 'node:fs/promises'
import {Document,NodeIO} from '@gltf-transform/core'
import {weld,prune} from '@gltf-transform/functions'
import {MeshoptSimplifier as opt} from 'meshoptimizer'
import sharp from 'sharp'

const cars=[
 ["silver-sedan-car",4.74,1.47,2.045,-1.346,1.497,0.351,0.914,0.696],
 ["black-crossover-suv",4.62,1.69,2.075,-1.444,1.383,0.392,0.938,0.679],
 ["black-electric-suv",4.875,1.73,2.095,-1.525,1.528,0.415,1.048,0.728],
 ["four-door-fastback-sedan",4.82,1.406,2.018,-1.349,1.569,0.36,0.963,0.813],
 ["blue-sedan-car",4.586,1.442,1.976,-1.284,1.414,0.337,0.902,0.718],
 ["burgundy-sedan-car",4.633,1.45,1.999,-1.313,1.437,0.341,0.88,0.716],
 ["navy-blue-luxury-sedan",4.895,1.467,2.087,-1.369,1.557,0.363,0.947,0.744],
 ["beige-hatchback-car",4.282,1.49,1.978,-1.399,1.273,0.35,0.911,0.734]
]
const folder='static/city'
await Promise.all([opt.ready,mkdir(folder,{recursive:true}),mkdir('tmp/cars',{recursive:true})])
const doc=new Document(),io=new NodeIO()
const scene=doc.createScene('Harbor Drive'),buffer=doc.createBuffer()
const make=(array,type)=>doc.createAccessor('',buffer).setType(type).setArray(array)
const paint=doc.createMaterial('Clear coat').setRoughnessFactor(.312).setMetallicFactor(.159)
const images=[]
for(const [index,[slug,l,h,d,rear,front,r]] of cars.entries()){
  const file='tmp/cars/'+slug+'.glb'
  if(!existsSync(file))execFileSync('curl',['-fsSL','--max-time','450','https://mint.gg/free-3d-models/download/'+slug,'-o',file])
  const inDoc=await io.read(file)
  await inDoc.transform(weld())
  const p=inDoc.getRoot().listMeshes()[0].listPrimitives()[0]
  const pos=p.getAttribute('POSITION'),count=pos.getCount()
  const min=pos.getMin([]),max=pos.getMax([])
  const scale=[d,h,l].map((v,i)=>v/(max[i]-min[i]))
  const xyz=new Float32Array(count*3),normal=new Float32Array(count*3),uv=new Float32Array(count*2),part=new Float32Array(count*3)
  const x0=(index%4)*1024,y0=Math.floor(index/4)*1024
  for(let n=0;n<count;n++){
    const [tx,ty,tz]=pos.getElement(n,[])
    const [nx,ny,nz]=p.getAttribute('NORMAL').getElement(n,[])
    const [u,v]=p.getAttribute('TEXCOORD_0').getElement(n,[])
    const x=(tz-min[2])*scale[2]-l/2,y=(ty-min[1])*scale[1]-.008,z=d/2-(tx-min[0])*scale[0]
    xyz.set([x,y,z],n*3)
    const a=nz/scale[2],b=ny/scale[1],c=-nx/scale[0],norm=Math.hypot(a,b,c)||1
    normal.set([a/norm,b/norm,c/norm],n*3)
    uv.set([(x0+6+u*1012)/4096,(y0+6+v*1012)/2048],n*2)
    const wheel=Math.max(0,Math.min(1,(1.04-Math.hypot((x>0?front:rear)-x,y-r)/r)*12))
    part.set([x/l,y/h,Math.abs(z)/d+wheel*2],n*3)
  }
  const original=Uint32Array.from(p.getIndices().getArray())
  const map=p.getMaterial().getBaseColorTexture().getImage()
  const image=await sharp(map).resize(1012).extend({top:6,bottom:6,left:6,right:6,extendWith:'copy'}).png().toBuffer()
  images.push({input:image,left:x0,top:y0})
  const levels=[]
  for(const [lod,[limit,err]] of [[12460,.00242],[3016,.0094]].entries()){
    const [tri,error]=opt.simplify(original,xyz,3,limit*3,err,['Prune'])
    console.log(slug,lod,tri.length/3,error.toFixed(5))
    levels.push(tri)
  }
  // Both index buffers point into one store. Keep the UV seams on the
  // distant vehicle intact so there is no flicker on the doors and lamps.
  const all=new Uint32Array(levels.reduce((a,b)=>a+b.length,0))
  all.set(levels[0]);all.set(levels[1],levels[0].length)
  const [remap,num]=opt.compactMesh(all)
    const compact=(values,k)=>{
      const out=new Float32Array(num*k)
      for(let i=0;i<count;i++){
        const dst=remap[i]
        if(dst>=num)continue
        for(let t=0;t<k;t++)out[dst*k+t]=values[i*k+t]
      }
      return make(out,'VEC'+k)
    }
  const attributes={POSITION:compact(xyz,3),NORMAL:compact(normal,3),TEXCOORD_0:compact(uv,2),_TRIM:compact(part,3)}
  for(const [lod,tri] of levels.entries()){
    const start=lod===0?0:levels[0].length
    const primitive=doc.createPrimitive().setIndices(make(new Uint16Array(all.subarray(start,start+tri.length)),'SCALAR')).setMaterial(paint)
    for(const [name,attr] of Object.entries(attributes))primitive.setAttribute(name,attr)
    const name='vehicle_'+index+'_'+lod
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)))
  }
}
const atlas=await sharp({create:{width:4096,height:2048,channels:3,background:'#424854'}}).composite(images).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toBuffer()
paint.setBaseColorTexture(doc.createTexture().setImage(atlas).setMimeType('image/jpeg'))
await doc.transform(prune({keepAttributes:true}))
await io.write(folder+'/vehicles.glb',doc)
await writeFile('content/vehicles.json',JSON.stringify(cars.map(([, ...row])=>row))+'\n')
await writeFile(folder+'/sources.json',JSON.stringify(cars.map(([slug])=>'https://mint.gg/free-3d-models/'+slug),null,2)+'\n')
