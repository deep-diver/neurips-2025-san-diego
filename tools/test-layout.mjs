// Fast check using the real localized controls and browser font metrics, without a 3D runtime.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'
const widths=[280,320,350,351,360,365,366,390,391,405,431,480,519,520,568,590,591,640,649,650,749,750,751,760,761,800,829,830,850,851,940,959,960,1040,1041,1100,1440]
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false,watch:null}})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const errors=new Map()
let tests=0
try{
 for(const board of [false,true])for(const lang of ['en','ko'])for(const hasTouch of [false,true]){
  const page=await browser.newPage({hasTouch})
  await page.route('**/test.html*',route=>route.fulfill({contentType:'text/html',body:readFileSync('index.html','utf8')
    .replace('<script type="module" src="/src/main.ts"></script>', '<script type="module">'+
      readFileSync('src/main.ts','utf8').split('\n').filter(l=>l.endsWith(".css'")).join('\n').replaceAll("from '","from '/").replaceAll("import './","import '/src/").replaceAll("import '@","import '/node_modules/@")+'</script>')}))
  await page.goto(server.resolvedUrls.local[0]+'test.html?lang='+lang)
  await page.evaluate(async ({lang,board})=>{
    document.documentElement.lang=lang
    document.getElementById('loading').remove()
    const [{shell},{Voyage},{Passage,farLanding}]=await Promise.all([
     import('/src/ui/chrome.ts'),import('/src/ui/voyage.ts'),import('/src/crossing.ts')])
    const $=s=>document.querySelector(s),box=s=>$(s).getBoundingClientRect()
    $('#app').innerHTML=shell
    const v={passage:new Passage()},hud=new Voyage(v)
    hud.show()
    await document.fonts.load('660 13.5px "Inter Variable"')
    await document.fonts.load('780 18px "Manrope Variable"')
    await document.fonts.ready
    if(!box('#voyage').width||getComputedStyle($('#voyage')).position!=='absolute')throw Error('Missing styles')
    const [{Listening},{Program},{Library},{phraseAt}]=await Promise.all([
      import('/src/ui/listen.ts'),import('/src/program.ts'),import('/src/ui/library.ts'),import('/src/voice.ts')])
    const program=await Program.load(),projector=Object.assign(document.createElement('canvas'),{width:1600,height:900})
    const mock={program,sit(t,p){this.showing=t;this.explanation=p?{paper:p}:undefined},posterCamera(close){this.explanation.portrait=close},ontoast(){},projectors:{redraw(){},canvas:()=>projector}}
    const player=new Listening($('#watch'),mock,new Library(program))
    player.audio.play=async()=>{}
    player.listen(program.byTalk.get(118938),0,board?program.byId.get(118937):undefined)
    const longest=Object.values(program.guides).flatMap(g=>g.cues.map(c=>phraseAt(g,c[0])))
      .sort((a,b)=>b.length-a.length)[0]
    document.body.classList.remove('seated')
    $('#watch').hidden=true
    window.check=()=>{
      const bad=new Set(),inside=(a,b)=>a.left>=b.left-.5&&a.right<=b.right+.5&&a.top>=b.top-.5&&a.bottom<=b.bottom+.5
      const screen={left:0,top:0,right:innerWidth,bottom:innerHeight}
      function separate(names){
        for(const [i,s] of names.entries()){
          const a=box(s)
          if(!a.width)continue
          if(!inside(a,screen))bad.add(s+' offscreen')
          for(const t of names.slice(0,i)){
            const b=box(t)
            if(b.width&&a.right>b.left&&a.left<b.right&&a.bottom>b.top&&a.top<b.bottom)bad.add(s+' overlaps '+t)
          }
        }
      }
      for(const paused of [true,false])for(const time of [0,farLanding]){
        Object.assign(v.passage,{time,paused,rate:paused?4:1})
        hud.update(v.passage)
        separate(['#voyage','#joystick','.navigator','.brand'])
        const controls=['.throttle','.rate','.aim','.island','.leave','strong','small'].map(s=>'#voyage '+s)
        separate(controls)
        for(const s of controls){
          const b=box(s),el=$(s)
          if(!inside(b,box('#voyage'))||el.scrollWidth>el.clientWidth+1||!b.width)bad.add(s+' clipped')
          if(el.tagName==='BUTTON'&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')!==el)bad.add(s+' blocked')
        }
      }
      document.body.classList.add('seated')
      $('#watch').hidden=false
      for(const large of [true,false]){
        player.handle('enlarge')
        for(const caption of [true,false]){
          if($('.underline').hidden===caption)player.handle('cc')
          $('.underline').textContent=longest
          const interact=['.depart','.stream','.enlarge','.player-actions [data-act^="paper"]',...board?['.portrait']:[],'.player-actions .icon.mark',
             '.big-play','[data-act="cc"]','[data-act="speed"]','#scrub']
          if(large&&board){
            const buttons=['[data-act=shrink-sheet]','.zoom-fit','[data-act=magnify-sheet]','.image-tools button:last-child']
            separate(buttons)
            for(const k of buttons)if(box(k).width&&!inside(box(k),box('.stage-slide')))bad.add('zoom controls clipped')
          }
          separate([...interact,'.underline','.stage-slide'])
          for(const s of interact){
            const el=$(s),b=box(s)
            if(!b.width)continue
            if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.add(s+' clipped')
            if(!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)))bad.add(s+' blocked')
          }
          if(caption&&box('.underline').bottom>box('.transport').top)bad.add('captions overlap controls '+large)
          if(large&&box('.stage-slide').height<90)bad.add('slide too short')
        }
      }
      $('#watch').hidden=true
      document.body.classList.remove('seated')
      return Array.from(bad)
    }
  },{lang,board})
  for(const width of widths)for(const height of [360,width<=750?669:900]){
    await page.setViewportSize({width,height})
    for(const error of await page.evaluate(()=>window.check())){
      const k=[board?'board':'oral',lang,hasTouch?'touch':'mouse',height,error].join(' ')
      if(!errors.has(k))errors.set(k,[])
      errors.get(k).push(width)
    }
    tests+=4
  }
  await page.close()
 }
 console.log(tests/2,'ferry,',tests/2,'oral and',tests/2,'poster guide layouts')
 for(const [issue,widths] of errors)console.error(issue,widths.join(' '))
 assert.equal(errors.size,0)
}finally{await browser.close();await server.close()}
