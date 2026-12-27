import {useState,useEffect} from 'react'
import {Check,Delete,Shuffle} from 'lucide-react'
import {shuffle} from './model'
import {mixedLetters,isLetter,clean} from './arcade'
export function Scramble({word,done,submit,extras=0}){
 const source=[...word.normalize('NFC')]
 const letters=source.filter(isLetter)
 const [bank,setBank]=useState(()=>{
  const decoys=shuffle([...'aeioutrlnscdgfbmpvz']).slice(0,extras)
  return mixedLetters([...letters,...decoys])
 })
 const [picks,setPicks]=useState([])
 const complete=picks.length===letters.length
 function select(idx){
  if(!done)setPicks(prev=>prev.length>=letters.length||prev.includes(idx)?prev:[...prev,idx])
 }
 function remove(j){if(!done)setPicks(prev=>prev.filter((_,k)=>k!==j))}
 function reshuffle(){
  setBank(mixedLetters(bank))
  setPicks([])
 }
 let slot=0
 const groups=word.normalize('NFC').split(/\s+/).map(part=>[...part].map(c=>isLetter(c)?{index:slot++}:{fixed:c}))
 const layout=groups.flatMap((part,k)=>k?[{fixed:' '},...part]:part)
 const value=layout.map(t=>t.fixed??bank[picks[t.index]]??'').join('')
 useEffect(()=>{
  function onKey(e){
   if(done||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
   if(e.key==='Backspace'){e.preventDefault();remove(picks.length-1);return}
   if(e.key==='Enter'&&complete){e.preventDefault();submit(value);return}
   if(!isLetter(e.key))return
   const idx=bank.findIndex((c,k)=>!picks.includes(k)&&clean(c)===clean(e.key))
   if(idx>=0){e.preventDefault();select(idx)}
  }
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
 })
 return <div className="scramble">
  <div className="puzzle">
   <div className="row spread"><small>{picks.length} / {letters.length} letters</small>
    <div className="row"><button disabled={done||!picks.length} onClick={()=>setPicks([])}>Clear</button>
    <button aria-label="Undo letter" disabled={done||!picks.length} onClick={()=>remove(picks.length-1)}><Delete/></button></div>
   </div>
   <div className="slots" aria-label="Your answer">
    {groups.map((part,k)=><div key={k} className="letter-group">
     {part.map(({index,fixed},j)=>fixed?<span key={j} className="fixed-letter">{fixed}</span>:
     picks[index]===undefined?<span key={j} className={'slot empty'+(index===picks.length?' next':'')}/>:
     <button key={j} className="slot" disabled={done} aria-label={'Remove '+bank[picks[index]]} onClick={()=>remove(index)}>{bank[picks[index]]}</button>)}
    </div>)}
   </div>
  </div>
  <div className="bank">{bank.map((letter,k)=>
   <button key={k} disabled={done||complete||picks.includes(k)} className={picks.includes(k)?'used':''} onClick={()=>select(k)}>{letter}</button>)}</div>
  <div className="row submit-puzzle"><button aria-label="Shuffle and clear" title="Shuffle and clear" onClick={reshuffle} disabled={done}><Shuffle/></button>
   <button disabled={!complete||done} className="primary" onClick={()=>submit(value)}><Check/>Check answer</button></div>
 </div>
}
