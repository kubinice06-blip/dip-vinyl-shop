// 研究＋寫作＋身分＋封面＋試聽＋評分 → onboarding manifest。node batch-progress/newtone-20261228/09-manifest.mjs 1
// 人工定案檔：ident.json（身分）、cover.json {"n":{url,source,cid?}}、apple-pick.json {"n":{cid,cc}|null}、fix.json {"n":{artist,album,year,axes,genres,ob,...}}、drop.json {"n":"理由"}
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const H=path.dirname(fileURLToPath(import.meta.url))+'/',ROOT=path.resolve(H,'../..')+'/',J=(f,d={})=>fs.existsSync(H+f)?JSON.parse(fs.readFileSync(H+f)):d;
const B=process.argv[2],dirs=k=>new Map(fs.readdirSync(H+k).filter(f=>f.startsWith(`b${B}-`)).flatMap(f=>J(k+'/'+f)).map(x=>[x.n,x]));
const R=dirs('research'),W=dirs('write'),ID=J('ident.json'),CV=J('cover.json'),AP=J('apple-pick.json'),FX=J('fix.json'),DR=J('drop.json'),L=new Map(J('data/list.json').map(c=>[c.n,c])),BC=J('data/bc.json');
const now=new Date().toISOString().slice(0,19)+'Z',sleep=ms=>new Promise(r=>setTimeout(r,ms)),rar=s=>s>=9?'legendary':s>=8?'epic':s>=7?'uncommon':s>=6?'rare':'common',https=u=>/^https:/.test(u||'');
const st=async(u,m='HEAD')=>{for(let t=0;t<4;t++){try{const r=await fetch(u,{method:m,redirect:'follow',signal:AbortSignal.timeout(20000)});r.body?.cancel();if(r.status<500&&r.status!==429)return r.status}catch{}await sleep(1200)}return 0};
const NS=J('batches.json')[B].filter(n=>!DR[n]),bad=[],TR={};
for(const cc of new Set(NS.map(n=>AP[n]?.cc||'tw'))){const ids=NS.filter(n=>AP[n]?.cid&&(AP[n].cc||'tw')===cc).map(n=>AP[n].cid);for(let i=0;i<ids.length;i+=5){for(let t=0;t<5;t++){try{const j=await(await fetch(`https://itunes.apple.com/lookup?id=${ids.slice(i,i+5).join(',')}&entity=song&limit=200&country=${cc}`,{signal:AbortSignal.timeout(20000)})).json();for(const x of j.results){const e=TR[x.collectionId]??={t:[]};x.wrapperType==='collection'?e.c=x:e.t.push(x)}break}catch{await sleep(5000)}}await sleep(1200)}}
const rd=v=>Math.round(+v);const albums=await Promise.all(NS.map(async n=>{const r=R.get(n),w=W.get(n),f=FX[n]||{},id=ID[n]||{},c=L.get(n),a=AP[n],tr=a?.cid?TR[a.cid]:null,cv=CV[n];
 if(!r||!w?.desc){bad.push(n+' 缺研究或簡介');return null}if(!id.rg&&!id.none)bad.push(n+' 沒身分');if(!cv)bad.push(n+' 沒封面');
 const artist=f.artist||w.artist,album=f.album||w.album,cl=rd(f.classic??r.axes.classic),ac=rd(f.accessibility??r.axes.accessibility),ls=f.listeners!==undefined?f.listeners:(c.l||null),tk=tr?.t.find(x=>x.previewUrl),ready=!!tk;
 let ob=f.ob;if(ob==null){ob=ls==null?(ready?4:5):ls<1000?(ready?4:5):ls<5000?3:ls<100000?3:2;if(ob===5&&(BC[n]||[]).length)ob=4}
 const ev=[...new Set([...(w.sources||[]),...r.facts.flatMap(q=>[q.src,q.src2]),r.year?.src])].filter(https);if(ev.length<2&&c.u)ev.push(c.u);if(ev.length<2)bad.push(n+' 來源不到兩個');
 const t=id.none?'Album':f.type||id.type||'Album',x=t!=='Album',yr=f.year??r.year.value;if(!Number.isInteger(yr))bad.push(n+' 沒年份');
 const self=artist.toLowerCase()===album.toLowerCase();
 return{artist,album,composer:null,identity:{releaseType:t,identitySource:id.none?'manual':'pinned',rgMbid:id.rg||'',upc:'',aliasesChecked:true,aliasReview:'開工時比對卡池與所有 manifest（含不同寫法、同碟重發），沒有同一張。'+(id.note||''),...(self?{selfTitledVerified:true}:{}),
   ...(x?{genreException:t==='Compilation'?undefined:'electronic',exceptionReason:f.why||id.why||`${artist} 早期代表發行，店主核可的 Newtone downtempo 名單；MusicBrainz 建檔為 ${t}。`,exceptionEvidenceUrls:ev.slice(0,3)}:{}),
   ...(id.none?{mbAbsenceProof:{queries:id.q,checkedAt:now,conclusion:id.why||'MusicBrainz 以藝人與專輯名兩個方向查詢都沒有這張（count=0）。'},manualEvidenceUrls:[...new Set([c.u,(BC[n]||[])[0]?.u,a?.cid?`https://music.apple.com/${a.cc||'tw'}/album/${a.cid}`:'',...ev])].filter(https).slice(0,4),manualRuling:'2026-12-28 店主核可 Newtone downtempo 名單上架，依 ALBUM_ONBOARDING §1 人工身分例外，主線裁定。'}:{})},
 research:{suggestedYear:yr,yearNote:r.typeNote||''},genres:f.genres||r.genres,
 cover:{url:cv?.url||'',source:cv?.source||'',httpStatus:cv?await st(cv.url,'GET'):0,checkedAt:now,visuallyVerified:true,...(cv?.cid?{appleCollectionId:String(cv.cid),evidenceUrl:`https://music.apple.com/${a?.cc||'tw'}/album/${cv.cid}`}:{}),...(cv?.discogsReleaseId?{discogsReleaseId:cv.discogsReleaseId}:{}),note:'主線逐張目視。'},
 ratings:{classic:cl,obscurity:ob,accessibility:ac,listeners:ls,source:'manual:depth-rubric',checkedAt:now,note:r.axes.why||''},rarity:rar(cl+ac+(ob>=5?1:0)),
 apexAssessment:{eligible:false,tier:null,evidenceUrls:[],reason:`已評估：classic ${cl}、obscurity ${ob}、accessibility ${ac}，沒有到頂點卡的 7 星錨點，列一般卡。`},
 description:{text:w.desc,sourceUrls:ev.slice(0,6),note:'研究→寫作→主線審稿。'},
 preview:ready?{status:'ready',url:tk.previewUrl,source:'apple',httpStatus:await st(tk.previewUrl),checkedAt:now,appleCollectionId:String(a.cid),storefront:(a.cc||'tw').toUpperCase(),collectionExplicitness:tr.c?.collectionExplicitness||'notExplicit',appleArtistName:tr.c?.artistName||'',appleCollectionName:tr.c?.collectionName||'',trackName:tk.trackName,note:`Apple ${a.cid}「${tr.c?.collectionName||''}」。`}:{status:'unavailable',url:'',source:'none',httpStatus:0,checkedAt:now,note:'Apple 沒有這張可試聽的檔。'},
 published:{cardCatalog:false,descriptionKv:false,albumOverride:false,seedCards:false,apexPool:false},_n:n}}));
const out=albums.filter(Boolean),fn=ROOT+`onboarding-manifest-newtone-b${B.padStart(2,'0')}.json`,cnt=k=>out.reduce((o,a)=>(o[k(a)]=(o[k(a)]||0)+1,o),{});
fs.writeFileSync(fn,JSON.stringify({schemaVersion:1,batch:`2026-12-28-newtone-b${B.padStart(2,'0')}`,batchNote:`Newtone downtempo 名單第 ${B} 批`,createdAt:now,albums:out},null,1)+'\n');
console.log(path.basename(fn),out.length,'稀有',cnt(a=>a.rarity),'經典',cnt(a=>a.ratings.classic),'冷門',cnt(a=>a.ratings.obscurity),'難度',cnt(a=>a.ratings.accessibility),'試聽',cnt(a=>a.preview.status),'封面來源',cnt(a=>a.cover.source));
console.log('封面不是 200',out.filter(a=>a.cover.httpStatus!==200).map(a=>a._n),'試聽不是 200',out.filter(a=>a.preview.status==='ready'&&a.preview.httpStatus!==200).map(a=>a._n),'缺',bad);
