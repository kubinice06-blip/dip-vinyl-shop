// 試聽曲是不是原盤的歌？（12-23 05:00 UTC 起）
// 起因：擴充版／豪華版的 Apple collection 尾端常有加收曲（單曲、demo、現場），Deezer 同一個擴充版的熱度排名又常讓加收的暢銷單曲勝出
// （Desmond Dekker〈Fu Man Chu〉、Coloured Balls〈Devil's Disciple (Bonus Tracks…)〉、The Damned〈Eloise (Extravagant Mix)〉）。
// 範圍：本分支讓它上線的試聽（本輪寫的條目＋狀態檔過期／YT 固定卡放行的舊條目）。
// 作法：Deezer 找同一張專輯「最短的版本」（同藝人、去掉括號後同名、record_type album），曲目數 S 比 Apple 少、且 Apple 前 S 首
// 與它逐首同名（≥75%）→ 原盤＝Apple 前 S 首；試聽曲在前 S 首 → in-original，否則 → replace（前 S 首裡 Deezer 熱度最高的）。
// 判不出來的（Deezer 沒有更短的版本、找不到、曲序對不上）且有風險旗標 → 列給審核。
// 可續跑：pv-trackcheck.jsonl 一張一行，已有的跳過。用法：node pv-trackcheck.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..') + '/';
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(';').filter(Boolean);
const OUT = D + (ONLY.length ? 'pv-trackcheck-test.jsonl' : 'pv-trackcheck.jsonl');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const done = new Set(fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).kvKey) : []);
const map = JSON.parse(fs.readFileSync(ROOT + 'data/apple-audio-map-v1.json', 'utf8')).entries;
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const idf = new Map();
for (const l of fs.readFileSync(D + 'identify.jsonl', 'utf8').split('\n')) { if (!l.trim()) continue; try { const r = JSON.parse(l); if (r.best?.tracks?.length) idf.set(r.mapKey, r); } catch {} }

const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, '');
const bare = s => norm(String(s || '').replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '').replace(/\s+-\s+(\d{4} )?(remaster|mono|stereo|single|live|demo|version|edit|mix).*$/i, ''));
const ED = /deluxe|expanded|enhanced|edition|anniversary|bonus|legacy|special|collector|reissue|anthology|\bplus\b|complete|sessions|years|box|collection/i;
const VAR = /bonus|single|demo|live|\bmix\b|version|edit\b|take|outtake|rehearsal|alternate|remix|acoustic|instrumental|session|mono|stereo|bbc/i;

let dzNext = 0;
async function dz(url) {
  for (let i = 0; i < 5; i++) {
    const now = Date.now(); const at = Math.max(now, dzNext); dzNext = at + 250; if (at > now) await sleep(at - now);
    try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); const j = await r.json(); if (j?.error?.code === 4) throw new Error('quota'); return j; } catch { await sleep(3000 * (i + 1)); }
  }
  return null;
}
let apNext = 0;
async function appleTracks(cid, sf) {
  for (let i = 0; i < 4; i++) {
    const now = Date.now(); const at = Math.max(now, apNext); apNext = at + 3200; if (at > now) await sleep(at - now);
    try {
      const r = await fetch(`https://itunes.apple.com/lookup?id=${cid}&entity=song&country=${sf || 'TW'}&limit=200`, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) { await sleep(5000); continue; }
      const res = (await r.json()).results || [];
      return res.filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid))
        .sort((a, b) => (a.discNumber - b.discNumber) || (a.trackNumber - b.trackNumber))
        .map(x => ({ id: String(x.trackId), name: x.trackName, disc: x.discNumber, n: x.trackNumber, ms: x.trackTimeMillis, url: x.previewUrl || '' }));
    } catch { await sleep(5000); }
  }
  return null;
}
const artOk = (a, b) => { const x = norm(a), y = norm(b); return x && y && (x === y || x.includes(y) || y.includes(x)); };

const todo = [];
for (const c of inv) {
  const e = map[c.mapKey];
  if (!(e?.status === 'matched' && e.previewUrl)) continue;
  if (!(e.source === 'media-gaps-20261223' || c.preview === 'status-unavail' || c.preview === 'pinned-yt')) continue;
  if (done.has(c.kvKey)) continue;
  if (ONLY.length && !ONLY.includes(c.kvKey)) continue;
  todo.push({ c, e });
}
console.log(`trackcheck todo ${todo.length} (done ${done.size})`);
let n = 0;
for (const { c, e } of todo) {
  const r = idf.get(c.mapKey);
  let tracks = r && String(r.best.collectionId) === String(e.collectionId) ? r.best.tracks : null;
  if (!tracks) tracks = await appleTracks(e.collectionId, e.storefront);
  const row = { kvKey: c.kvKey, mapKey: c.mapKey, artist: c.artist, album: c.album, year: c.year, cid: String(e.collectionId), sf: e.storefront, collectionName: e.collectionName || '', preview: e.previewTrackName || '', previewId: String(e.previewTrackId || '') };
  if (!tracks?.length) { row.status = 'no-apple'; fs.appendFileSync(OUT, JSON.stringify(row) + '\n'); continue; }
  const N = tracks.length;
  const pos = tracks.findIndex(t => (row.previewId && String(t.id) === row.previewId) || (t.url && t.url === e.previewUrl)) + 1;
  Object.assign(row, { N, pos, flags: [ED.test(row.collectionName) && 'ed', VAR.test(row.preview) && 'var', N >= 13 && pos > 10 && 'late'].filter(Boolean) });
  // Deezer：同藝人、去括號後同名的專輯，取曲目最少的
  const qs = [`artist:"${c.artist}" album:"${c.album}"`, `${c.artist} ${c.album.replace(/\s*[\(\[][^\)\]]*[\)\]]/g, '')}`];
  const seen = new Map();
  for (const q of qs) {
    const j = await dz(`https://api.deezer.com/search/album?q=${encodeURIComponent(q)}&limit=50`);
    for (const a of j?.data || []) if (!seen.has(a.id)) seen.set(a.id, a);
    if ([...seen.values()].some(a => bare(a.title) === bare(c.album))) break;
  }
  const cands = [...seen.values()].filter(a => bare(a.title) === bare(c.album) && artOk(a.artist?.name, c.artist) && a.record_type !== 'single' && a.nb_tracks >= 3).sort((a, b) => a.nb_tracks - b.nb_tracks);
  row.dzAlbums = cands.slice(0, 6).map(a => `${a.id}:${a.nb_tracks}:${a.record_type}:${a.title}`);
  if (!cands.length) { row.status = 'no-deezer'; }
  else if (cands[0].nb_tracks >= N) { row.status = 'no-shorter'; row.S = cands[0].nb_tracks; }
  else {
    const short = cands[0]; row.S = short.nb_tracks; row.dzShort = `${short.title} (${short.nb_tracks})`;
    const tj = await dz(`https://api.deezer.com/album/${short.id}/tracks?limit=200`);
    const dt = (tj?.data || []).map(t => ({ title: t.title, rank: t.rank || 0 }));
    row.S = dt.length || row.S;
    const S = row.S;
    let same = 0; for (let i = 0; i < Math.min(S, N); i++) if (bare(tracks[i].name) === bare(dt[i]?.title)) same++;
    row.orderRatio = +(same / Math.max(1, S)).toFixed(2);
    if (!dt.length || row.orderRatio < 0.75) row.status = 'order-mismatch';
    else if (pos >= 1 && pos <= S && bare(tracks[pos - 1].name) === bare(dt[pos - 1]?.title) && !(/bonus/i.test(tracks[pos - 1].name))) row.status = 'in-original';
    else {
      // 換成前 S 首（且逐首同名）裡 Deezer 熱度最高、有試聽網址的；熱度另參考擴充版本身的排名（identify 的 Deezer 列）
      const extRank = new Map(); for (const x of r?.best?.rows || []) if (!x.top) extRank.set(bare(x.title), Math.max(extRank.get(bare(x.title)) || 0, x.rank || 0));
      const pool = tracks.slice(0, S).map((t, i) => ({ t, i, ok: bare(t.name) === bare(dt[i]?.title), rank: Math.max(dt[i]?.rank || 0, extRank.get(bare(t.name)) || 0) }))
        .filter(x => x.ok && x.t.url && !VAR.test(x.t.name.replace(/remaster(ed)?|\d{4}/gi, '')));
      pool.sort((a, b) => b.rank - a.rank || a.i - b.i);
      const best = pool[0];
      if (best) { row.status = 'replace'; row.replacement = { id: String(best.t.id), name: best.t.name, url: best.t.url, pos: best.i + 1, rank: best.rank }; }
      else row.status = 'order-mismatch';
    }
  }
  fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
  if (++n % 50 === 0) console.log(`${n}/${todo.length}`);
}
console.log('trackcheck done', n);
