import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Timer,Eye,Check,ArrowUp,ArrowRight,ArrowLeft,Flag} from 'lucide-react'
import {peekTime,driveTime} from './arcade'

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

const cities=['Torino','Milano','Verona','Venezia','Bologna','Firenze','Pisa','Siena','Roma','Napoli','Sorrento','Bari','Palermo']
function Car(){
 return <svg className="racer" aria-hidden="true" viewBox="0 0 54 88">
  <rect x="2" y="14" width="50" height="19" rx="4" fill="#101423"/><rect x="2" y="58" width="50" height="19" rx="4" fill="#101423"/>
  <path d="M6 17Q6 2 20 2H34Q48 2 48 17V76Q48 85 40 85H14Q6 85 6 76Z" fill="#ff4a46" stroke="#ff9992" strokeWidth="2"/>
  <path d="M21 3H27V84H21Z" fill="#fff"/><path d="M17 4H21V84H17Z" fill="#2ce19b"/>
  <path d="M9 23Q27 15 45 23L40 38H14ZM14 58H40L44 69Q27 72 10 69Z" fill="#122339" stroke="#7091aa"/>
  <path d="M10 34L13 40V55L10 61ZM44 34L41 40V55L44 61Z" fill="#183450"/>
  <path d="M10 12L18 9M36 9L44 12M10 76H18M36 76H44" stroke="#ffefba" strokeWidth="4" strokeLinecap="round"/>
 </svg>
}

export function Traffic({prompt,solution,options,w,s,grade}){
 const [lane,setLane]=useState(s.lane)
 const selected=useRef(s.lane),road=useRef(),touch=useRef(null),moved=useRef(false),locked=useRef(false)
 const duration=driveTime(s.score),done=!!s.feedback
 const city=cities[s.answer.length%cities.length]
 function steer(idx){
  if(locked.current||done||Date.now()>=s.asked+duration)return
  selected.current=Math.max(0,Math.min(2,idx))
  setLane(selected.current)
 }
 function cross(){
  if(locked.current||done)return
  locked.current=true
  const o=options[selected.current]
  grade(w,o===w,solution(o),{lane:selected.current})
 }
 useLayoutEffect(()=>{
  if(done)return
  let frame
  function tick(){
   const ratio=Math.min(1,Math.max(0,(Date.now()-s.asked)/duration))
   road.current.style.setProperty('--drive',ratio)
   if(ratio<1)frame=requestAnimationFrame(tick)
  }
  function keys(e){
   if(e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]'))return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();steer(selected.current+(e.key==='ArrowLeft'?-1:1))
   }
   if(e.code==='Space'&&e.target===document.body){e.preventDefault();cross()}
  }
  tick()
  const t=setTimeout(cross,Math.max(0,s.asked+duration-Date.now()))
  window.addEventListener('keydown',keys)
  return ()=>{cancelAnimationFrame(frame);clearTimeout(t);window.removeEventListener('keydown',keys)}
 },[done])
 function down(e){touch.current=[e.clientX,e.clientY];moved.current=false}
 function up(e){
  if(!touch.current)return
  const [x,y]=touch.current,dx=e.clientX-x
  touch.current=null
  if(Math.abs(dx)>24&&Math.abs(dx)>Math.abs(e.clientY-y)){
   moved.current=true
   steer(selected.current+Math.sign(dx))
  }
 }
 return <div className="drive">
  <div className="route"><b>A1</b><span>{s.score} km</span><strong>{prompt}</strong></div>
  <div className="land" ref={road} onPointerDown={down} onPointerUp={up} onPointerCancel={()=>touch.current=null}>
   <div className="sign">{city} <ArrowUp size={12}/></div>
   <div className="highway">
    
    <div className="lane-picks">{options.map((o,j)=><button key={j} aria-pressed={lane===j} disabled={done}
     className={done&&o===w?'good':done&&j===lane?'wrong':''}
     onClick={e=>{if(!e.detail||!moved.current)steer(j)}}>{solution(o)}</button>)}</div>
    <div className="crossing"><div className="finish-line"/></div>
    <div className="car-holder" style={{left:((lane+.5)*100/3)+'%'}}><Car/></div>
   </div>
  </div>
  <div className="steering">
   <button aria-label="Steer left" disabled={done||lane===0} onClick={()=>steer(lane-1)}><ArrowLeft/></button>
   <button className="primary" disabled={done} onClick={cross}><Flag/>Cross now</button>
   <button aria-label="Steer right" disabled={done||lane===2} onClick={()=>steer(lane+1)}><ArrowRight/></button>
  </div>
  {done?<b role="status" className={s.feedback.ok?'lime':'bad'}>{w.it} · {w.en}</b>:<small>Swipe or tap a lane before the line reaches you</small>}
 </div>
}
