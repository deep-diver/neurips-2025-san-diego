import * as T from 'three'
import {alternate,tierOf} from './guest-detail'
import {seatFace} from './faces'
import {shadowOutline} from './detail'
import records from '../../content/audience.json'
import gesturing from '../../content/dining.json'
import {random,roomAt,normalize,clamp} from '../space'
import {C,V,PI,painter,picture,type Building,type Diner,type Actor,type Builder} from './build'
import {clothing,tailor} from './attire'
import {passTexture,type dress} from './passes'
import {ViewSector} from '../view-sector'
import {fullLogo} from './signs'

type Guest=ReturnType<typeof dress>&{texture:T.Texture;height:number}
type Listener={actor:Actor;model:number;aim:number;pitch:number}
type Batch={mesh:T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>;motion:T.InstancedBufferAttribute}
const vertical=V(0,1,0)
const v=V(),turn=new T.Quaternion(),size=V(),world=new T.Matrix4()
let data:Promise<ArrayBuffer[]>|undefined
export const prepareAudience=()=>data??=Promise.all(['audience','table','chat'].map(name=>
  fetch('./people/'+name+'.bin').then(r=>r.arrayBuffer())))

// Work across rows, including empty seats and the aisles. A neighbour can
// be in the preceding row. Distribute similar faces, clothing and screens.
function cast(b:Building){
 const rng=random(80321)
 const cast:Listener[]=[]
 const n=records.length+4
 const separation=new Float32Array(n)
 for(const theater of b.theaters){
   const list:Listener[]=[]
   for(const actor of b.actors){
     if(actor.action!=='seat'||actor.room!==theater.room)continue
     separation.fill(26)
     let screen=26
     for(const q of list){
        const distance=(q.actor.x-actor.x)**2+(q.actor.z-actor.z)**2
        if(distance<separation[q.model])separation[q.model]=distance
        if(q.model<records.length&&records[q.model].typing)screen=Math.min(screen,distance)
     }
     let score=-1,model=0
     for(let i=0;i<n;i++){
        const typing=i<records.length&&records[i].typing
        const gap=typing?Math.min(separation[i],screen*1.513):separation[i]
        const rank=gap*(.348+.652*rng())
        if(rank>score){score=rank;model=i}
     }
     const dx=theater.screenCenter.x-actor.x,dz=theater.screenCenter.z-actor.z
     const aim=clamp(normalize(Math.atan2(dx,dz)-actor.yaw),-.783,.783)
     const pitch=-Math.atan2(theater.screenCenter.y-1.371,Math.hypot(dx,dz))
     const q={actor,model,aim,pitch}
     list.push(q)
     if(model>=records.length){
       actor.skin=model-records.length
       actor.yaw+=aim*.151
     }else cast.push(q)
   }
 }
 // The perimeter chairs in the two dining areas share the same bodies
 // and bone poses as the auditoriums. Omit the laptop and typing poses.
 const quiet=records.map((r,i)=>r.typing?-1:i).filter(i=>i>=0)
 const nearby:Listener[]=[]
 for(const a of b.diners){
    separation.fill(88)
    for(const q of nearby){
       const d=(a.x-q.actor.x)**2+(a.z-q.actor.z)**2
       if(d<separation[q.model])separation[q.model]=d
    }
    let model=0,score=-1
    for(const i of quiet){
       const rank=separation[i]*(.463+.537*rng())
       if(rank>score){score=rank;model=i}
    }
    const guest={actor:a,model,aim:(rng()-.5)*.896,pitch:rng()*.168-.134}
    nearby.push(guest)
    cast.push(guest)
 }
 return cast
}
const shape=`
 uniform float bindHeight;
 attribute vec4 motion;
 attribute vec3 bindPoint;
 attribute float arm;
 #ifdef DINING_LIMBS
    attribute vec3 atRest,express;
    attribute vec4 atRestN,expressN;
 #endif
 uniform vec3 neck,seat;
 uniform float seconds,typing;
 mat2 rotate(float angle){
   float c=cos(angle),s=sin(angle);
   return mat2(c,s,-s,c);
 }
 vec3 seated(vec3 p,inout vec3 N){
    float seed=motion.x;
    float beat=seed*5.127+seconds*(.703+.064*fract(seed*1.39));
    float inhale=sin(beat*1.834);
    float glance=pow(.5+.5*cos(beat+.83),6.);
    float nod=pow(.5+.5*cos(beat*1.092-.138),22.);
    float meal=step(.824,motion.w);
    float listen=0.,exchange=0.,neighbour=0.;
    if(meal>.5){
       // A pause between phrases, a quick glance at the person across
       // the table, then an accent on one or two beats of the next turn.
       float rate=.84+.36*fract(seed*.2391);
       float intent=sin(rate*beat*.689)+.26*sin(.53*beat);
       listen=smoothstep(-.48,.373,intent);
       neighbour=sign(fract(seed*.357)-.5);
       exchange=smoothstep(-.29,.52,-cos(beat*rate+.7))*
          smoothstep(-.36,.66,sin(beat*.457+seed));
       float answer=pow(.5+.5*cos(beat*4.187+.471),3.);
       nod+=.732*answer*listen;
       #ifdef DINING_LIMBS
          vec3 rest=atRest*2.0479375;
          vec3 emphatic=express*2.0479375;
          float lift=.47+.318*sin(beat*3.471+seed)+.156*sin(beat*7.61);
          float open=exchange*(.379+.586*lift);
          float habit=step(.169,fract(seed*1.357));
          float reach=max(habit,smoothstep(-.214,.185,-intent));
          float offset=length(rest-p);
          vec3 goal=mix(rest,emphatic,open);
          // Lift the hand over the rim instead of through the table.
          float arc=4.*reach*(1.-reach)*smoothstep(.066,.279,offset);
          p=mix(p,goal,reach);
          p.y+=arc*.113;
          p.z-=arc*.078;
          N=normalize(mix(N,mix(atRestN.xyz,expressN.xyz,open),reach));
       #endif
    }
    float up=typing*smoothstep(-.635,.369,sin(.749*beat));
    float tilt=motion.z+.017*inhale+.068*nod+typing*(.11-.488*up);
    float face=motion.y*mix(1.,up,typing)+.163*glance*sign(fract(seed)-.5)+.046*sin(beat*1.237);
    tilt+=meal*(.198-.242*listen-.068*exchange);
    face+=meal*neighbour*(.099+.483*listen-.268*exchange);
    float head=smoothstep(neck.y-.057,neck.y+.07,p.y);
    mat2 pitch=rotate(tilt*head),yaw=rotate(-face*head);
    p-=neck;
    p.yz=pitch*p.yz;p.xz=yaw*p.xz;
    N.yz=pitch*N.yz;N.xz=yaw*N.xz;
    p+=neck;
    float shift=smoothstep(.635,1.04,p.y);
    float chest=shift*(1.-.795*meal*arm);
    mat2 bend=rotate(chest*(.024*sin(.942*beat)+.014*inhale-.045*up+
                                     meal*(.084*exchange+.067*(1.-listen)-.038)));
    mat2 lean=rotate(chest*(.021*cos(.61*beat+seed)+.024*glance-.062*neighbour*listen));
    mat2 turn=rotate(-chest*.188*neighbour*listen);
    p-=seat;
    p.yz=bend*p.yz;p.xy=lean*p.xy;
    N.yz=bend*N.yz;N.xy=lean*N.xy;
    p.xz=turn*p.xz;N.xz=turn*N.xz;
    p+=seat;
    if(typing>.5){
       float fingers=arm*(1.-smoothstep(.677,.865,p.y));
       float tap=pow(.5+.5*sin(21.435*seconds+seed+11.34*sign(p.x)+p.x*112.),3.);
       p.y+=fingers*(1.-up)*(.0031+.008*tap);
       p.x+=fingers*(1.-up)*.0091*sin(beat*4.61+6.4*p.x);
    }
    return p;
 }
`
function batch(geo:T.BufferGeometry,texture:T.Texture,i:number,count:number,time:{value:number},near:boolean,height:number):Batch{
 const motion=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
 geo.setAttribute('motion',motion)
 const record=records[i]
 const material=new T.MeshStandardMaterial({map:texture,roughness:.803})
 const chat=geo.hasAttribute('atRest')

 const header=(chat?'#define DINING_LIMBS 1\n':'')+shape
 const pose={
    bindHeight:{value:height},seconds:time,neck:{value:V().fromArray(record.neck).multiplyScalar(.001)},
    seat:{value:V().fromArray(record.hip).multiplyScalar(.001)},typing:{value:record.typing?1:0}
 }
 material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,pose)
   s.uniforms.passes={value:passTexture()}
   s.vertexShader=header+'varying float cloth; varying vec2 illumination;\n'+s.vertexShader
     .replace('#include <beginnormal_vertex>',`
       #include <beginnormal_vertex>
       vec3 awake=seated(position,objectNormal);
       cloth=bindPoint.y/bindHeight;
       illumination=vec2(motion.w,typing*smoothstep(.66,.83,cloth)*max(.0,objectNormal.z-objectNormal.y*.71));
     `)
     .replace('#include <begin_vertex>','vec3 transformed=awake;')
   s.fragmentShader='uniform sampler2D passes; varying float cloth; varying vec2 illumination;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`
       if(vMapUv.x>1.5){
          diffuseColor=texture2D(passes,vMapUv-vec2(2.,0.));
       }else{
          ${clothing}
       }
       diffuseColor.rgb*=illumination.x*vec3(.939,.94,1.063);
     `)
     .replace('#include <emissivemap_fragment>',`
       totalEmissiveRadiance+=vec3(.081,.096,.157)*illumination.y*diffuseColor.rgb;
     `)
 }
 tailor(material,record.i,near,chat?'dining':'audience')
 const mesh=new T.InstancedMesh(geo,material,count)
 mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true
 // Sunlit tables cast the same pose that the colour pass sees. In
 // particular a talking hand should not leave a shadow on the lap.
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 depth.onBeforeCompile=s=>{
    Object.assign(s.uniforms,pose)
    s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>',
       'vec3 nSeat=normal;vec3 transformed=seated(position,nSeat);')
 }
 depth.customProgramCacheKey=()=>chat?'dining-depth':'audience-depth'
 mesh.customDepthMaterial=depth
 mesh.name='audience-'+record.i
 return {mesh,motion}
}

function keyboards(){
 const keys=picture(painter(640,448,c=>{
   c.fillStyle='#737782';c.fillRect(0,0,640,448)
   c.fillStyle='#494953';c.fillRect(201,279,238,151)
   c.fillStyle='#696a75';c.fillRect(204,282,232,145)
   for(let r=0;r<6;r++){
     for(let i=0;i<15;i++){
       if(r===5&&i>4&&i<10)continue
       const x=35+i*38,y=28+r*39
       c.fillStyle='#17191b';c.beginPath();c.roundRect(x,y,r===5&&i===4?223:35,34,4);c.fill()
       c.fillStyle='#b0b2b5';c.fillRect(x+13,y+13,8,3)
     }
   }
   for(let i=0;i<46;i++)for(let j=0;j<4;j++){
      c.fillStyle='#2e2f35';c.fillRect(10+6*j,59+i*5,2,2);c.fillRect(611+6*j,59+i*5,2,2)
   }
 }),.61)
 const sticker=picture(painter(256,256,c=>{
    c.fillStyle='#311947';c.fillRect(0,0,256,256)
    fullLogo(c,128,97,225,'white')
    c.fillStyle='#fff';c.font='bold 31px Arial';c.textAlign='center';c.fillText('NeurIPS 2025',128,204)
 }),.69)
 return {keys,sticker}
}
function laptop(k:Builder,a:Actor,zoom:number,display:T.Material,art:ReturnType<typeof keyboards>,slate:boolean){
 const yaw=a.yaw
 const hinge=.081,angle=slate?.367:.454
 const base=slate?.622:.617
 const shade=slate?0x464754:0x787984,body=slate?0x363846:0x686974
 const put=(x:number,y:number,z:number)=>{
    const p=V(x,y,z).multiplyScalar(zoom).applyAxisAngle(vertical,yaw)
    p.x+=a.x;p.z+=a.z
    return [p.x,p.y,p.z] as const
 }
 const pivot=(x:number,y:number,d:number)=>put(x,base-.004+y*Math.cos(angle)-d*Math.sin(angle),hinge+y*Math.sin(angle)+d*Math.cos(angle))
 k.box(...put(0,base,-.032),.318*zoom,.014*zoom,.223*zoom,shade,'steel',yaw,.111)
 k.panel(...put(0,base+.0076,-.032),.314*zoom,.219*zoom,art.keys,yaw,.111-PI/2)
 k.box(...pivot(0,.101,0),.318*zoom,.207*zoom,.01*zoom,body,'steel',yaw,angle)
 k.panel(...pivot(0,.1,-.0054),.316*zoom,.199*zoom,'ink',yaw+PI,-angle,0x07070a)
 k.panel(...pivot(0,.105,-.0059),.301*zoom,.1693*zoom,display,yaw+PI,-angle)
 k.panel(...pivot(.084,.138,.0054),.062*zoom,.062*zoom,art.sticker,yaw,angle+.003)
 k.box(...pivot(-.119,.027,.006),.028,.003,.002,0xf4faef,'light',yaw,angle)
}

export async function listeners(b:Building,extras:Guest[],shirts:T.Color[]){
 const [data,rest,express]=await prepareAudience()
 const sit=cast(b)
 const selected=new Set(sit.map(q=>q.actor))
 const time={value:0}
 let offset=0,dishOffset=0
 const batches=records.map(({i,n,torso},index)=>{
   const {geo,reduced,texture,height}=extras[i]
   const count=geo.attributes.position.count
   const encoded=new Int16Array(data,offset,n*3);offset+=n*6
   const normals=new Int8Array(data,offset,n*4);offset+=n*4
   const p=new Float32Array(count*3),normal=new Float32Array(count*3)
   const arm=new Uint8Array(count)
   const m=new T.Matrix4().fromArray(torso)
   for(let j=0;j<count;j++){
     if(j<n){
       for(let k=0;k<3;k++){
         p[j*3+k]=encoded[j*3+k]/16000
         normal[j*3+k]=normals[j*4+k]/127
       }
       arm[j]=normals[j*4+3]*2
     }else{
       v.fromBufferAttribute(geo.attributes.position,j).applyMatrix4(m).toArray(p,j*3)
       v.fromBufferAttribute(geo.attributes.normal,j).transformDirection(m).toArray(normal,j*3)
     }
   }
   seatFace(i,geo,p,normal)
   const body=new T.BufferGeometry()
   body.setAttribute('position',new T.BufferAttribute(p,3))
   body.setAttribute('normal',new T.BufferAttribute(normal,3))
   body.setAttribute('uv',geo.attributes.uv)
   body.setAttribute('garment',geo.attributes.garment)
   body.setAttribute('bindPoint',geo.attributes.position)
   body.setAttribute('arm',new T.BufferAttribute(arm,1,true))
   if(b.floor==='upper'&&gesturing.includes(i)){
     for(const [name,buf] of [['atRest',rest],['express',express]] as const){
       const target=new Int16Array(count*3),tn=new Int8Array(count*4)
       target.set(new Int16Array(buf,dishOffset,n*3))
       tn.set(new Int8Array(buf,dishOffset+6*n,n*4))
       for(let j=n;j<count;j++)for(let k=0;k<3;k++){
          target[j*3+k]=Math.round(16000*p[j*3+k])
          tn[j*4+k]=Math.round(127*normal[j*3+k])
       }
       body.setAttribute(name,new T.BufferAttribute(target,3,true))
       body.setAttribute(name+'N',new T.BufferAttribute(tn,4,true))
     }
     dishOffset+=n*10
   }
   body.setIndex(geo.index)
   const lod=new T.BufferGeometry()
   for(const [key,attr] of Object.entries(body.attributes))lod.setAttribute(key,attr)
   lod.setIndex(reduced.index)
   const cap=Math.max(1,sit.filter(q=>q.model===index).length)
   const pair=[body,lod].map((g,n)=>batch(g,texture,index,cap,time,n===0,height))
   shadowOutline(pair[0].mesh,lod.index)
   return pair.flatMap(tier=>{
      const mesh=alternate(tier.mesh)
      const motion=mesh.geometry.getAttribute('motion') as T.InstancedBufferAttribute
      return [tier,{mesh,motion}]
   })
 })
 if(offset!==data.byteLength)throw Error('Incorrect audience meshes')
 if(b.floor==='upper'&&(dishOffset!==rest.byteLength||dishOffset!==express.byteLength))throw Error('Dining pose length')
 const all=batches.flat()
 const party=new T.Group()
 party.name='audience'
 party.add(...all.map(q=>q.mesh));b.root.add(party)
 const art=keyboards()
 const theaters=new Map(b.theaters.map(t=>[t.room,{k:b.section(p=>roomAt(b.floor,p)===t.room),screen:t.screens[0]}]))
 const seats=sit.map(({actor:a,model,aim,pitch})=>{
   const scale=.975+((a.size??1)-.893)*.344
   const width=scale*(.952+.083*(a.seed%1))
   const rotation=turn.setFromAxisAngle(vertical,a.yaw)
   const m=new T.Matrix4().compose(v.set(a.x,a.elevation??0,a.z),rotation,size.set(width,scale,scale))
   const rec=records[model]
   if(rec.typing&&a.room){
     const {k,screen}=theaters.get(a.room)!
     laptop(k,a,scale,screen,art,rec.i===16)
   }
   const gaze=aim*.74
   const up=clamp(pitch+.124,-.349,.084)
   const color=shirts[a.style%shirts.length]
   const table=(a as Partial<Diner>).table
   const light=(table?.894:a.room==='A'?.494:.235)+.138*(a.seed%1)
   return {a,model,m,gaze,up,color,light,table}
 })
 for(const {k} of theaters.values())k.finish()
 const view=new ViewSector()
 b.onFrame.push((t,c)=>{
    const room=roomAt(b.floor,c.position)
    const dining=!room&&b.floor==='upper'&&(!!b.reception||c.position.z< -17.5)
    party.visible=!!room||dining
    if(!party.visible)return
    time.value=t
    const outside=dining&&c.position.z< -26
    const magnification=clamp(.625*c.zoom/Math.tan(c.fov*PI/360),1,2.21)
    const nearby=((b.ultra?10.1:6.32)*magnification)**2
    const closeSkin=((b.ultra?3.287:2.774)*clamp(.625*c.zoom/Math.tan(c.fov*PI/360),1,5.36))**2
    const farSkin=((b.ultra?14.863:11.96)*magnification)**2
    view.changed(c,'')
    for(const {mesh} of all)mesh.count=0
    for(const {a,model,m,gaze,up,color,light,table} of seats){
       if(a.room!==room||table==='pavilion'&&!b.reception)continue
       const dx=a.x-c.position.x,dz=a.z-c.position.z
       const d=dx*dx+dz*dz
       if(d<.215||table&&d>(45.81*magnification)**2)continue
       if(!view.includes(a.x,a.z,.844)&&!(outside&&d<13.14**2&&table!=='pavilion'))continue
       const {mesh,motion}=batches[model][tierOf(d,closeSkin,nearby,farSkin)]
       const j=mesh.count++
       mesh.setMatrixAt(j,m)
       mesh.setColorAt(j,color)
       motion.setXYZW(j,a.seed,gaze,up,light)
    }
    for(const {mesh,motion} of all){
       mesh.castShadow=outside
       mesh.visible=mesh.count>0
       if(!mesh.visible)continue
       mesh.instanceMatrix.needsUpdate=true
       mesh.instanceColor!.needsUpdate=true
       motion.needsUpdate=true
    }
 })
 return selected
}
