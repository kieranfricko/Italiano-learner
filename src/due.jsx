import {useState,useLayoutEffect,useRef} from 'react'
import {ArrowLeft,CalendarCheck,ChevronRight,Check,X} from 'lucide-react'
import {norm} from './model'
import {bonuses} from './review'
import {add} from './store'

const label=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
const key=s=>norm(s).replace(/[.!?…,;:¿¡“”"]/gu,'').replace(/\s*'\s*/g,"'").trim()
const right=t=>t.rows.filter(a=>a?.ok).length
const reward=t=>t.step===20?'Final · La Prova':'+'+bonuses[t.step]+'%'
export function DueLink({reviews,due}){
 const n=reviews.due.length,next=reviews.later[0]
 return <button className="impLink dueLink" onClick={due}><CalendarCheck/><span>Impara Due<small>{n?n+' test'+(n===1?'':'s')+' waiting':next?'Next test · '+label(next.due):reviews.done.length?'All caught up':'Unlock a set to schedule tests'}</small></span>{!!n&&<b>{n}</b>}<ChevronRight/></button>
}
export function Due({reviews,today,exit}){
 const [selected,select]=useState(null),[drafts,save]=useState({})
 const {due,later,done}=reviews
 const test=[...due,...done].find(t=>t.key===selected)
 const scored=!!test?.rows.every(Boolean)
 useLayoutEffect(()=>{window.scrollTo(0,0)},[selected,scored])
 if(test)return <Sheet key={selected} t={test} scored={scored} answers={drafts[selected]||{}} update={(id,v)=>save(old=>({...old,[selected]:{...old[selected],[id]:v}}))} back={()=>select(null)}/>
 function item(t,locked=false,finished=false){
  return <button key={t.key} disabled={locked} onClick={()=>select(t.key)}>
   <span><strong>{t.name}</strong><small>Day {t.step} · {label(t.due)}{!finished&&!locked&&t.due<today?' · Overdue':''}</small></span>
   <b>{finished?right(t)+' / '+t.words.length:locked?label(t.due):'Start'}</b>{!locked&&<ChevronRight size={17}/>}
  </button>
 }
 return <main className="imp due">
  <button onClick={exit}><ArrowLeft size={17}/>Back</button>
  <h1>Impara Due</h1>
  <p>Translate each set from English to Italian on days 1, 4, 10 and 20 after Impara. No timer or XP loss.</p>
  <h2>Due now · {due.length}</h2>
  {!due.length&&<div className="card"><strong className="lime">{later.length||done.length?'All caught up!':'No tests yet'}</strong><p>{later.length?'Next up · '+later[0].name+' on '+label(later[0].due):'Finish a new set in Impara to schedule four tests.'}</p></div>}
  <div className="dueRows">{due.map(t=>item(t))}</div>
  {!!later.length&&<><h3>Upcoming</h3><div className="dueRows">{later.slice(0,4).map(t=>item(t,true))}</div>
   {later.length>4&&<details><summary>View {later.length-4} more</summary><div className="dueRows">{later.slice(4).map(t=>item(t,true))}</div></details>}</>}
  {!!done.length&&<><h3>Completed · {done.length}</h3><div className="dueRows">{done.map(t=>item(t,false,true))}</div></>}
 </main>
}
function Sheet({t,scored,answers,update,back}){
 const sent=useRef(false)
 const filled=t.words.filter(w=>answers[w.id]?.trim()).length
 const count=t.words.length
 function submit(){
  if(sent.current||scored)return
  if(!confirm(filled<count?'Submit with '+(count-filled)+' unanswered? Blanks score zero. You get one submission.':'Submit for grading? You get one submission.'))return
  sent.current=true
  const rows=t.words.map(w=>{
   const given=(answers[w.id]||'').trim()
   const ok=!!key(given)&&t.words.some(x=>norm(x.en)===norm(w.en)&&key(given)===key(x.it))
   return {word:w.id,it:w.it,en:w.en,given,ok}
  })
  add('attempt',{review:t.key,step:t.step,rows})
 }
 return <main className="imp due">
  <div className="dueBar row spread"><button onClick={back}><ArrowLeft size={17}/>All tests</button><b>{scored?'Graded':filled+' / '+count+' filled'}</b></div>
  <small className="dueLabel">DAY {t.step} · {reward(t)}</small><h1>{t.name}</h1>
  {scored?<section className="card dueScore" role="status"><strong>{right(t)} / {count}</strong><b>+{t.rows.reduce((n,a)=>n+a.delta,0)} XP</b><p>{right(t)===count?'Perfetto!':(count-right(t))+' to review'} · {Math.round(100*right(t)/count)}%</p></section>:<>
   <p>{t.step===20?'Correct at 90% or above? Reach 100% without La Prova. Below 90%, earn up to 20 points toward 90%.':'Each correct answer adds '+bonuses[t.step]+' percentage points, up to 90%.'}</p>
   <small>Use the Italian spelling from Impara, including accents. Blanks and mistakes earn zero.</small>
  </>}
  <div className="dueSheet">{t.words.map((w,i)=>{
   const a=scored?t.rows[i]:null
   return <div key={w.id} className={a?a.ok?'dueYes':'dueNo':''}>
    <label htmlFor={'due-'+i}><small>{i+1}</small>{a?.en??w.en}</label>
    {a?<div><b lang="it">{a.ok?<Check size={18}/>:<X size={18}/>}{a.given||'Blank'} <small>+{a.delta} XP</small></b>{!a.ok&&<strong lang="it">{a.it}</strong>}</div>:
     <input id={'due-'+i} lang="it" placeholder="Italian" value={answers[w.id]||''} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} maxLength={160}
     enterKeyHint={i+1<count?'next':'done'} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();if(i+1<count)document.getElementById('due-'+(i+1)).focus();else e.target.blur()}}}
     onChange={e=>update(w.id,e.target.value)}/>}
   </div>
  })}</div>
  <button className="primary wide" onClick={scored?back:submit}>{scored?'All tests':'Submit test'}</button>
 </main>
}
