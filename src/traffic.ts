import type {Point} from './space'

/** Vehicles at walking-tour scale. Each driver slows toward a stop line when
 * the observer approaches the crossing. Preserve a gap when a queue forms. */
export class Road {
 readonly cars:{x:number;dir:number;speed:number;cruise:number;travel:number;braking:boolean}[]=[]
 private prev?:number
 constructor(readonly z:number,readonly length:number,readonly crossings:number[],private angle?:(x:number)=>number){}
 add(x:number,dir:number,cruise:number){
   if(this.crossings.some(v=>Math.abs(x-v)<9))x-=dir*16
   const car={x,dir,cruise,speed:cruise,travel:0,braking:false}
   this.cars.push(car)
   return car
 }
 advance(t:number,p:Point){
   const dt=Math.min(.18,Math.max(0,t-(this.prev??t)))
   this.prev=t
   for(const car of this.cars){
     const {dir,cruise}=car
     let stop=this.length
     for(const cross of this.crossings){
       if(Math.abs(p.x-cross)>6.8||Math.abs(p.z-this.z)>11.1)continue
       const d=dir*(cross-car.x)
       // A car already occupying the stripes continues to clear the crossing.
       if(d>4)stop=Math.min(stop,Math.max(0,d-5.29))
     }
     for(const other of this.cars){
       if(other===car||other.dir!==dir)continue
       const headway=((other.x-car.x)*dir+this.length)%this.length
       stop=Math.min(stop,Math.max(0,headway-6.65))
     }
     const target=Math.min(cruise,Math.sqrt(5.48*stop))
     car.braking=target+.002<car.speed||stop<.11
     car.speed=Math.max(0,Math.min(car.speed+dt*2.3,Math.max(car.speed-dt*5.28,target)))
     const step=Math.min(stop,car.speed*dt)
     car.x+=step*dir*(this.angle?Math.cos(this.angle(car.x)):1)
     car.travel+=step
     if(step>=stop)car.speed=0
     if(car.x*dir>this.length*.5)car.x-=this.length*dir
   }
 }
}
