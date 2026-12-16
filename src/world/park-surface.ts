import * as T from 'three'
import {C,PI,V,WHITE,type Builder,type Paint,type Surface} from './build'
import {type Point,random,distance} from '../space'
import {landingX,advance,coastLength,shoreline,perimeterPath,measure,smoothPath,type WayPoint,grassRise,fromEast,fromBay,shellZ,parking,lotLength} from '../peninsula'
import {embankment,parkEdge,pierStem,pierX,quay} from '../seafront'
import {asphaltMaterial,pavingMaterial} from './street'
import {shoreMaterial} from './pier'

export const grade=embankment+.09
const red=0xbc9e83,limestone=0xddd3b9
export const point=(q:WayPoint,delta:number,y:number)=>V(q.x+q.nx*delta,y,q.z+q.nz*delta)
export const yawOf=(p:WayPoint)=>Math.atan2(-p.nz,p.nx)

export function surface(k:Builder,path:Point[],level:number,material:Surface,tint:Paint=WHITE,scale=5.47){
 const shape=new T.Shape(path.map(q=>new T.Vector2(q.x,-q.z)))
 const geo=new T.ShapeGeometry(shape).rotateX(-PI/2).translate(0,level,0)
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/scale,uv.getY(i)/scale)
 k.addGeometry(geo,tint,material,false)
}
// Offset strips share the exact angles of the land mask. The normals
// interpolate at the corners of the cape and UVs remain in metres.
export function strip(k:Builder,path:WayPoint[],a:number|((p:WayPoint)=>number),b:number|((p:WayPoint)=>number),
  level:number,level2:number,mat:Surface,col:Paint=WHITE,scale=5.47,vertical=false){
 const coords:number[]=[],uvs:number[]=[],indices:number[]=[]
 for(const [i,q] of path.entries()){
   for(const [n,t] of [a,b].entries()){
     const off=typeof t==='number'?t:t(q)
     const p=point(q,off,n?level2:level)
     coords.push(p.x,p.y,p.z)
     if(vertical)uvs.push(q.dist/scale,(off+n*(level-level2))/scale)
     else uvs.push(p.x/scale,-p.z/scale)
   }
   if(i){
     const j=2*i-2
     indices.push(j,j+2,j+1,j+1,j+2,j+3)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 g.setIndex(indices);g.computeVertexNormals()
 k.addGeometry(g,col,mat,false)
}
export function smoothWalk(k:Builder,path:Point[],width:number,offset=.012,tone=1.18){
 const line=measure(path)
 strip(k,line,-width/2,width/2,grade+offset,grade+offset,pavingMaterial(k),C(0xfff9f2).multiplyScalar(tone))
}
export function promenadeEdge(k:Builder){
 // The causeway meets the open end of the mask. Only constrain the
 // outside edge of the path, with a single break at the fishing pier.
 const forest=pavingMaterial(k,true),path=pavingMaterial(k),stone=shoreMaterial(k,'gravel')
 surface(k,perimeterPath,grade-.039,forest,C(0xbfcfc2).multiplyScalar(1.592),4.186)
 strip(k,shoreline,-4.493,.214,grade,grade,path,C(0xfff8f0).multiplyScalar(1.261))
 strip(k,shoreline,.212,1.347,grade-.01,grade-.099,stone,WHITE,1.736,true)
 strip(k,shoreline,1.343,5.577,grade-.099,grade-2.974,stone,WHITE,1.822,true)
 strip(k,shoreline,-4.563,-4.372,grade+.004,grade+.004,'matte',0xb3ad9d)
 strip(k,shoreline,-4.568,-4.564,grade-.168,grade+.002,'fabric',limestone)
 const gap=(x:number,z:number,pad=0)=>z<parkEdge+1.277&&Math.abs(x-pierX)<pierStem+pad
 for(let i=0;i<shoreline.length-1;i++){
    const q=shoreline[i],r=shoreline[i+1]
    const n=Math.ceil((r.dist-q.dist)/.473)
    for(let j=0;j<n;j++){
      const a=advance(shoreline,q.dist+(r.dist-q.dist)*j/n)
      const b=advance(shoreline,q.dist+(r.dist-q.dist)*(j+1)/n)
      if(gap((a.x+b.x)/2,(a.z+b.z)/2))continue
      k.block((a.x+b.x)/2,(a.z+b.z)/2,Math.abs(a.x-b.x)+.086,Math.abs(a.z-b.z)+.086,1.42)
    }
    if(gap(q.x,q.z,1.511)||gap(r.x,r.z,1.511))continue
    const a=point(q,-.029,grade+.052),b=point(r,-.029,grade+.052)
    k.box((a.x+b.x)*.5,a.y,(a.z+b.z)*.5,.279,.146,a.distanceTo(b)+.011,limestone,'matte',Math.atan2(b.x-a.x,b.z-a.z))
 }
 const r=random(112312)
 for(let d=1.37;d<coastLength-.47;d+=3.216){
   const p=advance(shoreline,d)
   k.beam(point(p,-4.411,grade+.006),point(p,.021,grade+.006),.0078,0x9b8c78,'matte',5)
   if(!gap(p.x,p.z,2.3)&&r()<.29){
     // Flush drains and grate lines in the kerb.
     const q=point(p,-.277,grade+.007)
     k.box(q.x,q.y,q.z,.184,.021,.421,0x747575,'metal',yawOf(p))
     for(let j=-3;j<=3;j++)k.box(q.x-p.nz*.051*j,q.y+.012,q.z+p.nx*.051*j,.14,.014,.019,0x433e38,'matte',yawOf(p))
   }
 }
 // Gentle paths through the public lawns and between the two courts.
 smoothWalk(k,smoothPath([[162,-440],[184,-436],[198,-422],[200,-403],[203,-394]]),2.323)
 smoothWalk(k,smoothPath([[164,-346],[176,-365],[189,-386],[201,-394]]),2.173)
 smoothWalk(k,smoothPath([[232,-396],[243,-404],[252,-403],[261,-394]]),2.477)
 smoothWalk(k,smoothPath([[177,-467],[204,-459],[225,-453],[252,-470],[267,-473]]),2.196)
 smoothWalk(k,smoothPath([[171,-331],[203,-340],[227,-349],[245,-377],[261,-388]]),2.129)
 smoothWalk(k,smoothPath([[241,-470],[245,-443],[244,-394],[252,-369],[265,-352],[288,-329],[293,-318]]),2.107,.015)
 // Concrete around the fishing pier approach, restaurant forecourt and
 // the public entry at the back of the amphitheatre.
 const plaza=smoothPath([[239,-475.21],[246,-449.8],[290,-451.52],[329,-420.6],
   [335,-406],[359,-406.68],[363,-318.216],[330,-317.6],[314,-327.57],
   [282,-360.38],[267,-397.55],[252,-446.2],[239,-475.21]],1)
 surface(k,plaza,grade-.016,path,C(WHITE).multiplyScalar(1.12))
 smoothWalk(k,smoothPath([[291,-318],[290,-327],[275,-339],[257,-362],[246,-396],[246.4,-432],[246,-452],[249,-474]]),3.027,.021)
 smoothWalk(k,smoothPath([[312,-345],[307,-365],[307,-393],[300,-419],[300.33,-442],[310,-470]]),3.87,.016)
 smoothWalk(k,smoothPath([[353,-441],[337,-445],[320,-458],[305,-469],[263,-472]]),4.3,.018)
 smoothWalk(k,smoothPath([[363,-404],[342,-414],[318,-405],[302,-408],[282,-422]]),3.114,.019)
 smoothWalk(k,smoothPath([[328,-334],[343,-345],[359,-352]]),4.173,.019)
 smoothWalk(k,smoothPath([[251,-470],[255,-463.14],[275,-455.4],[285,-453.27],[296,-454.22]]),3.23,.019)
}
export function lawn(k:Builder){
 const turf=pavingMaterial(k,true),s=3.903
 const nx=142,nz=91
 const start=landingX,right=35.09,depth=43.32
 const g=new T.PlaneGeometry(right-start,depth,nx,nz).rotateX(-PI/2).translate((start+right)*.5,grade,shellZ)
 const pos=g.attributes.position,uv=g.attributes.uv,colors=[]
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),rise=grassRise(x,z)
   const stripe=Math.sin((x+.006*(z-shellZ)**2)*1.695)
   const tone=.951+.086*stripe
   const edge=Math.min(1,Math.abs(z-shellZ)/20)
   const tint=C(0xbac982).lerp(C(0xe0ebce),edge*.61).multiplyScalar(tone)
   colors.push(tint.r,tint.g,tint.b)
   pos.setY(i,grade+rise+.021)
   uv.setXY(i,x/s,-z/s)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 k.addGeometry(g,WHITE,turf,false)
 for(const side of [-1,1]){
    const path=measure(smoothPath([[334.5,-439.45+side*20.5],[358,-439.45+side*31.9],[392,-439.45+side*32.56],[443,-439.45+side*31.07]]))
    strip(k,path,-.862,.862,grade+.023,grade+.023,pavingMaterial(k),0xe9ded0)
 }
 // Curved service strips across the raked green, spaced more closely
 // near the platform. Follow the exact rise used by the walking camera.
 for(let i=0;i<8;i++){
   const x0=-2.79+4.064*i
   const p=(u:number,v:number)=>{
     const z=shellZ+(u-.5)*32.5,dx=z-shellZ
     const x=x0-.0069*dx*dx+v*.154
     return V(x,grade+.087+grassRise(x,z),z)
   }
   k.patch(74,1,p,()=>C(0xb8b8a4),'fabric')
   for(let j=-1;j<=1;j++){
     const q=p(.5+.34*j,.55)
     k.box(q.x,q.y,q.z,.233,.065,.574,0xf1eee9,'matte',-.014*j*10)
   }
 }
}
