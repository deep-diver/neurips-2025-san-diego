import {Matrix4, OrthographicCamera, Vector3} from 'three'

// Cover the low, mile-long silhouette of the island, including the bridge
// abutment. Ferry Landing has a dedicated high-density tile, so this larger
// extent can afford 0.4–0.7 m texels for tree and building silhouettes.
export const islandBounds=[[-875,716],[-18,49],[-1252,-601]] as const

export function districtProjection(camera:OrthographicCamera,axis:Vector3,matrix:Matrix4){
 const focus=new Vector3(...islandBounds.map(([a,b])=>(a+b)*.5))
 const right=new Vector3(1,0,0)
 // Keep the projection of the long shoreline parallel to the wide edge
 // of the atlas. The aspect of its shadow changes with the height of the sun.
 camera.up.crossVectors(axis,right)
 if(camera.up.lengthSq()<.0001)camera.up.set(0,0,1)
 camera.up.normalize()
 camera.position.copy(focus).addScaledVector(axis,994)
 camera.lookAt(focus)
 camera.updateMatrixWorld()
 const p=new Vector3()
 let xSpan=0,ySpan=0,zSpan=0
 for(const x of islandBounds[0])for(const y of islandBounds[1])for(const z of islandBounds[2]){
    p.set(x,y,z).applyMatrix4(camera.matrixWorldInverse)
    xSpan=Math.max(xSpan,Math.abs(p.x))
    ySpan=Math.max(ySpan,Math.abs(p.y))
    zSpan=Math.max(zSpan,Math.abs(p.z+994))
 }
 // Leave room outside the extreme buildings for the outer filter taps.
 const w=xSpan*1.045+12,h=ySpan*1.067+9
 Object.assign(camera,{left:-w,right:w,top:h,bottom:-h,near:994-zSpan-26,far:994+zSpan+26})
 camera.updateProjectionMatrix()
 matrix.makeScale(.5,.5,.5).setPosition(.5,.5,.5)
       .multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse)
}
