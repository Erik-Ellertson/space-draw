/* Scribble Space spray brush: which world comes out next, how big it is, and where its moons go. The brush itself is in index.html; the worlds are the
   stamps from stamps.js, so load this after it.
   const g=SD_SPRAY.next(order,r): the next world, order 'sun' (nearest to the Sun first, then out to the stars), 'mix' (shuffled; every world once before any
   comes back) or 'rocks' (only comets and asteroids, shuffled, in all sizes), at brush size r. g = {F, list:[{id,r,x,y}, ..]}: the world and then its moons, placed around 0,0; F = how much room the whole family takes.
   Comets also have tail: whoever places them picks a direction for it and moves the head that far the other way. */
(function(){
const ST=window.SD_STAMPS.ST;
// everything beyond the solar system, by distance [light years]
const FAR={proxima:4.24,proxb:4.25,alphacen:4.37,sirius:8.6,vega:25,arcturus:37,trappist1e:40.7,janssen:41,capella:43,gj1214b:48,dimidium:50,castor:51,hd189733b:64.5,aldebaran:65,algol:90,osiris:159,kepler16b:245,polaris:433,j1407b:434,pleiades:444,
 betelgeuse:548,antares:550,wasp76b:640,kelt9b:670,tres2b:750,rigel:860,trapezium:1340,wasp12b:1410,tabby:1470,kepler452b:1800,phobetor:2300,vycma:3900,methuselah:5600,crab:6500,etacar:7500,uyscuti:9500,omegacen:17000,st218:19000,pistol:25000,r136a1:163000};
/* Sizes, as parts of the brush size. Not to scale (Jupiter is eleven Earths wide), but big is bigger than small */
const SIZE={sun:1.9,mercury:.5,venus:.74,earth:.78,mars:.6,vesta:.36,ceres:.42,pallas:.36,hygiea:.36,jupiter:1.5,saturn:1.25,uranus:1,neptune:1,orcus:.4,pluto:.52,salacia:.38,haumea:.42,quaoar:.42,makemake:.42,gonggong:.42,eris:.5,sedna:.42,
 proxb:.75,trappist1e:.72,janssen:.85,gj1214b:.9,j1407b:.8,kepler452b:.85,phobetor:.75};
// moons, as parts of their planet
const MOON={moon:.27,phobos:.2,deimos:.16,amalthea:.09,io:.16,europa:.15,ganymede:.21,callisto:.19,janus:.08,mimas:.09,enceladus:.1,tethys:.11,dione:.11,rhea:.12,titan:.21,hyperion:.09,iapetus:.12,phoebe:.08,
 puck:.09,miranda:.11,ariel:.14,umbriel:.14,titania:.16,oberon:.16,sycorax:.09,despina:.08,galatea:.08,larissa:.09,proteus:.12,triton:.22,nereid:.1,charon:.5,styx:.2,nix:.24,kerberos:.2,hydra:.24};
// how far a world's rings reach, so its moons stay clear of them
const RING={vega:2,pleiades:1.9,saturn:2.35,uranus:1.7,haumea:2,quaoar:2.5,j1407b:2.6};
const MOONS={}; // planet -> its moons, nearest first (the order of the stamps). Their planet is in the label: "Io · Jupiter"
for(const s of Object.values(ST))if(s.cat==='moons'){const p=s.id==='moon'?'earth':(s.label.split('· ')[1]||'').split(' ')[0].toLowerCase();if(ST[p])(MOONS[p]=MOONS[p]||[]).push(s.id)}
// distance from the Sun [Earth = 1]; comets and asteroids bring their own (stamps.js)
const AU={mercury:.387,venus:.723,earth:1,mars:1.524,vesta:2.362,ceres:2.766,pallas:2.77,hygiea:3.14,jupiter:5.203,saturn:9.54,uranus:19.2,neptune:30.1,orcus:39.3,pluto:39.5,salacia:42.2,haumea:43.1,quaoar:43.7,makemake:45.5,gonggong:67,eris:68,sedna:506};
const auOf=s=>s.au||AU[s.id]||1e4,near=Object.values(ST).filter(s=>/^(planets|comets|asteroids)$/.test(s.cat)&&!FAR[s.id]).sort((a,b)=>auOf(a)-auOf(b)).map(s=>s.id),ORDER=['sun',...near,...Object.keys(FAR).sort((a,b)=>FAR[a]-FAR[b])].filter(id=>ST[id]);
const ROCKS=ORDER.filter(id=>[ST[id].cat,ST[id].also].some(c=>c==='comets'||c==='asteroids'));
const sizeOf=id=>SIZE[id]||(ST[id].cat==='comets'?.42:ST[id].cat==='asteroids'?.36:ST[id].cat==='stars'?Math.min(1.9,Math.max(.9,1.05+.25*((ST[id].k||1)-1))):1.15);

let at=0,bag=[],lastId='';
function pick(order){
 if(order==='sun'){const id=ORDER[at];at=(at+1)%ORDER.length;return id}
 if(!bag.length){bag=(order==='rocks'?ROCKS:ORDER).slice();for(let i=bag.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[bag[i],bag[j]]=[bag[j],bag[i]]}if(bag[bag.length-1]===lastId)bag.reverse()}
 return bag.pop()}
function family(id,r){
 const R=r*sizeOf(id),m=MOONS[id]||[],n=m.length,list=[{id,r:R,x:0,y:0}],a0=Math.random()*6.283,in0=(RING[id]||1.15)*R;let F=RING[id]?in0:R*(ST[id].cat==='stars'?1.55:1.1),d=in0;
 if(ST[id].tail)return{F:2.05*R,list,tail:1.235*R}; // the tail needs room too: the head sits this far off the middle, away from its tail
 if(ST[id].cat==='asteroids')F=1.6*R; // long ones, and ones with a little moon
 // moons spiral outwards: each a good turn further round than the one before, so neighbours never touch
 const turn=n>4?2.4:n>1?6.283/n:0;
 m.forEach((k,i)=>{const q=Math.max((MOON[k]||.3)*R,r*.13),a=a0+i*turn+(Math.random()-.5)*.35;if(i===0)d+=q*1.7+r*.05;else d+=Math.max(R*.09,q*(n>4?.45:1));
  list.push({id:k,r:q,x:Math.cos(a)*d,y:Math.sin(a)*d});F=Math.max(F,d+q)});
 return{F,list}}
window.SD_SPRAY={ORDER,ROCKS,MOONS,
 next(order,r){const id=pick(order);lastId=id;return family(id,order==='rocks'?r*(1.2+Math.random()*.9):r)} /* without big worlds next to them they can be bigger */,
 family,restart(){at=0;bag=[]},
 // the next few worlds (ids), so that their maps can be loaded ahead of time
 ahead:(order,n)=>order!=='sun'?bag.slice(-n).reverse():Array.from({length:n},(_,i)=>ORDER[(at+i)%ORDER.length])};
})();
