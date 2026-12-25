import fs from 'node:fs';const D='/tmp/claude-0/s/856414664573/scratchpad/pp/';
const m=JSON.parse(fs.readFileSync('/home/user/dip-vinyl-shop/data/apple-audio-map-v1.json')).entries;const yt=JSON.parse(fs.readFileSync('/home/user/dip-vinyl-shop/data/youtube-preview-runtime-v1.json'));
const KV=`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk/get`;
const cards=Object.entries(m).filter(([,v])=>v.artist);const keys=cards.flatMap(([k,v])=>['desc4:','desc2:'].map(p=>[k,p+`${v.artist}|${v.album}`.toLowerCase()]));
const out={};const chunks=[];for(let i=0;i<keys.length;i+=100)chunks.push(keys.slice(i,i+100));let n=0;
await Promise.all(Array.from({length:5},async()=>{while(chunks.length){const c=chunks.shift();for(let t=0;t<4;t++){const r=await fetch(KV,{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({keys:c.map(x=>x[1])})});const j=await r.json().catch(()=>({}));if(!j.success){await new Promise(r=>setTimeout(r,3000));continue}
for(const[k,q]of c){const v=j.result.values[q];if(v&&!(out[k]&&q.startsWith('desc2'))){try{out[k]=(typeof v==='string'?JSON.parse(v):v).desc||''}catch{out[k]=String(v)}}}break}}}));
fs.writeFileSync(D+'desc.json',JSON.stringify(out));console.log('cards',cards.length,'desc',Object.keys(out).length,'with 〈〉',Object.values(out).filter(x=>/〈/.test(x)).length,Object.keys(yt).length,JSON.stringify(yt).slice(0,300));
