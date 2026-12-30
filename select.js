/* Several stamps at once, and stamps in other shapes: which ones a box or loop catches, the frame around them with its handles, and what pulling a
   handle means. Only geometry and drawing of the frame; the paper and the history are the business of index.html and movers.js.
   A matrix is [a,b,c,d] or, with a shift, [a,b,c,d,e,f]: x' = a x + c y + e, y' = b x + d y + f. Positions are in paper pixels, D of them for each screen pixel. */
(function(){
const I=[1,0,0,1,0,0],turn=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,s,-s,c]};
const mul=(p,q)=>[p[0]*q[0]+p[2]*q[1],p[1]*q[0]+p[3]*q[1],p[0]*q[2]+p[2]*q[3],p[1]*q[2]+p[3]*q[3]];
const on=(m,x,y)=>[m[0]*x+m[2]*y+(m[4]||0),m[1]*x+m[3]*y+(m[5]||0)];
// matrix m around the point x,y, which itself goes to x+tx,y+ty
const about=(m,x,y,tx,ty)=>[m[0],m[1],m[2],m[3],x+(tx||0)-m[0]*x-m[2]*y,y+(ty||0)-m[1]*x-m[3]*y];
const TAU=Math.PI*2,wrap=a=>a-TAU*Math.round(a/TAU),same=G=>G.every((v,i)=>Math.abs(v-I[i])<1e-6);
/* Stamp o after G. Every matrix is a turn times a pure stretch: the turn goes to rot, the longest stretch to the size r, and what is left (one
   direction shorter than the other) to q.m. So a stamp that was only turned or made bigger never gets an m, and its panel works as always */
function bend(o,G){const q=o.q,T=mul(G,q.m?mul(turn(o.rot),q.m):turn(o.rot)),a=Math.atan2(T[1]-T[2],T[0]+T[3]),S=mul(turn(-a),T),s=(S[1]+S[2])/2,h=(S[0]+S[3])/2,d=Math.hypot((S[0]-S[3])/2,s),big=h+d;
 const n=Object.assign({},q,{r:Math.abs(big-1)<1e-6?q.r:q.r*big}),m=[S[0]/big,s/big,s/big,S[3]/big];delete n.m;if(d/big>.002)n.m=m;
 const[x,y]=on(G,o.x,o.y);return{q:n,x:Math.round(x),y:Math.round(y),rot:Math.abs(wrap(a-o.rot))<1e-6?o.rot:wrap(a),thin:(h-d)/big}}
/* Matrix m, or as much of it as all the stamps can take. lim(q) -> [smallest, biggest size] */
function tame(l,m,lim){const ok=k=>{const A=[1+(m[0]-1)*k,m[1]*k,m[2]*k,1+(m[3]-1)*k];if(A[0]*A[3]-A[1]*A[2]<=.0004)return null;
  for(const o of l){const b=bend(o,A),[lo,hi]=lim(o.q),t=o.q.m?bend(o,I).thin:1;if(b.q.r>Math.max(hi,o.q.r)+.01||b.q.r*b.thin<Math.min(lo,o.q.r*t)-.01||b.thin<Math.min(.16,t)-.001)return null}return A};
 let A=ok(1);if(A)return A;let lo=0,hi=1;for(let i=0;i<14;i++){const k=(lo+hi)/2;if(ok(k))lo=k;else hi=k}return ok(lo)||I.slice(0,4)}
/* The frame around the stamps l: {x,y: its middle, a: how it is turned, w,h: half its size}. line(o): the line around stamp o (see outl) */
function frame(l,line,D,a){const c=Math.cos(a),s=Math.sin(a);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const o of l){const v=line(o),k=Math.cos(o.rot-v.rot),j=Math.sin(o.rot-v.rot);for(const P of v.L)for(let i=0;i<P.length;i+=2){const X=o.x+D*(P[i]*k-P[i+1]*j),Y=o.y+D*(P[i]*j+P[i+1]*k),u=X*c+Y*s,w=Y*c-X*s;if(u<x0)x0=u;if(u>x1)x1=u;if(w<y0)y0=w;if(w>y1)y1=w}}
 const u=(x0+x1)/2,v=(y0+y1)/2;return{x:u*c-v*s,y:u*s+v*c,a,w:Math.max(26*D,(x1-x0)/2),h:Math.max(26*D,(y1-y0)/2)}}
const spot=(F,i,j)=>{const[x,y]=on(turn(F.a),i*F.w,j*F.h);return[F.x+x,F.y+y]};
const held=(F,x,y)=>{const[u,v]=on(turn(-F.a),x-F.x,y-F.y);return Math.abs(u)<=F.w&&Math.abs(v)<=F.h};
/* The handles of frame F, after G, in screen pixels: corners (size), sides (stretch and lean, when there is room for them), and a knob to turn.
   Those that would lie off the paper (W x H on the screen) wait at its edge */
const SIDE={n:[0,-1],e:[1,0],s:[0,1],w:[-1,0]},CORNER={nw:[-1,-1],ne:[1,-1],se:[1,1],sw:[-1,1]};
function handles(F,G,D,W,H){const at=(i,j,k)=>{const[x,y]=on(G,...spot(F,i,j));return{k,x:x/D,y:y/D}},out=[],keep=h=>{h.x=Math.max(15,Math.min(W-15,h.x));h.y=Math.max(15,Math.min(H-15,h.y));return h};
 const C={};for(const k in CORNER)C[k]=at(...CORNER[k],k);const top=at(0,-1),bot=at(0,1),L=Math.hypot(top.x-bot.x,top.y-bot.y)||1,ux=(top.x-bot.x)/L,uy=(top.y-bot.y)/L;
 for(const up of[1,-1]){const b=up>0?top:bot,x=b.x+ux*36*up,y=b.y+uy*36*up;if(up<0||(x>14&&y>14&&x<W-14&&y<H-14)){out.push(keep({k:'turn',x,y,fx:b.x,fy:b.y}));break}}
 const len=(a,b)=>Math.hypot(C[a].x-C[b].x,C[a].y-C[b].y),wide=len('nw','ne'),tall=len('nw','sw');
 for(const k in SIDE)if((k==='n'||k==='s'?wide:tall)>=88){const[a,b]={n:['nw','ne'],e:['ne','se'],s:['se','sw'],w:['sw','nw']}[k],h=keep(at(...SIDE[k],k));h.t=Math.atan2(C[b].y-C[a].y,C[b].x-C[a].x);out.push(h)}
 for(const k in C)out.push(keep(Object.assign({},C[k])));return out}
// the handle at x,y on the screen, at most reach away
const hit=(l,x,y,reach)=>{let b=null,m=reach;for(const h of l){const d=Math.hypot(h.x-x,h.y-y)-(h.k.length===2?2:0);if(d<=m){m=d;b=h}}return b};
/* Handle k of frame F is pulled by dx,dy. -> {m, x,y: the matrix and the point that stays, says: what to show}. lean: a side slides along itself.
   magnet(angle): holds on at straight angles */
function pull(F,k,dx,dy,lean){
 if(CORNER[k]){const[i,j]=CORNER[k],[x,y]=spot(F,-i,-j),[a,b]=spot(F,i,j),vx=a-x,vy=b-y;let s=Math.max(.02,((vx+dx)*vx+(vy+dy)*vy)/(vx*vx+vy*vy));if(Math.abs(s-1)<.015)s=1;return{m:[s,0,0,s],x,y,says:'size'}}
 const[i,j]=SIDE[k],[x,y]=spot(F,-i,-j),R=turn(F.a),[ux,uy]=on(R,i,j),[vx,vy]=[-uy,ux],full=2*(i?F.w:F.h);
 if(lean){let s=Math.max(-1,Math.min(1,(dx*vx+dy*vy)/full));if(Math.abs(s)<.025)s=0;return{m:[1+s*vx*ux,s*vy*ux,s*vx*uy,1+s*vy*uy],x,y,says:'lean'}}
 let s=Math.max(.02,1+(dx*ux+dy*uy)/full);if(Math.abs(s-1)<.015)s=1;return{m:[1+(s-1)*ux*ux,(s-1)*ux*uy,(s-1)*ux*uy,1+(s-1)*uy*uy],x,y,says:'stretch'}}
function swing(F,x0,y0,x,y,magnet){const t=magnet(F.a+Math.atan2(y-F.y,x-F.x)-Math.atan2(y0-F.y,x0-F.x))-F.a;return{m:turn(t),x:F.x,y:F.y,says:'turn'}}
// two fingers: from a0,b0 to a,b. The size part is held back by fit(matrix)
function pinch(a0,b0,a,b,fit){const vx=b0.x-a0.x,vy=b0.y-a0.y,wx=b.x-a.x,wy=b.y-a.y,z=Math.hypot(wx,wy)/Math.max(1,Math.hypot(vx,vy)),k=fit([z,0,0,z])[0],m=turn(Math.atan2(wy,wx)-Math.atan2(vy,vx)).map(v=>v*k);
 const x=(a0.x+b0.x)/2,y=(a0.y+b0.y)/2;return about(m,x,y,(a.x+b.x)/2-x,(a.y+b.y)/2-y)}
// is most of stamp o inside the loop P [x,y,x,y...]? Its own line has the last word, not a box around it
function caught(o,line,D,P){const v=line(o),c=Math.cos(o.rot-v.rot),s=Math.sin(o.rot-v.rot);let n=0,k=0;
 for(const L of v.L){const st=Math.max(2,2*Math.round(L.length/120));for(let i=0;i<L.length;i+=st){const x=o.x+D*(L[i]*c-L[i+1]*s),y=o.y+D*(L[i]*s+L[i+1]*c);let h=false;for(let a=0,b=P.length-2;a<P.length;b=a,a+=2)if(P[a+1]>y!==P[b+1]>y&&x<(P[b]-P[a])*(y-P[a+1])/(P[b+1]-P[a+1])+P[a])h=!h;n++;if(h)k++}}
 return n>0&&k/n>=.55}
/* ---------- the picture of it ---------- */
const f1=v=>v.toFixed(1),two=d=>`<path d="${d}" class="od"/><path d="${d}" class="id"/>`;
// l: the handles · now: the one that is held · hot: the one under the mouse · pin: the point that stays · note: a few words next to the handle
function draw(F,G,D,l,now,hot,pin,note,W){const c=['nw','ne','se','sw'].map(k=>on(G,...spot(F,...CORNER[k])).map(v=>v/D)),box=p=>'M'+p.map(q=>q.map(f1).join(' ')).join('L')+'z';let t='';
 if(now)t+=`<path d="${box(['nw','ne','se','sw'].map(k=>spot(F,...CORNER[k]).map(v=>v/D)))}" class="was"/>`;
 t+=two(box(c));const H=now&&l.find(h=>h.k===now);
 if(pin){const x=pin.x/D,y=pin.y/D;if(H)t+=`<path d="M${f1(x)} ${f1(y)}L${f1(H.x)} ${f1(H.y)}" class="was"/>`;t+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="4.500" class="pin"/>`}
 for(const h of l){if(now&&h.k!==now)continue;const on=h.k===now||h.k===hot?' class="on"':'',at=`translate(${f1(h.x)} ${f1(h.y)})`;
  if(h.k==='turn')t+=`<path d="M${f1(h.fx)} ${f1(h.fy)}L${f1(h.x)} ${f1(h.y)}" class="od"/><path d="M${f1(h.fx)} ${f1(h.fy)}L${f1(h.x)} ${f1(h.y)}" class="id"/><g${on} transform="${at}"><circle r="13" class="kn"/><path d="M-5.500 3.500A6.500 6.500 0 1 1 5.500 3.500M5.500 3.500l3.400-3M5.500 3.500l-3.700-2.400" class="ic"/></g>`;
  else if(h.k.length===1)t+=`<g${on} transform="${at} rotate(${f1(h.t*360/TAU)})"><rect x="-15" y="-6.500" width="30" height="13" rx="6.500" class="kn"/></g>`;
  else t+=`<g${on} transform="${at}"><circle r="10" class="kn"/></g>`}
 if(note){const h=H||{x:c[0][0],y:c[0][1]},w=note.length*9+18,x=Math.max(w/2+4,Math.min(W-w/2-4,h.x)),y=h.y>64?h.y-34:h.y+38;t+=`<g transform="translate(${f1(x)} ${f1(y)})"><rect x="${-w/2}" y="-14" width="${w}" height="28" rx="14" class="nb"/><text y="5.500" class="nt">${note}</text></g>`}
 return t}
const loop=(P,D,shut)=>{let d='';for(let i=0;i<P.length;i+=2)d+=(i?'L':'M')+f1(P[i]/D)+' '+f1(P[i+1]/D);return`<path d="${d}z" class="in"/>`+two(d+(shut?'z':''))};
// which way the mouse pointer's arrows go over a handle
const cursor=(F,k)=>k==='turn'?'grab':['ns-resize','nesw-resize','ew-resize','nwse-resize'][(Math.round((F.a+({n:0,s:0,ne:1,sw:1,e:2,w:2,nw:3,se:3}[k])*TAU/8)/(TAU/8))%4+4)%4];
window.SD_SELECT={I,mul,turn,on,about,same,bend,tame,frame,held,handles,hit,pull,swing,pinch,caught,draw,loop,cursor};
})();
