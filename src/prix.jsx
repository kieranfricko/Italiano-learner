import {useState,useLayoutEffect} from 'react'
import {Flag,ArrowLeft,Trophy,Play} from 'lucide-react'
import {add} from './store'
import {games,eligible} from './model'
import {distinctWords} from './arcade'
import {newCup,standings,race,names} from './competition'
function entrants(all,tags){
 return distinctWords(all.filter(w=>!tags.length||w.tags.some(t=>tags.includes(t))))
}
export function CupSetup({all,tags,cup,start}){
 const [sel,S]=useState(cup?.tags||[])
 const valid=entrants(all,sel).length>=10
 function play(){
  const gp=cup||newCup(sel)
  if(!cup)add('start',{game:games[20],gp})
  start({i:20,gp})
 }
 return <><h2><Flag/>Arcade Grand Prix</h2>
 <button className="primary wide" disabled={!valid&&!cup} onClick={play}><Play/>{cup?'Resume Grand Prix':'Play game'}</button>
 <p>Five events · 14 simulated opponents · Up to 10 questions each. Most correct wins each event. Faster time breaks ties. Standings save after each event.</p>
 <small>Points by place · 25 / 20 / 16 / 13 / 11 / 10 / 9 / 8 / 7 / 6 / 5 / 4 / 3 / 2 / 1. Overall ties use wins, then latest finish.</small>
 {!cup&&<><h3>Choose tags</h3><div className="chips"><button className={!sel.length?'on':''} onClick={()=>S([])}>All words</button>
 {Object.entries(tags).filter(([,t])=>!t.hidden).map(([id,t])=><button key={id} className={sel.includes(id)?'on':''} onClick={()=>S(sel.includes(id)?sel.filter(x=>x!==id):[...sel,id])}>{t.name}</button>)}</div></>}
 {!valid&&<p className="bad">You need 10 words with distinct translations.</p>}</>
}
function Driver({d}){
 const j=names.indexOf(d.name)+1
 const hair=['#372021','#66362a','#261a22','#d69338','#482f29'][j%5],skin=['#f5bf94','#dd9566','#fbd3b1','#c78460'][j%4]
 const long=['Maria','Rosa','Angela','Anna'].includes(d.name)
 return <svg className="driver" viewBox="0 0 40 40" aria-hidden="true">
 <circle cx="20" cy="20" r="20" fill={'hsl('+j*133+' 55% 77%)'}/>
 <path fill={hair} d={long?'M5 32Q4 15 9 9Q20 -2 31 9Q36 13 35 32Z':'M8 20Q4 3 20 4Q36 4 32 20Z'}/>
 <path fill={'hsl('+j*139+' 61% 40%)'} d="M5 40Q8 27 20 27T35 40"/>
 <rect x="9" y="7" width="22" height="24" rx="10" fill={skin}/>
 <path fill={hair} d={j%2?'M8 18Q6 4 20 4T32 18L24 10Q16 17 8 18':'M8 17Q5 3 21 4Q33 4 32 17L17 11Z'}/>
 <circle cx="16" cy="19" r="1.45"/><circle cx="24" cy="19" r="1.45"/>
 <path d="M17 24Q20 27 23 24" fill="none" stroke="#883f36" strokeWidth="1.4" strokeLinecap="round"/>
 {j%4===2&&<path d="M10 17H30M12 17V22H19V17M21 17V22H28V17" fill="none" stroke="#322339"/>}
 </svg>
}
export function Prix({config,all,exit,Game,records,attempts}){
 const [gp,G]=useState(config.gp),[stage,P]=useState(null)
 const next=gp.rounds.length,done=next===5,rows=standings(gp),i=gp.races[next]
 const pool=entrants(all,gp.tags)
 useLayoutEffect(()=>{window.scrollTo(0,0)},[next,stage])
 function launch(){
  add('start',{game:games[i]})
  P({i,pool:eligible(pool,10,false),rev:false,gp:true})
 }
 function finish(result){
  const updated=race(gp,result),ranking=standings(updated)
  const me=ranking.find(x=>x.me),place=ranking.indexOf(me)+1
  const final=updated.rounds.length===5
  add(final?'record':'start',{game:games[20],gp:updated,roundId:gp.id,score:me.total,place,wins:me.wins,seconds:0,ms:0,xp:0,count:5})
  G(updated);P(null)
 }
 if(stage)return <Game config={stage} attempts={attempts} records={records} all={all} exit={()=>P(null)} onRace={finish}/>
 const me=rows.find(d=>d.me)
 return <div className="prix">
 <div className="row spread game-top"><button onClick={exit}><ArrowLeft/>{done?'Done':'Games'}</button><b>Grand Prix · {next}/5</b></div>
 <div className="race-header">
 <small>{done?'FINAL STANDINGS':next?games[gp.races[next-1]].toUpperCase()+' · RESULTS':'SINGLE PLAYER · 14 BOTS'}</small>
 <h1>{done?rows[0].me?'Campione!':rows[0].name+' wins!':next?'You placed #'+me.last.place:'Starting grid'}</h1>
 {done?<div className="podium">{[1,0,2].map(j=><div key={j}><Driver d={rows[j]}/>{rows[j].name}<b>{j+1}</b></div>)}</div>:<>
 <button className="wide primary" disabled={pool.length<10} onClick={launch}><Flag/>Round {next+1} · {games[i]}</button>
 {pool.length<10&&<p>Restore 10 eligible words or retire from this cup.</p>}
 {i===11&&<p>Traffic Control · Dodge, then translate. First mistake or 10 km ends this event for each driver.</p>}
 <div className="circuit">{gp.races.map((k,j)=><span key={k} className={j===next?'lime':''}>{j<next?'✓ ':''}{games[k]}</span>)}</div></>}
 </div>
 <div className="stand-row labels"><span>#</span><span>Driver</span><span>Finish</span><span>Right</span><span>Time</span><span>Pts</span></div>
 {rows.map((d,j)=><div className={'stand-row '+(d.me?'human':'')} key={d.name}>
 <b>{j+1}</b><span><Driver d={d}/>{d.name}</span>
 <span>{d.last?'#'+d.last.place:'—'}</span><span>{d.last?d.last.score+'/10':'—'}</span>
 <span className="race-time">{d.last?(d.last.ms/1000).toFixed(3)+'s':'—'}</span>
 <b>{d.total}{d.last&&<small>+{d.last.points}</small>}</b></div>)}
 {next>0&&<small className="race-note">Finish, right and time are for the last event. Faster times break ties on correct answers.</small>}
 {!done&&<button className="wide" onClick={()=>{if(confirm('Retire from this Grand Prix? You keep your word XP.')){add('start',{retire:gp.id});exit()}}}>Retire from cup</button>}
 </div>
}
