// GenRem 19.6.0. Use the network for navigation and a last known good shell offline.
const scope=new URL(self.registration.scope);
const prefix='genset-ui:'+scope.pathname+':', cacheName=prefix+'19.6.0';
const index=new URL('index.html',scope).href;
const assets=['icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'].map(f=>new URL(f,scope).href);
async function shell(cache,url){
  const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!res.ok||!(await res.clone().text()).includes('class="uiVer">Версия интерфейса — '))throw Error('Invalid GenRem shell');
  await cache.put(index,res.clone()).catch(()=>{});
  return res
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await shell(cache,index);
  await Promise.all(assets.map(url=>cache.add(new Request(url,{cache:'reload'})).catch(()=>{})));
  await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key!==cacheName&&(key.startsWith(prefix)||key==='genset-pwa-v19.5.10'))await caches.delete(key);
  await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==scope.origin)return;
  if(e.request.mode==='navigate'&&(u.pathname===scope.pathname||u.pathname===new URL(index).pathname)){
    e.respondWith(caches.open(cacheName).then(async cache=>{
      try{return await shell(cache,u.href)}catch(err){return (await cache.match(index))||Response.error()}
    }))
  }else if(assets.includes(u.href)){
    e.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(u.href))||fetch(e.request)))
  }
});
