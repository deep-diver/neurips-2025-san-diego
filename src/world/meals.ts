import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,C,PI,type Builder,type Diner} from './build'
import {random} from '../space'
import {portion} from './food'
import {groundShade} from './foliage'

// Seated meshes are authored at the front of the chair. Put the centre of
// the hip over the cushion, then turn the gaze slightly towards a neighbour.
export function diner(k:Builder,x:number,y:number,z:number,facing:number,seed:number,table:Diner['table']){
 const r=random(32312+seed*53)
 const a=facing+(.126*r()-.063)
 k.b.diners.push({table,x:x+.323*Math.sin(a),z:z+.323*Math.cos(a),yaw:a,elevation:y,
   action:'seat',skin:0,size:.898+.134*r(),seed:100*r(),style:Math.floor(r()*36)})
 groundShade(k,x+.39*Math.sin(a),y+.023,z+.39*Math.cos(a),.841,.977)
}

// Geometry is shared by every place setting. Glazed, irregular lip, raised
// foot ring, small fork and a contrasting napkin, all authored in metres.
export type DishPart=(g:T.BufferGeometry,colour:number|T.Color)=>void
export function utensil(build:(add:DishPart)=>void){
 const parts:T.BufferGeometry[]=[]
 const add:DishPart=(geo,color)=>{
    const g=geo.index?geo.toNonIndexed():geo
    g.deleteAttribute('uv')
    const count=g.attributes.position.count
    const values=new Float32Array(count*3),base=C(color)
    for(let i=0;i<count;i++)base.toArray(values,i*3)
    g.setAttribute('color',new T.BufferAttribute(values,3))
    parts.push(g)
 }
 build(add)
 return mergeGeometries(parts,false)!
}

export function dish(handheld=false){
 return utensil(add=>{
    const profile=[[.001,.002],[.068,.002],[.072,.003],[.082,.004],[.098,.008],[.118,.018],[.123,.018],[.124,.02],[.123,.023],[.119,.023],[.097,.014],[.082,.01],[0,.009]]
    add(new T.LatheGeometry(profile.map(t=>new T.Vector2(...t)),handheld?48:19),0xeee6d9)
    if(handheld)return
    add(new T.BoxGeometry(.066,.003,.158).translate(-.177,.002,0),0xf0f2ea)
    add(new T.BoxGeometry(.008,.004,.139).translate(-.18,.007,.012),0x666766)
    for(let j=-1;j<=1;j++)add(new T.BoxGeometry(.002,.004,.041).translate(-.18+j*.004,.008,-.064),0x8e9293)
 })
}
export function setting(k:Builder,x:number,y:number,z:number,a:number,id:number,served=true){
 const m=new T.Matrix4().makeRotationY(a).setPosition(x,y,z)
 k.piece('setting',()=>dish(),m,0xffffff,'paint')
 if(served)portion(k,'table',Math.abs(id),m.clone().setPosition(x,y+.01,z))
 const side=(id%3!==1?.213:.198)
 const xx=x+Math.cos(a)*side-Math.sin(a)*.057
 const zz=z-Math.sin(a)*side-Math.cos(a)*.057
 if(id%4===0){
   k.pole(xx,y+.069,zz,.034,.134,0x534442,'metal',9)
   k.pole(xx,y+.139,zz,.033,.006,0xcacec6,'steel',9)
 }else{
   k.pole(xx,y+.057,zz,.031,.113,id%2?0xceb09b:0xe8e6dc,'paint',9,.045)
   k.pole(xx,y+.117,zz,.046,.007,0xf2efe4,'matte',10)
   k.pole(xx,y+.121,zz,.04,.002,id%3?0x593e24:0xb6ab8c,'steel',10)
 }
}
