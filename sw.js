/* Space Doodles offline support: keeps the app working with no internet. */
const V='spacedoodles-v18';
const SHELL=['./','index.html','real.js','stamps.js','sounds.js','chomper.js','devour.js','spray.js','fly.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','fonts/baloo2-latin.woff2'];
for(const m of'callisto ceres charon deimos dione earth enceladus europa ganymede iapetus io jupiter mars mercury mimas moon neptune phobos phoebe pluto rhea saturn tethys titan triton venus vesta'.split(' '))SHELL.push('maps/'+m+'.webp');
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),same=u.origin===location.origin;
  if(same){
    // app files: use the network when online so updates arrive, fall back to the cache offline
    e.respondWith(fetch(r).then(res=>{const copy=res.clone();caches.open(V).then(c=>c.put(r,copy));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));
  }
});
