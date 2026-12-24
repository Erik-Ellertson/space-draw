/* Space Doodles sounds: all made with Web Audio, no sound files. */
(function(){
const SND={enabled:()=>true}; // the app swaps this for its Sounds on/off switch
let AC=null;
function ac(){if(!SND.enabled())return null;try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}}
function env(a,g,t,peak,dur){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
const NB={};
function noiseBuf(a,kind){if(NB[kind])return NB[kind];const n=a.sampleRate*2,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);let l=0,p0=0,p1=0,p2=0;
 for(let i=0;i<n;i++){const w=Math.random()*2-1;
  if(kind==='brown'){l=(l+.02*w)/1.02;d[i]=l*3.5}
  else if(kind==='pink'){p0=.997*p0+w*.029591;p1=.985*p1+w*.032534;p2=.95*p2+w*.048056;d[i]=(p0+p1+p2+w*.1848)*.6}
  else d[i]=w}
 return NB[kind]=b}
const SFX={
 boing(){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),l=a.createOscillator(),lg=a.createGain(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(520,t);o.frequency.exponentialRampToValueAtTime(170,t+.45);l.frequency.value=24;lg.gain.value=45;l.connect(lg).connect(o.frequency);env(a,g,t,.32,.5);o.connect(g).connect(a.destination);o.start(t);l.start(t);o.stop(t+.52);l.stop(t+.52)},
 bloop(){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(900,t+.16);env(a,g,t,.28,.22);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.24)},
 chime(){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain(),n=[1047,1175,1319,1568,1760,2093];o.type='triangle';o.frequency.value=n[Math.random()*n.length|0];env(a,g,t,.07,.3);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.32)},
 /* eraser: a dry rubbery "shhk" of rubbing plus squeaky stick-slip chirps, like a wet finger on a window */
 er:null,
 eraseStart(){const a=ac();if(!a)return;const t=a.currentTime,out=a.createGain();out.gain.value=.9;out.connect(a.destination);
  const n=a.createBufferSource();n.buffer=noiseBuf(a,'white');n.loop=true;const nf=a.createBiquadFilter();nf.type='bandpass';nf.frequency.value=2200;nf.Q.value=.8;
  const nh=a.createBiquadFilter();nh.type='highpass';nh.frequency.value=700;const ng=a.createGain();ng.gain.value=0;n.connect(nf).connect(nh).connect(ng).connect(out);
  const o=a.createOscillator();o.type='sawtooth';o.frequency.value=900;const f1=a.createBiquadFilter();f1.type='bandpass';f1.Q.value=7;f1.frequency.value=1900;
  const f2=a.createBiquadFilter();f2.type='peaking';f2.frequency.value=3300;f2.Q.value=4;f2.gain.value=9;
  const am=a.createGain();am.gain.value=.55;const l=a.createOscillator();l.type='square';l.frequency.value=34;const lg=a.createGain();lg.gain.value=.45;l.connect(lg).connect(am.gain);
  const sg=a.createGain();sg.gain.value=0;o.connect(f1).connect(f2).connect(am).connect(sg).connect(out);
  n.start(t);o.start(t);l.start(t);this.er={n,o,l,ng,nf,sg,out,next:0}},
 erase(speed){const q=this.er;if(!q||!AC)return;const t=AC.currentTime,s=Math.min(speed,3);
  q.ng.gain.setTargetAtTime(s>.04?Math.min(.32,.07+s*.13):0,t,.035);q.nf.frequency.setTargetAtTime(1600+s*900,t,.05);
  if(s>.18&&t>=q.next){ // a squeaky chirp: pitch jumps, slides up a little, chatters, then lets go
   const f=650+Math.random()*750,d=.07+Math.random()*.16;q.o.frequency.cancelScheduledValues(t);q.o.frequency.setValueAtTime(f,t);q.o.frequency.linearRampToValueAtTime(f*(1.04+Math.random()*.12),t+d);
   q.l.frequency.setValueAtTime(24+Math.random()*22,t);q.sg.gain.cancelScheduledValues(t);q.sg.gain.setValueAtTime(q.sg.gain.value,t);
   q.sg.gain.linearRampToValueAtTime(Math.min(.2,.07+s*.05),t+.012);q.sg.gain.setTargetAtTime(0,t+d,.025);q.next=t+d+.05+Math.random()*(.35/(.5+s))}
  else if(s<=.04){q.sg.gain.setTargetAtTime(0,t,.02)}},
 eraseStop(){const q=this.er;if(!q||!AC)return;const t=AC.currentTime;q.out.gain.setTargetAtTime(0,t,.03);for(const x of[q.n,q.o,q.l])x.stop(t+.25);this.er=null},
 /* black hole: deep rumble + blowing wind + ghostly whispers + a dark drone, all growing while you hold */
 vd:null,
 voidStart(){const a=ac();if(!a)return;const t=a.currentTime,out=a.createGain();out.gain.setValueAtTime(.0001,t);out.gain.exponentialRampToValueAtTime(.85,t+.9);
  const comp=a.createDynamicsCompressor();out.connect(comp).connect(a.destination);const src=[];
  const noise=(kind)=>{const n=a.createBufferSource();n.buffer=noiseBuf(a,kind);n.loop=true;n.loopStart=Math.random();n.start(t);src.push(n);return n};
  // rumble
  const rl=a.createBiquadFilter();rl.type='lowpass';rl.frequency.value=160;const rg=a.createGain();rg.gain.value=1.1;noise('brown').connect(rl).connect(rg).connect(out);
  // wind: a breathy band that swoops up and down
  const wf=a.createBiquadFilter();wf.type='bandpass';wf.Q.value=1.4;wf.frequency.value=500;const wl=a.createOscillator();wl.frequency.value=.23;const wlg=a.createGain();wlg.gain.value=320;wl.connect(wlg).connect(wf.frequency);
  const wg=a.createGain();wg.gain.value=.3;const wa=a.createOscillator();wa.frequency.value=.37;const wag=a.createGain();wag.gain.value=.16;wa.connect(wag).connect(wg.gain);noise('pink').connect(wf).connect(wg).connect(out);wl.start(t);wa.start(t);src.push(wl,wa);
  // whispers: noise through drifting vowel-like resonances
  const hp=a.createBiquadFilter();hp.type='highpass';hp.frequency.value=500;const wh=a.createGain();wh.gain.value=0;const fm=[];const wn=noise('white');
  for(const fq of[650,1150,2500]){const b=a.createBiquadFilter();b.type='bandpass';b.Q.value=11;b.frequency.value=fq;wn.connect(b).connect(hp);fm.push(b)}hp.connect(wh).connect(out);
  // drone: detuned low saws that sink a little
  const dl=a.createBiquadFilter();dl.type='lowpass';dl.frequency.value=260;const dg=a.createGain();dg.gain.value=.13;dl.connect(dg).connect(out);
  const ds=[49,49.6,73.4].map(f=>{const o=a.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.86,t+6);o.connect(dl);o.start(t);src.push(o);return o});
  const sub=a.createOscillator();sub.frequency.value=34;const sg=a.createGain();sg.gain.value=.35;sub.connect(sg).connect(out);sub.start(t);src.push(sub);
  this.vd={out,src,fm,wh,ds,tick:setInterval(()=>{if(!AC)return;const n=AC.currentTime,V=[[700,1100,2450],[400,800,2600],[300,2200,3000],[600,1000,2400],[500,1500,2500]][Math.random()*5|0];
   fm.forEach((b,i)=>b.frequency.setTargetAtTime(V[i]*(.85+Math.random()*.3),n,.12));wh.gain.setTargetAtTime(Math.random()<.65?.06+Math.random()*.1:0,n,.15)},340)}},
 voidStop(){const q=this.vd;if(!q||!AC)return;const t=AC.currentTime;clearInterval(q.tick);q.ds.forEach(o=>{o.frequency.cancelScheduledValues(t);o.frequency.setValueAtTime(o.frequency.value,t);o.frequency.exponentialRampToValueAtTime(18,t+.5)});
  q.out.gain.cancelScheduledValues(t);q.out.gain.setValueAtTime(q.out.gain.value,t);q.out.gain.setTargetAtTime(.0001,t+.05,.14);for(const x of q.src)x.stop(t+.9);this.vd=null},
 /* chomper: an evil robot laugh, "mwa-ha-ha-ha-HAA", over and over while it eats. One buzzy voice goes through three
    vowel filters ("oo" sliding to "ah"), a robot warble, and a crusher that leaves only a few loudness steps (lo-fi) */
 ch:null,
 chompStart(){const a=ac();if(!a)return;if(this.ch)this.chompStop();const t=a.currentTime,out=a.createGain();out.gain.value=.9;out.connect(a.destination);
  const o=a.createOscillator(),o2=a.createOscillator(),pre=a.createGain(),amp=a.createGain(),n=a.createBufferSource(),ng=a.createGain();
  o.type='sawtooth';o2.type='square';o2.detune.value=-1210;pre.gain.value=.5;amp.gain.value=0;ng.gain.value=0;n.buffer=noiseBuf(a,'white');n.loop=true;
  o.connect(pre);o2.connect(pre);pre.connect(amp);n.connect(ng);
  const mix=a.createGain();const fm=[[700,5,2.6],[1150,7,1.7],[2500,8,.9]].map(([f,q,g])=>{const b=a.createBiquadFilter(),bg=a.createGain();b.type='bandpass';b.frequency.value=f;b.Q.value=q;bg.gain.value=g;amp.connect(b);ng.connect(b);b.connect(bg).connect(mix);return b});
  const rm=a.createGain(),ro=a.createOscillator(),rg=a.createGain();rm.gain.value=.7;ro.type='square';ro.frequency.value=58;rg.gain.value=.3;ro.connect(rg).connect(rm.gain);
  const cr=a.createWaveShaper(),N=1025,cu=new Float32Array(N);for(let i=0;i<N;i++)cu[i]=Math.round((i/(N-1)*2-1)*7)/7;cr.curve=cu;
  const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=4200;const vol=a.createGain();vol.gain.value=.72;mix.connect(rm).connect(cr).connect(lp).connect(vol).connect(out);
  for(const x of[o,o2,n,ro])x.start(t);
  const V=[700,1150,2500],OO=[320,800,2200],
   // one "ha": a puff of breath, then the voice
   ha=(at,f,d,loud,mwa)=>{ng.gain.setValueAtTime(mwa?0:.5*loud,at);ng.gain.setTargetAtTime(0,at+.03,.014);
    for(const[x]of[[o],[o2]]){x.frequency.setValueAtTime(f*1.12,at);x.frequency.exponentialRampToValueAtTime(f*.86,at+d)}
    fm.forEach((b,i)=>{b.frequency.setValueAtTime(mwa?OO[i]:V[i],at);if(mwa)b.frequency.linearRampToValueAtTime(V[i],at+.13)});
    amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(loud,at+.03);amp.gain.setValueAtTime(loud,at+d*.55);amp.gain.linearRampToValueAtTime(0,at+d)},
   laugh=()=>{const q=this.ch;if(!q||!AC)return;const k=.92+Math.random()*.2,b=AC.currentTime+.03;let at=b;
    for(const[f,d,l,m]of[[104,.27,.9,1],[158,.15,.8],[148,.15,.85],[136,.15,.85],[122,.16,.9],[108,.16,.9],[94,.52,1]]){ha(at,f*k,d,l,m);at+=d+.045}
    q.tm=setTimeout(laugh,(at-b+.35+Math.random()*.5)*1000)};
  this.ch={out,src:[o,o2,n,ro],tm:0};laugh()},
 // one bite: teeth clack shut, and a crunch when there was something to eat
 chomp(ate){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.setValueAtTime(210,t);o.frequency.exponentialRampToValueAtTime(70,t+.07);env(a,g,t,.3,.1);o.connect(g).connect(a.destination);o.start(t);o.stop(t+.12);
  const hit=(at,f,q,v,d)=>{const n=a.createBufferSource(),b=a.createBiquadFilter(),h=a.createGain();n.buffer=noiseBuf(a,'white');b.type='bandpass';b.frequency.value=f;b.Q.value=q;h.gain.setValueAtTime(v,at);h.gain.exponentialRampToValueAtTime(.0001,at+d);n.connect(b).connect(h).connect(a.destination);n.start(at,Math.random()*1.5);n.stop(at+d+.01)};
  hit(t,2600,3,.35,.03);if(ate)for(let i=0;i<4;i++)hit(t+.02+i*.026+Math.random()*.014,900+Math.random()*1900,1.6,.34-i*.05,.045)},
 chompStop(){const q=this.ch;if(!q||!AC)return;const t=AC.currentTime;clearTimeout(q.tm);q.out.gain.setValueAtTime(.9,t);q.out.gain.setTargetAtTime(0,t+.22,.07);for(const x of q.src)x.stop(t+.8);this.ch=null}
};
Object.assign(SND,{SFX,env,noiseBuf,ctx:ac});
window.SD_SOUNDS=SND;
})();
