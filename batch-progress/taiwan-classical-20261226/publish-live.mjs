// card_catalog＋KV（簡介、cover6）寫入並回讀。《樂典05》舊名的線上資料照前例留著（玩家收藏的舊卡可能會讀）
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {NEW,RENAME} from './cards.mjs';
const D='batch-progress/taiwan-classical-20261226/',M='onboarding-manifest-taiwan-classical-20261226.json',m=JSON.parse(fs.readFileSync(M)).albums,C=[...NEW,RENAME];
const F='https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/card_catalog/',K='key='+fs.readFileSync('scripts/migrate-card-catalog-ids.mjs','utf8').match(/AIza[\w-]+/)[0];
const P=JSON.parse(fs.readFileSync('publish-stage/'+M.replace('.json','')+'/card-catalog-patches.json'));
const res=await Promise.all(P.map(async p=>{const r=await fetch(F+encodeURIComponent(p.docId)+'?'+K+p.updateMask.map(x=>'&updateMask.fieldPaths='+x).join(''),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(p.body)});if(!r.ok)return p.docId+' '+r.status+(await r.text()).slice(0,200);
 const d=(await(await fetch(F+encodeURIComponent(p.docId)+'?'+K)).json()).fields,bad=Object.entries(p.body.fields).filter(([k,v])=>JSON.stringify(d[k])!==JSON.stringify(v)).map(x=>x[0]);return bad.length?p.docId+' 回讀不符 '+bad:null}));
console.log('card_catalog',P.length,'有問題',res.filter(Boolean));
execFileSync('node',['scripts/kv-from-manifest.mjs',M,D+'work/kv-desc.json']);
const kv=JSON.parse(fs.readFileSync(D+'work/kv-desc.json')).map(({key,value})=>({key,value}));
C.forEach((c,i)=>{const o={imageUrl:m[i].cover.url};if(m[i].identity.rgMbid)o.rgMbid=m[i].identity.rgMbid;if(c.spotify)o.spotifyUrl='https://open.spotify.com/album/'+c.spotify;o.coverSource=m[i].cover.source==='caa'?'coverartarchive':m[i].cover.source;const lk=`${c.artist.toLowerCase()}|${c.album.toLowerCase()}`;kv.push({key:'cover6:'+lk,value:JSON.stringify(o)})});
const B='https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk',H={Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'};
if(process.argv.includes('--dry')){console.log(kv.map(x=>x.key));process.exit()}
const w=await(await fetch(B,{method:'PUT',headers:H,body:JSON.stringify(kv)})).json();console.log('KV 寫入',kv.length,w.success,JSON.stringify(w.errors));fs.writeFileSync(D+'work/kv-written.json',JSON.stringify(kv,null,1)+'\n');
await new Promise(r=>setTimeout(r,25000));const j=await(await fetch(B+'/get',{method:'POST',headers:H,body:JSON.stringify({keys:kv.map(x=>x.key)})})).json();const bad=kv.filter(x=>{const v=j.result.values[x.key];return(typeof v==='string'?v:JSON.stringify(v))!==x.value}).map(x=>x.key);console.log('KV 回讀不符',bad.length,bad.slice(0,5));
