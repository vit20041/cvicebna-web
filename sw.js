/* Offline: stránka ze sítě (při výpadku z paměti), velké soubory a skripty s číslem verze z paměti.
   Skripty mají v adrese ?v=1798818750, takže se nová stránka nikdy nespojí se starým skriptem. */
const V='cvicebna-1798818750',D='cvicebna-data',S=['hudba.js','zvuk.js','nastroje.js','vstup.js','ovladani.js'].map(f=>f+'?v=1798818750');
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>c.addAll(['./','index.html',...S,'manifest.webmanifest','ikona-192.png'].map(u=>new Request(u,{cache:'reload'})))))});
// stará stránka a skripty z datové paměti pryč, platí jen sada uložená s touhle verzí
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==D).map(x=>caches.delete(x)))).then(()=>caches.open(D)).then(async c=>{for(const r of await c.keys())if(/(\/|index\.html|\.js)$/.test(new URL(r.url).pathname)&&!/\/sazba\//.test(r.url))await c.delete(r)}).then(()=>self.clients.claim())));
const uloz=(e,o)=>{if(o.ok){const k=o.clone();caches.open(D).then(c=>c.put(e.request,k))}return o};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;const font=/fonts\.(googleapis|gstatic)\.com/.test(u.host);if(u.origin!==location.origin&&!font)return;
 const velke=/\/(zvuky|sazba)\//.test(u.pathname)||font,skript=/\.js$/.test(u.pathname)&&u.search;
 if(velke||skript)e.respondWith(caches.match(e.request,{ignoreVary:true}).then(r=>r||fetch(e.request).then(o=>skript?o:uloz(e,o))));
 else if(e.request.mode==='navigate')e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>caches.open(V).then(c=>c.match('./'))));
 else e.respondWith(fetch(e.request,{cache:'no-cache'}).then(o=>uloz(e,o)).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
