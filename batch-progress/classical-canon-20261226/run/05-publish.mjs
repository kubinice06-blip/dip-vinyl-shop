// 線上寫入（seed 之前）：card_catalog → KV（desc2／desc4、cover6）→ 回讀。node 05-publish.mjs 1 [--dry]
// 先過 prepare gate 與 node scripts/kv-token-check.mjs 再跑。
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url))+'/',ROOT=path.resolve(H,'../../..')+'/';process.chdir(ROOT);
const B=String(process.argv[2]).padStart(2,'0'),DRY=process.argv.includes('--dry'),M=`onboarding-manifest-classical-canon-b${B}.json`,m=JSON.parse(fs.readFileSync(M)).albums,ID=JSON.parse(fs.readFileSync(H+'../data/ident.json')),C=new Map(JSON.parse(fs.readFileSync(H+'cards.json')).map(c=>[c.n,c]));
fs.mkdirSync(H+'work',{recursive:true});execFileSync('node',['scripts/publish-manifest.mjs',M]);
const F='https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/card_catalog/',K='key='+fs.readFileSync('scripts/migrate-card-catalog-ids.mjs','utf8').match(/AIza[\w-]+/)[0],P=JSON.parse(fs.readFileSync(`publish-stage/${M.replace('.json','')}/card-catalog-patches.json`));
execFileSync('node',['scripts/kv-from-manifest.mjs',M,H+`work/kv-desc-b${B}.json`]);
const kv=JSON.parse(fs.readFileSync(H+`work/kv-desc-b${B}.json`)).map(({key,value})=>({key,value}));fs.unlinkSync(H+`work/kv-desc-b${B}.json`);
for(const a of m){const c=C.get(a._n),o={imageUrl:a.cover.url},sp=ID[c.cid]?.sp;if(a.identity.rgMbid)o.rgMbid=a.identity.rgMbid;if(sp)o.spotifyUrl='https://open.spotify.com/album/'+sp;o.coverSource=a.cover.source==='caa'?'coverartarchive':a.cover.source;kv.push({key:`cover6:${a.artist.toLowerCase()}|${a.album.toLowerCase()}`,value:JSON.stringify(o)})}
if(DRY){console.log(P.length,'筆 card_catalog；KV',kv.length,'鍵；有 Spotify',kv.filter(x=>/spotifyUrl/.test(x.value)).length);console.log(P[0].docId,kv[0].key,kv.at(-1).key);process.exit()}
const before=await Promise.all(P.map(async p=>(await fetch(F+encodeURIComponent(p.docId)+'?'+K)).status));console.log('寫入前已存在的文件',P.filter((_,i)=>before[i]===200).map(p=>p.docId));
const res=await Promise.all(P.map(async p=>{const r=await fetch(F+encodeURIComponent(p.docId)+'?'+K+[...p.updateMask,'updatedAt'].map(x=>'&updateMask.fieldPaths='+x).join(''),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{...p.body.fields,updatedAt:{integerValue:'1'}}})});if(!r.ok)return p.docId+' '+r.status+(await r.text()).slice(0,160);
 const d=(await(await fetch(F+encodeURIComponent(p.docId)+'?'+K)).json()).fields||{},bad=Object.entries(p.body.fields).filter(([k,v])=>JSON.stringify(d[k])!==JSON.stringify(v)).map(x=>x[0]);return bad.length?p.docId+' 回讀不符 '+bad:null}));
console.log('card_catalog',P.length,'有問題',res.filter(Boolean));
const U='https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk',A={Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'};
const w=await(await fetch(U,{method:'PUT',headers:A,body:JSON.stringify(kv)})).json();console.log('KV 寫入',kv.length,w.success,JSON.stringify(w.errors));
fs.writeFileSync(H+`work/kv-written-b${B}.json`,JSON.stringify(kv.map(x=>x.key),null,0)+'\n');
const check=async()=>{const bad=[];for(let i=0;i<kv.length;i+=90){const s=kv.slice(i,i+90),j=await(await fetch(U+'/get',{method:'POST',headers:A,body:JSON.stringify({keys:s.map(x=>x.key)})})).json();for(const x of s){const v=j.result?.values?.[x.key];if((typeof v==='string'?v:JSON.stringify(v))!==x.value)bad.push(x.key)}}return bad};
let bad;for(let t=0;t<4;t++){await new Promise(r=>setTimeout(r,20000));bad=await check();if(!bad.length)break}console.log('KV 回讀不符',bad.length,bad.slice(0,5));
if(!res.filter(Boolean).length&&!bad.length){const j=JSON.parse(fs.readFileSync(M));for(const a of j.albums)Object.assign(a.published,{cardCatalog:true,descriptionKv:true});fs.writeFileSync(M,JSON.stringify(j,null,1)+'\n');console.log('manifest 已標 cardCatalog／descriptionKv')}
