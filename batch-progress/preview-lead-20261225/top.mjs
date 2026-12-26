// Spotify 藝人公開頁的熱門 5 首（含真實播放次數），可續跑，0.8 秒一頁
import fs from 'node:fs';const D='/tmp/claude-0/s/856414664573/scratchpad/pp/';const F=D+'sptop.jsonl';const s=ms=>new Promise(r=>setTimeout(r,ms));
const done=new Set(fs.existsSync(F)?fs.readFileSync(F,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l).id):[]);
const ids=[...new Set(['artist-ids.json','artist-ids2.json'].filter(f=>fs.existsSync(D+f)).flatMap(f=>Object.values(JSON.parse(fs.readFileSync(D+f))).flat()))].filter(i=>!done.has(i));console.log('todo',ids.length);let n=0,bad=0;
for(const id of ids){const t0=Date.now();try{const r=await fetch('https://open.spotify.com/artist/'+id,{signal:AbortSignal.timeout(20000),headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64)','Accept-Language':'en'}});
if(r.status===404){fs.appendFileSync(F,JSON.stringify({id,gone:true,top:[]})+'\n')}else{if(!r.ok)throw new Error('http '+r.status);const m=(await r.text()).match(/initialState" type="text\/plain">([^<]+)</);if(!m)throw new Error('no state');
const v=JSON.parse(Buffer.from(m[1],'base64').toString('utf8')).entities.items['spotify:artist:'+id];
fs.appendFileSync(F,JSON.stringify({id,name:v?.profile?.name||'',top:(v?.discography?.topTracks?.items||[]).map(x=>({t:x.track.name,c:+x.track.playcount||0,al:x.track.albumOfTrack?.name||''}))})+'\n');bad=0}}
catch(e){bad++;console.log(id,String(e.message));if(bad>=15){console.log('stop: too many errors');process.exit(1)}await s(3000*Math.min(bad,10))}
if(++n%500===0)console.log(n);await s(Math.max(0,800-(Date.now()-t0)))}
console.log('finished');
