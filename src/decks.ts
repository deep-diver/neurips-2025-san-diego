import pages from '../content/deck-pages.json'

export type Deck={pages:number,url:string,conference:boolean}
export const deckFor=(id:number):Deck|undefined=>(pages as Record<number,Deck>)[id]
export const deckPage=(id:number,page:number)=>'./decks/'+id+'/'+page+'.webp'
export const slideNumber=(n:number,last:number)=>Number.isFinite(n)?Math.max(1,Math.min(last,Math.round(n))):1

// Letterbox only the in-room projector. The enlarged view uses the
// original page, including its margins and the full width of the figures.
export function slideBox(w:number,h:number,W=1600,H=900){
 const ratio=Math.min(W/w,H/h)
 return [(W-w*ratio)*.5,(H-h*ratio)*.5,w*ratio,h*ratio] as const
}
