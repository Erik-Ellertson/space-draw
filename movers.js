/* Stamps that can be picked up again. Everything on the paper is paint, so each stamp keeps two small pictures: what was under it (u) and how
   the paper looked right after it landed (p). Together with the paper of now they tell what belongs to the stamp:
   - still as it landed: the stamp's own paint. Lift it and what was under it shows again
   - painted on top of the stamp afterwards (colored in, a hat, a moustache): sticks to the stamp and moves along
   - erased: stays gone, also after the move
   - another stamp on top: stays where it is
   A record is never changed, only replaced, so undo and redo can go back to an older list of records. All positions are in paper pixels.
   record: {q: the stamp's look, x, y, rot, bx, by, w, h, u, p, deco: what stuck to it} */
(function(){
const U=im=>new Uint32Array(im.data.buffer),mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const cvOf=im=>{const c=mk(im.width,im.height);c.getContext('2d').putImageData(im,0,0);return c};
function cut(im,x,y,w,h){const o=new ImageData(w,h),a=U(im),b=U(o);for(let r=0;r<h;r++)b.set(a.subarray((y+r)*im.width+x,(y+r)*im.width+x+w),r*w);return o}
// a new record from the paper before and after the stamp landed; both show the same area, with its corner at x,y
function record(o,x,y,bi,ai){const w=bi.width,h=bi.height,a=U(bi),b=U(ai);let x0=w,y0=h,x1=-1,y1=-1;
 for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i++)if(a[i]!==b[i]){if(k<x0)x0=k;if(k>x1)x1=k;if(j<y0)y0=j;y1=j}
 if(x1<0)return null;const W=x1-x0+1,H=y1-y0+1;return Object.assign({},o,{bx:x+x0,by:y+y0,w:W,h:H,u:cut(bi,x0,y0,W,H),p:cut(ai,x0,y0,W,H)})}
const px=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
const bytes=o=>o.w*o.h*8+(o.deco?o.deco.im.data.length*2:0);
// is it still there? [share of its pixels that are untouched, share that is gone]
function state(o,ctx){const c=U(ctx.getImageData(o.bx,o.by,o.w,o.h)),u=U(o.u),p=U(o.p);let n=0,same=0,gone=0;for(let i=0;i<p.length;i++)if(p[i]!==u[i]){n++;if(c[i]===p[i])same++;else if(c[i]===u[i])gone++}return n?[same/n,gone/n]:[0,1]}
/* Take a stamp off the paper. list: all the records, bottom first. solo(q): a q.w x q.h canvas with only stamp q on it. bg(x,y): the bare paper's pixel.
   -> {under: the paper without the stamp, as a canvas for bx,by · deco: what stuck to it, for its next place · list: the records without it} */
function lift(o,ctx,list,solo,bg){
 const others=list.slice(list.indexOf(o)+1),alpha=solo(o);
 const w=o.w,h=o.h,cur=ctx.getImageData(o.bx,o.by,w,h),c=U(cur),u=U(o.u),p=U(o.p),A=px(alpha);
 const im=new ImageData(w,h),er=new ImageData(w,h),d=U(im),e=U(er),mine=new Uint8Array(w*h);let any=false,holes=false;
 // covered by a stamp on top: not ours, even where the colour is the same (all outlines are the same dark blue)
 for(const q of others){const x0=Math.max(o.bx,q.bx),y0=Math.max(o.by,q.by),x1=Math.min(o.bx+w,q.bx+q.w),y1=Math.min(o.by+h,q.by+q.h);if(x1<=x0||y1<=y0)continue;const P=U(q.p),Q=px(solo(q));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y-o.by)*w+x-o.bx,k=(y-q.by)*q.w+x-q.bx;if(Q[k*4+3]>0&&c[i]===P[k])mine[i]=1}}
 for(let i=0;i<c.length;i++){if(mine[i])continue;if(c[i]===p[i]){c[i]=u[i];continue}if(A[i*4+3]<=100)continue;
  if(c[i]===u[i]||c[i]===bg(o.bx+i%w,o.by+(i/w|0))){e[i]=0xff000000;holes=true}else{d[i]=c[i];any=true}
  c[i]=u[i]}
 let deco=o.deco||null;
 if(any||holes){const D=mk(w,h),dc=D.getContext('2d',{willReadFrequently:true}),E=mk(w,h),ec=E.getContext('2d',{willReadFrequently:true});
  if(deco){place(dc,deco,'im',o.x-o.bx,o.y-o.by,o.rot,o.q.r);place(ec,deco,'er',o.x-o.bx,o.y-o.by,o.rot,o.q.r)}
  if(holes){const H=cvOf(er);ec.drawImage(H,0,0);dc.globalCompositeOperation='destination-out';dc.drawImage(H,0,0);dc.globalCompositeOperation='source-over'}
  if(any){const N=cvOf(im);dc.drawImage(N,0,0);ec.globalCompositeOperation='destination-out';ec.drawImage(N,0,0)}
  deco={im:dc.getImageData(0,0,w,h),er:ec.getImageData(0,0,w,h),dx:o.x-o.bx,dy:o.y-o.by,rot:o.rot,r:o.q.r}}
 return{list:forget(list,o,others,solo,cur),under:cvOf(cur),deco}}
const CV=new WeakMap(),pic=(d,k)=>{let v=CV.get(d);if(!v)CV.set(d,v={});return v[k]||(v[k]=cvOf(d[k]))};
function place(c,d,k,x,y,rot,r){c.save();c.translate(x,y);c.rotate(rot-d.rot);const z=r/d.r;c.scale(z,z);c.drawImage(pic(d,k),-d.dx,-d.dy);c.restore()}
// what stuck to a stamp, on a canvas that holds only that stamp
function dress(c,d,x,y,rot,r){c.save();c.globalCompositeOperation='destination-out';place(c,d,'er',x,y,rot,r);c.restore();place(c,d,'im',x,y,rot,r)}
/* A stamp was taken away: the pictures that the stamps on top of it keep must not show it any more. Their soft edges were mixed with its colours,
   so those pixels are mixed again. Goes up through the pile: was / now = what the next one sees below it, before and after. cur: the paper there, gets the same */
function forget(list,o,others,solo,cur){
 const was=new Uint32Array(U(o.p)),now=new Uint32Array(U(o.u)),B=U(o.u),live=new Uint8Array(was.length),fresh=new Map();for(let k=0;k<was.length;k++)live[k]=was[k]!==B[k]?1:0;
 for(const q of others){const x0=Math.max(o.bx,q.bx),y0=Math.max(o.by,q.by),x1=Math.min(o.bx+o.w,q.bx+q.w),y1=Math.min(o.by+o.h,q.by+q.h);if(x1<=x0||y1<=y0)continue;
  const u=U(q.u),p=U(q.p);let n=null,m=null,v,w,A;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y-q.by)*q.w+x-q.bx,k=(y-o.by)*o.w+x-o.bx;if(!live[k]||u[i]!==was[k])continue;
   if(!n){n=new ImageData(new Uint8ClampedArray(q.u.data),q.w,q.h);m=new ImageData(new Uint8ClampedArray(q.p.data),q.w,q.h);v=U(n);w=U(m);A=px(solo(q))}
   v[i]=now[k];
   const a=1-A[i*4+3]/255;if(a<.004){live[k]=0;continue}
   for(let c=0;c<3;c++)m.data[i*4+c]=q.p.data[i*4+c]+a*(n.data[i*4+c]-q.u.data[i*4+c]);was[k]=p[i];now[k]=w[i]}
  if(n)fresh.set(q,Object.assign({},q,{u:n,p:m}))}
 // o's own pixels are already back to what was under it; here come the mixed edges of the ones on top
 const c=U(cur),P=U(o.p);for(let k=0;k<c.length;k++)if(live[k]&&was[k]!==P[k]&&c[k]===was[k])c[k]=now[k];
 return list.filter(q=>q!==o).map(q=>fresh.get(q)||q)}
// the border of the marked cells m, grown by gap cells: loops of points in cells, without holes and crumbs
function around(m,w,h,gap){
 const g=SD_COLORING.grow(m,w,h,Math.max(1.5,gap)),area=P=>{let s=0;for(let i=0;i<P.length;i+=2){const j=(i+2)%P.length;s+=P[i]*P[j+1]-P[j]*P[i+1]}return s/2};
 const L=SD_COLORING.loops(g,w,h).map(P=>[area(P),P]).sort((x,y)=>Math.abs(y[0])-Math.abs(x[0]));
 return L.filter(x=>x[0]*L[0][0]>0&&Math.abs(x[0])>=Math.abs(L[0][0])*.02).slice(0,8).map(x=>x[1])}
/* The line around a stamp on the paper: around every pixel it changed when it landed. That is in its record, so nothing has to be drawn or loaded.
   gap: how far outside it the line runs -> loops of points in paper pixels, measured from the stamp's middle, turned the way it lies there */
function shape(o,gap){
 const k=Math.max(1,Math.max(o.w,o.h)/112),e=Math.ceil(gap/k)+2,w=Math.ceil(o.w/k)+2*e,h=Math.ceil(o.h/k)+2*e,m=new Uint8Array(w*h),a=o.u.data,b=o.p.data;
 for(let y=0,Y;(Y=(y+.5)*k|0)<o.h;y++)for(let x=0,X;(X=(x+.5)*k|0)<o.w;x++){const i=(Y*o.w+X)*4;if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>24)m[(y+e)*w+x+e]=1}
 return around(m,w,h,gap/k).map(P=>P.map((v,i)=>(v-e)*k+(i%2?o.by-o.y:o.bx-o.x)))}
/* The same for a look that is not on the paper yet. cv: the upright stamp in the middle of a square canvas, gap in that canvas's pixels */
function outline(cv,gap){
 const N=Math.min(200,cv.width),k=cv.width/N,t=mk(N,N),c=t.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';c.drawImage(cv,0,0,N,N);
 const a=c.getImageData(0,0,N,N).data,m=new Uint8Array(N*N);for(let i=0;i<m.length;i++)m[i]=a[i*4+3]>60?1:0;
 return around(m,N,N,gap/k).map(P=>P.map(v=>(v-N/2)*k))}
const meets=(a,b)=>a.bx<b.bx+b.w&&b.bx<a.bx+a.w&&a.by<b.by+b.h&&b.by<a.by+a.h;
window.SD_MOVE={record,bytes,state,lift,dress,shape,outline,meets};
})();
