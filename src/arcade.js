import {norm,shuffle,games} from './model.js'

// Keep game IDs stable for existing shortcuts and stored scores.
export const rules={
 25:{description:'Three recalls per word',minimum:1,board:'Most words conquered',help:'Drill up to ten of your most missed words. Type the exact Italian, including accents. Miss or skip to copy the answer and reset just that word. It returns after 3, 7 and 15 prompts, sooner if the rotation is small.'},
 24:{description:'Endless Italian typing',minimum:1,xp:8,board:'Longest correct streak',help:'Type the Italian translation and press Enter. Your 25 lowest-mastery words rotate as you improve. Misses and skips come back after a few prompts. End whenever you like.'},
 23:{description:'Clear rows and columns',minimum:6,xp:4,board:'Highest score',reverse:true,help:'Drag pieces onto the grid. After every three pieces, translate one word to continue. One wrong answer or no room ends your run. Each square scores 1 point. Clearing lines together earns 10 × lines² extra.'},
 22:{description:'Serie A · 38 matches',xp:4},
 21:{description:'La difesa del borgo',xp:4,board:'Most waves cleared'},
 18:{description:'Find four Italian word groups'},
 19:{description:'Swipe to judge 30 translations',minimum:2,xp:2,board:'Most correct · fastest tie',help:'Swipe right for a match or left for a mismatch. You can also use the buttons or arrow keys.'},
 20:{description:'Five events against 14 bots',board:'Most championship points'},
 15:{description:'Steer to the Italian translation',minimum:2,xp:4,board:'Most apples',help:'Tap in a direction, swipe or use arrow keys. Eat the right Italian label to grow. Walls wrap around. Wrong answers and hitting your tail cost a life. Three lives per run. Single words up to 12 letters.'},
 16:{description:'Daily word puzzle'},
 17:{description:'Daily word search',board:'Fastest solve'},
 13:{description:'Earn the last 10%'},
 14:{description:'Defend a Leggenda word'},
 0:{description:'Beat the clock in 60 seconds',minimum:6,xp:4,board:'Highest score',reverse:true},
 1:{description:'Race to match all 10 pairs',minimum:10,xp:1,board:'Fastest time'},

 4:{description:'Clear up to 100 words. Misses return.',minimum:6,xp:4,reverse:true},
 5:{description:'Type 10 correct translations',minimum:1,xp:8},

 8:{description:'Pick from six before the word lands',minimum:6,xp:4,board:'Most words cleared',reverse:true},
 9:{description:'Race a 20-second fuse',minimum:6,xp:4,board:'Most defused',reverse:true,
    help:'Start with 20 seconds. Correct answers add 3 seconds. Misses cost 5 seconds. Every 10 correct answers, the bonus drops by half a second, down to 1 second.'},
 10:{description:'Remember eight hidden pairs',minimum:8,xp:4,board:'Fewest moves',
    help:'Flip one Italian card and one English card. Find all eight pairs in as few moves as possible.'},
 12:{description:'One miss ends your streak',minimum:6,xp:4,board:'Longest streak',reverse:true,
    help:'Remember the word, then pick the translation from six options. The glimpse gets shorter every five correct answers.'}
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
  if(others.length<5){
   const extra=shuffle(all.filter(w=>w.level!==7&&!ids.has(w.id)))
   for(const x of extra){
    if([word,...others].some(y=>clean(y.it)===clean(x.it)||meanings(y).some(m=>meanings(x).includes(m))))continue
    others.push(x)
    if(others.length===5)break
   }
  }
 }
 if(i===0&&word.tags.length){
  // Favor specific shared tags over umbrella tags like "Textbook".
  const counts=new Map(word.tags.map(k=>[k,pool.filter(w=>w.tags.includes(k)).length]))
  const affinity=w=>w.tags.reduce((n,k)=>n+(counts.has(k)?1/counts.get(k):0),0)
  others.sort((a,b)=>affinity(b)-affinity(a))
 }
 return shuffle([word,...others.slice(0,rules[i].minimum-1)])
}
export const duration=r=>r.ms??r.seconds*1000
export function timer(ms){
 const tenths=Math.floor(Math.max(0,ms)/100)
 return Math.floor(tenths/600)+':'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+tenths%10
}
export const lowerWins=i=>i===1||i===17||i===10
export const metric=(i,r)=>i===1||i===17?duration(r):i===10?r.count:r.score
export const display=(i,r)=>i===25?r.score+(r.score===1?' word':' words'):i===21?r.score+(r.score===1?' wave':' waves'):i===20?r.score+' pts':i===19?r.score+'/30 · '+timer(r.ms):i===18?r.score+'/4':i===16?(r.win?r.moves.length+' / 6':'Unsolved'):i===1||i===17?timer(duration(r)):i===10?r.count+' moves':
 (i===8||i===12)?r.score+(r.score===1?' word':' words'):String(r.score)
export function topFive(records,i){
 const value=r=>metric(i,r)*(lowerWins(i)?1:-1)
 return records.filter(r=>!r.exhibition&&r.game===games[i]&&(i!==1||r.score===10)&&(i!==10||r.score===8))
  .sort((a,b)=>value(a)-value(b)||([10,19].includes(i)?duration(a)-duration(b):0)||b.at-a.at).slice(0,5)
}
export const bonus=score=>Math.max(1,3-Math.floor(score/10)*.5)
export const peekTime=score=>Math.max(550,2000-200*Math.floor(score/5))
export const xpChange=(i,ok)=>ok?rules[i].xp:(i===5||i===10||i===24||i===25)?0:-rules[i].xp/2

// Re-rank after each answer. A miss has a short cooldown, even on very small decks.
export function weakest(pool,seen,again,turn){
 const recent=w=>seen.get(w.id)??-1
 const rank=pool.slice().sort((a,b)=>a.pct-b.pct||
   (a.attempts[0]?.at||0)-(b.attempts[0]?.at||0))
 const group=rank.slice(0,25)
 const retry=rank.filter(w=>again.has(w.id)&&again.get(w.id)<=turn)
  .sort((a,b)=>again.get(a.id)-again.get(b.id))[0]
 const fresh=group.filter(w=>!again.has(w.id)&&(turn===0||recent(w)<turn-1))
 const batch=fresh.length?fresh:group
 const oldest=Math.min(...batch.map(recent))
 const ties=batch.filter(w=>recent(w)===oldest)
 return retry||ties[Math.floor(Math.random()*ties.length)]
}
