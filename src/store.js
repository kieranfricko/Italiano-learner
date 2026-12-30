import {uid,deckVersion} from './model'
import {client,exchange,watch} from './cloud'
export const shared=true
// Keep original IndexedDB and PIN keys so GitHub Pages upgrades preserve progress.
const prefix='italiano-'+new URL('.',location.href).pathname+'local'
export const first=()=>!localStorage.getItem(prefix+'lock')
async function digest(pin){
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(prefix+pin))
 return btoa(String.fromCharCode(...new Uint8Array(b)))
}
let log=[],pending=[],cursor=0,db,running=false,notify=()=>{},ready=false,owner='',unwatch,again=false
export let status='Loading',auth=null
export const unlocked=()=>ready&&auth?.until>Date.now()
export const events=()=>log.concat(pending)
export const linked=()=>!!owner
function persist(){
 const tx=db.transaction('local','readwrite')
 tx.objectStore('local').put({log,pending,cursor,owner},'v1')
 tx.onabort=()=>{status='Device storage full';notify()}
}
function remember(value){auth=value;localStorage.setItem(prefix+'access',JSON.stringify(value));notify()}
export function add(type,data){
 const op={type,data,deck:deckVersion,id:uid(),at:Date.now()}
 if(owner)pending.push(op);else log.push(op)
 persist();notify();sync()
}
export async function login(pin,change){
 if(!ready)return 'Still loading. Try again.'
 const code=await digest(pin)
 if(!first()&&localStorage.getItem(prefix+'lock')!==code)return 'Incorrect PIN. Try again.'
 if(!first()||!change)localStorage.setItem(prefix+'lock',change?await digest(change):code)
 remember({until:Date.now()+86400000});sync();return ''
}
function stop(){unwatch?.();unwatch=null}
export function logout(){stop();remember(null)}
export async function connect(email,password){
 if(!unlocked())return 'Unlock this device first.'
 try{
 const {data,error}=await client.auth.signInWithPassword({email:email.trim(),password})
 if(error||!data.user)return 'Check your app email and password.'
 if(owner&&owner!==data.user.id){await client.auth.signOut({scope:'local'});return 'Sign in with the original account on this device.'}
 if(!owner){
  owner=data.user.id
  pending=log.concat(pending)
  log=[];cursor=0;persist()
 }
 await sync()
 return status
 }catch{return 'Could not connect. Try again when online.'}
}
export async function disconnect(){
 stop();await client.auth.signOut({scope:'local'});status='Sign in';notify()
}
export async function checkCloud(){
 try{
 const {data,error}=await client.functions.invoke('italiano-status',{body:{}})
 return error||!data?.ok?'Cloud check unavailable. Check setup or sign in again.':'Connection verified · latest change '+data.latest
 }catch{return 'Cloud check unavailable.'}
}
export async function sync(){
 if(!unlocked()){stop();return}
 if(!owner){status='On device';notify();return}
 if(running){again=true;return}
 if(!navigator.onLine){status='Offline';notify();return}
 running=true;again=false
 try{
 const {data,error}=await client.auth.getSession()
 if(error||data.session?.user.id!==owner){stop();status='Sign in';return}
 if(!unwatch)unwatch=watch(owner,()=>sync())
 if(pending.length){status='Syncing';notify()}
 while(unlocked()){
 const batch=pending.slice(0,50)
 const rows=await exchange(batch,cursor,owner)
 if(!rows.length&&batch.length)throw new Error('Missing receipt')
 if(!rows.length)break
 log.push(...rows.map(row=>row.payload))
 cursor=rows.at(-1).seq
 const received=new Set(rows.map(row=>row.payload.id))
 pending=pending.filter(op=>!received.has(op.id))
 persist()
 if(!pending.length&&rows.length<200)break
 }
 status='Synced'
 }catch(e){status=navigator.onLine?'Sync pending':'Offline';again=false}
 finally{running=false;notify();if(again&&unlocked())queueMicrotask(sync)}
}
export function init(fn){
 notify=fn
 const open=indexedDB.open(prefix,1)
 open.onupgradeneeded=()=>open.result.createObjectStore('local')
 open.onerror=()=>{status='Enable browser storage and reload';notify()}
 open.onsuccess=()=>{db=open.result;const read=db.transaction('local').objectStore('local').get('v1')
 read.onsuccess=()=>{
 if(read.result)({log,pending,cursor,owner=''}=read.result)
 if(!events().some(e=>e.deck===deckVersion&&e.data?.coreLaunch)){
  const marker={type:'start',deck:deckVersion,id:uid(),at:Date.now(),data:{coreLaunch:true}}
  ;(owner?pending:log).push(marker)
  persist()
 }
 auth=JSON.parse(localStorage.getItem(prefix+'access')||'null');ready=true;notify();sync()}}
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js?refresh=2',{updateViaCache:'none'}).catch(()=>{})
 const tick=()=>{notify();sync()}
 const check=()=>{auth=JSON.parse(localStorage.getItem(prefix+'access')||'null');tick()}
 window.addEventListener('storage',check)
 window.addEventListener('online',tick);window.addEventListener('focus',tick)
 const timer=setInterval(tick,30000)
 return ()=>{stop();clearInterval(timer);window.removeEventListener('storage',check);window.removeEventListener('online',tick);window.removeEventListener('focus',tick)}
}
