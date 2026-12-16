import {bounds, distance, type Point, type WorldMap} from './space'
import {PersonalSpace} from './world/walking'

/** A lazily sampled pedestrian graph with straight, collision-checked shortcuts.
 * Units in the building are metres. Diagonals may not cut an obstacle corner. */
class Queue {
  values:{id:number,f:number}[]=[]
  push(id:number,f:number){
    const a=this.values
    let i=a.length
    while(i){
      const p=(i-1)>>1
      if(a[p].f<=f)break
      a[i]=a[p];i=p
    }
    a[i]={id,f}
  }
  pop(){
    const a=this.values
    const id=a[0].id,last=a.pop()!
    if(a.length){
      let i=0
      while(i*2+1<a.length){
        let c=i*2+1
        if(c+1<a.length&&a[c+1].f<a[c].f)c++
        if(last.f<=a[c].f)break
        a[i]=a[c];i=c
      }
      a[i]=last
    }
    return id
  }
}
export class WalkGraph {
  readonly step=.42
  readonly pad=.315
  readonly width:number
  readonly size:number
  private cache:Uint8Array
  private x:number
  private z:number
  private people?:PersonalSpace
  private temporary?:PersonalSpace
  constructor(public world:WorldMap){
    const b=bounds[world.floor]
    this.x=b.x1;this.z=b.z1
    this.width=Math.ceil((b.x2-b.x1)/this.step)+1
    this.size=this.width*(Math.ceil((b.z2-b.z1)/this.step)+1)
    this.cache=new Uint8Array(this.size)
  }
  avoid(people:PersonalSpace){
    this.people=people
    this.cache.fill(0)
  }
  // Keep the ordinary cached graph independent of moving pedestrians.
  // On a standstill, plan around just the people blocking this crossing.
  bypass(from:Point,to:Point,walkers:Point[]){
    if(!walkers.length)return
    const detour=new WalkGraph(this.world)
    detour.people=this.people
    detour.temporary=new PersonalSpace()
    for(const p of walkers)detour.temporary.add({x:p.x,z:p.z})
    return detour.route(from,to)
  }
  private pos(i:number){
    return {x:this.x+(i%this.width)*this.step,z:this.z+Math.floor(i/this.width)*this.step}
  }
  private free(i:number){
    if(i<0||i>=this.size)return false
    if(!this.cache[i]){
      const p=this.pos(i)
      this.cache[i]=this.world.free(p,this.pad)&&(!this.people||this.people.clear(p,.654))&&
        (!this.temporary||this.temporary.clear(p,.779))?2:1
    }
    return this.cache[i]===2
  }
  line(a:Point,b:Point,r=.296){
    return this.world.clear(a,b,r,0)&&(!this.people||this.people.line(a,b,r<.28?.514:.576))&&
      (!this.temporary||this.temporary.line(a,b,r<.28?.519:.679))
  }
  private nearest(p:Point,source=false){
    const cell=Math.round((p.x-this.x)/this.step)+this.width*Math.round((p.z-this.z)/this.step)
    let found=-1,best=Infinity
    for(let j=-3;j<=3;j++){
      for(let i=-3;i<=3;i++){
        const id=cell+i+j*this.width
        if(!this.free(id))continue
        const q=this.pos(id),dist=distance(q,p)
        if(dist<best&&(source?this.line(p,q,.269):this.line(q,p,.269))){
          found=id;best=dist
        }
      }
    }
    return found
  }
  route(from:Point,to:Point):Point[]|undefined{
    const target={x:to.x,z:to.z}
    if(!this.world.free(to))return
    if(this.line(from,target))return [target]
    const src=this.nearest(from,true),dst=this.nearest(to)
    if(src<0||dst<0)return
    const w=this.width,heap=new Queue(),visited=new Uint8Array(this.size)
    const parent=new Int32Array(this.size),cost=new Float32Array(this.size).fill(Infinity)
    cost[src]=0;heap.push(src,0)
    const offsets=[-1,1,-w,w,-w-1,-w+1,w-1,w+1]
    while(heap.values.length){
      const i=heap.pop()
      if(i===dst){
        const points:Point[]=[target]
        for(let j=dst;j!==src;j=parent[j])points.push(this.pos(j))
        points.push(this.pos(src))
        points.reverse()
        const result:Point[]=[]
        let a=from
        for(let k=0;k<points.length;k++){
          if(k===points.length-1||!this.line(a,points[k+1])){
            const p=points[k]
            if(distance(a,p)>.015){result.push(p);a=p}
          }
        }
        return result
      }
      if(visited[i])continue
      visited[i]=1
      for(let k=0;k<8;k++){
        const j=i+offsets[k]
        if(visited[j]||!this.free(j))continue
        if(k>=4&&(!this.free(i+(k%2===0?-1:1))||!this.free(i+(k<6?-w:w))))continue
        const g=cost[i]+(k<4?1:Math.SQRT2)
        if(g>=cost[j])continue
        const dx=Math.abs(j%w-dst%w),dz=Math.abs(Math.floor(j/w)-Math.floor(dst/w))
        const h=Math.max(dx,dz)+.4142*Math.min(dx,dz)
        parent[j]=i;cost[j]=g;heap.push(j,g+h)
      }
    }
  }
}
