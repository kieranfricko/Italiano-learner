const hash=async(pin:string,salt:string)=>{
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits'])
 return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256))))
}
export default { async fetch(req:Request,env:any){
 if(new URL(req.url).pathname!=='/api'||req.method!=='POST')return new Response('Not found',{status:404})
 if(!env.DB||!env.INITIAL_PIN)return new Response('Setup required',{status:503})

 const db=env.DB!
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return reply({},403)
 const b=await req.json() as any
 const q=(sql:string,...args:any[])=>db.prepare(sql).bind(...args)
 const now=Date.now()
 const session='s'+req.headers.get('x-key')
 if(b.pin!==undefined){
  const limit=await q("INSERT INTO locks VALUES('rate','1',?) ON CONFLICT(id) DO UPDATE SET val=CASE WHEN until<? THEN '1' ELSE val+1 END, until=CASE WHEN until<? THEN ? ELSE until END RETURNING val",now+60000,now,now,now+60000).first<any>()
  if(+limit.val>6)return reply({},429)
  const saved=await q("SELECT val FROM locks WHERE id=?",'pin').first<any>()
  const [salt,digest]=(saved?.val||'').split(':')
  const initial=(env as any).INITIAL_PIN
  if(!/^\d{4}$/.test(b.pin)||(saved?(await hash(b.pin,salt))!==digest:b.pin!==initial))return reply({},401)
  if(b.change){
   if(!/^\d{4}$/.test(b.change))return reply({},400)
   const s=crypto.randomUUID()
   await db.batch([q("INSERT OR REPLACE INTO locks VALUES('pin',?,0)",s+':'+await hash(b.change,s)),db.prepare("DELETE FROM locks WHERE id LIKE 's%'")])
  }
  const key=crypto.randomUUID(),until=now+86400000
  await db.batch([q("DELETE FROM locks WHERE id='rate' OR (id LIKE 's%' AND until<?)",now),q("INSERT INTO locks VALUES(?,?,?)",'s'+key,'',until)])
  return reply({key,until})
 }
 if(!await q("SELECT id FROM locks WHERE id=? AND until>?",session,now).first())return reply({},401)
 if(b.logout){await q("DELETE FROM locks WHERE id=?",session).run();return reply({})}
 if(!Array.isArray(b.ops)||b.ops.length>60)return reply({},400)
 if(b.ops.length)await db.batch(b.ops.map((o:any)=>q('INSERT OR IGNORE INTO entries(uid,body) VALUES(?,?)',o.id,JSON.stringify(o))))
 const {results}=await q('SELECT seq,body FROM entries WHERE seq>? ORDER BY seq LIMIT 300',Number(b.cursor)||0).all<any>()
 return reply({ops:results.map(r=>JSON.parse(r.body)),cursor:results.at(-1)?.seq??b.cursor,more:results.length===300})
}
}
