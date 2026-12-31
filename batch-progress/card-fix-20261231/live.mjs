// 改名 4 張：KV 各前綴複製到新鍵（簡介順便改專輯名）、card_catalog 文件複製到新 id；《New Herd》換封面。只寫不刪。node live.mjs [--write]
import fs from 'node:fs';
const D='batch-progress/card-fix-20261231/',W=process.argv.includes('--write'),REN=JSON.parse(fs.readFileSync(D+'renames.json'));
const B='https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk',H={Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'};
const P=['desc2','desc4','rating4','mapgenre3','cover6','bc2'],kv=(a,b)=>`${a}|${b}`.toLowerCase(),id=(a,b)=>kv(a,b).replace(/\//g,'-').trim();
const FS='https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/card_catalog/',K='key=AIzaSyBpR5XKKHwT_eQoShtBPtFNRXz4ymzPWQg';
const TXT={'Alone in a Crowd':[['《Alone in a Crowd / Inside Out》並列兩個團名，前面那個就是他們。','唱片名字就叫《Alone in a Crowd》，跟團名一樣。']],'Jazz Feeling':[['《Eva Olmerová》是','《Jazz Feeling》是']],'現場作品(1)':[['《現場音樂 I》','《現場作品(1)》']]};
const get=async k=>(await(await fetch(B+'/get',{method:'POST',headers:H,body:JSON.stringify({keys:k})})).json()).result.values;
const V=await get(REN.flatMap(r=>P.flatMap(p=>[p+':'+kv(...r.from),p+':'+kv(...r.to)]))),puts=[];
for(const r of REN)for(const p of P){let v=V[p+':'+kv(...r.from)];const n=p+':'+kv(...r.to);if(!v)continue;if(p.startsWith('desc'))for(const[a,b]of TXT[r.to[1]]||[]){if(v.split(a).length!==2)throw new Error('句子對不上 '+n);v=v.replace(a,()=>b)}
if(V[n]===v)continue;if(V[n])throw new Error('新鍵已有別的值 '+n);puts.push({key:n,value:v})}
console.log('KV 要寫',puts.map(p=>p.key));
const pat=[];for(const r of REN){const x=await fetch(FS+encodeURIComponent(id(...r.from))+'?'+K);if(!x.ok){console.log('沒有 catalog',id(...r.from));continue}const f=(await x.json()).fields;f.artist={stringValue:r.to[0]};f.album={stringValue:r.to[1]};if(f.cardId)f.cardId={stringValue:id(...r.to)};pat.push([id(...r.to),f])}
const NH=['宮間利之とニューハード','New Herd'];pat.push([id(...NH),{coverUrl:{stringValue:'https://coverartarchive.org/release/394f2b18-4253-418e-841b-345550239cb9/23179519626-1200.jpg'},rgMbid:{stringValue:'b80eda55-9040-4089-a602-8041c637fa4f'}}]);
console.log('catalog 要寫',pat.map(p=>p[0]+' '+Object.keys(p[1])));
if(!W)process.exit();
if(puts.length){const j=await(await fetch(B,{method:'PUT',headers:H,body:JSON.stringify(puts)})).json();console.log('KV',j.success,JSON.stringify(j.errors))}
for(const[d,f]of pat){const r=await fetch(FS+encodeURIComponent(d)+'?'+Object.keys(f).map(k=>'updateMask.fieldPaths='+k).join('&')+'&'+K,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:f})});console.log(d,r.status,r.ok?'':(await r.text()).slice(0,200))}
