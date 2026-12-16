import * as T from 'three'

// The proportions do not change when an instance walks across a level
// of detail boundary. Use them for variation instead of world position.
const feminine=[1,2,5,7,8,9,19,20,21,22,23,24,27]
const years=[.67,.56,.478,.788,.888,.379,.348,.715,.497,.658,.583,.737,.969,.62,.82,.718,
 .462,.718,.574,.875,.942,.746,.988,.685,.85,1.,.609,.621]
const richness=[.438,.826,.326,.372,.589,.279,.206,.537,.724,.527,.422,.764,.855,.223,.268,
 .746,.744,.305,.975,.829,.417,.818,.927,.544,.635,.817,.556,.249]

export const characterSpec=`
 varying vec3 vStyle;
 uniform vec4 styleRange;
`
export function rangeFor(id:number){
 return new T.Vector4(years[id],richness[id],Number(feminine.includes(id)),id)
}

export const variety=`
   float stature=length(instanceMatrix[1].xyz);
   float width=length(instanceMatrix[0].xyz)/stature;
   float portrait=styleRange.w;
   float a=.5+.5*sin(127.79*stature-78.069*width+portrait*5.3);
   float b=.5+.5*sin(63.416*stature+111.398*width+.856*portrait);
   float detail=.5+.5*sin(197.3*stature+61.28*width+portrait*4.163);
   float mature=.043+styleRange.x*pow(a,.994+detail*.772);
   float tone=styleRange.y*(.028+pow(b,1.735)*.925);
   if(portrait==18.)tone=.264+tone*.846;
   if(portrait==0.||portrait==10.||portrait==26.)tone+=.108;
   float ashen=smoothstep(.421,1.,mature)*(.34+.691*detail);
   vStyle=vec3(mature,tone,ashen);
`

export const coloration=`
  vec3 greying(vec3 base,float amt,float highlight){
    float energy=dot(base,vec3(.21,.67,.12));
    vec3 pale=vec3(1.,.936,.843)*(.008+energy*.817+sqrt(energy)*(.19+.256*highlight));
    return mix(base,pale,clamp(amt,.0,1.));
  }
  // Use the same pigment response on the head, ears, neck, arms and
  // hands. Hair, mouth interior and garments have separate materials.
  vec3 pigmentShift(){
    vec3 depth=vec3(1.857,2.39,2.74);
    // The original diffuse map for the curly-haired guest is already
    // several stops darker than most of the measured skin samples.
    if(styleRange.w==18.)depth=vec3(1.491,1.863,2.21);
    return exp2(-vStyle.y*depth);
  }
  float exposedSkin(vec3 p,vec3 original,float exposed){
    vec3 rgb=sqrt(max(original,vec3(.0001)));
    float warm=smoothstep(.019,.086,rgb.r-rgb.g)
        *smoothstep(.027,.099,rgb.r-rgb.b)*smoothstep(.157,.303,rgb.r);
    float id=styleRange.w;
    // Linen, khaki and a few camel fabrics overlap skin in lightness.
    // Their red and yellow chroma differences remain distinguishable.
    if(p.y< -298.&&(id==1.||id==9.||id==14.||id==6.)){
       float red=rgb.r-rgb.g;
       float slope=red-rgb.g+rgb.b;
       float weave=smoothstep(.013,id==9.?.044:.071,slope);
       warm*=max(weave,smoothstep(.139,.19,red));
    }
    float x=abs(p.x);
    float faceOnly=(1.-smoothstep(74.,88.,x))*smoothstep(-145.,-103.,p.z)
       *smoothstep(-144.,-116.,p.y)*(1.-smoothstep(62.,92.,p.y));
    float scalp=1.-smoothstep(64.,101.,p.y);
    return max(faceOnly,warm*scalp*exposed);
  }
`

// The guest material runs in a shared program. Shader variants differ
// only between the two mesh resolutions, not between individual actors.
export function applyAppearance(s:T.WebGLProgramParametersWithUniforms,id:number,near:boolean,fit:boolean){
 s.uniforms.styleRange={value:rangeFor(id)}
 s.uniforms.stylePreview={value:new T.Vector3(.13,.032,0)}
 s.vertexShader=characterSpec+'uniform vec3 stylePreview;\n'+s.vertexShader
   .replace('#include <uv_vertex>','#include <uv_vertex>\n'+(fit?'vStyle=stylePreview;':variety))
 const detail=near?`
     if(vMapUv.x< -18.5){
        float temple=smoothstep(17.,70.,abs(vLocal.x));
        float grey=vStyle.z*(.515+.51*temple);
        if(vMapUv.x< -20.5&&vMapUv.y<.5)grey=vStyle.z*.462;
        diffuseColor.rgb=greying(diffuseColor.rgb,grey,.75);
     }
 `:''
 const sheen=near?'fiber':'vAttire.b*(1.-smoothstep(.168,.343,sqrt(base.g)))'
 const common=`
   ${detail}
   if(vMapUv.x>3.5&&abs(vAttire.a-178./255.)<.001){
      diffuseColor.rgb*=pigmentShift();
   }else if(vMapUv.x> -2.5&&vMapUv.x<1.5){
      float exposed=1.;
      if(vMapUv.x>=.0${near?'||fiber>.0':''}){
          vec3 base=vMapUv.x>=.0?texture2D(map,vMapUv).rgb:diffuseColor.rgb;
          float x=abs(vLocal.x);
          float grey=vStyle.z*(.45+.568*smoothstep(36.,76.,x))*(styleRange.w==27.?.56:1.);
          float hair=clamp(${sheen},.0,1.);
          float strand=${near?'silverFibre':'.627'};
          diffuseColor.rgb=greying(diffuseColor.rgb,grey*hair*clamp(.179+1.195*strand,.217,1.517),strand);
          exposed=(vMapUv.x>=.0?exposedSkin(vLocal,base,vAttire.a):1.)*(1.-smoothstep(.546,1.,hair)*.956);
      }
      diffuseColor.rgb*=mix(vec3(1.),pigmentShift(),exposed);
      ${near?`
      if(vLocal.y>15.&&vLocal.y<76.&&vLocal.z> -45.){
         float forehead=smoothstep(15.,25.,vLocal.y)*(1.-smoothstep(50.,69.,vLocal.y))
               *smoothstep(-45.,-17.,vLocal.z)*(1.-smoothstep(36.,59.,abs(vLocal.x)));
         forehead*=1.-fiber;
         facialSkin=max(facialSkin,forehead);
      }
      expressionFolds(diffuseColor.rgb,vLocal,lipHeight,vStyle.x,vSmile,facialSkin,skinPixel);
      softenHairline(diffuseColor.rgb,vLocal);`:''}
   }
 `
 s.fragmentShader=characterSpec+coloration+s.fragmentShader
   .replace('if(vMapUv.x> -2.5&&vMapUv.x<1.5)traceBeard',common+'\n $&')
   .replace('return color*(.531+1.016*tone.r)', 'color=greying(color,vStyle.z*.843,.348+tone.r*.751); return color*(.531+1.016*tone.r)')
}
