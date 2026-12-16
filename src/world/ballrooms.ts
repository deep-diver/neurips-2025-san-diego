import {tr} from '../language'
import * as T from 'three'
import {C,V,PI,painter,texture,type Builder,type Building} from './build'
import {fabric,glow,exitSign,header,graphic,sign,txt} from './signs'
import {concrete,downlights} from './lighting'
import {positionInRoom,random} from '../space'
import {roomName,type Room} from '../program'
import {roomData} from './production'

const iron=0x292932,grate=0x383740,jet=0x16161e
const hall=0xe0ddd6
function carpet(b:Building,red:boolean){
 return b.material('conference-carpet'+red,()=>{
    // Broad curved ribbons, filled with broken dashes of woven pile.
    const map=texture(painter(1536,1536,(c,w,h)=>{
       const rng=random(48123)
       c.fillStyle=red?'#934849':'#858491';c.fillRect(0,0,w,h)
       const tones=red?['#574456','#93847b','#547389','#ba9089','#5e4f5c','#747f8a']:
          ['#697282','#5b7583','#5b626e','#bcc1c0','#928684','#82a2af']
       for(let j=0;j<11;j++){
          const p=rng()*w,r=rng()*h,radius=211+rng()*864
          for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
            for(let m=0;m<9;m++){
              c.strokeStyle=tones[(m+j)%tones.length]
              c.globalAlpha=m%3?.631:.831
              c.lineWidth=[56,11,4,1,12,9,23,8,1][m]
              c.beginPath();c.arc(p+u*w,r+v*h,radius+m*28,0,PI*2);c.stroke()
            }
          }
       }
       c.globalAlpha=1
       const img=c.getImageData(0,0,w,h),d=img.data
       for(let j=0;j<d.length;j+=4){
          const speck=(rng()-.5)*51+(rng()>.96?-28:0)
          for(let m=0;m<3;m++)d[j+m]+=speck
       }
       c.putImageData(img,0,0)
       c.lineCap='round'
       for(let j=0;j<104672;j++){
         c.lineWidth=1+rng()*2.4
         c.strokeStyle=tones[j%6]
         c.globalAlpha=.126+.38*rng()
         const x=rng()*w,y=rng()*h
         c.beginPath();c.moveTo(x,y);c.lineTo(x+2.8,y+rng()*15);c.stroke()
       }
    }),3.186)
    return new T.MeshStandardMaterial({map,roughness:.912,color:red?0x897581:0x92949b,bumpMap:map,bumpScale:.009})
 })
}
function doors(k:Builder,room:Room){
 const {w,height}=roomData(room)
 if(room==='A')return
 const wide=w*.5
 for(const s of [-1,1]){
   const x=s*(wide+2.14)/2
   k.box(x,height*.5,0,wide-2.14,height,.27,0xd2cfc6)
   k.box(x,height*.5,-.157,wide-2.14,height,.066,0x615c63)
   k.block(x,0,wide-2.14,.28,height)
   for(let j=0;j<5;j++)k.box(s*(4.12+j*2.39),2.41,.152,.049,4.827,.034,0x948c86)
   k.panel(s*3.81,1.78,.17,1.313,1.97,sign(k.b,'room'+room,700,1050,(c,w,h)=>{
     graphic(c,w,h,1);txt(c,'ORAL',70,161,93,710)
     txt(c,room,64,478,458,720);txt(c,roomName[room],72,865,66,710,'white','left',551)
   }))
   k.box(s*2.159,1.38,-.009,.078,2.72,.414,0x77716b,'steel')
   const a=s*1.131
   k.box(s*3.037,1.301,-.848,2.107,2.591,.073,0x565254,'steel',-a)
   k.box(s*2.993,1.046,-.903,1.683,.098,.157,0xa6a599,'metal',-a)
   k.block(s*3.028,-.766,.91,1.302,2.64)
 }
 k.box(0,5.58,0,4.28,5.46,.281,0xd7d5d1)
 k.box(0,2.787,0,4.409,.314,.398,0x807f7b,'steel')
 k.panel(0,3.64,.163,5.49,1.145,header(k.b,roomName[room],'Oral Session '+room))
 exitSign(k,0,3.046,-.22,PI)
 const marker=positionInRoom(room,0,1)
 k.b.markers.push({...marker,y:2.19,type:'talk',to:room,name:(tr("Oral session","구두 발표")+' ')+room,hint:roomName[room],range:6.73})
}
function partition(k:Builder,s:number,wide:number,z:number){
 const wall=wide*s
 k.box(wall-s*.319,1.365,z,.144,2.73,2.618,0x383437)
 for(const d of [-1,1]){
   k.box(wall-s*.408,1.29,z+.626*d,.045,2.58,1.219,0x494544,'steel')
   k.box(wall-s*.443,1.06,z+.626*d,.094,.089,.946,0x999796,'metal')
   k.box(wall-s*.449,2.365,z+.82*d,.114,.122,.364,0x676466,'metal')
   k.box(wall-s*.464,2.283,z+.826*d,.088,.037,.62,0x8d8d91,'metal')
 }
 exitSign(k,wall-s*.415,2.943,z,-s*PI/2)
}

function exhibitCeiling(k:Builder){
 const {w,height,len}=roomData('A')
 const y=height,wide=w/2
 const lights=[]
 k.panel(0,height+.047,-len*.5,w,len,'matte',0,PI/2,0x1e2027)
 for(let j=-7;j<=7;j++){
    const x=3.57*j
    k.box(x,y-.358,-len/2,.097,.742,len,0x25252e,'steel')
    k.box(x,y-.756,-len/2,.329,.063,len,0x2b2a32,'steel')
    k.box(x+.588,y-.166,-len/2,.042,.08,len,grate,'steel')
    if(j%3===1){
      k.beam(V(x+.82,y-.523,0),V(x+.82,y-.523,-len),.296,0x31313d,'dark',14)
      for(let i=0;i<18;i++){
         const z=-i*3.79-1.03
         k.beam(V(x+.82,y-.523,z+.025),V(x+.82,y-.523,z-.025),.313,grate,'metal',14)
      }
    }
 }
 const truss=(a:number,z:number)=>{
   k.box(0,a,z,w,.071,.22,iron,'steel')
   k.box(0,a+.731,z,w,.073,.168,grate,'metal')
   for(let j=-18;j<18;j++){
     k.beam(V(j*1.5,a+(j%2?.73:0),z),V((j+1)*1.5,a+(j%2?0:.73),z),.035,grate,'steel',6)
   }
 }
 for(let i=0;i<11;i++)truss(y-1.282,-2.8-i*6.41)
 for(let i=0;i<14;i++)for(let j=-5;j<=5;j++){
    const z=-2.381-i*4.743,x=j*5.06
    const on=(i*5+j+3)%7!==0
    k.pole(x,y-.592,z,.015,1.152,iron,'metal',5)
    k.pole(x,y-1.271,z,.169,.227,0x3f3e45,'steel',10,.116)
    k.pole(x,y-1.396,z,.169,.045,on?0xfff6dc:0x353541,on?'hot':'steel',12)
    if(on)lights.push(V(x,y-1.437,z))
    if(i%2===0&&j%3===0){
       k.box(x-.48,y-1.18,z,.451,.241,.221,0x757477,'metal')
       k.beam(V(x-.472,y-1.32,z),V(x-.987,y-.254,z),.015,grate)
    }
 }
 for(const z of [-16.349,-36.652]){
   for(const x of [-11.229,11.229]){
     for(const s of [-1,1]){
       k.beam(V(x+s*.32,y-.498,z-.53),V(x+s*.32,y-3.013,z-.53),.022,grate)
       k.beam(V(x+s*.32,y-.498,z+.53),V(x+s*.32,y-3.013,z+.53),.022,grate)
     }
     k.box(x,y-2.985,z,1.143,.074,1.616,frameColor,'metal')
     k.box(x,y-2.72,z,.863,.446,1.09,jet,'dark')
     k.beam(V(x,y-2.676,z-.52),V(x,y-2.696,z-.783),.176,iron,'metal')
     k.beam(V(x,y-2.691,z-.782),V(x,y-2.697,z-.792),.107,0xcde3ff,'hot',12)
   }
 }
 // Cream perimeter beams with black service rails in the high bay.
 for(const s of [-1,1]){
    const x=wide*s
    for(let j=0;j<26;j++){
      const d=len/26
      k.box(x-s*.193,5.437,-d*(.5+j),.126,10.811,d-.015,0xb5b1ad,'matte')
      k.box(x-s*.26,5.413,-d*(.5+j),.029,10.648,d-.087,j%2?0xc7c5c0:0xb4b2b5,'paint')
      if(j%8===3)partition(k,s,wide,-d*(.5+j))
    }
    k.box(x-s*.328,.184,-len*.5,.21,.383,len,0x5f605f,'steel')
    k.box(x-s*.291,y-1.031,-len*.5,.171,.611,len,0xaeaca4)
    k.box(x-s*.381,y-1.344,-len*.5,.05,.074,len,0x7d7c7b,'metal')
 }
 downlights(k,lights)
}

function ceiling(k:Builder,room:Room){
 const {w,height:h,len:d}=roomData(room)
 const red=room==='C'||room==='E',wide=w*.5
 k.panel(0,0,-d/2,w,d,carpet(k.b,red),0,-PI/2)
 const fabricWall=fabric(k.b,'wall',1,1)
 const tiles=8,rows=9
 const width=(w-4.41)/tiles,depth=d/rows
 k.box(0,h-.166,-d*.5,w,.3,d,0x5b5967)
 const r=random(red?2474:5391)
 for(let i=0;i<tiles;i++)for(let j=0;j<rows;j++){
   const x=(i-(tiles-1)*.5)*width,z=-(j+.5)*depth
   const brightness=.64+.21*r()+Math.max(0,1-j*.155)*.51
   const light=C(red?0xc1b5b4:0xc2c1c4).multiplyScalar(brightness)
   k.panel(x,h-.331,z,width-.035,depth-.034,'matte',0,PI/2,light)
   for(const s of [-1,1]){
      k.box(x+s*(width*.5-.091),h-.482,z,.163,.314,depth,0x96959e)
      k.box(x,h-.485,z+s*(depth*.5-.091),width,.338,.177,0x97939b)
   }
   if(red){
      for(const s of [-1,1]){
        k.box(x+.729*s,h-.4,z,.089,.11,depth-.691,0xd8d5cd,'light')
        k.box(x,h-.397,z+s*(depth*.5-.361),1.486,.111,.085,0xd2cec9,'light')
      }
      k.box(x,h-.381,z,.146,.118,depth-.712,0x535459)
   }else{
      k.pole(x,h-.516,z,.024,.415,0x878686,'steel',8)
      k.pole(x,h-.741,z,.134,.297,0x59575b,'steel',23,.58)
      k.pole(x,h-.588,z,.596,.042,0xf5e8cf,'light',23)
      k.pole(x,h-.886,z,.063,.082,0xe0d6cb,'light',12)
      glow(k,x,h-.938,z,width*.735,width*.718,0xffdfb3,.087,0,-PI/2)
   }
 }
 for(const s of [-1,1]){
   const x=wide*s
   k.box(x-s*.198,.23,-d*.5,.183,.466,d,0x47454b,'steel')
   for(let j=0;j<16;j++){
      const z=-(j+.5)*d/16
      const y=red?4.185:5.742
      const tint=C(red?0x716969:0x77717b).multiplyScalar(.64+r()*.338)
      k.panel(x-s*.204,y*.5+.132,z,d/16-.031,y-.197,fabricWall,-s*PI/2,0,tint)
      k.box(x-s*.157,y*.5,z,.076,y,d/16,0x49454b)
      if(red){
        for(let u=0;u<4;u++){
          const wood=C(0x98603f).multiplyScalar(.899+.192*r())
          k.panel(x-s*.232,y+.514+u*1.087,z,d/16-.012,1.061,fabricWall,-s*PI/2,0,wood)
        }
        k.box(x-s*.303,h-.301,z,.596,.586,d/16,0x6a6562)
      }else{
        // The recessed ceiling coves turn smoothly down to the demountable
        // acoustic panels. Leave a narrow seam between successive panels.
        k.patch(17,3,(u,v)=>{
          const angle=u*PI/2
          return V(x-s*(.206+2.154*(1-Math.cos(angle))),y+2.806*Math.sin(angle),z+(v-.5)*(d/16-.033))
        },(u,v)=>C(0x807f89).lerp(C(0x505479),.49*j/16).multiplyScalar(.673+.383*u),'fabric',false)
      }
      if(j===2||j===8||j===13)partition(k,s,wide,z)
   }
   for(let j=0;j<5;j++)glow(k,x-s*.322,3.14,-d+2.7+j*6.323,6.663,8.893,0x2b3deb,.124,-s*PI/2)
 }
}
const frameColor=0x47464a
function rigging(k:Builder,room:Room){
 const {front,height,w}=roomData(room)
 const hall=room==='A'
 const y=height-(hall?2.064:1.416),lights=[]
 const truss=(cx:number,cy:number,z:number,wide:number)=>{
   for(const side of [-1,1])for(const v of [-1,1])
      k.beam(V(cx-wide,cy+v*.151,z+side*.163),V(cx+wide,cy+v*.151,z+side*.163),.031,frameColor,'metal',6)
   for(let i=0;i<Math.floor(2*wide/.319);i++){
      const a=cx-wide+i*.319
      for(const side of [-1,1])k.beam(V(a,cy+(i%2?.151:-.151),z+side*.163),V(a+.319,cy+(i%2?-.151:.151),z+side*.163),.019,frameColor,'metal',5)
   }
   for(let i=-2;i<=2;i++){
     const x=cx+i*wide*.418
     k.pole(x,(height+cy)*.5,z,.014,height-cy,iron,'steel',5)
     k.box(x,cy+.213,z,.201,.137,.138,jet,'steel')
   }
 }
 const wide=w*.449
 for(let j=0;j<2;j++){
   const z=front+2.873+j*6.437
   truss(0,y,z,wide)
   const count=hall?8:6
   for(let i=-count;i<=count;i++){
      const x=i*wide/(count+.42)
      const a=V(x,y-.401,z+.079),end=V(x,y-.718,z-.176)
      k.box(x,y-.274,z,.448,.138,.336,jet,'dark')
      for(const s of [-1,1])k.box(x+s*.206,y-.46,z,.037,.313,.147,frameColor,'metal')
      k.beam(a,end,.172,iron,'dark',12)
      k.beam(end,end.clone().add(V(0,-.031,-.025)),.127,i%3===1?0x839ed7:0xfff4da,'hot',12)
      lights.push(end.clone().add(V(0,-.047,-.035)))
   }
 }
 downlights(k,lights)
}
export function house(k:Builder,room:Room){
 const {w,height,len}=roomData(room)
 const big=room==='A',wide=w*.5
 k.box(0,height+.227,-len/2,w,.45,len,0x22232b)
 k.box(0,height/2,-len,w,height,.23,big?0x9b9b99:0x59545b)
 for(const s of [-1,1]){
    k.box(s*wide,height/2,-len/2,.244,height,len,big?hall:0x524f51)
    k.block(s*wide,-len/2,.246,len,height)
 }
 if(big){
    concrete(k.b,k,0,-34.5,w,len,'assembly')
    for(let j=0;j<9;j++)for(const side of [-1,1]){
       const x=side*10.913,z=-5.567-j*6.2
       k.box(x,.006,z,.643,.009,.438,0x646467,'steel')
       k.box(x,.011,z,.617,.011,.412,0x9e9b97,'metal')
       for(let i=-1;i<=1;i++)k.box(x+i*.145,.017,z,.028,.005,.103,0x626261,'metal')
    }
    exhibitCeiling(k)
 }else ceiling(k,room)
 rigging(k,room)
 doors(k,room)
}
