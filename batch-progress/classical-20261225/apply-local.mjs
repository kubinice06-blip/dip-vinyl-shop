// 古典整理：改掛名 59 張（cards.json）、同人合併 6 張、下架 7 張。只動本機檔；KV／Firestore 工作檔寫到本資料夾 work/。
// 用法（repo 根）：node batch-progress/classical-20261225/apply-local.mjs [--write]
import fs from 'node:fs';
import { loadPool, savePool } from '../../scripts/pool.mjs';
import { key } from '../../scripts/pool-keys.mjs';
const W = process.argv.includes('--write'), D = 'batch-progress/classical-20261225/';
const cards = JSON.parse(fs.readFileSync(D + 'cards.json'));
// 三軸改看「這份錄音」（ALBUM_ONBOARDING §0.7），順序同 cards.json 的 i
const AX = '254 342 332 232 422 422 332 433 343 433 433 432 433 343 433 255 355 343 342 342 342 342 342 342 443 442 342 444 342 443 342 343 443 444 433 432 344 354 433 432 433 342 353 242 242 342 253 443 344 342 242 442 442 331 341 442 352 444 432'.split(' ').map(s => [...s].map(Number));
const MERGE = [['Ryuichi Sakamoto 坂本龍一', 'BTTB', '坂本龍一'], ['Ryuichi Sakamoto 坂本龍一', '12', '坂本龍一'], ['Joe Hisaishi 久石讓', 'Piano Stories', '久石譲'], ['Akira Ifukube 伊福部昭', 'Symphonic Fantasia', '伊福部昭'], ['Jiang Wenye 江文也', '台灣舞曲 Formosan Dance', 'Wen-Yeh Chiang 江文也'], ['Ma Shui-Long 馬水龍', '梆笛協奏曲', 'Shui-Long Ma 馬水龍'], ['Mikis Theodorakis', 'Axion Esti', 'Μίκης Θεοδωράκης']];
const DROP = [['Ludwig van Beethoven', 'Piano Concerto no. 3 in C minor', '封面是 Gould 1960 年那張，池裡已有'], ['Maurice Ravel', 'Bolero', '2025 年數位重發合輯，查不到是誰演奏'], ['Claude Debussy', 'Franck: Sonata in A major / Debussy: Sonata no. 3', '封面是 Francescatti 那張，池裡已有'], ['Ludwig van Beethoven', 'Fidelio', '封面是 Klemperer 1962 年那張，池裡已有'], ['Ludwig van Beethoven', 'Symphony no. 7', '廉價數位合輯，沒有可介紹的錄音'], ['Pérotin', 'Perotin', '就是 The Hilliard Ensemble《Pérotin》，池裡已有'], ['Anna Þorvaldsdóttir', 'AERIAL', '就是 Anna Thorvaldsdottir《Aerial》，同一張重複']];
const { rows } = loadPool('.');
const at = (a, b) => { const h = rows.filter(r => r[0] === a && r[1] === b); if (h.length !== 1) throw Error(`${a}｜${b} 命中 ${h.length}`); return h[0]; };
if (AX.length !== cards.length) throw Error('三軸數量不符');
const map = [], ren = [];
cards.forEach((c, i) => { const r = at(c.oldArtist, c.oldAlbum); if (rows.some(x => key(x[0], x[1]) === key(c.artist, c.album))) throw Error('撞卡 ' + c.artist + c.album); ren.push([c, r, AX[i]]); map.push({ oldArtist: c.oldArtist, newArtist: c.artist, album: c.oldAlbum, oldAlbum: c.oldAlbum, newAlbum: c.album }); });
const mer = MERGE.map(([a, b, n]) => { if (rows.some(x => key(x[0], x[1]) === key(n, b))) throw Error('撞卡 ' + n + b); map.push({ oldArtist: a, newArtist: n, album: b, oldAlbum: b, newAlbum: b }); return [at(a, b), n, a, b]; });
const drops = DROP.map(([a, b, why]) => ({ row: at(a, b), why }));
const id = (a, b) => `${a}|${b}`.toLowerCase().replace(/\//g, '-').trim();
const an = v => String(v || '').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u3400-\u9fff\u3040-\u30ff\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u0370-\u03ff\u1f00-\u1fff\u0400-\u052f]+/g, '');
const ak = (a, b) => an(a) + '\u0000' + an(b);
const old = [...cards.map(c => [c.oldArtist, c.oldAlbum]), ...DROP];
// 試聽與狀態：改掛名與下架的舊鍵整個拿掉（舊的多半配錯版本，新的由 manifest 重寫）；合併的原地換鍵
let pvs = fs.readFileSync('card-preview-status.js', 'utf8'); const n = { pvs: 0, aud: 0, yt: 0, sub: 0 }, seenYt = [];
for (const [a, b] of old) { const re = new RegExp('\\n {2}' + JSON.stringify(id(a, b)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': "([a-z]+)",?'); const m = pvs.match(re); if (m) { pvs = pvs.replace(re, ''); n.pvs++; if (m[1] === 'youtube') seenYt.push(a + '｜' + b); } }
for (const [, nn, a, b] of mer) pvs = pvs.replace(JSON.stringify(id(a, b)) + ':', () => { n.pvs++; return JSON.stringify(id(nn, b)) + ':'; });
const jf = (f, ind) => { const raw = fs.readFileSync(f, 'utf8'), o = JSON.parse(raw), r = x => JSON.stringify(x, null, ind) + (/\n$/.test(raw) ? '\n' : ''); if (r(o) !== raw) throw Error(f + ' 排版自檢失敗'); return { o, r }; };
const A = jf('data/apple-audio-map-v1.json', 1), Y = jf('data/youtube-preview-runtime-v1.json', 0);
for (const [a, b] of old) { const k = ak(a, b); if (A.o.entries[k]) { delete A.o.entries[k]; n.aud++; } if (Y.o.entries[k]) { delete Y.o.entries[k]; n.yt++; } }
for (const [, nn, a, b] of mer) for (const X of [A, Y]) { const k = ak(a, b), v = X.o.entries[k]; if (v) { X.o.entries = Object.fromEntries(Object.entries(X.o.entries).map(([q, z]) => q === k ? [ak(nn, b), X === A ? { ...z, artist: nn } : z] : [q, z])); n[X === A ? 'aud' : 'yt']++; } }
console.log('改掛名', ren.length, '合併', mer.length, '下架', drops.length, JSON.stringify(n), '原本播 YouTube：' + seenYt.join('、'));
for (const [c, r, x] of ren) console.log(`${r[0]}｜${r[1]} ${r.slice(2, 5).join('/')} ${r[6]} → ${c.artist}｜${c.album} ${x.join('/')} ${c.year}`);
if (W) {
  fs.mkdirSync(D + 'work', { recursive: true });
  for (const [c, r, x] of ren) { r[0] = c.artist; r[1] = c.album; [r[2], r[3], r[4]] = x; r[6] = c.year; r[7] = c.composer; }
  for (const [r, nn] of mer) r[0] = nn;
  fs.writeFileSync(D + 'removed-seed-rows.json', JSON.stringify(drops, null, 1));
  savePool('.', rows.filter(r => !drops.some(d => d.row === r)));
  const P = jf('data/pool-removed.json', 1), pr = P.o; const B = 'classical-20261225';
  pr.batches[B] = { at: '2026-12-26', count: drops.length, why: '古典整理：作曲家掛名、又跟池裡既有錄音重複或查不到演奏者的卡；理由見 batch-progress/classical-20261225/removed-seed-rows.json' };
  for (const d of drops) pr.entries.push({ key: key(d.row[0], d.row[1]), artist: d.row[0], album: d.row[1], batch: B });
  fs.writeFileSync('data/pool-removed.json', P.r(pr));
  fs.writeFileSync('card-preview-status.js', pvs); fs.writeFileSync('data/apple-audio-map-v1.json', A.r(A.o)); fs.writeFileSync('data/youtube-preview-runtime-v1.json', Y.r(Y.o));
  fs.writeFileSync(D + 'work/catalog-map.json', JSON.stringify(map, null, 1));
}
