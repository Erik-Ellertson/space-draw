/* Stamps that can be picked up again. Everything on the paper is paint, so each stamp keeps two small pictures: what was under it (u) and how
   the paper looked right after it landed (p). Together with the paper of now they tell what belongs to the stamp:
   - still as it landed: the stamp's own paint. Lift it and what was under it shows again
   - painted on top of the stamp afterwards (colored in, a hat, a moustache): sticks to the stamp and moves along
   - erased: stays gone, also after the move
   - another stamp on top: stays where it is
   A record is never changed, only replaced, so undo and redo can go back to an older list of records. All positions are in paper pixels.
   record: {q: the stamp's look (q.m: how it is stretched, see select.js), x, y, rot, bx, by, w, h, z: u and p, packed, deco: what stuck to it}. full(record) -> {u, p} as pixels */
(function(){
const U=im=>new Uint32Array(im.data.buffer),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const cvOf=im=>{const c=mk(im.width,im.height);c.getContext('2d').putImageData(im,0,0);return c};
function cut(im,x,y,w,h){const o=new ImageData(w,h),a=U(im),b=U(o);for(let r=0;r<h;r++)b.set(a.subarray((y+r)*im.width+x,(y+r)*im.width+x+w),r*w);return o}
/* ---------- small in memory ----------
 Two pictures of the same area -> bytes, without any loss: a whole, b only where it differs from a. The way of writing pixels is that of QOI
 (qoiformat.org): quick enough to do while a finger is on the paper, and five to ten times smaller than the pixels themselves. */
function squeeze(px,n,out,at){const T=new Uint32Array(64);let prev=0xff000000|0,run=0,r0=0,g0=0,b0=0;
 for(let i=0;i<n;i++){const v=px[i]|0;
  if(v===prev){if(++run===62){out[at++]=0xfd;run=0}continue}
  if(run){out[at++]=0xbf+run;run=0}
  const r=v&255,g=v>>>8&255,b=v>>>16&255,a=v>>>24,h=(r*3+g*5+b*7+a*11)&63;
  if((T[h]|0)===v)out[at++]=h;
  else{T[h]=v;
   if(a===prev>>>24){const dr=(r-r0)<<24>>24,dg=(g-g0)<<24>>24,db=(b-b0)<<24>>24,rg=dr-dg,bg=db-dg;
    if(dr>-3&&dr<2&&dg>-3&&dg<2&&db>-3&&db<2)out[at++]=64|dr+2<<4|dg+2<<2|db+2;
    else if(dg>-33&&dg<32&&rg>-9&&rg<8&&bg>-9&&bg<8){out[at++]=128|dg+32;out[at++]=rg+8<<4|bg+8}
    else{out[at++]=254;out[at++]=r;out[at++]=g;out[at++]=b}}
   else{out[at++]=255;out[at++]=r;out[at++]=g;out[at++]=b;out[at++]=a}}
  prev=v;r0=r;g0=g;b0=b}
 if(run)out[at++]=0xbf+run;return at}
function stretch(z,at,px,n){const T=new Uint32Array(64);let r=0,g=0,b=0,a=255,v=0xff000000;
 for(let i=0;i<n;){const c=z[at++];
  if(c>=192&&c<254){let k=c-191;while(k--)px[i++]=v;continue}
  if(c<64){v=T[c];r=v&255;g=v>>>8&255;b=v>>>16&255;a=v>>>24}
  else{if(c===254){r=z[at++];g=z[at++];b=z[at++]}else if(c===255){r=z[at++];g=z[at++];b=z[at++];a=z[at++]}
   else if(c<128){r=r+(c>>4&3)-2&255;g=g+(c>>2&3)-2&255;b=b+(c&3)-2&255}
   else{const d=(c&63)-32,e=z[at++];r=r+d+(e>>4)-8&255;g=g+d&255;b=b+d+(e&15)-8&255}
   v=(r|g<<8|b<<16|a<<24)>>>0;T[(r*3+g*5+b*7+a*11)&63]=v}
  px[i++]=v}
 return at}
let BUF=new Uint8Array(1<<20),LIT=new Uint32Array(1<<16);
function pack(a,b){const n=a.length;if(BUF.length<n*11+16)BUF=new Uint8Array(n*11+16);if(LIT.length<n)LIT=new Uint32Array(n);
 let at=squeeze(a,n,BUF,0),m=0,i=0;const num=v=>{while(v>127){BUF[at++]=v&127|128;v>>>=7}BUF[at++]=v};
 while(i<n){let s=i;while(i<n&&a[i]===b[i])i++;num(i-s);s=i;while(i<n&&a[i]!==b[i])LIT[m++]=b[i++];num(i-s)}
 at=squeeze(LIT,m,BUF,at);return BUF.slice(0,at)}
function unpack(z,n){const a=new Uint32Array(n),b=new Uint32Array(n);let at=stretch(z,0,a,n),i=0,m=0;const runs=[];
 const num=()=>{let v=0,s=0,c;do{c=z[at++];v|=(c&127)<<s;s+=7}while(c>127);return v};
 while(i<n){const s=num(),l=num();runs.push(s,l);i+=s+l;m+=l}
 const L=new Uint32Array(m);stretch(z,at,L,m);b.set(a);i=0;m=0;for(let k=0;k<runs.length;k+=2){i+=runs[k];b.set(L.subarray(m,m+runs[k+1]),i);i+=runs[k+1];m+=runs[k+1]}
 return[a,b]}
// things that can be made again: the ones used last are kept, up to max bytes (and always the newest)
function store(max){const M=new Map();let t=0;return{get(k){const v=M.get(k);if(v){M.delete(k);M.set(k,v)}return v&&v[0]},
 put(k,v,n){M.set(k,[v,n]);t+=n;for(const[q,e]of M){if(t<=max||q===k)break;t-=e[1];M.delete(q)}return v}}}
const RAW=store(12e6);
function full(o){let f=RAW.get(o);if(!f){const[u,p]=unpack(o.z,o.w*o.h);f=RAW.put(o,{u,p},o.w*o.h*8)}return f}
const packed=(o,u,p)=>{o.z=pack(u,p);RAW.put(o,{u,p},u.length*8);return o};
const decoOf=(im,er,o)=>Object.assign({w:im.width,h:im.height,z:pack(U(er),U(im))},o);
// records saved by versions up to 1.13 hold plain pixels
function adopt(o){if(o.z)return o;const{u,p,deco:d,...r}=o;if(d)r.deco=d.z?d:decoOf(d.im,d.er,{dx:d.dx,dy:d.dy,rot:d.rot,r:d.r});r.z=pack(U(u),U(p));return r}
// a new record from the paper before and after the stamp landed; both show the same area, with its corner at x,y
function record(o,x,y,bi,ai){const w=bi.width,h=bi.height,a=U(bi),b=U(ai);let x0=w,y0=h,x1=-1,y1=-1;
 for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i++)if(a[i]!==b[i]){if(k<x0)x0=k;if(k>x1)x1=k;if(j<y0)y0=j;y1=j}
 if(x1<0)return null;const W=x1-x0+1,H=y1-y0+1;return packed(Object.assign({},o,{bx:x+x0,by:y+y0,w:W,h:H}),U(cut(bi,x0,y0,W,H)),U(cut(ai,x0,y0,W,H)))}
const px=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
const bytes=o=>o.z.length+(o.deco?o.deco.z.length:0)+400;
// is it still there? [share of its pixels that are untouched, share that is gone]
function state(o,ctx){const c=U(ctx.getImageData(o.bx,o.by,o.w,o.h)),{u,p}=full(o);let n=0,same=0,gone=0;for(let i=0;i<p.length;i++)if(p[i]!==u[i]){n++;if(c[i]===p[i])same++;else if(c[i]===u[i])gone++}return n?[same/n,gone/n]:[0,1]}
/* Take a stamp off the paper. list: all the records, bottom first. solo(q): a q.w x q.h canvas with only stamp q on it. bg(x,y): the bare paper's pixel.
   -> {under: the paper without the stamp, as a canvas for bx,by · deco: what stuck to it, for its next place · list: the records without it} */
function lift(o,ctx,list,solo,bg){
 const others=list.slice(list.indexOf(o)+1),alpha=solo(o);
 const w=o.w,h=o.h,cur=ctx.getImageData(o.bx,o.by,w,h),c=U(cur),{u,p}=full(o),A=px(alpha);
 const im=new ImageData(w,h),er=new ImageData(w,h),d=U(im),e=U(er),mine=new Uint8Array(w*h);let any=false,holes=false;
 // covered by a stamp on top: not ours, even where the colour is the same (all outlines are the same dark blue)
 for(const q of others){const x0=Math.max(o.bx,q.bx),y0=Math.max(o.by,q.by),x1=Math.min(o.bx+w,q.bx+q.w),y1=Math.min(o.by+h,q.by+q.h);if(x1<=x0||y1<=y0)continue;const P=full(q).p,Q=px(solo(q));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y-o.by)*w+x-o.bx,k=(y-q.by)*q.w+x-q.bx;if(Q[k*4+3]>0&&c[i]===P[k])mine[i]=1}}
 for(let i=0;i<c.length;i++){if(mine[i])continue;if(c[i]===p[i]){c[i]=u[i];continue}if(A[i*4+3]<=100)continue;
  if(c[i]===u[i]||c[i]===bg(o.bx+i%w,o.by+(i/w|0))){e[i]=0xff000000;holes=true}else{d[i]=c[i];any=true}
  c[i]=u[i]}
 let deco=o.deco||null;
 if(any||holes){const D=mk(w,h),dc=D.getContext('2d',{willReadFrequently:true}),E=mk(w,h),ec=E.getContext('2d',{willReadFrequently:true});
  if(deco){place(dc,deco,'im',o.x-o.bx,o.y-o.by,o.rot,o.q.r,o.q.m);place(ec,deco,'er',o.x-o.bx,o.y-o.by,o.rot,o.q.r,o.q.m)}
  if(holes){const H=cvOf(er);ec.drawImage(H,0,0);dc.globalCompositeOperation='destination-out';dc.drawImage(H,0,0);dc.globalCompositeOperation='source-over'}
  if(any){const N=cvOf(im);dc.drawImage(N,0,0);ec.globalCompositeOperation='destination-out';ec.drawImage(N,0,0)}
  deco=decoOf(dc.getImageData(0,0,w,h),ec.getImageData(0,0,w,h),Object.assign({dx:o.x-o.bx,dy:o.y-o.by,rot:o.rot,r:o.q.r},o.q.m&&{m:o.q.m}))}
 return{list:forget(list,o,others,solo,cur),under:cvOf(cur),deco}}
const CV=store(8e6),pic=(d,k)=>{let v=CV.get(d);if(!v){const[e,i]=unpack(d.z,d.w*d.h),c=a=>cvOf(new ImageData(new Uint8ClampedArray(a.buffer),d.w,d.h));v=CV.put(d,{im:c(i),er:c(e)},d.w*d.h*8)}return v[k]};
// from how the stamp lay when d was painted on it to how it lies now: the old way undone, then the new one. Without a stretch that is a turn and a size
function place(c,d,k,x,y,rot,r,m){c.save();c.translate(x,y);const z=r/d.r;
 if(m||d.m){c.rotate(rot);if(m)c.transform(m[0],m[1],m[2],m[3],0,0);c.scale(z,z);if(d.m){const[a,b,e,f]=d.m,t=a*f-b*e;c.transform(f/t,-b/t,-e/t,a/t,0,0)}c.rotate(-d.rot)}
 else{c.rotate(rot-d.rot);c.scale(z,z)}
 c.drawImage(pic(d,k),-d.dx,-d.dy);c.restore()}
// what stuck to a stamp, on a canvas that holds only that stamp
function dress(c,d,x,y,rot,r,m){c.save();c.globalCompositeOperation='destination-out';place(c,d,'er',x,y,rot,r,m);c.restore();place(c,d,'im',x,y,rot,r,m)}
/* A stamp was taken away: the pictures that the stamps on top of it keep must not show it any more. Their soft edges were mixed with its colours,
   so those pixels are mixed again. Goes up through the pile: was / now = what the next one sees below it, before and after. cur: the paper there, gets the same.
   to: {p, rec} when o is not gone but looks different now: its new picture and the record that takes its place */
function forget(list,o,others,solo,cur,to){
 const{u:B0,p:P}=full(o),B=to?to.p:B0,was=new Uint32Array(P),now=new Uint32Array(B),live=new Uint8Array(was.length),fresh=new Map();for(let k=0;k<was.length;k++)live[k]=was[k]!==B[k]?1:0;
 for(const q of others){const x0=Math.max(o.bx,q.bx),y0=Math.max(o.by,q.by),x1=Math.min(o.bx+o.w,q.bx+q.w),y1=Math.min(o.by+o.h,q.by+q.h);if(x1<=x0||y1<=y0)continue;
  const{u,p}=full(q);let v=null,w,A,ub,pb,vb,wb;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y-q.by)*q.w+x-q.bx,k=(y-o.by)*o.w+x-o.bx;if(!live[k]||u[i]!==was[k])continue;
   if(!v){v=new Uint32Array(u);w=new Uint32Array(p);[ub,pb,vb,wb]=[u,p,v,w].map(a=>new Uint8ClampedArray(a.buffer));A=px(solo(q))}
   v[i]=now[k];
   const a=1-A[i*4+3]/255;if(a<.004){live[k]=0;continue}
   for(let c=0;c<3;c++)wb[i*4+c]=pb[i*4+c]+a*(vb[i*4+c]-ub[i*4+c]);was[k]=p[i];now[k]=w[i]}
  if(v)fresh.set(q,packed(Object.assign({},q),v,w))}
 // o's own pixels are already back to what was under it; here come the mixed edges of the ones on top
 const c=U(cur);for(let k=0;k<c.length;k++)if(live[k]&&was[k]!==P[k]&&c[k]===was[k])c[k]=now[k];
 return(to?list.map(q=>q===o?to.rec:q):list.filter(q=>q!==o)).map(q=>fresh.get(q)||q)}
/* Stamp o gets the look of o2 (same shape, other colours) where it lies: what is on top stays on top. pic: o2 alone, like solo(o). paint(data, use): colours
   what was painted on it. -> {now: the paper there · list · rec · clean: there was nothing on it and nothing over it} */
function swap(o,o2,ctx,list,solo,pic,paint){const w=o.w,h=o.h,cur=ctx.getImageData(o.bx,o.by,w,h),c=U(cur),{u,p}=full(o),others=list.slice(list.indexOf(o)+1),A=px(solo(o)),cover=new Uint8Array(w*h);let clean=true,mine=0;
 const t=cvOf(new ImageData(new Uint8ClampedArray(u.slice().buffer),w,h)),tc=t.getContext('2d',{willReadFrequently:true});tc.drawImage(pic,0,0);const n=U(tc.getImageData(0,0,w,h));
 for(let i=0;i<n.length;i++)if(p[i]===u[i])n[i]=u[i];
 for(const q of others){const x0=Math.max(o.bx,q.bx),y0=Math.max(o.by,q.by),x1=Math.min(o.bx+w,q.bx+q.w),y1=Math.min(o.by+h,q.by+q.h);if(x1<=x0||y1<=y0)continue;const f=full(q),Q=px(solo(q));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y-o.by)*w+x-o.bx,k=(y-q.by)*q.w+x-q.bx;if(Q[k*4+3]>0&&f.p[k]!==f.u[k]){cover[i]=1;clean=false}}}
 const on=new Uint8Array(w*h);for(let i=0;i<c.length;i++){if(cover[i]||p[i]===u[i])continue;if(c[i]===p[i])c[i]=n[i];else if(A[i*4+3]>100&&c[i]!==u[i]){on[i]=1;mine++;clean=false}}
 if(mine)paint(cur.data,i=>on[i]===1);
 const rec=packed(Object.assign({},o,o2),u,n),l=forget(list,o,others,solo,cur,{p:n,rec});return{now:cvOf(cur),list:l,rec,clean}}
// what stuck to a stamp, coloured too
function dye(d,paint){const[e,i]=unpack(d.z,d.w*d.h);paint(new Uint8ClampedArray(i.buffer));const r=Object.assign({},d,{z:pack(e,i)});return r}
// the border of the marked cells m, grown by gap cells: loops of points in cells, without holes and crumbs
function around(m,w,h,gap){
 const g=SD_COLORING.grow(m,w,h,Math.max(1.5,gap)),area=P=>{let s=0;for(let i=0;i<P.length;i+=2){const j=(i+2)%P.length;s+=P[i]*P[j+1]-P[j]*P[i+1]}return s/2};
 const L=SD_COLORING.loops(g,w,h).map(P=>[area(P),P]).sort((x,y)=>Math.abs(y[0])-Math.abs(x[0]));
 return L.filter(x=>x[0]*L[0][0]>0&&Math.abs(x[0])>=Math.abs(L[0][0])*.02).slice(0,8).map(x=>x[1])}
/* The line around a stamp on the paper: around every pixel it changed when it landed. That is in its record, so nothing has to be drawn or loaded.
   gap: how far outside it the line runs -> loops of points in paper pixels, measured from the stamp's middle, turned the way it lies there */
function shape(o,gap){
 const k=Math.max(1,Math.max(o.w,o.h)/112),e=Math.ceil(gap/k)+2,w=Math.ceil(o.w/k)+2*e,h=Math.ceil(o.h/k)+2*e,m=new Uint8Array(w*h),f=full(o),a=new Uint8Array(f.u.buffer),b=new Uint8Array(f.p.buffer);
 for(let y=0,Y;(Y=(y+.5)*k|0)<o.h;y++)for(let x=0,X;(X=(x+.5)*k|0)<o.w;x++){const i=(Y*o.w+X)*4;if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)m[(y+e)*w+x+e]=1}
 return around(m,w,h,gap/k).map(P=>P.map((v,i)=>(v-e)*k+(i%2?o.by-o.y:o.bx-o.x)))}
/* The same for a look that is not on the paper yet. cv: the upright stamp in the middle of a square canvas, gap in that canvas's pixels */
function outline(cv,gap){
 const N=Math.min(200,cv.width),k=cv.width/N,t=mk(N,N),c=t.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';c.drawImage(cv,0,0,N,N);
 const a=c.getImageData(0,0,N,N).data,m=new Uint8Array(N*N);for(let i=0;i<m.length;i++)m[i]=a[i*4+3]>60?1:0;
 return around(m,N,N,gap/k).map(P=>P.map(v=>(v-N/2)*k))}
const meets=(a,b)=>a.bx<b.bx+b.w&&b.bx<a.bx+a.w&&a.by<b.by+b.h&&b.by<a.by+a.h;
window.SD_MOVE={record,bytes,full,adopt,store,state,lift,dress,shape,outline,meets,swap,dye};
})();
