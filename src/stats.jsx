import {useState,useMemo} from 'react'
import {BookOpen,Target,Flame,Gamepad2,ChartNoAxesColumn,ArrowUpRight,ChevronDown,Brain,Check,LockKeyhole,Trophy,Medal,Languages,Tags} from 'lucide-react'
import {Records} from './extras'
import {TrophyRoom} from './trials'
import {games,visibleGame,levels,colors,acc,signed,day} from './model'
import {rules,topFive,display} from './arcade'
import {Board,icons} from './play'
import {badgeSeries,metrics,net,right,streaks} from './insights'
import {linked,status} from './store'

const fmt=n=>n.toLocaleString('en-US')
function Segments({labels,active,onChange,label}){
 return <div className="segments switcher" role="group" aria-label={label}>{labels.map((t,k)=>
  <button key={t} aria-pressed={active===k} className={active===k?'on':''} onClick={()=>onChange(k)}>{t}</button>)}</div>
}
function Meter({label,n,total}){
 const value=total?Math.round(n*100/total):0
 return <div className="meter">
  <div className="row spread"><span>{label}</span><b>{total?value+'%':'—'}</b></div>
  <progress max="100" value={value}/><small>{fmt(n)} of {fmt(total)} correct</small>
 </div>
}
function Overview({all,attempts,records,m,range}){
 const {a,r,checks}=m
 const mastery=all.length?Math.round(10*all.reduce((n,w)=>n+w.pct,0)/all.length)/10:0
 const streak=streaks(attempts)
 const seconds=r.reduce((sum,x)=>sum+x.seconds,0)
 const time=seconds<60?seconds+'s':(seconds>=3600?Math.floor(seconds/3600)+'h ':'')+Math.floor(seconds%3600/60)+'m'
 const spell=r.filter(v=>['Spell it','Ossessione','Incubo'].includes(v.game)&&v.scoring===2)
 return <>
  <section className="overview-hero">
   <div className="dial" style={{'--pct':mastery+'%'}}><strong>{mastery}%</strong></div>
   <div><small>Current vocabulary mastery</small><h2>{fmt(all.filter(w=>w.level===7).length)} Leggenda</h2>
    <span>{fmt(all.filter(w=>w.attempts.length).length)} of {fmt(all.length)} words practiced</span>
   </div>
  </section>
  <div className="kpis">{[['Accuracy',acc(a)],['Net XP',signed(net(a))],['Rounds',fmt(r.length)],['Answers',fmt(a.length)],['Round time',time],['Words used',fmt(m.rows.length)]].map(([k,v])=><div key={k}><strong>{v}</strong><small>{k}</small></div>)}</div>
  <Records {...{attempts,records}}/>
  <div className="stats-grid">
   <section className="card"><h2><Languages/>Translation accuracy</h2>
   {['it-en','en-it'].map((key,j)=>{
    const group=a.filter(v=>v.direction===key)
    return <Meter key={key} label={j?'English → Italian':'Italian → English'} n={right(group)} total={group.length}/>
   })}
   <Meter label="Written Italian" n={spell.reduce((n,x)=>n+(x.correct??x.score),0)} total={spell.reduce((n,x)=>n+x.count,0)}/>
   <small>Directions start with this update. Pair games have no fixed direction. Written accuracy uses completed Spell It, Ossessione and Incubo rounds, including unscored misses.</small>
   </section>
   <section className="card"><h2><Brain/>Retention</h2>
    <div className="retained">{acc(checks)} <small>after a day or more</small></div>
    {[[1,7,'1–6 days'],[7,30,'7–29 days'],[30,Infinity,'30+ days']].map(([low,high,label])=>{
     const group=checks.filter(x=>x.gap>=low&&x.gap<high)
     return <Meter key={low} label={label} n={right(group)} total={group.length}/>
    })}
    <small>How often you got a word right again after a correct answer and at least 24 hours without practicing it.</small>
   </section>
  </div>
  <section className="card"><h2><Flame/>Study streak</h2><div className="row spread"><b>{streak.current} days now</b><span>{streak.longest} days best</span></div></section>
  <Trend a={a} range={range}/>
 </>
}
function Trend({a,range}){
 const [focus,F]=useState(null)
 const end=new Date();end.setHours(0,0,0,0);end.setDate(end.getDate()+1)
 const span=range||Math.max(7,Math.ceil((end-(a.at(-1)?.at||Date.now()))/864e5))
 const count=Math.min(12,span)
 const bins=Array.from({length:count},(_,idx)=>{
  const from=new Date(end),to=new Date(end)
  from.setDate(end.getDate()-span+Math.floor(idx*span/count))
  to.setDate(end.getDate()-span+Math.floor((idx+1)*span/count))
  const items=a.filter(x=>x.at>=+from&&x.at<+to)
  const md=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'})
  to.setDate(to.getDate()-1)
  return {label:md(from)+(day(from)!==day(to)?' – '+md(to):''),items}
 })
 const current=bins[focus??count-1]
 return <section className="card"><h2><ChartNoAxesColumn/>Accuracy trend</h2>
  <div className="trend">{bins.map(({label,items},k)=><button aria-label={label+' '+acc(items)} key={k} onClick={()=>F(k)} aria-pressed={current.items===items}><span style={{height:items.length?Math.max(4,parseInt(acc(items)))+'%':'2px'}}/></button>)}</div>
  <div className="row spread"><small>{current.label}</small><b>{acc(current.items)} · {current.items.length} answers</b></div>
 </section>
}

function Heatmap({rows,type,open}){
 const game=type==='game'
 const [sort,S]=useState(0),[more,M]=useState(false)
 const labels=game?['Rounds','Net XP','Right']:['Right','Tries','Accuracy']
 const data=rows.map(row=>({...row,values:game?[row.plays,row.xp,row.correct]:[row.correct,row.answers.length,parseInt(acc(row.answers))||0]}))
 data.sort((x,y)=>y.values[sort]-x.values[sort]||y.correct-x.correct||x.name.localeCompare(y.name))
 const max=labels.map((_,j)=>Math.max(1,...data.map(d=>Math.abs(d.values[j]))))
 return <section className="card heat-card"><h2>{game?<Gamepad2/>:<Tags/>}{game?'Game activity':'Tag performance'}</h2>
  <small>Tap a column to rank it. Brighter cells mean higher values.</small>
  <div className="heat">
   <div className="heat-row heat-titles"><b>{game?'Game':'Tag'}</b>{labels.map((l,j)=><button aria-pressed={sort===j} key={l} onClick={()=>S(j)}>{l}{sort===j?' ↓':''}</button>)}</div>
   {data.slice(0,more?undefined:12).map(row=><div className="heat-row" key={row.name}>
    <button className="heat-link" onClick={()=>open(game?{game:row.i}:{game:0,tags:[row.id]})}>{row.name}<ArrowUpRight size={13}/></button>
    {row.values.map((v,j)=>{
     const intensity=Math.abs(v)/max[j]
     const rgb=v<0?'255,100,122':['53,225,170','90,166,255','186,245,72'][j]
     return <span key={j} style={{backgroundColor:'rgba('+rgb+','+(.055+.86*intensity)+')',color:intensity>.58?'#071221':'#eef6ff'}}>
      {!game&&j===2?acc(row.answers):fmt(v)}</span>
    })}
   </div>)}
  </div>
  {!data.length&&<p>Add tags to your vocabulary to compare results.</p>}
  {data.length>12&&<button className="wide" onClick={()=>M(!more)}>{more?'Show fewer':'Show all '+data.length+' tags'}</button>}
  <small>{game?'Rounds count completed games. Net XP includes every scored attempt, even in unfinished games.':'Each correct answer counts for every current tag on its word. Tap a tag to set up Blitz.'}</small>
 </section>
}
function Vocabulary({all,m,open}){
 const [game,G]=useState(''),[sort,S]=useState('Weakest')
 const rows=m.rows.map(x=>({...x,answers:x.answers.filter(a=>!game||a.game===game)})).filter(x=>x.answers.length)
 rows.sort((x,y)=>sort==='Weakest'?parseInt(acc(x.answers))-parseInt(acc(y.answers)):sort==='Most played'?y.answers.length-x.answers.length:x.w.it.localeCompare(y.w.it,'it'))
 return <>
  <section className="card"><h2>10 most frequently missed</h2>
   {!m.missed.length&&<p>No misses recorded for this period.</p>}
   {m.missed.map(({w,misses},j)=><button className="miss-row" key={w.id} onClick={()=>open({detail:true,id:w.id})}><small>{j+1}</small><span>{w.it}<small>{w.en}</small></span><b>{misses}×</b></button>)}
   <button className="primary wide" onClick={()=>open({game:4,weak:true})}><Target/>Practice weak words</button>
  </section>
  <div className="stats-grid"><Heatmap rows={m.byTag} type="tag" open={open}/>
   <section className="card"><h2>Current levels</h2>
    {levels.map((l,j)=>{const count=all.filter(w=>w.level===j).length
     return <div className="level-row" key={l}><div className="row spread"><b style={{color:colors[j]}}>{l}</b><span>{count}</span></div><div><i style={{background:colors[j],width:(100*count/(all.length||1))+'%'}}/></div></div>})}
   </section>
  </div>
  <section className="card"><h2>Word performance</h2>
   <div className="row"><select aria-label="Filter game" value={game} onChange={e=>G(e.target.value)}><option value="">All games</option>{games.filter((_,i)=>visibleGame(i)).map(g=><option key={g}>{g}</option>)}</select>
    <select aria-label="Sort stats" onChange={e=>S(e.target.value)}><option>Weakest</option><option>Most played</option><option>Italian</option></select></div>
   <div className="stat"><b>Word</b><b>Right</b><b>Wrong</b><b>Accuracy</b></div>
   {rows.map(({w,answers})=><button className="stat" key={w.id} onClick={()=>open({detail:true,id:w.id})}>{w.it}<b className="lime">{right(answers)}</b><span>{answers.length-right(answers)}</span><span>{acc(answers)}</span></button>)}
   {!rows.length&&<p>No scored attempts in this period.</p>}
  </section>
 </>
}
function Games({m,open}){
 return <div className="stats-grid">
  <Heatmap rows={m.byGame} type="game" open={open}/>
  <section className="card"><h2><Trophy/>Game records</h2><small>Open a game to see your results for this period.</small>
   {m.byGame.map(({i,name,answers,rounds})=>{
    const Icon=icons[i],best=topFive(rounds,i)[0]
    return <details className="game-detail" key={name}><summary><Icon size={18}/>{name}<b>{best?display(i,best):'—'}</b><ChevronDown size={16}/></summary>
     <small>{acc(answers)} accuracy · {rounds.length} rounds · {signed(net(answers))} XP</small>
     {rules[i].board&&<Board i={i} records={rounds}/>}
     <button className="wide" onClick={()=>open({game:i})}>Play {name}</button>
    </details>
   })}
  </section>
 </div>
}
const badgeIcons={...icons,book:BookOpen,target:Target,play:Gamepad2,flame:Flame}
function Badges({series}){
 const [filter,F]=useState(0)
 const all=series.flatMap(g=>g.items),n=all.filter(t=>t.earned).length
 return <>
  <section className="badge-total"><Medal size={44}/><div><small>Badges earned</small><h2>{n} / {all.length}</h2><progress max={all.length} value={n}/></div></section>
  <p className="sync-copy">{linked()?'Account progress · '+status:'Saved on this device. Set up sync to share badges with your iPhone.'}</p>
  <Segments labels={['All','Earned','Locked']} active={filter} onChange={F} label="Badge status"/>
  {filter===1&&!n&&<p>Complete a game to earn your first Regular badge.</p>}
  {filter===2&&n===all.length&&<p>All badges unlocked!</p>}
  <div className="medal-list">{series.map(group=>{
   const {name,goal,icon,value,unit,low,items}=group,Icon=badgeIcons[icon]
   const show=items.filter(t=>!filter||t.earned===(filter===1))
   const next=items.find(t=>!t.earned)
   if(!show.length)return null
   return <section className="card medal-set" key={name}>
    <div className="row spread"><h3>{name}</h3><small>{typeof icon==='number'?games[icon]:'Learning'} · {items.filter(v=>v.earned).length}/5</small></div>
    <small>{goal}</small>
    <div className="medals">{show.map(({tier,target,earned})=><div className={tier+(earned?' won':'')} key={tier} aria-label={name+' '+tier+' '+(earned?'earned':'locked')}>
     <div className="seal"><Icon/>{earned?<Check/>:<LockKeyhole/>}</div><small>{tier}</small><b>{target}{unit===' moves'?'':unit}</b>
    </div>)}</div>
    <small>{low?'Best':'Progress'} · {value===null?'—':fmt(value)+unit}{next?' / '+fmt(next.target)+unit:' · All earned'}</small>
    <progress value={!next?1:!value?0:low?next.target/value:value/next.target} max="1"/>
   </section>
  })}</div>
 </>
}
export function Stats(props){
 const [tab,T]=useState(props.initialStatsTab||0),[range,R]=useState(1)
 const days=[7,30,90,0][range]
 const m=useMemo(()=>metrics(props,days),[props.all,range])
 const series=useMemo(()=>badgeSeries(props),[props.attempts,props.records])
 return <div className="insights">
  <h1>Your stats</h1>
  <Segments labels={['Overview','Vocabulary','Games','Badges','Trophy Room']} label="Stats sections" active={tab} onChange={T}/>
  {tab<3&&<Segments labels={['7 days','30 days','90 days','All time']} label="Stats period" active={range} onChange={R}/>}
  <div className="insight-body" key={tab+'-'+range}>
   {tab===0?<Overview {...props} m={m} range={days}/>:tab===1?<Vocabulary {...props} m={m}/>:tab===2?<Games m={m} open={props.open}/>:tab===3?<Badges series={series}/>:<TrophyRoom {...props}/>}
  </div>
 </div>
}
