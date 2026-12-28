import {useEffect,useLayoutEffect,useState,useRef,useId} from 'react'
import {Crown,Shield,ChevronRight,Play,ArrowLeft,Trophy,Check,X,Hourglass,LockKeyhole,Timer,ShieldCheck,SlidersHorizontal,Search} from 'lucide-react'
import {PROVA,DEFENSE,readyAt,trialDelta,shuffle,date,signed,uid,games,norm} from './model'
import {clean,isLetter} from './arcade'
import {Scramble} from './scramble'
import {awards} from './insights'
import {add} from './store'

const when=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const plural=n=>n+(n===1?' word':' words')
function queues(all,i){
 const now=Date.now(),ready=[],waiting=[]
 for(const w of all){
  const at=readyAt(w,i)
  if(at<=now)ready.push(w)
  else if(Number.isFinite(at))waiting.push({w,at})
 }
 waiting.sort((a,b)=>a.at-b.at)
 return {ready,waiting}
}
function Cup({number}){
 const id=useId().replace(/[^a-zA-Z0-9]/g,'')
 return <svg viewBox="0 0 160 150" aria-hidden="true" className="prize-cup">
  <defs>
   <linearGradient id={id+'metal'}><stop stopColor="#9d500d"/><stop offset=".19" stopColor="#ffc247"/><stop offset=".31" stopColor="#fff3a9"/><stop offset=".48" stopColor="#ffc954"/><stop offset=".78" stopColor="#cb7018"/><stop offset="1" stopColor="#ffe98b"/></linearGradient>
  </defs>
  <g stroke={`url(#${id}metal)`} strokeWidth="8" fill="none"><path d="M45 29H18Q18 73 58 71M115 29H142Q142 73 102 71"/></g>
  <g fill={`url(#${id}metal)`} stroke="#ffe593" strokeWidth=".9">
   <path d="M74 77H86L88 99Q91 106 104 109V115H56V109Q69 106 72 99Z"/>
   <path d="M40 20H120C119 61 109 88 80 88S41 61 40 20Z"/>
   <rect x="36" y="14" width="88" height="9" rx="4"/>
   <path d="M48 113H112L117 138H43Z" fill="#283048"/>
   <rect x="38" y="137" width="84" height="6" rx="2"/>
  </g>
  <path d="M80 32L86 45L101 47L90 57L93 72L80 65L67 72L70 57L59 47L74 45Z" fill="#994f0b" stroke="#fff4b0" strokeWidth="2"/>
  <path d="M19 78L22 86L30 89L22 92L19 100L16 92L8 89L16 86ZM131 1L134 9L142 12L134 15L131 23L128 15L120 12L128 9Z" fill="#fff2ad"/>
  <text x="80" y="130" textAnchor="middle" fontWeight="900" fontSize="14" letterSpacing="2" fill="#ffe5a0">{number?String(number).padStart(3,'0'):'IT'}</text>
 </svg>
}
export function TrialCards({all,open,home=false,played}){
 const cards=[PROVA,DEFENSE].map(i=>({i,...queues(all,i)})).filter(c=>!home||c.ready.length)
 if(!cards.length)return null
 return <div className={'trial-cards'+(home?' home-trials':'')}>{cards.map(({i,ready,waiting})=>{
  const defense=i===DEFENSE,Icon=defense?Shield:Crown
  const finals=ready.filter(w=>w.passedAt!=null).length
  return <button key={i} className={defense?'silver-door':'gold-door'} data-unplayed={(!home&&!played(i))||undefined} onClick={()=>open({game:i})}>
   <Icon/><span><b>{games[i]}</b><small>{ready.length?plural(ready.length)+' ready':waiting.length?'Next · '+when(waiting[0].at):defense?'Defend 100% after 30 days':'Unlock at 90% mastery'}</small>
    {!!ready.length&&<small>{defense?'Win a place in the Trophy Room':(ready.length-finals)+' first tests · '+finals+' retests'}</small>}</span><ChevronRight/>
  </button>
 })}</div>
}

function optionsFor(word,all){
 const italian=new Set(),english=new Set(),result=[]
 function take(w){
  const key=clean(w.it),meanings=w.en.split(',').map(clean).filter(Boolean)
  if(!key||!meanings.length||italian.has(key)||meanings.some(v=>english.has(v)))return
  result.push(w);italian.add(key);meanings.forEach(v=>english.add(v))
 }
 take(word)
 if(!result.length||![...word.it].some(isLetter))return []
 const frequency=new Map(word.tags.map(t=>[t,all.filter(w=>w.tags.includes(t)).length]))
 const similarity=w=>w.tags.reduce((n,t)=>n+(frequency.has(t)?1/frequency.get(t):0),0)
 for(const candidate of shuffle(all).sort((a,b)=>similarity(b)-similarity(a))){
  take(candidate)
  if(result.length===8)break
 }
 return shuffle(result)
}
export function TrialSetup({m,all,tags,start}){
 const i=m.game,defense=i===DEFENSE
 const [selected,set]=useState([])
 const {ready,waiting}=queues(all,i)
 const eligible=ready.filter(w=>!selected.length||w.tags.some(t=>selected.includes(t)))
 const [error,E]=useState('')
 function launch(){
  const pool=[]
  for(const w of shuffle(eligible).sort((a,b)=>Number(!!b.passedAt)-Number(!!a.passedAt))){
   const opts=optionsFor(w,all)
   if(opts.length===8)pool.push({w,options:opts})
   if(pool.length===5)break
  }
  if(!pool.length)return E('Not enough distinct translations. Each tested word needs seven different alternatives in your vocabulary.')
  start({trial:i,pool})
 }
 return <section className="trial-setup">
  <h2>{defense?<Shield/>:<Crown/>}{games[i]}</h2>
  <button className="wide gold-button" disabled={!eligible.length} onClick={launch}><Play/>Play game</button>
  <p>{defense?'Defend each word 30 days after reaching Leggenda. Win all three challenges to earn a permanent trophy. One or more misses send that word back to 90%.':
   'Regular games take you to 90%. Pass all three challenges to reach 95%, then pass again at least 24 hours later for 100% and Leggenda. Each miss costs 2 points instead.'}</p>
  <div className="trial-note">{defense?'Build first, then translate both ways in four seconds each.':'Translate both ways in five seconds each, then build the Italian word.'} Choose from eight answers. The letter challenge is untimed.</div>
  {ready.length>0&&<><h3>Choose tags</h3><div className="chips">
   <button className={!selected.length?'on':''} onClick={()=>{set([]);E('')}}>All words</button>
   {Object.entries(tags).filter(([k,t])=>!t.hidden&&ready.some(w=>w.tags.includes(k))).map(([k,t])=>
    <button key={k} className={selected.includes(k)?'on':''} onClick={()=>{set(selected.includes(k)?selected.filter(x=>x!==k):[...selected,k]);E('')}}>{t.name}</button>)}
  </div></>}
  <h3>{plural(eligible.length)} ready</h3>
  {waiting.length>0&&<p><Hourglass size={16}/> Next unlock · {when(waiting[0].at)} ({waiting.length} waiting)</p>}
  {!ready.length&&!waiting.length&&<p>{defense?'Reach 100% in La Prova to start the 30-day wait.':'Get a word to 90% in any regular game to qualify.'}</p>}
  <small>Up to five words per run. Wrong choices come from your full collection, favoring shared tags.</small>
  {error&&<p role="alert" className="bad">{error}</p>}

 </section>
}

const rounds={
 recognition:['Recognition','Italian → English','Trust your first instinct.'],
 recall:['Recall','English → Italian','Find the Italian before time runs out.'],
 build:['Construction','Build the Italian','Watch out for extra letters. Take your time.']
}
function Countdown({go}){
 const [n,N]=useState(3)
 useEffect(()=>{
  const t=setTimeout(()=>n===1?go():N(n-1),800)
  return ()=>clearTimeout(t)
 },[n])
 return <div className="countdown" role="status"><b key={n}>{n}</b><small>Get ready</small></div>
}

function TestQuestion({item,stage,defense,submit}){
 const {w}=item
 const [options]=useState(()=>shuffle(item.options))
 const build=stage==='build',rev=stage!=='recognition'
 const ms=defense?4000:5000
 const [deadline]=useState(()=>Date.now()+ms)
 const [left,L]=useState(ms)
 const locked=useRef(false)
 function answer(value,correct){
  if(locked.current)return
  locked.current=true
  const timeout=!build&&Date.now()>=deadline
  submit({word:w.id,stage,direction:rev?'en-it':'it-en',ok:!timeout&&correct,given:timeout?'Time ran out':value})
 }
 useEffect(()=>{
  if(build)return
  const t=setInterval(()=>{
   const left=deadline-Date.now()
   if(left<=0)answer('',false)
   else L(left)
  },50)
  return ()=>clearInterval(t)
 },[])
 const prompt=rev?w.en:w.it
 return <div className="challenge-question">
  <section className="test-prompt"><div className="row spread"><small>{rounds[stage][1]}</small>
   {build?<small>Untimed</small>:<b className={left<1500?'bad':''}><Timer size={16}/> {(left/1000).toFixed(1)}s</b>}</div>
   <h1>{prompt}</h1>
   {!build&&<div style={{width:100*left/ms+'%'}}/>}
  </section>
  {build?<Scramble word={w.it} extras={defense?5:3} done={false} submit={v=>answer(v,clean(v)===clean(w.it))}/>:
   <div className="choices">{options.map(o=><button key={o.id} onClick={()=>answer(rev?o.it:o.en,o.id===w.id)}>{rev?o.it:o.en}</button>)}</div>}
 </div>
}

function makeDeck(config){
 const order=config.trial===DEFENSE?['build','recall','recognition']:['recognition','recall','build']
 let last
 return order.map(stage=>{
  const items=shuffle(config.pool)
  if(items.length>1&&items[0]===last)items.push(items.shift())
  last=items.at(-1)
  return {stage,items}
 })
}
export function Challenge({config,all,attempts,records,exit}){
 const i=config.trial,defense=i===DEFENSE,game=games[i]
 const [deck]=useState(()=>makeDeck(config))
 const [id]=useState(uid),[oldAwards]=useState(()=>new Set(awards({attempts,records})))
 const [phase,P]=useState(0),[idx,I]=useState(0),[step,S]=useState('ready')
 const [answers,A]=useState([]),[results,R]=useState([])
 const [leaving,L]=useState(false)
 const elapsed=useRef(0),started=useRef(0)
 const {stage,items}=deck[phase],item=items[idx],count=items.length
 const [title,sub,line]=rounds[stage]
 useLayoutEffect(()=>{window.scrollTo(0,0)},[step,idx,phase])
 function begin(){started.current=Date.now();S('play')}
 function submit(a){
  const history=answers.concat(a)
  A(history)
  let list=results
  if(phase===2){
   const w=all.find(x=>x.id===a.word),checks=history.filter(x=>x.word===a.word)
   const misses=checks.filter(x=>!x.ok).length,now=Date.now()
   const valid=w&&readyAt(w,i)<=now
   const delta=valid?trialDelta(w,i,misses):0
   if(valid)add('attempt',{word:w.id,game,roundId:id,trial:i,misses,delta,ok:!misses,
    checks:checks.map(({direction,ok})=>({direction,ok}))})
   list=results.concat({w:w||item.w,checks,misses,delta,valid,after:w?w.pct+delta:item.w.pct})
   R(list)
  }
  if(idx+1<count){I(idx+1);return}
  elapsed.current+=Date.now()-started.current
  if(phase<2){I(0);P(phase+1);S('ready');return}
  add('record',{game,roundId:id,ms:elapsed.current,seconds:Math.round(elapsed.current/1000),
   count:history.length,score:list.filter(r=>r.valid&&!r.misses).length,xp:list.reduce((n,r)=>n+r.delta,0)})
  S('end')
 }
 const wins=results.filter(r=>r.valid&&!r.misses)
 const Icon=defense?ShieldCheck:Crown
 if(step==='end'){
  const newly=awards({attempts,records}).filter(b=>!oldAwards.has(b))
  const crowned=wins.filter(x=>x.after===100).length
  return <div className="game result trial-final">
   <div className="result-actions"><button onClick={()=>exit(false)}><ArrowLeft/>Done</button><button className="gold-button" onClick={()=>exit(true)}><Trophy/>Trophy Room</button></div>
   <section className={'champ-stage '+(wins.length?'victory':'')}>
    {defense&&wins.length?<Cup/>:<Icon size={60}/>}
    <small>{game} · {wins.length} / {count} passed</small>
    <h1>{!wins.length?'Keep going!':defense?(wins.length===1?'Trophy earned!':wins.length+' trophies earned!'):crowned?'Leggenda!':'Bravissimo!'}</h1>
    <span>{wins.length?(defense?(wins.length===1?'Your word is on display.':'Your words are on display.'):crowned?'Defend your crown in 30 days.':'Come back in 24 hours for the final test.'):'Review the answers below and give it another shot.'}</span>
   </section>
   {newly.length>0&&<div className="new-medals"><strong>Badges unlocked</strong>{newly.map(b=><span key={b}>{b}</span>)}</div>}
   <h3>Round transcript</h3>
   {results.map(r=><section className="exam-row" key={r.w.id}>
    <div className="row spread"><b>{r.w.it}</b><strong className={r.misses?'bad':'gold-text'}>{r.w.pct}% → {r.after}%</strong></div>
    <small>{r.w.en}</small>
    <p>{!r.valid?'Already updated on another device or unavailable.':r.misses?signed(r.delta)+' XP':defense?'🏆 Trophy earned':r.after===100?'♛ Leggenda · Defense in 30 days':'Passed · Retest in 24 hours'}</p>
    {r.checks.map(c=><div className="row" key={c.stage}>{c.ok?<Check size={16} className="lime"/>:<X size={16} className="bad"/>}<small>{rounds[c.stage][0]} · {c.given}</small></div>)}
   </section>)}
  </div>
 }
 return <div className="game trials">
  <div className="game-top"><div className="row spread">
   <button aria-label="Leave game" onClick={()=>L(!leaving)}><X/></button><b>{game}</b><small>Round {phase+1} / 3</small>
  </div>{leaving&&<div className="trial-leave"><p>Finished words are saved. Unfinished words won’t count.</p>
   <button onClick={()=>L(false)}>Stay</button> <button onClick={()=>exit(false)}>Leave</button></div>}</div>
  {step==='ready'?<section className="champ-stage" key={stage}>
   <div className="trial-emblem"><Icon size={56}/></div>
   <small>{['Get ready','Raise the stakes','Final round'][phase]} · {plural(count)}</small>
   <h1>{title}</h1><b>{sub}</b>
   <p>{line} {stage!=='build'&&(defense?'4 seconds per word.':'5 seconds per word.')}</p>
   <div className="round-lights">{[0,1,2].map(j=><i key={j} className={j<=phase?'lit':''}/>)}</div>
   <span>{defense?['Three wins. One trophy.','Two rounds left. Hold your ground.','Bring it home. The trophy awaits.'][phase]:
    ['Your last 10% starts here.','Keep your streak alive.','One last push for the crown.'][phase]}</span>
   <button className="gold-button wide" onClick={()=>S('count')}><Play/>Ready for round {phase+1}</button>
  </section>:step==='count'?<Countdown go={begin}/>:<>
   <div className="row spread phase-status"><b>{title}</b><small>{idx+1} / {count}</small></div>
   <TestQuestion key={phase+'-'+idx} item={item} stage={stage} defense={defense} submit={submit}/>
  </>}
 </div>
}

export function TrophyRoom({all,open,tags}){
 const [query,Q]=useState(''),[sort,S]=useState('Newest'),[tag,T]=useState('')
 const [tools,showTools]=useState(false)
 const {ready,waiting}=queues(all,DEFENSE)
 const earned=all.filter(w=>w.trophyAt).sort((a,b)=>a.trophyAt-b.trophyAt||a.id.localeCompare(b.id))
 const rows=earned.map((w,j)=>({w,num:j+1})).filter(({w})=>
  (!tag||w.tags.includes(tag))&&norm(w.it+' '+w.en).includes(norm(query)))
 if(sort==='Newest')rows.reverse()
 if(sort==='Italian')rows.sort((a,b)=>a.w.it.localeCompare(b.w.it,'it'))
 return <div className={earned.length?"trophy-room filled":"trophy-room"}>
  <section className="gallery-top">
   <Cup/><div><small>Collezione d’oro</small><h2>Trophy Room</h2>
   <b>{earned.length} / {all.length} words defended</b><progress value={earned.length} max={all.length||1}/></div>
  </section>
  {(ready.length>0||!earned.length)&&<button className="next-defense" onClick={()=>open({game:DEFENSE})}><ShieldCheck/>
   <span><b>{ready.length?plural(ready.length)+' ready to defend':'La Difesa'}</b>
    <small>{waiting.length?'Next · '+when(waiting[0].at):'Defend a word 30 days after reaching 100%.'}</small></span><ChevronRight/>
  </button>}
  {!!waiting.length&&<details className="upcoming"><summary><Hourglass size={16}/> Upcoming defenses · {waiting.length}<small>Next · {when(waiting[0].at)}</small></summary>
   {waiting.map(({w,at})=><div className="row spread" key={w.id}><span>{w.it}</span><small>{when(at)}</small></div>)}</details>}
  {!earned.length?<section className="empty-gallery">
   <div className="plinths">{[1,2,3].map(n=><div key={n}><Cup number={n}/><LockKeyhole size={20}/></div>)}</div>
   <h2>Your first trophy awaits</h2>
   <p>Get a word to 90%. Pass La Prova twice, at least a day apart. Then win its 30-day defense to earn a gold cup.</p>
   <button onClick={()=>open({game:PROVA})}><Crown/>La Prova</button>
  </section>:<>
   <div className={'case-tools'+(tools?' show-filters':'')}><label><Search size={17}/><input type="search" aria-label="Search trophies" placeholder="Search trophies" value={query} onChange={e=>Q(e.target.value)}/></label>
    <button aria-label="Sort and filter" className={'case-filter'+(tag||sort!=='Newest'?' enabled':'')} aria-expanded={tools} onClick={()=>showTools(!tools)}><SlidersHorizontal size={20}/></button>
    <select aria-label="Sort trophies" value={sort} onChange={e=>S(e.target.value)}><option>Newest</option><option>Oldest</option><option>Italian</option></select>
    <select aria-label="Trophy tag" value={tag} onChange={e=>T(e.target.value)}><option value="">All tags</option>
     {Object.entries(tags).filter(([k])=>earned.some(w=>w.tags.includes(k))).map(([k,v])=><option key={k} value={k}>{v.name}</option>)}
    </select>
   </div>
   {tag&&<button className="tag-clear" onClick={()=>T('')}>{tags[tag]?.name||'Clear filter'} <X size={14}/></button>}
   {!rows.length&&<p>No matching trophies.</p>}
   <div className="cup-grid">{rows.map(({w,num})=><button onClick={()=>open({detail:true,id:w.id})} key={w.id}>
    <Cup number={num}/><strong>{w.it}</strong><span>{w.en}</span><small>{date(w.trophyAt)}</small></button>)}</div>
  </>}
 </div>
}
