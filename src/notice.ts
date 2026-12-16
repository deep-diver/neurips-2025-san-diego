import type {Poster} from './program'
import type {Quality} from './world/lighting'
import {rowPlace} from './space'

// San Diego's main-conference bulletin boards were 96 by 48 inches.
// The printed sheets could be any size up to that limit. Individual print
// sizes aren't part of the program, so retain the image aspect ratio and
// vary the margin. Keep the white corner number readable on every sheet.
export const boardWidth=96*.0254
export const boardHeight=48*.0254
export const boardY=1.368
export const numberX=1.109
export const numberY=boardY+.519
export const numberW=.133
export const numberH=.111
export const sheetRatio=128/70
export const paperHeight=1.128
export const paperWidth=paperHeight*sheetRatio
export function printLayout(p:Pick<Poster,'id'|'kind'>){
 const a=Math.imul(p.id,1597334677)>>>0
 const s=(a%8191)/8191,y=(a%127)/127
 const feature=p.kind==='spotlight'||p.kind==='oral'
 const scale=(feature?.927:1)*(.809+.191*Math.sqrt(s))
 const w=paperWidth*scale,h=paperHeight*scale
 const offset=p.kind==='spotlight'?-.194:p.kind==='oral'?.057:0
 const x=offset+((a%619)/619-.5)*(feature?.034:.012+(1-scale)*.299)
 const angle=((a%757)/757-.5)*.018
 return {w,h,x,y:boardY+(y-.5)*(.007+(1-scale)*.24),angle}
}

// Fit the actual print to the available space. The aspect ratio on the wall
// depends on the author's file, even if its texture is rounded to whole pixels.
export function sheetFit(layout:{w:number;h:number},width:number,height:number,limit:number){
 const fit=Math.min(layout.w/width,layout.h/height)
 const scale=limit?Math.min(1,limit/Math.max(width,height)):1
 return {
   w:width*fit,h:height*fit,
   width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))
 }
}

// A small hysteresis band keeps the page resident as the visitor leans back.
// The gallery reader uses the complete file regardless of walking quality.
export function printLimit(quality:Quality,rank:number,distance:number,active:boolean){
 if(quality==='low'||rank>=(quality==='medium'?1:2))return 0
 const range=quality==='ultra'?3.84:quality==='high'?3.36:2.74
 if(distance>range+(active?.67:0))return 0
 return quality==='ultra'?3000:quality==='high'?1792:1152
}

// Each hanging sign describes the main topic in the corresponding rows.
// This is derived from that session's records, even when the same wall
// changes discipline after lunch.
export function rowTopics(papers:Poster[],count:number){
 const topics:Array<Map<string,number>>=Array.from({length:count},()=>new Map())
 for(const p of papers){
   const current=topics[rowPlace(p.number).row]
   const category=p.topic.split(' / ')[0]||'Poster Session'
   current.set(category,(current.get(category)??0)+1)
 }
 return topics.map(s=>Array.from(s).sort((x,y)=>y[1]-x[1])[0]?.[0]??'Poster Session')
}
