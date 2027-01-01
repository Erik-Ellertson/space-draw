/* Worlds that turn and stars that live, on small canvases floating over the stamps. The paper itself never changes.
   A globe is painted once as a flat map of its whole surface, without light (skin). After that a picture of it, turned however far, is only a matter of
   looking colors up along each line of latitude and multiplying by the light that falls there, which takes a few nanoseconds per pixel.
   Stars do the same with their boiling surface: two patterns that slide past each other. Spots and eruptions come and go, more of them on cool stars.
   Only pixels that still show the stamp the way it landed take part. Faces, rings in front, what was drawn on it and stamps on top stay as they are. */
(function(){
const RL=SD_REAL,{painter,stance,W,TC,fbm,vn,sm,rgb,bucket,light:[LX,LY,LZ]}=RL.inside,P=Math.PI,TAU=2*P;
/* ---------- skins ---------- */
const SK=new Map();let skN=0;
const keep=(k,v)=>{SK.set(k,v);skN+=v.n;for(const[q,e]of SK){if(skN<=2e7||q===k)break;skN-=e.n;SK.delete(q)}return v};
const wide=r=>r*6.3<=300?256:r*6.3<=760?512:1024;
// a generator: paints some lines at a time, so nobody has to wait for it
function*globeSkin(id,sub,r){const w=W[id],B=bucket(r),tw=wide(r),th=tw/2,k=['g',id,sub,tw,B<=72].join();let s=SK.get(k);if(s){SK.delete(k);SK.set(k,s);return s}
 const{paint,neb}=painter(w,sub,B);if(neb)return null;const{cr,sr,cl,sl,co,so}=stance(w,sub),V=new Float64Array(8),D=new Uint8Array(tw*th*4),rock=w.t==='rock'||w.rough,R=rock?new Float32Array(tw*th*4):null;
 for(let j=0;j<th;j++){const la=P/2-(j+.5)/th*P,qy=Math.sin(la),c=Math.cos(la);
  for(let i=0;i<tw;i++){const lo=(i+.5)/tw*TAU-P,qx=c*Math.sin(lo),qz=c*Math.cos(lo),x1=qx*co-qz*so,z2=qx*so+qz*co,y1=qy*cl-z2*sl,nz=qy*sl+z2*cl,o=(j*tw+i)*4;
   paint(qx,qy,qz,nz>0?x1*cr+y1*sr:9,nz>0?y1*cr-x1*sr:9,V);for(let q=0;q<3;q++)D[o+q]=V[q]<0?0:V[q]>255?255:V[q];D[o+3]=Math.min(1,V[3])*255;if(R)for(let q=0;q<4;q++)R[o+q]=V[4+q]}
  if(j%4===3)yield}
 return keep(k,{D,R,tw,th,n:D.length*(R?5:1)})}
function*starSkin(T,seed,o,vi,r){const B=bucket(r),tw=wide(r),th=tw/2,k=['s',T,seed,o.cells||0,vi,tw].join();let s=SK.get(k);if(s){SK.delete(k);SK.set(k,s);return s}
 const cool=T==='M'||T==='K',S=(seed%97)*1.37+5+vi*11.3,oct=B<60?3:5,fr=o.cells?2.3+o.cells*.12:cool?7:10,amt=o.cells?1.05:cool?.75:T==='G'?.5:.22,D=new Uint8Array(tw*th*2);
 for(let j=0;j<th;j++){const la=(j+.5)/th*P-P/2,Y=Math.sin(la),c=Math.cos(la);
  for(let i=0;i<tw;i++){const lo=(i+.5)/tw*TAU-P,X=c*Math.sin(lo),z=c*Math.cos(lo),n=fbm(X*fr+S,Y*fr,z*fr,oct),fine=vn(X*fr*5+S,Y*fr*5,z*fr*5),big=fbm(X*1.6+S+30,Y*1.6,z*1.6,3);let I=.68+(n-.5)*amt*1.5+(fine-.5)*amt*.25+(big-.5)*amt*.5;
   if(!o.cells&&T!=='A'&&T!=='B'&&T!=='O')I*=1-sm(.69,.76,fbm(X*3.2+S+60,Y*4.4,z*3.2,3))*.72;
   const q=(j*tw+i)*2;D[q]=Math.max(0,Math.min(255,I*170));D[q+1]=255*fbm(X*fr*.8+S+90,Y*fr*.8,z*fr*.8+4,3)}
  if(j%4===3)yield}
 return keep(k,{D,tw,th,amt,n:D.length})}
/* ---------- one stamp ----------
 a: {w,h: the stamp's piece of paper, now, was: the paper there and as it was when the stamp had landed, all, bare: the stamp alone, with and without its face and
 what lies over it, balls: nothing but its globes, calm: the paper with the stamp without its eruptions (all of them pixels as numbers), list: its globes (RL.tap), x,y: corner on the paper,
 scale: canvas pixels for each paper pixel, tint, tone} -> {cv, slow: an eruption on the paper has to fade away first, frame(seconds)}: picture 0 is the stamp as it is on the paper */
const near=(a,b)=>Math.abs((a&255)-(b&255))+Math.abs((a>>8&255)-(b>>8&255))+Math.abs((a>>16&255)-(b>>16&255));
// the same for a stamp's own pixels: nearly see-through ones are rounded so roughly that only what is seen of them counts
const alike=(a,b)=>{const p=a>>>24,q=b>>>24;return Math.abs(p-q)<6&&near(a,b)*p<1400};
function*make(a){const s=a.scale,CW=Math.max(1,Math.round(a.w*s)),CH=Math.max(1,Math.round(a.h*s)),cv=document.createElement('canvas');cv.width=CW;cv.height=CH;const c=cv.getContext('2d'),im=c.createImageData(CW,CH),D=im.data,D32=new Uint32Array(D.buffer),own=new Uint8Array(CW*CH),src=new Int32Array(CW*CH);
 for(let y=0,i=0;y<CH;y++){const Y=Math.min(a.h-1,(y+.5)/s|0)*a.w;for(let x=0;x<CW;x++,i++)src[i]=Y+Math.min(a.w-1,(x+.5)/s|0)}
 yield;
 // free: still the way the stamp landed. soft: changed, but not beyond recognition
 const free=new Uint8Array(CW*CH),soft=new Uint8Array(CW*CH);for(let i=0;i<free.length;i++){const k=src[i],d=near(a.now[k],a.was[k]);if(d<=6)free[i]=1;else if(d<=240)soft[i]=1}
 yield;
 // which globe owns which pixel: later ones lie on top
 const L=[];for(let n=0;n<a.list.length;n++){const b=a.list[n],m=b.m,det=m.a*m.d-m.b*m.c,g=b.g||{rx:b.o.rx||1,ry:b.o.ry||1,k:b.o.k,rot:0},cx=(m.a*b.x+m.c*b.y+m.e-a.x)*s,cy=(m.b*b.x+m.d*b.y+m.f-a.y)*s,rr=b.r*Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d))*s,R=rr*Math.max(g.rx,g.ry)*(g.k?1.25:1),e=Object.assign({},b,{g,cx,cy,rr,px:[],XY:[]});let veil=0,seen=0,all=0;if(Math.abs(det)<1e-6||rr<9){L.push(null);continue}
  const C=Math.cos(g.rot||0),N=Math.sin(g.rot||0),in1=1-1.1/Math.max(4,rr*Math.min(g.rx,g.ry));
  for(let y=Math.max(0,cy-R|0);y<Math.min(CH,cy+R+1);y++){if(!(y&31))yield;for(let x=Math.max(0,cx-R|0);x<Math.min(CW,cx+R+1);x++){const dx=(x+.5-cx)/s,dy=(y+.5-cy)/s,u=(m.d*dx-m.c*dy)/det/b.r,v=(m.a*dy-m.b*dx)/det/b.r;let X=(u*C+v*N)/g.rx,Y=(v*C-u*N)/g.ry;if(g.k){const k=g.k(Math.atan2(Y,X));X/=k;Y/=k}
   const d=X*X+Y*Y;if(d>1)continue;const i=y*CW+x,k=src[i],now=e.T&&free[i]?a.calm[k]:a.now[k];own[i]=0;all++;if(soft[i]&&x&&y)for(const j of[i-1,i-CW])if(soft[j]){const q=src[j],g0=(a.was[k]>>8&255)-(a.was[q]>>8&255),g1=(a.now[k]>>8&255)-(a.now[q]>>8&255);if(g0>5||g0<-5){seen++;if(g1/g0>.25&&g1/g0<1.4)veil++}}if(d>in1*in1||!free[i]||a.all[k]>>>24<250||!alike(a.all[k],a.bare[k])||near(now,a.balls[k])>300)continue;own[i]=n+1;e.px.push(i);e.XY.push(X,Y)}}
  // a glow or a cloud across it: the surface still shows through (light and dark go the same way from pixel to pixel). Turning only up to there it would look torn,
  // so this one keeps still. Paint and solid stamps hide what is under them: it turns around those
  if(veil>Math.max(12,all*.001)&&veil>seen*.6){for(const i of e.px)if(own[i]===n+1)own[i]=0;L.push(null)}else L.push(e);yield}
 const G=[];
 for(let n=0;n<L.length;n++){const e=L[n];if(!e)continue;const N=e.px.length;if(N<150)continue;const sk=e.T?yield*starSkin(e.T,e.seed,e.o,e.vi,e.rr):yield*globeSkin(e.id,e.sub,e.rr);if(!sk)continue;
  const I=new Int32Array(N),U=new Float32Array(N),V=new Int32Array(N),F=new Float32Array(N),Q=new Float32Array(N),w=W[e.id],st=e.T?null:stance(w,e.sub);let k=0;
  for(let j=0;j<N;j++){if(!(j&16383))yield;const i=e.px[j];if(own[i]!==n+1)continue;const X=e.XY[j*2],Y=e.XY[j*2+1],z=Math.sqrt(Math.max(0,1-X*X-Y*Y));let lo,la;
   if(e.T){lo=Math.atan2(X,z);la=Math.asin(Y);V[k]=Math.min(sk.th-1,(la/P+.5)*sk.th|0)*sk.tw;F[k]=.34+.66*Math.sqrt(z)}
   else{const ny=-Y,x1=X*st.cr-ny*st.sr,y1=X*st.sr+ny*st.cr,qy=y1*st.cl+z*st.sl,z2=-y1*st.sl+z*st.cl,qx=x1*st.co+z2*st.so,qz=-x1*st.so+z2*st.co;lo=Math.atan2(qx,qz);la=Math.asin(Math.max(-1,Math.min(1,qy)));V[k]=Math.min(sk.th-1,(.5-la/P)*sk.th|0)*sk.tw;F[k]=X*LX+ny*LY+z*LZ;Q[k]=(1-z)*(1-z)*(1-z)}
   U[k]=(lo/TAU+.5)*sk.tw-.5+sk.tw;I[k]=i;k++}
  G.push(Object.assign(e,{sk,n:k,I,U,V,F,Q,w,st}));e.px=e.XY=null;yield}
 if(!G.length)return null;
 yield;const lit=new Uint8Array(CW*CH);for(const e of G)for(let j=0;j<e.n;j++)lit[e.I[j]]=1;
 // eruptions that belong to the picture on the paper make room for the living ones. mask: where those may show
 const stars=G.filter(e=>e.T);let mask=null;
 if(stars.length){mask=document.createElement('canvas');mask.width=CW;mask.height=CH;const mc=mask.getContext('2d'),mi=mc.createImageData(CW,CH),M=new Uint32Array(mi.data.buffer),put=i=>{D32[i]=a.calm[src[i]]|0xff000000;M[i]=0xffffffff};
  for(let i=0;i<free.length;i++){const k=src[i];if(lit[i]||free[i]&&!own[i]&&alike(a.all[k],a.bare[k]))M[i]=0xffffffff;
   // two pixels more all around: where the screen does not show the canvases pixel for pixel, the edge of what is hidden would shine through
   if(!lit[i]&&free[i]&&near(a.calm[k],a.was[k])>3){const x=i%CW,y=i/CW|0;for(let Y=Math.max(0,y-2);Y<=Math.min(CH-1,y+2);Y++)for(let X=Math.max(0,x-2);X<=Math.min(CW-1,x+2);X++){const j=Y*CW+X;if(!D32[j]&&!lit[j]&&free[j])put(j)}}}
  mc.putImageData(mi,0,0);yield}
 for(const e of G)for(let j=0;j<e.n;j++)D32[e.I[j]]=0xff000000;
 // glow, shade and thin rings that lie over a globe: the difference stays where it is while the globe turns under it
 let A=null;{const add=[];for(let i=0;i<lit.length;i++){if(!lit[i])continue;const k=src[i],p=L[own[i]-1].T?a.calm[k]:a.now[k],q=a.balls[k];if(near(p,q)>2)add.push(i*4,(p&255)-(q&255),(p>>8&255)-(q>>8&255),(p>>16&255)-(q>>16&255))}if(add.length)A=Int32Array.from(add)}
 const ev=new Map(),hue=h=>{const d=new Uint8ClampedArray([...rgb(h),255]);if(a.tint)SD_TINT.apply(d,a.tint,a.tone);return'#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('')};
 for(const e of stars)e.C=TC[e.T].map(hue);
 return{cv,slow:stars.length>0,frame(t){for(const e of G)(e.T?boil:spin)(D,e,t);if(a.tint)SD_TINT.apply(D,a.tint,a.tone,i=>lit[i]===1);
  if(A)for(let j=0;j<A.length;j+=4){const o=A[j];D[o]+=A[j+1];D[o+1]+=A[j+2];D[o+2]+=A[j+3]}
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.putImageData(im,0,0);
  if(stars.length){for(let n=0;n<stars.length;n++)weather(c,stars[n],t,ev,n,s,a);c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);c.globalCompositeOperation='source-over'}}}}
// the first picture is the one on the paper; from there everything gathers speed for two seconds
const ease=t=>t<2?t*t/4:t-1,come=t=>Math.min(1,t/3);
/* ---------- a turned globe, lit the way surface() in real.js does it ---------- */
const CT=new Uint8ClampedArray(2048);for(let i=0;i<2048;i++){const r=i/4;CT[i]=r>170?170+85*(1-Math.exp((170-r)/85)):r}
const day=new Float32Array(1024);for(let i=0;i<1024;i++){const l=i/320-1.2;day[i]=.13+(l<=-.08?0:sm(-.08,1,l)*.35+Math.max(0,l)*.78)*1.02}
const PACE={jupiter:38,saturn:42,neptune:55,uranus:-60,venus:-120,triton:-80,phobos:45},pace=id=>PACE[id]||(W[id].t==='gas'||W[id].gas?50:75); // seconds for one turn; minus: the other way round, like the real ones
const tick=v=>v<0?0:v>2047?2047:v|0;
function spin(D,e,t){const{I,U,V,F,Q,w,sk,st}=e,T=sk.D,R=sk.R,tw=sk.tw,m=tw-1,f0=((-ease(t)/pace(e.id)%1+1)%1)*tw,an=f0/tw*TAU,ca=Math.cos(an),sa=Math.sin(an),lx=st.lbx*ca+st.lbz*sa,lz=st.lbz*ca-st.lbx*sa,ly=st.ly,atm=w.atm&&rgb(w.atm),hot=w.hot&&rgb(w.hot);
 for(let k=0;k<e.n;k++){const u=U[k]+f0,i=u|0,x=u-i,a=(V[k]+(i&m))*4,b=(V[k]+(i+1&m))*4,o=I[k]*4;let l=F[k];
  if(R){const z=(R[a]+(R[b]-R[a])*x)*lx+(R[a+1]+(R[b+1]-R[a+1])*x)*ly+(R[a+2]+(R[b+2]-R[a+2])*x)*lz+R[a+3]+(R[b+3]-R[a+3])*x;l+=z*(l>0?1:.2)}
  const sh=day[l<-1.19?0:l>1.99?1023:(l+1.2)*320|0],em=T[a+3]/255,f=sh>em?sh:em;let r=(T[a]+(T[b]-T[a])*x)*f,g=(T[a+1]+(T[b+1]-T[a+1])*x)*f,c=(T[a+2]+(T[b+2]-T[a+2])*x)*f;
  if(hot&&sh<.6){const z=(.6-sh)*.8;r+=hot[0]*z*.55;g+=hot[1]*z*.45;c+=hot[2]*z*.4}
  if(atm){const q=Q[k]*(.2+(sh-.13)/1.02)*.85;r+=(atm[0]-r)*q;g+=(atm[1]-g)*q;c+=(atm[2]-c)*q}
  D[o]=CT[tick(r*4)];D[o+1]=CT[tick(g*4)];D[o+2]=CT[tick(c*4)]}}
/* ---------- a star: slowly turning, boiling, its brightness swelling a little ---------- */
const RATE={M:1,K:.6,G:.5,F:.2,A:0,B:0,O:0},turnOf=e=>e.o.cells?160:110;
const beat=(e,t)=>1+come(t)*(e.T==='M'?.07:e.T==='K'?.04:.028)*(Math.sin(t*.9+e.seed)*.6+Math.sin(t*.37+e.seed*2)*.4);
function boil(D,e,t){const{I,U,V,F,sk}=e,T=sk.D,tw=sk.tw,m=tw-1,f0=((-ease(t)/turnOf(e)%1+1)%1)*tw,f1=ease(t)/70%1*tw,C=TC[e.T].map(rgb),b=beat(e,t),am=sk.amt*.9*come(t)/255,K=e.K||(e.K=new Uint8ClampedArray(1024*3));
 for(let i=0;i<1024;i++){const v=i/640*b,q=v<.5?v*2:Math.min(1,(v-.5)*2),A=v<.5?C[0]:C[1],Z=v<.5?C[1]:C[2];for(let j=0;j<3;j++)K[i*3+j]=A[j]+(Z[j]-A[j])*q}
 for(let k=0;k<e.n;k++){const u=U[k]+f0,i=u|0,x=u-i,v=V[k],a=(v+(i&m))*2,c=(v+(i+1&m))*2,u2=U[k]+f1,i2=u2|0,x2=u2-i2,p=(v+(i2&m))*2+1,q=(v+(i2+1&m))*2+1;
  let y=((T[a]+(T[c]-T[a])*x)/170+((T[p]+(T[q]-T[p])*x2)-127)*am)*F[k]*640;const z=(y<0?0:y>1023?1023:y|0)*3,o=I[k]*4;D[o]=K[z];D[o+1]=K[z+1];D[o+2]=K[z+2]}}
// spots and eruptions: what there is, and when the next one comes
const rnd=(a,b)=>a+Math.random()*(b-a);
function weather(c,e,t,ev,n,s,a){let w=ev.get(n);const rate=RATE[e.T];if(!w)ev.set(n,w={spots:[],fl:[],ns:t+rnd(0,2),nf:t+rnd(1,4)});const m=e.m;c.setTransform(m.a*s,m.b*s,m.c*s,m.d*s,(m.e-a.x)*s,(m.f-a.y)*s);
 const{x,y,r}=e,C=e.C.map(rgb).map(q=>q.join(',')),dark=rgb(e.C[0]).map(v=>v*.35|0).join(',');
 if(rate&&!e.o.cells&&t>w.ns){w.ns=t+rnd(4,11)/rate;if(w.spots.length<5)w.spots.push({lo:rnd(-1,.6)-ease(t)/turnOf(e)*TAU,la:rnd(.1,.62)*(Math.random()<.5?-1:1),z:rnd(.045,.075+.06*rate),t,end:t+rnd(12,30),bits:Array.from({length:3},()=>[rnd(-1.9,1.9),rnd(-.8,.8),rnd(.25,.55)])})}
 w.spots=w.spots.filter(q=>q.end>t);c.globalCompositeOperation='source-atop';
 for(const q of w.spots){const al=Math.max(0,Math.min(1,(t-q.t)/4,(q.end-t)/4)),spot=(lo,la,z)=>{const X=Math.cos(la)*Math.sin(lo),Y=Math.sin(la),Z=Math.cos(la)*Math.cos(lo);if(Z<.12)return;c.beginPath();c.ellipse(x+X*r*(e.g.rx||1),y+Y*r*(e.g.ry||1),z*r*Z,z*r,Math.atan2(Y,X),0,7);c.fill()},lo=q.lo+ease(t)/turnOf(e)*TAU;
  c.fillStyle=`rgba(${C[0]},.62)`;c.globalAlpha=al;spot(lo,q.la,q.z*1.55);for(const[u,v,k]of q.bits)spot(lo+u*q.z*1.6,q.la+v*q.z*1.6,q.z*k*1.25);c.fillStyle=`rgba(${dark},.85)`;spot(lo,q.la,q.z*.85);for(const[u,v,k]of q.bits)spot(lo+u*q.z*1.6,q.la+v*q.z*1.6,q.z*k*.6)}
 // the glow swells with the brightness
 c.globalCompositeOperation='lighter';c.globalAlpha=1;const gl=Math.max(0,(beat(e,t)-1)*3.2)+.02*come(t),R=r*1.45,gr=c.createRadialGradient(x,y,r*.92,x,y,R);gr.addColorStop(0,`rgba(${C[1]},${gl.toFixed(3)})`);gr.addColorStop(1,`rgba(${C[1]},0)`);c.fillStyle=gr;c.beginPath();c.arc(x,y,R,0,7);c.arc(x,y,r*.9,0,7,true);c.fill();
 if(rate&&t>w.nf){w.nf=t+rnd(3,9)/rate;if(w.fl.length<3)w.fl.push({at:rnd(0,TAU),big:Math.random()<.35+.15*rate,h:rnd(.13,.3)+.08*rate,w:rnd(.13,.3),t,len:rnd(5,9),seed:1+(Math.random()*900|0)})}
 w.fl=w.fl.filter(q=>q.t+q.len>t);
 for(const q of w.fl){const k=Math.max(0,(t-q.t)/q.len),up=1-Math.pow(1-Math.min(1,k/.45),3);c.globalAlpha=Math.min(1,k/.08)*Math.min(1,(1-k)/.4);if(q.big)RL.burst(c,x,y,r,q.at,(q.h+.16)*(.25+.75*up)*(1+.25*k),e.C,q.seed);else RL.flare(c,x,y,r,q.at,q.w,q.h*(.15+.85*up),e.C,q.seed)}}
window.SD_ALIVE={make};
})();
