import {useEffect,useState,useRef} from 'react'
import {ArrowLeft,Delete,Search,LetterText,Play,CheckCircle2} from 'lucide-react'
import {games,uid,regularDelta,day,date} from './model'
import {timer,topFive} from './arcade'
import {add} from './store'
import {fold,poolFor,deckFor,line,clues,keyFor} from './puzzles'

export function DailyCards({open,daily,today}){
 return <div className="dailies">{[16,17].map(i=>{
 const r=daily[keyFor(i,today)],Icon=i===16?LetterText:Search
 return <button className={'day-card daily'+i} key={i} onClick={()=>open({game:i})}>
  <Icon/><span><small>DAILY · {i===16?'6 GUESSES':'12 WORDS'}</small><strong>{games[i]}</strong>
  <b>{r?.done?<><CheckCircle2 size={15}/> Played today · {i===17?timer(r.ms):r.win?r.moves.length+'/6':'Unsolved'}</>:r?'Resume · '+r.moves.length+(i===16?' guesses':' found'):'Not played today →'}</b></span>
 </button>})}</div>
}
function Summary({i,records}){
 const list=records.filter(r=>r.game===games[i]&&r.done).sort((a,b)=>b.dailyKey.localeCompare(a.dailyKey))
 if(i===17)return <><h3>Fastest five · {list.length} completed</h3>{topFive(records,i).map(r=><p className="row spread" key={r.dailyKey}>{date(r.at)}<b>{timer(r.ms)}</b></p>)}</>
 const wins=list.filter(r=>r.win)
 const days=wins.map(r=>Date.parse(r.dailyKey.slice(3))/86400000)
 let longest=0,run=0,current=0
 days.forEach((v,k)=>{
  run=days[k-1]===v+1?run+1:1
  longest=Math.max(run,longest)
  if(run===k+1)current=run
 })
 if(!list[0]?.win||Date.parse(day())/86400000-days[0]>1)current=0
 return <div className="d-summary"><h3>Daily stats</h3><div>{[['Played',list.length],['Win rate',list.length?Math.round(100*wins.length/list.length)+'%':'—'],['Streak',current],['Best',longest]].map(([k,v])=><span key={k}><b>{v}</b>{k}</span>)}</div>
 <h3>Guess distribution · {wins.length?(wins.reduce((n,r)=>n+r.moves.length,0)/wins.length).toFixed(1):'—'} avg</h3>
 {[1,2,3,4,5,6].map(n=>{const total=wins.filter(r=>r.moves.length===n).length;return <div className="dist" key={n}>{n}<b style={{width:90*total/(wins.length||1)+'%'}}>{total}</b></div>})}
 {!!list.length&&<details><summary>Daily results</summary>{list.map(r=><p key={r.dailyKey}>{r.dailyKey.slice(3)} · {r.win?r.moves.length+'/6':'Missed'} · {r.it} — {r.en}</p>)}</details>}</div>
}
export function DailySetup({m,all,daily,today,records,start}){
 const i=m.game,isWord=i===16,dailyKey=keyFor(i,today),r=daily[dailyKey],pool=poolFor(all),min=isWord?1:12
 function play(){
  if(day()!==today)return
  if(r)return start(r)
  const d={...deckFor(pool,dailyKey),game:games[i],i,dailyKey,roundId:uid(),moves:[],begin:Date.now()}
  add('start',d);start(d)
 }
 return <><h2>{games[i]}</h2>
 <button className="primary wide" disabled={!r&&pool.length<min} onClick={play}><Play/>{r?.done?'View results':r?'Resume game':'Play game'}</button>
 {!r&&pool.length<min&&<p className="bad">Need {min} distinct Italian {isWord?'word':'words'} with 3–12 letters. You have {pool.length}.</p>}
 {r?.done?<p>Played today · {isWord?r.it+' — '+r.en:timer(r.ms)}</p>:<p>{isWord?'Guess one Italian word in six tries. Any letters count. Accents are optional. Earn up to 10 mastery points, capped at 90%.':'Drag across 12 Italian words in any direction. Accents are simplified. The clock keeps running if you leave. No XP.'}</p>}
 <small>One play per day · Resets at local midnight</small>
 <Summary {...{i,records}}/></>
}
export function DailyGame({daily,today,config,all,exit,records}){
 const r=daily[config.dailyKey]||config,i=r.i,guess=i===16
 const locked=useRef(null)
 function move(value){
  if(r.done||day()!==today||locked.current===r)return
  locked.current=r
  const moves=r.moves.concat([value])
  const win=guess?value===fold(r.it):moves.length===12
  if(!win&&(!guess||moves.length<6))return add('start',{...r,moves})
  const w=all.find(w=>w.id===r.word)
  const xp=guess&&win&&w?regularDelta(w,10):0,ms=Date.now()-r.begin
  add('record',{...r,moves,ms,seconds:Math.round(ms/1000),done:true,win,xp,count:moves.length,score:guess?win?7-moves.length:0:12})
  window.scrollTo(0,0)
 }
 return <div className="game daily-play">
 <div className="row spread game-top"><button onClick={exit}><ArrowLeft/>Games</button><b>{games[i]}</b></div>
 {r.dailyKey!==keyFor(i,today)?<p>A new puzzle is ready. Return to Games to play.</p>:r.done?<><section className="day-win"><small>{r.win?'BRAVISSIMO!':'TRY AGAIN TOMORROW'}</small>
 <h1>{guess?r.it:timer(r.ms)}</h1><b>{guess?r.en:'12 words found'}</b>
 <p>{guess?r.moves.length+' / 6 guesses · +'+r.xp+' XP':'Time only'} · Played today</p></section>
 <Summary {...{i,records}}/></>:guess?<Parola {...{r,move}}/>:<Cerca {...{r,move}}/>}</div>
}
function Parola({r,move}){
 const answer=fold(r.it),n=answer.length
 const [draft,D]=useState('')
 const hits=new Set()
 const rows=r.moves.map(g=>{
  const {exact,other}=clues(answer,g)
  exact.forEach(j=>hits.add(j))
  return <div className="guess-line"><b>{g}</b><span>{exact.length} exact · {other.length?other.join(' ')+' misplaced':'none misplaced'}</span></div>
 })
 const hint=[...answer].map((_,j)=>j).slice(0,Math.floor(r.moves.length/2))
 function key(k){
  if(k==='Enter'){if(draft.length===n){move(draft);D('')}}
  else if(k==='Backspace')D(draft.slice(0,-1))
  else if(/^[A-Z]$/.test(fold(k))&&draft.length<n)D(draft+fold(k))
 }
 useEffect(()=>{
  const press=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&(/^[A-Z]$/.test(fold(e.key))||['Enter','Backspace'].includes(e.key))){e.preventDefault();key(e.key)}}
  window.addEventListener('keydown',press);return ()=>window.removeEventListener('keydown',press)
 })
 return <><small>{n} letters · Guess {r.moves.length+1} of 6</small>
 <div className="trail">{[...answer].map((c,j)=><b key={j} className={hits.has(j)?'hit':hint.includes(j)?'hint':''}>{hits.has(j)||hint.includes(j)?c:'·'}</b>)}</div>
 <small>Green locks in exact letters. Gold reveals a clue every two guesses.</small>
 <div className="guess-log">{rows.map((x,k)=><div key={k}>{x}</div>)}</div>
 <div className="trail draft">{[...answer].map((_,j)=><b key={j} className={j===draft.length?'cursor':''}>{draft[j]}</b>)}</div>
 <div className="keypad">{['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(row=><div key={row}>{[...row].map(c=><button key={c} onClick={()=>key(c)}>{c}</button>)}</div>)}
 <div><button aria-label="Delete letter" onClick={()=>key('Backspace')}><Delete/></button><button className="primary" disabled={draft.length!==n} onClick={()=>key('Enter')}>Guess</button></div></div></>
}
function Cerca({r,move}){
 const {grid,size:n,targets,moves}=r
 const [now,N]=useState(Date.now),[path,P]=useState([]),start=useRef(null)
 useEffect(()=>{const id=setInterval(()=>N(Date.now()),100);return ()=>clearInterval(id)},[])
 function cell(e){
  const rect=e.currentTarget.getBoundingClientRect()
  const coord=(p,o)=>Math.max(0,Math.min(n-1,Math.floor((p-o)*n/rect.width)))
  return coord(e.clientY,rect.top)*n+coord(e.clientX,rect.left)
 }
 function end(e){
  if(start.current==null)return
  const path=line(start.current,cell(e),n)
  start.current=null;P([])
  const text=path.map(j=>grid[j]).join('')
  const index=targets.findIndex((w,j)=>!moves.some(m=>m.index===j)&&[text,[...text].reverse().join('')].includes(fold(w)))
  if(index>=0)move({index,path})
 }
 const found=new Set(moves.flatMap(x=>x.path))
 return <><div className="row spread hunt-head"><b>{moves.length} / 12 found</b><b>{timer(now-r.begin)}</b></div>
 <div className="hunt" style={{gridTemplateColumns:'repeat('+n+',1fr)'}} onPointerDown={e=>{if(!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);start.current=cell(e);P([start.current])}} onPointerMove={e=>{if(start.current!=null&&e.isPrimary)P(line(start.current,cell(e),n))}} onPointerCancel={()=>{P([]);start.current=null}} onPointerUp={e=>e.isPrimary&&end(e)}>
 {[...grid].map((c,j)=><b key={j} className={path.includes(j)?'drag':found.has(j)?'found':''}>{c}</b>)}</div>
 <div className="targets">{targets.map((w,j)=><span key={j} className={moves.some(x=>x.index===j)?'cross':''}>{w}</span>)}</div></>
}
