import {norm,shuffle,games} from './model.js'

// Keep game IDs stable for existing shortcuts and stored scores.
export const rules={
 0:{description:'Beat the clock in 60 seconds',minimum:4,xp:4,board:'Highest score',reverse:true},
 1:{description:'Race to match all 10 pairs',minimum:10,xp:1,board:'Fastest time'},
 3:{description:'Keep your three hearts alive',minimum:4,xp:4,board:'Highest score',reverse:true},
 4:{description:'Clear up to 100 words. Misses return.',minimum:1,xp:4,reverse:true},
 5:{description:'Type the Italian translation',minimum:1,xp:8},
 6:{description:'Rebuild the Italian word or phrase',minimum:1,xp:5},
 7:{description:'Type the Italian you hear',minimum:1,xp:8},
 8:{description:'Pick from six before the word lands',minimum:6,xp:4,board:'Most words cleared',reverse:true}
}
export const blitzMs=60000, dropMs=7500
export const clean=v=>norm(v).replace(/[.!?…]+$/u,'').trim()
const meanings=w=>w.en.split(',').map(clean).filter(Boolean)
export const isLetter=c=>/^[\p{L}\p{N}]$/u.test(c)

// Ignore capitalization and terminal punctuation, and allow a single typo in Spell it.
export function checkTyped(text,expected,tolerant){
 const a=[...clean(text)],b=[...clean(expected)]
 if(!a.some(isLetter))return false
 if(a.join('')===b.join(''))return true
 if(!tolerant||Math.abs(a.length-b.length)>1)return false
 let j=0
 while(j<a.length&&a[j]===b[j])j++
 const tail=(v,k)=>v.slice(j+k).join('')
 if(a.length!==b.length)return a.length>b.length?tail(a,1)===tail(b,0):tail(a,0)===tail(b,1)
 return tail(a,1)===tail(b,1)||(a[j]===b[j+1]&&a[j+1]===b[j]&&tail(a,2)===tail(b,2))
}
export function mixedLetters(letters){
 const mixed=shuffle(letters)
 if(mixed.join('')===letters.join('')){
  const j=mixed.findIndex(l=>l!==mixed[0])
  if(j>0)[mixed[0],mixed[j]]=[mixed[j],mixed[0]]
 }
 return mixed
}

// Reject ambiguous translations before starting, so each round can fill every slot.
export function distinctWords(pool){
 const used=new Set(),translations=new Set()
 return [...pool].sort((a,b)=>a.level-b.level||meanings(a).length-meanings(b).length).filter(w=>{
   const it=clean(w.it),en=meanings(w)
   if(!it||!en.length||used.has(it)||en.some(m=>translations.has(m)))return false
   used.add(it)
   en.forEach(m=>translations.add(m))
   return true
 })
}
export function choices(i,word,pool,all=pool){
 let others=shuffle(pool.filter(w=>w.id!==word.id))
 if(i===4){
  // A single missed word can still have distractors when reviewed in Gauntlet.
  const available=distinctWords([{...word,level:-1},...others])
  const ids=new Set(available.map(w=>w.id))
  others=others.filter(w=>ids.has(w.id))
  if(others.length<3){
   const extra=shuffle(all.filter(w=>w.level!==6&&!ids.has(w.id)))
   for(const x of extra){
    if([word,...others].some(y=>clean(y.it)===clean(x.it)||meanings(y).some(m=>meanings(x).includes(m))))continue
    others.push(x)
    if(others.length===3)break
   }
  }
 }
 if(i===0&&word.tags.length){
  // Favor specific shared tags over umbrella tags like "Textbook".
  const counts=new Map(word.tags.map(k=>[k,pool.filter(w=>w.tags.includes(k)).length]))
  const affinity=w=>w.tags.reduce((n,k)=>n+(counts.has(k)?1/counts.get(k):0),0)
  others.sort((a,b)=>affinity(b)-affinity(a))
 }
 return shuffle([word,...others.slice(0,i===8?5:3)])
}
export const duration=r=>r.ms??r.seconds*1000
export function timer(ms){
 const tenths=Math.floor(Math.max(0,ms)/100)
 return Math.floor(tenths/600)+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+tenths%10
}
export const metric=(i,r)=>i===1?duration(r):r.score
export const display=(i,r)=>i===1?timer(duration(r)):i===8?r.score+(r.score===1?' word':' words'):String(r.score)
export function topFive(records,i){
 const value=r=>metric(i,r)*(i===1?1:-1)
 return records.filter(r=>r.game===games[i]&&(i!==1||r.score===10))
  .sort((a,b)=>value(a)-value(b)||b.at-a.at).slice(0,5)
}
