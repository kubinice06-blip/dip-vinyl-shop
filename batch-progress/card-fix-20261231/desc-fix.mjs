// desc-fix.txt → rows.json（給 desc-plain-20261224/tools/pub.mjs 用）
import fs from 'node:fs';
const D='batch-progress/card-fix-20261231/',seed=new Map(JSON.parse(fs.readFileSync('seed_cards.json')).map(r=>[`${r[0]}|${r[1]}`.toLowerCase(),r]));
const L=fs.readFileSync(D+'desc-fix.txt','utf8').split('\n').filter(Boolean).map(l=>l.split('\t')),K=[...new Set(L.map(l=>l[0]))],V={};
const j=await(await fetch('https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk/get',{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({keys:K.flatMap(k=>['desc2:'+k,'desc4:'+k])})})).json();
const rows=[];for(const k of K){const r=seed.get(k),t=j.result.values['desc2:'+k]||j.result.values['desc4:'+k];if(!r||!t){console.log('✗ 找不到',k);continue}
const from=JSON.parse(t).desc;let d=from;for(const[,a,b]of L.filter(l=>l[0]===k)){if(d.split(a).length!==2){console.log('✗ 句子命中不是 1',k,a);continue}d=d.replace(a,()=>b)}
if(d!==from)rows.push({key:k,artist:r[0],album:r[1],from,desc:d})}
fs.writeFileSync(D+'desc-rows.json',JSON.stringify(rows,null,1));console.log('要改',rows.length,'/',K.length);
