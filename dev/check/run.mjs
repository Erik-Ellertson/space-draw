/* Checks the whole app.   node dev/check/run.mjs            everything (about a minute)
   --quick              the checks that matter after every change        names…     only these, for example: move layout
   --list               what there is                                    --due      what a person still has to look at
   --ok touch look      a person did these                               --later ear 3   ask again in 3 days
   --release            also ask what matters before a release
   --push, --hook       used by dev/hooks/pre-push and by Claude Code
 What passed is remembered in dev/check/state.json (not in git), by a fingerprint of the app's files: the same files are never checked twice by the hooks. */
import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';import{readFileSync,writeFileSync,existsSync,statSync,openSync,readSync,closeSync,writeSync,renameSync}from'node:fs';import{join}from'node:path';import{cpus}from'node:os';
import{ROOT,serve,chrome}from'./lib.mjs';import{CHECKS}from'./checks.mjs';
const A=process.argv.slice(2),has=f=>A.includes('--'+f),names=A.filter(a=>!a.startsWith('--')),STATE=join(ROOT,'dev/check/state.json'),HUMAN=JSON.parse(readFileSync(join(ROOT,'dev/check/human.json'),'utf8'));
const load=()=>{try{return JSON.parse(readFileSync(STATE,'utf8'))}catch(e){return{}}},save=s=>{writeFileSync(STATE+'.new',JSON.stringify(s,null,1));renameSync(STATE+'.new',STATE)};
const git=(...a)=>execFileSync('git',a,{cwd:ROOT,encoding:'utf8',maxBuffer:1e8});
// the app's own files, each with a fingerprint
const APP=/^[^/]+\.(js|html|webmanifest|png)$|^(photos|space|maps|fonts|voice)\/|^android\/app\/(src|build\.gradle)|^dev\/check\/(checks|lib|run)\.mjs$/;
const files=()=>{const l=[...new Set(git('ls-files','-co','--exclude-standard').split('\n'))].filter(f=>APP.test(f)&&existsSync(join(ROOT,f))).sort(),h={};for(const f of l)h[f]=createHash('sha1').update(readFileSync(join(ROOT,f))).digest('hex').slice(0,12);return h};
const print=h=>createHash('sha1').update(JSON.stringify(h)).digest('hex').slice(0,16),only=(h,re)=>print(Object.entries(h).filter(([f])=>re.test(f)));
const F=files(),NOW=print(F);
// what a person has to look at: its files are not the ones that were last approved
function due(s,all){return HUMAN.filter(q=>(all||!q.release)&&(s.human?.[q.id]?.print!==only(F,new RegExp(q.files)))&&!(s.human?.[q.id]?.later>Date.now()))}
async function run(list){const t0=Date.now(),out=[];if(!list.length)return out;const srv=await serve();let cr=null;try{if(list.some(c=>c.name!=='files'))cr=await chrome();
  const one=async c=>{const t=Date.now();let r;try{r=await Promise.race([c.run({cr,url:srv.url}),new Promise((_,j)=>setTimeout(()=>j(Error('took longer than 3 minutes')),180000).unref())])}catch(e){r=[e.message]}const bad=Array.isArray(r)?r:[];out.push({name:c.name,bad});if(!has('hook'))console.log(`${bad.length?'FAIL':' ok '} ${c.name.padEnd(9)} ${((Date.now()-t)/1000).toFixed(1).padStart(5)} s  ${bad.length?'':Array.isArray(r)?'':r}${bad.slice(0,12).map(b=>'\n       - '+b).join('')}${bad.length>12?`\n       and ${bad.length-12} more`:''}`)};
  // side by side, but not more than the computer can take; what measures time runs alone at the end
  const q=list.filter(c=>!c.alone);await Promise.all(Array.from({length:Math.max(2,Math.min(4,cpus().length>>2))},async()=>{while(q.length)await one(q.shift())}));for(const c of list.filter(c=>c.alone))await one(c)}
 finally{if(cr)await cr.close();srv.close()}if(!has('hook'))console.log(`${out.length} checks in ${Math.round((Date.now()-t0)/1000)} s, ${out.filter(o=>o.bad.length).length} failed`);return out}
const tell=l=>l.map(q=>`- ${q.id}: ${q.ask}`).join('\n');
// the checks whose files are different from the last time they passed
const stale=(s,l)=>l.filter(c=>s.pass?.[c.name]!==(c.files?only(F,c.files):NOW)+only(F,/^dev\/check/));
const keep=(s,out)=>{s.pass=s.pass||{};for(const o of out)if(!o.bad.length){const c=CHECKS.find(c=>c.name===o.name);s.pass[o.name]=(c.files?only(F,c.files):NOW)+only(F,/^dev\/check/)}else delete s.pass[o.name];save(s)};
const S=load();
if(has('list')){for(const c of CHECKS)console.log(`${c.name.padEnd(9)} ${c.quick?'quick':'     '}  ${c.what}`);console.log('\nFor a person:\n'+HUMAN.map(q=>`${q.id.padEnd(9)} ${q.release?'release':'       '} ${q.ask}`).join('\n'))}
else if(has('due')){const d=due(S,has('release'));console.log(d.length?'Waiting for a person:\n'+tell(d):'Nothing is waiting for a person.')}
else if(has('ok')){S.human=S.human||{};for(const n of names){const q=HUMAN.find(q=>q.id===n);if(!q){console.log('There is no '+n);process.exitCode=1;continue}S.human[n]={print:only(F,new RegExp(q.files)),on:new Date().toISOString().slice(0,10)};console.log(n+': done')}save(S)}
else if(has('later')){const[n,d='3']=names;if(!HUMAN.some(q=>q.id===n))throw Error('There is no '+n);S.human=S.human||{};S.human[n]={...S.human[n],later:Date.now()+d*864e5};save(S);console.log(`${n}: asked again in ${d} days`)}
else if(has('hook')){
 // Claude Code calls this when it has finished an answer. It says nothing unless this project was worked on and something is new
 let i={};try{i=JSON.parse(readFileSync(0,'utf8'))}catch(e){}
 const mine=()=>{if(!i.transcript_path||!existsSync(i.transcript_path))return true;const n=statSync(i.transcript_path).size,b=Buffer.alloc(Math.min(n,6e6)),f=openSync(i.transcript_path,'r');readSync(f,b,0,b.length,n-b.length);closeSync(f);return b.includes('space-draw')};
 const say=o=>writeSync(1,JSON.stringify(o)),old=stale(S,CHECKS.filter(c=>c.quick));
 if(!mine())process.exit(0);
 let out=[];if(old.length){out=await run(old);keep(S,out)}const bad=out.filter(o=>o.bad.length);
 if(bad.length){const t='Scribble Space checks failed:\n'+bad.map(o=>`${o.name}: ${o.bad.slice(0,6).join('; ')}`).join('\n');
  // one try to fix it, after that it only reports
  if(i.stop_hook_active)say({systemMessage:t});else say({decision:'block',reason:t+'\nFind the cause and fix it, or tell the user plainly what is broken. Details: node dev/check/run.mjs '+bad.map(o=>o.name).join(' ')})}
 else{const d=due(S),k=d.map(q=>q.id).join()+NOW;if(d.length&&S.asked!==k&&!i.stop_hook_active){S.asked=k;save(S);say({decision:'block',reason:`The automatic checks of Scribble Space pass. These need a person, because the files they depend on changed:\n${tell(d)}\nAsk the user now with AskUserQuestion, one question for each, with the answers "Looks good", "Something is off" and "Later". Then record it: node ${join(ROOT,'dev/check/run.mjs')} --ok <id>   or   --later <id> <days>. If the work is not finished yet or the user is away, just list them in one line.`})}
  else if(out.length)say({systemMessage:`Scribble Space: ${out.length} checks passed`})}}
else{const list=names.length?names.map(n=>CHECKS.find(c=>c.name===n)||(()=>{throw Error('There is no check '+n)})()):has('push')?stale(S,CHECKS):CHECKS.filter(c=>!has('quick')||c.quick);
 if(!list.length)console.log('Nothing changed since the last full check.');const out=await run(list);keep(S,out);if(out.some(o=>o.bad.length)){process.exitCode=1;if(has('push'))console.log('Not pushed. (git push --no-verify skips the checks)')}
 const d=due(S,has('release')||has('push'));if(d.length)console.log('\nWaiting for a person (done: --ok name):\n'+tell(d))}
process.exit(process.exitCode||0);
