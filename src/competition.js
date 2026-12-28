import {day,earned,games,shuffle,uid,norm,eligible} from './model.js'
import {distinctWords,isLetter,rules} from './arcade.js'

export const arcade=[19,15,0,1,9,10,11,12,4,5,8]
export function gamePool(i,words,legend=false){
 const n=rules[i].minimum
 if(i===15)words=words.filter(w=>/^[a-zàèéìòù]{1,12}$/i.test(w.it))
 if(i===5)words=words.filter(w=>[...w.it].some(isLetter))
 if(n>1)words=distinctWords(words)
 return eligible(words,n,legend)
}
export function randomGame(all,played){
 for(const i of shuffle(arcade).sort((a,b)=>Number(played(a))-Number(played(b)))){
  const pool=gamePool(i,all)
  if(pool.length>=rules[i].minimum)return {i,pool,rev:false}
 }
}
export function grouping(all,tags,key){
 let seed=7
 for(const c of key)seed=Math.imul(seed^c.charCodeAt(0),16777619)
 const mix=a=>a.map(v=>[seed=(Math.imul(seed,1664525)+1013904223)>>>0,v]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])
 const byName=new Map(),byTag=new Map()
 for(const w of all){
  const k=norm(w.it)
  if(!/^\p{L}+$/u.test(k))continue
  if(byName.has(k)){byName.set(k,null);continue}
  byName.set(k,w)
 }
 for(const w of byName.values())if(w)for(const t of w.tags){
  if(!byTag.has(t))byTag.set(t,[])
  byTag.get(t).push(w)
 }
 const candidates=mix([...byTag.keys()].filter(t=>byTag.get(t).length>=4).sort())
 if(candidates.length<4)return null
 let budget=3500
 function search(chosen,offset){
  if(--budget<0)return
  const pools=chosen.map(t=>byTag.get(t).filter(w=>chosen.every(u=>u===t||!w.tags.includes(u))))
  if(pools.some(a=>a.length<4))return
  if(chosen.length<4){
   for(let k=offset;k<=candidates.length-4+chosen.length&&budget>0;k++){
    const r=search([...chosen,candidates[k]],k+1)
    if(r)return r
   }
   return
  }
  // A card may belong to only one of the four puzzle tags.
  const groups=chosen.map((t,j)=>({name:tags[t].name,words:mix(pools[j].slice().sort((a,b)=>a.id.localeCompare(b.id))).sort((a,b)=>Number(a.level===7)-Number(b.level===7)).slice(0,4).map(({id,it})=>({id,it}))}))
  return {groups,order:mix(groups.flatMap(g=>g.words.map(w=>w.id)))}
 }
 return search([],0)
}
export function checkGroup(groups,ids){
 const hits=groups.map(g=>g.words.filter(w=>ids.includes(w.id)).length)
 return {index:hits.indexOf(4),near:hits.includes(3)}
}
export const names=['Maria','Giuseppe','Anna','Giovanni','Antonio','Francesco','Andrea','Luigi','Mario','Rosa','Salvatore','Angela','Vincenzo','Roberto','Paolo']
export const points=[25,20,16,13,11,10,9,8,7,6,5,4,3,2,1]
export function newCup(tags){
 const bots=shuffle(names).slice(0,14).map((name,j)=>({name,skill:Math.round(47+j*3.4+Math.random()*5)}))
 return {id:uid(),tags,races:shuffle([0,8,11,19,4]),drivers:[{name:'Kieran',me:true},...shuffle(bots)],rounds:[]}
}
export function standings(cup){
 const rows=cup.drivers.map((d,id)=>{
  const runs=cup.rounds.map(r=>r.find(x=>x.id===id))
  return {...d,id,last:runs.at(-1),total:runs.reduce((n,r)=>n+r.points,0),wins:runs.filter(r=>r.place===1).length}
 })
 return rows.sort((a,b)=>b.total-a.total||b.wins-a.wins||(a.last?.place||0)-(b.last?.place||0))
}
export function race(cup,result){
 const i=cup.races[cup.rounds.length]
 const rows=cup.drivers.map((d,id)=>{
  if(d.me)return {id,score:result.score,ms:result.ms}
  const chance=Math.min(.99,d.skill/100+(Math.random()-.5)*.16)
  if(i===11){
   let score=0,ms=0
   while(score<10){
    ms+=Math.max(900,2100-score*65)
    if(Math.random()<.13*(1-chance)){ms+=500;break}
    ms+=1200+(1-chance)*2200+Math.random()*1500
    if(Math.random()>=chance){ms+=1100;break}
    score++;ms+=420
   }
   return {id,score,ms:Math.round(ms)}
  }
  const score=Array.from({length:10},()=>Math.random()<chance).filter(Boolean).length
  const pace=i===19?1.3:i===0?1.65:2.3
  const ms=Math.round(10000*pace*(1.4-chance*.5+Math.random()*.35))
  return {id,score,ms}
 }).sort((a,b)=>b.score-a.score||a.ms-b.ms).map((r,j)=>({...r,place:j+1,points:points[j]}))
 return {...cup,rounds:[...cup.rounds,rows]}
}
export function mission(date){
 return [
  ['unique',50,'Practice 50 different words'],
  ['unique',25,'Practice 25 different words'],
  ['correct',50,'Get 50 answers right'],
  ['variety',4,'Finish four different games'],
  ['combo',10,'Get 10 right in a row'],
  ['xp',80,'Earn 80 net XP'],
  ['promoted',3,'Promote three words']
 ][new Date(date+'T12:00:00').getDay()]
}
export function totals(attempts,records,today=day()){
 const days=new Map(),runs=new Map()
 function get(d){
  if(!days.has(d))days.set(d,{d,unique:0,correct:0,xp:0,count:0,combo:0,promoted:0,variety:0,streak:0,words:new Set(),ups:new Set(),types:new Set()})
  return days.get(d)
 }
 for(const a of attempts.slice().sort((a,b)=>a.at-b.at)){
  const row=get(day(a.at))
  row.xp+=earned(a);row.correct+=+a.ok;row.unique=row.words.add(a.word).size
  if(a.promoted)row.promoted=row.ups.add(a.word).size
  if(a.roundId&&!a.trial&&a.direction!=='puzzle'){
   const run=a.combo??(a.ok?(runs.get(a.roundId)||0)+1:0)
   runs.set(a.roundId,run);row.combo=Math.max(row.combo,run)
  }
  if(a.ok&&a.reaction>0)row.fast=Math.min(row.fast??Infinity,a.reaction)
 }
 for(const r of records){
  const row=get(day(r.at))
  row.count++;row.variety=row.types.add(r.game).size
  row.combo=Math.max(row.combo,r.combo||0)
 }
 const current=get(today),list=[...days.values()].sort((a,b)=>a.d.localeCompare(b.d))
 let last,streak=0
 for(const row of list)if(row.unique){
  const d=Date.parse(row.d)/86400000
  row.streak=streak=d===last+1?streak+1:1;last=d
 }
 if(!current.unique&&last===Date.parse(today)/86400000-1)current.streak=streak
 return {current,list,missions:list.filter(row=>{const [k,n]=mission(row.d);return row[k]>=n}).length}
}
