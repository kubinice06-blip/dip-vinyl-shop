// 試聽缺口第七條路（12-23 10:33 UTC 起寫）：候選遞補。
// identify.mjs 的最佳候選是「先到先選」：第一個 review 級的 UPC 命中、或第一個搜尋命中就當 best，更對的那張落在 cands。
// 審核否決 best 之後，沒有任何一條路回頭問 cands（漏洞稽核 pv-apply-best-only-alternates-never-asked）：
//   The Beach Boys《Today!》best 是聖誕專輯，cands 裡就有《The Beach Boys Today!》1443096398；
//   Franz Ferdinand《Tonight: Franz Ferdinand》best 是首張同名專輯，cands 裡有 UPC 對上的《Tonight》300683347（GB 有試聽）。
// 做法：缺口卡（gapset.mjs）、沒在審、沒通過，且目前的 best 已經沒戲（審核 reject／明顯是別張而沒出題／沒有 best）
//   → 候選池：這張卡所有 identify 列的 cands 與舊 best，加上地圖 review 條目的 collectionId
//     （僅限 10-24 主線因專輯層藝人是 Various Artists 退回、且沒被 audit／stale 否決的；Mackerras《Glagolitic Mass》）
//   → 排除：否決過的（prev: 封存、現行 reject）、問過的（題目記了 kvKey|cid）、現在的 best
//   → 藝人要對得上（Apple 或 Deezer 的藝人欄，合作名拆開任一相符；古典作曲家卡對不上演奏者的不收）、盤名要對得上
//     （exact／edition／去掉藝人名後相同／括號副標拿掉後相同／拼字差一兩字母／前綴 ≥8 字；Deezer 盤名也算；
//      羅馬數字當阿拉伯數字，數字不同不算；二合一、同名專輯的前綴不收）
//   → 依比對級別、UPC、年份差排序，前 3 張依序查曲目與試聽：候選自己的店面沒有試聽就換 US／GB／TW／JP（Franz Ferdinand 只有 GB 有）
//   → 寫一列 how=alt-cand 的 identify 列（rv-items 的 FRESH：按 kvKey|cid 出題），--merge 時舊裁定由 merge-rows 移到 prev:。
// 一張卡一次只遞補一張；被否決的話，下次執行會遞補下一張。前提：先跑過 rv-items.mjs pv（能出題的都已出題，
// 「review、沒裁定、不在審」就等於 rv-items 判定明顯是別張而沒出題的）。
// 用法：node identify-alts.mjs [--dry]   合併：node identify-alts.mjs --merge
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, OTHER_WORK, nameVariants } from '../spotify-fill-20261106/match.mjs';
import { loadGapSet } from './gapset.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'identify-alts.jsonl';
const CACHE = D + 'identify-alts-cache.json';
const DRY = process.argv.includes('--dry');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

if (process.argv.includes('--merge')) {
  const { mergeRows } = await import('./merge-rows.mjs');
  console.log('alt-cand', mergeRows(D, readJsonl(OUT), { dry: DRY }));
  process.exit(0);
}

const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const gapSet = loadGapSet(D);
const verdicts = JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8'));
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const allRows = new Map();
for (const r of readJsonl(D + 'identify.jsonl')) if (r.needPreview) { if (!allRows.has(r.kvKey)) allRows.set(r.kvKey, []); allRows.get(r.kvKey).push(r); }
const BD = D + 'rv-batches/';
const pending = new Set(), askedCid = new Set();
for (const f of fs.readdirSync(BD).filter(f => /^pv-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(BD + f, 'utf8'))) {
  if (!verdicts[x.k]) pending.add(x.k);
  if (x.cid) askedCid.add(x.k + '|' + x.cid);
}
const rejected = new Map();
const addRej = (k, cid) => { if (!cid) return; if (!rejected.has(k)) rejected.set(k, new Set()); rejected.get(k).add(String(cid)); };
for (const [pk, pv] of Object.entries(verdicts)) { const m = pk.match(/^prev:(.*):(\d*)$/); if (m && pv?.verdict === 'reject') addRej(m[1], m[2]); }

// 盤名比對
const GENERIC = /^(the)?(greatesthits|bestof|best|live|anthology|collection|hits|essential|essentials|gold|singles|demos?|selftitled|untitled|ep|album|lp|vol\d*|volume\d*)$/;
const base = x => normalize(String(x || '').replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' ').replace(/\s+-\s+(single|ep)$/i, ''));
const lev = (x, y) => { if (Math.abs(x.length - y.length) > 3) return 9; let p = Array.from({ length: y.length + 1 }, (_, j) => j); for (let i = 1; i <= x.length; i++) { const c = [i]; for (let j = 1; j <= y.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = c; } return p[y.length]; };
// 羅馬數字集數換成阿拉伯數字（「Ill Considered V」＝卡片「Ill Considered 5」）；數字不同的不算近似
//（試跑時 bigbang2↔BIGBANG、Instrumentals 2↔3、Communication Part 1-3↔Part 3、Complete Recordings↔Vol. 11 都靠拼字近似或前綴混進來）
const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12, xiii: 13, xiv: 14, xv: 15, xvi: 16, xvii: 17, xviii: 18, xix: 19, xx: 20 };
const deroman = x => String(x || '').replace(/\b([ivx]{1,5})\b/gi, (m, r) => ROMAN[r.toLowerCase()] ? String(ROMAN[r.toLowerCase()]) : m);
const digits = x => (String(x || '').replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' ').match(/\d+/g) || []).map(Number).join(',');
function tmatch(card0, name0, artist) {
  if (!name0) return '';
  const card = deroman(card0), name = deroman(name0);
  const t = titleMatch(card, name); if (t) return t;
  if (OTHER_WORK.test(name) && !OTHER_WORK.test(card)) return '';
  const a = base(card), b = base(name);
  if (!a || !b || GENERIC.test(a) || GENERIC.test(b)) return '';
  if (digits(card) !== digits(name)) return '';
  // 二合一（「Shapes of Rhythm/Woman Is Sweeter」）：卡名沒有斜線、Apple 盤名有，只收 exact／edition（上面已回傳）
  if (/\//.test(name) && !/\//.test(card)) return '';
  const selfTitled = nameVariants(artist, aliases).has(normalize(card));
  // 盤名帶藝人名（「The Beach Boys Today!」↔「Today!」、「Tonight: Franz Ferdinand」↔「Tonight」）
  for (const n of nameVariants(artist, aliases)) {
    if (n.length < 3) continue;
    const strip = x => x.startsWith(n) ? x.slice(n.length) : x.endsWith(n) ? x.slice(0, -n.length) : x;
    const sa = strip(a), sb = strip(b);
    if ((sa !== a || sb !== b) && sa.length >= 3 && sa === sb) return 'artist-title';
  }
  if (a === b) return 'paren';
  if (a.length >= 4 && lev(a, b) <= Math.max(1, Math.floor(a.length * 0.15))) return 'near';
  // 同名專輯（盤名＝藝人名）不收前綴：「Panda Bear」↔「Panda Bear Meets the Grim Reaper」
  if (selfTitled) return '';
  const [sh, lo] = a.length <= b.length ? [a, b] : [b, a];
  return sh.length >= 8 && lo.startsWith(sh) ? 'prefix' : '';
}
const RANK = { exact: 0, edition: 1, 'artist-title': 2, paren: 3, near: 4, prefix: 5 };
const yearOf = s => +String(s || '').slice(0, 4) || 0;

// 藝人比對：完全相同（含別名、中英並列拆段）或一方是另一方的開頭（「A & B」）
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function artistRel(card, name) {
  if (!name) return '';
  const set = nameVariants(card, aliases);
  if (set.has(normalize(name))) return 'exact';
  for (const part of String(name).split(/\s*(?:,|&|＆|\/| and | with | feat\.? | featuring )\s*/i)) if (part && set.has(normalize(part))) return 'part';
  const a = String(card).toLowerCase().trim(), b = String(name).toLowerCase().trim();
  const re = x => new RegExp('^' + esc(x) + '\\s*(&|and|with|\\+|,|feat\\.?|featuring|/)\\s', 'i');
  if (a.length >= 3 && b.length >= 3 && (re(a).test(b) || re(b).test(a))) return 'prefix';
  return '';
}

// 選卡
const todo = [];
let nDead = 0;
for (const c of inv) {
  const k = c.kvKey;
  if (!gapSet.isGap(c) || pending.has(k)) continue;
  const v = verdicts[k]?.verdict;
  if (v === 'accept') continue;
  const rows = allRows.get(k); if (!rows?.length) continue;
  const r = rows[rows.length - 1];
  const bestCid = String(r.best?.collectionId || '');
  const dead = !bestCid || v === 'reject' || rejected.get(k)?.has(bestCid) || (r.cls === 'review' && !v);
  if (!dead) continue;
  nDead++;
  if (v === 'reject') addRej(k, bestCid);
  const skip = new Set([...(rejected.get(k) || []), bestCid]);
  const pool = new Map();
  const add = (x, src) => {
    const cid = String(x?.collectionId || ''); if (!cid || skip.has(cid) || askedCid.has(k + '|' + cid)) return;
    const old = pool.get(cid);
    if (!old || (!old.artistName && x.artistName) || (!old.dz && x.dz)) pool.set(cid, { ...old, ...x, src: x.src || src });
  };
  for (const row of rows) { for (const x of row.cands || []) add(x, 'cand'); if (row !== r && row.best) add(row.best, 'old-best'); }
  const me = gapSet.map[c.mapKey];
  if (me?.status === 'review' && me.collectionId && /主線退回：演出者對不上/.test(me.note || '') && !['audit:', 'stale:'].some(p => verdicts[p + k]?.verdict === 'reject'))
    add({ collectionId: me.collectionId, collectionName: me.collectionName, artistName: me.artistName, sf: me.storefront, src: 'map-review' }, 'map-review');
  const ranked = [];
  for (const x of pool.values()) {
    const names = [x.artistName, x.dz?.artist, ...(x.dz?.contributors || [])].filter(Boolean);
    const ar = names.map(n => artistRel(c.artist, n)).find(Boolean) || '';
    // 藝人一定要對得上（地圖 review 條目除外）：試跑時古典「作曲家卡」的同名盤（In C、哥德堡、柴可夫斯基一號）
    // 一張候選同時掛在 Argerich 與 Van Cliburn 兩張卡上，對不上演奏者的幾乎都是別次錄音
    if (!ar && x.src !== 'map-review') continue;
    const tA = tmatch(c.album, x.collectionName, c.artist), tD = x.dz ? tmatch(c.album, x.dz.title, c.artist) : '';
    const tm = [tA, tD].filter(Boolean).sort((p, q) => RANK[p] - RANK[q])[0] || (x.src === 'map-review' ? 'map-review' : '');
    if (!tm) continue;
    const yr = x.appleYear || yearOf(x.dz?.release);
    ranked.push({ x, tm, ar, upc: x.src === 'upc', dy: c.year && yr ? Math.abs(yr - c.year) : 50 });
  }
  if (!ranked.length) continue;
  ranked.sort((p, q) => (RANK[p.tm] ?? 6) - (RANK[q.tm] ?? 6) || (q.upc - p.upc) || p.dy - q.dy);
  todo.push({ c, r, ranked: ranked.slice(0, 3) });
}
console.log(`dead-best gap cards ${nDead}, with a title-matching alternate ${todo.length}`);
if (DRY) {
  for (const t of todo.slice(0, 40)) console.log(' ', t.c.kvKey.slice(7, 60), '→', t.ranked.map(h => `${h.x.collectionId} ${String(h.x.collectionName || h.x.dz?.title || '').slice(0, 40)} [${h.tm}${h.upc ? ',upc' : ''}${h.ar ? '' : ',artist?'}]`).join(' | '));
  process.exit(0);
}

// 查曲目
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
let next = 0, gap = +(process.env.ITGAP || 1200), it403 = 0, itCalls = 0;
async function it(url) {
  let wait = 3000;
  for (let i = 0; i < 6; i++) {
    const now = Date.now(), at = Math.max(now, next); next = at + gap; if (at > now) await sleep(at - now);
    try {
      itCalls++;
      const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (media-gaps batch)' } });
      if (r.status === 403 || r.status === 429 || r.status >= 500) { it403++; gap = Math.min(4000, Math.round(gap * 1.4)); next = Math.max(next, Date.now() + 45000); throw new Error('http ' + r.status); }
      if (!r.ok) return { __status: r.status };
      const j = await r.json();
      if (gap > 1200) gap = Math.max(1200, Math.round(gap * 0.93));
      return j;
    } catch { await sleep(wait); wait = Math.min(wait * 2, 60000); }
  }
  return { __error: true };
}
const appleTracks = (results, cid) => (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid) && x.previewUrl)
  .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
  .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));
async function lookup(cid, sf0) {
  if (cache[cid]) return cache[cid];
  let errs = 0;
  for (const sf of [...new Set([sf0, 'US', 'GB', 'TW', 'JP'].filter(Boolean))]) {
    const j = await it(`https://itunes.apple.com/lookup?id=${cid}&country=${sf}&entity=song&limit=200`);
    if (j?.__error) { errs++; continue; }
    const col = (j?.results || []).find(x => x.wrapperType === 'collection');
    const tracks = appleTracks(j?.results, cid);
    if (col && tracks.length) return (cache[cid] = { sf, tracks, name: col.collectionName, artist: col.artistName, year: yearOf(col.releaseDate), release: String(col.releaseDate || '').slice(0, 10), copyright: col.copyright || '', url: col.collectionViewUrl, n: col.trackCount });
  }
  if (errs) return null; // API 錯誤不記快取，下次重試
  return (cache[cid] = { none: true });
}

let n = 0, found = 0;
const single = s => /\b(single|ep)\b/i.test(s || '');
for (const { c, r, ranked } of todo) {
  for (const h of ranked) {
    const L = await lookup(h.x.collectionId, h.x.sf);
    if (!L || L.none) continue;
    if ((L.n || L.tracks.length) <= 3 && !single(c.album) && !single(r.album)) continue;
    const why = ['alt-cand', 'title-' + h.tm, 'src-' + h.x.src, 'storefront-' + L.sf];
    if (!h.ar) why.push('artist-differs');
    if (c.year && L.year && L.year < c.year - 1) why.push(`year ${L.year}<${c.year}`);
    if (OTHER_WORK.test(L.name) && !OTHER_WORK.test(c.album)) why.push('other-work-marker');
    const best = { src: 'alt', sf: L.sf, cls: 'review', how: 'alt-cand', why, collectionId: String(h.x.collectionId), collectionName: L.name, artistName: L.artist,
      appleYear: L.year, release: L.release, copyright: L.copyright, viewUrl: L.url, nTracks: L.n, tracks: L.tracks, ...(h.x.dz ? { dz: h.x.dz } : {}) };
    fs.appendFileSync(OUT, JSON.stringify({ ...r, cls: 'review', how: 'alt-cand', why, best }) + '\n');
    found++;
    break;
  }
  if (++n % 10 === 0) { fs.writeFileSync(CACHE, JSON.stringify(cache)); console.log(`${n}/${todo.length} cards, found ${found}, it ${itCalls}, 403 ${it403}`); }
}
fs.writeFileSync(CACHE, JSON.stringify(cache));
console.log(`identify-alts finished: ${n} cards, found ${found}, it ${itCalls}, 403 ${it403}`);
