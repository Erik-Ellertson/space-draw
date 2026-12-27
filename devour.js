/* Scribble Space hungry black hole ("Swallow"): the whole picture is cut into jagged pieces that all feel the pull.
   - Outside the ring the pieces hang together and creep closer, weaker with the square of the distance, like real gravity.
   - A piece that reaches the ring breaks off, shows space behind it, falls straight in faster and faster, gets stretched long and thin,
     shrinks and is gone. Nothing comes back. Some pieces break into shards, some are ground to dust, right away or on the way down.
   Drawn with WebGL on a canvas of its own (one textured triangle mesh). Without WebGL the same pieces are drawn with plain canvas, in bigger chunks.

   const h=SD_DEVOUR.start({w,h,img,bgPx,bgN,R,dark,detail}); every frame h.tick(dt,x,y,ramp,R): R is the size of the ring now, it may grow,
   and h.ate() tells how much ink (in full pixels, paper does not count) went down since the last time you asked; at the end h.finish(ctx) paints what is left
   onto ctx, and h.fall(dt) (until it returns false) lets the loose pieces drop in afterwards. h.canvas is what to show. */
(function(){
const VS='attribute vec2 p,t;attribute vec3 e;uniform vec2 s;varying vec2 v;varying vec3 q;void main(){v=t;q=e;gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,0,1);}';
// q.x: distance from the rim of a piece, q.y: how solid (loose pieces fade out when the hole is let go), q.z: how bright (it glows as it falls in)
const FS='precision mediump float;varying vec2 v;varying vec3 q;uniform sampler2D ink,pic;uniform float m;void main(){if(m<.5){gl_FragColor=texture2D(ink,v);return;}vec4 c=texture2D(pic,v);float r=smoothstep(0.,.16,q.x);vec3 k=mix(c.rgb*.35+vec3(.16,.17,.3),c.rgb*1.04+.015,r);k=mix(k,vec3(1.,.62,.25),q.z*.55);gl_FragColor=vec4(k,1.)*q.y;}';
// space behind the pieces, inside the ring: dark, a few stars, soft edge
const BV='attribute vec2 p;varying vec2 u,w;uniform vec2 s;uniform vec3 h;void main(){u=p;vec2 a=h.xy+p*h.z;w=a/17.;gl_Position=vec4(a.x/s.x*2.-1.,1.-a.y/s.y*2.,0,1);}';
const BF='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 u,w;uniform float a;float n(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}void main(){float d=length(u);if(d>1.)discard;vec2 g=w;vec2 c=floor(g);float r=n(c);vec2 o=vec2(n(c+3.1),n(c+7.7))*.7+.15;float st=r>.86?smoothstep(.13,.02,length(fract(g)-o)):0.;float f=(1.-smoothstep(.9,1.,d))*a;gl_FragColor=vec4((vec3(.012,.014,.05)+st*vec3(.8,.85,1.))*f,f);}';
let G=null,dead=false;
function gl0(){
 if(G||dead)return G;
 try{const cv=document.createElement('canvas'),gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});if(!gl)throw 0;
  const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link: '+gl.getProgramInfoLog(p));return p};
  const A=prog(VS,FS),B=prog(BV,BF),tex=[gl.createTexture(),gl.createTexture()];
  G={cv,gl,A,B,tex,vb:gl.createBuffer(),ib:gl.createBuffer(),ib2:gl.createBuffer(),qb:gl.createBuffer(),max:gl.getParameter(gl.MAX_TEXTURE_SIZE),
   a:{p:gl.getAttribLocation(A,'p'),t:gl.getAttribLocation(A,'t'),e:gl.getAttribLocation(A,'e'),s:gl.getUniformLocation(A,'s'),m:gl.getUniformLocation(A,'m'),ink:gl.getUniformLocation(A,'ink'),pic:gl.getUniformLocation(A,'pic')},
   b:{p:gl.getAttribLocation(B,'p'),s:gl.getUniformLocation(B,'s'),h:gl.getUniformLocation(B,'h'),a:gl.getUniformLocation(B,'a')}};
  gl.bindBuffer(gl.ARRAY_BUFFER,G.qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  cv.addEventListener('webglcontextlost',()=>{G=null});
 }catch(e){G=null;dead=true;console.warn('black hole: no WebGL, using plain canvas.',e&&e.message||e)}
 return G}
/* the drawing without its paper: see-through where it matches the background, so what is pulled along is the ink and not the stars.
   Laid back over the background it gives exactly the old picture. */
function inkOf(img,bp,bn){
 const s=img.data,W=img.width,H=img.height,o=new ImageData(W,H),d=o.data;
 for(let y=0,i=0;y<H;y++){const row=(y%bn)*bn;for(let x=0;x<W;x++,i+=4){const t=(row+x%bn)*4,b0=bp[t],b1=bp[t+1],b2=bp[t+2],a0=s[i]-b0,a1=s[i+1]-b1,a2=s[i+2]-b2,df=(a0<0?-a0:a0)+(a1<0?-a1:a1)+(a2<0?-a2:a2);
  if(df<=7)continue;if(df>=90){d[i]=s[i];d[i+1]=s[i+1];d[i+2]=s[i+2];d[i+3]=255;continue}
  let a=df/90; // half-tone edge: the least see-through amount that still has a real colour
  for(let k=0;k<3;k++){const q=k===0?a0:k===1?a1:a2,b=k===0?b0:k===1?b1:b2,n=q>0?q/(255-b):q<0?-q/b:0;if(n>a)a=n}
  if(a>1)a=1;d[i]=b0+a0/a;d[i+1]=b1+a1/a;d[i+2]=b2+a2/a;d[i+3]=a*255+.5}}
 return o}

function start(o){
 const W=o.w,H=o.h,g=gl0(),use=g&&W<=g.max&&H<=g.max?g:null,lim=use?[1500,3200,6000][o.detail]:420;
 // ---- the jagged net: shaky corners, and a kink in the middle of every edge. Neighbours share them, so nothing gaps until it breaks
 const cell=Math.max(o.R/4.2,Math.sqrt(W*H/lim)),nx=Math.max(2,Math.ceil(W/cell)),ny=Math.max(2,Math.ceil(H/cell)),cw=W/nx,ch=H/ny,NV=(nx+1)*(ny+1)+nx*(ny+1)+(nx+1)*ny,sx=new Float32Array(NV),sy=new Float32Array(NV),rnd=a=>(Math.random()*2-1)*a;
 const vi=(i,j)=>j*(nx+1)+i,hi=(i,j)=>(nx+1)*(ny+1)+j*nx+i,wi=(i,j)=>(nx+1)*(ny+1)+nx*(ny+1)+j*(nx+1)+i;
 // columns and rows of uneven width, so no two pieces are the same size
 const lines=(n,size)=>{const w=Array.from({length:n},()=>.55+Math.random()*.95),t=w.reduce((a,b)=>a+b,0),o=[0];for(const v of w)o.push(o[o.length-1]+v/t*size);return o},gx=lines(nx,W),gy=lines(ny,H),gap=(g,i)=>Math.min(g[i]-g[i-1],g[i+1]-g[i]);
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const k=vi(i,j);sx[k]=i===0?0:i===nx?W:gx[i]+rnd(.36)*gap(gx,i);sy[k]=j===0?0:j===ny?H:gy[j]+rnd(.36)*gap(gy,j)}
 for(let j=0;j<=ny;j++)for(let i=0;i<nx;i++){const a=vi(i,j),b=vi(i+1,j),k=hi(i,j);sx[k]=(sx[a]+sx[b])/2+rnd(.1)*(gx[i+1]-gx[i]);sy[k]=(sy[a]+sy[b])/2+(j===0||j===ny?0:rnd(.2)*gap(gy,j))}
 for(let j=0;j<ny;j++)for(let i=0;i<=nx;i++){const a=vi(i,j),b=vi(i,j+1),k=wi(i,j);sx[k]=(sx[a]+sx[b])/2+(i===0||i===nx?0:rnd(.2)*gap(gx,i));sy[k]=(sy[a]+sy[b])/2+rnd(.1)*(gy[j+1]-gy[j])}
 const vx=sx.slice(),vy=sy.slice(),NC=nx*ny,rim=new Int32Array(NC*8);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)rim.set([vi(i,j),hi(i,j),vi(i+1,j),wi(i+1,j),vi(i+1,j+1),hi(i,j+1),vi(i,j+1),wi(i,j)],(j*nx+i)*8);
 // st: 0 whole, 1 loose, 2 gone. Loose pieces keep their own shape (lx, ly) and move as one
 const st=new Uint8Array(NC),px=new Float32Array(NC),py=new Float32Array(NC),sp=new Float32Array(NC),d0=new Float32Array(NC),an=new Float32Array(NC),av=new Float32Array(NC),age=new Float32Array(NC),cr=new Float32Array(NC),lx=new Float32Array(NC*8),ly=new Float32Array(NC*8),edge=new Float32Array(NC);
 for(let c=0;c<NC;c++)edge[c]=.93+Math.random()*.1;
 // x, y, u, v, rim distance, loose, glow: nine corners a piece (the middle and the eight around it)
 const F=7,V=new Float32Array(NC*9*F),big=NC*9>65535,seen=new Uint8Array(NC);
 for(let c=0;c<NC;c++){let mx=0,my=0;for(let k=0;k<8;k++){const r=rim[c*8+k];mx+=sx[r];my+=sy[r]}const b=c*9*F;V[b+2]=mx/8/W;V[b+3]=my/8/H;V[b+4]=1;for(let k=0;k<8;k++){const r=rim[c*8+k],q=b+(k+1)*F;V[q+2]=sx[r]/W;V[q+3]=sy[r]/H}}
 const I=big?null:new Uint16Array(NC*24);let whole=0,loose=0,hx=0,hy=0,rr=0,R=o.R,eh=Math.max(4,R*.15),food=0,den=0;
 let cv,ctx,inkC=null,picC=null,pat=null,patI=null;const ink=inkOf(o.img,o.bgPx,o.bgN);
 if(use&&!big){const gl=use.gl;cv=use.cv;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}gl.viewport(0,0,W,H);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  [ink,o.img].forEach((im,k)=>{gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,use.tex[k]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,k===0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
   for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b)});
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
 else{const mk=im=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(im,0,0);return c};inkC=mk(ink);picC=mk(o.img);cv=document.createElement('canvas');cv.width=W;cv.height=H;ctx=cv.getContext('2d');pat=ctx.createPattern(picC,'no-repeat');patI=ctx.createPattern(inkC,'no-repeat')}

 // how much ink is on each piece, per pixel of its size (den: the same for what is breaking up right now). Bare paper weighs nothing
 const ds=new Float32Array(NC);{const col=new Uint16Array(W),D=ink.data;for(let x=0,i=0;x<W;x++){while(i<nx-1&&x>=gx[i+1])i++;col[x]=i}
  for(let y=0,j=0,q=3;y<H;y++){while(j<ny-1&&y>=gy[j+1])j++;const b=j*nx;for(let x=0;x<W;x++,q+=4)if(D[q])ds[b+col[x]]+=D[q]/255}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)ds[j*nx+i]/=Math.max(1,(gx[i+1]-gx[i])*(gy[j+1]-gy[j]))}
 const area=(A,n)=>{let a=0;for(let k=0;k<n;k++){const m=(k+1)%n;a+=A[k*2]*A[m*2+1]-A[m*2]*A[k*2+1]}return Math.abs(a)/2},whole8=new Float32Array(16),weight=c=>{for(let k=0;k<8;k++){const r=rim[c*8+k];whole8[k*2]=sx[r];whole8[k*2+1]=sy[r]}return area(whole8,8)*ds[c]};

 // ---- fragments: shards and dust from pieces that broke up. A pool; the first `fn` are alive. Up to six corners around a middle
 const FMAX=ctx?150:[500,1800,4000][o.detail],FR=[],FV=ctx?null:new Float32Array(FMAX*7*F);let fn=0,rel=-1;
 // P, Q: corners now and in the picture, [x, y, x, y..], n of them; kick: how hard it is thrown aside
 function frag(P,Q,n,speed,kick,ang){const wt=area(Q,n)*den;if(fn>=FMAX){food+=wt;return}const f=FR[fn]||(FR[fn]={l:new Float32Array(12),t:new Float32Array(14)});fn++;let x=0,y=0,u=0,v=0;for(let k=0;k<n;k++){x+=P[k*2];y+=P[k*2+1];u+=Q[k*2];v+=Q[k*2+1]}x/=n;y/=n;f.x=x;f.y=y;f.n=n;f.t[0]=u/n/W;f.t[1]=v/n/H;
  for(let k=0;k<6;k++){const i=Math.min(k,n-1);f.l[k*2]=P[i*2]-x;f.l[k*2+1]=P[i*2+1]-y;f.t[k*2+2]=Q[i*2]/W;f.t[k*2+3]=Q[i*2+1]/H}
  f.d0=Math.max(eh,Math.hypot(x-hx,y-hy));f.sp=speed;f.q=.7+Math.random()*.9;f.an=0;f.av=rnd(5);f.age=0;f.kx=Math.cos(ang)*kick;f.ky=Math.sin(ang)*kick;f.fd=Math.random();f.life=0;f.wt=wt;f.den=den;f.big=area(P,n)>grit;return f}
 const grit=o.R*o.R*(o.detail===0||ctx?.02:.006),crack=[]; // smaller than this does not break any further
 // a triangle ground up: cut across its longest side, again and again, not equally deep everywhere
 function dust(P,Q,deep,sp,kick){
  if(deep<=0||fn>=FMAX-8){frag(P,Q,3,sp,kick*(.3+Math.random()),Math.random()*6.283);return}
  let b=0,bl=-1;for(let k=0;k<3;k++){const m=(k+1)%3,l=(P[k*2]-P[m*2])**2+(P[k*2+1]-P[m*2+1])**2;if(l>bl){bl=l;b=k}}
  const m=(b+1)%3,z=(b+2)%3,t=.3+Math.random()*.4,mix=A=>[A[b*2]+(A[m*2]-A[b*2])*t,A[b*2+1]+(A[m*2+1]-A[b*2+1])*t],p=mix(P),q=mix(Q),tri=(A,i,e)=>[A[i*2],A[i*2+1],e[0],e[1],A[z*2],A[z*2+1]];
  dust(tri(P,b,p),tri(Q,b,q),deep-1-(Math.random()<.3?1:0),sp,kick);dust(tri(P,m,p),tri(Q,m,q),deep-1-(Math.random()<.3?1:0),sp,kick)}
 // piece c comes apart. X, Y: where its corner k is now. fine: 0 a few shards with some grit .. 1 all dust
 function crumble(c,X,Y,fine,sp){den=ds[c];
  const P=[],Q=[];let sw=0,ax=0,ay=0,bx=0,by=0;for(let k=0;k<8;k++){const r=rim[c*8+k],w=.25+Math.random();P.push(X(k),Y(k));Q.push(sx[r],sy[r]);sw+=w;ax+=P[k*2]*w;ay+=P[k*2+1]*w;bx+=Q[k*2]*w;by+=Q[k*2+1]*w}ax/=sw;ay/=sw;bx/=sw;by/=sw;
  const s0=Math.random()*8|0,deep=o.detail===0||ctx?1:o.detail===1?2:3;let i=0;while(i<8){const L=Math.random()<fine?1:Math.min(8-i,2+(Math.random()*3|0)),p=[ax,ay],q=[bx,by];for(let k=0;k<=L;k++){const g=(s0+i+k)%8;p.push(P[g*2],P[g*2+1]);q.push(Q[g*2],Q[g*2+1])}i+=L;
   if(L===1)dust(p,q,deep,sp*(.6+Math.random()*.8),R*.55);else frag(p,q,L+2,sp*(.8+Math.random()*.4),R*.22*Math.random(),Math.atan2((p[3]+p[L*2+3])/2-ay,(p[2]+p[L*2+2])/2-ax))}
  st[c]=2}
 function snap(c){ // a piece breaks off: remember its shape around its middle
  let mx=0,my=0;for(let k=0;k<8;k++){const r=rim[c*8+k];mx+=vx[r];my+=vy[r]}mx/=8;my/=8;px[c]=mx;py[c]=my;for(let k=0;k<8;k++){const r=rim[c*8+k];lx[c*8+k]=vx[r]-mx;ly[c*8+k]=vy[r]-my}
  st[c]=1;sp[c]=R*.3;d0[c]=Math.max(eh,Math.hypot(mx-hx,my-hy));av[c]=rnd(2.6);age[c]=0;
  // half stay in one piece at first (nearly all of those come apart on the way down: cr = how far in), some split, some are pulverized
  const q=Math.random();cr[c]=Math.random()<.85?.3+Math.random()*.6:0;if(q<.5&&fn<FMAX*.9)crumble(c,k=>vx[rim[c*8+k]],k=>vy[rim[c*8+k]],q<.2?1:.25,sp[c])}
 function move(dt,pull){
  if(pull>0){ // everything still whole creeps closer: speed ~ 1 / distance squared, .3 R a second at the ring
   const R2=R*R;for(let k=0;k<NV;k++){const dx=hx-vx[k],dy=hy-vy[k],q=dx*dx+dy*dy+1,d=Math.sqrt(q);const s=Math.min(d*.5,pull*dt*R*.3*(q<R2?d/R:R2/q))/d;vx[k]+=dx*s;vy[k]+=dy*s}}
  for(let c=0;c<NC;c++){
   if(st[c]===0){if(rr>0){let mx=0,my=0,nr=1e9;for(let k=0;k<8;k+=2){const r=rim[c*8+k],X=vx[r],Y=vy[r],q=(X-hx)*(X-hx)+(Y-hy)*(Y-hy);mx+=X;my+=Y;if(q<nr)nr=q}if(nr<rr*rr*.5||Math.hypot(mx/4-hx,my/4-hy)<rr*edge[c])snap(c)}continue}
   if(st[c]!==1)continue;
   const dx=hx-px[c],dy=hy-py[c],d=Math.hypot(dx,dy)||1;age[c]+=dt;sp[c]+=dt*R*2.1*Math.min(9,Math.pow(R/Math.max(d,eh*.6),1.25));an[c]+=av[c]*dt*Math.min(1,d/R);
   const s=sp[c]*dt*Math.min(1,age[c]*5);if(s>=d-eh*.45){st[c]=2;food+=weight(c);continue}px[c]+=dx/d*s;py[c]+=dy/d*s;
   if(cr[c]>0&&d<cr[c]*R&&age[c]>.05&&fn<FMAX*.9){const b=c*9*F;cr[c]=0;crumble(c,k=>V[b+(k+1)*F],k=>V[b+(k+1)*F+1],.2,sp[c])}}
  const damp=Math.exp(-4.5*dt);for(let i=0;i<fn;i++){const f=FR[i],dx=hx-f.x,dy=hy-f.y,d=Math.hypot(dx,dy)||1;f.age+=dt;f.sp+=dt*R*2.1*f.q*Math.min(9,Math.pow(R/Math.max(d,eh*.6),1.25));f.an+=f.av*dt;const s=f.sp*dt;
   if(s>=d-eh*.45){food+=f.wt;fn--;FR[i]=FR[fn];FR[fn]=f;i--;continue}f.x+=dx/d*s+f.kx*dt;f.y+=dy/d*s+f.ky*dt;f.kx*=damp;f.ky*=damp;f.life+=dt;
   // the longer it flies and the deeper it gets, the likelier it cracks; so do its halves, until only grit is left
   if(f.big&&f.age>.06&&Math.random()<dt*(.4+3*f.life+5*Math.max(0,1-d/R)))crack.push(f)}
  while(crack.length)split(crack.pop())}
 // a crack from one side to the opposite one: two pieces that drift apart
 function split(f){if(fn>=FMAX*.95)return;const at=FR.indexOf(f);if(at<0||at>=fn)return;shape(f);const n=f.n,i=Math.random()*n|0,h=n>>1,P=[],Q=[],c=[];for(let k=0;k<n;k++){P.push(FP[k*2+2],FP[k*2+3]);Q.push(f.t[k*2+2]*W,f.t[k*2+3]*H)}
  for(const e of[i,(i+h)%n]){const m=(e+1)%n,t=.3+Math.random()*.4,mix=A=>[A[e*2]+(A[m*2]-A[e*2])*t,A[e*2+1]+(A[m*2+1]-A[e*2+1])*t];c.push([mix(P),mix(Q)])}
  const side=(from,cnt,a,b)=>{const p=[...a[0]],q=[...a[1]];for(let k=0;k<cnt;k++){const g=(from+k)%n;p.push(P[g*2],P[g*2+1]);q.push(Q[g*2],Q[g*2+1])}p.push(...b[0]);q.push(...b[1]);return[p,q,cnt+2]},two=[side(i+1,h,c[0],c[1]),side(i+h+1,n-h,c[1],c[0])];
  den=f.den;const{sp,life,fd,kx,ky}=f,ang=Math.atan2(c[1][0][1]-c[0][0][1],c[1][0][0]-c[0][0][0])+1.571,k=R*(.12+Math.random()*.2);fn--;FR[at]=FR[fn];FR[fn]=f;
  two.forEach(([p,q,m],j)=>{let x=0,y=0;for(let g=0;g<m;g++){x+=p[g*2]/m;y+=p[g*2+1]/m}const out=(x-c[0][0][0])*Math.cos(ang)+(y-c[0][0][1])*Math.sin(ang)<0?ang+3.1416:ang,b=frag(p,q,m,sp*(.85+Math.random()*.3),k,out);if(b){b.life=life;b.fd=fd;b.kx+=kx;b.ky+=ky}})}
 // when the hole is let go, every loose bit fades at its own pace (r: its own random number); 1 = solid
 const solid=r=>{if(rel<0)return 1;const t=(rel-r*.45)/.75;return t<=0?1:t>=1?0:1-t*t*(3-2*t)};
 // corners of the fragments for this frame: same stretching and shrinking as the big pieces
 const FP=new Float32Array(14);
 function shape(f){const dx=hx-f.x,dy=hy-f.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,q=Math.min(1,d/Math.max(f.d0,R*.3)),z=.88*Math.pow(q,.55),str=1+2.6*(1-q)*(1-q),al=z*str,ac=z/Math.sqrt(str),ca=Math.cos(f.an),sa=Math.sin(f.an);FP[0]=f.x;FP[1]=f.y;
  for(let k=0;k<6;k++){const X=f.l[k*2]*ca-f.l[k*2+1]*sa,Y=f.l[k*2]*sa+f.l[k*2+1]*ca;let m=(X*ux+Y*uy)*al;if(m>d*.9)m=d*.9;const n=(-X*uy+Y*ux)*ac;FP[k*2+2]=f.x+ux*m-uy*n;FP[k*2+3]=f.y+uy*m+ux*n}
  const g=1-Math.min(1,d/R);return g*g}
 function mesh(){ // corners for this frame, whole pieces first in the index list, loose ones after
  whole=0;loose=0;let w=0,l=NC*24;
  for(let c=0;c<NC;c++){const s=st[c];if(s===2)continue;const b=c*9*F;let gl=0;
   if(s===0){let mx=0,my=0;for(let k=0;k<8;k++){const r=rim[c*8+k],q=b+(k+1)*F;V[q]=vx[r];V[q+1]=vy[r];mx+=vx[r];my+=vy[r]}V[b]=mx/8;V[b+1]=my/8}
   else{const dx=hx-px[c],dy=hy-py[c],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,f=Math.min(1,d/Math.max(d0[c],R*.35)),z=.86*Math.pow(f,.62),str=1+3.4*(1-f)*(1-f)*Math.min(1,age[c]*3),al=z*str,ac=z/Math.sqrt(str),ca=Math.cos(an[c]),sa=Math.sin(an[c]);gl=(1-f)*(1-f);
    V[b]=px[c];V[b+1]=py[c];for(let k=0;k<8;k++){const X=lx[c*8+k]*ca-ly[c*8+k]*sa,Y=lx[c*8+k]*sa+ly[c*8+k]*ca;let m=(X*ux+Y*uy)*al;if(m>d*.9)m=d*.9;const n=(-X*uy+Y*ux)*ac*(1-.55*(1-f)*Math.max(0,Math.min(1,m/(d*.9+1)))),q=b+(k+1)*F;V[q]=px[c]+ux*m-uy*n;V[q+1]=py[c]+uy*m+ux*n}}
   if(seen[c]!==s||s===1){seen[c]=s;for(let k=0;k<9;k++){V[b+k*F+5]=s===1?solid(edge[c]*97%1):0;V[b+k*F+6]=gl}}
   if(I){const v=c*9;if(s===0){for(let k=0;k<8;k++){I[w++]=v;I[w++]=v+1+k;I[w++]=v+1+(k+1)%8}}else for(let k=0;k<8;k++){I[--l]=v+1+(k+1)%8;I[--l]=v+1+k;I[--l]=v}}
   if(s===0)whole++;else loose++}
  return l}
 function draw(back,pieces,rest){
  const l=mesh();
  if(!ctx){const gl=use.gl,a=use.a;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   const net=(m,from,n,vb,ib)=>{gl.useProgram(use.A);gl.bindBuffer(gl.ARRAY_BUFFER,vb||use.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib||use.ib);gl.enableVertexAttribArray(a.p);gl.enableVertexAttribArray(a.t);gl.enableVertexAttribArray(a.e);gl.vertexAttribPointer(a.p,2,gl.FLOAT,false,28,0);gl.vertexAttribPointer(a.t,2,gl.FLOAT,false,28,8);gl.vertexAttribPointer(a.e,3,gl.FLOAT,false,28,16);gl.uniform2f(a.s,W,H);gl.uniform1i(a.ink,0);gl.uniform1i(a.pic,1);gl.uniform1f(a.m,m);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,from*2)};
   gl.bindBuffer(gl.ARRAY_BUFFER,use.vb);gl.bufferData(gl.ARRAY_BUFFER,V,gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,use.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.DYNAMIC_DRAW);
   if(rest&&whole)net(0,0,whole*24);
   if(back>0){const b=use.b;gl.useProgram(use.B);gl.bindBuffer(gl.ARRAY_BUFFER,use.qb);gl.disableVertexAttribArray(a.t);gl.disableVertexAttribArray(a.e);gl.enableVertexAttribArray(b.p);gl.vertexAttribPointer(b.p,2,gl.FLOAT,false,0,0);gl.uniform2f(b.s,W,H);gl.uniform3f(b.h,hx,hy,Math.max(1,rr*1.02));gl.uniform1f(b.a,back);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
   if(pieces&&loose)net(1,l,loose*24);
   if(pieces&&fn){let w=0;for(let i=0;i<fn;i++){const f=FR[i],g2=shape(f),s=solid(f.fd);for(let k=0;k<7;k++){FV[w]=FP[k*2];FV[w+1]=FP[k*2+1];FV[w+2]=f.t[k*2];FV[w+3]=f.t[k*2+1];FV[w+4]=k?0:1;FV[w+5]=s;FV[w+6]=g2;w+=F}}
    if(!use.vf){use.vf=gl.createBuffer();const x=new Uint16Array(4000*18);for(let i=0,n=0;i<4000;i++)for(let k=0;k<6;k++){x[n++]=i*7;x[n++]=i*7+1+k;x[n++]=i*7+1+(k+1)%6}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,use.ib2);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,x,gl.STATIC_DRAW)}
    gl.bindBuffer(gl.ARRAY_BUFFER,use.vf);gl.bufferData(gl.ARRAY_BUFFER,FV.subarray(0,w),gl.DYNAMIC_DRAW);net(1,0,fn*18,use.vf,use.ib2)}
   return}
  // plain canvas: every piece is a path filled with the picture, moved and stretched as a whole
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
  const one=(c,p)=>{const b=c*9*F,r=c*8,A=rim[r],B=rim[r+2],C=rim[r+6],ax=sx[B]-sx[A],ay=sy[B]-sy[A],bx=sx[C]-sx[A],by=sy[C]-sy[A],D=ax*by-ay*bx||1,X0=V[b+F],Y0=V[b+F+1],ux=V[b+3*F]-X0,uy=V[b+3*F+1]-Y0,wx=V[b+7*F]-X0,wy=V[b+7*F+1]-Y0,a=(ux*by-wx*ay)/D,cc=(wx*ax-ux*bx)/D,bb=(uy*by-wy*ay)/D,d=(wy*ax-uy*bx)/D;
   ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();for(let k=1;k<9;k++)ctx.lineTo(V[b+k*F],V[b+k*F+1]);ctx.closePath();ctx.setTransform(a,bb,cc,d,X0-a*sx[A]-cc*sy[A],Y0-bb*sx[A]-d*sy[A]);ctx.fillStyle=p;ctx.fill();if(p===pat){ctx.strokeStyle='rgba(60,64,100,.8)';ctx.lineWidth=2;ctx.stroke()}else{ctx.strokeStyle=p;ctx.lineWidth=1;ctx.stroke()}};
  if(rest)for(let c=0;c<NC;c++)if(st[c]===0)one(c,patI);
  ctx.setTransform(1,0,0,1,0,0);if(back>0){ctx.globalAlpha=back;ctx.fillStyle='#03040d';ctx.beginPath();ctx.arc(hx,hy,Math.max(1,rr),0,7);ctx.fill();ctx.globalAlpha=1}
  if(pieces){for(let c=0;c<NC;c++)if(st[c]===1){ctx.globalAlpha=V[c*9*F+5];one(c,pat)}
   for(let i=0;i<fn;i++){const f=FR[i];shape(f);ctx.globalAlpha=solid(f.fd);const x0=f.t[0]*W,y0=f.t[1]*H,ax=f.t[2]*W-x0,ay=f.t[3]*H-y0,bx=f.t[4]*W-x0,by=f.t[5]*H-y0,D=ax*by-ay*bx||1,ux=FP[2]-FP[0],uy=FP[3]-FP[1],wx=FP[4]-FP[0],wy=FP[5]-FP[1],a=(ux*by-wx*ay)/D,e=(wx*ax-ux*bx)/D,b=(uy*by-wy*ay)/D,d=(wy*ax-uy*bx)/D;
    ctx.setTransform(1,0,0,1,0,0);ctx.beginPath();for(let k=1;k<7;k++)ctx.lineTo(FP[k*2],FP[k*2+1]);ctx.closePath();ctx.setTransform(a,b,e,d,FP[0]-a*x0-e*y0,FP[1]-b*x0-d*y0);ctx.fillStyle=pat;ctx.fill()}
   ctx.globalAlpha=1}
  ctx.setTransform(1,0,0,1,0,0)}
 let back=0,b0=0,r0=0;
 return{canvas:cv,gl:!ctx,
  tick(dt,x,y,ramp,size){hx=x;hy=y;if(size){R=size;eh=Math.max(4,R*.15)}rr=R*Math.min(1,ramp*1.25);back=Math.min(1,ramp*1.6);move(dt,ramp);draw(back,true,true)},
  ate(){const f=food;food=0;return f},
  // what is left when the finger lifts: only the pieces that never broke off
  finish(c){draw(0,false,true);c.drawImage(cv,0,0)},
  // they keep drifting in while they fade; the dark behind them goes last
  fall(dt){if(rel<0){rel=0;b0=back;r0=rr}rel+=dt;const t=Math.min(1,rel/1.15);back=b0*(1-t*t*(3-2*t));rr=0;move(dt,0);rr=r0;draw(back,true,false);return rel<1.25},
  stats(){let a=0,b=0,g2=0;for(let c=0;c<NC;c++)st[c]===0?a++:st[c]===1?b++:g2++;return{cells:NC,whole:a,loose:b,gone:g2,frags:fn}}}}
window.SD_DEVOUR={start,webgl:()=>!!gl0()};
})();
