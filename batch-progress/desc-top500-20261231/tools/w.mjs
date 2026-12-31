#!/usr/bin/env node
// 整張重寫的檢查與匯出。repo 根執行。
//   node …/w.mjs check pNNN            代理自查；✗ 要修到沒有，（）是提醒
//   node …/w.mjs show pNNN [--all]     主線審稿：印新稿（--all 連提醒）
//   node …/w.mjs rows <名稱> pNNN …     匯出 rows/<名稱>.json（給 desc-plain-20261224/tools/pub.mjs）
import fs from 'node:fs';import{check}from'../../desc-plain-20261224/tools/plain.mjs';
process.chdir(new URL('../../..',import.meta.url).pathname);
const D='batch-progress/desc-top500-20261231/',[cmd,...a]=process.argv.slice(2),C=new Map(JSON.parse(fs.readFileSync(D+'cards.json','utf8')).map(x=>[x.n,{n:x.n,key:`${x.a}|${x.b}`.toLowerCase(),artist:x.a,album:x.b,year:x.y,genres:x.g,desc:x.d}]));
const WK=fs.existsSync(D+'work/wiki.json')?JSON.parse(fs.readFileSync(D+'work/wiki.json','utf8')):{};
const ids=p=>[...fs.readFileSync(`${D}in/${p}.txt`,'utf8').matchAll(/^@(\d+) ｜/gm)].map(m=>+m[1]);
export function parse(p){const M=new Map(),err=[];let k;for(const l of fs.readFileSync(`${D}out/${p}.txt`,'utf8').split('\n')){if(!l.trim())continue;const m=l.match(/^@(\d+)\|(new|keep|need)\|?(.*)$/);if(m){k=+m[1];if(M.has(k))err.push(k+' 重複');M.set(k,{v:m[2],w:m[3].trim(),t:'',note:[]})}else if(!k)err.push('看不懂：'+l.slice(0,30));else if(l[0]==='!'||l[0]==='+')M.get(k).note.push(l.trim());else M.get(k).t+=l.trim()}return{M,err}}
const qa=(c,t)=>{const src={desc:c.desc+' '+(WK[c.n]?.x||''),artist:c.artist,album:c.album,year:c.year,genres:c.genres};const r=check(src,t);if(/班鳩琴|班卓琴/.test(t))r.p.push('用斑鳩琴');if(/。。|，。|，，|；。|、。|：。|^[，。]/.test(t))r.p.push('標點接錯');if(!t.includes(`《`))r.p.push('沒有專輯名');return r};
if(cmd==='check'||cmd==='show'){let bad=0;for(const p of a.filter(x=>x[0]!=='-')){const{M,err}=parse(p),c={},f4=new Map();err.forEach(e=>{bad++;console.log('✗',e)});for(const n of ids(p))if(!M.has(n)){bad++;console.log('✗ 缺',n)}
 for(const[n,m]of M){const x=C.get(n);c[m.v]=(c[m.v]||0)+1;if(!x){bad++;console.log('✗ 不在卡單',n);continue}if(m.v==='new'){const r=qa(x,m.t),k=[...m.t].slice(0,4).join('');if(f4.has(k))r.s.push('開頭同 '+f4.get(k));f4.set(k,n);if(r.p.length)bad++;if(cmd==='show')console.log(`\n#${n} ${x.artist}《${x.album}》${x.year} ${r.n}\n${m.t}`);if(r.p.length||(r.s.length&&(cmd==='check'||a.includes('--all'))))console.log(r.p.length?'✗':'·',n,[...r.p,...r.s.map(q=>`（${q}）`)].join('、'))}else if(cmd==='show')console.log(`\n#${n} ${m.v} ${x.artist}《${x.album}》${m.w}`);if(cmd==='show')m.note.forEach(q=>console.log('  '+q))}
 console.log(p,bad?`✗ ${bad} 處要修`:'✓ 沒有硬傷',c)}process.exit(bad&&cmd==='check'?1:0)}
if(cmd==='rows'){const[name,...ps]=a,R=[],N=[];let keep=0,need=[];for(const p of ps){const{M}=parse(p);for(const[n,m]of M){const x=C.get(n);m.note.forEach(q=>N.push(`${x.artist}《${x.album}》${x.year}：${q}`));if(m.v==='keep'){keep++;continue}if(m.v==='need'){need.push(n);continue}const r=qa(x,m.t);if(r.p.length){console.log('✗',p,n,r.p);continue}R.push({key:x.key,artist:x.artist,album:x.album,from:x.desc,desc:m.t})}}
 fs.writeFileSync(`${D}rows/${name}.json`,JSON.stringify(R,null,1)+'\n');if(N.length)fs.writeFileSync(`${D}rows/${name}-notes.txt`,N.join('\n')+'\n');console.log(name,'改',R.length,'不動',keep,'退回',need)}
