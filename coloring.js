/* Space Doodles coloring pages: turns a finished drawing into clean black lines on white paper, ready to print or fill in.
   Runs in a Web Worker (this same file) where it can, so the app stays quick; otherwise on the page.
   SD_COLORING.make(pixels, w, h, {bg, n, stars, s}) -> Promise of ImageData. SD_COLORING.trace and .draw: the Coloring page style of the stamps
     bg, n: the paper as a repeating n x n tile of pixels · stars: [[x, y, size], ..] on that tile · s: paper pixels per screen pixel */
(function(){
const ON=typeof document==='undefined'; // true inside the worker
// blur: two quick box passes each way
function blur(a,w,h,r){
 if(r<1)return a;const b=new Float32Array(a.length),n=2*r+1;
 for(let k=0;k<2;k++){
  for(let y=0;y<h;y++){const o=y*w;let t=a[o]*r;for(let x=0;x<r;x++)t+=a[o+Math.min(w-1,x)];for(let x=0;x<w;x++){t+=a[o+Math.min(w-1,x+r)];b[o+x]=t/n;t-=a[o+Math.max(0,x-r)]}}
  const T=new Float32Array(w);for(let x=0;x<w;x++)T[x]=b[x]*r;
  for(let y=0;y<r;y++){const o=Math.min(h-1,y)*w;for(let x=0;x<w;x++)T[x]+=b[o+x]}
  for(let y=0;y<h;y++){const i=Math.min(h-1,y+r)*w,j=Math.max(0,y-r)*w,o=y*w;for(let x=0;x<w;x++){T[x]+=b[i+x];a[o+x]=T[x]/n;T[x]-=b[j+x]}}}
 return a}
// how far every pixel is from the nearest one where m is 0 (close enough to a real distance)
function dist(m,w,h){
 const d=new Float32Array(w*h),D=1.4142;for(let i=0;i<d.length;i++)d[i]=m[i]?1e6:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=d[i];if(!v)continue;if(x)v=Math.min(v,d[i-1]+1);if(y){v=Math.min(v,d[i-w]+1);if(x)v=Math.min(v,d[i-w-1]+D);if(x<w-1)v=Math.min(v,d[i-w+1]+D)}d[i]=v}
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=d[i];if(!v)continue;if(x<w-1)v=Math.min(v,d[i+1]+1);if(y<h-1){v=Math.min(v,d[i+w]+1);if(x)v=Math.min(v,d[i+w-1]+D);if(x<w-1)v=Math.min(v,d[i+w+1]+D)}d[i]=v}
 return d}
const grow=(m,w,h,r)=>{const z=new Uint8Array(m.length);for(let i=0;i<z.length;i++)z[i]=m[i]?0:1;const d=dist(z,w,h),o=new Uint8Array(m.length);for(let i=0;i<o.length;i++)o[i]=d[i]<=r?1:0;return o};
// take away connected bits of m that are smaller than min pixels
function sweep(m,w,h,min,val){
 const seen=new Uint8Array(m.length),st=[];
 for(let i=0;i<m.length;i++){if(m[i]!==val||seen[i])continue;const L=[i];seen[i]=1;st.push(i);
  while(st.length){const p=st.pop(),x=p%w,y=p/w|0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const X=x+a,Y=y+b;if(X<0||Y<0||X>=w||Y>=h)continue;const q=Y*w+X;if(m[q]===val&&!seen[q]){seen[q]=1;st.push(q);if(L.length<min)L.push(q)}}}
  if(L.length<min)for(const q of L)m[q]=1-val}
 return m}
function work(px,w,h,o){
 const N=w*h,s=o.s||1,bg=o.bg,n=o.n,ink=new Uint8Array(N),fg=new Uint8Array(N),C=[0,1,2].map(()=>new Float32Array(N));
 // 1. what is drawing and what is bare paper; paper counts as white from here on
 if(o.fg)fg.set(o.fg);else for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const t=((y%n)*n+x%n)*4,k=i*4;fg[i]=Math.abs(px[k]-bg[t])+Math.abs(px[k+1]-bg[t+1])+Math.abs(px[k+2]-bg[t+2])>54?1:0}
 let f=grow(fg,w,h,1.6*s);{const z=new Uint8Array(N);for(let i=0;i<N;i++)z[i]=f[i]?0:1;const g=grow(z,w,h,1.6*s);for(let i=0;i<N;i++)f[i]=g[i]?0:1} // close pinholes (crayon)
 sweep(f,w,h,40*s*s,0);sweep(f,w,h,14*s*s,1);
 // 2. dark lines are lines; small dark spots (pupils, nostrils) stay solid; big dark areas become an outline around white
 const dark=new Uint8Array(N);for(let i=0;i<N;i++){const k=i*4;dark[i]=f[i]&&px[k]*.3+px[k+1]*.59+px[k+2]*.11<72?1:0}
 const dd=dist(dark,w,h),T=(o.T||5.2)*s,core=new Uint8Array(N);for(let i=0;i<N;i++)core[i]=dd[i]>T?1:0;
 const thick=grow(core,w,h,T+1.5);for(let i=0;i<N;i++)thick[i]=thick[i]&&dark[i]?1:0;
 for(let i=0;i<N;i++)core[i]=dd[i]>2.4*s?1:0;const lump=grow(core,w,h,2.4*s+1);for(let i=0;i<N;i++)lump[i]=lump[i]&&dark[i]?1:0;
 const solid=spots(lump,dd,w,h,2.8*s,7.5*s,17*s,px,dark); for(let i=0;i<N;i++)if(solid[i])thick[i]=0;
 const cut=o.fg?borders(px,f,dark,w,h,s):null,nearCut=cut&&grow(cut,w,h,3.4*s);
 for(let i=0;i<N;i++)if(dark[i]&&!thick[i])ink[i]=1;
 const nearInk=grow(ink,w,h,2.4*s);
 // 3. edges inside the drawing: where the smoothed colours change fast, thinned to the crest of the change
 for(let i=0;i<N;i++){const k=i*4;for(let c=0;c<3;c++)C[c][i]=f[i]?px[k+c]:255}
 for(const c of C)blur(c,w,h,Math.max(1,Math.round(1.25*s)));
 const G=new Float32Array(N),A=new Uint8Array(N);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;let g=0,gx=0,gy=0;for(const c of C){const a=c[i+1]-c[i-1],b=c[i+w]-c[i-w],m=a*a+b*b;if(m>g){g=m;gx=a;gy=b}}
  G[i]=Math.sqrt(g)*s;const t=Math.abs(gy)/(Math.abs(gx)+1e-6);A[i]=t<.414?0:t>2.414?2:gx*gy>0?1:3}
 const hi=o.hi||16,lo=o.lo||7,E=new Uint8Array(N),st=[],inner=dist(f,w,h),OFF=[1,w+1,w,w-1],nearSpot=grow(solid,w,h,2.4*s);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,g=G[i];if(g<lo||!f[i]||inner[i]<2.6*s)continue;const q=OFF[A[i]];if(g>=G[i-q]&&g>G[i+q]){E[i]=1;if(g>=hi&&!nearInk[i]){E[i]=2;st.push(i)}}}
 while(st.length){const i=st.pop();for(const q of[1,-1,w,-w,w+1,w-1,-w+1,-w-1])if(E[i+q]===1){E[i+q]=2;st.push(i+q)}} // weak edges only where they carry on from a strong one
 for(let i=0;i<N;i++)E[i]=E[i]===2&&!nearInk[i]&&!nearSpot[i]&&!(cut&&nearCut[i])?1:0;
 sweep(E,w,h,Math.round(7*s),1); // crumbs
 const line=grow(E,w,h,1);
 // 4. the outline of everything against the paper, and of the big dark areas
 for(let i=0;i<N;i++){if(line[i]||(cut&&cut[i])||(f[i]&&inner[i]<=1.7*s)||(thick[i]&&dd[i]<=1.7*s&&inner[i]>2.6*s))ink[i]=1;if(solid[i])ink[i]=0}
 sweep(ink,w,h,Math.round(5*s*s),1);
 // 5. from pixels to pencil strokes: the middle of every line, followed from end to end
 const res={lines:strokes(ink,solid,w,h,s,dark),fills:loops(solid,w,h),area:null,stars:[]};
 if(o.fg){const z=new Uint8Array(N);for(let i=0;i<N;i++)z[i]=inner[i]>1.1*s?1:0;res.area=loops(z,w,h)}
 // 6. the stars on bare paper: small black ones
 if(o.stars&&o.stars.length){const z=new Uint8Array(N);for(let i=0;i<N;i++)z[i]=f[i]?0:1;const free=dist(z,w,h);
  for(let Y=0;Y<h+n;Y+=n)for(let X=0;X<w+n;X+=n)for(const[a,b,q]of o.stars){const x0=X+a,y0=Y+b;if(x0<0||y0<0||x0>=w||y0>=h||free[(y0|0)*w+(x0|0)]<q+4*s)continue;res.stars.push([x0,y0,q])}}
 return res}
/* The pieces of a stamp are its areas of one colour. Lines right along their borders, all the way up to the dark lines,
   so each piece is closed and can be filled without spilling into the next one. */
function borders(px,f,dark,w,h,s){
 const N=w*h,lab=new Int32Array(N),q=new Int32Array(N),out=new Uint8Array(N),mean=[null],ok=i=>f[i]&&!dark[i],near=(a,b)=>{a*=4;b*=4;return Math.abs(px[a]-px[b])+Math.abs(px[a+1]-px[b+1])+Math.abs(px[a+2]-px[b+2])<13};
 let n=0;const least=34*s*s,seen=new Uint8Array(N);
 for(let i=0;i<N;i++){if(seen[i]||!ok(i))continue;let a=0,b=0,R=0,G=0,B=0;q[b++]=i;seen[i]=1;
  while(a<b){const p=q[a++],x=p%w;R+=px[p*4];G+=px[p*4+1];B+=px[p*4+2];for(const k of[x?p-1:p,x<w-1?p+1:p,p-w,p+w])if(k>=0&&k<N&&!seen[k]&&ok(k)&&near(p,k)){seen[k]=1;q[b++]=k}}
  if(b<least)continue;let core=0;for(let k=0;k<b&&core<9;k++){const p=q[k];if(p%w&&p%w<w-1&&p>=w&&p<N-w&&near(p,p-1)&&near(p,p+1)&&near(p,p-w)&&near(p,p+w))core++} // a soft edge is long but thin: not a piece
  if(core>8){n++;mean.push([R/b,G/b,B/b]);for(let k=0;k<b;k++)lab[q[k]]=n}}
 // what is left (soft edges, specks) goes to the piece next to it
 let a=0,b=0;for(let i=0;i<N;i++)if(lab[i])q[b++]=i;
 while(a<b){const p=q[a++],x=p%w;for(const k of[x?p-1:p,x<w-1?p+1:p,p-w,p+w])if(k>=0&&k<N&&!lab[k]&&ok(k)){lab[k]=lab[p];q[b++]=k}}
 const differ=(a,b)=>{if(!a||!b||a===b)return false;const m=mean[a],k=mean[b];return Math.abs(m[0]-k[0])+Math.abs(m[1]-k[1])+Math.abs(m[2]-k[2])>22};
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const i=y*w+x;if(differ(lab[i],lab[i+1])||differ(lab[i],lab[i+w]))out[i]=1}
 return out}
// dark spots that are small both ways
function spots(m,dd,w,h,least,thickest,widest,px,dark){
 const out=new Uint8Array(m.length),seen=new Uint8Array(m.length),st=[];
 for(let i=0;i<m.length;i++){if(!m[i]||seen[i])continue;const L=[];let t=0,a=w,b=h,c=0,d=0;seen[i]=1;st.push(i);
  while(st.length){const p=st.pop(),x=p%w,y=p/w|0;L.push(p);if(dd[p]>t)t=dd[p];if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y;for(const q of[x?p-1:p,x<w-1?p+1:p,p-w,p+w])if(q>=0&&q<m.length&&m[q]&&!seen[q]){seen[q]=1;st.push(q)}}
  let v=0,rim=0,on=0;for(const p of L){for(const q of[p-1,p+1,p-w,p+w])if(q>=0&&q<m.length&&!m[q]){rim++;if(dark[q])on++}v+=px[p*4]*.3+px[p*4+1]*.59+px[p*4+2]*.11}
  if(on<rim*.25&&v/L.length<40&&t>=least&&t<=thickest&&Math.max(c-a,d-b)<=widest)for(const p of L)out[p]=1}
 return out}
// wear lines down to one pixel (Zhang and Suen), looking only at the pixels that are left
function thin(m,w,h){
 for(let x=0;x<w;x++)m[x]=m[(h-1)*w+x]=0;for(let y=0;y<h;y++)m[y*w]=m[y*w+w-1]=0;
 let L=[];for(let i=0;i<m.length;i++)if(m[i])L.push(i);
 for(let go=true;go;){go=false;for(const odd of[0,1]){const D=[];
  for(const i of L){const a=m[i-w],b=m[i-w+1],c=m[i+1],d=m[i+w+1],e=m[i+w],f=m[i+w-1],g=m[i-1],k=m[i-w-1],n=a+b+c+d+e+f+g+k;if(n<2||n>6)continue;
   if((!a&&b)+(!b&&c)+(!c&&d)+(!d&&e)+(!e&&f)+(!f&&g)+(!g&&k)+(!k&&a)!==1)continue;
   if(odd?(a&&c&&g)||(a&&e&&g):(a&&c&&e)||(c&&e&&g))continue;D.push(i)}
  if(D.length){go=true;for(const i of D)m[i]=0;L=L.filter(i=>m[i])}}}
 // corners of stairs go too, so every pixel of a line has two neighbours
 for(const i of L){const a=m[i-w],c=m[i+1],e=m[i+w],g=m[i-1];if((a&&c&&!m[i+w-1]&&!e&&!g)||(c&&e&&!m[i-w-1]&&!a&&!g)||(e&&g&&!m[i-w+1]&&!a&&!c)||(g&&a&&!m[i+w+1]&&!c&&!e))m[i]=0}
 return L.filter(i=>m[i])}
// smooth a chain of points; the ends stay where they are
function smooth(P,closed,k){
 const n=P.length/2,O=new Float32Array(P.length);for(let i=0;i<n;i++){const q=closed?k:Math.min(k,i,n-1-i);let X=0,Y=0;for(let j=-q;j<=q;j++){const m=(i+j+n*4)%n;X+=P[m*2];Y+=P[m*2+1]}O[i*2]=X/(2*q+1);O[i*2+1]=Y/(2*q+1)}
 return O}
function strokes(ink,solid,w,h,s,dark){
 const L=thin(ink,w,h),D=[1,w,-1,-w,w+1,w-1,-w-1,-w+1],nb=i=>{const r=[];for(const d of D)if(ink[i+d])r.push(i+d);return r},used=new Uint8Array(ink.length),node=new Uint8Array(ink.length),C=[];
 for(const i of L)if(nb(i).length!==2)node[i]=1;
 const walk=(a,b)=>{const P=[a,b];let p=a,q=b;while(!node[q]){used[q]=1;const n=nb(q).filter(k=>k!==p&&!used[k]);if(!n.length)break;const t=n.find(k=>node[k]);p=q;q=t===undefined?n[0]:t;P.push(q)}return P};
 const ends=i=>node[i]&&nb(i).length<=1;
 for(const i of L)if(node[i])for(const j of nb(i)){if(used[j]||(node[j]&&j<i))continue;const P=walk(i,j),z=P[P.length-1];if((ends(i)||ends(z))&&!(ends(i)&&ends(z))&&P.length<3.2*s+1)continue;C.push(P)} // whiskers left by the thinning
 for(const i of L)if(!node[i]&&!used[i]){used[i]=1;const P=[i];let q=nb(i)[0];while(q!==undefined&&!used[q]){used[q]=1;P.push(q);q=nb(q).find(k=>!used[k])}P.loop=P.length>5;C.push(P)}
 // carry the border of a colour on over a small gap, if there is something to meet straight ahead. Dark strokes (a smile, whiskers) end where they end, unless a dark spot is next
 const deg=new Map();for(const P of C)if(!P.loop)for(const e of[P[0],P[P.length-1]])deg.set(e,(deg.get(e)||0)+1);
 const on=new Uint8Array(ink.length);for(const P of C)for(const i of P)on[i]=1;const reach=Math.round(8*s),out=[];
 const ahead=(P,back)=>{const n=P.length,e=back?P[0]:P[n-1];if(P.loop||n<5||deg.get(e)>1)return null;const t=P[back?Math.min(n-1,7):Math.max(0,n-8)],x=e%w,y=e/w|0,ux=x-t%w,uy=y-(t/w|0),ul=Math.hypot(ux,uy)||1,own=new Set(back?P.slice(0,12):P.slice(-12));let best=reach+1,hit=null;
  for(let Y=Math.max(1,y-reach);Y<=Math.min(h-2,y+reach);Y++)for(let X=Math.max(1,x-reach);X<=Math.min(w-2,x+reach);X++){const k=Y*w+X;if(!(solid[k]||(on[k]&&!dark[e]))||own.has(k))continue;const l=Math.hypot(X-x,Y-y);if(l<1.5)return null;if(l<best&&((X-x)*ux+(Y-y)*uy)/(l*ul)>.72){best=l;hit=[X,Y]}}
  return hit};
 for(const P of C){const free=!P.loop&&deg.get(P[0])===1&&deg.get(P[P.length-1])===1,a=ahead(P,true),b=ahead(P,false);if(free&&!a&&!b&&P.length<5*s)continue;
  const q=new Float32Array(P.length*2);P.forEach((i,k)=>{q[k*2]=i%w+.5;q[k*2+1]=(i/w|0)+.5});let S=Array.from(smooth(q,P.loop,Math.max(2,Math.round(2*s))));if(a)S.unshift(a[0]+.5,a[1]+.5);if(b)S.push(b[0]+.5,b[1]+.5);if(P.loop)S.push(S[0],S[1]);out.push(S)}
 return out}
// the border of an area as closed loops, holes included
function loops(m,w,h){
 const next=new Map(),W=w+1,add=(a,b)=>{const l=next.get(a);if(l)l.push(b);else next.set(a,[b])},on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&m[y*w+x],out=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!m[y*w+x])continue;const a=y*W+x;if(!on(x,y-1))add(a,a+1);if(!on(x+1,y))add(a+1,a+W+1);if(!on(x,y+1))add(a+W+1,a+W);if(!on(x-1,y))add(a+W,a)}
 for(const k of[...next.keys()]){while(next.get(k)&&next.get(k).length){const P=[];let p=k;while(next.get(p)&&next.get(p).length){P.push(p%W,p/W|0);p=next.get(p).pop()}if(P.length>=12)out.push(Array.from(smooth(Float32Array.from(P),true,2)))}}
 return out}
if(ON){onmessage=e=>{const{px,w,h,o}=e.data;try{postMessage({r:work(px,w,h,o)})}catch(x){postMessage({err:String(x)})}};return}
const src=document.currentScript&&document.currentScript.src,PENCIL='#262838';
// draw what work() found: k = scale, lw = width of the pencil
function paint(c,t,k,lw){
 const path=(L,close)=>{c.beginPath();for(const P of L){c.moveTo(P[0]*k,P[1]*k);if(P.length<8)for(let i=2;i<P.length;i+=2)c.lineTo(P[i]*k,P[i+1]*k);else{let i=2;for(;i<P.length-2;i+=2)c.quadraticCurveTo(P[i]*k,P[i+1]*k,(P[i]+P[i+2])/2*k,(P[i+1]+P[i+3])/2*k);c.lineTo(P[P.length-2]*k,P[P.length-1]*k)}if(close)c.closePath()}};
 c.save();c.lineCap=c.lineJoin='round';if(t.area){path(t.area,true);c.fillStyle='#fff';c.fill('evenodd')}
 c.fillStyle=c.strokeStyle=PENCIL;c.lineWidth=lw;path(t.fills,true);c.fill('evenodd');path(t.lines);c.stroke();
 for(const[x,y,q]of t.stars){const X=x*k,Y=y*k,R=q*k,r=R*.27;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,d=i%2?r:R;c.lineTo(X+Math.cos(a)*d,Y+Math.sin(a)*d)}c.fill()}
 c.restore()}
/* One stamp on a see-through canvas, drawn at radius r: what to draw for its coloring page. The same strokes are used at every size,
   so the button in the menu shows exactly what lands on the paper. */
function trace(cv,r){
 const W=cv.width,H=cv.height,c=cv.getContext('2d',{willReadFrequently:true}),im=c.getImageData(0,0,W,H),d=im.data;let x0=W,y0=H,x1=-1,y1=-1;
 for(let y=0,i=3;y<H;y++)for(let x=0;x<W;x++,i+=4)if(d[i]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 if(x1<0)return null;const s=Math.max(.7,r/68),m=Math.ceil(2*s)+3;x0-=m;y0-=m;const w=x1-x0+m+1,h=y1-y0+m+1,p=new Uint8ClampedArray(w*h*4).fill(255),fg=new Uint8Array(w*h);
 for(let y=Math.max(0,-y0);y<h&&y+y0<H;y++)for(let x=Math.max(0,-x0);x<w&&x+x0<W;x++){const k=(y*w+x)*4,q=((y+y0)*W+x+x0)*4,a=d[q+3]/255;fg[y*w+x]=a>.2?1:0;for(let j=0;j<3;j++)p[k+j]=d[q+j]*a+255*(1-a)}
 const t=work(p,w,h,{fg,s,hi:7.5,lo:4,T:3.6});t.x=x0-W/2;t.y=y0-H/2;t.r=r;return t}
// the strokes of trace() on a canvas, for a stamp of radius r in the middle of it
function draw(cv,c,t,r){if(!t)return;const k=r/t.r;c.save();c.translate(cv.width/2+t.x*k,cv.height/2+t.y*k);paint(c,t,k,Math.max(1.15,Math.min(r*.021,1.4+r*.008)));c.restore()}
window.SD_COLORING={trace,draw,level:2,make(px,w,h,o){
 const show=t=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d',{willReadFrequently:true});c.fillStyle='#fff';c.fillRect(0,0,w,h);paint(c,t,1,1.7*(o.s||1));return c.getImageData(0,0,w,h)},here=()=>show(work(px,w,h,o));
 return new Promise((res,rej)=>{let k;try{k=new Worker(src)}catch(e){try{res(here())}catch(x){rej(x)}return}
  const end=()=>k.terminate();
  k.onmessage=e=>{end();if(e.data.err)rej(new Error(e.data.err));else try{res(show(e.data.r))}catch(x){rej(x)}};
  k.onerror=()=>{end();try{res(here())}catch(x){rej(x)}};k.postMessage({px,w,h,o})})}};
})();
