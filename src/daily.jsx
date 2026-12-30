import {useEffect,useState,useRef} from 'react'
import {Waypoints,CircleHelp,ArrowLeft,Delete,Search,LetterText,Play,CheckCircle2} from 'lucide-react'
import {games,uid,regularDelta,day,date} from './model'
import {timer,topFive} from './arcade'
import {add} from './store'
import {Links} from './links'
import {fold,poolFor,deckFor,line,gradeLetters,keyFor} from './puzzles'

export function DailyCards({open,daily,today}){
 return <div className="dailies">{[16,17,18].map(i=>{
 const r=daily[keyFor(i,today)],Icon=i===16?LetterText:i===18?Waypoints:Search
 return <button className={'day-card daily'+i} data-unplayed={!r||undefined} key={i} onClick={()=>open({game:i})}>
  <Icon/><span><small>DAILY · {i===16?'6 GUESSES':i===18?'4 GROUPS':'12 WORDS'}</small><strong>{games[i]}</strong>
  <b>{r?.done?<><CheckCircle2 size={15}/> Played today · {i===18?r.score+'/4':i===17?timer(r.ms):r.win?r.moves.length+'/6':'Unsolved'}</>:r?'Resume · '+r.moves.length+(i===16?' guesses':i===18?' tries':' found'):'Not played today →'}</b></span>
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
 {r?.done?<p>Played today · {isWord?r.it+' — '+r.en:timer(r.ms)}</p>:<p>{isWord?'Guess one Italian word in six tries. Any letters count. Accents are optional. Earn up to 10 mastery points, capped at 90%.':'Find 12 Italian words in any direction. Drag or tap the two ends. Accents are simplified. The clock keeps running if you leave. No XP.'}</p>}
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
 if(i===18)return <Links {...{r,exit,all,today}}/>
 if(guess&&r.dailyKey===keyFor(i,today))return <Parola {...{r,move,exit,records}}/>
 return <div className="game daily-play">
 <div className="row spread game-top"><button onPointerUp={e=>{if(e.pointerType==='touch'&&e.isPrimary&&e.currentTarget.contains(document.elementFromPoint(e.clientX,e.clientY))){e.preventDefault();exit()}}} onClick={exit}><ArrowLeft/>Games</button><b>{games[i]}</b></div>
 {r.dailyKey!==keyFor(i,today)?<p>A new puzzle is ready. Return to Games to play.</p>:r.done?<><section className="day-win"><small>{r.win?'BRAVISSIMO!':'TRY AGAIN TOMORROW'}</small>
 <h1>{timer(r.ms)}</h1><b>12 words found</b>
 <p>Time only · Played today</p></section>
 <Summary {...{i,records}}/></>:<Cerca {...{r,move}}/>}</div>
}
const marks=['','absent','near','exact']
const descriptions=['','no remaining match','wrong position','correct position']
function Parola({r,move,exit,records}){
 const answer=fold(r.it),n=answer.length
 const [draft,D]=useState(''),[notice,N]=useState('')
 const help=useRef(),timeout=useRef()
 const initial=useRef(r.moves.length)
 const [results,show]=useState(!!r.done)
 const keyboard={}
 const graded=r.moves.map(guess=>{
  const values=gradeLetters(answer,guess)
  values.forEach((v,j)=>keyboard[guess[j]]=Math.max(keyboard[guess[j]]||0,v))
  return values
 })
 useEffect(()=>{
  if(!r.done)return
  const id=setTimeout(()=>show(true),window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:980)
  return ()=>clearTimeout(id)
 },[r.done])
 useEffect(()=>{D('');N('')},[r.moves.length])
 useEffect(()=>()=>clearTimeout(timeout.current),[])
 function key(k){
  if(r.done||help.current?.open)return
  N('')
  if(k==='Enter'){
   if(draft.length===n)move(draft)
   else{
    N('Enter all '+n+' letters')
    clearTimeout(timeout.current)
    timeout.current=setTimeout(()=>N(''),1300)
   }
  }else if(k==='Backspace')D(v=>v.slice(0,-1))
  else if(/^[A-Z]$/.test(fold(k)))D(v=>v.length<n?v+fold(k):v)
 }
 useEffect(()=>{
  const press=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||help.current?.open||r.done)return
   if(!/^[A-Z]$/.test(fold(e.key))&&!['Enter','Backspace'].includes(e.key))return
   if(e.key==='Enter'&&e.target.matches?.('button:focus-visible')&&!e.target.closest('.pkeys'))return
   e.preventDefault()
   if(!e.repeat||e.key==='Backspace')key(e.key)
  }
  window.addEventListener('keydown',press)
  return ()=>window.removeEventListener('keydown',press)
 })
 const rows=Array.from({length:6},(_,i)=>{
  const active=i===r.moves.length&&!r.done
  const text=r.moves[i]??(active?draft:'')
  const reveal=graded[i]&&i>=initial.current
  return <div className="prow" role="row" key={i} aria-label={'Guess '+(i+1)}>
   {Array.from({length:n},(_,j)=>{
    const mark=graded[i]?.[j]||0,letter=text[j]
    return <b role="cell" key={j} aria-label={letter?letter+' '+descriptions[mark]:'Empty'}
     className={['pcell',marks[mark],reveal?'reveal':'',!mark&&letter?'typed':''].join(' ')}
     style={{'--delay':(j*380/(n-1))+'ms'}}>{letter}</b>
   })}
  </div>
 })
 return <section className={'parola'+(results?' pfinished':'')} style={{'--letters':n}}>
  <div className="ptop">
   <button onClick={exit} aria-label="Games"><ArrowLeft/></button>
   <h1>Parola del Giorno</h1>
   <button aria-label="How to play" onClick={()=>help.current.showModal()}><CircleHelp/></button>
  </div>
  <div className="pstage">
   <div className="pboard" role="table" aria-label={n+' letters, six guesses'}>{rows}</div>
   {notice&&<span role="status" className="pnotice">{notice}</span>}
  </div>
  {results?<div className="presult">
   <section className="day-win"><small>{r.win?'BRAVISSIMO!':'TRY AGAIN TOMORROW'}</small>
    <h2>{r.it}</h2><b>{r.en}</b><p>{r.moves.length} / 6 guesses · +{r.xp} XP · Played today</p></section>
   <Summary i={16} records={records}/>
  </div>:<div className="pkeys">{['QWERTYUIOP','ASDFGHJKL','+ZXCVBNM-'].map(row=>
   <div key={row}>{[...row].map(c=>{
    const k=c==='+'?'Enter':c==='-'?'Backspace':c
    return <button key={c} disabled={!!r.done} aria-label={k==='Backspace'?'Delete letter':k}
     className={k.length>1?'paction':marks[keyboard[c]||0]} onClick={()=>key(k)}>
     {k==='Backspace'?<Delete/>:k}</button>
   })}</div>)}</div>}
  <dialog ref={help} className="phelp" onClick={e=>{if(e.target===help.current)help.current.close()}}>
   <div className="inside"><h2>How to play</h2>
   <p>Guess today’s {n}-letter Italian word in six tries. Tap Enter to check a row. Any letter combination works, and accents are optional.</p>
   {['Right letter, right spot','Right letter, different spot','No matching copy left'].map((s,j)=><p className="row" key={s}><b className={'pcell '+marks[3-j]}>{'VIA'[j]}</b>{s}</p>)}
   <button className="primary wide" onClick={()=>help.current.close()}>Got it</button></div>
  </dialog>
 </section>
}
const inks=['#24d9f3','#f6c549','#fe8fb7','#7ad984','#ba9aff','#fa9978','#43ddbb','#8db4ff','#ec91ef','#e4ef69','#ff8184','#91eadf']
function Cerca({r,move}){
 const {grid,size:n,targets,moves}=r
 const [now,N]=useState(Date.now),[path,P]=useState([]),start=useRef(null),anchor=useRef(null)
 useEffect(()=>{const id=setInterval(()=>N(Date.now()),150);return ()=>clearInterval(id)},[])
 function cell(e){
  const rect=e.currentTarget.getBoundingClientRect()
  const coord=(p,o,d)=>Math.max(0,Math.min(n-1,Math.floor((p-o)*n/d)))
  return coord(e.clientY,rect.top,rect.height)*n+coord(e.clientX,rect.left,rect.width)
 }
 function snap(a,b){
  const x=a%n,y=Math.floor(a/n),dx=b%n-x,dy=Math.floor(b/n)-y
  const angle=Math.round(Math.atan2(dy,dx)*4/Math.PI)*Math.PI/4
  const u=Math.round(Math.cos(angle)),v=Math.round(Math.sin(angle))
  let k=Math.round((dx*u+dy*v)/(u*u+v*v))
  while(k&&(x+u*k<0||x+u*k>=n||y+v*k<0||y+v*k>=n))k--
  return line(a,a+k*(u+n*v),n)
 }
 function begin(e){
  if(!e.isPrimary||e.button!==0)return
  const a=cell(e)
  start.current={a,id:e.pointerId}
  e.currentTarget.setPointerCapture(e.pointerId)
  P(snap(anchor.current??a,a))
 }
 function trace(e){
  const down=start.current
  if(!down||down.id!==e.pointerId)return
  const b=cell(e)
  if(b!==down.a)anchor.current=null
  P(snap(anchor.current??down.a,b))
 }
 function reset(){start.current=null;anchor.current=null;P([])}
 function end(e){
  const down=start.current
  if(!down||down.id!==e.pointerId)return
  const b=cell(e),a=anchor.current??down.a
  if(anchor.current==null&&down.a===b){
   start.current=null;anchor.current=b;P([b]);return
  }
  const cells=snap(a,b)
  reset()
  const text=cells.map(j=>grid[j]).join(''),rev=[...text].reverse().join('')
  const index=targets.findIndex((w,j)=>!moves.some(m=>m.index===j)&&[text,rev].includes(fold(w)))
  if(index>=0)move({index,path:cells})
 }
 const found=new Set(moves.flatMap(x=>x.path))
 function stroke(cells,color,k){
  const a=cells[0],b=cells.at(-1)
  return <line key={k} x1={a%n+.5} x2={b%n+.5} y1={Math.floor(a/n)+.5} y2={Math.floor(b/n)+.5} stroke={color} strokeWidth=".84" strokeLinecap="round" opacity=".83"/>
 }
 return <><div className="row spread hunt-head"><b>{moves.length} / 12 found</b><b>{timer(now-r.begin)}</b></div>
 <div className="hunt" style={{'--n':n}} onContextMenu={e=>e.preventDefault()} onPointerDown={begin} onPointerMove={trace} onPointerCancel={reset} onPointerUp={end}>
 <svg aria-hidden="true" viewBox={'0 0 '+n+' '+n}>{moves.map(m=>stroke(m.path,inks[m.index],m.index))}{path.length>0&&stroke(path,'#fafaff','drag')}</svg>
 {[...grid].map((c,j)=><b key={j} className={path.includes(j)||found.has(j)?'ink':''}>{c}</b>)}</div>
 <div className="targets">{targets.map((w,j)=><span key={j} style={{'--ink':inks[j]}} className={moves.some(x=>x.index===j)?'cross':''}>{w}</span>)}</div>
 <small>Drag across a word or tap its first and last letters.</small></>
}
