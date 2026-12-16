import source from '../../content/identity.json'

// Both official conference SVGs use the very same first two paths. Cache
// the curves once, independent of the resolution of each printed surface.
// Do not depend on an installed font or turn SVGs into small bitmap tiles.
type Ink='color'|'white'|'black'
const curves:Path2D[]=[]
function print(c:CanvasRenderingContext2D,x:number,y:number,span:number,ink:Ink,full=false){
 const box=full?source.lockup:source.mark
 const scale=span/box.span
 c.save()
 c.translate(x,y)
 c.scale(scale,scale)
 c.translate(-box.x,-box.y)
 for(let i=0;i<(full?4:2);i++){
   const path=source.paths[i]
   curves[i]??=new Path2D(path.d)
   c.fillStyle=ink==='color'?path.color:ink==='black'?'#24232c':'#ffffff'
   c.fill(curves[i],path.rule as CanvasFillRule)
 }
 c.restore()
}
export function mark(c:CanvasRenderingContext2D,x:number,y:number,r:number,ink:Ink='white'){
 print(c,x,y,2*r,ink)
}
export function fullLogo(c:CanvasRenderingContext2D,x:number,y:number,width:number,ink:Ink='color'){
 print(c,x,y,width,ink,true)
}
