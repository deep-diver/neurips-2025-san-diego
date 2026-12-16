import {tr} from '../language'
import {createElement, ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Award, Bookmark, BookOpen, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CirclePause, CirclePlay, Clock3, Copy, Crosshair, Download, ExternalLink, Expand, FileText, Footprints, Fullscreen, Globe, Headphones, History, Info, Languages, Layers, ListFilter, LocateFixed, Map, MapPin, Maximize, Menu, Mic, Minimize, Minus, MonitorPlay, MousePointer2, Move, MoveDiagonal2, Navigation, NotebookPen, PanelRight, Pause, Play, Plus, Presentation, Redo2, RotateCcw, Search, Settings2, Ship, SkipBack, SkipForward, SlidersHorizontal, Sparkles, SquareArrowOutUpRight, SquareStack, Star, Store, Ticket, UserRound, Volume1, Volume2, VolumeX, X, ZoomIn, ZoomOut} from 'lucide'
import {isTalk, type Paper, type Poster, type Talk} from '../program'
const icons={ArrowDown,ArrowDownToLine,ArrowLeft,ArrowRight,ArrowUpRight,Award,Bookmark,BookOpen,CalendarDays,Check,ChevronDown,ChevronLeft,ChevronRight,CircleHelp,CirclePause,CirclePlay,Clock3,Copy,Crosshair,Download,ExternalLink,Expand,FileText,Footprints,Fullscreen,Globe,Headphones,History,Info,Languages,Layers,ListFilter,LocateFixed,Map,MapPin,Maximize,Menu,Mic,Minimize,Minus,MonitorPlay,MousePointer2,Move,MoveDiagonal2,Navigation,NotebookPen,PanelRight,Pause,Play,Plus,Presentation,Redo2,RotateCcw,Search,Settings2,Ship,SkipBack,SkipForward,SlidersHorizontal,Sparkles,SquareArrowOutUpRight,SquareStack,Star,Store,Ticket,UserRound,Volume1,Volume2,VolumeX,X,ZoomIn,ZoomOut}
export type Icon=keyof typeof icons
export type Work=Poster|Talk
const symbols:Record<string,string>={}
export function ic(n:Icon,size=18){
 const id=n+'-'+size
 return symbols[id]??=createElement(icons[n],{width:String(size),height:String(size),'aria-hidden':'true','stroke-width':'1.8'}).outerHTML
}
export const esc=(v:unknown)=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
export const $=<E extends HTMLElement=HTMLElement>(selector:string,root:ParentNode=document)=>root.querySelector<E>(selector)!
export const $$=<E extends HTMLElement=HTMLElement>(selector:string,root:ParentNode=document)=>Array.from(root.querySelectorAll<E>(selector))
export const kbd=(s:string)=>'<kbd>'+esc(s)+'</kbd>'
export const num=(n:number)=>n.toLocaleString('en-US')
export const two=(n:number)=>String(n).padStart(2,'0')
export const duration=(sec:number)=>Math.floor(sec/60)+':'+two(Math.floor(sec%60))
export const closeButton=()=>action('close','X',tr("Close","닫기"))
export const action=(act:string,icon:Icon,label:string,cls='',size=19)=>'<button type="button" class="icon '+cls+'" data-act="'+act+'" title="'+label+'" aria-label="'+label+'">'+ic(icon,size)+'</button>'
export const link=(url:string,text:string,icon:Icon='ArrowUpRight',cls='')=>'<a class="out '+cls+'" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(text)+ic(icon,16)+'</a>'
export const hasAward=(p:Paper)=>p.award?'<span class="distinction">'+ic('Award',15)+esc(p.award)+'</span>':''
export const tag=(p:Work)=>isTalk(p)?'ORAL '+p.session+p.room:'POSTER #'+p.number
export const withIcon=(s:string,n:Icon,z=16)=>ic(n,z)+s
export function setBar(el:HTMLInputElement){
  el.style.setProperty('--value',(Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))*100+'%')
}
export const onMobile=()=>matchMedia('(max-width: 760px)').matches
export const webkitPlayer=()=> (window as unknown as {webkit?:{messageHandlers?:{recording?:{postMessage:(id:number)=>void}}}}).webkit?.messageHandlers?.recording
