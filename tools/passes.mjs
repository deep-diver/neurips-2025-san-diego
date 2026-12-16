// Fit each strap around the clothing surface of its CC0 guest. Coordinates
// use the same normalized body dimensions as the runtime. Millimetres keep
// the fitting data small and avoid any ray tests when opening the app.
import {NodeIO} from '@gltf-transform/core'
import * as T from 'three'
import {readFile,writeFile} from 'node:fs/promises'
const profiles=JSON.parse(await readFile('content/guests.json'))
const io=new NodeIO(),out=[]
for(const [i,[name,h]] of profiles.entries()){
 const p=(await io.read('static/people/guest'+i+'.glb')).getRoot().listMeshes()[0].listPrimitives()[0]
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p.getAttribute('POSITION').getArray(),3))
 g.setIndex(new T.BufferAttribute(p.getIndices().getArray(),1))
 g.computeBoundingBox()
 const b=g.boundingBox,c=b.getCenter(new T.Vector3()),s=h/b.getSize(new T.Vector3()).y
 g.translate(-c.x,-b.min.y,-c.z)
 g.scale(s,s,s)
 const obj=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
 const ray=new T.Raycaster()
 function hit(x,y,side=1){
   ray.set(new T.Vector3(x,y,side),new T.Vector3(0,0,-side))
   const hits=ray.intersectObject(obj,false)
   // A bent arm and a handheld object sit well in front of this shirt.
   if(i===6&&side>0)return hits.find(h=>h.point.z<.142)?.point.z
   return hits[0]?.point.z
 }
 const center=i===22?.033:i===19?-.007:0
 const x=center+((i*571)%24-12)*.0015
 const y=h*(i===22?.682:.657+(i%4)*.006)
 const z=(xx,yy,d=1)=>hit(xx,yy,d)??0
 const clamp=(x,m,M)=>Math.min(M,Math.max(m,x))
 const slope=clamp((z(x,y-.007)-z(x,y-.122))/.115,-.27,.217)
 const tilt=clamp((z(x+.041,y-.043)-z(x-.041,y-.043))/.082,-.334,.334)
 let depth=z(x,y)
 for(let a=-2;a<=2;a++)for(let j=0;j<7;j++){
   const dx=a*.023,dy=-j*.02
   depth=Math.max(depth,z(x+dx,y+dy)-dx*tilt-dy*slope)
 }
 depth+=.009
 // Measure rays through the torso from a point *inside* the shoulder,
 // continuously rotating to the front. Where long hair falls on the
 // shoulders, bound the arc at the jacket collar, beneath the hair.
 const size=h/1.757
 const crest=[3,-2,-19,3,4,19,44,-8,0,-11,4,11,8,-14,12,57,5,-1,31,-4,12,-15,18,2,11,24,-2,-1][i]
 const hood=[5,15,18].includes(i)
 const crown=h*.844+.001*crest
 const strap=[]
 for(const d of [-1,1]){
   const line=[]
   const start=center+d*(hood?.098:.091)*size
   const top=crown-.088*size
   const back=hit(start,top,-1),front=hit(start,top)
   if(back==null||front==null||back>=front)throw Error('Bad shoulder '+i)
   const core=(front+back)/2,span=(front-back)/2
   const reach=span+.016*size
   for(let j=0;j<=16;j++){
     const f=j/16,angle=(1-f)*2.5761
     const px=start+.004*d*Math.sin(angle)-.009*d*Math.cos(angle)-d*.012*(1-T.MathUtils.smoothstep(f,0,.275))
     const sample=new T.Vector3(px,top,core)
     const dir=new T.Vector3(0,Math.sin(angle),Math.cos(angle))
     // Avoid choosing a high protrusion on the head or a long hairstyle.
     const max=1/Math.hypot(dir.z/reach,dir.y/(crown-top+.004))
     const offsets=[]
     for(const w of [-.008,0,.008]){
       ray.set(sample.clone().addScaledVector(dir,.337).add(new T.Vector3(w,0,0)),dir.clone().negate())
       const hits=ray.intersectObject(obj,false)
       const first=hits.map(v=>.337-v.distance).find(d=>d>0&&d<max+.013)
       if(first!=null)offsets.push(first)
     }
     const r=Math.min(max+.001,(offsets.length?Math.max(...offsets):max)+.0054)
     const pt=sample.addScaledVector(dir,r)
     line.push(pt.toArray())
   }
   // One draped section runs to the top of the badge. Take the maximum
   // across the ribbon width, so both hems clear the shirt buttons.
   const sx=line.at(-1)[0]
   for(let j=0;j<=16;j++){
     const f=j/16,px=sx+(x-sx)*f,py=top*(1-f)+(y+.004)*f
     const offset=.006+.00255*f
     const front=Math.max(...[-.009,0,.009].map(w=>z(px+w,py)))+offset
     if(!j){line.at(-1)[2]=front;continue}
     line.push([px,py,j===16?depth:front])
   }
   for(let k=0;k<18;k++)for(let j=16;j<32;j++){
     const a=line[j-1][2],b=line[j+1][2]
     line[j][2]=Math.max(line[j][2],(a+b)*.5-.00025)
   }
   // A low-pass filter across the crest removes sudden kinks from the
   // coarse jacket triangles. Keep textile contact on both sides.
   for(let step=0;step<2;step++){
     const copy=line.map(p=>p.slice())
     for(let j=1;j<=16;j++)for(let k=1;k<3;k++)
       line[j][k]=.568*copy[j][k]+.216*(copy[j-1][k]+copy[j+1][k])
   }
   strap.push(line)
 }
 const back=[strap[0][0]]
 for(let j=1;j<16;j++){
   const f=j/16,px=strap[0][0][0]*(1-f)+strap[1][0][0]*f
   const py=strap[0][0][1]*(1-f)+strap[1][0][1]*f-.012*size*Math.sin(f*Math.PI)
   back.push([px,py,z(px,py,-1)-.006])
 }
 back.push(strap[1][0])
 // Ease around the rear bend and keep the same centre on both sides
 // of each join, even when the two shoulders are at different heights.
 for(const [k,l,r] of [[0,1,0],[16,15,1]]){
    const p=back[k],a=strap[r][1],b=back[l]
    for(let j=0;j<3;j++)p[j]=p[j]*.24+.38*(a[j]+b[j])
    p[2]=Math.min(p[2],z(p[0],p[1],-1)-.006)
    a[2]=Math.min(a[2],z(a[0],a[1],-1)-.004)
 }
 for(let k=0;k<12;k++)for(let j=1;j<16;j++){
   back[j][2]=Math.min(back[j][2],.5*(back[j-1][2]+back[j+1][2])+.00022)
 }
 // Keep the bottom hanging naturally over the crossed sleeves.
 if(i===22){
    depth=.194
    for(const line of strap){
       for(let j=line.length-5;j<line.length;j++)line[j][2]=Math.max(depth,line[j][2])
    }
 }
 const mm=l=>l.map(x=>Math.round(x*1000))
 out.push({left:strap[0].flatMap(mm),right:strap[1].flatMap(mm),back:back.flatMap(mm),tag:mm([x,y,depth,tilt,i===22?.085:slope])})
 console.log(i,name,mm([x,y,depth,tilt,slope]).join('/'))
}
await writeFile(process.argv[2]||'content/passes.json',JSON.stringify(out)+'\n')
