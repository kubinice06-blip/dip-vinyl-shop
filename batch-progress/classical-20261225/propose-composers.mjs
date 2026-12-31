import fs from 'node:fs';const R='/home/user/dip-vinyl-shop/';
const T=fs.readFileSync(R+'data/composers.txt','utf8').split('\n').filter(l=>l&&l[0]!=='#').map(l=>l.split('|'));const A=new Map();for(const r of T){A.set(r[0],r[0]);A.set(r[1],r[0]);(r[4]||'').split(';').filter(Boolean).forEach(a=>A.set(a,r[0]))}
A.set('Strauss','R. Strauss');A.set('Mendelssohn-Hensel','Fanny Mendelssohn');
const seed=JSON.parse(fs.readFileSync(R+'seed_cards.json'));const p={miss:[],unk:[],diff:[]};
for(const c of seed){if(c[5][0]!=='classical'&&!c[7])continue;const t=c[1];const segs=t.split(/ \/ |; /);const f=[];const u=[];
 for(const s of segs){const m=s.match(/^(.+?): /);const h=(m?m[1]:s).trim();for(const x of h.split(/ & |, | and /)){if(A.has(x))f.push(A.get(x));else if(m)u.push(x)}}
 const v=[...new Set(f)].join(' / ');const cur=c[7]?c[7].split(/ \/ /).map(x=>A.get(x)||x).join(' / '):null;
 if(!cur&&v)p.miss.push([c[0],c[1],v]);else if(!cur&&u.length)p.unk.push([c[0],c[1],u.join(';')]);else if(cur&&v&&v!==cur)p.diff.push([c[0],c[1],c[7],v])}
fs.writeFileSync('proposed.json',JSON.stringify(p,null,1));for(const k in p){console.log('=====',k,p[k].length);p[k].forEach(x=>console.log(x.join('｜')))}
