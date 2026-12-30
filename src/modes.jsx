import {useEffect,useRef,useState} from 'react'
import {Timer,Eye,Check} from 'lucide-react'
import {peekTime} from './arcade'

export function Fuse({deadline}){
 const [now,setNow]=useState(Date.now)
 useEffect(()=>{
  const id=setInterval(()=>setNow(Date.now()),80)
  return ()=>clearInterval(id)
 },[])
 const ms=Math.max(0,deadline-now)
 return <b className={'game-clock '+(ms<6000?'bad':'lime')}><Timer size={18}/>{(ms/1000).toFixed(1)}s</b>
}

export function Memory({s,grade}){
 const [first,setFirst]=useState(null),[second,setSecond]=useState(null)
 const solved=new Set(s.answer.filter(a=>a.ok).map(a=>a.word))
 const resolving=useRef(false),timer=useRef()
 useEffect(()=>()=>clearTimeout(timer.current),[])
 function tap(j){
  if(resolving.current||solved.has(s.tiles[j].id))return
  if(first===null){setFirst(j);return}
  if((first<8)===(j<8))return
  resolving.current=true
  setSecond(j)
  const it=s.tiles[first<8?first:j],en=s.tiles[first<8?j:first]
  const hit=it.id===en.id
  // Record on the flip. Keep the faces in view while the learner reads them.
  grade(it,hit,en.en)
  timer.current=setTimeout(()=>{
   setFirst(null);setSecond(null);resolving.current=false
  },hit?520:1200)
 }
 return <div className="memory">{['Italian','English'].map((side,k)=><section key={side}>
  <div className="row spread"><b>{side}</b><small>{k?'EN':'IT'}</small></div>
  <div className="mem-grid">{s.tiles.slice(k*8,k*8+8).map((w,n)=>{
   const j=k*8+n,chosen=j===first||j===second,matched=solved.has(w.id)
   const up=chosen||matched
   const locked=matched||second!==null||(first!==null&&(j<8)===(first<8))
   return <button key={j} disabled={locked} aria-label={up?(k?w.en:w.it):side+' card '+(n+1)}
    onClick={()=>tap(j)} className={matched?'mem-solved':chosen?second===null?'mem-up':'mem-wrong':''}>
    {up?<span>{k?w.en:w.it}</span>:<i>{n+1}</i>}{matched&&<Check size={12}/>}
   </button>
  })}</div>
 </section>)}</div>
}

export function Peek({prompt,solution,options,w,s,grade}){
 const [show,setShow]=useState(true)
 const duration=peekTime(s.score)
 useEffect(()=>{
  const id=setTimeout(()=>setShow(false),duration)
  return ()=>clearTimeout(id)
 },[duration])
 const done=!!s.feedback
 return <>
  <section className="prompt peek"><small><Eye size={16}/> {show?'Remember this word':done?'Correct':'What did you see?'}</small>
   <h1>{show||done?prompt:s.score+' in a row'}</h1>
   {show&&<div style={{animationDuration:duration+'ms'}} className="peek-bar"/>}
  </section>
  {show?<p>Look closely · {(duration/1000).toFixed(2)}s</p>:
   <div className="choices">{options.map(o=><button key={o.id} disabled={done} className={done&&o===w?'good':''}
    onClick={()=>grade(w,o===w,solution(o))}>{solution(o)}</button>)}</div>}
 </>
}
