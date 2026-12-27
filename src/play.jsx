import {useState as state,useEffect,useRef} from 'react'
import {X,Volume2,Play,Star,Trophy,Heart,Timer,Check,Zap,Layers,Copy,LifeBuoy,Keyboard,Headphones,Shuffle,CloudRain} from 'lucide-react'
import {levels,measure,games,acc,norm,pick,shuffle,eligible} from './model'
import {add} from './store'
const desc=['Beat the clock in 60 seconds','Match 10 Italian and English pairs','Flip a card and rate your recall','Keep your three hearts alive','Clear up to 100 words. Misses return.','Type the Italian translation','Put the letters back in order','Hear Italian and pick the meaning','Answer before the word lands']
const icons=[Zap,Copy,Layers,LifeBuoy,Trophy,Keyboard,Shuffle,Headphones,CloudRain]
export function speak(text){
 if(!window.speechSynthesis)return alert('This browser does not support speech.')
 speechSynthesis.cancel()
 const u=new SpeechSynthesisUtterance(text);u.lang='it-IT';u.rate=.87
 const v=speechSynthesis.getVoices().find(v=>v.lang.startsWith('it'));if(v)u.voice=v
 u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))alert('Italian speech is unavailable. Try another voice or browser.')}
 speechSynthesis.speak(u)
}
export function Library({open,records}){
 return <><h1>Games</h1><div className="arcade">{[4,0,1,2,3,5,6,7,8].map(i=>{
 const Icon=icons[i],best=Math.max(0,...records.filter(r=>r.game===games[i]).map(r=>r.score))
 return <button key={i} className={'tile t'+i} onClick={()=>open({game:i})}><Icon className="art"/><section><h2>{games[i]}</h2><span>{desc[i]}</span><b>{best?'Best · '+best:'Play'}</b></section></button>})}</div></>
}
const required=i=>[4,10,1,4,1,1,1,4,4][i]
export function Setup({m,all,tags,close,start}){
 const [selected,set]=state(m.tags||[]),[fav,F]=state(false),[legend,L]=state(false),[weak,W]=state(!!m.weak),[rev,R]=state(false)
 const i=m.game,n=required(i)
 let pool=all.filter(w=>(!fav||w.fav)&&(!weak||w.attempts.length&&w.pct<60)&&(!selected.length||w.tags.some(t=>selected.includes(t))))
 if(i===1||n===4){
 const used=new Set(),translations=new Set()
 pool=pool.sort((a,b)=>a.level-b.level).filter(w=>{
 if(used.has(norm(w.it))||translations.has(norm(w.en)))return false
 used.add(norm(w.it));translations.add(norm(w.en));return true})
 }
 const valid=eligible(pool,n,legend)
 return <><h2>{games[i]}</h2><p>{desc[i]}</p><h3>Choose tags</h3><div className="chips"><button className={!selected.length?'on':''} onClick={()=>set([])}>All words</button>
 {Object.entries(tags).filter(([,v])=>!v.hidden).map(([id,t])=><button key={id} className={selected.includes(id)?'on':''} onClick={()=>set(selected.includes(id)?selected.filter(k=>k!==id):selected.concat(id))}>{t.name}</button>)}</div>
 {[[fav,F,'Favorites only'],[weak,W,'Weak words only · practiced, below 60%'],[legend,L,'Include Leggenda'],...([0,2,3,4,8].includes(i)?[[rev,R,'Show English first']]:[])].map(([v,f,t])=><label className="check" key={t}><input type="checkbox" checked={v} onChange={()=>f(!v)}/>{t}</label>)}
 {valid.length<n?<p className="bad">Not enough words. {games[i]} needs {n} unique words. You selected {pool.length}.</p>:<p>{valid.length} eligible words · {pool.length-valid.length} Leggenda skipped</p>}
 <button disabled={valid.length<n} className="primary wide" onClick={()=>start({i,pool:valid,rev})}><Play/>Start game</button></>
}
function round(i,pool,rev){
 const deck=pick(pool,i===4?100:i===1?10:i===0||i===3?pool.length:20)
 return {i,pool,rev,deck,answer:[],score:0,lives:3,begin:Date.now(),tiles:i===1?shuffle(deck.flatMap(w=>[0,1].map(side=>({w,side})))):[]}
}
function clean(v){return norm(v).replace(/[.!?]+$/,'')}
const mean=w=>w.en.split(',').map(clean)
export function Game({config,exit,records}){
 const [s,S]=state(()=>round(config.i,config.pool,config.rev)),[now,N]=state(Date.now),[leave,L]=state(false)
 const {i,pool,rev,deck,answer,begin,score,lives}=s,game=games[i],w=deck[0]
 const label=x=>rev?x.en:x.it,solution=x=>rev?x.it:x.en
 const best=Math.max(0,...records.filter(r=>r.game===game).map(r=>r.score))
 function finish(next){
 const end=Date.now();add('record',{game,score:next.score,seconds:Math.round((end-begin)/1000),count:next.answer.length})
 S({...next,end,best})
 }
 function grade(word,ok,extra={}){
 const a={word:word.id,game,ok},history=answer.filter(x=>x.word===word.id)
 const before=measure([...word.attempts,...history]).level,after=measure([...word.attempts,...history,a]).level
 add('attempt',a)
 const next={...s,score:score+Number(ok),answer:[...answer,{...a,before,after,w:word}],lives:lives-Number(!ok&&[3,8].includes(i)),...extra}
 if(i===1){if(!next.tiles.some(Boolean))finish(next);else S(next)}
 else S({...next,feedback:ok?'Correct':'Incorrect'})
 }
 function advance(){
 let rest=deck.slice(1)
 if(![0,3].includes(i)&&s.feedback==='Incorrect'&&i===4)rest.push(w)
 if(!rest.length&&[0,3].includes(i))rest=pick(pool,pool.length)
 if(!rest.length||!lives)return finish(s)
 S({...s,deck:rest,feedback:null})
 }
 useEffect(()=>{
 if(s.end)return
 const timer=setInterval(()=>N(Date.now()),250)
 return ()=>clearInterval(timer)
 },[s.end])
 useEffect(()=>{if(!s.end&&i===0&&now-begin>=60000)finish(s)},[now,s.end])
 useEffect(()=>{if(s.feedback&&!s.end){const t=setTimeout(advance,i===0?480:s.feedback==='Correct'?700:1600);return ()=>clearTimeout(t)}},[s.feedback,s.end])
 function retry(p,i2=i){N(Date.now());S(round(i2,p,i2===i&&rev))}
 if(s.end){
 const missed=[...new Set(answer.filter(a=>!a.ok).map(a=>a.w))]
 return <div className="game result"><Trophy size={52} color="var(--lime)"/><h1>{score>s.best?'New personal best!':'Round complete'}</h1><p>{game} · {Math.round((s.end-begin)/1000)} seconds</p>
 <div className="row spread">{[['Score',score],['Best',Math.max(score,s.best)],['Accuracy',acc(answer)]].map(([k,v])=><section key={k}>{k}<h2>{v}</h2></section>)}</div>
 <h3>Missed words</h3>{missed.map(x=><p key={x.id}>{x.it} · {x.en}</p>)}{!missed.length&&<p>None</p>}
 <h3>Level changes</h3>{answer.filter(a=>a.before!==a.after).map((a,k)=><p key={k}>{a.w.it} · {levels[a.before]} → {levels[a.after]}</p>)}{!answer.some(a=>a.before!==a.after)&&<p>No level changes</p>}
 <button className="primary wide" onClick={()=>retry(pool)}>Play again</button>{missed.length>0&&<button className="wide" onClick={()=>retry(missed,2)}>Practice missed words · Flashcards</button>}<button className="wide" onClick={exit}>Done</button></div>
 }
 return <div className="game"><div className="row spread"><button aria-label="Leave game" onClick={()=>L(true)}><X/></button><h3>{game}</h3><b>{i===0?Math.max(0,60-Math.floor((now-begin)/1000))+'s':i===3||i===8?'❤️'.repeat(lives):i===4?deck.length+' left':score+' right'}</b></div>
 {leave&&<div className="row"><button onClick={()=>L(false)}>Keep playing</button><button onClick={exit}>End game</button></div>}
 {i===1?<Match s={s} grade={grade}/>:<Question key={answer.length-(s.feedback?1:0)+'-'+s.begin} {...{w,i,s,label,solution,grade}}/>}
 <p>{answer.length} attempts · {acc(answer)} accuracy</p></div>
}
function Match({s,grade}){
 const [first,F]=state(null),[second,B]=state(null)
 function tap(idx){
 if(second!==null)return
 if(first===null||first===idx||s.tiles[first].side===s.tiles[idx].side)return F(first===idx?null:idx)
 const a=s.tiles[first],b=s.tiles[idx],ok=a.w===b.w
 B(idx)
 setTimeout(()=>{F(null);B(null);grade(a.side?b.w:a.w,ok,{tiles:s.tiles.map((t,j)=>ok&&(first===j||idx===j)?null:t)})},420)
 }
 return <div className="tiles">{s.tiles.map((t,j)=>t?<button key={j} className={(j===first||j===second)?second===null?'on':s.tiles[first].w===s.tiles[second].w?'good':'wrong':t.side?'english':''} onClick={()=>tap(j)}>{t.side?t.w.en:t.w.it}</button>:<span key={j}/>)}</div>
}
function Question({w,i,s,label,solution,grade}){
 const [show,H]=state(false),[typed,T]=state(''),[letters,A]=state([]),[chosen,C]=state(null)
 const [mix]=state(()=>shuffle([...w.it])),[options]=state(()=>{
 let a=[w];for(const x of shuffle(s.pool))if(!a.some(y=>norm(x.it)===norm(y.it)||mean(x).some(m=>mean(y).includes(m)))){a.push(x);if(a.length===4)break}
 return shuffle(a)})
 const done=!!s.feedback
 useEffect(()=>{if(i===7)speak(w.it)},[])
 useEffect(()=>{if(i===8&&!done){const t=setTimeout(()=>grade(w,false),7500);return ()=>clearTimeout(t)}},[done])
 return <><section className={'prompt '+(i===8?'fall':'')}><small>{i===7?'Listen and choose':i===5||i===6?'Translate into Italian':s.rev?'English to Italian':'Italian to English'}</small>
 {i===7?<button onClick={()=>speak(w.it)}><Volume2/>Replay</button>:<h1>{i===5||i===6?w.en:label(w)}</h1>}
 {i===2&&show&&<h2>{solution(w)}</h2>}</section>
 {i===2?!show?<button className="primary wide" onClick={()=>H(true)}>Reveal answer</button>:<div className="row">{[false,true].map(v=><button key={String(v)} disabled={done} onClick={()=>grade(w,v)}>{v?'I knew it':'Still learning'}</button>)}</div>:i===5||i===6?
 <form onSubmit={e=>{e.preventDefault();if(!done&&typed)grade(w,clean(typed)===clean(w.it))}}>
 {i===6?<><h2>{typed.replaceAll(' ','␣')||'…'}</h2><div className="chips">{mix.map((x,j)=><button type="button" key={j} disabled={done||letters.includes(j)} onClick={()=>{A([...letters,j]);T(typed+x)}}>{x===' '?'␣':x}</button>)}<button type="button" onClick={()=>{A([]);T('')}}>Clear</button></div></>:<input autoFocus autoComplete="off" spellCheck="false" placeholder="Type in Italian" value={typed} onChange={e=>T(e.target.value)}/>}
 <button className="primary wide" disabled={done||!typed}>Check answer</button></form>:
 <div className="choices">{options.map(x=><button key={x.id} disabled={done} className={done&&x===w?'good':chosen===x?'wrong':''} onClick={()=>{C(x);grade(w,x===w)}}>{solution(x)}</button>)}</div>}
 {done&&<h3 className={s.feedback==='Correct'?'lime':'bad'}>{s.feedback} · {w.it} / {w.en}</h3>}</>
}
