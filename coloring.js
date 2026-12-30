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
/* Real edges. A glow or a cloud changes color all the time but has no edge, so what counts is the step: how much more the color changes right here than just before
   and behind. z: work at 1/z of the size. -> {G: the step at every spot, E: thin lines along the clear ones, K: their direction (0-3), A: the exact one (0-180 degrees), w, h} */
function steps(px,W,H,z,s){
 const w=W/z|0,h=H/z|0,N=w*h,a=Math.max(1,Math.round(2*s/z)),m=3*a+1,G=new Float32Array(N),K=new Uint8Array(N),A=new Uint8Array(N),D=[1,w+1,w,w-1],E=new Uint8Array(N),st=[],I=new Float32Array(N);
 for(let c=0;c<3;c++){if(z===1)for(let i=0;i<N;i++)I[i]=px[i*4+c];else for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){let t=0;for(let b=0;b<z;b++)for(let e=0,k=((y*z+b)*W+x*z)*4+c;e<z;e++,k+=4)t+=px[k];I[i]=t/z/z}
  const q=calm(I,w,h,2,160);
  for(let y=m;y<h-m;y++)for(let x=m;x<w-m;x++){const i=y*w+x;for(let k=0;k<4;k++){const d=D[k]*a,p=q[i+d],n=q[i-d],e=Math.abs(p-n);if(e<3||e<=G[i])continue;const v=e-.5*(Math.abs(q[i+3*d]-p)+Math.abs(n-q[i-3*d]));if(v>G[i]){G[i]=v;K[i]=k;A[i]=255}}}
  for(let i=0;i<N;i++)if(A[i]===255)A[i]=(Math.atan2(q[i+w]-q[i-w]+.5*(q[i+w+1]+q[i+w-1]-q[i-w+1]-q[i-w-1]),q[i+1]-q[i-1]+.5*(q[i+w+1]+q[i-w+1]-q[i+w-1]-q[i-w-1]))*180/Math.PI+360)%180|0}
 for(let y=m;y<h-m;y++)for(let x=m;x<w-m;x++){const i=y*w+x,g=G[i];if(g<10)continue;const d=D[K[i]];if(g>=G[i-d]&&g>G[i+d]){E[i]=1;if(g>=24){E[i]=2;st.push(i)}}}
 while(st.length){const i=st.pop();for(let y=-2;y<3;y++)for(let x=-2;x<3;x++){const q=i+y*w+x;if(E[q]===1){E[q]=2;st.push(q)}}}
 for(let i=0;i<N;i++)E[i]=E[i]===2?1:0;return{G,E,K,A,w,h}}
// the circle through a list of points: [x, y, radius, how far off the points are]
function circle(P,a,b){
 let n=0,x=0,y=0;for(let i=a;i<b;i+=2){x+=P[i];y+=P[i+1];n++}x/=n;y/=n;let uu=0,vv=0,uv=0,p=0,q=0;for(let i=a;i<b;i+=2){const u=P[i]-x,v=P[i+1]-y,k=u*u+v*v;uu+=u*u;vv+=v*v;uv+=u*v;p+=u*k;q+=v*k}
 const d=2*(uu*vv-uv*uv);if(Math.abs(d)<1e-6)return null;const X=(p*vv-q*uv)/d,Y=(q*uu-p*uv)/d,r=Math.sqrt(X*X+Y*Y+(uu+vv)/n);let e=0;for(let i=a;i<b;i+=2)e+=Math.abs(Math.hypot(P[i]-x-X,P[i+1]-y-Y)-r);return[x+X,y+Y,r,e/n]}
/* A stamp that was stretched is no longer round, but the page is told how it was stretched (matrix m): with that undone it is a circle again.
   So a circle here is {x, y, r, m, v}: m the stretch, v the way back, both undefined for a plain one */
const undo=([a,b,c,d])=>{const k=a*d-b*c;return[d/k,-b/k,-c/k,a/k]};
const rim=(c,t,u)=>{const X=Math.cos(t)*c.r*u,Y=Math.sin(t)*c.r*u,m=c.m;return m?[c.x+m[0]*X+m[1]*Y,c.y+m[2]*X+m[3]*Y]:[c.x+X,c.y+Y]};
// how far x,y is from its middle, as if it were not stretched
const deep=(c,x,y)=>{const X=x-c.x,Y=y-c.y,v=c.v;return v?Math.hypot(v[0]*X+v[1]*Y,v[2]*X+v[3]*Y):Math.hypot(X,Y)};
/* Suns, planets and moons are round, also where a neighbor hides a part of them or their edge drowns in a glow. Pieces of edge that lie on one circle become that circle.
   What it uses up is taken out of e.E -> [{x, y, r, arcs: [[from, to] angles that can be seen]}] */
function rounds(e,s,skip,oval){
 const{G,A,w,h}=e,out=[],none=new Uint8Array(w*h),least=11*s,L=strokes(Uint8Array.from(e.E),none,w,h,s,none),cand=[],first=Uint8Array.from(e.E);let E=e.E;
 for(const P of L)for(const len of[90,200,440,900])for(let a=0;a+44<=P.length;a+=len>>1){const b=Math.min(P.length,a+(len&~1)),c=circle(P,a,b);if(c&&c[3]<.55&&c[2]>least&&c[2]<Math.max(w,h)&&(b-a)/2>c[2]*.3)cand.push(c);if(b===P.length)break}
 // the same for stretched ones, near where such a stamp is
 for(const o of oval||[]){const v=undo(o.m);for(const P of L){const Q=new Array(P.length);for(let i=0;i<P.length;i+=2){Q[i]=v[0]*P[i]+v[1]*P[i+1];Q[i+1]=v[2]*P[i]+v[3]*P[i+1]}
  for(const len of[90,200,440,900])for(let a=0;a+44<=P.length;a+=len>>1){const b=Math.min(P.length,a+(len&~1)),k=a+b>>2<<1;if(P[k]>o.x&&P[k+1]>o.y&&P[k]<o.x+o.w&&P[k+1]<o.y+o.h){const c=circle(Q,a,b);if(c&&c[3]<.7&&c[2]>least&&c[2]<Math.max(o.w,o.h)&&(b-a)/2>c[2]*.25){const x=o.m[0]*c[0]+o.m[1]*c[1],y=o.m[2]*c[0]+o.m[3]*c[1];if(x>o.x&&y>o.y&&x<o.x+o.w&&y<o.y+o.h){c[0]=x;c[1]=y;c.m=o.m;c.v=v;cand.push(c)}}}if(b===P.length)break}}}
 // how much of it is there: for every few pixels along it 2 = an edge, 1 = a hint of one, 0 = nothing, -1 = off the paper or behind another one
 const look=(c,wide)=>{const n=Math.max(24,Math.round(c[2]*2.1)),V=new Int8Array(n),pts=[];let on=0,all=0;for(let i=0;i<n;i++){const t=i/n*2*Math.PI;let u=Math.cos(t),o=Math.sin(t),X=c[0]+u*c[2],Y=c[1]+o*c[2],T=t;if(c.m){const m=c.m,v=c.v,a=u,b=o;X=c[0]+(m[0]*a+m[1]*b)*c[2];Y=c[1]+(m[2]*a+m[3]*b)*c[2];u=v[0]*a+v[2]*b;o=v[1]*a+v[3]*b;const k=Math.hypot(u,o);u/=k;o/=k;T=Math.atan2(o,u)+2*Math.PI}let best=0;
   if(X<4||Y<4||X>w-5||Y>h-5){V[i]=-1;continue}const k=T*180/Math.PI%180;
   for(let d=-wide;d<=wide;d+=.7){const x=Math.round(X+u*d),y=Math.round(Y+o*d),j=y*w+x,q=Math.abs(A[j]-k),v=q>90?180-q:q;if(v>16)continue;if(E[j]){best=2;pts.push(x,y);break}if(G[j]>5)best=1}
   if(best<2&&out.some(q=>deep(q,X,Y)<q.r-3)){V[i]=-1;continue}V[i]=best;all++;if(best===2)on++;else if(best===1)on+=.35}
  return{V,on,all,cov:all?on/all:0,pts}};
 const again=(c,P)=>{if(!c.m)return circle(P,0,P.length);const m=c.m,v=c.v,Q=[];for(let i=0;i<P.length;i+=2)Q.push(v[0]*P[i]+v[1]*P[i+1],v[2]*P[i]+v[3]*P[i+1]);const n=circle(Q,0,Q.length);if(n){const[x,y]=n;n[0]=m[0]*x+m[1]*y;n[1]=m[2]*x+m[3]*y;n.m=m;n.v=v}return n};
 for(let k=0;k<400&&cand.length;k++){let best=null,m=0;for(let i=cand.length-1;i>=0;i--){const c=cand[i],q=c.rev===out.length&&c.l?c.l:c.l=look(c,1.5);c.rev=out.length;if(q.on<c[2]*.7||q.cov<.3){if(q.on<c[2]*.5)cand.splice(i,1);continue}const v=q.cov*Math.sqrt(q.on);if(v>m){m=v;best=c}}
  if(!best)break;cand.splice(cand.indexOf(best),1);let c=best;for(const t of[2.6,1.8]){const q=look(c,t),n=again(c,q.pts);if(!n||Math.abs(n[2]-c[2])>c[2]*.15+3)break;c=n}
  const q=look(c,1.8);if(q.cov<.42||q.on<c[2]*1.1||skip&&skip(c))continue;
  const C={x:c[0],y:c[1],r:c[2],m:c.m,v:c.v};out.push(C);
  // its own shaded rim gives a second line right inside
  const I=Math.max(4,Math.min(9*s,c[2]*.06)),O=4,R=c[2]+O;for(let y=Math.max(0,c[1]-R|0);y<Math.min(h,c[1]+R+1);y++)for(let x=Math.max(0,c[0]-R|0);x<Math.min(w,c[0]+R+1);x++){const D=deep(C,x,y),d=(D-c[2])*(C.m&&D?Math.hypot(x-c[0],y-c[1])/D:1);if(d>-I&&d<O)E[y*w+x]=0}}
 // visible parts: not where another one lies on top. Small gaps are closed, and all of them when most of it is there
 E=first;for(const c of out){c.arcs=[];const q=look(Object.assign([c.x,c.y,c.r],{m:c.m,v:c.v}),1.8),n=q.V.length,see=new Uint8Array(n),gap=q.cov>.5?n:n*.09;for(let i=0;i<n;i++)see[i]=q.V[i]>0?1:0;
  for(let i=0;i<n;i++){if(see[i]||!see[(i+n-1)%n])continue;let l=0;while(l<n&&!see[(i+l)%n])l++;for(let j=0;j<l;j++)if(q.V[(i+j)%n]===0?l<=gap:l<5)see[(i+j)%n]=1;i+=l}
  // a hint inside another circle is not enough: short bits there are only its texture
  const from=see.indexOf(0);if(from<0){c.arcs.push([0,2*Math.PI]);continue}
  for(let i=1;i<=n;i++){const a=(from+i)%n;if(!see[a])continue;let l=0;while(l<n&&see[(a+l)%n])l++;if(l>Math.max(6,n*.03))c.arcs.push([a/n*2*Math.PI,(a+l-1)/n*2*Math.PI]);i+=l}}
 return out}
/* A night sky poured with Fill would only eat ink: one big connected dark area along the edge of the page, a good part of it exactly one color. It turns into paper, together with what shows of it through a ring.
   dark: the dark pixels · crisp(i): is something much lighter close by · inside(i): is this a part of something round (its night side, no sky) · keep(i): surely no sky
   -> {off: the sky, lost: how many pixels, bulk: dark areas, mute: those of them that fade away and have no shape to ink} */
function skies(dark,w,h,s,crisp,px,inside,keep){
 const N=w*h,T=6*s,off=new Uint8Array(N),mute=new Uint8Array(N),dd=dist(dark,w,h),core=new Uint8Array(N),seen=new Uint8Array(N),q=new Int32Array(N),kept=[],P=new Uint32Array(px.buffer,px.byteOffset,N);let lost=0,sky=null;for(let i=0;i<N;i++)core[i]=dd[i]>T?1:0;
 const bulk=grow(core,w,h,T+1.5);for(let i=0;i<N;i++)if(!dark[i])bulk[i]=0;
 const far=i=>Math.abs(px[i*4]-sky[0])+Math.abs(px[i*4+1]-sky[1])+Math.abs(px[i*4+2]-sky[2]),clear=L=>{for(const p of L)if(!inside(p)&&!keep(p)){off[p]=1;bulk[p]=0}};
 for(let i=0;i<N;i++){if(!bulk[i]||seen[i])continue;let a=0,b=0,rim=0,on=0;q[b++]=i;seen[i]=1;
  while(a<b){const p=q[a++],x=p%w;for(let d=0;d<4;d++){const r=d===0?(x?p-1:-1):d===1?(x<w-1?p+1:-1):d===2?p-w:p+w;if(r<0||r>=N)continue;if(bulk[r]){if(!seen[r]){seen[r]=1;q[b++]=r}}else{rim++;if(crisp(p))on++}}}
  const L=q.slice(0,b);if(on<rim*.7)for(const p of L)mute[p]=1;
  let edge=0;for(const p of L)if(p<w||p>=N-w||p%w===0||p%w===w-1)edge++;
  if(b>N*.12&&edge>(w+h)*.16){const m=new Map();for(let k=0;k<b;k+=7)m.set(P[L[k]],(m.get(P[L[k]])||0)+1);let c=0,n=0;for(const[v,t]of m)if(t>n){n=t;c=v}if(n*7>b*.1){sky=[c&255,c>>8&255,c>>16&255];lost+=b;clear(L);continue}}
  kept.push(L)}
 if(sky){for(const L of kept){let t=0;for(const p of L)t+=far(p);if(t<L.length*110)clear(L)}
  const near=grow(off,w,h,5*s);for(let i=0;i<N;i++)if(near[i]&&dark[i]&&!bulk[i]&&!inside(i)&&!keep(i)&&far(i)<75)off[i]=1}
 return{off,lost,bulk,mute,sky}}
/* A whole drawing as a coloring page, the way someone would ink it by hand. Only black and white. Every stamp has a clear outline of its own.
   Drawn stamps keep their own lines; photos are drawn with a pen (pen); faces stay as they are, in black and white.
   o.own: who drew which pixel (owners), if known, o.size: how big each step was, and o.kind: what kind of thing it has painted -> {grey: the page without the new lines, edges: outlines, lines: thinner ones inside, stars} */
function page(px,w,h,o){
 const N=w*h,s=o.s||1,bg=o.bg,n=o.n,fg=new Uint8Array(N),same=new Uint8Array(N),R=k=>Math.max(1,Math.round(k*s)),clamp=v=>v<0?0:v>1?1:v;
 // 1. drawing or bare paper (what a step has painted is drawing, even black fur on a night sky), and how light every spot is. Strong colors count as light: they are there to be colored in
 let pl=0;for(let i=0;i<n*n;i++)pl+=bg[i*4]*.3+bg[i*4+1]*.59+bg[i*4+2]*.11;
 const P32=new Uint32Array(px.buffer,px.byteOffset,N),T32=new Uint32Array(new Uint8ClampedArray(bg).buffer);for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)same[i]=P32[i]===T32[(y%n)*n+x%n]?1:0;
 const dim=new Uint8Array(N);let dk0=0;for(let i=0;i<N;i++){const k=i*4,r=px[k],g=px[k+1],b=px[k+2];if(!same[i]&&Math.max(r*.3+g*.59+b*.11,.8*Math.max(r,g,b))<92){dim[i]=1;if(!o.kind||!o.own||!o.own[i]||o.kind[o.own[i]-1]===3)dk0++}} // dk0: dark paint that is no stamp
 // nothing in it that glows and no sky: then there is no need to look for real edges and circles
 const plain=!!o.own&&!!o.kind&&dk0<N*.12&&o.kind.every(k=>k===0||k===3);
 const z=Math.max(1,Math.round(1.8*s)),ew=w/z|0,eh=h/z|0,ed=plain?{E:new Uint8Array(ew*eh)}:steps(px,w,h,z,s),hd=new Uint8Array(ew*eh);if(!plain)for(let y=0,i=0;y<eh;y++)for(let x=0;x<ew;x++,i++)hd[i]=ed.G[i]>6||x<6||y<6||x>ew-7||y>eh-7?1:0; // no edges are known right at the border of the picture
 const hg=plain?hd:grow(hd,ew,eh,2),cell=i=>Math.min(eh-1,(i/w|0)/z|0)*ew+Math.min(ew-1,i%w/z|0),hard=plain?()=>true:i=>hg[cell(i)];
 const h2=new Uint8Array(ew*eh);if(!plain)for(let i=0;i<h2.length;i++)h2[i]=ed.G[i]>20?1:0;const hg2=plain?h2:grow(h2,ew,eh,1.5);
 const bs=R(3),mw=Math.ceil(w/bs),mh=Math.ceil(h/bs),top=new Uint8Array(mw*mh);for(let y=0,i=0;y<h;y++)for(let x=0,m=(y/bs|0)*mw;x<w;x++,i++){const k=i*4,v=Math.max(px[k],px[k+1],px[k+2]),j=m+(x/bs|0);if(v>top[j])top[j]=v}
 const crisp=i=>{const x=i%w/bs|0,y=(i/w|0)/bs|0,v=Math.max(px[i*4],px[i*4+1],px[i*4+2])+60;for(let b=Math.max(0,y-1);b<=Math.min(mh-1,y+1);b++)for(let a=Math.max(0,x-1);a<=Math.min(mw-1,x+1);a++)if(top[b*mw+a]>v)return true;return false};
 // eyes and teeth: pure white with a dark line around. They keep their shape whatever is behind them, and no other line goes through them
 const eyes=new Uint8Array(N);if(!plain){const wt=new Uint8Array(N),seen=new Uint8Array(N),st=[];for(let i=0;i<N;i++)wt[i]=px[i*4]>250&&px[i*4+1]>250&&px[i*4+2]>250?1:0;
  const out=i=>Math.abs(px[i*4]-27)+Math.abs(px[i*4+1]-31)+Math.abs(px[i*4+2]-59)<60;
  for(let i=0;i<N;i++){if(!wt[i]||seen[i])continue;const L=[];let X=0,Y=0,rim=0,on=0;st.push(i);seen[i]=1;while(st.length){const p=st.pop(),x=p%w;L.push(p);X+=x;Y+=p/w|0;for(const q of[x?p-1:p,x<w-1?p+1:p,p-w,p+w])if(q>=0&&q<N&&wt[q]&&!seen[q]){seen[q]=1;st.push(q)}}
   if(L.length<14*s*s||L.length>N*.01)continue;X/=L.length;Y/=L.length;
   for(const p of L){const x=p%w,y=p/w|0;for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1]]){if(a*(x-X)+b*(y-Y)<=0||wt[p+a+b*w])continue;rim++;for(let k=1;k<=3.5*s;k++){const A=x+a*k,B=y+b*k;if(A>=0&&B>=0&&A<w&&B<h&&out(B*w+A)){on++;break}}}}
   if(on>rim*.5)for(const p of L)eyes[p]=1}
  sweep(eyes,w,h,Math.round(1500*s*s),0)}
 const ring=plain?eyes:grow(eyes,w,h,2*s),around=plain?eyes:grow(eyes,w,h,5*s);
 let balls=plain?[]:rounds(ed,s/z,c=>eyes[Math.min(h-1,c[1]*z|0)*w+Math.min(w-1,c[0]*z|0)],(o.oval||[]).map(q=>({m:q.m,x:q.x/z,y:q.y/z,w:q.w/z,h:q.h/z})));
 const disc=new Uint8Array(ew*eh);for(const c of balls){const Q=c.r-1;if(c.m){for(let y=Math.max(0,Math.ceil(c.y-Q));y<=Math.min(eh-1,c.y+Q);y++)for(let x=Math.max(0,Math.ceil(c.x-Q));x<=Math.min(ew-1,c.x+Q);x++)if(deep(c,x,y)<=Q)disc[y*ew+x]=1;continue}for(let y=Math.max(0,Math.ceil(c.y-Q));y<=Math.min(eh-1,c.y+Q);y++){const m=Math.sqrt(Math.max(0,Q*Q-(y-c.y)**2));disc.fill(1,y*ew+Math.max(0,Math.ceil(c.x-m)),y*ew+Math.min(ew,Math.floor(c.x+m)+1))}}
 const sky=plain?{off:new Uint8Array(N),bulk:new Uint8Array(N),mute:new Uint8Array(N),lost:0}:skies(dim,w,h,s,crisp,px,i=>disc[cell(i)],i=>o.own&&o.kind&&o.own[i]&&o.kind[o.own[i]-1]===0),dusk=pl/(n*n)<110,night=dusk||sky.lost>N*.2,soft=night?0:24;
 let V=new Float32Array(N),Y=new Float32Array(N);
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const c=T32[(y%n)*n+x%n],k=i*4,r=px[k],g=px[k+1],b=px[k+2],far=Math.abs(r-(c&255))+Math.abs(g-(c>>8&255))+Math.abs(b-(c>>16&255));const u=o.own&&o.own[i],kd=u&&o.kind?o.kind[u-1]:0,glow=kd===1||kd===2;fg[i]=ring[i]||!sky.off[i]&&(glow?far>(dusk?75:54)||disc[cell(i)]:far>54||far>soft&&u)?1:0;same[i]=far<9?1:0;Y[i]=r*.3+g*.59+b*.11;V[i]=Math.max(Y[i],.8*Math.max(r,g,b))}
 let f=grow(fg,w,h,1.6*s);{const z=new Uint8Array(N);for(let i=0;i<N;i++)z[i]=f[i]?0:1;const g=grow(z,w,h,1.6*s);for(let i=0;i<N;i++)f[i]=g[i]?0:1}
 sweep(f,w,h,40*s*s,0);sweep(f,w,h,14*s*s,1);
 // white fur on cream paper is not a hole in the animal: a patch of 'paper' is only paper if a good part of it is exactly that. Nor is the white-hot spot of a sun, which has no edge around it
 {const seen=new Uint8Array(N),q=new Int32Array(N);for(let i=0;i<N;i++){if(fg[i]||seen[i])continue;let a=0,b=0,m=0,rim=0,on=0;q[b++]=i;seen[i]=1;
  while(a<b){const p=q[a++],x=p%w;m+=same[p]|sky.off[p];if(x&&fg[p-1]||x<w-1&&fg[p+1]||p>=w&&fg[p-w]||p<N-w&&fg[p+w]){rim++;if(hard(p))on++}if(x&&!fg[p-1]&&!seen[p-1]){seen[p-1]=1;q[b++]=p-1}if(x<w-1&&!fg[p+1]&&!seen[p+1]){seen[p+1]=1;q[b++]=p+1}if(p>=w&&!fg[p-w]&&!seen[p-w]){seen[p-w]=1;q[b++]=p-w}if(p<N-w&&!fg[p+w]&&!seen[p+w]){seen[p+w]=1;q[b++]=p+w}}
  if(m<b*.3||b<N*.02&&on<rim*.4)for(let k=0;k<b;k++)f[q[k]]=fg[q[k]]=1}}
 for(let i=0;i<N;i++)if(!fg[i])V[i]=Y[i]=255;
 const inner=dist(f,w,h),big=new Uint8Array(N);for(let i=0;i<N;i++)big[i]=inner[i]>3.1*s?1:0;const body=grow(big,w,h,3.9*s); // body: not just a thin line
 // on dark paper the soft rim of everything is dark too: it takes the lightness from just inside
 if(night){const ring=[];for(let i=w+1;i<N-w-1;i++)if(f[i]&&body[i]&&inner[i]<=2.3*s)ring.push(i);ring.sort((a,b)=>inner[b]-inner[a]);
  for(const i of ring){let a=0,b=0,m=0;for(const q of[i-1,i+1,i-w,i+w,i-w-1,i-w+1,i+w-1,i+w+1])if(inner[q]>inner[i]){a+=V[q];b+=Y[q];m++}if(m){V[i]=a/m;Y[i]=b/m}}}
 // 2. the stamps: 1 + the number of the step; 0 = paper. Bits that stick out between others go to their neighbour
 const reg=new Uint16Array(N);for(let i=0;i<N;i++)if(f[i])reg[i]=1+(o.own?o.own[i]:0);tidy(reg,w,h,()=>240*s*s,0);
 const wide=blur(Float32Array.from(V),w,h,R(5)),info=new Map();
 // what each one is: its box, its size, how much of it has the grain of a photo, and whether it is all one color
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,k=reg[i];if(!k)continue;let t=info.get(k);if(!t)info.set(k,t={k,x0:x,x1:x,y0:y,y1:y,a:0,g:0,c:0,m:[0,0,0],d:0,e:0,v:0});
  if(x<t.x0)t.x0=x;if(x>t.x1)t.x1=x;if(y>t.y1)t.y1=y;t.a++;t.m[0]+=px[i*4];t.m[1]+=px[i*4+1];t.m[2]+=px[i*4+2];
  if(inner[i]>3*s){const d=Math.abs(Y[i]*4-Y[i-1]-Y[i+1]-Y[i-w]-Y[i+w])/4;if(d<12){t.c++;if(P32[i]===P32[i+1]&&P32[i]===P32[i+w])t.e++;if(V[i]>48&&V[i]<244){t.v++;if(d>1.2)t.g++}}}}
 // a photo hardly ever has two equal pixels side by side, and it has grain: a lot when it was made smaller, less when it is big (measured on all stamps)
 const usual=o.size&&o.size.length>4?o.size.slice().sort((a,b)=>a-b)[o.size.length>>1]:520*s; // for stamps older than the history
 for(const t of info.values()){t.m=t.m.map(v=>v/t.a);t.z=o.size&&o.size[t.k-2]<Math.max(w,h)*.98?o.size[t.k-2]:Math.min(usual,Math.max(t.x1-t.x0,t.y1-t.y0));t.shade=t.c>60*s*s&&t.e<t.c*.21;t.photo=t.shade&&t.g>t.v*Math.min(.33,Math.max(.09,.33-(t.z-130)*.0008))}
 for(let i=0;i<N;i++){const t=reg[i]&&info.get(reg[i]);if(t&&Math.abs(px[i*4]-t.m[0])+Math.abs(px[i*4+1]-t.m[1])+Math.abs(px[i*4+2]-t.m[2])<40)t.d++}
 for(const t of info.values())t.flat=t.d>t.a*.85;
 /* Glowing things (stars, nebulae, planets with air) blend into what is behind them, so who drew a pixel does not say where they end. The real edges do.
    soft: most of its border is no edge at all. hard(i): is there an edge right here? */
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const i=y*w+x,a=reg[i];for(const q of[i+1,i+w]){const b=reg[q];if(a===b)continue;const v=hard(i);for(const k of[a,b]){const t=k&&info.get(k);if(t){t.rim=(t.rim||0)+1;if(!v){t.off=(t.off||0)+1;const u=(k===a?i:q)*4,c=((y%n)*n+x%n)*4;if(px[u]>bg[c]-5&&px[u+1]>bg[c+1]-5&&px[u+2]>bg[c+2]-5)t.up=(t.up||0)+1}}}}}
 // space: glowing and round things. New drawings know which stamps these are (o.kind: 1 = this, 2 = a galaxy or nebula: glows but has a shape of its own, 0 = another stamp, 3 = no stamp); in older ones it shows: a photo, and a good part of its border is no edge (on dark paper that is true for black fur as well, but light only adds: a glow is never darker than the paper), or it fills a circle
 for(const t of info.values()){const k=o.kind&&t.k>1?o.kind[t.k-2]:undefined;t.space=k===1||k===undefined&&!t.flat&&(t.shade&&t.off>t.rim*.12&&(!dusk||t.up>t.off*.8)||sky.lost>0&&t.e<t.c*.21&&t.g>t.v*.13&&(t.g<t.v*.6||t.k===1));t.sure=k!==undefined}
 const spot=(c,q,u)=>{const[X,Y]=rim(c,q,u),x=Math.round(X*z),y=Math.round(Y*z);return x>=0&&y>=0&&x<w&&y<h?info.get(reg[y*w+x]):undefined};
 const most=c=>{const m=new Map();let n=0;for(const u of[.45,.75,.93])for(let q=0;q<6.28;q+=.2){const t=spot(c,q,u);if(t){n++;m.set(t,(m.get(t)||0)+1)}}let b=null,v=0;for(const[t,k]of m)if(k>v){v=k;b=t}return[b,v/(n||1),m,n]};
 for(const c of balls){const[t,v]=most(c),A=Math.PI*(c.r*z)**2*(c.m?Math.abs(c.m[0]*c.m[3]-c.m[1]*c.m[2]):1);if(t&&t.k>1&&!t.sure&&!t.flat&&(sky.lost||t.photo&&(dusk||t.off>t.rim*.02))&&v>.6&&t.a>A*.4&&t.a<A*2.2)t.space=true}
 balls=balls.filter(c=>{const[,,m,n]=most(c);let k=0;for(const[t,q]of m)if(t.space||t.k===1&&t.photo)k+=q;return k>n*.6});
 const near=new Uint8Array(ew*eh);for(const c of balls)for(const[a,b]of c.arcs)for(let t=a;t<=b;t+=.7/c.r){const[X,Y]=rim(c,t,1),x=Math.round(X),y=Math.round(Y);if(x>=0&&y>=0&&x<ew&&y<eh)near[y*ew+x]=1}
 const nearBall=grow(near,ew,eh,Math.max(2,5*s/z)),atBall=i=>nearBall[cell(i)];
 const aura=new Uint8Array(ew*eh);for(const c of balls){const Q=c.r*1.5;for(let y=Math.max(0,c.y-Q|0);y<Math.min(eh,c.y+Q);y++)for(let x=Math.max(0,c.x-Q|0);x<Math.min(ew,c.x+Q);x++)if((x-c.x)**2+(y-c.y)**2<Q*Q)aura[y*ew+x]=1}
 // is this spot a part of something glowing or round? Everything without a history is one thing, so there only what is round and its glow counts
 const sp=i=>{const t=info.get(reg[i]);return!!t&&(t.space||t.k===1&&t.photo&&aura[cell(i)]===1)};
 // 3. faces on photos were drawn: their dark blue ink and their pure white are easy to tell from fur
 const drawn=new Uint8Array(N),white=new Uint8Array(N),dk=i=>Math.abs(px[i*4]-27)+Math.abs(px[i*4+1]-31)+Math.abs(px[i*4+2]-59);
 for(let i=0;i<N;i++)if(reg[i]&&(info.get(reg[i]).photo||sp(i))){if(dk(i)<16){if(!sky.off[i])drawn[i]=1}else if(px[i*4]>251&&px[i*4+1]>251&&px[i*4+2]>251)white[i]=1}
 // ink is exactly that blue, except along its rim. The night side of a blue planet only comes close to it
 {const seen=new Uint8Array(N),q=new Int32Array(N);for(let i=0;i<N;i++){if(!drawn[i]||seen[i])continue;let a=0,b=0,m=0;q[b++]=i;seen[i]=1;
  while(a<b){const p=q[a++],x=p%w;if(dk(p)<4)m++;if(x&&drawn[p-1]&&!seen[p-1]){seen[p-1]=1;q[b++]=p-1}if(x<w-1&&drawn[p+1]&&!seen[p+1]){seen[p+1]=1;q[b++]=p+1}if(p>=w&&drawn[p-w]&&!seen[p-w]){seen[p-w]=1;q[b++]=p-w}if(p<N-w&&drawn[p+w]&&!seen[p+w]){seen[p+w]=1;q[b++]=p+w}}
  if(m<b*.15)for(let k=0;k<b;k++)drawn[q[k]]=0}}
 sweep(drawn,w,h,Math.round(9*s*s),1);sweep(white,w,h,Math.round(14*s*s),1);
 const inFace=Uint8Array.from(drawn);sweep(inFace,w,h,Math.round(1500*s*s),0);const nearDrawn=grow(drawn,w,h,1.6*s),rimD=grow(drawn,w,h,1.1),face=grow(drawn,w,h,4*s);for(let i=0;i<N;i++)if(white[i])face[i]=1;
 // 4. ink. Drawn things: their dark lines and areas, black or white and nothing between. Photos: the pen, and the face as it is
 const grey=new Uint8Array(N).fill(255),ink=new Uint8Array(N),curves=[],put=(i,b)=>{if(b>.4)ink[i]=1;grey[i]=255-b*232};
 for(let i=0;i<N;i++){if(!reg[i])continue;let b=0;const t=info.get(reg[i]);if(sp(i)){if(eyes[i]||inFace[i])b=clamp((92-V[i])/26*5-2);else if(ring[i]&&V[i]<130)b=1;else if(rimD[i]&&!white[i])b=clamp(1.25-dk(i)/130);else if(sky.bulk[i]&&!sky.mute[i])b=1}
  else if(t.photo){if(face[i]&&!white[i])b=clamp(1.25-dk(i)/130)}
  else{const k=1-(V[i]+6)/(wide[i]+6),p=clamp((k-.16)/.3)*clamp((200-V[i])/70);b=clamp((Math.max(clamp((92-V[i])/26),p*p*(3-2*p))-.5)*5+.5);
   if(!body[i]){const q=((i/w|0)%n*n+i%w%n)*4;b=Math.max(b,clamp((Math.abs(px[i*4]-bg[q])+Math.abs(px[i*4+1]-bg[q+1])+Math.abs(px[i*4+2]-bg[q+2]))/200))}} // a thin line of any color is a line
  put(i,b)}
 for(const t of info.values())if(t.photo&&!t.space){if(t.a>t.z*t.z*.03)pen(px,w,t,t.k>1?i=>reg[i]===t.k&&!face[i]:i=>reg[i]===1&&!face[i]&&!sp(i),Math.max(.8*s,t.z/215),1.7*s,put).forEach(L=>curves.push(L))}
 // white lines on a dark animal (its brows, its mouth) are black where the page is white
 {const wd=dist(white,w,h),seen=new Uint8Array(N),st=[];for(let i=0;i<N;i++){if(!white[i]||seen[i]||ring[i]&&sp(i))continue;const L=[];let m=0,dn=0,so=0;st.push(i);seen[i]=1;while(st.length){const p=st.pop();L.push(p);if(wd[p]>m)m=wd[p];for(const q of[p-1,p+1,p-w,p+w]){if(q<0||q>=N)continue;if(white[q]){if(!seen[q]){seen[q]=1;st.push(q)}}else{if(drawn[q]||nearDrawn[q])dn++;if(ink[q]&&!nearDrawn[q])so++}}}
  if(!dn&&m<4*s&&so<L.length*.2&&L.length>30*s*s)for(const p of L){grey[p]=23;ink[p]=1}}}
 // 5. lines between two colors of a drawn stamp that have no line yet
 const line=new Uint8Array(N),nearInk=grow(ink,w,h,2.6*s);
 
 const G=new Float32Array(N),A=new Uint8Array(N),E=new Uint8Array(N),st=[],OFF=[1,w+1,w,w-1];
 for(let c=0;c<3;c++){const a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=f[i]?px[i*4+c]:255;const q=calm(a,w,h,R(3),700);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,X=q[i+1]-q[i-1],Z=q[i+w]-q[i-w],m=X*X+Z*Z;if(m>G[i]){G[i]=m;const t=Math.abs(Z)/(Math.abs(X)+1e-6);A[i]=t<.414?0:t>2.414?2:X*Z>0?1:3}}}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,g=Math.sqrt(G[i])*s;if(g<10||!reg[i]||nearInk[i])continue;if(sp(i)){if(face[i]||!hard(i)||atBall(i))continue}else if(inner[i]<2.6*s||info.get(reg[i])&&info.get(reg[i]).photo)continue;const q=OFF[A[i]];if(G[i]>=G[i-q]&&G[i]>G[i+q]){E[i]=1;if(g>=30){E[i]=2;st.push(i)}}}
 while(st.length){const i=st.pop();for(const q of[1,-1,w,-w,w+1,w-1,-w+1,-w-1])if(E[i+q]===1){E[i+q]=2;st.push(i+q)}}
 for(let i=0;i<N;i++)E[i]=E[i]===2?1:0;{const d=blur(Float32Array.from(E),w,h,R(8));for(let i=0;i<N;i++)if(E[i]&&d[i]>.15&&sp(i))E[i]=0}sweep(E,w,h,Math.round(20*s),1);{const g=grow(E,w,h,1);for(let i=0;i<N;i++)if(g[i])line[i]=1}
 // 6. outlines: around everything, and between two stamps wherever they meet. Strokes of one color do not cut each other up
 const edge=new Uint8Array(N),close=grow(ink,w,h,1.5*s);
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const i=y*w+x;for(const q of[i+1,i+w]){const a=reg[i],b=reg[q];if(a===b||!a||!b)continue;const S=info.get(a),U=info.get(b);if(!S||!U||(S.space||U.space)&&(!(S.space&&U.space?hg2[cell(i)]:hard(i))||atBall(i)))continue;if((S.flat||U.flat)&&(close[i]||(S.flat&&U.flat&&Math.abs(S.m[0]-U.m[0])+Math.abs(S.m[1]-U.m[1])+Math.abs(S.m[2]-U.m[2])<30)))continue;edge[i]=1}}
 for(let i=0;i<N;i++)if(f[i]&&inner[i]<=1.7*s&&body[i]&&(night||!close[i])&&(!sp(i)||hg2[cell(i)]&&!atBall(i)))edge[i]=1;
 for(let i=0;i<N;i++)if((ring[i]||inFace[i]||around[i])&&sp(i))edge[i]=line[i]=0;
 sweep(edge,w,h,Math.round(12*s*s),1);{const g=grow(edge,w,h,2.2*s);for(let i=0;i<N;i++)if(g[i])line[i]=0}sweep(line,w,h,Math.round(16*s),1);
 // the edges that nothing has drawn yet: rings, bands, spots. Where they crowd together it is only texture
 const none=new Uint8Array(N),E2=ed.E;let rest=[];if(!plain){const crowd=blur(Float32Array.from(E2),ew,eh,Math.max(2,Math.round(7*s/z))),taken=new Uint8Array(ew*eh);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(edge[i]||line[i]||ink[i]||face[i]||around[i]||!sp(i))taken[Math.min(eh-1,y/z|0)*ew+Math.min(ew-1,x/z|0)]=1}
 const tk=grow(taken,ew,eh,2.5*s/z);for(let i=0;i<E2.length;i++)if(E2[i]&&(tk[i]||nearBall[i]||crowd[i]>.17))E2[i]=0;sweep(E2,ew,eh,Math.round(34*s/z),1);
 const e0=new Uint8Array(ew*eh);rest=strokes(E2,e0,ew,eh,s/z,e0).map(P=>P.map(v=>v*z))}
 const arcs=[];for(const c of balls)for(const[a,b]of c.arcs){const P=[],n=Math.max(8,Math.ceil((b-a)*c.r*z/4));for(let k=0;k<=n;k++){const[X,Y]=rim(c,a+(b-a)*k/n,1);P.push((X+.5)*z,(Y+.5)*z)}arcs.push(P)}
 const clear=(L,ball)=>{const out=[];for(const P of L){let a=0;for(let k=0;k<=P.length;k+=2){const i=k<P.length?Math.min(h-1,Math.max(0,P[k+1]|0))*w+Math.min(w-1,Math.max(0,P[k]|0)):-1;if(i<0||(ring[i]||inFace[i])&&sp(i)||ball&&reg[i]&&!sp(i)){if(k-a>=6)out.push(a||k<P.length?P.slice(a,k):P);a=k+2}}}return out};
 const inside=clear(strokes(line,none,w,h,s,none)),long=P=>P.length>260*s&&sp(Math.min(h-1,P[P.length>>1|1]|0)*w+Math.min(w-1,P[(P.length>>1|1)-1]|0));
 return{grey,edges:strokes(edge,none,w,h,s,none).concat(clear(arcs,true),inside.filter(long)),lines:inside.filter(P=>!long(P)).concat(curves,clear(rest)),fills:[],stars:o.stars&&o.stars.length?freeStars(f,w,h,o,s):[]}}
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
