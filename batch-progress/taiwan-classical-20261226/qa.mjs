import {NEW,RENAME} from './cards.mjs';
const bad=/主事者|織體|肌理|音景|音場|聲響建構|語彙|撐起|貫穿|收束|鋪陳|勾勒|交織|骨架|底色|張力|脈衝|顆粒|傑作|必聽|里程碑|獨樹一格|融合|層次豐富|被視為|樂評|全碟|本作|作品|盤名|不是[^。]*而是|受訪|視頻|質量|水平|版本史|目錄號|盤號|[你您我]|軌/;
const simp=/[这为来对说时开关乐录团声体国学与后听发现]/;let n=0;const h=new Set();
for(const c of [...NEW,RENAME]){const L=Array.from(c.desc).length,e=[],d=c.desc.replace(/《[^》]*》/g,'');if(L<180||L>250)e.push('字數'+L);const m=d.match(bad);if(m)e.push(m[0]);const s=c.desc.match(simp);if(s)e.push('簡'+s[0]);if(/[,;:?!](?=[\u4e00-\u9fff])/.test(c.desc))e.push('半形');const k=c.desc.slice(0,4);if(h.has(k))e.push('開頭重複');h.add(k);const f=c.desc.match(/^.*?[。？！]/)[0],w=[...f].reduce((a,q)=>a+(q.charCodeAt(0)<128?.5:1),0);if(w>50)e.push('鉤子'+w);console.log(c.i,L,w,e.join('；'));n+=e.length}
console.log('共',n);
