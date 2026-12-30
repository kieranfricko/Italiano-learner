import {award,steps} from './review.js'
import {coreSets} from './core1000.js'
export const deckVersion='italy-core-1'
export const palette=['#6bdefa','#ffad70','#c2a0ff','#50e4aa','#ff859c','#f3d966','#aaff47','#9db4ff']
export const levels=['Nuovo','Principiante','Apprendista','Studente','Esperto','Maestro','Campione','Leggenda']
export const masteryStarts=[0,20,40,60,80,90,100]
export const colors=['#adbed7','#ff7585','#ffad70','#f3d966','#50e4aa','#7dbaff','#c2a0ff','#ffda78']
export const games=['Blitz','Match',null,'Survival','Gauntlet','Spell it','Scramble',null,'Falling words','Bomb Squad','Memory',null,'Quick Peek','La Prova','La Difesa','Serpente','Parola del Giorno','Cerca','Connections','Reaction Time','Grand Prix','La difesa del borgo','Calcio','Blocchi','Ossessione','Incubo']
// Visibility only. Keep stable game IDs, histories and saved runs.
const hiddenGames=new Set([22])
export const visibleGame=i=>!!games[i]&&!hiddenGames.has(i)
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
export const DAY=86400000
export const PROVA=13, DEFENSE=14
export function readyAt(w,i){
 if(w.trophyAt)return Infinity
 if(i===DEFENSE)return w.pct===100&&w.legendAt!=null?w.legendAt+30*DAY:Infinity
 return w.pct>=90&&w.pct<100?(w.passedAt!=null?w.passedAt+DAY:0):Infinity
}
export function trialDelta(w,i,misses){
 if(i===DEFENSE)return misses?-10:0
 if(misses)return -2*misses
 // Grandfather existing scores above 95, but require a delayed second win.
 return w.passedAt==null?Math.max(0,95-w.pct):Math.min(5,100-w.pct)
}
export function regularDelta(w,amount){
 if(w.pct===100)return 0
 return amount>0?Math.min(amount,Math.max(0,90-w.pct)):amount
}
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
 let passedAt=null,trophyAt=null,legendAt=null
 if(pct===100){
  // For older weighted histories, find the start of the current run at 100%.
  let t=0,c=0
  for(const a of attempts.filter(a=>a.delta==null).sort((a,b)=>a.at-b.at)){
   const xp=a.weightXP??legacyWeights[a.game]??4
   t+=xp
   if(a.ok)c+=xp
   legendAt=Math.round(100*c/Math.max(48,t))===100?(legendAt??a.at):null
  }
 }
 for(const a of modern.sort((a,b)=>a.at-b.at)){
  const prev=pct
  let delta=a.delta
  if(a.review){
   delta=a.delta=a.ok?award(pct,a.step):0
  }else if(a.trial){
   const state={pct,legendAt,trophyAt,passedAt}
   // Recheck eligibility on replay in case two offline devices tested the same word.
   if(readyAt(state,a.trial)>a.at)continue
   delta=trialDelta(state,a.trial,a.misses)
   if(a.trial===PROVA&&!a.misses)passedAt=a.at
   if(a.trial===DEFENSE&&!a.misses)trophyAt=a.at
  }else if(a.regular)delta=regularDelta({pct},delta)
  pct=Math.min(100,Math.max(0,pct+delta))
  if(pct===100&&prev<100)legendAt=a.at
  if(pct<100)legendAt=null
  if(pct<90||a.trial===DEFENSE&&a.misses)passedAt=null
  if(masteryStarts.some(t=>t>prev&&pct>=t))a.promoted=true
  peak=Math.max(peak,pct)
 }
 return {pct,peak,legendAt,passedAt,trophyAt,level:attempts.length?masteryStarts.filter(v=>pct>=v).length:0}
}
// Build the same baseline on every device. Replay only current-deck vocabulary
// changes, even if older cloud writes arrive after a new card was edited.
export function derive(events){
 const prior=events.filter(e=>e.deck!==deckVersion)
 const archived=prior.some(e=>e.type==='words')?replay(prior):null
 const current=events.filter(e=>e.deck===deckVersion)
 const added=current.find(e=>e.type==='start'&&e.data?.coreLaunch)?.at??Date.now()
 const seed=[],cards=[]
 coreSets.forEach(([name,rows],index)=>{
  const tag='core-tag-'+index
  seed.push({type:'tag',data:{id:tag,name,color:palette[index%palette.length]}})
  rows.forEach(([it,en],j)=>cards.push({id:'core-it-'+(index*25+j+1),it,en,tags:[tag]}))
 })
 seed.push({type:'words',data:cards,at:added})
 for(const event of prior){
  const {type,data:d}=event
  if(type==='settings'||type==='reset'&&!d){seed.push(event);continue}
  if(!d||type==='words'||type==='tag'||type==='reset')continue
  if(type==='start'&&d.dailyKey)continue
  if(type==='attempt'&&!d.football&&!d.td)continue
  const data={...d}
  delete data.dailyKey
  if(d.calcio)data.calcio={...d.calcio,tags:[]}
  if(d.gp)data.gp={...d.gp,tags:[]}
  if(d.td)data.td={...d.td,tags:[],deck:[],history:[],feedback:null}
  seed.push({...event,data})
 }
 const state=replay(seed.concat(current),true)
 if(archived){
  state.archive={tags:archived.tags,words:archived.all.map(({id,it,en,tags,added,fav})=>({id,it,en,tags,added,fav}))}
  if(!current.some(e=>e.type==='reset'&&!e.data))state.carriedXP=account(archived.attempts).xp
 }
 return state
}
function replay(events,core=false){
 const saves=[null,null,null]
 let cup=null,defense=null
 const words={},tags={},daily={},lastPlay=new Map(),records=[],opts={goal:20,motion:true}
 if(!core)defaultTags.forEach((name,j)=>{tags[name]={name,color:palette[j]}})
 // Recover saved edits to former built-ins, including attempts before their first edit.
 // A favorite, deletion or practice event by itself must never recreate a sample.
 for(const {type,data,at} of events)if(type==='words')for(const w of data){
  if(w.it&&w.en&&!words[w.id])words[w.id]={id:w.id,attempts:[],added:at,tags:[]}
 }
 for(const {type,data:d,at,id:eventId} of events){
 // Unslotted legacy matches retain vocabulary events but never populate new saves.
 if(type==='reset'&&!d)saves.fill(null)
 if(type==='start'&&d?.calcio){
  const c=d.calcio
  if([0,1,2].includes(c.slot)&&!saves[c.slot])saves[c.slot]={...c,weeks:[],live:null}
 }
 if(type==='start'&&d?.deleteSeason){
  const slot=saves.findIndex(x=>x?.id===d.deleteSeason)
  if(slot>=0)saves[slot]=null
 }
 const season=d?.football&&saves.find(x=>x?.id===d.football.id)
 if(d?.football&&season&&d.football.id===season.id){
  const f=d.football
  if(f.week!==season.weeks.length||f.live.n<(season.live?.n||0))continue
  if(type==='attempt'&&f.live.n===(season.live?.n||0))continue
  if(type==='record'){season.weeks.push(f.results);(season.reports??=[]).push({xp:f.live.xp,right:f.live.right,n:f.live.n});season.live=null}
  else season.live=f.live
 }
 if(type==='words')for(const w of d)if(words[w.id])Object.assign(words[w.id],w)
 // One synced event commits the entire session. A partial lesson never enters the journal.
 if(type==='start'&&Array.isArray(d?.impara))for(const id of d.impara){
  if(words[id]&&words[id].learnedAt==null){
   words[id].learnedAt=at
   words[id].lesson=eventId||String(at)
  }
 }
 if((type==='start'||type==='attempt'||type==='record')&&d?.game)
  lastPlay.set(d.game,Math.max(at,lastPlay.get(d.game)||0))
 if(d?.game===games[21]){
  if(d.td)defense=d.td
  if(type==='record'&&defense?.id===d.roundId)defense=null
 }
 if(type==='start'&&d?.gp)cup=d.gp
 if(d?.retire===cup?.id&&cup)cup=null
 if(type==='record'&&d.gp&&d.gp.id===cup?.id)cup=null
 if(type==='tag')tags[d.id]=d
 if(type==='settings')Object.assign(opts,d)
 // A whole worksheet syncs as one event. Only the first submission can score.
 if(type==='attempt'&&d.review&&steps.includes(d.step)&&Array.isArray(d.rows)){
  for(const row of d.rows){
   const w=words[row.word]
   if(!w?.lesson||w.lesson+'-'+d.step!==d.review||w.attempts.some(a=>a.review===d.review))continue
   w.attempts.push({...row,at,delta:0,direction:'en-it',game:'Impara Due',review:d.review,step:d.step,roundId:d.review})
  }
 }
 // Misses are private study signals, never scored attempts.
 if(type==='attempt'&&d.spellingMiss){
  const w=words[d.spellingMiss]
  if(w?.learnedAt!=null)w.spellingMisses=(w.spellingMisses||0)+1
  continue
 }
 if(type==='attempt'&&words[d.word]){
  // One journal entry commits all three checks for a word together.
  if(d.checks) d.checks.forEach((check,k)=>words[d.word].attempts.push({
   game:d.game,word:d.word,roundId:d.roundId,at,...check,
   ...(k===2?{trial:d.trial,misses:d.misses,delta:d.delta}:{delta:0})
  }))
  else {const {td,...attempt}=d;words[d.word].attempts.push({...attempt,at})}
 }
 if((type==='start'||type==='record')&&d?.dailyKey){
  const prev=daily[d.dailyKey]
  if(prev?.done)continue
  if(type==='start'&&prev&&(prev.roundId!==d.roundId||prev.moves.length>=d.moves.length))continue
  if(d.i===18){
   if(prev&&(prev.roundId!==d.roundId||prev.moves.some((a,k)=>a.ids.join()!==d.moves[k]?.ids.join())))continue
   for(const move of d.moves.slice(prev?.moves.length||0))for(const {id,xp} of move.reward){
    if(words[id])words[id].attempts.push({game:d.game,word:id,roundId:d.roundId,ok:true,direction:'puzzle',delta:xp,regular:true,at})
   }
  }
  daily[d.dailyKey]={...d,at}
  if(type==='record'&&d.game===games[16]&&d.win&&words[d.word]){
   words[d.word].attempts.push({game:d.game,word:d.word,roundId:d.roundId,ok:true,direction:'puzzle',delta:d.xp,regular:true,at})
  }
 }
 if(type==='record')records.push({...d,at})
 if(type==='reset'){for(const w of Object.values(words))if(!d||w.id===d){w.attempts=[];delete w.spellingMisses;delete w.learnedAt;delete w.lesson};if(!d)records.length=0}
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
  if(core){
   if(w.learnedAt==null)Object.assign(w,measure([]))
   else if(!w.level)w.level=1
  }
 }
 if(core){
  // Rebuild unfinished puzzles and saved quiz hands that reference locked cards.
  const unlocked=id=>words[id]?.learnedAt!=null&&!words[id].deleted
  const playable=new Set(list.filter(w=>unlocked(w.id)).map(w=>w.it))
  for(const [key,p] of Object.entries(daily)){
   if(!p.done&&(p.i===16?!unlocked(p.word):p.i===17?p.targets.some(t=>!playable.has(t)):p.order.some(id=>!unlocked(id))))delete daily[key]
  }
  if(defense?.deck?.some(q=>!unlocked(q.word)))defense={...defense,deck:[],feedback:null}
 }
 return {saves,season:saves.find(x=>x&&x.weeks.length<38),defense,cup,list,tags,opts,daily,lastPlay,records,all:list.filter(w=>!w.deleted),attempts:list.flatMap(w=>w.attempts).sort((a,b)=>b.at-a.at)}
}
export function pick(pool,n){
 const a=pool.map(w=>({w,k:-Math.log(Math.random())/([25,25,20,15,10,5,2,1][w.level])}))
 return a.sort((a,b)=>newFirst(a.w,b.w)||a.k-b.k).slice(0,n).map(x=>x.w)
}
export const newFirst=(a,b)=>Number(b.level===0)-Number(a.level===0)
export function eligible(words){
 return words.filter(w=>w.learnedAt!=null&&w.level!==7&&w.pct!==100)
}
export const threshold=level=>25*(level-1)*(level+2)
export function account(attempts,carriedXP=0){
 const xp=attempts.reduce((sum,a)=>sum+earned(a),carriedXP)
 const level=Math.max(1,Math.floor((Math.sqrt(9+4*Math.max(0,xp)/25)-1)/2))
 return {xp,level,base:threshold(level),next:threshold(level+1)}
}
