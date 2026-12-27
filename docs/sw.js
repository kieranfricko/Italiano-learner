const name='italiano-sync-v1-'+self.registration.scope
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name)
 await c.addAll(['./','./index.html','./app.js','./app.css','./icon.png','./costa.webp','./manifest.webmanifest','./favicon.svg'])
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const c=await caches.open(name)
 try{const res=await fetch(req);if(res.ok&&!res.redirected)await c.put(req,res.clone());return res}
 catch{return await c.match(req,{ignoreSearch:true})||Response.error()}
 })())
})
