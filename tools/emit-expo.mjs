// Extract static hall geometry for a local light bake. Neither the audience
// nor the camera is baked into the probes. The assembled WebGL scene is the
// source of transforms, wall colours, screens, and overhead fixture positions.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,open,writeFile} from 'node:fs/promises'
const prefix='tmp/indirect/'
await mkdir(prefix,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:0,open:false,watch:null,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-webgl','--use-angle='+ (process.platform==='darwin'?'metal':'default'),'--mute-audio']})
const page=await browser.newPage({viewport:{width:620,height:370}})
const file=await open(prefix+'mesh.bin','w')
await page.exposeFunction('chunk',async s=>{await file.write(Buffer.from(s,'base64'))})
try {
 await page.goto(server.resolvedUrls.local[0]+'?inspect#expo')
 await page.waitForSelector('body[data-ready=true]',{timeout:38000})
 const out=await page.evaluate(async()=>{
    v.ready=false
    const b=v.levels.get('ground').building,k=b.scene.getObjectByName('Exhibits')
    k.updateMatrixWorld(true)
    const m=new Map([...Object.entries(b.mats),...b.storage].map(([id,style])=>[style,id]))
    const p=k.position.clone(),q=p.clone(),r=p.clone(),col=b.mats.paint.color.clone()
    const world=k.matrixWorld.clone(),lightSources=[],counts={}
    const block=new Float32Array(14*21841)
    let cursor=0,total=0
    const flush=async()=>{
       const bytes=new Uint8Array(block.buffer,0,cursor*4)
       let str=''
       for(let i=0;i<bytes.length;i+=45000)str+=String.fromCharCode(...bytes.subarray(i,i+45000))
       await window.chunk(btoa(str));cursor=0
    }
    for(const mesh of k.children){
       const mat=mesh.material,id=m.get(mat)??'other'
       if(!mesh.isMesh||mat.transparent||mat.alphaTest||mat.isShaderMaterial)continue
       const g=mesh.geometry,attr=g.attributes.position,idx=g.index?.array,n=idx?idx.length:attr.count
       const color=g.attributes.color
       const units=mesh.isInstancedMesh?mesh.count:1
       counts[id]=(counts[id]||0)+units*n/3
       const panel=id.includes('screen')||id.includes('chart')||id.startsWith('sign')
       const emissive=mat===b.mats.hot?3.87:panel?.632:id==='exhibit-box'?.385:mat.isMeshBasicMaterial?.488:0
       const cnt=mesh.instanceColor
       for(let j=0;j<units;j++){
          if(mesh.isInstancedMesh){mesh.getMatrixAt(j,world);world.premultiply(mesh.matrixWorld)}
          else world.copy(mesh.matrixWorld)
          for(let a=0;a<n;a+=3){
             const t=idx?idx[a]:a
             p.fromBufferAttribute(attr,t).applyMatrix4(world)
             q.fromBufferAttribute(attr,idx?idx[a+1]:a+1).applyMatrix4(world)
             r.fromBufferAttribute(attr,idx?idx[a+2]:a+2).applyMatrix4(world)
             if(Math.max(p.y,q.y,r.y)<-.1)continue
             const ax=q.x-p.x,ay=q.y-p.y,az=q.z-p.z,bx=r.x-p.x,by=r.y-p.y,bz=r.z-p.z
             const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx
             const area=nx*nx+ny*ny+nz*nz
             if(area<.000006&&emissive===0)continue
             col.copy(mat.color??b.mats.paint.color)
             if(cnt){col.r*=cnt.getX(j);col.g*=cnt.getY(j);col.b*=cnt.getZ(j)}
             if(color){col.r*=color.getX(t);col.g*=color.getY(t);col.b*=color.getZ(t)}
             if(panel){
                if(id.includes('screen')||id.includes('chart'))col.setRGB(.206,.467,.721)
                else if(id.startsWith('signquant'))col.setRGB(.121,.184,.522)
                else col.setRGB(.664,.611,.569)
             }
             if(Math.max(p.y,q.y,r.y)<.023&&area>42)col.setRGB(.046,.038,.034)
             if(cursor===block.length)await flush()
             block.set([p.x,p.y,p.z,q.x,q.y,q.z,r.x,r.y,r.z,
               Math.min(col.r,1.04),Math.min(col.g,1.04),Math.min(col.b,1.04),emissive,0],cursor)
             cursor+=14;total++
          }
       }
    }
    await flush()
    return {total,counts,lamps:k.userData.ceiling.map(p=>[p.x,p.y,p.z])}
 })
 console.log(out.total,'triangles',out.lamps.length,'lights',Object.keys(out.counts).length,'materials')
 await writeFile(prefix+'lamps.bin',Buffer.from(Float32Array.from(out.lamps.flat()).buffer))
 await writeFile(prefix+'scene.json',JSON.stringify(out,null,2))
}finally{await file.close();await browser.close();await server.close()}
