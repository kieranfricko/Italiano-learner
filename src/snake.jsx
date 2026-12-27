import {useState,useRef,useEffect,useLayoutEffect} from 'react'
import {Apple,Pause,Play} from 'lucide-react'
import {shuffle} from './model'
const n=13,keys=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'],vectors=[[1,0],[0,1],[-1,0],[0,-1]]
const initial=()=>[[4,6],[3,6],[2,6]]
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
function spawn(body,w,pool){
 const free=[]
 for(let y=0;y<n;y++)for(let x=2;x<n-2;x++)
 if((!(body.length===3&&body[0][0]===4&&body[0][1]===6)||y<1||y>3)&&!body.some(([a,b])=>Math.abs(a-x)<=2&&b===y))free.push([x,y])
 const [hx,hy]=body[0]
 const sorted=shuffle(free).sort(([a,b],[c,d])=>Number(Math.abs(a-hx)+Math.abs(b-hy)<6)-Number(Math.abs(c-hx)+Math.abs(d-hy)<6))
 const a=sorted[0],b=sorted.find(([x,y])=>Math.abs(a[1]-y)>=3)
 if(!b)return null
 const other=shuffle(pool.filter(x=>x.id!==w.id)).sort((x,y)=>Number(y.tags.some(t=>w.tags.includes(t)))-Number(x.tags.some(t=>w.tags.includes(t))))[0]
 return shuffle([w,other]).map((word,k)=>({word,pos:k?a:b}))
}
export function Serpente({s,w,grade,leave,onCrash}){
 const [body,B]=useState(initial),[dir,D]=useState(0),[status,S]=useState('Swipe to start')
 const [fruit,F]=useState(()=>spawn(body,w,s.pool))
 const queued=useRef([]),touch=useRef(null),latest=useRef()
 const stop=!!status||leave||!!s.feedback
 useLayoutEffect(()=>{latest.current={grade,onCrash}})
 useLayoutEffect(()=>{
  if(s.feedback)return
  let next=spawn(body,w,s.pool)
  if(!next){B(initial());D(0);S('New board · Swipe');next=spawn(initial(),w,s.pool)}
  F(next);queued.current=[]
 },[s.answer.length,!!s.feedback])
 function turn(d){
  if(leave||s.feedback)return
  const last=queued.current.at(-1)??dir
  if((last+2)%4===d)return
  if(d!==last&&queued.current.length<2)queued.current.push(d)
  S('')
 }
 useEffect(()=>{
  const key=e=>{const d=keys.indexOf(e.key);if(d!==-1){e.preventDefault();turn(d)}}
  const hide=()=>{if(document.hidden)S('Paused')}
  window.addEventListener('keydown',key);document.addEventListener('visibilitychange',hide)
  return ()=>{window.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',hide)}
 })
 useEffect(()=>{
  if(stop)return
  const id=setTimeout(()=>{
   const d=queued.current.shift()??dir,[dx,dy]=vectors[d]
   const x=(body[0][0]+dx+n)%n,y=(body[0][1]+dy+n)%n
   if(body.slice(0,-1).some(p=>same(p,[x,y]))){
    B(initial());D(0);queued.current=[];S('Tail hit · Swipe to resume');F(spawn(initial(),w,s.pool));latest.current.onCrash();return
   }
   const food=fruit.find(({pos})=>pos[1]===y&&Math.abs(pos[0]-x)<=2)
   const ok=food?.word.id===w.id
   D(d);B([[x,y],...(ok?body:body.slice(0,-1))])
   if(food)latest.current.grade(w,ok,food.word.it)
  },Math.max(150,390-s.score*9))
  return ()=>clearTimeout(id)
 },[stop,body,dir,fruit,w])
 const pos=([x,y])=>({left:x*100/n+'%',top:y*100/n+'%'})
 return <div className="serpente">
 <div className="snake-panel"><b><Apple fill="#f74d31" color="#ea3925"/> {s.score}</b><strong>{w.en}</strong>
 <button aria-label={status?'Start moving':'Pause'} disabled={leave||!!s.feedback} onClick={()=>S(status?'':'Paused')}>{status?<Play/>:<Pause/>}</button></div>
 <div className="field" onPointerDown={e=>{touch.current=[e.clientX,e.clientY];e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{
  if(!touch.current)return
  const x=e.clientX-touch.current[0],y=e.clientY-touch.current[1]
  if(Math.max(Math.abs(x),Math.abs(y))<13)return
  turn(Math.abs(x)>Math.abs(y)?x>0?0:2:y>0?1:3);touch.current=null
 }} onPointerUp={()=>touch.current=null} onPointerCancel={()=>touch.current=null}>
 {body.slice(1).map(([x,y],j)=>{
  const [a,b]=body[j]
  return Math.abs(x-a)+Math.abs(y-b)===1?<div className="link-body" key={j} style={{...pos([(a+x)/2,(b+y)/2]),transform:'rotate('+(x===a?90:0)+'deg)'}}/>:null
 })}
 {body.map((p,j)=><div key={j} style={{...pos(p),transform:'rotate('+dir*90+'deg)'}} className={j?'segment':'segment face'}>{!j&&<><i/><i/></>}</div>)}
 {!s.feedback&&fruit.map(({word,pos:p})=><div key={word.id} className="fruit" style={{...pos([p[0]-2,p[1]]),fontSize:Math.min(4.3,54/word.it.length)+'cqw'}}>{word.it}</div>)}
 {status&&!s.feedback&&<span className="snake-tip">{status==='Swipe to start'&&'↕ '}{status}</span>}
 </div>
 <div className="snake-caption">{s.feedback?(s.feedback.ok?'Correct! ':'−1 life · ')+w.it+' = '+w.en:'Swipe or use arrow keys · Aim for the red label'}</div>
 </div>
}
