#!/usr/bin/env node
// 12-24 上網查過、聽感有兩個以上網站的卡：抓線上現行稿、配研究稿、切份給代理逐句對。repo 根執行：node …/sound3-prep.mjs [每份張數]
import fs from 'node:fs';
const D='batch-progress/desc-plain-20261224/',J=f=>JSON.parse(fs.readFileSync(f,'utf8')),per=+(process.argv[2]||50);
const seed=new Map(J('seed_cards.json').map(r=>[(r[0]+'|'+r[1]).toLowerCase(),r])),by=new Map(fs.readdirSync(D+'work').filter(f=>/^c\d+\.json$/.test(f)).flatMap(f=>J(D+'work/'+f)).map(x=>[x.id,x.key]));
const host=u=>{const m=String(u||'').match(/https?:\/\/([^/]+)/);if(!m)return'?';const h=m[1].replace(/^(www|cdn|m|en|shop)\./,'');return/wikipedia\.org$/.test(h)?'維基':h};
const plain2=new Set(J('batch-progress/desc-plain2-20261228/work/cards.json').map(c=>c.key));
const seen=new Set(),L=[];let ov=0,one=0,apex=0;
for(const f of fs.readdirSync(D+'r/facts').sort())for(const x of J(D+'r/facts/'+f)){const k=by.get(x.id);if(!seed.has(k)||seen.has(k))continue;seen.add(k);const s=seed.get(k);if(s[8]){apex++;continue}if(plain2.has(k)){ov++;continue}
 if(new Set((x.facts||[]).filter(y=>y.block==='sound').map(y=>host(y.src))).size<2){one++;continue}L.push({k,s,x})}
L.sort((a,b)=>b.s[2]-a.s[2]||(a.k<b.k?-1:1));
const V={},all=L.map(y=>'desc2:'+y.k);for(let i=0;i<all.length;i+=90){let j;for(let t=0;t<5;t++){try{j=await(await fetch('https://api.cloudflare.com/client/v4/accounts/3a23f905e8f31d91c85050f2ed304321/storage/kv/namespaces/5f65e74b17d644b68a3f542b08a5c105/bulk/get',{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({keys:all.slice(i,i+90)})})).json();if(j.success)break}catch{}await new Promise(s=>setTimeout(s,3000))}if(!j?.success)throw new Error(JSON.stringify(j?.errors));Object.assign(V,j.result.values)}
const parse=v=>{if(v==null)return null;try{return JSON.parse(v).desc??null}catch{return v}};
const cards=[];let none=0;for(const{k,s,x}of L){const d=parse(V['desc2:'+k]);if(!d){none++;continue}cards.push({n:cards.length+1,key:k,artist:s[0],album:s[1],year:s[6],classic:s[2],genres:s[5],desc:d,facts:x.facts.map(f=>({block:f.block,text:f.text,h:host(f.src)})),notes:(x.notes||'').slice(0,400)})}
fs.writeFileSync(D+'s3/cards.json',JSON.stringify(cards));let p=0;
for(let i=0;i<cards.length;i+=per){p++;fs.writeFileSync(`${D}s3/in/s${String(p).padStart(2,'0')}.txt`,cards.slice(i,i+per).map(c=>`@${c.n} ｜${c.artist}《${c.album}》${c.year}｜經典度 ${c.classic}｜${(c.genres||[]).join('、')}\n現在線上：${c.desc}\n研究稿：${c.facts.map(f=>`\n [${f.block}｜${f.h}] ${f.text}`).join('')}${c.notes?`\n備註：${c.notes}`:''}`).join('\n\n----\n\n')+'\n')}
console.log({卡:cards.length,份:p,頂點:apex,跟八千五重疊:ov,單一網站:one,沒有現行稿:none});
