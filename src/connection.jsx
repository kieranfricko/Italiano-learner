import {useState} from 'react'
import {Cloud,RefreshCw} from 'lucide-react'
import * as store from './store'
export function Connection(){
 const [msg,M]=useState(''),[busy,B]=useState(false)
 const signin=!store.linked()||store.status==='Sign in'
 async function submit(e){
 e.preventDefault()
 const form=e.currentTarget
 const f=new FormData(form)
 B(true)
 const response=await store.connect(f.get('email'),f.get('password'))
 form.reset();M(response);B(false)
 }
 return <section className="connection">
 <h3><Cloud/>Device sync</h3>
 {signin?<form onSubmit={submit}>
 <p>Use the same Italiano Learner account on your Mac and iPhone. Your four-digit PIN stays on this device.</p>
 <label>Email<input type="email" autoComplete="username" name="email" required/></label>
 <label>App password<input type="password" autoComplete="current-password" name="password" required/></label>
 {!store.linked()&&<label className="check"><input type="checkbox" required/>Merge this browser’s words and practice history with my account.</label>}
 <button className="primary wide" disabled={busy}>{busy?'Connecting…':'Sign in and sync'}</button>
 </form>:<>
 <button className="wide" onClick={()=>store.sync()}><RefreshCw/>{store.status} · Sync now</button>
 <button className="wide" onClick={async()=>M(await store.checkCloud())}>Check connection</button>
 <button className="wide" onClick={async()=>{await store.disconnect();M('Local progress remains on this device.')}}>Sign out of sync</button>
 </>}
 {msg&&<p role="status">{msg}</p>}</section>
}
