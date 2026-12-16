import * as T from 'three'
import {partitionBlocks} from './blocks'
import {Building,V} from './build'
import type {Guests} from './people'
import {cityOffsetX,cityOffsetZ,levelHeight,grandAccess} from '../grand'
import {grandStaircase} from './grand-staircase'
import {frontage} from './facade'
import {harborDrive} from './harbor-drive'
import {trolley} from './trolley'
import {throughLobby} from './sightlines'
import {downtown} from './downtown'

const offset=V(-cityOffsetX,-levelHeight,cityOffsetZ)

/** Both render levels share a single street. Leave the street's coordinates
 * in the ground frame so traffic and passers-by continue through the join. */
export function arrival(up:Building,down:Building){
 const city=new Building('ground',down.map)
 grandAccess(up.map);grandAccess(down.map)
 grandStaircase(city)
 frontage(city)
 harborDrive(city)
 trolley(city)
 partitionBlocks(city.root,32)
 const streetside=new T.Group()
 streetside.add(...city.root.children.slice())
 city.root.add(streetside)
 up.belowMirror.push(streetside)
 downtown(city)
 down.actors.push(...city.actors)

 const facade=new T.Group()
 for(const piece of up.root.children)if(piece.name==='upper-shell')facade.add(piece.clone())
 facade.position.copy(offset).negate()
 down.root.add(facade)
 // Roof and skyline remain in the upper scene for the water reflection.
 for(const group of [...up.root.children])if(group.name==='upper-shell')up.scene.add(group)
 const local=new T.PerspectiveCamera()
 city.root.name='harbor-drive'
 let crowd:Guests|undefined
 for(const building of [up,down]){
   const upper=building===up
   building.onFrame.push((t,cam)=>{
     const parent=upper?building.scene:building.root
     if(city.root.parent!==parent){
       parent.add(city.root)
       if(upper)city.root.position.copy(offset)
       else city.root.position.set(0,0,0)
     }
     city.root.visible=upper||throughLobby(cam)
     facade.visible=!upper&&cam.position.z>17.7
     if(!city.root.visible){
       if(crowd&&crowd.group.parent!==down.root)down.root.add(crowd.group)
       return
     }
     local.copy(cam,false)
     local.position.sub(city.root.position);local.updateMatrixWorld()
     city.ultra=building.ultra;city.dusk=building.dusk;city.night=building.night
     city.sunVector.copy(building.sunVector)
     city.update(t,local)
     // The convention block occludes curbside details from the bay.
     // Keep the high-rise silhouette in the reflection pass.
     streetside.visible=!upper||cam.position.z>=-44.5
     if(!crowd)return
     if(upper&&local.position.z> -3){
       if(crowd.group.parent!==city.root)city.root.add(crowd.group)
       // Keep the same distant crowd during the change in coordinate frame.
       down.ultra=up.ultra
       crowd.update(t,local,true)
     }else if(crowd.group.parent!==down.root)down.root.add(crowd.group)
   })
 }
 return {city,share(guests:Guests){crowd=guests}}
}
