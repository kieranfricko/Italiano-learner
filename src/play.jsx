import {useState,useEffect,useRef,useLayoutEffect} from 'react'
import {Serpente} from './snake'
import {DailyCards} from './daily'
import {Castle,Flag,Waypoints,TimerReset,Apple,Search,LetterText,Crown,Shield,X,Bomb,CarFront,Eye,Brain,Play,Trophy,Heart,Timer,Check,Zap,Copy,LifeBuoy,Keyboard,Shuffle,CloudRain,RotateCcw,ArrowLeft,Minus} from 'lucide-react'
import {levels,regularDelta,measure,games,acc,date,pick,shuffle,eligible,uid,signed} from './model'
import {rules,blitzMs,dropMs,clean,checkTyped,isLetter,distinctWords,choices,timer,display,metric,topFive,xpChange,bonus,lowerWins} from './arcade'
import {Combo,Reaction} from './extras'
import {arcade} from './competition'
import {add} from './store'
import {awards} from './insights'

import {Memory,Traffic,Peek,Fuse} from './modes'
export const icons={21:Castle,0:Zap,1:Copy,3:LifeBuoy,4:Trophy,5:Keyboard,6:Shuffle,8:CloudRain,9:Bomb,10:Brain,11:CarFront,12:Eye,13:Crown,14:Shield,15:Apple,16:LetterText,17:Search,18:Waypoints,19:TimerReset,20:Flag}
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
export function Library({open,records,daily,today,played,cup,defense}){
 return <><h1>Games</h1><DailyCards {...{open,daily,today}}/><button className="cup-link" data-unplayed={!played(20)||undefined} onClick={()=>open({game:20})}><Flag/><span><b>Arcade Grand Prix</b><small>{cup?'Resume · Round '+(cup.rounds.length+1):'5 events · 14 bots · 1 champion'}</small></span><Play/></button><button className="cup-link td-link" data-unplayed={!played(21)||undefined} onClick={()=>open({game:21})}><Castle/><span><b>La difesa del borgo</b><small>{defense?'Riprendi · Ondata '+defense.wave:'Toscana · Endless tower defense'}</small></span><Play/></button><div className="arcade">{arcade.map(i=>{
  const Icon=icons[i],best=topFive(records,i)[0]
  return <button key={i} className={'tile t'+i} data-unplayed={!played(i)||undefined} onClick={()=>open({game:i})}><Icon className="art"/>
   <section><h2>{games[i]}</h2><span>{rules[i].description}</span>
   <b>{best?'Best · '+display(i,best):'Play'}</b></section>
  </button>
 })}</div></>
}
export function Setup({m,all,tags,start,records}){
 const [selected,set]=useState(m.tags||[]),[fav,F]=useState(false),[legend,L]=useState(false),[weak,W]=useState(!!m.weak),[rev,R]=useState(false)
 const i=m.game,{minimum:n,description,board,xp,reverse}=rules[i]
 let pool=all.filter(w=>(!fav||w.fav)&&(!weak||w.attempts.length&&w.pct<60)&&(!selected.length||w.tags.some(t=>selected.includes(t))))
 if(i===15)pool=pool.filter(w=>/^[a-zàèéìòù]{1,12}$/i.test(w.it))
 if(n>1)pool=distinctWords(pool)
 if((i===5))pool=pool.filter(w=>[...w.it].some(isLetter))
 const valid=eligible(pool,n,legend)
 return <><h2>{games[i]}</h2>
 <button disabled={valid.length<n} className="primary wide" onClick={()=>start({i,pool:valid,rev})}><Play/>Play game</button>
 <p>{description} · <b className="lime">+{xp} XP per {[1,10].includes(i)?'pair':'correct answer'}</b>
 {i!==5&&<> · <b className="bad">−{xp/2} for a miss</b></>}</p>
 {rules[i].help&&<p>{rules[i].help}</p>}
 <small>Regular games build mastery up to 90%. La Prova unlocks the final 10%.</small>
 {i===5&&<p>One typo is OK. Other misses stay in this round’s transcript and won’t change your word stats or XP.</p>}
 {board&&<details className="score-preview"><summary><Trophy size={18}/> Top 5 · {board}</summary><Board {...{i,records}}/></details>}
 <h3>Choose tags</h3><div className="chips"><button className={!selected.length?'on':''} onClick={()=>set([])}>All words</button>
 {Object.entries(tags).filter(([,v])=>!v.hidden).map(([id,t])=><button key={id} className={selected.includes(id)?'on':''} onClick={()=>set(selected.includes(id)?selected.filter(k=>k!==id):selected.concat(id))}>{t.name}</button>)}</div>
 {[[fav,F,'Favorites only'],[weak,W,'Weak words only · practiced, below 60%'],[legend,L,'Include Leggenda'],...(reverse?[[rev,R,'Show English first']]:[])].map(([v,f,t])=><label className="check" key={t}><input type="checkbox" checked={v} onChange={()=>f(!v)}/>{t}</label>)}
 {valid.length<n?<p className="bad">Not enough words. {games[i]} needs {n} unique {n===1?'word':'words'}{n>1?' with distinct meanings':''}. You selected {pool.length}.</p>:<p>{valid.length} eligible words · {pool.length-valid.length} Leggenda skipped</p>}
</>
}

function round(i,pool,rev){
 const deck=pick(pool,i===4?100:i===1?10:i===10?8:(i===5)?20:pool.length)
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
export function Game({config,exit,records,all,attempts,onRace}){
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
  if(i===11){result.trafficVersion=2;result.crash=!!next.crash}
  if(config.gp){
   result.exhibition=true
   add('record',result)
   onRace(result)
   return
  }
  add('record',result)
  S({...next,end,best,result})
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
  const entry={...a,before,after,w:word,ignored,skipped,given,typo:ok&&i===5&&clean(given)!==clean(word.it)}
  const next={...s,combo,peak:Math.max(s.peak||0,combo),xp:s.xp+delta,score:score+Number(ok),answer:[...answer,entry],lives:lives-Number(!config.gp&&!ok&&[8,15].includes(i)),...extra}
  if(i===9){
   next.deadline+=ok?bonus(score)*1000:-5000
   if(next.deadline<=at)return finish(next,at)
  }
  if(i===15){
   if(!next.lives)return finish(next)
   const rest=deck.slice(1)
   S({...next,deck:rest.length?rest:pick(pool,pool.length),asked:at})
   return
  }
  if(i===12&&!ok)return finish(next,at)
  if(i===1||i===10){
   if(next.score===rules[i].minimum)finish(next,at)
   else S(next)
  }else S({...next,feedback:entry})
 }
 function advance(){
  let rest=deck.slice(1)
  if(i===11&&!s.feedback.ok)return finish(s)
  if(config.gp&&answer.length>=10||i===19&&answer.length>=30)return finish(s)
  if(!config.gp&&!s.feedback.ok&&i===4)rest.push(w)
  if((i===5)&&score>=10)return finish(s)
  if(!rest.length&&(config.gp||[0,5,8,9,11,12,19].includes(i)))rest=pick(pool,pool.length)
  if(!rest.length||!lives)return finish(s)
  S({...s,deck:rest,feedback:null,asked:Date.now()})
 }
 useEffect(()=>{
  if(config.gp||s.end||![0,9].includes(i))return
  const t=setTimeout(()=>finish(latest.current,s.deadline),Math.max(0,s.deadline-Date.now()))
  return ()=>clearTimeout(t)
 },[roundId,s.end,s.deadline])
 useEffect(()=>{
  if(!s.feedback||s.end)return
  const t=setTimeout(advance,i===11?(s.feedback.ok?420:1100):i===19?460:i===0||i===9?480:s.feedback.skipped?480:s.feedback.typo?1400:s.feedback.ok?700:1600)
  return ()=>clearTimeout(t)
 },[s.feedback,s.end])
 function retry(p,i2=i){
  if(i2!==i)add('start',{game:games[i2]})
  ended.current=false;L(false)
  baseline(new Set(awards({attempts,records})))
  const byId=new Map(all.map(w=>[w.id,w]))
  S(round(i2,p.map(w=>byId.get(w.id)??w),i2===i&&rev))
 }
 if(s.end)return <Result {...{s,retry,exit,records}} earned={awards({attempts,records}).filter(t=>!initialAwards.has(t))}/>
 return <div className={'game playing mode-'+i}>
  <div className="game-top"><Combo value={s.combo}/>
   <div className="row spread"><button aria-label="Leave game" onClick={()=>L(!leave)}><X/></button><h3>{game}</h3>
   {config.gp||i===19?<b>{answer.length} / {config.gp?10:30}</b>:i===0||i===1?<GameClock key={roundId} {...{i,begin}}/>:i===9?<Fuse deadline={s.deadline}/>:i===10?<b>{answer.length} moves</b>:i===11?<b className="drive-life"><Heart size={17} fill="currentColor"/> 1 life</b>:i===15||i===8?
    <span className="hearts" aria-label={lives+' lives'}>{[0,1,2].map(k=><Heart key={k} size={19} fill={k<lives?'currentColor':'none'} className={k<lives?'bad':''}/>)}</span>
    :<b>{i===4?deck.length+' left':(i===5)?score+' / 10 right':score+' right'}</b>}</div>
   {leave&&<div className="row leave"><button onClick={()=>L(false)}>Keep playing</button><button onClick={exit}>End game</button></div>}
  </div>
   {i===9&&<div className="bomb-strip"><Bomb size={19}/> Stage {1+Math.floor(score/10)}<span>+{bonus(score)}s / −5s</span></div>}
  {i===19?<Reaction key={roundId+"-"+(answer.length-Number(!!s.feedback))} {...{w,s,grade}}/>:i===15?<Serpente key={roundId} {...{s,w,grade,leave}} onCrash={()=>{if(lives<=1)finish(s);else S({...s,lives:lives-1})}}/>:i===10?<Memory s={s} grade={grade}/>:i===1?<Match {...{s,grade}}/>:<Question leave={leave} crash={()=>finish({...s,crash:true})} all={all} key={roundId+'-'+(answer.length-Number(!!s.feedback))} {...{w,i,s,grade}}/>}
  <p className="game-count">{i===1||i===10?score+' / '+rules[i].minimum+' pairs':i===11?score+' km':i===8?score+' cleared':score+' right'} · {acc(answer.filter(a=>!a.skipped))} accuracy · <b className={s.xp<0?'bad':'lime'}>{signed(s.xp)} XP</b></p>
  {!config.gp&&bestScore&&<small className="target-score"><Trophy size={15}/> Personal best · {display(i,bestScore)}</small>}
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
  {i===11&&<p className="bad">{result.crash?'Roadblock hit · No word penalty':'Wrong lane · '+answer.at(-1)?.w.it+' = '+answer.at(-1)?.w.en}</p>}
  <div className="score-panel">{[[i===1?'Time':i===10?'Moves':i===11?'Distance':i===12?'Streak':i===8?'Cleared':'Score',display(i,result)],['Best',display(i,personalBest||!best?result:best)],['Accuracy',acc(answer.filter(a=>!a.skipped))]].map(([k,v])=><section key={k}><small>{k}</small><h2>{v}</h2></section>)}</div>
  {i===19&&score>0&&<p>Average correct reaction · {Math.round(answer.filter(a=>a.ok).reduce((n,a)=>n+a.reaction,0)/score)} ms</p>}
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

function Question({w,i,s,grade,all,leave,crash}){
 const [chosen,C]=useState(null)
 const [options]=useState(()=>[0,3,4,8,9,11,12].includes(i)?choices(i,w,s.pool,all):[])
 const prompt=s.rev?w.en:w.it,solution=x=>s.rev?x.it:x.en
 const fb=s.feedback,done=!!fb
 if(i===11)return <Traffic {...{prompt,solution,options,w,s,grade,leave,crash}}/>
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
