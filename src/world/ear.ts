import * as T from 'three'

// Calibrated against left and right side views of each short haircut.
// Values in millimetres are relative to that head's local eye frame.
// Ears concealed by longer hair keep the original material.
const region:Record<number,number[]>={
  0:[-107,-14,53,57,.249,1],
  3:[-95,-10,46,57,.21,0],
  4:[-102,-16,36,51,-.017,1],
  6:[-91,-13,39,53,.012,3],
  10:[-94,-16,42,54,.13,1],
  11:[-97,-11,42,53,.127,0],
  12:[-104,-18,44,63,.12,2],
  13:[-110,-10,33,54,.141,2],
  14:[-104,-12,46,57,.145,0],
  15:[-99,-17,32,49,.157,0],
  16:[-103,-19,33,56,.164,1],
  17:[-96,-16,35,51,.167,2],
  25:[-97,-19,37,57,.129,1],
  26:[-94,-23,38,53,.013,1]
}
export function earUniforms(id:number){
 const [z,y,width,height,tilt,layer]=region[id]??[0,0,0,0,0,0]
 return {pinna:{value:new T.Vector4(z,y,width,height)},earTilt:{value:new T.Vector2(tilt,layer)}}
}
export const earSurface=`
 uniform vec4 pinna;
 uniform vec2 earTilt;
 vec2 reliefSlope=vec2(.0);
 float earCover=.0;
 void earMaterial(inout vec3 albedo,vec3 p){
    if(pinna.z<1.||abs(p.x)<48.||abs(p.x)>116.)return;
    vec2 q=p.zy-pinna.xy;
    q.x+=earTilt.x*q.y;
    vec2 st=q/pinna.zw;
    if(max(abs(st.x),abs(st.y))>.628)return;
    vec2 chart=vec2(.48,.531)+st*vec2(.587,-.732);
    vec2 pos=(vec2(4.+earTilt.y,3.)+chart)/vec2(8.,4.);
    vec3 sampleEar=texture2D(temples,pos).rgb;
    float outside=smoothstep(.044,.612,vCavity);
    float ellipse=length(st*vec2(1.,.965));
    float area=1.-smoothstep(.336,.567,ellipse);
    float skin=smoothstep(.062,.209,albedo.r)*(1.-smoothstep(.02,.118,albedo.g-albedo.r));
    if(haircut.w==15.)skin*=1.-smoothstep(-2.,12.,p.y);
    float blend=area*skin*outside;
    if(blend<.002)return;
    float ao=1.-sampleEar.b;
    vec3 tone=mix(albedo,flesh,.672)*vec3(1.007,.861,.821);
    tone*=1.-vec3(.657,.821,.767)*ao;
    albedo=mix(albedo,tone,blend);
    reliefSlope=(sampleEar.rg*2.-1.);
    earCover=blend;
 }
`
export const earNormal=`
    if(earCover>.002){
       // Recover the orientation of the head from two corresponding
       // frames. Changes in triangle slope then cancel between them.
       vec3 x=normalize(dFdx(vLocal)),n=normalize(cross(x,dFdy(vLocal)));
       vec3 r=normalize(-dFdx(vViewPosition)),s=normalize(cross(r,-dFdy(vViewPosition)));
       vec3 direction=vec3(sign(vLocal.x)*sqrt(max(.04,1.-dot(reliefSlope,reliefSlope))),reliefSlope.yx);
       vec3 local=direction*mat3(x,cross(n,x),n);
       vec3 target=mat3(r,cross(s,r),s)*local;
       normal=normalize(mix(normal,target,.838*earCover));
    }
`
