// 每張卡的 release-group：先驗舊 card_catalog 的 rgMbid 是不是同一版，不是就用演奏者＋盤名查
import fs from 'node:fs';const D='batch-progress/classical-20261225/';const cards=JSON.parse(fs.readFileSync(D+'cards.json'));
const F='https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/card_catalog/',K='?key='+fs.readFileSync('scripts/migrate-card-catalog-ids.mjs','utf8').match(/AIza[\w-]+/)[0];
const id=(a,b)=>(a+'|'+b).toLowerCase().replace(/\//g,'-').trim(),sleep=t=>new Promise(r=>setTimeout(r,t));
const out=fs.existsSync(D+'rg.json')?JSON.parse(fs.readFileSync(D+'rg.json')):{};
async function mb(u){for(let t=0;t<4;t++){await sleep(1050);try{const r=await fetch('https://musicbrainz.org/ws/2/'+u,{headers:{'User-Agent':'dip-vinyl-shop/1.0 ( https://github.com/kubinice06-blip/dip-vinyl-shop )',Accept:'application/json'},signal:AbortSignal.timeout(9000)});if(r.ok)return r.json();if(r.status===404)return null}catch{}}return null}
const docs=await Promise.all(cards.map(c=>fetch(F+encodeURIComponent(id(c.oldArtist,c.oldAlbum))+K).then(r=>r.ok?r.json():null)));
const t0=Date.now();
for(const[i,c]of cards.entries()){if(out[c.i]||Date.now()-t0>95000)continue;const f=docs[i]?.fields||{},o={old:f.rgMbid?.stringValue||(c.catalogCover||'').match(/release-group\/([\w-]{36})/)?.[1]||'',upc:f.upc?.stringValue||'',listeners:f.listeners?.integerValue};
 if(o.old){const j=await mb('release-group/'+o.old+'?inc=artist-credits&fmt=json');if(j)o.rg=[j.title,j['first-release-date'],j['primary-type'],(j['secondary-types']||[]).join(),j['artist-credit'].map(a=>a.name+(a.joinphrase||'')).join('')].join(' ｜ ')}
 const last=c.artist.split(' & ')[0].split(' ').pop(),comp=(c.composer||c.artist).split(' / ')[0].split(' ').pop();
 if(!o.rg||!o.rg.toLowerCase().includes(last.toLowerCase())){const j=await mb('release-group/?fmt=json&limit=6&query='+encodeURIComponent(`artist:"${c.artist.split(' & ')[0]}" AND (artist:${comp} OR releasegroup:${comp})`));o.cand=(j?.['release-groups']||[]).map(g=>[g.id,g.title,g['first-release-date'],g['primary-type'],(g['artist-credit']||[]).map(a=>a.name).join('/').slice(0,90)].join(' ｜ '))}
 out[c.i]=o;fs.writeFileSync(D+'rg.json',JSON.stringify(out,null,1)+'\n')}
console.log(Object.keys(out).length,'/',cards.length);
