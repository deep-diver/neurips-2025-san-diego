import {C,PI,V,type Builder} from './build'
import {random} from '../space'
import {embankment as y,seaLevel as sea} from '../seafront'
import {marinaX as X} from '../harbor-plan'
import {fromBay as Z,measure,advance} from '../peninsula'
import {surface,strip} from './park-surface'
import {tree} from './foliage'
import {palm} from './palm'
import {waterfront} from '../terminal'
import {terminal} from './terminal'

type Setout=[number,number]
const slab=0xc1b8a8,edge=0x989590
const at=([x,z]:Setout)=>({x:X(x),z:Z(z)})
function landfill(k:Builder,outline:Setout[],color:number,path=false){
 const loop=outline.map(at)
 surface(k,loop,y+.021,'matte',color)
 const way=measure([...loop,loop[0]])
 // Sloped riprap at the water line and a strip of promenade.
 strip(k,way,0,1.567,y+.021,sea-.331,'fabric',edge)
 if(path){
    strip(k,way,-3.85,-.01,y+.062,y+.062,'fabric',slab)
    const length=way[way.length-1].dist
    for(let d=3;d<length;d+=3.231){
       const p=advance(way,d,.662)
       k.box(p.x,sea+.821,p.z,3.341,1.315,1.393,C(0x776e65).multiplyScalar(.918+.266*Math.cos(d)), 'matte',Math.atan2(p.nx,p.nz),.36,d*.174)
    }
 }
}
function village(k:Builder){
 const r=random(6533941)
 // The return arm is Embarcadero Marina Park North. Keep the thin gap
 // between both parks just off the stage when viewed from the upper deck.
 const park:Setout[]=[[976,-327],[931,-394],[918,-402],[640,-402],[619,-404],[607,-410],[598,-420],[593,-432],
 [592,-444],[594,-455],[601,-468],[611,-477],[624,-483],[645,-484],[921,-487],[950,-486],
 [966,-481],[981,-467],[1038,-390],[1086,-432],[1108,-444],[1124,-446],[1182,-436],
 [1208,-424],[1241,-412],[1292,-370],[1349,-336],[1399,-323],[1460,-334],[1500,-337],
 [1500,22],[519,22],[519,-30],[835,-210],[932,-293]]
 landfill(k,park,0x849358,true)
 const shoreRoad=measure([[633,-439],[690,-440],[886,-443],[915,-444],[930,-439],[970,-392],[1016,-337],[1095,-256],[1126,-193]].map(p=>at(p as Setout)))
 strip(k,shoreRoad,-4,4,y+.167,y+.167,'fabric',0x6d7072)
 for(let i=0;i<84;i++){
   const q=advance(shoreRoad,9+i*3.43, i%3?5.692:-5.692)
   const a=Math.atan2(q.nx,q.nz)
   if(i<11||i>72&&i%2)continue
   const color=[0x5c6470,0x625352,0xf2f1e9,0x455469,0x313435,0xcfc9b9][i%6]
   k.box(q.x,y+.692,q.z,2,1.114,3.623,color,'matte',a)
   k.box(q.x,y+1.249,q.z,1.849,.432,2.34,0x435061,'matte',a)
   k.box(q.x,y+1.493,q.z,1.889,.153,2.215,color,'matte',a)
 }
 for(let j=0;j<72;j++){
   const x=X(647+313*r()),z=Z((j%3===1?-409:-452)-20*r())
   const h=4.691+5.88*r()
   tree(k,x,z,y+.016,h,4.217+h*.74,j+872)
 }
 for(let j=0;j<119;j++){
   const a=1064+r()*191,z=-397+157*r()
   const x=a-(z+397)*.591
   tree(k,X(x),Z(z),y+.013,4.163+6.226*r(),5.121+6.886*r(),j+706)
 }
 for(let j=0;j<16;j++)palm(k,X(892+j*7.973),Z(-253-j*6.994),6.14+4.726*r(),3.154,j+1061,y)
 const red=[0x9a5c49,0xa6523e,0xbf805c,0xbb8268]
 for(let j=0;j<46;j++){
   const x=X(1134+234*r()),z=Z(-364+144*r())
   const w=5.734+8.981*r(),d=6.214+3.934*r(),h=3.832+r()*4.026
   const theta=PI*(.25*Math.floor(r()*4)),c=Math.cos(theta),s=Math.sin(theta)
   const p=(xx:number,yy:number,zz:number)=>V(x+c*xx+s*zz,y+yy,z-s*xx+c*zz)
   const roof=red[j%red.length]
   k.box(x,y+.5*h,z,w,h,d,j%2===1?0xe8d2b0:0xece9d9,'matte',theta)
   for(const side of [-1,1]){
    k.patch(1,1,(u,v)=>p((u-.5)*(w+.572-v*3.134),h+v*2.841,side*(d+.54)*(1-v)*.5),()=>C(roof),'fabric')
    k.patch(1,1,(u,v)=>p(side*(w+.573-v*3.134)*.5,h+v*2.841,(u-.5)*(d+.54)*(1-v)),()=>C(roof),'fabric')
    for(let a=-1;a<=1;a++){
       const t=p(a*w*.331,h*.537,d*.5*side)
       k.box(t.x,t.y,t.z,w*.214,h*.673,.158,0x44626c,'matte',theta)
    }
   }
 }
 // The public pier off Seaport Village.
 const a=at([1251,-386]),b=at([1303,-521])
 k.box((a.x+b.x)/2,y+.534,(a.z+b.z)/2,6.247,.889,Math.hypot(a.x-b.x,a.z-b.z),0xbeae98,'matte',Math.atan2(b.x-a.x,b.z-a.z))
 for(let i=0;i<20;i++)for(const s of [-1,1])k.pole(a.x+i/19*(b.x-a.x)+s*2.45,y-1.329,a.z+i/19*(b.z-a.z),.281,3.531,0x685442,'matte',6)
}

function warehouses(k:Builder){
 landfill(k,waterfront,0xaeaaa3)
 terminal(k)
}
export function seaport(k:Builder){
 village(k)
 warehouses(k)
}
