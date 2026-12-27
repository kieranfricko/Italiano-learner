'use client'
import {useState as state,useEffect,useMemo,useRef} from 'react'
import {House,Layers,Gamepad2,ChartNoAxesColumn,Delete,LockKeyhole,Play,Target,Flame,Star,X,CloudCheck,RefreshCw,Settings2,CalendarDays,Volume2,ChevronLeft,ChevronRight,Check,ShieldCheck} from 'lucide-react'
import {derive,levels,colors,acc,day,date,games} from './model'
import {Connection} from './connection'
import * as store from './store'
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
function Home({all,opts,attempts,open,go}){
 const [offset,O]=state(0),now=new Date(),hour=now.getHours()
 const days={}
 for(const a of attempts){const k=day(a.at);days[k]=(days[k]||0)+1}
 const today=days[day()]||0,mo=new Date(now.getFullYear(),now.getMonth()+offset,1)
 let streak=0
 const past=new Date()
 if(!today)past.setDate(past.getDate()-1)
 while(days[day(past)]){streak++;past.setDate(past.getDate()-1)}
 return <><h1>{hour<13?'Buongiorno':hour<18?'Buon pomeriggio':'Buonasera'}, Kieran!</h1>
 <section className="hero"><h3><Target/>Daily progress</h3><h1>{today} <span>/ {opts.goal}</span></h1><p>Words practiced today</p><progress value={Math.min(today,opts.goal)} max={opts.goal}/><button className="primary" onClick={()=>open(all.length?{game:0}:{bulk:true})}><Play fill="currentColor"/>{all.length?"Quick play":"Add vocabulary"}</button></section>
 <div className="summary">{[['Words',all.length,1],['Accuracy',acc(attempts),3],['Day streak',streak,0]].map(([k,v,t])=><button key={k} onClick={()=>t?go(t):document.querySelector('#calendar').scrollIntoView({behavior:opts.motion?'smooth':'instant'})}><strong>{v}</strong>{k}</button>)}</div>
 <div className="grid"><section className="card"><h2>Vocabulary mastery</h2>
 <div className="bar">{levels.map((l,j)=><div key={l} style={{background:colors[j],flex:all.filter(w=>w.level===j).length}}/>)}</div>
 {levels.map((l,j)=><div key={l} className="row spread mastery"><span style={{color:colors[j]}}>●　{l}</span><b>{all.filter(w=>w.level===j).length}</b></div>)}</section>
 <section className="card" id="calendar"><h2><Flame color="#ffac58"/>{streak} day streak</h2>
 <div className="row spread"><button aria-label="Previous month" onClick={()=>O(offset-1)}><ChevronLeft/></button>{mo.toLocaleDateString('en-US',{month:'long',year:'numeric'})}<button aria-label="Next month" disabled={!offset} onClick={()=>O(offset+1)}><ChevronRight/></button></div>
 <div className="calendar">{'SMTWTFS'.split('').map((c,i)=><small key={i}>{c}</small>)}{Array.from({length:mo.getDay()},(_,i)=><i key={i}/>)}{Array.from({length:new Date(mo.getFullYear(),mo.getMonth()+1,0).getDate()},(_,i)=>{const d=day(new Date(mo.getFullYear(),mo.getMonth(),i+1));return <span key={d} title={(days[d]||0)+' attempts'} className={(days[d]?'on ':'')+(d===day()?'today':'')}>{i+1}</span>})}</div></section></div></>
}
function Stats({all,attempts,open}){
 const [range,R]=state(0),[game,G]=state(''),[sort,S]=state('Weakest')
 const a=attempts.filter(x=>!game||x.game===game),span=[7,30,Math.max(7,1+Math.ceil((Date.now()-(a.at(-1)?.at||Date.now()))/864e5))][range]
 const count=Math.min(10,span),start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-span+1)
 const recent=a.filter(x=>x.at>=+start),points=Array.from({length:count},(_,j)=>{
 const d=new Date(start),end=new Date(start);d.setDate(d.getDate()+Math.floor(j*span/count));end.setDate(end.getDate()+Math.floor((j+1)*span/count))
 return [d,parseInt(acc(recent.filter(x=>x.at>=+d&&x.at<+end)))]})
 const rows=all.map(w=>({...w,a:recent.filter(x=>x.word===w.id)})).filter(w=>w.a.length).sort((x,y)=>sort==='Weakest'?parseInt(acc(x.a))-parseInt(acc(y.a)):sort==='Most played'?y.a.length-x.a.length:x.it.localeCompare(y.it))
 return <><h1>Your stats</h1><div className="segments">{['Week','Month','All time'].map((t,i)=><button key={i} className={range===i?'on':''} onClick={()=>R(i)}>{t}</button>)}</div>
 <div className="card chart"><div className="row spread"><div><h1 className="lime">{acc(recent)}</h1>Accuracy</div><b>{recent.length} attempts</b></div>
 <svg viewBox="0 0 340 108" width="100%" aria-label="Accuracy over time">{[5,50,95].map(y=><path key={y} d={'M6 '+y+' H334'} stroke="#2a405d" strokeDasharray="3 4"/>)}<polyline points={points.map(([,v],j)=>isNaN(v)?'':(6+j*328/(count-1))+','+(95-v*.9)).join(' ')} fill="none" stroke="var(--lime)" strokeWidth="2"/>{points.map(([d,v],j)=>!isNaN(v)&&<circle key={j} cx={6+j*328/(count-1)} cy={95-v*.9} r="3.6" fill="var(--lime)"><title>{date(d)} · {v}%</title></circle>)}</svg>
 <div className="row spread">{points.map(([d],j)=>(!range||j%3===0)&&<small key={j}>{d.toLocaleDateString('en-US',range?{month:'numeric',day:'numeric'}:{weekday:'short'})}</small>)}</div></div>
 <h2>Word performance</h2><div className="row"><select aria-label="Filter game" value={game} onChange={e=>G(e.target.value)}><option value="">All games</option>{games.filter(Boolean).map(g=><option key={g}>{g}</option>)}</select><select aria-label="Sort stats" onChange={e=>S(e.target.value)}><option>Weakest</option><option>Most played</option><option>Italian</option></select></div>
 <div className="card"><div className="stat"><b>Word</b><b>Right</b><b>Wrong</b><b>Accuracy</b></div>
 {rows.map(w=><button className="stat" key={w.id} onClick={()=>open({detail:true,id:w.id})}>{w.it}<b className="lime">{w.a.filter(a=>a.ok).length}</b><span>{w.a.filter(a=>!a.ok).length}</span><span>{acc(w.a)}</span></button>)}
 {!rows.length&&<p>Play a game to see your results here.</p>}</div>
 <button className="primary wide" onClick={()=>open({game:4,weak:true})}><Target/>Practice weak words</button></>
}
function Settings({opts,open,close,all,attempts,records,tags,list}){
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
 <button className="wide" onClick={()=>download('stats',{attempts,records,words:list.map(({id,it,en,pct})=>({id,it,en,pct}))})}>Export statistics</button>
 <button className="wide" onClick={()=>open({trash:true})}>Trash · {list.length-all.length}</button>
 <details><summary>Change PIN</summary><form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);E(await store.login(f.get('old'),f.get('new'))||'PIN updated')}}>{['old','new'].map(k=><input type="password" key={k} name={k} inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required placeholder={k==='old'?'Current PIN':'New PIN'}/>)}<button>Update PIN</button>{err}</form></details>
 <button className="wide bad" onClick={()=>{if(confirm('Reset all word histories, records and streaks?')){store.add('reset',null);close()}}}>Reset all statistics</button>
 <button className="wide" onClick={()=>{close();store.logout()}}><LockKeyhole/>Lock now</button></>
}
function Modal({m,close,children}){
 const ref=useRef()
 useEffect(()=>{ref.current.showModal();document.body.style.overflow='hidden';return ()=>{document.body.style.overflow=''}},[])
 return <dialog ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><div className="inside"><button className="close" aria-label="Close" onClick={close}><X/></button>{children}</div></dialog>
}
export default function Page(){
 const [rev,U]=state(0),[tab,T]=state(0),[m,open]=state(null),[config,C]=state(null)
 useEffect(()=>store.init(()=>U(x=>x+1)),[])
 const data=useMemo(()=>derive(store.events()),[rev])
 const close=()=>open(null),go=t=>{T(t);window.scrollTo(0,0)}
 function start(c){close();C(c);window.scrollTo(0,0)}
 if(!store.unlocked())return <Gate/>
 const props={...data,open,m,close,start,go}
 return <div className={data.opts.motion?'':'still'}><header><div><Logo/><div className="row"><button className="cloudStatus" onClick={()=>open({settings:true})}>{store.status==='On device'?'Set up sync':store.status}</button><button aria-label="Settings" className="avatar" onClick={()=>open({settings:true})}>KF</button></div></div></header>
 <main className="site">{config?<Game all={data.all} config={config} exit={()=>{C(null);go(2)}} records={data.records}/>:<div key={tab} className="enter">{tab===0?<Home {...props}/>:tab===1?<Words {...props}/>:tab===2?<Library {...props}/>:<Stats {...props}/>}</div>}</main>
 {!config&&<nav>{tabs.map((t,j)=>{const Icon=icons[j];return <button key={t} className={tab===j?'active':''} onClick={()=>go(j)}><Icon/>{t}</button>})}</nav>}
 {m&&<Modal key={Object.keys(m)[0]} {...{m,close}}>{m.game!==undefined?<Setup {...props}/>:m.settings?<Settings {...props}/>:m.manage?<Manage {...props}/>:m.trash?<><h2>Trash</h2><p>Deleted words are recoverable for 30 days.</p>{data.list.filter(w=>w.deleted).map(w=><div className="row spread line" key={w.id}>{w.it}<button onClick={()=>store.add('words',[{id:w.id,deleted:null}])}>Restore</button></div>)}</>:m.detail?<Detail {...props}/>:<Editor {...props}/>}</Modal>}
 </div>
}