import {eligible,newFirst} from './model.js'
export const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toUpperCase()
export const keyFor=(i,today)=>i+'-'+today
export function poolFor(all){
 const seen=new Set()
 return eligible(all).sort(newFirst).filter(w=>{
  const v=fold(w.it)
  if(!/^[A-Z]{3,12}$/.test(v)||seen.has(v))return false
  seen.add(v);return true
 }).sort((a,b)=>a.id.localeCompare(b.id))
}
export function deckFor(pool,key){
 let seed=7
 for(const c of key)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
 function mix(a){
  for(let i=a.length-1;i;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}
  return a
 }
 const order=mix(pool.slice()).sort(newFirst)
 if(key.startsWith('16-')){
  const {id:word,it,en}=order[0]
  return {word,it,en}
 }
 const targets=order.slice(0,12).map(w=>w.it)
 const n=Math.max(10,...targets.map(x=>fold(x).length))
 const size=Math.max(n,12)
 const grid=Array(size*size).fill('')
 const dirs=[[0,1],[1,0],[1,1],[1,-1],[0,-1],[-1,0],[-1,1],[-1,-1]]
 const words=targets.map(fold).sort((a,b)=>b.length-a.length)
 function fit(word,dx,dy){
  const len=word.length-1,x=rand(size-Math.abs(dx)*len)+Math.max(0,-dx*len),y=rand(size-Math.abs(dy)*len)+Math.max(0,-dy*len)
  const path=[...word].map((_,j)=>(y+j*dy)*size+x+j*dx)
  if(path.some((k,j)=>grid[k]&&grid[k]!==word[j]))return false
  path.forEach((k,j)=>grid[k]=word[j])
  return true
 }
 for(const w of words){
  let placed=false
  for(let k=0;k<500&&!placed;k++)placed=fit(w,...dirs[rand(8)])
  if(!placed){
   grid.fill('')
   mix(words).forEach((s,y)=>[...s].forEach((c,x)=>grid[y*size+x]=c))
   break
  }
 }
 return {targets,size,grid:grid.map(c=>c||'AEIOUSTRNLCMPDFBVGZH'[rand(20)]).join('')}
}
export function line(a,b,n){
 const dx=b%n-a%n,dy=Math.floor(b/n)-Math.floor(a/n)
 if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return []
 return Array.from({length:Math.max(Math.abs(dx),Math.abs(dy))+1},(_,j)=>a+j*(Math.sign(dx)+n*Math.sign(dy)))
}
// Reserve exact matches first. Each remaining copy can color one more tile.
export function gradeLetters(answer,guess){
 const bag=[...answer].filter((c,j)=>c!==guess[j])
 return [...guess].map((c,j)=>{
  if(answer[j]===c)return 3
  const k=bag.indexOf(c)
  if(k<0)return 1
  bag.splice(k,1)
  return 2
 })
}
