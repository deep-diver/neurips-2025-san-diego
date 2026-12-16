import * as T from 'three'
import type {LocationID} from '../space'

// One view of each room, shared by every visible cornea and spectacle lens.
// The reflected ray rotates with the camera, head and surface normal.
const field={value:null as T.Texture|null}
const room={value:0}
const pupil={value:2.24}
let lastLight=-Infinity
let loading:Promise<void>|undefined
export function loadReflections(){
 return loading??=new T.TextureLoader().loadAsync('./people/reflections.webp').then(t=>{
   t.flipY=false
   t.wrapS=T.RepeatWrapping
   t.needsUpdate=true
   field.value=t
 })
}
export function reflectionIndex(area:LocationID,reception:boolean,night:number){
 if(area==='sails')return reception?8:0
 if(area==='posters')return 1
 if(area==='expo')return 2
 if(area==='A')return 3
 if(area.length===1)return 4
 if(area==='lobby')return 5
 if(night>.41)return 7
 if(area==='city'||area==='stairs')return 9
 return 6
}
// Tuned for the relative brightness of the ten captured environments.
// Keep these in the local millimetre frame of the eye meshes.
export function pupilInRoom(index:number,night:number){
 const sun=[1.847,2.281,2.09,2.703,2.651,1.924,1.624,2.79,2.334,1.694][index]
 const dark=[2.512,2.322,2.164,2.761,2.735,2.391,2.79,2.79,2.628,2.79][index]
 return sun+(dark-sun)*night
}
export function adaptIris(previous:number,target:number,seconds:number){
 const rate=previous>target?3.932:1.053
 return target+(previous-target)*Math.exp(-Math.max(0,seconds)*rate)
}
export function reflectVenue(area:LocationID,reception:boolean,night:number,seconds:number){
 room.value=reflectionIndex(area,reception,night)
 const target=pupilInRoom(room.value,night)
 pupil.value=seconds<lastLight?target:adaptIris(pupil.value,target,seconds-lastLight)
 lastLight=seconds
}
const optics=`
 uniform sampler2D venueLight;
 uniform float areaIndex,pupilRadius;
 vec3 lightField(vec3 eye,vec3 n,float lod){
    vec3 ray=reflect(-normalize(eye),normalize(n))*mat3(viewMatrix);
    float x=.5+.15915494*atan(ray.x,ray.z+.000001);
    float t=.5-.31830989*asin(clamp(ray.y,-1.,1.));
    float y=.1*(areaIndex+clamp(t,.046,.954));
    // Log encodes dim walls and bright pin lights in the same map.
    vec3 map=textureLod(venueLight,vec2(x,y),lod).rgb;
    return (exp2(8.*map)-1.)*.25;
 }
`
export function reflectedLight(s:T.WebGLProgramParametersWithUniforms){
 s.uniforms.venueLight=field
 s.uniforms.areaIndex=room
 s.uniforms.pupilRadius=pupil
 s.fragmentShader=optics+s.fragmentShader
}
