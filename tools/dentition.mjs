// Recover the individual teeth from the shared atlas, leaving the lip and
// jaw surfaces in the body mesh. Preserve the UV seams on export.
export function teeth(geometry,receive){
 const p=geometry.attributes.position,indices=geometry.index.array
 const parents=Array.from({length:p.count},(_,i)=>i)
 function root(a){
    let b=a
    while(parents[b]!==b)b=parents[b]
    while(a!==b){let n=parents[a];parents[a]=b;a=n}
    return b
 }
 const weld=new Map()
 for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*100000)).join(',')
    if(!weld.has(key))weld.set(key,i)
    parents[i]=weld.get(key)
 }
 for(let i=0;i<indices.length;i+=3){
   const a=root(indices[i]),b=root(indices[i+1]),c=root(indices[i+2])
   parents[b]=a;parents[c]=a
 }
 const groups=new Map()
 for(let i=0;i<indices.length;i+=3){
   const a=root(indices[i])
   if(!groups.has(a))groups.set(a,[])
   groups.get(a).push(...indices.subarray(i,i+3))
 }
 const pieces=Array.from(groups.values()).sort((a,b)=>b.length-a.length).slice(1)
 if(pieces.length!==32)throw Error('Missing teeth in rig')
 const height=part=>part.reduce((y,i)=>p.getY(i)+y,0)/part.length
 const front=part=>Math.max(...part.map(i=>p.getZ(i)))
 // Account for the head tilt before separating the two arches.
 pieces.sort((a,b)=>front(b)-front(a))
 pieces.length=16
 pieces.sort((a,b)=>height(b)-height(a))
 // Use the same anatomical seam across the four variants. The front
 // eight incisors and premolars in each arch are visible during speech.
 for(const [list,section] of [[pieces.slice(0,8),10],[pieces.slice(8),9]]){
   const g=geometry.clone().setIndex(list.flat())
   receive(g,section)
 }
}
