import {english,speechFile} from './language'
import type {Guide,Room,Talk} from './program'

export function phraseAt(g:Guide,time:number){
 const keys=g.cues
 if(!keys?.length)return g.lines[time>=g.times[2]?2:time>=g.times[1]?1:0]
 let j=keys.length-1
 while(j>0&&keys[j][0]>time)j--
 const [,start,length]=keys[j]
 return g.lines.join(' ').slice(start,start+length)
}

export class VocalTrack {
 mouth=0
 rounded=0
 press=0
 bite=0
 tongue=0
 wide=0
 private stride=2
 room?:Room
 private rate=1
 private tracks=new Map<number,Uint8Array>()
 async load(){
   if(english){
     try{
       const detailed=await fetch('./data/articulation.en.bin')
       if(detailed.ok){this.parse(await detailed.arrayBuffer(),6);return}
     }catch{ /* The acoustic curves remain useful for older downloads. */ }
   }
   try{
     const r=await fetch(speechFile)
     if(r.ok)this.parse(await r.arrayBuffer())
   }catch{ /* Audio, captions and a general speaking pose remain available. */ }
 }
 parse(data:ArrayBuffer,stride:2|6=2){
    const reader=new DataView(data)
    const rate=reader.getUint32(0,true),n=reader.getUint32(4,true)
    const tracks=new Map<number,Uint8Array>()
    let offset=8
    for(let j=0;j<n;j++){
       const id=reader.getUint32(offset,true),size=reader.getUint32(offset+4,true)*stride
       tracks.set(id,new Uint8Array(data,offset+8,size))
       offset+=8+size
    }
    if(!rate||tracks.size!==n||offset!==data.byteLength)throw Error('Invalid voice curves')
    this.rate=rate;this.stride=stride;this.tracks=tracks
 }
 at(t:Pick<Talk,'room'|'id'>|undefined,seconds:number){
    this.room=t?.room
    this.mouth=this.rounded=this.press=this.bite=this.tongue=this.wide=0
    if(!t||!(seconds>=0))return
    const a=this.tracks.get(t.id)
    if(!a){this.mouth=-1;return}
    const step=this.stride,u=seconds*this.rate,i=Math.floor(u),k=i*step
    if(k+step*2>a.length)return
    const right=(u-i)/255,left=1/255-right
    this.mouth=a[k]*left+a[k+step]*right
    this.rounded=a[k+1]*left+a[k+step+1]*right
    if(step===6){
      this.press=a[k+2]*left+a[k+8]*right
      this.bite=a[k+3]*left+a[k+9]*right
      this.tongue=a[k+4]*left+a[k+10]*right
      this.wide=a[k+5]*left+a[k+11]*right
    }
 }
}
