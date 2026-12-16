// Pack the two shoe contact centres in millimetres for each baked gait frame.
// These are interpolated using the pose clock, including through turns.
export function contacts({stats,stride}){
 return stats.map((row,i)=>['l','r'].flatMap(side=>{
   const [,x,,worldZ,angle,clearance]=row[side]
   const z=worldZ-i*stride/stats.length
   const fore=angle<0?Math.max(-.043,.052+angle*.393):Math.min(.149,.052+.178*angle)
   const height=clearance+Math.abs(angle)*.052
   return [x,z+fore,height].map(n=>Math.round(n*1000))
 }))
}
