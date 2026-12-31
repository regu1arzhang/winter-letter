const scope=new URL(self.registration.scope);
const prefix='winter-letter:'+scope.pathname+':';
const id=prefix+'5';
const files=['./','./manifest.webmanifest','./icon.png'].map(x=>new URL(x,scope).href);
const music=new URL('first-snow.mp3',scope).href;
const lengthMP3=8538080;
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(id);
 const res=await fetch(files[0]+'?v=1231',{cache:'no-cache'});
 if(!res.ok||!(await res.clone().text()).includes('winter-20261231-065838'))throw Error('Waiting for new edition');
 await cache.put(files[0],res);
 await Promise.all(files.slice(1).map(url=>cache.add(url).catch(()=>{})));
 const song=await caches.match(music,{cacheName:prefix+'4'}).catch(()=>null);
 if(song)await cache.put(music,song).catch(()=>{});
 await self.skipWaiting();
})());
self.onactivate=e=>e.waitUntil((async()=>{
 await self.clients.claim();
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==id)await caches.delete(k);
})());
async function play(request,hold){
 let cache,hit;
 try{cache=await caches.open(id);hit=await cache.match(music)}catch{}
 const range=request.headers.get('Range');
 const parts=range&&/^bytes=(\d+)-(\d*)$/.exec(range);
 if(range&&!parts)return fetch(request);
 const start=parts?Number(parts[1]):0;
 const end=parts&&parts[2]?Math.min(lengthMP3-1,Number(parts[2])):lengthMP3-1;
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+lengthMP3}});
 const slice=body=>new Response(body,{status:206,headers:{
  'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),
  'Content-Range':'bytes '+start+'-'+end+'/'+lengthMP3
 }});
 if(hit){
  if(!range)return hit;
  return slice((await hit.blob()).slice(start,end+1,'audio/mpeg'));
 }
 if(start!==0||end!==lengthMP3-1)return fetch(request);
 const res=await fetch(music);
 if(res.status!==200||Number(res.headers.get('Content-Length'))!==lengthMP3)return res;
 if(cache)hold(cache.put(music,res.clone()).catch(()=>{}));
 return range?slice(res.body):res;
}
self.onfetch=e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(u.pathname===scope.pathname+'story.bin'){
  e.respondWith((async()=>{
   try{
    const page=await (await caches.open(id)).match(files[0]);
    const inline=(await page.text()).match(/id="winter-post" type="application\/octet-stream">([a-zA-Z0-9+/=]+)</);
    if(inline)return new Response(Uint8Array.from(atob(inline[1]),ch=>ch.charCodeAt(0)),{headers:{'Content-Type':'application/octet-stream'}});
   }catch{}
   return fetch(e.request);
  })());
  return;
 }
 if(u.href===music){
  let finish;
  e.waitUntil(new Promise(resolve=>{finish=resolve}));
  let saving;
  const stream=play(e.request,p=>{saving=p});
  e.respondWith(stream);
  stream.then(()=>saving,()=>{}).then(finish,finish);
  return;
 }
 const key=e.request.mode==='navigate'?files[0]:u.origin+u.pathname;
 if(files.includes(key))e.respondWith((async()=>{
  try{const hit=await (await caches.open(id)).match(key);if(hit)return hit}catch{}
  return fetch(e.request);
 })());
};
