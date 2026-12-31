// 試聽補洞計畫：identify.jsonl 的 auto＋審核通過（pv-verdicts.json accept）→ 挑歌（popular-preview.mjs 的 choose：
// Deezer 這張專輯的曲目熱度＋藝人熱門榜取最高；不足時用 Apple Music 頁的熱門星號）→ pv-plan.json。
// 可續跑：pv-pick-cache.json 存每張卡的挑歌結果。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { choose, deezerFor } from '../../scripts/popular-preview.mjs';
import { pvRisk, accepted } from './pv-risk.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(D + f) ? fs.readFileSync(D + f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const verdicts = fs.existsSync(D + 'pv-verdicts.json') ? JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8')) : {};
const CACHE = D + 'pv-pick-cache.json';
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
const rows = new Map();
for (const r of readJsonl('identify.jsonl')) if (r.needPreview && r.best?.tracks?.length) rows.set(r.kvKey, r); // 後寫的覆蓋前面（重跑列）
// auto 且無風險旗標 → 直接上（審核 reject 的除外）；review 或有風險旗標的 auto → 要審核 accept
const take = [...rows.values()].filter(r => (r.cls === 'auto' && !pvRisk(r).length) ? verdicts[r.kvKey]?.verdict !== 'reject' : accepted(verdicts, r.kvKey));
console.log(`identify rows ${rows.size}, to plan ${take.length}`);

let dzNext = 0;
async function dz(url) {
  for (let i = 0; i < 5; i++) {
    const now = Date.now(); const at = Math.max(now, dzNext); dzNext = at + 200; if (at > now) await sleep(at - now);
    try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); const j = await r.json(); if (j?.error?.code === 4) throw new Error('q'); return j; } catch { await sleep(3000 * (i + 1)); }
  }
  return null;
}
const topCache = new Map();
async function artistTop(id) {
  if (!id) return [];
  if (!topCache.has(id)) topCache.set(id, (await dz(`https://api.deezer.com/artist/${id}/top?limit=100`))?.data || []);
  return topCache.get(id);
}
let ampNext = 0;
async function ampStars(url) {
  if (!url) return null;
  for (let i = 0; i < 3; i++) {
    const now = Date.now(); const at = Math.max(now, ampNext); ampNext = at + 1500; if (at > now) await sleep(at - now);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en' } });
      if (!r.ok) { await sleep(3000); continue; }
      const html = await r.text();
      const m = html.match(/<script type="application\/json" id="serialized-server-data">([\s\S]*?)<\/script>/);
      if (!m) return null;
      const out = []; const walk = o => { if (Array.isArray(o)) { for (const v of o) walk(v); return; } if (!o || typeof o !== 'object') return; if ('showPopularityIndicator' in o && o.title) out.push({ title: o.title, disc: o.discNumber || 1, n: o.trackNumber || 0, star: !!o.showPopularityIndicator }); for (const v of Object.values(o)) walk(v); };
      walk(JSON.parse(m[1]));
      return out;
    } catch { await sleep(3000); }
  }
  return null;
}
let n = 0;
for (const r of take) {
  if (cache[r.kvKey]?.cid === r.best.collectionId) continue;
  const b = r.best;
  let rows2 = (b.rows || []).filter(x => !x.top);
  if (rows2.length && b.dz?.artistId) for (const x of await artistTop(b.dz.artistId)) rows2.push({ title: x.title, rank: x.rank || 0, album: x.album?.title || '', albumId: 'top', top: true });
  if (!rows2.length) {
    const d = await deezerFor({ artist: r.artist, album: r.album, artistName: b.artistName, collectionName: b.collectionName }).catch(() => ({ rows: [] }));
    rows2 = d.rows || [];
  }
  let res = choose({ tracks: b.tracks }, rows2, null, '');
  if (!['deezer-rank'].includes(res.source)) {
    const stars = await ampStars(b.viewUrl);
    if (stars?.some(s => s.star)) res = choose({ tracks: b.tracks }, rows2, stars, '');
  }
  cache[r.kvKey] = { cid: b.collectionId, source: res.source, rank: res.rank || null, track: res.track ? { id: res.track.id, name: res.track.name, url: res.track.url } : null };
  if (++n % 25 === 0) { fs.writeFileSync(CACHE, JSON.stringify(cache)); console.log(`picked ${n}`); }
}
fs.writeFileSync(CACHE, JSON.stringify(cache));
// 套裝盒（≥3 片、>40 軌）又沒有熱度訊號時 choose() 回 box-untouched（怕選到盒內別張專輯的歌）。審核 accept 的卡本身就是這個盒裝
// （歌劇全曲、全集），沒有「別張專輯」的問題 → 取第一首 ≥90 秒的正曲（歌劇多半是序曲）。
const VARIANT = /\b(demo|live|remix|instrumental|karaoke|alternate|outtake|rough|take \d|session|rehearsal|bbc|radio edit|backing track|mono)\b/i;
for (const r of take) {
  const c = cache[r.kvKey];
  if (c?.source !== 'box-untouched' || c.track || !accepted(verdicts, r.kvKey)) continue;
  const t = r.best.tracks.find(x => x.ms >= 90000 && x.url && !VARIANT.test(x.name)) || r.best.tracks.find(x => x.url);
  if (t) cache[r.kvKey] = { ...c, source: 'box-first-real', track: { id: t.id, name: t.name, url: t.url } };
}
const plan = take.map(r => ({ kvKey: r.kvKey, mapKey: r.mapKey, artist: r.artist, album: r.album, preview: r.preview, how: r.cls === 'auto' ? r.how : 'review-accepted', storefront: r.best.sf, collectionId: r.best.collectionId, collectionName: r.best.collectionName, artistName: r.best.artistName, viewUrl: r.best.viewUrl, previewTrackCount: (r.best.tracks || []).length, pick: cache[r.kvKey] }))
  .filter(p => p.pick?.track?.url);
fs.writeFileSync(D + 'pv-plan.json', JSON.stringify(plan, null, 1));
const src = {}; for (const p of plan) src[p.pick.source] = (src[p.pick.source] || 0) + 1;
console.log(`pv-plan: ${plan.length} cards`, src);
