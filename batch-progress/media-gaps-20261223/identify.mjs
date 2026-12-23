// 缺口卡身分辨識（2026-12-23）：Deezer 搜尋 → album/{id}（UPC＋曲目熱度）→ Apple UPC lookup（多商店）→ 必要時 iTunes 搜尋。
// 試聽缺口卡走完整路徑；只缺 Spotify 的卡只做 Deezer（拿別名盤名／UPC／曲數給 Spotify 比對用）。
// 身分規則沿用 spotify-fill-20261106/match.mjs（藝人正規化後完全相同、只差版本後綴、另一種作品不收、年份早於卡片不收），
// UPC 把 Deezer 與 Apple 綁成同一個發行：任一邊「藝人＋盤名」嚴格吻合即 auto；只有部分訊號的進 review（交給審核代理）。
// 可續跑：逐筆 append 到 identify.jsonl；已處理的鍵跳過（err 列會重跑）。
// 用法：node identify.mjs [--limit=N] [--only=preview|spotify] [--conc=10]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, langOf, OTHER_WORK, stripEdition } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const arg = (k, d) => { const m = process.argv.find(a => a.startsWith(`--${k}=`)); return m ? m.split('=').slice(1).join('=') : d; };
const LIMIT = +arg('limit', 0) || Infinity, ONLY = arg('only', ''), CONC = +arg('conc', 10), DZGAP = +arg('dzgap', 140);
const OUT = D + 'identify.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const done = new Set();
if (fs.existsSync(OUT)) for (const l of fs.readFileSync(OUT, 'utf8').split('\n')) if (l.trim()) { try { const r = JSON.parse(l); if (!r.err) done.add(r.kvKey); } catch {} }
const needPreview = r => !['ready', 'pinned-m4a'].includes(r.preview);
const needSpotify = r => r.spotify !== 'url';
// --redo=<json 鍵清單>：已處理過、但當時判斷錯（例如斜線卡被 inventory 標成 ready、只跑了 Spotify 那半）的卡重跑
const REDO = arg('redo', '') ? new Set(JSON.parse(fs.readFileSync(path.resolve(D, arg('redo', '')), 'utf8'))) : null;
let todo = inv.filter(r => (ONLY === 'preview' ? needPreview(r) : ONLY === 'spotify' ? (needSpotify(r) && !needPreview(r)) : (needPreview(r) || needSpotify(r))) && (REDO ? REDO.has(r.kvKey) : !done.has(r.kvKey)));
todo.sort((a, b) => needPreview(b) - needPreview(a));
todo = todo.slice(0, LIMIT);
console.log(`todo ${todo.length} (preview ${todo.filter(needPreview).length}), done ${done.size}`);

// ── 節流（Deezer 50 次／5 秒；iTunes 遇 403 自動放慢）──
function gate(ms) { let next = 0; const g = async () => { const now = Date.now(); const at = Math.max(now, next); next = at + g.gap; if (at > now) await sleep(at - now); }; g.gap = ms; g.cool = d => { next = Math.max(next, Date.now() + d); }; return g; }
const IT_BASE = +(process.env.ITGAP || 420);
const dzGate = gate(DZGAP), itGate = gate(IT_BASE);
let dzCalls = 0, itCalls = 0, it403 = 0;
async function getJson(url, g, kind) {
  let wait = 3000;
  for (let i = 0; i < 6; i++) {
    await g();
    try {
      kind === 'dz' ? dzCalls++ : itCalls++;
      const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (media-gaps batch)' } });
      if (r.status === 403 || r.status === 429 || r.status >= 500) {
        // iTunes 403 是整個 IP 被擋約一分鐘：全體暫停 45 秒再放行（各請求各自重試只會把封鎖越拖越長；12-23 重啟後 403 一度三成）
        if (kind === 'it') { it403++; itGate.gap = Math.min(3000, Math.round(itGate.gap * 1.4)); itGate.cool(45000); }
        throw new Error('http ' + r.status);
      }
      if (!r.ok) return { __status: r.status };
      const j = await r.json();
      if (j?.error?.code === 4 || j?.error?.code === 700) throw new Error('dz quota');
      if (kind === 'it' && itGate.gap > IT_BASE) itGate.gap = Math.max(IT_BASE, Math.round(itGate.gap * 0.93)); // 403 後要能很快回到正常速度（舊寫法每次只減 10ms，一次 403 拖慢上百張）
      return j;
    } catch (e) { await sleep(wait); wait = Math.min(wait * 2, 60000); }
  }
  return { __error: true };
}
const dz = url => getJson(url, dzGate, 'dz');
const it = url => getJson(url, itGate, 'it');

function storefronts(lang) {
  if (lang === 'ja') return ['JP', 'TW', 'US'];
  if (lang === 'ko') return ['KR', 'TW', 'US'];
  if (lang === 'zh-TW') return ['TW', 'HK', 'US'];
  return ['TW', 'US', 'GB', 'JP'];
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function makeArtistRel(card) {
  const set = nameVariants(card.artist, aliases);
  const a = String(card.artist).toLowerCase().trim();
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
const yearOf = s => +String(s || '').slice(0, 4) || 0;
const appleTracks = (results, cid) => (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid) && x.previewUrl)
  .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
  .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));

function classify(card, rel, { dzArtist, dzTitle, apArtist, apTitle, storeYear, recordType, nbTracks }) {
  const why = [];
  const dzStrict = rel(dzArtist) === 'exact' && !!titleMatch(card.album, dzTitle || '');
  const apStrict = apArtist != null && rel(apArtist) === 'exact' && !!titleMatch(card.album, apTitle || '');
  const yearBad = card.year && storeYear && storeYear < card.year - 1;
  const single = recordType === 'single' && (nbTracks || 0) < 4;
  if (yearBad) why.push(`year ${storeYear}<${card.year}`);
  if (single) why.push('single');
  const marker = [dzTitle, apTitle].some(t => t && OTHER_WORK.test(t) && !OTHER_WORK.test(card.album));
  if (marker) why.push('other-work-marker');
  // 店名帶「另一種作品」字樣（live／remix…）時，就算另一邊名稱嚴格吻合也交給審核：At San Quentin (Live) 對、Chicago 50 週年 Remix 未必
  if ((dzStrict || apStrict) && !yearBad && !single && !marker) return { cls: 'auto', how: dzStrict ? 'deezer-strict' : 'apple-strict', why };
  const signal = [rel(dzArtist), apArtist != null ? rel(apArtist) : ''].some(Boolean) || [dzTitle, apTitle].some(t => t && (titleMatch(card.album, t) || normalize(stripEdition(t)).includes(normalize(stripEdition(card.album)))));
  return { cls: signal ? 'review' : 'none', how: '', why };
}

async function processCard(card) {
  const rel = makeArtistRel(card);
  const lang = langOf(card.artist + ' ' + card.album);
  const cjk = lang !== 'en';
  const raw = String(card.artist), album = String(card.album);
  const latin = raw.replace(/[^\x00-ɏ]+/g, ' ').replace(/^[\s&,+/-]+|[\s&,+/-]+$/g, '').trim();
  const alt = aliases[raw] || '';
  const qs = [`artist:"${raw.replace(/"/g, '')}" album:"${album.replace(/"/g, '')}"`, `${raw} ${album}`];
  if (stripEdition(album) !== album) qs.push(`${raw} ${stripEdition(album)}`);
  if (alt) qs.push(`${alt} ${album}`);
  if (latin && latin !== raw && latin.length >= 3) qs.push(`${latin} ${album}`);
  if (cjk) qs.push(album);
  const cands = new Map(); const plainTop = new Set(); let errs = 0;
  for (const q of qs) {
    const j = await dz('https://api.deezer.com/search/album?limit=10&q=' + encodeURIComponent(q));
    if (j?.__error) { errs++; continue; }
    (j?.data || []).forEach((a, i) => { if (!cands.has(a.id)) cands.set(a.id, a); if (i < 3 && (q === album || q === `${raw} ${album}`)) plainTop.add(a.id); });
    const strict = [...cands.values()].some(a => rel(a.artist?.name) === 'exact' && titleMatch(album, a.title) === 'exact');
    if (strict) break;
  }
  const scored = [...cands.values()].map(a => {
    const ar = rel(a.artist?.name), tm = titleMatch(album, a.title);
    return { a, s: (ar === 'exact' ? 3 : ar === 'prefix' ? 2 : 0) + (tm === 'exact' ? 3 : tm === 'edition' ? 2 : 0) };
  }).filter(x => x.s > 0 || (cjk && plainTop.has(x.a.id))).sort((p, q) => q.s - p.s).slice(0, 4);

  const row = { kvKey: card.kvKey, mapKey: card.mapKey, artist: raw, album, year: card.year, lang, needPreview: needPreview(card), needSpotify: needSpotify(card), preview: card.preview, spotify: card.spotify, cls: 'none', how: '', best: null, dz: null, cands: [] };
  const dzInfo = det => ({ id: det.id, title: det.title, artist: det.artist?.name || '', artistId: det.artist?.id || 0, upc: det.upc || '', release: det.release_date || '', type: det.record_type || '', nb: det.nb_tracks || 0, contributors: (det.contributors || []).map(c => c.name).slice(0, 4) });
  const rowsOf = det => (det.tracks?.data || []).map(x => ({ title: x.title, rank: x.rank || 0, album: det.title, albumId: det.id }));

  if (!row.needPreview) {
    // 只缺 Spotify：拿最像的一張 Deezer 專輯的資料當別名
    const top = scored[0];
    if (top && top.s >= 4) {
      const det = await dz('https://api.deezer.com/album/' + top.a.id);
      if (det && !det.__error && !det.error) {
        row.dz = dzInfo(det);
        const c = classify(card, rel, { dzArtist: det.artist?.name, dzTitle: det.title, storeYear: 0, recordType: det.record_type, nbTracks: det.nb_tracks });
        row.cls = c.cls; row.how = c.how; row.why = c.why;
      }
    }
    if (errs === qs.length) row.err = 'deezer';
    return row;
  }

  // 試聽缺口：Deezer 候選逐一查 UPC → Apple
  for (const { a } of scored) {
    const det = await dz('https://api.deezer.com/album/' + a.id);
    if (!det || det.__error || det.error) { errs++; continue; }
    const info = dzInfo(det);
    if (!det.upc) { row.cands.push({ src: 'deezer', dz: info, note: 'no-upc' }); continue; }
    let found = null;
    for (const sf of storefronts(lang)) {
      const lk = await it(`https://itunes.apple.com/lookup?upc=${det.upc}&country=${sf}&entity=song&limit=200`);
      if (lk?.__error) { errs++; continue; }
      const col = (lk?.results || []).find(x => x.wrapperType === 'collection');
      if (!col) continue;
      const tracks = appleTracks(lk.results, col.collectionId);
      if (!tracks.length) { row.cands.push({ src: 'upc', sf, dz: info, collectionId: String(col.collectionId), collectionName: col.collectionName, note: 'no-previews' }); continue; }
      found = { sf, col, tracks };
      break;
    }
    if (!found) { row.cands.push({ src: 'deezer', dz: info, note: 'no-apple' }); continue; }
    const c = classify(card, rel, { dzArtist: det.artist?.name, dzTitle: det.title, apArtist: found.col.artistName, apTitle: found.col.collectionName, storeYear: yearOf(found.col.releaseDate), recordType: det.record_type, nbTracks: det.nb_tracks });
    const cand = { src: 'upc', sf: found.sf, cls: c.cls, how: c.how, why: c.why, dz: info, collectionId: String(found.col.collectionId), collectionName: found.col.collectionName, artistName: found.col.artistName, appleYear: yearOf(found.col.releaseDate), viewUrl: found.col.collectionViewUrl || '', nTracks: found.tracks.length };
    if (c.cls === 'auto' || (c.cls === 'review' && !row.best)) { row.best = { ...cand, tracks: found.tracks, rows: rowsOf(det) }; row.cls = c.cls; row.how = c.how; row.why = c.why; }
    else row.cands.push(cand);
    if (c.cls === 'auto') break;
  }
  // 後備：iTunes 搜尋（美國商店用英文名，台灣／日本商店用在地名）
  if (row.cls !== 'auto') {
    const sfs = lang === 'en' ? ['US', 'TW'] : storefronts(lang).slice(0, 2);
    const terms = [...new Set([`${raw} ${album}`, alt && `${alt} ${album}`, latin && latin !== raw && `${latin} ${album}`, cjk && album].filter(Boolean))].slice(0, 2);
    outer: for (const sf of sfs) for (const term of terms) {
      const s = await it(`https://itunes.apple.com/search?entity=album&limit=50&country=${sf}&term=${encodeURIComponent(term)}`);
      if (s?.__error) { errs++; continue; }
      const hits = (s?.results || []).map(col => ({ col, c: classify(card, rel, { dzArtist: null, dzTitle: null, apArtist: col.artistName, apTitle: col.collectionName, storeYear: yearOf(col.releaseDate), recordType: '', nbTracks: col.trackCount }) }))
        .filter(h => h.c.cls !== 'none' && (rel(h.col.artistName) || titleMatch(album, h.col.collectionName)));
      hits.sort((p, q) => (q.c.cls === 'auto') - (p.c.cls === 'auto') || (titleMatch(album, q.col.collectionName) === 'exact') - (titleMatch(album, p.col.collectionName) === 'exact'));
      for (const h of hits.slice(0, 3)) {
        // 已有候選、這筆又只是 review 級：只記盤名不查曲目（省 iTunes 額度；12-23 實測每張卡平均 7 次 iTunes、403 一成）
        if (h.c.cls !== 'auto' && row.best) { row.cands.push({ src: 'search', sf, cls: h.c.cls, how: h.c.how ? h.c.how + '-search' : '', why: h.c.why, collectionId: String(h.col.collectionId), collectionName: h.col.collectionName, artistName: h.col.artistName, appleYear: yearOf(h.col.releaseDate), viewUrl: h.col.collectionViewUrl || '', note: 'not-looked-up' }); continue; }
        const lk = await it(`https://itunes.apple.com/lookup?id=${h.col.collectionId}&country=${sf}&entity=song&limit=200`);
        const tracks = appleTracks(lk?.results, h.col.collectionId);
        const cand = { src: 'search', sf, cls: h.c.cls, how: h.c.how ? h.c.how + '-search' : '', why: h.c.why, collectionId: String(h.col.collectionId), collectionName: h.col.collectionName, artistName: h.col.artistName, appleYear: yearOf(h.col.releaseDate), viewUrl: h.col.collectionViewUrl || '', nTracks: tracks.length };
        if (!tracks.length) { cand.note = 'no-previews'; row.cands.push(cand); continue; }
        if (h.c.cls === 'auto' || (!row.best)) { row.best = { ...cand, tracks, rows: [] }; row.cls = h.c.cls; row.how = cand.how; row.why = h.c.why; }
        else row.cands.push(cand);
        if (h.c.cls === 'auto') break outer;
      }
    }
  }
  if (!row.best && errs > 0) row.err = 'api';
  row.cands = row.cands.slice(0, 6);
  return row;
}

let n = 0, autoN = 0, reviewN = 0;
const t0 = Date.now();
const queue = [...todo];
async function worker() {
  while (queue.length) {
    const card = queue.shift();
    let row;
    try { row = await processCard(card); } catch (e) { row = { kvKey: card.kvKey, mapKey: card.mapKey, artist: card.artist, album: card.album, err: String(e.message || e) }; }
    fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
    n++; if (row.cls === 'auto') autoN++; else if (row.cls === 'review') reviewN++;
    if (n % (ONLY === 'preview' ? 25 : 100) === 0) console.log(`${n}/${todo.length} auto ${autoN} review ${reviewN} | dz ${dzCalls} it ${itCalls} it403 ${it403} itGap ${itGate.gap} | ${Math.round((Date.now() - t0) / 60000)} min`);
  }
}
await Promise.all(Array.from({ length: CONC }, worker));
console.log(`identify finished: ${n} rows, auto ${autoN}, review ${reviewN}, dz ${dzCalls}, it ${itCalls}, it403 ${it403}`);
