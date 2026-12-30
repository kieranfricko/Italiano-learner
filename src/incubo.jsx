import {useState,useLayoutEffect,useRef} from 'react'
import {Ghost,Check,X,ArrowLeft,Flame} from 'lucide-react'
import {games,eligible,uid,regularDelta,norm,shuffle} from './model'
import {Combo} from './extras'
import {add} from './store'

const game=games[25],points=[4,6,10]
const key=s=>norm(s).replace(/[.!?…,;:¿¡“”"]/gu,'').replace(/\s*'\s*/g,"'").trim()
const misses=w=>(w.spellingMisses||0)+w.attempts.filter(a=>!a.ok).length
function slot(id){return {id,stage:0,due:null}}
function begin(pool){
 const ids=shuffle(pool).sort((a,b)=>misses(b)-misses(a)||a.pct-b.pct).map(w=>w.id)
 return {id:uid(),begin:Date.now(),slots:ids.slice(0,10).map(slot),waiting:ids.slice(10),index:0,
  log:[],right:0,peak:0,combo:0,xp:0,score:0,copy:false}
}
function advance(run){
 const i=run.index,n=run.log.length
 const rest=run.slots.map((s,j)=>({...s,j})).filter(s=>s.j!==i||run.slots.length===1)
 const scheduled=rest.filter(s=>s.due!==null).sort((a,b)=>a.due-b.due)
 const ready=scheduled.find(s=>s.due<=n)
 const fresh=rest.find(s=>s.due===null)
 run.index=(ready||fresh||scheduled[0]).j
 run.copy=false
}
export function Incubo({config,exit,records,all,Board}){
 const [r]=useState(()=>begin(config.pool))
 const [typed,set]=useState(''),[rev,draw]=useState(0),[limit,more]=useState(50)
 const field=useRef(),lock=useRef(false)
 const words=new Map(eligible(all).map(w=>[w.id,w]))
 const n=r.log.length,last=r.log[n-1],current=r.slots[r.index],w=words.get(current?.id)
 const best=records.reduce((b,x)=>x.game===game?Math.max(b,x.combo||0):b,0)
 useLayoutEffect(()=>{
  lock.current=false
  if(r.ended){window.scrollTo(0,0);return}
  if(!w){
   r.waiting=r.waiting.filter(id=>words.has(id))
   r.slots=r.slots.filter(s=>words.has(s.id))
   while(r.slots.length<10&&r.waiting.length)r.slots.push(slot(r.waiting.shift()))
   if(!r.slots.length)return finish()
   r.index=0;r.copy=false;reset()
  }
 },[rev,w?.id])
 function reset(){set('');draw(v=>v+1);field.current?.focus()}
 function finish(){
  if(r.ended)return
  if(!n)return exit()
  r.ended=true
  const ms=Date.now()-r.begin
  add('record',{game,roundId:r.id,scoring:2,ms,seconds:Math.round(ms/1000),score:r.score,combo:r.peak,correct:r.right,count:n,xp:r.xp})
  draw(v=>v+1)
 }
 const valid=!!key(typed)&&(!r.copy||key(typed)===key(w?.it||''))
 function submit(skip){
  if(lock.current||r.ended||!w||(!skip&&!valid))return
  lock.current=true
  if(r.copy){advance(r);reset();return}
  const ok=!skip&&(key(typed)===key(w.it)||config.pool.some(v=>norm(v.en)===norm(w.en)&&key(typed)===key(v.it)))
  const delta=ok?regularDelta(w,points[current.stage]):0
  const conquered=ok&&current.stage===2
  r.log.push({it:w.it,en:w.en,given:skip?'Skipped':typed.trim(),ok,delta,conquered})
  if(ok){
   r.right++;r.combo++;r.xp+=delta;r.peak=Math.max(r.combo,r.peak)
   add('attempt',{word:w.id,game,roundId:r.id,ok:true,regular:true,delta,direction:'written',combo:r.combo})
   if(conquered){
    r.score++;r.waiting.push(w.id)
    r.slots[r.index]=slot(r.waiting.shift())
   }else{
    current.stage++
    current.due=n+(current.stage===1?7:15)
   }
   advance(r)
  }else{
   current.stage=0;current.due=n+3;r.combo=0;r.copy=true
   add('attempt',{game,spellingMiss:w.id})
  }
  reset()
 }
 if(r.ended)return <div className="game result">
  <div className="result-actions"><button onClick={exit}><ArrowLeft/>Games</button></div>
  <Ghost size={44} className="lime"/><h1>{r.score} conquered</h1>
  <p>{r.right} / {n} correct · +{r.xp} XP</p>
  <b>Best streak · {r.peak} this run · {Math.max(best,r.peak)} all time</b>
  <Board i={25} records={records} current={r.id}/>
  <h3>Transcript · Latest first</h3>
  {r.log.slice(-limit).reverse().map((a,j)=><div className="answer-line" key={j}>
   {a.ok?<Check className="lime"/>:<X className="bad"/>}
   <div><b>{a.en}</b> · {a.it}{!a.ok&&<small>{a.given}</small>}</div><b>+{a.delta}</b>
  </div>)}
  {n>limit&&<button onClick={()=>more(limit+50)}>Show earlier answers</button>}
 </div>
 if(!w)return null
 return <div className="game playing oss nightmare">
  <div className="game-top"><div className="row spread"><button onClick={finish}><X size={16}/>End</button><h3>Incubo</h3><b className="lime">+{r.xp} XP</b></div></div>
  <div className="ossline row spread"><small>{r.score} conquered</small>{r.combo>=5?<Combo value={r.combo}/>:<b className="row"><Flame size={16}/>{r.combo}</b>}<small>Best {Math.max(best,r.peak)}</small></div>
  <div className="nightSlots" aria-label="Word progress">{r.slots.map((s,j)=><span key={j} className={j===r.index?'current':''} aria-label={'Word '+(j+1)+', '+s.stage+' of 3'}>{points.map((p,k)=><i key={p} className={s.stage>k?'lit':''}/>)}</span>)}</div>
  <section className={'prompt'+(r.copy?' copyStep':'')}>
   <small>{r.copy?'COPY TO CONTINUE · 0 XP':'RECALL '+(current.stage+1)+' / 3 · +'+regularDelta(w,points[current.stage])+' XP'}</small>
   <h1>{r.copy?w.it:w.en}</h1>
   {r.copy&&<b>{w.en}</b>}
  </section>
  <form onSubmit={e=>{e.preventDefault();submit(false)}}>
   <input ref={field} value={typed} onChange={e=>set(e.target.value)} autoFocus lang="it" autoComplete="off" autoCorrect="off" spellCheck={false} autoCapitalize="none" enterKeyHint="go" aria-label="Type in Italian" placeholder={r.copy?'Copy the Italian above':'Type in Italian'}/>
   <div className="row" onPointerDown={e=>e.preventDefault()}>
    {!r.copy&&<button type="button" onClick={()=>submit(true)}>Skip</button>}
    <button type="submit" className="primary" disabled={!valid}>{r.copy?'Continue':'Check'} <Check size={18}/></button>
   </div>
  </form>
  <div className="ossfeedback" aria-live="polite">{r.copy?<small>Streak reset for this word · No XP lost</small>:last&&last.it!==w.it?<><strong className={last.ok?'lime':''}>{last.conquered?'Conquered':last.ok?'Correct':'Copied'} · {last.it}</strong><small>{last.en} · +{last.delta} XP</small></>:<small>Three correct recalls to conquer a word</small>}</div>
 </div>
}
