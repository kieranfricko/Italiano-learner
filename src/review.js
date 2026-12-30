export const steps=[1,4,10,20]
export const bonuses={1:20,4:25,10:50,20:20}
export function award(pct,step){
 return step===20&&pct>=90?100-pct:Math.max(0,Math.min(90-pct,bonuses[step]))
}
const stamp=t=>new Date(t).toLocaleDateString('sv-SE')
export function schedule(all,tags,today){
 const sets=new Map()
 for(const w of all){
  if(w.learnedAt==null)continue
  const group=w.lesson??String(w.learnedAt)
  if(!sets.has(group))sets.set(group,[])
  sets.get(group).push(w)
 }
 const pending=[],done=[]
 for(const [group,words] of sets){
  const start=stamp(words[0].learnedAt)
  const name=tags[words[0].tags.find(t=>words.every(w=>w.tags.includes(t)))]?.name||'Vocabulary'
  for(const step of steps){
   const due=new Date(Date.parse(start+'T00:00:00Z')+step*86400000).toISOString().slice(0,10)
   const key=group+'-'+step
   const rows=words.map(w=>w.attempts.find(a=>a.review===key))
   const test={name,start,step,key,words,due,rows}
   if(rows.every(Boolean))done.push(test)
   else pending.push(test)
  }
 }
 pending.sort((a,b)=>a.due.localeCompare(b.due)||a.start.localeCompare(b.start))
 done.sort((a,b)=>b.rows[0].at-a.rows[0].at)
 return {due:pending.filter(t=>t.due<=today),later:pending.filter(t=>t.due>today),done,completed:done.filter(t=>stamp(t.rows[0].at)===today).length}
}
