import {useEffect,useRef,useState} from 'react'
import {Flame,Sun,Shuffle,Check,Target,Trophy,X} from 'lucide-react'
import {totals,mission,randomGame} from './competition'
import {games,date,day} from './model'
export function Mission({all,records,attempts,played,start,open}){
 const {current}=totals(attempts,records)
 const [key,target,title]=mission(current.d)
 const count=current[key]
 function play(){
  const config=randomGame(all,played)
  if(config)start(config)
  else open({bulk:true})
 }
 return <section className="quest"><div className="row spread"><small>{new Date().toLocaleDateString('en-US',{weekday:'long'})} mission</small><b>{count>=target?<><Check/>Complete</>:count+' / '+target}</b></div>
 <h3>{title}</h3><progress value={Math.min(target,Math.max(0,count))} max={target}/>
 <button className="wide" onClick={play}><Shuffle/>Random game</button></section>
}
export function Records({attempts,records}){
 const {list,current,missions}=totals(attempts,records)
 const cups=records.filter(r=>r.game===games[20])
 return <section className="card best-days"><h2><Trophy/>Personal records</h2><small>All time · {missions} missions completed</small>
 <div className="best-row"><b>Record</b><span>Today</span><span>Best</span></div>
 {[['unique','Different words'],['correct','Correct answers'],['count','Games finished'],['xp','Net XP'],['promoted','Words promoted'],['combo','Longest combo'],['streak','Study streak'],['fast','Fastest correct swipe']].map(([k,label])=>{
 const fast=k==='fast'
 const best=list.filter(r=>r[k]>0).sort((a,b)=>fast?a[k]-b[k]:b[k]-a[k])[0]
 const text=n=>n==null?'—':n+(fast?' ms':k==='streak'?' d':'')
 return <div key={k} className="best-row"><div>{label}<small>{best?date(new Date(best.d+'T12:00:00')):'Set your first record'}</small></div><span>{text(current[k])}</span><b className="lime">{text(best?.[k])}</b></div>
 })}
 <h3>Grand Prix career</h3>
 <div className="career">{[['Cups',cups.length],['Titles',cups.filter(c=>c.place===1).length],['Podiums',cups.filter(c=>c.place<=3).length],['Race wins',cups.reduce((n,c)=>n+c.wins,0)]].map(([k,v])=><div key={k}><b>{v}</b><small>{k}</small></div>)}</div>
 </section>
}
export function Combo({value}){
 if(!(value>=5))return null
 const tier=value>=30?'solar':value>=20?'blaze':value>=10?'blue':'red'
 return <strong className={'combo '+tier} aria-label={value+' correct in a row'}>{value>=30?<Sun/>:<Flame fill="currentColor"/>}{value}</strong>
}
export function Reaction({w,s,grade}){
 const [option]=useState(()=>Math.random()<.5?w:s.pool.filter(x=>x.id!==w.id)[Math.floor(Math.random()*(s.pool.length-1))])
 const [at]=useState(()=>performance.now()),touch=useRef(null),lock=useRef(false)
 function answer(yes){
  if(lock.current||s.feedback)return
  lock.current=true
  grade(w,yes===(option.id===w.id),(yes?'Yes':'No')+' · '+option.en,{reaction:Math.max(1,Math.round(performance.now()-at))})
 }
 useEffect(()=>{
  function key(e){if(!e.repeat&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();answer(e.key==='ArrowRight')}}
  window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
 })
 return <div className="reaction">
 <div className="snap" onPointerDown={e=>{touch.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{if(touch.current!=null&&Math.abs(e.clientX-touch.current)>24)answer(e.clientX>touch.current);touch.current=null}} onPointerCancel={()=>touch.current=null}>
 <small>DO THEY MATCH?</small><h1>{w.it}</h1><Target/><h2>{option.en}</h2></div>
 <div className="row"><button disabled={!!s.feedback} onClick={()=>answer(false)}><X/>No</button><button disabled={!!s.feedback} onClick={()=>answer(true)}><Check/>Yes</button></div>
 <p role="status">{s.feedback?(s.feedback.ok?'Correct':'Incorrect')+' · '+s.reaction+' ms · '+w.it+' = '+w.en:'Swipe left for no · Right for yes'}</p>
 </div>
}
