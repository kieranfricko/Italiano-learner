import {day,earned,games} from './model.js'
import {rules,topFive,duration} from './arcade.js'

export const activeGames=Object.keys(rules).map(Number)
export const right=a=>a.reduce((n,x)=>n+Number(x.ok),0)
export const net=a=>a.reduce((n,x)=>n+earned(x),0)
export function streaks(attempts){
 const days=[...new Set(attempts.map(a=>day(a.at)))].sort()
 let last,run=0,longest=0
 for(const d of days){
  const index=Date.parse(d)/86400000
  run=index===last+1?run+1:1
  longest=Math.max(longest,run);last=index
 }
 return {longest,current:last>=Date.parse(day())/86400000-1?run:0}
}

// A memory check is the next attempt on the same word following a success.
export function retention(words,start=0){
 const samples=[]
 for(const w of words){
  for(let j=0;j<w.attempts.length-1;j++){
   const now=w.attempts[j],previous=w.attempts[j+1]
   const gap=(now.at-previous.at)/86400000
   if(now.at>=start&&previous.ok&&gap>=1)samples.push({ok:now.ok,gap})
  }
 }
 return samples
}

export function metrics({all,attempts,records,tags},range){
 const dt=new Date()
 dt.setHours(0,0,0,0)
 const start=range?dt.setDate(dt.getDate()+1-range):0
 const a=attempts.filter(x=>x.at>=start),r=records.filter(x=>x.at>=start)
 const byWord=new Map(),grouped=new Map()
 for(const x of a){
  if(!byWord.has(x.word))byWord.set(x.word,[])
  byWord.get(x.word).push(x)
 }
 const rows=[]
 for(const w of all){
  const answers=byWord.get(w.id)||[]
  if(answers.length)rows.push({w,answers,misses:answers.length-right(answers)})
  for(const tag of w.tags){
   if(!grouped.has(tag))grouped.set(tag,{name:tags[tag].name,id:tag,count:0,answers:[]})
   const row=grouped.get(tag)
   row.count++
   for(const item of answers)row.answers.push(item)
  }
 }
 const byTag=Array.from(grouped.values(),row=>({...row,correct:right(row.answers)}))
 const byGame=activeGames.map(i=>{
  const rounds=r.filter(v=>v.game===games[i]),answers=a.filter(v=>v.game===games[i])
  return {i,name:games[i],rounds,answers,xp:net(answers),plays:rounds.length,correct:right(answers)}
 })
 const missed=rows.filter(x=>x.misses).sort((x,y)=>y.misses-x.misses||x.answers.length-y.answers.length).slice(0,10)
 return {a,r,byTag,byGame,rows,missed,start,checks:retention(all,start)}
}

// Compute unlocks from synced facts, including offline rounds. No second profile or
// separate badge database. A lower score on a later round never replaces a record.
export const metals=['Bronze','Silver','Gold','Platinum','Diamond']
export function badgeSeries({attempts,records}){
 const best=i=>topFive(records,i)[0]
 const score=i=>best(i)?.score??0
 const wins=i=>right(attempts.filter(a=>a.game===games[i]))
 const victories=i=>new Set(attempts.filter(a=>a.trial===i&&!a.misses).map(a=>a.word)).size
 const data=[
  ['Explorer','Practice different words',new Set(attempts.map(a=>a.word)).size,[10,50,100,250,500],'book'],
  ['On target','Get correct answers',right(attempts),[10,100,500,2000,5000],'target'],
  ['Regular','Finish rounds',records.length,[1,10,50,150,500],'play'],
  ['In rhythm','Study on consecutive days',streaks(attempts).longest,[2,5,10,20,30],'flame'],
  ['Lightning','Score in one Blitz',score(0),[5,10,18,26,35],0],
  ['Fast hands','Finish Match within',best(1)?Math.ceil(duration(best(1))/1000):null,[180,120,75,45,25],1,'s',true],
  ['Last standing','Score in one Survival',score(3),[3,10,20,35,60],3],
  ['Endurance','Clear words in one Gauntlet',score(4),[5,15,35,70,100],4],
  ['Scribe','Spell words correctly',wins(5),[1,10,30,100,250],5],
  ['Wordsmith','Solve Scrambles',wins(6),[1,10,30,100,250],6],
  ['Rainmaker','Clear words in one Falling run',score(8),[3,8,15,30,50],8],
  ['Defuser','Score in one Bomb Squad',score(9),[3,10,20,40,65],9],
  ['Perfect recall','Finish Memory in at most',best(10)?.count??null,[40,28,20,16,12],10,' moves',true],
  ['Autostrada','Drive in one Traffic run',score(11),[3,10,20,35,50],11,' km'],
  ['Eagle eye','Reach a Quick Peek streak of',score(12),[2,5,10,20,35],12],
  ['Snake charmer','Eat correct apples in one run',score(15),[5,10,20,35,50],15],
  ['Every day','Finish daily word puzzles',records.filter(r=>r.game===games[16]).length,[1,7,15,30,100],16],
  ['Word hunter','Complete daily word searches',records.filter(r=>r.game===games[17]).length,[1,7,15,30,100],17],
  ['Final ten','Pass La Prova with different words',victories(13),[1,5,20,50,100],13],
  ['Hall of gold','Defend different Leggenda words',victories(14),[1,5,10,25,50],14]
 ]
 return data.map(([name,goal,value,targets,icon,unit='',low=false])=>({
  name,goal,icon,value,unit,low,items:targets.map((target,j)=>({
   target,tier:metals[j],earned:value!=null&&(low?value<=target:value>=target)
  }))
 }))
}

export function awards(data){
 return badgeSeries(data).flatMap(g=>g.items.filter(t=>t.earned).map(t=>g.name+' · '+t.tier))
}
