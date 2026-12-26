/* Turns one recording of a long raspberry into what the Spray brush plays: node dev/raspberry.mjs recording.wav   (needs ffmpeg)
   Writes to private/: raspberry-1.ogg (the start, running straight into a middle that loops), raspberry-end-1 to -3.ogg (the last bit in three lengths, for when you let go) and
   raspberry.json (where the loop is, and the time of every flap, so the app can go from one to the other exactly on a flap). */
import {execFileSync} from 'node:child_process';import {writeFileSync,mkdirSync} from 'node:fs';
const src=process.argv[2],out=new URL('../private/',import.meta.url).pathname,SR=44100,END=.5,SLOW=25,LOOP=4.5,ENDS=[.13,.28,.5]; // END: how much of the end is not used for the loop [s]; SLOW: flaps a second in the loop; LOOP, ENDS: how long they get [s]
if(!src){console.error('usage: node dev/raspberry.mjs recording.wav');process.exit(1)}
const load=af=>{const b=execFileSync('ffmpeg',['-v','error','-i',src,'-af',af,'-ac','1','-ar',''+SR,'-f','f32le','-'],{maxBuffer:1e9});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
// repair what clipped, take out the wind on the microphone, and lift the middle: small speakers play next to nothing below 300 Hz
const raw=load('adeclip,highpass=f=40,lowpass=f=900'),x=load('adeclip,highpass=f=115:p=2,highpass=f=90:p=2,lowshelf=f=210:g=-9,highshelf=f=420:g=11:w=0.6:t=s,equalizer=f=950:t=q:w=0.8:g=6,lowpass=f=3200:p=2,lowpass=f=5200:p=2');
const smooth=(a,n)=>{const o=new Float32Array(a.length);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];o[Math.max(0,i-(n>>1))]=s/n}return o};
// where the raspberry starts and stops: from the first to the last stretch that is loud for a while
const loud=smooth(raw.map(Math.abs),SR*.1|0),mx=loud.reduce((a,b)=>Math.max(a,b));let A=loud.findIndex(v=>v>mx*.15),B=loud.length-1;while(loud[B]<mx*.05)B--;let first=0;
{const e=smooth(raw.map(Math.abs),SR*.004|0);while(A<raw.length&&e[A]<mx*.12)A++;first=A;const w=smooth(load('highpass=f=60').map(Math.abs),SR*.004|0);while(A>first-SR*.12&&Math.max(w[A],w[Math.max(0,A-SR*.012|0)])>mx*.012)A--; // back to the very first breath
 while(e[B]<mx*.05)B--;A=Math.max(0,A-SR*.006|0);B=Math.min(raw.length-1,B+SR*.012|0)}
// every flap: follow the pitch (autocorrelation), then take the loudest moment about one period after the last one
const env=smooth(raw.map(Math.abs),SR*.003|0),period=(at,near)=>{let b=-9,bl=near;for(let l=Math.max(440,near*.8|0);l<Math.min(1250,near*1.25);l+=2){let c=0,p=0,q=0;for(let i=0;i<2600;i+=3){const u=raw[at+i]||0,v=raw[at+i+l]||0;c+=u*v;p+=u*u;q+=v*v}c/=Math.sqrt(p*q)+1e-9;if(c>b){b=c;bl=l}}return bl};
const top=(a,b)=>{let m=a|0;for(let i=a|0;i<b&&i<B;i++)if(env[i]>env[m])m=i;return m};
const flaps=[top(first,first+SR*.025)];let T=SR/43;for(;;){const l=flaps[flaps.length-1];if(l+T*1.2>B)break;T=T*.4+period(Math.max(A,l-300),T)*.6;flaps.push(top(l+T*.78,l+T*1.22))}
// even out the loudness: the start may be a bit louder, the rest is level
const P=x.map(v=>v*v),pw=smooth(P,SR*.11|0),lvl=(i,t)=>{let g=t/Math.sqrt(Math.max(1e-7,pw[Math.min(B-SR*.05|0,Math.max(first+SR*.055|0,i))]));return Math.min(g,60)};
const ss=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)};
let sd=4711;const rnd=(a,b)=>a+(sd=(sd*16807)%2147483647)/2147483647*(b-a); // the same every time
/* Every flap is cut out and set down again one by one, further apart than it was: slower, but each flap still sounds like itself.
   A flap runs from the quietest moment before its peak to the quietest moment before the next one, with short fades that add up to the original when the
   distance is unchanged. */
const quiet=smooth(x.map(Math.abs),SR*.0025|0),cut=flaps.map((f,k)=>{if(!k)return A;const g=f-flaps[k-1];let m=f-g*.3|0;for(let i=f-g*.6|0;i<f-g*.2;i++)if(quiet[i]<quiet[m])m=i;return m});
const PRE=SR*.01|0,FD=SR*.0015|0,at=p=>{const i=Math.floor(p),f=p-i;return(x[i]||0)*(1-f)+(x[i+1]||0)*f},put=(to,k,pos,vol,st=1)=>{const a=cut[k],b=k+1<flaps.length?cut[k+1]:B,g=lvl(flaps[k],.13)*vol,n=(b-a)*st;pos=Math.round(pos-(flaps[k]-a)*st); // st: how much longer it gets
 for(let i=0;i<n+FD;i++){const o=pos+i;if(o>=0)to[o]=(to[o]||0)+at(a+i/st)*g*Math.min(1,i/FD)*Math.min(1,Math.max(0,(n+FD-i)/FD))}};
const fill=a=>{for(let i=0;i<a.length;i++)a[i]=a[i]||0;return a},own=k=>(flaps[k+1]-flaps[k])/SR,main=[],mark=[];
// the start as it was, then it slows down to SLOW flaps a second and the rhythm starts to wander: drifting, now and then a stumble or a quick double
let pos=flaps[0]-A,k=0,drift=0,la=0;const cutE=flaps.findLastIndex(f=>f<=B-END*SR),lo=flaps.findIndex(f=>f>A+SR*.9);
for(let end=0;!end;){const t=pos/SR,q=ss(.3,.95,t);mark.push(pos);if(!la&&t>1.1)la=mark.length-1;put(main,k,pos,(1.3-.3*q)*(1+q*rnd(-.28,.12)),1+.2*q);
 if(la&&t>1.1+LOOP)end=1;
 drift=drift*.86+rnd(-.13,.13);const z=rnd(0,1),odd=z<.07?1.55:z<.17?.62:1;pos+=SR*(own(k)*(1-q)+q*odd*(1+drift+rnd(-.1,.1))/SLOW);
 k++;if(k>=cutE-1)k=lo+(rnd(0,9)|0);else if(q===1&&rnd(0,1)<.12)k=lo+(rnd(0,cutE-1-lo)|0)} // on through the recording, with a jump now and then
// the loop goes from flap la to the last one, which gives way to flap la again: the cut falls in the quiet just before a flap
const s0=mark[la]-PRE-FD,s1=mark[mark.length-1]-PRE-FD;main.length=Math.round(s1);fill(main);
{let l1=0,l2=0;for(let i=0;i<main.length;i++){const w=rnd(-1,1);l1+=(w-l1)*.22;l2+=(l1-l2)*.06;main[i]+=(l1-l2)*.045*ss(.3,1,i/SR)}} // a little breath in between, so the gaps are not dead quiet
for(let i=0;i<SR*.15;i++)main.push(main[Math.round(s0)+i]);mark.pop();
// the ends: from the pace of the loop up to the pace of the recording's last flaps, in three lengths. All of them finish on the real last flap
const ends=ENDS.map(len=>{const g=[],a=1/SLOW,b=own(flaps.length-2);for(let t=0;t<len;){const v=a*Math.pow(b/a,Math.min(1,Math.pow(t/len,.6)));g.push(v);t+=v}
 const o=[],n=g.length+1,at=[];let p=PRE+FD;for(let i=0;i<n;i++){at.push(p);put(o,flaps.length-n+i,p,1.08);p+=(g[i]||0)*SR}fill(o);const f=SR*.008|0;for(let i=0;i<f;i++)o[o.length-1-i]*=i/f;return{o,at}});
mkdirSync(out,{recursive:true});const ogg=(n,a)=>{const m=a.reduce((p,v)=>Math.max(p,Math.abs(v)),0),s=Float32Array.from(a,v=>Math.tanh(v*1.1)/1.1);execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',''+SR,'-ac','1','-i','-','-c:a','libvorbis','-q:a','5','-map_metadata','-1',out+n],{input:Buffer.from(s.buffer)});return m.toFixed(2)};
const s=v=>+(v/SR).toFixed(5),pk=[ogg('raspberry-1.ogg',main),...ends.map((e,i)=>ogg(`raspberry-end-${i+1}.ogg`,e.o))];
writeFileSync(out+'raspberry.json',JSON.stringify({loop:[s(s0),s(s1)],flaps:mark.map(s),ends:ends.map(e=>s(e.at[0]))}));
console.log(`raspberry ${s(A)}-${s(B)} s, ${flaps.length} flaps. Loop ${s(s0)}-${s(s1)} s with ${mark.length-la} flaps (${((mark.length-la)/s(s1-s0)).toFixed(0)} a second). Ends ${ends.map(e=>s(e.o.length)+' s/'+e.at.length).join(', ')}. Peaks ${pk.join(', ')}`);
