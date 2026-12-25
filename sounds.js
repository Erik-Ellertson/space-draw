/* Space Doodles sounds: all made with Web Audio, no sound files. The one exception is private: see useVoice. */
(function(){
const SND={enabled:()=>true}; // the app swaps this for its Sounds on/off switch
let AC=null;
function ac(){if(!SND.enabled())return null;try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}}
function env(a,g,t,peak,dur){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
// Everything goes through one bus: a limiter that holds peaks down (nothing gets to blare), then the volume from the settings
let BUS=null,VOL=.8;const post=()=>VOL*VOL*POST;const POST=.9;
function bus(a){if(BUS&&BUS.a===a)return BUS.i;const i=a.createGain(),l=a.createDynamicsCompressor(),o=a.createGain();l.threshold.value=-20;l.knee.value=8;l.ratio.value=14;l.attack.value=.002;l.release.value=.12;
 o.gain.value=post();i.connect(l).connect(o).connect(a.destination);BUS={a,i,o};return i}
function volume(v){VOL=Math.max(0,Math.min(1,v));if(BUS)BUS.o.gain.setTargetAtTime(post(),BUS.a.currentTime,.02)}
/* what the chomper sounds like (settings). real, voice: recorded laughs and chomps, if this copy has any. robot: the made-up laugh; null = only when there is no recorded one.
   ha, hee, ho, gasp: parts of the made-up laugh. pitch: 0 deep .. 1 squeaky. crunch: teeth and crunching */
const OPT={real:true,voice:true,robot:null,ha:true,hee:false,ho:true,gasp:false,pitch:.35,crunch:true};
const NB={};
function noiseBuf(a,kind){if(NB[kind])return NB[kind];const n=a.sampleRate*2,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);let l=0,p0=0,p1=0,p2=0;
 for(let i=0;i<n;i++){const w=Math.random()*2-1;
  if(kind==='brown'){l=(l+.02*w)/1.02;d[i]=l*3.5}
  else if(kind==='pink'){p0=.997*p0+w*.029591;p1=.985*p1+w*.032534;p2=.95*p2+w*.048056;d[i]=(p0+p1+p2+w*.1848)*.6}
  else d[i]=w}
 return NB[kind]=b}
const SFX={
 boing(){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),l=a.createOscillator(),lg=a.createGain(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(520,t);o.frequency.exponentialRampToValueAtTime(170,t+.45);l.frequency.value=24;lg.gain.value=45;l.connect(lg).connect(o.frequency);env(a,g,t,.32,.5);o.connect(g).connect(bus(a));o.start(t);l.start(t);o.stop(t+.52);l.stop(t+.52)},
 bloop(){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(900,t+.16);env(a,g,t,.28,.22);o.connect(g).connect(bus(a));o.start(t);o.stop(t+.24)},
 chime(){const a=ac();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain(),n=[1047,1175,1319,1568,1760,2093];o.type='triangle';o.frequency.value=n[Math.random()*n.length|0];env(a,g,t,.07,.3);o.connect(g).connect(bus(a));o.start(t);o.stop(t+.32)},
 /* eraser: a dry rubbery "shhk" of rubbing plus squeaky stick-slip chirps, like a wet finger on a window */
 er:null,
 eraseStart(){const a=ac();if(!a)return;const t=a.currentTime,out=a.createGain();out.gain.value=.9;out.connect(bus(a));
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
  const comp=a.createDynamicsCompressor();out.connect(comp).connect(bus(a));const src=[];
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
 /* chomper, the made-up laugh: a wheezy evil robot laugh: runs of "ha", "hee" and now and then "ho", with a gasp for air, over and over while it eats. One buzzy voice goes through three
    vowel filters, a robot warble, and a crusher that leaves only a few loudness steps (lo-fi) */
 ch:null,nl:0,turn:'laugh',same:0,brisk:false,laughs:[],wah:null,ha:null,lw:-1,
 // only: always play that one laugh (0-3), for the test page
 chompStart(only){const a=ac();if(!a)return;if(this.ch)this.chompStop();const out=a.createGain();out.gain.value=.9;out.connect(bus(a));
  const real=only===undefined&&OPT.real&&this.laughs&&this.laughs.length>0,robot=only!==undefined||(OPT.robot===null?!real:OPT.robot);this.ch={out,src:[],tm:0,talk:0};
  const voice=robot?this.robotLaugh(a,out,only):null;
  // recorded laughs, one after another with room to breathe (and to chomp) in between; takes turns with the robot when both are on
  let both=0;const next=()=>{const q=this.ch;if(!q||!AC||q.out!==out)return;let len=0;if(only===undefined&&(real||voice))this.turn='laugh';
   if(real&&(!voice||both++%2===0)){const L=this.laughs;if(this.wah&&this.ha&&!(this.vil&&Math.random()<.4)){this.vil=true;len=this.villain(a,out,q);q.talk=a.currentTime+len;rest(len);return}this.vil=false;let i;do i=Math.random()*L.length|0;while(L.length>1&&i===this.lw);this.lw=i;const s=a.createBufferSource();s.buffer=L[i];s.playbackRate.value=.96+Math.random()*.1;s.connect(out);s.start(a.currentTime+.02);q.src.push(s);if(q.src.length>12)q.src.splice(4,1);len=L[i].duration/s.playbackRate.value;q.talk=a.currentTime+len;}
   else if(voice)len=voice();else return;
   rest(len)};
  // One clock for every recorded clip, laughs and chomps alike: after any of them comes a long, uneven pause, then one of the two gets its turn.
  // The made-up crunching goes on meanwhile. nl (when the next clip may start) also counts when the finger lifts and comes back
  const bites=()=>OPT.voice&&this.clips&&this.clips.length>0,due=()=>this.turn==='chomp'&&bites()?1.5:0, // nothing bitten for a while on the chomp's turn: laugh instead
  rest=len=>{const q=this.ch,w=len+(only!==undefined?.3+Math.random()*.4:this.brisk?.5+Math.random()*.4:1.75+Math.random()*2.75);
   if(only===undefined){this.nl=a.currentTime+w;const was=this.turn,swap=this.brisk||this.same>0||Math.random()<.65;this.same=swap?0:this.same+1;this.turn=!bites()?'laugh':!real&&!voice?'chomp':swap?(was==='chomp'?'laugh':'chomp'):was}
   clearTimeout(q.tm);q.tm=setTimeout(next,(w+(only===undefined?due():0))*1000)};
  if(only===undefined){this.ch.rest=rest;this.turn=!bites()?'laugh':!real&&!voice?'chomp':this.turn}
  const wait=only===undefined?Math.max(0,this.nl-a.currentTime)+due():0;if(wait>0)this.ch.tm=setTimeout(next,wait*1000);else next()},
 // a villain's laugh made from two recorded syllables: one "wah", then the "ha" again and again, tumbling down in pitch. Never the same twice
 villain(a,out,q){const t=a.currentTime+.03,R=(x,y)=>x+Math.random()*(y-x),mix=a.createGain(),dry=a.createGain(),ring=a.createGain(),wet=a.createGain(),osc=a.createOscillator(),comb=a.createDelay(.05),fb=a.createGain(),lp=a.createBiquadFilter();
  // the robot in it: a slow buzz (ring modulation) and a short metal-pipe echo, softened at the top
  dry.gain.value=.72;ring.gain.value=0;osc.type='sine';osc.frequency.value=R(48,72);osc.connect(ring.gain);wet.gain.value=.6;comb.delayTime.value=R(.007,.011);fb.gain.value=.42;lp.type='lowpass';lp.frequency.value=3600;
  mix.connect(dry).connect(lp);mix.connect(ring).connect(wet).connect(lp);lp.connect(out);lp.connect(comb).connect(fb).connect(comb);fb.connect(out);
  const say=(b,at,rate,v)=>{const s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=v;s.connect(g).connect(mix);s.start(at);q.src.push(s);return b.duration/rate};
  const base=R(.88,1.02);let at=t+say(this.wah,t,base,1)+R(.03,.07);
  // the way down: straight; or two goes at it, starting again a bit higher; or ending on two slow, deep ones
  const kind=Math.random()*3|0,n=4+(Math.random()*4|0),back=kind===1?2+(Math.random()*(n-3)|0):-1;let p=base*R(1,1.1),v=1;
  for(let i=0;i<n;i++){if(i===back){p*=R(1.3,1.45);at+=R(.1,.2)}const slow=kind===2&&i>=n-2;if(slow)p*=.88;const d=say(this.ha,at,Math.max(.42,p*R(.98,1.02)),v);at+=slow?d+R(.09,.14):Math.max(.17,d+R(-.01,.035));p*=R(.85,.93);v*=.96}
  osc.start(t);osc.stop(at+.3);q.src.push(osc);if(q.src.length>40)q.src.splice(4,q.src.length-40);return at-a.currentTime},
 robotLaugh(a,out,only){const t=a.currentTime,pt=.52+.5*OPT.pitch;
  const o=a.createOscillator(),o2=a.createOscillator(),pre=a.createGain(),amp=a.createGain(),n=a.createBufferSource(),ng=a.createGain();
  o.type='sawtooth';o2.type='square';o2.detune.value=9;pre.gain.value=.5;amp.gain.value=0;ng.gain.value=0;n.buffer=noiseBuf(a,'white');n.loop=true;
  o.connect(pre);o2.connect(pre);pre.connect(amp);n.connect(ng);
  const mix=a.createGain();const fm=[[850,2.5,1.5],[1500,3.5,1.6],[2900,5,1.3]].map(([f,q,g])=>{const b=a.createBiquadFilter(),bg=a.createGain();b.type='bandpass';b.frequency.value=f;b.Q.value=q;bg.gain.value=g;amp.connect(b);ng.connect(b);b.connect(bg).connect(mix);return[b,bg]});
  const rm=a.createGain(),ro=a.createOscillator(),rg=a.createGain();rm.gain.value=.8;ro.type='square';ro.frequency.value=47;rg.gain.value=.2;ro.connect(rg).connect(rm.gain);
  const cr=a.createWaveShaper(),N=1025,cu=new Float32Array(N);for(let i=0;i<N;i++)cu[i]=Math.round((i/(N-1)*2-1)*14)/14;cr.curve=cu;
  const lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2300+2400*OPT.pitch;const vol=a.createGain();vol.gain.value=.3;mix.connect(rm).connect(cr).connect(lp).connect(vol).connect(out);
  for(const x of[o,o2,n,ro])x.start(t);
  // the vowels: where the three filters sit [Hz], how loud each one is, how long one "ha" lasts, and the time to the next
  const VO={ha:{f:[900,1700,3000],g:[1.8,2.0,1.6],d:.095,gap:.205},   // open mouth
            hee:{f:[620,2900,3700],g:[1.8,1.2,.7],d:.085,gap:.18},    // a hum and a bright edge with a hole in between: "ee"
            ho:{f:[520,950,2600],g:[1.05,1.9,.12],d:.135,gap:.265}},    // round and dark: "oh"
   vow=(v,at)=>fm.forEach(([b,g],i)=>{b.frequency.setValueAtTime(v.f[i],at);g.gain.setValueAtTime(v.g[i],at)}),both=fn=>{fn(o.frequency);fn(o2.frequency)},
   // one "ha": a puff of breath, then a short squeak that drops in pitch, then silence. The silence is what makes it a laugh and not a tune
   ha=(at,v,f,loud,air)=>{const d=v.d;vow(v,at);both(p=>{p.setValueAtTime(f*1.1,at);p.exponentialRampToValueAtTime(f*.84,at+d)});
    ng.gain.setValueAtTime(0,at);ng.gain.linearRampToValueAtTime(air*loud,at+.012);ng.gain.setTargetAtTime(0,at+.045,.014);
    amp.gain.setValueAtTime(0,at+.014);amp.gain.linearRampToValueAtTime(loud,at+.028);amp.gain.setValueAtTime(loud,at+d*.7);amp.gain.linearRampToValueAtTime(0,at+d)},
   // out of breath: a squeaky "eee" of a gasp that swoops up
   gasp=(at,f)=>{vow(VO.hee,at);both(p=>{p.setValueAtTime(f*.8,at);p.exponentialRampToValueAtTime(f*1.08,at+.14);p.exponentialRampToValueAtTime(f*.95,at+.25)});
    ng.gain.setValueAtTime(0,at);ng.gain.linearRampToValueAtTime(.3,at+.05);ng.gain.setTargetAtTime(0,at+.2,.025);
    amp.gain.setValueAtTime(0,at);amp.gain.linearRampToValueAtTime(.75,at+.05);amp.gain.setValueAtTime(.75,at+.17);amp.gain.linearRampToValueAtTime(0,at+.26)},
   // whole laughs: [vowel, how many, first pitch, last pitch], or 'gasp'. "Ho ho ho" only turns up now and then
   LAUGHS=[[['ha',5,590,550],['hee',6,690,620],'gasp',['ha',5,560,500]],
           [['hee',7,700,630],'gasp',['ha',6,590,510]],
           [['ha',7,600,520],'gasp',['hee',7,680,560]],
           [['ho',4,430,390],['hee',6,680,610],'gasp',['ha',5,570,500]]],
   on=m=>only!==undefined||OPT[m==='gasp'?m:m[0]],pool=LAUGHS.map((l,i)=>i).filter(i=>LAUGHS[i].some(m=>m!=='gasp'&&on(m))), // parts that are switched off are left out
   laugh=()=>{const q=this.ch;if(!q||!AC)return 1;const k=(.96+Math.random()*.1)*pt,b=AC.currentTime+.03;let at=b,w;
    if(LAUGHS[only])w=only;else do w=pool[Math.random()*pool.length|0];while(pool.length>1&&w===q.w&&Math.random()<.9);q.w=w;let late=false; // rarely the same one twice in a row
    for(const m of LAUGHS[w]){if(!on(m)){if(m==='gasp'&&at>b){at+=.3;late=true}continue}if(m==='gasp'){at+=.09;gasp(at,700*k);at+=.42;late=true;continue}
     const[v,n,f0,f1]=m;for(let i=0;i<n;i++){const x=i/(n-1);ha(at,VO[v],(f0+(f1-f0)*x)*k,late?.95-.4*x:1-.12*x,late?.45+.4*x:.3+.3*x);at+=VO[v].gap+(Math.random()-.5)*.02}}
    return at-b};
  this.ch.src.push(o,o2,n,ro);return pool.length?laugh:null},
 // one bite: teeth clack shut, and a crunch when there was something to eat.
 // With recorded chomps (useVoice) a real voice takes the place of the clack. Bites come faster than a voice can chomp, so the bites in between still clack
 clips:[],cl:-1,cn:0,
 chomp(ate){const a=ac();if(!a)return;const t=a.currentTime,V=OPT.voice&&this.clips||[],q=this.ch,say=V.length>0&&(q&&q.rest?this.turn==='chomp'&&t>=this.nl:t>=this.cn&&!(q&&t<q.talk)); // recorded chomps wait for their turn
  if(say){let i;do i=Math.random()*V.length|0;while(V.length>1&&i===this.cl);this.cl=i;this.cn=t+.3; // never the same one twice in a row
   const s=a.createBufferSource(),vg=a.createGain();s.buffer=V[i];s.playbackRate.value=.97+Math.random()*.13;vg.gain.value=1;s.connect(vg).connect(bus(a));s.start(t);if(q&&q.rest)q.rest(V[i].duration)}
  else if(OPT.crunch){const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.setValueAtTime(210,t);o.frequency.exponentialRampToValueAtTime(70,t+.07);env(a,g,t,.3,.1);o.connect(g).connect(bus(a));o.start(t);o.stop(t+.12)}
  if(!OPT.crunch)return;
  const hit=(at,f,q,v,d)=>{const n=a.createBufferSource(),b=a.createBiquadFilter(),h=a.createGain();n.buffer=noiseBuf(a,'white');b.type='bandpass';b.frequency.value=f;b.Q.value=q;h.gain.setValueAtTime(v,at);h.gain.exponentialRampToValueAtTime(.0001,at+d);n.connect(b).connect(h).connect(bus(a));n.start(at,Math.random()*1.5);n.stop(at+d+.01)};
  if(!say)hit(t,2200,3,.26,.03);if(ate)for(let i=0;i<4;i++)hit(t+.02+i*.026+Math.random()*.014,800+Math.random()*1500,1.6,.3-i*.05,.045)},
 // the picture breaking into pieces (hungry black hole)
 shatter(){const a=ac();if(!a)return;const t=a.currentTime;for(let i=0;i<14;i++){const at=t+Math.pow(Math.random(),1.6)*.5,n=a.createBufferSource(),b=a.createBiquadFilter(),g=a.createGain(),d=.03+Math.random()*.07;n.buffer=noiseBuf(a,'white');b.type='bandpass';b.frequency.value=260+Math.random()*950;b.Q.value=3;g.gain.setValueAtTime(1.1*(1-i/20),at);g.gain.exponentialRampToValueAtTime(.0001,at+d);n.connect(b).connect(g).connect(bus(a));n.start(at,Math.random()*1.5);n.stop(at+d+.01)}},
 chompStop(){const q=this.ch;if(!q||!AC)return;const t=AC.currentTime;clearTimeout(q.tm);q.out.gain.setValueAtTime(.9,t);q.out.gain.setTargetAtTime(0,t+.22,.07);for(const x of q.src)try{x.stop(t+.8)}catch(e){}this.ch=null}
};
// loads the private recorded chomps and laughs when this copy of the app has them (chomp-1.ogg to chomp-6.ogg, laugh-1.ogg, villain-wah.ogg and villain-ha.ogg); keeps the made-up bite otherwise
async function useVoice(dir='private/'){try{const d=new OfflineAudioContext(1,1,44100);
 const get=(k,n)=>Promise.all((Array.isArray(n)?n:Array.from({length:n},(_,i)=>i+1)).map(async i=>{try{const r=await fetch(dir+k+'-'+i+'.ogg');return r.ok?await d.decodeAudioData(await r.arrayBuffer()):null}catch(e){return null}}));
 const[c,l,s]=await Promise.all([get('chomp',6),get('laugh',1),get('villain',['wah','ha'])]);[SFX.wah,SFX.ha]=s;SFX.clips=c.filter(Boolean);SFX.laughs=l.filter(Boolean);return SFX.clips.length+SFX.laughs.length>0}catch(e){return false}}
Object.assign(SND,{SFX,env,noiseBuf,ctx:ac,bus,volume,opt:OPT,useVoice});
window.SD_SOUNDS=SND;
})();
