import {measure,parking} from './peninsula'
import {esplanade,eastPath} from './seafront'

// Fit the bend through the two rows of palms to the 2024 intensity grid.
// The road widens into the drop-off loop by the Shell entrance and joins
// the measured line of the park's parking lot.
export const parkWay=measure(Array.from({length:91},(_,i)=>{
 const t=i/90,z=-79.796+(parking[0].z+79.796)*t
 const ease=(value:number)=>{
   const u=Math.min(1,Math.max(0,value))
   return u*u*(3-2*u)
 }
 const end=parking[0],run=end.z+140.821
 const u=Math.min(1,Math.max(0,(z+140.821)/run))
 // Hermite interpolation preserves the tangent where the street meets
 // the first section of the parking loop.
 const dx=-end.nz/end.nx*run
 const x=-31+9.423*ease((-z-87.154)/24.36)+(end.x+21.577)*ease(u)+dx*u*u*(u-1)
 return {x,z}
}))
// Match the tangent and width where the entrance joins the lot. The
// centreline is stored in two sections to keep the parking offsets fixed.
export const mergeDist=parkWay[parkWay.length-1].dist
Object.assign(parkWay[parkWay.length-1],{nx:parking[0].nx,nz:parking[0].nz})
export const widthAt=(dist:number)=>{
 const u=Math.min(1,Math.max(0,(dist-mergeDist+12)/12))
 return 4.658+1.436*(1-Math.min(1,dist/11))+3.265*u*u*(3-2*u)
}
export function roadAt(z:number){
 const f=(z-parkWay[0].z)/(parkWay[1].z-parkWay[0].z)
 const n=Math.min(parkWay.length-2,Math.max(0,Math.floor(f))),a=parkWay[n],b=parkWay[n+1]
 return a.x+(b.x-a.x)*Math.max(0,Math.min(1,f-n))
}
export const fifth={
   west:eastPath-1.572,east:-158.012,inner:esplanade,edge:-98.197,
   access:-65.479,curb:-93.128,
   gate:-105.881
}
export const fifthPoint={floor:'upper' as const,x:-77.184,z:-96.897,yaw:.91,pitch:-.074}

// The uninterrupted grass, public path and railing run as far as the
// Hilton plaza. The small mole pier beyond the railing was still awaiting
// conversion to a public event space in November 2025.
export const bayfront={
  walk:-92.348,inside:-67.619,garden:-246.171,gate:-238.466,
  east:-280.371,corner:-254.896
}
export const lawnPoint={floor:'upper' as const,x:-174.435,z:-90.367,yaw:1.494,pitch:.183}
export function onBayfrontLawn(x:number,z:number){
  return x<fifth.east-1.347&&x>bayfront.gate+1.39&&z<bayfront.inside-.712&&z>bayfront.walk
}

// Convention Way turns inland alongside the rear service bays. Keep the
// straight portion by both pedestrian crossings exactly in the old frame.
export const bendStart=-68.917,bendEnd=-106.615
export const inlandTurn=-210.524
// The eastbound road sweeps around the corner of the exhibit hall.
// Cubic easing enters a straight tangent running alongside the hotel.
const cornerRun=21.676,gradient=1.792
export const streetEnd=-261.67
export function streetHeight(x:number){
 if(x<inlandTurn){
    const d=inlandTurn-x,u=Math.min(1,d/cornerRun)
    return 15.449+gradient*(cornerRun*u*u*(1-u/3)+Math.max(0,d-cornerRun))
 }
 const f=Math.min(1,Math.max(0,(x-bendStart)/(bendEnd-bendStart)))
 return 15.449*(3-2*f)*f*f
}
export function streetAngle(x:number){
 if(x<inlandTurn){
    const u=Math.min(1,(inlandTurn-x)/cornerRun)
    return Math.atan(gradient*u*(2-u))
 }
 const f=Math.min(1,Math.max(0,(x-bendStart)/(bendEnd-bendStart)))
 return Math.atan(15.449*6*f*(1-f)/(bendStart-bendEnd))
}
