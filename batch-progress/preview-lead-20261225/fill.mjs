// 還沒有藝人編號的：讀 KV 已接好的專輯連結 → 專輯公開頁拿藝人編號（每位藝人最多試 2 張）→ 等熱門榜抓完再接著抓
import fs from 'node:fs';import {spAlbum} from '/home/user/dip-vinyl-shop/batch-progress/media-gaps-20261223/sp-page.mjs';
const D='/tmp/claude-0/s/856414664573/scratchpad/pp/';const m=JSON.parse(fs.readFileSync('/home/user/dip-vinyl-shop/data/apple-audio-map-v1.json')).entries;
const PFX=process.argv[2];const miss=new Set(JSON.parse(fs.readFileSync(D+'artist-miss.json')));const cards=Object.values(m).filter(v=>v.status==='matched'&&miss.has(v.artist));
const KV=`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk/get`;
const by=new Map();for(let i=0;i<cards.length;i+=100){const c=cards.slice(i,i+100);const j=await(await fetch(KV,{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({keys:[...new Set(c.map(v=>PFX+`${v.artist}|${v.album}`.toLowerCase()))]})})).json();if(!j.success)throw new Error('kv '+JSON.stringify(j.errors));
for(const v of c){const x=j.result.values[PFX+`${v.artist}|${v.album}`.toLowerCase()];const id=String(typeof x==='string'?x:JSON.stringify(x||'')).match(/album\/([A-Za-z0-9]{22})/)?.[1];if(id){if(!by.has(v.artist))by.set(v.artist,[]);by.get(v.artist).push(id)}}}
console.log('missing artists',miss.size,'with a linked album',by.size,'cards',cards.length);if(process.argv[3]==='--count')process.exit(0);
const F=D+'artist-ids2.json';const out=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{};let n=0;
for(const[a,ids]of by){if(out[a])continue;for(const id of ids.slice(0,2)){const p=await spAlbum(id);const L=(p?.artists||[]).filter(x=>x.name.toLowerCase()!=='various artists'&&x.id!=='0LyfQWJT6nXafLPZqxke9Of');if(L.length){out[a]=L.slice(0,3).map(x=>x.id);break}}
if(++n%50===0){fs.writeFileSync(F,JSON.stringify(out));if(n%500===0)console.log(n)}}
fs.writeFileSync(F,JSON.stringify(out));console.log('finished',Object.keys(out).length);
