import * as T from 'three'
import {V,PI,C,type Builder} from './build'
import {random,TAU} from '../space'
import {diner,setting} from './meals'
import {groundShade} from './foliage'
import {patioChair} from './patio'
import {keyboard} from './laptop'
import {sign,txt} from './signs'
import {outdoorLunch} from '../terrace-layout'

function research(k:Builder,x:number,y:number,z:number,a:number,v:number){
 const s=Math.sin(a),c=Math.cos(a)
 const place=(u:number,h:number,d:number)=>[x+c*u+s*d,y+h,z-s*u+c*d] as const
 const metal=v%2?0x616568:0xb3bbc2
 k.box(x,y+.012,z,.359,.017,.244,metal,'metal',a)
 k.panel(...place(0,.0215,-.036),.325,.121,keyboard(k.b),a,-PI/2)
 k.box(...place(0,.021,.068),.121,.0018,.081,0x373f44,'steel',a)
 k.box(...place(0,.023,.068),.119,.0015,.079,metal,'steel',a)
 const pitch=-.273,dy=.024+.111*Math.cos(pitch),dz=-.108+.111*Math.sin(pitch)
 const face=(t:number)=>place(0,dy-Math.sin(pitch)*t,dz+Math.cos(pitch)*t)
 k.box(...face(0),.362,.224,.009,metal,'metal',a,pitch)
 k.box(...face(.005),.359,.219,.004,0x252525,'matte',a,pitch)
 const m=sign(k.b,'training-'+v%3,832,495,(ctx,w,h)=>{
   ctx.fillStyle='#222537';ctx.fillRect(0,0,w,h)
   ctx.fillStyle='#32384c';ctx.fillRect(0,0,w,38)
   txt(ctx,'●  ●  ●',14,20,14,600,'#e89280')
   txt(ctx,'experiments  /  evaluation.ipynb',w*.5,19,16,540,'#eeeef3','center')
   const r=random(v%3+664)
   ctx.fillStyle='#282c40';ctx.fillRect(0,38,166,h)
   ;['EXPLORER','⌄  experiments','     evaluation.ipynb','     models.py','     train.py','     config.json','›  checkpoints','›  datasets','›  tasks'].forEach((str,j)=>{
     txt(ctx,str,14,62+j*23,13,515,j===2?'#90cded':'#c5cad3')
   })
   ;['import matplotlib.pyplot as plt','fig, ax = plt.subplots(figsize=(7, 3))',
     'for name, scores in runs.items():','    ax.plot(steps, scores, label=name)',
     'ax.legend()'].forEach((str,j)=>{
      txt(ctx,str,216,57+j*21,15,460,j===0||j===2?'#c5a4e4':'#a1d6e3','left',575,'monospace')
   })
   ctx.fillStyle='#f9f9f9';ctx.fillRect(218,173,544,246)
   ctx.strokeStyle='#b6bec5';ctx.lineWidth=.7
   for(let i=0;i<6;i++){
     ctx.beginPath();ctx.moveTo(245,193+i*39);ctx.lineTo(741,193+i*39);ctx.stroke()
   }
   for(const [j,col] of ['#4757b6','#d57048','#318c76'].entries()){
      ctx.beginPath();ctx.lineWidth=2.36;ctx.strokeStyle=col
      for(let t=0;t<=180;t++)ctx.lineTo(246+t*2.71,210+41*j+(157-37*j)*Math.exp(-t*.027)+14*(r()-.5))
      ctx.stroke()
   }
   txt(ctx,'In [  ]',178,452,13,510,'#c1c7de')
 },.84)
 k.panel(...face(.008),.344,.201,m,a,pitch)
}

export function terraceDining(k:Builder){
 const legs=0x929899
 for(const {x,z,y,id} of outdoorLunch){
    const rand=random(44213+id*911),t=rand()*PI
    const tone=C(0x56585b).multiplyScalar(.754+.372*rand())
    k.pole(x,y+.754,z,.841,.044,0x25292c,'matte',32)
    k.pole(x,y+.773,z,.838,.019,tone,'paint',36)
    for(const side of [-1,1]){
      const a=x+.412*side
      const p=V(a,y+.706,z)
      k.girder(V(a,y+.05,z-.368),p,.047,.048,legs,'steel')
      k.girder(V(a,y+.05,z+.368),p,.047,.048,legs,'steel')
      k.box(a,y+.052,z,.053,.048,.818,legs,'steel')
      k.box(a,y+.721,z,.07,.054,.92,legs,'steel')
    }
    groundShade(k,x,y+.022,z,3.997,3.992)
    const seats=8
    const occupancy=.41+rand()*.452
    const laptop=id%5===3?1:id%8===0?4:-1
    for(let i=0;i<seats;i++){
       const a=t+i*TAU/seats+(rand()-.5)*.094
       const meal=rand()<occupancy||i===laptop||i===0
       const dist=meal?1.145+rand()*.074:1.1+.142*rand()
       const along=(d:number)=>V(x+Math.sin(a)*d,y,z+Math.cos(a)*d)
       const p=along(dist),s=a+(rand()-.5)*(meal?.118:.43)
       const m=new T.Matrix4().makeRotationY(s).setPosition(p)
       k.piece('patio-blue',()=>patioChair(false),m,C(0xe6ecf5).multiplyScalar(.901+.139*rand()),'paint')
       groundShade(k,p.x,y+.019,p.z,.828,.977,s)
       if(meal){
         diner(k,p.x,y,p.z,s+PI,7336+id*12+i,'terrace')
         const q=along(.568+.062*rand())
         if(i===laptop)research(k,q.x,y+.786,q.z,a,id)
         else if(rand()>.493)setting(k,q.x,y+.785,q.z,s,23*id+i,rand()>.18)
         else if(rand()>.42){
            const paper=rand()>.36
            k.pole(q.x,y+.856,q.z,.034,.141,paper?0xf3e5d1:0x4c5459,'paint',9,.047)
            k.pole(q.x,y+.932,q.z,.048,.019,0x32373e,'matte',9)
            if(paper)k.pole(q.x,y+.852,q.z,.042,.055,0xab7652,'fabric',9,.045)
         }
       }
    }
    k.block(x,z,2.971,2.971,1.152)
 }
}
