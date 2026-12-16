// Analytic creases in the eye frame. Their profile is a shallow trough
// and a wider raised edge. Integrate the trough over the pixel footprint
// so that tiny folds fade without dancing as the visitor steps back.
export const creases=`
 void furrow(inout vec3 surface,float dist,vec2 axis,float width,float strength,float pixel){
    float w=sqrt(width*width+.247*pixel*pixel);
    float t=dist/w;
    float trough=exp(-t*t)*width/w;
    float roll=exp(-.318*(t-1.37)*(t-1.37))*width/w;
    float shadow=trough-.296*roll;
    surface+=vec3(shadow,.614*t*trough*axis)*strength;
 }
 void expressionFolds(inout vec3 color,vec3 p,float mouthY,float mature,float joy,float skin,float pixel){
    if(pixel>3.6||skin<.005||p.y>62.||p.y<mouthY-23.||p.z< -53.)return;
    float age=smoothstep(.112,.937,mature);
    float light=skin*(1.-smoothstep(1.2,3.6,pixel))*smoothstep(-53.,-23.,p.z);
    float xx=abs(p.x),y=p.y;
    float seed=complexionTraits.x*13.41+complexionTraits.y*3.62;
    vec3 fold=vec3(.0);
    if(y>20.&&xx<51.&&age>.026){
       float h=sin(.209*p.x+seed)+.523*sin(.41*p.x+.65*seed)+.31*cos(.78*p.x);
       float v=y+.594*h+.00136*p.x*p.x+1.51*sin(.093*p.x+seed*.33);
       float k=age*(1.-smoothstep(23.,51.,xx))*(.798+.339*sin(p.x*.243+seed));
       float lift=1.773*cos(seed);
       furrow(fold,v-32.-lift,vec2(.0,1.),.656,k*(.461+.271*age),pixel);
       furrow(fold,v-40.62-.36*h,vec2(.0,1.),.79,k*.921,pixel);
       furrow(fold,v-48.54-.58*h+lift,vec2(.0,1.),.576,k*.55*age,pixel);
    }
    if(y>9.&&xx<17.&&age>.037){
       float d=xx-4.37-.148*(y-17.)-.421*sin(.37*y+seed+sign(p.x));
       float k=age*(1.-smoothstep(1.,12.,abs(y-21.)));
       furrow(fold,d,vec2(sign(p.x),-.148),1.085,k*.732,pixel);
    }
    if(y<10.&&y> -30.&&xx>9.){
       float end=xx-44.1;
       float u=xx-31.8;
       float tension=.13+.694*age+.69*joy;
       float angle=.568*sin(seed+sign(p.x)+.152*xx);
       float d=y+9.327-.01541*u*u+angle-1.675*joy;
       float k=smoothstep(13.,24.,xx)*(1.-smoothstep(40.,54.,xx));
       vec2 axis=vec2(-.03*u*sign(p.x),1.);
       furrow(fold,d,axis,.846,k*tension*.91,pixel);
       furrow(fold,d+3.36+.134*u,axis,.661,k*tension*age*.563,pixel);
       float width=smoothstep(-1.,4.,end)*(1.-smoothstep(9.,22.,end));
       float turn=y+1.37+angle;
       furrow(fold,turn+.427*end,vec2(.32*sign(p.x),1.),.724,width*tension*.91,pixel);
       furrow(fold,turn-.144*end-1.16,vec2(-.17*sign(p.x),1.),.551,width*tension*.782,pixel);
       furrow(fold,turn+.731*end+2.46,vec2(.61*sign(p.x),1.),.612,width*tension*.64,pixel);
    }
    if(y< -26.&&xx>9.&&xx<49.){
       // Fold from the nostril to a point just outside the lip corner.
       float t=(y-mouthY-3.)/28.;
       float arch=29.87+joy*3.15-(6.11+joy*2.75)*t-6.58*t*t;
       float d=xx-arch+.516*sin(.179*y+seed+.53*sign(p.x));
       float k=smoothstep(-.73,-.082,t)*(1.-smoothstep(.862,1.245,t));
       k*=.176+age*.69+joy*.657;
       vec2 axis=normalize(vec2(sign(p.x),.267+.461*t));
       furrow(fold,d,axis,1.63,k*.827,pixel);
       furrow(fold,d+.367,axis,4.21,k*.537,pixel);
       float corner=xx-25.1-joy*3.37+.71*t+5.64*t*t;
       furrow(fold,corner,vec2(sign(p.x),-.192),.978,
           (.117+.512*age+.283*joy)*(1.-smoothstep(.084,.451,abs(t+.23))),pixel);
    }
    float value=light*(.84+.23*sin(.628*p.x+seed)*cos(.531*y));
    color*=vec3(1.)-vec3(.143,.186,.195)*value*fold.x;
    microSlope+=.312*value*fold.yz;
 }
`
