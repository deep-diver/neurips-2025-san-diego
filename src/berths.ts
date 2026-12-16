import {marinaX} from './harbor-plan'
import {fromBay} from './peninsula'
import {random} from './space'

// Fingers traced from the 2024 surface model. Vessel types, occupancy
// and the mix of different lengths are set dressing for the simulation.
const rows=[
 [410.9,223.26,359.71,26,10.084],
 [458.7,223.26,359.72,24,11.551],
 [517.8,223.26,369.83,20,14.513],
 [581.6,223.26,369.86,19,14.571],
 [640.7,223.26,359.44,22,12.443],
 [695.4,223.26,359.66,23,12.15],
 [748.8,223.26,362.47,24,11.311],
 [796.6,223.26,363.51,25,10.932],
 [841.2,236.84,364.33,28,8.555],
 [894.3,311.23,354.03,9,8.411]
]
export const fingers=rows.map(([x,start,end,n,limit],id)=>{
 const near=fromBay(-start),far=fromBay(-end)
 return {x:marinaX(x),near,far,count:n,step:(near-far)/n,limit,id}
})
export function slips(){
 const r=random(456291)
 const boats=[]
 for(const f of fingers){
   const ratio=[.651,.722,.621,.715,.736,.688,.782,.631,.773,.694][f.id]
   for(let i=0;i<f.count;i++)for(const side of [-1,1]){
      if(r()<(i===0?.029:.129))continue
      const sail=r()<ratio
      const j=f.id,index=3*j+5*i+(side===1?0:1)
      const type=sail?[2,3,2,4,3,2,3,2,3][index%9]:[5,0,1,0,5,0,1][index%7]
      const width=[.244,.293,.293,.296,.484,.323][type]
      const margin=type===4?.857:.777
      const length=Math.min(f.limit*(.753+r()*.247),(f.step-margin)/width)
      const distance=length*.506+1.293+r()*.361
      const x=f.x+side*distance,z=f.near-(i+.5)*f.step+(r()-.5)*.103
      const yaw=side*(r()>.473?1:-1)>0?0:Math.PI
      const detailed=j<5&&i<12||j===0||i<3||r()<.188
      boats.push({row:j,i,side,type,x,z,length,width:width*length,yaw:yaw+(r()-.5)*.028,id:64*j+2*i+Number(side===1),detailed,sail})
   }
 }
 return boats
}

// The larger berths at Fifth Avenue face the fairway. This is a sample
// fleet, not a register of boats or their owners. Mooring points refer to
// the short floating fingers, in the same space as the moving ferry.
export const headPier=-102.089
export const sidePier=-54.74
export const longPiers=[[-146.027,23.37],[-131.419,35.31],[-116.2,32.44],[-102.758,31.81],[-89.572,22.462]]
const A=Math.PI/2
export const longBerths=[
 {x:-138.521,z:-124.619,length:38.71,width:8.704,yaw:A,pier:-131.419,name:'CALLA'},
 {x:-110.453,z:-118.945,length:23.93,width:6.048,yaw:-A,pier:-116.2,name:'MERIDIAN'},
 {x:-84.714,z:-114.802,length:19.373,width:5.122,yaw:A,pier:-89.572,name:'IVORY'},
 {x:-67.51,z:-107.359,length:20.084,width:4.837,yaw:Math.PI,pier:headPier,name:'CATALINA'},
 {x:-58.521,z:-116.854,length:12.06,width:3.664,yaw:A,pier:sidePier,name:'SLOOP'},
 {x:-69.866,z:-125.487,length:18.714,width:5.117,yaw:Math.PI,pier:-131.407,name:'WESTWARD'}
]
export type Berth=typeof longBerths[number]
