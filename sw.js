const cacheName = 'kungkwang-playground-offline-v1';
const base = self.registration.scope;
const files = ['manifest.webmanifest','favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png'];
const urls = files.map(name => new URL(name,base).href);
self.addEventListener('install', event => event.waitUntil((async()=>{
  const cache = await caches.open(cacheName);
  await cache.addAll([base,...urls].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith('kungkwang-playground-offline-') && key!==cacheName)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  url.search='';url.hash='';
  const page=req.mode==='navigate' && [base,base+'index.html'].includes(url.href);
  if(!page && !urls.includes(url.href))return;
  const key=page?base:url.href;
  const cache=caches.open(cacheName);
  const fresh=fetch(req).then(response=>{
    if(!response.ok || response.redirected || (page && !response.headers.get('content-type')?.includes('text/html')))throw Error('Unavailable');
    return response;
  });
  const copy=fresh.then(response=>response.clone());
  event.waitUntil(copy.then(async r=>(await cache).put(key,r)).catch(()=>{}));
  event.respondWith(fresh.catch(async()=>await (await cache).match(key)||Response.error()));
});
