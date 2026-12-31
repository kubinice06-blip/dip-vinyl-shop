// 試聽缺口（status-unavail／map-unavailable／pinned-yt…）補 Apple 試聽：Deezer 找候選 → UPC → iTunes lookup（多商店）→ 以 Apple 端名稱驗證。
// 比對規則沿用 spotify-fill-20261106/match.mjs（藝人完全相同、另一種作品不收、簡繁異體收斂、版本後綴容許）。
// 可續跑：結果逐筆 append 到 pv-deezer.jsonl；已處理的鍵跳過。
// 用法：node pv-deezer.mjs [limit]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, langOf } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const LIMIT = +process.argv[2] || Infinity;
const OUT = D + 'pv-deezer.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const done = new Set();
if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) if (l.trim()) { try { done.add(JSON.parse(l).key); } catch {} }
const todo = inv.filter(r => !['ready', 'pinned-m4a'].includes(r.preview) && !done.has(r.mapKey)).slice(0, LIMIT);
console.log(`todo ${todo.length}, done ${done.size}`);

// ── 節流 ──
let dzNext = 0, itNext = 0;
async function getJson(url, gate, gapMs, tries = 5) {
  let wait = 2000;
  for (let i = 0; i < tries; i++) {
    const now = Date.now(); const at = Math.max(now, gate === 'dz' ? dzNext : itNext);
    if (gate === 'dz') dzNext = at + gapMs; else itNext = at + gapMs;
    if (at > now) await sleep(at - now);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'dip-vinyl-media-gaps/1.0' } });
      if (r.status === 403 || r.status === 429 || r.status >= 500) throw new Error('http ' + r.status);
      if (!r.ok) return null;
      const j = await r.json();
      if (j?.error?.code === 4) throw new Error('deezer quota');
      return j;
    } catch (e) { await sleep(wait); wait = Math.min(wait * 2, 60000); }
  }
  return null;
}
const dz = url => getJson(url, 'dz', 130);
const it = url => getJson(url, 'it', 450);

function storefronts(text) {
  const l = langOf(text);
  if (l === 'ja') return ['JP', 'TW', 'US'];
  if (l === 'ko') return ['KR', 'TW', 'US'];
  if (l === 'zh-TW') return ['TW', 'HK', 'US', 'JP'];
  return ['TW', 'US', 'GB', 'JP', 'DE', 'FR'];
}
function appleOk(card, artistSet, col) {
  const names = [col.artistName || ''];
  // 藝人：正規化後完全相同（含中英並列拆段、羅馬字別名）；不收子字串包含（草東案）
  const artistOk = names.some(n => artistSet.has(normalize(n)));
  const how = titleMatch(card.album, col.collectionName || '');
  return { artistOk, how };
}

for (const card of todo) {
  const artistSet = nameVariants(card.artist, aliases);
  const raw = String(card.artist);
  const latin = raw.replace(/[^\x00-\u024f]+/g, ' ').trim();
  const alt = aliases[raw] || (latin && latin !== raw ? latin : '');
  const qs = [`artist:"${card.artist}" album:"${card.album}"`, `${card.artist} ${card.album}`];
  if (alt) qs.push(`${alt} ${card.album}`);
  const cands = new Map();
  for (const q of qs) {
    const j = await dz('https://api.deezer.com/search/album?limit=6&q=' + encodeURIComponent(q));
    for (const a of j?.data || []) if (!cands.has(a.id)) cands.set(a.id, a);
    if (cands.size >= 6) break;
  }
  let best = null; const tried = [];
  for (const a of [...cands.values()].slice(0, 6)) {
    // Deezer 端先粗篩：藝人或專輯任一沾邊才花 Apple 查詢（Deezer 常用英文名，所以不要求兩邊都對上）
    const dzArtistOk = artistSet.has(normalize(a.artist?.name)) || (alt && normalize(a.artist?.name) === normalize(alt));
    const dzTitle = titleMatch(card.album, a.title);
    if (!dzArtistOk && !dzTitle) { tried.push(`${a.artist?.name} — ${a.title} [Deezer 不沾邊]`); continue; }
    const det = await dz('https://api.deezer.com/album/' + a.id);
    if (!det?.upc) { tried.push(`${a.title} [無 UPC]`); continue; }
    for (const sf of storefronts(card.artist + card.album)) {
      const lk = await it(`https://itunes.apple.com/lookup?upc=${det.upc}&country=${sf}&entity=song&limit=200`);
      const col = (lk?.results || []).find(x => x.wrapperType === 'collection');
      if (!col) continue;
      const tracks = (lk.results || []).filter(x => x.wrapperType === 'track' && x.previewUrl && String(x.collectionId) === String(col.collectionId))
        .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
        .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));
      if (!tracks.length) { tried.push(`${col.collectionName} @${sf} [無試聽]`); continue; }
      const ok = appleOk(card, artistSet, col);
      // 身分判定：Apple 端（藝人＋專輯名）或 Deezer 端（藝人＋專輯名）任一嚴格吻合；UPC 把兩邊綁成同一發行
      const appleStrict = ok.artistOk && ok.how;
      const dzStrict = dzArtistOk && dzTitle;
      const yr = +(col.releaseDate || '').slice(0, 4) || 0;
      const yearOk = !card.year || !yr || yr >= card.year - 1;
      if ((appleStrict || dzStrict) && yearOk) {
        best = { sf, col, tracks, det, how: appleStrict ? 'apple-' + ok.how : 'deezer-' + dzTitle };
      } else tried.push(`${col.artistName} — ${col.collectionName} (${yr}) @${sf} [${!yearOk ? '年份早於卡片' : '名稱不符'}]`);
      break;
    }
    if (best) break;
  }
  let rows = [];
  if (best) {
    const tr = await dz(`https://api.deezer.com/album/${best.det.id}/tracks?limit=200`);
    rows = (tr?.data || []).map(x => ({ title: x.title, rank: x.rank || 0, albumId: best.det.id }));
    const artistId = best.det.artist?.id;
    if (artistId) { const top = await dz(`https://api.deezer.com/artist/${artistId}/top?limit=100`); for (const x of top?.data || []) rows.push({ title: x.title, rank: x.rank || 0, albumId: 'top', top: true }); }
  }
  const row = { key: card.mapKey, artist: card.artist, album: card.album, year: card.year, preview: card.preview,
    found: !!best, how: best?.how || '', storefront: best?.sf || '', collectionId: best ? String(best.col.collectionId) : '',
    collectionName: best?.col.collectionName || '', artistName: best?.col.artistName || '', collectionViewUrl: best?.col.collectionViewUrl || '',
    appleYear: best ? +(best.col.releaseDate || '').slice(0, 4) || 0 : 0, upc: best?.det.upc || '', deezerTitle: best?.det.title || '',
    tracks: best?.tracks || [], dzRows: rows, tried: tried.slice(0, 6) };
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
}
console.log('pv-deezer finished');
