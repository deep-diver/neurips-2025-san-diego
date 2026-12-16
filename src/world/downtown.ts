import * as T from 'three'
import {V,C,WHITE,PI,texture,painter,type Building,type Builder,type Paint} from './build'
import {random,TAU} from '../space'
import {asphalt,paving} from './street'
import {groundShade,tree} from './foliage'
import {palm,fanPalm} from './palm'
import {sign,txt} from './signs'
import tiers from '../../content/rooftops.json'
import outlines from '../../content/downtown.json'

const stone=0xd7c7aa,chalk=0xeee5d7,earth=0xb0947c,iron=0x343537,trim=0x999597
const aqua=0x386479
type Ring=number[][]
type CityRecord=[number,Ring,number,number]
// Each wall is extruded from a generalized footprint in the venue frame.
// Facade UVs are in storeys and window bays, not a stretched photograph.
function windows(b:Building,mode:number){
 return b.material('urban'+mode,()=>{
   const r=random(173+mode*673)
   const base=['#a8907d','#cbbdae','#467183','#9a6651','#c3c4c3','#61828d'][mode]
   const tint=['#29353d','#394858','#375b6a','#394144','#4d616b','#1d424f'][mode]
   const glass=mode===2||mode===5
   const build=(glow:boolean)=>texture(painter(1024,1024,(c,w,h)=>{
     const r=random(1096+mode*4246)
     c.fillStyle=glow?'black':base;c.fillRect(0,0,w,h)
     for(let i=0;i<16;i++)for(let j=0;j<16;j++){
       const x=64*i,y=64*j
       const lit=r()>.78,blind=r(),a=r()
       const fw=glass?63:mode===3?41:49,fh=glass?58:mode===1?44:47,left=x+(64-fw)/2,up=y+(64-fh)*.611
       if(glow){
         if(lit){
           c.fillStyle=a>.5?'#ffd4a0':'#ffe3af';c.globalAlpha=.48+a*.52;c.fillRect(left+4,up+3,fw-8,fh-7)
           c.fillStyle='black';c.fillRect(left+fw*.649,up,1.7,fh)
           if(blind<.6)c.fillRect(left,up,fw,fh*blind)
           c.globalAlpha=1
         }
       }else{
         c.fillStyle='#2723215f';c.fillRect(x,y,64,glass?4:2)
         c.fillStyle='#e5d8ba94';c.fillRect(x,y+1,64,1)
         c.fillStyle='#60594f';c.fillRect(left-1.5,up-1.5,fw+3,fh+3)
         c.fillStyle='#282c30';c.fillRect(left,up,fw,fh)
         c.fillStyle=tint;c.fillRect(left+2,up+1,fw-4,fh-3)
         c.fillStyle=a>.44?'#9ebcd8':'#18292c';c.globalAlpha=.372*a
         c.fillRect(left+2,up+2,fw-4,fh-4)
         if(blind<.57){
           c.fillStyle='#ebe0cc';c.globalAlpha=.25*(1-a)+.077
           c.fillRect(left+1,up+3,fw-2,(fh-4)*(blind+.244))
         }
         c.globalAlpha=1
         c.fillStyle=glass?'#97aeb9a9':'#c9beb297';c.fillRect(left+fw*.64,up,1.69,fh)
         c.fillStyle='#202930a6';c.fillRect(left+1,up+fh*.267,fw-1,1.783)
         c.fillStyle='#1914145e';c.fillRect(left+1,up+1,3.8,fh-2);c.fillRect(left,up,fw,4)
         c.fillStyle='#eadfcb91';c.fillRect(left-1,up+fh,fw+2,2)
         c.fillStyle='#14161852';c.fillRect(left,up+fh+2,fw+2,3)
       }
     }
   }),1)
   const m=new T.MeshStandardMaterial({map:build(false),vertexColors:true,roughness:glass?.377:.733,
      metalness:glass?.17:.024,side:T.DoubleSide,emissiveMap:build(true),emissive:0xffddbc,emissiveIntensity:0})
   b.onFrame.push(()=>{m.emissiveIntensity=1.162*b.dusk**3})
   return m
 })
}
function tower(k:Builder,seed:number,ring:Ring,h:number,base:number){
 const r=random(71213+seed),n=ring.length
 if(n<3||h<=base+.26)return
 const cx=ring.reduce((x,p)=>x+p[0],0)/n,cz=ring.reduce((z,p)=>z+p[1],0)/n
 const near=cz<214&&cx> -258&&cx<308
 const deck=base||-.25
 const tint=C(WHITE).multiplyScalar(.79+.287*r())
 const points=[],uvs=[],colors=[],indices=[]
 const floors=Math.max(1,Math.round((h-deck)/2.367)),eff=(h-deck)/floors
 const which=h>32?[2,5,1,4][seed%4]:[0,1,3,4,1,0][seed%6]
 const truss=which===2||which===5?0x9bafb1:[earth,stone,chalk,0xb56646,0xb5b2aa,stone][which]
 for(let i=0;i<n;i++){
   const [x,z]=ring[i],[x1,z1]=ring[(i+1)%n]
   const length=Math.hypot(x-x1,z-z1)
   const width=near?Math.max(.1875,Math.round(length/1.932)/16):Math.max(.0625,Math.round(length/2.02)/16)
   const v=i*4
   const t=tint.clone().multiplyScalar(.897+r()*.173)
   // Bake first-floor shade and the depth of recessed openings.
   for(let j=0;j<4;j++){
     points.push(j%2?x1:x,j>=2?h:deck,j%2?z1:z)
     uvs.push(j%2?width:0,j>=2?floors/16:0)
     colors.push(...t.clone().multiplyScalar(j<2?.52:1.166).toArray())
   }
   indices.push(v,v+1,v+2,v+2,v+1,v+3)
   if(!near||length<2.35)continue
   const yaw=-Math.atan2(z1-z,x1-x)
   for(const y of [2.74,h-.176,h+.185]){
     k.box((x+x1)/2,y,(z+z1)/2,length+.334,.352,.752,truss,'paint',yaw)
   }
   k.box(x,(h+deck)/2,z,.632,h-deck,.619,truss,'paint',yaw)
   if(length>10){
     const bays=Math.floor(length/6.668)
     for(let j=1;j<bays;j++)k.box(x+(x1-x)*j/bays,(h+deck)/2,z+(z1-z)*j/bays,.493,h-deck,.493,truss,'paint',yaw)
   }
   if(which!==3)for(let j=2;j<floors;j+=which===2?1:3)k.box((x+x1)/2,deck+eff*j,(z+z1)/2,length+.117,.104,.336,truss,'steel',yaw)
 }
 const walls=new T.BufferGeometry()
 for(const [key,data,size] of [['position',points,3],['uv',uvs,2],['color',colors,3]] as const)walls.setAttribute(key,new T.Float32BufferAttribute(data,size))
 walls.setIndex(indices);walls.computeVertexNormals()
 k.addGeometry(walls,WHITE,windows(k.b,which))
 const contour=ring.map(([x,z])=>new T.Vector2(x,z))
 const triangles=T.ShapeUtils.triangulateShape(contour,[])
 const roof=new T.BufferGeometry()
 roof.setAttribute('position',new T.Float32BufferAttribute(ring.flatMap(([x,z])=>[x,h,z]),3))
 roof.setAttribute('uv',new T.Float32BufferAttribute(ring.flat(),2))
 roof.setIndex(triangles.flatMap(([a,b,c])=>[c,b,a]))
 roof.computeVertexNormals();k.addGeometry(roof,0x9c9993,'fabric')
 if(h>21){
   const roofPoint=triangles.reduce((a,b)=>{
     const area=(v:number[])=>Math.abs(T.ShapeUtils.area(v.map(i=>contour[i])))
     return area(a)>area(b)?a:b
   },[0,1,2])
   const v=roofPoint.reduce((p,i)=>p.add(contour[i]),new T.Vector2()).multiplyScalar(1/3)
   k.box(v.x,h+.743,v.y,4.324,1.495,4.719,trim,'steel')
   if(seed%4===0)k.pole(v.x+1.148,h+3.115,v.y,.054,6.23,iron,'metal',6)
 }
}
// The towers facing the concourse need separate podiums, balcony plates
// and mechanical crowns. The two cylindrical cores face one another.
function club(k:Builder){
 const pos=164
 k.box(pos,3.885,113.502,61.84,7.781,29.34,0xbbaa93)
 k.box(pos,4.818,98.704,61.974,5.683,.684,0x46362a,windows(k.b,1))
 for(let j=0;j<5;j++)k.box(pos,.592+j*1.783,98.365,62.11,.599,1.09,0xdfcfb7)
 for(let j=0;j<=18;j++)k.box(pos-30.548+j*3.395,4.022,98.509,.389,7.902,1.19,0xc7b59f)
 const black=0x222433
 for(const s of [-1,1]){
   const x=s>0?181.014:142.01,z=s>0?104.415:107.764
   const h=s>0?88.72:88.34
   const centerX=x-s*3.552
   const n=40
   const mat=windows(k.b,5)
   k.box(x-s*1.072,(h-3.632)/2,z,7.003,h-3.632,15.397,0x332a26,'steel')
   // Dark copper scalloped balconies wrap the outer face of the core.
   const at=(u:number,y:number,r=0)=>V(x+s*(6.741+r)*Math.sin(u*PI),y,z+(8.708+r)*Math.cos(u*PI))
   k.patch(32,14,(u,t)=>at(u,(h-4.031)*(1-t)),(u,v)=>C(0xaf9d92).multiplyScalar(.942-.471*v),mat)
   // The balconies return around the two flat sides and meet the lighter
   // end walls. Keeping the core inside the skin exposes the horizontal fins.
   for(const u of [-1,1]){
     k.box(x-s*2.804,(h-3.667)/2,z+u*8.539,5.731,h-3.667,.237,0x957f77,mat)
     k.box(x-s*5.618,(h-4.835)/2,z+u*5.198,.41,h-4.835,7.031,0x948684,mat)
   }
   for(let j=0;j<=n;j++){
     const y=7.419+(h-10.536)*j/n
     const limit=j>=n-2?.224+.08*(j-n+2):0
     const side=limit===0?1:1-limit
     for(let a=1;a<=16;a++){
       const p=at(limit+(side-limit)*(a-1)/16,y,.103),q=at(limit+(side-limit)*a/16,y,.103)
       k.box((p.x+q.x)/2,y,(p.z+q.z)/2,p.distanceTo(q)+.073,.548,.676,0xc4af94,'steel',-Math.atan2(q.z-p.z,q.x-p.x))
     }
     for(const u of [-1,1]){
       k.box(x-s*2.879,y,z+u*8.693,5.964,.543,.596,0xc2ae96,'steel')
       k.box(x-s*5.744,y,z+u*6.216,.542,.535,5.422,0xb7a691,'steel')
     }
   }
   for(let j=0;j<13;j++){
     const a=at(j/12,.5,.02)
     k.box(a.x,(h-4.457)/2,a.z,.114,h-4.457,.133,black,'metal')
   }
   k.pole(centerX,h*.5,z,4.846,h,0x302927,'metal',28)
   for(let j=0;j<26;j++){
     const a=TAU*j/26
     k.pole(centerX+4.861*Math.cos(a),(h-2.28)/2,z+4.861*Math.sin(a),.082,h-2.28,0x625237,'metal',6)
   }
   k.pole(centerX,h-1.707,z,4.909,3.083,0xd7c294,'steel',32,4.414)
   k.pole(centerX,h+.863,z,3.44,2.217,0x535b5e,'steel',28)
   k.box(centerX,h+2.05,z,8.089,.336,6.046,0xaaaba5,'metal',-.281)
   for(let j=0;j<3;j++){
     const px=x+s*(1.92-j*.76)
     k.box(px,h-4.89+j*.781,z,4.456-j*.539,.896,10.33-j*2.072,j%2?0xb8b2a4:0x897966)
   }
   for(const dz of [-8.47,8.47]){
     k.box(x-s*3.527,(h-1.985)/2,z+dz,.775,h-1.985,1.057,0x392e28,'metal')
     k.box(x-s*3.238,(h-1.528)/2,z+dz,.283,h-1.528,1.172,0x71635c,'steel')
   }
 }
 for(let j=0;j<13;j++){
  const x=150.638+j*1.968
  k.pole(x,8.979,104.61,.102,2.459,0x704636,'matte',8)
  tree(k,x,104.61,8.015,2.981+Math.sin(j*1.838)*.461,3.171,j+411)
 }
}
function omni(k:Builder){
 const a=-90.491,z=148.311
 const main=0x86a9a7
 const pos=(u:number,v:number,d=0)=>V(a+Math.sin((u-.5)*1.386)*(24.7+d),v,z-11.046+(1-Math.cos((u-.5)*1.386))*(24.7+d)-d)
 k.patch(34,28,(u,t)=>pos(u,72.98*(1-t)),(u,t)=>C(0xace0cf).multiplyScalar(1.254-.528*t+.22*Math.sin(3.2*PI*u)),windows(k.b,2))
 for(let j=0;j<=31;j++){
   for(let i=0;i<11;i++){
    const y=.315+j*2.333
    const p=pos(i/11,y,.12),q=pos((i+1)/11,y,.12)
    k.box((p.x+q.x)/2,y,(p.z+q.z)/2,q.distanceTo(p)+.029,j>30?1.34:.241,.447,j>30?0xd8d4c9:0x364753,'steel',-Math.atan2(q.z-p.z,q.x-p.x))
   }
 }
 for(let j=0;j<=14;j++){
    const p=pos(j/14,36.49,.078)
    k.box(p.x,p.y,p.z,j%7?.106:.251,73.012,.289,main,'steel')
 }
 k.box(a,35.852,z+3.403,28.713,71.703,16.19,0xdec9b5)
 k.box(a,36.188,z+11.559,28.952,70.361,.141,0xd5ddda,windows(k.b,1))
 for(const s of [-1,1]){
   const x=a+s*14.411
   k.box(x,35.77,z+3.311,.329,71.502,16.295,0x39748a,windows(k.b,2))
   for(let j=-4;j<=4;j++)k.box(x,35.97,z+3.296+j*1.805,.61,71.963,.266,chalk)
   for(let j=0;j<32;j++)k.box(x,j*2.251,z+3.311,.647,.46,16.334,0xdfd2bf)
   k.box(x,36.361,z-5.603,1.114,72.61,3.57,chalk)
 }
 k.box(a,73.961,z-1.337,28.897,4.315,8.386,0xc7c5c3,'steel',0,0,.039)
 k.box(a+4.333,76.383,z+2.161,11.662,2.053,6.733,0x858179)
 k.pole(a+6.377,78.994,z+4.711,.084,4.662,iron,'steel',8)
 k.box(a-1.679,6.686,z-9.197,44.001,13.393,24.485,0xe4d1bb)
 k.box(a+2.069,7.81,z-21.43,28.093,6.328,.316,0x52606b,windows(k.b,2))
 const brand=sign(k.b,'Omni',1280,192,(ctx,w,h)=>{
   ctx.fillStyle='#d3bdab';ctx.fillRect(0,0,w,h);txt(ctx,'OMNI  HOTEL',640,99,124,690,'#403c43','center',1230,'Georgia, serif')
 })
 k.panel(a,12.187,z-21.548,9.72,1.417,brand,PI)
 for(let i=0;i<=6;i++){
    k.box(a-12.718+4.51*i,7.441,z-21.473,.431,7.521,.341,0xd4c6ad)
    if(i<6){
      const x=a-10.296+4.51*i
      k.patch(6,5,(u,v)=>V(x+(u-.5)*4.752,14.692+1.873*(1-v)*Math.pow(2*Math.abs(u-.5),2)+.43*v*v,z-20.389+v*6.41),()=>C(0xf8f3df),'fabric')
    }
 }
 k.box(a+17.6,17.471,z+6.919,12.589,34.781,14.528,0xd8b998,windows(k.b,1))
 k.box(a+10.12,12.04,z+17.628,6.483,3.531,19.334,0xd2b698)
 for(let i=0;i<8;i++)k.box(a+10.12,12.327,z+9.618+i*2.01,6.746,1.435,1.764,0x556166,'metal')
}
function district(k:Builder){
 // Hilton on the corner, with set-back upper floors and shaded shops at street level.
 const x=38.933,z=132.438
 const w=33.156,d=24.957
 const framed=windows(k.b,5)
 for(const [a,q,l,f,h] of [[x,z,w,d,21.866],[x+1.01,z+2.34,25.647,23.34,26.187],[x+6.554,z+2.911,9.201,13.91,27.494]]){
    k.box(a,h/2,q,l,h,f,0xcbbdab)
    k.box(a,h,q,l+.563,.45,f+.518,0xbba78d)
    k.box(a,h-.513,q,l+.861,.355,f+.894,0xe8ddc9)
 }
 for(const [rx,faceX,faceZ,bays,length] of [[0,x,z-d/2,13,w],[PI/2,x-w/2,z,9,d]]){
   const co=Math.cos(rx),si=Math.sin(rx),spacing=length/bays
   for(let i=0;i<bays;i++){
      const offset=i*spacing-length/2+.5*spacing
      for(let j=0;j<=8;j++){
        if(j===8&&(i<2||i>=bays-2))continue
        const shift=j===8?-3.216:.071
        const a=faceX+offset*co-shift*si,q=faceZ-offset*si-shift*co
        const y=j?4.857+(j-1)*2.457:1.729
        const m=j===0?2.791:1.923
        k.box(a,y,q,spacing*(j?.587:.89),m,.168,0x38474e,'metal',rx)
        k.box(a-.069*si,y+.043,q-.069*co,spacing*(j?.474:.816),m-.27,.133,(j*11+i)%7===0?0x7a786b:0x2b414b,'metal',rx)
        k.box(a-.076*si,y-.45,q-.076*co,spacing*.662,.077,.173,trim,'metal',rx)
        if(i%4===1)k.box(a,y-m/2,q,spacing*.746,.137,.44,0xf5dec6,'paint',rx)
      }
   }
   for(const y of [3.718,7.955,14.551,20.071]){
     k.box(faceX,y,faceZ,length+.225,.192,.387,0xf3e2c9,'paint',rx)
   }
   for(const side of [-1,1]){
     const a=side*(length*.5-.165)
     k.box(faceX+co*a,10.813,faceZ-si*a,1.341,21.558,1.791,0xe9d6b6,'paint',rx)
   }
 }
 k.box(x-3.714,4.361,z-13.635,29.151,.493,3.314,0x554434,'metal')
 for(let i=0;i<8;i++)k.box(x-17.438+i*3.968,2.147,z-14.808,.212,4.219,.248,0x3f382c,'metal')
 k.box(x-4.674,3.517,z-14.796,26.793,.7,.6,0xa66347)
 const badge=sign(k.b,'city-H',512,512,(c,w,h)=>{
   c.fillStyle='#d7c8a9';c.fillRect(0,0,w,h)
   c.beginPath();c.ellipse(256,254,212,161,-.261,0,2*PI);c.strokeStyle='#554840';c.lineWidth=15;c.stroke()
   txt(c,'H',256,256,302,760,'#453f37','center',262,'Georgia, serif')
 })
 k.panel(x-11.78,18.911,z-d/2-.221,2.39,2.39,badge,PI)
 // Low-rise shopping wing on the east side of the crossing.
 k.box(6.678,5.041,143,21.735,10.101,17.561,0xb4aba3)
 k.box(6.67,5.461,134.126,21.736,8.624,.33,0x4f5f68,framed)
 for(let i=0;i<6;i++)k.box(-3.776+i*4.134,5.16,133.964,.445,10.317,.732,0xc9b595)
 for(const y of [3.21,6.547,9.612])k.box(6.428,y,134.196,22.295,.286,2.158,0xeee7d6)
 const arch=k.b.material('street-arch',()=>{
    const map=texture(painter(1536,546,(c,w,h)=>{
     const plate=(r:number,l:number,rad:number,start:number,end:number,width:number,col:string)=>{
       c.beginPath();c.arc(r,l,rad,start,end);c.strokeStyle=col;c.lineWidth=width;c.stroke()
     }
     plate(768,1757,1511,4.223,5.201,177,'#234e46');plate(768,1757,1421,4.22,5.206,9,'#dfcc84')
     plate(768,1757,1603,4.234,5.191,17,'#cdb969')
     const name='GASLAMP QUARTER'
     for(let i=0;i<name.length;i++){
       const t=(i-7)*.0598;c.save();c.translate(768+1511*Math.sin(t),1757-1511*Math.cos(t))
       c.rotate(t);txt(c,name[i],0,5,111,750,'#ffe9a8','center',81,'Georgia, serif');c.restore()
     }
     c.fillStyle='#3b5348';c.fillRect(331,344,874,88)
     txt(c,'HISTORIC HEART OF SAN DIEGO',768,391,49,680,'#fff8cc','center',814,'Georgia, serif')
    }))
    return new T.MeshBasicMaterial({map,alphaTest:.4,side:T.DoubleSide})
 })
 k.panel(13.969,8.694,123.343,12.16,4.331,arch,PI)
 for(const q of [8.394,19.545]){
   k.pole(q,4.25,123.335,.204,8.614,0x284b42,'metal',16,.14)
   k.pole(q,.772,123.335,.369,1.552,0x334b40,'metal',10,.29)
   k.ball(q,8.721,123.335,.325,.531,.328,0xf6e0b2,'light')
 }
}
function stadium(k:Builder){
 const x=-143.116,z=213.884
 const at=(a:number,r:number,y:number)=>V(x+r*Math.sin(a),y,z+r*Math.cos(a))
 for(let j=0;j<26;j++){
   const u=-1.472+j*.1675
   for(let d=0;d<4;d++){
     const a=at(u,59+4*d,12.6+6.6*d),q=at(u+.168,59+4*d,12.6+6.6*d)
     const yaw=-Math.atan2(q.z-a.z,q.x-a.x)
     k.box((a.x+q.x)/2,a.y,(a.z+q.z)/2,q.distanceTo(a)+.531,5.839,4.369,d%2?0x696e76:0x59717e,'steel',yaw)
     k.box((a.x+q.x)/2,a.y+3.02,(a.z+q.z)/2,q.distanceTo(a)+.604,1.033,5.35,0xd5cdba,'matte',yaw)
     if(j%5===0&&d===3){
       const p=at(u,69.5,38.31)
       k.box(p.x,37.253,p.z,1.14,14.243,1.282,0x777471,'steel')
       k.box(p.x,44.91,p.z,9.697,3.505,.693,0x787876,'steel',yaw)
       for(let a=0;a<3;a++)k.box(p.x,43.8+a,p.z,9.57,.435,.786,0xdbd6b6,'matte',yaw)
     }
   }
 }
 k.box(x+29,8.751,z-31.263,61.37,17.539,22.419,0xac835e)
 k.box(x+15,7.383,z-44.078,47.431,14.971,8.953,0xbb925e)
 for(let j=0;j<11;j++)k.box(x-5.687+j*4.311,7.533,z-48.631,2.61,12.971,.487,0x475464,'steel')
 for(let i=0;i<7;i++){
   const xx=x+27.37+i*4.692
   k.beam(V(xx,14.194,z-38.949),V(xx+4.713,26.221,z-38.949),.22,0x72716c,'steel')
   k.beam(V(xx+4.713,14.194,z-38.949),V(xx,26.221,z-38.949),.22,0x72716c,'steel')
 }
 k.box(x+43.55,26.331,z-38.917,34.332,.427,.624,0xc5c0b1,'steel')
}
function boulevard(k:Builder){
 const r=random(19242)
 k.box(51,-.731,394,1440,.871,638,0x796e5f,'matte')
 asphalt(k,46,-.086,93.347,782,18.69)
 paving(k,46,-.036,89.799,782,4.219,false,1.089)
 paving(k,46,.011,104.933,682,6.433,false,1.214)
 for(let i=-40;i<50;i++)for(const z of [96.985,98.075]){
   k.box(i*6.64,-.079,z,3.14,.019,.11,0xeadeb9,'matte')
 }
 for(let i=-17;i<23;i++){
    const x=i*13.172
    if(x>=123&&x<198||x>6&&x<23)continue
    if(i%3===0)palm(k,x,105.122,7.21+r()*3.16,3.764,766+i)
    else fanPalm(k,x,105.734,6.268+r()*4.229,2.115+r()*.768,125+i)
    if(i%2)tree(k,x+7.12,109.474,.12,6.727,6.14,958+i)
    k.box(x,-.084,110.845,11.716,.276,8.328,0x788757,'matte')
    groundShade(k,x,.079,106.264,7.621,4.269)
 }
 for(let j=-13;j<=14;j++){
   const x=j*21.912
   k.pole(x,4.243,92.881,.115,8.553,0x58584b,'steel',12)
   k.box(x,8.48,94.609,.244,.214,3.51,0x666356,'steel')
   k.box(x,8.397,96.176,.422,.114,1.074,0xffedc5,'light')
 }
}
export function downtown(b:Building){
 const k=b.section()
 k.box(7.5,-.967,465.64,1595.12,1.743,810,0x898987,'matte')
 for(const [seed,ring,h,base] of [...outlines,...tiers] as CityRecord[])tower(k,seed,ring,h,base)
 club(k);omni(k);district(k);stadium(k);k.finish()
 const land=b.section(p=>p.z> -48)
 boulevard(land);land.finish()
}
