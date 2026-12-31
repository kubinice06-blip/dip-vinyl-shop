// iTunes 藝人熱門歌順序（lookup 藝人＋entity=song，前 200 首），可續跑
import fs from 'node:fs';const D='/tmp/claude-0/s/856414664573/scratchpad/pp/',F=D+'itop.jsonl';const s=ms=>new Promise(r=>setTimeout(r,ms));
const done=new Set(fs.existsSync(F)?fs.readFileSync(F,'utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l).id}catch{return ''}}):[]);
const n0={};for(const[k,v]of Object.entries(JSON.parse(fs.readFileSync(D+'artist-apple.json')))){const q=k.slice(0,2)+v;n0[q]=(n0[q]||0)+1}
const VA=new Set(['36270']);let ids=Object.keys(n0).filter(q=>!done.has(q)&&!VA.has(q.slice(2)));const cal=new Set(fs.existsSync(D+'itop-first.json')?JSON.parse(fs.readFileSync(D+'itop-first.json')):[]);ids.sort((a,b)=>cal.has(b)-cal.has(a));
console.log('todo',ids.length);let n=0,bad=0,wait=0;
let i=0,pause=0;await Promise.all([0,1,2].map(async()=>{while(i<ids.length){const q=ids[i++];const t0=Date.now();const lim=n0[q]>=3?200:100;for(let t=0;t<6;t++){if(pause>Date.now())await s(pause-Date.now());try{const r=await fetch(`https://itunes.apple.com/lookup?id=${q.slice(2)}&entity=song&limit=${lim}&country=${q.slice(0,2)}`,{signal:AbortSignal.timeout(25000)});if(!r.ok){if(r.status===403||r.status===429)pause=Date.now()+30000;throw new Error('http '+r.status)}const j=await r.json();
fs.appendFileSync(F,JSON.stringify({id:q,name:j.results[0]?.artistName||'',r:j.results.filter(x=>x.wrapperType==='track').map(x=>[x.trackName,x.trackId,x.collectionId])})+'\n');bad=0;break}catch(e){bad++;if(bad===1||bad%10===0)console.log(q,String(e.message));if(bad>60){console.log('stop');process.exit(1)}await s(Math.min(60000,3000*2**t))}}
if(++n%500===0)console.log(n,new Date().toISOString().slice(11,19));const w=300-(Date.now()-t0);if(w>0)await s(w)}}));
console.log('finished');
