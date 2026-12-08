const CACHE='guanshan-v52-fast-hd';
const ASSETS=['./','./index.html','./zhishi.html','./lianxi.html','./shapan.html','./shapan.js','./lib/maplibre-gl.css','./data/kandi.js','./data/kq.js','./data/kq_sec.js','./styles.css','./data/textbook.js','./data/lectures.js','./library.js','./knowledge-detail.js','./image-bank.js','./app.js','./manifest.json','./assets/photos/mingtang-levels.jpg','./assets/photos/five-stars-pass.jpg','./assets/photos/luopan-structure.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS).catch(()=>{})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
