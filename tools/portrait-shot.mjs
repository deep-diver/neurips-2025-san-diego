// Close-ups of the same people that appear on the walk. Select a
// particular group and time of day, leaving the crowd simulation and
// expressions running on the same clock as the visitor.
import records from '../content/faces.json'

export const cut=[0,3.8,7.2,10.3,13.8,16.9,20.4,23.6,26.9,30.7]
export const vocalStart=20.617
export const talkId=118938

export function portraitCameras(v,c,hz){
 const {sin,cos,atan2,hypot}=Math
 const smooth=u=>u*u*(3.-2.*u)
 const {lens}=v
 lens.focusOnZoom=true
 const run=lens.composer.render.bind(lens.composer)
 lens.composer.render=()=>run(1/hz)
 const oral=v.program.byTalk.get(talkId)
 const guests=floor=>v.levels.get(floor).building.crowd.people
 const near=(floor,x,z,id)=>{
    const found=guests(floor).find(a=>a.action==='stand'&&a.skin===id&&hypot(a.x-x,a.z-z)<.203)
    if(!found)throw Error('Missing guest '+id)
    return found
 }
 const hall=near('upper',4.615,-12.48,3)
 const neighbor=guests('upper').find(a=>a.action==='talk'&&!a.room&&hypot(a.x-3.85,a.z+11.05)<.145)
 const hallAngle=atan2(neighbor.x-hall.x,neighbor.z-hall.z)
 const poster=near('ground',-66.29,-19.37,24)
 const chat=near('ground',4.484,-40.94,18)
 const answer=near('ground',-45.825,-14.08,7)
 const smile=near('upper',-13.48,-5.9,21)
 let current=-1
 function pose(floor,x,y,z,yaw,pitch,fov=34,focus=true){
   v.floor=floor
   v.daylight='cloud'
   v.zoom=focus
   c.position.set(x,y,z)
   c.rotation.set(pitch,yaw,0,'YXZ')
   c.fov=fov
 }
 function head(a,floor,d,yaw,offset=.0,height=-.036,pitch=0,fov=34){
   const t=a.yaw+yaw
   const y=records[a.skin].pivot[1]*.001+height
   pose(floor,a.x+d*sin(t),a.size*y,a.z+d*cos(t),t+offset,pitch,fov)
 }
 function keynote(d,turn,offset,height,pitch,fov){
   const speaker=guests('upper').find(a=>a.action==='talk'&&a.room===oral.room)
   const t=speaker.yaw+turn
   const y=.76+speaker.size*[1.662,1.564,1.57,1.711][speaker.skin]+height
   pose('upper',speaker.x+d*sin(t),y,speaker.z+d*cos(t),t+offset,pitch,fov)
 }
 const shots=[
   u=>{
      const t=hallAngle+1.366-u*.361,d=2.119-.351*u
      const x=hall.x*.521+neighbor.x*.479,z=hall.z*.521+neighbor.z*.479
      pose('upper',x+d*sin(t),1.687,z+d*cos(t),t-.023,-.107,43,false)
   },
   u=>head(hall,'upper',1.025-.271*u,.631-.204*u,.059,-.068,.028),
   u=>head(poster,'ground',1.027-.279*u,.372-.331*u,.042,-.054,.014),
   u=>head(chat,'ground',.974-.182*u,-.126+.317*u,.027,-.067,.019),
   u=>head(answer,'ground',.796+.136*u,-.131-.259*u,-.032,-.034,-.017),
   u=>head(smile,'upper',.966-.184*u,.548-.424*u,-.063,-.037,-.009),
   u=>keynote(3.24-.432*u,.473-.148*u,.051,-.374,.047,36.8),
   u=>keynote(.947-.094*u,.176+.119*u,-.069,-.103,.037,32.1),
   u=>keynote(1.328+.311*u,.754+.241*u,.037,-.094,-.024,33.1)
 ]
 return {boundaries:cut,render(index,t,u,world){
    const change=index!==current
    const stage=index>=6
    const reel=v.projectors.shows
    if(stage&&(index===6&&change||reel.talk!==oral)){
       v.projectors.set(oral)
       reel.advance(oral.room,0)
    }
    if(stage)reel.advance(oral.room,Math.max(0,world-vocalStart-reel.elapsed))
    else if(change)reel.advance(undefined,0)
    shots[index](.441*u+.559*smooth(u))
    if(change){
       lens.focus.valid=false;lens.temporal.reset()
       v.level.building.crowd?.arrive(c.position)
       current=index
    }
    c.updateProjectionMatrix();c.updateMatrixWorld()
    v.draw((24.24+world)*1000)
 }}
}
