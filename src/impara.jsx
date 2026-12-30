import {useState,useMemo,useEffect,useLayoutEffect,useRef} from 'react'
import {BookOpen,ArrowLeft,Check,ChevronRight,Lightbulb,GraduationCap} from 'lucide-react'
import {shuffle,norm} from './model'
import {add} from './store'

const stages=['Study','Recognize','Match','Reverse','Recall','Final review']
const answerKey=s=>norm(s).replace(/[.!?…,;:¿¡“”"]/gu,'').replace(/\s*'\s*/g,"'").trim()
const letters=s=>[...s].filter(c=>/\p{L}|\p{N}/u.test(c)).length
function mask(s,n){
 let k=0
 return [...s].map(c=>/[\p{L}\p{N}]/u.test(c)&&++k>n?'＿':c).join('')
}
export function LearnButton({all,learn}){
 const count=all.filter(w=>w.learnedAt!=null).length
 return <button className="impLink" onClick={learn}><BookOpen/><span>Impara<small>{count} of {all.length} words unlocked</small></span><ChevronRight/></button>
}
export function Impara({all,tags,exit}){
 const [query,Q]=useState(''),[lesson,L]=useState(null),[done,D]=useState(null)
 const groups=useMemo(()=>[...Object.entries(tags).filter(([,t])=>!t.hidden),['',{name:'Untagged',color:'#94a9cb'}]].map(([id,t])=>{
  const words=all.filter(w=>id?w.tags.includes(id):!w.tags.length)
  const fresh=words.filter(w=>w.learnedAt==null)
  return {...t,id,total:words.length,count:words.length-fresh.length,batch:fresh.slice(0,25)}
 }).filter(t=>t.total),[all,tags])
 useLayoutEffect(()=>{window.scrollTo(0,0)},[lesson,done])
 if(lesson)return <Session lesson={lesson} quit={()=>L(null)} complete={()=>{D(lesson);L(null)}}/>
 if(done)return <main className="imp impDone">
  <GraduationCap size={64}/><small>SESSION COMPLETE</small><h1>Bravissimo!</h1>
  <h2>{done.batch.length} {done.batch.length===1?'word':'words'} unlocked</h2>
  <p>{done.name} · {done.count+done.batch.length} / {done.total}</p>
  <button className="primary wide" onClick={()=>exit(true)}>Play games <ChevronRight/></button>
  <button className="wide" onClick={()=>D(null)}>Learn more</button>
  <div className="impPairs">{done.batch.map(w=><div key={w.id}><b>{w.it}</b><span>{w.en}</span></div>)}</div>
 </main>
 return <main className="imp">
  <button onClick={()=>exit(false)}><ArrowLeft size={17}/>Back</button>
  <h1>Impara</h1><p>Learn up to 25 new words in one sitting. Study five at a time, then review the entire set to unlock it for games.</p>
  <small>Unlimited retries · No timer · No XP changes</small>
  <input type="search" placeholder="Find a category" value={query} onChange={e=>Q(e.target.value)}/>
  {!all.length&&<p>Add words in the Words tab to begin.</p>}
  <div className="impTopics">{groups.filter(g=>norm(g.name).includes(norm(query))).map(g=>
   <button key={g.id} disabled={!g.batch.length} onClick={()=>L(g)} style={{'--accent':g.color}}>
    <span>{g.name}</span><progress value={g.count} max={g.total}/>
    <small>{g.count} / {g.total} learned <b>{g.batch.length?'Start '+g.batch.length:'Complete ✓'}</b></small>
   </button>)}</div>
 </main>
}
function Session({lesson,quit,complete}){
 const words=lesson.batch,total=words.length
 const [offset,O]=useState(0),[stage,S]=useState(0),[queue,U]=useState([]),[notice,N]=useState(null)
 const [typed,T]=useState(''),[hint,H]=useState(0),[attempt,A]=useState(0)
 const [selected,B]=useState(null),[matched,M]=useState([]),[english,E]=useState([])
 const group=useMemo(()=>words.slice(offset,offset+5),[offset,words])
 const right=useMemo(()=>shuffle(group),[group])
 const target=queue[0],review=stage===5,match=stage===2,recall=stage===4||review&&total===1
 const lock=useRef(false),finished=useRef(false)
 const reverse=stage===3||review
 const prompt=reverse?'en':'it',solution=reverse?'it':'en'
 const options=useMemo(()=>{
  if(!target||match||recall)return []
  const pool=review?words:group
  const distinct=new Set([norm(target[solution])])
  const wrong=shuffle(pool).filter(w=>{
   const key=norm(w[solution])
   if(distinct.has(key)||norm(w[prompt])===norm(target[prompt]))return false
   distinct.add(key);return true
  })
  return shuffle([target,...wrong.slice(0,stage===1?1:4)])
 },[queue,stage,group,attempt])
 useEffect(()=>{
  function warn(e){if(!finished.current){e.preventDefault();e.returnValue=''}}
  window.addEventListener('beforeunload',warn)
  return ()=>window.removeEventListener('beforeunload',warn)
 },[])
 useLayoutEffect(()=>{window.scrollTo(0,0)},[stage,offset])
 function reset(){
  N(null);T('');H(0);B(null);A(v=>v+1);lock.current=false
 }
 function go(step,set=group){
  reset();M([]);E([]);S(step);U(step?shuffle(set):[])
 }
 function next(){
  if(!notice||finished.current)return
  if(match){
   if(!notice.ok){reset();return}
   const ids=[...matched,selected.id]
   if(ids.length===group.length)return go(3)
   M(ids);E([...english,notice.chosen]);U(queue.filter(w=>w.id!==selected.id));reset();return
  }
  const rest=queue.slice(1)
  if(!notice.ok)rest.push(target)
  if(rest.length){U(rest);reset();return}
  if(review){
   finished.current=true
   add('start',{impara:words.map(w=>w.id)})
   complete();return
  }
  if(recall&&!review){
   if(offset+group.length===total)return go(5,words)
   O(offset+group.length);go(0);return
  }
  go(stage+1)
 }
 useEffect(()=>{
  if(!notice?.ok)return
  const timer=setTimeout(next,match?380:620)
  return ()=>clearTimeout(timer)
 },[notice])
 function check(ok,chosen){
  if(lock.current)return
  lock.current=true;N({ok,chosen})
 }
 const size=review?total:group.length
 const passed=stage?size-queue.length:0
 const progress=review?total*4+passed:offset*4+Math.max(0,stage-1)*size+passed
 useLayoutEffect(()=>{if(notice&&!notice.ok)document.querySelector('.impRetry')?.scrollIntoView({block:'nearest'})},[notice])
 return <main className="imp">
  <div className="row spread"><button onClick={()=>{if(confirm('Leave this session? No words from this batch will unlock. You’ll start this batch over.'))quit()}}><ArrowLeft size={17}/>Leave</button><small>{review?'ALL '+total+' WORDS':'GROUP '+(offset/5+1)+' / '+Math.ceil(total/5)}</small></div>
  <h3>{lesson.name}</h3><progress aria-label="Session progress" max={5*total} value={progress}/>
  <div className="impSteps">{['Recognize','Match','Reverse','Recall','Review'].map((v,j)=><span key={v} className={j===stage-1?'now':''}>{j+1} · {v}</span>)}</div>
  {stage===0?<><h2>Meet {size===1?'your word':'your words'}</h2>
   <p>Read both sides aloud. Take as long as you like.</p>
   <div className="impPairs">{group.map(w=><div key={w.id}><b lang="it">{w.it}</b><span>{w.en}</span></div>)}</div>
   <button className="primary wide" onClick={()=>go(1)}>I’m ready <ChevronRight/></button>
   <p>All {total} unlock together after the final review. Leaving or refreshing starts this session over.</p></>:
  <><div className="row spread impLabel"><small>{stages[stage]}</small><b>{passed} / {size}</b></div>
  {match?<><p>Choose an Italian word, then its meaning.</p>
   <div className="impMatch">{[group,right].map((side,j)=><div key={j}>{side.map(w=>
    <button key={w.id} disabled={!!notice||(j?english:matched).includes(w.id)||!!j&&!selected}
     className={(j?english:matched).includes(w.id)?'solved':j&&notice?.chosen===w.id?notice.ok?'right':'wrong':!j&&w===selected?'chosen':''}
     onClick={()=>j?check(norm(w.en)===norm(selected.en),w.id):B(w)}>{w[j?'en':'it']}</button>)}</div>)}</div></>:
   <><section className="impPrompt"><small>{recall?'Type the Italian':reverse?'Choose the Italian':'Choose the English'}</small>
    <h2>{recall?target.en:target[prompt]}</h2>
    {recall&&<b lang="it">{mask(target.it,hint)}</b>}</section>
    {recall?<form onSubmit={e=>{e.preventDefault();if(typed.trim()&&!notice)check(words.some(w=>norm(w.en)===norm(target.en)&&answerKey(typed)===answerKey(w.it)))}}>
     <input autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="Italian, including the article" value={typed} disabled={!!notice} onChange={e=>T(e.target.value)}/>
     <div className="row"><button type="button" disabled={!!notice||hint>=letters(target.it)} onClick={()=>H(hint+1)}><Lightbulb size={17}/>Hint</button><button className="primary" disabled={!!notice||!typed.trim()}>Check</button></div>
    </form>:<div className="impOptions">{options.map(w=><button key={w.id} disabled={!!notice} className={notice?w===target?'right':notice.chosen===w.id?'wrong':'':''} onClick={()=>check(w===target,w.id)}>{w[solution]}</button>)}</div>}
   </>}
   <div role="status">{notice&&(notice.ok?<h3 className="lime"><Check/> Correct!</h3>:<div className="impRetry"><b>{(selected||target).it}</b> · {(selected||target).en}<button className="wide" onClick={next}>{queue.length===1||match?'Try again':'Continue · retry later'}</button></div>)}</div>
  </>}
 </main>
}
