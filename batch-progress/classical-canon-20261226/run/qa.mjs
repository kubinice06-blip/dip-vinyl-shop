// 簡介機器檢查：node qa.mjs b1-w1 b1-w2 …（跨檔一起查開頭重複）
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url))+'/',J=f=>JSON.parse(fs.readFileSync(f)),cards=new Map(J(H+'cards.json').map(c=>[c.n,c])),R=new Map();
for(const f of fs.readdirSync(H+'research'))if(f.endsWith('.json'))for(const x of J(H+'research/'+f))R.set(x.i,x);
const NAME={};for(const f of ['../../../data/composers.txt','../composers-new.txt','../composers-new2.txt'])if(fs.existsSync(H+f))for(const l of fs.readFileSync(H+f,'utf8').split('\n')){if(!l||l[0]==='#')continue;const p=l.split(/[|｜]/);if(p[2])NAME[p[0]]=p[2]}
const bad=/主事者|織體|肌理|音景|音場|聲響|語彙|撐起|貫穿|收束|鋪陳|勾勒|交織|骨架|底色|張力|脈衝|顆粒|傑作|必聽|里程碑|獨樹一格|融合|層次|具有代表性|被視為|被譽為|樂評|評論|有人認為|全碟|本作|作品|盤名|不是[^。]*而是|不只是|不僅|受訪|視頻|質量|水平|版本史|目錄號|盤號|[你您我]|軌|平台|再版|復刻|堪稱|無疑|完美|極致|經典之作|教科書|細膩|音色溫暖而/;
const simp=/[这为来对说时开关乐录团声体国学与后听发现东乌车经过还两问种钢]/;let n=0;const heads=new Map();
for(const g of process.argv.slice(2)){const D=J(H+`write/${g}.json`);for(const x of D){const c=cards.get(x.i),r=R.get(x.i),d=x.desc||'',L=Array.from(d).length,e=[],p=d.replace(/《[^》]*》|〈[^〉]*〉|（[^）]*）/g,'');
 if(!c||c.artist!==x.artist||c.album!==x.album)e.push('藝人／盤名對不上 cards.json');if(L<150||L>240)e.push('字數 '+L);else if(L<180&&!/thin|none/.test(JSON.stringify(r?.coverage)))e.push('字數偏少 '+L);
 const m=p.replace(/唱片評論獎/g,'').match(bad);if(m)e.push('用詞：'+m[0]);const s=d.replace(/[皇王太夜影歌]后/g,'').match(simp);if(s)e.push('疑似簡體：'+s[0]);if(/[,;:?!](?=[\u4e00-\u9fff])|[\u4e00-\u9fff][,;:?!]/.test(p))e.push('半形標點');
 if(/[\u4e00-\u9fff][A-Za-z0-9]|[A-Za-z0-9][\u4e00-\u9fff]/.test(p))e.push('中英文之間缺空格：'+p.match(/.{0,4}(?:[\u4e00-\u9fff][A-Za-z0-9]|[A-Za-z0-9][\u4e00-\u9fff]).{0,4}/)[0]);
 const h=(d.match(/^.*?[。？！]/)||[''])[0],w=[...h].reduce((a,q)=>a+(q.charCodeAt(0)<128?.5:1),0);if(w>50)e.push('鉤子加權 '+w);if(/^這張|^在這/.test(d))e.push('開頭');
 const k=[...d].slice(0,4).join('');if(heads.has(k))e.push('開頭同 '+heads.get(k));heads.set(k,x.i);
 const S=new Set(x.sources||[]);if(S.size<2)e.push('來源不到兩個');const ok=new Set((r?.facts||[]).flatMap(f=>[f.src,f.src2]).concat(r?.year?.src,(r?.stature||[]).map(s=>s.src)).filter(Boolean));for(const u of S)if(!ok.has(u))e.push('來源不在研究稿：'+u.slice(0,60));
 for(const q of c?.comp||[]){const last=q.split(' ').pop();if(NAME[q]!==last&&new RegExp('(^|[^A-Za-zÀ-ž])'+last.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^A-Za-zÀ-ž]|$)').test(p)&&!c.artist.includes(last))e.push(`作曲家寫了原文：${last}→${NAME[q]||'？'}`)}
 const yrs=[...p.matchAll(/(?<!\d)(1[0-9]{3}|20\d\d)(?!\d)/g)].map(m=>m[0]);const src=JSON.stringify(r||'')+c?.c;for(const y of yrs)if(!src.includes(y))e.push('年份研究稿沒有：'+y);if(yrs.length>4)e.push('年份 '+yrs.length+' 個');
 if(e.length){n+=e.length;console.log(x.i,x.artist,'→',e.join('；'))}}console.log(g,D.length,'張')}
console.log('共',n,'處');
