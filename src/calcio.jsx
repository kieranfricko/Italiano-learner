import {useState,useEffect,useMemo,useRef,useLayoutEffect} from 'react'
import {ArrowLeft,Play,Pause,MapPin,Goal,Trophy} from 'lucide-react'
import {add} from './store'
import {uid,regularDelta,signed} from './model'
import {teams} from './serieA'
import {TagMenu} from './launcher'
import {plan,pitchPool,question,resolve,results,standings,schedule,score,freshLive} from './football'

function Badge({id}){
 const t=teams[id]
 return <b className="crest" style={{'--kit':t.color}}>{t.code}</b>
}
export function CalcioSetup({season,all,tags,start}){
 const [id,I]=useState(season?.club??0),[selected,set]=useState(season?.tags??[])
 const team=teams[id],count=pitchPool(all,selected).length
 function enter(){
  if(!season)add('start',{game:'Calcio',calcio:{id:uid(),club:id,tags:selected}})
  start({i:22})
 }
 return <><h2><Goal/> Calcio</h2>
 <button className="primary wide" disabled={!season&&count<8} onClick={enter}><Play/>{!season?'Start season':season.weeks.length===38?'Season results':'Resume season'}</button>
 <p>Serie A · 38 matches · 45 seconds per half plus added time. The match clock stops for each question.</p>
 {!season&&<label>Choose your club<select value={id} onChange={e=>I(+e.target.value)}>{teams.map((t,k)=><option value={k} key={k}>{t.name} · {t.power.toFixed(1)}</option>)}</select></label>}
 <div className="row"><Badge id={id}/><div><b>{team.name}</b><small style={{display:'block'}}>{team.stadium} · {season?.weeks.length||0}/38</small></div></div>
 {!season&&<><TagMenu {...{tags,selected,set}}/>{count<8&&<p className="bad">Choose at least 8 distinct words and translations. You have {count}.</p>}</>}
 <p>Translate Italian into English or the other way around. +4 XP for a correct answer, −2 for a miss. A keeper can still save a shot. A stronger opponent gives you less time and more weak words.</p>
 <small>One season with a fixed starting XI. Your club stays the same for all 38 matches.</small></>
}
function Scores({games,me,half=false}){
 return games.map(({pair,goals})=><div className={'fcrow '+(pair.includes(me)?'mine':'')} key={pair[0]}>
 <span>{teams[pair[0]].name}</span><b>{score(pair,half?goals.filter(g=>g[2]===0):goals).join(' – ')}</b><span>{teams[pair[1]].name}</span></div>)
}
function Table({rows,me}){
 return <div><div className="fcstanding"><span>#</span><span>Club</span><span>W</span><span>D</span><span>L</span><span>GD</span><span>Pts</span></div>
 {rows.map((r,k)=><div key={r.id} className={'fcstanding '+(r.id===me?'mine':'')}><b>{k+1}</b><span>{teams[r.id].name}</span>{[r.w,r.d,r.l,signed(r.gf-r.ga),r.points].map((v,i)=><b key={i}>{v}</b>)}</div>)}
 <p>3 points for a win, 1 for a draw. Ties use goal difference, then goals scored.</p></div>
}
function Players({rows,me}){
 const [stat,S]=useState('goals'),[club,C]=useState(-1)
 const players=rows.flatMap(r=>r.players).filter(p=>(club===-1||p.id===club)&&(stat!=='clean'||p.i===0)).sort((a,b)=>b[stat]-a[stat]||a.name.localeCompare(b.name))
 return <><div className="row"><select aria-label="Statistic" value={stat} onChange={e=>S(e.target.value)}><option value="goals">Goals</option><option value="clean">Clean sheets</option><option value="mvp">Player of the Match</option></select>
 <select aria-label="Team" value={club} onChange={e=>C(+e.target.value)}><option value={-1}>All clubs</option>{teams.map((t,i)=><option key={i} value={i}>{t.name}</option>)}</select></div>
 {players.map(p=><div key={p.id+'-'+p.i} className={'fcstat '+(p.id===me?'mine':'')}><small>{teams[p.id].code}</small><span>{p.name}</span><b>{p[stat]}</b></div>)}</>
}
function XI({id}){
 return <details className="fcxi"><summary>{teams[id].name} · Starting XI</summary>
 <div><b>Pos</b><b>Player</b><b>ATK</b><b>DEF</b><b>AVG</b></div>
 {teams[id].xi.map(p=><div key={p.player}><small>{p.pos}</small><span>{p.player}</span><b>{p.atk}</b><b>{p.defense}</b><b>{p.avg}</b></div>)}
 <p>Custom attack and defense scores based on FC 27. Keeper attack measures distribution.</p></details>
}
function Summary({games,me}){
 const {goals,mvp}=games.find(g=>g.pair.includes(me))
 return <><h3><Trophy size={18}/> Player of the Match</h3><b className="lime">{teams[mvp[0]].xi[mvp[1]].player} · {teams[mvp[0]].code}</b>
 <p>{goals.length?goals.map(([id,i])=>teams[id].xi[i].player+' ('+teams[id].code+')').join(' · '):'No goals'}</p>
 <Scores games={games} me={me}/></>
}
export function Calcio({season,all,tags,exit}){
 const [tab,T]=useState(0),[playing,P]=useState(false),[chosen,C]=useState(null)
 const [selected,set]=useState(season?.tags||[])
 const week=season?.weeks.length??0,me=season?.club,done=week===38
 const rows=useMemo(()=>standings(season?.weeks||[]),[week,season?.id])
 const pool=useMemo(()=>pitchPool(all,selected),[all,selected])
 useLayoutEffect(()=>{window.scrollTo(0,0)},[tab,playing,week])
 if(!season)return <button onClick={exit}>Games</button>
 const pos=rows.findIndex(r=>r.id===me)+1
 if(playing&&!done)return <Match key={week} {...{pool,season}} leave={finished=>{P(false);if(finished){C(week);T(2)}}}/>
 const prev=chosen??week-1, report=season.reports?.[prev]
 const info=done?null:plan(season)
 return <main className="fc">
 <div className="row spread"><button onClick={exit}><ArrowLeft size={17}/> Games</button><small>CALCIO　 /　 SERIE A</small></div>
 {tab===2&&season.weeks[prev]&&<section style={{marginTop:16}}><small>FULL TIME · GIORNATA {prev+1}{report&&` · ${report.right}/${report.n} correct · ${signed(report.xp)} XP`}</small>
 <Scores games={season.weeks[prev].filter(g=>g.pair.includes(me))} me={me}/></section>}
 <section className="fcintro"><div className="row spread"><div><small>{done?'SEASON COMPLETE':'GIORNATA '+(week+1)+' / 38'}</small><h1>{teams[me].name}</h1></div><Badge id={me}/></div>
 <b>#{pos}　·　{rows[pos-1].points} pts　·　{week} played</b>
 {done?<h2>🏆 {teams[rows[0].id].name} · Campioni</h2>:<>
 <h2>{info.pair.map(id=>teams[id].name).join('  v  ')}</h2>
 <div className="row"><MapPin size={16}/>{teams[info.pair[0]].stadium}</div>
 <p>{info.pair[0]===me?'Home':'Away'} · {info.adjust>0?'+':''}{info.adjust.toFixed(2)}s per question · Opponent {teams[info.opp].power.toFixed(1)}</p>
 <button className="wide primary" disabled={pool.length<8} onClick={()=>P(true)}><Play/>{season.live?'Resume match':'Kick off'}</button>
 {pool.length<8&&<p className="bad">Need 8 eligible words. Change tags or add vocabulary.</p>}</>}
 </section>
 <div className="fcnav">{['Table','Players','Results','Fixtures'].map((v,k)=><button key={v} className={tab===k?'on':''} onClick={()=>T(k)}>{v}</button>)}</div>
 {tab===0&&<>{!done&&<><TagMenu {...{tags,selected,set}}/><XI id={me}/><XI id={info.opp}/></>}<Table rows={rows} me={me}/></>}
 {tab===1&&<Players rows={rows} me={me}/>}
 {tab===2&&(week?<><select aria-label="Matchday" value={prev} onChange={e=>C(+e.target.value)}>{season.weeks.map((_,j)=><option value={j} key={j}>Giornata {j+1}</option>)}</select>
 <Summary games={season.weeks[prev]} me={me}/></>:<p>Results will appear after your first match.</p>)}
 {tab===3&&schedule.map((list,j)=>{
 const pair=list.find(pair=>pair.includes(me)),match=season.weeks[j]?.find(g=>g.pair.includes(me))
 return <div className={'fcstat '+(week===j?'mine':'')} key={j}><small>{j+1}</small><span>{teams[pair.find(id=>id!==me)].name} · {pair[0]===me?'H':'A'}<small style={{display:'block'}}>{teams[pair[0]].stadium}</small></span><b>{match?score(pair,match.goals)[pair[0]===me?0:1]+'–'+score(pair,match.goals)[pair[0]===me?1:0]:'—'}</b></div>
 })}
 </main>
}
function Pitch({time,focus,pair,side}){
 const x=focus?(side===pair[0]?87:13):50+Math.sin(time*.94)*27+Math.sin(time*2.51)*11
 const y=focus?50:50+Math.sin(time*1.64)*31
 return <div className="fcpitch" aria-hidden="true"><svg viewBox="0 0 320 130" preserveAspectRatio="none">
 <g fill="none" stroke="white" strokeOpacity=".64"><rect x="7" y="6" width="306" height="118"/><path d="M160 6V124M7 26H52V104H7M313 26H268V104H313M7 47H24V83H7M313 47H296V83H313M52 49Q67 65 52 81M268 49Q253 65 268 81M7 54H1V76H7M313 54H319V76H313"/><circle cx="160" cy="65" r="20"/></g>
 <g fill="white">{[38,160,282].map(x=><circle key={x} cx={x} cy="65" r="1.7"/>)}</g></svg>
 <span style={{left:x+'%',top:y+'%'}}>⚽</span></div>
}
function Match({season,pool,leave}){
 const [game]=useState(()=>plan(season)),{pair,me,opp,lengths,events}=game
 const [live,L]=useState(season.live||freshLive),[phase,F]=useState('run'),[t,T]=useState(live.time),[q,Q]=useState(null),[msg,M]=useState(null)
 const [remaining,R]=useState(0),lock=useRef(false),end=useRef(0)
 const h=live.h,ev=events[live.n],count=score(pair,live.goals)
 const week=season.weeks.length,id=season.id,roundId=id+'-'+week
 function checkpoint(v){add('start',{game:'Calcio',football:{id,week,live:v}})}
 function save(){checkpoint({...live,time:t});leave(false)}
 function nextHalf(){
  const next={...live,h:1,time:0}
  checkpoint(next);L(next);T(0);F('run')
 }
 function finish(){
  const games=results(season,live)
  add('record',{game:'Calcio',roundId,count:live.n,score:live.right,xp:live.xp,combo:live.peak,seconds:lengths[0]+lengths[1],football:{id,week,live,results:games}})
  leave(true)
 }
 function answer(i){
  if(lock.current||phase!=='ask')return
  lock.current=true
  const ok=Date.now()<end.current&&q.options[i]?.id===q.word.id
  const delta=regularDelta(pool.find(p=>p.id===q.word.id)||q.word,ok?4:-2)
  const next=resolve(live,ev,ok,q.word.id,delta)
  const goal=next.goals.length>live.goals.length
  const label=goal?'GOL! · '+teams[ev.side].xi[ev.shooter].player:ev.attack?(ok?'Parata!':'Fuori!'):ok?'Pericolo evitato!':'Salva il portiere!'
  M({ok,delta,label,goal,side:ev.side})
  add('attempt',{game:'Calcio',roundId,word:q.word.id,ok,delta,regular:true,weightXP:4,direction:q.reverse?'en-it':'it-en',combo:next.combo,football:{id,week,live:next}})
  L(next);F('feedback')
 }
 useEffect(()=>{
  if(phase==='feedback'){
   const timeout=setTimeout(()=>{Q(null);F('run')},1350)
   return ()=>clearTimeout(timeout)
  }
  if(phase==='ask'){
   const tick=()=>{const left=Math.max(0,end.current-Date.now());R(left);if(!left)answer(-1)}
   const key=e=>{if(!e.repeat&&/^[1-8]$/.test(e.key)&&+e.key<=q.options.length)answer(+e.key-1)}
   const timer=setInterval(tick,40);window.addEventListener('keydown',key)
   return ()=>{clearInterval(timer);window.removeEventListener('keydown',key)}
  }
  if(phase!=='run')return
  const start=Date.now(),offset=t
  const timer=setInterval(()=>{
   const now=offset+(Date.now()-start)/1000
   if(ev?.h===h&&now>=ev.time){
    clearInterval(timer);T(ev.time)
    if(pool.length<8){F('short');return}
    Q(question(ev,pool,live.ids));lock.current=false;end.current=Date.now()+ev.secs*1000;R(ev.secs*1000);F('ask')
   }else if(now>=lengths[h]){
    clearInterval(timer);T(lengths[h])
    if(h===0){checkpoint({...live,time:lengths[h]});F('half')}
    else finish()
   }else T(now)
  },80)
  function hide(){if(document.hidden)F('pause')}
  document.addEventListener('visibilitychange',hide)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',hide)}
 },[phase,live])
 const focus=phase==='ask'||phase==='feedback',event=events[live.n-Number(phase==='feedback')]
 const minute=(h+1)*45
 const clock=t>=45?minute+'+'+Math.floor(t-45):h*45+Math.floor(t)
 return <main className="fc fcmatch">
 <div className="row spread"><button aria-label="Pause match" disabled={phase!=='run'} onClick={()=>F('pause')}><Pause size={18}/></button><small>{teams[pair[0]].stadium}</small><b>{clock}′</b></div>
 <div className="fcscore">{pair.map((team,j)=><div key={team}><Badge id={team}/><span>{teams[team].name}</span></div>)}<strong>{count.join(' – ')}</strong></div>
 <Pitch time={t} focus={focus} pair={pair} side={event?.side}/>
 {phase==='run'&&<div className="fcwait"><small>{h?'SECONDO TEMPO':'PRIMO TEMPO'}　·　+{lengths[h]-45}′</small><h2>{msg?.label||'Calcio d’inizio'}</h2><p>{live.n}/{events.length} scenarios · {signed(live.xp)} XP</p></div>}
 {phase==='ask'&&<section className="fcask">
 <div className="row spread"><b className={ev.attack?'lime':'fcblue'}>{ev.attack?'ATTACCO':'DIFESA'} · {teams[me].xi[ev.actor].player}</b><strong>{(remaining/1000).toFixed(1)}s</strong></div>
 <small>{ev.label} · {ev.en}</small>
 <div className="fctime"><i style={{width:100*remaining/(ev.secs*1000)+'%'}}/></div>
 <h2>{q.reverse?q.word.en:q.word.it}</h2>
 <div className="fcanswers">{q.options.map((v,i)=><button key={v.id} onClick={()=>answer(i)}><small>{i+1}</small>{q.reverse?v.it:v.en}</button>)}</div>
 </section>}
 {phase==='feedback'&&<section className="fcwait" role="status"><b className={msg.ok?'lime':'bad'}>{msg.ok?'Correct':'Miss'} · {signed(msg.delta)} XP</b>
 <h2>{msg.label}</h2><p>{q.word.it} · {q.word.en}</p></section>}
 {phase==='half'&&<><h2>Intervallo · Half-time</h2><p>{live.right}/{live.n} correct · {signed(live.xp)} XP</p>
 <button className="wide primary" onClick={nextHalf}>Second half</button><button className="wide" onClick={save}>Save &amp; exit</button>
 <h3>Other scores</h3><Scores half me={me} games={results(season,live).filter(g=>!g.pair.includes(me))}/></>}
 {(phase==='pause'||phase==='short')&&<><h2>{phase==='pause'?'Paused':'Choose 8 eligible words to resume'}</h2>
 {phase==='pause'&&<button className="wide primary" onClick={()=>F('run')}>Continue</button>}
 <button className="wide" onClick={save}>Save &amp; exit</button></>}
 </main>
}
