/* Tint: another colour for a whole thing, with its light and dark kept. The chosen colour takes the place of the thing's main colour (its tone), its other
   colours turn along a little, so a two-coloured ball stays two-coloured. White stays white and the dark blue outlines stay as they are.
   Only pixels in, pixels out: stamps.js uses it for a stamp's own look, index.html for everything else that was drawn. */
(function(){
// hue, saturation, lightness, all 0..1
function hsl(r,g,b,o){const x=r>g?r>b?r:b:g>b?g:b,n=r<g?r<b?r:b:g<b?g:b,c=x-n,s=x+n;o[2]=s/510;if(!c){o[0]=o[1]=0;return o}o[1]=c/(255-Math.abs(s-255));const h=x===r?(g-b)/c:x===g?2+(b-r)/c:4+(r-g)/c;o[0]=(h<0?h+6:h)/6;return o}
const wrap=h=>h-Math.floor(h),ink=(r,g,b)=>Math.abs(r-27)+Math.abs(g-31)+Math.abs(b-59)<46;
/* What is the main colour of these pixels? use(i): does pixel i count? -> {h: hue or -1 for grey, s, l, dark: there is hardly anything but dark outlines} */
function tone(d,use){const B=36,W=new Float64Array(B),X=new Float64Array(B),Y=new Float64Array(B),S=new Float64Array(B),L=new Float64Array(B),G=new Uint32Array(101),o=[0,0,0];let all=0,n=0,col=0;
 for(let i=0;i<d.length;i+=4){if(d[i+3]<120||use&&!use(i>>2))continue;all++;const r=d[i],g=d[i+1],b=d[i+2];if(ink(r,g,b))continue;n++;hsl(r,g,b,o);G[o[2]*100|0]++;
  const c=Math.max(r,g,b)-Math.min(r,g,b);if(c<38)continue;col++;const k=Math.min(B-1,o[0]*B|0),a=o[0]*6.2832;W[k]+=c;X[k]+=c*Math.cos(a);Y[k]+=c*Math.sin(a);S[k]+=c*o[1];L[k]+=c*o[2]}
 if(n<all*.2)return{h:-1,s:0,l:.13,dark:true};
 if(col>n*.3){let m=0,top=-1;for(let k=0;k<B;k++){const v=W[k]+W[(k+1)%B]+W[(k+B-1)%B];if(v>top){top=v;m=k}}let x=0,y=0,s=0,l=0,w=0;for(const k of[m,(m+1)%B,(m+B-1)%B]){x+=X[k];y+=Y[k];s+=S[k];l+=L[k];w+=W[k]}return{h:wrap(Math.atan2(y,x)/6.2832),s:s/w,l:l/w}}
 let k=0,t=0;while(k<100&&(t+=G[k])<n/2)k++;return{h:-1,s:0,l:Math.max(.02,k/100)}}
/* Colours the pixels d in place. t: their tone. use(i): only these pixels */
function apply(d,hex,t,use){const c=parseInt(hex.slice(1),16),[H,S,L]=hsl(c>>16&255,c>>8&255,c&255,[0,0,0]),o=[0,0,0],K=new Int32Array(8192),V=new Int32Array(8192),grey=t.h<0,to=Math.max(.14,Math.min(.88,t.l+(L-t.l)*.65)),up=to/Math.max(.01,t.l),dn=(1-to)/Math.max(.01,1-t.l),k=grey?0:Math.min(1.8,S/Math.max(.05,t.s));
 const ch=(p,q,h)=>{h=wrap(h);return h<1/6?p+(q-p)*6*h:h<.5?q:h<2/3?p+(q-p)*(4-6*h):p};
 for(let i=0;i<d.length;i+=4){if(!d[i+3]||use&&!use(i>>2))continue;const r=d[i],g=d[i+1],b=d[i+2],key=(r<<16|g<<8|b)+1,at=(key^key>>>9)&8191;let v;
  if(K[at]===key)v=V[at]; // most colours come again and again
  else{hsl(r,g,b,o);let l=o[2]<=t.l?o[2]*up:1-(1-o[2])*dn,s=Math.min(1,grey?S*(.6+.4*o[1]):o[1]*k),h=grey?H:H+Math.sin((o[0]-t.h)*6.2832)*.13*Math.min(1,o[1]*3);
   const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q;let R=ch(p,q,h+1/3)*255,Q=ch(p,q,h)*255,Z=ch(p,q,h-1/3)*255;
   if(!t.dark){const e=Math.min(1,Math.max(0,(.3-(r*.3+g*.59+b*.11)/255)/.16));R+=(r-R)*e;Q+=(g-Q)*e;Z+=(b-Z)*e} // dark lines stay
   v=Math.round(R)<<16|Math.round(Q)<<8|Math.round(Z);K[at]=key;V[at]=v}
  d[i]=v>>16;d[i+1]=v>>8&255;d[i+2]=v&255}}
// a coloring-page stamp has nothing but lines: those take the colour, a light one a bit darker so that they still show
function lines(d,hex){const c=parseInt(hex.slice(1),16),k=Math.min(1,150/Math.max(1,(c>>16&255)*.3+(c>>8&255)*.59+(c&255)*.11)),C=[c>>16&255,c>>8&255,c&255].map(v=>v*k);for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const w=Math.min(1,Math.max(0,((d[i]*.3+d[i+1]*.59+d[i+2]*.11)-31)/224));for(let j=0;j<3;j++)d[i+j]=C[j]+(255-C[j])*w}}
window.SD_TINT={tone,apply,lines};
})();
