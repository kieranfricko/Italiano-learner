import {teams} from './serieA.js'
import {distinctWords} from './arcade.js'
import {shuffle,eligible} from './model.js'

export const pitchPool=(all,tags)=>distinctWords(eligible(all).filter(w=>!tags.length||w.tags.some(t=>tags.includes(t))))
// Circle schedule. The two shared-ground pairs occupy opposite home/away slots.
function fixtures(){
 const ring=[0,8,2,3,4,5,6,7,1,9,10,15,12,13,14,11,16,17,18,19]
 const rounds=[]
 for(let k=0;k<19;k++){
  rounds.push(Array.from({length:10},(_,j)=>{
   const pair=[ring[j],ring[19-j]]
   return (j===0?k%2:j%2)?pair.reverse():pair
  }))
  ring.splice(1,0,ring.pop())
 }
 return rounds.concat(rounds.map(week=>week.map(([a,b])=>[b,a])))
}
export const schedule=fixtures()
function rng(key){
 let seed=17
 for(const c of key)seed=Math.imul(seed^c.charCodeAt(0),16777619)
 return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
function choose(random,items,weight=()=>1){
 const weights=items.map(weight)
 let roll=random()*weights.reduce((x,y)=>x+y,0)
 return items.find((_,j)=>(roll-=weights[j])<0)??items.at(-1)
}
const bound=(n,a,b)=>Math.min(b,Math.max(a,n))
function role(p){
 return p.pos==='GK'?0:/^D[CLR]$/.test(p.pos)?1:p.pos.startsWith('F')?3:2
}
function player(r,id,attack){
 const xi=teams[id].xi
 const weights=attack?[0,6,39,55]:[40,40,17,3]
 const group=choose(r,[0,1,2,3],k=>xi.some(p=>role(p)===k)?weights[k]:0)
 const p=choose(r,xi.filter(x=>role(x)===group),x=>Math.pow(x[attack?'atk':'defense']/75,3)*(attack&&x.pos.startsWith('AM')?2:1))
 return xi.indexOf(p)
}
// Italian, English, base seconds, difficulty, probability of beating keeper, frequency.
// Starting XI indices for penalties and direct free kicks, in club order.
export const takers=[[9,6],[6,8],[8,8],[10,6],[10,8],[10,5],[10,6],[9,9],[6,6],[5,5],[8,6],[10,9],[5,5],[10,9],[9,7],[9,9],[10,8],[9,5],[9,6],[10,5]]
const shots=[
 ['Rigore','Penalty',6,0,.95,7],['Porta vuota','Open goal',5.5,0,1,3],
 ['Uno contro uno','One-on-one',4,1,.85,13],['Colpo di testa','Header',3.8,1,.65,18],
 ['Tiro in area','Inside the box',3.5,1,.75,22],['Punizione','Free kick',3,2,.55,11],
 ['Tiro da lontano','Long shot',2.8,2,.40,16],['Tocco facile','Tap-in',5,0,.98,7],['Rovesciata','Bicycle kick',2.2,3,.22,3]]
const saves=[['Parata','Routine save',5,0,.25,60],['Uno contro uno','Stop a breakaway',3.2,2,.62,33],['Para il rigore','Save a penalty',2.7,3,.81,7]]
const blocks=[['Intercetto','Intercept the pass',4.5,0,.25,29],['Contrasto','Win the tackle',4,1,.39,35],['Calcio d’angolo','Defend a corner',3.8,1,.42,25],['Salvataggio sulla linea','Goal-line clearance',3,2,.65,11]]
export function plan(season){
 const me=season.club,week=season.weeks.length
 const pair=schedule[week].find(x=>x.includes(me)),[home,away]=pair,opp=me===home?away:home
 const r=rng(season.id+'-match-'+week)
 const pressure=teams[home].pressure,adjust=me===home?.25+pressure*.25:-pressure
 const lengths=[46+Math.floor(r()*5),47+Math.floor(r()*7)]
 const count=15+Math.floor(r()*6),events=[]
 const share=bound(.5+(teams[me].power-teams[opp].power)*.012+adjust*.09,.31,.69)
 for(let h=0;h<2;h++){
  const n=h?Math.floor(count/2):Math.ceil(count/2)
  for(let j=0;j<n;j++){
   const time=Math.floor((j+.42+r()*.45)*(lengths[h]-1)/n)
   const attack=r()<share,side=attack?me:opp,other=attack?opp:me
   let actor=player(r,me,attack)
   const [label,en,base,band,rate]=choose(r,attack?shots:actor===0?saves:blocks,x=>x[5])
   const setPiece=label==='Rigore'||label==='Para il rigore'?0:label==='Punizione'?1:-1
   const shooter=setPiece>=0?takers[side][setPiece]:attack?actor:player(r,opp,true)
   if(attack)actor=shooter
   const p=teams[me].xi[actor],stat=.55*(attack?p.atk:p.defense)+.45*p.avg
   const hard=teams[opp].power-adjust*5
   const stress=(hard-75)*.16+(75-stat)*.065
   const secs=bound(base+.07*(stat-75)-.12*(teams[opp].power-75)+adjust*1.6,1.8,7.5)
   const difficulty=bound(Math.round(band+stress+(r()-.5)*1.6),adjust<=-.75?1:0,3)
   const keeper=teams[other].xi[0].defense,finisher=teams[side].xi[shooter]
   const chance=rate===1?1:bound(rate+((finisher.avg+finisher.atk)/2-keeper)*.005,.08,.99)
   events.push({h,time,attack,actor,shooter,side,label,en,secs,difficulty,hard,chance,roll:r()})
  }
 }
 return {pair,me,opp,adjust,lengths,events}
}
export function question(event,pool,used){
 const {difficulty:d,hard,band}=event
 let bag=pool.filter(w=>!used.includes(w.id))
 if(!bag.length)bag=pool
 const fresh=bag.filter(w=>w.level===0)
 if(fresh.length)bag=fresh
 const weak=Math.random()<bound(.4+(hard-75)*.06+.12*(d-1),.1,.92)
 const sorted=shuffle(bag).sort((a,b)=>d===0?b.pct-a.pct:weak?a.pct-b.pct:0)
 const word=sorted[Math.floor(Math.random()*Math.ceil(sorted.length*.3))]
 const reverse=d>=2&&Math.random()<.5
 const similar=w=>w.tags.some(t=>word.tags.includes(t))
 const others=shuffle(pool.filter(w=>w.id!==word.id)).sort((a,b)=>d?+similar(b)-+similar(a):0)
 return {word,reverse,options:shuffle([word,...others.slice(0,1+2*d)])}
}
export const freshLive=()=>({n:0,h:0,time:0,goals:[],ids:[],xp:0,right:0,combo:0,peak:0,stops:[],plays:[]})
export function resolve(live,e,ok,word,delta){
 const goal=e.attack===ok&&e.roll<e.chance
 const finish=goal?[...live.goals,[e.side,e.shooter,e.h]]:live.goals
 const kind=goal?'goal':e.attack?(ok?'save':'miss'):ok&&e.actor!==0?'block':'save'
 const plays=[...live.plays,{side:e.side,shooter:e.shooter,actor:e.actor,kind,ok,minute:e.h*45+Math.min(45,e.time)+(e.time>45?'+'+(e.time-45):'')}]
 const combo=ok?live.combo+1:0
 return {...live,plays,n:live.n+1,time:e.time,goals:finish,ids:[...live.ids,word],xp:live.xp+delta,right:live.right+Number(ok),combo,peak:Math.max(live.peak,combo),
 stops:e.attack?live.stops:[...live.stops,goal?-1:ok?e.actor:0]}
}
export const score=(pair,goals)=>pair.map(t=>goals.filter(g=>g[0]===t).length)
function award(r,pair,goals,me,stops){
 const counts=score(pair,goals)
 const candidates=pair.flatMap((id,k)=>teams[id].xi.map((p,i)=>{
  let points=r()*1.6+(counts[k]>counts[1-k]?.8:0)+goals.filter(g=>g[0]===id&&g[1]===i).length*1.45
  if(!i&&!counts[1-k])points+=1.2
  if(id===me)points+=stops.filter(x=>x===i).length*.26
  return {id,i,points}
 }))
 const best=candidates.sort((a,b)=>b.points-a.points)[0]
 return [best.id,best.i]
}
export function report(pair,plays){
 const rows=pair.map(id=>({id,shots:0,target:0,saves:0,blocks:0,ratings:Array(11).fill(6)}))
 for(const {side,shooter,actor,kind,ok} of plays){
  const a=rows.find(x=>x.id===side),d=rows.find(x=>x.id!==side)
  a.shots++
  if(kind==='goal'||kind==='save')a.target++
  if(kind==='goal'){a.ratings[shooter]++;d.ratings[actor]-=.5}
  if(kind==='miss')a.ratings[shooter]-=.3
  if(kind==='block'){d.blocks++;d.ratings[actor]+=.3}
  if(kind==='save'){d.saves++;d.ratings[0]+=.5;if(!ok&&actor)d.ratings[actor]-=.2}
 }
 const ranked=rows.flatMap(x=>x.ratings.map((v,i)=>({id:x.id,i,v:+v.toFixed(1)}))).sort((a,b)=>b.v-a.v)
 return {rows,ranked,mvp:[ranked[0].id,ranked[0].i]}
}
export function results(season,live){
 const week=season.weeks.length
 return schedule[week].map(pair=>{
  const r=rng(season.id+'-sim-'+week+'-'+pair[0]),mine=pair.includes(season.club)
  const goals=mine?live.goals:[]
  if(!mine)pair.forEach((id,k)=>{
   const diff=teams[id].power-teams[pair[1-k]].power
   const expected=bound(1.24+diff*.094+(k?-.18:.18)*teams[pair[0]].pressure/.45,.32,3.3)
   for(let j=0;j<10;j++)if(r()<expected/10)goals.push([id,player(r,id,true),r()<.46?0:1])
  })
  if(mine)return {pair,goals,plays:live.plays,mvp:report(pair,live.plays).mvp}
  return {pair,goals,mvp:award(r,pair,goals,season.club,live.stops)}
 })
}
export function standings(weeks){
 const rows=teams.map((t,id)=>({id,p:0,w:0,d:0,l:0,gf:0,ga:0,points:0,players:t.xi.map((p,i)=>({id,i,name:p.player,goals:0,clean:0,mvp:0}))}))
 for(const week of weeks)for(const {pair,goals,mvp} of week){
  const count=score(pair,goals)
  pair.forEach((id,j)=>{
   const row=rows[id],a=count[j],b=count[1-j]
   row.p++;row.gf+=a;row.ga+=b
   if(a>b){row.w++;row.points+=3}else if(a===b){row.d++;row.points++}else row.l++
   if(!b)row.players[0].clean++
  })
  goals.forEach(([t,i])=>rows[t].players[i].goals++)
  rows[mvp[0]].players[mvp[1]].mvp++
 }
 return rows.sort((a,b)=>b.points-a.points||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.id-b.id)
}
