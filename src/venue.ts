import {tr} from './language'
import * as T from 'three'
import {PosterGuide} from './poster-guide'
import {VocalTrack} from './voice'
import {Program, type Poster, type Session, type Talk, type Room} from './program'
import {atPoster, clamp, destinations, distance, escalators, lookAt, normalize, roomAt, stairsPoint, zone, type Floor, type Point, type Position} from './space'
import {Passage,landingDeck,crossingAt,validDeck,type DeckVisit} from './crossing'
import {WalkGraph} from './path'
import {VisitorMotion} from './visitor'
import {boothMap,depthOf,widthOf} from './exhibitors'
import {Sound} from './sound'
import {type Ride,liftAt,liftDuration,liftStop} from './lift'
import {heightAt,onStairs} from './seafront'
import {changeAtLanding,onGrand,stairLink} from './grand'
import {prepareExhibitLight,exhibitLighting} from './world/expo-light'
import {reflectVenue} from './world/reflections'
import {illuminate} from './world/lanterns'
import {arrival} from './world/arrival'
import {Lens} from './render'
import {Building, V, type Marker} from './world/build'
import {lights, type Quality} from './world/lighting'
import type {Daylight} from './world/sky'
import type {Reception} from './world/evening'
import {duringSessions,eveningLayout} from './world/pavilion'
import {prepareMeals} from './world/food'
import {reception} from './world/reception'
import {receptions} from './reception'
import {buildSails} from './world/sails'
import {lounges, terrace} from './world/coast'
import {buildGround} from './world/ground'
import {prepareRanges} from './world/ranges'
import {prepareDetail} from './world/detail'
import {prepareWaves} from './world/waves'
import {prepareFleet} from './world/fleet'
import {prepareCars} from './world/vehicles'
import {prepareGarden} from './world/garden'
import {prepareLandscape} from './world/landscape'
import {pierVisitors} from './world/pier'
import {guests, preparePeople, sailVisitors} from './world/people'
import {Posters} from './world/posters'
import {ExhibitDisplays} from './world/expo-displays'
import {theaters, Projectors, watchSpot} from './world/theaters'

export type Focus={kind:'poster';p:Poster;booth?:string}|{kind:'sign';m:Marker}|{kind:'room';room:Room}
export type Trip={destination:Position;label:string;path:Point[];remaining:number;stair?:number;arrival?:()=>void}
interface Level {building:Building;light:ReturnType<typeof lights>;graph:WalkGraph}
const LEFT=1,RIGHT=2,FWD=4,BACK=8,RUN=16,TURN_L=32,TURN_R=64
const navKeys:Record<string,number>={KeyW:FWD,KeyA:LEFT,KeyS:BACK,KeyD:RIGHT,ArrowUp:FWD,ArrowDown:BACK,ArrowLeft:TURN_L,ArrowRight:TURN_R,ShiftLeft:RUN,ShiftRight:RUN}
const damp=(a:number,b:number,dt:number,k:number)=>a+(b-a)*(1-Math.exp(-dt*k))
const paint=()=>new Promise<void>(r=>requestAnimationFrame(()=>r()))
const delay=(n:number)=>new Promise<void>(r=>setTimeout(r,n))

export class Venue {
 readonly lens:Lens
 readonly c:T.PerspectiveCamera
 readonly projectors:Projectors
 readonly sound=new Sound()
 readonly voice=new VocalTrack()
 commentary?:HTMLAudioElement
 readonly levels=new Map<Floor,Level>()
 readonly raycaster=new T.Raycaster()
 readonly stick={x:0,y:0}
 readonly posters:Posters
 floor:Floor='upper'
 session:Session=1
 private changeFloorPlan?:(event?:Reception)=>WalkGraph
 reception?:Reception
 daylight:Daylight='auto'
 paused=false
 recording=false
 busy=false
 seated=false
 showing?:Talk
 get explanation(){return this.levels.get('ground')?.building.explanation}
 focus?:Focus
 trip?:Trip
 fps=0
 bob=true
 sensitivity=1
 readonly displays:ExhibitDisplays
 private frame=0
 private last=0
 private start=0
 private lastFocus=-1
 private lastMoved=0
 private lastCamera=-1
 private frameTime=0
 private input=0
 private dx=0
 private dz=0
 private pace=0
 private slow=0
 private visitor=new VisitorMotion()
 private motion=0
 private tilt=0
 private pitch=0
 private yaw=0
 private destPitch=0
 private destYaw=0
 private pressed?:{id:number;x:number;y:number;startX:number;startY:number;drag:boolean;magnify:boolean}
 private hover?:{x:number;y:number}
 private px=new T.Vector2()
 private aim=V()
 private forward=V()
 private zoom=false
 private get zoomed(){return this.zoom||!!this.pressed?.magnify}
 private wake=false
 private ready=false
 private elevator?:{ride:Ride;start:number;bell:boolean}
 onframe=(_dt:number)=>{}
 onfocus=(_f?:Focus)=>{}
 onactivate=(_f:Focus)=>{}
 onpointer=()=>{}
 onshortcut=(_e:KeyboardEvent)=>false
 ontoast=(_msg:string)=>{}
 ontravel=()=>{}
 onstep=()=>{}
 onerror=(_err:Error)=>{}
 get active(){return !this.recording&&!this.paused&&!this.busy&&!this.seated&&!document.hidden}
 get passage(){return this.level.building.passage}
 get position():Position{return this.passage?{...destinations.landing}:{floor:this.floor,x:this.c.position.x,z:this.c.position.z,yaw:this.yaw,pitch:this.pitch}}
 get room(){return roomAt(this.floor,this.c.position)}
 get place(){return this.passage?'landing':zone(this.floor,this.c.position)}
 get level(){return this.levels.get(this.floor)!}
 get locked(){return document.pointerLockElement===this.canvas}
 constructor(public canvas:HTMLCanvasElement,public program:Program,quality:Quality){
   this.lens=new Lens(canvas,quality);this.c=this.lens.camera
   this.projectors=new Projectors(program)
   void this.voice.load()
   const up=new Building('upper'),down=new Building('ground')
   this.posters=new Posters(down,program)
   this.displays=new ExhibitDisplays(down,program,()=>this.session)
   for(const b of [up,down]){
     const light=lights(b)
     this.levels.set(b.floor,{building:b,light,graph:new WalkGraph(b.map)})
   }
 }
 async prepare(progress:(msg:string,n:number)=>void){
   const people=preparePeople(),scenery=Promise.all([prepareDetail(),prepareMeals(),prepareRanges(),prepareWaves(),prepareFleet(),prepareLandscape(),prepareCars(),prepareGarden(),prepareExhibitLight()])
   const up=this.levels.get('upper')!.building
   const down=this.levels.get('ground')!.building
   progress(tr("Opening Sails Pavilion","세일스 파빌리온을 여는 중"),.3);await paint()
   await scenery
   buildSails(up);terrace(up)
   duringSessions(up,()=>{lounges(up);sailVisitors(up)})
   progress(tr("Hanging the posters","포스터 보드를 배치하는 중"),.47);await paint()
   buildGround(down);this.posters.select(this.session)
   progress(tr("Setting up the talk rooms","구두 발표를 준비하는 중"),.61);await paint()
   for(const b of [up,down]){theaters(b);this.projectors.install(b)}
   pierVisitors(up)
   const street=arrival(up,down)
   this.projectors.setSession(this.session)
   this.placeAt(destinations.sails)
   progress(tr("Welcoming attendees","참가자들이 입장하는 중"),.78)
   await people
   const evening=eveningLayout(up,()=>reception(up))
   const [upper,visitors]=await Promise.all([guests(up,evening),guests(down)])
   this.changeFloorPlan=evening.mount(this.levels.get('upper')!.graph,upper.dinner!)
   street.share(visitors)
   illuminate(up,down,street.city)
   exhibitLighting(up,down)
   for(const {building,graph} of this.levels.values())graph.avoid(building.crowd!.fixed)
   this.inputEvents()
   progress(tr("Adjusting lights and sound","조명과 음향을 조절하는 중"),.91);await paint()
   this.draw(performance.now())
 }
 startTour(){
   this.ready=true
   this.lastMoved=this.last=this.start=performance.now()
   requestAnimationFrame(this.tick)
 }
 private draw(t:number){
   const {building,light}=this.level
   const audio=this.commentary,stage=this.projectors.shows
   if(this.seated)this.voice.at(this.showing,audio&&!audio.paused&&!audio.seeking?audio.currentTime:-1)
   else this.voice.at(stage.talk,this.active?stage.elapsed:-1)
   building.voice=this.voice
   if(building.explanation)building.explanation.elapsed=audio?.currentTime||0
   light.adjust(this.c,this.lens.quality,this.daylight,this.session)
   reflectVenue(this.place,!!this.reception,building.night,t*.001)
   building.update(t*.001,this.c);this.lens.draw(building,!!building.explanation?.portrait||this.zoomed&&!this.seated&&!this.passage)
 }
 private tick=(t:number)=>{
   if(!this.ready)return
   requestAnimationFrame(this.tick)
   if(document.hidden||this.recording&&t-this.last>0&&!this.wake)return
   const asleep=(this.paused||!document.hasFocus())&&!this.seated&&!this.busy
   const interval=asleep?166:!this.busy&&!this.wake&&!this.trip&&!this.passage&&t-this.lastMoved>6200?32:0
   if(t-this.last<interval)return
   this.wake=false
   const elapsed=Math.max(0,(t-this.last)*.001)
   const dt=Math.max(.0001,Math.min(elapsed,.06))
   this.last=t
   if(this.elevator)this.updateLift(t)
   if(this.active){
     this.move(dt,t,elapsed)
     const stage=this.projectors,room=this.room
     if(this.reception&&(room||this.floor==='ground'&&this.c.position.z<17.)){
       this.setReception();this.ontravel()
     }
     stage.shows.advance(room,elapsed)
     this.sound.roomAudio(stage.shows,room&&stage.byRoom.get(room)?.screenCenter,this.c.position,this.yaw)
   }else{
     this.sound.stopRoom()
     this.sound.update(this.place,this.c.position.x,this.c.position.z,0,0,this.yaw)
   }
   this.draw(t)
   if(this.active&&t-this.lastFocus>62){
    this.lastFocus=t
    this.focus=this.getFocus()
    this.onfocus(this.focus)
    if(this.hover&&!this.pressed&&!this.locked){
      this.canvas.style.cursor=this.getFocus(this.hover.x,this.hover.y,false)?'pointer':'grab'
    }
   }
   this.onframe(dt)
   this.frame++
   if(this.paused||!document.hasFocus()){this.start=t;this.frame=0}
   if(t-this.start>1050){
    this.fps=Math.round(this.frame*1000/(t-this.start))
    this.frame=0;this.start=t
   }
 }
 quality(q:Quality){this.lens.quality=q;this.resize()}
 resize(){
  this.lens.resize()
  if(this.explanation)this.posterCamera(this.explanation.portrait)
  else if(this.seated&&this.showing)this.placeAt(watchSpot(this.showing.room,this.c.aspect),1.29)
  this.wake=true
 }
 private cleanPoint(dest:Position){
   const {map,crowd}=this.levels.get(dest.floor)!.building
   const clear=(p:Point)=>map.free(p)&&(!crowd||crowd.fixed.clear(p,.575))
   if(clear(dest))return dest
  for(let r=.15;r<3;r+=.175){
   for(let i=0;i<12;i++){
    const p={...dest,x:dest.x+r*Math.sin(i*.5236),z:dest.z+r*Math.cos(i*.5236)}
    if(clear(p))return p
   }
  }
  return
 }
 placeAt(dest:Position,height=1.656){
   const p=this.cleanPoint(dest)
   if(!p)return false
   this.stopMovement()
   this.level.building.passage=undefined
   this.floor=p.floor
   this.level.building.crowd?.arrive(p)
   this.destPitch=this.pitch=p.pitch??0
   this.destYaw=this.yaw=p.yaw
   this.c.position.set(p.x,height+heightAt(p.floor,p),p.z)
   this.c.rotation.set(this.pitch,this.yaw,0)
   this.c.fov=this.seated?56:64;this.c.updateProjectionMatrix();this.c.updateMatrixWorld()
   this.wake=true;this.lastMoved=performance.now()
   this.focus=undefined;this.lastFocus=-1
   this.onfocus()
   return true
 }
 private setReception(e?:Reception){
   if(this.reception===e||!this.changeFloorPlan)return
   this.reception=e
   this.sound.reception=!!e
   this.levels.get('upper')!.graph=this.changeFloorPlan(e)
   this.levels.get('ground')!.building.reception=e
   this.wake=true
 }
 leaveReception(){
   if(!this.reception)return
   const p=this.position
   this.setReception()
   if(!this.passage&&p.floor==='upper'){
     const q=this.cleanPoint(p)??destinations.sails
     if(q!==p)this.placeAt(q)
   }
   this.ontravel()
 }
 attend(e:Reception,instant=false,place=receptions[e].place){
    return this.travel(place,{reception:e,instant})
 }
 changeSession(s:Session){
   this.leaveReception()
   if(this.session===s)return
   this.session=s
   this.projectors.setSession(s)
   this.posters.select(s)
 }
 async travel(dest:Position,args:{session?:Session;talk?:Talk;instant?:boolean;resume?:boolean;reception?:Reception}={}){
   if(this.busy)return false
   this.busy=true
   if(!args.resume)this.cancel()
   this.stopMovement()
   const fade=!args.instant&&!matchMedia('(prefers-reduced-motion:reduce)').matches
   if(fade){document.body.classList.add('travel');await delay(155)}
   if(args.reception)this.setReception(args.reception)
   else if(args.session||args.talk)this.changeSession(args.session??args.talk!.session)
   else if(this.reception&&roomAt(dest.floor,dest))this.setReception()
   if(args.talk)this.projectors.set(args.talk)
   const ok=this.placeAt(dest)
   this.draw(performance.now())
   this.ontravel()
   if(fade){await paint();await paint();document.body.classList.remove('travel')}
   this.busy=false
   if(!ok)this.ontoast(tr("That spot is out of reach.","이 자리에는 설 수 없습니다."))
   return ok
 }
 async visit(p:Poster){return this.travel(atPoster(p.number),{session:p.session})}
 async board(instant=false,coronado=false,resume?:DeckVisit){
   if(this.busy||this.passage||this.seated||this.floor!=='upper')return
   this.busy=true;this.cancel();this.stopMovement();this.focus=undefined;this.onfocus()
   const fade=!instant&&!matchMedia('(prefers-reduced-motion:reduce)').matches
   if(fade){document.body.classList.add('travel');await delay(155)}
   const trip=this.level.building.passage=new Passage()
   if(coronado)trip.approach()
   this.yaw=this.destYaw=trip.pose.yaw-Math.PI/2-.385
   this.pitch=this.destPitch=-.108
   if(validDeck(resume)){
     const {time,rate,x,z,paused,watch,landmark}=resume
     Object.assign(trip,{time,rate,x,z,paused,watch,landmark,pose:crossingAt(time)})
     this.yaw=this.destYaw=resume.yaw
     this.pitch=this.destPitch=resume.pitch
   }
   this.c.fov=64;this.c.updateProjectionMatrix()
   this.onDeck(trip,coronado?4:.001,performance.now(),0,0,0,false)
   this.c.updateMatrixWorld()
   this.wake=true;this.lastMoved=performance.now()
   this.ontravel()
   if(fade){this.draw(performance.now());await paint();await paint();document.body.classList.remove('travel')}
   this.busy=false
 }
 async takeLift(ride:Ride){
   if(this.busy)return
   const {descending,shaft}=ride
   if(matchMedia('(prefers-reduced-motion:reduce)').matches){
     await this.travel(liftStop(shaft,!descending,true));return
   }
   this.busy=true;this.cancel();this.stopMovement();this.focus=undefined;this.onfocus()
   document.body.classList.add('travel')
   await delay(165)
   this.elevator={ride,start:performance.now(),bell:false}
   this.updateLift(this.elevator.start);this.draw(performance.now())
   await paint()
   document.body.classList.remove('travel')
   this.ontoast(tr("Riding the elevator · Esc to skip","엘리베이터 이동 중 · Esc 건너뛰기"))
 }
 private updateLift(t:number){
   const e=this.elevator!
   const {shaft,descending}=e.ride
   const time=Math.max(0,(t-e.start)*.001)
   const p=liftAt(shaft,descending,time)
   e.ride.pose(p.state)
   if(time>=liftDuration){
     this.elevator=undefined
     this.placeAt(liftStop(shaft,!descending,true))
     this.busy=false;this.ontravel()
     return
   }
   if(!e.bell&&time>=5.01){this.sound.chime(descending);e.bell=true}
   this.yaw=p.yaw;this.pitch=p.pitch
   this.c.position.set(p.x,p.y,p.z)
   this.c.rotation.set(p.pitch,p.yaw,0)
 }
 posterCamera(close:boolean){
   const guide=this.explanation
   if(!guide)return
   guide.portrait=close
   const p=guide.camera(this.c.aspect)
   this.c.position.set(p.x,p.height,p.z)
   this.c.rotation.set(p.pitch!,p.yaw,0)
   this.c.fov=p.fov
   this.c.updateProjectionMatrix();this.c.updateMatrixWorld()
   this.lens.temporal.reset()
   this.wake=true
 }
 sit(t:Talk,paper?:Poster){
   this.cancel()
   this.seated=true;this.showing=t;this.sound.quiet=true
   const ground=this.levels.get('ground')!.building
   ground.explanation=undefined
   if(paper){
      this.changeSession(paper.session)
      this.placeAt(atPoster(paper.number))
      ground.explanation=new PosterGuide(paper,t,this.program.guides[t.id])
      this.posterCamera(false)
   }else{
      this.changeSession(t.session)
      this.projectors.set(t)
      this.placeAt(watchSpot(t.room,this.c.aspect),1.29)
   }
   this.ontravel()
 }
 stand(p:Position){
   this.seated=false;this.sound.quiet=false
   if(this.explanation)this.levels.get('ground')!.building.explanation=undefined
   else if(this.showing)this.projectors.shows.hold(this.showing.room)
   this.showing=undefined;this.placeAt(p);this.ontravel()
 }
 private calculate(dest:Position,label:string,arrival?:()=>void){
   const p=this.cleanPoint(dest)
   if(!p)return
   const options:Trip[]=[]
   const cityTrip=this.place==='city'||this.place==='stairs'||zone(p.floor,p)==='city'||zone(p.floor,p)==='stairs'
   for(const stair of p.floor===this.floor?[undefined]:cityTrip?[stairLink,...escalators]:escalators){
     const points=this.level.graph.route(this.c.position,stair===undefined?p:stairsPoint(this.floor,stair))
     if(!points)continue
     let total=0,a:Point=this.c.position
     for(const b of points){total+=distance(a,b);a=b}
     if(stair!==undefined){
      a=stairsPoint(p.floor,stair)
      const path=this.levels.get(p.floor)!.graph.route(a,p)
      if(!path)continue
      for(const b of path){total+=distance(a,b);a=b}
     }
     options.push({destination:p,label,path:points,remaining:total,stair,arrival})
   }
   return options.sort((a,b)=>a.remaining-b.remaining)[0]
 }
 walkTo(dest:Position,label:string,arrival?:()=>void){
   if(this.busy||this.seated)return false
   this.stopMovement()
   if(this.passage)this.placeAt(destinations.landing)
   this.trip=this.calculate(dest,label,arrival)
   this.ontravel()
   if(!this.trip)this.ontoast(tr("Choose a spot connected to an aisle.","통로로 이어지는 지점을 골라 주세요."))
   return !!this.trip
 }
 cancel(){
   if(!this.trip)return
   this.trip=undefined;this.ontravel()
 }
 private async nextLeg(trip:Trip){
   const {destination,stair,arrival,label}=trip
   if(stair===undefined){
    this.trip=undefined
    this.destYaw=destination.yaw;this.destPitch=destination.pitch??0
    this.lastCamera=-1
    this.ontravel();arrival?.()
   }else{
    if(stair===stairLink){
      const point=stairsPoint(destination.floor,stair)
      this.floor=point.floor
      this.c.position.set(point.x,1.656+heightAt(point.floor,point),point.z)
      this.lastFocus=-1
    }else await this.travel(stairsPoint(destination.floor,stair),{resume:true})
    if(this.trip===trip)this.walkTo(destination,label,arrival)
   }
 }
 stopMovement(){
   this.visitor.reset()
   this.input=this.dx=this.dz=this.stick.x=this.stick.y=this.pace=this.tilt=this.slow=0
   this.zoom=false
   this.pressed=undefined
   this.canvas.classList.remove('drag')
 }
 inputLock(state:boolean){
   this.paused=state
   if(state){
     this.stopMovement()
     this.sound.stopRoom()
     if(this.locked)document.exitPointerLock()
   }else this.lastMoved=performance.now()
 }
 async lock(){
   if(this.locked){document.exitPointerLock();return}
   if(!this.canvas.requestPointerLock){this.ontoast(tr("Drag to look around.","화면을 드래그해 둘러보세요."));return}
   try{await this.canvas.requestPointerLock()}catch{this.ontoast(tr("Pointer lock is unavailable. Drag to look around instead.","마우스 고정이 허용되지 않았습니다. 화면을 드래그해 주세요."))}
 }
 private balance=new T.Euler(0,0,0,'YXZ')
 private onDeck(r:Passage,dt:number,t:number,elapsed:number,x:number,z:number,run:boolean){
   const prev=r.pose.yaw
   if(r.advance(Math.min(.25,elapsed),t*.001,this.bob)){
     void this.travel(destinations.landing)
     return
   }
   const q=r.pose,c=this.c
   this.yaw+=q.yaw-prev;this.destYaw+=q.yaw-prev
   const d=this.yaw-q.yaw,a=Math.cos(d),s=Math.sin(d)
   const k=(this.zoomed?.897:run?2.654:1.611)/Math.max(1,Math.hypot(x,z))
   this.dx=damp(this.dx,(x*a+z*s)*k,dt,17)
   this.dz=damp(this.dz,(z*a-x*s)*k,dt,17)
   const dist=r.walk(this.dx*dt,this.dz*dt)
   this.motion+=dist*4.07
   this.pace=damp(this.pace,this.bob?Math.min(1.28,dist/dt*.45):0,dt,10)
   this.balance.set(q.roll,q.yaw,q.pitch,'YXZ')
   // R or C selects the observation camera on the mast. It has a clear
   // view over the wheelhouse. Walking restores the previous deck view.
   const p=c.position
   if(r.watch)p.set(1.974,landingDeck+5.231,0)
   else p.set(r.x,landingDeck+1.656+Math.sin(this.motion*2)*this.pace*.012,r.z)
   p.applyEuler(this.balance)
   p.x+=q.x;p.y+=q.heave;p.z+=q.z
   const island=r.landmark==='coronado',target=island?{x:34.7,z:-681.5}:{x:-11,z:-32}
   const range=distance(p,target)
   if(r.watch){
     this.destYaw=lookAt(p,target)
     this.destPitch=Math.atan2((island?-10.62:6)-p.y,range)-(island?.017:.026)
   }
   this.yaw+=normalize(this.destYaw-this.yaw)*(1-Math.exp(-dt*(r.watch?3.28:32)))
   this.pitch=damp(this.pitch,this.destPitch,dt,r.watch?4.842:28)
   c.rotation.set(this.pitch,this.yaw,(q.pitch*a+q.roll*s)*.54)
   const watchFov=island?clamp(11.7+1227/range,15.5,42):clamp(22+8496/Math.max(105,-q.z),35,61)
   const viewWidth=clamp((island?1.04:.931)/c.aspect,1,1.77)
   const fov=r.watch?Math.min(73,watchFov*viewWidth)*(this.zoomed?.486:1):this.zoomed?31:64
   if(Math.abs(c.fov-fov)>.015){c.fov=damp(c.fov,fov,dt,17);c.updateProjectionMatrix()}
   this.sound.update('pier',p.x,p.z,dist,dist/dt,this.yaw,undefined,q.speed)
 }
 private move(dt:number,t:number,elapsed=dt){
   const key=this.input,trip=this.trip,c=this.c
   const run=!!(key&RUN),p=c.position,prev={x:p.x,z:p.z}
   let x=Number(!!(key&RIGHT))-Number(!!(key&LEFT))+this.stick.x
   let z=Number(!!(key&BACK))-Number(!!(key&FWD))+this.stick.y
   const turn=Number(!!(key&TURN_L))-Number(!!(key&TURN_R))
   if(turn){
    this.destYaw+=turn*dt*1.76
    this.lastCamera=t
   }
   if(x||z||turn||trip||this.pressed||this.zoomed)this.lastMoved=t
   const cruise=this.passage
   if(cruise){
     if(turn||x||z)cruise.watch=false
     return this.onDeck(cruise,dt,t,elapsed,x,z,run)
   }
   const v=Math.max(1,Math.hypot(x,z)),s=Math.sin(this.yaw),a=Math.cos(this.yaw)
   const grand=onGrand(this.floor,p)
   const stairs=grand||this.floor==='upper'&&onStairs(p)
   const k=(this.zoomed?1.02:run?4.45:2.17)/v*(stairs?.77:1)
   this.dx=damp(this.dx,(x*a+z*s)*k,dt,x||z?13:20)
   this.dz=damp(this.dz,(z*a-x*s)*k,dt,x||z?13:20)
   if(trip){
    const next=this.visitor.follow(p,trip.path,(run?4.6:2.873)*(stairs?.66:1),dt,this.level.building.crowd!,this.level.graph)
    if(!next){void this.nextLeg(trip);return}
    const d=distance(prev,next)
    trip.remaining=Math.max(0,trip.remaining-distance(p,prev))
    this.slow=distance(p,prev)<.0001?this.slow+dt:0
    if(this.slow>2.58){
      this.cancel();this.ontoast(tr("The path is blocked. Use the movement keys to continue.","길이 막혔습니다. 방향키로 이동할 수 있어요."))
    }
    if(!this.pressed&&t-this.lastCamera>1430&&d>.072){
      this.destYaw=lookAt(prev,next)
      const descending=stairs&&heightAt(this.floor,next)<heightAt(this.floor,p)-.001
      this.destPitch=grand?(next.z>p.z?-.331:.215):stairs?(descending?-.326:.198):-.032
    }
   }else if(Math.abs(this.dx)+Math.abs(this.dz)>.002){
    this.visitor.advance(p,this.dx*dt,this.dz*dt,dt,this.level.building.crowd!)
   }
   const travel=distance(p,prev)
   if(!trip&&grand){
     const step=changeAtLanding(this.floor,p)
     if(step){
       this.floor=step.floor;p.x=step.x;p.z=step.z
       this.lastFocus=-1;this.focus=undefined
       this.ontravel()
     }
   }
   this.yaw+=normalize(this.destYaw-this.yaw)*(1-Math.exp(-dt*(trip&&t-this.lastCamera>1430?5.1:32)))
   this.pitch=damp(this.pitch,this.destPitch,dt,trip?8:28)
   this.tilt=damp(this.tilt,-x*(this.bob?.01:0),dt,9)
   this.motion+=travel*4.07
   this.pace=damp(this.pace,this.bob?Math.min(1.5,travel/dt*.45):0,dt,10)
   p.y=1.656+heightAt(this.floor,p)+Math.sin(this.motion*2)*this.pace*(stairs?.026:.012)
   c.rotation.set(this.pitch+Math.sin(this.motion-.5)*this.pace*.0016,this.yaw,this.tilt+Math.sin(this.motion)*this.pace*.002)
   const fov=this.zoomed?34:64+(this.bob&&run&&travel?3.2:0)
   if(Math.abs(c.fov-fov)>.015){c.fov=damp(c.fov,fov,dt,17);c.updateProjectionMatrix()}
   this.sound.update(this.place,p.x,p.z,travel,travel/dt,this.yaw,this.level.building.crowd?.walkers)
 }
 private rotate(dx:number,dy:number){
   if(this.passage)this.passage.watch=false
   const speed=this.sensitivity*(this.zoomed?.00119:.00246)
   this.destYaw-=dx*speed
   this.destPitch=clamp(this.destPitch-dy*speed,-1.365,1.368)
   this.lastMoved=this.lastCamera=performance.now()
 }
 private cast(x?:number,y?:number){
   if(x===undefined||y===undefined)this.px.set(0,0)
   else this.px.set(2*x/innerWidth-1,1-2*y/innerHeight)
   this.raycaster.setFromCamera(this.px,this.c)
   return this.raycaster.ray
 }
 private volume=new T.Box3()
 private expoFocus(ray:T.Ray,around:boolean):Marker|undefined{
   const p=ray.origin,box=this.volume
   let nearest=Infinity,result:Marker|undefined
   const b=this.level.building
   for(const m of b.markers){
     if(m.type!=='expo'&&m.type!=='exhibitor')continue
     const d2=(p.x-m.x)**2+(p.z-m.z)**2
     if(d2>(m.range*(around?1:1.48))**2)continue
     const booth=m.booth&&boothMap.get(m.booth)
     const w=booth?widthOf(booth)/2:.946,h=booth?depthOf(booth)/2:.571
     const y=booth?booth.kind==='island'?6.618:booth.kind==='peninsula'?5.12:2.761:around?2.134:1.316
     box.min.set(m.x-w,.117,m.z-h)
     box.max.set(m.x+w,y,m.z+h)
     const inside=box.containsPoint(p)
     if(!inside&&!ray.intersectBox(box,this.aim))continue
     const d=inside?0:this.aim.distanceTo(p)
     if(d>=nearest)continue
     if(!inside&&!b.map.clear(p,this.aim,0,Math.max(1.58,this.aim.y)))continue
     nearest=d;result=m
   }
   return result
 }
 getFocus(x?:number,y?:number,around=true):Focus|undefined {
   if(this.passage)return
   const ray=this.cast(x,y)
   const room=this.room
   if(room){
    if(around)return {kind:'room',room}
    const stage=this.projectors.byRoom.get(room)!
    this.aim.copy(stage.screenCenter).sub(ray.origin).normalize()
    if(ray.direction.dot(this.aim)>.72||stage.projections.some(p=>ray.direction.dot(this.aim.copy(p).sub(ray.origin).normalize())>.846))return {kind:'room',room}
   }
   const pos=this.c.position
   if(this.place==='expo'){
    const hit=this.displays.hit(ray)
    if(hit?.reading)return {kind:'poster',p:hit.reading,booth:hit.booth.key}
    const m=this.expoFocus(ray,around)
    if(m)return {kind:'sign',m}
   }
   if(this.floor==='ground'&&this.place==='posters'){
    const p=this.posters.hit(ray,around?7.4:9.4)
    if(p)return {kind:'poster',p:p.paper}
   }
   let best:Marker|undefined,score=0
   for(const m of this.level.building.markers){
    if(m.type==='exhibitor'||m.type==='expo')continue
    if(m.ride&&(Math.abs(pos.y-m.y)>1.25||(pos.z-m.z)*(m.ride.descending?1:-1)<=0))continue
    const d=distance(pos,m)
    if(d>m.range*(around?1:1.84))continue
    this.aim.set(m.x,m.y,m.z).sub(pos).normalize()
    const dot=ray.direction.dot(this.aim)
    const cone=clamp((m.type==='lift'?2.55:m.type==='go'?3.08:2.27)/Math.max(.1,d),.26,1.07)
    const threshold=Math.cos(around?cone:Math.min(.69,cone*.89))
    if(dot<threshold&&!(around&&m.type==='lift'&&d<3.48))continue
    const rank=dot+1-d/m.range*.24
    if(rank>score){score=rank;best=m}
   }
   if(best)return {kind:'sign',m:best}
   if(around&&this.place==='posters'){
    // The central ray can miss the top edge of a very near poster.
    this.forward.copy(ray.direction);ray.direction.y=-.102;ray.direction.normalize()
    const p=this.posters.hit(ray,3.6)
    ray.direction.copy(this.forward)
    if(p)return {kind:'poster',p:p.paper}
   }
 }
 activate(){
   if(!this.active)return
   if(this.passage){void this.travel(destinations.landing);return}
   const f=this.getFocus()
   if(f){this.cancel();this.onactivate(f)}
   else if(this.trip)this.cancel()
   else this.ontoast(tr("Face a poster or sign, then press E.","포스터나 안내판을 바라본 뒤 E를 누르세요."))
 }
 private click(x:number,y:number){
   if(!this.active)return
   if(this.passage)return
   const f=this.getFocus(x,y,false)
   if(f){this.cancel();this.onactivate(f);return}
   const {direction,origin}=this.cast(x,y)
   if(direction.y<-.077||(this.floor==='upper'&&origin.z< -43.5&&direction.y<.42)){
     const ray=this.raycaster.ray,p=V()
     if(this.floor==='upper'&&origin.z< -30){
       let hit=false
       for(let d=.08;d<=51;d+=.09){
          ray.at(d,p)
          if(p.y>heightAt(this.floor,p))continue
          hit=true;break
       }
       if(!hit)return
     }else ray.at(-origin.y/direction.y,p)
     if(this.level.building.map.free(p,.28)&&this.level.building.map.clear(origin,p,0,1.15)){
       this.walkTo({floor:this.floor,x:p.x,z:p.z,yaw:lookAt(origin,p),pitch:-.015},tr("Selected location","선택한 위치"))
       return
     }
   }
   if(this.trip)this.cancel()
 }
 private inputEvents(){
   const canvas=this.canvas
   document.addEventListener('pointerdown',()=>{this.sound.unlock();this.wake=true},{capture:true})
   document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    this.wake=true;this.sound.unlock()
    if(e.code==='Escape'&&this.elevator){this.updateLift(Infinity);e.preventDefault();return}
    if(this.busy||this.recording)return
    if(this.onshortcut(e)){e.preventDefault();return}
    if(!this.active||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return
    const nav=navKeys[e.code]
    if(nav){
      if(nav<=BACK&&this.trip)this.cancel()
      this.input|=nav;e.preventDefault();this.onstep()
    }
    if(e.repeat)return
    if(e.code==='KeyE'){this.activate();e.preventDefault()}
    if(e.code==='KeyZ')this.zoom=true
    if(e.code==='Escape')this.cancel()
   })
   document.addEventListener('keyup',e=>{
    this.input&=~(navKeys[e.code]||0)
    if(e.code==='KeyZ')this.zoom=false
   })
   canvas.addEventListener('contextmenu',e=>e.preventDefault())
   canvas.addEventListener('pointerdown',e=>{
    if(!this.active)return
    this.onpointer()
    const magnify=e.button===2
    if(this.locked&&!magnify){if(!this.passage)this.activate();return}
    if(this.pressed||(!magnify&&e.button!==0))return
    const p=this.pressed={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,drag:false,magnify}
    if(!this.locked)canvas.setPointerCapture(e.pointerId)
    // A tap opens the target, an immediate drag pans, a stationary hold
    // zooms. The joystick and the poster reader have separate captures.
    if(e.pointerType==='touch')window.setTimeout(()=>{
      if(this.pressed===p&&!p.drag&&this.active)p.magnify=true
    },362)
   })
   canvas.addEventListener('pointermove',e=>{
    if(!this.active||this.locked)return
    if(e.pointerType!=='touch')this.hover={x:e.clientX,y:e.clientY}
    const p=this.pressed
    if(!p||p.id!==e.pointerId)return
    if(!p.drag&&Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<(e.pointerType==='touch'?8:4))return
    p.drag=true
    canvas.classList.add('drag')
    const s=e.pointerType==='touch'?1.68:1
    this.rotate((e.clientX-p.x)*s,(e.clientY-p.y)*s)
    p.x=e.clientX;p.y=e.clientY
   })
   document.addEventListener('mousemove',e=>{
     if(this.active&&this.locked)this.rotate(e.movementX,e.movementY)
   })
   canvas.addEventListener('pointerleave',()=>{this.hover=undefined})
   const end=(e:PointerEvent)=>{
     const p=this.pressed
     if(!p||e.pointerId!==p.id)return
     this.pressed=undefined;canvas.classList.remove('drag')
     if(!p.magnify&&!p.drag&&e.type==='pointerup')this.click(e.clientX,e.clientY)
   }
   canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end)
   canvas.addEventListener('lostpointercapture',end)
   document.addEventListener('pointerlockchange',()=>{
     document.body.classList.toggle('locked',this.locked);this.stopMovement()
   })
   document.addEventListener('visibilitychange',()=>{
     this.stopMovement();this.sound.pause=document.hidden
     this.lastMoved=this.last=performance.now()
   })
   window.addEventListener('blur',()=>this.stopMovement())
   window.addEventListener('resize',()=>this.resize())
 }
}
