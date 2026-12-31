#!/usr/bin/env node
// 2026-12-31 店主：「你提到的問題解決」——重複卡、年份、標籤、掛名。
// node apply.mjs [--write]：seed_cards.json、data/pool-removed.json、data/year-overrides.json、scripts/genre-reps-picks.json
import fs from 'node:fs';
const D='batch-progress/card-fix-20261231/',W=process.argv.includes('--write'),J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const {key}=await import(process.cwd()+'/scripts/pool-keys.mjs').catch(()=>({}));
const norm=s=>String(s||'').toLowerCase().replace(/[‐-―－]/g,'-').normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,''),pk=(a,b)=>norm(a)+'|'+norm(b);
const raw=fs.readFileSync('seed_cards.json','utf8'),seed=JSON.parse(raw),eol=/\r\n/.test(raw)?',\r\n':',\n',tail=/\r?\n$/.exec(raw)?.[0]||'';
const render=r=>'['+r.map(x=>JSON.stringify(x)).join(eol)+']'+tail;if(render(seed)!==raw)throw new Error('seed 排版自檢失敗');
const find=(a,b)=>{const h=seed.filter(r=>r[0]===a&&r[1]===b);if(h.length!==1)throw new Error(`${a}《${b}》命中 ${h.length}`);return h[0]};
// 重複卡 [刪, 留]
const DUP=[[['Isaac Hayes','Shaft'],['Isaac Hayes','Shaft: Music From the Soundtrack']],[['Otis Redding','The Dictionary of Soul'],['Otis Redding','Complete & Unbelievable: The Otis Redding Dictionary of Soul']],[['王菲 Faye Wong','浮躁'],['王菲','浮躁']]];
const Y=J(D+'years.json'),out=[];let ny=0,ng=0;
for(const y of Y){const r=find(y.artist,y.album);if(r[6]===y.to)continue;if(r[6]!==y.from)throw new Error('年份現值不符 '+y.album);r[6]=y.to;ny++}
for(const l of fs.readFileSync(D+'genres.txt','utf8').split('\n').filter(Boolean)){const i=l.lastIndexOf('|'),g=l.slice(i+1).split(','),j=l.lastIndexOf('|',i-1),a=l.slice(0,j).toLowerCase();let b=l.slice(j+1,i);const ex=b[0]==='=';if(ex)b=b.slice(1);b=b.toLowerCase();
const h=seed.filter(r=>r[0].toLowerCase().includes(a)&&(ex?r[1].toLowerCase()===b:r[1].toLowerCase().includes(b)));if(h.length!==1)throw new Error('曲風命中 '+l+' '+h.length);if(JSON.stringify(h[0][5])!==JSON.stringify(g)){out.push({artist:h[0][0],album:h[0][1],from:h[0][5],to:g});h[0][5]=g;ng++}}
const REN=fs.existsSync(D+'renames.json')?J(D+'renames.json'):[];
const drop=[];for(const[d,k]of DUP){find(...k);const r=seed.find(x=>x[0]===d[0]&&x[1]===d[1]);if(r)drop.push(r)}
const next=seed.filter(r=>!drop.includes(r));for(const n of REN){const h=next.filter(r=>r[0]===n.from[0]&&r[1]===n.from[1]);if(h.length!==1){console.log('改名略過',n.from);continue}if(next.some(r=>r!==h[0]&&pk(r[0],r[1])===pk(...n.to)))throw new Error('改名撞卡 '+n.to);h[0][0]=n.to[0];h[0][1]=n.to[1]}
console.log(`年份 ${ny}｜曲風 ${ng}｜刪 ${drop.length}｜改名 ${REN.length}｜${seed.length} → ${next.length}`);
if(!W)process.exit(0);
fs.writeFileSync('seed_cards.json',render(next));
if(ng)fs.writeFileSync(D+'genres-applied.json',JSON.stringify(out,null,0));
if(drop.length){fs.writeFileSync(D+'removed-seed-rows.json',JSON.stringify(drop,null,1));const pr=fs.readFileSync('data/pool-removed.json','utf8'),p=JSON.parse(pr);p.batches['card-fix-20261231']={at:'2026-12-31',count:drop.length,why:'店主同意：同一張專輯兩張卡，留一張；理由見 batch-progress/card-fix-20261231/README.md'};for(const r of drop)p.entries.push({key:pk(r[0],r[1]),artist:r[0],album:r[1],batch:'card-fix-20261231'});const ind=/^\{\n(\s+)/.exec(pr)?.[1].length??0;fs.writeFileSync('data/pool-removed.json',JSON.stringify(p,null,ind)+(pr.endsWith('\n')?'\n':''))}
{const f='data/year-overrides.json',t=fs.readFileSync(f,'utf8'),o=JSON.parse(t),ind=/^\{\n(\s+)/.exec(t)?.[1].length??0;for(const y of Y){const e=o.entries.find(e=>e.artist===y.artist&&e.album===y.album);if(e){e.year=y.to;e.reason=y.why}else o.entries.push({artist:y.artist,album:y.album,year:y.to,reason:y.why+'（2026-12-31 核對）'})}fs.writeFileSync(f,JSON.stringify(o,null,ind)+(t.endsWith('\n')?'\n':''))}
{const f='scripts/genre-reps-picks.json';let t=fs.readFileSync(f,'utf8');for(const[d,k]of DUP)t=t.split(JSON.stringify(d.join('|'))).join(JSON.stringify(k.join('|')));JSON.parse(t);fs.writeFileSync(f,t)}
