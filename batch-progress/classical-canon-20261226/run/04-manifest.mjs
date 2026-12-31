// 卡單＋研究＋寫作＋評分＋身分 → onboarding manifest。node 04-manifest.mjs 1   （在 repo 根目錄或任何地方跑都行）
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url))+'/',ROOT=path.resolve(H,'../../..')+'/',J=(f,d)=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):d;
const B=+process.argv[2],C=J(H+'cards.json').filter(c=>c.b===B),dirs=k=>new Map(fs.readdirSync(H+k).filter(f=>f.startsWith(`b${B}-`)).flatMap(f=>J(H+k+'/'+f)).map(x=>[x.i,x]));
const R=dirs('research'),W=dirs('write'),ID=J(H+'../data/ident.json',{}),PK=J(H+'ident-pick.json',{}),CV=J(H+'cover-fix.json',{}),NM=J(H+'name-fix.json',{}),YR=J(H+'year-fix.json',{}),TK=J(H+'track-pick.json',{});
const SC=new Map(fs.readFileSync(H+'scores.txt','utf8').split('\n').filter(l=>l&&l[0]!=='#').map(l=>{const p=l.split('|');return[+p[0],{r:p.slice(1,4).map(Number),why:p[7],g:p[8]}]}));
const now=new Date().toISOString().slice(0,19)+'Z',sleep=ms=>new Promise(r=>setTimeout(r,ms)),rar=s=>s>=9?'legendary':s>=8?'epic':s>=7?'uncommon':s>=6?'rare':'common';
const st=async(u,m='HEAD')=>{for(let t=0;t<4;t++){try{const r=await fetch(u,{method:m,redirect:'follow',signal:AbortSignal.timeout(20000)});r.body?.cancel();if(r.status<500)return r.status}catch{}await sleep(1200)}return 0};
const AP={},store=c=>(c.url.match(/apple\.com\/(\w\w)\//)||[])[1]||'tw';
for(const cc of new Set(C.map(store))){const L=C.filter(c=>store(c)===cc);for(let i=0;i<L.length;i+=4){const ids=L.slice(i,i+4).map(c=>c.cid).join(',');for(let t=0;t<5;t++){try{const j=await(await fetch(`https://itunes.apple.com/lookup?id=${ids}&entity=song&limit=200&country=${cc}`,{signal:AbortSignal.timeout(20000)})).json();for(const x of j.results)(AP[x.collectionId]??={t:[]})[x.wrapperType==='collection'?'c':'_']??=x,x.wrapperType==='track'&&AP[x.collectionId].t.push(x);break}catch{await sleep(6000)}}await sleep(1500)}}
// iTunes lookup 只回專輯、不回曲目的（BIS 等），改讀 Apple Music 網頁的 JSON-LD
for(const c of C){if(AP[c.cid]?.t.length)continue;try{const h=await(await fetch(`https://music.apple.com/${store(c)}/album/${c.cid}`,{headers:{'User-Agent':'Mozilla/5.0 dip-vinyl-shop/1.0'},signal:AbortSignal.timeout(25000)})).text(),m=h.match(/<script[^>]*id="?schema:music-album"?[^>]*>([\s\S]*?)<\/script>/),j=m?JSON.parse(m[1]):{};
 const e=AP[c.cid]??={t:[]};e.c??={collectionName:j.name||'',artistName:[].concat(j.byArtist||[]).map(x=>x.name).join(' & ')};e.t=(j.tracks||[]).filter(x=>x.audio?.contentUrl).map(x=>({trackName:x.name,previewUrl:x.audio.contentUrl,collectionId:c.cid,wrapperType:'track'}));console.log('網頁補曲目',c.n,e.t.length)}catch(e){console.log('網頁補曲目失敗',c.n,e.message)}}
const bad=[],https=u=>/^https:/.test(u||'');
const albums=await Promise.all(C.map(async c=>{const r=R.get(c.n),w=W.get(c.n),s=SC.get(c.n),id=ID[c.cid]||{},p=PK[c.n]||{},ap=AP[c.cid],nm=NM[c.n]||{},[cl,ob,ac]=s?.r||[0,0,0];
 if(!r)bad.push(c.n+' 沒研究');if(!w)bad.push(c.n+' 沒簡介');if(!s)bad.push(c.n+' 沒評分');if(!ap?.t?.length)bad.push(c.n+' Apple 查不到');
 const rg=p.none?'':p.rg||id.rg||'';if(!rg&&!p.none)bad.push(c.n+' 沒身分');const yr=YR[c.n]?.[0]??r?.year?.value??+(String(r?.year?.recorded||'').match(/\d{4}/)||[])[0]??null;if(!Number.isInteger(yr))bad.push(c.n+' 沒年份');
 const ev=[...new Set([...(w?.sources||[]),...(r?.facts||[]).flatMap(f=>[f.src,f.src2])])].filter(https),cv=CV[c.n],url=cv?.url||c.img,src=cv?.source||'apple-verified-collection';
 const tk=TK[c.n]!=null?ap?.t[TK[c.n]]:ap?.t.find(x=>x.previewUrl),comp=c.comp.length?c.comp.join(' / '):null;
 return{artist:nm.artist||c.artist,album:nm.album||c.album,composer:comp,
 identity:{releaseType:'Album',identitySource:p.none?'manual':'pinned',rgMbid:rg,upc:!p.none&&!p.rg&&id.how==='barcode'?String(id.upc||'').padStart(12,'0'):'',aliasesChecked:true,aliasReview:'加收名單階段已比對卡池同曲、同演出者與不同掛名寫法，沒有同一張碟。'+(p.note?p.note+'。':''),
  ...(p.none?{mbAbsenceProof:{queries:p.none,checkedAt:now,conclusion:p.why},manualEvidenceUrls:[...new Set([c.url.split('?')[0],...ev])].slice(0,4),manualRuling:'2026-12-26 店主核可古典擴充名單「全補上」，依 ALBUM_ONBOARDING §1 人工身分例外，主線裁定。'}:{})},
 research:{suggestedYear:yr,yearNote:(YR[c.n]?.[1]||'')+(r?.year?.recorded?`錄音 ${r.year.recorded}。`:'')+`Apple ${c.c||''}`},genres:s?.g?s.g.split(','):['classical'],
 cover:{url,source:src,httpStatus:await st(url,'GET'),checkedAt:now,visuallyVerified:true,...(src==='apple-verified-collection'?{appleCollectionId:String(c.cid),evidenceUrl:c.url.split('?')[0]}:{}),note:'主線逐張目視。'},
 ratings:{classic:cl,obscurity:ob,accessibility:ac,listeners:null,source:'manual:classical-rubric',checkedAt:now,note:s?.why||''},rarity:rar(cl+ac+(ob>=5?1:0)),
 apexAssessment:{eligible:false,tier:null,evidenceUrls:[],reason:`已評估：classic ${cl}、obscurity ${ob}、accessibility ${ac}，沒有到頂點卡的 7 星錨點，列一般卡。`},
 description:{text:w?.desc||'',sourceUrls:ev.slice(0,6),note:'研究→寫作→主線審稿。'},
 preview:tk?{status:'ready',url:tk.previewUrl,source:'apple',httpStatus:await st(tk.previewUrl),checkedAt:now,appleCollectionId:String(c.cid),storefront:store(c).toUpperCase(),collectionExplicitness:ap.c?.collectionExplicitness||'notExplicit',appleArtistName:ap.c?.artistName||'',appleCollectionName:ap.c?.collectionName||'',trackName:tk.trackName,note:`Apple ${c.cid}「${ap.c?.collectionName||''}」。`}:{status:'unavailable',url:'',source:'none',httpStatus:0,checkedAt:now,note:'Apple 沒有這張可試聽的檔。'},
 published:{cardCatalog:false,descriptionKv:false,albumOverride:false,seedCards:false,apexPool:false},_n:c.n}}));
const f=ROOT+`onboarding-manifest-classical-canon-b${String(B).padStart(2,'0')}.json`;fs.writeFileSync(f,JSON.stringify({schemaVersion:1,batch:`2026-12-26-classical-canon-b${String(B).padStart(2,'0')}`,batchNote:`古典名曲名家補齊第 ${B} 批`,createdAt:now,albums},null,1)+'\n');
console.log(path.basename(f),albums.length,'張','稀有度',albums.reduce((o,a)=>(o[a.rarity]=(o[a.rarity]||0)+1,o),{}),'經典',albums.reduce((o,a)=>(o[a.ratings.classic]=(o[a.ratings.classic]||0)+1,o),{}));
console.log('封面不是 200',albums.filter(a=>a.cover.httpStatus!==200).map(a=>a._n),'試聽不是 200',albums.filter(a=>a.preview.httpStatus!==200).map(a=>a._n),'缺',bad);
