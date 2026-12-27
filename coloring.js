/* Scribble Space coloring pages: turns a finished drawing into black lines and grey shading on white paper, ready to print or fill in.
   Runs in a Web Worker (this same file) where it can, so the app stays quick; otherwise on the page.
   SD_COLORING.make(pixels, w, h, {bg, n, stars, s}) -> Promise of ImageData; its sheet(A, B) is a canvas for the printer. SD_COLORING.trace and .draw: the Coloring page style of the stamps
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
// one stamp as pencil strokes (its Coloring page style). o.fg: where the stamp is
function work(px,w,h,o){
 const N=w*h,s=o.s||1,ink=new Uint8Array(N),fg=new Uint8Array(N),C=[0,1,2].map(()=>new Float32Array(N));
 // 1. what is drawing and what is bare paper; paper counts as white from here on
 fg.set(o.fg);
 let f=grow(fg,w,h,1.6*s);{const z=new Uint8Array(N);for(let i=0;i<N;i++)z[i]=f[i]?0:1;const g=grow(z,w,h,1.6*s);for(let i=0;i<N;i++)f[i]=g[i]?0:1} // close pinholes (crayon)
 sweep(f,w,h,40*s*s,0);sweep(f,w,h,14*s*s,1);
 // 2. dark lines are lines; small dark spots (pupils, nostrils) stay solid; big dark areas become an outline around white
 const dark=new Uint8Array(N);for(let i=0;i<N;i++){const k=i*4;dark[i]=f[i]&&px[k]*.3+px[k+1]*.59+px[k+2]*.11<72?1:0}
 const dd=dist(dark,w,h),T=(o.T||5.2)*s,core=new Uint8Array(N);for(let i=0;i<N;i++)core[i]=dd[i]>T?1:0;
 const thick=grow(core,w,h,T+1.5);for(let i=0;i<N;i++)thick[i]=thick[i]&&dark[i]?1:0;
 for(let i=0;i<N;i++)core[i]=dd[i]>2.4*s?1:0;const lump=grow(core,w,h,2.4*s+1);for(let i=0;i<N;i++)lump[i]=lump[i]&&dark[i]?1:0;
 const solid=spots(lump,dd,w,h,2.8*s,7.5*s,17*s,px,dark); for(let i=0;i<N;i++)if(solid[i])thick[i]=0;
 const cut=borders(px,f,dark,w,h,s),nearCut=grow(cut,w,h,3.4*s);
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
 for(let i=0;i<N;i++)E[i]=E[i]===2&&!nearInk[i]&&!nearSpot[i]&&!nearCut[i]?1:0;
 sweep(E,w,h,Math.round(7*s),1); // crumbs
 const line=grow(E,w,h,1);
 // 4. the outline of everything against the paper, and of the big dark areas
 for(let i=0;i<N;i++){if(line[i]||cut[i]||(f[i]&&inner[i]<=1.7*s)||(thick[i]&&dd[i]<=1.7*s&&inner[i]>2.6*s))ink[i]=1;if(solid[i])ink[i]=0}
 sweep(ink,w,h,Math.round(5*s*s),1);
 // 5. from pixels to pencil strokes: the middle of every line, followed from end to end
 const res={lines:strokes(ink,solid,w,h,s,dark),fills:loops(solid,w,h),area:null,stars:[]};
 const z=new Uint8Array(N);for(let i=0;i<N;i++)z[i]=inner[i]>1.1*s?1:0;res.area=loops(z,w,h);
 return res}
// the stars on bare paper: small black ones
function freeStars(f,w,h,o,s){
 const n=o.n,N=w*h,out=[],z=new Uint8Array(N);for(let i=0;i<N;i++)z[i]=f[i]?0:1;const free=dist(z,w,h);
 for(let Y=0;Y<h+n;Y+=n)for(let X=0;X<w+n;X+=n)for(const[a,b,q]of o.stars){const x0=X+a,y0=Y+b;if(x0<0||y0<0||x0>=w||y0>=h||free[(y0|0)*w+(x0|0)]<q+4*s)continue;out.push([x0,y0,q])}
 return out}
/* Who drew which pixel? The undo history knows. Going back from the picture as it is now, step by step (add: what was there before a step),
   the first step that changes a pixel is the one that drew it. Where a stamp was moved away, what lay under it came back: those patches
   go to the step that drew them long ago. dark: dark paper, where black fur is a small change too. done() -> for every pixel the number of its step, 0 = older than the history */
function owners(now,w,h,dark){
 const N=w*h,tol=dark?4:24,cur=new Uint32Array(now.buffer.slice(now.byteOffset,now.byteOffset+N*4)),end=cur.slice(),own=new Uint16Array(N),old=new Uint16Array(N),st=new Uint8Array(N);
 const far=(a,b)=>Math.abs((a&255)-(b&255))+Math.abs((a>>8&255)-(b>>8&255))+Math.abs((a>>16&255)-(b>>16&255));
 return{add(k,x,y,W,H,px){const B=new Uint32Array(px.buffer,px.byteOffset,W*H);
   for(let j=0;j<H;j++){let i=(y+j)*w+x,q=j*W;for(let e=q+W;q<e;q++,i++){const c=cur[i],b=B[q];if(c===b)continue;cur[i]=b;const t=st[i];if(t===3||far(c,b)<=tol)continue;
    if(!t){own[i]=k;st[i]=1}else if(t===2){old[i]=k;st[i]=3}else if(far(b,end[i])<=2)st[i]=2}}},
  done(){const seen=new Uint8Array(N),q=new Int32Array(N);
   for(let i=0;i<N;i++){if(!own[i]||seen[i])continue;const k=own[i];let a=0,b=0,m=0;q[b++]=i;seen[i]=1;
    while(a<b){const p=q[a++],x=p%w;if(st[p]>1)m++;if(x&&!seen[p-1]&&own[p-1]===k){seen[p-1]=1;q[b++]=p-1}if(x<w-1&&!seen[p+1]&&own[p+1]===k){seen[p+1]=1;q[b++]=p+1}if(p>=w&&!seen[p-w]&&own[p-w]===k){seen[p-w]=1;q[b++]=p-w}if(p<N-w&&!seen[p+w]&&own[p+w]===k){seen[p+w]=1;q[b++]=p+w}}
    if(m>b*.6)for(let j=0;j<b;j++)own[q[j]]=old[q[j]]}
   return own}}}
// pieces of equal numbers smaller than least(number) go to the neighbour they touch most
function tidy(lab,w,h,least,skip){
 const N=w*h,seen=new Uint8Array(N),q=new Int32Array(N);
 for(let i=0;i<N;i++){if(seen[i]||lab[i]===skip)continue;const k=lab[i],m=new Map();let a=0,b=0;q[b++]=i;seen[i]=1;
  while(a<b){const p=q[a++],x=p%w;for(let d=0;d<4;d++){const r=d===0?(x?p-1:-1):d===1?(x<w-1?p+1:-1):d===2?p-w:p+w;if(r<0||r>=N)continue;const l=lab[r];if(l===k){if(!seen[r]){seen[r]=1;q[b++]=r}}else if(l!==skip)m.set(l,(m.get(l)||0)+1)}}
  if(b<least(k)&&m.size){let t=k,n=0;for(const[l,c]of m)if(c>n){n=c;t=l}for(let j=0;j<b;j++)lab[q[j]]=t}}
 return lab}
/* The lines of one photo, the way a pen would draw it: "Coherent Line Drawing" (Kang, Lee and Chui, 2007). A spot is a line where it is darker than what
   surrounds it, and lines follow the direction of the fur and stripes. The trick that keeps it simple is the size: u, one unit, comes from the size of
   the whole stamp, never from its pixels, so a small and a huge cat get the same few lines. R: its box, inside(i): is it the animal and not its drawn face
   add(i, how black 0..1) for every pixel, and the smooth outlines of wide stripes come back: they are two lines with room to color in between; only what is really black (a panda's legs) is filled */
function pen(px,w,R,inside,u,lw,add){
 const m=Math.ceil(2*u),x0=R.x0-m,y0=R.y0-m,z=Math.max(1,u/1.9),q=u/z,W=Math.ceil((R.x1-x0+m)/z)+2,H=Math.ceil((R.y1-y0+m)/z)+2,N=W*H,M=new Float32Array(N),I=new Float32Array(N),K=new Float32Array(N);
 for(let y=R.y0;y<=R.y1;y++)for(let x=R.x0;x<=R.x1;x++){const i=y*w+x;if(!inside(i))continue;const k=i*4,r=px[k],g=px[k+1],b=px[k+2],l=r*.3+g*.59+b*.11,j=((y-y0)/z|0)*W+((x-x0)/z|0);M[j]++;I[j]+=l-.5*(Math.max(r,g,b)-Math.min(r,g,b));K[j]+=Math.max(l,.72*Math.max(r,g,b))}
 const P=[];for(let j=0;j<N;j++)if(M[j]){I[j]/=M[j];K[j]/=M[j];M[j]=1;P.push(I[j])}if(P.length<60)return[];
 // contrast counts for this animal alone: pale fur gets its lines too
 P.sort((a,b)=>a-b);const gain=Math.min(2,Math.max(1,170/(P[P.length*.97|0]-P[P.length*.03|0]+1)));
 const G=(A,s)=>{const r=Math.ceil(s*2.4),k=new Float64Array(r+1),T=new Float32Array(N),B=new Float32Array(N);for(let i=0;i<=r;i++)k[i]=Math.exp(-i*i/2/s/s);let t=k[0];for(let i=1;i<=r;i++)t+=2*k[i];for(let i=0;i<=r;i++)k[i]/=t;
  for(let y=0;y<H;y++)for(let x=0,j=y*W;x<W;x++,j++){let v=A[j]*k[0];if(x>=r&&x+r<W)for(let i=1;i<=r;i++)v+=k[i]*(A[j-i]+A[j+i]);else for(let i=1;i<=r;i++)v+=k[i]*((x>=i?A[j-i]:0)+(x+i<W?A[j+i]:0));T[j]=v}
  for(let y=0;y<H;y++){const mid=y>=r&&y+r<H;for(let x=0,j=y*W;x<W;x++,j++){let v=T[j]*k[0];if(mid)for(let i=1,p=j-W,q=j+W;i<=r;i++,p-=W,q+=W)v+=k[i]*(T[p]+T[q]);else for(let i=1;i<=r;i++)v+=k[i]*((y>=i?T[j-i*W]:0)+(y+i<H?T[j+i*W]:0));B[j]=v}}
  return B};
 const over=(A,s)=>{const a=G(A,s),b=G(M,s);for(let j=0;j<N;j++)a[j]=b[j]>.02?a[j]/b[j]:-1;return a}; // only the animal counts, not the paper around it
 for(let j=0;j<N;j++){I[j]*=gain;if(!M[j])I[j]=K[j]=0}
 const S=over(I,q),A=over(I,.95*q),B=over(I,1.55*q),dark=over(K,1.5*q),X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N);
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const j=y*W+x;if(S[j-1]<0||S[j+1]<0||S[j-W]<0||S[j+W]<0||!M[j])continue;const a=S[j+1]-S[j-1],b=S[j+W]-S[j-W];X[j]=a*a;Y[j]=b*b;Z[j]=a*b}
 const E=G(X,3*q),F=G(Z,3*q),D=G(Y,3*q),n=Math.round(6*q),f=[],O=new Float32Array(N).fill(9);for(let k=1;k<=n;k++)f.push(Math.exp(-k*k/2/(3.4*q)**2));
 for(let j=0;j<N;j++){const t=.5*Math.atan2(2*F[j],E[j]-D[j])+Math.PI/2;X[j]=Math.cos(t);Y[j]=Math.sin(t);A[j]-=B[j]}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const j=y*W+x;if(B[j]<0)continue;let a=A[j],c=1;for(let s=-1;s<2;s+=2){let u=x,v=y,l=j,p=X[j]*s,o=Y[j]*s;for(let k=0;k<n;k++){let g=X[l],h=Y[l];if(g*p+h*o<0){g=-g;h=-h}p=g;o=h;u+=g;v+=h;const e=(v+.5|0)*W+(u+.5|0);if(u<0||v<0||u>W-1||v>H-1||B[e]<0)break;l=e;a+=f[k]*A[l];c+=f[k]}}O[j]=a/c}
 // black: patches that are mostly really black, with their half dark rims
 const T=2.3,rim=dist(M,W,H),on=new Uint8Array(N),bl=new Uint8Array(N),each=(m,f)=>{const seen=new Uint8Array(N),st=[];for(let i=0;i<N;i++){if(!m[i]||seen[i])continue;const L=[];st.push(i);seen[i]=1;while(st.length){const p=st.pop();L.push(p);for(const e of[p-1,p+1,p-W,p+W])if(e>=0&&e<N&&m[e]&&!seen[e]){seen[e]=1;st.push(e)}}if(!f(L))for(const p of L)m[p]=0}};
 for(let j=0;j<N;j++)bl[j]=dark[j]>=0&&dark[j]<64&&M[j]?1:0;const least=Math.max(60*q*q,P.length*.01);
 {const g=dist(bl,W,H),k=new Uint8Array(N);for(let j=0;j<N;j++)k[j]=g[j]>1.6*q?1:0;const b=grow(k,W,H,1.7*q);for(let j=0;j<N;j++)if(!b[j])bl[j]=0}
 each(bl,L=>{const n=L.filter(p=>dark[p]<44).length/L.length;return L.length>least?n>.45:L.length>26*q*q&&n>.4});
 {const g=dist(bl,W,H),k=new Uint8Array(N);for(let j=0;j<N;j++)k[j]=g[j]>3*q?1:0;const b=grow(k,W,H,3.4*q);each(bl,L=>{if(L.length>least)for(const p of L)if(!b[p])bl[p]=0;return true})} // big ones without frayed bitssweep(bl,W,H,Math.round(40*q*q),0);
 // lines: not along the rim, where the outline is, nor around the black. Specks and crumbs go
 const nb=grow(bl,W,H,1.6),rb=grow(bl,W,H,3*q),cut=grow(bl,W,H,2*q);for(let j=0;j<N;j++)on[j]=O[j]<-T&&rim[j]>=2.6*q&&!cut[j]?1:0;
 each(on,L=>{let t=0;for(const p of L)t+=rim[p];return L.length>15*q*q&&t/L.length>5.5*q});
 // a wide stroke becomes its outline, a thin one stays one line
 const deep=dist(on,W,H),wide=new Uint8Array(N);each(on,L=>{let t=0;for(const p of L)if(deep[p]>t)t=deep[p];if(t*z<=2.4*lw||t<1.5*q)return true;for(const p of L)wide[p]=1;return false});
 const near=grow(on,W,H,1.6);
 for(let j=0;j<N;j++){O[j]=near[j]?Math.min(6,Math.max(-6,(-T-O[j])*2)):-6;dark[j]=rb[j]&&rim[j]<=3*q?20:nb[j]?Math.min(20,Math.max(-20,64-dark[j])):-20}
 const at=(A,a,b,j)=>(A[j]*(1-a)+A[j+1]*a)*(1-b)+(A[j+W]*(1-a)+A[j+W+1]*a)*b;
 for(let y=R.y0;y<=R.y1;y++)for(let x=R.x0;x<=R.x1;x++){const i=y*w+x;if(!inside(i))continue;const a=(x-x0+.5)/z-.5,b=(y-y0+.5)/z-.5,c=a|0,d=b|0,j=d*W+c,v=Math.max(at(O,a-c,b-d,j)*z*.5,at(dark,a-c,b-d,j)*z*.14)+.5;add(i,v<0?0:v>1?1:v)}
 return loops(wide,W,H).map(L=>{const r=smooth(Float32Array.from(L),true,Math.max(2,Math.round(1.5*q)));return Array.from(r,(v,i)=>v*z+(i%2?y0:x0))}).map(L=>{L.push(L[0],L[1]);return L})}
/* A whole drawing as a coloring page, the way someone would ink it by hand. Only black and white. Every stamp has a clear outline of its own.
   Drawn stamps keep their own lines; photos are drawn with a pen (pen); faces stay as they are, in black and white.
   o.own: who drew which pixel (owners), if known, and o.size: how big each step was -> {grey: the page without the new lines, edges: outlines, lines: thinner ones inside, stars} */
function page(px,w,h,o){
 const N=w*h,s=o.s||1,bg=o.bg,n=o.n,fg=new Uint8Array(N),same=new Uint8Array(N),R=k=>Math.max(1,Math.round(k*s)),clamp=v=>v<0?0:v>1?1:v;
 // 1. drawing or bare paper (what a step has painted is drawing, even black fur on a night sky), and how light every spot is. Strong colors count as light: they are there to be colored in
 let pl=0;for(let i=0;i<n*n;i++)pl+=bg[i*4]*.3+bg[i*4+1]*.59+bg[i*4+2]*.11;
 const night=pl/(n*n)<110,soft=night?0:24;
 let V=new Float32Array(N),Y=new Float32Array(N);
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const t=((y%n)*n+x%n)*4,k=i*4,r=px[k],g=px[k+1],b=px[k+2],far=Math.abs(r-bg[t])+Math.abs(g-bg[t+1])+Math.abs(b-bg[t+2]);fg[i]=far>54||far>soft&&o.own&&o.own[i]?1:0;same[i]=far<9?1:0;Y[i]=r*.3+g*.59+b*.11;V[i]=Math.max(Y[i],.8*Math.max(r,g,b))}
 let f=grow(fg,w,h,1.6*s);{const z=new Uint8Array(N);for(let i=0;i<N;i++)z[i]=f[i]?0:1;const g=grow(z,w,h,1.6*s);for(let i=0;i<N;i++)f[i]=g[i]?0:1}
 sweep(f,w,h,40*s*s,0);sweep(f,w,h,14*s*s,1);
 // white fur on cream paper is not a hole in the animal: a patch of 'paper' is only paper if a good part of it is exactly that
 {const seen=new Uint8Array(N),q=new Int32Array(N);for(let i=0;i<N;i++){if(fg[i]||seen[i])continue;let a=0,b=0,m=0;q[b++]=i;seen[i]=1;
  while(a<b){const p=q[a++],x=p%w;m+=same[p];if(x&&!fg[p-1]&&!seen[p-1]){seen[p-1]=1;q[b++]=p-1}if(x<w-1&&!fg[p+1]&&!seen[p+1]){seen[p+1]=1;q[b++]=p+1}if(p>=w&&!fg[p-w]&&!seen[p-w]){seen[p-w]=1;q[b++]=p-w}if(p<N-w&&!fg[p+w]&&!seen[p+w]){seen[p+w]=1;q[b++]=p+w}}
  if(m<b*.3)for(let k=0;k<b;k++)f[q[k]]=fg[q[k]]=1}}
 for(let i=0;i<N;i++)if(!fg[i])V[i]=Y[i]=255;
 const inner=dist(f,w,h),big=new Uint8Array(N);for(let i=0;i<N;i++)big[i]=inner[i]>3.1*s?1:0;const body=grow(big,w,h,3.9*s); // body: not just a thin line
 // on dark paper the soft rim of everything is dark too: it takes the lightness from just inside
 if(night){const ring=[];for(let i=w+1;i<N-w-1;i++)if(f[i]&&body[i]&&inner[i]<=2.3*s)ring.push(i);ring.sort((a,b)=>inner[b]-inner[a]);
  for(const i of ring){let a=0,b=0,m=0;for(const q of[i-1,i+1,i-w,i+w,i-w-1,i-w+1,i+w-1,i+w+1])if(inner[q]>inner[i]){a+=V[q];b+=Y[q];m++}if(m){V[i]=a/m;Y[i]=b/m}}}
 // 2. the stamps: 1 + the number of the step; 0 = paper. Bits that stick out between others go to their neighbour
 const reg=new Uint16Array(N);for(let i=0;i<N;i++)if(f[i])reg[i]=1+(o.own?o.own[i]:0);tidy(reg,w,h,()=>240*s*s,0);
 const wide=blur(Float32Array.from(V),w,h,R(5)),info=new Map(),P32=new Uint32Array(px.buffer,px.byteOffset,N);
 // what each one is: its box, its size, how much of it has the grain of a photo, and whether it is all one color
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,k=reg[i];if(!k)continue;let t=info.get(k);if(!t)info.set(k,t={k,x0:x,x1:x,y0:y,y1:y,a:0,g:0,c:0,m:[0,0,0],d:0,e:0,v:0});
  if(x<t.x0)t.x0=x;if(x>t.x1)t.x1=x;if(y>t.y1)t.y1=y;t.a++;t.m[0]+=px[i*4];t.m[1]+=px[i*4+1];t.m[2]+=px[i*4+2];
  if(inner[i]>3*s){const d=Math.abs(Y[i]*4-Y[i-1]-Y[i+1]-Y[i-w]-Y[i+w])/4;if(d<12){t.c++;if(P32[i]===P32[i+1]&&P32[i]===P32[i+w])t.e++;if(V[i]>48&&V[i]<244){t.v++;if(d>1.2)t.g++}}}}
 // a photo hardly ever has two equal pixels side by side, and it has grain: a lot when it was made smaller, less when it is big (measured on all stamps)
 const usual=o.size&&o.size.length>4?o.size.slice().sort((a,b)=>a-b)[o.size.length>>1]:520*s; // for stamps older than the history
 for(const t of info.values()){t.m=t.m.map(v=>v/t.a);t.z=o.size&&o.size[t.k-2]<Math.max(w,h)*.98?o.size[t.k-2]:Math.min(usual,Math.max(t.x1-t.x0,t.y1-t.y0));t.photo=t.c>60*s*s&&t.e<t.c*.21&&t.g>t.v*Math.min(.33,Math.max(.09,.33-(t.z-130)*.0008))}
 for(let i=0;i<N;i++){const t=reg[i]&&info.get(reg[i]);if(t&&Math.abs(px[i*4]-t.m[0])+Math.abs(px[i*4+1]-t.m[1])+Math.abs(px[i*4+2]-t.m[2])<40)t.d++}
 for(const t of info.values())t.flat=t.d>t.a*.85;
 // 3. faces on photos were drawn: their dark blue ink and their pure white are easy to tell from fur
 const drawn=new Uint8Array(N),white=new Uint8Array(N),dk=i=>Math.abs(px[i*4]-27)+Math.abs(px[i*4+1]-31)+Math.abs(px[i*4+2]-59);
 for(let i=0;i<N;i++)if(reg[i]&&info.get(reg[i]).photo){if(dk(i)<16)drawn[i]=1;else if(px[i*4]>251&&px[i*4+1]>251&&px[i*4+2]>251)white[i]=1}
 sweep(drawn,w,h,Math.round(9*s*s),1);sweep(white,w,h,Math.round(14*s*s),1);
 const nearDrawn=grow(drawn,w,h,1.6*s),face=grow(drawn,w,h,4*s);for(let i=0;i<N;i++)if(white[i])face[i]=1;
 // 4. ink. Drawn things: their dark lines and areas, black or white and nothing between. Photos: the pen, and the face as it is
 const grey=new Uint8Array(N).fill(255),ink=new Uint8Array(N),curves=[],put=(i,b)=>{if(b>.4)ink[i]=1;grey[i]=255-b*232};
 for(let i=0;i<N;i++){if(!reg[i])continue;let b=0;if(info.get(reg[i]).photo){if(face[i]&&!white[i])b=clamp(1.25-dk(i)/130)}
  else{const k=1-(V[i]+6)/(wide[i]+6),p=clamp((k-.16)/.3)*clamp((200-V[i])/70);b=clamp((Math.max(clamp((92-V[i])/26),p*p*(3-2*p))-.5)*5+.5);
   if(!body[i]){const q=((i/w|0)%n*n+i%w%n)*4;b=Math.max(b,clamp((Math.abs(px[i*4]-bg[q])+Math.abs(px[i*4+1]-bg[q+1])+Math.abs(px[i*4+2]-bg[q+2]))/200))}} // a thin line of any color is a line
  put(i,b)}
 for(const t of info.values())if(t.photo){if(t.a>t.z*t.z*.03)pen(px,w,t,i=>reg[i]===t.k&&!face[i],Math.max(.8*s,t.z/215),1.7*s,put).forEach(L=>curves.push(L))}
 // white lines on a dark animal (its brows, its mouth) are black where the page is white
 {const wd=dist(white,w,h),seen=new Uint8Array(N),st=[];for(let i=0;i<N;i++){if(!white[i]||seen[i])continue;const L=[];let m=0,dn=0,so=0;st.push(i);seen[i]=1;while(st.length){const p=st.pop();L.push(p);if(wd[p]>m)m=wd[p];for(const q of[p-1,p+1,p-w,p+w]){if(q<0||q>=N)continue;if(white[q]){if(!seen[q]){seen[q]=1;st.push(q)}}else{if(drawn[q]||nearDrawn[q])dn++;if(ink[q]&&!nearDrawn[q])so++}}}
  if(!dn&&m<4*s&&so<L.length*.2&&L.length>30*s*s)for(const p of L){grey[p]=23;ink[p]=1}}}
 // 5. lines between two colors of a drawn stamp that have no line yet
 const line=new Uint8Array(N),nearInk=grow(ink,w,h,2.6*s);
 
 const G=new Float32Array(N),A=new Uint8Array(N),E=new Uint8Array(N),st=[],OFF=[1,w+1,w,w-1];
 for(let c=0;c<3;c++){const a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=f[i]?px[i*4+c]:255;const q=calm(a,w,h,R(3),700);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,X=q[i+1]-q[i-1],Z=q[i+w]-q[i-w],m=X*X+Z*Z;if(m>G[i]){G[i]=m;const t=Math.abs(Z)/(Math.abs(X)+1e-6);A[i]=t<.414?0:t>2.414?2:X*Z>0?1:3}}}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,g=Math.sqrt(G[i])*s;if(g<10||!reg[i]||info.get(reg[i])&&info.get(reg[i]).photo||inner[i]<2.6*s||nearInk[i])continue;const q=OFF[A[i]];if(G[i]>=G[i-q]&&G[i]>G[i+q]){E[i]=1;if(g>=30){E[i]=2;st.push(i)}}}
 while(st.length){const i=st.pop();for(const q of[1,-1,w,-w,w+1,w-1,-w+1,-w-1])if(E[i+q]===1){E[i+q]=2;st.push(i+q)}}
 for(let i=0;i<N;i++)E[i]=E[i]===2?1:0;sweep(E,w,h,Math.round(20*s),1);{const g=grow(E,w,h,1);for(let i=0;i<N;i++)if(g[i])line[i]=1}
 // 6. outlines: around everything, and between two stamps wherever they meet. Strokes of one color do not cut each other up
 const edge=new Uint8Array(N),close=grow(ink,w,h,1.5*s);
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const i=y*w+x;for(const q of[i+1,i+w]){const a=reg[i],b=reg[q];if(a===b||!a||!b)continue;const S=info.get(a),U=info.get(b);if(!S||!U)continue;if((S.flat||U.flat)&&(close[i]||(S.flat&&U.flat&&Math.abs(S.m[0]-U.m[0])+Math.abs(S.m[1]-U.m[1])+Math.abs(S.m[2]-U.m[2])<30)))continue;edge[i]=1}}
 for(let i=0;i<N;i++)if(f[i]&&inner[i]<=1.7*s&&body[i]&&(night||!close[i]))edge[i]=1;
 sweep(edge,w,h,Math.round(12*s*s),1);{const g=grow(edge,w,h,2.2*s);for(let i=0;i<N;i++)if(g[i])line[i]=0}sweep(line,w,h,Math.round(16*s),1);
 const none=new Uint8Array(N);return{grey,edges:strokes(edge,none,w,h,s,none),lines:strokes(line,none,w,h,s,none).concat(curves),fills:[],stars:o.stars&&o.stars.length?freeStars(f,w,h,o,s):[]}}
// smooth, but with its edges (a guided filter)
function calm(I,w,h,r,eps){const N=w*h,m=blur(Float32Array.from(I),w,h,r),q=new Float32Array(N);for(let i=0;i<N;i++)q[i]=I[i]*I[i];blur(q,w,h,r);const b=new Float32Array(N);
 for(let i=0;i<N;i++){const v=Math.max(0,q[i]-m[i]*m[i]),a=v/(v+eps);q[i]=a;b[i]=m[i]*(1-a)}blur(q,w,h,r);blur(b,w,h,r);for(let i=0;i<N;i++)b[i]+=q[i]*I[i];return b}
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
if(ON){onmessage=e=>{const{px,w,h,o}=e.data;try{const r=page(px,w,h,o);postMessage({r},[r.grey.buffer])}catch(x){postMessage({err:String(x)})}};return}
const src=document.currentScript&&document.currentScript.src,PENCIL='#262838';
// draw what work() found: k = scale, lw = width of the pencil
function paint(c,t,k,lw,ink=PENCIL){
 const path=(L,close)=>{c.beginPath();for(const P of L){c.moveTo(P[0]*k,P[1]*k);if(P.length<8)for(let i=2;i<P.length;i+=2)c.lineTo(P[i]*k,P[i+1]*k);else{let i=2;for(;i<P.length-2;i+=2)c.quadraticCurveTo(P[i]*k,P[i+1]*k,(P[i]+P[i+2])/2*k,(P[i+1]+P[i+3])/2*k);c.lineTo(P[P.length-2]*k,P[P.length-1]*k)}if(close)c.closePath()}};
 c.save();c.lineCap=c.lineJoin='round';if(t.area){path(t.area,true);c.fillStyle='#fff';c.fill('evenodd')}
 c.fillStyle=c.strokeStyle=ink;c.lineWidth=lw;path(t.fills,true);c.fill('evenodd');path(t.lines);c.stroke();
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
/* A page for the printer, at most A x B dots (or turned: B x A). Only the part with the drawing on it, as big as it fits; the little stars of the paper do not count,
   but where the sheet has room to spare next to the drawing they come along. The strokes are drawn anew at that size, so a small drawing is not blurry and its lines do not get fat. */
function sheet(t,w,h,s,A,B){
 let x0=w,y0=h,x1=0,y1=0;const at=(x,y)=>{if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y};
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)if(t.grey[i]<170)at(x,y);
 for(const L of[t.edges,t.lines])for(const P of L)for(let i=0;i<P.length;i+=2)at(P[i],P[i+1]);
 if(x1<x0){x0=y0=0;x1=w;y1=h}
 const m=3*s+Math.max(x1-x0,y1-y0)*.012;x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(w,x1+m);y1=Math.min(h,y1+m);
 if(x1-x0>y1-y0)[A,B]=[B,A];
 const k=Math.min(A/(x1-x0),B/(y1-y0)),ex=Math.min((A/k-x1+x0)/2,x0,w-x1),ey=Math.min((B/k-y1+y0)/2,y0,h-y1);x0-=ex;x1+=ex;y0-=ey;y1+=ey;
 const W=x1-x0,H=y1-y0,cv=document.createElement('canvas'),g=document.createElement('canvas');cv.width=Math.round(W*k);cv.height=Math.round(H*k);g.width=w;g.height=h;
 const q=g.getContext('2d'),im=q.createImageData(w,h),d=im.data;for(let i=0,j=0;i<t.grey.length;i++,j+=4){d[j]=d[j+1]=d[j+2]=t.grey[i];d[j+3]=255}q.putImageData(im,0,0);
 // the black areas are pixels: a little blur and a lot of contrast take the stairs off their edges
 const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.imageSmoothingQuality='high';if(k>1.2)c.filter='blur('+(.95*k).toFixed(2)+'px) contrast('+(1.9*k).toFixed(2)+')';c.drawImage(g,x0,y0,W,H,0,0,cv.width,cv.height);c.filter='none';
 c.translate(-x0*k,-y0*k);paint(c,t,k,Math.min(8,1.5*s*k),'#000');paint(c,{lines:t.edges,fills:[],stars:[]},k,Math.min(12,2.3*s*k),'#000'); // really black: a printer makes dots of dark grey
 cv.area=[x0,y0,W,H];return cv}
// the strokes of trace() on a canvas, for a stamp of radius r in the middle of it
function draw(cv,c,t,r){if(!t)return;const k=r/t.r;c.save();c.translate(cv.width/2+t.x*k,cv.height/2+t.y*k);paint(c,t,k,Math.max(1.15,Math.min(r*.021,1.4+r*.008)));c.restore()}
window.SD_COLORING={owners,trace,draw,grow,loops,level:2,make(px,w,h,o){
 const show=t=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d',{willReadFrequently:true});const im=c.createImageData(w,h),d=im.data;for(let i=0,k=0;i<t.grey.length;i++,k+=4){d[k]=d[k+1]=d[k+2]=t.grey[i];d[k+3]=255}c.putImageData(im,0,0);paint(c,t,1,1.5*(o.s||1));paint(c,{lines:t.edges,fills:[],stars:[]},1,2.3*(o.s||1));const r=c.getImageData(0,0,w,h);r.sheet=(A,B)=>sheet(t,w,h,o.s||1,A,B);return r},here=()=>show(page(px,w,h,o));
 return new Promise((res,rej)=>{let k;try{k=new Worker(src)}catch(e){try{res(here())}catch(x){rej(x)}return}
  const end=()=>k.terminate();
  k.onmessage=e=>{end();if(e.data.err)rej(new Error(e.data.err));else try{res(show(e.data.r))}catch(x){rej(x)}};
  k.onerror=()=>{end();try{res(here())}catch(x){rej(x)}};k.postMessage({px,w,h,o})})}};
})();
