/* Space Doodles spray animation: a spray can next to the finger, worlds that shoot out of it and slam onto the paper, a burst of dust and a little shake.
   Everything here is a small picture floating over the paper and moved by the graphics chip (Web Animations), so the paper itself is only painted once
   per world, when it lands.
   const F=SD_FLY(stage,paper,DPR): F.show/aim/hide = the can, F.launch(f,landed) = one family {cv,X,Y,E,R,tail}: picture cv, half-size E, middle X,Y, R = its
   biggest world (all in paper pixels). F.landAll() puts everything on the paper right now, for undo and saving, while the flight is still finished for the eye:
   until then a copy of the paper without it (its mask) covers the spot. F.clear() drops those leftovers. */
window.SD_FLY=(stage,paper,DPR)=>{
const UP=300,SQUASH=150,CAN=78,ctx=paper.getContext('2d'),box=document.createElement('div');box.id='fly';box.setAttribute('aria-hidden','true');
box.innerHTML='<div></div><div></div><div class="can"><svg viewBox="0 0 56 84"><g stroke="#1b1f3b" stroke-width="2.500" stroke-linejoin="round"><path d="M23 6h10v9H23z" fill="#ff6f91"/><path d="M15 25c0-7 5-10 13-10s13 3 13 10z" fill="#dfe6f5"/><path d="M10 25h36v52a5 5 0 01-5 5H15a5 5 0 01-5-5z" fill="#4aa8ff"/></g><path d="M15.500 30v45" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".55"/><circle cx="29" cy="53" r="8.500" fill="#ffd23f" stroke="#1b1f3b" stroke-width="2"/><ellipse cx="29" cy="53" rx="14" ry="4" transform="rotate(-20 29 53)" fill="none" stroke="#fff" stroke-width="2.500"/><circle cx="28" cy="10.500" r="1.600" fill="#1b1f3b"/></svg></div><div></div>';
stage.insertBefore(box,document.getElementById('over'));
const[under,dust,can,air]=box.children;
let list=[],nx=0,ny=0,tilt=0,want=0,kick=0,side=1,sx=1,canA=null,shk=null,shT=-1e9;
const px=v=>v.toFixed(1)+'px',at=(e,x,y)=>{e.style.left=x/DPR+'px';e.style.top=y/DPR+'px'};
const mk=n=>{const c=document.createElement('canvas');c.width=c.height=n;c.style.width=c.style.height=n/DPR+'px';return c};

/* ---------- the can: stands beside the finger (where the first world lands) and leans over to it, turns to where it shoots, and jumps back a little at each shot ---------- */
function aim(x,y,dt,r){
 const W=stage.clientWidth,off=62+(r||0)*.6,X=x/DPR;if(X>W-off-30)side=-1;else if(X<off+30||X<W-off-110)side=1; // on the right, unless there is no room
 const k=1-Math.exp(-dt/.06);sx+=(side-sx)*(dt?k:1);tilt+=(want-.45*side-tilt)*(dt?k:1);kick*=Math.exp(-dt/.05);
 const bx=X+off*sx+kick*sx,by=Math.max(CAN+4,y/DPR+34)+kick*.6; // at the top edge it slides down, so the nozzle stays in sight
 can.style.transform=`translate(${px(bx-28)},${px(by-82)}) rotate(${tilt.toFixed(3)}rad)`;nx=(bx+Math.sin(tilt)*CAN)*DPR;ny=(by-Math.cos(tilt)*CAN)*DPR}
function show(x,y,r){if(canA){canA.cancel();canA=null}want=kick=0;aim(x,y,0,r);can.style.visibility='visible'}
function hide(){canA=can.animate([{opacity:1},{opacity:0}],{duration:160,delay:140,fill:'forwards'});canA.onfinish=()=>{can.style.visibility='hidden';canA.cancel();canA=null}}

/* ---------- dust: a ring, streaks and crumbs, drawn once and used over and over ---------- */
let pool=[],pi=0,mist=[],mi=0,poolK=null;
function dusty(dark){if(poolK===dark)return;poolK=dark;dust.textContent='';pool=[];mist=[];
 const n=Math.round(160*Math.min(DPR,1.5)),col=dark?'#fff0c8':'#77749a';
 for(let k=0;k<10;k++){const c=mk(n),g=c.getContext('2d');c.style.width=c.style.height='160px';g.scale(n/160,n/160);g.translate(80,80);g.strokeStyle=g.fillStyle=col;g.lineCap='round';
  g.globalAlpha=.75;g.lineWidth=5;g.beginPath();g.arc(0,0,48,0,7);g.stroke();
  for(let i=0;i<13;i++){const a=(i+Math.random()*.7)/13*6.283,r=54+Math.random()*6,q=r+5+Math.random()*13,C=Math.cos(a),S=Math.sin(a);g.globalAlpha=.9;
   if(i%3)g.lineWidth=2+Math.random()*2.5,g.beginPath(),g.moveTo(C*r,S*r),g.lineTo(C*q,S*q),g.stroke();else{g.beginPath();g.arc(C*q,S*q,2+Math.random()*2.5,0,7);g.fill()}}
  c.style.opacity=0;dust.appendChild(c);pool.push(c)}
 for(let k=0;k<3;k++){const m=document.createElement('div');m.className='mist';m.style.background=`radial-gradient(${dark?'rgba(235,243,255,.85),rgba(235,243,255,0)':'rgba(120,130,170,.6),rgba(120,130,170,0)'} 68%)`;dust.appendChild(m);mist.push(m)}}
function hit(X,Y,R,delay){
 const c=pool[pi=(pi+1)%pool.length],k=Math.max(.16,R/DPR*1.9/48),T=`translate(${px(X/DPR-80)},${px(Y/DPR-80)}) rotate(${(Math.random()*6).toFixed(2)}rad) scale(`;
 c.animate([{transform:T+k*.4+')',opacity:0},{transform:T+k*.5+')',opacity:1,offset:.04},{transform:T+k*.92+')',opacity:.95,offset:.55},{transform:T+k+')',opacity:0}],{duration:360,delay,easing:'cubic-bezier(.15,.7,.3,1)'});
 // the paper shakes, more for big worlds; while one lands after another only softly, or it would get tiring
 const now=performance.now();if(now-shT<200)return;const a=Math.min(6,Math.max(1.5,R/DPR*.12))*(now-shT<800?.45:1),m=(x,y)=>({transform:`translate(${px(x*a)},${px(y*a)})`});shT=now;
 shk=stage.animate([m(0,0),m(.5,1),m(-.8,-.7),m(.6,-.3),m(-.25,.3),m(0,0)],{duration:210,delay})}

/* ---------- flights ---------- */
function launch(f,landed){
 const{cv,X,Y,E,R}=f,dx=(nx-X)/DPR,dy=(ny-Y)/DPR,d=Math.hypot(dx,dy),spin=f.tail?0:(Math.random()<.5?-1:1)*(1.2+Math.random()*1.6);
 f.landed=landed;f.on=false;f.mask=null;cv.style.width=cv.style.height=cv.width/DPR+'px';at(cv,X-E,Y-E);air.appendChild(cv);list.push(f);
 want=Math.max(-.3,Math.min(.3,-dx/200));kick=7;
 const T=(x,y,r,sx,sy)=>({transform:`translate(${px(x)},${px(y)}) rotate(${r.toFixed(2)}rad) scale(${sx},${sy===undefined?sx:sy})`}),all=UP+SQUASH,o=q=>q/all;
 // out of the nozzle, up and towards you, down hard, flat for a moment
 f.a=cv.animate([{...T(dx,dy,spin,.08),easing:'cubic-bezier(.2,.6,.5,1)'},{...T(dx*.36,dy*.36-18-d*.12,spin*.4,1.35),offset:o(UP*.58),easing:'cubic-bezier(.6,0,1,.7)'},
  {...T(0,0,0,1),offset:o(UP-12)},{...T(0,0,0,1.16,.84),offset:o(UP+30)},{...T(0,0,0,.95,1.06),offset:o(UP+95)},T(0,0,0,1)],{duration:all,fill:'both'});
 f.a.onfinish=()=>finish(f);
 const m=mist[mi=(mi+1)%3],u=Math.max(1,d),mt=(q,s)=>`translate(${px(nx/DPR-20-dx/u*q)},${px(ny/DPR-20-dy/u*q)}) scale(${s})`;
 m.animate([{transform:mt(4,.3),opacity:1},{transform:mt(30,1.5),opacity:0}],{duration:240,easing:'ease-out'});
 hit(X,Y,R,UP)}
const paint=f=>{if(f.on)return;f.on=true;ctx.drawImage(f.cv,f.X-f.E,f.Y-f.E);f.landed()};
function drop(f){f.cv.remove();if(f.mask)f.mask.remove();list.splice(list.indexOf(f),1)}
function finish(f){if(!list.includes(f))return;paint(f);for(const g of list)if(g!==f&&g.mask)g.mask.getContext('2d').drawImage(f.cv,f.X-f.E-g.X+g.E,f.Y-f.E-g.Y+g.E);drop(f)}
function landAll(){const l=list.filter(f=>!f.on);
 for(const f of l){const n=f.cv.width,c=mk(n),g=c.getContext('2d'),x=f.X-f.E,y=f.Y-f.E;g.drawImage(paper,-x,-y);
  for(const q of list)if(q.on&&q.mask)g.drawImage(q.mask,q.X-q.E-x,q.Y-q.E-y); // still flying from the stroke before: not to be seen here either
  f.mask=c;at(c,x,y);under.appendChild(c)}
 l.forEach(paint)}
function clear(){if(shk){shk.cancel();shk=null}for(const f of list.slice())if(f.on)drop(f)}
return{show,aim,hide,launch,hit,landAll,clear,dusty,flying:()=>list.length,canvas:mk}};
