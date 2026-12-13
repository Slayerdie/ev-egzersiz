const C='egz-v17';
const PRE=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(PRE)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
self.addEventListener('fetch',e=>{const u=e.request.url; if(e.request.method!=='GET')return;
 const ext=u.includes('cdn.jsdelivr.net')||u.includes('storage.googleapis.com/mediapipe-models');
 if(ext){e.respondWith(caches.open(C).then(async c=>{const h=await c.match(e.request); if(h)return h; const r=await fetch(e.request); if(r.ok)c.put(e.request,r.clone()); return r;}));return;}
 if(new URL(u).origin===location.origin){e.respondWith(fetch(e.request).then(r=>{caches.open(C).then(c=>c.put(e.request,r.clone()));return r;}).catch(()=>caches.match(e.request)));}
});
