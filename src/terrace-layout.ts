import {mezzanine} from './seafront'

// Unshaded rounds visible from the east stairs. Keep a continuous
// walking aisle in the centre and leave the landings by the lifts open.
export const outdoorLunch:{x:number;z:number;id:number;y:number}[]=[]
function tables(z:number,xs:number[]){
 for(const x of xs)outdoorLunch.push({x,z,y:mezzanine,id:outdoorLunch.length})
}
tables(-46.689,[-66.477,-62.295,-58.113,-53.931,-36.781])
tables(-58.682,[-41.295])
tables(-50.935,[-66.313,-62.147,-57.981,-53.815,-38.299,-34.31,-29.747,-25.531])
tables(-58.682,[-66.78,-62.528,-58.276,-54.024,-49.772,-45.52,-32.48,-28.28,-24.08])
tables(-50.947,[-10.81,-6.61,-2.41,1.79,5.99])
tables(-58.674,[5.571,9.771,25.827,30.027,34.227,38.427,42.627])
tables(-50.877,[33.106,37.306,41.506,45.706,49.906])
