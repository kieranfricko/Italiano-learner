const name='italiano-sync-v1-'+self.registration.scope
const shell=['./','./index.html','./app.js?v=f55addfb4b73','./app.css?v=f55addfb4b73','./icon.png','./costa.webp','./manifest.webmanifest','./favicon.svg']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(shell.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 const url=new URL(req.url)
 const asset=shell.find(path=>new URL(path,self.registration.scope).pathname===url.pathname)
 if(!asset)return
 const html=req.mode==='navigate'||asset==='./'||asset==='./index.html'
 e.respondWith((async()=>{
  const c=await caches.open(name).catch(()=>null)
  const key=html?asset:req
  try{
   const res=await fetch(req,{cache:'no-cache'})
   if(res.ok&&!res.redirected){
    if(c)await c.put(key,res.clone()).catch(()=>{})
    return res
   }
   return (c&&await c.match(key))||res
  }catch{return (c&&await c.match(key))||Response.error()}
 })())
})
