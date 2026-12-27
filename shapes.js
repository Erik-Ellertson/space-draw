/* Scribble Space: simple shapes and a few everyday things. Loaded after stamps.js.
   The star, heart, flower, pumpkin and the toy rocket, galaxy and satellite are drawn in stamps.js and listed here at the end. */
(function(){
const SD=window.SD_STAMPS,{ST,def,fillStroke,OUT,LW,heart}=SD.kit,P=Math.PI;
const flat=()=>SD.kit.flat();
// corners -> a path with slightly rounded corners
function poly(c,x,y,r,pts,k){const n=pts.length,q=r*(k===undefined?.1:k),p=pts.map(([a,b])=>[x+a*r,y+b*r]);c.beginPath();const m=[(p[0][0]+p[n-1][0])/2,(p[0][1]+p[n-1][1])/2];c.moveTo(m[0],m[1]);for(let i=0;i<n;i++)c.arcTo(p[i][0],p[i][1],p[(i+1)%n][0],p[(i+1)%n][1],q);c.closePath()}
const ngon=(n,R,rot)=>Array.from({length:n},(_,i)=>{const a=(rot||0)-P/2+i*2*P/n;return[Math.cos(a)*R,Math.sin(a)*R]});
const rect=(w,h)=>[[-w,-h],[w,-h],[w,h],[-w,h]];
// colour, soft shine, outline
function paint(c,x,y,r,col){c.fillStyle=col;c.fill();if(!flat()){const g=c.createLinearGradient(x-r*.8,y-r,x+r*.6,y+r);g.addColorStop(0,'rgba(255,255,255,.38)');g.addColorStop(.45,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,40,.2)');c.fillStyle=g;c.fill()}c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke()}
const shp=(id,label,col,path,f,o)=>def('s_'+id,label,'shapes',(c,x,y,r)=>{path(c,x,y,r);paint(c,x,y,r,col);const q=f||[0,0,.62];return{f:[x+q[0]*r,y+q[1]*r,q[2]*r]}},Object.assign({th:.4},o));
const pts=(id,label,col,L,f,k)=>shp(id,label,col,(c,x,y,r)=>poly(c,x,y,r,L,k),f);
shp('circle','Circle','#ff6f91',(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7)},[0,0,.8]);
pts('square','Square','#4aa8ff',rect(.92,.92),[0,0,.75]);
pts('triangle','Triangle','#8bd346',[[0,-1.05],[1.1,.85],[-1.1,.85]],[0,.28,.52]);
pts('rect','Rectangle','#ff8c1a',rect(1.15,.7),[0,0,.62]);
pts('penta','Pentagon','#8e5bd9',ngon(5,1.08),[0,.02,.68]);
pts('hexa','Hexagon','#2ec4b6',ngon(6,1.05,P/6),[0,0,.72]);
pts('octa','Octagon','#e8452c',ngon(8,1.05,P/8),[0,0,.75]);
shp('oval','Oval','#ffd23f',(c,x,y,r)=>{c.beginPath();c.ellipse(x,y,r*1.15,r*.78,0,0,7)},[0,0,.66]);
pts('diamond','Diamond','#4fd6e8',[[0,-1.15],[.85,0],[0,1.15],[-.85,0]],[0,0,.52]);
pts('trap','Trapezoid','#ff9fd6',[[-.62,-.72],[.62,-.72],[1.12,.72],[-1.12,.72]],[0,.06,.56]);
pts('para','Parallelogram','#a5d65a',[[-.65,-.7],[1.15,-.7],[.65,.7],[-1.15,.7]],[0,0,.54]);
shp('half','Half circle','#f2a03d',(c,x,y,r)=>{c.beginPath();c.arc(x,y+r*.5,r*1.1,P,0);c.closePath()},[0,.12,.48]);
shp('crescent','Crescent','#ffe08a',(c,x,y,r)=>{c.beginPath();c.arc(x,y,r*1.05,-1.068,1.068,true);c.arc(x+r*.5,y,r*.92,1.564,4.719);c.closePath()},[-.62,0,.34]);
pts('plus','Plus','#2e9e5b',[[-.36,-1],[.36,-1],[.36,-.36],[1,-.36],[1,.36],[.36,.36],[.36,1],[-.36,1],[-.36,.36],[-1,.36],[-1,-.36],[-.36,-.36]],[0,0,.42]);
pts('arrow','Arrow','#3557d6',[[-1.15,-.34],[.15,-.34],[.15,-.92],[1.2,0],[.15,.92],[.15,.34],[-1.15,.34]],[.3,0,.42]);
def('s_star6','Six-pointed star','shapes',(c,x,y,r)=>{c.beginPath();for(let i=0;i<12;i++){const a=-P/2+i*P/6,d=r*(i%2?.62:1.1);c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}c.closePath();paint(c,x,y,r,'#6fb6ff');return{f:[x,y,r*.55]}},{th:.4});
def('s_spiral','Spiral','shapes',(c,x,y,r)=>{const p=()=>{c.beginPath();for(let t=0;t<=1.001;t+=.01){const a=t*5.6*P,d=t*r*1.08;c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}};p();c.lineWidth=r*.2+LW(r)*2;c.strokeStyle=OUT;c.stroke();p();c.lineWidth=r*.2;c.strokeStyle='#ff6fae';c.stroke();return{f:[x,y,r*.6]}},{th:.38});
// solid shapes: a light top, a middle and a dark side
const side=(c,r,L,col)=>{c.beginPath();L.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();fillStroke(c,col,r)};
def('s_cube','Cube','shapes',(c,x,y,r)=>{const q=(a,b)=>[x+a*r,y+b*r],w=.92,h=.52;side(c,r,[q(0,-1.05),q(w,-h),q(0,0),q(-w,-h)],'#9fe0ff');side(c,r,[q(-w,-h),q(0,0),q(0,1.05),q(-w,h)],'#4aa8ff');side(c,r,[q(w,-h),q(0,0),q(0,1.05),q(w,h)],'#2f74d0');return{f:[x,y,r*.6]}},{th:.4});
def('s_pyramid','Pyramid','shapes',(c,x,y,r)=>{const q=(a,b)=>[x+a*r,y+b*r];side(c,r,[q(0,-1.05),q(-1.1,.6),q(.2,.95)],'#ffd76a');side(c,r,[q(0,-1.05),q(1.1,.45),q(.2,.95)],'#d99a2b');return{f:[x-r*.2,y+r*.3,r*.45]}},{th:.4});
def('s_tube','Cylinder','shapes',(c,x,y,r)=>{c.beginPath();c.moveTo(x-r*.75,y-r*.72);c.lineTo(x-r*.75,y+r*.72);c.ellipse(x,y+r*.72,r*.75,r*.27,0,P,0,true);c.lineTo(x+r*.75,y-r*.72);c.closePath();paint(c,x,y,r,'#8bd346');c.beginPath();c.ellipse(x,y-r*.72,r*.75,r*.27,0,0,7);fillStroke(c,'#c9f08a',r);return{f:[x,y+r*.15,r*.6]}},{th:.4});
def('s_cone','Cone','shapes',(c,x,y,r)=>{c.beginPath();c.moveTo(x,y-r*1.1);c.lineTo(x+r*.88,y+r*.68);c.ellipse(x,y+r*.68,r*.88,r*.3,0,0,P);c.closePath();paint(c,x,y,r,'#ff8c5a');return{f:[x,y+r*.35,r*.48]}},{th:.4});
// everyday things
shp('cloud','Cloud','#eef4ff',(c,x,y,r)=>{c.beginPath();c.moveTo(x-r*.85,y+r*.6);c.arc(x-r*.78,y+r*.18,r*.42,P*.6,P*1.45);c.arc(x-r*.2,y-r*.25,r*.58,P*1.1,P*1.8);c.arc(x+r*.52,y-r*.05,r*.42,P*1.4,P*1.95);c.arc(x+r*.88,y+r*.26,r*.34,P*1.6,P*.5);c.closePath()},[0,.12,.55]);
shp('drop','Water drop','#4aa8ff',(c,x,y,r)=>{c.beginPath();c.moveTo(x,y-r*1.15);c.bezierCurveTo(x+r*.25,y-r*.55,x+r*.82,y-r*.1,x+r*.82,y+r*.38);c.arc(x,y+r*.38,r*.82,0,P);c.bezierCurveTo(x-r*.82,y-r*.1,x-r*.25,y-r*.55,x,y-r*1.15);c.closePath()},[0,.38,.6]);
pts('bolt','Lightning','#ffd23f',[[.2,-1.15],[-.75,.18],[-.12,.18],[-.3,1.15],[.75,-.25],[.12,-.25],[.5,-1.15]],[0,0,.36],.04);
def('s_snow','Snowflake','things',(c,x,y,r)=>{const p=()=>{c.beginPath();for(let i=0;i<6;i++){const a=i*P/3+P/6,q=(d,b)=>[x+Math.cos(a+b)*d*r,y+Math.sin(a+b)*d*r];c.moveTo(x,y);c.lineTo(...q(1.08,0));for(const s of[-1,1]){c.moveTo(...q(.62,0));c.lineTo(...q(.92,s*.3));c.moveTo(...q(.34,0));c.lineTo(...q(.56,s*.45))}}};p();c.lineWidth=r*.13+LW(r)*2;c.strokeStyle=OUT;c.stroke();p();c.lineWidth=r*.13;c.strokeStyle='#bfeaff';c.stroke();return{f:[x,y,r*.55]}},{th:.4});
def('s_rainbow','Rainbow','things',(c,x,y,r)=>{const w=r*.129,C=['#e8352c','#ff8c1a','#ffd92f','#43b649','#3b9bff','#4350c8','#a45be0'];c.lineCap='butt';c.beginPath();c.arc(x,y+r*.45,r*1.15-w*3,P,0);c.lineWidth=w*7+LW(r)*2;c.strokeStyle=OUT;c.stroke();C.forEach((k,i)=>{c.beginPath();c.arc(x,y+r*.45,r*1.15-w*i,P,0);c.lineWidth=w+.6;c.strokeStyle=k;c.stroke()});
 // a line between every two colours, so a coloring page has a clear band for each: red, orange, yellow, green, blue, indigo, violet
 for(let i=1;i<7;i++){c.beginPath();c.arc(x,y+r*.45,r*1.15-w*(i-.5),P,0);c.lineWidth=LW(r)*.7;c.strokeStyle=OUT;c.stroke()}
 for(const s of[-1,1])for(const[a,b,d]of[[.55,.05,.2],[.95,.06,.2],[.75,-.06,.24]]){c.beginPath();c.arc(x+s*r*a,y+r*(.5+b),r*d,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=LW(r)*.7;c.strokeStyle=OUT;c.stroke()}return{f:[x,y+r*.35,r*.4]}},{th:.36});
def('s_house','House','things',(c,x,y,r)=>{poly(c,x,y,r,[[-.78,-.15],[.78,-.15],[.78,1],[-.78,1]],.04);paint(c,x,y,r,'#ffe0a8');poly(c,x,y,r,[[.38,-1],[.62,-1],[.62,-.4],[.38,-.6]],.02);paint(c,x,y,r,'#b5603a');poly(c,x,y,r,[[0,-1.1],[1.1,-.08],[-1.1,-.08]],.06);paint(c,x,y,r,'#e8452c');poly(c,x,y,r,[[-.2,.42],[.2,.42],[.2,1],[-.2,1]],.04);paint(c,x,y,r,'#8b5a3c');for(const s of[-1,1]){poly(c,x,y,r,[[s*.5-.17,.12],[s*.5+.17,.12],[s*.5+.17,.44],[s*.5-.17,.44]],.02);paint(c,x,y,r,'#9fd8f2')}return{f:[x,y+r*.3,r*.5]}},{th:.4});
def('s_tree','Tree','things',(c,x,y,r)=>{poly(c,x,y,r,[[-.18,.2],[.18,.2],[.24,1.1],[-.24,1.1]],.04);paint(c,x,y,r,'#8b5a3c');c.beginPath();c.arc(x-r*.45,y+r*.05,r*.45,P*.35,P*1.35);c.arc(x-r*.2,y-r*.55,r*.48,P*.95,P*1.65);c.arc(x+r*.3,y-r*.5,r*.48,P*1.35,P*2.05);c.arc(x+r*.48,y+r*.05,r*.45,P*1.65,P*.65);c.closePath();paint(c,x,y,r,'#4fb85a');return{f:[x,y-r*.2,r*.56]}},{th:.4});
def('s_balloon','Balloon','things',(c,x,y,r)=>{c.beginPath();c.moveTo(x,y+r*.55);c.bezierCurveTo(x+r*.3,y+r*.8,x-r*.3,y+r*.95,x,y+r*1.25);c.lineWidth=LW(r);c.strokeStyle=OUT;c.stroke();poly(c,x,y,r,[[0,.38],[.16,.64],[-.16,.64]],.02);paint(c,x,y,r,'#e8452c');c.beginPath();c.ellipse(x,y-r*.35,r*.72,r*.86,0,0,7);paint(c,x,y,r,'#ff5a6e');c.beginPath();c.ellipse(x-r*.28,y-r*.72,r*.12,r*.2,.5,0,7);c.fillStyle='rgba(255,255,255,.7)';c.fill();return{f:[x,y-r*.3,r*.56]}},{th:.38});
def('s_gift','Present','things',(c,x,y,r)=>{poly(c,x,y,r,[[-.82,-.2],[.82,-.2],[.82,1],[-.82,1]],.04);paint(c,x,y,r,'#8e5bd9');poly(c,x,y,r,[[-.98,-.5],[.98,-.5],[.98,-.12],[-.98,-.12]],.05);paint(c,x,y,r,'#a878ec');poly(c,x,y,r,[[-.15,-.5],[.15,-.5],[.15,1],[-.15,1]],.01);paint(c,x,y,r,'#ffd23f');for(const s of[-1,1]){c.beginPath();c.ellipse(x+s*r*.32,y-r*.74,r*.34,r*.2,s*-.45,0,7);paint(c,x,y,r,'#ffd23f')}return{f:[x,y+r*.4,r*.5]}},{th:.4});
def('s_crown','Crown','things',(c,x,y,r)=>{poly(c,x,y,r,[[-1.05,-.6],[-.5,-.02],[0,-.95],[.5,-.02],[1.05,-.6],[.85,.75],[-.85,.75]],.05);paint(c,x,y,r,'#ffd23f');for(const[a,b,k]of[[-1.05,-.66,'#ff6fae'],[0,-1,'#4aa8ff'],[1.05,-.66,'#8bd346']]){c.beginPath();c.arc(x+a*r,y+b*r,r*.15,0,7);fillStroke(c,k,r)}return{f:[x,y+r*.25,r*.46]}},{th:.38});
def('s_boat','Boat','things',(c,x,y,r)=>{c.beginPath();c.moveTo(x-r*.05,y+r*.4);c.lineTo(x-r*.05,y-r*1.1);c.lineWidth=LW(r)*1.6;c.strokeStyle='#8b5a3c';c.stroke();poly(c,x,y,r,[[.04,-1.05],[.95,.22],[.04,.22]],.04);paint(c,x,y,r,'#fff');poly(c,x,y,r,[[-.14,-.8],[-.14,.22],[-.8,.22]],.04);paint(c,x,y,r,'#ff8c5a');poly(c,x,y,r,[[-1.1,.4],[1.1,.4],[.72,1],[-.72,1]],.1);paint(c,x,y,r,'#e8452c');return{f:[x,y+r*.68,r*.3]}},{th:.4});
def('s_gem','Gem','things',(c,x,y,r)=>{const q=(a,b)=>[x+a*r,y+b*r];side(c,r,[q(-.62,-.72),q(.62,-.72),q(1.08,-.15),q(0,1.05),q(-1.08,-.15)],'#4fd6e8');c.lineWidth=LW(r)*.6;c.strokeStyle='rgba(27,31,59,.6)';for(const L of[[[-1.08,-.15],[1.08,-.15]],[[-.62,-.72],[-.4,-.15],[0,1.05],[.4,-.15],[.62,-.72]],[[-.4,-.15],[0,-.72],[.4,-.15]]]){c.beginPath();L.forEach((p,i)=>i?c.lineTo(...q(...p)):c.moveTo(...q(...p)));c.stroke()}return{f:[x,y+r*.08,r*.5]}},{th:.4});
for(const id of['s_cloud','s_drop','s_bolt'])SD.kit.last(id,'things');
for(const id of['star','heart'])SD.kit.last(id,'shapes');
for(const id of['flower','pumpkin','rocket','galaxy','satellite'])SD.kit.last(id,'things');
ST.rocket.label='Toy rocket';ST.rocket.th=.42;ST.galaxy.label='Toy galaxy';ST.satellite.label='Toy satellite';
})();
