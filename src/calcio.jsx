import {useState,useEffect,useMemo,useRef,useLayoutEffect} from 'react'
import {ArrowLeft,Play,Pause,MapPin,Goal,Trophy} from 'lucide-react'
import {add} from './store'
import {uid,regularDelta,signed} from './model'
import {teams} from './serieA'
import {TagMenu} from './launcher'
import {takers,report as matchReport,plan,pitchPool,question,resolve,results,standings,schedule,score,freshLive} from './football'

function Badge({id}){
 const t=teams[id]
 return <b className="crest" style={{'--kit':t.color}}>{t.code}</b>
}
export function CalcioSetup({saves,all,tags,start}){
 const [slot,S]=useState(null),[id,I]=useState(0),[selected,set]=useState([]),[pending,D]=useState(null)
 const count=pitchPool(all,selected).length
 if(slot===null)return <><h2><Goal/> Calcio</h2><p>Choose a save · Serie A</p>
 {saves.map((save,i)=><div className="fcslot" key={i}>
 <small>SAVE 0{i+1}</small>
 {save?<><div className="row"><Badge id={save.club}/><b>{teams[save.club].name} · {save.weeks.length}/38</b></div>
 {pending===save.id?<><p>Delete this season permanently? Your vocabulary and XP will stay.</p><div className="row"><button onClick={()=>D(null)}>Cancel</button><button className="bad" onClick={()=>{add('start',{deleteSeason:save.id});D(null)}}>Confirm delete</button></div></>:
 <div className="row"><button className="primary" onClick={()=>start({i:22,saveId:save.id})}>{save.weeks.length===38?'Season results':'Resume season'}</button>
 <button className="bad" onClick={()=>D(save.id)}>Delete</button></div>}</>:
 <button className="wide" onClick={()=>{D(null);S(i)}}>New season</button>}</div>)}</>
 function enter(){
  const saveId=uid()
  add('start',{game:'Calcio',calcio:{id:saveId,slot,club:id,tags:selected}})
  start({i:22,saveId})
 }
 return <><button onClick={()=>S(null)}>← Saves</button><h2>New season · 0{slot+1}</h2>
 <label>Choose your club<select value={id} onChange={e=>I(+e.target.value)}>{teams.map((t,k)=><option value={k} key={k}>{t.name} · {t.power.toFixed(1)}</option>)}</select></label>
 <p>{teams[id].stadium} · 38 matches</p>
 <TagMenu {...{tags,selected,set}}/>
 {count<8&&<p className="bad">Choose at least 8 distinct words and translations. You have {count}.</p>}
 <button className="primary wide" disabled={count<8} onClick={enter}><Play/>Start season</button>
 <p>Two 45-second halves plus added time. +4 XP for a correct answer, −2 for a miss. Keepers can still save shots.</p></>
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
 return <><div className="fcnav">{['Goals','Clean sheets','POTM'].map((x,i)=>{const key=['goals','clean','mvp'][i];return <button key={x} className={stat===key?'on':''} onClick={()=>S(key)}>{x}</button>})}</div><div className="row">
 <select aria-label="Team" value={club} onChange={e=>C(+e.target.value)}><option value={-1}>All clubs</option>{teams.map((t,i)=><option key={i} value={i}>{t.name}</option>)}</select></div>
 {players.map(p=><div key={p.id+'-'+p.i} className={'fcstat '+(p.id===me?'mine':'')}><small>{teams[p.id].code}</small><span>{p.name}</span><b>{p[stat]}</b></div>)}</>
}
function Stats({pair,plays}){
 const {rows,ranked}=matchReport(pair,plays)
 return <><div className="fcbox">{[['Shots','shots'],['On target','target'],['Saves','saves'],['Blocks','blocks']].map(([name,key])=><div className="row spread" key={key}><b>{rows[0][key]}</b>{name}<b>{rows[1][key]}</b></div>)}</div>
 <details><summary>Match ratings</summary>{ranked.map(({id,i,v})=><div key={id+'-'+i} className="fcstat"><small>{teams[id].code}</small>{teams[id].xi[i].player}<b>{Math.min(10,v).toFixed(1)}</b></div>)}</details></>
}
function Summary({games,me}){
 const {goals,mvp,pair,plays}=games.find(g=>g.pair.includes(me))
 return <><h3><Trophy size={18}/> Player of the Match</h3><b className="lime">{teams[mvp[0]].xi[mvp[1]].player} · {teams[mvp[0]].code}</b>
 <p>{goals.length?goals.map(([id,i])=>teams[id].xi[i].player+' ('+teams[id].code+')').join(' · '):'No goals'}</p>
 {plays&&<Stats {...{pair,plays}}/>}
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
 if(playing&&!done)return <Match key={week} {...{pool,season}} leave={finished=>{P(false);if(finished){C(week);T(3)}}}/>
 const prev=chosen??week-1, report=season.reports?.[prev]
 const info=done?null:plan(season)
 const rival=info?.opp??schedule[37].find(p=>p.includes(me)).find(x=>x!==me)
 return <main className="fc">
 <div className="row spread"><button onClick={exit}><ArrowLeft size={17}/> Games</button><small>CALCIO　 /　 SERIE A</small></div>
 <div className="fcnav">{['Table','Lineup','Players','Results','Fixtures'].map((v,k)=><button key={v} className={tab===k?'on':''} onClick={()=>T(k)}>{v}</button>)}</div>
 {tab===3&&season.weeks[prev]&&<section style={{marginTop:16}}><small>FULL TIME · GIORNATA {prev+1}{report&&` · ${report.right}/${report.n} correct · ${signed(report.xp)} XP`}</small>
 <Scores games={season.weeks[prev].filter(g=>g.pair.includes(me))} me={me}/></section>}
 {tab===0&&<section className="fcintro"><div className="row spread"><div><small>{done?'SEASON COMPLETE':'GIORNATA '+(week+1)+' / 38'}</small><h1>{teams[me].name}</h1></div><Badge id={me}/></div>
 <b>#{pos}　·　{rows[pos-1].points} pts　·　{week} played</b>
 {done?<h2>🏆 {teams[rows[0].id].name} · Campioni</h2>:<>
 <h2>{info.pair.map(id=>teams[id].name).join('  v  ')}</h2>
 <div className="row"><MapPin size={16}/>{teams[info.pair[0]].stadium}</div>
 <p>{info.pair[0]===me?'Home':'Away'} · {info.adjust>0?'+':''}{info.adjust.toFixed(2)}s per question · Opponent {teams[info.opp].power.toFixed(1)}</p>
 <button className="wide primary" disabled={pool.length<8} onClick={()=>P(true)}><Play/>{season.live?'Resume match':'Kick off'}</button>
 {pool.length<8&&<p className="bad">Need 8 eligible words. Change tags in Lineup or add vocabulary.</p>}</>}
 </section>}
 {tab===0&&<Table rows={rows} me={me}/>}
 {tab===1&&<><h3>{teams[me].name}</h3>
 <Pitch me={me} opp={rival} lineup/>
 <h3>{teams[rival].name}</h3>
 <p>PK · Penalties　 FK · Free kicks　 Number · Overall</p>
 <TagMenu {...{tags,selected,set}}/></>}
 {tab===2&&<Players rows={rows} me={me}/>}
 {tab===3&&(week?<><select aria-label="Matchday" value={prev} onChange={e=>C(+e.target.value)}>{season.weeks.map((_,j)=><option value={j} key={j}>Giornata {j+1}</option>)}</select>
 <Summary games={season.weeks[prev]} me={me}/></>:<p>Results will appear after your first match.</p>)}
 {tab===4&&schedule.map((list,j)=>{
 const pair=list.find(pair=>pair.includes(me)),match=season.weeks[j]?.find(g=>g.pair.includes(me))
 return <div className={'fcstat '+(week===j?'mine':'')} key={j}><small>{j+1}</small><span>{teams[pair.find(id=>id!==me)].name} · {pair[0]===me?'H':'A'}<small style={{display:'block'}}>{teams[pair[0]].stadium}</small></span><b>{match?score(pair,match.goals)[pair[0]===me?0:1]+'–'+score(pair,match.goals)[pair[0]===me?1:0]:'—'}</b></div>
 })}
 </main>
}
function surname(name){
 return name.match(/(?:^| )((?:(?:de|van der|da|kolo|floriani|nicolussi) )?[^ ]+)$/i)[1]
}
function positions(id){
 const group=[[],[],[],[],[]]
 teams[id].xi.forEach((p,i)=>group[!i?0:/^D[CLR]$/.test(p.pos)?1:p.pos.startsWith('AM')?3:p.pos.startsWith('F')?4:2].push(i))
 const lines=group.filter(a=>a.length)
 if(group[4].length===3)group[4].splice(1,0,group[4].pop())
 const xy=[]
 lines.forEach((line,k)=>line.forEach((i,j)=>xy[i]=[(j+.5)*100/line.length,5+k*39/(lines.length-1)]))
 return xy
}
function Pitch({me,opp,lineup=false,time=0,event}){
 const dots=useMemo(()=>[me,opp].flatMap((id,n)=>positions(id).map(([x,y],i)=>({id,i,x:n?100-x:x,y:n?100-y:y}))),[me,opp])
 const target=event?event.actor:[0,2,5,8,15,17,20,12,6,10,11,14,18,21,3,7][Math.floor(time*1.3)%16]
 const point=({x,y})=>({left:(lineup?x:y)+'%',top:(lineup?y:x)+'%'})
 return <div className={lineup?'fcfield vertical':'fcfield'}>
 <div className="fcmarks"><i/><i/></div>
 {dots.map(({id,i,x,y},k)=>{
 const p=teams[id].xi[i],badges=takers[id].map((a,b)=>a===i?(b?'FK':'PK'):null).filter(Boolean)
 return <div key={k} style={{...point({x,y}),'--kit':teams[id].color}} className={'fcdot'+(event&&k===target?' lit':'')} title={p.player}>
 {lineup&&<><b>{Math.round(p.avg)}</b><span>{surname(p.player)}</span>{badges.length>0&&<em>{badges.join('·')}</em>}</>}
 </div>})}
 {!lineup&&<div className="fcball" style={point(dots[target])}>⚽</div>}
 </div>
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
  const play=next.plays.at(-1),keeper=ev.attack?opp:me
  const total=goal?standings(season.weeks).find(x=>x.id===ev.side).players[ev.shooter].goals+next.goals.filter(g=>g[0]===ev.side&&g[1]===ev.shooter).length:0
  const label={goal:'GOL!',save:'SAVED!',miss:'MISSED!',block:'BLOCKED!'}[play.kind]
  const who=goal?teams[ev.side].xi[ev.shooter].player+' · '+total+' this season':play.kind==='save'?teams[keeper].xi[0].player:teams[me].xi[ev.actor].player
  M({ok,delta,label,goal,who,side:ev.side})
  add('attempt',{game:'Calcio',roundId,word:q.word.id,ok,delta,regular:true,weightXP:4,direction:q.reverse?'en-it':'it-en',combo:next.combo,football:{id,week,live:next}})
  L(next);F('feedback')
 }
 useEffect(()=>{
  if(phase==='intro'){
   const timeout=setTimeout(()=>{lock.current=false;end.current=Date.now()+ev.secs*1000;R(ev.secs*1000);F('ask')},1500)
   return ()=>clearTimeout(timeout)
  }
  if(phase==='feedback'){
   const timeout=setTimeout(()=>{Q(null);F('run')},2000)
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
    Q(question(ev,pool,live.ids));F('intro')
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
 const focus=phase==='intro'||phase==='ask'||phase==='feedback',event=events[live.n-Number(phase==='feedback')]
 const minute=(h+1)*45
 const clock=t>=45?minute+'+'+Math.floor(t-45):h*45+Math.floor(t)
 return <main className="fc fcmatch">
 <div className="row spread"><button aria-label="Pause match" disabled={phase!=='run'} onClick={()=>F('pause')}><Pause size={18}/></button><small>{teams[pair[0]].stadium}</small><b>{clock}′</b></div>
 <div className="fcscore">{pair.map((team,j)=><div key={team}><Badge id={team}/><span>{teams[team].name}</span></div>)}<strong>{count.join(' – ')}</strong></div>
 <Pitch time={t} me={me} opp={opp} event={focus?event:null}/>
 {phase==='intro'&&<section className="fcwait" role="status"><small>{ev.attack?'ATTACCO':'DIFESA'} · {ev.label}</small><h2>{surname(teams[me].xi[ev.actor].player)} · {ev.en}</h2>{!ev.attack&&<p>Against {teams[opp].xi[ev.shooter].player}</p>}</section>}
 {phase==='run'&&<div className="fcwait"><small>{h?'SECONDO TEMPO':'PRIMO TEMPO'}　·　+{lengths[h]-45}′</small><h2>{msg? 'In gioco' : 'Calcio d’inizio'}</h2><p>{signed(live.xp)} XP</p>
 {live.plays.slice(-3).reverse().map(({side,shooter,minute,kind},i)=><div key={i}><small>{minute}′ · {teams[side].code} · {surname(teams[side].xi[shooter].player)} · {{goal:'Goal',miss:'Wide',save:'Shot saved',block:'Blocked'}[kind]}</small></div>)}</div>}
 {phase==='ask'&&<section className="fcask">
 <div className="row spread"><b className={ev.attack?'lime':'fcblue'}>{ev.attack?'ATTACCO':'DIFESA'} · {teams[me].xi[ev.actor].player}</b><strong>{(remaining/1000).toFixed(1)}s</strong></div>
 <small>{ev.label} · {ev.en}</small>
 <div className="fctime"><i style={{width:100*remaining/(ev.secs*1000)+'%'}}/></div>
 <h2>{q.reverse?q.word.en:q.word.it}</h2>
 <div className="fcanswers">{q.options.map((v,i)=><button key={v.id} onClick={()=>answer(i)}><small>{i+1}</small>{q.reverse?v.it:v.en}</button>)}</div>
 </section>}
 {phase==='feedback'&&<section className="fcwait" role="status"><b className={msg.ok?'lime':'bad'}>{msg.ok?'Correct':'Miss'} · {signed(msg.delta)} XP</b>
 <h2 className={'fcshout '+(msg.ok?'lime':'bad')}>{msg.label}</h2><b>{msg.goal?teams[msg.side].code+' · ':''}{msg.who}</b><p>{q.word.it} · {q.word.en}</p></section>}
 {phase==='half'&&<><h2>Intervallo · Half-time</h2><p>{live.right}/{live.n} correct · {signed(live.xp)} XP</p>
 <button className="wide primary" onClick={nextHalf}>Second half</button><button className="wide" onClick={save}>Save &amp; exit</button>
 <Stats pair={pair} plays={live.plays}/>
 {live.goals.map(([id,i],k)=><p key={k}>⚽ {teams[id].code} · {teams[id].xi[i].player}</p>)}
 <h3>Other scores</h3><Scores half me={me} games={results(season,live).filter(g=>!g.pair.includes(me))}/></>}
 {(phase==='pause'||phase==='short')&&<><h2>{phase==='pause'?'Paused':'Choose 8 eligible words to resume'}</h2>
 {phase==='pause'&&<button className="wide primary" onClick={()=>F('run')}>Continue</button>}
 <button className="wide" onClick={save}>Save &amp; exit</button></>}
 </main>
}
