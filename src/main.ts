import {language,tr} from './language'
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/manrope/index.css'
import './styles/tour.css'
import './styles/windows.css'
import './styles/reader.css'
import './styles/adaptive.css'
import './styles/expo.css'
import './styles/voyage.css'
import {Program} from './program'
import {Venue} from './venue'
import {Interface} from './ui/interface'
import {read} from './ui/library'
import { $,link } from './ui/dom'
import type {Quality} from './world/lighting'

document.documentElement.lang=language
$('#world').setAttribute('aria-label',tr("NeurIPS 2025 San Diego 3D venue","NeurIPS 2025 샌디에이고 3D 학회장"))
const loading=$('#loading')
const progress=(msg:string,n:number)=>{
 $('p',loading).textContent=msg
 $<HTMLProgressElement>('progress',loading).value=n
}
async function boot(){
 progress(tr("Loading the San Diego program","샌디에이고 프로그램을 불러오는 중"),.09)
 const [program]=await Promise.all([
  Program.load(),document.fonts.load('700 21px "Manrope Variable"'),document.fonts.load('500 21px "Inter Variable"')
 ])
 const q=read<Quality>('quality',matchMedia('(pointer: coarse)').matches?'medium':'high')
 const canvas=$<HTMLCanvasElement>('#world')
 const v=new Venue(canvas,program,['low','medium','high','ultra'].includes(q)?q:'high')
 await v.prepare(progress)
 const ui=new Interface(v)
 if(import.meta.env.DEV&&location.search.includes('inspect')){
   Object.assign(window,{v,ui,program,c:v.c,lens:v.lens,pr:v.projectors,posters:v.posters})
 }
 v.startTour()
 progress(tr("Entering the venue","입장하는 중"),1)
 document.body.dataset.ready='true'
 canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault()
   document.body.appendChild(loading)
   loading.classList.remove('done')
   progress(tr("Reconnecting to the graphics device","그래픽 장치를 다시 연결하는 중"),.4)
 })
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 requestAnimationFrame(()=>{loading.classList.add('done');setTimeout(()=>{if(loading.classList.contains('done'))loading.remove()},625)})
}
boot().catch(e=>{
 console.error('Conference startup',e)
 const p=$('p',loading)
 p.textContent=String(e).includes('WebGL')?tr("This browser could not start the 3D view. Try a browser with WebGL 2 enabled.","이 기기에서 3D 화면을 열지 못했습니다. WebGL 2를 지원하는 브라우저에서 다시 시도해 주세요."):tr("The conference files could not load. Reopen the app or check the local server.","학회 자료를 열지 못했습니다. 앱을 다시 실행하거나 로컬 서버 상태를 확인해 주세요.")
 const btn=document.createElement('button')
 btn.type='button';btn.textContent=tr("Try again","다시 열기");btn.onclick=()=>location.reload();btn.className='secondary'
 p.after(btn)
 $('section',loading).insertAdjacentHTML('beforeend',link('https://neurips.cc/virtual/2025/loc/san-diego/papers.html',tr("Official program","공식 프로그램")))
})
