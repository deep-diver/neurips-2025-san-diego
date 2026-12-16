// Keep the supplied high-resolution CC0 cloth, skin and hair detail for
// nearby guests. Pack tangent X/Y with roughness in one optional PBR map.
import {NodeIO} from '@gltf-transform/core'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
import {character,people} from './slices.mjs'
const root='static/people/close'
await mkdir(root,{recursive:true})
const io=new NodeIO()
const clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(x,lo,hi)=>clamp((x-lo)/(hi-lo))
const marks=[
 // Jacket hem and shoe height as fractions of standing height.
 [.513,.077],[.524,.057],[.497,.078],[.542,.067],[.51,.071],[.438,.071],[.511,.075],
 [.477,.061],[.495,.062],[.307,.068],[.484,.081],[.499,.081],[.478,.078],[.504,.068],
 [.514,.073],[.444,.084],[.481,.069],[.51,.068],[.478,.082],[.558,.06],[.495,.068],
 [.565,.071],[.506,.08],[.566,.064],[.461,.068],[.523,.097],[.521,.081],[.558,.071]
]
const hairBase=[0.86,0.563,0.58,0.86,0.845,0.848,0.849,0.738,0.588,0.692,0.844,0.852,0.846,0.85,0.848,1.2,0.843,0.848,0.796,0.729,0.663,0.674,0.661,0.799,0.572,0.849,0.849,0.659]
function maxNeck(i,u,v){
 if(i===21)return 1
 return Math.max(ramp(v,.852,.876),1-ramp(u,.119,.177))
}
const masks=[]
for(let i=0;i<people.length;i++){
 const {name,pts,h}=await character(i)
 const prepare=!process.argv.includes('--regions')
 if(prepare){
 const doc=await io.read('tmp/people/'+name+'.glb')
 const m=doc.getRoot().listMaterials()[0]
 const diffuse=m.getBaseColorTexture().getImage()
 await writeFile(root+'/'+i+'.jpg',diffuse)
 const width=1536
 const normal=await sharp(m.getNormalTexture().getImage()).resize(width,width).removeAlpha().raw().toBuffer()
 const surface=await sharp(m.getMetallicRoughnessTexture().getImage()).resize(width,width).removeAlpha().raw().toBuffer()
 for(let j=2;j<normal.length;j+=3)normal[j]=surface[j-1]
 await sharp(normal,{raw:{width,height:width,channels:3}}).webp({quality:89,effort:4,smartSubsample:true}).toFile(root+'/'+i+'.webp')
 }
 const mask=Buffer.alloc(pts.length*4)
 const [bottom,ankle]=marks[i]
 // Use broad, continuous regions of the unposed character. The actual
 // seams, neckline, skin and fabric edges are resolved per fragment from
 // the source material in attire.ts. Never infer skin from a single vertex.
 const extended=[.43,.539,.404,.423,.427,.403,.453,.43,.446,.204,.391,.407,.428,.414,
  .44,.387,.42,.41,.417,.473,.425,.493,.419,.489,.408,.439,.43,.511]
 const ceiling=[.877,.856,.857,.872,.866,.917,.87,.867,.867,.874,.883,.873,.872,.868,
  .878,.912,.87,.87,.868,.866,.864,.869,.858,.866,.866,.873,.866,.865]
 for(const [j,p] of pts.entries()){
   const u=Math.abs(p.x),v=p.y/h,z=p.z
   let shirt=ramp(v,extended[i]-.021,extended[i])*(1-ramp(v,ceiling[i]-.009,ceiling[i]+.008))
   if(i===1){
      const sleeve=ramp(u,.121,.177)*ramp(v,.421,.448)
      shirt*=Math.max(sleeve,ramp(v,.541,.588))
   }
   if(i===7)shirt*=ramp(v,.416,.471)
   if(i===22)shirt*=ramp(v,.5,.548)
   if(i===25)shirt*=ramp(v,.518,.538)
   if(i===0&&z>.01)shirt*=.27+.73*ramp(u,.046,.067)
   // Pull the collar mask back from the chin on camel and sand fabrics,
   // which are close in hue to the skin in these two photos.
   if(i===9){
      const neck=(1-ramp(u,.041,.073))*ramp(v,.82,.858)
      shirt*=1-neck
   }
   if(i===9&&v<.48)shirt=ramp(v,.14,.178)
   if(i===15){
      if(z>.014)shirt*=1-(1-ramp(u,.041,.076))*ramp(v,.804,.826)
   }
   if(i===21)shirt*=1-ramp(v,.687,.787)
   if(i===22)shirt*=1-ramp(v,.754,.832)
   if(i===1&&p.x<-.129&&v<.477)shirt=0
   const hair=ramp(v,hairBase[i]-.036,hairBase[i])*(1-ramp(u,.163,.222))
   const legs=ramp(v,ankle+.013,ankle+.054)*(1-ramp(v,bottom-.069,bottom+.021))
   mask[j*4]=Math.round(clamp(shirt)*255)
   mask[j*4+1]=Math.round(clamp(legs)*255)
   mask[j*4+2]=Math.round(clamp(hair)*255)
   // The alpha byte describes regions that can expose skin. It includes
   // a small margin at the cuffs: the actual fabric edge is resolved
   // from its chroma in the shader. Retain one as the lowest value to
   // distinguish this field from a welded facial vertex.
   const open=i===21||i===19
   const neck=ramp(v,open?.692:.793,open?.744:.816)
        *maxNeck(i,u,v)
   const side=ramp(u,.029,.063)
   let hands=(1.-ramp(v,.557,.596))*side
   if([12,13,14,17,21,26,27].includes(i))hands=side
   if(i===1){
      const fingers=ramp(z,.027,.058)*ramp(v,.419,.461)*(1.-ramp(v,.569,.607))
      hands=Math.max(hands*ramp(v,.37,.402),fingers)
   }
   if(i===5)hands=1.-ramp(v,.648,.706)
   if(i===6){
      const grip=ramp(z,.049,.112)*(1.-ramp(v,.733,.774))*ramp(v,.537,.574)
      hands=Math.max(grip,hands*ramp(u,.162,.189)*ramp(v,.382,.417))
   }
   if(i===7)hands=1.-ramp(v,.653,.687)
   if(i===9)hands=ramp(u,.168,.197)*(1.-ramp(v,.479,.511))
   if(i===14)hands*=Math.max(ramp(u,.142,.177),ramp(v,.567,.61))
   if(i===15)hands=0
   if(i===16)hands=ramp(u,.173,.197)*(1.-ramp(v,.506,.527))
   if(i===19)hands=side*(1.-ramp(v,.658,.694))
   if(i===22)hands=ramp(z,.029,.063)*ramp(v,.632,.67)*(1.-ramp(v,.812,.846))
   if(i===23)hands=1.-ramp(v,.704,.732)
   if(i===25)hands=ramp(u,.024,.05)*(1.-ramp(v,.574,.62))
   hands*=ramp(v,.323,.36)
   const ankleSkin=ramp(v,.056,.089)*(1.-ramp(v,.113,.157))
   mask[j*4+3]=1+Math.round(254*clamp(Math.max(hands,neck,ankleSkin)))
 }
 const size=Buffer.alloc(4);size.writeUInt32LE(pts.length)
 masks.push(size,mask)
 console.log(i,name,pts.length,'vertices')
}
await writeFile('static/people/attire.bin',Buffer.concat(masks))
