import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {assembled,records,visible,raster} from '../tools/face-check.mjs'
import {moduleFor} from './load.mjs'
import {BufferAttribute,BufferGeometry,Matrix3,Vector3} from 'three'

const {faces,walkingWeights,seatFace}=await moduleFor('src/world/faces.ts')
const models=await Promise.all(records.map(({index})=>assembled(index)))

test('Nearby attendees have two unobstructed eyes, continuous skin and moving dental arches',()=>{
 assert.equal(models.length,28)
 for(const head of models){
    const {i}=head
    const q=visible(raster(head))
    const expression=visible(raster(head,{jaw:.425,smile:.763}))
    assert.equal(q.holes+expression.holes,0,'Opening in face '+i)
    for(const a of q.eye)assert.ok(a>82&&a<246,'Masked eye '+i)
    for(const x of q.center)assert.ok(Math.abs(x)<1,'Misaligned iris '+i)
    assert.ok(q.count[6]+q.count[7]<expression.count[6]+expression.count[7])
    assert.ok(expression.count[6]>36,'Missing upper arch '+i)
 }
})
test('All 28 pairs of lids occlude the eyes through a closed blink from five viewing angles',()=>{
 for(const g of models)for(const yaw of [0,.65,-.78,1.224,-1.475]){
    const v=visible(raster(g,{scale:3,blink:1,smile:.695,jaw:.21,yaw}))
    assert.equal(v.count[1],0,'Exposed cornea on '+g.i+' / '+yaw)
 }
})
test('The moving seam follows the existing skeleton and the seated skin follows a rigid head pose',()=>{
 const p=[-.024,.25,.013, 0,.52,-.028, .039,.25,.062, -.065,.4,.109, 0,.3,.051]
 const axis=new Vector3(1,2,3).normalize(),shift=new Vector3(0,-.149,.106)
 const moved=[]
 for(let i=0;i<5;i++)new Vector3().fromArray(p,3*i).applyAxisAngle(axis,.543).add(shift).toArray(moved,3*i)
 const geo=new BufferGeometry()
 const points=[...p,...p.slice(0,12)]
 geo.setAttribute('position',new BufferAttribute(new Float32Array(points),3))
 geo.setAttribute('normal',new BufferAttribute(new Float32Array(points),3))
 const color=new Uint8Array(36).fill(255)
 color[23]=0
 geo.setAttribute('garment',new BufferAttribute(color,4,true))
 const pos=new Float32Array(points.length)
 pos.set(moved)
 const normal=new Float32Array(pos.length)
 const seated=new Matrix3()
 faces[0]={start:5,source:[0,1,2,3],seated}
 seatFace(0,geo,pos,normal)
 assert.ok(Math.abs(seated.determinant()-1)<1e-6)
 for(let i=0;i<12;i++)assert.ok(Math.abs(pos[i+15]-moved[i])<1e-5)
 const weights=new BufferAttribute(new Uint8Array(Array.from({length:20},(_,i)=>i*6)),4,true)
 const bound=walkingWeights(0,weights)
 assert.ok(bound.normalized)
 assert.deepEqual(bound.array.subarray(20),weights.array.subarray(0,16))
})

test('The tongue stays behind the closed lips and comes into view during the wide vowels',()=>{
 for(const head of models){
    const visibleArea=jaw=>{
       const v=raster(head,{jaw,smile:.418,scale:3})
       let n=0
       for(let i=0;i<v.part.length;i++)if(v.part[i]===4&&v.u[i]<.46)n++
       return n/9
    }
    assert.ok(visibleArea(0)<1.33,'Rest pose '+head.i)
    assert.ok(visibleArea(.47)>46,'Speech pose '+head.i)
 }
})

test('The relaxed lips hide the lower teeth, which reappear behind the lip during speech',()=>{
 for(const h of models){
    const rest=visible(raster(h,{scale:3}))
    const open=visible(raster(h,{scale:3,jaw:.51,smile:.61}))
    assert.equal(rest.count[7],0,'Rest pose '+h.i)
    assert.ok(rest.count[6]<14,'Rest pose gap '+h.i)
    assert.ok(open.count[6]>68,'Upper incisors '+h.i)
    assert.ok(open.count[7]>5,'Lower incisors '+h.i)
    assert.equal(open.holes,0)
    for(const type of [6,7]){
       const teeth=h.vertices.filter(v=>v.type===type)
       assert.equal(teeth.length,8*16*8)
       for(const v of teeth){
           assert.ok(v.uv.every(x=>x>=0&&x<=1))
           if(type===6)assert.equal(v.jaw.lengthSq(),0)
           else assert.ok(v.jaw.y< -5.)
       }
    }
 }
})

test('Speech poses seal the lips from five viewpoints and leave the eye sockets and seam fixed',async()=>{
 const {readVisemes,facePixels}=await moduleFor('src/world/visemes.ts')
 const blocks=readVisemes(new Uint8Array(readFileSync('static/people/visemes.bin')).buffer)
 assert.equal(blocks.length,models.length)
 for(const g of models){
    const {basis,n}=records[g.i],block=blocks[g.i]
    const {pixels,rows}=facePixels(block,block.vertices)
    assert.equal(pixels.length,(rows+3)*1536)
    const local=new Matrix3().fromArray(basis).transpose()
    const displacement=g.vertices.map((v,i)=>{
      if(i>=n)return null
      const link=pixels[i*12+7]+pixels[i*12+11]*256
      if(!link)return null
      assert.ok(link>=block.vertices&&link<rows*128)
      assert.ok(!v.edge&&[0,4,5].includes(v.type))
      return [0,1,2].map(k=>{
        const pose=new Vector3().fromArray(pixels,link*12+k*4).addScalar(-128).multiplyScalar(1/13)
        assert.ok(pose.length()<9)
        return pose.applyMatrix3(local)
      })
    })
    const pose=(k,w)=>({...g,vertices:g.vertices.map((v,i)=>{
       const d=displacement[i]
       return d?{...v,p:v.p.clone().addScaledVector(d[k],w)}:v
    })})
    const closed=pose(2,.821)
    for(const yaw of [0,.38,-.59,.861,-1.14]){
       const s=visible(raster(closed,{scale:3,yaw,smile:.24}))
       assert.equal(s.count[6]+s.count[7],0,'Closed lips, face '+g.i+' from '+yaw)
    }
    const base=visible(raster(g))
    for(const k of [0,1]){
       const q=visible(raster(pose(k,.757),{jaw:.269}))
       assert.equal(q.holes,0)
       assert.deepEqual(q.eye,base.eye)
       assert.ok(q.count[6]>35)
    }
 }
})

test('Upper shadows and tear lines follow smiling and blinking eyelids',async()=>{
 const {trace}=await import('../tools/lid-profile.mjs')
 const {actor}=await import('../tools/face-check.mjs')
 const file=readFileSync('static/people/eyelids.bin')
 assert.equal(file.length,28*3072)
 for(const [blink,smile] of [[.12,.48],[.24,.67],[.34,.16],[.5,.43],[.62,.33],[.05,.79]]){
    let total=0,top=0,bottom=0
    for(let i=0;i<28;i++){
       trace(actor(i),blink,smile,6).forEach(([upper,lower,coverage],x)=>{
          const a=i*3072+x*4,k=a+1536
          if(coverage<.864||file[k+2]<247||upper-lower<1.83)return
          const hi=(file[k]-128)/12,lo=(file[k+1]-128)/12
          const dx=(offset,scale)=>(file[a+offset]-128)/scale
          top+=Math.abs(hi+dx(0,8)*blink+dx(2,32)*smile-upper)
          bottom+=Math.abs(lo+dx(1,8)*blink+dx(3,32)*smile*(1-.53*blink)-lower)
          total++
       })
    }
    assert.ok(total>500)
    assert.ok(top/total<.065&&bottom/total<.044)
 }
})
