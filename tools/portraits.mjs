// Record the eye and eyelid landmarks of the static, seated and mobile
// people in their common standing frame. Project the two centres and sample
// the cheek albedo on the actual mesh to follow the contour of each face.
import {readFile,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import * as T from 'three'
import {NodeIO} from '@gltf-transform/core'
import {character} from './slices.mjs'
const glasses=JSON.parse(await readFile('content/glasses.json','utf8'))
// Centred 160 x 104 mm orthographic crop at 2 px/mm, x(left/right),
// y(left/right), horizontal and vertical radii in mm, colour and lash weight.
const anchors=[
 [94,224,94,94,13.5,3.48,0x473327,.26],
 [87,220,118,113,13,3.39,0x573723,.945],
 [98,231,108,106,14,4.66,0x47312a,.94],
 [91,224,106,107,13.41,3.95,0x654837,.414],
 [100,232,98,99,13.73,3.65,0x5b473d,.29],
 [101,222,112,111,13.94,5.32,0x604536,.877],
 [95,229,110,111,13.35,3.43,0x49423c,.428],
 [96,220,119,117,13.29,4.41,0x654637,.77],
 [94,220,102,102,13.85,4.29,0x38271e,.76],
 [87,226,107,106,14.12,4.69,0x553523,.857],
 [101,229,106,105,13.22,3.47,0x392d26,.43],
 [101,228,97,97,14.21,4.16,0x583f2f,.468],
 [98,228,101,102,13.54,3.98,0x5d422f,.371],
 [87,222,96,96,13.1,4.51,0x526766,.457],
 [95,224,105,107,13.25,3.96,0x596362,.49],
 [96,221,97,94,12.84,4.02,0x674c41,.395],
 [93,224,106,106,13.64,4.75,0x4e3928,.431],
 [91,229,94,95,14.27,4.64,0x4c6476,.372],
 [94,218,106,106,13.58,4.14,0x51372e,.438],
 [81,211,110,108,14.12,4.59,0x4e3725,.916],
 [81,217,107,106,14.74,5.21,0x6c6750,.984],
 [95,221,106,105,13.67,4.75,0x543526,.898],
 [93,222,119,119,13.61,4.27,0x5d4335,.834],
 [95,218,111,111,14.14,5.11,0x4b3326,.869],
 [89,216,104,103,13.86,4.13,0x5d4634,.793],
 [89,220,104,105,13.22,4.07,0x5e4a3a,.427],
 [91,225,96,96,13.16,3.74,0x402c1f,.524],
 [94,231,103,104,14.14,5.21,0x516777,.956]
]
const io=new NodeIO()
const data=[]
for(const [i,[lx,rx,ly,ry,width,height,iris,liner]] of anchors.entries()){
 const [cx,cy,cz,rotation]=i===18?[-5,1596,120,-144]:glasses[i]
 const g=await character(i)
 const doc=await io.read('static/people/guest'+i+'.glb')
 const tex=doc.getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('TEXCOORD_0').getArray()
 const {data:rgb,info}=await sharp('static/people/close/'+i+'.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true})
 const axis=new T.Vector3(0,1,0),centre=new T.Vector3(cx,cy,cz-24)
 const local=g.pts.map(v=>v.clone().multiplyScalar(1000).sub(centre).applyAxisAngle(axis,-rotation*.001))
 const tris=[]
 for(let k=0;k<g.tri.length;k+=3){
   const a=g.tri[k],b=g.tri[k+1],c=g.tri[k+2]
   if([a,b,c].every(k=>Math.abs(local[k].y)>81||local[k].z< -55))continue
   tris.push([a,b,c])
 }
 const query=(x,y)=>{
    let top=-64,best
    const at=new T.Vector3(x,y,0)
    for(const [a,b,c] of tris){
       const p=local[a],q=local[b],r=local[c]
       const area=(q.x-p.x)*(r.y-p.y)-(r.x-p.x)*(q.y-p.y)
       if(Math.abs(area)<1e-6)continue
       const v=((at.x-p.x)*(r.y-p.y)-(r.x-p.x)*(at.y-p.y))/area
       const w=((q.x-p.x)*(at.y-p.y)-(at.x-p.x)*(q.y-p.y))/area
       if(v<0||w<0||v+w>1)continue
       const z=p.z*(1-v-w)+q.z*v+r.z*w
       if(z<=top)continue
       top=z
       const uv=k=>tex[2*a+k]*(1-v-w)+tex[2*b+k]*v+tex[2*c+k]*w
       const row=(Math.floor(uv(1)*info.height)*info.width+Math.floor(uv(0)*info.width))*3
       best=[z,...rgb.subarray(row,row+3)]
    }
    if(!best||best.length!==4)throw Error('Missing face at '+[i,x,y])
    return best
 }
 const eyes=[]
 for(const sign of [-1,1]){
   const x=((sign<0?lx:rx)-160)*.5,y=(104-(sign<0?ly:ry))*.5
   const z=query(x,y)[0]
   const cheek=[]
   for(let dx=-6;dx<=6;dx+=3)for(let dy=-17;dy<=-9;dy+=2)cheek.push(query(x+dx,y+dy))
   const color=[1,2,3].map(k=>cheek.map(q=>q[k]).sort((a,b)=>a-b)[13])
   const skin=new T.Color('rgb('+color.join(',')+')')
   const center=new T.Vector3(x,y,z).applyAxisAngle(axis,rotation*.001).add(centre)
   eyes.push({center:center.toArray().map(t=>+t.toFixed(2)),skin:skin.getHex()})
 }
 data.push({eyes,width,height,liner,iris,rotation})
 console.log(i,eyes.map(e=>e.center.slice(2)+' / '+e.skin.toString(16)).join('  '))
}
await writeFile('content/portraits.json',JSON.stringify(data)+'\n')
