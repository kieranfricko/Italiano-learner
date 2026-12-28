import {useState,useRef,useLayoutEffect,useMemo} from 'react'
import {Heart,Coins,Castle,Play,Pause,Menu,X,Flame,Snowflake,Zap,ChevronsRight,Swords,Save,ArrowLeft} from 'lucide-react'
import {games,uid,eligible,pick,regularDelta,signed,date} from './model'
import {distinctWords,choices,topFive} from './arcade'
import {add} from './store'
import {towers,foes,bosses,unit,cost,available,stats,newRun,begin,tick,spell,reward} from './borgo'
import {renderer,icon,portrait} from './paesaggio'
const game=games[21],clone=s=>JSON.parse(JSON.stringify(s))
const poolFor=(all,sel)=>eligible(distinctWords(all.filter(w=>!sel.length||w.tags.some(k=>sel.includes(k)))),5,false)
function questions(all,s){
 const pool=poolFor(all,s.tags)
 if(pool.length<5)return []
 const fresh=pool.filter(w=>!s.history.includes(w.id)),five=pick(fresh,5)
 if(five.length<5)five.push(...pick(pool.filter(w=>!five.includes(w)),5-five.length))
 s.history=[...s.history,...five.map(w=>w.id)].slice(-20)
 return five.map(w=>({word:w.id,it:w.it,en:w.en,options:choices(0,w,pool).map(v=>v.en)}))
}
export function BorgoSetup({all,tags,defense,start,records}){
 const [sel,S]=useState(defense?.tags||[])
 const valid=poolFor(all,sel).length>=5
 const rows=topFive(records,21)
 function play(){
  const td=defense||newRun(uid(),sel)
  if(!defense)add('start',{game,td})
  start({i:21,td})
 }
 return <><h2><Castle/>La difesa del borgo</h2>
 <button className="primary wide" onClick={play} disabled={!defense&&!valid}><Play/>{defense?'Riprendi · Ondata '+defense.wave:'Gioca · Toscana'}</button>
 <p>Defend the village for as many waves as you can. Turn your phone sideways. Pick a tower, then tap the grass. Tap a tower to upgrade it. Giulia, your hero in blue, can move for free.</p>
 <p>After each wave, answer five questions. Each correct answer earns €10 and +4 XP. A miss costs 2 XP. A perfect set adds €25. Keep your streak across waves for up to €150 extra.</p>
 {!defense&&<><h3>Tag</h3><div className="chips"><button onClick={()=>S([])} className={!sel.length?'on':''}>Tutti</button>
 {Object.entries(tags).filter(([,v])=>!v.hidden).map(([k,v])=><button key={k} className={sel.includes(k)?'on':''} onClick={()=>S(sel.includes(k)?sel.filter(t=>t!==k):[...sel,k])}>{v.name}</button>)}</div></>}
 {!valid&&<p className="bad">You need five distinct words and translations.</p>}
 <h3>Top 5 · Ondate superate</h3>
 {rows.length?rows.map((r,j)=><p key={r.roundId} className="row spread">#{j+1} · {date(r.at)}<b>{r.score}</b></p>):<small>Nessun record</small>}
 </>
}
function Upgrades({s,t,commit,close,move}){
 const hero=t.i<0,def=towers[t.i],v=stats(t),sell=Math.floor(t.spent*.7)
 function up(b){
  if(t.lv>=3||s.money<cost(t))return
  s.money-=cost(t);t.spent+=cost(t);t.lv++;t.branch=b;commit()
 }
 return <><h2>{hero?'Giulia':def[0]} · Liv. {t.lv}</h2>
 <p>{hero?'Spadaccina · Sale di livello ogni 3 ondate':t.branch?def[5+t.branch]+' · '+def[7+t.branch]:def[5]}</p>
 <p>Danno {v.power} · Ogni {v.delay.toFixed(2)} s · Portata {v.range.toFixed(1)}<br/>Nemici sconfitti {t.kills} · Danni totali {Math.round(t.hits)}</p>
 {hero?<button onClick={move}>Sposta Giulia</button>:<>
 {t.lv===1&&<button className="td-go" disabled={s.money<cost(t)} onClick={()=>up(0)}>Migliora · €{cost(t)}</button>}
 {t.lv===2&&<div className="td-options">{[1,2].map(b=><button key={b} disabled={s.money<cost(t)} onClick={()=>up(b)}>{def[5+b]} · €{cost(t)}<small>{def[7+b]}</small></button>)}</div>}
 <button className="td-sell" onClick={()=>{s.money+=sell;s.towers.splice(s.towers.indexOf(t),1);close();commit()}}>Vendi · €{sell}</button></>}
 </>
}
export function Borgo({config,all,records,exit}){
 const [s]=useState(()=>clone(config.td)),canvas=useRef(),latest=useRef(all),hover=useRef(null)
 latest.current=all
 const [,render]=useState(0),update=()=>render(n=>n+1)
 const [ui]=useState(()=>({mode:null,selected:null,menu:false,pause:s.phase==='fight',speed:1,help:false}))
 const pictures=useMemo(()=>towers.map((_,i)=>icon(i)),[])
 const faces=useMemo(()=>foes.map((_,i)=>portrait(i)),[])
 const best=topFive(records,21)[0]?.score||0
 function commit(){if(s.phase!=='over')add('start',{game,td:clone(s)});update()}
 function close(){ui.selected=null;ui.menu=false;ui.help=false;ui.mode=null;hover.current=null;update()}
 function leave(){commit();exit()}
 function finish(){
  if(s.saved)return
  s.phase='over';s.saved=true;close()
  add('record',{game,roundId:s.id,ms:Math.round(s.elapsed*1000),seconds:Math.round(s.elapsed),score:s.wave-1,count:s.count,xp:s.xp,combo:s.peak,kills:s.kills,earned:s.earned,correct:s.correct})
  update()
 }
 function paused(){return ui.pause||ui.menu||ui.selected||ui.mode!==null}
 useLayoutEffect(()=>{
  const draw=renderer(canvas.current)
  let id,last=performance.now(),refresh=0,painted=0
  function frame(now){
   id=requestAnimationFrame(frame)
   let dt=Math.min(.12,(now-last)/1000)*ui.speed;last=now
   const active=s.phase==='fight'&&!paused()
   if(active){
    while(dt>0&&s.phase==='fight'){const d=Math.min(dt,1/45);tick(s,d);dt-=d}
    if(s.phase==='quiz'){s.deck=questions(latest.current,s);commit()}
    if(s.phase==='over')finish()
    if(now-refresh>120){refresh=now;update()}
   }
   if(active||now-painted>65){draw(s,ui.mode,ui.selected,hover.current,now/1000);painted=now}
  }
  function hide(){if(document.hidden&&s.phase==='fight'){ui.pause=true;commit()}}
  document.addEventListener('visibilitychange',hide)
  id=requestAnimationFrame(frame)
  return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',hide)}
 },[])
 function cell(e){
  const r=e.currentTarget.getBoundingClientRect()
  return {x:Math.floor((e.clientX-r.left)*18/r.width),y:Math.floor((e.clientY-r.top)*10/r.height)}
 }
 function place(e){
  const {x,y}=cell(e),i=ui.mode
  if(i===null){
   const hit=[s.hero,...s.towers].find(t=>t.x===x&&t.y===y)
   if(hit){ui.selected=hit;update()}
   return
  }
  if(!available(s,x,y))return
  if(i===-1)Object.assign(s.hero,{x,y})
  else if(s.money>=towers[i][1]){s.money-=towers[i][1];s.towers.push(unit(i,x,y))}
  close();commit()
 }
 function select(i){close();ui.mode=i;update()}
 function answer(v){
  if(s.feedback||!q)return
  const ok=q.en===v,w=latest.current.find(x=>x.id===q.word)
  const delta=w?regularDelta(w,ok?4:-2):0
  s.feedback={...reward(s,ok),ok,v,delta};s.xp+=delta
  add('attempt',{game,td:clone(s),word:q.word,roundId:s.id,combo:s.combo,ok,regular:true,weightXP:4,delta,direction:'it-en'})
  update()
 }
 function next(){
  if(!s.feedback)return
  s.feedback=null;s.q++
  if(s.q===5){s.phase='plan';s.wave++;s.deck=[];ui.pause=false}
  commit()
 }
 const fighting=s.phase==='fight',plan=s.phase==='plan',over=s.phase==='over',quiz=s.phase==='quiz',q=s.deck?.[s.q],f=s.feedback
 const goal=10*(1+Math.floor(s.combo/10))
 const boss=s.wave%10===0?bosses[(s.wave/10-1)%5]:null
 const enemyName=foes[Math.min(5,Math.floor((s.wave-1)/3))][0]
 const hint=ui.mode!=null?ui.mode===-1?'Sposta Giulia sull’erba':towers[ui.mode][0]+' · '+towers[ui.mode][5]+' · Tocca l’erba':boss||(!s.towers.length?'Scegli una torre e tocca l’erba':fighting?foes[s.foes[0]?.i??0][0]+' · Nemici rimasti '+(s.toSend-s.sent+s.foes.length):s.wave>1?'Ondata '+s.wave+' · '+enemyName+' · Serie '+s.combo:'Tocca una torre per migliorarla')
 return <div className="td" lang="it">
 <div className="td-top">
 <button aria-label="Menu" onClick={()=>{ui.menu=true;update()}}><Menu/></button>
 <b><Castle/> Ondata {s.wave}</b><b><Heart/>{s.lives}</b><b><Coins/>€{s.money}</b><b><Flame/>{s.combo}</b>
 <button aria-label="Velocità" onClick={()=>{ui.speed=ui.speed%3+1;update()}}><ChevronsRight/>{ui.speed}×</button>
 <button aria-label="Pausa" disabled={!fighting} onClick={()=>{ui.pause=!ui.pause;commit()}}>{ui.pause?<Play/>:<Pause/>}</button>
 </div>
 <div className="td-field">
 <canvas ref={canvas} width="1800" height="1000" aria-label="Toscana" onPointerMove={e=>hover.current=cell(e)} onPointerLeave={()=>hover.current=null} onClick={place}/>
 <div className="td-hint">{ui.mode!==null?<button onClick={close}><X/>{hint}</button>:ui.pause?'In pausa · Premi ▶ per riprendere':hint}</div>
 </div>
 <div className="td-tools">
 <button onClick={()=>select(-1)}><Swords/>Giulia · {s.hero.lv}</button>
 {[[Snowflake,'Gelo'],[Zap,'Furia'],[Flame,'Meteore']].map(([Icon,text],i)=><button key={i} disabled={!fighting||!!paused()||s.used.includes(i)||!s.foes.length} onClick={()=>{spell(s,i);commit()}}><Icon/>{i===0&&s.frost>0?Math.ceil(s.frost)+' s':i===1&&s.rush>0?Math.ceil(s.rush)+' s':text}</button>)}
 </div>
 <aside className="td-shop">
 {towers.map(([name,price],i)=><button key={i} className={ui.mode===i?'td-lit':''} disabled={s.money<price} onClick={()=>ui.mode===i?close():select(i)}><img src={pictures[i]} alt=""/><span>{name}<strong>€{price}</strong></span></button>)}
 <button className="td-go" disabled={!plan&&!fighting} onClick={()=>{close();if(plan){begin(s);ui.pause=false}else ui.pause=!ui.pause;commit()}}>{plan||ui.pause?<Play/>:<Pause/>}{plan?'Inizia':ui.pause?'Riprendi':'Pausa'}</button>
 </aside>
 {(ui.menu||ui.selected||quiz||over)&&<div className="td-overlay"><section className="td-panel">
 {ui.menu||ui.selected?<button className="td-close" aria-label="Chiudi" onClick={close}><X/></button>:null}
 {ui.menu?<><h2>La difesa del borgo</h2>
 <p>Toscana · Ondata {s.wave} · Record {best} · {s.kills} nemici sconfitti</p>
 <button className="td-go" onClick={close}>Continua</button>
 <button onClick={leave}><Save/>Salva ed esci</button>
 <button onClick={()=>{ui.help=!ui.help;update()}}>Guida · Help</button>
 {ui.help&&<p>Buy a tower and tap a lit square. Tap a built tower to upgrade or sell. Giulia moves for free and gets stronger every three waves. You lose one life per enemy and five per boss. Each power works once per wave. Gelo freezes for 3s, Furia doubles attack speed for 5s, and Meteore hits all enemies. Earn €10 per correct answer and €25 for a perfect set. Streak bonuses are €35 at 10, €75 at 20 and €150 at 30, then repeat.</p>}
 <h3>Bestiario · Toscana</h3>
 <div className="td-best">{foes.map(([name],i)=><div key={i}><img src={faces[i]} alt=""/><b>{name}</b><small>{['Folletto','Agile','Possente','Strega','Velocissimo','Resistente'][i]} · Ondata {1+i*3}</small></div>)}</div>
 <button className="td-sell" onClick={()=>{if(confirm('Terminare la partita? I progressi delle parole restano salvati.'))finish()}}>Abbandona</button></>:ui.selected?<Upgrades t={ui.selected} {...{s,commit,close}} move={()=>select(-1)}/>:over?<><h2>{s.lives?'Partita conclusa':'Il borgo è caduto!'}</h2>
 <h3>{s.wave-1} ondate superate · {s.kills} nemici sconfitti</h3><p>{s.correct}/{s.count} risposte corrette · {signed(s.xp)} XP · Serie migliore {s.peak} · €{s.earned} guadagnati</p>
 <button className="td-go" onClick={exit}><ArrowLeft/>Giochi</button></>:<>
 <button className="td-close" aria-label="Salva ed esci" onClick={leave}><Save/></button>
 <small>ONDATA {s.wave} SUPERATA {boss?' · +€100':''} · {s.q+1}/5 · SERIE {s.combo} · €{s.money}</small>
 {q?<><div className={'td-chain'+(f?.extra?' td-burst':'')}><Flame/>{f?.extra?'Serie di '+s.combo+'! +€'+f.extra:'Prossimo bonus · '+goal+' di fila · +€'+(goal%30===0?150:goal%30===20?75:35)}<progress max="10" value={f?.extra?10:s.combo%10}/></div><h2>{q.it}</h2>
 <div className="td-options">{q.options.map(v=><button key={v} className={f?(v===q.en?'td-good':v===f.v?'td-bad':''):''} disabled={!!f} onClick={()=>answer(v)}>{v}</button>)}</div>
 {f?<><p>{f.ok?'Giusto!':'Sbagliato · '+q.en} · {signed(f.delta)} XP{f.ok?' · +€'+f.n:''}{f.perfect?' · 5/5! Bonus inclusi':''}</p>
 <button className="td-go" onClick={next}>{s.q===4?'Continua · +€'+s.prize:'Avanti'}</button></>:<p>{s.q===0?s.kills-s.killsBefore+' nemici sconfitti · '+(s.livesBefore-s.lives)+' vite perse · ':''}Scegli la traduzione · 5/5 +€25</p>}</>:<>
 <p>Servono cinque parole diverse. Aggiungi parole o usa tutti i tag.</p>
 <button onClick={()=>{s.tags=[];s.deck=questions(all,s);commit()}}>Tutti i tag</button></>}
 </>}
 </section></div>}
 </div>
}
