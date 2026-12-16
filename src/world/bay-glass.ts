import * as T from 'three'
import {type Building} from './build'
import {daylightUniforms} from './sky'

// On the water the horizon moves relative to the glazing as both vessels
// roll. Work with the actual world-space normal of each pane, including
// its instanced and parent transforms. The frame stays in the same batch.
export function bayGlass(b:Building){
 return b.material('harbour-window',()=>{
   const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.248,roughness:.162,envMapIntensity:.231})
   m.onBeforeCompile=s=>{
     const sky=daylightUniforms(b)
     Object.assign(s.uniforms,{marineSky:sky.skyMap,twilight:sky.late,bayNight:sky.night,heading:sky.turn,pitchScale:sky.stretch,solar:sky.sun})
     s.fragmentShader=`
       uniform sampler2D marineSky;
       uniform float twilight,bayNight,heading,pitchScale;
       uniform vec3 solar;
       `+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float angle=atan(ray.x,-ray.z);
        float h=asin(clamp(ray.y,-1.,1.));
        vec2 domeCoord=vec2(angle*.15915494+heading,max(.002,.63661977*(h+(pitchScale-1.)*h*(1.-smoothstep(.63,1.54,h)))));
        vec3 hdr=(exp2(textureLod(marineSky,domeCoord,2.513).rgb*7.96875)-1.)/24.;
        vec3 skyColor=mix(hdr*vec3(.63,.91,1.17),hdr*vec3(.86,.524,.363),twilight);
        vec3 baseWater=mix(vec3(.041,.147,.228),vec3(.17,.109,.108),twilight);
        float edge=1.-abs(dot(normalize(vViewPosition),normal));
        // A broken dark coastal silhouette sits just above the horizon.
        float line=.008+.009*sin(angle*68.)+.011*cos(angle*21.)+.006*sin(angle*133.);
        float coast=smoothstep(-.019,.008,h)*(1.-smoothstep(line-.006,line+.008,h));
        vec3 reflected=mix(baseWater,skyColor,smoothstep(-.15,.057,h));
        float light=max(0.,dot(solar,ray));
        reflected+=mix(vec3(.89,.868,.71),vec3(1.,.57,.293),twilight)*(.581*pow(light,43.)+4.612*pow(light,1203.));
        reflected*=(1.-.811*coast)*(1.-.894*bayNight);
        float pane=.87+.13*cos(vPaneUV.y*5.638);
        float blind=step(.176,diffuseColor.g);
        vec3 interior=vec3(.085,.078,.063)*blind+.043*diffuseColor.rgb;
        interior+=vec3(.331,.159,.058)*twilight*twilight*blind;
        float lamps=smoothstep(.123,.152,diffuseColor.g);
        float lightStrip=1.-smoothstep(.03,.197,abs(vPaneUV.y-.812));
        interior+=vec3(.443,.269,.109)*bayNight*lamps*(.732+.539*lightStrip);
        outgoingLight=outgoingLight*.532+interior+.023*vec3(.14,.23,.36);
        outgoingLight+=reflected*(.135+.675*pow(edge,3.31))*vec3(.681,.928,1.061)*pane;
        #include <opaque_fragment>
       `)
     s.vertexShader='varying vec2 vPaneUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vPaneUV=uv;')
     s.fragmentShader='varying vec2 vPaneUV;\n'+s.fragmentShader
   }
   return m
 })
}
