// 2027-01-02：還缺 Spotify 的卡 × 以前抓過的 Spotify 專輯頁（sp-pages/），每首秒數照順序比對，不花搜尋額度。
// 盤名寫法不同（ハット・トリック↔Hat Trick、？↔陳奕迅2011 "?" 國語專輯）靠盤名比不出來，靠秒數比得出來。只看台灣能播的。
// 曲目來源：Apple 已配好的那張（iTunes lookup）＞ pv-song-tracks.json。把候選併進 sp-plain-check.jsonl，再用 sp-plain-review.mjs 人工審。
// 用法：node sp-cache-match.mjs <暫存資料夾> [--write]（iTunes 一次只查 75 秒，印出的「待查」不是 0 就再跑一次）
import fs from 'node:fs';const D=new URL('.',import.meta.url).pathname,S=process.argv[2],J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const inv=J(D+'inventory.json').filter(c=>c.spotify!=='url'),am=J(D+'../../data/apple-audio-map-v1.json').entries,T=J(D+'pv-song-tracks.json');
const pages=fs.readdirSync(D+'sp-pages').filter(f=>/^[A-Za-z0-9]{22}\.json$/.test(f)).map(f=>J(D+'sp-pages/'+f)).filter(p=>p.tracksAll?.length);console.log('缺',inv.length,'快取頁',pages.length);
const CF=S+'/apcache.json',C=fs.existsSync(CF)?J(CF):{},need={};for(const c of inv){const e=am[c.mapKey];if(e?.status==='matched'&&!e.previewOnly&&e.collectionId&&!C[c.kvKey])(need[e.storefront.toLowerCase()]||=[]).push([c.kvKey,String(e.collectionId)])}
const t0=Date.now();let n=0;for(const[sf,X]of Object.entries(need))for(let i=0;i<X.length;i+=25){if(Date.now()-t0>75000)break;const g=X.slice(i,i+25),j=await fetch(`https://itunes.apple.com/lookup?id=${g.map(x=>x[1]).join(',')}&entity=song&limit=200&country=${sf}`).then(r=>r.json()).catch(()=>null),by={};if(!j)continue;for(const x of j.results||[])if(x.wrapperType==='track')(by[x.collectionId]||=[]).push([x.trackName,Math.round(x.trackTimeMillis/1000)]);for(const[k,id]of g)C[k]=by[id]||[];n++;await new Promise(r=>setTimeout(r,1000))}
fs.writeFileSync(CF,JSON.stringify(C));console.log('Apple 待查',Object.values(need).flat().length,'查了',n,'批');

const nz=x=>String(x||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/\s-\s.*$|\(.*?\)|\[.*?\]/g,' ').replace(/[^\p{L}\p{N}]+/gu,'');
const P=pages.filter(p=>p.tw===true).map(p=>({p,s:p.tracksAll.map(t=>t.s),t:p.tracksAll.map(t=>nz(t.t))}));
const V=J(D+'sp-verdicts.json'),REJ={};for(const[k,v]of Object.entries(V))if(v.verdict!=='accept'&&v.id)REJ[k.replace(/^((prev-unsure|prev|retro|audit|stale):)+/,'').replace(/\++$/,'')+':'+v.id]=v.reason;
const lcs=(a,b,eq)=>{let r=new Array(b.length+1).fill(0);for(let i=0;i<a.length;i++){let d=0;for(let j=1;j<=b.length;j++){const u=r[j];r[j]=eq(a[i],b[j-1])?d+1:Math.max(r[j],r[j-1]);d=u}}return r[b.length]};
const out=[];for(const c of inv){const ref=(C[c.kvKey]?.length?C[c.kvKey]:T[c.kvKey]?.tracks||[]).map(t=>[t[0],t[1]]).filter(t=>t[1]);if(ref.length<2)continue;const rs=ref.map(t=>t[1]),rt=ref.map(t=>nz(t[0])).filter(Boolean),L=[];
for(const x of P){if(x.s.length<ref.length*.8||x.s.length>ref.length*1.6+3)continue;const h=lcs(rs,x.s,(a,b)=>Math.abs(a-b)<=Math.max(2,a*.01))/ref.length;if(h<.75)continue;const nm=rt.filter(a=>x.t.some(b=>a===b||(a.length>4&&b.length>4&&(a.includes(b)||b.includes(a))))).length/Math.max(1,rt.length);if(ref.length<6&&h<1)continue;if(nm<.4&&!(h>=.9&&ref.length>=7))continue;L.push({p:x.p,h,nm})}
L.sort((a,b)=>b.h+b.nm-a.h-a.nm||Math.abs(a.p.n-ref.length)-Math.abs(b.p.n-ref.length));if(L.length)out.push({k:c.kvKey.slice(7),y:c.year,src:C[c.kvKey]?.length?'apple':'mb',n:ref.length,t:ref.slice(0,4).map(x=>x[0]),c:L.slice(0,3).map(({p,h,nm})=>({id:p.id,name:p.name,by:p.artists.map(a=>a.name).join(', ').slice(0,60),y:p.year,n:p.n,h:+h.toFixed(2),nm:+nm.toFixed(2),rej:REJ[c.kvKey+':'+p.id]||'',t:p.tracksAll.slice(0,3).map(x=>x.t)}))})}
fs.writeFileSync(S+'/cachehits.json',JSON.stringify(out,null,1));console.log('命中',out.length);for(const o of out)console.log(`${o.k} (${o.y}) ${o.src}${o.n} | ${o.t.slice(0,3).join('；').slice(0,80)}\n`+o.c.map(x=>`   ${x.id} ${x.name} / ${x.by} / ${x.y} / ${x.n}首 秒${x.h} 名${x.nm}${x.rej?' 退過:'+x.rej.slice(0,60):''}`).join('\n'));

if(process.argv.includes('--write')){const F=D+'sp-plain-check.jsonl',R=new Map(fs.readFileSync(F,'utf8').split('\n').filter(Boolean).map(l=>{const j=JSON.parse(l);return[j.kvKey,j]})),I=new Map(inv.map(c=>[c.kvKey,c]));let w=0;
for(const o of out){const k='cover6:'+o.k,b=o.c.find(x=>!x.rej),c=I.get(k);if(!b)continue;R.set(k,{kvKey:k,card:`${c.artist} — ${c.album} (${c.year})`,from:o.src,via:'cache',ref:o.t,named:[],best:{id:b.id,name:b.name,by:b.by,y:b.y,spN:b.n,tw:true,ti:true,ar:true,hit:Math.round(b.nm*o.n),sec:Math.round(b.h*o.n),of:o.n,rt:Math.max(b.h,b.nm),sr:b.h,nm:'0/0',S:b.t,g:'A'}});w++}
fs.writeFileSync(F,[...R.values()].map(r=>JSON.stringify(r)+'\n').join(''));console.log('併入',w)}
