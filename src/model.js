export const palette=['#6bdefa','#ffad70','#c2a0ff','#50e4aa','#ff859c','#f3d966','#aaff47','#9db4ff']
export const levels=['Nuovo','Principiante','Apprendista','Studente','Esperto','Maestro','Leggenda']
export const colors=['#adbed7','#ff7585','#ffad70','#f3d966','#50e4aa','#7dbaff','#c2a0ff']
export const games=['Blitz','Match','Flashcards','Survival','Gauntlet','Spell it','Scramble','Listen','Falling words']
export const norm=s=>s.normalize('NFC').trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ')
export const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}return a}
export const day=(t=Date.now())=>new Date(t).toLocaleDateString('sv-SE')
export const date=t=>t?new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'Never'
export const acc=a=>a.length?Math.round(100*a.filter(t=>t.ok).length/a.length)+'%':'—'
export const uid=()=>crypto.randomUUID()
const starter={
 Family:'la famiglia|family;il fratello|brother;la sorella|sister;il padre|father;la madre|mother;il figlio|son;la figlia|daughter;il nonno|grandfather;la nonna|grandmother;i genitori|parents',
 Food:'la fame|hunger;il pane|bread;la cucina|kitchen, cuisine;il latte|milk;il formaggio|cheese;la mela|apple;la pasta|pasta;il pesce|fish;l’acqua|water;il pollo|chicken',
 Verbs:'essere|to be;avere|to have;fare|to do, to make;leggere|to read;scrivere|to write;mangiare|to eat;bere|to drink;uscire|to go out;studiare|to study;prendere|to take, to get;parlare|to speak, to talk;andare|to go;abitare|to live;capire|to understand;lavorare|to work;dormire|to sleep',
 Phrases:'Ho fame|I am hungry, I’m hungry;Come stai?|How are you?;Buongiorno|Good morning, Good day;A presto|See you soon;Mi chiamo|My name is;Per favore|Please;Grazie|Thank you, Thanks;Di niente|You’re welcome;Va bene|Okay, All right;Non lo so|I don’t know',
 Places:'la casa|house, home;la scuola|school;la città|city;il museo|museum;il mare|sea;la strada|street, road;il negozio|shop, store;la stazione|station;l’università|university;la piazza|square',
 Adjectives:'grande|big, large;piccolo|small, little;bello|beautiful, handsome;difficile|difficult, hard;facile|easy;felice|happy;buono|good;nuovo|new;interessante|interesting;italiano|Italian',
 Adverbs:'sempre|always;mai|never;oggi|today;domani|tomorrow;ieri|yesterday;spesso|often;bene|well;qui|here;lì|there;adesso|now'
}
export function measure(attempts){
 let n=0,total=0
 for(const a of attempts){const w=({Match:.75,Flashcards:.75,'Spell it':2,Scramble:1.25,Listen:1.25})[a.game]||1;total+=w;if(a.ok)n+=w}
 const pct=Math.round(100*n/Math.max(12,total))
 return {pct,level:total?Math.min(6,1+[20,40,60,80,95].filter(v=>pct>=v).length):0}
}
export function derive(events){
 const words={},tags={},records=[],opts={goal:20,motion:true}
 const start=events.find(e=>e.type==='start')?.at||Date.now()
 Object.entries(starter).forEach(([tag,list],j)=>{
 tags[tag]={name:tag,color:palette[j]}
 list.split(';').forEach((row,i)=>{const [it,en]=row.split('|'),id=tag+i;words[id]={id,it,en,tags:[tag],added:start,attempts:[]}})
 })
 for(const {type,data:d,at} of events){
 if(type==='words')for(const w of d)words[w.id]={attempts:[],added:at,...words[w.id],...w}
 if(type==='tag')tags[d.id]=d
 if(type==='settings')Object.assign(opts,d)
 if(type==='attempt'&&words[d.word])words[d.word].attempts.push({...d,at})
 if(type==='record')records.push({...d,at})
 if(type==='reset'){for(const w of Object.values(words))if(!d||w.id===d)w.attempts=[];if(!d)records.length=0}
 }
 const byName=new Map()
 for(const [id,t] of Object.entries(tags))if(!t.hidden){
 const name=norm(t.name)
 if(byName.has(name))tags[id]={...t,hidden:true,merge:byName.get(name)}
 else byName.set(name,id)
 }
 const list=Object.values(words).filter(w=>!w.deleted||Date.now()-w.deleted<2592e6)
 for(const w of list){
 w.tags=[...new Set(w.tags.map(k=>tags[k]?.merge||k))].filter(k=>tags[k]&&!tags[k].hidden)
 w.attempts.sort((a,b)=>b.at-a.at);Object.assign(w,measure(w.attempts))
 }
 return {list,tags,opts,records,all:list.filter(w=>!w.deleted),attempts:list.flatMap(w=>w.attempts).sort((a,b)=>b.at-a.at)}
}
export function pick(pool,n){
 const a=pool.map(w=>({w,k:-Math.log(Math.random())/([25,25,20,15,10,5,1][w.level])}))
 return a.sort((a,b)=>a.k-b.k).slice(0,n).map(x=>x.w)
}
export function eligible(words,minimum,include){
 const base=words.filter(w=>w.level!==6)
 return include?words:[...base,...shuffle(words.filter(w=>w.level===6)).slice(0,Math.max(0,minimum-base.length))]
}
