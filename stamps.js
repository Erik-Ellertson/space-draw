/* Scribble Space stamp library: every stamp is drawn with canvas code, no images. */
(function(){
const OUT='#1b1f3b',P=Math.PI;
// [key, label, icon: stamp id, face, art style, colour for the silhouette style, the group it sits in (none: a group of its own)]
const CATS=[['planets','Planets','saturn','none','cartoon','','space'],['moons','Moons','moon','none','cartoon','','space'],['stars','Stars','betelgeuse','none','cartoon','','space'],['comets','Comets','halebopp','none','cartoon','','space'],['asteroids','Asteroids','eros','none','cartoon','','space'],
 ['galaxies','Galaxies and black holes','milkyway','none','cartoon','','space'],['nebulae','Nebulae','orionneb','none','cartoon','','space'],['rockets','Rockets','shuttle','none','cartoon','','space'],['craft','Satellites and spaceships','iss','none','cartoon','','space'],
 ['shapes','Shapes','s_penta','none','cartoon'],['things','Things','s_house','none','cartoon'],['animals','Animals','i_animal','none','cartoon'],['balls','Balls','beachball','none','cartoon'],['monsters','Monsters','horned','fangs','cartoon'],['parts','Parts: heads, eyes, craters, rings…','p_googly','none','cartoon']];
// what the first row of groups shows: [key, label, icon]. 'space' opens into the groups above that sit in it
const GROUPS=[['space','Space','i_night','none','cartoon'],...CATS.filter(k=>!k[6])];
const FACES=[['none','No face'],['happy','Happy'],['silly','Silly'],['sleepy','Sleepy'],['wow','Wow'],['cool','Cool'],['love','Love'],['kawaii','Cute'],['wink','Wink'],['stars','Star eyes'],['derp','Goofy'],['dizzy','Dizzy'],['cry','Crying'],['grumpy','Grumpy'],['angry','Angry'],['robotf','Robot face'],['clown','Clown nose'],['mustache','Mustache'],['fangs','Fangs'],['cyclops','One eye'],['threeeye','Three eyes'],['zigzag','Zigzag teeth'],['zombie','Zombie'],['skull','Skull'],['void','Hollow eyes (scary)'],['creepy','Creepy grin (scary)'],['demon','Demon (scary)']];
const STYLES=[['cartoon','Cartoon'],['real','Realistic'],['flat','Flat'],['sticker','Sticker'],['outline','Coloring page'],['crayon','Crayon'],['pixel','Pixel'],['shadow','Silhouette (uses your color)']];

/* ---------- helpers ---------- */
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const LW=r=>Math.max(1.5,r*.05);
let FLAT=false; // flat art styles skip the glossy shading
let PIX=0; // the pixel style is on: the size of its blocks
let PEN=false; // drawing for a coloring page: thick dark lines are traced along their middle, so thin ones come out cleaner
const RL=window.SD_REAL||null;let REAL=false,VAR=0,CUR=''; // REAL: the realistic style is on for the stamp being drawn (CUR), see real.js. VAR: which of its pictures (look.n)
let BODIES=null; // every ball a stamp draws, so the smaller ones can get faces too
// each outline also carries its measurements (g), which the realistic style needs
function circ(c,x,y,r){const f=()=>{c.beginPath();c.arc(x,y,r,0,7)};f.g={rx:r,ry:r};return f}
function oval(c,x,y,rx,ry,rot){const f=()=>{c.beginPath();c.ellipse(x,y,rx,ry,rot||0,0,7)};f.g={rx,ry,rot:rot||0};return f}
function shape(c,path,x,y,r,col,detail,soft){
 if(BODIES)BODIES.push([x,y,r]);
 if(REAL&&path.g&&RL.W[CUR]){const g=path.g;RL.body(c,CUR,x,y,r,{rx:g.rx/r,ry:g.ry/r,rot:g.rot||0,k:g.k||null,key:[(g.rx/r).toFixed(2),(g.ry/r).toFixed(2),g.seed||''].join(',')},BODIES?BODIES.length-1:0);return}
 path();c.fillStyle=col;c.fill();
 c.save();path();c.clip();if(detail)detail();
 if(FLAT){c.restore();path();c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke();return}
 const g=c.createRadialGradient(x-r*.38,y-r*.42,r*.08,x,y,r*1.05);g.addColorStop(0,`rgba(255,255,255,${soft?.25:.42})`);g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(0,0,40,${soft?.2:.36})`);
 c.fillStyle=g;c.fillRect(x-r*3,y-r*3,r*6,r*6);c.restore();
 path();c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke();
}
const globe=(c,x,y,r,col,detail,soft)=>shape(c,circ(c,x,y,r),x,y,r,col,detail,soft);
function fillStroke(c,col,r){c.fillStyle=col;c.fill();c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke()}
function craters(c,x,y,r,seed,col,n,big){const R=rng(seed);for(let i=0;i<n;i++){const a=R()*6.283,d=R()*r*.88,cr=r*(.06+R()*(big||.13)),cx=x+Math.cos(a)*d,cy=y+Math.sin(a)*d;c.beginPath();c.arc(cx,cy,cr,0,7);c.fillStyle=col;c.fill();c.beginPath();c.arc(cx+cr*.25,cy+cr*.25,cr*.7,0,7);c.fillStyle='rgba(255,255,255,.16)';c.fill()}}
function dots(c,x,y,r,seed,col,n,s1,s2){const R=rng(seed);c.fillStyle=col;for(let i=0;i<n;i++){const a=R()*6.283,d=Math.sqrt(R())*r;c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,r*(s1+R()*s2),0,7);c.fill()}}
function bands(c,x,y,r,cols,seed,wav){const R=rng(seed),n=cols.length,h=2*r/n;for(let i=0;i<n;i++){const y0=y-r+h*i;c.beginPath();c.moveTo(x-r*1.4,y0+h+1);c.lineTo(x-r*1.4,y0);for(let t=0;t<=12;t++)c.lineTo(x-r*1.4+2.8*r*t/12,y0+Math.sin(t*1.1+R()*1.5)*r*wav);c.lineTo(x+r*1.4,y0+h+1);c.closePath();c.fillStyle=cols[i];c.fill()}}
function blob(c,x,y,s,seed,col){const R=rng(seed);c.fillStyle=col;for(let i=0;i<7;i++){c.beginPath();c.arc(x+(R()-.5)*s,y+(R()-.5)*s*.8,s*(.28+R()*.32),0,7);c.fill()}}
function cracks(c,x,y,r,seed,col,n){const R=rng(seed);c.strokeStyle=col;c.lineWidth=r*.035;for(let i=0;i<n;i++){let px=x+(R()-.5)*2*r,py=y+(R()-.5)*2*r,a=R()*6.28;c.beginPath();c.moveTo(px,py);for(let k=0;k<6;k++){a+=(R()-.5)*1.2;px+=Math.cos(a)*r*.22;py+=Math.sin(a)*r*.22;c.lineTo(px,py)}c.stroke()}}
function ring(c,x,y,r,rx,ry,rot,front,w,a,b){if(REAL){RL.ring(c,x,y,rx,ry,rot,front,w,a);return}c.save();c.beginPath();c.ellipse(x,y,rx,ry,rot,front?0:P,front?P:2*P);c.lineCap='butt';c.strokeStyle=OUT;c.lineWidth=w+Math.max(3,r*.09);c.stroke();c.strokeStyle=a;c.lineWidth=w;c.stroke();if(b){c.strokeStyle=b;c.lineWidth=w*.22;c.stroke()}c.restore()}
function starPath(c,x,y,R,r2,n){c.beginPath();for(let i=0;i<n*2;i++){const a=-P/2+i*P/n,d=i%2?r2:R;c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}c.closePath()}
function heart(c,x,y,s){c.beginPath();c.moveTo(x,y+s*.55);c.bezierCurveTo(x-s*1.1,y-s*.1,x-s*.55,y-s*.95,x,y-s*.35);c.bezierCurveTo(x+s*.55,y-s*.95,x+s*1.1,y-s*.1,x,y+s*.55);c.closePath()}
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function tri(c,a,b,d){c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.closePath()}
function lumpy(c,x,y,rx,ry,seed,amp){const R=rng(seed),ph=[R()*6,R()*6,R()*6],K=a=>1+amp*(Math.sin(a*2+ph[0])*.5+Math.sin(a*3+ph[1])*.3+Math.sin(a*5+ph[2])*.2),f=()=>{c.beginPath();for(let i=0;i<=48;i++){const a=i/48*2*P,k=K(a);c.lineTo(x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k)}c.closePath()};f.g={rx,ry,k:K,seed};return f}
function whiskers(c,x,y,r){c.strokeStyle=OUT;c.lineWidth=Math.max(1,r*.03);for(const s of[-1,1])for(let k=0;k<3;k++){c.beginPath();c.moveTo(x+s*r*.42,y+r*(.14+k*.07));c.lineTo(x+s*r*1.02,y+r*(.04+k*.14));c.stroke()}}
function nose(c,x,y,r,col){c.beginPath();c.ellipse(x,y,r*.13,r*.09,0,0,7);c.fillStyle=col||OUT;c.fill();c.beginPath();c.arc(x-r*.04,y-r*.03,r*.03,0,7);c.fillStyle='rgba(255,255,255,.7)';c.fill()}

/* ---------- faces ----------
 v: {s: seed, b: blink 0..1, gx, gy: where the eyes look, t: head tilt, m: mouth wiggle}. With a seed every face comes out a little
 different: eyes, look, brows and mouth shift by a few percent, never enough to change the mood. Seed 0 = the plain face (menus).
 bk: it has a beak, or its own mouth is open in the photo. That is its mouth, so mild smiles and frowns are left out; only wide open mouths, tongues and teeth still show. */
/* A face on a real head: L says where the animal's own eyes and mouth are, measured from x,y in canvas pixels.
   e: [[x, y, radius], ..] left and right eye, m: [x, y, half width, turn], k: face size, air: which eye (0 or 1) floats beside the head */
function onHead(c,x,y,f,ink,v){
 const L=v.L,[A,B]=L.e,d=Math.hypot(B[0]-A[0],B[1]-A[1]),R=d/.72,k=L.k||1,er=(a)=>Math.max(a*1.25,d*.19)*k,w=L.m[2]*1.15*k/.36;
 const K={lw:Math.max(1.1,.3*(er(A[2])+er(B[2]))/2),air:L.air,er:(er(A[2])+er(B[2]))/2/(R*.16),e:[er(A[2]),er(B[2])].map(q=>q/((er(A[2])+er(B[2]))/2)),
  eyes(){c.translate((A[0]+B[0])/2,(A[1]+B[1])/2);c.rotate(Math.atan2(B[1]-A[1],B[0]-A[0]));c.translate(0,R*.1)},mouth(){c.translate(L.m[0],L.m[1]);c.rotate(L.m[3]);c.scale(w/R,w/R);c.translate(0,-R*.3);return w/R}};
 c.save();c.translate(x,y);if(v.t)c.rotate(v.t);face(c,0,0,R,f,ink,Object.assign({},v,{L:null,t:0,K}));c.restore()}
function face(c,x,y,r,f,ink,v){
 if(!f||f==='none')return;ink=ink||OUT;v=v||{};if(v.L)return onHead(c,x,y,f,ink,v);const K=v.K;
 const Q=v.s?rng(v.s%2147483646+1):null;if(Q){Q();Q()}const j=a=>Q?(Q()*2-1)*a:0;
 let lw=K?K.lw:Math.max(1.5,r*.07);const tilt=j(K?0:.055)+(v.t||0),ex=r*.36*(1+j(.075)),ey=y-r*(.1+j(.022)),er=r*.16*(1+j(.07))*(K?K.er:1),MOUTH='#5a1a2a';
 const BK=!!v.bk,EV=[[1+j(.1),j(.13)],[1+j(.1),j(.13)]],gx=j(.2)+(v.gx||0),gy=j(.12)+(v.gy||0),vg=j(.05),BJ=[j(.3),j(.3),j(.16)],BL=v.b||0;
 const MJ=[j(.085),1+j(.1),1+j(.14)+(v.m||0),j(.03)];
 // from here on the mouth is drawn, on its own slightly shifted, turned and stretched grid
 const M=()=>{if(K){c.restore();c.save();lw/=K.mouth();c.lineWidth=lw;c.strokeStyle=ink;c.lineCap=c.lineJoin='round'}c.translate(x+r*MJ[3],y+r*.3);c.rotate(MJ[0]);c.scale(MJ[1],MJ[2]);c.translate(-x,-(y+r*.3))};
 c.save();if(K)K.eyes();c.translate(x,y);c.rotate(tilt);c.translate(-x,-y);c.lineWidth=lw;c.strokeStyle=ink;c.lineCap='round';c.lineJoin='round';
 const eye=(cx,s,cy)=>{const e=cx===x?[1,0]:EV[cx<x?0:1];s=(s||1)*e[0]*(K&&cx!==x?K.e[cx<x?0:1]:1);cy=(cy===undefined?ey:cy)+er*e[1];
  if(BL>.8){c.beginPath();c.arc(cx,cy-er*s*.25,er*s*.95,.12*P,.88*P);c.stroke();return} // shut
  c.save();if(BL){c.translate(cx,cy+er*s*.2);c.scale(1,1-BL*.75);c.translate(-cx,-(cy+er*s*.2))}
  const px=cx+er*s*Math.max(-.36,Math.min(.36,gx+(cx<x?vg:-vg))),py=cy+er*s*Math.max(-.3,Math.min(.36,.15+gy));
  c.beginPath();c.arc(cx,cy,er*s,0,7);c.fillStyle='#fff';c.fill();c.stroke();c.beginPath();c.arc(px,py,er*.55*s,0,7);c.fillStyle=OUT;c.fill();c.beginPath();c.arc(px-er*.22*s,py-er*.23*s,er*.2*s,0,7);c.fillStyle='#fff';c.fill();c.restore()};
 const cheeks=()=>{c.fillStyle='rgba(255,90,140,.5)';for(const s of[-1,1]){if(K&&K.air===(s<0?0:1))continue;c.beginPath();if(K)c.ellipse(x+s*(ex+er*.9),ey+er*1.75,er*.8,er*.5,0,0,7);else c.ellipse(x+s*r*.58,y+r*.2,r*.14,r*.09,0,0,7);c.fill()}};
 const smile=(w,dy)=>{if(BK)return;c.beginPath();c.arc(x,y+r*dy,r*w,.18*P,.82*P);c.stroke()};
 const brows=()=>{for(const s of[-1,1]){c.beginPath();const b=BJ[s<0?0:1],h=BJ[2]*er;c.moveTo(x+s*(ex+er*1.2),ey-er*(1.75+b)+h);c.lineTo(x+s*(ex-er*1.2),ey-er*(1.05-b*.4)+h);c.stroke()}};
 switch(f){
  case 'happy':eye(x-ex);eye(x+ex);cheeks();M();smile(.36,.1);break;
  case 'silly':eye(x-ex,1.15);c.beginPath();c.arc(x+ex,ey+er*.4,er,1.15*P,1.85*P);c.stroke();
   M();c.beginPath();c.arc(x,y+r*.14,r*.34,0,P);c.closePath();c.fillStyle=MOUTH;c.fill();
   c.save();c.clip();c.beginPath();c.arc(x+r*.1,y+r*.44,r*.18,0,7);c.fillStyle='#ff6f91';c.fill();c.restore();
   c.beginPath();c.arc(x,y+r*.14,r*.34,0,P);c.closePath();c.stroke();break;
  case 'sleepy':for(const s of[-1,1]){c.beginPath();c.arc(x+s*ex,ey,er,.15*P,.85*P);c.stroke()}
   M();if(!BK){c.beginPath();c.ellipse(x,y+r*.32,r*.08,r*.1,0,0,7);c.fillStyle=MOUTH;c.fill();c.stroke()}
   c.fillStyle='#fff';c.strokeStyle=OUT;c.lineWidth=lw*.9;c.textAlign='center';c.textBaseline='middle';
   for(const[dx,dy,k]of[[.62,-.62,1],[.95,-1,.7]]){c.font=`800 ${r*.42*k}px 'Baloo 2',sans-serif`;c.strokeText('z',x+r*dx,y+r*dy);c.fillText('z',x+r*dx,y+r*dy)}break;
  case 'wow':eye(x-ex,1.35);eye(x+ex,1.35);M();c.beginPath();c.ellipse(x,y+r*.38,r*.12,r*.16,0,0,7);c.fillStyle=MOUTH;c.fill();c.stroke();break;
  case 'cool':for(const s of[-1,1]){rrect(c,x+s*ex-r*.23,ey-r*.14,r*.46,r*.3,r*.1);c.fillStyle=OUT;c.fill();c.stroke();c.beginPath();c.moveTo(x+s*ex-r*.12,ey-r*.06);c.lineTo(x+s*ex-r*.02,ey-r*.06);c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=lw*.7;c.stroke();c.strokeStyle=ink;c.lineWidth=lw}
   c.beginPath();c.moveTo(x-ex+r*.2,ey-r*.04);c.lineTo(x+ex-r*.2,ey-r*.04);c.stroke();
   M();if(!BK){c.beginPath();c.arc(x+r*.06,y+r*.1,r*.3,.2*P,.62*P);c.stroke()}break;
  case 'love':for(const s of[-1,1]){heart(c,x+s*ex,ey,er*1.35);c.fillStyle='#ff4d6d';c.fill();c.stroke()}cheeks();M();smile(.38,.1);break;
  case 'grumpy':eye(x-ex);eye(x+ex);brows();M();if(!BK){c.beginPath();c.arc(x,y+r*.6,r*.28,1.22*P,1.78*P);c.stroke()}break;
  case 'fangs':eye(x-ex);eye(x+ex);brows();
   M();c.beginPath();c.moveTo(x-r*.4,y+r*.12);c.quadraticCurveTo(x,y+r*.66,x+r*.4,y+r*.12);c.closePath();c.fillStyle=MOUTH;c.fill();c.stroke();
   for(const s of[-1,1]){tri(c,[x+s*r*.3,y+r*.13],[x+s*r*.12,y+r*.13],[x+s*r*.21,y+r*.36]);c.fillStyle='#fff';c.fill();c.lineWidth=lw*.6;c.stroke();c.lineWidth=lw}break;
  case 'cyclops':eye(x,2.1,ey-r*.04);c.beginPath();c.moveTo(x-r*.4,ey-er*2.6);c.quadraticCurveTo(x,ey-er*3.4,x+r*.4,ey-er*2.6);c.stroke();
   M();c.beginPath();c.arc(x,y+r*.18,r*.36,.15*P,.85*P);c.closePath();c.fillStyle=MOUTH;c.fill();c.stroke();
   c.save();c.clip();c.fillStyle='#fff';c.fillRect(x-r*.4,y+r*.3,r*.8,r*.08);c.restore();break;
  case 'threeeye':eye(x-ex*1.05,.9);eye(x+ex*1.05,.9);eye(x,.85,y-r*.45);M();smile(.34,.12);
   if(!BK){c.beginPath();c.arc(x,y+r*.12,r*.34,.3*P,.7*P);c.stroke()}break;
  case 'zigzag':{eye(x-ex,1.25);eye(x+ex,.8);M();const x0=x-r*.42,w=r*.84,y0=y+r*.12,h=r*.32,n=5;
   rrect(c,x0,y0,w,h,r*.08);c.fillStyle=MOUTH;c.fill();c.save();c.clip();c.fillStyle='#fff';
   for(let i=0;i<n;i++){tri(c,[x0+i*w/n,y0],[x0+(i+1)*w/n,y0],[x0+(i+.5)*w/n,y0+h*.48]);c.fill();tri(c,[x0+(i-.5)*w/n,y0+h],[x0+(i+.5)*w/n,y0+h],[x0+i*w/n,y0+h*.52]);c.fill()}
   c.restore();rrect(c,x0,y0,w,h,r*.08);c.stroke();break}
  case 'clown':eye(x-ex);eye(x+ex);cheeks();M();smile(.42,.06);c.beginPath();c.arc(x,y+r*.06,r*.15,0,7);c.fillStyle='#ff3b3b';c.fill();c.stroke();c.beginPath();c.arc(x-r*.05,y+r*.01,r*.04,0,7);c.fillStyle='rgba(255,255,255,.8)';c.fill();break;
  case 'void':for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*ex,ey,er*1.3,er*1.7,s*.12,0,7);c.fillStyle='#030306';c.fill();c.beginPath();c.ellipse(x+s*ex,ey+er*.2,er*1.05,er*1.4,s*.12,0,7);c.fillStyle='#000';c.fill()}
   M();c.beginPath();c.ellipse(x,y+r*.42,r*.13,r*.2,0,0,7);c.fillStyle='#030306';c.fill();break;
  case 'creepy':for(const s of[-1,1]){c.beginPath();c.arc(x+s*ex,ey,er*1.25,0,7);c.fillStyle='#fff';c.fill();c.stroke();c.beginPath();c.arc(x+s*ex+er*gx,ey+er*gy,er*.22,0,7);c.fillStyle=OUT;c.fill();
    c.beginPath();c.arc(x+s*ex,ey+er*.4,er*1.3,.25*P,.75*P);c.strokeStyle='rgba(60,20,60,.55)';c.stroke();c.strokeStyle=ink}
   {M();const m=()=>{c.beginPath();c.moveTo(x-r*.6,y+r*.08);c.quadraticCurveTo(x,y+r*.42,x+r*.6,y+r*.08);c.quadraticCurveTo(x,y+r*.75,x-r*.6,y+r*.08);c.closePath()};
   m();c.fillStyle='#fffbe8';c.fill();c.save();m();c.clip();c.lineWidth=lw*.5;for(let i=-5;i<=5;i++){c.beginPath();c.moveTo(x+i*r*.1,y);c.lineTo(x+i*r*.1,y+r*.8);c.stroke()}c.beginPath();c.moveTo(x-r*.6,y+r*.08);c.quadraticCurveTo(x,y+r*.58,x+r*.6,y+r*.08);c.stroke();c.restore();m();c.stroke()}break;
  case 'demon':for(const s of[-1,1]){c.beginPath();c.moveTo(x+s*r*.12,ey-er*.6);c.quadraticCurveTo(x+s*r*.4,ey+er*1.6,x+s*r*.6,ey-er*1.1);c.closePath();c.fillStyle='#050507';c.fill();
    const g=c.createRadialGradient(x+s*r*.36,ey,0,x+s*r*.36,ey,er*.8);g.addColorStop(0,'#fff6a0');g.addColorStop(.35,'#ff3b1f');g.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x+s*r*.36,ey,er*.8,0,7);c.fill();
    c.beginPath();c.moveTo(x+s*r*.08,ey-er*1.3);c.lineTo(x+s*r*.62,ey-er*2.2);c.lineWidth=lw*1.3;c.stroke();c.lineWidth=lw}
   {M();const x0=x-r*.48,w=r*.96,y0=y+r*.18,n=7;c.beginPath();c.moveTo(x0,y0);for(let i=0;i<=n*2;i++)c.lineTo(x0+i*w/(n*2),y0+(i%2?r*.12:0)+Math.sin(i/(n*2)*P)*r*.22);c.lineTo(x0,y0);c.closePath();c.fillStyle='#050507';c.fill();c.stroke();
    c.fillStyle='#fff';for(let i=0;i<n;i++){tri(c,[x0+i*w/n+w/n*.2,y0+Math.sin((i+.2)/n*P)*r*.1],[x0+(i+1)*w/n-w/n*.2,y0+Math.sin((i+.8)/n*P)*r*.1],[x0+(i+.5)*w/n,y0+r*.12+Math.sin((i+.5)/n*P)*r*.12]);c.fill()}}break;
  case 'angry':eye(x-ex,.95,ey+er*.2);eye(x+ex,.95,ey+er*.2);c.lineWidth=lw*1.6;for(const s of[-1,1]){c.beginPath();const b=BJ[s<0?0:1],h=BJ[2]*er;c.moveTo(x+s*(ex+er*1.3),ey-er*(1.6+b)+h);c.lineTo(x+s*(ex-er*1.4),ey-er*(.5-b*.35)+h);c.stroke()}c.lineWidth=lw;
   M();rrect(c,x-r*.34,y+r*.24,r*.68,r*.22,r*.06);c.fillStyle='#fff';c.fill();c.stroke();c.lineWidth=lw*.5;c.beginPath();c.moveTo(x-r*.34,y+r*.35);c.lineTo(x+r*.34,y+r*.35);for(let i=1;i<5;i++){c.moveTo(x-r*.34+i*r*.136,y+r*.24);c.lineTo(x-r*.34+i*r*.136,y+r*.46)}c.stroke();break;
  case 'cry':eye(x-ex);eye(x+ex);c.fillStyle='rgba(90,180,255,.85)';for(const s of[-1,1]){rrect(c,x+s*ex-er*.4,ey+er*.7,er*.8,r*.62,er*.4);c.fill()}
   M();if(!BK){c.beginPath();c.arc(x,y+r*.62,r*.26,1.2*P,1.8*P);c.stroke()}break;
  case 'wink':eye(x-ex);c.beginPath();c.arc(x+ex,ey+er*.5,er,1.15*P,1.85*P);c.stroke();cheeks();M();
   c.beginPath();c.arc(x,y+r*.1,r*.34,.15*P,.85*P);c.stroke();c.beginPath();c.ellipse(x+r*.12,y+r*.44,r*.1,r*.13,0,0,P);c.fillStyle='#ff6f91';c.fill();c.stroke();break;
  case 'kawaii':for(const s of[-1,1]){if(BL>.4){c.beginPath();c.arc(x+s*ex*.9,ey+er*.2,er*.5,.1*P,.9*P);c.stroke();continue}c.beginPath();c.ellipse(x+s*ex*.9,ey+er*.4,er*.5,er*.65,0,0,7);c.fillStyle=OUT;c.fill();c.beginPath();c.arc(x+s*ex*.9-er*.15,ey+er*.15,er*.18,0,7);c.fillStyle='#fff';c.fill()}cheeks();M();
   c.lineWidth=lw*.8;if(!BK)for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.07,y+r*.2,r*.07,0,P);c.stroke()}break;
  case 'derp':c.beginPath();c.arc(x-ex,ey,er*1.3,0,7);c.fillStyle='#fff';c.fill();c.stroke();c.beginPath();c.arc(x-ex-er*.6,ey-er*.5,er*.5,0,7);c.fillStyle=OUT;c.fill();
   c.beginPath();c.arc(x+ex,ey+er*.2,er*.85,0,7);c.fillStyle='#fff';c.fill();c.stroke();c.beginPath();c.arc(x+ex+er*.35,ey+er*.55,er*.4,0,7);c.fillStyle=OUT;c.fill();
   M();c.beginPath();c.moveTo(x-r*.35,y+r*.28);c.quadraticCurveTo(x,y+r*.5,x+r*.38,y+r*.2);c.stroke();c.beginPath();c.ellipse(x+r*.05,y+r*.45,r*.11,r*.15,.2,0,P);c.fillStyle='#ff6f91';c.fill();c.stroke();break;
  case 'dizzy':for(const s of[-1,1]){c.beginPath();for(let t=0;t<=1;t+=.02){const a=t*5*P,d=er*1.2*t;c.lineTo(x+s*ex+Math.cos(a)*d*s,ey+Math.sin(a)*d)}c.stroke()}
   M();if(BK)break;c.beginPath();for(let i=0;i<=16;i++)c.lineTo(x-r*.34+i*r*.0425,y+r*.36+Math.sin(i*1.2)*r*.05);c.stroke();break;
  case 'stars':for(const s of[-1,1]){starPath(c,x+s*ex,ey,er*1.5,er*.7,5);c.fillStyle='#ffd23f';c.fill();c.stroke()}
   M();c.beginPath();c.arc(x,y+r*.12,r*.34,0,P);c.closePath();c.fillStyle=MOUTH;c.fill();c.stroke();break;
  case 'skull':for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*ex,ey,er*1.35,er*1.25,0,0,7);c.fillStyle='#0b0b10';c.fill()}
   M();c.beginPath();c.moveTo(x,y+r*.02);c.lineTo(x-r*.08,y+r*.18);c.lineTo(x+r*.08,y+r*.18);c.closePath();c.fillStyle='#0b0b10';c.fill();
   c.beginPath();c.moveTo(x-r*.36,y+r*.38);c.lineTo(x+r*.36,y+r*.38);for(let i=0;i<=6;i++){c.moveTo(x-r*.36+i*r*.12,y+r*.3);c.lineTo(x-r*.36+i*r*.12,y+r*.46)}c.stroke();break;
  case 'zombie':c.lineWidth=lw*1.2;c.beginPath();c.moveTo(x-ex-er,ey-er);c.lineTo(x-ex+er,ey+er);c.moveTo(x-ex+er,ey-er);c.lineTo(x-ex-er,ey+er);c.stroke();c.lineWidth=lw;
   c.beginPath();c.arc(x+ex,ey+er*.2,er*1.2,0,7);c.fillStyle='#f4f8e0';c.fill();c.stroke();c.beginPath();c.arc(x+ex-er*.3,ey+er*.6,er*.25,0,7);c.fillStyle=OUT;c.fill();
   M();c.beginPath();c.moveTo(x-r*.38,y+r*.34);c.lineTo(x+r*.36,y+r*.3);for(let i=0;i<5;i++){const xx=x-r*.3+i*r*.15;c.moveTo(xx,y+r*.24);c.lineTo(xx+r*.02,y+r*.42)}c.stroke();break;
  case 'robotf':for(const s of[-1,1]){rrect(c,x+s*ex-er*1.1,ey-er*.8,er*2.2,er*1.6,er*.3);c.fillStyle='#0c1424';c.fill();c.stroke();c.fillStyle='#57f2ff';rrect(c,x+s*ex-er*.7,ey-er*.4,er*1.4,er*.8,er*.2);c.fill()}
   M();rrect(c,x-r*.36,y+r*.24,r*.72,r*.2,r*.05);c.fillStyle='#0c1424';c.fill();c.stroke();c.fillStyle='#57f2ff';for(let i=0;i<5;i++){c.fillRect(x-r*.3+i*r*.13,y+r*.29,r*.08,r*.1)}break;
  case 'mustache':eye(x-ex);eye(x+ex);M();if(!BK){c.beginPath();c.arc(x,y+r*.3,r*.12,.2*P,.8*P);c.stroke()}
   for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.19,y+r*.17,r*.21,r*.09,s*-.25,0,7);c.fillStyle='#3b2a1a';c.fill();c.stroke();c.beginPath();c.arc(x+s*r*.42,y+r*.1,r*.06,0,7);c.fill();c.stroke()}break;
 }
 c.restore();
}

/* ---------- stamp registry ---------- */
const ST={};
function def(id,label,cat,draw,o){ST[id]=Object.assign({id,label,cat,draw,th:.38,ox:0,oy:0},o||{})}
const F=(x,y,r,k)=>({f:[x,y,r*(k||.9)]});
// which way comet tails point: TA the angle, TU along the tail, TV across it. drawStamp aims before it draws a stamp with tail:true; faces stay upright
const AIM0=-.55;let TA,TU,TV;function aim(a){TA=a;TU=[Math.cos(a),Math.sin(a)];TV=[-TU[1],TU[0]]}aim(AIM0);

/* Bodies helpers */
const PL=(id,l,d,o)=>def(id,l,'planets',d,o),MO=(id,l,d,o)=>def(id,l,'moons',d,o),SR=(id,l,d,o)=>def(id,l,'stars',d,Object.assign({th:.3},o));
function rocky(c,x,y,r,col,dk,seed,rx,ry,amp,n,big){shape(c,lumpy(c,x,y,r*rx,r*ry,seed,amp),x,y,r,col,()=>craters(c,x,y,r,seed+1,dk,n,big))}
// small lumpy body (asteroid-like moons)
const rockM=(id,l,col,dk,seed,rx,ry,amp,n)=>MO(id,l,(c,x,y,r)=>{rocky(c,x,y,r,col,dk,seed,rx||1.1,ry||.85,amp||.14,n||6);return F(x,y,r,.75)});
// round cratered body; extra() draws on top of the craters inside the clip
const ballB=(def2,id,l,col,dk,seed,n,extra,o)=>def2(id,l,(c,x,y,r)=>{globe(c,x,y,r,col,()=>{craters(c,x,y,r,seed,dk,n||7);if(extra)extra(c,x,y,r)});return F(x,y,r)},o);
const ballM=(...a)=>ballB(MO,...a),ballP=(...a)=>ballB(PL,...a);
function streak(c,x,y,r,col,w,pts){c.strokeStyle=col;c.lineWidth=r*w;c.beginPath();pts.forEach(([a,b],i)=>i?c.lineTo(x+a*r,y+b*r):c.moveTo(x+a*r,y+b*r));c.stroke()}
function glow(c,x,y,r0,r1,rgb,a){const g=c.createRadialGradient(x,y,r0,x,y,r1);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);c.fillStyle=g;c.beginPath();c.arc(x,y,r1,0,7);c.fill()}
/* Stars: colour follows temperature, red (cool) > orange > yellow > white > blue (hot) */
const TK={M:['#ffc0a0','#ff5a36','#b02a1c','255,90,50'],K:['#ffe2b0','#ff9a3c','#cf5e18','255,150,60'],G:['#fff8d0','#ffd23f','#ec9c1c','255,210,80'],
 F:['#fffdf0','#fff0a8','#e0bf58','255,240,170'],A:['#ffffff','#eef2ff','#b9c6ee','225,232,255'],B:['#ffffff','#c4dbff','#7aa2ee','165,200,255'],O:['#f4f8ff','#93b6ff','#4a70e0','120,160,255']};
function sun(c,x,y,r,T,seed,o){o=o||{};const k=TK[T];
 if(REAL){if(BODIES)BODIES.push([x,y,r]);const g=o.lumpy?lumpy(c,0,0,1,1,seed,o.lumpy).g:null;RL.star(c,x,y,r,T,seed,{glow:o.glow,cells:o.cells,rx:o.rx,ry:o.ry,k:g&&g.k});return}
 if(o.glow!==0)glow(c,x,y,r*.85,r*(o.glow||1.5),k[3],.55);
 const path=o.lumpy?lumpy(c,x,y,r,r,seed,o.lumpy):o.rx?oval(c,x,y,r*o.rx,r*o.ry,0):circ(c,x,y,r);
 shape(c,path,x,y,r,k[1],()=>{
  if(!FLAT){const g=c.createRadialGradient(x,y,0,x,y,r*1.05);g.addColorStop(0,k[0]);g.addColorStop(.6,k[1]);g.addColorStop(1,k[2]);c.fillStyle=g;c.fillRect(x-r*1.5,y-r*1.5,r*3,r*3)}
  const R=rng(seed),n=o.cells||12,big=o.cells?.2:.09;
  for(let i=0;i<n;i++){const a=R()*6.283,d=Math.sqrt(R())*r*.9;c.globalAlpha=.3;c.fillStyle=R()<.5?k[0]:k[2];c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,r*big*(.6+R()*.8),0,7);c.fill()}
  c.globalAlpha=1},true);
}

// rings so thin and dusty that you can look right through them: [rx, ry, width, colour, strength, from, to (angles, for a piece of a ring)]
function faint(c,x,y,r,rot,front,L){c.save();c.translate(x,y);c.rotate(rot);c.lineCap='butt';for(const[rx,ry,w,col,a,f,t]of L){if(f!==undefined&&!front)continue;c.globalAlpha=a;
  if(w>.1){const o=1+w/rx/2,i=1-w/rx/2;c.save();c.beginPath();c.rect(-r*3,front?0:-r*3,r*6,r*3);c.clip();c.beginPath();c.ellipse(0,0,r*rx*o,r*ry*o,0,0,7);c.closePath();c.moveTo(r*rx*i,0);c.ellipse(0,0,r*rx*i,r*ry*i,0,0,7);c.closePath();c.fillStyle=col;c.fill('evenodd');c.restore();continue} // a wide band
  c.strokeStyle=col;c.lineWidth=r*w;c.beginPath();c.ellipse(0,0,r*rx,r*ry,0,f!==undefined?f:front?0:P,t!==undefined?t:front?P:2*P);c.stroke()}c.restore()}
const JRING=[[1.5,.13,.17,'#d99a7c',.17],[1.75,.16,.035,'#e0a080',.48],[2.05,.19,.2,'#d99a7c',.07]],
 NRING=[[1.42,.35,.13,'#c9bcd8',.1],[1.72,.43,.028,'#cfc2dc',.38],[2.05,.51,.028,'#cfc2dc',.42],[2.05,.51,.045,'#f0e6f4',.55,.12,.3],[2.05,.51,.045,'#f0e6f4',.55,.4,.52],[2.05,.51,.045,'#f0e6f4',.5,.6,.67]]; // Neptune's outer ring has a few brighter clumps
/* Planets, dwarf planets and candidates, then exoplanets with nicknames: nearest to the Sun first */
def('mercury','Mercury','planets',(c,x,y,r)=>{globe(c,x,y,r,'#aaa5a1',()=>craters(c,x,y,r,11,'#8b8682',9));return F(x,y,r)});
def('venus','Venus','planets',(c,x,y,r)=>{globe(c,x,y,r,'#e9c46a',()=>{const R=rng(21);c.strokeStyle='rgba(255,240,190,.7)';c.lineWidth=r*.12;for(let i=0;i<6;i++){c.beginPath();c.arc(x+(R()-.5)*r,y+(R()-.5)*r*1.6,r*(.5+R()*.6),R()*3,R()*3+1.6);c.stroke()}});return F(x,y,r)});
def('earth','Earth','planets',(c,x,y,r)=>{globe(c,x,y,r,'#2f7de1',()=>{blob(c,x-r*.38,y-r*.22,r*.48,3,'#4fb85a');blob(c,x+r*.45,y+r*.35,r*.42,9,'#4fb85a');blob(c,x+r*.3,y-r*.62,r*.25,5,'#4fb85a');c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=r*.09;c.beginPath();c.arc(x-r*.2,y+r*1.1,r*.75,1.25*P,1.6*P);c.stroke();c.beginPath();c.arc(x+r*.6,y-r*.95,r*.6,.35*P,.7*P);c.stroke()});return F(x,y,r)});
def('mars','Mars','planets',(c,x,y,r)=>{globe(c,x,y,r,'#d9583b',()=>{blob(c,x-r*.3,y+r*.35,r*.4,14,'#a83f29');craters(c,x,y,r,41,'#b84a31',4);c.beginPath();c.ellipse(x,y-r*.98,r*.55,r*.26,0,0,7);c.fillStyle='#fff';c.fill()});return F(x,y,r)});
PL('vesta','Vesta · giant asteroid, almost a dwarf planet',(c,x,y,r)=>{shape(c,lumpy(c,x,y,r*1.08,r*.9,401,.1),x,y,r,'#a99a88',()=>{craters(c,x,y,r,402,'#8c7f70',6);c.beginPath();c.ellipse(x+r*.05,y+r*.62,r*.6,r*.3,0,0,7);c.fillStyle='#8a7c6c';c.fill();c.beginPath();c.arc(x+r*.05,y+r*.6,r*.1,0,7);c.fillStyle='#c4b6a4';c.fill()});return F(x,y-r*.1,r*.75)});
def('ceres','Ceres · dwarf planet','planets',(c,x,y,r)=>{globe(c,x,y,r,'#8f8a84',()=>{craters(c,x,y,r,121,'#77726c',8);dots(c,x+r*.25,y+r*.1,r*.15,3,'#fff',4,.03,.03)});return F(x,y,r)});
PL('pallas','Pallas · dwarf planet candidate',(c,x,y,r)=>{shape(c,lumpy(c,x,y,r,r*.92,411,.07),x,y,r,'#9b9893',()=>craters(c,x,y,r,412,'#7f7c78',14,.1));return F(x,y,r,.8)});
ballP('hygiea','Hygiea · dwarf planet candidate','#6f6a66','#5a5652',421,6);
def('jupiter','Jupiter','planets',(c,x,y,r)=>{faint(c,x,y,r,-.06,false,JRING);globe(c,x,y,r,'#e2b07a',()=>{bands(c,x,y,r,['#f3dcb8','#c98a52','#f0d0a0','#b8733f','#f3dcb8','#d09460','#f0d0a0','#c07a45'],51,.045);c.beginPath();c.ellipse(x+r*.38,y+r*.4,r*.24,r*.14,0,0,7);c.fillStyle='#c8432f';c.fill();c.lineWidth=r*.04;c.strokeStyle='#8e2c1f';c.stroke()});faint(c,x,y,r,-.06,true,JRING);return F(x,y,r)},{th:.28});
/* Saturn's rings in their real proportions [parts of the planet's radius]: the see-through C ring, the wide bright B ring, the dark Cassini gap, the A ring with
 the hair-thin Encke gap. SK: how far they are tipped towards us. The planet's shadow falls across the back, on the right */
const SK=.27,SRING=[[1.24,1.53,'#a8905f',.5],[1.53,1.66,'#d6b577',1],[1.66,1.8,'#f0d9a2',1],[1.8,1.95,'#fff0c8',1],[1.95,2.03,'#3a3350',.75],[2.03,2.2,'#d9bd86',1],[2.2,2.225,'#3a3350',.75],[2.225,2.29,'#c9ab74',1]];
function saturnRings(c,x,y,r,rot,front){
 if(REAL){RL.saturn(c,x,y,r,rot,SK,front);return}
 c.save();c.translate(x,y);c.rotate(rot);c.beginPath();c.rect(-r*3,front?0:-r*3,r*6,front?r*3:r*3+.3);c.clip();
 const el=(R,k)=>c.ellipse(0,0,r*R,r*R*SK,0,0,7,k);
 for(const[a,b,col,al]of SRING){c.globalAlpha=al;c.fillStyle=col;c.beginPath();el(b===2.29?b:b+.008);c.closePath();c.moveTo(r*a,0);el(a);c.closePath();c.fill('evenodd');}
 if(!front&&!FLAT){c.globalAlpha=.55;c.fillStyle='#1b1730';c.beginPath();const P2=(R,q)=>c.lineTo(Math.cos(q)*r*R,Math.sin(q)*r*R*SK);for(let j=0;j<=14;j++){const R=1.24+j*.075;P2(R,-.95-Math.asin(1/R))}for(let j=14;j>=0;j--){const R=1.24+j*.075;P2(R,Math.min(0,-.95+Math.asin(1/R)))}c.closePath();c.fill()}
 c.globalAlpha=1;c.strokeStyle=OUT;c.lineWidth=LW(r)*.8;for(const R of[1.24,2.29]){c.beginPath();el(R);c.stroke()}
 c.restore()}
def('saturn','Saturn','planets',(c,x,y,r)=>{const rot=-.2;saturnRings(c,x,y,r,rot,false);
 globe(c,x,y,r,'#e8c983',()=>bands(c,x,y,r,['#f2dca5','#dcb56e','#f2dca5','#cfa35c','#f2dca5','#dcb56e'],61,.03));
 // the shadow of the rings on the planet, just under them
 c.save();c.beginPath();c.arc(x,y,r*.985,0,7);c.clip();c.translate(x,y);c.rotate(rot);c.strokeStyle='rgba(40,24,30,.32)';c.lineWidth=r*.15;c.beginPath();c.ellipse(0,r*.1,r*1.95,r*1.95*SK,0,0,P);c.stroke();c.restore();
 return{f:[x-r*.03,y-r*.2,r*.74],a:()=>saturnRings(c,x,y,r,rot,true)}},{th:.213});
def('uranus','Uranus','planets',(c,x,y,r)=>{const rot=1.3;ring(c,x,y,r,r*1.6,r*.28,rot,false,r*.1,'#d4f3f6','#9fd4da');
 globe(c,x,y,r,'#86dbe3',()=>bands(c,x,y,r,['#9be4ea','#86dbe3','#7acfd8','#86dbe3','#9be4ea'],71,.02));
 ring(c,x,y,r,r*1.6,r*.28,rot,true,r*.1,'#d4f3f6','#9fd4da');return F(x,y,r)},{th:.3});
def('neptune','Neptune','planets',(c,x,y,r)=>{faint(c,x,y,r,.4,false,NRING);globe(c,x,y,r,'#3a5fe0',()=>{bands(c,x,y,r,['#4b70f0','#3a5fe0','#3456d0','#4065e6','#2f4fc4','#3a5fe0'],81,.03);c.beginPath();c.ellipse(x-r*.4,y+r*.45,r*.22,r*.12,-.2,0,7);c.fillStyle='#22389a';c.fill();c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=r*.07;c.beginPath();c.moveTo(x+r*.1,y+r*.7);c.lineTo(x+r*.55,y+r*.62);c.stroke()});faint(c,x,y,r,.4,true,NRING);return F(x,y,r)},{th:.24});
ballP('orcus','Orcus · dwarf planet candidate (the "anti-Pluto")','#b9b8bd','#9e9da3',431,5,(c,x,y,r)=>{blob(c,x+r*.3,y-r*.3,r*.5,432,'rgba(200,225,255,.45)')});
def('pluto','Pluto · dwarf planet','planets',(c,x,y,r)=>{globe(c,x,y,r,'#c9a27e',()=>{craters(c,x,y,r,91,'#b08a68',5);heart(c,x+r*.42,y+r*.52,r*.36);c.fillStyle='#f3dfc6';c.fill()});return{f:[x,y-r*.14,r*.76]}});
ballP('salacia','Salacia · dwarf planet candidate','#6d5f58','#5a4d47',441,5);
PL('haumea','Haumea · egg-shaped dwarf planet with a ring',(c,x,y,r)=>{const rot=-.12,rg=f=>{c.save();c.globalAlpha=.85;ring(c,x,y,r,r*1.78,r*.42,rot,f,r*.06,'#d8d2c4');c.restore()};rg(false);
 shape(c,oval(c,x,y,r*1.3,r*.75,0),x,y,r,'#f1f1ee',()=>{c.beginPath();c.ellipse(x+r*.75,y+r*.2,r*.2,r*.14,0,0,7);c.fillStyle='#c0504d';c.fill();craters(c,x,y,r*.7,131,'#dcdcd6',4)});return{f:[x-r*.08,y,r*.72],a:()=>rg(true)}},{th:.27});
PL('quaoar','Quaoar · dwarf planet candidate with a far-out ring',(c,x,y,r)=>{const rot=.18,rg=f=>{c.save();c.globalAlpha=.7;ring(c,x,y,r,r*2.2,r*.55,rot,f,r*.05,'#cfa58c');c.restore()};rg(false);
 globe(c,x,y,r,'#a0624c',()=>craters(c,x,y,r,451,'#87503d',5));return{f:[x,y,r*.9],a:()=>rg(true)}},{th:.22});
def('makemake','Makemake · dwarf planet','planets',(c,x,y,r)=>{globe(c,x,y,r,'#c8805a',()=>{bands(c,x,y,r,['#d48e68','#c07550','#d9967a','#bb6e4a'],141,.05);craters(c,x,y,r,142,'rgba(120,60,40,.35)',4)});return F(x,y,r)});
ballP('gonggong','Gonggong · one of the reddest dwarf planets','#b2553c','#96452f',461,5,(c,x,y,r)=>blob(c,x-r*.3,y+r*.3,r*.5,462,'rgba(240,200,170,.35)'));
def('eris','Eris · dwarf planet','planets',(c,x,y,r)=>{globe(c,x,y,r,'#eceff3',()=>craters(c,x,y,r,151,'#d3d8e0',6));return F(x,y,r)});
ballP('sedna','Sedna · red and very, very far away','#c0442e','#a2361f',471,4,(c,x,y,r)=>{blob(c,x+r*.2,y-r*.3,r*.6,472,'rgba(255,140,100,.4)')});
PL('proxb','Proxima b · nearest exoplanet',(c,x,y,r)=>{glow(c,x,y,r*.9,r*1.3,'255,80,50',.45);globe(c,x,y,r,'#a35a44',()=>{blob(c,x-r*.3,y-r*.2,r*.6,481,'#7a3e2f');blob(c,x+r*.5,y+r*.4,r*.4,482,'#c97a5a');c.beginPath();c.ellipse(x,y-r*.95,r*.5,r*.22,0,0,7);c.fillStyle='#f0d8d0';c.fill()});return F(x,y,r)});
PL('trappist1e','TRAPPIST-1e · one of seven Earth-size sisters',(c,x,y,r)=>{globe(c,x,y,r,'#4f86b8',()=>{blob(c,x-r*.4,y+r*.1,r*.5,491,'#7c6a5a');c.fillStyle='rgba(10,20,50,.45)';c.beginPath();c.arc(x+r*1.25,y,r*1.15,0,7);c.fill();c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=r*.08;c.beginPath();c.arc(x-r*.6,y-r*.4,r*.5,1.8*P,2.3*P);c.stroke()});return F(x,y,r)});
PL('janssen','55 Cancri e · the "diamond planet" (lava world)',(c,x,y,r)=>{globe(c,x,y,r,'#2e2a33',()=>{cracks(c,x,y,r,501,'#ff7a1a',8);dots(c,x,y,r,502,'#ffb347',6,.03,.04);c.fillStyle='#e8fbff';const R=rng(503);for(let i=0;i<5;i++){const a=R()*6.28,d=R()*r*.8;starPath(c,x+Math.cos(a)*d,y+Math.sin(a)*d,r*.13,r*.04,4);c.fill()}});return{f:[x,y,r*.9],ink:'#fff'}});
PL('gj1214b','GJ 1214 b · steamy "water world"',(c,x,y,r)=>{globe(c,x,y,r,'#3fa7b8',()=>{bands(c,x,y,r,['#5cc0cc','#3fa7b8','#62c6d0','#3596a8','#5cc0cc'],511,.05);c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.arc(x,y,r,0,7);c.fill()});return F(x,y,r)});
PL('dimidium','51 Pegasi b "Dimidium" · first planet found around a Sun-like star',(c,x,y,r)=>{glow(c,x,y,r*.9,r*1.25,'255,140,60',.5);globe(c,x,y,r,'#c8743a',()=>bands(c,x,y,r,['#e8a060','#b85c28','#e09050','#a84e20','#e8a060','#c06830'],521,.05));return F(x,y,r)});
PL('hd189733b','HD 189733 b · deep-blue planet where it rains glass sideways',(c,x,y,r)=>{globe(c,x,y,r,'#1f4fbf',()=>{bands(c,x,y,r,['#2a5ccc','#1f4fbf','#2f66d6','#1a44a8','#2a5ccc'],531,.03);c.strokeStyle='rgba(220,240,255,.8)';c.lineWidth=r*.04;const R=rng(532);for(let i=0;i<14;i++){const px=x+(R()-.5)*2*r,py=y+(R()-.5)*2*r;c.beginPath();c.moveTo(px,py);c.lineTo(px+r*.35,py+r*.06);c.stroke()}});return F(x,y,r)});
PL('osiris','HD 209458 b "Osiris" · planet with a comet-like tail',(c,x,y,r)=>{if(REAL){c.save();c.translate(x+r*1.25,y-r*.45);c.rotate(-.27);RL.cloud(c,0,0,r*1.75,['#2a4a8c','#7fa8ee','#e0f0ff'],63,.9,0,1,.5);c.restore();globe(c,x,y,r);return F(x,y,r)}const g=c.createLinearGradient(x,y,x+r*2.6,y-r*.7);g.addColorStop(0,'rgba(150,200,255,.7)');g.addColorStop(1,'rgba(150,200,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(x,y-r*.95);c.quadraticCurveTo(x+r*1.6,y-r*1.3,x+r*2.7,y-r*1.1);c.quadraticCurveTo(x+r*1.6,y+r*.2,x,y+r*.95);c.closePath();c.fill();
 globe(c,x,y,r,'#5b78c8',()=>bands(c,x,y,r,['#6d8ad6','#5b78c8','#7894de','#4c68b8'],541,.04));return F(x,y,r)},{th:.3,ox:-.12});
PL('kepler16b','Kepler-16b · cold planet with two suns',(c,x,y,r)=>{sun(c,x-r*1.55,y-r*1.15,r*.32,'K',551,{glow:1.8});sun(c,x-r*1.05,y-r*1.45,r*.2,'M',552,{glow:1.8});
 globe(c,x,y,r,'#a39a8c',()=>bands(c,x,y,r,['#b5ad9f','#9a9182','#b0a797','#8f8677','#b5ad9f'],553,.04));return F(x,y,r)},{th:.3,ox:.1,oy:.08});
PL('j1407b','J1407b · "Super Saturn" with enormous rings',(c,x,y,r)=>{const rot=-.35,cols=['#e6c79a','#c9935e','#f0dcb4','#a8744a','#e0b886'],rg=f=>cols.forEach((col,i)=>{c.save();c.globalAlpha=.8;ring(c,x,y,r,r*(1.3+i*.3),r*(.42+i*.1),rot,f,r*.22,col);c.restore()});rg(false);
 globe(c,x,y,r*.6,'#c08a5a',()=>bands(c,x,y,r*.6,['#d09a68','#b07a4a','#d8a878','#a87048'],561,.05));return{f:[x,y,r*.55],a:()=>rg(true)}},{th:.19});
PL('wasp76b','WASP-76b · ultra-hot planet where it rains iron',(c,x,y,r)=>{glow(c,x,y,r*.9,r*1.25,'255,120,40',.5);globe(c,x,y,r,'#ff8a3a',()=>{c.fillStyle='#4a3552';c.beginPath();c.arc(x+r*1.3,y,r*1.25,0,7);c.fill();c.fillStyle='#d8dde8';const R=rng(571);for(let i=0;i<10;i++){const px=x+r*(.15+R()*.7),py=y+(R()-.5)*1.6*r;c.beginPath();c.ellipse(px,py,r*.035,r*.07,0,0,7);c.fill()}});return F(x,y,r)});
PL('kelt9b','KELT-9b · hotter than most stars',(c,x,y,r)=>{glow(c,x,y,r*.9,r*1.4,'180,210,255',.6);globe(c,x,y,r,'#e8f0ff',()=>{c.lineWidth=r*.22;c.strokeStyle='rgba(255,170,80,.6)';c.beginPath();c.arc(x,y,r*.95,0,7);c.stroke();bands(c,x,y,r*.8,['rgba(255,255,255,.4)','rgba(200,220,255,.4)','rgba(255,255,255,.4)'],581,.04)},true);return F(x,y,r)});
PL('tres2b','TrES-2b · darkest planet known (blacker than coal)',(c,x,y,r)=>{globe(c,x,y,r,'#16131a',()=>{glow(c,x+r*.2,y+r*.2,r*.1,r*.9,'200,40,30',.35);bands(c,x,y,r,['rgba(60,40,50,.5)','rgba(0,0,0,0)','rgba(60,40,50,.4)','rgba(0,0,0,0)'],591,.05)});return{f:[x,y,r*.9],ink:'#fff'}});
PL('wasp12b','WASP-12b · egg-shaped planet being eaten by its star',(c,x,y,r)=>{if(REAL){c.save();c.translate(x-r*1.5,y+r*.1);RL.cloud(c,0,0,r*1.35,['#7a2410','#f08048','#ffe0a8'],71,1,0,1,.42);c.restore();shape(c,oval(c,x,y,r*1.3,r*.85,0),x,y,r);return F(x,y,r,.8)}const g=c.createLinearGradient(x-r*1.2,y,x-r*2.6,y+r*.3);g.addColorStop(0,'rgba(255,150,90,.7)');g.addColorStop(1,'rgba(255,150,90,0)');c.fillStyle=g;c.beginPath();c.moveTo(x-r*1.1,y-r*.25);c.quadraticCurveTo(x-r*2,y-r*.2,x-r*2.7,y+r*.45);c.quadraticCurveTo(x-r*1.9,y+r*.3,x-r*1.1,y+r*.25);c.closePath();c.fill();
 shape(c,oval(c,x,y,r*1.3,r*.85,0),x,y,r,'#d8613a',()=>bands(c,x,y,r,['#e8784a','#c4532e','#e06e40','#b84a28','#e8784a'],601,.04));return F(x,y,r,.8)},{th:.27,ox:.1});
PL('kepler452b','Kepler-452b · "Earth\'s older cousin"',(c,x,y,r)=>{globe(c,x,y,r,'#3f8fb0',()=>{blob(c,x-r*.35,y-r*.15,r*.6,611,'#9a9a4a');blob(c,x+r*.45,y+r*.4,r*.5,612,'#b08a4a');blob(c,x+r*.3,y-r*.6,r*.3,613,'#6a9a4a');c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=r*.09;c.beginPath();c.arc(x,y+r*1.05,r*.8,1.2*P,1.7*P);c.stroke()});return F(x,y,r)});
PL('phobetor','Phobetor · planet orbiting a dead star (pulsar)',(c,x,y,r)=>{globe(c,x,y,r,'#6a6478',()=>{craters(c,x,y,r,621,'#555064',7);glow(c,x-r*.7,y-r*.7,r*.1,r*1.2,'170,130,255',.5);c.globalAlpha=.7;streak(c,x,y,r,'#c8b4ff',.09,[[-.8,-.55],[-.35,-.8],[.1,-.65],[.55,-.85]]);c.globalAlpha=1});return F(x,y,r)});
PL('methuselah','Methuselah · oldest planet known (almost as old as the universe)',(c,x,y,r)=>{globe(c,x,y,r,'#c9bfae',()=>{bands(c,x,y,r,['#d6cdbd','#bdb2a0','#d2c8b7','#b3a895','#d6cdbd','#c0b5a3'],631,.04);cracks(c,x,y,r,632,'rgba(120,110,95,.4)',5)});return F(x,y,r)});

/* Moons: by planet (nearest to the Sun first), then nearest to their planet first.
   Planets with more than 10 moons only list moons at least 150 km across. */
def('moon','Our Moon','moons',(c,x,y,r)=>{globe(c,x,y,r,'#d5d8de',()=>craters(c,x,y,r,31,'#b3b8c2',10));return F(x,y,r)});
def('phobos','Phobos · Mars','moons',(c,x,y,r)=>{shape(c,lumpy(c,x,y,r*1.15,r*.85,7,.14),x,y,r,'#8c7a6b',()=>craters(c,x,y,r,201,'#6f5f52',7,.18));return F(x,y,r,.8)});
def('deimos','Deimos · Mars','moons',(c,x,y,r)=>{shape(c,lumpy(c,x,y,r*1.05,r*.9,19,.1),x,y,r,'#b3a08c',()=>craters(c,x,y,r,211,'#9a8875',5));return F(x,y,r,.82)});
MO('amalthea','Amalthea · Jupiter',(c,x,y,r)=>{rocky(c,x,y,r,'#a9533a','#8a412c',701,1.3,.8,.12,5);return F(x,y,r,.75)},{th:.32});
def('io','Io · Jupiter','moons',(c,x,y,r)=>{globe(c,x,y,r,'#f2d14b',()=>{dots(c,x,y,r,221,'#e07b2a',9,.06,.1);dots(c,x,y,r,222,'#3b2a1a',8,.03,.04);dots(c,x,y,r,223,'#fff8d8',6,.04,.06)});return F(x,y,r)});
def('europa','Europa · Jupiter','moons',(c,x,y,r)=>{globe(c,x,y,r,'#efe4cf',()=>{cracks(c,x,y,r,231,'#a0603a',9);dots(c,x,y,r,232,'rgba(160,96,58,.25)',6,.08,.1)});return F(x,y,r)});
def('ganymede','Ganymede · Jupiter','moons',(c,x,y,r)=>{globe(c,x,y,r,'#8e8072',()=>{blob(c,x+r*.3,y-r*.2,r*.6,4,'#c9bdae');blob(c,x-r*.5,y+r*.5,r*.4,6,'#b8ab9b');craters(c,x,y,r,241,'#e8e0d4',4,.07)});return F(x,y,r)});
def('callisto','Callisto · Jupiter','moons',(c,x,y,r)=>{globe(c,x,y,r,'#5d544c',()=>dots(c,x,y,r,251,'#d8d0c4',22,.02,.05));return{f:[x,y,r*.9],ink:'#fff'}});
rockM('janus','Janus · Saturn','#a8a39c','#8c8780',711,1.15,.85,.12,6);
def('mimas','Mimas · Saturn (the Death Star moon)','moons',(c,x,y,r)=>{globe(c,x,y,r,'#c9c9c9',()=>{craters(c,x,y,r,281,'#b0b0b0',7);c.beginPath();c.arc(x+r*.42,y-r*.38,r*.34,0,7);c.fillStyle='#a5a5a5';c.fill();c.lineWidth=r*.05;c.strokeStyle='#8a8a8a';c.stroke();c.beginPath();c.arc(x+r*.42,y-r*.38,r*.06,0,7);c.fillStyle='#d8d8d8';c.fill()});return{f:[x-r*.12,y+r*.1,r*.75]}});
def('enceladus','Enceladus · Saturn','moons',(c,x,y,r)=>{globe(c,x,y,r,'#f4f8fb',()=>{c.strokeStyle='#7fb8e0';c.lineWidth=r*.07;for(let i=0;i<4;i++){c.beginPath();c.moveTo(x-r*.7+i*r*.1,y+r*.55+i*r*.1);c.quadraticCurveTo(x,y+r*.4+i*r*.12,x+r*.6+i*r*.1,y+r*.6+i*r*.1);c.stroke()}craters(c,x,y-r*.3,r*.6,271,'#dfe8ef',4)});return{f:[x,y-r*.1,r*.82]}});
ballM('tethys','Tethys · Saturn','#e6e6e4','#c8c8c6',721,6,(c,x,y,r)=>{c.beginPath();c.arc(x-r*.45,y-r*.35,r*.36,0,7);c.fillStyle='#cfcfcd';c.fill();c.lineWidth=r*.04;c.strokeStyle='#b3b3b1';c.stroke();streak(c,x,y,r,'#b8b8b6',.07,[[-.2,1],[.15,.4],[.35,-.2],[.4,-1]])});
ballM('dione','Dione · Saturn','#c4c3c1','#a8a7a5',731,7,(c,x,y,r)=>{c.globalAlpha=.85;for(let i=0;i<4;i++)streak(c,x,y,r,'#f4f4f2',.05,[[.1+i*.15,-.9],[.3+i*.12,-.2],[.15+i*.15,.6]]);c.globalAlpha=1});
ballM('rhea','Rhea · Saturn','#d6d4d0','#b8b6b2',741,14);
def('titan','Titan · Saturn','moons',(c,x,y,r)=>{if(!REAL){c.beginPath();c.arc(x,y,r*1.12,0,7);c.fillStyle='rgba(255,190,90,.35)';c.fill()}globe(c,x,y,r,'#e0a043',()=>bands(c,x,y,r,['#e8b060','#d99838','#e6a850','#cf8c30'],261,.03),true);return F(x,y,r)});
MO('hyperion','Hyperion · Saturn (the sponge moon)',(c,x,y,r)=>{shape(c,lumpy(c,x,y,r*1.15,r*.85,751,.16),x,y,r,'#c2a982',()=>{const R=rng(752);for(let i=0;i<26;i++){const a=R()*6.283,d=Math.sqrt(R())*r,cr=r*(.06+R()*.1),px=x+Math.cos(a)*d*1.1,py=y+Math.sin(a)*d*.85;c.beginPath();c.arc(px,py,cr,0,7);c.fillStyle='#3e3122';c.fill();c.lineWidth=r*.025;c.strokeStyle='#e0cba6';c.stroke()}});return F(x,y,r,.75)});
MO('iapetus','Iapetus · Saturn (two-tone moon)',(c,x,y,r)=>{globe(c,x,y,r,'#eeeae2',()=>{c.beginPath();c.moveTo(x-r*.1,y-r*1.1);c.bezierCurveTo(x+r*.5,y-r*.4,x-r*.5,y+r*.4,x+r*.1,y+r*1.1);c.lineTo(x-r*1.2,y+r*1.1);c.lineTo(x-r*1.2,y-r*1.1);c.closePath();c.fillStyle='#4b3a2c';c.fill();craters(c,x+r*.4,y,r*.6,762,'#d6d0c4',4);streak(c,x,y,r,'rgba(0,0,0,.35)',.05,[[-1,.05],[0,0],[1,.05]])});return{f:[x,y,r*.9],ink:'#1b1f3b'}});
rockM('phoebe','Phoebe · Saturn','#4d4741','#3b3631',771,1.05,.95,.08,9);
rockM('puck','Puck · Uranus','#6e6c6a','#5a5856',781,1,.92,.08,6);
MO('miranda','Miranda · Uranus (patchwork moon)',(c,x,y,r)=>{globe(c,x,y,r,'#b9bcbf',()=>{c.strokeStyle='#8f9397';c.lineWidth=r*.05;for(let i=0;i<4;i++){c.beginPath();c.moveTo(x-r*.9,y+r*(.1+i*.14));c.lineTo(x-r*.3,y+r*(-.2+i*.14));c.lineTo(x+r*.2,y+r*(.15+i*.14));c.stroke()}c.fillStyle='#d6d9dc';c.beginPath();c.rect(x+r*.15,y-r*.8,r*.55,r*.45);c.fill();craters(c,x,y,r,792,'#a0a4a8',4)});return F(x,y,r)});
ballM('ariel','Ariel · Uranus','#c9c6c2','#aeaba7',801,5,(c,x,y,r)=>cracks(c,x,y,r,802,'#8f8c88',5));
ballM('umbriel','Umbriel · Uranus','#5f5d5b','#4c4a48',811,8,(c,x,y,r)=>{c.lineWidth=r*.09;c.strokeStyle='#d8d6d2';c.beginPath();c.arc(x+r*.1,y-r*.62,r*.2,0,7);c.stroke()});
ballM('titania','Titania · Uranus','#b3a89e','#968b82',821,7,(c,x,y,r)=>cracks(c,x,y,r,822,'#7c736b',4));
ballM('oberon','Oberon · Uranus','#9a8c80','#7e7166',831,7,(c,x,y,r)=>{c.globalAlpha=.6;streak(c,x,y,r,'#e6ddd4',.03,[[.2,.1],[.6,.35]]);streak(c,x,y,r,'#e6ddd4',.03,[[.2,.1],[-.1,.55]]);c.globalAlpha=1});
rockM('sycorax','Sycorax · Uranus','#b56a4f','#96553e',841,1.1,.9,.1,4);
rockM('despina','Despina · Neptune','#5c5a58','#484644',851,1.1,.85,.12,5);
rockM('galatea','Galatea · Neptune','#666462','#52504e',861,1.15,.85,.12,5);
rockM('larissa','Larissa · Neptune','#605d5a','#4c4a47',871,1.25,.85,.1,6);
MO('proteus','Proteus · Neptune',(c,x,y,r)=>{rocky(c,x,y,r,'#5a5753','#46433f',881,1.05,.95,.16,6);if(!REAL){c.beginPath();c.arc(x-r*.3,y+r*.15,r*.32,0,7);c.fillStyle='rgba(40,38,35,.5)';c.fill()}return F(x,y-r*.1,r,.75)});
def('triton','Triton · Neptune','moons',(c,x,y,r)=>{globe(c,x,y,r,'#e9c9bf',()=>{dots(c,x,y,r,291,'#d5ada0',40,.03,.03);c.beginPath();c.ellipse(x,y+r*.9,r*.9,r*.45,0,0,7);c.fillStyle='#f6e3dc';c.fill()});return F(x,y,r)});
ballM('nereid','Nereid · Neptune','#a7a6a4','#8c8b89',891,5);
ballM('vanth','Vanth · Orcus','#8f8580','#77706b',901,4);
def('charon','Charon · Pluto','moons',(c,x,y,r)=>{globe(c,x,y,r,'#a9a49f',()=>{craters(c,x,y,r,301,'#928d88',6);c.beginPath();c.ellipse(x,y-r*.95,r*.6,r*.3,0,0,7);c.fillStyle='#8b4a3a';c.fill()});return F(x,y,r)});
rockM('styx','Styx · Pluto','#c8c6c2','#adaba7',911,1.2,.8,.15,3);
MO('nix','Nix · Pluto',(c,x,y,r)=>{rocky(c,x,y,r,'#d6d3cf','#bbb8b4',921,1.3,.75,.12,3);if(!REAL){c.beginPath();c.arc(x+r*.4,y-r*.1,r*.18,0,7);c.fillStyle='#b86a55';c.fill()}return F(x-r*.2,y,r,.7)},{th:.32});
MO('kerberos','Kerberos · Pluto (double-lobed)',(c,x,y,r)=>{globe(c,x-r*.55,y+r*.2,r*.55,'#9e9b97',()=>craters(c,x-r*.55,y+r*.2,r*.55,931,'#85827e',3));globe(c,x+r*.45,y-r*.15,r*.68,'#a8a5a1',()=>craters(c,x+r*.45,y-r*.15,r*.68,932,'#8f8c88',4));return F(x+r*.45,y-r*.15,r*.68)},{th:.32});
rockM('hydra','Hydra · Pluto','#eceae6','#d2d0cc',941,1.3,.8,.14,3);
ballM('actaea','Actaea · Salacia','#5e524c','#4c423d',951,3);
ballM('namaka','Namaka · Haumea','#efefec','#d8d8d4',961,3);
ballM('hiiaka','Hiʻiaka · Haumea','#f6f6f3','#deded9',971,4);
ballM('weywot','Weywot · Quaoar','#9a6c5c','#80584a',981,3);
ballM('xiangliu','Xiangliu · Gonggong','#a85a44','#8c4936',991,3);
ballM('dysnomia','Dysnomia · Eris','#56524f','#44413e',1001,4);

/* Proxima flares up all the time: a big burst of flames leaps off one side, with a small one opposite */
function PROX(c,x,y,r){
 const p=(a,d)=>[x+Math.cos(a)*r*d,y+Math.sin(a)*r*d];
 // one tongue of fire: rooted at angle t (half width w), h high, its tip swept sideways by l
 const tongue=(t,w,h,l)=>{c.moveTo(...p(t-w,.9));c.bezierCurveTo(...p(t-w*.95,1+h*.42),...p(t-w*.1+l*.1,1+h*.55),...p(t+l,1+h));c.bezierCurveTo(...p(t+w*.55+l*.45,1+h*.66),...p(t+w*1.05,1+h*.4),...p(t+w,.9));c.closePath()};
 // angle, half width, height, sweep
 const BIG=[[-1.42,.14,.17,.1],[-1.18,.17,.34,.12],[-.86,.21,.62,.13],[-.52,.18,.42,.13],[-.26,.14,.2,.1]],SMALL=[[2.2,.11,.13,.07],[2.42,.13,.24,.08],[2.66,.1,.12,.06]],all=BIG.concat(SMALL);
 glow(c,...p(-.85,1.05),r*.05,r*1.05,'255,120,50',.6);
 if(REAL){const R=rng(1109);c.save();c.globalCompositeOperation='lighter';
  for(const[t,w,h,l]of all)for(let i=0;i<9;i++){const k=.35+R()*.75,t2=t+(R()*2-1)*w*.9,g=c.createRadialGradient(x,y,r*.95,x,y,r*(1+h*k));g.addColorStop(0,'rgba(255,190,90,.34)');g.addColorStop(.45,'rgba(255,105,35,.24)');g.addColorStop(1,'rgba(200,30,10,0)');c.fillStyle=g;c.beginPath();tongue(t2,w*(.25+R()*.55),h*k,l*(.4+R()*1.2));c.fill()}
  c.restore();sun(c,x,y,r,'M',1101,{glow:1.6});return}
 const g=c.createRadialGradient(x,y,r,x,y,r*1.6);g.addColorStop(0,'#ffa53d');g.addColorStop(.55,'#ff6a2b');g.addColorStop(1,'#ee3b28');
 // outline first, then the colour over it, so the tongues melt into one fire
 c.save();c.lineJoin='round';c.beginPath();for(const q of all)tongue(...q);c.lineWidth=LW(r)*2;c.strokeStyle=OUT;c.stroke();c.fillStyle=FLAT?'#ff7a2e':g;for(const q of all){c.beginPath();tongue(...q);c.fill()}
 c.fillStyle='#ffd45e';for(const[t,w,h,l]of all){c.beginPath();tongue(t+.01,w*.58,h*.58,l*.75);c.fill()}
 c.fillStyle='#fff3bd';for(const[t,w,h,l]of BIG.slice(1,4)){c.beginPath();tongue(t+.01,w*.28,h*.32,l*.5);c.fill()}c.restore();
 for(const[a,d,s]of[[-1.2,1.52,.05],[-.38,1.58,.06],[-.62,1.8,.04]]){const q=p(a,d);c.beginPath();c.arc(q[0],q[1],r*s,0,7);fillStroke(c,'#ffc66b',r*.6)}
 sun(c,x,y,r,'M',1101,{cells:9,glow:1.3});
}
/* Stars and clusters, nearest first. k = how much bigger than a normal stamp it lands (giants are huge!) */
SR('sun','Sun · our yellow star',(c,x,y,r)=>{if(REAL){sun(c,x,y,r,'G',1099,{glow:1.7});RL.flare(c,x,y,r,-2.62,.27,.12,'G',5);RL.burst(c,x,y,r,-.75,.56,'G',9);return F(x,y,r)}
 for(let i=0;i<12;i++){const a=i/12*2*P+.13,L=r*(i%2?1.36:1.55);c.beginPath();c.moveTo(x+Math.cos(a-.2)*r*.9,y+Math.sin(a-.2)*r*.9);c.lineTo(x+Math.cos(a)*L,y+Math.sin(a)*L);c.lineTo(x+Math.cos(a+.2)*r*.9,y+Math.sin(a+.2)*r*.9);c.closePath();fillStroke(c,i%2?'#ffb627':'#ff8c1a',r)}
 globe(c,x,y,r,'#ffd23f',()=>{blob(c,x-r*.4,y+r*.5,r*.4,4,'rgba(255,170,40,.45)');blob(c,x+r*.55,y-r*.3,r*.3,8,'rgba(255,245,170,.5)')});return F(x,y,r)},{th:.26});
SR('proxima','Proxima Centauri · small red dwarf, nearest star to the Sun',(c,x,y,r)=>{PROX(c,x,y,r);return F(x,y,r)},{k:.5,th:.29,oy:.07,ox:-.05});
SR('alphacen','Alpha Centauri A + B · a pair of suns',(c,x,y,r)=>{sun(c,x+r*.8,y+r*.35,r*.62,'K',1111);sun(c,x-r*.45,y-r*.1,r*.82,'G',1112);return F(x-r*.45,y-r*.1,r*.82)},{th:.28,k:1.1});
SR('sirius','Sirius A + B · brightest star at night, with a tiny white dwarf',(c,x,y,r)=>{sun(c,x-r*.15,y,r,'A',1121);sun(c,x+r*1.3,y-r*.8,r*.16,'A',1122,{glow:3.2});return F(x-r*.15,y,r)},{th:.28,k:1.2});
SR('vega','Vega · spins so fast it is squashed',(c,x,y,r)=>{const d=f=>{if(REAL){c.save();c.globalAlpha=.7;ring(c,x,y,r,r*1.95,r*.5,-.1,f,r*.55,'#c9a27a');c.restore();return}c.save();c.globalAlpha=.45;c.beginPath();c.ellipse(x,y,r*1.95,r*.5,-.1,f?0:P,f?P:2*P);c.lineWidth=r*.28;c.strokeStyle='#c9b08f';c.stroke();c.restore()};d(false);sun(c,x,y,r,'A',1131,{rx:1.15,ry:.9});return{f:[x,y,r*.88],a:()=>d(true)}},{th:.26,k:1.3});
SR('arcturus','Arcturus · orange giant',(c,x,y,r)=>{sun(c,x,y,r,'K',1141,{cells:9});return F(x,y,r)},{k:2});
SR('capella','Capella · four stars: two giants + two red dwarfs',(c,x,y,r)=>{sun(c,x+r*1.45,y-r*.95,r*.15,'M',1151,{glow:2.2});sun(c,x+r*1.78,y-r*.72,r*.13,'M',1152,{glow:2.2});sun(c,x+r*.5,y+r*.25,r*.6,'G',1153);sun(c,x-r*.5,y-r*.1,r*.66,'K',1154);return F(x-r*.5,y-r*.1,r*.66)},{th:.26,k:1.7});
SR('castor','Castor · six stars in three pairs',(c,x,y,r)=>{sun(c,x+r*1.25,y+r*.95,r*.17,'M',1161,{glow:2});sun(c,x+r*1.55,y+r*.78,r*.15,'M',1162,{glow:2});sun(c,x+r*.95,y-r*.35,r*.16,'M',1163,{glow:2});sun(c,x+r*.45,y+r*.1,r*.46,'A',1164);sun(c,x-r*.1,y-r*.62,r*.18,'M',1165,{glow:2});sun(c,x-r*.55,y-r*.05,r*.58,'A',1166);return F(x-r*.55,y-r*.05,r*.58)},{th:.28,k:1.5});
SR('aldebaran','Aldebaran · orange giant, the eye of the Bull',(c,x,y,r)=>{sun(c,x,y,r,'K',1171,{cells:10});return F(x,y,r)},{k:2.3});
SR('algol','Algol · the "Demon Star" (a pair that blinks)',(c,x,y,r)=>{sun(c,x-r*.3,y,r*.82,'B',1181);sun(c,x+r*.62,y+r*.12,r*.62,'K',1182,{glow:0});c.save();c.globalAlpha=.35;c.fillStyle='#000';c.beginPath();c.arc(x+r*.62,y+r*.12,r*.62,0,7);c.fill();c.restore();return F(x-r*.42,y,r*.66)},{th:.3,k:1.4});
SR('polaris','Polaris · the North Star (three stars)',(c,x,y,r)=>{sun(c,x+r*1.7,y+r*.65,r*.24,'F',1191,{glow:2});sun(c,x,y,r,'F',1192,{cells:8});sun(c,x+r*.98,y-r*.72,r*.17,'F',1193,{glow:2});return F(x,y,r)},{th:.26,k:2.2});
SR('pleiades','Pleiades · the Seven Sisters star cluster',(c,x,y,r)=>{c.save();c.globalAlpha=.4;const R=rng(1201);if(REAL)RL.cloud(c,x,y,r*1.9,['#16307c','#5a8cf0','#d8e8ff'],12,.9);else for(let i=0;i<7;i++)streak(c,x,y,r,'#8fb8ff',.18+R()*.15,[[-1.6+R()*.4,-.8+R()*1.6],[-.4+R()*.8,-.6+R()*1.2],[1.2+R()*.4,-.8+R()*1.6]]);c.restore();
 for(const[a,b,k]of[[1.5,-.75,.2],[-1.25,-.35,.3],[-.65,-.75,.25],[.5,-.55,.27],[.95,.15,.3],[.35,.6,.22],[-.55,.5,.21],[-.05,-.15,.4]])sun(c,x+a*r,y+b*r,r*k,'B',1202+Math.round(a*10),{glow:2.2});return F(x-r*.05,y-r*.15,r*.4)},{th:.26,k:2});
SR('betelgeuse','Betelgeuse · red supergiant',(c,x,y,r)=>{sun(c,x,y,r,'M',1211,{cells:7,lumpy:.05});return F(x,y,r)},{k:3.4});
SR('antares','Antares · red supergiant with a little blue buddy',(c,x,y,r)=>{sun(c,x,y,r,'M',1221,{cells:8,lumpy:.04});sun(c,x+r*1.35,y-r*.85,r*.18,'B',1222,{glow:2.4});return F(x,y,r)},{th:.32,k:3.3});
SR('rigel','Rigel · blue supergiant',(c,x,y,r)=>{sun(c,x,y,r,'B',1231,{cells:6});sun(c,x+r*1.4,y+r*.75,r*.17,'B',1232,{glow:2.4});return F(x,y,r)},{th:.32,k:2.6});
SR('trapezium','Trapezium · four baby stars in the Orion Nebula',(c,x,y,r)=>{glow(c,x,y,r*.2,r*1.9,'255,120,190',.45);glow(c,x+r*.3,y-r*.2,r*.1,r*1.2,'120,200,255',.3);if(REAL)RL.cloud(c,x,y,r*2,['#5a1240','#e0609a','#bfe8ff'],21,.9);
 for(const[a,b,k]of[[-.6,-.45,.3],[.62,-.35,.34],[-.35,.6,.28],[.52,.52,.24]])sun(c,x+a*r,y+b*r,r*k,'B',1241+Math.round(a*10),{glow:2});return F(x+r*.62,y-r*.35,r*.34)},{th:.3,k:1.8});
SR('tabby',"Tabby's Star · the star with mystery dimming",(c,x,y,r)=>{sun(c,x,y,r,'F',1251);c.fillStyle='rgba(30,22,48,.85)';const R=rng(1252);for(let i=0;i<7;i++){const t=R(),px=x+(t-.5)*2.2*r,py=y+(t-.5)*.9*r+(R()-.5)*r*.4;lumpy(c,px,py,r*(.12+R()*.2),r*(.08+R()*.12),1253+i,.3)();c.fill()}return F(x,y-r*.05,r)},{k:1.3});
SR('vycma','VY Canis Majoris · red hypergiant wrapped in dust',(c,x,y,r)=>{if(REAL)RL.cloud(c,x,y,r*2.2,['#3c1410','#a84a26','#ffb878'],33,.95);c.save();c.globalAlpha=.35;const R=rng(1261);for(let i=REAL?6:0;i<6;i++){lumpy(c,x+(R()-.5)*r*1.6,y+(R()-.5)*r*1.6,r*(.6+R()*.5),r*(.5+R()*.4),1262+i,.3)();c.fillStyle=R()<.5?'#a0442c':'#7a3a2a';c.fill()}c.restore();sun(c,x,y,r,'M',1263,{cells:7,lumpy:.07});return F(x,y,r)},{k:3.8});
SR('crab','Crab Pulsar · a spinning neutron star',(c,x,y,r)=>{if(REAL)RL.cloud(c,x,y,r*2.1,['#23406e','#c85a3a','#ffe0a8'],44,1,0,1,.78);else{c.save();c.globalAlpha=.3;shape(c,lumpy(c,x,y,r*1.6,r*1.2,1271,.15),x,y,r,'#ff8a5c');c.restore();c.save();c.globalAlpha=.6;cracks(c,x,y,r*1.3,1272,'#ffb08a',7);c.restore()}
 for(const s of[-1,1]){const a=-.9+(s>0?0:P),g=c.createLinearGradient(x,y,x+Math.cos(a)*r*2.5,y+Math.sin(a)*r*2.5);g.addColorStop(0,'rgba(220,240,255,.95)');g.addColorStop(1,'rgba(160,200,255,0)');c.fillStyle=g;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a-.17)*r*2.5,y+Math.sin(a-.17)*r*2.5);c.lineTo(x+Math.cos(a+.17)*r*2.5,y+Math.sin(a+.17)*r*2.5);c.closePath();c.fill()}
 sun(c,x,y,r*.32,'B',1273,{glow:3});return F(x,y,r*.32)},{th:.24,k:1.2});
SR('etacar','Eta Carinae · giant double star blowing out two huge clouds',(c,x,y,r)=>{const rot=-.65;for(const s of[-1,1]){const cx=x+Math.cos(rot)*r*.78*s,cy=y+Math.sin(rot)*r*.78*s;shape(c,oval(c,cx,cy,r*.82,r*.6,rot),cx,cy,r*.8,'#e09a6a',()=>{dots(c,cx,cy,r*.6,1281+s,'rgba(150,80,50,.45)',12,.05,.08);dots(c,cx,cy,r*.6,1283+s,'rgba(255,220,180,.5)',8,.04,.05)},true)}
 c.save();c.globalAlpha=.4;if(REAL){c.translate(x,y);c.rotate(rot);RL.cloud(c,0,0,r*1.3,['#7a3a20','#ffc090','#fff0dc'],82,1,0,.4,1);}else{c.beginPath();c.ellipse(x,y,r*.35,r*1.2,rot,0,7);c.fillStyle='#ffd0a8';c.fill()}c.restore();sun(c,x,y,r*.3,'B',1285,{glow:2.6});return F(x,y,r*.42)},{th:.26,k:2.4});
SR('uyscuti','UY Scuti · red supergiant',(c,x,y,r)=>{sun(c,x,y,r,'M',1291,{cells:9,lumpy:.04});c.save();c.globalAlpha=.35;c.fillStyle='#ffb070';c.beginPath();c.arc(x,y,r,0,7);if(!REAL)c.fill();c.restore();return F(x,y,r)},{k:3.7});
SR('omegacen','Omega Centauri · ten million stars in one ball',(c,x,y,r)=>{glow(c,x,y,0,r*1.5,'255,230,170',.55);const R=rng(1301),cols=['#fff6d8','#ffe08a','#ffb36b','#ffffff','#ffd0a0'];for(let i=0;i<300;i++){const a=R()*6.283,d=Math.pow(R(),1.7)*r*1.45;c.fillStyle=cols[i%5];c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.02+R()*.035),0,7);c.fill()}return F(x,y,r*.55)},{k:2.3});
SR('st218','Stephenson 2-18 · one of the biggest stars known',(c,x,y,r)=>{sun(c,x,y,r,'M',1311,{cells:8,lumpy:.06});c.save();c.globalAlpha=.25;c.fillStyle='#600';c.beginPath();c.arc(x,y,r,0,7);if(!REAL)c.fill();c.restore();return F(x,y,r)},{k:4.3});
SR('pistol','Pistol Star · blue hypergiant inside the Pistol Nebula',(c,x,y,r)=>{if(REAL)RL.cloud(c,x,y,r*2.3,['#5c1230','#e8508a','#ffc8dc'],57,1,.68);c.save();c.globalAlpha=REAL?0:.55;c.lineCap='round';c.strokeStyle='#ff6f91';c.lineWidth=r*.4;c.beginPath();c.arc(x,y,r*1.55,P*.55,P*2.05);c.stroke();c.lineWidth=r*.16;c.strokeStyle='#ffb0c4';c.beginPath();c.arc(x,y,r*1.55,P*.7,P*1.9);c.stroke();c.restore();sun(c,x,y,r*.85,'O',1321,{glow:1.6});return F(x,y,r*.85)},{th:.27,k:2.9});
SR('r136a1','R136a1 · the most massive star known',(c,x,y,r)=>{glow(c,x,y,r*.3,r*2.1,'140,180,255',.45);const R=rng(1331);for(let i=0;i<26;i++){const a=R()*6.283,d=r*(1.05+R()*.9);sun(c,x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.05+R()*.08),R()<.8?'B':'O',1332+i,{glow:2.4})}sun(c,x,y,r,'O',1360,{glow:1.8});return F(x,y,r)},{th:.24,k:2});

/* Space things */
def('star','Star','space',(c,x,y,r)=>{starPath(c,x,y,r*1.1,r*.55,5);const g=c.createRadialGradient(x-r*.3,y-r*.4,r*.1,x,y,r*1.1);g.addColorStop(0,'#fff3a6');g.addColorStop(1,'#ffb703');c.fillStyle=g;c.fill();c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke();return{f:[x,y+r*.1,r*.5]}},{th:.42});
def('rocket','Rocket','space',(c,x,y,r,f)=>{const q=r*.65,lw=Math.max(1.5,q*.06);c.lineWidth=lw;c.strokeStyle=OUT;
 tri(c,[x-q*.32,y+q],[x,y+q*1.8],[x+q*.32,y+q]);c.fillStyle='#ff8c1a';c.fill();c.stroke();
 tri(c,[x-q*.16,y+q],[x,y+q*1.45],[x+q*.16,y+q]);c.fillStyle='#ffd23f';c.fill();
 for(const s of[-1,1]){tri(c,[x+s*q*.52,y+q*.15],[x+s*q,y+q*1.05],[x+s*q*.5,y+q*.95]);c.fillStyle='#e8452c';c.fill();c.stroke()}
 c.beginPath();c.moveTo(x,y-q*1.6);c.bezierCurveTo(x+q*.78,y-q,x+q*.62,y+q*.4,x+q*.5,y+q);c.lineTo(x-q*.5,y+q);c.bezierCurveTo(x-q*.62,y+q*.4,x-q*.78,y-q,x,y-q*1.6);c.closePath();
 const g=c.createLinearGradient(x-q*.6,0,x+q*.6,0);g.addColorStop(0,'#c9cfe6');g.addColorStop(.35,'#fff');g.addColorStop(1,'#aab2cf');c.fillStyle=g;c.fill();
 c.save();c.clip();c.fillStyle='#e8452c';c.fillRect(x-q,y-q*1.7,q*2,q*.72);c.fillRect(x-q,y+q*.78,q*2,q*.3);c.restore();c.stroke();
 c.beginPath();c.arc(x,y-q*.25,q*.38,0,7);c.fillStyle='#4aa8ff';c.fill();c.lineWidth=Math.max(2,q*.1);c.strokeStyle='#8a93b3';c.stroke();c.lineWidth=lw;c.strokeStyle=OUT;c.stroke();
 if(!f||f==='none'){c.beginPath();c.arc(x-q*.12,y-q*.37,q*.1,0,7);c.fillStyle='rgba(255,255,255,.8)';c.fill()}
 return{f:[x,y-q*.25,q*.34]}},{th:.6});
def('ufo','UFO','space',(c,x,y,r)=>{c.beginPath();c.arc(x,y-r*.05,r*.62,P,0);c.closePath();const g=c.createLinearGradient(0,y-r*.7,0,y);g.addColorStop(0,'#d6f6ff');g.addColorStop(1,'#7fd3f0');c.fillStyle=g;c.fill();c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke();
 return{f:[x,y-r*.26,r*.44],a:()=>{c.beginPath();c.ellipse(x,y+r*.18,r*1.25,r*.4,0,0,7);const h=c.createLinearGradient(0,y-r*.2,0,y+r*.6);h.addColorStop(0,'#dfe4f2');h.addColorStop(1,'#8d97b8');c.fillStyle=h;c.fill();c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke();
  ['#ff6fae','#ffd23f','#8bd346','#4aa8ff','#ff8c1a'].forEach((col,i)=>{c.beginPath();c.arc(x+(i-2)*r*.45,y+r*.25-Math.abs(i-2)*r*.04,r*.1,0,7);c.fillStyle=col;c.fill();c.lineWidth=LW(r)*.6;c.stroke()})}}},{th:.34});
def('blackhole','Black hole','space',(c,x,y,r)=>{const rot=-.15;ring(c,x,y,r,r*1.7,r*.45,rot,false,r*.3,'#ff9f1c','#ffd23f');
 c.beginPath();c.arc(x,y,r*.75,0,7);c.fillStyle='#05060f';c.fill();c.lineWidth=r*.08;c.strokeStyle='#ffcf6e';c.stroke();c.lineWidth=LW(r);c.strokeStyle=OUT;c.beginPath();c.arc(x,y,r*.8,0,7);c.stroke();
 return{f:[x,y-r*.12,r*.62],ink:'#fff',a:()=>ring(c,x,y,r,r*1.7,r*.45,rot,true,r*.3,'#ff9f1c','#ffd23f')}},{th:.27});
def('galaxy','Galaxy','space',(c,x,y,r)=>{const g=c.createRadialGradient(x,y,0,x,y,r*1.3);g.addColorStop(0,'rgba(190,140,255,.6)');g.addColorStop(1,'rgba(120,80,220,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r*1.3,0,7);c.fill();
 const cols=['#ff8fd0','#b18cff','#6fb6ff'];for(let a=0;a<2;a++)for(let t=0;t<=1;t+=.02){const ang=a*P+t*3.4*P,d=t*1.2*r;c.beginPath();c.arc(x+Math.cos(ang)*d,y+Math.sin(ang)*d*.75,r*(.2*(1-t)+.04),0,7);c.fillStyle=cols[Math.floor(t*2.99)];c.globalAlpha=.85;c.fill()}
 c.globalAlpha=1;const k=c.createRadialGradient(x,y,0,x,y,r*.5);k.addColorStop(0,'#fffbe0');k.addColorStop(.6,'#ffe27a');k.addColorStop(1,'rgba(255,226,122,0)');c.fillStyle=k;c.beginPath();c.arc(x,y,r*.5,0,7);c.fill();return{f:[x,y,r*.42]}});
def('satellite','Satellite','space',(c,x,y,r)=>{c.lineWidth=LW(r);c.strokeStyle=OUT;c.beginPath();c.moveTo(x-r*1.4,y);c.lineTo(x+r*1.4,y);c.stroke();
 for(const s of[-1,1]){c.beginPath();c.rect(x+s*r*.6-(s<0?r*.85:0),y-r*.35,r*.85,r*.7);c.fillStyle='#3557d6';c.fill();c.stroke();c.save();c.clip();c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=r*.03;for(let i=1;i<4;i++){const xx=x+s*r*.6-(s<0?r*.85:0)+i*r*.85/4;c.beginPath();c.moveTo(xx,y-r*.35);c.lineTo(xx,y+r*.35);c.stroke()}c.restore()}
 c.beginPath();c.moveTo(x,y-r*.45);c.lineTo(x+r*.25,y-r*.85);c.stroke();c.beginPath();c.arc(x+r*.28,y-r*.9,r*.12,0,7);fillStroke(c,'#e8452c',r);
 rrect(c,x-r*.48,y-r*.48,r*.96,r*.96,r*.14);fillStroke(c,'#f4c542',r);return{f:[x,y,r*.42]}},{th:.3});

/* ---------- comets and asteroids ----------
 au: distance from the Sun [Earth = 1], for the order of the spray brush. Comets: at their closest to the Sun, which is also when their tails look like this.
 Their realistic look (real.js) is registered right here, so each one has its colours in one place. */
const realRock=(id,col,seed,o)=>{if(RL)RL.W[id]=Object.assign({t:'rock',col,cr:18,seed:seed*1.37+3},o)};
// an outline from K(angle), 1 = on the ellipse rx, ry
function form(c,x,y,rx,ry,seed,K,rot){const cs=Math.cos(rot||0),sn=Math.sin(rot||0),f=()=>{c.beginPath();for(let i=0;i<=64;i++){const a=i/32*P,k=K(a),X=Math.cos(a)*rx*k,Y=Math.sin(a)*ry*k;c.lineTo(x+X*cs-Y*sn,y+X*sn+Y*cs)}c.closePath()};f.g={rx,ry,k:K,seed,rot:rot||0};return f}
const dip=(a,at,w)=>{const d=Math.atan2(Math.sin(a-at),Math.cos(a-at))/w;return Math.exp(-d*d)};
const bump=s=>a=>.03*Math.sin(a*3+s)+.025*Math.sin(a*5+s*2.3);
const KTOP=p=>a=>Math.pow(Math.pow(Math.abs(Math.cos(a)),p)+Math.pow(Math.abs(Math.sin(a)),p),-1/p)+bump(p)(a)*.5; // spinning top: a ridge round the middle
const KBONE=(q,w)=>a=>1-q*(dip(a,P/2,w)+dip(a,-P/2,w))+bump(q*9)(a);   // two ends and a waist
const KBANANA=a=>1-.3*dip(a,-P/2,.5)+bump(2)(a);                       // a saddle on one side
/* One tail, streaming away from the head in the direction of aim(). len, w0, w1 (width at the head and at the end), bend: parts of r.
 Ion tails are straight and thin, dust tails wide and curved. stri: the stripes that some big dust tails have */
function tail(c,x,y,r,col,a,len,w0,w1,bend,seed,stri){
 const q=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)).join(','),pt=(t,s)=>{const o=(w0+(w1-w0)*t)*s+bend*t*t;return[x+r*(TU[0]*len*t+TV[0]*o),y+r*(TU[1]*len*t+TV[1]*o)]},E=pt(1,0);
 const grad=k=>{const g=c.createLinearGradient(x,y,E[0],E[1]);g.addColorStop(0,`rgba(${q},${k})`);g.addColorStop(.5,`rgba(${q},${k*.8})`);g.addColorStop(1,`rgba(${q},0)`);return g};
 c.save();c.beginPath();for(let i=0;i<=12;i++)c.lineTo(...pt(i/12,-1));for(let i=12;i>=0;i--)c.lineTo(...pt(i/12,1));c.closePath();c.fillStyle=grad(REAL?a*.45:a);c.fill();
 const R=rng(seed+77);
 if(REAL){ // many soft threads
  const n=Math.max(12,Math.round(16+w1*16));c.strokeStyle=grad(a*.36);
  for(let i=0;i<n;i++){const s=(R()+R())-1,e=.55+R()*.45,wv=(R()-.5)*.12,ph=R()*6;c.lineWidth=r*(w0+w1)*(.05+R()*.16);c.beginPath();for(let k=0;k<=9;k++){const t=k/9*e;c.lineTo(...pt(t,s+wv*Math.sin(t*7+ph)))}c.stroke()}
 }else{c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=r*.05;for(const s of w1>.35?[-.55,0,.5]:[0]){c.beginPath();for(let k=1;k<=8;k++)c.lineTo(...pt(k/8*(.62+.12*s),s));c.stroke()}}
 if(stri){c.lineWidth=r*(REAL?.05:.07);for(let i=0;i<7;i++){const t=.28+i*.085;c.strokeStyle=`rgba(${REAL?q:'255,255,255'},${(REAL?.5:.6)*a*(1.05-t)})`;c.beginPath();c.moveTo(...pt(t,-.75));c.lineTo(...pt(t+.1,.95));c.stroke()}}
 c.restore()}
const hexs=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');
const NA='#ffa52e',ION='#4f9dff',C2='#6dffa8';
/* o.n: the icy, dusty lump in the middle [colour, darker] · o.k: the glow around it (coma) [colour, size, strength]
 o.dust [colour, strength, width, bend, stripes] · o.ion [colour, strength, width] · o.na: strength of the sodium tail · o.anti: a spike of dust that seems to point at the Sun
 o.sh: 'duck', 'bone' for the ones spacecraft have seen · o.extra: drawn between the tails and the lump */
function comet(id,label,au,o){
 const seed=Object.keys(ST).length*13+5,[n,dk]=o.n;realRock(id,n,seed,{cr:14,big:.2,pale:o.pale});
 def(id,label,'comets',(c,x,y,r)=>{const kq=hexs(o.k[0]);
  if(o.dust)tail(c,x,y,r,o.dust[0],o.dust[1],2.35,.5,o.dust[2]*1.15,o.dust[3],seed,o.dust[4]);
  if(o.na)tail(c,x,y,r,NA,o.na,2.9,.24,.17,.2,seed+1);
  if(o.ion)tail(c,x,y,r,o.ion[0],o.ion[1],3,.36,o.ion[2]*1.25,-.12,seed+2);
  if(o.anti){const g=c.createLinearGradient(x,y,x-TU[0]*r*1.9,y-TU[1]*r*1.9);g.addColorStop(0,`rgba(${hexs(o.anti)},.95)`);g.addColorStop(1,`rgba(${hexs(o.anti)},0)`);c.fillStyle=g;tri(c,[x+TV[0]*r*.3,y+TV[1]*r*.3],[x-TV[0]*r*.3,y-TV[1]*r*.3],[x-TU[0]*r*1.9,y-TU[1]*r*1.9]);c.fill()}
  {const R=r*(.35+o.k[1]*.62),g=c.createRadialGradient(x,y,r*.3,x,y,R);g.addColorStop(0,`rgba(${kq},${o.k[2]})`);g.addColorStop(.4,`rgba(${kq},${o.k[2]*.5})`);g.addColorStop(1,`rgba(${kq},0)`);c.fillStyle=g;c.beginPath();c.arc(x,y,R,0,7);c.fill()}
  if(o.extra)o.extra(c,x,y,r);
  const q=r*.64,cr=(X,Y,R,s,m)=>()=>craters(c,X,Y,R,s,dk,m||5,.14);let f=[x,y,q*.88];
  if(o.sh==='duck'){shape(c,lumpy(c,x+q*.5,y+q*.42,q*.82,q*.62,seed,.12),x+q*.5,y+q*.42,q*.75,n,cr(x+q*.5,y+q*.42,q*.7,seed));shape(c,lumpy(c,x-q*.35,y-q*.25,q*.72,q*.66,seed+1,.1),x-q*.35,y-q*.25,q*.7,n,cr(x-q*.35,y-q*.25,q*.65,seed+1));f=[x-q*.35,y-q*.25,q*.6]}
  else if(o.sh==='bone'){shape(c,form(c,x,y,q*1.3,q*.74,seed,KBONE(.2,.5),.45),x,y,q,n,cr(x,y,q,seed,6));f=[x-q*.12,y-q*.04,q*.6]}
  else shape(c,lumpy(c,x,y,q,q*.93,seed,.07),x,y,q,n,cr(x,y,q,seed));
  const g=c.createRadialGradient(x,y,q*.3,x,y,q*1.6);g.addColorStop(0,`rgba(${kq},0)`);g.addColorStop(.5,`rgba(${kq},${o.sh?.16:.3})`);g.addColorStop(1,`rgba(${kq},0)`);c.fillStyle=g;c.beginPath();c.arc(x,y,q*1.6,0,7);c.fill(); // the glow in front of it
  return{f}},{th:.24,ox:-.2,oy:.16,au,tail:true})}
const ICE=['#cfe0ea','#a9c0cf'],DUSTY=['#d8c4a0','#b59f7c'],COAL=['#8d8078','#6f645d'],GREENY=['#bfe6cf','#93c4a8'];
comet('ikeyaseki','Comet Ikeya-Seki (1965) · grazed the Sun so closely that its metal boiled',.0078,{n:['#e8b878','#c08c50'],k:['#ffd060',1.6,.9],dust:['#ffd98c',.8,.42,.45],na:.95});
comet('g3atlas','Comet ATLAS G3 (2025) · glowed orange with sodium, then fell apart',.094,{n:['#dca070','#b0764c'],k:['#ffb04a',1.6,.85],dust:['#ffc888',.85,.55,.75,1],na:.9});
comet('mcnaught','Comet McNaught (2007) · a giant striped fan of golden dust',.171,{n:DUSTY,k:['#ffe9b8',1.6,.9],dust:['#ffdf9e',.9,.8,.75,1],na:.4});
comet('westcomet','Comet West (1976) · white striped dust and a blue gas tail',.197,{n:['#d9d6cf','#b3afa6'],k:['#fff6e2',1.6,.9],dust:['#fff4e0',.9,.72,.7,1],ion:[ION,.8,.18]});
comet('hyakutake','Comet Hyakutake (1996) · blue-green, with the longest tail ever measured',.23,{n:GREENY,k:['#6ff5cf',1.8,.9],dust:['#e8f0e4',.35,.3,.4],ion:['#58b4ff',.95,.26]});
comet('neowise','Comet NEOWISE (2020) · golden dust, blue gas and a sodium tail',.295,{n:DUSTY,k:['#ffe2a6',1.5,.9],dust:['#ffd992',.9,.62,.75,1],na:.65,ion:[ION,.8,.2]});
comet('encke','Comet Encke · comes back every 3 years, mostly gas',.336,{n:['#9fae9f','#7c8c7e'],k:['#8affb4',1.8,.75],ion:['#7ab8ff',.5,.18]});
comet('tsuchinshan','Comet Tsuchinshan-ATLAS (2024) · lots of dust, and a spike pointing at the Sun',.391,{n:DUSTY,k:['#fff0cc',1.5,.9],dust:['#ffeac0',.95,.5,.4],na:.4,anti:'#fff0cc'});
comet('swan','Comet SWAN R2 (2025) · green head, blue tail',.504,{n:GREENY,k:[C2,1.7,.85],dust:['#f4ecd0',.45,.35,.5],ion:[ION,.8,.18]});
comet('lemmon','Comet Lemmon (2025) · lime-green head and a kinked gas tail',.53,{n:GREENY,k:['#9dff8a',1.8,.9],dust:['#fff0cf',.4,.35,.5],ion:[ION,.9,.24]});
comet('donati','Comet Donati (1858) · a curved tail like a feather',.578,{n:DUSTY,k:['#fff0c0',1.5,.9],dust:['#ffeeb8',.9,.45,1.05],ion:['#8fc0ff',.45,.1]});
comet('halley',"Halley's Comet · visits every 76 years, next in 2061",.586,{n:COAL,sh:'bone',k:['#c8f0e0',1.6,.85],dust:['#f6d8a8',.8,.5,.65],ion:[ION,.9,.2]});
comet('ponsbrooks','Comet Pons-Brooks · the green "devil comet" with horns',.781,{n:GREENY,k:[C2,1.6,.9],dust:['#f2ecd4',.35,.3,.45],ion:[ION,.8,.2],extra(c,x,y,r){for(const s of[-1,1]){const a=TA+P+s*.62,g=c.createLinearGradient(x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.5,x+Math.cos(a)*r*1.6,y+Math.sin(a)*r*1.6);g.addColorStop(0,'rgba(109,255,168,.95)');g.addColorStop(1,'rgba(109,255,168,.05)');c.fillStyle=g;c.beginPath();c.moveTo(x+Math.cos(a-.42)*r*.5,y+Math.sin(a-.42)*r*.5);c.quadraticCurveTo(x+Math.cos(a-.1*s)*r*1.2,y+Math.sin(a-.1*s)*r*1.2,x+Math.cos(a-s*.2)*r*1.65,y+Math.sin(a-s*.2)*r*1.65);c.quadraticCurveTo(x+Math.cos(a+.1*s)*r*1.1,y+Math.sin(a+.1*s)*r*1.1,x+Math.cos(a+.42)*r*.5,y+Math.sin(a+.42)*r*.5);c.closePath();c.fill()}}});
comet('halebopp','Comet Hale-Bopp (1997) · a white tail and a blue tail',.914,{n:ICE,k:['#fff8e6',1.7,.95],dust:['#fff3dc',.95,.62,.95],na:.3,ion:['#3f8bff',.95,.24]});
comet('giacobini','Comet Giacobini-Zinner · low on carbon, so it hardly glows green',1.01,{n:['#c4ad8e','#9f8a6e'],k:['#ffe8c0',1.5,.8],dust:['#ffdcaa',.75,.4,.5],ion:['#8fc0ff',.4,.14]});
comet('wirtanen','Comet Wirtanen · a big green ball with hardly any tail',1.055,{n:GREENY,k:[C2,2.3,.85],ion:['#8fd0ff',.28,.16]});
comet('hartley','Comet Hartley 2 · a peanut that spits dry ice',1.06,{n:['#b5aa9c','#918678'],sh:'bone',k:['#9dffc4',1.8,.75],dust:['#e6f2ee',.45,.3,.4]});
comet('cg67p','Comet 67P · the "rubber duck" where Rosetta and Philae landed',1.243,{n:['#7d7067','#5e534c'],sh:'duck',k:['#f2dfc4',1.6,.65],dust:['#e8c8a0',.7,.42,.5],ion:['#8fc0ff',.3,.12]});
comet('lovejoy','Comet Lovejoy (2015) · bright green, and full of alcohol',1.29,{n:GREENY,k:['#5dffa0',2,.95],ion:['#5aa8ff',.9,.26]});
comet('atlas3i','Comet 3I/ATLAS · a visitor from another star, full of dry ice',1.356,{n:['#a8b8b4','#84958f'],k:['#7ff0e0',1.7,.85],dust:['#e6d0c0',.4,.3,.35],ion:['#66c4ff',.7,.2],anti:'#d8f4ee'});
comet('tempel','Comet Tempel 1 · a space probe crashed into it on purpose',1.54,{n:COAL,k:['#ffeccc',1.6,.7],dust:['#f4dcb4',.7,.42,.5]});
comet('wild','Comet Wild 2 · a probe brought its dust back to Earth',1.6,{n:['#9a8f86','#6a605a'],k:['#f6f0dc',1.5,.7],dust:['#f6e6c8',.7,.4,.45],ion:['#8fc0ff',.3,.12]});
comet('borisov','Comet Borisov · the first comet seen from another star',2.007,{n:['#b89c8c','#94796a'],k:['#ffd9c0',1.5,.8],dust:['#f2b894',.8,.42,.45],ion:['#5f9cff',.45,.14]});
comet('holmes','Comet Holmes · blew up into a yellow bubble bigger than the Sun',2.053,{n:DUSTY,k:['#ffe07a',2.5,.85],extra(c,x,y,r){const g=c.createRadialGradient(x,y,r*1.05,x,y,r*1.95);g.addColorStop(0,'rgba(255,224,122,0)');g.addColorStop(.7,'rgba(255,232,150,.6)');g.addColorStop(1,'rgba(255,224,122,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r*1.95,0,7);c.fill()}});
comet('panstarrs','Comet PanSTARRS R2 (2018) · the really blue one, full of frozen carbon monoxide',2.6,{n:['#a9c8f0','#7fa4d6'],k:['#58a0ff',1.7,.95],ion:['#2f7bff',1,.42]});
comet('sl9','Comet Shoemaker-Levy 9 · a string of pearls that crashed into Jupiter',5.2,{n:DUSTY,k:['#ffeccc',1.4,.8],dust:['#f6e2c0',.45,.3,.1],extra(c,x,y,r){for(let i=4;i>0;i--)for(const s of[-1,1]){const q=r*(.36-i*.045),X=x+s*TV[0]*r*(.55+i*.42),Y=y+s*TV[1]*r*(.55+i*.42);tail(c,X,Y,q*1.5,'#f6e2c0',.6,2.3,.4,.3,.1,i+9);glow(c,X,Y,q*.4,q*1.7,'255,236,204',.7);globe(c,X,Y,q,'#d8c4a0')}}});
comet('sw29','Comet Schwassmann-Wachmann 1 · ice volcanoes blow spirals of gas',5.77,{n:['#b49a8e','#8f766b'],k:['#dfe8ff',1.7,.75],extra(c,x,y,r){for(let k=0;k<2;k++)for(let t=0;t<1;t+=.02){const a=k*P+t*4.4,d=r*(.5+t*1.25);c.fillStyle=`rgba(190,214,255,${.3*(1-t)})`;c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.2-.08*t),0,7);c.fill()}}});
comet('bernardinelli','Comet Bernardinelli-Bernstein · the biggest comet we know, 130 km wide',10.95,{n:['#8c7468','#6c574d'],k:['#a8ccff',1.7,.7],ion:['#6fa8ff',.4,.24],dust:['#f0d8c0',.35,.35,.3]});

/* Asteroids. Dark grey, blackish: carbon-rich (C, B) · tan, golden: stony (S) · grey with a shine: metal-rich (M) · nearly white: E · dark red: far out, covered in tar-like stuff (D and beyond) */
function asteroid(id,label,au,col,dk,draw,real,o){const seed=Object.keys(ST).length*17+9;realRock(id,col,seed,real);
 def(id,label,'asteroids',(c,x,y,r)=>draw(c,x,y,r,(path,X,Y,q,n,big,more)=>shape(c,path,X,Y,REAL?q:Math.max(q,path.g.rx*.85),col,()=>{const m=n===undefined?6:n;craters(c,X,Y,q,seed,dk,m,big);if(path.g.rx>q*1.2)for(const s of[-1,1])craters(c,X+s*q*.75,Y,q*.6,seed+s+3,dk,Math.ceil(m/2),big);if(more)more()}),seed),Object.assign({au},o))}
const TWO={th:.27};
asteroid('phaethon','Phaethon · blue asteroid with a sodium tail, makes the Geminid shooting stars',.14,'#6d86a8','#53698a',(c,x,y,r,b,s)=>{tail(c,x,y,r,NA,.85,2.6,.42,.3,.1,s);glow(c,x,y,r*.5,r*1.3,hexs(NA),.45);b(form(c,x,y,r*.84,r*.76,s,KTOP(1.6)),x,y,r*.8);return F(x,y,r,.62)},{cr:16},{th:.24,ox:-.2,oy:.16,tail:true});
asteroid('oumuamua','ʻOumuamua · long, red and from another star',.255,'#9a5a44','#7c4533',(c,x,y,r,b,s)=>{b(form(c,x,y,r*1.65,r*.46,s,a=>1+bump(4)(a),-.35),x,y,r*.6,4);return F(x,y,r,.42)},{cr:10,big:.14},TWO);
asteroid('apophis','Apophis · flies very close past Earth in 2029 (it will miss)',.92,'#b59a7c','#947b60',(c,x,y,r,b,s)=>{b(form(c,x,y,r*1.3,r*.78,s,KBONE(.12,.5),-.25),x,y,r);return F(x-r*.1,y,r,.66)},{cr:16});
asteroid('bennu','Bennu · dark blue-grey pile of rocks; a probe brought a scoop home',1.126,'#50565f','#3e434b',(c,x,y,r,b,s)=>{b(form(c,x,y,r*1.04,r*.96,s,KTOP(1.45)),x,y,r,3,.08,()=>{dots(c,x,y,r,s,'#6d747e',16,.03,.05);dots(c,x,y,r,s+4,'#3a3f47',12,.03,.05)});return{f:[x,y,r*.78],ink:'#fff'}},{cr:44,big:.1});
asteroid('ryugu','Ryugu · black spinning top; Hayabusa2 brought back crumbs',1.19,'#4b4541','#393431',(c,x,y,r,b,s)=>{b(form(c,x,y,r*1.08,r*.94,s,KTOP(1.3)),x,y,r,4,.1,()=>{dots(c,x,y,r,s,'#68605a',14,.03,.05);c.beginPath();c.ellipse(x+r*.1,y+r*.72,r*.2,r*.11,.2,0,7);c.fillStyle='#6d655f';c.fill()});return{f:[x,y,r*.76],ink:'#fff'}},{cr:40,big:.12});
asteroid('itokawa','Itokawa · looks like a sea otter; the first asteroid we took dust from',1.324,'#b3a08a','#917f6b',(c,x,y,r,b,s)=>{b(lumpy(c,x+r*.42,y+r*.12,r*1,r*.68,s,.09),x+r*.42,y+r*.12,r*.85,3,.07,()=>dots(c,x+r*.5,y+r*.2,r*.8,s,'#cdbca6',14,.03,.05));b(lumpy(c,x-r*.72,y-r*.18,r*.6,r*.52,s+1,.08),x-r*.72,y-r*.18,r*.56,3,.07);return F(x+r*.42,y+r*.12,r,.6)},{cr:40,big:.1},TWO);
asteroid('eros','Eros · butterscotch-coloured banana; the first asteroid we landed on',1.458,'#cb9c62','#a87d48',(c,x,y,r,b,s)=>{b(form(c,x,y,r*1.5,r*.8,s,KBANANA,-.15),x,y,r,6);return F(x,y+r*.12,r,.6)},{cr:30,big:.3},TWO);
asteroid('didymos','Didymos and Dimorphos · NASA hit the little one to push it',1.643,'#ab967e','#8b7861',(c,x,y,r,b,s)=>{b(form(c,x-r*.2,y+r*.1,r*.92,r*.8,s,KTOP(1.4)),x-r*.2,y+r*.1,r*.88,4,.09,()=>dots(c,x-r*.2,y+r*.1,r*.8,s,'#c4b29a',10,.03,.04));b(lumpy(c,x+r*1.1,y-r*.72,r*.27,r*.23,s+1,.07),x+r*1.1,y-r*.72,r*.25,2);return F(x-r*.2,y+r*.1,r,.66)},{cr:26,big:.12},TWO);
asteroid('dinkinesh','Dinkinesh and Selam · its little moon is two balls stuck together',2.19,'#b69c7c','#947c5f',(c,x,y,r,b,s)=>{b(form(c,x-r*.25,y+r*.1,r*.9,r*.8,s,KTOP(1.45)),x-r*.25,y+r*.1,r*.86,5);b(lumpy(c,x+r*1.32,y-r*.66,r*.25,r*.24,s+2,.05),x+r*1.32,y-r*.66,r*.24,1);b(lumpy(c,x+r*.98,y-r*.4,r*.26,r*.25,s+1,.05),x+r*.98,y-r*.4,r*.25,1);return F(x-r*.25,y+r*.1,r,.66)},{cr:20},TWO);
asteroid('gaspra','Gaspra · the first asteroid a spacecraft flew past',2.21,'#ab9a84','#8a7a66',(c,x,y,r,b,s)=>{b(lumpy(c,x,y,r*1.28,r*.82,s,.2),x,y,r,9,.09);return F(x,y,r,.68)},{cr:44,big:.14});
asteroid('steins','Steins · pale diamond in the sky',2.364,'#dcd6c8','#b9b2a2',(c,x,y,r,b,s)=>{b(form(c,x,y,r*1.08,r*.98,s,a=>KTOP(1.2)(a)*(.98+.04*Math.sin(a))),x,y,r,5,.09,()=>{c.beginPath();c.ellipse(x+r*.05,y-r*.72,r*.32,r*.15,0,0,7);c.fillStyle='#b9b2a2';c.fill()});return F(x,y+r*.05,r,.68)},{cr:20});
asteroid('donaldjohanson','Donaldjohanson · peanut made of dark clay, named after the finder of Lucy',2.383,'#6f655c','#574e47',(c,x,y,r,b,s)=>{b(form(c,x,y,r*1.5,r*.76,s,KBONE(.3,.42),-.3),x,y,r,6);return{f:[x-r*.62,y+r*.2,r*.52],ink:'#fff'}},{cr:26},TWO);
asteroid('lutetia','Lutetia · heavy, grey and full of grooves',2.435,'#9a958d','#7b766f',(c,x,y,r,b,s)=>{b(lumpy(c,x,y,r*1.12,r*.9,s,.13),x,y,r,8,.16,()=>{c.strokeStyle='#7b766f';c.lineWidth=r*.035;for(let i=0;i<5;i++){c.beginPath();c.moveTo(x-r*.9,y-r*.45+i*r*.1);c.quadraticCurveTo(x-r*.4,y-r*.62+i*r*.1,x+r*.1,y-r*.9+i*r*.1);c.stroke()}});return F(x,y,r,.72)},{cr:34,big:.34,groove:.5});
asteroid('toutatis','Toutatis · a tumbling ginger root',2.54,'#b38d68','#91704f',(c,x,y,r,b,s)=>{b(lumpy(c,x+r*.35,y+r*.25,r*.95,r*.68,s,.1),x+r*.35,y+r*.25,r*.82,5);b(lumpy(c,x-r*.72,y-r*.42,r*.52,r*.46,s+1,.1),x-r*.72,y-r*.42,r*.5,3);return F(x+r*.35,y+r*.25,r,.6)},{cr:20},TWO);
asteroid('mathilde','Mathilde · blacker than coal, with giant craters',2.648,'#494541','#33302d',(c,x,y,r,b,s)=>{b(lumpy(c,x,y,r*1.05,r*.92,s,.14),x,y,r,6,.34);return{f:[x,y,r*.76],ink:'#fff'}},{cr:16,big:.6});
asteroid('kleopatra','Kleopatra · giant metal dog bone with two moons',2.794,'#b3aca3','#8f8880',(c,x,y,r,b,s)=>{b(form(c,x,y,r*1.5,r*.72,s,KBONE(.42,.55),-.2),x,y,r,3,.1,()=>dots(c,x,y,r*1.4,s,'rgba(255,255,255,.65)',9,.02,.03));for(const[X,Y,q]of[[.75,-.98,.13],[-.55,.95,.12]])b(lumpy(c,x+X*r,y+Y*r,r*q,r*q,s+1,.04),x+X*r,y+Y*r,r*q,1);return F(x-r*.88,y+r*.18,r,.46)},{cr:14,v:.3},TWO);
asteroid('ida','Ida and Dactyl · the first asteroid found with its own moon',2.862,'#ae967a','#8c765c',(c,x,y,r,b,s)=>{b(form(c,x-r*.1,y+r*.1,r*1.5,r*.68,s,a=>KBANANA(a)*.98,-.2),x-r*.1,y+r*.1,r,9,.12);b(lumpy(c,x+r*1.35,y-r*1,r*.15,r*.13,s+1,.05),x+r*1.35,y-r*1,r*.14,1);return F(x-r*.1,y+r*.2,r,.52)},{cr:44},TWO);
asteroid('psyche','Psyche · metal-rich asteroid; a spacecraft is on its way',2.924,'#a8917c','#87725f',(c,x,y,r,b,s)=>{b(lumpy(c,x,y,r*1.12,r*.9,s,.08),x,y,r,5,.2,()=>{blob(c,x+r*.5,y-r*.45,r*.3,s,'rgba(232,222,208,.75)');blob(c,x-r*.6,y+r*.5,r*.26,s+2,'rgba(232,222,208,.6)');dots(c,x,y,r,s,'rgba(255,255,255,.8)',10,.015,.025)});return F(x,y,r,.74)},{cr:18,big:.4,pale:'#d8cbb8'});
asteroid('hektor','Hektor · dark red double Trojan that shares the path of Jupiter',5.25,'#7d4f3b','#623c2c',(c,x,y,r,b,s)=>{b(lumpy(c,x+r*.72,y-r*.2,r*.72,r*.55,s+1,.08),x+r*.72,y-r*.2,r*.64,4);b(lumpy(c,x-r*.5,y+r*.15,r*.9,r*.66,s,.08),x-r*.5,y+r*.15,r*.78,5);b(lumpy(c,x+r*.2,y-r*1.1,r*.12,r*.11,s+2,.04),x+r*.2,y-r*1.1,r*.12,1);return F(x-r*.5,y+r*.15,r,.58)},{cr:18},TWO);
asteroid('chariklo','Chariklo · tiny world with its own two rings',15.8,'#7f7a75','#64605c',(c,x,y,r,b,s)=>{const q=r*.86,R=f=>{ring(c,x,y,q,r*1.62,r*.42,-.25,f,r*.07,'#e6eef4');ring(c,x,y,q,r*1.85,r*.49,-.25,f,r*.03,'#c8d4de')};R(false);b(lumpy(c,x,y,q*1.06,q*.92,s,.06),x,y,q,6);return{f:[x,y-r*.1,r*.62],a:()=>R(true)}},{cr:20},{th:.25});
asteroid('arrokoth','Arrokoth · red snowman, the farthest thing a spacecraft has visited',44.6,'#a8503a','#8a3e2c',(c,x,y,r,b,s)=>{b(lumpy(c,x+r*.74,y-r*.42,r*.62,r*.56,s+1,.04),x+r*.74,y-r*.42,r*.6,3);b(lumpy(c,x-r*.36,y+r*.2,r*.92,r*.8,s,.04),x-r*.36,y+r*.2,r*.86,4,.1);c.strokeStyle='rgba(255,214,190,.45)';c.lineWidth=r*.05;c.beginPath();c.moveTo(x+r*.27,y-r*.42);c.quadraticCurveTo(x+r*.42,y-r*.14,x+r*.5,y+r*.08);c.stroke();return F(x-r*.36,y+r*.2,r,.68)},{cr:10,v:.3},TWO);
for(const k of['vesta','ceres','pallas','hygiea'])ST[k].also='asteroids'; // the four biggest ones live with the planets, and show up here too

/* Animals: cartoon heads; the realistic look is the whole animal (photos.js) */
const head=(c,x,y,r,col,detail)=>globe(c,x,y,r,col,detail,true);
def('cat','Cat','animals',(c,x,y,r)=>{for(const s of[-1,1]){tri(c,[x+s*r*.88,y-r*.3],[x+s*r*.72,y-r*1.15],[x+s*r*.2,y-r*.82]);fillStroke(c,'#f4a340',r);tri(c,[x+s*r*.74,y-r*.45],[x+s*r*.68,y-r*.95],[x+s*r*.38,y-r*.75]);c.fillStyle='#ffb3c6';c.fill()}
 head(c,x,y,r,'#f4a340',()=>{c.strokeStyle='#d9822b';c.lineWidth=r*.08;for(const d of[-.2,0,.2]){c.beginPath();c.moveTo(x+d*r,y-r*.98);c.lineTo(x+d*r*.8,y-r*.65);c.stroke()}});
 return{f:[x,y+r*.02,r*.88],a:()=>{tri(c,[x-r*.08,y+r*.06],[x+r*.08,y+r*.06],[x,y+r*.15]);c.fillStyle='#ff8fab';c.fill();whiskers(c,x,y,r)}}},{oy:.08,th:.36});
def('dog','Dog','animals',(c,x,y,r)=>{head(c,x,y,r,'#c98d55',()=>{c.beginPath();c.ellipse(x,y+r*.42,r*.52,r*.38,0,0,7);c.fillStyle='#ecc9a0';c.fill();c.beginPath();c.arc(x+r*.42,y-r*.4,r*.28,0,7);c.fillStyle='#a8703f';c.fill()});
 for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.88,y+r*.05,r*.3,r*.62,s*.28,0,7);fillStroke(c,'#8b5a3c',r)}
 return{f:[x,y-r*.06,r*.85],a:()=>nose(c,x,y+r*.18,r*1.3)}},{th:.34});
def('bunny','Bunny','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.34,y-r*1.15,r*.24,r*.7,s*.12,0,7);fillStroke(c,'#f3f0f5',r);c.beginPath();c.ellipse(x+s*r*.34,y-r*1.12,r*.11,r*.5,s*.12,0,7);c.fillStyle='#ffb3c6';c.fill()}
 head(c,x,y,r,'#f3f0f5');return{f:[x,y,r*.88],a:()=>{heart(c,x,y+r*.12,r*.1);c.fillStyle='#ff8fab';c.fill();whiskers(c,x,y,r*.9)}}},{th:.3,oy:.22});
def('bear','Bear','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.7,y-r*.72,r*.3,0,7);fillStroke(c,'#8b5a3c',r);c.beginPath();c.arc(x+s*r*.7,y-r*.72,r*.15,0,7);c.fillStyle='#d9b38c';c.fill()}
 head(c,x,y,r,'#8b5a3c',()=>{c.beginPath();c.ellipse(x,y+r*.4,r*.45,r*.33,0,0,7);c.fillStyle='#d9b38c';c.fill()});return{f:[x,y-r*.06,r*.85],a:()=>nose(c,x,y+r*.2,r*1.2)}},{oy:.08});
def('panda','Panda','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.7,y-r*.72,r*.3,0,7);fillStroke(c,'#26262e',r)}
 head(c,x,y,r,'#f7f7f7',()=>{for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.32,y-r*.1,r*.24,r*.3,s*.5,0,7);c.fillStyle='#26262e';c.fill()}});return{f:[x,y,r*.9],a:()=>nose(c,x,y+r*.2,r*1.1)}},{oy:.08});
def('pig','Pig','animals',(c,x,y,r)=>{for(const s of[-1,1]){tri(c,[x+s*r*.85,y-r*.4],[x+s*r*.95,y-r*1.05],[x+s*r*.35,y-r*.85]);fillStroke(c,'#ff9fbb',r)}
 head(c,x,y,r,'#ffb3c6');return{f:[x,y-r*.14,r*.82],a:()=>{c.beginPath();c.ellipse(x,y+r*.28,r*.34,r*.23,0,0,7);fillStroke(c,'#ff8fab',r);for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.12,y+r*.28,r*.05,r*.08,0,0,7);c.fillStyle='#b3476a';c.fill()}}}},{oy:.06});
def('mouse','Mouse','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.75,y-r*.62,r*.45,0,7);fillStroke(c,'#b8b8c4',r);c.beginPath();c.arc(x+s*r*.75,y-r*.62,r*.28,0,7);c.fillStyle='#ffb3c6';c.fill()}
 head(c,x,y,r,'#b8b8c4');return{f:[x,y,r*.88],a:()=>{c.beginPath();c.arc(x,y+r*.12,r*.08,0,7);c.fillStyle='#ff6f91';c.fill();whiskers(c,x,y,r)}}},{th:.32,oy:.1});
def('lion','Lion','animals',(c,x,y,r)=>{for(let i=0;i<14;i++){const a=i/14*2*P;c.beginPath();c.arc(x+Math.cos(a)*r*.98,y+Math.sin(a)*r*.98,r*.38,0,7);fillStroke(c,i%2?'#d9822b':'#c46a1c',r)}
 for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.62,y-r*.66,r*.2,0,7);fillStroke(c,'#f5c04a',r)}
 head(c,x,y,r,'#f5c04a',()=>{c.beginPath();c.ellipse(x,y+r*.4,r*.45,r*.32,0,0,7);c.fillStyle='#fbe3a6';c.fill()});return{f:[x,y-r*.06,r*.85],a:()=>nose(c,x,y+r*.2,r*1.2,'#7a3b1c')}},{th:.27});
def('monkey','Monkey','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.95,y,r*.3,0,7);fillStroke(c,'#8b5a3c',r);c.beginPath();c.arc(x+s*r*.95,y,r*.16,0,7);c.fillStyle='#f0c9a0';c.fill()}
 head(c,x,y,r,'#8b5a3c',()=>{c.fillStyle='#f0c9a0';for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.28,y-r*.15,r*.32,0,7);c.fill()}c.beginPath();c.ellipse(x,y+r*.32,r*.56,r*.4,0,0,7);c.fill()});
 return{f:[x,y-r*.03,r*.85],a:()=>{for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.06,y+r*.12,r*.03,0,7);c.fillStyle=OUT;c.fill()}}}},{th:.32});
def('koala','Koala','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.85,y-r*.52,r*.45,0,7);fillStroke(c,'#9aa0a8',r);c.beginPath();c.arc(x+s*r*.85,y-r*.52,r*.27,0,7);c.fillStyle='#e8e8ee';c.fill()}
 head(c,x,y,r,'#9aa0a8');return{f:[x,y-r*.08,r*.9],a:()=>{c.beginPath();c.ellipse(x,y+r*.14,r*.15,r*.22,0,0,7);c.fillStyle='#3a3a46';c.fill()}}},{th:.3,oy:.06});
def('frog','Frog','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.45,y-r*.58,r*.32,0,7);fillStroke(c,'#6cc04a',r)}
 shape(c,oval(c,x,y,r*1.12,r*.85),x,y,r,'#6cc04a',()=>{c.beginPath();c.ellipse(x,y+r*.6,r*.7,r*.3,0,0,7);c.fillStyle='#a8dc7a';c.fill()},true);
 return{f:[x,y-r*.47,r*1.25],a:()=>{for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.72,y+r*.05,r*.12,r*.07,0,0,7);c.fillStyle='rgba(255,90,140,.5)';c.fill()}}}},{th:.33,oy:.08});
def('owl','Owl','animals',(c,x,y,r)=>{for(const s of[-1,1]){tri(c,[x+s*r*.75,y-r*.55],[x+s*r*.8,y-r*1.15],[x+s*r*.35,y-r*.85]);fillStroke(c,'#6e4529',r)}
 shape(c,oval(c,x,y,r*.92,r*1.05),x,y,r,'#8b5a3c',()=>{c.beginPath();c.ellipse(x,y+r*.55,r*.55,r*.5,0,0,7);c.fillStyle='#d9b38c';c.fill();c.strokeStyle='#a8784e';c.lineWidth=r*.04;for(let i=0;i<3;i++)for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(x+j*r*.22-r*.07,y+r*(.4+i*.17));c.lineTo(x+j*r*.22,y+r*(.46+i*.17));c.lineTo(x+j*r*.22+r*.07,y+r*(.4+i*.17));c.stroke()}
  for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.36,y-r*.25,r*.31,0,7);c.fillStyle='#f3e3c3';c.fill()}},true);
 return{f:[x,y-r*.15,r],a:()=>{tri(c,[x-r*.1,y-r*.12],[x+r*.1,y-r*.12],[x,y+r*.1]);fillStroke(c,'#ff9f1c',r)}}},{th:.34});
def('chick','Chick','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.9,y+r*.2,r*.25,r*.4,s*-.5,0,7);fillStroke(c,'#ffb627',r)}
 for(const d of[-.15,0,.15]){c.beginPath();c.ellipse(x+d*r,y-r*1.02,r*.07,r*.18,d*2,0,7);fillStroke(c,'#ffd23f',r)}
 head(c,x,y,r,'#ffd23f');return{f:[x,y-r*.06,r*.85],a:()=>{c.beginPath();c.moveTo(x-r*.13,y+r*.1);c.lineTo(x,y+r*.02);c.lineTo(x+r*.13,y+r*.1);c.lineTo(x,y+r*.24);c.closePath();fillStroke(c,'#ff8c1a',r)}}});
def('penguin','Penguin','animals',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.3,y+r*1.02,r*.25,r*.12,0,0,7);fillStroke(c,'#ff9f1c',r);c.beginPath();c.ellipse(x+s*r*.85,y+r*.25,r*.18,r*.5,s*-.35,0,7);fillStroke(c,'#26304a',r)}
 shape(c,oval(c,x,y,r*.85,r*1.05),x,y,r,'#26304a',()=>{c.fillStyle='#f7f7fb';c.beginPath();c.ellipse(x,y+r*.25,r*.6,r*.75,0,0,7);c.fill();for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.25,y-r*.35,r*.34,0,7);c.fill()}},true);
 return{f:[x,y-r*.35,r*.62],a:()=>{tri(c,[x-r*.1,y-r*.3],[x+r*.1,y-r*.3],[x,y-r*.14]);fillStroke(c,'#ff9f1c',r)}}},{th:.34});
def('fish','Fish','animals',(c,x,y,r)=>{tri(c,[x-r*.85,y],[x-r*1.5,y-r*.6],[x-r*1.5,y+r*.6]);fillStroke(c,'#ff8c1a',r);tri(c,[x-r*.3,y-r*.6],[x+r*.1,y-r*1.0],[x+r*.35,y-r*.6]);fillStroke(c,'#ff8c1a',r);
 shape(c,oval(c,x,y,r*1.05,r*.72),x,y,r,'#ff8c1a',()=>{c.fillStyle='#fff';for(const sx of[-.6,-.15]){c.beginPath();c.ellipse(x+sx*r,y,r*.1,r*.8,0,0,7);c.fill()}},true);return{f:[x+r*.38,y-r*.05,r*.58]}},{th:.3,ox:.06});
def('turtle','Turtle','animals',(c,x,y,r)=>{for(const[dx,dy]of[[-.55,.6],[.45,.6],[-.75,.35],[.65,.35]]){c.beginPath();c.ellipse(x+dx*r,y+dy*r,r*.18,r*.24,0,0,7);fillStroke(c,'#7cc35a',r)}
 tri(c,[x-r*.9,y+r*.15],[x-r*1.2,y+r*.3],[x-r*.85,y+r*.35]);fillStroke(c,'#7cc35a',r);
 c.beginPath();c.arc(x+r*1.05,y+r*.02,r*.38,0,7);fillStroke(c,'#7cc35a',r);
 shape(c,()=>{c.beginPath();c.ellipse(x,y+r*.3,r*.95,r*.85,0,P,0);c.closePath()},x,y,r,'#3e8e41',()=>{c.fillStyle='#5fae55';for(const[dx,dy]of[[0,-.2],[-.45,.05],[.45,.05],[-.25,-.45],[.25,-.45]]){c.beginPath();c.arc(x+dx*r,y+dy*r,r*.17,0,7);c.fill()}},true);
 c.beginPath();c.rect(x-r*1.0,y+r*.25,r*2.0,r*.12);fillStroke(c,'#2e7031',r);return{f:[x+r*1.05,y+r*.02,r*.36]}},{th:.25,ox:-.08,oy:.05});
def('octopus','Octopus','animals',(c,x,y,r)=>{for(let i=0;i<6;i++){const sx=x+(i-2.5)*r*.3,dir=i<3?-1:1;c.beginPath();c.moveTo(sx,y+r*.3);c.bezierCurveTo(sx+dir*r*.1,y+r*.8,sx-dir*r*.3,y+r*1.0,sx+dir*r*.15,y+r*1.25);c.lineCap='round';c.lineWidth=r*.24+LW(r)*2;c.strokeStyle=OUT;c.stroke();c.lineWidth=r*.24;c.strokeStyle='#b06ad9';c.stroke()}
 shape(c,oval(c,x,y-r*.15,r*.88,r*.82),x,y,r,'#b06ad9',()=>dots(c,x,y-r*.6,r*.5,321,'#c68ee6',6,.05,.06),true);return{f:[x,y-r*.1,r*.8]}},{th:.32});

/* Balls */
/* Balls with their real seams: panels lie on a sphere that is turned a little (yaw, pitch) and seen from the front.
   Points are unit vectors: x right, y up, z towards us. What lies behind the edge is pushed outside the circle, where the ball's clip hides it. The pattern
   is drawn a tenth too big: panels that only just peek round the edge would be specks on a coloring page */
const BALL={};
function turned(yaw,pitch){const a=Math.cos(yaw),b=Math.sin(yaw),e=Math.cos(pitch),f=Math.sin(pitch);return([x,y,z])=>{const l=Math.hypot(x,y,z),X=(x*a+z*b)/l,Z=(z*a-x*b)/l;y/=l;return[X,y*e-Z*f,y*f+Z*e]}}
function panel(c,x,y,r,P,col,open){if(!P.some(p=>p[2]>.3))return;c.beginPath();for(const p of P){const k=p[2]>0?1.1:1.3/Math.hypot(p[0],p[1]);c.lineTo(x+p[0]*k*r,y-p[1]*k*r)}if(!open){c.closePath();c.fillStyle=col;c.fill()}c.stroke()}
const between=(a,b,n)=>Array.from({length:n},(_,i)=>a.map((v,k)=>v+(b[k]-v)*i/n)); // n points on the way from a to b, without b
// a soccer ball is an icosahedron with its 12 corners cut off: those are the black pentagons, and what is left of each edge is a seam
function soccerBall(){const g=(1+Math.sqrt(5))/2,V=[],T=turned(0,-.76);for(const s of[-1,1])for(const t of[-1,1])V.push([0,s,t*g],[s,t*g,0],[t*g,0,s]);
 const near=(a,b)=>a!==b&&Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<2.1,cut=(a,b)=>a.map((v,k)=>(2*v+b[k])/3),pent=[],seam=[];
 for(const a of V){const N=V.filter(b=>near(a,b)),R=[N[0]];while(R.length<5)R.push(N.find(b=>!R.includes(b)&&near(b,R[R.length-1])));const C=R.map(b=>cut(a,b));pent.push(C.flatMap((p,i)=>between(p,C[(i+1)%5],4)).map(T));
  for(const b of N)if(V.indexOf(a)<V.indexOf(b))seam.push([...between(cut(a,b),cut(b,a),4),cut(b,a)].map(T))}
 return{pent,seam}}
def('soccer','Soccer ball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#fafafa',()=>{const B=BALL.s||(BALL.s=soccerBall());c.strokeStyle=OUT;c.lineWidth=r*.045;for(const q of B.seam)panel(c,x,y,r,q,'',true);for(const q of B.pent)panel(c,x,y,r,q,'#222')});return F(x,y,r,.85)});
def('basketball','Basketball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#f07c22',()=>{c.strokeStyle=OUT;c.lineWidth=r*.05;c.beginPath();c.moveTo(x,y-r);c.lineTo(x,y+r);c.moveTo(x-r,y);c.lineTo(x+r,y);c.stroke();c.beginPath();c.arc(x-r*1.25,y,r*.95,-.7,.7);c.stroke();c.beginPath();c.arc(x+r*1.25,y,r*.95,P-.7,P+.7);c.stroke()});return F(x,y,r,.85)});
def('baseball','Baseball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#fbf8f0',()=>{c.strokeStyle='#d62828';c.lineWidth=r*.04;for(const s of[-1,1]){const cx=x+s*r*1.45;c.beginPath();c.arc(cx,y,r*1.05,s<0?-.75:P-.75,s<0?.75:P+.75);c.stroke();for(let t=-.65;t<=.65;t+=.13){const a=(s<0?0:P)+t,px=cx+Math.cos(a)*r*1.05,py=y+Math.sin(a)*r*1.05;c.beginPath();c.moveTo(px-Math.cos(a)*r*.06+Math.sin(a)*r*.04,py-Math.sin(a)*r*.06-Math.cos(a)*r*.04);c.lineTo(px+Math.cos(a)*r*.06,py+Math.sin(a)*r*.06);c.stroke()}}});return F(x,y,r,.8)});
def('tennis','Tennis ball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#d6ea3c',()=>{c.strokeStyle='#fff';c.lineWidth=r*.08;c.beginPath();c.arc(x-r*1.3,y,r*.9,-.9,.9);c.stroke();c.beginPath();c.arc(x+r*1.3,y,r*.9,P-.9,P+.9);c.stroke()});return F(x,y,r,.8)});
def('beachball','Beach ball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#fff',()=>{const cols=['#e8452c','#fff','#3557d6','#ffd23f','#fff','#2e9e5b'];cols.forEach((col,i)=>{c.beginPath();c.moveTo(x,y);c.arc(x,y,r*1.2,-P/2+i*P/3,-P/2+(i+1)*P/3);c.closePath();c.fillStyle=col;c.fill()})});return F(x,y,r,.85)});
def('bowling','Bowling ball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#2b2f6b',()=>{c.strokeStyle='#4a50a8';c.lineWidth=r*.1;c.beginPath();c.arc(x-r*.3,y+r*.2,r*.7,.2,2);c.stroke();for(const[dx,dy]of[[.3,-.55],[.56,-.3],[.18,-.28]]){c.beginPath();c.arc(x+dx*r,y+dy*r,r*.09,0,7);c.fillStyle='#11142e';c.fill()}});return{f:[x-r*.1,y+r*.14,r*.74],ink:'#fff'}});
// a football: two shallow arcs that meet in blunt points, 1.8 times as long as it is thick. half(t): how thick at t = -1..1
const half=t=>{const a=Math.sqrt(4.4944-t*t*3.24)-1.12,e=Math.sqrt(Math.max(0,1-t*t));return Math.max(0,a)*.88+e*.12};
function spindle(c,x,y,a,b,rot){const f=()=>{const C=Math.cos(rot),S=Math.sin(rot),n=28;c.beginPath();for(let i=0;i<2*n;i++){const u=i/n*P,t=-Math.cos(u),h=half(t)*(i<n?-1:1);c.lineTo(x+t*a*C-h*b*S,y+t*a*S+h*b*C)}c.closePath()};f.g={rx:a,ry:b,rot};return f}
def('football','Football','balls',(c,x,y,r)=>{const rot=-.35,A=r*1.42,B=r*.79;shape(c,spindle(c,x,y,A,B,rot),x,y,r,'#9a5a2e',()=>{c.save();c.translate(x,y);c.rotate(rot);c.strokeStyle='#fff';c.lineCap='butt';c.lineWidth=r*.12;for(const s of[-1,1]){const X=s*A*.62;c.beginPath();c.moveTo(X,-B);c.quadraticCurveTo(X+s*r*.12,0,X,B);c.stroke()}
 c.lineCap='round';c.lineWidth=r*.06;c.beginPath();c.moveTo(-r*.36,-r*.45);c.quadraticCurveTo(0,-r*.52,r*.36,-r*.45);c.stroke();for(let i=-2;i<=2;i++){const Y=-r*.485+i*i*r*.008;c.beginPath();c.moveTo(i*r*.15,Y-r*.1);c.lineTo(i*r*.15,Y+r*.1);c.stroke()}c.restore()});return{f:[x+r*.08,y+r*.14,r*.6]}},{th:.29});
// a volleyball is a blown-up cube: every side has three strips, and neighbouring sides run crosswise
function volleyBall(){const T=turned(.52,.44),L=[];for(let m=0;m<3;m++)for(const s of[1,-1])for(let k=0;k<3;k++){const a=-1+k*2/3,b=a+2/3,at=(u,v)=>{const p=[0,0,0];p[m]=s;p[(m+1)%3]=u;p[(m+2)%3]=v;return p},C=[at(a,-1),at(b,-1),at(b,1),at(a,1)];
 L.push([C.flatMap((p,i)=>between(p,C[(i+1)%4],14)).map(T),k===1?'#fff':(m+k+(s>0?0:1))%2?'#ffd23f':'#3b7dd8'])}return L}
def('volleyball','Volleyball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#fff',()=>{c.strokeStyle=OUT;c.lineWidth=r*.045;for(const[q,col]of BALL.v||(BALL.v=volleyBall()))panel(c,x,y,r,q,col)});return F(x,y,r,.8)});
// the 8 in chunky blocks: fonts turn to mush at three blocks wide. b: size of a block, the canvas is a grid of them
function pixelEight(c,x,y,r,b){const m=c.getTransform(),q=m.transformPoint({x,y}),C=m.a,S=m.b,k=Math.hypot(C,S)||1,cx=(Math.floor(q.x/b)+.5)*b,cy=(Math.floor(q.y/b)+.5)*b,n=Math.ceil(r/b)+1;c.save();c.setTransform(1,0,0,1,0,0);
 for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){if(Math.hypot(i,j)*b>r+b*.1)continue;const u=Math.round((i*C+j*S)/k),v=Math.round((j*C-i*S)/k),on=Math.abs(u)<2&&Math.abs(v)<3&&(u!==0||v%2===0);c.fillStyle=on?OUT:'#fff';c.fillRect(cx+(i-.5)*b,cy+(j-.5)*b,b,b)}c.restore()}
// its 8 is two rings, so that the holes are big enough to survive every style
def('eightball','8-ball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#1c1c24',()=>{const Y=y-r*.46,R=r*.38;if(PIX){pixelEight(c,x,Y,Math.max(R,PIX*3.7),PIX);return}c.beginPath();c.arc(x,Y,R,0,7);c.fillStyle='#fff';c.fill();c.strokeStyle=OUT;c.lineWidth=r*(PEN?.045:.085);for(const[d,q]of[[-.105,.1],[.115,.122]]){c.beginPath();c.ellipse(x,Y+r*d,r*q*1.08,r*q,0,0,7);c.stroke()}});return{f:[x,y+r*.26,r*.62],ink:'#fff'}});
def('golf','Golf ball','balls',(c,x,y,r)=>{globe(c,x,y,r,'#fafafa',()=>{c.fillStyle='#d8dbe2';for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){c.beginPath();c.arc(x+(i+(j%2?.5:0))*r*.24,y+j*r*.22,r*.06,0,7);c.fill()}});return F(x,y,r,.85)});

/* Monsters */
def('blobm','Blob','monsters',(c,x,y,r)=>{const path=()=>{c.beginPath();c.moveTo(x-r,y);c.arc(x,y,r,P,0);for(let t=0;t<=40;t++){const u=t/40,s=Math.sin(u*P*4);c.lineTo(x+r-2*r*u,y+r*.55+(s>0?s*.4:s*.08)*r)}c.closePath()};
 shape(c,path,x,y,r,'#7ed957',()=>dots(c,x,y-r*.4,r*.6,331,'#a5ea7f',5,.05,.07),true);for(const dx of[-.4,.6]){c.beginPath();c.arc(x+dx*r,y+r*1.08,r*.07,0,7);fillStroke(c,'#7ed957',r*.5)}return F(x,y-r*.08,r,.88)},{oy:-.04});
def('furry','Furry','monsters',(c,x,y,r)=>{const R=rng(341),pts=[];for(let i=0;i<32;i++)pts.push(r*(i%2?.84:1.02+R()*.08));const path=()=>{c.beginPath();pts.forEach((d,i)=>{const a=i/32*2*P;c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)});c.closePath()};
 shape(c,path,x,y,r,'#9b5de5',null,true);return F(x,y,r,.84)});
def('horned','Horned','monsters',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.moveTo(x+s*r*.5,y-r*.72);c.quadraticCurveTo(x+s*r*1.05,y-r*.95,x+s*r*.95,y-r*1.45);c.quadraticCurveTo(x+s*r*.55,y-r*1.05,x+s*r*.18,y-r*.88);c.closePath();fillStroke(c,'#fff5e0',r)}
 head(c,x,y,r,'#e8452c',()=>dots(c,x,y,r,351,'#c4321d',7,.05,.06));return F(x,y,r,.88)},{th:.33,oy:.1});
def('ghost','Ghost','monsters',(c,x,y,r)=>{const path=()=>{c.beginPath();c.moveTo(x-r,y+r*.85);c.lineTo(x-r,y-r*.15);c.arc(x,y-r*.15,r,P,0);c.lineTo(x+r,y+r*.85);for(let i=0;i<4;i++){const x1=x+r-i*r*.5;c.quadraticCurveTo(x1-r*.25,y+r*(i%2?.6:1.15),x1-r*.5,y+r*.85)}c.closePath()};
 shape(c,path,x,y,r,'#f7f7ff',null,true);return{f:[x,y-r*.2,r*.85]}},{oy:.04});
def('slime','Slime','monsters',(c,x,y,r)=>{const path=()=>{c.beginPath();c.moveTo(x-r*1.15,y+r*.75);c.bezierCurveTo(x-r*1.1,y-r*.2,x-r*.6,y-r*1.0,x,y-r*1.0);c.bezierCurveTo(x+r*.6,y-r*1.0,x+r*1.1,y-r*.2,x+r*1.15,y+r*.75);c.quadraticCurveTo(x,y+r*.95,x-r*1.15,y+r*.75);c.closePath()};
 shape(c,path,x,y,r,'#b5e655',()=>{c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=r*.04;for(const[dx,dy,s]of[[-.6,.35,.12],[.65,.25,.09],[.45,.55,.06],[-.3,-.6,.07]]){c.beginPath();c.arc(x+dx*r,y+dy*r,r*s,0,7);c.stroke()}},true);return F(x,y+r*.02,r,.78)});
def('spiky','Spiky','monsters',(c,x,y,r)=>{for(let i=0;i<16;i++){const a=i/16*2*P;tri(c,[x+Math.cos(a-.2)*r*.9,y+Math.sin(a-.2)*r*.9],[x+Math.cos(a)*r*1.38,y+Math.sin(a)*r*1.38],[x+Math.cos(a+.2)*r*.9,y+Math.sin(a+.2)*r*.9]);fillStroke(c,'#2f86e0',r)}
 head(c,x,y,r,'#4aa8ff');return F(x,y,r,.88)},{th:.28});
def('robot','Robot','monsters',(c,x,y,r)=>{c.lineWidth=LW(r);c.strokeStyle=OUT;c.beginPath();c.moveTo(x,y-r*.85);c.lineTo(x,y-r*1.25);c.stroke();c.beginPath();c.arc(x,y-r*1.3,r*.13,0,7);fillStroke(c,'#e8452c',r);
 for(const s of[-1,1]){rrect(c,x+s*r*1.0-r*.12,y-r*.25,r*.24,r*.5,r*.06);fillStroke(c,'#8d97b8',r)}
 shape(c,()=>rrect(c,x-r*.95,y-r*.85,r*1.9,r*1.7,r*.25),x,y,r,'#b9c2d9',()=>{rrect(c,x-r*.75,y-r*.62,r*1.5,r*1.18,r*.18);c.fillStyle='#253049';c.fill();for(const[dx,dy]of[[-.82,-.72],[.82,-.72],[-.82,.72],[.82,.72]]){c.beginPath();c.arc(x+dx*r,y+dy*r,r*.05,0,7);c.fillStyle='#6e789a';c.fill()}},true);
 return{f:[x,y-r*.04,r*.72],ink:'#8ff7ff'}},{th:.33,oy:.08});
def('alien','Alien','monsters',(c,x,y,r)=>{for(const s of[-1,1]){c.lineWidth=LW(r);c.strokeStyle=OUT;c.beginPath();c.moveTo(x+s*r*.32,y-r*.75);c.lineTo(x+s*r*.6,y-r*1.32);c.stroke();c.beginPath();c.arc(x+s*r*.62,y-r*1.36,r*.12,0,7);fillStroke(c,'#ffd23f',r)}
 const path=()=>{c.beginPath();c.moveTo(x,y+r);c.bezierCurveTo(x-r*.5,y+r,x-r*1.05,y+r*.1,x-r*.95,y-r*.35);c.bezierCurveTo(x-r*.85,y-r*1.05,x+r*.85,y-r*1.05,x+r*.95,y-r*.35);c.bezierCurveTo(x+r*1.05,y+r*.1,x+r*.5,y+r,x,y+r);c.closePath()};
 shape(c,path,x,y,r,'#8bd346',null,true);return F(x,y-r*.12,r,.85)},{oy:.1});
def('oneeye','One-eye','monsters',(c,x,y,r)=>{tri(c,[x-r*.22,y-r*.9],[x,y-r*1.4],[x+r*.22,y-r*.9]);fillStroke(c,'#fff5e0',r);
 head(c,x,y,r,'#ff8c1a',()=>dots(c,x,y,r,361,'#e06f0a',8,.04,.07));return F(x,y,r,.9)},{oy:.06});

/* Heads and friends. o.face: a part that can wear a face, and the one it gets when none is picked */
def('face','Just a face','parts',(c,x,y,r)=>F(x,y,r,1),{face:'happy',tile:'#dfe6ff',th:.5}); // nothing but a face, so it is never without one
[['head1','#f6d3b3'],['head2','#e0a878'],['head3','#a86b3c'],['head4','#6b4226']].forEach(([id,col],i)=>def(id,'Head','parts',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.arc(x+s*r*.96,y+r*.05,r*.2,0,7);fillStroke(c,col,r)}
 head(c,x,y,r,col,()=>{c.strokeStyle=i<2?'#6b4226':'#26180e';c.lineWidth=r*.09;c.beginPath();c.arc(x+r*.05,y-r*.88,r*.16,P*.9,P*2.4);c.stroke()});return F(x,y,r,.9)},{face:'none'}));
def('pumpkin','Pumpkin','things',(c,x,y,r)=>{rrect(c,x-r*.1,y-r*1.15,r*.2,r*.35,r*.05);fillStroke(c,'#4f7a28',r);
 for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.45,y,r*.6,r*.85,0,0,7);fillStroke(c,'#f08a24',r)}
 shape(c,oval(c,x,y,r*.55,r*.9),x,y,r,'#ff9d3a',null,true);return F(x,y+r*.02,r,.85)},{oy:.04});
def('heart','Heart','shapes',(c,x,y,r)=>{heart(c,x,y+r*.2,r*1.15);fillStroke(c,'#ff4d6d',r);return{f:[x,y-r*.05,r*.68]}},{oy:-.04});
def('flower','Flower','things',(c,x,y,r)=>{for(let i=0;i<10;i++){const a=i/10*2*P;c.beginPath();c.ellipse(x+Math.cos(a)*r*.78,y+Math.sin(a)*r*.78,r*.36,r*.2,a,0,7);fillStroke(c,i%2?'#ffd23f':'#ffb627',r)}
 head(c,x,y,r*.62,'#f4a340');return{f:[x,y,r*.56]}},{th:.3});

/* Parts: single features to stamp onto anything you drew. Shading ones are see-through so they suit any colour. */
const PT=(id,label,draw,o)=>def(id,label,'parts',(c,x,y,r)=>{draw(c,x,y,r);return{}},o);
const bigEye=(c,x,y,r,iris)=>{c.beginPath();c.arc(x,y,r,0,7);fillStroke(c,'#fff',r);c.beginPath();c.arc(x+r*.08,y+r*.1,r*.5,0,7);c.fillStyle=iris;c.fill();c.beginPath();c.arc(x+r*.08,y+r*.1,r*.26,0,7);c.fillStyle=OUT;c.fill();c.beginPath();c.arc(x-r*.12,y-r*.1,r*.14,0,7);c.fillStyle='#fff';c.fill()};
PT('p_eye','Eye',(c,x,y,r)=>bigEye(c,x,y,r*.8,'#3b8be0'),{th:.4});
PT('p_eyes','Pair of eyes',(c,x,y,r)=>{bigEye(c,x-r*.55,y,r*.5,'#6b4226');bigEye(c,x+r*.55,y,r*.5,'#6b4226')},{th:.36});
PT('p_googly','Googly eye',(c,x,y,r)=>{c.beginPath();c.arc(x,y,r*.85,0,7);fillStroke(c,'#fff',r);c.beginPath();c.arc(x+r*.25,y+r*.32,r*.42,0,7);c.fillStyle=OUT;c.fill();c.beginPath();c.arc(x-r*.35,y-r*.38,r*.16,0,7);c.fillStyle='rgba(180,200,230,.7)';c.fill()},{th:.42});
PT('p_cateye','Cat eye',(c,x,y,r)=>{const m=()=>{c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x,y-r*1.05,x+r,y);c.quadraticCurveTo(x,y+r*1.05,x-r,y);c.closePath()};m();c.fillStyle='#c6e83a';c.fill();
 c.save();m();c.clip();c.beginPath();c.arc(x,y,r*.5,0,7);c.fillStyle='rgba(230,150,20,.5)';c.fill();c.restore();c.beginPath();c.ellipse(x,y,r*.12,r*.45,0,0,7);c.fillStyle='#0b0b10';c.fill();m();c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke()},{th:.36});
PT('p_void','Hollow eye (scary)',(c,x,y,r)=>{c.beginPath();c.ellipse(x,y,r*.62,r*.85,0,0,7);c.fillStyle='#050508';c.fill()},{th:.42,disk:'#c9cfdc'});
PT('p_mouth','Smile',(c,x,y,r)=>{c.beginPath();c.arc(x,y-r*.3,r*.8,.12*P,.88*P);c.closePath();c.fillStyle='#5a1a2a';c.fill();c.save();c.clip();c.beginPath();c.arc(x+r*.15,y+r*.55,r*.38,0,7);c.fillStyle='#ff6f91';c.fill();c.fillStyle='#fff';c.fillRect(x-r,y-r*.05,r*2,r*.16);c.restore();
 c.beginPath();c.arc(x,y-r*.3,r*.8,.12*P,.88*P);c.closePath();c.lineWidth=LW(r)*1.4;c.strokeStyle=OUT;c.stroke()},{th:.4});
PT('p_fangs','Fangs',(c,x,y,r)=>{c.beginPath();c.moveTo(x-r*.9,y-r*.25);c.quadraticCurveTo(x,y+r*.9,x+r*.9,y-r*.25);c.closePath();c.fillStyle='#3a0d18';c.fill();c.lineWidth=LW(r)*1.4;c.strokeStyle=OUT;c.stroke();
 for(const s of[-1,1]){tri(c,[x+s*r*.62,y-r*.2],[x+s*r*.28,y-r*.15],[x+s*r*.45,y+r*.35]);c.fillStyle='#fff';c.fill();c.lineWidth=LW(r);c.stroke()}},{th:.4});
PT('p_nose','Clown nose',(c,x,y,r)=>globe(c,x,y,r*.6,'#ff3b3b'),{th:.42});
PT('p_stache','Mustache',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.moveTo(x,y-r*.1);c.bezierCurveTo(x+s*r*.4,y-r*.5,x+s*r*.9,y-r*.2,x+s*r*1.05,y-r*.45);c.bezierCurveTo(x+s*r*1.1,y+r*.1,x+s*r*.5,y+r*.3,x,y+r*.1);c.closePath();fillStroke(c,'#3b2a1a',r)}},{th:.3});
const crater=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='rgba(0,0,30,.22)';c.fill();c.beginPath();c.arc(x+r*.18,y+r*.18,r*.78,0,7);c.fillStyle='rgba(0,0,30,.2)';c.fill();
 c.beginPath();c.arc(x,y,r,.6*P,1.6*P,true);c.lineWidth=Math.max(1,r*.12);c.strokeStyle='rgba(255,255,255,.45)';c.stroke()};
PT('p_crater','Crater',(c,x,y,r)=>crater(c,x,y,r*.7),{th:.42,disk:'#b9a58f'});
PT('p_craters','Craters',(c,x,y,r)=>{const R=rng(77);crater(c,x,y,r*.45);for(let i=0;i<6;i++){const a=R()*6.283,d=r*(.55+R()*.4);crater(c,x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.1+R()*.18))}},{th:.38,disk:'#b9a58f'});
PT('p_ring','Planet ring',(c,x,y,r)=>{ring(c,x,y,r,r*1.6,r*.45,-.2,false,r*.26,'#ecd59c','#b8955a');ring(c,x,y,r,r*1.6,r*.45,-.2,true,r*.26,'#ecd59c','#b8955a')},{th:.28});
PT('p_ringfront','Ring front (stamp on a planet)',(c,x,y,r)=>ring(c,x,y,r,r*1.6,r*.45,-.2,true,r*.26,'#ecd59c','#b8955a'),{th:.28,oy:-.08});
PT('p_shadow','Night side shadow',(c,x,y,r)=>{c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();c.beginPath();c.arc(x-r*.55,y-r*.35,r*1.05,0,7);c.rect(x+r*2,y-r*2,-r*4,r*4);c.fillStyle='rgba(0,0,40,.42)';c.fill('evenodd');c.restore()},{th:.42,disk:'#7fb0e8'});
PT('p_shine','Shine',(c,x,y,r)=>{c.beginPath();c.ellipse(x-r*.25,y-r*.3,r*.45,r*.28,-.6,0,7);c.fillStyle='rgba(255,255,255,.55)';c.fill();c.beginPath();c.arc(x+r*.18,y-r*.62,r*.09,0,7);c.fillStyle='rgba(255,255,255,.75)';c.fill()},{th:.42,disk:'#4aa8ff'});
PT('p_spots','Spots',(c,x,y,r)=>dots(c,x,y,r,88,'rgba(0,0,30,.25)',9,.08,.12),{th:.42,disk:'#8bd346'});
PT('p_dust','Space dust',(c,x,y,r)=>{const g=c.createRadialGradient(x,y,0,x,y,r*1.2);g.addColorStop(0,'rgba(200,170,255,.45)');g.addColorStop(1,'rgba(160,120,255,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r*1.2,0,7);c.fill();
 const R=rng(99);for(let i=0;i<70;i++){const a=R()*6.283,d=Math.sqrt(R())*r*1.1;c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.7,r*(.015+R()*.035),0,7);c.fillStyle=R()<.5?'rgba(255,255,255,.85)':'rgba(255,200,240,.7)';c.fill()}},{th:.36,disk:'#1b2a6b'});
PT('p_twinkle','Twinkle',(c,x,y,r)=>{starPath(c,x,y,r,r*.2,4);c.fillStyle='#fff8c0';c.fill();c.lineWidth=LW(r)*.7;c.strokeStyle='#e0a800';c.stroke()},{th:.42});
PT('p_stardust','Stardust',(c,x,y,r)=>{const R=rng(55);for(let i=0;i<9;i++){const a=R()*6.283,d=Math.sqrt(R())*r,s=r*(.1+R()*.2);starPath(c,x+Math.cos(a)*d,y+Math.sin(a)*d,s,s*.25,4);c.fillStyle=['#fff8c0','#ffd23f','#ff9fd6','#9fe7ff'][i%4];c.fill()}},{th:.4,disk:'#1b2a6b'});
PT('p_horns','Horns',(c,x,y,r)=>{for(const s of[-1,1]){c.beginPath();c.moveTo(x+s*r*.25,y+r*.4);c.quadraticCurveTo(x+s*r*1.0,y+r*.3,x+s*r*.9,y-r*.6);c.quadraticCurveTo(x+s*r*.6,y,x+s*r*.7,y+r*.4);c.closePath();fillStroke(c,'#fff5e0',r)}},{th:.38});
PT('p_antenna','Antennae',(c,x,y,r)=>{c.lineWidth=LW(r);c.strokeStyle=OUT;for(const s of[-1,1]){c.beginPath();c.moveTo(x+s*r*.2,y+r*.7);c.quadraticCurveTo(x+s*r*.2,y-r*.2,x+s*r*.6,y-r*.5);c.stroke();c.beginPath();c.arc(x+s*r*.62,y-r*.55,r*.16,0,7);fillStroke(c,'#ffd23f',r)}},{th:.38});

/* look: {s: face size (1 = normal), v: seed for the small differences, r: turned by this much, clockwise, n: which picture of a realistic animal, 0 = the first, tint: another main colour (tint.js)}. part 'body' leaves the faces out (blinking redraws them on top), 'bare' also what lies over them.
   Returns {faces: [{x,y,r,f,ink,v}], a: the part drawn over the face, like the front of a ring}. */
function drawStamp(c,id,x,y,r,f,look,part){
 const s=ST[id];if(!s)return{faces:[]};look=look||{};if(look.tint&&!PEN&&window.SD_TINT)return tinted(c,id,x,y,r,f,look,part);VAR=look.n||0;if(RL)RL.vary(REAL&&look.v?look.v%7919:0);
 c.save();c.lineJoin='round';c.lineCap='round';
 const fc=f&&f!=='none'?f:s.face||'none',ro=look.r||0,turn=()=>{c.translate(x,y);c.rotate(ro);c.translate(-x,-y)};
 if(ro)turn();
 if(s.tail)aim(look.t!==undefined?look.t:look.v?look.v*.6180339887%1*2*P:AIM0); // look.t: this way; else a random way that belongs to the seed; menus: upper right
 CUR=id;BODIES=[];const o=s.draw(c,x,y,r,fc)||{},bodies=BODIES;BODIES=null;
 const faces=o.f&&fc!=='none'?faceList(o,bodies,r,fc,look,REAL&&RL.dark(id)):[];
 if(!part)for(const q of faces)face(c,q.x,q.y,q.r,q.f,q.ink,{s:q.v,L:q.L,bk:q.bk});
 if(o.a&&part!=='bare')o.a();
 c.restore();if(!ro)return{faces,a:o.a};
 // turned: say where the faces ended up, for the blinking
 const C=Math.cos(ro),N=Math.sin(ro);for(const q of faces){const X=q.x-x,Y=q.y-y;q.x=x+X*C-Y*N;q.y=y+X*N+Y*C;q.t=ro}
 return{faces,a:o.a&&(k=>{k.save();k.translate(x,y);k.rotate(ro);k.translate(-x,-y);o.a();k.restore()})};
}
/* The same with another main colour: the body is drawn on a canvas of its own and coloured there, then come the faces, untouched, and what lies over them.
   Only the part that c can show is made, so a giant costs no more than the paper */
const TONES=new Map();
function toneOf(id,l){const k=[id,REAL,FLAT,l.n||0].join('|');let t=TONES.get(k);if(t)return t;const E=ext(36,ST[id]),cv=document.createElement('canvas');cv.width=cv.height=2*E;const c=cv.getContext('2d',{willReadFrequently:true}),px=PIX;PIX=0;drawStamp(c,id,E,E,36,'none',{n:l.n},'body');PIX=px;
 t=SD_TINT.tone(c.getImageData(0,0,2*E,2*E).data);if(!REAL||RL.ready(pic(id,l.n),0))TONES.set(k,t);return t}
function tinted(c,id,x,y,r,f,look,part){const l=Object.assign({},look);delete l.tint;const t=toneOf(id,l),E=ext(r,ST[id]),m=c.getTransform().inverse(),W=c.canvas.width,H=c.canvas.height,P=[[0,0],[W,0],[0,H],[W,H]].map(([a,b])=>[a*m.a+b*m.c+m.e,a*m.b+b*m.d+m.f]),X=P.map(p=>p[0]),Y=P.map(p=>p[1]);
 const x0=Math.floor(Math.max(x-E,Math.min(...X))),y0=Math.floor(Math.max(y-E,Math.min(...Y))),w=Math.max(1,Math.ceil(Math.min(x+E,Math.max(...X)))-x0),h=Math.max(1,Math.ceil(Math.min(y+E,Math.max(...Y)))-y0);
 const layer=(over,part)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const q=cv.getContext('2d',{willReadFrequently:true});q.translate(-x0,-y0);const o=drawStamp(q,id,x,y,r,f,l,part||'body');if(over){if(!o.a)return o;q.clearRect(x0,y0,w,h);q.save();q.lineJoin=q.lineCap='round';o.a(q);q.restore()}
  const im=q.getImageData(0,0,w,h);SD_TINT.apply(im.data,look.tint,t);q.putImageData(im,0,0);c.drawImage(cv,x0,y0);return o};
 const wears=!part&&(f&&f!=='none'||ST[id].face),o=layer(false,wears?'bare':part);if(wears){c.save();c.lineJoin=c.lineCap='round';for(const q of o.faces)face(c,q.x,q.y,q.r,q.f,q.ink,{s:q.v,t:q.t||0,L:q.L,bk:q.bk});c.restore();layer(true)}
 return{faces:o.faces,a:o.a&&(()=>layer(true))}}
// the stamp's main face, plus one more on each smaller body as the face size goes past 1: the biggest body first, all of them near the top
function faceList(o,bodies,r,fc,look,dark){
 const k=look.s||1,v=look.v||0,[fx,fy,fr]=o.f,ink=o.ink||(dark?'#fff':undefined),out=[{x:fx,y:fy,r:fr*k,f:fc,ink,v,bk:ST[CUR].beak||o.open}];
 if(o.L){out[0].L=Object.assign({k},o.L);out[0].r=fr*Math.max(1,k);return out}
 if(k<=1.1||bodies.length<2)return out;
 let main=0,best=1e9;bodies.forEach((b,i)=>{const d=Math.hypot(b[0]-fx,b[1]-fy)+Math.abs(b[2]-fr);if(d<best){best=d;main=i}});
 const more=bodies.filter((b,i)=>i!==main&&b[2]>=r*.09).sort((a,b)=>b[2]-a[2]).slice(0,12),n=more.length;
 more.forEach((b,i)=>{if(k>=1.15+.7*i/n)out.push({x:b[0],y:b[1],r:b[2]*.9*Math.min(k,1.3),f:fc,ink,v:v?v+i*7717+91:0})});
 return out}
/* ---------- art styles: draw the stamp once, then restyle its pixels ---------- */
const ext=(r,s)=>Math.ceil(r*(s&&s.tail?3.2:2.8)+8); // generous half-size that every stamp fits inside; tails reach further, any way they point
function hash(a,b){let h=(a*374761393+b*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
const block=r=>Math.max(2,Math.round(r/12)); // the pixel style's blocks
const FX={
 outline(cv,c,r){ // coloring page: dark lines on white, ready to fill in
  // a simple stand-in for when coloring.js is missing: see pencil()
  const W=cv.width,img=c.getImageData(0,0,W,W),d=img.data,o=c.createImageData(W,W),q=o.data,k=Math.max(1,Math.round(r/45));
  let i=0;const nb=j=>d[j+3]<60||Math.abs(d[j]-d[i])+Math.abs(d[j+1]-d[i+1])+Math.abs(d[j+2]-d[i+2])>110;
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){i=(y*W+x)*4;const a=d[i+3];if(a<60)continue;
   let edge=a>150&&d[i]*.3+d[i+1]*.59+d[i+2]*.11<70;
   // the four neighbours k pixels away: off the canvas, see-through or a big colour jump means an edge
   if(!edge)edge=x<k||y<k||x>=W-k||y>=W-k||nb(i+k*4)||nb(i-k*4)||nb(i+k*W*4)||nb(i-k*W*4);
   if(edge){q[i]=27;q[i+1]=31;q[i+2]=59}else{q[i]=q[i+1]=q[i+2]=255}q[i+3]=255}
  c.putImageData(o,0,0)},
 crayon(cv,c){
  const W=cv.width,img=c.getImageData(0,0,W,W),d=img.data;
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(!d[i+3])continue;
   const g=.38+.42*hash(x>>1,y>>1)+.34*hash((x+2*y)>>2,7);d[i+3]*=Math.min(1,g);for(let k=0;k<3;k++)d[i+k]+=(255-d[i+k])*.1}
  c.putImageData(img,0,0)},
 pixel(cv,c,r,col,body){ // chunky blocks; face features and dark ink win their block so faces stay readable
  const W=cv.width,b=block(r),n=Math.ceil(W/b),d=c.getImageData(0,0,W,W).data,
   bd=body&&body.getContext('2d').getImageData(0,0,W,W).data,sm=document.createElement('canvas');sm.width=sm.height=n;
  const sc=sm.getContext('2d'),o=sc.createImageData(n,n),q=o.data,A=new Float64Array(20);
  for(let by=0;by<n;by++)for(let bx=0;bx<n;bx++){A.fill(0);let cnt=0,mx=0;
   const y1=Math.min(W,by*b+b),x1=Math.min(W,bx*b+b);
   for(let y=by*b;y<y1;y++)for(let x=bx*b;x<x1;x++){const i=(y*W+x)*4,a=d[i+3];cnt++;if(a>mx)mx=a;if(a>8){A[16]+=a;A[17]+=d[i]*a;A[18]+=d[i+1]*a;A[19]+=d[i+2]*a}if(a<110)continue;
    const R=d[i],G=d[i+1],B=d[i+2],L=R*.3+G*.59+B*.11;A[0]++;A[1]+=R;A[2]+=G;A[3]+=B;
    if(L<70){A[4]++;A[5]+=R;A[6]+=G;A[7]+=B}
    if(bd&&Math.abs(R-bd[i])+Math.abs(G-bd[i+1])+Math.abs(B-bd[i+2])+Math.abs(a-bd[i+3])>90){
     if(L<128){A[8]++;A[9]+=R;A[10]+=G;A[11]+=B}else{A[12]++;A[13]+=R;A[14]+=G;A[15]+=B}}}
   const j=(by*n+bx)*4;
   if(mx<200){const m=A[16]/cnt;if(m<20)continue; // see-through parts (shine, craters...) stay see-through
    for(let k=0;k<3;k++)q[j+k]=Math.min(255,Math.round(A[17+k]/A[16]/32)*32);q[j+3]=Math.min(255,Math.max(48,Math.round(m/40)*40));continue}
   if(A[0]<cnt*.45)continue;
   let k=0;if(A[8]+A[12]>=cnt*.18)k=A[8]*1.6>=A[12]?8:12;else if(A[4]>=cnt*.3)k=4;
   for(let m=0;m<3;m++)q[j+m]=Math.min(255,Math.round(A[k+1+m]/A[k]/32)*32);q[j+3]=255}
  sc.putImageData(o,0,0);c.clearRect(0,0,W,W);c.imageSmoothingEnabled=false;c.drawImage(sm,0,0,n*b,n*b)},
 shadow(cv,c,r,col){c.globalCompositeOperation='source-in';c.fillStyle=col||OUT;c.fillRect(0,0,cv.width,cv.height);c.globalCompositeOperation='source-over'},
 sticker(cv,c,r){
  const W=cv.width,k=Math.max(3,r*.12),t=document.createElement('canvas'),o=document.createElement('canvas');t.width=t.height=o.width=o.height=W;
  const tc=t.getContext('2d');for(let i=0;i<16;i++){const a=i/16*2*P;tc.drawImage(cv,Math.cos(a)*k,Math.sin(a)*k)}
  tc.globalCompositeOperation='source-in';tc.fillStyle='#fff';tc.fillRect(0,0,W,W);
  o.getContext('2d').drawImage(cv,0,0);c.clearRect(0,0,W,W);
  c.save();c.shadowColor='rgba(0,0,40,.35)';c.shadowBlur=k*.9;c.shadowOffsetY=k*.35;c.drawImage(t,0,0);c.restore();c.drawImage(o,0,0)}
};
/* Coloring pages: the stamp is drawn once at a middling size, coloring.js turns it into pencil strokes, and those are used for every size */
const TR=new Map();
function pencil(cv,c,id,f,r,look){
 const K=window.SD_COLORING,q=[56,80,104][K.level],k=[id,f,q,lk(look)].join('|');let t=TR.get(k);
 if(t===undefined){const E=ext(q,ST[id]),s=document.createElement('canvas');s.width=s.height=E*2;FLAT=PEN=true;try{drawStamp(s.getContext('2d',{willReadFrequently:true}),id,E,E,q,f,look)}finally{FLAT=PEN=false}t=K.trace(s,q);if(TR.size>=150)TR.delete(TR.keys().next().value)}else TR.delete(k);
 TR.set(k,t);K.draw(cv,c,t,r)}
function render(id,f,r,style,col,look){
 const E=ext(r,ST[id]),cv=document.createElement('canvas');cv.width=cv.height=E*2;const c=cv.getContext('2d',{willReadFrequently:true});
 if(style==='outline'&&window.SD_COLORING){pencil(cv,c,id,f,r,look);if(look&&look.tint&&window.SD_TINT){const im=c.getImageData(0,0,E*2,E*2);SD_TINT.lines(im.data,look.tint);c.putImageData(im,0,0)}return cv}
 let body=null;FLAT=style!=='cartoon'&&style!=='sticker';PIX=style==='pixel'?block(r):0;
 try{drawStamp(c,id,E,E,r,f,look);
  if(style==='pixel'&&f!=='none'){body=document.createElement('canvas');body.width=body.height=E*2;drawStamp(body.getContext('2d'),id,E,E,r,'none')}}
 finally{FLAT=false;PIX=0}
 if(FX[style])FX[style](cv,c,r,col,body);return cv;
}
const CACHE=new Map();
// monsters, face parts and heads have no realistic version: they fall back to the cartoon
const canReal=id=>!!RL&&RL.has(id);
function plain(c,id,x,y,r,f,style,look,part){REAL=style==='real'&&canReal(id);try{return drawStamp(c,id,x,y,r,f,look,part)}finally{REAL=false}}
const isPlain=s=>!s||s==='cartoon'||s==='real',cap=(r,style)=>Math.min(r,isPlain(style)?2000:700),lk=l=>l?(l.s||1)+','+(l.v||0)+','+(l.t===undefined?'':l.t)+','+(l.r||0)+','+(l.n||0)+(l.tint||''):'';
/* Draws a stamp in an art style and returns the half-size of the area it may cover. */
function drawStyled(c,id,x,y,r,f,style,col,look,part){
 const s=ST[id];if(s&&s.k)r*=s.k; // giant stars land giant
 r=cap(r,style); // restyled stamps are drawn offscreen first: keep that canvas a sane size
 const E=ext(r,s);
 if(isPlain(style)){plain(c,id,x,y,r,f,style,look,part);return E}
 const key=[id,f,r,style,style==='shadow'?col:'',lk(look)].join('|');let cv=CACHE.get(key);
 if(cv)CACHE.delete(key);else{cv=render(id,f,r,style,col,look);if(CACHE.size>=4)CACHE.delete(CACHE.keys().next().value)}
 CACHE.set(key,cv);c.drawImage(cv,x-E,y-E);return E;
}
/* The stamp drawn once into its own canvas, so the preview that follows the finger is a cheap copy.
   Returns null when the stamp would need a canvas too big to be worth it. */
function sprite(id,r,f,style,col,look){
 const s=ST[id];if(s&&s.k)r*=s.k;r=cap(r,style);
 const E=ext(r,s);if(E>1100)return null;
 if(!isPlain(style)){const k=[id,f,r,style,style==='shadow'?col:'',lk(look)].join('|');let cv=CACHE.get(k);if(!cv){cv=render(id,f,r,style,col,look);if(CACHE.size>=4)CACHE.delete(CACHE.keys().next().value);CACHE.set(k,cv)}return{cv,E}}
 const cv=document.createElement('canvas');cv.width=cv.height=E*2;plain(cv.getContext('2d'),id,E,E,r,f,style,look);return{cv,E};
}
/* ---------- blinking ----------
 For a stamp about to land at x,y: everything needed to redraw just its faces later. under = the stamp without a face, over = what lies on top
 of the face (whiskers, front of a ring), both cut to the box around the faces. null when the style changes the pixels afterwards. */
const LIVE={cartoon:1,real:1,flat:1,sticker:1};
function live(id,x,y,r,f,style,look,maxPx){
 if(!LIVE[style||'cartoon']||(style==='sticker'&&look&&look.s>1.2))return null;
 const s=ST[id];if(s&&s.k)r*=s.k;r=cap(r,style);
 const mk=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv},go=(c,part)=>{FLAT=style==='flat';try{return plain(c,id,x,y,r,f,style,look,part)}finally{FLAT=false}};
 const t=mk(1,1).getContext('2d'),info=go(t);if(!info.faces.length)return null;
 let a=1e9,b=1e9,d=-1e9,e=-1e9;for(const q of info.faces){const m=q.r*(q.t||q.L?1:.82)+2;a=Math.min(a,q.x-m);b=Math.min(b,q.y-m);d=Math.max(d,q.x+m);e=Math.max(e,q.y+m)}
 a=Math.floor(a);b=Math.floor(b);const w=Math.ceil(d)-a,h=Math.ceil(e)-b;if(w*h>maxPx)return null;
 const under=mk(w,h),uc=under.getContext('2d');uc.translate(-a,-b);
 if(style==='sticker'){uc.drawImage(render(id,'none',r,style,undefined,look),x-ext(r,s),y-ext(r,s))}else go(uc,'body');
 let over=null;if(info.a){over=mk(w,h);const oc=over.getContext('2d');oc.translate(-a,-b);const z=go(oc,'body');oc.save();oc.setTransform(1,0,0,1,0,0);oc.clearRect(0,0,w,h);oc.restore();
  oc.save();oc.lineJoin=oc.lineCap='round';REAL=style==='real'&&canReal(id);CUR=id;FLAT=style==='flat';try{z.a(oc)}finally{REAL=FLAT=false}oc.restore()}
 return{x:a,y:b,w,h,under,over,faces:info.faces}}
/* The globes in a realistic stamp, for alive.js. m: how it is stretched. [] when it has none */
function globes(id,x,y,r,f,look,m){if(!canReal(id)||!ST[id])return[];const c=document.createElement('canvas').getContext('2d'),a=look&&look.r||0,l=Object.assign({},look);delete l.tint;if(ST[id].k)r*=ST[id].k;if(m){c.translate(x,y);c.rotate(a);c.transform(m[0],m[1],m[2],m[3],0,0);c.rotate(-a);c.translate(-x,-y)}return RL.tap(()=>plain(c,id,x,y,cap(r,'real'),f,'real',l,'bare'))}
const toneFor=(id,look)=>{REAL=canReal(id);try{return toneOf(id,look)}finally{REAL=false}};
const BLINKS=new Set(['happy','silly','wow','grumpy','fangs','cyclops','threeeye','zigzag','clown','angry','cry','wink','kawaii','mustache']);
// half-size of the area a stamp may cover at this size and style
function stampExt(id,r,style){const s=ST[id];if(s&&s.k)r*=s.k;return ext(cap(r,style),s)}
// thumbnails: look.d canvas pixels for each px. Without it 2x on sharp screens, 1x on plain ones
const TD=Math.min(2,Math.max(1,Math.round(window.devicePixelRatio||1)));
function drawThumb(cv,id,f,px,style,col,look){
 const D=look&&look.d||TD,s=ST[id],up=look&&look.up;cv.width=cv.height=Math.round(px*D);const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.width);
 if(!s)return;const W=cv.width,k=style==='real'&&RL?RL.fit(pic(id,look&&look.n)):0,r=W*(k||(up&&s.lean?.22:s.th)),x=W/2+(k?0:W*s.ox),y=W/2+(k?0:W*s.oy);
 if(s.disk){c.beginPath();c.arc(W/2,W/2,W*.44,0,7);c.fillStyle=s.disk;c.fill()}
 if(s.lean&&!up){c.translate(x,y);c.rotate(s.lean);c.translate(-x,-y)} // long thin rockets lean over, corner to corner
 if(isPlain(style))plain(c,id,x,y,r,f,style,look);
 else{const E=ext(r,s);c.drawImage(render(id,f,r,style,col,look),x-E,y-E)}
}
// the realistic style needs its map loaded first: real size in, true when it can be drawn now
const realSize=(id,r)=>{const s=ST[id];return cap(r*(s&&s.k||1),'real')};
const variants=id=>ST[id]&&ST[id].more?ST[id].more.length+1:1,pic=(id,n)=>n&&ST[id].more&&ST[id].more[n-1]||id;
const ready=(id,r,style,n)=>style!=='real'||!canReal(id)||RL.ready(pic(id,n),r?realSize(id,r):0),load=(id,n)=>canReal(id)?RL.load(pic(id,n)):Promise.resolve();
/* Animals and monsters look unfinished without a face, so these start with one that suits them (dflt).
   Realistic animals are photos and have a face already: they start without. */
for(const k in ST)if(ST[k].cat==='animals')ST[k].dflt='happy';
for(const k of['chick','owl','penguin'])ST[k].beak=true; // see face()
for(const[k,f]of Object.entries({blobm:'fangs',furry:'zigzag',horned:'fangs',ghost:'wow',slime:'threeeye',spiky:'grumpy',robot:'happy',alien:'threeeye',oneeye:'cyclops'}))ST[k].dflt=f;
// the Planets group mixes three kinds of worlds: ours, the dwarf planets (and what nearly is one), and planets of other stars
for(const k of['vesta','ceres','pallas','hygiea','orcus','pluto','salacia','haumea','quaoar','makemake','gonggong','eris','sedna'])ST[k].kind='dwarf';
{let far=false;for(const k in ST)if(ST[k].cat==='planets'){if(k==='proxb')far=true;if(far)ST[k].kind='exo'}}
const firstFace=(id,style)=>style==='real'&&canReal(id)?'none':ST[id].dflt||'none';
// a patch of starry night with soft edges: the picture on the Space button
def('i_night','Space','icon',(c,x,y,r)=>{const g=c.createRadialGradient(x,y,r*.2,x,y,r*1.2);g.addColorStop(0,'#2b3fa0');g.addColorStop(.45,'#1a2468');g.addColorStop(.72,'rgba(12,17,58,.92)');g.addColorStop(1,'rgba(8,11,40,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r*1.2,0,7);c.fill();
 c.save();c.translate(x,y);c.rotate(-.6);const m=c.createLinearGradient(0,-r*.4,0,r*.4);m.addColorStop(0,'rgba(190,160,255,0)');m.addColorStop(.5,'rgba(214,190,255,.5)');m.addColorStop(1,'rgba(190,160,255,0)');c.fillStyle=m;c.beginPath();c.ellipse(0,0,r*.98,r*.36,0,0,7);c.fill();c.restore();
 const R=rng(414);for(let i=0;i<34;i++){const a=R()*6.283,d=Math.sqrt(R())*r*.95;c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.018+R()*.035),0,7);c.fillStyle=['#fff','#cfe0ff','#fff0c4'][i%3];c.fill()}
 for(const[a,b,s]of[[-.32,-.4,.36],[.42,.28,.27],[.36,-.52,.17],[-.45,.42,.19]]){starPath(c,x+a*r,y+b*r,s*r,s*r*.2,4);c.fillStyle='#fff';c.fill()}return{}},{th:.41});
// a sitting cat: the picture on the Animals button
def('i_animal','Animals','icon',(c,x,y,r)=>{c.save();c.translate(x,y);c.scale(r,r);const p=new Path2D('M-.36 1C-.62 .62 -.52 .1 -.36 -.14C-.62 -.3 -.7 -.62 -.62 -.86L-.66 -1.3L-.32 -1.06Q-.16 -1.1 0 -1.06L.34 -1.3L.3 -.86C.38 -.62 .3 -.3 .06 -.14C.42 .06 .6 .5 .52 .82C.8 .84 .86 .56 .74 .28C.62 .02 .74 -.3 1 -.28C1.12 -.26 1.1 -.1 1 -.08C.88 -.02 .9 .1 .98 .3C1.14 .74 .94 1.02 .5 1Z');
 c.fillStyle='#f4a340';c.fill(p);c.lineWidth=.09;c.strokeStyle=OUT;c.stroke(p);c.restore();return{}},{th:.37,ox:-.04,oy:.05});
// what space.js, shapes.js and photos.js need to add their stamps
const kit={ST,def,OUT,LW,rng,starPath,heart,fillStroke,flat:()=>FLAT,real:()=>REAL,variant:()=>VAR,last(id,cat){const s=ST[id];delete ST[id];s.cat=cat;ST[id]=s}};
window.SD_STAMPS={kit,GROUPS,CATS,FACES,STYLES,ST,drawStamp,drawStyled,drawThumb,sprite,stampExt,starPath,face,live,globes,toneFor,BLINKS,canReal,firstFace,ready,load,variants};
})();
