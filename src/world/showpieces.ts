import * as T from 'three'
import {PI,C,WHITE,V,textureLoader,type Builder,type Paint} from './build'
import {random,TAU} from '../space'
import {sign,txt,type Pen} from './signs'
import {backlit} from './expo-light'
import type {Stand} from './booths'
import {keybed} from './laptop'

const steel=0x3b3c40,white=0xf6f4f1,graphite=0x121418
const pair=[-1,1]
const inward=PI*.5

export function laminated(k:Builder){
 return k.b.material('exhibit-laminate',()=>{
   const map=textureLoader.load('./materials/laminate_floor_02-diff.webp')
   const normal=textureLoader.load('./materials/laminate_floor_02-nor_gl.webp')
   for(const t of [map,normal]){
     t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
     t.repeat.set(2.132,3.244)
   }
   map.colorSpace=T.SRGBColorSpace
   const mat=new T.MeshStandardMaterial({map,normalMap:normal,normalScale:new T.Vector2(.66,.66),roughness:.497})
   mat.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       diffuseColor.rgb=diffuseColor.rgb*vec3(1.667,1.87,1.97)+vec3(.134,.105,.084);
     `)
   }
   return mat
 })
}

export function art(s:Stand,x:number,y:number,z:number,w:number,h:number,mat:T.Material,a=0,pitch=0){
 const p=s.pt(x,y,z)
 s.k.panel(p.x,y,p.z,w,h,mat,s.e.yaw+a,pitch)
}

export function steelFrame(s:Stand,w:number,d:number,base:number,h:number,bars:number){
 // Box truss with diagonal webbing, clamp plates, framed lights and suspension.
 const k=s.k
 for(let i=0;i<4;i++){
    const a=i*PI*.5,u=Math.sin(a),v=Math.cos(a),r=(i%2?w:d)*.5,l=i%2?d:w
    const point=(x:number,y:number,n=0)=>s.pt(u*(r+n)+v*x,base+y,v*(r+n)-u*x)
    for(const q of pair){
       for(const top of [0,h]){
          k.beam(point(-l*.5,top,q*h*.45),point(l*.5,top,q*h*.45),.029,steel,'metal',7)
       }
       s.pole(u*r+v*q*(l*.5-.047),(9.768+base+h)/2,v*r-u*q*(l*.5-.047),.012,9.768-base-h,0x333335)
       for(let j=0;j<bars;j++){
          const x=l*(j/bars-.5)
          k.beam(point(x,j%2?0:h,q*h*.45),point(x+l/bars,j%2?h:0,q*h*.45),.0145,steel,'metal',5)
          if(q<0){
            k.beam(point(x,h,-h*.45),point(x+l/bars,h,h*.45),.016,steel,'metal',5)
          }
       }
       const arm=point(q*l*.344,.046,h*.433)
       const bulb=point(q*l*.319,-.337,h*.065)
       k.beam(arm,point(q*l*.344,-.121,h*.425),.054,graphite,'steel',8)
       k.beam(point(q*l*.347,-.083,h*.51),bulb,.128,0x25272b,'dark',10)
       k.beam(bulb,point(q*l*.317,-.357,h*.027),.102,0xf5e3be,'hot',12)
       const clamp=point(q*l*.344,.04,h*.4)
       k.box(clamp.x,clamp.y,clamp.z,.088,.125,.126,steel,'steel',a)
    }
 }
}
function gradient(c:Pen,w:number,h:number,colors:string[],horizontal=false){
 const g=c.createLinearGradient(0,0,horizontal?w:0,horizontal?0:h)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 c.fillStyle=g;c.fillRect(0,0,w,h)
}
export function cupStack(s:Stand,x:number,y:number,z:number,n=6){
 const p=s.pt(x,y,z),k=s.k
 k.pole(p.x,y+.058,p.z,.034,.114,0xf3f0ea,'paint',12,.049)
 for(let i=0;i<n;i++)k.pole(p.x,y+.113+i*.012,p.z,.051,.006,0xf3f1ed,'fabric',12)
 k.pole(p.x,y+.117+n*.012,p.z,.045,.011,0xafa08c,'matte',12)
}
export function brewer(s:Stand,x:number,y:number,z:number){
 s.box(x,y+.206,z,.597,.411,.387,0x464649,'metal')
 s.box(x,y+.351,z+.073,.682,.226,.509,0xc7c6c4,'metal')
 s.box(x,y+.045,z+.228,.719,.06,.311,graphite,'steel')
 s.box(x,y+.078,z+.259,.677,.009,.242,0xbdbab3,'metal')
 for(const side of pair){
    const px=x+side*.167
    s.pole(px,y+.221,z+.229,.065,.068,steel)
    s.box(px+side*.046,y+.198,z+.31,.036,.038,.2,graphite,'steel',side*.312)
    s.pole(px,y+.133,z+.243,.043,.098,white,'paint',12)
    for(let j=-2;j<=2;j++)s.box(px+j*.037,y+.354,z+.33,.029,.021,.007,j===-1?0x74ceee:white,'light')
 }
 s.pole(x+.394,y+.271,z+.084,.019,.29,steel)
 s.box(x,y+.507,z,.554,.064,.338,graphite,'dark')
 for(let j=0;j<4;j++)cupStack(s,x-.199+j*.133,y+.544,z,2+j%2)
}
function ribbon(s:Stand,y:number,r:number){
 const grad=sign(s.k.b,'exhibit-spectrum',4096,192,(c,w,h)=>gradient(c,w,h,
    ['#5f6ebb','#0096d8','#42c9b2','#ffbf7a','#fd8499','#9665b9','#6753a7','#346dc9','#5f6ebb'],true))
 grad.side=T.DoubleSide
 const arc=(u:number,v:number)=>s.pt(Math.sin(u*TAU)*r,y+(.5-v)*.618,Math.cos(u*TAU)*r)
 s.k.patch(72,1,arc,()=>C(white),grad)
 for(let j=0;j<8;j++){
    const a=TAU*j/8
    s.pole(Math.sin(a)*r,(9.44+y)/2+.163,Math.cos(a)*r,.009,9.12-y,graphite,'steel',5)
 }
}

// Ground-level corner facing the row of booksellers on the west wall.
export function microsoft(s:Stand){
 const k=s.k
 ribbon(s,5.97,2.824)
 const x=-.749,z=.205,dim=2.317,base=4.461
 const violet=0xc165fc,indigo=0x435fc2
 s.box(x,base*.5,z,dim,base,dim,indigo)
 s.stop(x,z,dim,dim,base)
 s.box(x,5.123,z,2.898,1.344,2.878,0xe3d3b4)
 s.box(x,4.454,z,2.811,.035,2.788,0xf5fdff,'hot')
 for(let i=0;i<4;i++){
   const a=PI*i*.5,u=Math.sin(a),v=Math.cos(a)
   const face=sign(k.b,'ms-'+i,768,1472,(c,w,h)=>{
     gradient(c,w,h,[i%2?'#197aff':'#3792cc',i%2?'#4b79c2':'#4fa8c1',i%2?'#956ed2':'#62aea8',i%2?'#aa80e0':'#a0d6bc'])
     if(i%2===0)txt(c,'Microsoft Café',w*.5,292,84,567,'#ffffff','center',w*.844)
     else{
      const center=135,cy=284
      c.lineWidth=26
      for(let j=0;j<5;j++){
         c.beginPath();c.strokeStyle=['#74dcf9','#43d69f','#efbf56','#ff6472','#9971ec'][j]
         c.arc(center,cy,43,j*TAU/5,(j+1.1)*TAU/5);c.stroke()
      }
      txt(c,'Copilot',237,cy,104,589)
      txt(c,'Research  /  NeurIPS 2025',w*.5,481,36,498,'#fff','center')
     }
   })
   art(s,x+u*1.164,2.229,z+v*1.164,dim,4.426,face,a)
   const logoX=x+u*1.457,logoZ=z+v*1.457
   s.brand(logoX,5.088,logoZ,2.44,.733,a)
   if(i===2)continue
   if(i===0){
     s.box(x+.107,1.062,z+1.173,1.014,2.083,.016,0x3c718b,'steel')
     s.box(x+.108,1.055,z+1.189,.981,2.061,.018,0x6ab3b7)
     s.box(x+.557,.971,z+1.222,.035,.357,.068,0x898984,'metal')
     continue
   }
   for(const j of pair){
      const px=x+u*1.204,pz=z+j*.537
      s.screen(px,1.725,pz,.963,.57,a)
      const yy=.994
      s.box(px+u*.276,yy*.5,pz,.543,yy,.832,0xc5acd2)
      s.box(px+u*.276,yy-.049,pz,.579,.056,.864,violet,'hot')
      s.box(px+u*.276,.067,pz,.553,.117,.849,violet,'hot')
      s.box(px+u*.276,yy+.004,pz,.59,.061,.883,0xe5c793)
      s.stop(px+u*.276,pz,.561,.881,yy)
      s.tablet(px+u*.301,yy+.038,pz,a)
   }
 }
 // Baristawork counter, dispensers and paper cups.
 s.box(1.94,.559,.718,1.219,1.091,3.964,0xebe6eb)
 s.box(1.94,.113,.718,1.241,.137,3.991,violet,'hot')
 s.box(1.94,1.087,.718,1.262,.065,4.011,0xe1c699)
 s.box(1.94,1.042,.718,1.255,.036,4.004,violet,'hot')
 s.stop(1.94,.718,1.26,4,1.126)
 s.brand(1.94,.635,2.718,1.022,.354)
 brewer(s,1.899,1.12,1.66)
 for(let j=0;j<6;j++)cupStack(s,1.58+(j%3)*.141,1.12,2.307+.174*Math.floor(j/3),7+j)
 for(const p of [-.93,-.52,-.11]){
   s.pole(1.796,1.417,p,.151,.591,0x34343b,'steel',14)
   s.pole(1.796,1.718,p,.163,.05,graphite,'dark',14)
   s.box(1.651,1.368,p,.097,.127,.076,steel,'metal')
 }
 const m=sign(k.b,'ms-menu',512,896,(c,w,h)=>{
   gradient(c,w,h,['#2a65c2','#7044a0','#4257a3'])
   txt(c,'Microsoft Café',49,85,56,624,'#fff','left',418)
   for(const [i,a] of ['COFFEE','Espresso','Cappuccino','Latte','TEA','Black tea','Green tea','WATER','Still','Sparkling'].entries()){
     txt(c,a,55,201+63*i,34,i===0||i===4||i===7?828:466,i===0||i===4||i===7?'#9bfcf8':'#f5faff')
   }
 })
 s.box(1.936,1.563,.612,.497,.866,.038,steel,'dark')
 art(s,1.936,1.563,.635,.472,.839,m)
}

export function spotBar(s:Stand,x:number,y:number,z:number,w:number,n:number,angle=0){
 const p=(a:number,b:number,d:number)=>s.pt(x+a*Math.cos(angle)+d*Math.sin(angle),y+b,z-a*Math.sin(angle)+d*Math.cos(angle))
 const k=s.k
 for(let i=0;i<n;i++){
    const u=w*(i/(n-1)-.5)
    k.beam(p(u,-.015,0),p(u,.198,.418),.021,steel,'metal')
    k.beam(p(u,.178,.451),p(u,.064,.387),.079,steel,'steel',9)
    k.beam(p(u,.064,.387),p(u,.05,.38),.067,0xfff6de,'hot',9)
 }
}
export function naver(s:Stand){
 // Low central demo tables and a grey tower directly across the aisle
 // from Revelo and Google. The tall face looks into the hall, toward +X.
 const k=s.k,grey=0x626167,dx=-2.154
 s.box(0,.004,0,6.022,.009,3.014,0xbdbab4,'fabric')
 s.box(dx,1.995,0,.44,3.978,2.888,grey)
 s.stop(dx,0,.452,2.89,4)
 spotBar(s,dx+.223,3.986,0,2.21,4,inward)
 s.brand(dx+.223,3.506,0,2.257,.385,inward,true)
 s.brand(dx-.223,2.489,0,2.193,.508,-inward,true)
 const wall=sign(k.b,'hc',1152,648,(c,w,h)=>{
   gradient(c,w,h,['#181728','#322951','#201e3c'])
   const disc=c.createRadialGradient(576,328,0,576,328,332)
   for(const [p,col] of [[0,'#302b65'],[.49,'#6a4acd'],[.841,'#f277ef'],[.859,'#fff'],[.893,'#ba64fd66'],[1,'#6330cd00']] as const)disc.addColorStop(p,col)
   c.fillStyle=disc;c.fillRect(0,0,w,h)
   txt(c,'HyperCLOVA X',w/2,h/2,105,754,'#fff','center')
 },1.252)
 const motion={value:0}
 k.b.onFrame.push(t=>{motion.value=t})
 wall.onBeforeCompile=q=>{
    q.uniforms.timer=motion
    q.fragmentShader='uniform float timer;\n'+q.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       vec2 v=(vMapUv-.5)*vec2(1.77778,1.);
       float sweep=.5+.5*sin(atan(v.y,v.x)+timer*.665);
       float rim=exp(-43.*abs(length(v)-.442));
       diffuseColor.rgb+=vec3(.067,.639,1.342)*sweep*rim;
    `)
 }
 art(s,dx+.225,2.535,0,2.267,1.284,wall,inward)
 for(const j of [-1,1]){
   const x=1.315
   const z=j*.944
   s.box(x,.529,z,2.798,1.04,.695,grey)
   s.box(x,1.037,z,2.901,.064,.737,0x65656a,'steel')
   s.box(x,.054,z,2.766,.098,.677,graphite,'dark')
   s.stop(x,z,2.899,.737,1.068)
   s.brand(x,.602,z+j*.353,2.697,.834,j===1?0:PI,true)
   for(const d of pair){
      const px=x+d*.668
      s.box(px,1.075,z,.352,.014,.212,steel,'metal')
      s.box(px,1.196,z,.074,.254,.052,steel,'metal')
      s.screen(px,1.48,z+j*.042,.831,.488,j===1?0:PI)
      s.box(px,1.086,z+j*.221,.376,.023,.148,0x25252b,'dark')
      keybed(s,px,1.101,z+j*.221,.361,.138,j>0?0:PI)
      s.pole(px+.24,1.088,z+j*.221,.043,.029,graphite,'matte',8)
   }
 }
 s.box(-1.331,.359,-.393,.419,.697,.418,0x959498)
 s.stop(-1.331,-.393,.428,.424,.714)
 s.box(-1.331,.359,.502,.419,.697,.418,0x959498)
 s.stop(-1.331,.502,.428,.424,.714)
}

// Six independent LCDs on a twin-column armature. These synthetic tables
// are an illustration of the physical demo, not quotations from a market feed.
function dataWall(c:Pen,idx:number){
 const r=random(2846+idx*73)
 const red='#ff613c',blue='#36a8ff',green='#9edc69',orange='#ffae2c'
 const small=(s:string,x:number,y:number,size:number,col:string)=>txt(c,s,x,y,size,530,col,'left',undefined,'monospace')
 c.fillStyle='#070a0c';c.fillRect(0,0,1024,576)
 c.fillStyle='#ef812e';c.fillRect(0,0,1024,8)
 c.fillStyle='#1a335d';c.fillRect(3,35,1018,26)
 c.fillStyle='#a52d15';c.fillRect(0,9,301,25)
 small('Bloomberg  /  Engineering',11,20,17,'#fff')
 for(let j=0;j<9;j++)small(['MONITOR','DATA','FIELDS','HISTORY','PRICE','RANGE','CHART','INDEX','NEWS'][j],16+j*112,49,15,'#d5ebfa')
 for(let j=0;j<31;j++){
    if(j%2===1){c.fillStyle='#171b20';c.fillRect(3,68+j*16,1018,16)}
    for(let i=0;i<11;i++){
       const value=(r()-.42)*(1+idx/7)
       const n=String.fromCharCode(65+26*r()|0,65+26*r()|0,65+26*r()|0)
       small(i===0?n+' '+(j+1):i%4===0?(100*value).toFixed(3):i%3===1?(907*r()).toFixed(2):(r()*9857).toFixed(2),10+i*91,76+j*16,14.5,i===0?orange:i%4===0?value<0?red:green:i%3===1?'#edeff2':blue)
    }
 }
 if(idx%3!==0){
  c.fillStyle='#0b1017';c.fillRect(24,84,723,413)
  for(let j=0;j<7;j++){c.fillStyle='#253744';c.fillRect(34,108+j*61,691,1)}
  for(let n=0;n<idx%3+1;n++){
    c.strokeStyle=[orange,blue,green][n]
    c.lineWidth=2.6;c.beginPath()
    let v=0
    for(let x=0;x<=441;x++){
      v=v*.94+(r()-.5)*14
      const y=307+102*Math.sin(x*.012+idx*5+n*.47)+24*Math.cos(x*.041+n)+v
      c.lineTo(42+x*1.52,y)
    }
    c.stroke()
  }
  small('TIME SERIES     /     SIMULATION',44,106,15.2,'#fbeac0')
 }
}
function displayArray(s:Stand){
 const mat=sign(s.k.b,'terminals',3072,1152,(c)=>{
   for(let i=0;i<6;i++){
     c.save();c.translate(i%3*1024,i<3?0:576)
     c.beginPath();c.rect(0,0,1024,576);c.clip();dataWall(c,i);c.restore()
   }
 },1.53)
 const clock={value:0}
 s.k.b.onFrame.push(t=>clock.value=t)
 mat.onBeforeCompile=q=>{
    q.uniforms.tick=clock
    q.fragmentShader='uniform float tick;\n'+q.fragmentShader.replace('#include <map_fragment>',`
       #include <map_fragment>
       vec2 panel=fract(vMapUv*vec2(3.,2.));
       vec2 cell=floor(vMapUv*vec2(33.,72.));
       float change=fract(sin(dot(cell,vec2(11.713,12.918))+floor(tick*3.9))*4184.213);
       if(change>.963&&panel.y<.85)
          diffuseColor.rgb+=change>.982?vec3(.147,.002,.002):vec3(.003,.117,.011);
    `)
 }
 const center=-1.358,z=.243
 s.box(center,.537,z,2.743,1.053,.658,graphite)
 s.box(center,1.066,z,2.82,.092,.723,0xe7dfcd)
 s.stop(center,z,2.831,.814,1.96)
 for(const side of pair){
    s.pole(center+side*.547,1.396,z-.239,.027,.664,steel)
    s.box(center,1.532+side*.142,z-.181,1.541,.032,.039,steel,'metal')
    s.box(center+side*.349,1.123,z+.179,.426,.025,.14,steel,'steel')
    for(let j=0;j<4;j++)s.box(center+side*.349,1.139,z+.137+j*.026,.405,.009,.016,graphite,'dark')
 }
 for(let i=0;i<6;i++){
    const p=i%3-1,a=-p*.221
    const x=center+p*.722,y=i<3?1.804:1.378,zz=z-.037+Math.abs(p)*.081
    s.box(x,y,zz,.728,.422,.047,0x1e2326,'dark',a)
    const panel=new T.PlaneGeometry(.699,.393)
    const uv=panel.attributes.uv
    for(let j=0;j<4;j++)uv.setXY(j,(.007+.986*uv.getX(j)+i%3)/3,(.006+.988*uv.getY(j)+(i<3?1:0))/2)
    const t=s.pt(x+.024*Math.sin(a),y,zz+.024*Math.cos(a))
    panel.rotateY(s.e.yaw+a).translate(t.x,y,t.z)
    s.k.addGeometry(panel,white,mat,false)
 }
}
export function bloomberg(s:Stand){
 const k=s.k
 s.box(0,.005,0,6.046,.009,3.034,0xdcd4c4,'fabric')
 s.box(0,1.46,-.823,5.945,2.913,.321,graphite)
 s.stop(0,-.823,5.945,.342,2.92)
 const pattern=sign(k.b,'lines-bloom',1920,864,(c,w,h)=>{
    c.fillStyle='#11151a';c.fillRect(0,0,w,h)
    const r=random(878)
    for(let i=0;i<45;i++){
       c.strokeStyle=['#151c30','#58b4d0','#fe664d','#b9e351','#35632f','#99453f'][i%6]
       c.lineWidth=2+r()*5
       let x=r()*w,y=r()*h
       c.beginPath();c.moveTo(x,y)
       for(let j=0;j<4;j++){
          if(j%2===0)x+=272*(r()-.27);else y+=158*(r()-.423)
          c.lineTo(x,y)
       }
       c.stroke();c.fillStyle=c.strokeStyle;c.fillRect(x-6,y-6,12,12)
    }
 })
 art(s,0,1.46,-.66,5.935,2.911,pattern)
 s.box(-1.332,1.841,-.612,3.209,2.113,.105,white,backlit(k.b))
 s.brand(-1.526,2.53,-.555,2.503,.573)
 s.screen(1.639,1.692,-.523,2.241,1.271)
 s.face(0,1.983,-1.022,5.93,1.588,PI,true,graphite)
 spotBar(s,0,2.932,-.627,5.47,6)
 for(const j of pair){
   s.box(j*2.922,1.461,-.281,.144,2.908,1.354,graphite)
   for(let i=0;i<8;i++)s.box(j*2.918,.243+i*.355,.398,.047,.242,.014,0xffffea,'hot')
   s.stop(j*2.922,-.25,.144,1.347,2.943)
 }
 displayArray(s)
 s.box(1.703,.53,.672,2.178,1.043,.764,graphite)
 s.box(1.703,1.063,.672,2.239,.083,.841,white)
 s.stop(1.703,.672,2.24,.837,1.108)
 s.brand(1.703,.561,1.057,1.787,.552,0,true)
 for(let j=0;j<6;j++){
   s.pole(1.073+j%3*.145,1.261,.579+.157*Math.floor(j/3),.044,.303,0x232229,'metal')
   s.pole(1.073+j%3*.145,1.422,.579+.157*Math.floor(j/3),.035,.048,0x111114,'dark')
 }
 s.tablet(2.183,1.11,.698)
}
