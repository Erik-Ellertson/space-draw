/* Scribble Space realistic look: planets, moons and stars as lit, textured globes. Loaded before stamps.js, which calls it for the "Realistic" style.
   - Worlds that spacecraft have mapped use a real map from maps/ (credits: README).
   - Everything else is made up from what is known about it: colour, temperature, clouds, craters, lava...
   Each globe is worked out pixel by pixel once, at one of a few sizes (SIZES), and then copied. */
(function(){
const P=Math.PI,SIZES=[32,48,72,110,160,240,340,460],CAPS=[110,240,460];
let level=1;

/* ---------- noise ---------- */
const PM=new Uint8Array(512),VT=new Float32Array(256);
{let s=7919;const R=()=>(s=(s*16807)%2147483647)/2147483647,p=[];for(let i=0;i<256;i++){p.push(i);VT[i]=R()}
 for(let i=255;i>0;i--){const j=R()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PM[i]=p[i&255]}
function vn(x,y,z){ // smooth random field, 0..1
 const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let u=x-X,v=y-Y,w=z-Z;u*=u*(3-2*u);v*=v*(3-2*v);w*=w*(3-2*w);
 const a=PM[X&255],b=PM[X+1&255],y0=Y&255,y1=Y+1&255,z0=Z&255,z1=Z+1&255,aa=PM[a+y0],ab=PM[a+y1],ba=PM[b+y0],bb=PM[b+y1];
 const m0=VT[PM[aa+z0]],m1=VT[PM[aa+z1]],n0=VT[PM[ab+z0]],n1=VT[PM[ab+z1]],o0=VT[PM[ba+z0]],o1=VT[PM[ba+z1]],q0=VT[PM[bb+z0]],q1=VT[PM[bb+z1]];
 const p0=m0+(m1-m0)*w,p1=n0+(n1-n0)*w,p2=o0+(o1-o0)*w,p3=q0+(q1-q0)*w,s0=p0+(p1-p0)*v,s1=p2+(p3-p2)*v;return s0+(s1-s0)*u}
function fbm(x,y,z,o){let s=0,a=.5,t=0;while(o--){s+=a*vn(x,y,z);t+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7;z=z*2.03+31.3}return s/t}
const sm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
const rgb=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]};

/* ---------- what each world looks like ----------
 m: map file · lon, lat: the point facing you · roll: tilt of the axis · col: true average colour, for black-and-white maps · con: contrast of the map
 atm: colour of the air at the edge · t: kind of made-up surface (rock, gas, terra, lava, neb) */
const W={
 mercury:{m:'mercury',col:'#9d948b',con:1.15,lon:30},venus:{m:'venus',lon:0,atm:'#ffe9b0'},earth:{m:'earth',lon:-88,lat:22,atm:'#7db8ff'},mars:{m:'mars',lon:62,lat:8,atm:'#ffb48a',sat:.82},
 vesta:{m:'vesta',col:'#a39a8c',con:.9,lat:-15,rough:1},ceres:{m:'ceres',col:'#7d7872',con:.8,lon:-120,lat:8,lights:[-120.6,19.6]},pallas:{t:'rock',col:'#9b9893',cr:46,big:.3},hygiea:{t:'rock',col:'#6a6662',cr:26,big:.2},
 jupiter:{m:'jupiter',lon:-50,lat:-6,roll:.05,gas:1},saturn:{m:'saturn',lat:12,roll:-.2,gas:1,sat:1.15},uranus:{t:'gas',cols:['#a9dfe6','#9fdbe3','#b5e6ea','#a0d9e2','#8fcfda'],turb:.004,roll:1.3,atm:'#d8fbff'},neptune:{m:'neptune',lon:20,lat:-10,roll:.4,atm:'#8fb4ff',gas:1},
 orcus:{t:'rock',col:'#aeb0b6',cr:24,pale:'#dfeaf5'},pluto:{m:'pluto',col:'#cbb196',con:.85,lon:178,lat:20,atm:'#a8c8ff',warm:'#7a4632'},salacia:{t:'rock',col:'#5f534d',cr:20},haumea:{t:'rock',col:'#dfe0e2',cr:14,spot:[.75,.05,.35,'#a8483f'],v:.12},
 quaoar:{t:'rock',col:'#93604d',cr:20},makemake:{t:'rock',col:'#bd8263',cr:12,pale:'#e6b79a',v:.35},gonggong:{t:'rock',col:'#9c4b36',cr:16,pale:'#c98f74'},eris:{t:'rock',col:'#dedfe2',cr:14,v:.14},sedna:{t:'rock',col:'#a8442c',cr:12,v:.2},
 proxb:{t:'terra',sea:'#3a2a30',land:['#6e3a2c','#a8644a'],ice:.86,cloud:.35,lvl:.42,sun:'#ffb59a',atm:'#ff8a6a'},trappist1e:{t:'terra',sea:'#2c5272',land:['#5a4c40','#8a7660'],ice:.8,cloud:.5,lvl:.52,sun:'#ffd0b0',atm:'#a8c8e8'},
 janssen:{t:'lava',col:'#241d20',glow:'#ff7a1a',amt:.55,atm:'#ff6a30'},gj1214b:{t:'gas',cols:['#a8cdd2','#8fbdc6','#bcdbdd','#86b4c0'],turb:.03,atm:'#d8f4f8',haze:.5},dimidium:{t:'gas',cols:['#d98a4c','#8a3f1e','#e8a868','#6e3018','#c8743a','#94481f'],turb:.05,atm:'#ff9a50',hot:'#ff7a30'},
 hd189733b:{t:'gas',cols:['#2354b8','#17408f','#3a74d8','#123576','#2a60c8'],turb:.045,atm:'#8fc0ff'},osiris:{t:'gas',cols:['#6f86c8','#4f66ac','#8ba0da','#465a9c'],turb:.04,atm:'#b8d4ff'},kepler16b:{t:'gas',cols:['#b9af9e','#948a7a','#c8bfae','#857b6c'],turb:.03,atm:'#e8dcc8'},
 j1407b:{t:'gas',cols:['#c98f5e','#9a6238','#d8a878','#885430'],turb:.035,atm:'#ffcf9a'},wasp76b:{t:'gas',cols:['#e8803c','#a83e1c','#f0a058','#7e2c1a'],turb:.05,atm:'#ff9a50',hot:'#ffb060'},kelt9b:{t:'gas',cols:['#fff2e0','#ffd8b0','#ffffff','#ffc890'],turb:.05,atm:'#bcd8ff',hot:'#ffe0b8',emit:.55},
 tres2b:{t:'gas',cols:['#191418','#0c0a0d','#221a1e','#080709'],turb:.05,atm:'#7a2420',hot:'#a02a18'},wasp12b:{t:'gas',cols:['#c8562e','#7e2814','#e07a44','#94341a'],turb:.055,atm:'#ff8a50',hot:'#ff6a28'},kepler452b:{t:'terra',sea:'#23567a',land:['#6a7038','#a88a50'],ice:.9,cloud:.5,lvl:.5,atm:'#9cc8f0'},
 phobetor:{t:'rock',col:'#57516a',cr:30,atm:'#a87cff'},methuselah:{t:'gas',cols:['#c6bba8','#a99d88','#d2c8b6','#9c907c'],turb:.03,atm:'#efe6d4'},
 moon:{m:'moon',col:'#b6b3ad',con:1.25,lon:0,lat:4},phobos:{m:'phobos',col:'#7d6d60',con:.9,lon:-60,rough:1},deimos:{m:'deimos',col:'#a4937f',con:.9,rough:1},amalthea:{t:'rock',col:'#9a4a34',cr:14,big:.35},
 io:{m:'io',lon:85,lat:-5,sat:1.35},europa:{m:'europa',col:'#cdbfa8',con:1.1,lon:150,lat:5,warm:'#8a5638'},ganymede:{m:'ganymede',col:'#8f8375',con:1.1,lon:30,lat:10},callisto:{m:'callisto',col:'#6b6056',con:.9,lon:-60,lat:10},
 janus:{t:'rock',col:'#a09c95',cr:22,big:.3},mimas:{m:'mimas',col:'#bdbcba',con:.9,lon:-84,lat:2},enceladus:{m:'enceladus',col:'#e9eef2',con:.55,lon:150,lat:-38,stripes:1},tethys:{m:'tethys',col:'#d4d3cf',con:.8,lon:-110,lat:10},dione:{m:'dione',col:'#bdbbb7',con:.9,lon:60},rhea:{m:'rhea',col:'#c4c1bb',con:.9,lon:-150},
 titan:{m:'titan',col:'#d99a3e',con:.4,lon:170,atm:'#ffc266',haze:.62},hyperion:{t:'rock',col:'#ab9170',cr:110,big:.17,deep:1.7,dark:'#33271b'},iapetus:{m:'iapetus',col:'#d8d2c6',con:.7,lon:-8,two:'#3a2c20'},phoebe:{m:'phoebe',col:'#57504a',con:.9,rough:1},
 puck:{t:'rock',col:'#676563',cr:26,big:.3},miranda:{t:'rock',col:'#a9abad',cr:20,groove:1},ariel:{t:'rock',col:'#bab7b2',cr:24,groove:.5},umbriel:{t:'rock',col:'#5b5957',cr:34,bright:[.1,.62,.2,'#cfccc7']},titania:{t:'rock',col:'#a2978d',cr:34,groove:.35},oberon:{t:'rock',col:'#8c7e73',cr:38},sycorax:{t:'rock',col:'#9e5b43',cr:14},
 despina:{t:'rock',col:'#575553',cr:14},galatea:{t:'rock',col:'#605e5b',cr:14},larissa:{t:'rock',col:'#5a5754',cr:18},proteus:{t:'rock',col:'#55524e',cr:20,big:.5},triton:{m:'triton',lon:10,lat:-22,sat:.45,col3:'#dcbfb0',atm:'#ffd8e8'},nereid:{t:'rock',col:'#9c9b98',cr:18},
 vanth:{t:'rock',col:'#857b76',cr:14},charon:{m:'charon',col:'#a09a94',con:.8,lon:0,lat:36,pole:'#6e3527'},styx:{t:'rock',col:'#bfbdb8',cr:8},nix:{t:'rock',col:'#cbc8c3',cr:10,spot:[.45,.1,.3,'#a65a46']},kerberos:{t:'rock',col:'#a19e99',cr:12},hydra:{t:'rock',col:'#dedcd7',cr:12},
 actaea:{t:'rock',col:'#574c47',cr:10},namaka:{t:'rock',col:'#e2e2de',cr:10,v:.1},hiiaka:{t:'rock',col:'#e9e9e6',cr:10,v:.1},weywot:{t:'rock',col:'#8c6254',cr:10},xiangliu:{t:'rock',col:'#98503d',cr:10},dysnomia:{t:'rock',col:'#4f4a47',cr:12},
 asteroid:{t:'rock',col:'#7d7267',cr:26,big:.34},etacar:{t:'neb',cols:['#6e3020','#f0b088','#ffe6cc']},crab:{t:'neb',cols:['#5a2050','#ff8a5c','#9fe0ff']}
};
for(const k of['sun','proxima','alphacen','sirius','vega','arcturus','capella','castor','aldebaran','algol','polaris','pleiades','betelgeuse','antares','rigel','trapezium','tabby','vycma','uyscuti','omegacen','st218','pistol','r136a1'])W[k]={t:'star'};
Object.keys(W).forEach((k,i)=>W[k].seed=i*7.31+3);

/* ---------- maps ---------- */
const MAPS={}; // name -> {big, small, w, h, mean} once loaded, {bad:true} when the file is missing
let hot=[];    // big maps kept in memory, newest last
const loading={};
function pixels(img,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(img,0,0,w,h);return{w,h,d:x.getImageData(0,0,w,h).data}}
function fetchMap(n){return loading[n]||(loading[n]=new Promise(res=>{const i=new Image();i.onload=()=>{try{
  const o=MAPS[n]=MAPS[n]||{};if(!o.small){o.small=pixels(i,256,128);let s=0;const d=o.small.d;for(let k=0;k<d.length;k+=4)s+=d[k]*.3+d[k+1]*.59+d[k+2]*.11;o.mean=Math.max(20,s/(d.length/4))}
  const cut=level===0?512:i.width;o.big=pixels(i,Math.min(i.width,cut),Math.min(i.width,cut)/2);hot=hot.filter(k=>k!==n);hot.push(n);while(hot.length>4)MAPS[hot.shift()].big=null}
  catch(e){MAPS[n]={bad:true}}delete loading[n];res()};i.onerror=()=>{MAPS[n]={bad:true};delete loading[n];res()};i.src=BASE+'maps/'+n+'.webp'}))}
let BASE='';
const has=id=>!!W[id]||!!PH[id];
/* ---------- pictures: real galaxies, nebulae, rockets and spacecraft, cut out of photos or drawn from 3D models (space/, credits: README) ----------
 e: half of the longest side, in stamp radii. A picture that is missing or still loading falls back to the cartoon. */
const PH={},PI={};
function addPhoto(id,o){PH[id]=o}
function fetchPhoto(id){return PI[id]?PI[id].p:(PI[id]={ok:false,done:false},PI[id].p=new Promise(res=>{const o=PI[id],i=o.img=new Image(),end=ok=>{o.ok=ok;o.done=true;res()};i.onload=()=>end(true);i.onerror=()=>end(false);i.src=BASE+(PH[id].dir||'space/')+id+'.webp'}))}
// pictures with fit fill a thumbnail by themselves; the others have their size in the stamp's own th
const fit=id=>PH[id]&&PH[id].fit&&PI[id]&&PI[id].ok?.47/PH[id].e:0;
function photo(c,id,x,y,r){const o=PI[id];if(!o||!o.ok)return false;const i=o.img,k=PH[id].e*2*r/Math.max(i.naturalWidth,i.naturalHeight),w=i.naturalWidth*k,h=i.naturalHeight*k;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(i,x-w/2,y-h/2,w,h);return true}
// is everything there to draw this stamp at radius r? (small drawings only need the small copy of the map)
function ready(id,r){if(PH[id])return!!(PI[id]&&PI[id].done);const w=W[id];if(!w||!w.m)return true;const o=MAPS[w.m];return!!(o&&(o.bad||(r<=72?o.small:o.big)))}
const load=id=>PH[id]?fetchPhoto(id):W[id]&&W[id].m?fetchMap(W[id].m):Promise.resolve();

/* ---------- one globe, pixel by pixel ----------
 g: outline {rx, ry, k(angle)} as parts of the radius. Returns a canvas with the globe in the middle; E = its half-size. */
const CACHE=new Map();
function bucket(r){const cap=CAPS[level];for(const s of SIZES)if(s>=r||s>=cap)return s;return SIZES[SIZES.length-1]}
function globe(id,r,g,sub){
 const B=bucket(r),mp=W[id].m&&MAPS[W[id].m],K=q=>[id,B,g.key||'o',sub||0,q].join('|'),best=!W[id].m||(mp&&(mp.bad||mp.big||B<=72)),key=K(best?1:0);let hit=CACHE.get(K(1))||CACHE.get(key);if(hit){CACHE.delete(key);CACHE.set(key,hit);return hit}
 const w=W[id],E=Math.ceil(B*Math.max(g.rx,g.ry)*(g.k?1.25:1))+2,N=E*2,cv=document.createElement('canvas');cv.width=cv.height=N;const c=cv.getContext('2d'),img=c.createImageData(N,N);
 surface(img.data,N,E,B,w,g,sub||0);c.putImageData(img,0,0);
 hit={cv,E,B};CACHE.set(key,hit);let px=0;for(const v of CACHE.values())px+=v.cv.width*v.cv.width;
 const max=[2e6,8e6,16e6][level];while(px>max&&CACHE.size>1){const[k,v]=CACHE.entries().next().value;px-=v.cv.width*v.cv.width;CACHE.delete(k)}
 return hit}
const LX=-.44,LY=.48,LZ=.758; // where the light comes from: up and to the left, like the cartoon shine
/* What a world looks like at the point q of its globe, without any light: painter(...) -> paint(qx,qy,qz,X,ny,V), X,ny: where that is on the screen.
   V: red, green, blue, how much it glows by itself, the slope of the crater walls there (a vector: times the light it gives their shading), and shading that does not turn along.
   surface() lights it for the paper; alive.js paints the whole globe with it once, flat like a map, and then turns that */
function painter(w,sub,B){
 const m=w.m&&MAPS[w.m]&&!MAPS[w.m].bad?MAPS[w.m]:null,map=m&&(B<=72?m.small:m.big||m.small),M=map&&map.d,mw=map&&map.w,mh=map&&map.h;
 const col=w.col?rgb(w.col):[150,150,150],kind=map?'map':w.t||'rock',S=w.seed+sub*5,oct=B<60?3:B<160?4:5;
 const cols=w.cols&&w.cols.map(rgb),pale=w.pale&&rgb(w.pale),land=w.land&&w.land.map(rgb),sea=w.sea&&rgb(w.sea),lava=w.glow&&rgb(w.glow),two=w.two&&rgb(w.two),pole=w.pole&&rgb(w.pole),warm=w.warm&&rgb(w.warm),hotc=w.hot&&rgb(w.hot),drk=w.dark&&rgb(w.dark),spot=w.spot&&rgb(w.spot[3]),bright=w.bright&&rgb(w.bright[3]),sunc=w.sun?rgb(w.sun):[255,255,255];
 const gray=map&&w.col;
 const CR=[];if(kind==='rock'||(w.rough&&!map)){let s=Math.floor(S*9973)%2147483646+1;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<(w.cr||16);i++){const z=R()*2-1,a=R()*2*P,q=Math.sqrt(1-z*z),rad=.05+Math.pow(R(),2.6)*(w.big||.24);CR.push([q*Math.cos(a),z,q*Math.sin(a),rad,Math.cos(rad*1.45)])}}
 return{neb:kind==='neb',paint(qx,qy,qz,X,ny,V){let r,gg,b,emit=0,rel=0,vx=0,vy=0,vz=0;
   if(kind==='map'){
    const lon=Math.atan2(qx,qz),lat=Math.asin(qy<-1?-1:qy>1?1:qy);let u=(lon/(2*P)+.5)*mw-.5,v=(.5-lat/P)*mh-.5;if(u<0)u+=mw;if(v<0)v=0;if(v>mh-1.001)v=mh-1.001;
    const ix=u|0,iy=v|0,fx=u-ix,fy=v-iy,ix2=ix+1>=mw?0:ix+1,a0=(iy*mw+ix)*4,a1=(iy*mw+ix2)*4,b0=a0+mw*4,b1=a1+mw*4;
    const at=k=>{const t=M[a0+k]+(M[a1+k]-M[a0+k])*fx,q=M[b0+k]+(M[b1+k]-M[b0+k])*fx;return t+(q-t)*fy};
    if(gray){let L=Math.pow(Math.max(2,at(0))/m.mean,w.con||1);
     if(B>200&&!w.haze)L*=.93+.14*fbm(qx*42+S,qy*42,qz*42,2);
     r=col[0]*L;gg=col[1]*L;b=col[2]*L;
     if(warm){const t=sm(.95,.45,L)*.75;r+=(warm[0]-r)*t;gg+=(warm[1]-gg)*t;b+=(warm[2]-b)*t}
     if(two){const t=sm(.12,-.12,qx+(fbm(qx*3+S,qy*3,qz*3,4)-.5)*.5+Math.max(0,Math.abs(qy)-.55)*1.3)*.93;r+=(two[0]*(.6+.4*L)-r)*t;gg+=(two[1]*(.6+.4*L)-gg)*t;b+=(two[2]*(.6+.4*L)-b)*t}
     if(pole){const t=sm(.72,.95,qy+(fbm(qx*4+S,qy*4,qz*4,3)-.5)*.25)*.75;r+=(pole[0]*L*1.2-r)*t;gg+=(pole[1]*L*1.2-gg)*t;b+=(pole[2]*L*1.2-b)*t}
     if(w.stripes){ // the blue "tiger stripes" at the south pole
      if(qy<-.45){const f=sm(-.45,-.75,qy),s=Math.abs(((qx*1.1+qz*.5+(fbm(qx*4,qy*4,qz*4,3)-.5)*.35)*4.2%1+1)%1-.5);const t=f*sm(.11,.03,s)*.8;r+=(60-r)*t;gg+=(150-gg)*t;b+=(190-b)*t}}
     if(w.lights){const a=w.lights[0]*P/180,e=w.lights[1]*P/180,c2=Math.cos(e),q=qx*Math.sin(a)*c2+qy*Math.sin(e)+qz*Math.cos(a)*c2,t=sm(.9975,.9995,q);r+=(255-r)*t;gg+=(255-gg)*t;b+=(255-b)*t}
    }else{r=at(0);gg=at(1);b=at(2);const sat=w.sat;if(sat){const L=r*.3+gg*.59+b*.11;r=L+(r-L)*sat;gg=L+(gg-L)*sat;b=L+(b-L)*sat;if(w.col3){const c3=rgb(w.col3),t=L/150;r=r*.35+c3[0]*t*.65;gg=gg*.35+c3[1]*t*.65;b=b*.35+c3[2]*t*.65}}
     if(B>200&&!w.gas){const f=.95+.1*fbm(qx*40+S,qy*40,qz*40,2);r*=f;gg*=f;b*=f}}
    if(w.haze){r+=(col[0]-r)*w.haze;gg+=(col[1]-gg)*w.haze;b+=(col[2]-b)*w.haze}
   }else if(kind==='gas'){
    const t1=fbm(qx*2.2+S,qy*5,qz*2.2,oct)-.5,t2=fbm(qx*7+S,qy*22,qz*7,oct)-.5,lat=qy+t1*(w.turb||.03)*4+t2*(w.turb||.03)*1.6;
    const n=cols.length,f=((lat*.5+.5)*n*1.9+S)%n,a=f|0,q=sm(.15,.85,f-a),A=cols[a%n],C=cols[(a+1)%n],k=1+t2*(w.turb||.03)*9;
    r=(A[0]+(C[0]-A[0])*q)*k;gg=(A[1]+(C[1]-A[1])*q)*k;b=(A[2]+(C[2]-A[2])*q)*k;
    if(w.haze){const c0=cols[0];r+=(c0[0]-r)*w.haze;gg+=(c0[1]-gg)*w.haze;b+=(c0[2]-b)*w.haze}
    if(hotc)emit=.5*sm(.35,1,fbm(qx*3+S,qy*6,qz*3,oct));if(w.emit)emit=Math.max(emit,w.emit)
   }else if(kind==='terra'){
    const h=fbm(qx*1.7+S,qy*1.7,qz*1.7,oct+1),t=sm(w.lvl-.015,w.lvl+.015,h),q=sm(w.lvl,w.lvl+.2,h+ (fbm(qx*9+S,qy*9,qz*9,3)-.5)*.12),dep=.75+.5*h;
    r=sea[0]*dep+(land[0][0]+(land[1][0]-land[0][0])*q-sea[0]*dep)*t;gg=sea[1]*dep+(land[0][1]+(land[1][1]-land[0][1])*q-sea[1]*dep)*t;b=sea[2]*dep+(land[0][2]+(land[1][2]-land[0][2])*q-sea[2]*dep)*t;
    const ic=sm(w.ice-.05,w.ice+.03,Math.abs(qy)+(h-.5)*.35);r+=(238-r)*ic;gg+=(242-gg)*ic;b+=(248-b)*ic;
    const wx=fbm(qx*2+S+9,qy*2,qz*2,3),cf=sm(.52,.74,fbm(qx*3+wx*2.2+S,qy*5+wx*1.6,qz*3,oct+1))*w.cloud*1.7,ca=cf>.95?.95:cf;r+=(246-r)*ca;gg+=(248-gg)*ca;b+=(250-b)*ca;
    r*=sunc[0]/255;gg*=sunc[1]/255;b*=sunc[2]/255
   }else if(kind==='lava'){
    const n1=fbm(qx*2.6+S,qy*2.6,qz*2.6,oct),n2=fbm(qx*6+S+40,qy*6,qz*6,oct),k=.55+n2*.9;r=col[0]*k;gg=col[1]*k;b=col[2]*k;
    const cr1=1-Math.min(1,Math.abs(n1-.5)*16),cr2=1-Math.min(1,Math.abs(n2-.5)*11),f=Math.max(cr1,cr2*.6*sm(.45,.6,n1),sm(.6,.72,n1));
    r+=(lava[0]*1.1-r)*f;gg+=(lava[1]*(.55+.6*f)-gg)*f;b+=(lava[2]*(.4+1.5*f*f*f)-b)*f;emit=f*.95
   }else{ // rock and ice: blotches, then craters with a lit wall and a shaded wall
    const n1=fbm(qx*2.1+S,qy*2.1,qz*2.1,oct),n2=fbm(qx*11+S,qy*11,qz*11,3);let k=1+(n1-.5)*(w.v===undefined?.55:w.v)*2+(n2-.5)*.22;
    r=col[0];gg=col[1];b=col[2];if(pale){const t=sm(.5,.68,n1);r+=(pale[0]-r)*t;gg+=(pale[1]-gg)*t;b+=(pale[2]-b)*t}
    let dk=0;
    for(let q=0;q<CR.length;q++){const C=CR[q],dt=qx*C[0]+qy*C[1]+qz*C[2];if(dt<C[4])continue;const an=Math.acos(dt>1?1:dt),t=an/C[3];
     const h=t<1?t*t*1.9-(t>.8?(t-.8)*5.5:0):-(1.45-t)*1.5,s=Math.sin(an)||1e-4;
     {const e=h/s*-.5*(w.deep||1);vx+=e*(qx-C[0]*dt);vy+=e*(qy-C[1]*dt);vz+=e*(qz-C[2]*dt)}if(t<.85)dk=Math.max(dk,(1-t)*(drk?1.6:.22))}
    if(w.groove){const s=Math.sin((qx*.8+qy*.6+(n1-.5)*.6)*46),f=sm(.5,.56,fbm(qx*1.6+S+60,qy*1.6,qz*1.6,2));rel+=s*.13*f*w.groove;k*=1+f*.1*w.groove}
    r*=k;gg*=k;b*=k;if(dk>0){if(dk>1)dk=1;if(drk){r+=(drk[0]-r)*dk;gg+=(drk[1]-gg)*dk;b+=(drk[2]-b)*dk}else{r*=1-dk;gg*=1-dk;b*=1-dk}}
    if(spot){const e=Math.hypot(X-w.spot[0]+(n1-.5)*.3,ny-w.spot[1]),t=sm(w.spot[2],w.spot[2]*.6,e)*.85;r+=(spot[0]-r)*t;gg+=(spot[1]-gg)*t;b+=(spot[2]-b)*t}
    if(bright){const e=Math.hypot(X-w.bright[0],(ny-w.bright[1])*1.6),t=sm(.07,.02,Math.abs(e-w.bright[2]))*.9;r+=(bright[0]-r)*t;gg+=(bright[1]-gg)*t;b+=(bright[2]-b)*t}
   }
   V[0]=r;V[1]=gg;V[2]=b;V[3]=emit;V[4]=vx;V[5]=vy;V[6]=vz;V[7]=rel}}}
// how the globe is turned towards us, and the light in its own frame, for crater walls
function stance(w,sub){const lon=(w.lon||0)*P/180+sub*1.7,lat=(w.lat||0)*P/180,cr=Math.cos(w.roll||0),sr=Math.sin(w.roll||0),cl=Math.cos(lat),sl=Math.sin(lat),co=Math.cos(lon),so=Math.sin(lon),r1x=LX*cr-LY*sr,r1y=LX*sr+LY*cr,ly=r1y*cl+LZ*sl,lz=-r1y*sl+LZ*cl;
 return{cr,sr,cl,sl,co,so,ly,lbx:r1x*co+lz*so,lbz:-r1x*so+lz*co}}
function surface(D,N,E,B,w,g,sub){
 const{cr,sr,cl,sl,co,so,ly,lbx,lbz}=stance(w,sub),{neb,paint}=painter(w,sub,B),V=new Float64Array(8),S=w.seed+sub*5,oct=B<60?3:B<160?4:5,atm=w.atm&&rgb(w.atm),hotc=w.hot&&rgb(w.hot),cols=neb&&w.cols.map(rgb);
 const Kt=g.k?Float32Array.from({length:361},(_,i)=>g.k(i/360*2*P-P)):null,edge=B*Math.min(g.rx,g.ry);
 for(let j=0;j<N;j++){const dy=(j+.5-E)/(B*g.ry);if(dy<-1.4||dy>1.4)continue;
  for(let i=0;i<N;i++){let X=(i+.5-E)/(B*g.rx),Y=dy;
   if(Kt){const k=Kt[Math.round((Math.atan2(Y,X)+P)*57.29578)]||1;X/=k;Y/=k}
   const d2=X*X+Y*Y;if(d2>1.12)continue;const d=Math.sqrt(d2);let al=(1-d)*edge+.5;if(al<=0)continue;if(al>1)al=1;
   const o=(j*N+i)*4,nz=d2<1?Math.sqrt(1-d2):0,ny=-Y;let r,gg,b;
   // screen -> globe
   const x1=X*cr-ny*sr,y1=X*sr+ny*cr,qy=y1*cl+nz*sl,z2=-y1*sl+nz*cl,qx=x1*co+z2*so,qz=-x1*so+z2*co;
   let lit=X*LX+ny*LY+nz*LZ;
   if(neb){
    const f=fbm(qx*3+S,qy*3,qz*3,oct+1),f2=1-Math.abs(fbm(qx*5+S+20,qy*5,qz*5,oct)-.5)*5,q=sm(.3,.75,f+Math.max(0,f2)*.18);const A=cols[0],C=cols[1],F=cols[2];
    r=A[0]+(C[0]-A[0])*q;gg=A[1]+(C[1]-A[1])*q;b=A[2]+(C[2]-A[2])*q;if(f2>0){const t=f2*f2*.7;r+=(F[0]-r)*t;gg+=(F[1]-gg)*t;b+=(F[2]-b)*t}
    D[o]=r;D[o+1]=gg;D[o+2]=b;D[o+3]=255*al*sm(1,.72,d+(f-.5)*.4)*(.55+.45*q);continue
   }
   paint(qx,qy,qz,X,ny,V);r=V[0];gg=V[1];b=V[2];const emit=V[3],rel=V[4]*lbx+V[5]*ly+V[6]*lbz+V[7];
   // day side, soft edge to the night side (never quite black, so a face still shows)
   lit+=rel*(lit>0?1:.2);const day=lit<=-.08?0:sm(-.08,1,lit)*.35+Math.max(0,lit)*.78,sh=.13+day*1.02;let f=sh>emit?sh:emit;
   r*=f;gg*=f;b*=f;
   if(hotc&&sh<.6){const t=(.6-sh)*.8;r+=hotc[0]*t*.55;gg+=hotc[1]*t*.45;b+=hotc[2]*t*.4}
   if(atm){const q=(1-nz)*(1-nz)*(1-nz)*(.2+day)*.85;r+=(atm[0]-r)*q;gg+=(atm[1]-gg)*q;b+=(atm[2]-b)*q}
   if(r>170)r=170+85*(1-Math.exp((170-r)/85));if(gg>170)gg=170+85*(1-Math.exp((170-gg)/85));if(b>170)b=170+85*(1-Math.exp((170-b)/85)); // bright ice keeps its detail
   D[o]=r;D[o+1]=gg;D[o+2]=b;D[o+3]=255*al}}
}
function put(c,h,x,y,r){const s=r/h.B;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(h.cv,x-h.E*s,y-h.E*s,h.E*2*s,h.E*2*s)}
/* For alive.js. TAP: a list; as long as there is one nothing is painted, every globe only says where it is. STILL: no eruptions.
   VARY: a number that belongs to the stamp: its star has other blotches, and its eruptions stand somewhere else */
let TAP=null,STILL=false,VARY=0;
const pix=(c,r)=>{const t=c.getTransform?c.getTransform():null;return r*(t?Math.hypot(t.a,t.b):1)};
// a planet or moon. g: {rx, ry, k, rot, key}
function body(c,id,x,y,r,g,sub){
 if(TAP){TAP.push({id,x,y,r,g,sub:sub||0,m:c.getTransform()});return}
 const w=W[id],h=globe(id,pix(c,r*Math.max(1,g.rx,g.ry)),g,sub);
 if(w.atm&&w.t!=='neb'){const q=w.atm,[R,G,B]=rgb(q),gr=c.createRadialGradient(x,y,r*.97,x,y,r*1.13);gr.addColorStop(0,`rgba(${R},${G},${B},.5)`);gr.addColorStop(1,`rgba(${R},${G},${B},0)`);if(g.rx===1&&g.ry===1){c.fillStyle=gr;c.beginPath();c.arc(x,y,r*1.13,0,7);c.fill()}}
 if(g.rot){c.save();c.translate(x,y);c.rotate(g.rot);put(c,h,0,0,r);c.restore()}else put(c,h,x,y,r)}

/* ---------- stars ----------
 Colour follows temperature. Cool ones boil in big blotches, hot ones are smooth; the edge is always darker and redder (limb darkening). */
const TC={M:['#5e1204','#e2481a','#ffb46a'],K:['#8a3306','#f58a2c','#ffdf9c'],G:['#b05a08','#ffc23c','#fffbe0'],F:['#b08c40','#ffeeb4','#ffffff'],A:['#7f90c0','#e6ecff','#ffffff'],B:['#3f62b8','#a9c6ff','#ffffff'],O:['#2a48a8','#7ea4ff','#f0f5ff']};
function star(c,x,y,r,T,seed,o){
 o=o||{};const vi=VARY%4;if(TAP){TAP.push({T,seed,x,y,r,o,vi,m:c.getTransform()});return}
 const g={rx:o.rx||1,ry:o.ry||1,k:o.k||null},cool=T==='M'||T==='K',B=bucket(pix(c,r)),key=['*',T,seed,vi,o.cells||0,g.rx,B].join('|'),C=TC[T].map(rgb);
 // corona: a tight bright rim and a wide soft glow, a little uneven
 if(o.glow!==0){const R=r*(o.glow||1.5)*1.12,q=C[1].join(','),gr=c.createRadialGradient(x,y,r*.9,x,y,R);gr.addColorStop(0,`rgba(${C[2].join(',')},.75)`);gr.addColorStop(.12,`rgba(${q},.42)`);gr.addColorStop(.45,`rgba(${q},.13)`);gr.addColorStop(1,`rgba(${q},0)`);c.fillStyle=gr;c.beginPath();c.arc(x,y,R,0,7);c.fill()}
 let h=CACHE.get(key);
 if(!h){const E=Math.ceil(B*Math.max(g.rx,g.ry)*(g.k?1.25:1))+2,N=E*2,cv=document.createElement('canvas');cv.width=cv.height=N;const x2=cv.getContext('2d'),img=x2.createImageData(N,N),D=img.data,S=(seed%97)*1.37+5+vi*11.3,oct=B<60?3:5,fr=o.cells?2.3+o.cells*.12:cool?7:10,amt=o.cells?1.05:cool?.75:T==='G'?.5:.22;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){let X=(i+.5-E)/(B*g.rx),Y=(j+.5-E)/(B*g.ry);if(g.k){const k=g.k(Math.atan2(Y,X));X/=k;Y/=k}
   const d2=X*X+Y*Y;if(d2>1.1)continue;const d=Math.sqrt(d2);let al=(1-d)*B*Math.min(g.rx,g.ry)+.5;if(al<=0)continue;if(al>1)al=1;const z=d2<1?Math.sqrt(1-d2):0;
   const n=fbm(X*fr+S,Y*fr,z*fr,oct),fine=vn(X*fr*5+S,Y*fr*5,z*fr*5),big=fbm(X*1.6+S+30,Y*1.6,z*1.6,3);
   let I=.68+(n-.5)*amt*1.5+(fine-.5)*amt*.25+(big-.5)*amt*.5;
   if(!o.cells&&T!=='A'&&T!=='B'&&T!=='O'){const s=sm(.69,.76,fbm(X*3.2+S+60,Y*4.4,z*3.2,3));I*=1-s*.72} // star spots
   I*=.34+.66*Math.pow(z,.5);
   const q=(j*N+i)*4,t=I<.5?I*2:Math.min(1,(I-.5)*2),a=I<.5?C[0]:C[1],b=I<.5?C[1]:C[2];D[q]=a[0]+(b[0]-a[0])*t;D[q+1]=a[1]+(b[1]-a[1])*t;D[q+2]=a[2]+(b[2]-a[2])*t;D[q+3]=255*al}
  x2.putImageData(img,0,0);h={cv,E,B};CACHE.set(key,h)}
 put(c,h,x,y,r)}
// glowing arches of gas standing on the edge of a star. at: angle, w: how wide apart the feet are (radians), hgt: height
function flare(c,x,y,r,at,w,hgt,T,seed){
 if(TAP||STILL)return;const own=!TC[T],C=(TC[T]||T).map(rgb);if(!own)at+=VARY*1.9;let s=seed*131+7;const R=()=>(s=(s*16807)%2147483647)/2147483647;c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
 const px=Math.cos(at),py=Math.sin(at),q=c.createRadialGradient(x+px*r,y+py*r,0,x+px*r,y+py*r,r*hgt*1.3);q.addColorStop(0,`rgba(${C[1].join(',')},.55)`);q.addColorStop(1,`rgba(${C[1].join(',')},0)`);c.fillStyle=q;c.beginPath();c.arc(x+px*r,y+py*r,r*hgt*1.3,0,7);c.fill();
 for(let i=0;i<16;i++){const k=.45+R()*.62,a0=at-w*k*(.8+R()*.4),a1=at+w*k*(.8+R()*.4),h=hgt*k*1.42*(.8+R()*.35),hot=i>10;
  c.strokeStyle=`rgba(${(hot?C[2]:C[1]).join(',')},${hot?.5:.3})`;c.lineWidth=r*(hot?.014:.035)*(.6+R());
  c.beginPath();c.moveTo(x+Math.cos(a0)*r*.985,y+Math.sin(a0)*r*.985);const m=1+h;c.bezierCurveTo(x+Math.cos(a0)*r*m,y+Math.sin(a0)*r*m,x+Math.cos(a1+w*.12)*r*m,y+Math.sin(a1+w*.12)*r*m,x+Math.cos(a1)*r*.985,y+Math.sin(a1)*r*.985);c.stroke()}
 c.restore()}

// an eruption: a wide sheet of glowing gas tearing loose from the edge and leaning over, with blobs thrown clear. hgt: how far it reaches
function burst(c,x,y,r,at,hgt,T,seed){
 if(TAP||STILL)return;const own=!TC[T],C=(TC[T]||T).map(rgb);if(!own)at+=VARY*1.9;let s=seed*173+11;const R=()=>(s=(s*16807)%2147483647)/2147483647,col=(q,a)=>`rgba(${q.join(',')},${a})`,warm=[255,150,50];c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.translate(x,y);c.rotate(at);
 // threads side by side: rooted along the edge (u = -1..1), drawn together above it, then fanning out and bending sideways
 const pt=(u,t)=>{const w=.15*(1-t)*(1-t)+.05+.2*t*t;return[r*(Math.sqrt(1-Math.pow(u*.15,2))-.015+hgt*t*(1-.12*u*u)),r*(u*w+hgt*.75*Math.pow(t,1.8))]};
 for(let i=0;i<46;i++){const hot=i>30,u=(R()*2-1)*(hot?.55:1),end=.5+R()*.5,ph=R()*6.283,wob=.012+R()*.016;c.beginPath();
  for(let k=0;k<=20;k++){const t=k/20*end,[a,b]=pt(u,t),q=r*wob*Math.sin(ph+t*7)*t*2;k?c.lineTo(a,b+q):c.moveTo(a,b+q)}
  const[ex,ey]=pt(u,end),[sx,sy]=pt(u,0),g=c.createLinearGradient(sx,sy,ex,ey);g.addColorStop(0,col(hot?C[2]:C[1],hot?.42:.3));g.addColorStop(.5,col(hot?C[1]:warm,.24));g.addColorStop(1,col(warm,0));c.strokeStyle=g;c.lineWidth=r*(hot?.012:.03)*(.6+R()*.8);c.stroke()}
 for(let i=0;i<11;i++){const t=.9+R()*.4,[a,b]=pt(R()*2-1,t),z=r*(.008+R()*.014);c.fillStyle=col(warm,.75*(1.45-t));c.beginPath();c.arc(a,b,z,0,7);c.fill()}
 c.restore()}

/* ---------- rings: many thin bands of ice and dust instead of one ribbon ---------- */
function ring(c,x,y,rx,ry,rot,front,w,col){
 const n=level===0?14:Math.max(8,Math.min(46,Math.round(pix(c,w)*.7))),q=rgb(col),k=ry/rx;c.save();c.translate(x,y);c.rotate(rot);c.scale(1,k);c.lineCap='butt';
 for(let i=0;i<n;i++){const t=(i+.5)/n,R=rx-w*.62+w*1.24*t;const a=.35+.65*vn(t*17+3,rx/w*3.1,1.5),l=.62+.5*vn(t*23+9,2.5,.5);
  c.globalAlpha=Math.min(1,a);c.strokeStyle=`rgb(${Math.min(255,q[0]*l)|0},${Math.min(255,q[1]*l)|0},${Math.min(255,q[2]*l)|0})`;c.lineWidth=w*1.24/n*1.12;c.beginPath();c.arc(0,0,R,front?0:P,front?P:2*P);c.stroke()}
 c.restore()}

// Saturn's rings at their real distances: C (see-through), B (bright, nearly solid), Cassini gap, A with the Encke gap, and the thread of the F ring. k: how far they are tipped
function saturn(c,x,y,r,rot,k,front){
 const R0=1.2,R1=2.34,n=level===0?36:Math.max(24,Math.min(120,Math.round(pix(c,r)*1.1))),dR=(R1-R0)/n;c.save();c.translate(x,y);c.rotate(rot);c.scale(1,k);c.lineCap='butt';c.lineWidth=r*dR*1.4;
 for(let i=0;i<n;i++){const R=R0+(i+.5)*dR,f=vn(R*46,1.5,.5),g=vn(R*17+5,2.5,.5);let a,l,q;
  if(R<1.53){a=.1+.32*sm(1.2,1.53,R)*(.6+.8*f);l=.62+.2*g;q=[205,184,150]}
  else if(R<1.95){const t=sm(1.53,1.72,R);a=.82+.17*t;l=.86+.2*t+.16*f+.12*(g-.5);q=[238,216,172]}
  else if(R<2.03){a=.1+.12*f;l=.55;q=[190,172,146]}
  else if(R<2.275){a=R>2.205&&R<2.22+dR*.5?.1:.74+.14*g;l=.84+.14*f;q=[224,205,168]}
  else{a=R>2.31&&R<2.31+Math.max(dR,.014)?.3:0;l=.85;q=[224,210,184]}
  if(a<=0)continue;l=Math.min(l,1.06);c.globalAlpha=a;const arc=(A,B,m)=>{c.strokeStyle=`rgb(${Math.min(255,q[0]*l*m)|0},${Math.min(255,q[1]*l*m)|0},${Math.min(255,q[2]*l*m)|0})`;c.beginPath();c.arc(0,0,r*R,A,B);c.stroke()};
  if(front)arc(0,P,1);else{const w=Math.asin(1/R),A=2*P-.95-w,B=Math.min(2*P,2*P-.95+w);arc(P-.004,A,1);arc(A,B,.16);if(B<2*P)arc(B,2*P+.004,1)}} // the planet's shadow lies across the back
 c.restore()}

/* clouds of glowing gas and dust: see-through wisps, thicker near the middle, or in a ring (hole > 0) */
function cloud(c,x,y,r,cols,seed,al,hole,sx,sy){
 const B=Math.min(bucket(pix(c,r)),level===0?72:240),key=['~',cols.join(),seed,B,hole||0].join('|');let h=CACHE.get(key);
 if(!h){const N=B*2,cv=document.createElement('canvas');cv.width=cv.height=N;const x2=cv.getContext('2d'),img=x2.createImageData(N,N),D=img.data,C=cols.map(rgb),oct=B<60?4:6;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=(i+.5)/B-1,Y=(j+.5)/B-1,d=Math.sqrt(X*X+Y*Y);if(d>=1)continue;
   const w=fbm(X*2+seed,Y*2,1.7,3)-.5,f=fbm(X*2.6+w*2.4+seed,Y*2.6+w*1.8,4.1,oct),fi=1-Math.min(1,Math.abs(fbm(X*4+w*3+seed+30,Y*4,8.3,oct)-.5)*9);
   const e=d+w*.5,fall=hole?sm(hole-.3,hole,e)*sm(1,hole+.02,e):sm(1,.25,e),t=sm(.34,.72,f),a=fall*sm(1,.9,d)*(t*.75+fi*fi*.4),q=(j*N+i)*4,m=t<.5?t*2:t*2-1,A=t<.5?C[0]:C[1],Z=t<.5?C[1]:C[2],g=fi*fi*.5;
   for(let k=0;k<3;k++){const v=A[k]+(Z[k]-A[k])*m;D[q+k]=v+(C[2][k]-v)*g}D[q+3]=255*Math.min(1,a)}
  x2.putImageData(img,0,0);h={cv,E:B,B};CACHE.set(key,h)}
 c.save();c.globalAlpha=al||1;c.translate(x,y);c.scale(sx||1,sy||1);put(c,h,0,0,r);c.restore()}

window.SD_REAL={tap(f){TAP=[];try{f();return TAP}finally{TAP=null}},// nothing but the globes of a tap list, exactly the way they were painted, on c with its corner at x,y
 globesOnly(c,l,x,y){for(const b of l){const m=b.m;c.setTransform(m.a,m.b,m.c,m.d,m.e-x,m.f-y);if(b.T){VARY=b.vi;star(c,b.x,b.y,b.r,b.T,b.seed,b.o)}else body(c,b.id,b.x,b.y,b.r,b.g,b.sub)}},still(f){STILL=true;try{return f()}finally{STILL=false}},vary(v){VARY=v},inside:{painter,stance,W,TC,fbm,vn,sm,rgb,bucket,light:[LX,LY,LZ]},addPhoto,photo,fit,burst,has,ready,load,body,star,flare,ring,saturn,cloud,W,
 // how dark the middle of a globe is: dark worlds get light face lines
 dark(id){if(PH[id])return!!PH[id].dark;const w=W[id];if(!w)return false;const q=w.col||w.sea||(w.cols&&w.cols[0]);if(!q)return false;const[r,g,b]=rgb(q);return r*.3+g*.59+b*.11<82},
 // how fast this device is at exactly this kind of work, in ms (best of a few tries)
 bench(){let best=1e9,s=0;for(let k=0;k<5;k++){const t=performance.now();for(let i=0;i<9000;i++)s+=fbm(i*.013,i*.007,k,5);best=Math.min(best,performance.now()-t)}return best+(s<0?1:0)},
 setLevel(n){if(n===level)return;level=n;CACHE.clear()},set base(b){BASE=b}};
})();
