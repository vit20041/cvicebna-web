/* Offline: stránka ze sítě (při výpadku z paměti), velké soubory z paměti */
const V='cvicebna-1798749503',D='cvicebna-data';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(['./','index.html','hudba.js','zvuk.js','nastroje.js','vstup.js','ovladani.js','manifest.webmanifest','ikona-192.png'])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==D).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;const font=/fonts\.(googleapis|gstatic)\.com/.test(u.host);if(u.origin!==location.origin&&!font)return;
 const velke=/\/(zvuky|sazba)\//.test(u.pathname)||font;
 if(velke)e.respondWith(caches.match(e.request,{ignoreVary:true}).then(r=>r||fetch(e.request).then(o=>{if(o.ok){const k=o.clone();caches.open(D).then(c=>c.put(e.request,k))}return o})));
 else e.respondWith(fetch(e.request,{cache:'no-cache'}).then(o=>{if(o.ok){const k=o.clone();caches.open(D).then(c=>c.put(e.request,k))}return o}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
