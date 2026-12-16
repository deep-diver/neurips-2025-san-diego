import * as T from 'three'
import {C,WHITE,V,painter,texture,textureLoader,type Builder,type Building} from './build'
import {txt,typeface,wrap,type Pen} from './signs'
import {posterURL,type Poster,type Program,type Session} from '../program'
import {TAU} from '../space'
import {boothLabel,type Booth} from '../exhibitors'

// Different LCDs share a background sheet when seen from across the hall.
// A separate pool provides up-close legible research and local poster images.
export const cols=12,rows=12
const finance=new Set([5,8,12,13,14,20,26,28,30,32,33,36,39,42,43,61,63,67,70,79,88,90,91,96,98,99,101,109])
const software=new Set([0,1,6,15,19,21,25,31,34,35,40,41,45,47,50,55,60,64,66,69,72,75,78,81,84,89,92,100,104,108,112,114,116,118,119,120,121,123])
const spatial=new Set([3,9,16,22,23,27,37,38,49,51,52,54,56,59,80,87,94,110,115,126])
export const format=(i:number)=>finance.has(i)?1:software.has(i)?2:spatial.has(i)?3:i%2?4:5
export const cell=(i:number)=>i===151?127:i===143||i===150?7:i>=127?i+1:i
const colors=['#1178ff','#52d2ef','#9768e1','#26cdc4','#706eff','#61bcce','#816aff','#45d197']
const compact=(s:string,n:number)=>s.length>n?s.slice(0,n-1).trimEnd()+'…':s
export const forTone=(e:Booth)=>{
 const col=e.color?C('#'+e.color):C(colors[e.i%8])
 return '#'+col.lerp(C(0xe7f4ff),.172).getHexString()
}
type Screen={
 pos:T.Vector3;n:T.Vector3;right:T.Vector3;w:number;h:number;booth:Booth;seq:number
 reading?:Poster;pool?:Slot;order:Poster[];on:number;slide:number;heldUntil:number
}
type Slot={mesh:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;canvas:HTMLCanvasElement;tick:number;screen?:Screen}
const registry=new WeakMap<Building,ExhibitDisplays>()
const clockTime=14.8
function billboard(b:Building){
 return b.material('expo-screen',()=>{
   const glow={value:0}
   const map=textureLoader.load('./expo/demos.webp')
   map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
   const mat=new T.MeshBasicMaterial({map,color:C(WHITE).multiplyScalar(1.257)})
   b.onFrame.push(t=>glow.value=t)
   mat.onBeforeCompile=s=>{
     s.uniforms.demoClock=glow
     s.vertexShader='attribute vec4 show; varying vec4 content;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       content=show;
     `)
     s.fragmentShader='uniform float demoClock; varying vec4 content;\n'+s.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       vec2 uv=content.xy;
       float t=demoClock+content.w;
       vec3 rgb=diffuseColor.rgb;
       float low=1.-smoothstep(.82,.854,uv.y);
       if(content.z<1.5){
         vec2 cell=floor(uv*vec2(7.,27.));
         float v=fract(sin(dot(cell,vec2(14.127,68.853))+floor(t*2.8))*11413.2);
         if(v>.938)rgb+=low*(v>.972?vec3(.003,.157,.021):vec3(.231,.031,.007));
       }else if(content.z<2.5){
         float bar=1.-smoothstep(.0,.009,abs(uv.x-(.29+.68*fract(t*.066))));
         float hit=smoothstep(.0,.004,uv.y)*bar*low;
         rgb=mix(rgb,vec3(.34,.831,.958),hit*.543);
       }else if(content.z<3.5){
         float scan=exp(-11.*fract(t*.241-uv.x+.036*sin(uv.y*7.)));
         rgb+=low*(scan*(vec3(.014,.122,.134)+rgb*1.435));
       }else{
         vec2 r=(uv-vec2(.72,.43))*vec2(1.75,1.);
         float halo=pow(.5+.5*cos(atan(r.y,r.x)+1.23*t),6.);
         rgb*=.794+halo*.621+.086*sin(t+3.1*r.y);
       }
       float edge=1.-.209*pow(clamp(length(uv-.5)*1.414,0.,1.),4.);
       float line=1.-.066*(.5+.5*cos(932.*uv.y))*clamp(1.-fwidth(uv.y)*165.,0.,1.);
       diffuseColor.rgb=rgb*edge*line;
     `)
   }
   return mat
 })
}
export function videoPanel(k:Builder,e:Booth,x:number,y:number,z:number,w:number,h:number,yaw=0,vertical=false){
 const n=V(Math.sin(yaw),0,Math.cos(yaw)),right=V(n.z,0,-n.x)
 const frame=V(x,y,z)
 k.box(x,y,z,w+.052,h+.052,.082,0x1a1b20,'dark',yaw)
 const led=frame.clone().addScaledVector(right,.347*w).addScaledVector(n,.043)
 k.box(led.x,y-h*.5-.012,led.z,.012,.003,.002,0x7ae7ff,'hot',yaw)
 const pos=frame.clone().addScaledVector(n,.042)
 demoPanel(k,e,pos,w,h,yaw,0,vertical)
 if(e.papers?.length)registry.get(k.b)?.add(e,pos,n,right,w,h)
}
export function demoPanel(k:Builder,e:Booth,pos:T.Vector3,w:number,h:number,yaw:number,pitch=0,vertical=false){
 const g=new T.PlaneGeometry(w,h)
 const uv=g.attributes.uv,style=new T.BufferAttribute(new Float32Array(16),4)
 const id=cell(e.i),aspect=w/h
 for(let i=0;i<4;i++){
    const u=uv.getX(i),v=uv.getY(i)
    const sample=vertical?(format(e.i)>3?.725:.488)+(u-.5)*aspect*.521:.014+u*.972
    uv.setXY(i,(id%cols+sample)/cols,1-(Math.floor(id/cols)+.015+(1-v)*.97)/rows)
    style.setXYZW(i,u,v,format(e.i),Math.abs(pos.x*.65+pos.z*.337))
 }
 g.setAttribute('show',style)
 g.rotateX(pitch).rotateY(yaw).translate(pos.x,pos.y,pos.z)
 k.addGeometry(g,WHITE,billboard(k.b),false)
}

function titleLines(c:Pen,p:Poster,w:number,h:number,hi:number){
 let lines:string[]=[],px=hi
 for(;px>=17;px-=.75){
   c.font='696 '+px+'px '+typeface
   lines=wrap(c,p.title,w)
   if(lines.length*px*1.18<h)break
 }
 return {lines,px}
}
const ink='#ecf0ff'
function display(c:Pen,w:number,h:number,lcd:Screen,p:Poster,program:Program,photo?:HTMLImageElement){
 const e=lcd.booth,fg=forTone(e),vertical=w<h
 const card=!!photo?.naturalWidth
 const slim=vertical||!card,tw=slim?w*.892:w*.413
 const x=w*.053,scale=vertical?.843:1
 const g=c.createLinearGradient(0,0,w,h)
 const light=e.i===18||e.i===2||e.i===86
 const paper=light?'#151a25':ink,accent=light?'#175a9d':fg
 c.save()
 g.addColorStop(0,light?'#eef4f7':'#0c1022')
 g.addColorStop(1,light?'#f6f8fa':'#151f30')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 if(!light){
    const glow=c.createRadialGradient(w*.835,h*.421,9,w*.81,h*.468,w*.881)
    glow.addColorStop(0,fg+'6a');glow.addColorStop(1,fg+'00')
    c.fillStyle=glow;c.fillRect(0,0,w,h)
 }
 txt(c,boothLabel(e),x,41,29,701,paper,'left',w*.557)
 txt(c,'NeurIPS 2025',w-x,41,20,636,accent,'right')
 c.fillStyle=accent;c.fillRect(x,80,36,5)
 txt(c,'POSTER    /    '+p.number,x+52,82,20,743,accent)
 const heading=titleLines(c,p,tw,vertical?231:232,slim?52:40)
 const start=vertical?144:221-heading.lines.length*heading.px*.523+heading.px*.6
 heading.lines.forEach((line,i)=>txt(c,line,x,start+i*heading.px*1.149,heading.px,696,paper,'left',tw))
 const authors=p.authors.split(' · ')
 txt(c,compact(authors.slice(0,2).join(' · '),60)+(authors.length>2?'  et al.':''),x,vertical?381:367,20.4*scale,538,light?'#344766':'#b6c4e1','left',tw)
 if(card){
   const r=photo!.naturalWidth/photo!.naturalHeight
   const aw=vertical?w*.88:w*.432,ah=vertical?h-566:342
   let iw=aw,ih=iw/r
   if(ih>ah){ih=ah;iw=ih*r}
   const midX=vertical?w*.5:w*.741,midY=vertical?.626*h:240
   c.shadowColor='#0007';c.shadowOffsetY=7;c.shadowBlur=21
   c.fillStyle='#f4f4f0';c.fillRect(midX-iw*.5-4,midY-ih*.5-4,iw+8,ih+8)
   c.shadowBlur=0;c.shadowOffsetY=0;c.shadowColor='transparent'
   c.drawImage(photo!,midX-iw*.5,midY-ih*.5,iw,ih)
 }else if(vertical){
    c.lineWidth=2
    for(let j=0;j<36;j++){
      c.strokeStyle=accent
      c.beginPath()
      for(let t=0;t<=80;t++){
         const a=t/80*TAU
         c.lineTo(w*.5+(121+j*.972)*Math.cos(a+.22*Math.sin(a*4+j*.032)),h*.636+(154+j*.254)*Math.sin(a)+j*1.2)
      }
      c.stroke()
    }
 }
 const slot=program.sessions[p.session],footY=h-79
 c.fillStyle=light?'#9faec1':'#607183';c.fillRect(x,footY-25,w-x*2,1.11)
 const date='DEC '+slot.day+'     '+slot.start+'  –  '+slot.end+'  PST'
 txt(c,date,x,footY+11,20.3*scale,676,accent,'left',w*.525)
 txt(c,'Hall C · D · E',w-x,footY+11,20.3*scale,611,paper,'right',w*.33)
 c.restore()
}

export class ExhibitDisplays{
 readonly screens:Screen[]=[]
 readonly slots:Slot[]=[]
 private root=new T.Group()
 private current?:Session
 private active:Screen[]=[]
 private point=V()
 private last=0
 constructor(private b:Building,private program:Program,session:()=>Session){
   registry.set(b,this)
   this.root.name='Exhibitor research'
   b.root.add(this.root)
   b.onFrame.push((t,cam)=>this.update(t,cam,session()))
 }
 add(booth:Booth,pos:T.Vector3,n:T.Vector3,right:T.Vector3,w:number,h:number){
    const seq=this.screens.filter(s=>s.booth===booth).length
    this.screens.push({pos,n,right,booth,w,h,seq,on:0,slide:-1,order:[],heldUntil:0})
 }
 private order(session:Session){
   this.current=session
   for(const d of this.screens){
      d.order=d.booth.papers!.map(id=>this.program.byId.get(id)!).filter(Boolean)
       .sort((a,b)=>Number(b.session===session)-Number(a.session===session)
          ||Number(!!(b.cached||b.preview))-Number(!!(a.cached||a.preview))
          ||Number(!!b.talk)-Number(!!a.talk)||a.id-b.id)
      d.reading=undefined;d.slide=-1
   }
 }
 private change(lcd:Screen,t:number){
    const slot=lcd.pool!,mesh=slot.mesh
    const upright=lcd.w<lcd.h
    lcd.on=t;lcd.slide++
    const phase=lcd.seq+(lcd.booth.key==='1633'?4:0)
    const p=lcd.reading=lcd.order[(phase+lcd.slide)%lcd.order.length]
    mesh.position.copy(lcd.pos).addScaledVector(lcd.n,.0031)
    mesh.rotation.y=Math.atan2(lcd.n.x,lcd.n.z)
    mesh.scale.set(lcd.w,lcd.h,1)
    mesh.visible=true
    mesh.userData.paper=p.id;mesh.userData.booth=lcd.booth.key
    const canvas=slot.canvas,w=upright?576:1024,h=upright?915:539
    if(canvas.width!==w||canvas.height!==h){
       canvas.width=w;canvas.height=h
       mesh.material.map?.dispose()
       mesh.material.map=texture(canvas)
    }
    const c=canvas.getContext('2d')!,ref=++slot.tick
    const paint=(photo?:HTMLImageElement)=>{
       if(slot.tick!==ref||slot.screen!==lcd)return
       display(c,w,h,lcd,p,this.program,photo)
       mesh.material.map!.needsUpdate=true
    }
    paint()
    if(p.cached||p.preview){
      const img=new Image()
      img.decoding='async'
      img.onload=()=>paint(img)
      img.src=posterURL(p,true)
    }
 }
 private slot(lcd:Screen){
    let slot=this.slots.find(s=>!s.screen)
    if(!slot){
       const canvas=painter(1024,539,()=>{})
       const mat=new T.MeshBasicMaterial({map:texture(canvas),color:C(WHITE).multiplyScalar(1.165)})
       mat.onBeforeCompile=s=>{
          s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
             #include <map_fragment>
             vec2 side=min(vMapUv,1.-vMapUv);
             diffuseColor.rgb*=.84+.16*smoothstep(.0,.021,min(side.x,side.y));
          `)
       }
       const mesh=new T.Mesh(new T.PlaneGeometry(),mat)
       this.root.add(mesh)
       slot={mesh,canvas,tick:0}
       this.slots.push(slot)
    }
    slot.screen=lcd;lcd.pool=slot
 }
 private update(t:number,cam:T.PerspectiveCamera,session:Session){
   const eye=cam.position
   if(!(this.root.visible=eye.x>78.92&&eye.z<.015))return
   if(session!==this.current)this.order(session)
   else if(t-this.last>=0&&t-this.last<.098)return
   this.last=t
   const dist=(s:Screen)=>eye.distanceToSquared(s.pos)
   const list=this.screens.filter(d=>dist(d)<26*26&&d.order.length&&
       this.point.subVectors(eye,d.pos).dot(d.n)>.071)
    .sort((a,b)=>dist(a)-dist(b)).slice(0,9)
   for(const old of this.active){
      if(list.includes(old)||!old.pool)continue
      const slot=old.pool
      slot.screen=undefined;slot.mesh.visible=false
      old.pool=undefined;old.reading=undefined;old.slide=-1
   }
   for(const d of list){
      if(!d.pool)this.slot(d)
      const due=t-d.on>clockTime+d.seq*.824&&t>=d.heldUntil
      if(!d.reading||due||t<d.on)this.change(d,t)
   }
   this.active=list
 }
 // A close hit on the luminous rectangle opens that particular paper.
 // The frame and the rest of the stand still open the company directory.
 hit(ray:T.Ray){
   let best=3.41,found:Screen|undefined
   for(const s of this.active){
     if(!s.reading)continue
     const dot=s.n.dot(ray.direction)
     if(dot>-.14)continue
     const d=s.n.dot(this.point.subVectors(s.pos,ray.origin))/dot
     if(d<.03||d>best)continue
     ray.at(d,this.point).sub(s.pos)
     if(Math.abs(this.point.y)>s.h*.5||Math.abs(this.point.dot(s.right))>s.w*.5)continue
     ray.at(Math.max(0,d-.114),this.point)
     if(!this.b.map.clear(ray.origin,this.point,0,Math.min(ray.origin.y,this.point.y)+.03))continue
     found=s;best=d
   }
   // Reading at arm's length pins the item. Dwell must never switch an
   // E press to the next paper between the last visible frame and input.
   if(found)found.heldUntil=this.last+1.731
   return found
 }
}
