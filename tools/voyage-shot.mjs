// Six shots of the same geometry, route and water used in the walking app.
export async function voyageCameras(v,c){
 const {destinations,lookAt}=await import('/src/space.ts')
 const {acrossX,acrossZ}=await import('/src/channel.ts')
 const {crossingAt}=await import('/src/crossing.ts')
 const bay={x:-9.4,z:-28},island={x:acrossX(403),z:acrossZ(-1093)}
 v.placeAt(destinations.landing)
 await v.board(true)
 const r=v.passage
 const target=(p,h,point,y,zoom)=>{
   c.position.set(p.x,h,p.z)
   const d=Math.hypot(p.x-point.x,p.z-point.z)
   c.rotation.set(Math.atan2(y-h,d),lookAt(p,point),0,'YXZ')
   c.fov=zoom
 }
 const at=(s,t,day)=>{
    v.daylight=day
    r.time=s;r.pose=crossingAt(s,t)
    return r.pose
 }
 const vista=(t,yaw,pitch,fov,x=4.19,z=1.067)=>{
    r.x=x;r.z=z;r.watch=false;r.paused=true
    v.yaw=v.destYaw=yaw;v.pitch=v.destPitch=pitch
    v.move(.016,t*1000)
    c.fov=fov
 }
 const poses=[
   (t,u)=>{
     const q=at(7.2+t,t,'cloud')
     target({x:-126.3-t*1.152,z:-169.8-t*.608},-8.134+.496*t,q,-10.148,44.36-3*u)
   },
   (t,u)=>{
     const q=at(33.682+t,t,'cloud')
     vista(t,q.yaw-1.63-u*.57,-.052-.078*u,61,4.435,1.158)
   },
   (t,u)=>{
     const q=at(47.91+t,t,'cloud')
     const a=.25*u+.75*u*u*(3-2*u)
     vista(t,q.yaw+1.653+a*.388,-.39+a*.347,60-7.43*a,-6.436,1.706)
   },
   (t,u)=>{
     const q=at(84.51+t,t,'late')
     vista(t,lookAt(q,island),-.048+.013*u,31.44+u*9.751,4.975,.682)
   },
   (t,u)=>{
     const q=at(126.482+t,t,'cloud')
     target(q,q.heave+9.485,bay,2.884,25.71+u*6.358)
   },
   (t,u)=>{
     const q=at(41.776+t,t,'sunset')
     vista(t,-.341+.246*u,-.058-.064*u,58.72-4.242*u,4.135,.375)
   }
 ]
 return {
   boundaries:[0,4.6,9.4,14.1,18.7,26,32],
   render(index,t,u,world){
     poses[index](t,u)
     c.updateProjectionMatrix();c.updateMatrixWorld();v.draw(world*1000)
   }
 }
}
