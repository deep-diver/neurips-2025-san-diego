// Offline direct and bounced irradiance in the exhibition hall. All points
// and lights come from the assembled scene, never from a screen capture.
// Build with c++ -std=c++20 -O3 -ffast-math -pthread tools/indirect.cpp -o tmp/bake
#include <algorithm>
#include <array>
#include <atomic>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <limits>
#include <numeric>
#include <string>
#include <thread>
#include <vector>

using namespace std;
constexpr float Pi = 3.14159265f;
constexpr float X0=79, Z0=-86.2f, W=128.8f, D=86.2f;
constexpr int X=256, Z=172, Y=20, cells=X*Z*Y;
constexpr int WX=1288,WZ=862;
const string path="tmp/indirect/";

struct V{
 float x=0,y=0,z=0;
 float& operator[](int a){ return a==0?x:a==1?y:z; }
 V operator+(V v) const{return {x+v.x,y+v.y,z+v.z};}
 V operator-(V v) const{return {x-v.x,y-v.y,z-v.z};}
 V operator*(float s) const{return {x*s,y*s,z*s};}
 V operator*(V s) const{return {x*s.x,y*s.y,z*s.z};}
 V& operator+=(V v){ return *this=*this+v; }
};
inline V maxv(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
inline V minv(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float l2(V v){return dot(v,v);}
inline V normalize(V v){return v*(1/sqrt(max(1e-20f,l2(v))));}
inline V inverse(V a){
 auto inv=[](float f){return abs(f)<1e-11f?1e11f:1/f;};
 return {inv(a.x),inv(a.y),inv(a.z)};
}
struct Tri{V p,a,b,c;float emit,r;};
struct Bounds{
 V low={1e6f,1e6f,1e6f},high={-1e6f,-1e6f,-1e6f};
 void add(V p){low=minv(low,p);high=maxv(high,p);}
 void add(const Bounds& a){low=minv(low,a.low);high=maxv(high,a.high);}
 float area() const {
   V n=maxv({},high-low);
   return n.x*n.y+n.y*n.z+n.x*n.z;
 }
 inline float enter(V o,V inv,float end)const{
    const V a=(low-o)*inv,b=(high-o)*inv,lo=minv(a,b),hi=maxv(a,b);
    float front=max(max(lo.x,lo.y),max(.001f,lo.z));
    float back=min(min(hi.x,hi.y),min(end,hi.z));
    return front>back+1e-5f?1e7f:front;
 }
};
struct Node{ Bounds box; int start=0,count=0; };
struct Entry{ Bounds box;V center;int id; };
struct Hit{int id=-1;float t;};
vector<Node> tree;
vector<Tri> faces;
vector<Entry> entries;
vector<V> lights;
vector<Tri> source;
template<class T> vector<T> load(string file){
 ifstream input(path+file,ios::binary|ios::ate);
 if(!input||input.tellg()<=0||input.tellg()%sizeof(T)!=0)throw runtime_error("Missing or partial geometry");
 vector<T> values(input.tellg()/sizeof(T));
 input.seekg(0);input.read(reinterpret_cast<char*>(values.data()),values.size()*sizeof(T));
 return values;
}
void subdivide(int index,int lo,int hi,int depth){
 Node node;
 Bounds ctr;
 for(int i=lo;i<hi;i++){node.box.add(entries[i].box);ctr.add(entries[i].center);}
 const int K=12;
 float bestCost=(hi-lo)*node.box.area();
 int axis=-1;
 float split=0;
 if(hi-lo>6&&depth<40){
   for(int a=0;a<3;a++){
      float span=ctr.high[a]-ctr.low[a];
      if(span<.0001f)continue;
      struct Bucket{Bounds box;int count=0;};
      Bucket buckets[K];
      for(int i=lo;i<hi;i++){
         int j=min(K-1,int(K*(entries[i].center[a]-ctr.low[a])/span));
         buckets[j].box.add(entries[i].box);buckets[j].count++;
      }
      Bounds right;
      int rc=0;
      float costs[K]{};
      for(int i=K-1;i>0;i--){
         right.add(buckets[i].box);rc+=buckets[i].count;
         costs[i]=rc*right.area();
      }
      Bounds left;
      int lc=0;
      for(int i=1;i<K;i++){
         left.add(buckets[i-1].box);lc+=buckets[i-1].count;
         const float cost=.931f*node.box.area()+lc*left.area()+costs[i];
         if(cost<bestCost&&lc&&lc<hi-lo){
           bestCost=cost;axis=a;split=ctr.low[a]+span*i/K;
         }
      }
   }
 }
 int mid=lo;
 if(axis>=0)mid=partition(entries.begin()+lo,entries.begin()+hi,[&](Entry& e){return e.center[axis]<split;})-entries.begin();
 if(mid>lo&&mid<hi){
    node.start=tree.size();tree.resize(tree.size()+2);
    subdivide(node.start,lo,mid,depth+1);
    subdivide(node.start+1,mid,hi,depth+1);
 }else{
    node.start=faces.size();node.count=hi-lo;
    for(int i=lo;i<hi;i++){
       auto t=source[entries[i].id];t.a=t.a-t.p;t.b=t.b-t.p;
       faces.push_back(t);
    }
 }
 tree[index]=node;
}
void build(){
 static_assert(sizeof(Tri)==56&&sizeof(V)==12);
 source=load<Tri>("mesh.bin");lights=load<V>("lamps.bin");
 if(lights.size()!=33*18)throw runtime_error("Unexpected lighting grid");
 for(int i=0;i<(int)source.size();i++){
    auto& t=source[i];
    if(l2(cross(t.a-t.p,t.b-t.p))<1e-12f)continue;
    Bounds b;b.add(t.p);b.add(t.a);b.add(t.b);
    entries.push_back({b,(t.a+t.p+t.b)*(1.f/3.f),i});
 }
 tree.reserve(entries.size());tree.resize(1);subdivide(0,0,entries.size(),0);
 cout<<faces.size()<<" faces / "<<tree.size()<<" BVH nodes"<<endl;
}
template<bool shadow> inline Hit cast(V o,V ray,float end=21.4f){
 Hit h{-1,end};
 int stack[56]={0},n=1;
 const V inv=inverse(ray);
 while(n>0){
   const Node& node=tree[stack[--n]];
   if(node.count){
     for(int j=node.start;j<node.start+node.count;j++){
       const Tri& t=faces[j];
       const V v=cross(ray,t.b),q=o-t.p;
       const float det=dot(t.a,v);
       if(abs(det)<1e-7f)continue;
       const float f=1.f/det,u=dot(q,v)*f;
       if(u<0||u>1)continue;
       const V w=cross(q,t.a);
       const float z=dot(ray,w)*f;
       if(z<0||z+u>1)continue;
       const float dist=dot(t.b,w)*f;
       if(dist>.0045f&&dist<h.t){
          h={j,dist};
          if constexpr(shadow)return h;
       }
     }
   }else{
      const float ta=tree[node.start].box.enter(o,inv,h.t);
      const float tb=tree[node.start+1].box.enter(o,inv,h.t);
      const int a=ta>tb;
      if(max(ta,tb)<h.t)stack[n++]=node.start+1-a;
      if(min(ta,tb)<h.t)stack[n++]=node.start+a;
   }
 }
 return h;
}
struct Probe {
 V a,x,y,z;
 void add(V light,V dir,float solidAngle){
   const V c=light*solidAngle;
   a+=c;x+=c*dir.x;y+=c*dir.y;z+=c*dir.z;
 }
 Probe operator*(float amount)const{return {a*amount,x*amount,y*amount,z*amount};}
 Probe operator+(const Probe& p)const{return {a+p.a,x+p.x,y+p.y,z+p.z};}
 V diffuse(V n)const{
   const V directional=x*n.x+y*n.y+z*n.z;
   return maxv(a*.072f,a+directional*1.902f);
 }
};
inline int idx(int x,int z,int y){return x+X*(z+y*Z);}
inline float height(float i){return .096f+.3f*min(i,8.f)+.724f*max(0.f,i-8);}
inline V center(int i){
  return {X0+(i%X+.5f)*(W/X),height(i/(X*Z)),Z0+(i/X%Z+.5f)*(D/Z)};
}
inline int grid(V p){
   const int x=clamp(int((p.x-X0)*X/W),0,X-1),z=clamp(int((p.z-Z0)*Z/D),0,Z-1);
   const int y=clamp(int(.5f+(p.y<2.496f?(p.y-.096f)/.3f:8+(p.y-2.496f)/.724f)),0,Y-1);
   return idx(x,z,y);
}
inline uint32_t hash32(uint32_t i){
 i=(i^(i>>16))*0x7feb352dU;i=(i^(i>>15))*0x846ca68bU;
 return i^(i>>16);
}
inline float rnd(uint32_t i){return float(hash32(i)>>8)*(1.f/16777216.f);}
Probe direct(V p){
  Probe t{};
  int i0=int((p.x-lights[0].x)/3.867f+.5f);
  int j0=int((lights[0].z-p.z)/4.768f+.5f);
  for(int k=max(0,i0-4);k<=min(32,i0+4);k++){
     for(int j=max(0,j0-3);j<=min(17,j0+3);j++){
        const int i=k*18+j;
        V v=lights[i]-p;
        float d=l2(v);
        if(d>=262||v.y<.005f)continue;
        const float len=sqrt(d),c=v.y/len;
        const float smooth=clamp((262.f-d)*.009f,0.f,1.f);
        const float energy=(23.934f+6.124f*rnd(i))*c*(.493f+.507f*c)*smooth/((d+1.916f)*(4.f*Pi));
        if(energy<.00041f)continue;
        v=v*(1/len);
        if(cast<true>(p,v,len-.091f).id>=0)continue;
        const V color=i%5==0?V{1.021,.915,.804}:V{.997,.966,.887};
        t.add(color,v,energy);
     }
  }
  return t;
}
template<class F> void runBatch(int size,const F& fn){
  atomic<int> index{0};
  vector<thread> threads;
  for(unsigned i=0;i<min(10u,max(2u,thread::hardware_concurrency()-2));i++){
     threads.emplace_back([&](){
       for(int f;(f=index.fetch_add(128))<size;){
          for(int j=f;j<min(f+128,size);j++)fn(j);
       }
     });
  }
  for(auto& th:threads)th.join();
}
vector<Probe> lighting(cells);
Probe bounce(V p,int count,uint32_t seed,bool floor=false){
  Probe t{};
  const float bias=rnd(seed),turn=2*Pi*rnd(seed*27+9);
  for(int j=0;j<count;j++){
    const float y=floor?(j+bias)/count:(j+bias)*(2.f/count)-1.f;
    const float a=turn+2.39996323f*j,r=sqrt(max(0.f,1-y*y));
    V dir{r*cos(a),y,r*sin(a)};
    const Hit h=cast<false>(p,dir);
    if(h.id<0){
      t.add({.162f,.148f,.136f},dir,1);
      continue;
    }
    const Tri& tri=faces[h.id];
    V normal=normalize(cross(tri.a,tri.b));
    if(dot(normal,dir)>0)normal=normal*(-1);
    const V contact=p+dir*h.t+normal*.246f;
    const V lit=lighting[grid(contact)].diffuse(normal);
    const V glow=tri.c*tri.emit;
    const V reflected=tri.c*(minv(lit,{1.7,1.7,1.7})*.683f+V{.109,.094,.083});
    const float visibility=1.f-.274f*clamp((1.32f-h.t)/1.28f,0.f,1.f);
    const V lux=(glow+reflected)*visibility;
    t.add(lux,dir,floor?2.f*y:1.f);
  }
  return t*(1.f/count);
}
uint8_t u8(float c){return uint8_t(max(0,min(255,int(255.f*c+.5f))));}
void pack(uint8_t* dst,V c,float alpha=1){
 dst[0]=u8(c.x);dst[1]=u8(c.y);dst[2]=u8(c.z);dst[3]=u8(alpha);
}
void save(const string& file,vector<uint8_t>& value){
 ofstream out(path+file,ios::binary);
 out.write(reinterpret_cast<char*>(value.data()),value.size());
}
int main(int argc,char**argv){
 const int rays=max(4,argc>1?atoi(argv[1]):48);
 build();
 auto start=chrono::steady_clock::now();
 auto report=[&](const string& s){
   float t=chrono::duration<float>(chrono::steady_clock::now()-start).count();
   cout<<s<<" after "<<t<<"s"<<endl;
 };
 runBatch(cells,[&](int i){lighting[i]=direct(center(i));});
 report("Direct lighting");
 for(int pass=0;pass<2;pass++){
   auto next=lighting;
   runBatch(cells,[&](int i){
      const V p=center(i);
      const Probe diffuse=bounce(p,pass?rays:max(4,rays/2),i+pass*317887);
      const Probe sun=pass?direct(p):lighting[i];
      next[i]=sun+diffuse;
   });
   lighting.swap(next);
   report("Diffuse pass "+to_string(pass+1));
 }
 vector<uint8_t> bytes(cells*16);
 runBatch(cells,[&](int i){
    const auto& l=lighting[i];
    const V hf{.5f,.5f,.5f};
    auto dst=bytes.data()+4*i;
    pack(dst,l.a*.736f);
    pack(dst+4*cells,hf+l.x*.728f);
    pack(dst+8*cells,hf+l.y*.728f);
    pack(dst+12*cells,hf+l.z*.728f);
 });
 save("probes.raw",bytes);
 vector<uint8_t> mat(WX*WZ*4);
 runBatch(WX*WZ,[&](int i){
    const V p{X0+(i%WX+.5f)*.1f,.037f,Z0+(i/WX+.5f)*.1f};
    const auto directFlux=direct(p).diffuse({0,1,0});
    const auto bounceFlux=bounce(p,max(9,rays/3),i+1471874,true).a;
    pack(mat.data()+4*i,(directFlux+bounceFlux)*.674f);
 });
 save("ground.raw",mat);
 report("Floor irradiance");
}
