export const shared=__SHARED__
const prefix='italiano-'+new URL('.',location.href).pathname+(shared?'server':'local')
export const first=()=>!shared&&!localStorage.getItem(prefix+'lock')
async function digest(pin){
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(prefix+pin))
 return btoa(String.fromCharCode(...new Uint8Array(b)))
}
import {uid} from './model'
let log=[],pending=[],cursor=0,db,running=false,notify=()=>{},ready=false
export let status='Connecting',auth=null
export const unlocked=()=>ready&&auth?.until>Date.now()
export const events=()=>log.concat(pending)
function persist(){
 const tx=db.transaction('local','readwrite')
 tx.objectStore('local').put({log,pending,cursor},'v1')
 tx.onabort=()=>{status='Device storage full';notify()}
}
function remember(value){auth=value;localStorage.setItem(prefix+'access',JSON.stringify(value));notify()}
export function add(type,data){
 pending.push({type,data,id:uid(),at:Date.now()});persist();notify();sync()
}
async function post(data){
 if(!shared){
  if(data.logout)return {}
  if(!/^\d{4}$/.test(data.pin))throw 401
  const code=await digest(data.pin)
  if(!first()&&localStorage.getItem(prefix+'lock')!==code)throw 401
  localStorage.setItem(prefix+'lock',data.change?await digest(data.change):code)
  return {until:Date.now()+86400000}
 }
 const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Key':auth?.key||''},body:JSON.stringify(data),signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw res.status
 return res.json()
}
export async function login(pin,change){
 try{const value=await post({pin,change});remember(value);await sync();return ''}
 catch(e){return e===429?'Too many attempts. Wait a minute.':e===401?'Incorrect PIN. Try again.':'Connect to the internet to unlock.'}
}
export function logout(){post({logout:true}).catch(()=>{});remember(null)}
export async function sync(){
 if(running||!unlocked())return
 if(!shared){
 status='On device'
 if(!log.length)log.push({type:'start',id:uid(),at:Date.now()})
 if(pending.length||!cursor){log=log.concat(pending);pending=[];cursor=log.length;persist()}
 notify();return
 }
 running=true;status='Syncing';notify()
 try{
 let more=true
 while(more&&unlocked()){
 const batch=pending.slice(0,50)
 const r=await post({cursor,ops:batch})
 if(!Array.isArray(r.ops))throw Error()
 log.push(...r.ops);cursor=r.cursor
 const ids=new Set(r.ops.map(o=>o.id));pending=pending.filter(o=>!ids.has(o.id))
 more=r.more||pending.length>0
 if(!more&&!cursor){pending.push({type:'start',id:uid(),at:Date.now()});more=true}
 persist()
 }
 status='Synced'
 }catch(e){if(e===401)remember(null);status=navigator.onLine?'Sync pending':'Offline'}
 running=false;notify()
}
export function init(fn){
 notify=fn
 const open=indexedDB.open(prefix,1)
 open.onupgradeneeded=()=>open.result.createObjectStore('local')
 open.onerror=()=>{status='Enable browser storage and reload';notify()}
 open.onsuccess=()=>{db=open.result;const read=db.transaction('local').objectStore('local').get('v1')
 read.onsuccess=()=>{if(read.result)({log,pending,cursor}=read.result)
 auth=JSON.parse(localStorage.getItem(prefix+'access')||'null');ready=true;notify();sync()}}
 if('serviceWorker' in navigator&&true)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(reg=>{
 reg.active?.postMessage(performance.getEntriesByType('resource').map(x=>x.name).filter(u=>u.startsWith(location.origin+'/')&&/\.(css|js|woff2|webp)$/.test(u)))
 }).catch(()=>{})
 const tick=()=>{notify();sync()}
 const check=()=>{auth=JSON.parse(localStorage.getItem(prefix+'access')||'null');tick()}
 window.addEventListener('storage',check)
 window.addEventListener('online',tick);window.addEventListener('focus',tick)
 const timer=setInterval(tick,20000)
 return ()=>{clearInterval(timer);window.removeEventListener("storage",check);window.removeEventListener('online',tick);window.removeEventListener('focus',tick)}
}
