import {Incubo} from './incubo'
import {useState,useEffect,useRef,useLayoutEffect} from 'react'
import {Serpente} from './snake'
import {TagMenu,Launcher} from './launcher'
import {Blocchi} from './blocchi'
import {Ghost,Infinity as LoopIcon,Blocks,Goal,Castle,Flag,Waypoints,TimerReset,Apple,Search,LetterText,Crown,Shield,X,Bomb,CarFront,Eye,Brain,Play,Trophy,Heart,Timer,Check,Zap,Copy,LifeBuoy,Keyboard,Shuffle,CloudRain,RotateCcw,ArrowLeft,Minus} from 'lucide-react'
import {levels,regularDelta,measure,games,acc,date,pick,shuffle,eligible,uid,signed} from './model'
import {rules,blitzMs,dropMs,clean,checkTyped,isLetter,distinctWords,choices,timer,display,metric,topFive,xpChange,weakest,bonus,lowerWins} from './arcade'
import {Combo,Reaction} from './extras'
import {arcade} from './competition'
import {add} from './store'
import {awards} from './insights'

import {Memory,Peek,Fuse} from './modes'
export const icons={25:Ghost,24:LoopIcon,23:Blocks,22:Goal,21:Castle,0:Zap,1:Copy,3:LifeBuoy,4:Trophy,5:Keyboard,6:Shuffle,8:CloudRain,9:Bomb,10:Brain,12:Eye,13:Crown,14:Shield,15:Apple,16:LetterText,17:Search,18:Waypoints,19:TimerReset,20:Flag}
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
export function Library(props){return <Launcher {...props} icons={icons}/>}
export function Setup({m,all,tags,start,records}){
 const [selected,set]=useState(m.tags||[]),[fav,F]=useState(false),[weak,W]=useState(!!m.weak),[rev,R]=useState(false)
 const i=m.game,{minimum:n,description,board,xp,reverse}=rules[i]
 let pool=eligible(all).filter(w=>(!fav||w.fav)&&(!weak||w.attempts.length&&w.pct<60)&&(!selected.length||w.tags.some(t=>selected.includes(t))))
 if(i===15)pool=pool.filter(w=>/^[a-zàèéìòù]{1,12}$/i.test(w.it))
 if(n>1)pool=distinctWords(pool)
 if(i===5||i===24||i===25)pool=pool.filter(w=>[...w.it].some(isLetter))
 const valid=pool
 return <><h2>{games[i]}</h2>
 <button disabled={valid.length<n} className="primary wide" onClick={()=>start({i,pool:valid,rev})}><Play/>Play game</button>
 <p>{i===25?<><b className="lime">+4 / +6 / +10 XP</b> · No penalty or copy XP</>:<>{description} · <b className="lime">+{xp} XP per {[1,10].includes(i)?'pair':'correct answer'}</b>
 {i===10&&<> · No XP loss for misses</>}{i!==10&&i!==5&&i!==24&&<> · <b className="bad">−{xp/2} for a miss</b></>}</>}</p>
 {rules[i].help&&<p>{rules[i].help}</p>}
 <small>Regular games build mastery up to 90%. La Prova unlocks the final 10%.</small>
 {(i===5||i===24)&&<p>One typo is OK. Misses help Incubo choose words without lowering accuracy or XP.</p>}
 {board&&<details open className="score-preview"><summary><Trophy size={18}/> Top 5 · {board}</summary><Board {...{i,records}}/></details>}
 <TagMenu {...{tags,selected,set}}/>
 {[[fav,F,'Favorites only'],[weak,W,'Weak words only · practiced, below 60%'],...(reverse?[[rev,R,'Show English first']]:[])].map(([v,f,t])=><label className="check" key={t}><input type="checkbox" checked={v} onChange={()=>f(!v)}/>{t}</label>)}
 {valid.length<n?<p className="bad">Not enough words. {games[i]} needs {n} unique {n===1?'word':'words'}{n>1?' with distinct meanings':''}. You selected {pool.length}.</p>:<p>{valid.length} eligible words · 100% words excluded</p>}
</>
}

function round(i,pool,rev){
 const deck=pick(pool,i===4?100:i===1?10:i===10?8:pool.length)
 const begin=Date.now()
 return {i,pool,rev,deck,answer:[],score:0,xp:0,lives:3,deadline:begin+(i===9?20000:blitzMs),begin,asked:begin,roundId:uid(),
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
export function Game(props){
 if(props.config.i===25)return <Incubo {...props} Board={Board}/>
 return props.config.i===24?<Ossessione {...props}/>:<ArcadeGame {...props}/>
}
function ArcadeGame({config,exit,records,all,attempts,onRace}){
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
  const ms=i===0&&!config.gp?blitzMs:end-begin
  const best=topFive(records,i)[0]
  const result={scoring:2,game,score:next.score,seconds:Math.round(ms/1000),ms,count:next.answer.length,roundId,xp:next.xp}
  result.combo=next.peak||0
  if(config.gp){
   result.exhibition=true
   add('record',result)
   onRace(result)
   return
  }
  add('record',result)
  S({...next,end,best,result})
 }
 function refill(){
  const ids=new Set(pool.map(w=>w.id))
  const seen=new Set(answer.map(a=>a.word))
  seen.add(w.id)
  const available=eligible(all).filter(w=>ids.has(w.id)).map(v=>v.level===0&&seen.has(v.id)?{...v,level:1}:v)
  return pick(available,available.length)
 }
 function grade(word,ok,given='',extra={}){
  if(ended.current||s.feedback||latest.current!==s)return
  const at=Date.now()
  if(!config.gp&&(i===0||i===9)&&at>=s.deadline)return finish(s,s.deadline)
  if(i===8&&at>=s.asked+dropMs){ok=false;given='Time ran out'}
  const skipped=extra.skipping===true,ignored=skipped||i===5&&!ok
  const direction=[1,10].includes(i)?'pair':i===5?'written':rev||i===15?'en-it':'it-en'
  const delta=skipped?0:regularDelta(all.find(v=>v.id===word.id)??word,xpChange(i,ok))
  const combo=ok?(s.combo||0)+1:0
  const a={combo,...(i===19?{reaction:extra.reaction}:{}),word:word.id,game,ok,regular:true,delta,direction,roundId,weightXP:rules[i].xp}
  const history=all.find(x=>x.id===word.id)?.attempts??word.attempts
  const before=measure(history).level,after=ignored?before:measure([...history,{...a,at}]).level
  if(!ignored)add('attempt',a)
  else if(i===5)add('attempt',{game,spellingMiss:word.id})
  const entry={...a,before,after,w:word,ignored,skipped,given,typo:ok&&i===5&&clean(given)!==clean(word.it)}
  const next={...s,combo,peak:Math.max(s.peak||0,combo),xp:s.xp+delta,score:score+Number(ok),answer:[...answer,entry],lives:lives-Number(!config.gp&&!ok&&[8,15].includes(i)),...extra}
  if(i===23&&!ok)return finish({...next,reason:'Wrong answer'},at)
  if(i===9){
   next.deadline+=ok?bonus(score)*1000:-5000
   if(next.deadline<=at)return finish(next,at)
  }
  if(i===15){
   
   const rest=deck.slice(1)
   S({...next,hurt:!ok,deck:rest.length?rest:refill(),asked:at})
   return
  }
  if(!config.gp&&i===12&&!ok)return finish(next,at)
  if(i===1||i===10){
   if(next.score===rules[i].minimum)finish(next,at)
   else S(next)
  }else S({...next,hurt:next.lives<lives,feedback:entry})
 }
 function advance(){
  let rest=deck.slice(1)
  if(config.gp&&answer.length>=10||i===19&&answer.length>=30)return finish(s)
  if(!config.gp&&!s.feedback.ok&&i===4)rest.push(w)
  if((i===5)&&score>=10)return finish(s)
  if(!rest.length&&(config.gp||[0,5,8,9,12,19,23].includes(i)))rest=refill()
  if(!rest.length||!lives)return finish(s)
  S({...s,deck:rest,feedback:null,asked:Date.now()})
 }
 useEffect(()=>{
  if(config.gp||s.end||![0,9].includes(i))return
  const t=setTimeout(()=>finish(latest.current,s.deadline),Math.max(0,s.deadline-Date.now()))
  return ()=>clearTimeout(t)
 },[roundId,s.end,s.deadline])
 useEffect(()=>{
  if(!s.feedback||s.end||s.hurt)return
  const t=setTimeout(advance,i===19?460:i===0||i===9?480:s.feedback.skipped?480:s.feedback.typo?1400:s.feedback.ok?700:i===8?750:1600)
  return ()=>clearTimeout(t)
 },[s.feedback,s.end,s.hurt])
 function retry(p,i2=i){
  if(i2!==i)add('start',{game:games[i2]})
  ended.current=false;L(false)
  baseline(new Set(awards({attempts,records})))
  const byId=new Map(eligible(all).map(w=>[w.id,w]))
  const next=p.map(w=>byId.get(w.id)).filter(Boolean)
  // Retrying misses may have just one target. Draw five distinct alternatives from unlocked words.
  if(i2===4&&next.length<6){
   const unlocked=[...byId.values()]
   if(!next.length||next.some(w=>choices(4,w,next,unlocked).length!==6))return exit()
  }else if(next.length<rules[i2].minimum)return exit()
  S(round(i2,next,i2===i&&rev))
 }
 useEffect(()=>{
  if(!s.hurt)return
  const id=setTimeout(()=>{
   if(!lives)finish(latest.current)
   else S(prev=>({...prev,hurt:false}))
  },850)
  return ()=>clearTimeout(id)
 },[s.hurt,lives])
 if(s.end)return <Result focus={config.focus} {...{s,retry,exit,records}} earned={awards({attempts,records}).filter(t=>!initialAwards.has(t))}/>
 if(i===23)return <Blocchi key={roundId} {...{s,exit}} best={bestScore?.score||0} submit={(choice,points)=>grade(w,choice.id===w.id,rev?choice.it:choice.en,{score:points})} over={points=>finish({...s,score:points,reason:'No room left'})}/>
 return <div className={'game playing mode-'+i}>
  {s.hurt&&<div className="heartbreak" role="status"><span>💔</span><strong>{lives} {lives===1?'life':'lives'} left</strong></div>}
  <div className="game-top"><Combo value={s.combo}/>
   <div className="row spread"><button aria-label="Leave game" onClick={()=>L(!leave)}><X/></button><h3>{game}</h3>
   {config.gp||i===19?<b>{answer.length} / {config.gp?10:30}</b>:i===0||i===1?<GameClock key={roundId} {...{i,begin}}/>:i===9?<Fuse deadline={s.deadline}/>:i===10?<b>{answer.length} moves</b>:i===15||i===8?
    <span className="hearts" aria-label={lives+' lives'}>{[0,1,2].map(k=><Heart key={k} size={19} fill={k<lives?'currentColor':'none'} className={s.hurt&&k===lives?'lost-heart':k<lives?'bad':''}/>)}</span>
    :<b>{i===4?deck.length+' left':(i===5)?score+' / 10 right':score+' right'}</b>}</div>
   {leave&&<div className="row leave"><button onClick={()=>L(false)}>Keep playing</button><button onClick={exit}>End game</button></div>}
  </div>
   {i===9&&<div className="bomb-strip"><Bomb size={19}/> Stage {1+Math.floor(score/10)}<span>+{bonus(score)}s / −5s</span></div>}
  {i===19?<Reaction key={roundId+"-"+(answer.length-Number(!!s.feedback))} {...{w,s,grade}}/>:i===15?<Serpente key={roundId} {...{s,w,grade}} leave={leave||s.hurt} onCrash={()=>S({...s,lives:lives-1,hurt:true,combo:0})}/>:i===10?<Memory s={s} grade={grade}/>:i===1?<Match {...{s,grade}}/>:<Question all={all} key={roundId+'-'+(answer.length-Number(!!s.feedback))} {...{w,i,s,grade}}/>}
  <p className="game-count">{i===1||i===10?score+' / '+rules[i].minimum+' pairs':i===8?score+' cleared':score+' right'} · {acc(answer.filter(a=>!a.skipped))} accuracy · <b className={s.xp<0?'bad':'lime'}>{signed(s.xp)} XP</b></p>
  {!config.gp&&bestScore&&<small className="target-score"><Trophy size={15}/> Personal best · {display(i,bestScore)}</small>}
 </div>
}
function Result({focus,s,retry,exit,records,earned}){
 const {i,score,pool,result,best,roundId,answer}=s
 const missed=[...new Set(answer.filter(a=>!a.ok&&!a.ignored).map(a=>a.w))]
 const changes=answer.filter(a=>a.before!==a.after)
 const personalBest=best?(lowerWins(i)?metric(i,result)<metric(i,best):score>best.score):score>0
 return <div className="game result">
  <div className="result-actions"><button onClick={exit}><ArrowLeft/>{focus?"Back to plan":"Done"}</button>{!focus&&<button className="primary" onClick={()=>retry(pool)}><RotateCcw/>Play again</button>}</div>
  <Trophy size={44} color="var(--lime)"/><h1>{personalBest?'New personal best!':'Round complete'}</h1>
  <p>{s.reason&&<strong>{s.reason} · </strong>}{games[i]} · {i===1?'10 pairs':result.seconds+' seconds'} · <b className={result.xp<0?'bad':'lime'}>{signed(result.xp)} XP</b></p>
  <div className="score-panel">{[[i===1?'Time':i===10?'Moves':i===12?'Streak':i===8?'Cleared':'Score',display(i,result)],['Best',display(i,personalBest||!best?result:best)],['Accuracy',acc(answer.filter(a=>!a.skipped))]].map(([k,v])=><section key={k}><small>{k}</small><h2>{v}</h2></section>)}</div>
  {i===19&&score>0&&<p>Average correct reaction · {Math.round(answer.filter(a=>a.ok).reduce((n,a)=>n+a.reaction,0)/score)} ms</p>}
  {earned.length>0&&<div className="new-medals" role="status"><strong><Trophy size={19}/> {earned.length===1?'Badge unlocked':'Badges unlocked'}</strong>{earned.map(name=><span key={name}>{name}</span>)}</div>}
  {rules[i].board&&<Board {...{i,records,current:roundId}}/>}
  {i===10&&<> · No XP loss for misses</>}{i!==10&&i!==5&&<><h3>Missed words</h3>{missed.map(x=><p key={x.id}>{x.it} · {x.en}</p>)}{!missed.length?<p>None</p>:<button className="wide" onClick={()=>retry(missed,4)}>Retry misses in Gauntlet</button>}</>}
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
 const [options]=useState(()=>[0,3,4,8,9,12].includes(i)?choices(i,w,s.pool,eligible(all)):[])
 const prompt=s.rev?w.en:w.it,solution=x=>s.rev?x.it:x.en
 const fb=s.feedback,done=!!fb
 if(i===12)return <Peek {...{prompt,solution,options,w,s,grade}}/>
 return <>
  {i===8?<Falling prompt={prompt} asked={s.asked} done={done} expired={()=>grade(w,false,'Time ran out')}/>:
   <section className="prompt">
    {(i===5)&&<button className="skip-word" disabled={done} onClick={()=>grade(w,false,'Skipped',{skipping:true})}>Skip →</button>}
    <small>{i===5?'Translate into Italian':s.rev?'English to Italian':'Italian to English'}</small>
    <h1>{i===5?w.en:prompt}</h1>
   </section>}
  {
   i===5?<TypeAnswer done={done} submit={value=>grade(w,checkTyped(value,w.it,i===5),value)}/>:
   <div className="choices">{options.map(x=><button key={x.id} disabled={done}
    className={done&&x===w?'good':chosen===x?'wrong':''}
    onClick={()=>{C(x);grade(w,x===w,solution(x))}}>{solution(x)}</button>)}</div>}
  {done&&<h3 role="status" className={'feedback '+(fb.ok?'lime':fb.ignored?'neutral':'bad')}>{fb.skipped?'Skipped':fb.typo?'Accepted typo':fb.ok?'Correct':fb.ignored?'No penalty':'Incorrect'} · {w.it} / {w.en}</h3>}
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

function Ossessione({config,all,records,exit}){
 const [run]=useState(()=>({id:uid(),begin:Date.now(),ids:new Set(config.pool.map(w=>w.id)),seen:new Map(),again:new Map(),log:[],combo:0,peak:0,xp:0,right:0}))
 const pool=eligible(all).filter(w=>run.ids.has(w.id))
 const [id,setId]=useState(()=>weakest(pool,run.seen,run.again,0)?.id)
 const [finished,end]=useState(false),[text,type]=useState(''),[limit,more]=useState(50)
 const input=useRef(null),lock=useRef(false)
 const w=pool.find(v=>v.id===id)
 const n=run.log.length,last=run.log[n-1]
 useLayoutEffect(()=>{
  lock.current=false
  if(finished)window.scrollTo(0,0)
  else if(!w&&pool.length){type('');setId(weakest(pool,run.seen,run.again,n).id)}
  else if(!w)finish()
 },[finished,n,w?.id])
 function finish(){
  if(run.ended)return
  run.ended=true
  if(!n)return exit()
  const ms=Date.now()-run.begin
  add('record',{game:games[24],scoring:2,roundId:run.id,ms,seconds:Math.round(ms/1000),score:run.peak,combo:run.peak,correct:run.right,count:n,xp:run.xp})
  end(true)
 }
 function answer(skip){
  if(lock.current||run.ended||!w||(!skip&&![...text].some(isLetter)))return
  lock.current=true
  const given=text.trim()
  const exact=pool.find(v=>clean(v.en)===clean(w.en)&&clean(v.it)===clean(given))
  const ok=!skip&&(!!exact||checkTyped(given,w.it,true))
  const delta=ok?regularDelta(w,rules[24].xp):0
  run.combo=ok?run.combo+1:0
  run.peak=Math.max(run.peak,run.combo)
  run.seen.set(w.id,n)
  run.again.delete(w.id)
  if(ok){
   run.right++
   run.xp+=delta
   add('attempt',{game:games[24],word:w.id,roundId:run.id,combo:run.combo,ok,delta,regular:true,direction:'written'})
  }else {add('attempt',{game:games[24],spellingMiss:w.id});run.again.set(w.id,n+Math.min(5,pool.length))}
  run.log.push({en:w.en,it:w.it,given,ok,skip,delta,typo:ok&&!exact})
  const updated=pool.map(v=>v===w?{...v,pct:v.pct+delta,attempts:[{at:Date.now()}]}:v)
  setId(weakest(updated,run.seen,run.again,n+1).id)
  type('')
  input.current?.focus()
  refresh(x=>x+1)
 }
 const [,refresh]=useState(0)
 if(finished)return <div className="game result">
  <div className="result-actions"><button onClick={exit}><ArrowLeft/>Games</button></div>
  <Trophy size={40} className="lime"/><h1>{run.peak} in a row</h1>
  <p>{run.right} / {n} right · {Math.round(100*run.right/n)}% · +{run.xp} XP</p>
  <Board i={24} records={records} current={run.id}/>
  <h3>Transcript · Latest first</h3>
  {run.log.slice(-limit).reverse().map((a,j)=><div className="answer-line" key={j}>
   {a.ok?<Check className="lime"/>:<X className="bad"/>}
   <div><b>{a.en}</b> · {a.it}{(!a.ok||a.typo)&&<small>{a.skip?'Skipped':(a.typo?'Accepted':'You typed')+' · '+a.given}</small>}</div><b>+{a.delta}</b>
  </div>)}
  {n>limit&&<button onClick={()=>more(limit+50)}>Show earlier answers</button>}
 </div>
 if(!w)return null
 return <div className="game playing oss">
  <div className="game-top"><div className="row spread"><button onClick={finish}><X size={17}/>End</button><h3>Ossessione</h3><b className="lime">+{run.xp} XP</b></div></div>
  <div className="ossline row spread"><small>{Math.min(25,pool.length)} in rotation</small>{run.combo>=5?<Combo value={run.combo}/>:<b>{run.combo} streak</b>}<small>{run.right}/{n} right</small></div>
  <section className="prompt"><small>ENGLISH → ITALIAN · {w.pct}%</small><h1>{w.en}</h1></section>
  <form onSubmit={e=>{e.preventDefault();answer(false)}}>
   <input autoFocus ref={input} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go" lang="it" aria-label="Type in Italian" placeholder="Type in Italian" value={text} onChange={e=>type(e.target.value)}/>
   <div className="row" onPointerDown={e=>e.preventDefault()}>
    <button type="button" onClick={()=>answer(true)}>Skip</button>
    <button className="primary" disabled={![...text].some(isLetter)}>Check <Check size={18}/></button>
   </div>
  </form>
  <div className="ossfeedback" aria-live="polite" key={n}>{last?<><small>{last.en}</small>
   <strong className={last.ok?'lime':'bad'}>{last.skip?'Skipped':last.ok?(last.typo?'Typo accepted':'Correct'):'Missed'} · {last.it}</strong>
   <small>{last.ok?last.delta?'+'+last.delta+' XP':'Ready for La Prova':pool.length>1?'Coming back soon':'Try again'}</small></>:<small>Enter to check · No XP loss</small>}</div>
 </div>
}
