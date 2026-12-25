import fs from 'node:fs';
const D='/home/user/dip-vinyl-shop/batch-progress/classical-20261225/',cards=new Map(JSON.parse(fs.readFileSync(D+'cards.json')).map(c=>[c.i,c]));let n=0;const heads=new Map();
const bad=/主事者|織體|肌理|音景|音場|聲響建構|語彙|撐起|貫穿|收束|鋪陳|勾勒|交織|骨架|底色|張力|脈衝|顆粒|傑作|必聽|里程碑|獨樹一格|融合|層次豐富|被視為|樂評|全碟|本作|作品|盤名|不是[^。]*而是|受訪|視頻|質量|水平|軌|版本史|目錄號|盤號|[你您我]|你好|這張專輯被/;
const simp=/[这为来对说时开关乐录团声体国学与后听发现]/;
for(const g of process.argv.slice(2))for(const x of JSON.parse(fs.readFileSync(D+`write/g${g}.json`))){const c=cards.get(x.i),d=x.desc||'',L=Array.from(d).length,e=[];
 if(!c||c.artist!==x.artist||c.album!==x.album)e.push('藝人／盤名對不上 cards.json');if(L<150||L>240)e.push('字數 '+L);
 const m=d.match(bad);if(m)e.push('用詞：'+m[0]);const s=d.match(simp);if(s)e.push('疑似簡體：'+s[0]);if(/[,;:?!](?=[\u4e00-\u9fff])/.test(d))e.push('半形標點');
 const h=(d.match(/^.*?[。？！]/)||[''])[0],w=[...h].reduce((a,q)=>a+(q.charCodeAt(0)<128?.5:1),0);if(w>50)e.push('鉤子加權 '+w);
 const k=[...d].slice(0,4).join('');if(heads.has(k))e.push('開頭同 '+heads.get(k));heads.set(k,x.i);if(new Set(x.sources||[]).size<2)e.push('來源不到兩個');
 if(e.length){n+=e.length;console.log(x.i,x.artist,'→',e.join('；'))}}
console.log('共',n,'處');
