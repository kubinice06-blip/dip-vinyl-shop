// 找可疑的新選曲：選到變體版、盤名對不上的套裝、同名異曲、多藝人編號互搶
import {D,map,apple,dz,amp,extra,ready,settled} from './load.mjs';import {choose,songGroups} from '/home/user/dip-vinyl-shop/scripts/popular-preview.mjs';
const V=/\b(live|remix|mix|demo|instrumental|bonus|edit|version|session|take|reprise|intro|interlude|mono)\b/i;const A=[],B=[],C=[],E=[];let n=0;
const keys=ready();for(let i=0;i<keys.length;i++){const k=keys[i];if(!settled(k)||i%2)continue;n++;const e=map[k],x=extra(k);const r=choose(apple.get(k),dz.get(k).rows,amp.get(k)?.stars,e.previewUrl,x);if(!r.track)continue;const tr=apple.get(k).tracks;const line=`${e.artist} — ${e.album} [${e.collectionName||''}] (${tr.length}) | ${e.previewTrackName} → ${r.track.disc}-${r.track.n} ${r.track.name} [${r.source} ${r.rank??''}]`;
if(r.track.name===e.previewTrackName)continue;if(V.test(r.track.name)&&!V.test(e.album))A.push(line);if(tr.length>30)B.push(line);if(r.source==='spotify-plays'){const t=x.sp.find(o=>o.c===r.rank);if(t&&t.t.toLowerCase()!==r.track.name.toLowerCase())C.push(line+' ⇐ '+t.t+' / '+(t.al||''))}
if(r.track.disc>1)E.push(line)}
const S=(t,l,m)=>{console.log(`\n## ${t} ${l.length}`);console.log(l.filter((_,i)=>i%Math.max(1,Math.floor(l.length/m))===0).slice(0,m).join('\n'))};console.log('checked',n);S('variant',A,30);S('many tracks',B,16);S('sp title differs',C,28);S('disc>1',E,12);
