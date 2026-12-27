export const palette=['#6bdefa','#ffad70','#c2a0ff','#50e4aa','#ff859c','#f3d966','#aaff47','#9db4ff']
export const levels=['Nuovo','Principiante','Apprendista','Studente','Esperto','Maestro','Leggenda']
export const masteryStarts=[0,20,40,60,80,95]
export const colors=['#adbed7','#ff7585','#ffad70','#f3d966','#50e4aa','#7dbaff','#c2a0ff']
export const games=['Blitz','Match',null,'Survival','Gauntlet','Spell it','Scramble',null,'Falling words','Bomb Squad','Memory','Traffic Control','Quick Peek']
export const norm=s=>s.normalize('NFC').trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ')
export const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}return a}
export const day=(t=Date.now())=>new Date(t).toLocaleDateString('sv-SE')
export const date=t=>t?new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'Never'
export const acc=a=>a.length?Math.round(100*a.filter(t=>t.ok).length/a.length)+'%':'—'
export const uid=()=>crypto.randomUUID()
const defaultTags=['Family','Food','Verbs','Phrases','Places','Adjectives','Adverbs']
// Reproduce pre-update mastery once, then apply the new signed XP in play order.
const legacyWeights={Match:3,Flashcards:3,'Spell it':8,Scramble:5,Listen:5}
export const earned=a=>a.delta??(a.ok?(a.weightXP??legacyWeights[a.game]??4):0)
export const signed=n=>(n>0?'+':'')+n
export function measure(attempts){
 let total=0,correct=0
 const modern=[]
 for(const a of attempts){
  if(a.delta!=null){modern.push(a);continue}
  const xp=a.weightXP??legacyWeights[a.game]??4
  total+=xp
  if(a.ok)correct+=xp
 }
 let pct=Math.round(100*correct/Math.max(48,total)),peak=pct
 for(const a of modern.sort((a,b)=>a.at-b.at)){
  pct=Math.min(100,Math.max(0,pct+a.delta))
  peak=Math.max(peak,pct)
 }
 return {pct,peak,level:attempts.length?masteryStarts.filter(v=>pct>=v).length:0}
}
export function derive(events){
 const words={},tags={},records=[],opts={goal:20,motion:true}
 defaultTags.forEach((name,j)=>{tags[name]={name,color:palette[j]}})
 // Recover saved edits to former built-ins, including attempts before their first edit.
 // A favorite, deletion or practice event by itself must never recreate a sample.
 for(const {type,data,at} of events)if(type==='words')for(const w of data){
  if(w.it&&w.en&&!words[w.id])words[w.id]={id:w.id,attempts:[],added:at,tags:[]}
 }
 for(const {type,data:d,at} of events){
 if(type==='words')for(const w of d)if(words[w.id])Object.assign(words[w.id],w)
 if(type==='tag')tags[d.id]=d
 if(type==='settings')Object.assign(opts,d)
 if(type==='attempt'&&words[d.word])words[d.word].attempts.push({...d,at})
 if(type==='record')records.push({...d,at})
 if(type==='reset'){for(const w of Object.values(words))if(!d||w.id===d)w.attempts=[];if(!d)records.length=0}
 }
 const byName=new Map()
 for(const [id,t] of Object.entries(tags))if(!t.hidden){
 const name=norm(t.name)
 if(byName.has(name))tags[id]={...t,hidden:true,merge:byName.get(name)}
 else byName.set(name,id)
 }
 const list=Object.values(words).filter(w=>!w.deleted||Date.now()-w.deleted<2592e6)
 for(const w of list){
 w.tags=[...new Set(w.tags.map(k=>tags[k]?.merge||k))].filter(k=>tags[k]&&!tags[k].hidden)
 w.attempts.sort((a,b)=>b.at-a.at);Object.assign(w,measure(w.attempts))
 }
 return {list,tags,opts,records,all:list.filter(w=>!w.deleted),attempts:list.flatMap(w=>w.attempts).sort((a,b)=>b.at-a.at)}
}
export function pick(pool,n){
 const a=pool.map(w=>({w,k:-Math.log(Math.random())/([25,25,20,15,10,5,1][w.level])}))
 return a.sort((a,b)=>a.k-b.k).slice(0,n).map(x=>x.w)
}
export function eligible(words,minimum,include){
 const base=words.filter(w=>w.level!==6)
 return include?words:[...base,...shuffle(words.filter(w=>w.level===6)).slice(0,Math.max(0,minimum-base.length))]
}
