// 12-28：缺 Spotify 連結、但已配好 Apple 專輯的卡，用 iTunes lookup（一次 100 個編號，免費）抓正式盤名／歌手／曲數／版權。
// 卡片所屬商店抓一次、美國商店再抓一次（拿拉丁字母的名字）。輸出 apple-official.json（kvKey → {cid, sf, names[], artists[], n, date, c}）。
// 只用 status=matched 的：沒確認過的會配到同名別人（The KLF《Chill Out》→ John Lee Hooker、山下達郎《For You》→ Selena Gomez）。
// 可續跑。用法：node apple-official.mjs
import fs from 'node:fs';
const D = new URL('.', import.meta.url).pathname, F = D + 'apple-official.json', sleep = ms => new Promise(r => setTimeout(r, ms));
const am = JSON.parse(fs.readFileSync(D + '../../data/apple-audio-map-v1.json')).entries;
const out = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {};
{ const mk = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json')).map(r => [r.kvKey, r.mapKey])); let cut = 0; // 試聽後來撤下或換過專輯的，舊盤名不能再拿去搜
  for (const k of Object.keys(out)) { const e = am[mk.get(k)]; if (!e || e.status !== 'matched' || String(e.collectionId) !== out[k].cid) { delete out[k]; cut++; } } console.log('刪掉過期', cut); }
const cards = JSON.parse(fs.readFileSync(D + 'inventory.json')).filter(r => r.spotify !== 'url' && am[r.mapKey]?.collectionId && am[r.mapKey].status === 'matched' && !am[r.mapKey].previewOnly && out[r.kvKey]?.cid !== String(am[r.mapKey].collectionId));
const groups = {};
for (const c of cards) { const e = am[c.mapKey]; for (const sf of new Set([e.storefront || 'US', 'US'])) (groups[sf] ||= new Set()).add(String(e.collectionId)); }
const got = {}; let bad = 0;
for (const [sf, set] of Object.entries(groups)) { const ids = [...set]; for (let i = 0; i < ids.length; i += 100) {
  for (let t = 0; t < 4; t++) { try {
    const r = await fetch(`https://itunes.apple.com/lookup?country=${sf}&id=${ids.slice(i, i + 100).join(',')}`, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(r.status);
    for (const x of (await r.json()).results || []) if (x.collectionId) got[sf + x.collectionId] = x; break;
  } catch (e) { if (t === 3) { bad++; console.log(sf, i, e.message); } await sleep(8000); } }
  await sleep(1500); } }
for (const c of cards) { const e = am[c.mapKey], sf = e.storefront || 'US', a = got[sf + e.collectionId], b = got['US' + e.collectionId]; if (!a && !b) continue; const z = a || b;
  const cl = s => String(s || '').replace(/ - (EP|Single)$/, '');
  out[c.kvKey] = { cid: String(e.collectionId), sf, names: [...new Set([a, b].filter(Boolean).map(x => cl(x.collectionName)))], artists: [...new Set([a, b].filter(Boolean).map(x => x.artistName))], n: z.trackCount, date: String(z.releaseDate || '').slice(0, 10), c: z.copyright || '' }; }
fs.writeFileSync(F, JSON.stringify(out, null, 0).replace(/\},"/g, '},\n"') + '\n');
console.log('cards', cards.length, 'got', cards.filter(c => out[c.kvKey]).length, 'failed batches', bad);
