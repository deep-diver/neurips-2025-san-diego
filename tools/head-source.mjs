// Build original adult heads from MakeHuman's CC0 vertex data. Commands
// and inputs are listed in tools/face-data.md. Distances here are in mm.
import {readFileSync} from 'node:fs'
import * as T from 'three'
const cache='tmp/heads/'
const load=p=>readFileSync(cache+p,'utf8').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&l[0]!=='#')
const point=(x,y,z)=>new T.Vector3(x,y,z)
function obj(file,body=false){
 const xyz=[],uv=[],faces=[]
 let enabled=!body
 for(const line of load(file+'.obj')){
   if(line.startsWith('g ')&&body)enabled=line==='g body'
   if(line.startsWith('v '))xyz.push(point(...line.slice(2).split(/\s+/).map(x=>100*x)))
   if(line.startsWith('vt '))uv.push(line.slice(3).split(/\s+/).map(Number))
   if(enabled&&line.startsWith('f ')){
     const corners=line.slice(2).split(/\s+/).map(t=>t.split('/').map(x=>+x-1))
     faces.push({ids:corners.map(t=>t[0]),tv:corners.map(t=>t[1])})
   }
 }
 return {xyz,uv,faces}
}
export const body=obj('base',true)
const deltas=new Map()
function target(key){
 if(!deltas.has(key)){
  const data=load('makehuman-master/makehuman/data/targets/'+key+'.target').map(line=>{
    const [i,x,y,z]=line.split(/\s+/).map(Number)
    return {i,p:point(x*100,y*100,z*100)}
  })
  deltas.set(key,data)
 }
 return deltas.get(key)
}
function displace(xyz,key,weight){
 if(weight)for(const {i,p} of target(key))xyz[i].addScaledVector(p,weight)
}
const components=new Map()
export function component(key,xyz){
 const file=key+'/'+key.split('/').at(-1)
 if(!components.has(key)){
   const mesh=obj(file)
   const instructions=load(file+'.mhclo')
   const lines=instructions.slice(instructions.indexOf('verts 0')+1,mesh.xyz.length+instructions.indexOf('verts 0')+1)
   const refs=lines.map(l=>l.split(/\s+/).map(Number))
   if(refs.length!==mesh.xyz.length||refs.some(q=>q.length!==9&&q.length!==1||q.some(n=>!Number.isFinite(n))))throw Error('Invalid accessory '+key)
   const dimensions=['x','y','z'].map(axis=>{
      const [,a,b,s]=instructions.find(line=>line.startsWith(axis+'_scale ')).split(/\s+/)
      return {axis,a:+a,b:+b,s:+s}
   })
   components.set(key,{...mesh,refs,dimensions})
 }
 const {refs,uv,faces,dimensions}=components.get(key)
 const scale=point(...dimensions.map(({axis,a,b,s})=>Math.abs(xyz[a][axis]-xyz[b][axis])/s))
 const vertices=refs.map(q=>{
   if(q.length===1)return xyz[q[0]].clone()
   const p=point(q[6],q[7],q[8]).multiply(scale)
   for(let j=0;j<3;j++)p.addScaledVector(xyz[q[j]],q[3+j])
   return p
 })
 return {xyz:vertices,uv,faces}
}
const types=['asian','caucasian','african']
export function expression(head,weights){
 const xyz=head.xyz.map(p=>p.clone())
 for(const [name,strength] of Object.entries(weights)){
   for(const [j,amount] of head.blend.entries()){
     if(amount>0)displace(xyz,'expression/units/'+types[j]+'/'+name,amount*strength)
   }
 }
 return xyz
}

const traits=[
 // Proportions of three sets of sculpting targets, ageing, eye opening,
 // nose width and height, mouth width and volume, resting smile, cheek.
 [.83,.15,.02,.058,-.19,.17,.01,.11,.077,.085,.16],
 [.65,.18,.17,.022,-.067,.152,-.12,.26,.137,.389,.231],
 [.87,.127,.003,.011,.034,-.219,-.043,.017,.201,.054,.063],
 [.073,.919,.008,.159,.028,-.171,.198,-.105,.154,.091,-.054],
 [.067,.817,.116,.297,.059,.247,.055,.175,.19,.098,.17],
 [.331,.625,.044,.027,.131,-.104,.119,.097,-.097,.101,-.247],
 [.412,.542,.046,.008,-.033,.046,.144,.075,-.066,.113,.011],
 [.037,.938,.025,.119,.007,-.135,.125,.131,.274,.167,-.081],
 [.851,.115,.034,.034,.193,-.087,-.076,-.184,.167,.122,.123],
 [.799,.191,.01,.15,-.031,-.009,-.051,.144,-.095,.211,.193],
 [.917,.074,.009,.031,-.042,-.106,.111,-.131,.151,.078,-.23],
 [.489,.456,.055,.146,.063,.112,.049,-.023,.087,.124,-.054],
 [.107,.851,.042,.119,.03,.044,-.089,.094,-.22,.043,.065],
 [.046,.95,.004,.041,.047,-.184,.119,.275,-.123,.165,.221],
 [.007,.961,.032,.197,-.052,.124,.038,-.115,.034,.142,.198],
 [.062,.773,.165,.066,-.153,.125,.143,-.23,.029,.062,-.09],
 [.271,.634,.095,.031,.164,-.09,.073,-.221,.182,.093,-.14],
 [.019,.972,.009,.136,.019,.107,.036,.017,.069,.081,-.11],
 [.024,.558,.418,.045,.06,.145,.054,.039,.22,.19,.034],
 [.468,.422,.11,.081,.07,.141,-.09,.136,.051,.094,.151],
 [.096,.812,.092,.137,.15,-.107,.096,-.102,-.162,.041,-.131],
 [.263,.653,.084,.094,.043,.067,.004,-.051,.248,.13,.176],
 [.051,.874,.075,.216,-.029,-.034,.126,.221,.145,.27,.139],
 [.732,.246,.022,.133,.061,-.104,-.03,.004,-.084,.047,-.178],
 [.113,.864,.023,.048,.022,-.16,.115,.091,.069,.074,.14],
 [.298,.477,.225,.302,-.156,.203,.108,-.193,.099,.081,.249],
 [.834,.124,.042,.025,-.124,.03,.139,-.144,.082,.088,-.158],
 [.047,.946,.007,.189,.129,.054,-.063,.137,.204,.19,.086]
]
export function faceSource(index){
 const [a,b,c,age,eye,nose,depth,lips,full,smile,cheek]=traits[index]
 const blend=[a,b,c]
 const gender=[1,2,5,7,8,9,19,20,21,22,23,24,27].includes(index)?'female':'male'
 const xyz=body.xyz.map(p=>p.clone())
 for(const [j,amount] of blend.entries()){
   const family='macrodetails/'+types[j]+'-'+gender
   displace(xyz,family+'-young',amount*(1-age))
   displace(xyz,family+'-old',amount*age)
 }
 const shift=(key,q)=>displace(xyz,key+(q>0?'-incr':'-decr'),Math.abs(q))
 for(const side of ['l','r']){
   for(const j of [1,2,3])shift('eyes/'+side+'-eye-height'+j,eye)
   shift('cheek/'+side+'-cheek-volume',cheek)
 }
 shift('nose/nose-scale-horiz',nose)
 shift('nose/nose-scale-depth',depth)
 shift('mouth/mouth-scale-horiz',lips)
 for(const lip of ['lower','upper'])shift('mouth/mouth-'+lip+'lip-volume',full)
 shift('chin/chin-width',.131*Math.sin((index+2)*4.38))
 displace(xyz,'mouth/mouth-angles-up',smile*.281)
 const head={xyz,blend,gender,age,smile}
 head.xyz=expression(head,{'mouth-corner-puller':smile,'mouth-upward-retraction':.15*smile})
 return head
}
