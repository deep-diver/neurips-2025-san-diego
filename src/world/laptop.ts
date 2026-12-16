import {PI, type Building} from './build'
import {sign,txt} from './signs'
import {demoPanel} from './expo-displays'
import type {Stand} from './booths'

export function keyboard(b:Building){
 return sign(b,'keymat',1024,392,(c,w,h)=>{
   c.fillStyle='#1c1d22';c.fillRect(0,0,w,h)
   const lines=[
     'esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ▣',
     '` 1 2 3 4 5 6 7 8 9 0 – + delete',
     'tab Q W E R T Y U I O P [ ] |',
     'caps A S D F G H J K L : ” return',
     'shift Z X C V B N M , . / shift',
     'fn ctrl opt ⌘ _ ⌘ opt ← ↕ →'
   ]
   const scales:Record<string,number>={tab:1.48,caps:1.66,return:1.76,delete:1.55,shift:2.14,_:5.7}
   lines.forEach((l,j)=>{
     const keys=l.split(' '),dx=w/keys.reduce((n,a)=>n+(scales[a]||1),0)
     const top=j===0?2:44+(j-1)*69,size=j===0?36:61
     let x=0
     for(const key of keys){
       const d=(scales[key]||1)*dx
       c.strokeStyle='#5f6169';c.fillStyle='#292b34';c.lineWidth=2.3
       c.beginPath();c.roundRect(x+4,top+3,d-8,size,6);c.fill();c.stroke()
       if(key!=='_')txt(c,key,x+d/2,top+size*.53,key.length>1?17:23,486,'#f0eff4','center')
       x+=d
     }
   })
 },.74)
}
export function keybed(s:Stand,x:number,y:number,z:number,w:number,d:number,a=0){
 const p=s.pt(x,y,z)
 s.k.panel(p.x,p.y,p.z,w,d,keyboard(s.k.b),a+s.e.yaw,-PI/2)
}

// Assemble around a rear hinge in the local coordinate system. The same
// laptop can be set down either way around, including the side counters.
export function laptop(s:Stand,x:number,y:number,z:number,a=0){
 const metal=s.id%3===1?0xacb0b4:0x5c5c61
 const u=Math.sin(a),v=Math.cos(a),pitch=-.283
 const elem=(r:number,h:number,d:number,w:number,b:number,depth:number,tone:number,finish:'metal'|'dark'|'steel'='metal',tilt=0)=>
   s.box(x+r*v+u*d,y+h,z+d*v-u*r,w,b,depth,tone,finish,a,tilt)
 elem(0,.011,0,.337,.017,.226,metal)
 elem(0,.02,.068,.127,.002,.074,0x45464a,'steel')
 elem(0,.0214,.068,.123,.0016,.071,metal)
 keybed(s,x-u*.039,y+.0214,z-v*.039,.291,.112,a)
 elem(0,.021,-.104,.278,.017,.012,0x1a1b20,'dark')
 const sy=.023+.105*Math.cos(pitch),sd=-.104+.105*Math.sin(pitch)
 elem(0,sy,sd,.338,.213,.009,metal,'metal',pitch)
 const face=(offset:number)=>[sy-Math.sin(pitch)*offset,sd+Math.cos(pitch)*offset]
 const [ly,lz]=face(.0053)
 elem(0,ly,lz,.336,.211,.0023,0x131417,'dark',pitch)
 const [py,pz]=face(.0072)
 demoPanel(s.k,s.e,s.pt(x+u*pz,y+py,z+v*pz),.32,.188,s.e.yaw+a,pitch)
 const [by,bz]=face(-.0051)
 elem(0,by,bz,.039,.026,.0015,0xd5d5d5,'steel',pitch)
}
