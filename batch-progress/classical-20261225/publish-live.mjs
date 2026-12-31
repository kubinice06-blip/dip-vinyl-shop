// 59 張改掛名的線上資料：card_catalog（封面、三軸、身分；清掉舊簡介與舊條碼）＋KV（desc2/desc4、cover6）→ 回讀
import fs from 'node:fs';import {execFileSync} from 'node:child_process';
const D='batch-progress/classical-20261225/',M='onboarding-manifest-classical-20261225.json',m=JSON.parse(fs.readFileSync(M)).albums,cards=JSON.parse(fs.readFileSync(D+'cards.json'));
const F='https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/card_catalog/',K='key='+fs.readFileSync('scripts/migrate-card-catalog-ids.mjs','utf8').match(/AIza[\w-]+/)[0];
execFileSync('node',['scripts/publish-manifest.mjs',M]);
const P=JSON.parse(fs.readFileSync('publish-stage/'+M.replace('.json','')+'/card-catalog-patches.json'));
const res=await Promise.all(P.map(async p=>{const mask=[...new Set([...p.updateMask,'desc','upc','rgMbid'])];const r=await fetch(F+encodeURIComponent(p.docId)+'?'+K+mask.map(x=>'&updateMask.fieldPaths='+x).join(''),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(p.body)});if(!r.ok)return p.docId+' '+r.status;
 const d=(await(await fetch(F+encodeURIComponent(p.docId)+'?'+K)).json()).fields;const bad=Object.entries(p.body.fields).filter(([k,v])=>JSON.stringify(d[k])!==JSON.stringify(v)).map(x=>x[0]);if(d.desc)bad.push('desc 沒清掉');return bad.length?p.docId+' 回讀不符 '+bad:null}));
console.log('card_catalog',P.length,'有問題',res.filter(Boolean));
execFileSync('node',['scripts/kv-from-manifest.mjs',M,D+'work/kv-desc.json']);
const kv=JSON.parse(fs.readFileSync(D+'work/kv-desc.json')).map(({key,value})=>({key,value})),lk=c=>`${c.artist.toLowerCase()}|${c.album.toLowerCase()}`;
cards.forEach((c,i)=>{const o={imageUrl:m[i].cover.url};if(m[i].identity.rgMbid)o.rgMbid=m[i].identity.rgMbid;if(c.spotify)o.spotifyUrl='https://open.spotify.com/album/'+c.spotify;o.coverSource={caa:'coverartarchive'}[m[i].cover.source]||m[i].cover.source;kv.push({key:'cover6:'+lk(c),value:JSON.stringify(o)})});
const bk=JSON.parse(fs.readFileSync(D+'work/kv-backup.json'));kv.push({key:'bc2:'+lk(cards[0]),value:bk['bc2:erik satie|vexations']});
const B='https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk',H={Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'};
const w=await(await fetch(B,{method:'PUT',headers:H,body:JSON.stringify(kv)})).json();console.log('KV 寫入',kv.length,w.success,JSON.stringify(w.errors));fs.writeFileSync(D+'work/kv-written.json',JSON.stringify(kv,null,1)+'\n');
await new Promise(r=>setTimeout(r,30000));let bad=[];for(let i=0;i<kv.length;i+=100){const s=kv.slice(i,i+100),j=await(await fetch(B+'/get',{method:'POST',headers:H,body:JSON.stringify({keys:s.map(x=>x.key)})})).json();for(const x of s){const v=j.result.values[x.key];if((typeof v==='string'?v:JSON.stringify(v))!==x.value)bad.push(x.key)}}
console.log('KV 回讀不符',bad.length,bad.slice(0,5));
