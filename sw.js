const C='egz-v18-1';
const PRE=['./','index.html','manifest.webmanifest','icon.svg','icon-192.png','icon-180.png','icon-512.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(PRE)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
// Önbelleğe yalnız tam (200) yanıt yazılır; kopya hemen alınır ve yazma waitUntil ile korunur (egz-v18)
const put=(e,req,r)=>{if(r&&r.ok&&r.status===200){const cp=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(req,cp)).catch(()=>{}));}return r;};
self.addEventListener('fetch',e=>{const u=e.request.url; if(e.request.method!=='GET')return;
 const ext=u.includes('cdn.jsdelivr.net')||u.includes('storage.googleapis.com/mediapipe-models');
 if(ext){e.respondWith(caches.open(C).then(async c=>{const h=await c.match(e.request); if(h)return h; return put(e,e.request,await fetch(e.request));}));return;}
 if(new URL(u).origin===location.origin){e.respondWith(fetch(e.request).then(r=>put(e,e.request,r)).catch(async()=>(await caches.match(e.request))||(e.request.mode==='navigate'?caches.match('index.html'):Response.error())));}
});
