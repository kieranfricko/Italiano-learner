import {useState as state} from 'react'
import {Search,Plus,Star,Pencil,Trash2,RotateCcw,ArrowDownWideNarrow} from 'lucide-react'
import {norm,levels,colors,acc,date,uid,palette} from './model'
import {add} from './store'
import {games,visibleGame,signed,masteryStarts,readyAt,PROVA,DEFENSE} from './model'
const active=tags=>Object.entries(tags).filter(([,t])=>!t.hidden)
const toggle=(a,id)=>a.includes(id)?a.filter(k=>k!==id):[...a,id]
export function Chips({tags,ids,remove}){
 return <div className="chips">{ids.map(id=>tags[id]&&<button key={id} disabled={!remove} style={{color:tags[id].color,background:tags[id].color+'18'}} onClick={()=>remove?.(id)}>{tags[id].name}{remove?' ×':''}</button>)}</div>
}
function Color({c,set}){
 return <div className="chips">{palette.map(x=><button key={x} type="button" className="swatch" aria-label={x} style={{background:x,outline:c===x?'2px solid white':''}} onClick={()=>set(x)}/>)}</div>
}
function Tags({tags,ids,set}){
 const [q,Q]=state(''),[c,C]=state(palette[active(tags).length%8])
 const a=active(tags),exact=a.find(([,v])=>norm(q)===norm(v.name))
 function choose(id){set(toggle(ids,id));Q('')}
 return <><Chips tags={tags} ids={ids} remove={choose}/><input placeholder="Find or create a tag" value={q} onChange={e=>Q(e.target.value)}/>
 <div className="chips">{a.filter(([id,t])=>!ids.includes(id)&&norm(t.name).includes(norm(q))).map(([id,t])=><button key={id} onClick={()=>choose(id)}>{t.name}</button>)}</div>
 {norm(q)&&!exact&&<><Color c={c} set={C}/><button onClick={()=>{const id=uid();add('tag',{id,name:q.trim(),color:c});choose(id)}}><Plus/>New tag · {q}</button></>}</>
}
export function Manage({tags}){
 const [id,I]=state(''),[name,N]=state(''),[color,C]=state(palette[0])
 const a=active(tags)
 return <><h2>Manage tags</h2>{a.map(([k,v])=><div className="row spread line" key={k}><b style={{color:v.color}}>{v.name}</b><button onClick={()=>{I(k);N(v.name);C(v.color)}}>Edit</button></div>)}
 {id&&<><input value={name} onChange={e=>N(e.target.value)}/><Color c={color} set={C}/><button disabled={!norm(name)||a.some(([k,v])=>k!==id&&norm(v.name)===norm(name))} onClick={()=>{add('tag',{id,name:name.trim(),color});I('')}}>Save tag</button> <button onClick={()=>{if(confirm('Remove this tag from all words?')){add('tag',{id,hidden:true});I('')}}}>Remove</button></>}</>
}
// Only suggest near matches. Preserve accents (si/sì, e/è) and never auto-merge.
const matchKey=s=>norm(s).replace(/[.!?…]+$/u,'').trim().replace(/^(?:(?:il|la|lo|gli|i|le) |l')(?=.)/u,'')
export function Editor({m,tags,all,close}){
 const w=all.find(x=>x.id===m.id)
 const [it,I]=state(w?.it||''),[en,E]=state(w?.en||''),[ids,S]=state(w?.tags||[]),[raw,R]=state(''),[error,B]=state(''),[dup,D]=state(null)
 function submit(){
 const rows=m.bulk?raw.split(/\r?\n/).filter(s=>s.trim()).map(s=>s.split(/\s*(?:\||\t| — | - )\s*/)):[[it,en]]
 if(!rows.length||rows.some(r=>r.length!==2||!norm(r[0])||!norm(r[1])))return B('Use one word and meaning per line, separated by | or a tab.')
 const queue=rows.map(([it,en])=>({it:it.trim(),en:en.trim(),tags:ids,id:w?.id||uid()}))
 processRows(queue,[])
 }
 function processRows(queue,changes){
 while(queue.length){
 const row=queue.shift(),others=[...changes,...all].filter(x=>x.id!==row.id)
 const key=matchKey(row.it)
 const old=others.find(x=>norm(x.it)===norm(row.it))||
   ((!w||norm(w.it)!==norm(row.it))&&key&&others.find(x=>matchKey(x.it)===key))
 if(old)return D({old,row,queue,changes})
 changes.push(row)
 }
 for(let j=0;j<changes.length;j+=100)add('words',changes.slice(j,j+100))
 close()
 }
 if(dup){const {old,row,queue,changes}=dup
 return <><h2>{norm(old.it)===norm(row.it)?'Duplicate word':'Possible duplicate'}</h2><p>Saved · <b>{old.it}</b> — {old.en}</p><p>Incoming · <b>{row.it}</b> — {row.en}</p>
 <button className="wide" onClick={()=>processRows(queue,changes)}>Skip this entry</button>
 <button className="wide" onClick={()=>processRows(queue,[...changes,row])}>Keep both</button>
 {!w&&<button className="primary wide" onClick={()=>processRows(queue,[...changes.filter(x=>x.id!==old.id),{id:old.id,it:old.it,en:[...new Set([old.en,row.en].flatMap(x=>x.split(',').map(y=>y.trim())))].join(', '),tags:[...new Set([...old.tags,...row.tags])]}])}>Merge meanings & tags</button>}</>}
 return <><h2>{m.bulk?'Bulk add':w?'Edit word':'Add word'}</h2>
 {m.bulk?<><p>Paste one pair per line. Use a pipe or a tab between languages and commas between meanings.</p><textarea rows="6" placeholder={'la chiave | key\nprendere | to take, to get'} value={raw} onChange={e=>R(e.target.value)}/></>:<><label>Italian<input value={it} onChange={e=>I(e.target.value)}/></label><label>English · separate meanings with commas<input value={en} onChange={e=>E(e.target.value)}/></label></>}
 <h3>{m.bulk?'Tags for all words':'Tags'}</h3><Tags {...{tags,ids,set:S}}/>{error&&<p className="bad">{error}</p>}
 <button className="primary wide" onClick={submit}>{w?'Save changes':m.bulk?'Import words':'Add word'}</button>
 {w&&<button className="bad wide" onClick={()=>{if(confirm('Move to Trash for 30 days?')){add('words',[{id:w.id,deleted:Date.now()}]);close()}}}><Trash2/>Move to trash</button>}</>
}
export function Detail({m,all,tags,open}){
 const w=all.find(w=>w.id===m.id)
 if(!w)return 'Word unavailable'
 return <><h2>{w.it}</h2><p>{w.en}</p><Chips tags={tags} ids={w.tags}/><div className="row"><button onClick={()=>open({edit:true,id:w.id})}><Pencil/>Edit</button></div>
 <h3 style={{color:colors[w.level]}}>{levels[w.level]} · {w.pct}%</h3><progress value={w.pct} max="100"/><p>{w.trophyAt?'🏆 Trophy earned · '+date(w.trophyAt):w.level===7?(readyAt(w,DEFENSE)<=Date.now()?'Ready for La Difesa':'La Difesa · '+date(readyAt(w,DEFENSE))):w.level===6?(w.passedAt==null?'Pass La Prova twice, at least 24 hours apart.':readyAt(w,PROVA)<=Date.now()?'Ready for a La Prova retest':'La Prova retest · '+new Date(readyAt(w,PROVA)).toLocaleString()):w.level<6?(masteryStarts[w.level]-w.pct||'One attempt')+(w.level?'%':'')+' to '+levels[w.level+1]:'Highest level'}</p>
 <h3>Attempt history · {acc(w.attempts)}</h3>{w.attempts.map((a,i)=><div key={i} className="line spread row"><small>{new Date(a.at).toLocaleString()}</small>{a.review?'Impara Due · Day '+a.step:visibleGame(games.indexOf(a.game))?a.game:"Earlier game"}<b className={a.ok?'lime':'bad'}>{a.ok?'Right':'Wrong'}{a.delta!=null?' · '+signed(a.delta):''}</b></div>)}
 {!w.attempts.length?<p>Play a round to record your first attempt.</p>:<button onClick={()=>confirm('Reset statistics for this word, including any trophy?')&&add('reset',w.id)}>Reset word statistics</button>}</>
}
export function Words({all,tags,open}){
 const [q,Q]=state(''),[sort,S]=state('Newest'),[tag,T]=state(''),[fav,F]=state(false)
 const rows=all.filter(w=>(!tag||w.tags.includes(tag))&&(!fav||w.fav)&&norm(w.it+' '+w.en).includes(norm(q))).sort((a,b)=>sort==='Newest'?b.added-a.added:sort==='Accuracy'?(parseInt(acc(a.attempts))||0)-(parseInt(acc(b.attempts))||0)||a.attempts.length-b.attempts.length:sort==='Mastery'?a.pct-b.pct:sort==='Last practiced'?(b.attempts[0]?.at||0)-(a.attempts[0]?.at||0):sort==='Tag'?(tags[a.tags[0]]?.name||'~').localeCompare(tags[b.tags[0]]?.name||'~'):a.it.localeCompare(b.it,'it'))
 return <><div className="row spread wrap"><h1>Words <small>{rows.length}</small></h1><div className="row"><button onClick={()=>open({edit:true})}><Plus/>Add</button><button className="primary" onClick={()=>open({bulk:true})}>Bulk add</button></div></div>
 <div className="filters"><input type="search" placeholder="Search Italian or English" value={q} onChange={e=>Q(e.target.value)}/><select aria-label="Filter tag" value={tag} onChange={e=>T(e.target.value)}><option value="">All tags</option>{active(tags).map(([id,v])=><option value={id} key={id}>{v.name}</option>)}</select><select aria-label="Sort" value={sort} onChange={e=>S(e.target.value)}>{['Newest','Italian','Tag','Accuracy','Mastery','Last practiced'].map(x=><option key={x} value={x}>Sort · {x}</option>)}</select><button aria-label="Favorites" className={fav?'on':''} onClick={()=>F(!fav)}><Star/></button></div>
 <div className="grid">{rows.map(w=><article className="card" key={w.id}>
 <div className="row spread"><span style={{color:colors[w.level]}}>{levels[w.level]} · {w.pct}%</span><div className="row actions"><button aria-label="Favorite" onClick={()=>add('words',[{id:w.id,fav:!w.fav}])}><Star fill={w.fav?'gold':'none'}/></button><button aria-label="Edit" onClick={()=>open({edit:true,id:w.id})}><Pencil/></button></div></div>
 <button className="pair" onClick={()=>open({detail:true,id:w.id})}><b>{w.it}</b><span>{w.en}</span></button>
 <Chips tags={tags} ids={w.tags}/><div className="row spread line"><small>Accuracy<br/>{acc(w.attempts)}</small><small>Added<br/>{date(w.added)}</small><small>Last practiced<br/>{date(w.attempts[0]?.at)}</small></div></article>)}</div>
 {!rows.length&&<p>{all.length?'No matching words. Try another filter.':'Add your first word or use Bulk add to paste a list.'}</p>}</>
}
