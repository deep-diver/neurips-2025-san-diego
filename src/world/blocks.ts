import * as T from 'three'

// A batch spanning the entire SDCC used to submit every terrace seat,
// window frame and palm for both the main view and the moving sun shadow.
// Split only the large, opaque, stationary batches. Every tile still shares
// the original vertex buffer. Three independently tests its sphere against
// the main, reflected, and light frusta.
export function partitionBlocks(root:T.Group,step:number){
 const targets:T.InstancedMesh[]=[]
 root.traverse(o=>{
    if(!(o instanceof T.InstancedMesh)||!o.name.startsWith('batch-')||o.instanceMatrix.usage!==T.StaticDrawUsage)return
    if(o.count<14||!o.instanceColor||Array.isArray(o.material)||o.material.transparent)return
    const count=o.geometry.index?.count??o.geometry.attributes.position.count
    if(o.count*count>=3*18500)targets.push(o)
 })
 const matrix=new T.Matrix4(),color=new T.Color(),v=new T.Vector3(),center=new T.Vector3()
 const box=new T.Box3()
 for(const mesh of targets){
    const groups=new Map<number,number[]>(),g=mesh.geometry
    if(!g.boundingBox)g.computeBoundingBox()
    g.boundingBox!.getCenter(center)
    for(let i=0;i<mesh.count;i++){
       mesh.getMatrixAt(i,matrix)
       v.copy(center).applyMatrix4(matrix)
       const cell=Math.floor(v.x/step)*8192+Math.floor(v.z/step)
       if(!groups.has(cell))groups.set(cell,[])
       groups.get(cell)!.push(i)
    }
    if(groups.size<2||groups.size>48)continue
    for(const items of groups.values()){
       const part=new T.InstancedMesh(g,mesh.material,items.length)
       part.name=mesh.name
       part.castShadow=mesh.castShadow
       part.receiveShadow=mesh.receiveShadow
       part.layers.mask=mesh.layers.mask
       part.matrix.copy(mesh.matrix);part.matrixAutoUpdate=false
       part.boundingBox=new T.Box3()
       items.forEach((j,i)=>{
           mesh.getMatrixAt(j,matrix);part.setMatrixAt(i,matrix)
           mesh.getColorAt(j,color);part.setColorAt(i,color)
           part.boundingBox!.union(box.copy(g.boundingBox!).applyMatrix4(matrix))
       })
       part.boundingSphere=part.boundingBox.getBoundingSphere(new T.Sphere())
       mesh.parent!.add(part)
    }
    mesh.removeFromParent()
    mesh.dispose()
 }
}
