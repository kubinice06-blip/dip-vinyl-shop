// 簡介＋藝人介紹機器檢查：node qa.mjs b1-w1 b1-w2 …（跨檔一起查開頭重複）
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url))+'/',J=f=>JSON.parse(fs.readFileSync(f)),L=new Map(J(H+'data/list.json').map(c=>[c.n,c])),R=new Map();
for(const f of fs.readdirSync(H+'research'))if(f.endsWith('.json'))for(const x of J(H+'research/'+f))R.set(x.n,x);
const bad=/主事者|織體|肌理|質地|音景|音場|聲響|語彙|語法|撐起|貫穿|收束|鋪陳|勾勒|交織|骨架|底色|張力|脈衝|顆粒|傑作|必聽|里程碑|獨樹一格|融合|層次|具有代表性|被視為|被譽為|樂評|評論|有人認為|全碟|本作|作品|盤名|不是[^。]*而是|不只是|不僅|受訪|視頻|質量|水平|盤號|目錄號|[你您我]|軌|復刻|堪稱|無疑|完美|極致|經典之作|教科書|細膩|操刀|氛圍感|廠牌說|店家|宣傳|彷彿|宛如|留下獨特/;
const ibad=/傳奇|傑作|必聽|里程碑|獨樹一格|融合多種|具有代表性|層次豐富|不可或缺|至今仍活躍|目前|[你您我]|音景|肌理|織體|語彙/;
const simp=/[这为来对说时开关乐录团声体国学与听发现东乌车经过还两问种钢]/;let n=0;const heads=new Map();
for(const g of process.argv.slice(2)){const D=J(H+`write/${g}.json`);let I=0;for(const x of D){const c=L.get(x.n),r=R.get(x.n),d=x.desc||'',Ln=Array.from(d).length,e=[],p=d.replace(/《[^》]*》|〈[^〉]*〉/g,'');
 if(!r||r.artist!==x.artist||r.album!==x.album)e.push('藝人／專輯名對不上研究稿');if(Ln<150||Ln>240)e.push('字數 '+Ln);else if(Ln<180&&!/thin|none/.test(JSON.stringify(r?.coverage)))e.push('字數偏少 '+Ln);
 const m=p.match(bad);if(m)e.push('用詞：'+m[0]);const s=(d+(x.intro||'')).replace(/[皇王太夜影歌]后/g,'').match(simp);if(s)e.push('疑似簡體：'+s[0]);
 for(const [k,t] of [['簡介',p],['介紹',(x.intro||'').replace(/《[^》]*》|〈[^〉]*〉/g,'')]]){if(/[,;:?!](?=[\u4e00-\u9fff])|[\u4e00-\u9fff][,;:?!]/.test(t))e.push(k+'半形標點');const q=t.match(/.{0,4}(?:[\u4e00-\u9fff][A-Za-z0-9]|[A-Za-z0-9][\u4e00-\u9fff]).{0,4}/);if(q)e.push(k+'中英文缺空格：'+q[0])}
 const h=(d.match(/^.*?[。？！]/)||[''])[0],w=[...h].reduce((a,q)=>a+(q.charCodeAt(0)<128?.5:1),0);if(w>50)e.push('鉤子加權 '+w);if(/^這張|^在這/.test(d))e.push('開頭');
 const k=[...d].slice(0,4).join('');if(heads.has(k))e.push('開頭同 '+heads.get(k));heads.set(k,x.n);
 const ok=new Set((r?.facts||[]).flatMap(f=>[f.src,f.src2]).concat(r?.year?.src,(r?.stature||[]).map(s=>s.src)).filter(Boolean));if(!(x.sources||[]).length)e.push('沒有來源');for(const u of x.sources||[])if(!ok.has(u))e.push('來源不在研究稿：'+u.slice(0,60));
 const yrs=[...p.matchAll(/(?<!\d)(1[0-9]{3}|20\d\d)(?!\d)/g)].map(m=>m[0]),src=JSON.stringify(r||'');for(const y of yrs)if(!src.includes(y))e.push('年份研究稿沒有：'+y);if(yrs.length>4)e.push('年份 '+yrs.length+' 個');
 if(x.intro){I++;const il=Array.from(x.intro).length;if(!r?.artistInfo?.needed)e.push('不需要介紹');if(il<100||il>280)e.push('介紹字數 '+il);const im=x.intro.replace(/《[^》]*》|〈[^〉]*〉/g,'').match(ibad);if(im)e.push('介紹用詞：'+im[0]);if(/^(這位|他是|她是|身為|本團)/.test(x.intro))e.push('介紹開頭');const iy=[...x.intro.matchAll(/(?<!\d)(1[0-9]{3}|20\d\d)(?!\d)/g)];if(iy.length>4)e.push('介紹年份 '+iy.length);if(!(x.introSources||[]).length)e.push('介紹沒來源')}
 if(e.length){n+=e.length;console.log(x.n,x.artist,'→',e.join('；'))}}console.log(g,D.length,'張，介紹',I)}
console.log('共',n,'處');
