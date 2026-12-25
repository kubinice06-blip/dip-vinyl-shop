// 59 張改掛名的卡 → onboarding manifest（身分、封面、三軸、簡介、試聽）
import fs from 'node:fs';const D='batch-progress/classical-20261225/',J=f=>JSON.parse(fs.readFileSync(D+f));
const cards=J('cards.json'),rg=J('rg.json'),tr=J('apple-tracks.json'),seed=new Map(JSON.parse(fs.readFileSync('seed_cards.json')).map(r=>[r[0]+'|'+r[1],r]));
const W=new Map([1,2,3,4].flatMap(g=>J(`write/g${g}.json`)).map(x=>[x.i,x])),R=new Map([1,2,3,4].flatMap(g=>J(`research/g${g}.json`)).map(x=>[x.i,x]));
// 舊卡的 release-group 不是這一版的，改釘這一版
const RG={2:'c4d60673-61e6-38f0-8766-b68b46fdffee',3:'f217c720-bbd4-48fc-963f-c3e66deab04b',4:'86777378-f287-4ad1-8efd-9baa18cd1115',5:'1d4652ad-e024-3fa1-b81b-f4058ffd7d03',6:'0a97df62-33d7-4b61-bc32-d36adf12c8a3',7:'0b504f72-8114-362e-9f7c-e9717ce07bab',8:'a0742e5a-f6f7-3d7f-a879-e4f05ec584d2',9:'0ecf5f44-31ff-3e76-a202-af357b13aae4',11:'82443e38-f743-30a4-a05f-f1bfb8f39745',12:'e6fff5f5-3274-38f5-b768-d80dbd6fa956',13:'e31d7f1f-6b32-45c7-9a5c-9af649496821',14:'70bf422f-135c-4200-972e-d4a3646f3d00',15:'731c800d-9bfd-4212-be0b-aedc0f5b6ae7',35:'3abd777b-a1a1-4b2c-a24f-76d7df89e9d8',36:'e198178c-dd48-466e-8168-e54e50fcd8cd',40:'1b30972d-4387-4696-b6a2-c9679022dea3',41:'dc2e7cca-3922-3e47-b810-44abad057446',42:'11600657-97b4-408f-a48d-3e92c7714b4e',46:'f6e59622-5ce2-4f63-a458-9e83576325a5',59:'0d5e1bbb-ae94-3c8c-b9c1-2dcd885f8c85'};
const NONE={1:['artist:Ginsburgh AND releasegroup:vexations','artist:Ginsburgh AND artist:Satie'],44:['artist:Marangoni AND artist:Clementi','artist:Clementi AND releasegroup:gradus'],53:['artist:"Paul Freeman" AND artist:Garcia','artist:Garcia AND releasegroup:requiem AND artist:(freeman OR helsinki OR morgan)']};
// 熱門度抓不準的合輯，指定要播的那首（Apple 專輯內第幾首，從 0 起）
const PICK={5:4,41:3,42:0,56:0,59:18},now=new Date().toISOString().slice(0,19)+'Z';
const rar=s=>s>=9?'legendary':s>=8?'epic':s>=7?'uncommon':s>=6?'rare':'common';
const st=async u=>{for(let t=0;t<4;t++){try{const r=await fetch(u,{redirect:'follow',signal:AbortSignal.timeout(20000)});r.body?.cancel();if(r.status<500)return r.status}catch{}await new Promise(r=>setTimeout(r,1500))}return 0};
const albums=await Promise.all(cards.map(async c=>{const row=seed.get(c.artist+'|'+c.album);if(!row)throw new Error('不在卡池 '+c.artist+'|'+c.album);const[, ,cl,ob,ac]=row,w=W.get(c.i),t=tr[c.i],tk=t?.tracks?.[PICK[c.i]??0],url=c.cover==='spotify'?c.spotifyImg:c.catalogCover,mb=NONE[c.i]?'':RG[c.i]||rg[c.i].old;
 const src=c.cover==='spotify'||/scdn/.test(url)?'spotify':/coverart/.test(url)?'caa':/mzstatic/.test(url)?'apple-verified-collection':/bcbits/.test(url)?'bandcamp':'manual';
 const ev=[...new Set([...(w?.sources||[]),...(R.get(c.i)?.facts||[]).map(f=>f.src)])].filter(u=>/^https:/.test(u));
 return{artist:c.artist,album:c.album,composer:c.composer||null,previousName:`${c.oldArtist}｜${c.oldAlbum}`,
 identity:{releaseType:'Album',identitySource:mb?'pinned':'manual',rgMbid:mb,upc:RG[c.i]||NONE[c.i]?'':rg[c.i].upc||'',aliasesChecked:true,aliasReview:`原掛作曲家「${c.oldArtist}」，改掛實際演奏者；卡池已查無同一張的別名卡。Spotify ${c.spotify||'無'}、Apple ${c.apple||'無'}。`,
  ...(mb?{}:{mbAbsenceProof:{queries:NONE[c.i],checkedAt:now,conclusion:'兩組查詢都找不到這一版的 release-group，只有同曲其他演奏者的版本。'},manualEvidenceUrls:ev.slice(0,4),manualRuling:'2026-12-25 古典掛名整理，依 ALBUM_ONBOARDING §1 人工身分例外，主線裁定。'})},
 research:{suggestedYear:row[6],yearNote:R.get(c.i)?.notes?.slice(0,160)||''},genres:row[5],
 cover:{url,source:src,httpStatus:await st(url),checkedAt:now,visuallyVerified:true,...(src==='apple-verified-collection'?{appleCollectionId:String(c.apple)}:{}),note:'主線 2026-12-25 逐張目視，與改掛名後的版本相符。'},
 ratings:{classic:cl,obscurity:ob,accessibility:ac,listeners:rg[c.i].listeners?+rg[c.i].listeners:null,source:'manual:classical-rubric',checkedAt:now,note:'改掛演奏者後，三軸改評這張錄音而非曲子（2026-12-25）。'},rarity:rar(cl+ac+(ob>=5?1:0)),
 apexAssessment:{eligible:!!row[8],tier:row[8]||null,evidenceUrls:row[8]?ev.slice(0,3):[],reason:row[8]?`沿用既有 ${row[8]} 判定，主角改為這一版錄音。`:`已評估：classic ${cl}、obscurity ${ob}、accessibility ${ac}，這次不改列頂點。`},
 description:{text:w?.desc||'',sourceUrls:[...new Set((w?.sources||[]).map(u=>u.replace(/^http:/,'https:')))],note:'古典掛名整理：研究→寫作→主線審稿。'},
 preview:tk?{status:'ready',url:tk[4],source:'apple',httpStatus:await st(tk[4]),checkedAt:now,appleCollectionId:String(c.apple),storefront:t.cc.toUpperCase(),collectionExplicitness:t.explicit||'notExplicit',trackName:tk[1],note:`Apple ${c.apple}「${t.name}」。`}:{status:'unavailable',url:'',source:'none',httpStatus:0,checkedAt:now,note:'Apple 沒有這張可試聽的檔。'},
 published:{cardCatalog:false,descriptionKv:false,albumOverride:false,seedCards:true,apexPool:false}}}));
const f='onboarding-manifest-classical-20261225.json';fs.writeFileSync(f,JSON.stringify({schemaVersion:1,batch:'2026-12-25-classical',batchNote:'古典掛名整理：作曲家掛名卡改掛演奏者 59 張',createdAt:now,albums},null,1)+'\n');
const n={};for(const a of albums){const k=a.cover.source+'/'+a.preview.status+'/'+a.identity.identitySource;n[k]=(n[k]||0)+1}console.log(albums.length,n,albums.filter(a=>a.cover.httpStatus!==200||(a.preview.status==='ready'&&a.preview.httpStatus!==200)).map(a=>[a.artist,a.cover.httpStatus,a.preview.httpStatus]));
