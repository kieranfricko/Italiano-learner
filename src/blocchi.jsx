import {useState,useRef,useMemo,useEffect} from 'react'
import {Crown,Settings} from 'lucide-react'
import {choices} from './arcade'
import {shuffle} from './model'

const shapes=['1','11','111','1111','11111','11/11','111/111','111/111/111','11/10','111/001/001','111/010','110/011','111/100','10/01','100/010/001','111/111','11/11']
function piece(color){
 let cells=[]
 shapes[Math.floor(Math.random()*shapes.length)].split('/').forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')cells.push([x,y])}))
 for(let n=Math.floor(Math.random()*4);n;n--){
  const max=Math.max(...cells.map(c=>c[1]))
  cells=cells.map(([x,y])=>[max-y,x])
 }
 return {cells,color,w:1+Math.max(...cells.map(c=>c[0])),h:1+Math.max(...cells.map(c=>c[1]))}
}
const deal=()=>shuffle([1,2,3,4,5,6,7]).slice(0,3).map(piece)
const fits=(b,p,x,y)=>x>=0&&y>=0&&x+p.w<=8&&y+p.h<=8&&p.cells.every(([a,c])=>!b[(y+c)*8+x+a])
const playable=(b,rack)=>rack.some(p=>p&&b.some((v,j)=>fits(b,p,j%8,j>>3)))
const lines=Array.from({length:16},(_,j)=>Array.from({length:8},(_,i)=>j<8?j*8+i:i*8+j-8))
function Shape({p,style}){
 return <div className="blShape" style={{width:p.w+'em',height:p.h+'em',...style}}>{p.cells.map(([x,y],j)=><i key={j} className={'blTile c'+p.color} style={{left:x+'em',top:y+'em'}}/>)}</div>
}
export function Blocchi({s,exit,best,submit,over}){
 const [board,B]=useState(()=>Array(64).fill(0)),[rack,R]=useState(deal),[points,P]=useState(0)
 const [drag,D]=useState(null),[pause,A]=useState(false),[flash,H]=useState(null),[lost,L]=useState(false)
 const tapped=useRef(null),grid=useRef(),hand=useRef(),lock=useRef(false)
 const word=s.deck[0],ask=rack.every(p=>!p),rev=s.rev
 const options=useMemo(()=>choices(0,word,s.pool),[word,s.pool,ask])
 useEffect(()=>{
  if(!flash)return
  const t=setTimeout(()=>H(null),340)
  return ()=>clearTimeout(t)
 },[flash])
 useEffect(()=>{
  if(!lost)return
  const t=setTimeout(()=>over(points),550)
  return ()=>clearTimeout(t)
 },[lost])
 function locate(e,k){
  const p=rack[k],r=grid.current.getBoundingClientRect(),u=r.width/8
  const lift=e.pointerType==='touch'?Math.min(88,22+p.h*u/2):0
  const left=e.clientX-p.w*u/2,top=e.clientY-p.h*u/2-lift
  const x=Math.round((left-r.left)/u),y=Math.round((top-r.top)/u)
  return {k,p,u,left,top,x,y,ok:fits(board,p,x,y)}
 }
 function start(e,k){
  if(!e.isPrimary||e.button!==0||hand.current||lost||pause||ask||flash)return
  e.currentTarget.setPointerCapture(e.pointerId)
  hand.current={id:e.pointerId,k}
  D(locate(e,k))
 }
 function drop(e){
  if(e.pointerId!==hand.current?.id)return
  const {x,y,p,k,ok}=locate(e,hand.current.k)
  hand.current=null;D(null)
  if(!ok)return
  const next=board.slice(),left=rack.slice()
  left[k]=null
  p.cells.forEach(([a,b])=>next[(y+b)*8+x+a]=p.color)
  const full=lines.filter(line=>line.every(j=>next[j]))
  const bonus=10*full.length**2
  if(full.length){
   H({cells:new Set(full.flat()),color:p.color,bonus})
   full.flat().forEach(j=>next[j]=0)
  }
  B(next);R(left);P(points+p.cells.length+bonus)
  if(left.some(Boolean)&&!playable(next,left))L(true)
 }
 function answer(v){
  if(lock.current)return
  lock.current=true
  const correct=v.id===word.id
  submit(v,points)
  if(correct){
   const next=deal()
   R(next)
   if(!playable(board,next))L(true)
   lock.current=false
  }
 }
 const preview=drag?.ok?drag.p.cells.map(([a,b])=>(drag.y+b)*8+drag.x+a):[]
 return <main className="blGame">
 <div className="blWrap">
 <header><b><Crown fill="currentColor"/>{Math.max(best,points)}</b><button aria-label="Settings" onClick={()=>A(true)}><Settings size={28}/></button></header>
 <strong aria-label="Score">{points}</strong>
 <div className="blGrid" ref={grid}>
 {board.map((v,j)=><div key={j}>{v?<i className={'blTile c'+v}/>:flash?.cells.has(j)?<i className={'blTile blPop c'+flash.color}/>:preview.includes(j)?<i className={'blTile blHint c'+drag.p.color}/>:null}</div>)}
 {flash&&<b className="blBonus">+{flash.bonus}</b>}
 </div>
 <section className="blRack">{rack.map((p,k)=>p?<button key={k} aria-label={'Piece '+(k+1)} style={{opacity:drag?.k===k?0:1}} onPointerDown={e=>start(e,k)} onPointerMove={e=>{if(e.pointerId===hand.current?.id)D(locate(e,k))}} onPointerUp={drop} onLostPointerCapture={()=>{hand.current=null;D(null)}}><Shape p={p}/></button>:<div key={k}/>)}</section>
 {drag&&<Shape p={drag.p} style={{position:'fixed',fontSize:drag.u,left:drag.left,top:drag.top,zIndex:4}}/>}
 </div>
 {(pause||ask||s.feedback)&&<div className="blVeil"><section role="dialog" aria-modal="true">
 {pause?<><h2>Blocchi</h2><p>Fill a row or column to clear it. Translate a word after each set of three.</p><button className="primary wide" onClick={()=>A(false)}>Continue</button><button className="wide" onClick={exit}>Leave game</button></>:s.feedback?<><h2 className="lime">Correct · +{s.feedback.delta} XP</h2><p>{s.feedback.w.it} · {s.feedback.w.en}</p></>:<><small>Translate to continue</small><h2>{rev?word.en:word.it}</h2><div>{options.map(v=><button key={v.id} onPointerDown={e=>{tapped.current=e.currentTarget}} onPointerUp={e=>{
   if(e.pointerType==='touch'&&tapped.current===e.currentTarget&&document.elementFromPoint(e.clientX,e.clientY)===e.currentTarget){e.preventDefault();answer(v)}
   tapped.current=null
  }} onPointerCancel={()=>{tapped.current=null}} onClick={()=>answer(v)}>{rev?v.it:v.en}</button>)}</div><button className="wide" onClick={()=>A(true)}>Settings</button></>}
 </section></div>}
 </main>
}
