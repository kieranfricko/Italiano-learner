import {useState} from 'react'
import {CalendarDays,Check,ChevronRight} from 'lucide-react'
import {day,DAY,eligible} from './model'
import {choices} from './arcade'
import {add} from './store'

const stamp=d=>Date.parse(d+'T00:00:00Z')
const short=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
const hits=w=>w.pct===100?5:Math.min(5,w.attempts.filter(a=>a.ok&&a.at>=w.learnedAt).length)
export function Forty({all,opts,learn,start,today}){
 const [detail,show]=useState(false)
 const core=all.filter(w=>/^core-it-\d+$/.test(w.id))
 const unlocked=core.filter(w=>w.learnedAt!=null)
 const first=opts.fortyStart
 const number=first?Math.max(1,1+(stamp(today)-stamp(first))/DAY):1
 const target=Math.min(1000,number*25)
 const left=core.length-unlocked.length
 const fresh=unlocked.filter(w=>day(w.learnedAt)===today)
 const goal=Math.min(25,left+fresh.length)
 const reps=fresh.reduce((n,w)=>n+hits(w),0)
 const ready=unlocked.filter(w=>hits(w)===5)
 const pending=unlocked.filter(w=>hits(w)<5&&w.pct<100)
 const older=pending.filter(w=>!fresh.includes(w))
 const queue=fresh.filter(w=>pending.includes(w)).concat(older.sort((a,b)=>a.learnedAt-b.learnedAt))
 const diff=unlocked.length-target
 const finish=first&&new Date(stamp(first)+39*DAY).toISOString().slice(0,10)
 function practice(){
  const pool=queue.slice(0,25)
  const available=eligible(all)
  if(pool.some(w=>choices(4,w,pool,available).length!==6))return alert('Unlock six distinct translations in Impara to practice.')
  start({i:4,pool,rev:hits(pool[0])%2===1,focus:true})
 }
 return <section className="card forty">
 <div className="row spread"><b className="row"><CalendarDays size={18}/>40 DAYS OF ITALIAN</b><small>{first?(number>40?'Overtime · +'+(number-40):'Day '+number+' / 40'):'25 a day'}</small></div>
 <h2>{unlocked.length.toLocaleString()} <span>/ 1,000 words</span></h2>
 <div className="fortytrack" aria-hidden="true">{Array.from({length:40},(_,j)=><i key={j} className={first&&number===j+1?'now':''} style={{'--fill':Math.max(0,Math.min(100,(unlocked.length-25*j)*4))+'%'}}/>)}</div>
 {!first?<><p>Unlock 25 words in Impara each day. Get each one right five times in games. Today’s work already counts.</p>
 <button className="primary wide" onClick={()=>add('settings',{fortyStart:today})}>Start today <ChevronRight size={18}/></button></>:<>
 <p>{diff<0?(-diff)+' more to reach '+target+(number<=40?' tonight':''):diff>0?diff+' ahead of pace':'On pace'} · {number>40?'Target was':'Finish by'} {short(finish)}</p>
 {goal>0&&<div className="fortygoals">
 <div><small>New today</small><strong>{fresh.length} / {goal}</strong><progress max={goal||1} value={goal?Math.min(fresh.length,goal):1}/></div>
 <div><small>Correct on new words</small><strong>{reps} / {5*Math.max(goal,fresh.length)}</strong><progress max={5*Math.max(goal,fresh.length)||1} value={goal?reps:1}/></div>
 </div>}
 <p>{fresh.length>=goal&&reps===5*fresh.length?(left||fresh.length?'Today’s set complete!':'All available words unlocked.'):'Get each word right five times in games.'} {older.length>0&&older.length+' earlier words still need practice.'}</p>
 <div className="row wrap">
 {left>0&&<button className={fresh.length<goal||!queue.length?'primary':''} onClick={learn}>{fresh.length>=goal?'Learn ahead':'Open Impara'}</button>}
 {!!queue.length&&<button className={fresh.length>=goal?'primary':''} onClick={practice}>Practice {Math.min(queue.length,25)} <ChevronRight size={17}/></button>}
 </div>
 {core.length<1000&&<p>{1000-core.length} core words missing. Restore them in Words to reach 1,000.</p>}
 <button className="fortymore row spread" aria-expanded={detail} onClick={()=>show(!detail)}>{ready.length} / {unlocked.length} unlocked words at 5 correct <ChevronRight size={16}/></button>
 {detail&&<div className="fortylist"><small>Practice runs one Gauntlet round with today’s unfinished words first, then earlier ones. Misses return. Progress carries over. Mastery still takes La Prova.</small>
 {[...queue,...fresh.filter(w=>!queue.includes(w))].map(w=><div key={w.id}><span>{w.it}<small>{w.en}</small></span><b>{hits(w)===5?<Check className="lime"/>:hits(w)+' / 5'}</b></div>)}</div>}
 </>}
 </section>
}
