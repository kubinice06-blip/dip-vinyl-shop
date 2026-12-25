// 作曲家掛名的卡：把 KV（cover6＝Spotify 專輯、desc、rating4…）、card_catalog、試聽地圖並排，查出是哪個錄音
import fs from 'node:fs';
const R='/home/user/dip-vinyl-shop/';const s=JSON.parse(fs.readFileSync(R+'seed_cards.json'));
const names=fs.readFileSync(R+'batch-progress/classical-20261225/dead-composers.txt','utf8').split('|');
const SELF=/自彈|自指|at the Piano|plays|Plays|Delusion/;
const cards=s.filter(c=>c[5][0]==='classical'&&names.includes(c[0])&&!SELF.test(c[1]));
const A='3a23f905e8f31d91c85050f2ed304321',N='5f65e74b17d644b68a3f542b08a5c105';
const PRE=['cover6','cover5','desc2','rating4','mapgenre3','bc2'];const keys=cards.flatMap(c=>PRE.map(p=>`${p}:${(c[0]+'|'+c[1]).toLowerCase()}`));const kv={};
for(let i=0;i<keys.length;i+=90){const j=await(await fetch(`https://api.cloudflare.com/client/v4/accounts/${A}/storage/kv/namespaces/${N}/bulk/get`,{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({keys:keys.slice(i,i+90)})})).json();Object.assign(kv,j.result.values)}
const map=Object.values(JSON.parse(fs.readFileSync(R+'data/apple-audio-map-v1.json')).entries);const am=new Map(map.map(e=>[(e.artist+'|'+e.album).toLowerCase(),e]));
const out=[];
for(const c of cards){const k=(c[0]+'|'+c[1]).toLowerCase();const id=k.replace(/\//g,'-').trim();
 const d=await(await fetch('https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/card_catalog/'+encodeURIComponent(id)+'?key=AIzaSyBpR5XKKHwT_eQoShtBPtFNRXz4ymzPWQg')).json();
 const f=Object.fromEntries(Object.entries(d.fields||{}).map(([a,b])=>[a,Object.values(b)[0]]));const e=am.get(k)||{};
 out.push({row:c,cover6:kv['cover6:'+k],cover5:kv['cover5:'+k],desc:kv['desc2:'+k],cat:f,apple:{status:e.status,artist:e.artistName,name:e.collectionName,id:e.collectionId}});}
fs.writeFileSync(R+'batch-progress/classical-20261225/composer-cards-probe.json',JSON.stringify(out,null,1));
const g=v=>{try{return typeof v==='string'?JSON.parse(v):v||{}}catch{return{raw:v}}};
for(const o of out){const v=g(o.cover6);console.log([o.row[0],o.row[1],o.row[6],'classic',o.row.slice(2,5).join(''),o.row[8]||''].join('｜')+'\n   KV:'+JSON.stringify(v).slice(0,260)+'\n   FS:'+(o.cat.coverUrl||'').slice(0,110)+' rg='+(o.cat.rgMbid||'')+' upc='+(o.cat.upc||'')+'\n   AP:'+(o.apple.status||'')+' '+(o.apple.artist||'')+' / '+(o.apple.name||''))}
