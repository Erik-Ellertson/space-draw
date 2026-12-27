/* Scribble Space: real things found in space. Loaded after stamps.js.
   Every one has a cartoon version, drawn here, and a realistic one: a see-through picture in space/ (where they come from: README, Credits).
   Rockets stand upright on the paper; their menu pictures lean over, so the thin ones are easier to see. */
(function(){
const SD=window.SD_STAMPS,RL=window.SD_REAL,{ST,def,OUT,LW,rng,starPath}=SD.kit,P=Math.PI;

/* ---------- little drawing kit: pictures as lists of [path, fill, line], measured in stamp radii ---------- */
const mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')};
const box=(x,y,w,h)=>`M${x} ${y}h${w}v${h}h${-w}z`,ball=(x,y,a,b)=>`M${x-a} ${y}a${a} ${b||a} 0 1 0 ${2*a} 0a${a} ${b||a} 0 1 0 ${-2*a} 0z`;
// a colour rounded like a tube: hw = half width, cx = middle
const tube=(col,hw,cx)=>c=>{if(SD.kit.flat())return col;const g=c.createLinearGradient((cx||0)-hw,0,(cx||0)+hw,0);g.addColorStop(0,mix(col,'#10143a',.16));g.addColorStop(.32,mix(col,'#ffffff',.5));g.addColorStop(1,mix(col,'#10143a',.3));return g};
const glowing=(x,y,q,a,b)=>c=>{const g=c.createRadialGradient(x,y,0,x,y,q);g.addColorStop(0,a);g.addColorStop(1,b);return g};
function pic(c,x,y,r,L,rot){c.save();c.translate(x,y);if(rot)c.rotate(rot);c.scale(r,r);const lw=LW(r)/r;
 for(const[d,f,o]of L){const p=typeof d==='string'?new Path2D(d):d;if(f){c.fillStyle=typeof f==='function'?f(c):f;c.fill(p)}
  if(o!==0){const q=o||{};c.strokeStyle=q.c||OUT;c.lineWidth=q.w||lw*(q.k||1);c.stroke(p)}}
 c.restore()}
const thin={k:.6};
/* id, label, group, how far the picture reaches (in radii), cartoon, options
   o.f: where a face goes, o.rf: where it goes on the realistic picture, o.ink: colour of its lines */
function thing(id,label,cat,e,draw,o){
 o=o||{};RL.addPhoto(id,{e,dark:o.dark});const f=(q,x,y,r)=>({f:[x+q[0]*r,y+q[1]*r,q[2]*r],ink:o.ink});
 def(id,label,cat,(c,x,y,r)=>{
  if(SD.kit.real()&&RL.photo(c,id,x,y,r))return f(o.rf||o.f,x,y,r);
  draw(c,x,y,r);return f(o.f,x,y,r)},Object.assign({th:.46/e},o.th?{th:o.th}:{},o.lean?{lean:o.lean,th:.49/((e+.72)*.707)}:{}))}

/* ---------- rockets ---------- */
const rocket=(id,l,L,f,rf)=>thing(id,l,'rockets',2.1,(c,x,y,r)=>pic(c,x,y,r,L),{f,rf:rf||[0,0,.3],lean:.8});
const W='#f2f4f8',K='#23262e',GREY='#aeb5c4',bells=(xs,y,s)=>xs.map(x=>[`M${x-s*.6} ${y}L${x+s*.6} ${y}L${x+s} ${y+s*1.7}L${x-s} ${y+s*1.7}z`,'#5b6272',thin]);
rocket('saturnv','Saturn V · carried people to the Moon',[
 ...bells([-.3,0,.3],1.74,.13),['M-.4 1.15L-.82 1.75L-.4 1.75z',K],['M.4 1.15L.82 1.75L.4 1.75z',K],
 [box(-.45,.42,.9,1.36),tube(W,.45)],[box(-.45,1.2,.3,.58),K,0],[box(.15,1.2,.3,.58),K,0],[box(-.45,.42,.22,.36),K,0],[box(.02,.42,.22,.36),K,0],[box(-.45,.42,.9,1.36),0],
 [box(-.45,-.62,.9,1.04),tube(W,.45)],[box(-.45,.24,.9,.18),K,0],['M-.45 -.62L-.31 -.86L.31 -.86L.45 -.62z',tube(W,.45)],
 [box(-.31,-1.34,.62,.48),tube(W,.31)],[box(-.31,-.98,.62,.12),K,0],[box(-.31,-1.34,.62,.1),K,0],['M-.31 -1.34L-.2 -1.52L.2 -1.52L.31 -1.34z',tube(W,.3)],['M-.2 -1.52L-.05 -1.76L.05 -1.76L.2 -1.52z',tube('#d5dae6',.2)],['M0 -1.76L0 -2.06',0]],[0,-.2,.38],[0,-.35,.26]);
rocket('shuttle','Space Shuttle · a rocket plane that came home',[
 ['M-.42 1.35L-.42 -1.35Q-.36 -1.86 0 -2.02Q.36 -1.86 .42 -1.35L.42 1.35Q0 1.6 -.42 1.35z',tube('#c8642e',.42)],
 ...[-1,1].flatMap(s=>[[`M${s*.62-.17} 1.62L${s*.62-.17} -1.05L${s*.62} -1.42L${s*.62+.17} -1.05L${s*.62+.17} 1.62L${s*.62+.25} 1.9L${s*.62-.25} 1.9z`,tube(W,.2,s*.62)],[box(s*.62-.17,-.6,.34,.08),K,0],[box(s*.62-.17,.5,.34,.08),K,0]]),
 ['M-.24 .2L-.95 1.3L-.95 1.52L-.24 1.5z',W],['M.24 .2L.95 1.3L.95 1.52L.24 1.5z',W],['M-.95 1.38L-.95 1.52L-.24 1.5L-.24 1.38z',K,0],['M.95 1.38L.95 1.52L.24 1.5L.24 1.38z',K,0],...bells([-.14,.14],1.56,.11),
 ['M-.27 1.6L-.27 -.4Q-.24 -.95 0 -1.08Q.24 -.95 .27 -.4L.27 1.6z',tube(W,.27)],['M-.17 -.66L.17 -.66L.12 -.82L-.12 -.82z',K,thin],['M-.06 .95L.06 .95L.06 1.72L-.06 1.72z','#d5dae6',thin],['M0 -.3L0 .85',0,thin]],[0,.12,.27],[.1,.1,.3]);
rocket('sls','SLS · the Artemis Moon rocket',[
 ...bells([-.26,0,.26],1.62,.12),[box(-.4,-.72,.8,2.36),tube('#e07b2f',.4)],['M-.4 -.72L-.24 -1.1L.24 -1.1L.4 -.72z',tube('#eab171',.4)],[box(-.24,-1.4,.48,.3),tube(W,.24)],['M-.24 -1.4L-.07 -1.66L.07 -1.66L.24 -1.4z',tube(W,.24)],['M0 -1.66L0 -2.06',0],['M-.4 .1L.4 .1M-.4 .9L.4 .9',0,{k:.5}],
 ...[-1,1].flatMap(s=>[[`M${s*.62-.2} 1.86L${s*.62-.2} -.32L${s*.62} -.72L${s*.62+.2} -.32L${s*.62+.2} 1.86z`,tube(W,.2,s*.62)],[box(s*.62-.06,.1,.12,.62),'#e8452c',0],[box(s*.62-.2,1.1,.4,.08),K,0],[box(s*.62-.2,-.2,.4,.08),K,0]])],[0,-.22,.34],[0,-.2,.22]);
rocket('falcon9','Falcon 9 · lands on its own legs to fly again',[
 ...bells([-.2,0,.2],1.76,.1),[box(-.33,-.32,.66,2.1),tube(W,.33)],[box(-.33,-.78,.66,.46),K],[box(-.33,-1.4,.66,.62),tube(W,.33)],['M-.33 -1.4L-.38 -1.5L-.38 -1.66Q-.3 -1.98 0 -2.05Q.3 -1.98 .38 -1.66L.38 -1.5L.33 -1.4z',tube(W,.38)],[box(-.12,-1.86,.24,.14),K,thin],
 ['M-.33 .95L-.52 1.5L-.62 1.9L-.33 1.66z',K],['M.33 .95L.52 1.5L.62 1.9L.33 1.66z',K],[box(-.62,-.66,.27,.1),GREY,thin],[box(.35,-.66,.27,.1),GREY,thin]],[0,.25,.32],[0,.1,.2]);
rocket('starship','Starship · the biggest rocket ever flown',[
 ...bells([-.32,-.11,.11,.32],1.8,.09),[box(-.46,-.12,.92,1.94),tube('#c3cad6',.46)],['M-.46 .3L.46 .3M-.46 .75L.46 .75M-.46 1.2L.46 1.2',0,{k:.45,c:'#7d879a'}],[box(-.46,-.24,.92,.12),K],
 ['M-.42 -.95L-.78 -.62L-.78 -.3L-.42 -.24z',K],['M.42 -.95L.78 -.62L.78 -.3L.42 -.24z',K],['M-.36 -1.7L-.66 -1.4L-.62 -1.2L-.42 -1.2z',K],['M.36 -1.7L.66 -1.4L.62 -1.2L.42 -1.2z',K],
 ['M-.46 -.24L-.46 -1.25Q-.4 -1.86 0 -2.08Q.4 -1.86 .46 -1.25L.46 -.24z',tube('#c3cad6',.46)],['M-.46 -.24L-.46 -1.25Q-.4 -1.86 0 -2.08Q-.1 -1.6 -.1 -.24z',K,0],['M-.46 -.24L-.46 -1.25Q-.4 -1.86 0 -2.08Q.4 -1.86 .46 -1.25L.46 -.24z',0],[box(-.74,-.02,.26,.1),GREY,thin],[box(.48,-.02,.26,.1),GREY,thin]],[0,.72,.4],[0,.7,.26]);
rocket('soyuz','Soyuz · has flown people to space since 1967',[
 ...bells([-.66,-.4,.4,.66],1.74,.09),[box(-.27,-.9,.54,2.3),tube('#9fb09f',.27)],['M-.27 0L-.86 1.36L-.86 1.76L-.3 1.76L-.2 .1z',tube('#9fb09f',.4,-.55)],['M.27 0L.86 1.36L.86 1.76L.3 1.76L.2 .1z',tube('#8c9d8d',.4,.55)],['M0 -.05L-.3 1.36L-.3 1.8L.3 1.8L.3 1.36z',tube('#adbcab',.3)],
 [box(-.86,1.52,.56,.24),'#e07b2f',thin],[box(.3,1.52,.56,.24),'#e07b2f',thin],[box(-.3,1.54,.6,.26),'#e07b2f',thin],
 [box(-.3,-1.35,.6,.5),tube(W,.3)],[box(-.3,-.95,.6,.13),'#e07b2f',thin],['M-.3 -1.35L-.3 -1.52L-.12 -1.76L.12 -1.76L.3 -1.52L.3 -1.35z',tube(W,.3)],['M0 -1.76L0 -2.08',0],['M-.08 -1.92L.08 -1.92',0]],[0,-.45,.27],[0,-.5,.22]);
rocket('ariane5','Ariane 5 · launched the Webb telescope',[
 ...bells([0],1.72,.16),[box(-.44,-.35,.88,2.08),tube('#ead9b5',.44)],['M-.44 -.35L-.44 -1.3Q-.38 -1.86 0 -2.05Q.38 -1.86 .44 -1.3L.44 -.35z',tube(W,.44)],[box(-.44,-.45,.88,.12),GREY,thin],[box(-.17,-1.2,.34,.22),'#3557d6',thin],
 ...[-1,1].flatMap(s=>[[`M${s*.7-.24} 1.78L${s*.7-.24} -.12Q${s*.7-.2} -.5 ${s*.7} -.62Q${s*.7+.2} -.5 ${s*.7+.24} -.12L${s*.7+.24} 1.78z`,tube(W,.24,s*.7)],['M'+(s*.7-.24)+' .5h.48M'+(s*.7-.24)+' 1.2h.48',0,thin],...bells([s*.7],1.78,.13)])],[0,.35,.38],[0,.2,.3]);
rocket('jupiterc',"Juno I · launched America's first satellite",[
 ...bells([0],1.72,.18),['M-.36 1.05L-.82 1.55L-.82 1.86L-.36 1.7z',W],['M.36 1.05L.82 1.55L.82 1.86L.36 1.7z',W],[box(-.36,-.85,.72,2.6),tube(W,.36)],[box(-.36,1.1,.36,.65),K,0],['M-.36 -.35L.36 .2L.36 .36L-.36 -.19z',K,0],[box(-.36,-.45,.72,.09),K,0],[box(-.36,.5,.72,.09),K,0],[box(-.36,-.85,.72,2.6),0],
 ['M-.36 -.85L-.17 -1.35L.17 -1.35L.36 -.85z',tube(W,.36)],[box(-.17,-1.66,.34,.31),tube(GREY,.17)],['M-.05 -1.66L-.05 -1.9L0 -2.08L.05 -1.9L.05 -1.66z',W]],[0,.85,.34],[0,.4,.26]);

/* ---------- spacecraft: satellites, telescopes, stations, landers ---------- */
const craft=(id,l,e,L,f,rf,o)=>thing(id,l,'craft',e,(c,x,y,r)=>pic(c,x,y,r,L,o&&o.rot),Object.assign({f,rf},o));
// a solar panel with its lines
const panel=(x,y,w,h,n,col,m)=>[[box(x,y,w,h),col],[Array.from({length:n-1},(_,i)=>`M${x+(i+1)*w/n} ${y}v${h}`).join('')+Array.from({length:(m||2)-1},(_,i)=>`M${x} ${y+(i+1)*h/(m||2)}h${w}`).join(''),0,{k:.4,c:'rgba(255,255,255,.55)'}]];
const GOLD='#f0bf4c',BLUE='#3b62d8',BRONZE='#b5703a';
craft('iss','International Space Station · people live on board',1.7,[
 ...[-1.62,-1.12,.76,1.26].flatMap(x=>[...panel(x,-1.12,.36,.98,2,'#d59a3c',5),...panel(x,.14,.36,.98,2,'#d59a3c',5)]),
 [box(-1.6,-.08,3.2,.16),tube('#cfd5e2',1.6)],['M-1.3 -.08l.2 .16l.2 -.16l.2 .16M.7 .08l.2 -.16l.2 .16l.2 -.16',0,{k:.5}],
 [box(-.62,.16,.26,.6),'#e9ecf4',thin],[box(.36,.16,.26,.6),'#e9ecf4',thin],['M-.2 -.72Q0 -.86 .2 -.72L.2 .86Q0 1 -.2 .86z',tube(W,.2)],['M-.2 -.38L.2 -.38M-.2 .46L.2 .46',0,thin],['M-.55 .5Q-.62 .34 -.55 .2L.55 .2Q.62 .34 .55 .5z',tube('#dfe4ef',.55)],[ball(0,.02,.3),'#eef1f8']],[0,.02,.3],[0,0,.32]);
craft('hubble','Hubble Space Telescope · looking deep since 1990',1.7,[
 ...panel(-1.62,-.2,1.1,.62,4,GOLD,2),...panel(.52,-.2,1.1,.62,4,GOLD,2),['M-.52 .1h-.1M.52 .1h.1',0],
 ['M-.4 -1.25L.4 -1.25L.4 .2L.52 .3L.52 1.3Q0 1.46 -.52 1.3L-.52 .3L-.4 .2z',tube('#c8d0de',.5)],['M-.4 .2Q0 .32 .4 .2M-.4 -.75Q0 -.63 .4 -.75M-.52 .8Q0 .94 .52 .8',0,thin],[ball(0,-1.25,.4,.13),'#101430'],['M-.4 -1.27L-.62 -1.62Q-.2 -1.86 .24 -1.6L.4 -1.27Q0 -1.44 -.4 -1.27z','#e4e8f1']],[0,-.24,.36],[.1,-.2,.36],{rot:.5});
{const h=(x,y,s)=>'M'+[0,1,2,3,4,5].map(i=>`${(x+Math.cos(i*P/3)*s).toFixed(3)} ${(y+Math.sin(i*P/3)*s).toFixed(3)}`).join('L')+'z',M=[];
 for(let q=-2;q<=2;q++)for(let t=-2;t<=2;t++){if(Math.abs(q+t)>2||(!q&&!t))continue;M.push([h(q*.33,-.42+(t+q/2)*.381,.215),'#ffcf4a',thin])}
 craft('jwst','Webb Space Telescope · sees the first galaxies',1.7,[
  ['M-1.62 .72L-.2 .22L1.62 .62L.5 1.36L-.9 1.34z','#e9c6d8'],['M-1.56 .56L-.2 .1L1.58 .46L.5 1.18L-.9 1.16z','#cfd3ee'],['M-1.5 .4L-.2 -.04L1.52 .3L.5 1L-.9 1z','#eef0fb'],
  ['M-.2 .5L0 .1L.2 .5z',GREY],...M,[h(0,-.42,.2),'#4c5165',thin],['M-.75 -1.05L0 -.62L.75 -1.05M0 .55L0 -.4',0,{k:.8,c:'#4c5165'}],[ball(0,-.45,.1),'#2a2e42',thin]],[0,-.42,.46],[0,-.5,.48])}
craft('voyager','Voyager · the farthest thing people ever sent out',1.7,[
 ['M.2 .1L1.5 -1.45',0,{k:1.4,c:'#8d95a8'}],['M.2 .1L1.5 -1.45',0,{k:.5}],['M-.4 .4L-1.45 1.05',0,{k:1.4}],[ball(-1.45,1.05,.17),'#5b6272'],['M.4 .4L1.05 .8',0,{k:1.4}],[box(.95,.62,.5,.36),GREY],[ball(1.45,.8,.13),K,thin],
 ['M-.62 .18L.62 .18L.52 .68L-.52 .68z',GOLD],['M-.3 .18L-.26 .68M0 .18V.68M.3 .18L.26 .68',0,thin],['M-1.15 -.62Q-.9 .2 0 .2Q.9 .2 1.15 -.62z',tube(W,1.15)],[ball(0,-.62,1.15,.3),'#dbe1ee'],['M-.5 -.5L0 -1.05L.5 -.5M0 -1.05V-.42',0,thin],[ball(0,-1.08,.1),W,thin]],[0,-.12,.4],[-.7,-.2,.4]);
craft('cassini','Cassini · 13 years around Saturn',1.6,[
 ['M-.35 0L-1.35 -.95',0,{k:2.4,c:GOLD}],['M-.42 .08L-1.42 -.87M-.28 -.08L-1.28 -1.03',0,thin],['M.4 .5L1.35 .2',0],[box(-.75,.7,.35,.3),GREY],[box(.4,.8,.36,.28),GREY],
 ['M-.45 -.3L.45 -.3L.52 1.2L.3 1.45L-.3 1.45L-.52 1.2z',tube(GOLD,.5)],['M-.48 .15L.1 .3L.48 .1M-.5 .7L-.1 .55L.5 .8M-.2 1.2L.3 1.05',0,{k:.5,c:'#a8742a'}],
 ['M-.85 -.72Q-.6 -.2 0 -.2Q.6 -.2 .85 -.72z',tube(W,.85)],[ball(0,-.72,.85,.23),'#dbe1ee'],['M-.3 -.66L0 -1.12L.3 -.66',0,thin],[ball(0,-1.14,.09),W,thin]],[0,.42,.42],[.15,.35,.36]);
{const arm=a=>{const k=[[.42,-.24,.52,.48],[1.0,-.22,.6,.44]].map(([x,y,w,h])=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]),R=(p)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)].map(v=>v.toFixed(3)).join(' ');
  return k.flatMap(q=>[['M'+q.map(R).join('L')+'z',BLUE],[[.25,.5,.75].map(t=>'M'+R([q[0][0]+(q[1][0]-q[0][0])*t,q[0][1]])+'L'+R([q[0][0]+(q[1][0]-q[0][0])*t,q[2][1]])).join('')+'M'+R([q[0][0],0])+'L'+R([q[1][0],0]),0,{k:.4,c:'rgba(255,255,255,.55)'}]])};
 craft('juno','Juno · flies around Jupiter',1.7,[...arm(-P/2),...arm(P/6),...arm(P*5/6),['M-.5 0L-.25 -.43L.25 -.43L.5 0L.25 .43L-.25 .43z',tube(GOLD,.5)],[ball(0,0,.36),tube(W,.36)]],[0,0,.36],[-.35,.02,.32],{th:.27})}
craft('parker','Parker Solar Probe · flies through the edge of the Sun',1.6,[
 ['M.2 .2L1.45 .75',0,{k:1.2}],[ball(1.45,.75,.08),K,thin],['M-.1 -.45L.75 -1.05L.95 -.78L.1 -.2z',BLUE],['M-.1 .45L.55 1.15L.8 .92L.15 .25z',BLUE],
 ['M-.75 -.55L.35 -.4L.6 0L.35 .4L-.75 .55z',tube('#aab2c4',.7)],['M-.3 -.49V.49M.1 -.43V.43',0,thin],['M-1.12 -.95Q-1.3 0 -1.12 .95L-.82 .85Q-.96 0 -.82 -.85z',tube(W,.2,-1)],['M-.82 -.85Q-.96 0 -.82 .85L-.72 .8Q-.84 0 -.72 -.8z',K,thin]],[-.2,0,.38],[-.5,.05,.32]);
craft('tdrs','Relay satellite (TDRS) · passes messages to astronauts',1.7,[
 ...panel(-1.66,.3,.95,.42,4,BLUE,2),...panel(.71,.3,.95,.42,4,BLUE,2),['M-.71 .5L.71 .5',0],['M0 .3L.55 -.9',0],
 ['M-.3 .3L-.75 -.35M.3 .3L.62 -.1',0],[ball(-.8,-.55,.62,.34),W],[ball(-.8,-.55,.34,.18),'#dbe1ee',thin],['M-.8 -.55V-.95',0,thin],[ball(.72,-.25,.62,.34),W],[ball(.72,-.25,.34,.18),'#dbe1ee',thin],['M.72 -.25V-.65',0,thin],
 [box(-.36,.12,.72,.78),tube(GOLD,.36)],['M-.12 .9L-.2 1.15L.2 1.15L.12 .9z',GREY,thin]],[0,.5,.34],[0,.2,.3]);
craft('skylab',"Skylab · America's first space station",1.7,[
 ...[0,1,2,3].map(i=>{const a=i*P/2+.5,q=(p,w)=>[-.55+Math.cos(a)*p-Math.sin(a)*w,-.5+(Math.sin(a)*p+Math.cos(a)*w)].map(v=>v.toFixed(2)).join(' ');return['M'+[q(.2,-.13),q(1.05,-.13),q(1.05,.13),q(.2,.13)].join('L')+'z',BLUE]}),
 ['M-.3 -.42L1.35 -.42Q1.55 .1 1.35 .62L-.3 .62z',W],[box(.05,-.42,.3,1.04),K,0],[box(.72,-.42,.3,1.04),K,0],['M-.3 -.42L1.35 -.42Q1.55 .1 1.35 .62L-.3 .62z',0],['M-.3 -.42L-.72 -.22L-.72 .42L-.3 .62z',GREY],[box(-1.2,-.18,.48,.56),K],['M-1.2 -.1L-1.45 -.24V.44L-1.2 .3z',W],[ball(-.55,-.5,.24),GOLD]],[.53,.1,.42],[.45,.1,.36],{th:.27});
craft('gemini','Gemini · a small ship for two astronauts',1.6,[
 ['M-.98 1.45L-.68 .25L.68 .25L.98 1.45Q0 1.66 -.98 1.45z',tube(W,.98)],['M-.86 .95Q0 1.12 .86 .95',0,thin],['M-.68 .25L-.32 -.85L.32 -.85L.68 .25Q0 .42 -.68 .25z',tube('#343844',.68)],['M-.32 -.85L-.26 -1.4L.26 -1.4L.32 -.85z',tube('#343844',.32)],[box(-.26,-1.5,.52,.13),W],['M-.36 -.3L-.1 -.3L-.12 -.02L-.42 -.02z','#9fd8f2',thin],['M.36 -.3L.1 -.3L.12 -.02L.42 -.02z','#9fd8f2',thin]],[0,.72,.46],[.05,.6,.46],{rot:.25});
craft('lm','Apollo Lunar Module · the first Moon lander',1.6,[
 ['M-.7 .6L-1.35 1.38M.7 .6L1.35 1.38M-.55 .9L-1.2 1.1M.55 .9L1.2 1.1',0,{k:1.6,c:'#a8742a'}],['M-.7 .6L-1.35 1.38M.7 .6L1.35 1.38',0,{k:.7}],[ball(-1.36,1.42,.26,.09),GOLD],[ball(1.36,1.42,.26,.09),GOLD],['M-.18 1L.18 1L.3 1.32L-.3 1.32z','#5b6272'],
 ['M-.85 .35L-.6 .2L.6 .2L.85 .35L.85 .85L.6 1.02L-.6 1.02L-.85 .85z',tube(GOLD,.85)],['M-.4 .2V1.02M.4 .2V1.02',0,thin],['M-.12 .25L-.12 1.3M.12 .25L.12 1.3M-.12 .5h.24M-.12 .75h.24M-.12 1h.24M-.12 1.2h.24',0,thin],
 ['M-.72 .15L-.88 -.4L-.6 -.95L-.2 -1.12L.3 -1.1L.72 -.8L.86 -.3L.68 .15z',tube('#c9cfdb',.86)],['M-.55 -.42L-.2 -.42L-.3 -.72z','#26304f',thin],['M.55 -.42L.2 -.42L.3 -.72z','#26304f',thin],[box(-.17,-.28,.34,.4),'#aab2c4',thin],['M.55 -.92L.78 -1.3',0],[ball(.8,-1.32,.2,.12),W],['M-.45 -1.02L-.45 -1.5',0]],[0,-.35,.52],[0,-.45,.5]);
craft('percy','Perseverance · a rover driving on Mars',1.6,[
 ['M-.95 .75L-.5 .3L.2 .35L.95 .75M-.5 .3L.1 .85',0,{k:1.8,c:'#8d95a8'}],['M-.95 .75L-.5 .3L.2 .35L.95 .75',0,{k:.7}],
 ['M.9 .05L1.35 -.3L1.42 .3',0,{k:1.8,c:'#8d95a8'}],['M.9 .05L1.35 -.3L1.42 .3',0,{k:.7}],[box(1.26,.26,.32,.26),K],
 ['M-1.25 -.65L-.95 -.72L-.9 .1L-1.15 .1z',K],['M-1 -.2L1 -.2L.9 .38L-.9 .38z',tube(W,1)],['M-1.05 -.32L1.05 -.32L1 -.14L-1 -.14z','#d8dde8'],['M.45 -.32L.45 -.95',0,{k:2.4,c:'#cfd5e2'}],['M.4 -.32V-.95M.5 -.32V-.95',0,thin],[box(.12,-1.36,.7,.42),W],[ball(.32,-1.15,.13),'#26304f',thin],[ball(.62,-1.15,.1),'#26304f',thin],[ball(-.35,-.5,.26,.1),GOLD,thin],
 ...[-.98,.06,1.0].flatMap(x=>[[ball(x,.95,.36),'#3a3f4d'],[ball(x,.95,.17),'#aab2c4',thin]])],[-.15,.05,.36],[0,-.1,.34]);
craft('ingenuity','Ingenuity · the first helicopter on Mars',1.6,[
 ['M-.3 .45L-1.05 1.4M.3 .45L1.05 1.4M-.2 .5L-.5 1.2M.2 .5L.5 1.2',0,{k:1.3}],[ball(-1.08,1.42,.13,.06),GREY,thin],[ball(1.08,1.42,.13,.06),GREY,thin],['M0 -1.1V.2',0,{k:2.2,c:GREY}],['M-.04 -1.1V.2M.04 -1.1V.2',0,thin],
 ['M-1.55 -.42Q-.9 -.62 0 -.46Q.9 -.62 1.55 -.42Q.9 -.32 0 -.38Q-.9 -.32 -1.55 -.42z',K],['M-1.55 -.82Q-.9 -1 0 -.86Q.9 -1 1.55 -.82Q.9 -.72 0 -.78Q-.9 -.72 -1.55 -.82z','#3a3f4d'],...panel(-.42,-1.24,.84,.18,4,BLUE,1),[box(-.42,.02,.84,.68),tube('#d8b36a',.42)]],[0,.36,.38],[0,.35,.36]);
craft('astronaut','Astronaut · a spacesuit is a tiny spaceship',1.6,[
 [box(-.66,-.68,1.32,1.15),GREY],['M-.5 -.42L-1.18 -.12Q-1.42 -.02 -1.36 .2Q-1.24 .4 -1.02 .28L-.45 .1z',tube(W,.5,-.9)],['M.5 -.42L1.18 -.86Q1.4 -1 1.52 -.8Q1.6 -.6 1.4 -.46L.5 .12z',tube(W,.5,.95)],[ball(-1.3,.12,.17),'#cfd5e2'],[ball(1.45,-.72,.17),'#cfd5e2'],
 ['M-.5 .4L-.62 1.3L-.72 1.52L-.12 1.52L-.06 .7z',tube(W,.32,-.35)],['M.5 .4L.62 1.3L.72 1.52L.12 1.52L.06 .7z',tube(W,.32,.35)],['M-.62 1.26h.5M.62 1.26h-.5',0,thin],
 ['M-.52 -.5L.52 -.5L.56 .6Q0 .86 -.56 .6z',tube(W,.55)],[box(-.28,-.18,.56,.34),'#cfd5e2',thin],[ball(-.14,0,.06),'#e8452c',thin],[ball(.06,0,.06),'#4aa8ff',thin],['M-.55 .42Q0 .62 .55 .42',0,thin],
 [ball(0,-.95,.56),tube(W,.56)],[ball(0,-.92,.42,.38),c=>{const g=c.createLinearGradient(-.3,-1.2,.3,-.6);g.addColorStop(0,'#ffe28a');g.addColorStop(1,'#d98a2c');return g}],['M-.26 -1.08Q-.18 -1.2 -.02 -1.2',0,{c:'rgba(255,255,255,.85)'}]],[0,-.9,.4],[.02,-1.2,.27]);

/* ---------- galaxies ---------- */
const galaxy=(id,l,e,draw,f,o)=>thing(id,l,'galaxies',e,draw,Object.assign({f:f||[0,0,.42]},o));
/* o: arms, turn (how far they wind), sq (how much it is tipped away from us), rot, cols (inside to outside), glow, w (arm width), bar (length of a straight middle), core */
function spiral(c,x,y,r,o){c.save();c.translate(x,y);c.rotate(o.rot||0);c.scale(1,o.sq||1);const R=r*(o.R||1.45);
 const g=c.createRadialGradient(0,0,0,0,0,R*1.1);g.addColorStop(0,`rgba(${o.glow},.75)`);g.addColorStop(.7,`rgba(${o.glow},.35)`);g.addColorStop(1,`rgba(${o.glow},0)`);c.fillStyle=g;c.beginPath();c.arc(0,0,R*1.1,0,7);c.fill();
 const n=o.arms||2,t0=o.bar?.32:0,st=170;
 for(const pass of[0,1])for(let a=0;a<n;a++)for(let i=0;i<=st;i++){const t=i/st,an=a*2*P/n+t*(o.turn||3.2)*P,d=(t0+(1-t0)*t)*R*.94,w=r*((o.w||.2)*(1-t*.72))*(pass?.55:1);c.globalAlpha=pass?.95:.55;c.fillStyle=pass?o.cols[Math.min(o.cols.length-1,t*o.cols.length|0)]:o.dust||'#7a4fc4';c.beginPath();c.arc(Math.cos(an)*d,Math.sin(an)*d,Math.max(.6,w),0,7);c.fill()}
 c.globalAlpha=1;const Q=rng(o.seed||7);for(let i=0;i<46;i++){const a=Q()*6.283,d=Math.sqrt(Q())*R,s=r*(.015+Q()*.03);c.fillStyle=['#fff','#ffd9ec','#cfe4ff'][i%3];c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,s,0,7);c.fill()}
 if(o.bar){c.lineCap='round';c.lineWidth=r*.3;c.strokeStyle='#ffdf9a';c.beginPath();c.moveTo(-R*t0,0);c.lineTo(R*t0,0);c.stroke()}
 const k=c.createRadialGradient(0,0,0,0,0,r*(o.core||.46));k.addColorStop(0,'#fffbe0');k.addColorStop(.6,'#ffe49a');k.addColorStop(1,'rgba(255,214,130,0)');c.fillStyle=k;c.beginPath();c.arc(0,0,r*(o.core||.46),0,7);c.fill();c.restore()}
galaxy('milkyway','Milky Way · our own galaxy, we live in here',1.6,(c,x,y,r)=>spiral(c,x,y,r,{arms:4,turn:1.5,bar:1,cols:['#cfe0ff','#9cc3ff','#7aa2f0'],glow:'92,120,210',rot:-.7,w:.17,dust:'#4257a8',seed:3}));
galaxy('andromeda','Andromeda · the nearest big galaxy, coming our way',1.7,(c,x,y,r)=>spiral(c,x,y,r,{arms:2,turn:3.6,sq:.36,rot:.6,cols:['#ffd9a8','#d7b7ff','#9db8ff'],glow:'150,120,220',w:.19,R:1.65,seed:5}));
galaxy('whirlpool','Whirlpool Galaxy · pulling on its little neighbour',1.7,(c,x,y,r)=>{spiral(c,x-r*.3,y+r*.1,r,{arms:2,turn:2.9,cols:['#ffc9d8','#a9b8ff','#7fd0ff'],glow:'120,110,210',R:1.25,w:.2,seed:9});const g=c.createRadialGradient(x+r*1.3,y-r*.55,0,x+r*1.3,y-r*.55,r*.42);g.addColorStop(0,'#fff4c8');g.addColorStop(.5,'#ffc873');g.addColorStop(1,'rgba(255,170,90,0)');c.fillStyle=g;c.beginPath();c.arc(x+r*1.3,y-r*.55,r*.42,0,7);c.fill()},[-.3,.1,.4],{rf:[-.5,.15,.36]});
galaxy('sombrero','Sombrero Galaxy · looks like a big hat',1.7,(c,x,y,r)=>pic(c,x,y,r,[[ball(0,0,1.7,.95),glowing(0,0,1.6,'rgba(255,236,190,.95)','rgba(255,214,150,0)'),0],[ball(0,0,1.5,.32),glowing(0,0,1.5,'#fffbe6','#e8b878'),0],['M-1.5 .02Q0 .52 1.5 .02Q0 .3 -1.5 .02z','#7a4a34',0],[ball(0,-.08,.6,.46),glowing(0,-.08,.6,'#ffffff','rgba(255,240,200,.1)'),0],['M-1.5 .02Q0 .52 1.5 .02Q0 .3 -1.5 .02z','#7a4a34',0]],.06),[0,-.12,.44],{rf:[0,-.05,.42]});
galaxy('pinwheel','Pinwheel Galaxy · twice as wide as our Milky Way',1.6,(c,x,y,r)=>spiral(c,x,y,r,{arms:5,turn:1.25,cols:['#ffe0c0','#9ed0ff','#74b4ff','#ff9fd6'],glow:'96,140,220',rot:.4,w:.16,dust:'#3e63ad',seed:11}));
galaxy('ngc1300','NGC 1300 · a galaxy with a long straight bar',1.7,(c,x,y,r)=>spiral(c,x,y,r,{arms:2,turn:1.15,bar:1,sq:.68,rot:.3,cols:['#ffe3b0','#bcd0ff','#86b0ff'],glow:'110,120,200',R:1.6,w:.22,dust:'#5562b8',seed:13}));
galaxy('hoag',"Hoag's Object · a ring of stars around a golden ball",1.6,(c,x,y,r)=>{c.save();c.translate(x,y);c.lineWidth=r*.5;c.strokeStyle='rgba(90,130,230,.45)';c.beginPath();c.arc(0,0,r*1.12,0,7);c.stroke();const Q=rng(17);for(let i=0;i<150;i++){const a=Q()*6.283,d=r*(1.12+(Q()+Q()-1)*.27),s=r*(.025+Q()*.06);c.fillStyle=['#8fc0ff','#cfe6ff','#ffffff','#ff9fd6'][Q()*3.3|0];c.beginPath();c.arc(Math.cos(a)*d,Math.sin(a)*d,s,0,7);c.fill()}
 const g=c.createRadialGradient(0,0,0,0,0,r*.56);g.addColorStop(0,'#fffbe0');g.addColorStop(.55,'#ffd257');g.addColorStop(1,'rgba(255,190,60,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,r*.56,0,7);c.fill();c.restore()},[0,0,.42],{rf:[0,.02,.4]});
/* black holes. The first one is in stamps.js already; here it only gets its realistic picture */
RL.addPhoto('blackhole',{e:1.8,dark:true});
{const d0=ST.blackhole.draw;ST.blackhole.draw=(c,x,y,r)=>SD.kit.real()&&RL.photo(c,'blackhole',x,y,r)?{f:[x,y-r*.02,r*.34],ink:'#fff'}:d0(c,x,y,r)}
const donut=(spots)=>(c,x,y,r)=>pic(c,x,y,r,[[ball(0,0,1.5),glowing(0,0,1.5,'rgba(255,120,30,.75)','rgba(200,40,10,0)'),0],[ball(0,0,1.1),'#e8501c'],[ball(0,0,.88),'#ff9a2e',0],...spots.map(([a,s])=>[ball(Math.cos(a)*.72,Math.sin(a)*.72,s),glowing(Math.cos(a)*.72,Math.sin(a)*.72,s,'#fff6b8','rgba(255,220,90,0)'),0]),[ball(0,0,.44),'#120610']]);
galaxy('m87','M87* · the first black hole ever photographed',1.6,donut([[1.2,.42],[1.9,.45],[2.6,.3],[.5,.3]]),[0,0,.42],{ink:'#fff',dark:true,rf:[0,-.05,.42]});
galaxy('sgra','Sagittarius A* · the black hole in the middle of our galaxy',1.6,donut([[-1,.4],[.9,.42],[3.1,.36]]),[0,0,.42],{ink:'#fff',dark:true,rf:[0,-.05,.42]});

/* ---------- nebulae: clouds of gas, where stars are born and what they leave behind ---------- */
const nebula=(id,l,e,draw,f,o)=>thing(id,l,'nebulae',e,draw,Object.assign({f:f||[0,0,.5]},o));
// a soft heap of puffs. L: [x, y, size, colour]
function puffs(c,x,y,r,L,a){c.save();for(const[px,py,s,col]of L){const g=c.createRadialGradient(x+px*r,y+py*r,0,x+px*r,y+py*r,s*r);g.addColorStop(0,col);g.addColorStop(.55,col+'c0');g.addColorStop(1,col+'00');c.globalAlpha=a||1;c.fillStyle=g;c.beginPath();c.arc(x+px*r,y+py*r,s*r,0,7);c.fill()}c.restore()}
function twinkles(c,x,y,r,seed,n,k){const Q=rng(seed);for(let i=0;i<n;i++){const a=Q()*6.283,d=Math.sqrt(Q())*r*(k||1.3),s=r*(.04+Q()*.07);starPath(c,x+Math.cos(a)*d,y+Math.sin(a)*d,s,s*.3,4);c.fillStyle=['#fff','#fff3c0','#cfe6ff'][i%3];c.fill()}}
nebula('orionneb','Orion Nebula · a nursery for baby stars',1.6,(c,x,y,r)=>{puffs(c,x,y,r,[[-.6,-.3,.95,'#7a4fd6'],[.6,-.45,.9,'#d6508f'],[.55,.55,1,'#c8472f'],[-.55,.6,.95,'#b03a8c'],[-.75,-.8,.5,'#ff7fc0'],[0,0,.95,'#ff8fc8'],[-.15,-.1,.5,'#fff0f6']]);twinkles(c,x,y,r,21,16)},0,{rf:[-.1,-.05,.45]});
nebula('crabneb','Crab Nebula · a star that blew up in the year 1054',1.6,(c,x,y,r)=>{puffs(c,x,y,r,[[-.5,.3,1,'#2f9f7c'],[.5,-.3,1,'#d8692f'],[.3,.5,.85,'#c8472f'],[-.3,-.5,.85,'#e08a3c'],[0,0,.95,'#5fb8ff'],[0,0,.5,'#d8f0ff']]);const Q=rng(23);c.lineCap='round';for(let i=0;i<34;i++){let a=Q()*6.283,d=r*(.25+Q()*.35),px=x+Math.cos(a)*d*1.1,py=y+Math.sin(a)*d;c.beginPath();c.moveTo(px,py);for(let k=0;k<4;k++){a+=(Q()-.5)*1.3;px+=Math.cos(a)*r*.2;py+=Math.sin(a)*r*.18;c.lineTo(px,py)}c.lineWidth=r*(.02+Q()*.035);c.strokeStyle=['#ffd08a','#ff8a4c','#9ff0c0','#fff2d0'][i%4];c.stroke()}});
nebula('helix','Helix Nebula · the "Eye" in space',1.6,(c,x,y,r)=>pic(c,x,y,r,[[ball(0,0,1.6,1.4),glowing(0,0,1.6,'rgba(230,90,40,1)','rgba(170,40,20,0)'),0],[ball(0,0,1.12,.98),'#f08a3a',0],[ball(0,0,.95,.82),'#ffd27a',0],[ball(0,0,.78,.66),glowing(0,0,.8,'#2f6fd0','#9fd8ff'),0],[ball(0,0,.07),'#fff',0]],-.4),[0,0,.52]);
nebula('ringneb','Ring Nebula · the last breath of a star like our Sun',1.6,(c,x,y,r)=>{const Q=rng(27);c.save();c.lineCap='round';for(let i=0;i<60;i++){const a=i/60*6.283+Q()*.06,d=1.05+Q()*.4;c.strokeStyle=i%2?'rgba(255,120,90,.7)':'rgba(190,110,230,.6)';c.lineWidth=r*.035;c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r*.8);c.lineTo(x+Math.cos(a)*r*d,y+Math.sin(a)*r*d*.85);c.stroke()}c.restore();pic(c,x,y,r,[[ball(0,0,1.12,.92),'#ff7a4c',0],[ball(0,0,.96,.78),'#ffc27a',0],[ball(0,0,.8,.64),'#dff2e0',0],[ball(0,0,.66,.52),glowing(0,0,.66,'#2456c8','#6fc0ff'),0],[ball(0,0,.06),'#fff',0]])},[0,0,.46]);
nebula('catseye',"Cat's Eye Nebula · glowing bubbles around a dying star",1.6,(c,x,y,r)=>pic(c,x,y,r,[[ball(0,0,1.5,1.35),glowing(0,0,1.5,'rgba(230,40,90,1)','rgba(150,10,50,0)'),0],['M-.9 -1.15Q0 -1.6 .75 -1.2M-.75 1.2Q0 1.6 .9 1.15',0,{w:.13,c:'#6dff9a'}],[ball(0,0,1.08,.78),'#ff4a7a',{w:.06,c:'#ffb0c8'}],[ball(0,-.02,.52,1.12),'rgba(140,90,255,.75)',{w:.06,c:'#cfc0ff'}],[ball(0,0,.52,.52),'#7fb0ff',0],[ball(0,0,.16),'#ffffff',0]],.5),[0,0,.5]);
nebula('butterfly','Butterfly Nebula · two wings of hot gas',1.6,(c,x,y,r)=>pic(c,x,y,r,[...[1,-1].flatMap(s=>[[`M0 0Q${s*.35} ${-s*1.3} ${s*1.35} ${-s*1.05}Q${s*1.05} ${-s*.55} ${s*1.5} ${-s*.1}Q${s*1.0} ${s*.1} ${s*1.05} ${s*.6}Q${s*.5} ${s*.6} 0 0z`,glowing(0,0,1.6,'#d9b8ff','#ff6a4c'),0],[`M0 0Q${s*.4} ${-s*.85} ${s*1.0} ${-s*.72}Q${s*.8} ${-s*.3} ${s*.98} 0Q${s*.55} ${s*.3} 0 0z`,glowing(0,0,1.1,'#ffffff','rgba(255,190,220,.6)'),0]]),['M0 -.45Q-.16 0 0 .45Q.16 0 0 -.45z','#7a3a4c',0],[ball(0,0,.13),'#fff6d0',0]],-.5),[0,0,.4]);
nebula('pillars','Pillars of Creation · towers of dust where stars grow',1.6,(c,x,y,r)=>{puffs(c,x,y,r,[[-.5,-.5,1.05,'#2f8fb0'],[.55,-.4,1.05,'#3fa8a0'],[-.55,.6,1,'#4f9a78'],[.55,.65,1,'#8a9a54'],[0,0,1.1,'#3f9fc0']]);
 pic(c,x,y,r,[['M-.98 1.35Q-.92 .6 -.86 .1Q-.98 -.5 -.72 -1.15Q-.4 -1.35 -.36 -.95Q-.5 -.7 -.42 -.2Q-.4 .3 -.2 .55Q-.08 .3 -.04 -.1Q-.02 -.62 .22 -.6Q.36 -.4 .26 0Q.26 .4 .42 .6Q.44 .2 .52 -.05Q.7 -.3 .82 -.02Q.72 .3 .8 .7L.92 1.35Q0 1.6 -.98 1.35z',c=>{const g=c.createLinearGradient(-.9,0,.9,0);g.addColorStop(0,'#8a5236');g.addColorStop(.5,'#6b3a2a');g.addColorStop(1,'#a86a42');return g}],['M-.78 -1.05Q-.55 -1.2 -.44 -1M.06 -.5Q.16 -.56 .24 -.46M.58 -.08Q.7 -.2 .76 -.06',0,{w:.07,c:'#ffd98a'}]]);twinkles(c,x,y,r,31,12,1.2)},[-.02,.95,.42],{rf:[0,.45,.42]});
nebula('horsehead','Horsehead Nebula · a dark cloud shaped like a horse',1.6,(c,x,y,r)=>{puffs(c,x,y,r,[[-.5,-.5,1,'#d6455c'],[.5,-.5,1,'#e8607a'],[-.6,.5,.95,'#a83a6a'],[.6,.5,.95,'#c04a5c'],[0,0,1.1,'#e05a70']]);
 pic(c,x,y,r,[['M-.75 1.35Q-.55 .75 -.3 .4Q-.42 .15 -.7 .2Q-.98 .15 -.95 -.12Q-.8 -.35 -.5 -.55Q-.35 -.95 -.05 -1.05L.05 -1.25L.2 -1.02Q.62 -.8 .66 -.2Q.68 .6 .95 1.35Q0 1.6 -.75 1.35z','#4a2338'],['M.2 -1.02Q.62 -.8 .66 -.2Q.68 .6 .95 1.35',0,{w:.07,c:'#ff9fb0'}]]);twinkles(c,x,y,r,37,12,1.25)},[-.08,-.25,.4],{rf:[0,.1,.45],ink:'#fff',dark:true});

/* the flying saucer is not real (as far as we know), but it gets a shiny version as well */
RL.addPhoto('ufo',{e:1.45});
{const d0=ST.ufo.draw;ST.ufo.draw=(c,x,y,r)=>SD.kit.real()&&RL.photo(c,'ufo',x,y,r)?{f:[x-r*.03,y-r*.25,r*.38]}:d0(c,x,y,r)}
// where the older ones go in the menus: after the real ones
SD.kit.last('blackhole','galaxies');SD.kit.last('m87','galaxies');SD.kit.last('sgra','galaxies');SD.kit.last('ufo','craft');
})();
