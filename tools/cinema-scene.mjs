// Overrides belong to the offline renderer only. The interactive build retains
// its original budgets. Fail if a source anchor changes under a new release.
export function cinemaScene(){
 const controls={
  'main':[['v.startTour()', '/* Driven by the film clock. */']],
  'world/attire':[
    ['if(now<next)return','if(false)return'],['let d=37','let d=108'],
    ['if(d>=37)continue','if(d>=108)continue'],['.slice(0,8)','.slice(0,28)'],
    ['waiting.size<2','waiting.size<28'],['now-entry.used>16000||maps.size>10','false'],
    ['async function load(id:number){','export async function load(id:number){']
  ],
  'world/people':[
    ['projected*(halls?.648:1)','projected*(halls?1.14:1.37)'],
    ['b.ultra?4.157','b.ultra?8.89'],['b.ultra?22.181','b.ultra?31.22']
  ],
  // Lock nearest sheets at the same print resolution for the entire shot.
  'world/posters':[
    ['if(t-this.lastRefresh<.127)return','if(t>=this.lastRefresh&&t-this.lastRefresh<.12)return'],
    ['slot.target=printLimit(this.b.printQuality,rank,dist,slot.target>0)', 'slot.target=paper.cached?3000:(!paper.preview?1792:0)'],
    ['this.detail.size>=2','this.detail.size>=24']
  ],
  'world/signs':[['return b.material(\'sign\'+key,()=>picture(painter(w,h,draw),gain))',`
    const k=key.startsWith("conference")||key==="relay-graphics"?2:key==="google-spectrum"?2:1
    return b.material('sign'+key,()=>picture(painter(w*k,h*k,c=>{c.scale(k,k);draw(c,w,h)}),gain))`]],
  'world/production':[
    ['WebGLRenderTarget(560,470,','WebGLRenderTarget(2240,1880,'],
    ['if(time>=prev&&time-prev<.986/fps)return','if(time===prev)return'],
    ['painter(1536,150,()=>{})','painter(6144,600,c=>c.scale(4,4))']
  ],
  'world/theaters':[['const canvas=painter(1600,900,()=>{})','const canvas=s.room==="A"?painter(6400,3600,c=>c.scale(4,4)):painter(1600,900,()=>{})']],
  'world/expo-displays':[
    ['w=upright?576:1024,h=upright?915:539','w=upright?1152:2048,h=upright?1830:1078'],
    ['img.src=posterURL(p,true)','img.src=posterURL(p,!p.cached)']
  ],
  'world/water':[
    ['b.ultra?1808:992','b.ultra?3616:992'],['b.ultra?1144:636','b.ultra?2288:636'],
    ['b.ultra?.038:.082','b.ultra?.002:.082']
  ]
 }
 return {name:'cinema-scene',enforce:'pre',transform(src,id){
   const name=id.match(/\/src\/(.*)\.ts(?:\?|$)/)?.[1]
   const changes=controls[name]
   if(!changes)return null
   for(const [match,insert] of changes){
      if(!src.includes(match))throw Error('Scene override changed in '+name+': '+match)
      src=src.replace(match,insert)
   }
   return {code:src,map:null}
 }}
}
