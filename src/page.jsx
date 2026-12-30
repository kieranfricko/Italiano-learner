import {Due,DueLink} from './due'
import {schedule} from './review'
import {Forty} from "./forty"
import {Impara,LearnButton} from './impara'
'use client'
import {useState as state,useEffect,useMemo,useRef} from 'react'
import {House,Layers,Gamepad2,ChartNoAxesColumn,Delete,LockKeyhole,Shuffle,Target,Flame,Star,X,CloudCheck,RefreshCw,Settings2,CalendarDays,ChevronLeft,ChevronRight,Check,ShieldCheck} from 'lucide-react'
import {Calcio,CalcioSetup} from "./calcio"
import {threshold} from "./model"
import {account,derive,levels,masteryStarts,colors,acc,day,date,games} from './model'
import {Connection} from './connection'
import * as store from './store'
import {Borgo,BorgoSetup} from './difesa'
import {randomGame} from './competition'
import {Mission} from './extras'
import {CupSetup,Prix} from './prix'
import {LinksSetup} from './links'
import {TrialCards,TrialSetup,Challenge} from './trials'
import {DailySetup,DailyGame} from './daily'
import {Stats} from './stats'
import {Game,Library,Setup} from './play'
import {Words,Manage,Editor,Detail} from './words'
const tabs=['Home','Words','Games','Stats'],icons=[House,Layers,Gamepad2,ChartNoAxesColumn]
function Logo(){return <div className="brand"><i/><strong>Italiano <span>Learner</span></strong></div>}
function Gate(){
 const [pin,P]=state(''),[busy,B]=state(false),[error,E]=state('')
 function key(k){
 if(busy)return
 E('')
 if(k==='Backspace'||k==='Delete')P(pin.slice(0,-1))
 if(/^\d$/.test(k)&&pin.length<4){
 const v=pin+k;P(v)
 if(v.length===4){B(true);store.login(v).then(e=>{E(e);B(false);P('')})}
 }
 }
 useEffect(()=>{function handle(e){if(!e.metaKey&&!e.ctrlKey&&!e.altKey)key(e.key)}window.addEventListener('keydown',handle);return ()=>window.removeEventListener('keydown',handle)})
 return <main className="lock"><div className="pass">
 <div className="coast"><Logo/></div>
 <div className="keybox"><div className="keyinner">
 <div className="lockbadge"><LockKeyhole size={23}/></div><h1>{store.first()?'Create your PIN':'Enter your PIN'}</h1>
 <div className={'dots '+(error?'shake':'')}>{[0,1,2,3].map(n=><i className={n<pin.length?'filled':''} key={n}/>)}</div>
 <div role="status" className="warning">{error|| (busy?'Unlocking…':store.status.startsWith('Enable')?store.status:'')}</div>
 <div className="keys">{[1,2,3,4,5,6,7,8,9,null,0,'Backspace'].map(n=>n===null?<span key="blank"/>:<button aria-label={n==='Backspace'?'Delete':String(n)} key={n} onClick={()=>key(String(n))}>{n==='Backspace'?<Delete/>:n}</button>)}</div>
 <small className="row"><ShieldCheck size={16}/>{store.shared?'Stays unlocked for 24 hours':'Device only · 24-hour unlock'}</small>
 </div></div></div></main>
}
function masteryRange(index){
 if(index===0)return 'Complete Impara first'
 if(index===7)return '100%'
 const min=masteryStarts[index-1],next=masteryStarts[index]
 return next==null?min+'% – 100%':min+'% to under '+next+'%'
}
function MasteryBreakdown({all}){
 const [expanded,setExpanded]=state(null)
 const total=all.length
 const mean=total?Math.round(all.reduce((n,w)=>n+w.pct,0)*10/total)/10:0
 const groups=levels.map((_,i)=>all.filter(w=>w.level===i))
 const share=n=>total?Math.round(1000*n/total)/10+'%':'—'
 return <section className="breakdown">
  <h2 id="mastery-title">Vocabulary mastery</h2>
  <div className="mastery-summary">
   <div className="dial" style={{'--pct':mean+'%'}}><strong>{total?mean+'%':'—'}</strong></div>
   <div><b>Average mastery</b><small>{total-groups[0].length} of {total} words introduced</small></div>
  </div>
  <p>{total?'Tap a level to see its words and their scores.':'Add words to see how your vocabulary is distributed.'}</p>
  <div className="distribution columns"><span>Level &amp; score</span><span>Words</span><span>Share</span><span/></div>
  {groups.map((words,i)=>{
   const active=expanded===i
   return <div key={i} className="level-group">
    <button className="distribution" disabled={!words.length} aria-expanded={active}
     onClick={()=>setExpanded(active?null:i)}>
     <span><b style={{color:colors[i]}}>{levels[i]}</b><small>{masteryRange(i)}</small></span>
     <span>{words.length}</span><strong>{share(words.length)}</strong><ChevronRight/>
    </button>
    {active&&<div className="level-words" role="region" aria-label={levels[i]+' words'} tabIndex={0}>
     {words.slice().sort((a,b)=>b.pct-a.pct||a.it.localeCompare(b.it,'it')).map(w=>
      <div key={w.id} className="row spread"><span>{w.it}<small>{w.en}</small></span><b>{w.pct}%</b></div>)}
    </div>}
   </div>
  })}
  <small>Share is the percentage of your vocabulary in each level. Percentages are rounded.</small>
 </section>
}
function Tiers({attempts,carriedXP}){
 const {level,xp}=account(attempts,carriedXP)
 const [end,more]=state(Math.max(100,level+10))
 const here=useRef()
 useEffect(()=>{requestAnimationFrame(()=>here.current?.scrollIntoView({block:'center'}))},[])
 return <><h2>Account levels</h2><p>Level {level} · {xp.toLocaleString()} XP</p>
 <div className="tiers">{Array.from({length:end},(_,i)=><div key={i} ref={level===i+1?here:null} className={'row spread '+(level===i+1?'on':'')}><b>Level {i+1} {i+1===level?'· You':i+1<level?'✓':''}</b><span>{threshold(i+1).toLocaleString()} XP</span></div>)}</div>
 <button className="wide" onClick={()=>more(end+100)}>Next 100 levels</button></>
}
function Home({reviews,due,today:localDay,learn,carriedXP,all,opts,daily,tags,attempts,records,played,start,open,go}){
 const [offset,O]=state(0),now=new Date(),hour=now.getHours()
 const {level,xp,base,next}=account(attempts,carriedXP)
 function random(){
  const game=randomGame(all.filter(w=>w.learnedAt!=null),played,{daily,tags})
  if(game?.setup)return open({game:game.setup})
  if(game)start(game)
  else all.length?learn():open({bulk:true})
 }
 const days={}
 for(const a of attempts){const k=day(a.at);days[k]=(days[k]||0)+1}
 const today=days[day()]||0,mo=new Date(now.getFullYear(),now.getMonth()+offset,1)
 let streak=0
 const past=new Date()
 if(!today)past.setDate(past.getDate()-1)
 while(days[day(past)]){streak++;past.setDate(past.getDate()-1)}
 return <><h1>{hour<13?'Buongiorno':hour<18?'Buon pomeriggio':'Buonasera'}, Kieran!</h1>
 <Forty {...{all,opts,learn,start,reviews,due}} today={localDay}/>
 <section className="hero"><h3><Target/>Daily progress</h3><h1>{today} <span>/ {opts.goal}</span></h1><p>Words practiced today</p><progress value={Math.min(today,opts.goal)} max={opts.goal}/><button className="primary" onClick={random}><Shuffle/>{all.length?"Random Game":"Add vocabulary"}</button></section>
 <button onClick={()=>open({tiers:true})} className="levelstrip" aria-label="Account levels"><div className="row spread"><strong>Level {level}</strong><b>{xp.toLocaleString()} XP</b></div>
 <progress aria-label="Level progress" max={next-base} value={Math.max(0,xp-base)}/><small>{(next-xp).toLocaleString()} XP to Level {level+1}</small></button>
 <LearnButton all={all} learn={learn}/><DueLink {...{reviews,due}}/>
 <Mission {...{all,records,attempts,played,start,open}}/>
 <TrialCards all={all} open={open} home/>
 <div className="summary">{[['Words',all.length,1],['Accuracy',acc(attempts),3],['Day streak',streak,0]].map(([k,v,t])=><button key={k} onClick={()=>t?go(t):document.querySelector('#calendar').scrollIntoView({behavior:opts.motion?'smooth':'instant'})}><strong>{v}</strong>{k}</button>)}</div>
 <div className="grid"><section className="card mastery-card"><h2><button aria-haspopup="dialog" onClick={()=>open({mastery:true})}>Vocabulary mastery<ChevronRight/></button></h2>
 <div className="bar">{levels.map((l,j)=><div key={l} style={{background:colors[j],flex:all.filter(w=>w.level===j).length}}/>)}</div>
 {levels.map((l,j)=><div key={l} className="row spread mastery"><span style={{color:colors[j]}}>{j===7?'♛':'●'}　{l}</span><b>{all.filter(w=>w.level===j).length}</b></div>)}</section>
 <section className="card" id="calendar"><h2><Flame color="#ffac58"/>{streak} day streak</h2>
 <div className="row spread"><button aria-label="Previous month" onClick={()=>O(offset-1)}><ChevronLeft/></button>{mo.toLocaleDateString('en-US',{month:'long',year:'numeric'})}<button aria-label="Next month" disabled={!offset} onClick={()=>O(offset+1)}><ChevronRight/></button></div>
 <div className="calendar">{'SMTWTFS'.split('').map((c,i)=><small key={i}>{c}</small>)}{Array.from({length:mo.getDay()},(_,i)=><i key={i}/>)}{Array.from({length:new Date(mo.getFullYear(),mo.getMonth()+1,0).getDate()},(_,i)=>{const d=day(new Date(mo.getFullYear(),mo.getMonth(),i+1));return <span key={d} title={(days[d]||0)+' attempts'} className={(days[d]?'on ':'')+(d===day()?'today':'')}>{i+1}</span>})}</div></section></div></>
}
function Settings({archive,opts,open,close,all,attempts,records,tags,list}){
 const [goal,G]=state(opts.goal),[err,E]=state('')
 function download(name,data){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 return <><h2>Settings</h2><label>Daily goal · words practiced</label><form className="row" onSubmit={e=>{e.preventDefault();store.add('settings',{goal:+goal});close()}}><input type="number" required min="1" max="9999" value={goal} onChange={e=>G(e.target.value)}/><button className="primary">Save</button></form>
 <label className="check"><input type="checkbox" checked={opts.motion} onChange={()=>store.add('settings',{motion:!opts.motion})}/>Smooth animations</label>
 <Connection/>
 <button className="wide" onClick={()=>open({manage:true})}>Manage tags</button>
 <button className="wide" onClick={()=>open({bulk:true})}>Import vocabulary</button>
 <button className="wide" onClick={()=>download('vocabulary',{tags,words:all.map(({id,it,en,tags,added,fav})=>({id,it,en,tags,added,fav}))})}>Export vocabulary</button>
 {archive&&<button className="wide" onClick={()=>download('before-core-1000',archive)}>Export previous vocabulary · {archive.words.length}</button>}
 <button className="wide" onClick={()=>download('stats',{attempts,records,words:list.map(({id,it,en,pct})=>({id,it,en,pct}))})}>Export statistics</button>
 <button className="wide" onClick={()=>open({trash:true})}>Trash · {list.length-all.length}</button>
 <details><summary>Change PIN</summary><form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);E(await store.login(f.get('old'),f.get('new'))||'PIN updated')}}>{['old','new'].map(k=><input type="password" key={k} name={k} inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required placeholder={k==='old'?'Current PIN':'New PIN'}/>)}<button>Update PIN</button>{err}</form></details>
 <button className="wide bad" onClick={()=>{if(confirm('Reset Impara unlocks, word histories, records, streaks, badges and trophies?')){store.add('reset',null);close()}}}>Reset all statistics</button>
 <button className="wide" onClick={()=>{close();store.logout()}}><LockKeyhole/>Lock now</button></>
}
function Modal({m,close,children}){
 const ref=useRef()
 useEffect(()=>{ref.current.showModal();document.body.style.overflow='hidden';return ()=>{document.body.style.overflow=''}},[])
 return <dialog aria-labelledby={m.mastery?'mastery-title':undefined} ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><div className="inside"><button className="close" aria-label="Close" onClick={close}><X/></button>{children}</div></dialog>
}
export default function Page(){
 const [rev,U]=state(0),[tab,T]=state(0),[m,open]=state(null),[config,C]=state(null)
 useEffect(()=>store.init(()=>U(x=>x+1)),[])
 const [today,setDay]=state(()=>day())
 useEffect(()=>{
  let id
  function tick(){
   clearTimeout(id)
   setDay(day())
   const next=new Date()
   next.setHours(24,0,0,0)
   id=setTimeout(tick,Math.max(50,next-Date.now()+10))
  }
  tick()
  document.addEventListener('visibilitychange',tick)
  return ()=>{clearTimeout(id);document.removeEventListener('visibilitychange',tick)}
 },[])
 const data=useMemo(()=>derive(store.events()),[rev])
 const reviews=useMemo(()=>schedule(data.all,data.tags,today),[data,today])
 const [initialStatsTab,statsTab]=state(0)
 const close=()=>open(null),go=(t,section=0)=>{statsTab(section);T(t);window.scrollTo(0,0)}
 const played=i=>{
  const at=data.lastPlay.get(games[i])
  return at!=null&&day(at)===today
 }
 function start(c){
  const i=c.trial??c.i
  if(!c.dailyKey&&!played(i))store.add('start',{game:games[i]})
  close();C(c);window.scrollTo(0,0)
 }
 if(!store.unlocked())return <Gate/>
 const learn=()=>{close();C({learn:true});window.scrollTo(0,0)}
 const learned=data.all.filter(w=>w.learnedAt!=null)
 const due=()=>{close();C({due:true});window.scrollTo(0,0)}
 const props={...data,learn,reviews,due,played,today,open,m,close,start,go,initialStatsTab}
 if(config?.due)return <Due {...{reviews,today}} exit={()=>{C(null);go(tab)}}/>
 if(config?.learn)return <Impara {...props} exit={games=>{C(null);go(games?2:tab)}}/>
 const available=new Set(learned.flatMap(w=>w.tags))
 const gameProps={...props,all:learned,tags:Object.fromEntries(Object.entries(data.tags).filter(([id])=>available.has(id)))}
 if(config)Object.assign(props,gameProps)
 if(config?.i===22)return <Calcio {...props} season={data.saves.find(s=>s?.id===config.saveId)} exit={()=>{C(null);go(2)}}/>
 if(config?.td)return <Borgo {...props} config={config} exit={()=>{C(null);go(2)}}/>
 return <div className={data.opts.motion?'':'still'}><header><div><Logo/><div className="row"><button className="cloudStatus" onClick={()=>open({settings:true})}>{store.status==='On device'?'Set up sync':store.status}</button><button aria-label="Settings" className="avatar" onClick={()=>open({settings:true})}>KF</button></div></div></header>
 <main className="site">{config?.gp?<Prix {...props} config={config} Game={Game} exit={()=>{C(null);go(2)}}/>:config?.dailyKey?<DailyGame {...props} config={config} exit={()=>{C(null);go(2)}}/>:config?.trial?<Challenge {...props} config={config} exit={room=>{C(null);go(room?3:2,room?4:0)}}/>:config?<Game attempts={data.attempts} all={learned} config={config} exit={()=>{C(null);go(config.focus?0:2)}} records={data.records}/>:<div key={tab} className="enter">{tab===0?<Home {...props}/>:tab===1?<Words {...props}/>:tab===2?<><LearnButton all={data.all} learn={learn}/><DueLink {...{reviews,due}}/><Library {...props} played={played}/></>:<Stats {...props}/>}</div>}</main>
 {!config&&<nav>{tabs.map((t,j)=>{const Icon=icons[j];return <button key={t} className={tab===j?'active':''} onClick={()=>go(j)}><Icon/>{t}</button>})}</nav>}
 {m&&<Modal key={Object.keys(m)[0]} {...{m,close}}>{m.game!==undefined&&!learned.length?<><h2>Learn your first words</h2><p>Finish a session in Impara to unlock vocabulary for games.</p><button className="primary wide" onClick={learn}>Open Impara</button></>:m.tiers?<Tiers {...props}/>:m.game===22?<CalcioSetup {...gameProps}/>:m.mastery?<MasteryBreakdown all={data.all}/>:m.game===21?<BorgoSetup {...gameProps}/>:m.game===20?<CupSetup {...gameProps}/>:m.game===18?<LinksSetup {...gameProps}/>:m.game===16||m.game===17?<DailySetup {...gameProps}/>:m.game===13||m.game===14?<TrialSetup {...gameProps}/>:m.game!==undefined?<Setup {...gameProps}/>:m.settings?<Settings {...props}/>:m.manage?<Manage {...props}/>:m.trash?<><h2>Trash</h2><p>Deleted words are recoverable for 30 days.</p>{data.list.filter(w=>w.deleted).map(w=><div className="row spread line" key={w.id}>{w.it}<button onClick={()=>store.add('words',[{id:w.id,deleted:null}])}>Restore</button></div>)}</>:m.detail?<Detail {...props}/>:<Editor {...props}/>}</Modal>}
 </div>
}