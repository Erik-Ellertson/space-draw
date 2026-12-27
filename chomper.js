/* Scribble Space chomper: a puppet face with a hinged jaw, like a marionette, that bites pieces out of the drawing.
   The face is two pictures, a head and a jaw, on the same FW x FH frame. The jaw slides up and down behind the head.
   - Everywhere: a cartoon boy, drawn below in code.
   - Private builds: private/face-top.webp and private/face-jaw.webp, when the app asks for them with usePhoto().
     That folder is not in git: this repo and its website are public, and a family photo does not belong there. */
(function(){
const OUT='#1b1f3b',P=Math.PI,FW=520,FH=740,HEAD=690;  // frame size, and the head's height in it
const MX=215,MY=580;                                   // the middle of the mouth
const SHUT=-50,WIDE=112;                               // how far the jaw moves, closed and wide open
let top=null,jaw=null,photo=false,pic=null; // pic: the photo's two pieces, once loaded

// where head and jaw part: along the bottom of the upper teeth, a little lower on the right like a real grin
function cut(c){c.lineTo(0,530);c.lineTo(60,533);c.lineTo(146,541);c.quadraticCurveTo(215,570,283,555);c.lineTo(403,565);c.lineTo(FW,567)}
function piece(lower,paint){
 const cv=document.createElement('canvas');cv.width=FW;cv.height=FH;const c=cv.getContext('2d');
 c.save();c.beginPath();c.moveTo(0,lower?FH:0);cut(c);c.lineTo(FW,lower?FH:0);c.closePath();c.clip();paint(c);
 c.globalCompositeOperation='source-atop';c.beginPath();cut(c);c.lineWidth=9;c.strokeStyle=OUT;c.stroke();c.restore();return cv}
function cartoon(c){
 const SKIN='#ffd9bd',HAIR='#e2b36a',fs=(col,w)=>{c.fillStyle=col;c.fill();if(w!==0){c.lineWidth=w||9;c.strokeStyle=OUT;c.stroke()}};
 c.lineJoin=c.lineCap='round';
 const head=()=>{c.beginPath();c.moveTo(48,390);c.bezierCurveTo(30,180,120,80,255,80);c.bezierCurveTo(400,80,488,190,468,390);c.bezierCurveTo(466,540,440,640,350,686);c.bezierCurveTo(300,712,212,712,162,684);c.bezierCurveTo(76,636,50,540,48,390);c.closePath()};
 // white sticker edge
 c.strokeStyle='#fff';c.lineWidth=38;head();c.stroke();for(const[x,y]of[[50,450],[462,470]]){c.beginPath();c.ellipse(x,y,30,52,0,0,7);c.stroke()}
 for(const[x,y]of[[50,450],[462,470]]){c.beginPath();c.ellipse(x,y,30,52,0,0,7);fs(SKIN);c.beginPath();c.ellipse(x,y,13,28,0,0,7);fs('#f3b394',0)}
 head();fs(SKIN);
 // cheeks, eyes, nose
 for(const x of[104,376]){c.beginPath();c.ellipse(x,486,42,28,0,0,7);fs('rgba(255,110,130,.42)',0)}
 for(const x of[146,322]){c.beginPath();c.ellipse(x,400,42,50,0,0,7);fs('#fff',8);c.beginPath();c.arc(x+4,406,30,0,7);fs('#4a8fd6',0);c.beginPath();c.arc(x+4,406,17,0,7);fs(OUT,0);c.beginPath();c.arc(x-7,393,11,0,7);fs('#fff',0)}
 c.strokeStyle='#b98240';c.lineWidth=10;for(const[x,s]of[[146,-1],[322,1]]){c.beginPath();c.moveTo(x-s*30,322);c.quadraticCurveTo(x,300,x+s*32,316);c.stroke()}
 c.beginPath();c.arc(232,462,16,.1*P,.9*P);c.strokeStyle='#c97f5f';c.lineWidth=9;c.stroke();
 // hair: short sides and a swoosh on top
 c.beginPath();c.moveTo(42,400);c.bezierCurveTo(10,190,100,50,250,52);c.bezierCurveTo(268,20,316,14,340,30);c.bezierCurveTo(326,38,322,48,324,62);c.bezierCurveTo(440,90,496,210,474,400);c.bezierCurveTo(456,370,452,320,436,286);c.bezierCurveTo(390,290,330,268,296,226);c.bezierCurveTo(270,262,190,284,120,256);c.bezierCurveTo(92,290,72,340,42,400);c.closePath();fs(HAIR);
 c.strokeStyle='#c08d45';c.lineWidth=7;for(const[a,b,d,e,f,g]of[[150,150,210,90,300,90],[210,176,270,120,360,124],[320,182,370,160,408,176],[96,206,110,150,150,112]]){c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(d,e,f,g);c.stroke()}
 // laughing mouth: the cut runs through it, teeth above, tongue below
 const mouth=()=>{c.beginPath();c.moveTo(126,530);c.quadraticCurveTo(215,552,304,540);c.quadraticCurveTo(290,650,212,650);c.quadraticCurveTo(140,645,126,530);c.closePath()};
 mouth();fs('#5a1a2a');c.save();mouth();c.clip();c.fillStyle='#fff';c.fillRect(110,520,210,52);c.strokeStyle='rgba(27,31,59,.35)';c.lineWidth=4;for(let x=150;x<300;x+=28){c.beginPath();c.moveTo(x,520);c.lineTo(x,575);c.stroke()}
 c.beginPath();c.ellipse(214,640,62,40,0,0,7);fs('#ff6f91',6);c.restore();mouth();c.lineWidth=9;c.strokeStyle=OUT;c.stroke();
}
let toon=null;function ready(){if(!top){toon=toon||[piece(false,cartoon),piece(true,cartoon)];[top,jaw]=toon}}

/* x,y: the middle of the mouth. h: height of the head. open: 0 shut, 1 wide open. tilt: radians.
   Draws at most `reach(h)` away from the point `up(h)` above the mouth. */
function draw(c,x,y,h,open,tilt){
 ready();const k=h/HEAD,j=SHUT+(WIDE-SHUT)*open;
 c.save();c.translate(x,y);if(tilt)c.rotate(tilt);c.scale(k,k);c.translate(-MX,-MY);
 // the dark inside of the mouth, seen between head and jaw
 if(j>0){c.beginPath();c.moveTo(92,525);c.lineTo(380,553);c.lineTo(376,580+j);c.lineTo(98,552+j);c.closePath();c.fillStyle='#3a0d1c';c.fill();c.lineWidth=7;c.strokeStyle=OUT;c.stroke()}
 c.drawImage(jaw,0,j);c.drawImage(top,0,0);
 // hinge screws: it is a puppet
 for(const[px,py]of[[84,512],[390,538]]){c.beginPath();c.arc(px,py,11,0,7);c.fillStyle='#c9d2ea';c.fill();c.lineWidth=5;c.strokeStyle=OUT;c.stroke();c.beginPath();c.moveTo(px-6,py-5);c.lineTo(px+6,py+5);c.lineWidth=4;c.stroke()}
 c.restore()}
const up=h=>h*.24,reach=h=>h*.72;
const load=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src});
// swaps in the private photo when this copy of the app has one; keeps the cartoon otherwise
async function usePhoto(){try{const[a,b]=await Promise.all([load('private/face-top.webp'),load('private/face-jaw.webp')]);pic=[a,b];choose(true);return true}catch(e){return false}}
// photo or cartoon
function choose(p){photo=!!(p&&pic);if(photo)[top,jaw]=pic;else top=jaw=null}
window.SD_CHOMPER={draw,up,reach,usePhoto,choose,isPhoto:()=>photo,hasPhoto:()=>!!pic};
})();
