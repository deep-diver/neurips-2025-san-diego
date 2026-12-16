import * as T from 'three'
import {C,V,PI,type Builder} from './build'
import {agave,lowFlowers} from './garden'
import {random,TAU} from '../space'

// A clipped succulent border, modelled in the same frame as the coping.
// Each branch has its own taper, red tips and a darker inner face.
function clump(kind:'pencil'|'rush'){
 const position:number[]=[],color:number[]=[],indices:number[]=[]
 const r=random(kind==='rush'?9264:5382)
 const vertex=(p:T.Vector3,col:T.Color)=>{
    position.push(p.x,p.y,p.z);color.push(col.r,col.g,col.b)
 }
 if(kind==='pencil'){
    const axis=V(0,1,0)
    const branch=(start:T.Vector3,dir:T.Vector3,size:number,n:number,root:T.Color,tip:T.Color)=>{
       const end=start.clone().add(dir)
       const cross=dir.clone().cross(axis).normalize(),side=cross.clone().cross(dir).normalize()
       const first=position.length/3
       for(let j=0;j<4;j++){
          const shade=[.697,.855,1.07,.884][j]
          const d=cross.clone().multiplyScalar(Math.cos(j*PI/2)*size).addScaledVector(side,Math.sin(j*PI/2)*size)
          vertex(start.clone().add(d),root.clone().multiplyScalar(shade))
          vertex(end.clone().addScaledVector(d,n===0?.341:.738),tip.clone().multiplyScalar(shade))
          const a=first+j*2,b=first+(j+1)%4*2
          indices.push(a,a+1,b,b,a+1,b+1)
       }
       if(!n)return
       for(let i=0;i<2;i++){
          const angle=(i+r()*.873)*PI
          const along=dir.clone().normalize().multiplyScalar(.864).addScaledVector(axis,.295)
          const length=dir.length()*(.51+.311*r())
          const grow=along.addScaledVector(cross,.436*Math.cos(angle)).addScaledVector(side,.447*Math.sin(angle)).setLength(length)
          const edge=C(n===1?(r()<.437?0xff7852:0xef4c30):r()<.48?0xf29f36:0xec872a)
          const bright=(.71+.531*r())*(.683+end.y*.648)
          branch(end,grow,size*.693,n-1,tip,edge.multiplyScalar(bright))
       }
    }
    const deep=C(0x515928)
    for(let i=0;i<54;i++){
       const a=i*2.39996+.426*r(),reach=Math.sqrt(i/54)
       const x=Math.sin(a)*reach,z=Math.cos(a)*reach
       const base=V(.188*x,-.018,.145*z)
       const stem=V(x*.231,.366+.23*r()-.138*reach,z*.191)
       branch(base,stem,.016+r()*.009,2,deep,C(r()<.41?0xc8ad44:0xa3a449).multiplyScalar(.774+r()*.353))
    }
 }else{
    for(let i=0;i<139;i++){
       const a=i*2.39996+r()*.261,reach=Math.sqrt(i/139)
       const normal=V(Math.cos(a),0,Math.sin(a)),side=V(-normal.z,0,normal.x)
       const len=.761+.434*r(),base=position.length/3
       const col=C([0x939436,0x61782e,0x89a538,0x668433,0x74803b,0x798d2d,0x969c52][i%7])
       const w=.006+.012*r()
       for(let j=0;j<=4;j++){
          const p=j*.25
          const d=reach*(.038+len*p*.537)
          const bend=Math.pow(reach,3)*p*p*.388
          const q=normal.clone().multiplyScalar(d)
          q.y=len*(p*(1-.28*reach)-bend)
          const f=(.312+p*.791)*(.69+.537*r())
          const width=w*(1-.875*p*p)
          vertex(q.clone().addScaledVector(side,-width),col.clone().multiplyScalar(f))
          vertex(q.clone().addScaledVector(side,width),col.clone().multiplyScalar(f*.823))
          if(j<4){
             const t=base+2*j
             indices.push(t,t+1,t+2,t+1,t+3,t+2)
          }
       }
    }
 }
 const g=new T.BufferGeometry().setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.computeVertexNormals()
 return g
}

export function terracePlanter(k:Builder,from:number,to:number,y:number,z:number){
 const seed=Math.round((from+211)*641),r=random(seed)
 const foliage=k.b.material('succulents',()=>{
   const m=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
   const breeze={value:0}
   k.b.onFrame.push(t=>{breeze.value=t})
   m.onBeforeCompile=s=>{
     s.uniforms.gust=breeze
     s.vertexShader='uniform float gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float wave=sin(instanceMatrix[3].x*2.42+gust*1.733);
       float twitch=sin(position.z*12.+position.x*9.+gust*4.36);
       vec2 lean=vec2(.027,.014)*(.312+wave+.225*twitch);
       transformed.xz+=lean*position.y*position.y;
     `)
     s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`
       #include <lights_fragment_end>
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.147,.161,.072);
     `)
   }
   return m
 })
 const w=to-from,n=Math.max(1,Math.ceil(w/.386))
 const rhythm=.387+r()*1.33
 for(let i=0;i<n;i++){
   const x=from+(i+.5)*w/n
   const q=random(seed*71+i*1171)
   const stripe=Math.sin(x*2.658)
   agave(k,x+.146*(q()-.5),y+.021,z+.243*(r()-.5),.487+r()*.263,.141+r()*.186+.065*stripe,seed+i)
   if(stripe>.06){
      agave(k,x+.168,y+.032,z+(q()>.5?.17:-.17),.251+.141*q(),.122+q()*.119,seed+i+83)
   }
   if(i%3!==1)lowFlowers(k,x,y+.027,z+.109*(r()-.5),seed+i)
 }
 for(let x=from+rhythm;x<to-.29;x+=1.622+1.562*r()){
    // Keep gaps at the two unobstructed viewpoints near the glass lifts.
    if(Math.abs(x-7.96)<1.011||Math.abs(x-40)<.916)continue
    const pencil=r()<.4,kind=pencil?'pencil':'rush'
    const count=pencil&&r()>.36?2:1
    for(let j=0;j<count;j++){
       const px=x+.32*j
       const d=(pencil?.687:.757)*(.82+.44*r())
       const height=(pencil?.451:.581)*(.741+.55*r())
       const h=new T.Matrix4().makeRotationY(TAU*r()).scale(V(d,height,d)).setPosition(px,y,z)
       const tint=C(pencil?0xffdbca:0xdde1bc).multiplyScalar(.897+.386*r())
       k.piece('planter-'+kind,()=>clump(kind),h,tint,foliage)
    }
 }
}
