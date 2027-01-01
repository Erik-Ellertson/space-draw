/* Scribble Space offline support: keeps the app working with no internet. */
const V='spacedoodles-v30';
const SHELL=['./','index.html','real.js','stamps.js','shapes.js','space.js','photos.js','coloring.js','movers.js','select.js','tint.js','alive.js','sounds.js','chomper.js','devour.js','spray.js','fly.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','fonts/baloo2-latin.woff2','voice/print.mp3'];
for(const m of'callisto ceres charon deimos dione earth enceladus europa ganymede iapetus io jupiter mars mercury mimas moon neptune phobos phoebe pluto rhea saturn tethys titan triton venus vesta'.split(' '))SHELL.push('maps/'+m+'.webp');
for(const s of'andromeda ariane5 astronaut blackhole butterfly cassini catseye crabneb falcon9 gemini helix hoag horsehead hubble ingenuity iss juno jupiterc jwst lm m87 milkyway ngc1300 orionneb parker percy pillars pinwheel ringneb saturnv sgra shuttle skylab sls sombrero soyuz starship tdrs ufo voyager whirlpool'.split(' '))SHELL.push('space/'+s+'.webp');
for(const s of'baseball basketball beachball bear bowling bunny cat chick dog eightball fish flower football frog golf heart koala lion monkey mouse octopus owl panda penguin pig pumpkin rocket s_arrow s_balloon s_boat s_bolt s_circle s_cloud s_cone s_crescent s_crown s_cube s_diamond s_drop s_gem s_gift s_half s_hexa s_house s_octa s_oval s_para s_penta s_plus s_pyramid s_rainbow s_rect s_snow s_spiral s_square s_star6 s_trap s_tree s_triangle s_tube satellite soccer star tennis turtle volleyball'.split(' '))SHELL.push('photos/'+s+'.webp');
// the other breeds: cat-2 to cat-8 and so on
for(const[s,n]of Object.entries({bear:5,bunny:6,cat:9,chick:5,dog:9,fish:8,frog:8,koala:4,lion:6,monkey:7,mouse:6,octopus:4,owl:8,panda:5,penguin:8,pig:5,turtle:6}))for(let i=2;i<=n;i++)SHELL.push('photos/'+s+'-'+i+'.webp');
// 'reload' and 'no-cache': never mix new files with old ones the browser still has lying around
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),same=u.origin===location.origin;
  if(same){
    // app files: use the network when online so updates arrive, fall back to the cache offline
    e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const copy=res.clone();caches.open(V).then(c=>c.put(r,copy));return res}).catch(()=>caches.match(r).then(m=>m||caches.match('index.html'))));
  }
});
