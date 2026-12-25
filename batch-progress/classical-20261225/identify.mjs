import fs from 'node:fs';
const P=JSON.parse(fs.readFileSync('composer-cards-probe.json'));const UA={headers:{'User-Agent':'dip-vinyl-shop/1.0 ( https://github.com/kubinice06-blip/dip-vinyl-shop )'}};
const sl=ms=>new Promise(r=>setTimeout(r,ms));const j=async u=>{for(let i=0;i<4;i++){try{const r=await fetch(u,UA);if(r.ok)return await r.json()}catch{}await sl(1500*(i+1))}return null};
const g=v=>{try{return typeof v==='string'?JSON.parse(v):v||{}}catch{return{}}};const F='identify.json';const out=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{};
const ac=a=>(a||[]).map(x=>x.name+(x.joinphrase||'')).join('');
for(const o of P){const k=o.row[0]+'|'+o.row[1];if(out[k])continue;const kv=g(o.cover6);const rec={year:o.row[6]};
 const ids=[...new Set([o.cat.rgMbid,kv.rgMbid,(String(o.cat.coverUrl).match(/release-group\/([0-9a-f-]{36})/)||[])[1]].filter(Boolean))];rec.rg=[];
 const rels=[...new Set([(String(o.cat.coverUrl).match(/release\/([0-9a-f-]{36})/)||[])[1],(String(kv.imageUrl).match(/release\/([0-9a-f-]{36})/)||[])[1]].filter(Boolean))];
 for(const id of ids){const r=await j(`https://musicbrainz.org/ws/2/release-group/${id}?inc=artist-credits+releases+artist-rels&fmt=json`);await sl(1050);if(r)rec.rg.push({id,src:id===o.cat.rgMbid?'catalog':'kv',title:r.title,artist:ac(r['artist-credit']),first:r['first-release-date'],type:[r['primary-type'],...(r['secondary-types']||[])].join('+'),rels:(r.releases||[]).slice(0,4).map(x=>x.id+' '+x.date+' '+x.title)});if(r?.releases?.[0]&&!rels.length)rels.push(r.releases[0].id)}
 rec.rel=[];for(const id of rels.slice(0,2)){const r=await j(`https://musicbrainz.org/ws/2/release/${id}?inc=artist-credits+labels+recordings+recording-level-rels+artist-rels&fmt=json`);await sl(1050);if(r){const c={};const add=a=>(a||[]).forEach(x=>x.artist&&(c[x.type+(x.attributes?.length?'('+x.attributes.join(',')+')':'')+': '+x.artist.name]=1));add(r.relations);(r.media||[]).forEach(m=>(m.tracks||[]).forEach(t=>{add(t.recording?.relations)}));const ta=new Set((r.media||[]).flatMap(m=>(m.tracks||[]).map(t=>ac(t['artist-credit']))));
  const dates=new Set((r.media||[]).flatMap(m=>(m.tracks||[]).flatMap(t=>(t.recording?.relations||[]).filter(x=>x.begin).map(x=>x.begin+'~'+(x.end||'')))));
  rec.rel.push({id,title:r.title,artist:ac(r['artist-credit']),date:r.date,label:(r['label-info']||[]).map(l=>(l.label?.name||'')+' '+(l['catalog-number']||'')).join(','),trackArtists:[...ta].slice(0,6),credits:Object.keys(c).slice(0,14),recDates:[...dates].slice(0,4)})}}
 if(kv.spotifyUrl){try{const h=await(await fetch(kv.spotifyUrl,{headers:{'User-Agent':'Mozilla/5.0'}})).text();rec.spotify=(h.match(/<title>([^<]*)/)||[])[1]+' | '+((h.match(/property="og:description" content="([^"]*)/)||[])[1]||'')}catch{}}
 rec.apple=o.apple.artist?o.apple.artist+' / '+o.apple.name:null;out[k]=rec;fs.writeFileSync(F,JSON.stringify(out,null,1))}
console.log('done',Object.keys(out).length);
