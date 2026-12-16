// Fitted conference ribbons, day packs and webbing on the four talking,
// sitting and gesturing rigs. Shapes are in metres in the bind world frame.
import * as T from 'three'

const V=(...a)=>new T.Vector3(...a)
const {lerp,smoothstep}=T.MathUtils
const twopi=Math.PI*2
const curve=p=>new T.CatmullRomCurve3(p,false,'centripetal')
const tube=(p,r,n=14,s=6)=>new T.TubeGeometry(curve(p),n,r,s,false)
const block=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const power=(a,b)=>Math.sign(a)*Math.abs(a)**b
function surface(points,n,m){
 const indices=[],pos=[],uv=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const t=j/m,u=i/n
   pos.push(...points(u,t).toArray())
   uv.push(u,1-t)
   if(i&&j){
     const d=j*(n+1)+i,b=d-1,c=d-1-n,a=b-1-n
     indices.push(a,c,b,c,d,b)
   }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geom.setIndex(indices);geom.computeVertexNormals()
 const normal=geom.attributes.normal
 for(let i=0;i<=m;i++){
   const a=i*(n+1),b=a+n
   const v=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
   for(const k of [a,b])normal.setXYZ(k,v.x,v.y,v.z)
 }
 return geom
}
function ribbon(p,width,depth,count=19){
 const path=curve(p)
 const point=(u,t)=>{
   const tangent=path.getTangent(t)
   const right=V(1,0,0).addScaledVector(tangent,-tangent.x).normalize()
   const up=V().crossVectors(right,tangent).normalize()
   return path.getPoint(t)
      .addScaledVector(right,power(Math.cos(twopi*u),.256)*width*.5)
      .addScaledVector(up,power(Math.sin(twopi*u),.463)*depth*.5)
 }
 return surface(point,8,count)
}
// Hand-fitted traces under the shoulder pad and down the shirt front.
const fits={
 sam:   [.195,.096,.155,.013, .079,.111,.158, .359,.979],
 maya:  [.158,.072,.164,.014, .109,.151,.17, .329,.897],
 harper:[.164,.072,.201,.029, .122,.16,.19,  .331,.916],
 jordan:[.197,.101,.188,.014, .103,.141,.178, .362,1]
}
const black=[.095,.109,.135],seam=[.144,.166,.192],face=[.266,.291,.329],pad=[.189,.211,.238]
const silver=[.54,.533,.53],edge=[.367,.38,.407]
const ribbonInk=[.974,.963,.946]
// Nape and chest depths sampled from ten skinned poses of each body.
const nape={
 sam: [.058,.021,.064,.057,.093,.131,.155,.154],
 maya:[.076,.022,.068,.083,.126,.164,.168,.165],
 harper:[.072,.021,.066,.102,.132,.163,.182,.189],
 jordan:[.063,.021,.069,.084,.116,.149,.176,.184]
}
// Pass the wide dimension smoothly over both clavicles and wrap it
// behind the neck. Projecting a fixed world X onto the centreline would
// collapse the webbing precisely where it traverses the back of the neck.
function conferenceRibbon(name,at,gear,measure){
 const [shoulder,back,tagZ,rise,c1,c2,c3,hang]=measure
 const [rear,drop,x1,first,second,third,fourth,fifth]=nape[name]
 const casual=name==='sam'||name==='maya'
 const path=side=>[
   [at(x1*.59*side,drop*.75,-rear+(casual?-.002:.002)),V(.237*side,.187,-1)],
   [at(x1*side,drop*.19,-rear*(casual?.838:.686)),V(.841*side,.617,-.469)],
   [at(.078*side,-(rise*.916+.002),-.011),V(.416*side,.877,-.131)],
   [at(.081*side,.001-.895*rise,.037),V(.352*side,.955,.177)],
   [at(.081*side,.027,first),V(.317*side,.615,.698)],
   [at(.073*side,.086,second),V(.136*side,.414,.879)],
   [at(.062*side,.149,third),V(.08*side,.187,.92)],
   [at(.043*side,.223,fourth),V(.043*side,.13,.977)],
   [at(.022*side,hang-.064,fifth),V(0,.078,1)],
   [at(.002*side,hang,tagZ),V(0,0,1)]
 ]
 const loop=[...path(-1).reverse(),[at(0,drop,-rear),V(0,.087,-1)],...path(1)]
 const places=loop.map(pair=>pair[0]),axis=curve(places),normal=curve(loop.map(pair=>pair[1]))
 const webbing=surface((u,t)=>{
   const f=axis.getUtoTmapping(t),motion=axis.getTangent(f),out=normal.getPoint(f)
   const width=V().crossVectors(motion,out).normalize(),thick=V().crossVectors(width,motion).normalize()
   return axis.getPoint(f)
      .addScaledVector(width,power(Math.cos(twopi*u),.265)*.00915)
      .addScaledVector(thick,power(Math.sin(twopi*u),.446)*.00156)
 },8,76)
 gear(webbing,ribbonInk,0,'ribbon',false)
 gear(tube(places,.0078,25,5),ribbonInk,0,undefined,'distant')
}
export function equipment(name,neck,gear){
 const [shoulder,back,tagZ,rise,c1,c2,c3,hang,size]=fits[name]
 const at=(x,dy,z)=>V(x,neck-dy,z)
 const mainY=neck-.298*size,mainZ=-back-.084
 const h=.47*size,w=.345*size,d=.182*size
 const high=mainY+h*.5,low=mainY-h*.5
 // The ripstop shell is fuller at the bottom. A small indentation under
 // each side zip gives it a curved silhouette, even when backlit.
 const bag=(cx,cy,cz,w,h,d,k=1)=>(u,t)=>{
    const a=twopi*u,b=(t-.5)*Math.PI
    const circ=Math.cos(b),rh=Math.pow(circ,.55)
    const y=power(Math.sin(b),.66)
    const r=rh*(1-.058*y-.023*y*y)
    const x=power(Math.cos(a),.484)
    const z=power(Math.sin(a),.484)
    const fold=Math.cos(a*7+Math.sin(t*16))*.0015+Math.cos(t*(39+4*Math.sin(a)))*.001
    return V(cx+x*r*(w*.5+fold*k),cy+y*h*.5,cz+z*(Math.pow(circ,.526)*d*.5+fold*k)+y*.0024)
 }
 const spine=bag(0,mainY,mainZ,w,h,d)
 const pouchZ=mainZ-d*.435
 const pouch=bag(0,mainY-.086*size,pouchZ,w*.841,h*.534,.117*size,.82)
 const atEdge=(u,t)=>spine(u,t)
 gear(surface(spine,32,22),pad,6,'weave',false)
 gear(surface(pouch,24,14),face,6,'weave',false)
 const outer=pouchZ-.056*size
 const frontY=mainY-.05*size
 // Two curved zips run from shoulder to shoulder around the main pouch.
 const zip=(z,r,ww,top,base,col)=>{
   gear(tube([V(-ww*.97,base,z),V(-ww,base+(top-base)*.31,z),V(-.937*ww,top-.068,z),
      V(-.704*ww,top-.019,z),V(-.41*ww,top-.003,z),V(0,top,z),
      V(.41*ww,top-.003,z),V(.704*ww,top-.019,z),V(.937*ww,top-.068,z),V(ww,base+(top-base)*.31,z),V(.97*ww,base,z)],r,40),col,7,undefined,false)
 }
 zip(mainZ-.025,.006,w*.495,high-.002,low+.103,black)
 zip(mainZ-.025,.0025,w*.504,high+.003,low+.103,edge)
 zip(mainZ-.061,.0047,w*.477,high-.023,low+.11,black)
 gear(tube([atEdge(.64,.429),V(-w*.294,frontY+.006,outer+.004),V(0,frontY+.012,outer-.002),
     V(w*.294,frontY+.006,outer+.004),atEdge(.86,.429)],.005,24),black,7,undefined,false)
 const pull=block(.092,frontY-.013,outer-.006,.009,.042,.004)
 gear(pull,silver,7,undefined,false)
 gear(block(.093,frontY-.038,outer-.008,.014,.039,.004),black,7,undefined,false)
 gear(block(.003,frontY-.089,outer-.002,.053,.026,.005),[.579,.417,.273],7,undefined,false)
 gear(block(.003,frontY-.089,outer-.006,.034,.004,.002),[.306,.228,.212],7,undefined,false)
 gear(ribbon([V(-.055,high-.012,mainZ+.046),V(-.04,high+.027,mainZ+.038),
  V(0,high+.031,mainZ+.034),V(.04,high+.027,mainZ+.038),V(.055,high-.012,mainZ+.046)],.019,.011),black,7,undefined,false)
 // One inexpensive silhouette is retained for the far level.
 gear(surface(spine,10,6),pad,6,undefined,'distant')
 gear(surface(pouch,8,5),face,6,undefined,'distant')
 for(const side of [-1,1]){
   const sx=shoulder*side,x=(u,y,z)=>at(sx*u,y,z)
   const strap=[x(.49,.105,-back-.043),x(.538,.071,-back-.024),x(.558,.004,-back*.609),
     x(.564,-rise*.85,-.003),x(.585,.001-.19*rise,.04),x(.59,.055,c1-.009),x(.627,.134,c2-.01),
     x(.678,.207,c3-.009),x(.787,.274,c3-.027),x(.946,.327,.079)]
   gear(ribbon(strap,.052,.014,27),pad,6,'weave',false)
   gear(ribbon(strap,.052,.012,7),black,7,undefined,'distant')
   for(const s of [-1,1]){
     const piping=strap.map(p=>p.clone().add(V(.021*s,.003,.0032)))
     gear(tube(piping,.0029,23,5),black,7,undefined,false)
   }
   const end=x(.918,.416,-back-.038)
   const loop=[strap.at(-2),x(.947,.334,.058),x(.951,.381,-back*.56),end]
   gear(tube(loop,.0092,13,7),black,7,undefined,false)
   const buckle=strap.at(-2).clone().lerp(strap.at(-1),.11)
   const clasp=block(0,0,0,.066,.033,.015).rotateX(.376).rotateZ(side*.352).translate(buckle.x,buckle.y,buckle.z+.006)
   gear(clasp,black,7,undefined,false)
   gear(block(sx*.82,neck-.281,c3-.019,.036,.005,.004),silver,7,undefined,false)
 }
 conferenceRibbon(name,at,gear,fits[name])
 gear(block(0,neck-hang-.068,tagZ,.096,.123,.004),[1,1,1],0,'tag')
 gear(block(0,neck-hang-.008,tagZ+.004,.017,.034,.004),silver)
 gear(block(0,neck-hang-.003,tagZ+.008,.013,.009,.002),[.86,.86,.87],0,undefined,false)
 if(name==='sam'||name==='jordan'){
   const bx=-w*.499-.012,bz=mainZ-.008
   const cylinder=(r1,r2,height,y,color)=>{
     const g=new T.CylinderGeometry(r1,r2,height,12).translate(bx,low+y,bz)
     gear(g,color,7,undefined,false)
   }
   cylinder(.032,.031,.207,.141,[.382,.463,.516])
   cylinder(.019,.032,.026,.255,[.518,.566,.639])
   cylinder(.022,.021,.028,.282,black)
   cylinder(.039,.036,.146,.109,seam)
   cylinder(.042,.042,.012,.182,black)
 }
}
