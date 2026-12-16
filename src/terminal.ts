import {marinaX} from './harbor-plan'
import {fromBay} from './peninsula'
import {seaLevel} from './seafront'

// Stations in the USGS 2024 40 cm surface grid. This is a reference
// arrangement for the *movable* equipment. The vessel and lift schedules
// during the conference itself are unknown.
export const craneStations=[
  {x:-585.1,z:-381.7,headX:-560.6,headZ:-381.1,crest:83.65},
  {x:-486.6,z:-392.9,headX:-462.4,headZ:-392.1,crest:83.44},
  {x:-634.1,z:-327.2,headX:-660.3,headZ:-328.2,crest:66.87}
]
export const sheds=[
  [-946,-337,-651,-216,12.76],
  [-581,-343,-360,-219,12.69]
]
export const waterfront=[
 [-1890,16],[-1890,-247],[-1248,-250],[-1142,-270],[-1082,-249],
 [-937,-497],[-157,-506],[-333,-211],[-7,-211],[-7,19]
] as [number,number][]
export const apron=(x:number)=>-497-9*(x+937)/780
export const sideApron=(z:number)=>-157-(z+506)*176/295
export const station=(x:number,z:number,h=3.47)=>({
 x:marinaX(x),y:seaLevel+.657*(h-1.27),z:fromBay(z)
})
export const freighter={bow:-596,stern:-455,beam:16.89}
export const mooring=(x:number)=>apron(x)-10.73
