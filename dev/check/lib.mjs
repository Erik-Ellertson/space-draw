/* What the checks need: a small web server for the app, a hidden Chrome, and a page to click around in. No packages, only Node (22 or newer) and Chrome. */
import{createServer}from'node:http';import{spawn,execFileSync}from'node:child_process';import{readFileSync,existsSync,mkdtempSync,rmSync,writeFileSync,mkdirSync}from'node:fs';import{tmpdir}from'node:os';import{join,extname,normalize}from'node:path';
export const ROOT=new URL('../../',import.meta.url).pathname,OUT=join(ROOT,'dev/check/out/');
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
const TYPE={'.html':'text/html','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.json':'application/json'};
// only what the public has: private/ is never served, so the checks see the app the way the website does
export function serve(){return new Promise(res=>{const s=createServer((q,a)=>{const p=normalize(decodeURIComponent(new URL(q.url,'http://x').pathname)),f=join(ROOT,p==='/'?'index.html':p);
 if(p.includes('..')||/^\/(private|\.git|\.claude)/.test(p)||!existsSync(f)||!extname(f)){a.writeHead(404);a.end();return}a.writeHead(200,{'content-type':TYPE[extname(f)]||'application/octet-stream','cache-control':'no-store'});a.end(readFileSync(f))});
 s.listen(0,'127.0.0.1',()=>res({url:`http://localhost:${s.address().port}/`,close:()=>{s.closeAllConnections();s.close()}}))})}
function chromeCmd(dir){const has=c=>{try{execFileSync('which',[c],{stdio:'pipe'});return true}catch(e){return false}};if(process.env.CHROME)return[process.env.CHROME,[]];
 for(const c of['google-chrome','chromium','chromium-browser','chrome'])if(has(c))return[c,[]];
 if(has('flatpak'))for(const id of['com.google.Chrome','org.chromium.Chromium'])try{execFileSync('flatpak',['info',id],{stdio:'pipe'});return['flatpak',['run','--filesystem='+dir,id]]}catch(e){}
 throw Error('No Chrome found. Set CHROME to its path.')}
const link=async url=>{const ws=new WebSocket(url);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=()=>j(Error('no connection to Chrome'))});let n=0;const P=new Map(),on=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=P.get(m.id);P.delete(m.id);m.error?p[1](Error(m.error.message)):p[0](m.result)}else for(const f of on)f(m)};
 return{call:(method,params={})=>new Promise((r,j)=>{P.set(++n,[r,j]);ws.send(JSON.stringify({id:n,method,params}))}),on:f=>on.push(f),close:()=>ws.close()}};
export async function chrome(){const dir=mkdtempSync(join(tmpdir(),'doodles-check-')),[cmd,pre]=chromeCmd(dir),kid=spawn(cmd,[...pre,'--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--mute-audio','about:blank'],{stdio:'ignore'});
 const f=join(dir,'DevToolsActivePort');for(let i=0;!existsSync(f);i++){if(i>150)throw Error('Chrome did not start');await wait(100)}await wait(100);
 const[port,path]=readFileSync(f,'utf8').trim().split('\n'),B=await link(`ws://127.0.0.1:${port}${path}`);
 return{B,port,async close(){try{await Promise.race([B.call('Browser.close'),wait(3000)])}catch(e){}await Promise.race([new Promise(r=>kid.exitCode!==null?r():kid.on('exit',r)),wait(3000)]);if(kid.exitCode===null)kid.kill();try{rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch(e){}}}}
/* One page with its own storage. size: [width, height, pixels per pixel]. sw: let the service worker in. steady: no luck involved, every run the same */
export async function page(cr,url,{size=[1280,752,1.5],sw=false,steady=true,go=true}={}){
 const cx=(await cr.B.call('Target.createBrowserContext',{disposeOnDetach:true})).browserContextId,id=(await cr.B.call('Target.createTarget',{url:'about:blank',browserContextId:cx})).targetId,c=await link(`ws://127.0.0.1:${cr.port}/devtools/page/${id}`),errors=[];
 c.on(m=>{if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push((d.exception?.description||d.text).slice(0,300))}});
 await Promise.all(['Runtime.enable','Page.enable','Network.enable'].map(m=>c.call(m)));if(!sw)await c.call('Network.setBypassServiceWorker',{bypass:true});
 const setSize=(w,h,d=1.5)=>c.call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:d,mobile:true});await setSize(...size);
 if(steady)await c.call('Page.addScriptToEvaluateOnNewDocument',{source:'Math.random=()=>.5'});
 const ev=async x=>{const r=await c.call('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error((r.exceptionDetails.exception?.description||r.exceptionDetails.text).slice(0,400));return r.result.value};
 const until=async(x,what,ms=8000)=>{for(const t=Date.now();Date.now()-t<ms;){if(await ev(x))return;await wait(60)}throw Error('waited too long for '+(what||x))};
 const load=async u=>{await c.call('Page.navigate',{url:u});await until("document.readyState==='complete'&&!!document.querySelector('.tool[aria-pressed=true]')",'the app to start');await wait(350)};
 const reload=async()=>{await c.call('Page.reload');await wait(300);await until("document.readyState==='complete'&&!!document.querySelector('.tool[aria-pressed=true]')",'the app to start again');await wait(600)};
 const P={ev,until,errors,setSize,load,reload,wait,call:c.call,
  click:async q=>{const r=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(q)});if(!e)return'is missing';e.click();return''})()`);if(r)throw Error(q+' '+r);await wait(130)},
  shot:async name=>{mkdirSync(OUT,{recursive:true});writeFileSync(OUT+name+'.png',Buffer.from((await c.call('Page.captureScreenshot',{})).data,'base64'));return OUT+name+'.png'},
  box:async()=>JSON.parse(await ev("(()=>{const r=document.getElementById('over').getBoundingClientRect();return JSON.stringify([r.left,r.top,r.width,r.height])})()")),
  // a finger on the paper, along points given in paper pixels as seen on the screen
  drag:async(...pts)=>{const[l,t]=await P.box(),m=(type,[x,y],d)=>c.call('Input.dispatchMouseEvent',{type,x:l+x,y:t+y,button:type==='mouseMoved'&&!d?'none':'left',buttons:d,clickCount:1});
   await m('mouseMoved',pts[0],0);await m('mousePressed',pts[0],1);for(let i=1;i<pts.length;i++)for(let k=1;k<=6;k++)await m('mouseMoved',[0,1].map(j=>pts[i-1][j]+(pts[i][j]-pts[i-1][j])*k/6),1);await wait(50);await m('mouseReleased',pts[pts.length-1],0);await wait(230)},
  tap:p=>P.drag(p),
  // a number that stands for the whole picture
  sum:()=>ev("(()=>{const a=document.getElementById('paper'),c=document.createElement('canvas');c.width=a.width;c.height=a.height;const t=c.getContext('2d');t.drawImage(a,0,0);const d=new Uint32Array(t.getImageData(0,0,c.width,c.height).data.buffer);let h=7;for(let i=0;i<d.length;i++)h=Math.imul(h^d[i],16777619);return h})()"),
  // the colours of a piece of the paper [r,g,b,r,g,b...]
  colors:async(x,y,w,h)=>JSON.parse(await ev(`(()=>{const a=document.getElementById('paper'),q=a.width/a.getBoundingClientRect().width,W=Math.round(${w}*q),H=Math.round(${h}*q),c=document.createElement('canvas');c.width=W;c.height=H;const t=c.getContext('2d');t.drawImage(a,Math.round(${x}*q),Math.round(${y}*q),W,H,0,0,W,H);return JSON.stringify(Array.from(t.getImageData(0,0,W,H).data).filter((v,i)=>i%4<3))})()`)),
  tool:t=>P.click(`.tool[data-t=${t}]`),
  stamp:async(id,g='animals',style)=>{await P.tool('stamp');if(!await ev(`!!document.querySelector('.stp[data-s=${id}]')`)){await P.click(`#cats [data-k=${g}]`);await P.until(`!!document.querySelector('.stp[data-s=${id}]')`,'the stamp '+id)}await P.click(`.stp[data-s=${id}]`);if(style){await P.click(`.sty[data-y=${style}]`);await wait(500)}},
  close:async()=>{c.close();try{await cr.B.call('Target.disposeBrowserContext',{browserContextId:cx})}catch(e){}}};
 if(go)await P.load(url+'?check');return P}
