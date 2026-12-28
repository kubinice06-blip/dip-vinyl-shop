#!/usr/bin/env node
// 重寫線＋嚴重線：抓線上現行稿、配研究稿、照經典度切份。repo 根執行：node …/prep.mjs [每份張數]
import fs from 'node:fs';
const D='batch-progress/desc-plain2-20261228/',R='desc-tools/batches/',J=f=>JSON.parse(fs.readFileSync(f,'utf8')),per=+(process.argv[2]||50);
const K=s=>s.replace(/^desc2:/,'').toLowerCase(),files=d=>fs.readdirSync(R+d).filter(f=>/^(rw|sd)-.*\.json$/.test(f)).sort();
const seed=new Map(J('seed_cards.json').map(r=>[`${r[0]}|${r[1]}`.toLowerCase(),r])),res=new Map(),keys=new Set();
for(const f of files('research'))for(const x of J(R+'research/'+f))if(x.key)res.set(K(x.key),x);
for(const f of files('output'))for(const x of J(R+'output/'+f))if(x.desc)keys.add(K(x.key));
const L=[...keys].filter(k=>seed.has(k)&&!seed.get(k)[8]&&res.has(k)).sort((a,b)=>seed.get(b)[2]-seed.get(a)[2]||(a<b?-1:1));
const parse=v=>{if(v==null)return null;try{return JSON.parse(v).desc??null}catch{return v}},V={},all=L.map(k=>'desc2:'+k),ch=[];for(let i=0;i<all.length;i+=90)ch.push(all.slice(i,i+90));
await Promise.all([0,1,2,3,4,5].map(async w=>{for(let i=w;i<ch.length;i+=6){let j;for(let t=0;t<5;t++){try{j=await(await fetch('https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk/get',{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({keys:ch[i]})})).json();if(j.success)break}catch{}await new Promise(s=>setTimeout(s,3000))}if(!j?.success)throw new Error(JSON.stringify(j?.errors));Object.assign(V,j.result.values)}}));
const host=u=>{const m=String(u||'').match(/https?:\/\/([^/]+)/);if(!m)return'?';const h=m[1].replace(/^(www|m|cdn|shop)\./,'');return /wikipedia\.org$/.test(h)?'維基':h};
const cards=[];let none=0;for(const k of L){const s=seed.get(k),d=parse(V['desc2:'+k]);if(!d){none++;continue}const r=res.get(k);cards.push({n:cards.length+1,key:k,artist:s[0],album:s[1],year:s[6],classic:s[2],genres:s[5],desc:d,facts:(r.facts||[]).map(f=>({b:f.block,t:f.text,h:host(f.src)})),notes:(r.notes||'').slice(0,400)})}
fs.writeFileSync(D+'work/cards.json',JSON.stringify(cards));
let p=0;for(let i=0;i<cards.length;i+=per){p++;fs.writeFileSync(`${D}in/p${String(p).padStart(3,'0')}.txt`,cards.slice(i,i+per).map(c=>`@${c.n} ｜${c.artist}《${c.album}》${c.year}｜${(c.genres||[]).join('、')}\n現在線上：${c.desc}\n研究稿：${c.facts.map(f=>`\n [${f.b}｜${f.h}] ${f.t}`).join('')}${c.notes?`\n備註：${c.notes}`:''}`).join('\n\n----\n\n')+'\n')}
console.log('卡',cards.length,'沒有現行稿',none,'份',p);
