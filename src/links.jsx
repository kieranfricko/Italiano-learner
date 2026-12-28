import {useState,useMemo,useEffect} from 'react'
import {Play,ArrowLeft,Shuffle,Waypoints} from 'lucide-react'
import {day,games,uid,regularDelta,shuffle} from './model'
import {grouping,checkGroup} from './competition'
import {add} from './store'
export function LinksSetup({all,tags,today,daily,start}){
 const dailyKey='18-'+today,r=daily[dailyKey]
 const board=useMemo(()=>r||grouping(all,tags,dailyKey),[all,today,r,tags])
 function play(){
  if(day()!==today)return
  if(r)return start(r)
  const d={...board,game:games[18],dailyKey,i:18,begin:Date.now(),roundId:uid(),moves:[]}
  add('start',d);start(d)
 }
 return <><h2><Waypoints/>Connections</h2><button className="primary wide" disabled={!board} onClick={play}><Play/>{r?.done?'View results':r?'Resume game':'Play game'}</button>
 <p>Link four Italian words with a shared tag. Find all four lines before your fourth mistake. Each solved word earns up to 4 XP toward 90%. No penalty.</p>
 {!board&&<p className="bad">No puzzle available. Give four different tags at least four unique single words each. Each word must belong to just one of those four tags.</p>}
 <small>One puzzle per day · Resets at local midnight</small></>
}
export function Links({r,exit,all,today}){
 const [sel,S]=useState([]),[order,O]=useState(r.order),[notice,N]=useState('')
 const solved=r.moves.filter(m=>m.index>=0).map(m=>m.index)
 const lives=4-r.moves.length+solved.length
 const words=r.groups.flatMap(g=>g.words)
 const remaining=order.map(id=>words.find(w=>w.id===id)).filter(w=>!solved.some(k=>r.groups[k].words.includes(w)))
 useEffect(()=>{S([])},[r.moves.length])
 function submit(){
  if(r.done||sel.length!==4||day()!==today)return
  if(r.moves.some(m=>m.ids.every(x=>sel.includes(x))))return N('Already tried · Choose a different set')
  const {index,near}=checkGroup(r.groups,sel)
  const reward=index<0?[]:sel.map(id=>{const w=all.find(w=>w.id===id);return {id,xp:w?regularDelta(w,4):0}})
  const moves=[...r.moves,{ids:sel,index,near,reward}]
  const win=solved.length===3&&index>=0,done=win||(index<0&&lives===1)
  const xp=moves.flatMap(m=>m.reward).reduce((n,a)=>n+a.xp,0)
  const ms=Date.now()-r.begin
  add(done?'record':'start',{...r,moves,done,win,xp,ms,seconds:Math.round(ms/1000),count:moves.length,score:solved.length+Number(index>=0)})
  S([]);N(index>=0?'Line complete!':near?'One away!':'Try another link')
 }
 if(day()!==r.dailyKey.slice(3))return <button onClick={exit}>New day · Back to Games</button>
 const last=r.moves.at(-1)
 return <div className="game links">
 <div className="game-top row spread"><button onClick={exit}><ArrowLeft/>Games</button><strong>Connections</strong><b>+{r.xp||0} XP</b></div>
 <div className="rail"><strong>{r.done?r.win?'Tutte e quattro!':'Round over':solved.length+' / 4 lines'}</strong>
 <span>{lives} mistakes left</span></div>
 {[...solved,...(r.done?[0,1,2,3].filter(i=>!solved.includes(i)):[])].map(i=><div key={i} className={'train line'+i}><b>{solved.includes(i)?'✓':'×'} {r.groups[i].name}</b><div>{r.groups[i].words.map(w=>w.it).join(' · ')}</div></div>)}
 {r.done?<p>Played today · New puzzle at midnight</p>:<>
 <div className="routes">{remaining.map(w=><button key={w.id} aria-pressed={sel.includes(w.id)} disabled={sel.length===4&&!sel.includes(w.id)} onClick={()=>{N('');S(sel.includes(w.id)?sel.filter(x=>x!==w.id):[...sel,w.id])}}>{w.it}</button>)}</div>
 <p role="status">{notice||(sel.length?sel.length+' of 4 selected':last?.near?'One away!':'Find four words that share a tag')}</p>
 <div className="row"><button aria-label="Shuffle words" onClick={()=>O(shuffle(order))}><Shuffle/></button><button onClick={()=>{S([]);N('')}}>Clear</button><button style={{flex:1}} disabled={sel.length!==4} className="primary" onClick={submit}>Link four</button></div></>}
 </div>
}
