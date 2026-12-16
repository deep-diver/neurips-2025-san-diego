import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import records from '../../content/daypacks.json'
import {C,V,PI,type Actor} from './build'

const black=0x1f2024,leather=0x976545,canvas=0xe8e9ed,zip=0x37373c,trim=0x34373b
const silver=0x999a9c
const palette=[0x25262d,0x18191e,0x29282d,0x32333d,0x3c414a,0x1e2633,0x2e343c,0x26314b,
 0x274042,0x222325,0x222225,0x263139,0x3c4255,0x77503c,0x585658,0x736e68,0x949194,0x413c43,
 0x473040,0x1e2c36,0x2e2d2f,0x374e6a,0x802c3a,0x56614f,0x56514f,0x494e57,0x282828,0x80807a].map(C)
const power=(v:number,n:number)=>Math.sign(v)*Math.abs(v)**n
const path=(points:T.Vector3[])=>new T.CatmullRomCurve3(points)
function fabric(n:number,m:number,fn:(u:number,t:number)=>T.Vector3){
 const geo=new T.PlaneGeometry(1,1,n,m)
 const a=geo.getAttribute('position')
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const p=fn(i/n,j/m)
   a.setXYZ(j*(n+1)+i,p.x,p.y,p.z)
 }
 geo.computeVertexNormals()
 const normal=geo.getAttribute('normal')
 for(let j=0;j<=m;j++){
   const i=j*(n+1)
   const v=V().fromBufferAttribute(normal,i).add(V().fromBufferAttribute(normal,i+n)).normalize()
   for(const p of [i,i+n])normal.setXYZ(p,v.x,v.y,v.z)
 }
 return geo
}
function panel(x:number,y:number,z:number,w:number,h:number,d:number,n:number,m:number,p=.532){
 return fabric(n,m,(u,t)=>{
    const a=2*PI*u,b=(t-.5)*PI
    const circ=Math.pow(Math.cos(b),p),dy=power(Math.sin(b),p)
    const fold=Math.cos(a*7+Math.sin(t*17))*.00207+Math.sin(t*(49+3.63*Math.sin(a*3)))*.00137
    const r=circ*(1-.063*dy-.026*dy*dy)
    return V(x+power(Math.cos(a),.574)*r*(w*.5+fold),
      y+dy*h*.5,z+power(Math.sin(a),.572)*circ*(d*.5+fold)+.0032*dy)
 })
}
function webbing(pts:T.Vector3[],width:number,d:number,n:number){
 const c=path(pts)
 return fabric(8,n,(u,t)=>{
   const dir=c.getTangent(t)
   const a=V(1,0,0).addScaledVector(dir,-dir.x).normalize(),b=V().crossVectors(a,dir).normalize()
   const radius=width*.5*(1-.294*T.MathUtils.smoothstep(t,.603,.986))
   return c.getPoint(t).addScaledVector(a,radius*power(Math.cos(PI*2*u),.333))
      .addScaledVector(b,.5*d*power(Math.sin(PI*2*u),.336))
 })
}

class Sewing{
 pieces:T.BufferGeometry[]=[]
 add(geo:T.BufferGeometry,base:number,dyed=0){
    const g=geo.index?geo.toNonIndexed():geo
    const p=g.getAttribute('position'),n=p.count,c=C(base)
    const data=new Float32Array(n*3)
    for(let i=0;i<n;i++){
       const value=.757+.216*T.MathUtils.smoothstep(p.getY(i),-.204,.031)
       data[3*i]=c.r*value;data[3*i+1]=c.g*value;data[3*i+2]=c.b*value
    }
    g.setAttribute('color',new T.BufferAttribute(data,3))
    g.setAttribute('dye',new T.BufferAttribute(new Float32Array(n).fill(dyed),1))
    g.deleteAttribute('uv')
    this.pieces.push(g)
 }
 tube(pts:T.Vector3[],radius:number,color:number,n=16){
    this.add(new T.TubeGeometry(path(pts),n,radius,5,false),color)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,dyed=0){
    this.add(new T.BoxGeometry(w,h,d).translate(x,y,z),color,dyed)
 }
 finish(){
    const m=mergeGeometries(this.pieces,false)
    for(const g of this.pieces)g.dispose()
    return m
 }
}
function backpack(kind:number,near:boolean){
 const kit=new Sewing()
 const roll=kind===1,small=kind===2
 const w=small?.294:.354,h=small?.417:roll?.488:.47,d=small?.163:roll?.176:.198
 const high=h*.5,low=-high
 const pocket=small?.135:.114
 kit.add(panel(0,0,0,w,h,d,near?24:10,near?16:7,roll?.312:.552),canvas,1)
 if(!roll)kit.add(panel(0,-.081,-d*.426,w*.856,h*.563,pocket,near?19:8,near?11:5,.39),0xc9c8cd,.969)
 else{
   kit.add(panel(0,.127,-.089,.339,.147,.052,near?20:8,near?10:4,.277),0xf4f3f6,1)
   kit.box(0,.161,-.113,.041,.142,.012,black)
 }
 if(!near)return kit.finish()
 const outside=-d*.426-pocket*.5
 // Raised opposing seams and zip teeth around the compartment.
 const seam=(z:number,a:number,top:number,base:number,r:number,color:number)=>{
    const p=[V(-a*.945,base,z),V(-a,base+(top-base)*.453,z),V(-.936*a,top-.064,z),
      V(-.711*a,top-.016,z),V(-.377*a,top,z),V(0,top+.003,z),
      V(.377*a,top,z),V(.711*a,top-.016,z),V(.936*a,top-.064,z),
      V(a,base+(top-base)*.453,z),V(.945*a,base,z)]
    kit.tube(p,r,color,31)
 }
 seam(-.014,w*.499,high-.003,low+.071,.006,black)
 seam(-.014,w*.506,high+.0005,low+.071,.0026,0x797776)
 seam(-.053,w*.471,high-.024,low+.124,.0053,zip)
 for(const s of [-1,1]){
   kit.box(s*.036,high+.002,-.029,.014,.012,.031,silver)
   kit.box(s*.0352,high-.007,-.052,.009,.009,.047,black)
 }
 kit.add(webbing([V(-.067,high-.026,.047),V(-.052,high+.021,.042),
      V(0,high+.036,.038),V(.052,high+.021,.042),V(.067,high-.026,.047)],.022,.011,17),black)
 if(roll){
   kit.box(0,.061,-.118,.041,.158,.014,zip)
   kit.box(0,.069,-.128,.059,.06,.013,black)
   kit.box(0,.081,-.136,.049,.007,.004,0x6e6b6a)
   kit.box(0,.053,-.136,.049,.004,.004,0x696664)
   kit.box(0,.009,-.136,.029,.111,.006,black)
   kit.box(.085,.129,-.115,.063,.049,.005,leather)
   kit.box(.085,.139,-.119,.041,.007,.003,0x402b20)
   kit.tube([V(-.142,-.068,-.091),V(-.03,-.023,-.099),V(.129,-.058,-.089)],.004,trim,15)
 }else{
   kit.tube([V(-.143,-.051,outside+.029),V(-.096,-.049,outside+.005),V(.005,-.048,outside-.002),
     V(.096,-.049,outside+.002),V(.142,-.051,outside+.029)],.0049,black,21)
   kit.box(.084,-.062,outside-.004,.01,.038,.005,silver)
   kit.box(.085,-.079,outside-.006,.016,.041,.005,black)
   const tint=small?0x913b42:0x282930
   kit.box(0,-.109,outside-.004,.077,.036,.005,tint)
   for(let j=-2;j<=2;j++)kit.box(j*.009,-.108,outside-.007,.006,.014-.003*Math.abs(j),.001,0xdbd9d4)
   if(!small){
     const bx=-w*.5-.009,bz=-.022
     for(const [r1,r2,ht,y,c] of [[.033,.032,.216,.146,0x596776],[.017,.033,.021,.262,silver],[.021,.021,.026,.281,black]]){
        kit.add(new T.CylinderGeometry(r1,r2,ht,12).translate(bx,low+y,bz),c)
     }
     kit.add(panel(bx+.009,low+.099,bz,.104,.183,.133,14,9,.624),0xc4c7ce,.991)
     kit.tube([V(bx+.012,low+.168,bz-.066),V(bx-.042,low+.164,bz),V(bx+.018,low+.168,bz+.073)],.005,zip,13)
   }else{
     for(const s of [-1,1])kit.box(s*.062,-.047,outside-.003,.016,.093,.006,leather)
   }
 }
 return kit.finish()
}
type Fit=NonNullable<typeof records[number]>
function straps(record:Fit){
 const kit=new Sewing()
 for(const line of record.stripes){
   const pts=Array.from({length:line.length/3},(_,i)=>V().fromArray(line,i*3).multiplyScalar(.001))
   kit.add(webbing(pts,.052,.014,40),0xa2a3a8,.966)
   for(const s of [-1,1]){
      const side=pts.slice(1,-4).map(p=>p.clone().add(V(.0211*s,.003,.004)))
      kit.tube(side,.00263,0x2d2b2b,22)
   }
   const p=pts.at(-5)!
   const buckle=new T.BoxGeometry(.054,.036,.016).rotateX(-.083).rotateZ(.251*Math.sign(p.x))
   kit.add(buckle.translate(p.x,p.y,p.z+.007),black)
   kit.box(p.x,p.y-.002,p.z+.017,.045,.006,.007,0x60616a)
   if(p.x<0){
     const tag=pts.at(-9)!
     kit.box(tag.x,tag.y,tag.z+.014,.026,.007,.005,0xb1b0b2)
   }
 }
 return kit.finish()
}

const saved=new Map<number,T.BufferGeometry>()
const model=(id:number,build:()=>T.BufferGeometry)=>{
 let geo=saved.get(id);if(!geo){geo=build();saved.set(id,geo)}
 return geo
}
const nylon=new T.MeshStandardMaterial({vertexColors:true,roughness:.715,side:T.DoubleSide})
nylon.onBeforeCompile=s=>{
 s.vertexShader='attribute float dye; varying vec3 packUV; varying float surface;\n'+s.vertexShader
    .replace('#include <color_vertex>',`
      vColor=color*mix(vec3(1.),instanceColor,dye);
      surface=dye;
      packUV=position;
    `)
 s.fragmentShader='varying vec3 packUV;varying float surface;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 thread=packUV*506.;
       float w=min(1.,length(fwidth(thread))*.152);
       float weave=sin(6.283*thread.x+3.015*thread.z)*cos(6.283*thread.y);
       diffuseColor.rgb*=1.+weave*surface*.146*(1.-w);
    `)
}
const mt=new T.Matrix4(),tall=new T.Matrix4()
const up=V(0,1,0)
type Frame={start:number;mix:number;idle:number;data:Float32Array;look:number;offset?:number}
// Frame matrices are tiny 16-joint palettes, shared with the animated
// people. Transforms for accessories must interpolate between the same two
// frames as the skin, including when someone stops at a crossing.
const tables=new WeakMap<T.DataTexture,Float32Array>()
export function clipFrame(tex:T.DataTexture,step:number,idle:number,look:number,solved?:{data:Float32Array;offset:number}):Frame{
 if(solved)return {data:solved.data,offset:solved.offset,start:1+Math.floor(step),mix:step%1,idle,look}
 let data=tables.get(tex)
 if(!data){
    data=Float32Array.from(tex.image.data as unknown as Uint16Array,T.DataUtils.fromHalfFloat)
    tables.set(tex,data)
 }
 return {data,start:1+Math.floor(step),mix:step%1,idle,look}
}
export function boneMatrix(m:T.Matrix4,q:Frame,bone:number){
 if(q.offset!==undefined)return m.fromArray(q.data,q.offset+16*bone)
 const a=256*q.start+16*bone,b=256*(q.start%72+1)+16*bone
 const data=q.data
 for(let i=0;i<16;i++){
   const f=data[a+i]*(1-q.mix)+data[b+i]*q.mix
   m.elements[i]=f+(data[16*bone+i]-f)*q.idle
 }
 return m
}

export function hikingGear(capacity:number){
 const root=new T.Group()
 root.name='conference-bags'
 const all:T.InstancedMesh[]=[]
 function mesh(g:T.BufferGeometry,count:number,near:boolean,name:string){
   const o=new T.InstancedMesh(g,nylon,count)
   o.name=name
   o.setColorAt(0,palette[0]);o.count=0
   o.frustumCulled=false;o.castShadow=near;o.receiveShadow=near
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.instanceColor!.setUsage(T.DynamicDrawUsage)
   o.visible=false;root.add(o);all.push(o)
   return o
 }
 const bags=[0,1,2].map(i=>[false,true].map(near=>{
   const g=model(i*2+Number(near),()=>backpack(i,near))
   return mesh(g,capacity,near,'bag-'+i+(near?'-close':''))
 }))
 const harness=records.map((fit,j)=>fit?mesh(model(100+j,()=>straps(fit)),Math.max(32,capacity>>3),true,'shoulder-'+j):undefined)
 const mount=records.map(rec=>{
    if(!rec)return
    return [0,1,2].map(kind=>{
       const x=rec.mount[0]*.001,y=rec.mount[1]*.001,z=rec.mount[2]*.001
       const s=rec.size*.001
       const scale=kind===2?1.021:1
       return new T.Matrix4().makeScale(s*scale,s*scale,s*scale).setPosition(x,y-(rec.hood?.023:.0),z+(kind===2?.023:0))
    })
 })
 function set(o:T.InstancedMesh,m:T.Matrix4,c:T.Color){
   if(o.count>=o.instanceMatrix.count)return
   o.setMatrixAt(o.count,m);o.setColorAt(o.count,c);o.count++
 }
 function wear(id:number,actor:Actor,m:T.Matrix4,dist:number,clock:number,frame?:Frame){
   if(dist>26*26||!mount[id]||actor.room)return
   const seed=(actor.seed*2.37726)%1
   if(seed>(frame ? .774 : .661))return
   const selected=Math.floor((actor.seed*1.08791%1)*7),type=selected===0||selected===2?2:selected===4||selected===6?1:0
   const color=palette[Math.floor(actor.seed*7.791)%palette.length]
   const close=dist<9.74**2
   mt.copy(m)
   if(frame)mt.multiply(boneMatrix(tall,frame,3))
   else{
     const p=actor.x*2+actor.z
     const slow=clock*(.793+.128*Math.sin(p*5.708)),breath=Math.sin(clock*(1.51+.28*Math.sin(p*3.542))+p)
     const x=.027*Math.sin(.752*slow+p)+.009*Math.cos(.977*slow+p*1.755)
     mt.multiply(tall.makeTranslation(x,breath*.0031,.009*Math.sin(slow*.861+3*p)+.004*breath))
   }
   if(close)set(harness[id]!,mt,color)
   mt.multiply(mount[id]![type])
   if(frame&&close)mt.multiply(tall.makeRotationAxis(up,.027*Math.sin((frame.start+frame.mix)*PI/36)*(1-frame.idle)))
   set(bags[type][close?1:0],mt,color)
 }
 function begin(){for(const o of all)o.count=0}
 function end(){
   for(const o of all){
     o.visible=o.count>0
     if(!o.visible)continue
     o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,o.count*16)
     o.instanceMatrix.needsUpdate=true
     o.instanceColor!.clearUpdateRanges();o.instanceColor!.addUpdateRange(0,o.count*3)
     o.instanceColor!.needsUpdate=true
   }
 }
 return {root,begin,wear,end}
}
