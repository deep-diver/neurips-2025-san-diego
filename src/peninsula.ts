import type {Point} from './space'

// Control points digitised from a 40 cm intensity / height grid generated
// by tools/basemap.py from USGS San Diego County 2024 airborne lidar.
// The campus compresses long walks in both axes. Keep the slip gates at
// their existing positions and leave the fishing pier at its nominal size.
export const fromEast=(x:number)=>-31+(x-327.85)*.5715
export const fromBay=(z:number)=>-86.71+(z+210.5)*.742
export const surveyPoint=(x:number,z:number):Point=>({x:fromEast(x),z:fromBay(z)})
export const pierCenter=fromEast(272.66)
export const innerLimit=fromBay(-316.75),shoreLip=fromBay(-475.51)
// Extend the public shore in whole path grid cells so the Pavilion,
// stair handrails and boardwalk retain their original sample points.
export const eastLimit=-130-310*.42
export const shellZ=fromBay(-439.45)
export const shellX=fromEast(445.4)
export const plaza=surveyPoint(325.08,-334.3)
export const court=surveyPoint(216.46,-397.18)
export const pavilion=surveyPoint(185.66,-397.18)
export const stageLawn=surveyPoint(365.5,-439.45)

type Coordinate=[number,number]
const perimeter:Coordinate[]=[
 [292.38,-316.75],[291.93,-320.19],[288,-322.43],[198.88,-322.919],
 [181.41,-323.21],[174.61,-325.29],[168.53,-329.063],[164.39,-334.471],
 [161.87,-342.48],[161.28,-359.04],[160.82,-435.17],[160.67,-456.17],
 [161.11,-461.93],[163.6,-467.32],[167.8,-471.29],[174.93,-474.12],
 [183.41,-475.3],[251.17,-475.51],[266.8,-475.51],[278.2,-475.51],[311.3,-475.51],
 [402.01,-476.91],[451.62,-477.253],[467.534,-476.98],[474.61,-475.67],
 [480.63,-473.621],[486.17,-470.28],[490.62,-466.49],[495.13,-460.24],
 [498.54,-452.166],[499.997,-442.58],[499.53,-434.709],[497.588,-427.12],
 [494.35,-420.9],[489.08,-414.73],[484.21,-410.96],[477.745,-407.39],
 [468.334,-404.415],[460.97,-403.8],[408.72,-403.59],[376.217,-403.89],
 [370.84,-402.72],[366.133,-399.46],[364.424,-394.91],[364.092,-380.68],
 [363.28,-341.57],[363.15,-316.75]
]
export function smoothPath(coords:Coordinate[],rounds=2){
 let line=coords.map(([x,z])=>surveyPoint(x,z))
 for(let j=0;j<rounds;j++){
   const points:Point[]=[line[0]]
   for(let i=1;i<line.length;i++){
     const p=line[i-1],q=line[i]
     for(const a of [.25,.75])points.push({x:p.x+(q.x-p.x)*a,z:p.z+(q.z-p.z)*a})
   }
   points.push(line[line.length-1]);line=points
 }
 return line
}
export const perimeterPath=smoothPath(perimeter)
export const lotPath=smoothPath([[326.25,-310.4],[322,-321.83],[305.16,-339.64],[287.08,-358.27],[278.8,-373.69],[273.82,-389.97],[273.21,-403.29],[273.44,-427.05],[273.6,-451]],3)
export interface WayPoint extends Point {nx:number;nz:number;dist:number}
export function measure(line:Point[]):WayPoint[]{
 let dist=0
 return line.map((p,i)=>{
   const q=line[Math.min(line.length-1,i+1)],a=line[Math.max(0,i-1)]
   const dx=q.x-a.x,dz=q.z-a.z,len=Math.hypot(dx,dz)
   dist+=Math.hypot(p.x-a.x,p.z-a.z)
   return {x:p.x,z:p.z,nx:dz/len,nz:-dx/len,dist}
 })
}
export function advance(line:WayPoint[],d:number,offset=0){
 let i=1
 while(i<line.length-1&&line[i].dist<d)i++
 const a=line[i-1],b=line[i],t=Math.min(1,Math.max(0,(d-a.dist)/(b.dist-a.dist)))
 const nx=a.nx+(b.nx-a.nx)*t,nz=a.nz+(b.nz-a.nz)*t,k=1/Math.hypot(nx,nz)
 return {x:a.x+(b.x-a.x)*t+nx*offset*k,z:a.z+(b.z-a.z)*t+nz*offset*k,nx:nx*k,nz:nz*k,dist:d}
}
export const shoreline=measure(perimeterPath)
export const coastLength=shoreline[shoreline.length-1].dist
export const parking=measure(lotPath)
export const lotLength=parking[parking.length-1].dist
// The lawn cant rises towards the Skyline Terrace, from about 4 to 7 m
// above the survey datum. Taper the rim into the public loop on all sides.
const ramp=(p:number)=>Math.max(0,Math.min(1,p))
export const landingX=-23.872,stepX=-28.096,steps=13,stepRise=2.123/steps
export const stairInner=3.208,stairOuter=6.918
export function grassRise(x:number,z:number){
 const dz=Math.abs(z-shellZ)
 if(dz>21.66||x< -29.13||x>35.09)return 0
 const arc=1.103*(dz/17.75)**2
 const h=2.123*ramp((34.881-x-arc)/42.4)
 const stairs=dz>=stairInner&&dz<=stairOuter
 const start=stepX+3.218*(Math.max(0,(dz-16.96)/4.47)**2)
 const lip=ramp((21.66-dz)/4.681)*(stairs?ramp((x-stepX)/(landingX-stepX)):x>=start?1:0)
 return lip*h
}
