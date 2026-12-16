/** A compressed, time-parametric run including two stops. This lets the
 * audio and the 3D tram use the same door and wheel speed at any frame
 * rate. It is scenery, not a passenger timetable. */
export const stations=[{x:-67,name:'Gaslamp Quarter'},{x:142,name:'Convention Center'}]
export const railBeds=[79.246,84.293]
export const approach=10.4,dwell=11.5
const ramp=7.36,halfRamp=approach*ramp/2
const first=-429,last=485
export type Tram={x:number;z:number;speed:number;doors:number;bell:number;direction:number}
const dt=(d:number)=>d/approach+ramp
export const period=dt(last-first)+2*(ramp+dwell)
export function tramAt(t:number,inbound:boolean):Tram{
 const direction=inbound?-1:1
 const z=railBeds[inbound?0:1]
 let phase=((t%period)+period)%period
 let x=inbound?last:first
 const motion=(pos:number,speed:number,doors=0,bell=0)=>({x:pos,z,speed,doors,bell,direction})
 const targets=inbound?[stations[1].x,stations[0].x,first]:[stations[0].x,stations[1].x,last]
 for(let n=0;n<targets.length;n++){
   const target=targets[n],duration=dt(Math.abs(target-x))
   if(phase<duration){
     const a=Math.min(phase,duration-phase,ramp),speed=approach*a/ramp
     const offset=speed*.5*a
     if(phase<ramp)return motion(x+direction*offset,speed)
     if(phase>duration-ramp)return motion(target-direction*offset,speed)
     return motion(x+(halfRamp+(phase-ramp)*approach)*direction,approach)
   }
   x=target;phase-=duration
   if(phase<dwell){
     const v=Math.max(0,Math.min(1,(Math.min(phase,dwell-phase)-.624)/1.331))
     return motion(x,0,v*v*(3-2*v),phase>dwell-2.839&&phase<dwell-2.369?1:0)
   }
   phase-=dwell
 }
 return motion(x,0)
}
export function trafficScene(t:number){
 return [tramAt(t+51.25,true),tramAt(t+6.5,false)]
}
