import {useState,useRef,useEffect} from 'react'
import {Check,Grip,CheckCircle2,Clock3} from 'lucide-react'
import {games,readyAt,visibleGame} from './model'
import {add} from './store'
import {keyFor} from './puzzles'

export function TagMenu({tags,selected,set,words}){
 return <details className="tagmenu"><summary>Choose tags · {selected.length?selected.length+' selected':'All tags'}</summary>
 <label className="check"><input type="checkbox" checked={!selected.length} onChange={()=>set([])}/>All tags</label>
 {Object.entries(tags).filter(([id,t])=>!t.hidden&&(!words||words.some(w=>w.tags.includes(id)))).map(([id,t])=>
 <label key={id} className="check"><input type="checkbox" checked={selected.includes(id)} onChange={()=>set(selected.includes(id)?selected.filter(k=>k!==id):[...selected,id])}/><i style={{background:t.color}}/>{t.name}</label>)}</details>
}
const initial=[16,17,18,20,24,25,0,1,10,5,15,8,9,12,19,4,13,14,21,22,23,null]
const hues={25:266,24:346,23:223,22:146,16:152,17:265,18:38,20:350,0:47,1:197,10:297,5:235,15:129,8:214,9:8,12:176,19:327,4:23,13:44,14:258,21:163}
function slots(value){
 if(Array.isArray(value)&&!value.includes(22)&&value.includes(null)){
  value=value.slice();value[value.indexOf(null)]=22
 }
 if(Array.isArray(value)&&!value.includes(23)&&value.includes(null)){value=value.slice();value[value.indexOf(null)]=23}
 if(Array.isArray(value)&&!value.includes(24)&&value.length===initial.length-2)value=[...value,24]
 if(Array.isArray(value)&&!value.includes(25)&&value.length===initial.length-1)value=[...value,25]
 if(!Array.isArray(value)||value.length!==initial.length||!initial.every(i=>value.includes(i))||value.filter(x=>x===null).length!==1)return initial
 return value
}
export function Launcher({opts,open,icons,played,all,daily,today,cup,defense,season}){
 const saved=slots(opts.slots)
 const list=saved.filter(i=>i===null||visibleGame(i))
 const [edit,E]=useState(false),[from,F]=useState(null),[over,O]=useState(null)
 const pending=useRef(),ignore=useRef(0),root=useRef()
 function cancel(){
  clearTimeout(pending.current?.timer);pending.current=null;O(null)
 }
 function drop(a,b){
  if(a!==b&&b!=null){
   const next=list.slice()
   ;[next[a],next[b]]=[next[b],next[a]]
   let index=0
   add('settings',{slots:saved.map(i=>i===null||visibleGame(i)?next[index++]:i)})
  }
  F(null)
 }
 useEffect(()=>{
  const el=root.current
  function block(e){if(pending.current?.active&&e.cancelable)e.preventDefault()}
  el.addEventListener('touchmove',block,{passive:false})
  return ()=>{el.removeEventListener('touchmove',block);clearTimeout(pending.current?.timer)}
 },[])
 function begin(e,j){
  if(!edit||!e.isPrimary||e.button!==0||list[j]==null)return
  const p=pending.current={j,x:e.clientX,y:e.clientY,el:e.currentTarget,id:e.pointerId}
  p.activate=()=>{
   p.active=true;E(true);F(j);O(j)
   if(p.el.hasPointerCapture?.(p.id)===false&&p.el.isConnected)try{p.el.setPointerCapture(p.id)}catch{}
  }
  p.timer=setTimeout(p.activate,420)
 }
 function move(e){
  const p=pending.current
  if(!p||e.pointerId!==p.id)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  if(!p.active&&Math.hypot(dx,dy)>7){
   if(edit||e.pointerType==='mouse'){clearTimeout(p.timer);p.activate()}
   else return cancel()
  }
  if(!p.active)return
  const target=document.elementsFromPoint(e.clientX,e.clientY).find(node=>node!==p.el&&node.hasAttribute('data-slot'))
  p.target=target?Number(target.dataset.slot):null
  O(p.target)
  p.el.style.transform='translate('+dx+'px,'+dy+'px) scale(1.08)'
 }
 function end(e,abort=false){
  const p=pending.current
  if(!p||p.id!==e.pointerId)return
  if(p.active){
   p.el.style.transform=''
   ignore.current=Date.now()+350
   if(!abort&&p.target!=null&&p.target!==p.j)drop(p.j,p.target)
   else if(abort)F(null)
  }
  cancel()
 }
 return <section className="launch"><div className="row spread"><h1>Games</h1>
 <button className={edit?'primary':''} onClick={()=>{E(!edit);F(null)}}>{edit?<Check/>:<Grip/>}{edit?'Done':'Customize'}</button></div>
 <small>{edit?from==null?'Choose a game to move, or drag it to a slot.':'Tap a slot to move or swap.':'Color returns when you play.'}</small>
 <div ref={root} className={'game-slots'+(edit?' editing':'')} onContextMenu={e=>e.preventDefault()} onPointerMove={move} onPointerCancel={e=>end(e,true)} onPointerUp={e=>end(e)}>
 {list.map((i,j)=>{
 const Icon=icons[i],r=daily[keyFor(i,today)]
 const resume=i===22&&season&&season.weeks.length<38||r&&!r.done||i===20&&cup||i===21&&defense
 const count=(i===13||i===14)&&all.filter(w=>readyAt(w,i)<=Date.now()).length
 const seen=r||played(i)
 return <button key={j} type="button" data-slot={j} aria-label={Icon?games[i]:'Empty slot '+(j+1)} disabled={!Icon&&!edit}
 className={'game-slot'+(from===j?' moving':'')+(over===j?' landing':'')} style={{'--h':hues[i]}}
 onPointerDown={e=>begin(e,j)} onClick={e=>{
  if(e.detail&&Date.now()<ignore.current)return
  if(!edit){if(Icon)open({game:i});return}
  if(from!=null)drop(from,j)
  else if(Icon)F(j)
 }}>
 {Icon&&<><span key={i} className={'appicon'+(!seen?' grey':'')}><Icon strokeWidth={2.1}/>
 {r?.done?<CheckCircle2 className="pin"/>:resume?<Clock3 className="pin"/>:!!count?<b className="pin">{count}</b>:null}</span>
 <span className="appname">{games[i]}</span></>}
 </button>
 })}</div>
 {edit&&<button onClick={()=>{add('settings',{slots:initial});F(null)}}>Reset layout</button>}</section>
}
