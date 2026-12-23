// 試聽缺口第四條路（12-23）：Wikidata 專輯條目上的 Apple Music 專輯 ID（P2281）。
// wd-fetch.py 抓下的 wd-albums.json（盤名＋別名、演出者名＋別名、發行年、P2281）→ 缺口卡（狀態檔「沒試聽」＋新播放器下仍靜音的 YT 固定卡）
// 以盤名（identify-artist 的 tmatch：exact／edition／paren／prefix）＋演出者（nameVariants，或「A & B」前綴）比對
// → Apple lookup（TW→US→JP→GB）取曲目與試聽 → 一律進審核（cls review、why 帶 wikidata）。
// 已在審核中的卡、identify-artist 已找到候選的卡不碰；舊路徑審掉或撤下的那張 collectionId 不再選。
// 可續跑：每張卡寫一列到 identify-wd.jsonl。跑完：node identify-wd.mjs --merge（merge-rows.mjs：舊裁定移到 prev:，新候選重新出題）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, langOf, OTHER_WORK, stripEdition } from '../spotify-fill-20261106/match.mjs';
import { mergeRows } from './merge-rows.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'identify-wd.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

if (process.argv.includes('--merge')) {
  const rows = readJsonl(OUT).filter(r => r.best);
  console.log('wikidata', mergeRows(D, rows, { dry: process.argv.includes('--dry') }));
  process.exit(0);
}

const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
// 缺口卡判定改用 gapset.mjs（12-23 10:45 UTC）
const { loadGapSet } = await import('./gapset.mjs');
const gapSet = loadGapSet(D);
const verdicts = JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8'));
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const idf = new Map(); for (const r of readJsonl(D + 'identify.jsonl')) idf.set(r.kvKey, r);
const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-map-v1.json'), 'utf8')).entries;
const runtimeKeys = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-runtime-v1.json'), 'utf8')).entries));
const pending = new Set();
for (const f of fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) if (x.k.startsWith('cover6:') && !verdicts[x.k]) pending.add(x.k);
// 12-23 10:45 UTC：被否決過的 collectionId（現行裁定＋prev: 封存）一律排除；候選被否決的卡重找（舊版找過就永遠跳過）
const rejectedCid = new Map();
const addRej = (k, cid) => { if (!cid) return; if (!rejectedCid.has(k)) rejectedCid.set(k, new Set()); rejectedCid.get(k).add(String(cid)); };
for (const [pk, pv] of Object.entries(verdicts)) { const m = pk.match(/^prev:(.*):(\d*)$/); if (m && pv?.verdict === 'reject') addRej(m[1], m[2]); }
for (const [k, r] of idf) if (verdicts[k]?.verdict === 'reject') addRej(k, r.best?.collectionId);
const isRej = (k, cid) => !!cid && (rejectedCid.get(k)?.has(String(cid)) || false);
const byArtistBrowse = new Set(readJsonl(D + 'identify-artist.jsonl').flatMap(g => (g.rows || []).filter(r => !isRej(r.kvKey, r.best?.collectionId)).map(r => r.kvKey)));
const done = new Set(readJsonl(OUT).filter(r => !r.err && !isRej(r.kvKey, r.best?.collectionId)).map(r => r.kvKey));

const todo = [];
for (const c of inv) {
  if (!gapSet.isGap(c)) continue;
  const isYt = gapSet.gapReason(c) === 'yt';
  if (done.has(c.kvKey) || pending.has(c.kvKey) || byArtistBrowse.has(c.kvKey)) continue;
  const r = idf.get(c.kvKey), v = verdicts[c.kvKey]?.verdict;
  if (r?.cls === 'auto' && r.best?.tracks?.length && v !== 'reject') continue; // 交給 pv-plan
  if (r?.cls === 'review' && v === 'accept') continue;
  const exclude = new Set([r?.best?.collectionId, map[c.mapKey]?.status !== 'matched' && map[c.mapKey]?.collectionId, ...(rejectedCid.get(c.kvKey) || [])].filter(Boolean).map(String));
  todo.push({ card: c, row: r, exclude, isYt });
}

// Wikidata 索引：盤名的幾種正規化 → 條目
const wd = JSON.parse(fs.readFileSync(D + 'wd-albums.json', 'utf8'));
const base = x => normalize(String(x || '').replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' ').replace(/\s+-\s+(single|ep)$/i, ''));
const dropArticle = s => s.replace(/^(the|a|an|le|la|les|el|los|las|il|der|die|das)(?=[a-z0-9])/, '');
const keysOf = t => [...new Set([normalize(t), normalize(stripEdition(t)), base(t), dropArticle(normalize(stripEdition(t)))].filter(k => k && k.length >= 2))];
const idx = new Map();
for (const [qid, e] of Object.entries(wd)) {
  if (!e.am?.length) continue;
  for (const t of e.t || []) for (const k of keysOf(t)) { if (!idx.has(k)) idx.set(k, new Set()); idx.get(k).add(qid); }
}
const GENERIC = /^(the)?(greatesthits|bestof|best|live|anthology|collection|hits|essential|essentials|gold|singles|demos?|selftitled|untitled|ep|album|lp|vol\d*|volume\d*)$/;
function tmatch(cardAlbum, name) {
  const t = titleMatch(cardAlbum, name); if (t) return t;
  if (OTHER_WORK.test(name) && !OTHER_WORK.test(cardAlbum)) return '';
  const a = base(cardAlbum), b = base(name);
  if (!a || !b || GENERIC.test(a) || GENERIC.test(b)) return '';
  if (a === b) return 'paren';
  return '';
}
const RANK = { exact: 0, edition: 1, paren: 2 };
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function makeArtistRel(artist) {
  const set = nameVariants(artist, aliases);
  const a = String(artist).toLowerCase().trim();
  return name => {
    const n = normalize(name);
    if (!n) return '';
    if (set.has(n)) return 'exact';
    const b = String(name || '').toLowerCase().trim();
    const re = x => new RegExp('^' + esc(x) + '\\s*(&|and|with|\\+|,|feat\\.?|featuring|y|et|und|e|/)\\s', 'i');
    if (a.length >= 3 && b.length >= 3 && (re(a).test(b) || re(b).test(a))) return 'prefix';
    return '';
  };
}

let next = 0, gap = +(process.env.ITGAP || 600), it403 = 0, itCalls = 0;
async function it(url) {
  let wait = 3000;
  for (let i = 0; i < 6; i++) {
    const now = Date.now(), at = Math.max(now, next); next = at + gap; if (at > now) await sleep(at - now);
    try {
      itCalls++;
      const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (media-gaps batch)' } });
      if (r.status === 403 || r.status === 429 || r.status >= 500) { it403++; gap = Math.min(3000, Math.round(gap * 1.4)); next = Math.max(next, Date.now() + 45000); throw new Error('http ' + r.status); }
      if (!r.ok) return { __status: r.status };
      const j = await r.json();
      if (gap > 600) gap = Math.max(600, Math.round(gap * 0.93));
      return j;
    } catch { await sleep(wait); wait = Math.min(wait * 2, 60000); }
  }
  return { __error: true };
}
const appleTracks = (results, cid) => (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid) && x.previewUrl)
  .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
  .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));
const yearOf = s => +String(s || '').slice(0, 4) || 0;

// 先離線比對，統計命中，再查 Apple
const cands = [];
for (const t of todo) {
  const rel = makeArtistRel(t.card.artist);
  const qids = new Set(); for (const k of keysOf(t.card.album)) for (const q of idx.get(k) || []) qids.add(q);
  const hits = [];
  for (const q of qids) {
    const e = wd[q];
    const tm = (e.t || []).map(x => tmatch(t.card.album, x)).filter(Boolean).sort((a, b) => RANK[a] - RANK[b])[0];
    if (!tm) continue;
    const ar = (e.a || []).map(rel).filter(Boolean).sort()[0]; // 'exact' < 'prefix'
    if (!ar) continue;
    const ys = (e.y || []).map(Number).filter(Boolean);
    hits.push({ q, e, tm, ar, y: ys.length ? Math.min(...ys) : 0 });
  }
  if (!hits.length) continue;
  hits.sort((p, q) => RANK[p.tm] - RANK[q.tm] || (p.ar === 'exact' ? 0 : 1) - (q.ar === 'exact' ? 0 : 1) || Math.abs(p.y - (t.card.year || p.y)) - Math.abs(q.y - (t.card.year || q.y)));
  cands.push({ ...t, hits: hits.slice(0, 2) });
}
console.log(`todo ${todo.length} (YT ${todo.filter(t => t.isYt).length}), wikidata hits ${cands.length}`);
if (process.argv.includes('--count')) process.exit(0);

let n = 0, found = 0;
for (const t of cands) {
  const c = t.card, r = t.row || {};
  const lang = r.lang || langOf(c.artist + ' ' + c.album);
  const sfs = lang === 'ja' ? ['JP', 'TW', 'US'] : lang === 'ko' ? ['KR', 'TW', 'US'] : lang === 'zh-TW' ? ['TW', 'HK', 'US'] : ['TW', 'US', 'GB', 'JP'];
  const out = { kvKey: c.kvKey, qids: t.hits.map(h => h.q) };
  let errs = 0;
  outer: for (const h of t.hits) for (const am of h.e.am.slice(0, 3)) {
    if (t.exclude.has(String(am))) continue;
    for (const sf of sfs) {
      const tl = await it(`https://itunes.apple.com/lookup?id=${am}&country=${sf}&entity=song&limit=200`);
      if (tl?.__error) { errs++; continue; }
      const col = (tl?.results || []).find(x => x.wrapperType === 'collection');
      const tracks = appleTracks(tl?.results, am);
      if (!col || !tracks.length) continue;
      const why = ['wikidata', 'title-' + h.tm];
      if (h.ar !== 'exact') why.push('artist-prefix');
      const ay = yearOf(col.releaseDate);
      if (c.year && ay && ay < c.year - 1) why.push(`year ${ay}<${c.year}`);
      if (c.year && h.y && Math.abs(h.y - c.year) > 1) why.push(`wikidata-year ${h.y}`);
      if (!titleMatch(c.album, col.collectionName) && !tmatch(c.album, col.collectionName)) why.push('apple-title-differs');
      if (OTHER_WORK.test(col.collectionName) && !OTHER_WORK.test(c.album)) why.push('other-work-marker');
      const best = { src: 'wd', qid: h.q, sf, cls: 'review', how: 'wikidata', why, collectionId: String(am), collectionName: col.collectionName,
        artistName: col.artistName, appleYear: ay, release: String(col.releaseDate || '').slice(0, 10), copyright: col.copyright || '',
        viewUrl: col.collectionViewUrl, nTracks: col.trackCount, tracks, rows: [] };
      Object.assign(out, { mapKey: c.mapKey, artist: c.artist, album: c.album, year: c.year, lang, needPreview: true, needSpotify: r.needSpotify ?? (c.spotify !== 'url'),
        preview: c.preview, spotify: c.spotify, cls: 'review', how: 'wikidata', why, best, cands: (r.cands || []).slice(0, 4) });
      found++;
      break outer;
    }
  }
  if (errs && !out.best) out.err = 'api';
  fs.appendFileSync(OUT, JSON.stringify(out) + '\n');
  if (++n % 25 === 0) console.log(`${n}/${cands.length}, found ${found}, it ${itCalls}, 403 ${it403}`);
}
console.log(`identify-wd finished: ${n} cards, found ${found}, it ${itCalls}, 403 ${it403}`);
