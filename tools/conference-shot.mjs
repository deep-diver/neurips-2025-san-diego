// All cameras use the interactive scene and the simulated crowd. Shots are
// joined by cuts so that distant parts of the convention fit in 48 seconds.
export function conferenceCameras(v,c){
 const oral=v.program.byTalk.get(121422)
 const smooth=u=>u*u*(3-2*u)
 let current=-1
 const snap=(floor,x,y,z,yaw,pitch,fov,daylight='cloud')=>{
    v.floor=floor
    v.daylight=daylight
    if(current<0)throw Error('Missing shot')
    c.position.set(x,y,z)
    c.rotation.set(pitch,yaw,0,'YXZ')
    c.fov=fov
 }
 const floor=(x,y,z,yaw,pitch,fov)=>snap('ground',x,y,z,yaw,pitch,fov)
 const entrance=(t,u)=>{
    snap('upper',-3.94+t*.261,1.636+.011*Math.sin(t*11),19.384-t*1.182,-.081-.128*u,.146-.076*u,57.7+5*u)
 }
 const entranceB=(t,u)=>{
    floor(115.966-.266*u,1.67+.18*u,-4.554-.36*u,-.478-.369*u,-.052+.28*u,60.8)
 }
 const korea=(t,u)=>{
    floor(93.637-u*.713,1.766-.11*u,-53.91+.582*u,2.139+.411*u,.184-.13*u,57.36)
 }
 const google=(t,u)=>{
    floor(112.424-.211*u,1.764,-64.512+.331*u,2.546-.214*u,.136-.113*u,53.97)
 }
 const aisle=(t,u)=>{
    floor(-14.822+.127*u,1.659+.009*Math.sin(t*10.82),-40.854-1.119*t,.255-.2*u,.126-.158*u,61.46)
 }
 const poster=(t,u)=>{
    floor(-20.332+.921*u,1.591-.029*u,-38.138-1.083*u,-1.271-.267*u,-.098-.051*u,58.49-4*u)
 }
 const hall=(t,u)=>{
    floor(-105.953+.237*u,1.647,-28.122-t*1.141,.011,.153-.071*u,55.93)
 }
 const talk=(t,u)=>{
    floor(-101.62-.942*u,1.72,-48.497-.228*u,-.596+.147*u,.264,51-2.8*u)
 }
 const question=(t,u)=>{
    floor(-109.533+.25*u,1.738,-43.164-u*.645,.231-.007*u,.155,48.37-u*3.739)
 }
 const terrace=(t,u)=>{
    snap('upper',7.96-1.146*u,1.66,-42.638-.23*u,.316-.486*u,-.043-.146*u,44.2+9*u,'cloud')
 }
 const dusk=(t,u)=>{
    snap('upper',-62.617+.158*u,-9.508,-288.671-.913*t,.197-.34*u,-.067+.066*u,54,'sunset')
 }
 const shots=[entrance,entranceB,korea,google,aisle,poster,hall,talk,question,terrace,dusk]
 const boundaries=[0,4.4,8.2,11.6,15.3,19.2,24.4,27.9,31.2,36.7,42.3,48]
 return {boundaries,render(index,t,u,world){
    const changed=index!==current
    current=index
    shots[index](t,.54*u+.46*smooth(u))
    if(changed){
      v.level.building.crowd?.arrive(c.position)
      if(index===6||index===7){v.projectors.set(oral);v.projectors.redraw('A',-1)}
      if(index===8)v.projectors.redraw('A',0)
    }
    if(index>=7&&index<=8){
      const reel=v.projectors.shows
      if(reel.talk!==oral)reel.advance('A',0)
      reel.advance('A',Math.max(0,boundaries[index]+t-30.98-reel.elapsed))
    }
    c.updateProjectionMatrix();c.updateMatrixWorld()
    v.draw(world*1000)
 }}
}
export function turnCamera(v,c){
 const crowd=v.level.building.crowd
 const w=crowd.walkers.find(w=>w.a.x>10&&w.a.x<11&&w.a.end.z===15&&w.a.skin===1)
 w.travel=w.lane.straight-.894;w.yaw=w.lane.point(w.travel,w.here).heading
 w.phase=w.travel/w.stride;w.speed=w.pace;crowd.prev=0
 return {walker:w,boundaries:[0,4.8],render(index,t,u,world){
    c.position.set(10.853-.454*u,.959,17.634)
    c.rotation.set(-.053,.016+.059*u,0,'YXZ')
    c.fov=42
    c.updateProjectionMatrix();c.updateMatrixWorld()
    v.draw(world*1000)
 }}
}
