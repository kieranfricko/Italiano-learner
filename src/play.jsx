import {useState,useEffect,useRef,useLayoutEffect} from 'react'
import {X,Bomb,CarFront,Eye,Brain,Play,Trophy,Heart,Timer,Check,Zap,Copy,LifeBuoy,Keyboard,Shuffle,CloudRain,RotateCcw,Delete,ArrowLeft,Minus} from 'lucide-react'
import {levels,measure,games,acc,date,pick,shuffle,eligible,uid,signed} from './model'
import {rules,blitzMs,dropMs,clean,checkTyped,mixedLetters,isLetter,distinctWords,choices,timer,display,metric,topFive,xpChange,bonus,lowerWins} from './arcade'
import {add} from './store'
import {awards} from './insights'

import {Memory,Traffic,Peek,Fuse} from './modes'
export const icons={0:Zap,1:Copy,3:LifeBuoy,4:Trophy,5:Keyboard,6:Shuffle,8:CloudRain,9:Bomb,10:Brain,11:CarFront,12:Eye}
export function Board({i,records,current}){
 const rows=topFive(records,i)
 return <section className="board">
  <div className="row spread"><h3><Trophy/>Top 5</h3><small>{rules[i].board}</small></div>
  {Array.from({length:5},(_,k)=>{
   const r=rows[k],latest=current&&r?.roundId===current
   return <div key={k} className={'rank'+(latest?' latest':'')}>
    <b>{k+1}</b><span>{r?date(r.at):'—'}{latest&&<small> This round</small>}</span><strong>{r?display(i,r):'—'}</strong>
   </div>
  })}
 </section>
}
export function Library({open,records}){
 return <><h1>Games</h1><div className="arcade">{[0,1,9,10,11,12,3,4,5,6,8].map(i=>{
  const Icon=icons[i],best=topFive(records,i)[0]
  return <button key={i} className={'tile t'+i} onClick={()=>open({game:i})}><Icon className="art"/>
   <section><h2>{games[i]}</h2><span>{rules[i].description}</span>
   <b>{best?'Best · '+display(i,best):'Play'}</b></section>
  </button>
 })}</div></>
}
export function Setup({m,all,tags,start,records}){
 const [selected,set]=useState(m.tags||[]),[fav,F]=useState(false),[legend,L]=useState(false),[weak,W]=useState(!!m.weak),[rev,R]=useState(false)
 const i=m.game,{minimum:n,description,board,xp,reverse}=rules[i]
 let pool=all.filter(w=>(!fav||w.fav)&&(!weak||w.attempts.length&&w.pct<60)&&(!selected.length||w.tags.some(t=>selected.includes(t))))
 if(n>1)pool=distinctWords(pool)
 if([5,6].includes(i))pool=pool.filter(w=>[...w.it].some(isLetter))
 const valid=eligible(pool,n,legend)
 return <><h2>{games[i]}</h2>
 <p>{description} · <b className="lime">+{xp} XP per {[1,10].includes(i)?'pair':'correct answer'}</b>
 {i!==5&&<> · <b className="bad">−{xp/2} for a miss</b></>}</p>
 {rules[i].help&&<p>{rules[i].help}</p>}
 {i===5&&<p>One typo is OK. Other misses stay in this round’s transcript and won’t change your word stats or XP.</p>}
 {board&&<details className="score-preview"><summary><Trophy size={18}/> Top 5 · {board}</summary><Board {...{i,records}}/></details>}
 <h3>Choose tags</h3><div className="chips"><button className={!selected.length?'on':''} onClick={()=>set([])}>All words</button>
 {Object.entries(tags).filter(([,v])=>!v.hidden).map(([id,t])=><button key={id} className={selected.includes(id)?'on':''} onClick={()=>set(selected.includes(id)?selected.filter(k=>k!==id):selected.concat(id))}>{t.name}</button>)}</div>
 {[[fav,F,'Favorites only'],[weak,W,'Weak words only · practiced, below 60%'],[legend,L,'Include Leggenda'],...(reverse?[[rev,R,'Show English first']]:[])].map(([v,f,t])=><label className="check" key={t}><input type="checkbox" checked={v} onChange={()=>f(!v)}/>{t}</label>)}
 {valid.length<n?<p className="bad">Not enough words. {games[i]} needs {n} unique {n===1?'word':'words'}{n>1?' with distinct meanings':''}. You selected {pool.length}.</p>:<p>{valid.length} eligible words · {pool.length-valid.length} Leggenda skipped</p>}
 <button disabled={valid.length<n} className="primary wide" onClick={()=>start({i,pool:valid,rev})}><Play/>Start game</button></>
}

function round(i,pool,rev){
 const deck=pick(pool,i===4?100:i===1?10:i===10?8:[5,6].includes(i)?20:pool.length)
 const begin=Date.now()
 return {i,pool,rev,deck,answer:[],score:0,xp:0,lives:3,lane:1,deadline:begin+(i===9?20000:blitzMs),begin,asked:begin,roundId:uid(),
  tiles:i===10?[...shuffle(deck),...shuffle(deck)]:i===1?shuffle(deck.flatMap(w=>[0,1].map(side=>({w,side})))):[]}
}
function GameClock({i,begin}){
 const [now,N]=useState(Date.now)
 useEffect(()=>{
  const id=setInterval(()=>N(Date.now()),i===1?80:200)
  return ()=>clearInterval(id)
 },[i])
 const left=Math.max(0,Math.ceil((begin+blitzMs-now)/1000))
 return <b className={'game-clock '+(i===0&&left<=10?'bad':'lime')}><Timer size={18}/>{i===1?timer(now-begin):left+'s'}</b>
}
export function Game({config,exit,records,all,attempts}){
 const [initialAwards,baseline]=useState(()=>new Set(awards({attempts,records})))
 const [s,S]=useState(()=>round(config.i,config.pool,config.rev)),[leave,L]=useState(false)
 const {i,pool,rev,deck,answer,begin,score,lives,roundId}=s,game=games[i],w=deck[0]
 const bestScore=rules[i].board?topFive(records,i)[0]:null
 const ended=useRef(false)
 const latest=useRef(s)
 useLayoutEffect(()=>{latest.current=s},[s])
 useLayoutEffect(()=>{window.scrollTo(0,0)},[roundId,s.end])
 function finish(next,end=Date.now()){
  if(ended.current)return
  ended.current=true
  const ms=i===0?blitzMs:end-begin
  const best=topFive(records,i)[0]
  const result={scoring:2,game,score:next.score,seconds:Math.round(ms/1000),ms,count:next.answer.length,roundId,xp:next.xp}
  add('record',result)
  S({...next,end,best,result})
 }
 function grade(word,ok,given='',extra={}){
  if(ended.current||s.feedback||latest.current!==s)return
  const at=Date.now()
  if((i===0||i===9)&&at>=s.deadline)return finish(s,s.deadline)
  if(i===8&&at>=s.asked+dropMs){ok=false;given='Time ran out'}
  const ignored=i===5&&!ok
  const direction=[1,10].includes(i)?'pair':i===5?'written':rev||i===6?'en-it':'it-en'
  const delta=xpChange(i,ok)
  const a={word:word.id,game,ok,delta,direction,roundId,weightXP:rules[i].xp}
  const history=all.find(x=>x.id===word.id)?.attempts??word.attempts
  const before=measure(history).level,after=ignored?before:measure([...history,{...a,at}]).level
  if(!ignored)add('attempt',a)
  const entry={...a,before,after,w:word,ignored,given,typo:ok&&i===5&&clean(given)!==clean(word.it)}
  const next={...s,xp:s.xp+delta,score:score+Number(ok),answer:[...answer,entry],lives:lives-Number(!ok&&[3,8,11].includes(i)),...extra}
  if(i===9){
   next.deadline+=ok?bonus(score)*1000:-5000
   if(next.deadline<=at)return finish(next,at)
  }
  if(i===12&&!ok)return finish(next,at)
  if(i===1||i===10){
   if(next.score===rules[i].minimum)finish(next,at)
   else S(next)
  }else S({...next,feedback:entry})
 }
 function advance(){
  let rest=deck.slice(1)
  if(!s.feedback.ok&&i===4)rest.push(w)
  if(!rest.length&&[0,3,8,9,11,12].includes(i))rest=pick(pool,pool.length)
  if(!rest.length||!lives)return finish(s)
  S({...s,deck:rest,feedback:null,asked:Date.now()})
 }
 useEffect(()=>{
  if(s.end||![0,9].includes(i))return
  const t=setTimeout(()=>finish(latest.current,s.deadline),Math.max(0,s.deadline-Date.now()))
  return ()=>clearTimeout(t)
 },[roundId,s.end,s.deadline])
 useEffect(()=>{
  if(!s.feedback||s.end)return
  const t=setTimeout(advance,i===0||i===9?480:s.feedback.typo?1400:s.feedback.ok?700:1600)
  return ()=>clearTimeout(t)
 },[s.feedback,s.end])
 function retry(p,i2=i){
  ended.current=false;L(false)
  baseline(new Set(awards({attempts,records})))
  const byId=new Map(all.map(w=>[w.id,w]))
  S(round(i2,p.map(w=>byId.get(w.id)??w),i2===i&&rev))
 }
 if(s.end)return <Result {...{s,retry,exit,records}} earned={awards({attempts,records}).filter(t=>!initialAwards.has(t))}/>
 return <div className={'game playing mode-'+i}>
  <div className="game-top">
   <div className="row spread"><button aria-label="Leave game" onClick={()=>L(!leave)}><X/></button><h3>{game}</h3>
   {i===0||i===1?<GameClock key={roundId} {...{i,begin}}/>:i===9?<Fuse deadline={s.deadline}/>:i===10?<b>{answer.length} moves</b>:i===11||i===3||i===8?
    <span className="hearts" aria-label={lives+' lives'}>{[0,1,2].map(k=><Heart key={k} size={19} fill={k<lives?'currentColor':'none'} className={k<lives?'bad':''}/>)}</span>
    :<b>{i===4?deck.length+' left':score+' right'}</b>}</div>
   {leave&&<div className="row leave"><button onClick={()=>L(false)}>Keep playing</button><button onClick={exit}>End game</button></div>}
  </div>
   {i===9&&<div className="bomb-strip"><Bomb size={19}/> Stage {1+Math.floor(score/10)}<span>+{bonus(score)}s / −5s</span></div>}
  {i===10?<Memory s={s} grade={grade}/>:i===1?<Match {...{s,grade}}/>:<Question all={all} key={roundId+'-'+(answer.length-Number(!!s.feedback))} {...{w,i,s,grade}}/>}
  <p className="game-count">{i===1||i===10?score+' / '+rules[i].minimum+' pairs':i===11?score+' km':i===8?score+' cleared':score+' right'} · {acc(answer)} accuracy · <b className={s.xp<0?'bad':'lime'}>{signed(s.xp)} XP</b></p>
  {bestScore&&<small className="target-score"><Trophy size={15}/> Personal best · {display(i,bestScore)}</small>}
 </div>
}
function Result({s,retry,exit,records,earned}){
 const {i,score,pool,result,best,roundId,answer}=s
 const missed=[...new Set(answer.filter(a=>!a.ok&&!a.ignored).map(a=>a.w))]
 const changes=answer.filter(a=>a.before!==a.after)
 const personalBest=best?(lowerWins(i)?metric(i,result)<metric(i,best):score>best.score):score>0
 return <div className="game result">
  <div className="result-actions"><button onClick={exit}><ArrowLeft/>Done</button><button className="primary" onClick={()=>retry(pool)}><RotateCcw/>Play again</button></div>
  <Trophy size={44} color="var(--lime)"/><h1>{personalBest?'New personal best!':'Round complete'}</h1>
  <p>{games[i]} · {i===1?'10 pairs':result.seconds+' seconds'} · <b className={result.xp<0?'bad':'lime'}>{signed(result.xp)} XP</b></p>
  <div className="score-panel">{[[i===1?'Time':i===10?'Moves':i===11?'Distance':i===12?'Streak':i===8?'Cleared':'Score',display(i,result)],['Best',display(i,personalBest||!best?result:best)],['Accuracy',acc(answer)]].map(([k,v])=><section key={k}><small>{k}</small><h2>{v}</h2></section>)}</div>
  {earned.length>0&&<div className="new-medals" role="status"><strong><Trophy size={19}/> {earned.length===1?'Badge unlocked':'Badges unlocked'}</strong>{earned.map(name=><span key={name}>{name}</span>)}</div>}
  {rules[i].board&&<Board {...{i,records,current:roundId}}/>}
  {i!==5&&<><h3>Missed words</h3>{missed.map(x=><p key={x.id}>{x.it} · {x.en}</p>)}{!missed.length?<p>None</p>:<button className="wide" onClick={()=>retry(missed,4)}>Retry misses in Gauntlet</button>}</>}
  <h3>Level changes</h3>{changes.map((a,k)=><p key={k}>{a.w.it} · {levels[a.before]} → {levels[a.after]}</p>)}{!changes.length&&<p>No level changes</p>}
  <section className="transcript"><h3>Round transcript · {answer.length}</h3>
   {answer.map((a,k)=><div className="answer-line" key={k}>
    {a.ok?<Check className="lime" aria-label="Correct"/>:a.ignored?<Minus aria-label="Unscored"/>:<X className="bad" aria-label="Incorrect"/>}
    <div><b>{a.w.it}</b> · {a.w.en} <small className={a.delta<0?'bad':'lime'}>{signed(a.delta)} XP</small>
    {(!a.ok||a.typo)&&<small>{a.typo?'Accepted typo':a.ignored?'Unscored':'Your answer'} · {a.given}</small>}</div>
   </div>)}
  </section>
 </div>
}

function Match({s,grade}){
 const [first,F]=useState(null),[second,B]=useState(null)
 const reset=useRef(null)
 useEffect(()=>()=>clearTimeout(reset.current),[])
 function tap(idx){
  if(second!==null)return
  if(first===null||first===idx||s.tiles[first].side===s.tiles[idx].side)return F(first===idx?null:idx)
  const a=s.tiles[first],b=s.tiles[idx],ok=a.w===b.w
  const it=a.side?b:a,en=a.side?a:b
  if(ok){
   F(null)
   grade(it.w,true,en.w.en,{tiles:s.tiles.map(t=>t.w===it.w?{...t,matched:true}:t)})
  }else{
   B(idx)
   grade(it.w,false,en.w.en)
   reset.current=setTimeout(()=>{F(null);B(null)},420)
  }
 }
 return <div className="tiles">{s.tiles.map((t,j)=>
  <button key={j} className={t.matched?'matched':j===first||j===second?second===null?'on':'wrong':''}
    disabled={t.matched} aria-pressed={first===j} onClick={()=>tap(j)}>{t.side?t.w.en:t.w.it}</button>)}</div>
}

function Question({w,i,s,grade,all}){
 const [chosen,C]=useState(null)
 const [options]=useState(()=>[0,3,4,8,9,11,12].includes(i)?choices(i,w,s.pool,all):[])
 const prompt=s.rev?w.en:w.it,solution=x=>s.rev?x.it:x.en
 const fb=s.feedback,done=!!fb
 if(i===11)return <Traffic {...{prompt,solution,options,w,s,grade}}/>
 if(i===12)return <Peek {...{prompt,solution,options,w,s,grade}}/>
 return <>
  {i===8?<Falling prompt={prompt} asked={s.asked} done={done} expired={()=>grade(w,false,'Time ran out')}/>:
   <section className="prompt">
    <small>{i===5||i===6?'Translate into Italian':s.rev?'English to Italian':'Italian to English'}</small>
    <h1>{i===5||i===6?w.en:prompt}</h1>
   </section>}
  {i===6?<Scramble word={w.it} done={done} submit={value=>grade(w,clean(value)===clean(w.it),value)}/>:
   i===5?<TypeAnswer done={done} submit={value=>grade(w,checkTyped(value,w.it,i===5),value)}/>:
   <div className="choices">{options.map(x=><button key={x.id} disabled={done}
    className={done&&x===w?'good':chosen===x?'wrong':''}
    onClick={()=>{C(x);grade(w,x===w,solution(x))}}>{solution(x)}</button>)}</div>}
  {done&&<h3 role="status" className={'feedback '+(fb.ok?'lime':fb.ignored?'neutral':'bad')}>{fb.typo?'Accepted typo':fb.ok?'Correct':fb.ignored?'No penalty':'Incorrect'} · {w.it} / {w.en}</h3>}
 </>
}
function TypeAnswer({done,submit}){
 const [typed,T]=useState('')
 const valid=[...typed].some(isLetter)
 return <form className="dictation" onSubmit={e=>{e.preventDefault();if(!done&&valid)submit(typed)}}>
  <input autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck="false" enterKeyHint="done"
   lang="it" aria-label="Type in Italian" placeholder="Type in Italian" readOnly={done} value={typed} onChange={e=>T(e.target.value)}/>
  <button className="primary wide" disabled={done||!valid}><Check/>Check answer</button>
 </form>
}
function Falling({prompt,asked,done,expired}){
 const track=useRef(),clock=useRef(),token=useRef()
 useLayoutEffect(()=>{
  if(done)return
  const resize=()=>{
   token.current.parentElement.style.height=token.current.offsetHeight+125+'px'
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(token.current)
  let id
  function tick(){
   const fraction=Math.max(0,Math.min(1,(Date.now()-asked)/dropMs))
   track.current.style.setProperty('--progress',fraction)
   clock.current.textContent=((1-fraction)*dropMs/1000).toFixed(1)+'s'
   if(fraction<1)id=requestAnimationFrame(tick)
  }
  tick()
  const t=setTimeout(expired,Math.max(0,asked+dropMs-Date.now()))
  return ()=>{clearTimeout(t);cancelAnimationFrame(id);observer.disconnect()}
 },[asked,done])
 return <section ref={track} className="drop-zone">
  <div className="row spread"><small>Pick the translation</small><b ref={clock}/></div>
  <div className="track">
   {[5,4,3,2,1].map(n=><div className={'band band-'+n} key={n}><span>{n}</span><i/></div>)}
   <h1 ref={token} className="falling-word">{prompt}</h1>
  </div>
 </section>
}
function Scramble({word,done,submit}){
 const source=[...word.normalize('NFC')]
 const [bank,setBank]=useState(()=>mixedLetters(source.filter(isLetter)))
 const [picks,setPicks]=useState([])
 const complete=picks.length===bank.length
 function select(idx){
  if(!done)setPicks(prev=>prev.includes(idx)?prev:[...prev,idx])
 }
 function remove(j){if(!done)setPicks(prev=>prev.filter((_,k)=>k!==j))}
 function reshuffle(){
  setBank(mixedLetters(source.filter(isLetter)))
  setPicks([])
 }
 let slot=0
 const groups=word.normalize('NFC').split(/\s+/).map(part=>[...part].map(c=>isLetter(c)?{index:slot++}:{fixed:c}))
 const layout=groups.flatMap((part,k)=>k?[{fixed:' '},...part]:part)
 const value=layout.map(t=>t.fixed??bank[picks[t.index]]??'').join('')
 useEffect(()=>{
  function onKey(e){
   if(done||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
   if(e.key==='Backspace'){e.preventDefault();remove(picks.length-1);return}
   if(e.key==='Enter'&&complete){e.preventDefault();submit(value);return}
   if(!isLetter(e.key))return
   const idx=bank.findIndex((c,k)=>!picks.includes(k)&&clean(c)===clean(e.key))
   if(idx>=0){e.preventDefault();select(idx)}
  }
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
 })
 return <div className="scramble">
  <div className="puzzle">
   <div className="row spread"><small>{picks.length} / {bank.length} letters</small>
    <div className="row"><button disabled={done||!picks.length} onClick={()=>setPicks([])}>Clear</button>
    <button aria-label="Undo letter" disabled={done||!picks.length} onClick={()=>remove(picks.length-1)}><Delete/></button></div>
   </div>
   <div className="slots" aria-label="Your answer">
    {groups.map((part,k)=><div key={k} className="letter-group">
     {part.map(({index,fixed},j)=>fixed?<span key={j} className="fixed-letter">{fixed}</span>:
     picks[index]===undefined?<span key={j} className={'slot empty'+(index===picks.length?' next':'')}/>:
     <button key={j} className="slot" disabled={done} aria-label={'Remove '+bank[picks[index]]} onClick={()=>remove(index)}>{bank[picks[index]]}</button>)}
    </div>)}
   </div>
  </div>
  <div className="bank">{bank.map((letter,k)=>
   <button key={k} disabled={done||picks.includes(k)} className={picks.includes(k)?'used':''} onClick={()=>select(k)}>{letter}</button>)}</div>
  <div className="row submit-puzzle"><button aria-label="Shuffle and clear" title="Shuffle and clear" onClick={reshuffle} disabled={done}><Shuffle/></button>
   <button disabled={!complete||done} className="primary" onClick={()=>submit(value)}><Check/>Check answer</button></div>
 </div>
}
