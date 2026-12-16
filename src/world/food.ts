import * as T from 'three'
import ingredients from '../../content/ingredients.json'
import type {Builder} from './build'

let ready:Promise<void>|undefined
const surfaces=new Map<string,T.BufferGeometry>()
export const servedFood=new T.MeshStandardMaterial({
    roughness:.527,metalness:.011,alphaTest:.372,normalScale:new T.Vector2(.822,.822)
})
// A regular height field for large pans and a square-to-disc transform for
// round crockery. Only a diner's hand-held dish needs the denser mesh.
export function prepareMeals(){
 const load=new T.TextureLoader(),url='./materials/food'
 return ready??=Promise.all([fetch(url+'.bin').then(r=>r.arrayBuffer()),
    load.loadAsync(url+'.webp'),load.loadAsync(url+'-normal.webp')]).then(([data,map,normals])=>{
    const y=new Int16Array(data)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=normals.anisotropy=6
    servedFood.map=map;servedFood.normalMap=normals
    for(const {name,ox,oz,n,m,radius,depth,unit,mask,at} of ingredients){
       const g=new T.PlaneGeometry(1,1,n,m).rotateX(-Math.PI*.5)
       const p=g.attributes.position,uv=g.attributes.uv
       for(let i=0;i<p.count;i++){
          const a=p.getX(i)*2,b=p.getZ(i)*2
          const x=radius*a*(mask?Math.sqrt(1-b*b*.5):1)
          const z=depth*b*(mask?Math.sqrt(1-a*a*.5):1)
          p.setXYZ(i,x*.001,y[at+i]*.00001,z*.001)
          uv.setXY(i,(ox+x*unit)/2048,1-(oz+z*unit)/2048)
       }
       // Normals come from the unsimplified surface, in the plate frame.
       surfaces.set(name,g)
    }
 })
}
export function foodSurface(id:string){
 const g=surfaces.get(id)
 if(!g)throw Error('Missing meal surface '+id)
 return g
}
export function portion(k:Builder,type:'pan'|'table'|'bowl',variant:number,m:T.Matrix4){
 const name=type+variant%5
 k.piece(name,()=>foodSurface(name),m,0xffffff,servedFood)
}
