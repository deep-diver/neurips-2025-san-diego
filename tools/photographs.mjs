// Render the actual Three.js scene at a fixed time without the HUD.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdir,writeFile} from 'node:fs/promises'
import sharp from 'sharp'
const shots=[
 ['fifth','fifth','cloud',[-73.12,-96.65,.848,.027]],
 ['pier-walk','fifth','clear',[-99.65,-95.305,-1.283,-.038]],
 ['sundeck','fifth','late',[-126.319,-96.365,.269,.047]],
 ['landing','landing','cloud'],
 ['gangway','landing','clear',[-51.682,-131.358,1.552,-.072]],
 ['embark','dock','cloud',[-64.018,-131.06,1.198,-.019]],
 ['boarding','dock','sunset'],
 ['causeway','promenade','clear',[-12.583,-103.7,.509,.021]],
 ['marina','terrace','cloud'],['sunset','terrace','sunset'],
 ['coronado','terrace','clear',[-20.1,-47.1,1.106,-.11]],['mezzanine','mezzanine','late'],
 ['exhibition','expo'],['google','expo','cloud',[110.98,-64.09,2.412,.189]],
 ['poster-hall','posters'],['pavilion','sails'],['oral','B'],
 ['promenade','promenade'],['park','park'],['pier','pier','sunset',[-63.06,-286.62,.184,-.019]],
 ['channel','pier','sunset',[-60.67,-311.484,.304,-.019]],['ferry','pier','cloud',[-64.06,-311.55,-.201,.027]],
 ['shell','shell','cloud',[-16.38,-257,-1.576,.061]],
 ['city','city'],['stairs','stairs'],['lobby','lobby'],
 ['gardens','shell','cloud',[-113.749,-234.271,-2.19,.071]],
 ['jacobs','shell','late',[-32.45,-200.963,-.263,.112]],
 ['marquis','promenade','cloud',[-12.1,-121.89,-1.742,.099]],
 ['docks','park','cloud',[-122,-179,-2.936,.118]],
 ['hilton','park','clear',[-123.38,-215.4,2.512,.101]],
 ['spires','pier','late',[-83,-309,-2.542,.042]],
 ['overlook','terrace','late',[40,-43,-1.407,.136]],
 ['bridge','pier','cloud',[-104.23,-311.05,1.128,.006]],
 ['lecture','A','cloud',[-106,-3,.042,.106]],
 ['plenary','A','cloud',[-105.69,-31.885,.018,.128]],
 ['ballroom','C','cloud',[-48,-15,Math.PI/2,.125]],
 ['relay','A','cloud',[-101.72,-48.496,-.498,.291]],
 ['poster-prize','posters','cloud',[-19.19,-39.1,-Math.PI/2,-.128]],
 ['aisle','posters','cloud',[-14.752,-42.446,.156,.051]],
 ['discussion','posters','cloud',[-15.178,-48.254,2.21,.039]],
 ['spotlight','posters','cloud',[-15.41,-46.93,Math.PI/2,-.128]],
 ['ferry-landing','crossing','cloud',[97,.186,-.071,4.594,-1.881,36]],
 ['landing-sunset','crossing','sunset',[100,.831,-.084,4.712,-1.69,34]],
 ['strand','crossing','cloud',[87.6,-.612,-.081,3.936,-1.84,20]],
 ['wharf','crossing','cloud',[97,.812,-.027,2.118,-1.771,21]],
 ['skyline','crossing','cloud',[100,'bay',0,4.19,1.067,30.36]],
 ['approach','crossing','late',[91,'coronado',0,4.59,-1.87,27.92]],
 ['voyage','crossing','cloud',[35.263,-1.834,-.116,4.435,1.158,57.25]],
 ['afterglow','terrace','dusk',[7.96,-43.071,-.324,-.105]],
 ['twilight','promenade','dusk',[-12.1,-121.89,-1.742,.1]],
 ['pier-lights','pier','night',[-64.184,-310.21,2.676,.106]],
 ['night-city','city','night',[-2.808,70.79,-.624,.211]],
 ['blue-hour','crossing','dusk',[102,'bay',0,4.19,1.067,38.64]],
 ['waterlights','crossing','night',[128,'bay',0,4.19,1.067,28]],
 ['night-deck','crossing','night',[145,0,-.011,5.073,1.03,59]],
 ['nightfall','crossing','night',[104,'bay',0,4.61,1.816,61]],
 ['night-pier','pier','night',[-83,-309,-2.542,.038]],
 ['night-cafe','shell','night',[-31.994,-201.41,-.338,.056]],
 ['welcome','welcome','night',[-1.2,18.381,-.258,.076]],
 ['conversation','welcome','night',[-2.31,-8.29,2.433,-.152]],
 ['buffet','buffet','night',[-9.58,-36.057,1.868,-.151]],
 ['farewell','farewell','night',[-1.21,-17.06,-2.918,.114]],
 ['terrace-table','terrace','cloud',[-13.147,-57.282,4.893,-.192]],
 ['arrival-hall','sails','cloud',[.1,27.441,-.137,.116]],
 ['through-door','sails','cloud',[.1,-22.169,.087,-.064]],
 ['north-wall','sails','late',[.1,-26.1,2.874,.014]],
 ['microsoft','expo','cloud',[87.1,-5.22,-0.213,0.247]],
 ['naver','expo','cloud',[93.269,-53.82,2.37,0.112]],
 ['nvidia','expo','cloud',[143.18,-60.17,-0.43,0.109]],
 ['bloomberg','expo','cloud',[163.843,-61.116,0.051,0.065]],
 ['research','expo','cloud',[121.93,-29.53,-0.761,0.282]],
 ['sound','expo','cloud',[124.563,-46.62,-0.373,0.1]],
 ['trading','expo','cloud',[122.465,-15.853,-0.89,0.099]],
 ['drinks','expo','cloud',[115.68,-29.26,0.218,0.124]],
 ['google-research','expo','cloud',[111.59,-64.09,2.465,0.084]],
 ['science','expo','cloud',[132.615,-68.612,0.856,0.248]],
 ['publishing','expo','cloud',[82.675,-21.556,0.336,-0.045]],
 ['grids','expo','cloud',[102.686,-52.419,-0.243,0.174]],
 ['writer','expo','cloud',[90.39,-15.41,0.17,0.074]],
 ['amazon','expo','cloud',[110.11,-36.9,0.23,0.174]],
 ['meta','expo','cloud',[138.162,-36.829,-0.041,0.057]],
 ['apple','expo','cloud',[148.98,-6.69,0.428,0.134]],
 ['harbor-lunch','bridge','cloud',[-48.677,-47.147,1.241,-.1,38.16]],
 ['east-stairs','bridge','clear',[-48.677,-47.407,1.228,-.108]],
 ['lunch','bridge','late',[-61.22,-53.552,2.97,-.126]],
 ['bayfront','bayfront','cloud',[-174.435,-90.367,1.494,.183,51]],
 ['mole','bayfront','cloud',[-258.67,-97.285,1.096,.052,34.77]],
 ['hilton-garden','bayfront','cloud',[-223.628,-85.13,1.814,.297]],
 ['harbor-green','bayfront','late',[-221.263,-93.665,-1.602,.111,47]],
 ['east-park','bayfront','dusk',[-201.653,-93.388,-1.341,.053,45]],
 ['bay-walk','bayfront','night',[-208.533,-89.617,1.46,.12,49]],
 ['shores','terrace','cloud',[7.96,-43.071,.338,-.009,12.4]],
 ['hotel-del','terrace','late',[7.96,-43.071,.281,-.0034,9.8]],
 ['bay-line','terrace','sunset',[7.96,-43.071,.312,-.013,15.81]]
]
const dest=process.env.GALLERY||'gallery'
await mkdir(dest,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5201,strictPort:false,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const app=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--enable-webgl','--use-angle='+(process.platform==='darwin'?'metal':'default'),'--force-device-scale-factor=1','--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1696,height:954}})
 await page.route(/^https?:/,r=>r.request().url().startsWith(app)?r.continue():r.abort())
 const errors=[]
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text().slice(-320))})
 page.on('pageerror',e=>errors.push(String(e).slice(-300)))
 await page.goto(app+'?inspect')
 await page.waitForSelector('body[data-ready=true]',{timeout:45000})
 await page.evaluate(()=>{v.ready=false;v.quality('ultra');v.draw(0)})
 await page.waitForTimeout(1200)
 for(const [index,item] of shots.entries()){
   const [file,slug,daylight='cloud',at]=item
   if(process.argv.length>2&&!process.argv.includes(file))continue
   const time=12700+index*1250
   await page.evaluate(async({slug,daylight,at,time})=>{
     const {destinations}=await import('/src/space.ts')
     v.daylight=daylight
     if(slug==='welcome'||slug==='farewell'||slug==='buffet')await v.attend(slug==='farewell'?'farewell':'welcome',true)
     else v.leaveReception()
     const target=destinations[slug]??destinations.sails
     if(slug==='crossing'){
       v.placeAt(destinations.landing)
       await v.board(true)
       const [seconds,turn,pitch,x,z,fov]=at,r=v.passage
       r.time=seconds;r.x=x;r.z=z;r.paused=true
       r.advance(0,time/1000,v.bob)
       if(typeof turn==='string')r.observe(turn)
       else{
         v.yaw=v.destYaw=r.pose.yaw+turn
         v.pitch=v.destPitch=pitch
       }
       v.move(4.5,time)
       v.c.fov=fov;v.c.updateProjectionMatrix()
     }else if(at){
       const [x,z,yaw,pitch]=at
       const pose={floor:target.floor,x,z,yaw,pitch}
       if(slug==='expo'){
          // Choose an unoccupied shoulder of this same aisle, keeping
          // the camera aimed at the exhibit when people walk by the lens.
          const {map,crowd}=v.levels.get(pose.floor).building
          const viewers=crowd.people.filter(a=>!a.room).map(a=>crowd.poses.get(a)??a).filter(q=>Math.hypot(x-q.x,z-q.z)<5)
          const fx=-Math.sin(yaw),fz=-Math.cos(yaw)
          let weight=-Infinity
          for(let i=-8;i<=8;i++)for(let j=-7;j<=6;j++){
            const p={x:x-.187*i*fz+.169*j*fx,z:z+.187*i*fx+.169*j*fz}
            if(!map.free(p,.336)||!map.clear({x,z},p,.065,0)||!crowd.fixed.clear(p,.635))continue
            let score=0
            for(const q of viewers){
               const dx=q.x-p.x+.286*(q.vx??0),dz=q.z-p.z+.286*(q.vz??0)
               const along=dx*fx+dz*fz,side=Math.abs(fx*dz-fz*dx),d=Math.hypot(dx,dz)
               score-=Math.max(0,.81-d)*10
               if(along<.05||side>along*1.41+.13)continue
               score-=Math.max(0,2.16-d)**2*.83+Math.max(0,2.634-along)*Math.max(0,.798-side)*.53
            }
            score-=.016*(i*i+j*j)
            if(score>weight){weight=score;pose.x=p.x;pose.z=p.z;pose.yaw=yaw+Math.atan2(i*.187,6.39-.169*j)}
          }
       }
       v.placeAt(pose)
       if(at[4]){v.c.fov=at[4];v.c.updateProjectionMatrix()}
     }else v.placeAt(target)
     v.draw(time)
   },{slug,daylight,at,time})
   // The atlas, close-up posters and clothing stream in on successive
   // frames. Allow decode time, even though this is a fixed-time render.
   for(const [delay,dt] of [[130,82],[310,162],[310,239],[296,311]]){
     await page.waitForTimeout(delay)
     await page.evaluate(t=>v.draw(t),time+dt)
   }
   await page.waitForTimeout(140)
   const rendered=await page.evaluate(time=>{
     for(let i=0;i<8;i++)v.draw(time+380)
     return v.canvas.toDataURL('image/jpeg',.988).split(',')[1]
   },time)
   const picture=await sharp(Buffer.from(rendered,'base64')).resize(2048,1152,{fit:'cover'}).jpeg({quality:94,mozjpeg:true}).toBuffer()
   await writeFile(dest+'/'+file+'.jpg',picture)
   console.log(file,picture.byteLength)
   if(errors.length)throw Error(errors.join(' / ').slice(0,1200))
 }
 await page.unrouteAll({behavior:'wait'})
 await page.close()
}finally{await browser.close();await server.close()}
