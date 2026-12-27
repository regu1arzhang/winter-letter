const scope=new URL(self.registration.scope);
const prefix='winter-letter:'+scope.pathname+':';
const id=prefix+'20261227-01';
const urls=['./','./manifest.webmanifest','./icon.png','./story.bin'].map(x=>new URL(x,scope).href);
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(id);
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})));
 await self.skipWaiting();
})());
self.onactivate=e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==id)await caches.delete(k);
 await self.clients.claim();
})());
self.onfetch=e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const key=e.request.mode==='navigate'?urls[0]:u.origin+u.pathname;
 if(!urls.includes(key))return;
 e.respondWith((async()=>{const cache=await caches.open(id);return await cache.match(key)||fetch(e.request)})());
};
