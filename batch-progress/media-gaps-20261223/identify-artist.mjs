// 試聽缺口第三條路（12-23）：Apple 藝人完整目錄比對盤名。
// identify.mjs 的兩條路（Deezer UPC → Apple、iTunes「藝人＋盤名」搜尋）都沒有可用候選的卡——cls none、審核 reject、
// 或候選明顯是別張而沒出題——改查 Apple 藝人（search entity=musicArtist）→ 該藝人全部專輯（lookup entity=album，最多 200）
// → 盤名比對（titleMatch exact／edition）→ 曲目與試聽（lookup entity=song）。審核 reject 過的那張 collectionId 不再選。
// 一律進審核（cls review、why 帶 artist-browse）：Earl Hooker 的教訓——藝人＋盤名嚴格吻合仍可能是同名廉價合輯，
// 所以題目附 Apple 發行日與版權行（rv-items 會帶出 best.release／best.copyright）。
// 依藝人分組（同一位只查一次）；可續跑：每查完一位就 append 到 identify-artist.jsonl，已查過的藝人跳過。
// 用法：node identify-artist.mjs [--limit=N]   跑完：node identify-artist.mjs --merge（把找到候選的列追加到 identify.jsonl；下游讀取都是後寫覆蓋）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, langOf, OTHER_WORK } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const arg = (k, d) => { const m = process.argv.find(a => a.startsWith(`--${k}=`)); return m ? m.split('=').slice(1).join('=') : d; };
const LIMIT = +arg('limit', 0) || Infinity;
// --only-new：只跑舊版第一輪沒選到的兩類卡（YT 固定卡、名字含斜線的卡），可與舊版程序並行而不重工
const ONLY_NEW = process.argv.includes('--only-new');
const OUT = D + 'identify-artist.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

if (process.argv.includes('--merge')) {
  // merge-rows.mjs：跳過已是同一張的列；換了一張的卡把舊裁定移到 prev:，讓新候選重新出題
  const { mergeRows } = await import('./merge-rows.mjs');
  console.log('artist-browse', mergeRows(D, readJsonl(OUT).flatMap(g => g.rows || []), { dry: process.argv.includes('--dry') }));
  process.exit(0);
}

const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
// 缺口卡判定改用 gapset.mjs（12-23 10:31 UTC）：舊判定只認狀態檔的 unavailable 行，地圖標 unavailable、狀態檔沒有行的 246 張
// （＋album_overrides 標 unavailable 的 coil|ans）從來沒進過這條路。狀態檔的鍵是前台的 cardIdOf（斜線換成連字號）。
const { loadGapSet } = await import('./gapset.mjs');
const gapSet = loadGapSet(D);
const verdicts = JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8'));
const inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).map(c => [c.kvKey, c]));
const idf = new Map(); for (const r of readJsonl(D + 'identify.jsonl')) if (r.needPreview) idf.set(r.kvKey, r);
// 審核中（已出題、還沒裁定）的卡不碰
const pending = new Set();
for (const f of fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) if (x.k.startsWith('cover6:') && !verdicts[x.k]) pending.add(x.k);
const prevRejected = new Map();
for (const [pk, pv] of Object.entries(verdicts)) { const m = pk.match(/^prev:(.*):(\d*)$/); if (m && m[2] && pv?.verdict === 'reject') { if (!prevRejected.has(m[1])) prevRejected.set(m[1], []); prevRejected.get(m[1]).push(m[2]); } }
const prev = readJsonl(OUT).filter(g => !g.err);
const doneKeys = new Set(prev.flatMap(g => g.keys || []));
const doneArtists = new Set(prev.filter(g => !g.keys).map(g => g.artist)); // 早期版本的輸出沒記 keys：整位藝人算查過（斜線卡除外，那時漏選）
// YT 固定卡：新播放器先播地圖條目，沒有條目就靜音（YT-MUTED）——前台不顯示「沒試聽」，但一樣沒聲音，一併找
const todoCards = [];
for (const c of inv.values()) {
  const k = c.kvKey;
  const reason = gapSet.gapReason(c);
  if (!reason) continue;
  // isUnav 只指狀態檔有行的卡：舊版第一輪（沒記 keys）選的就是這種，doneArtists 的「整位藝人算查過」只對它們成立；
  // 地圖 unavailable、override 的卡當時根本沒被選，就算同藝人查過也要再比一次盤名
  const isUnav = reason === 'status', isYt = reason === 'yt';
  if (ONLY_NEW && !isYt && !/\//.test(c.artist + c.album)) continue;
  // 早期輸出（沒記 keys）只涵蓋當時選得到的卡：狀態檔 unavailable、名字沒有斜線
  if (doneKeys.has(k) || (isUnav && !isYt && doneArtists.has(String(c.artist)) && !/\//.test(c.artist + c.album))) continue;
  const r = idf.get(k);
  if (!r || pending.has(k)) continue;
  const v = verdicts[k]?.verdict;
  if (r.cls === 'auto' && v !== 'reject') continue;            // 自動命中、沒被否決：交給 pv-plan
  if (r.cls === 'review' && v === 'accept') continue;
  // 原本的最佳候選（審核 reject，或明顯是別張而沒出題）不再選；merge-rows 封存的 prev: 否決、地圖裡沒對上的那張也不選
  // （12-23 10:31 UTC：第一個有曲目的命中就收手，若它是早先否決過的那張，這張卡就白跑一趟）
  const mc = gapSet.map[c.mapKey];
  todoCards.push({ card: c, row: r, exclude: new Set([r.best?.collectionId, mc?.status !== 'matched' && mc?.collectionId, ...(prevRejected.get(k) || [])].filter(Boolean).map(String)) });
}
// 依藝人分組
const groups = new Map();
for (const t of todoCards) { const a = String(t.card.artist); if (!groups.has(a)) groups.set(a, []); groups.get(a).push(t); }
const todo = [...groups.entries()].slice(0, LIMIT);
console.log(`cards ${todoCards.length}, artists ${groups.size}, done artists ${doneArtists.size}＋keys ${doneKeys.size}, todo ${todo.length}`);
if (process.argv.includes('--dry')) { const t = {}; for (const x of todoCards) { const r = gapSet.gapReason(x.card); t[r] = (t[r] || 0) + 1; } console.log('by reason', t); process.exit(0); }

// 節流：iTunes 約每分鐘 20 次的寬鬆上限；403 時全體暫停 45 秒（沿用 identify.mjs 的做法）
let next = 0, gap = +(process.env.ITGAP || 450), it403 = 0, itCalls = 0;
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
      if (gap > 450) gap = Math.max(450, Math.round(gap * 0.93));
      return j;
    } catch { await sleep(wait); wait = Math.min(wait * 2, 60000); }
  }
  return { __error: true };
}
function storefronts(lang) {
  if (lang === 'ja') return ['JP', 'TW'];
  if (lang === 'ko') return ['KR', 'TW'];
  if (lang === 'zh-TW') return ['TW', 'HK'];
  return ['US', 'TW'];
}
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
const appleTracks = (results, cid) => (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid) && x.previewUrl)
  .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
  .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));
const yearOf = s => +String(s || '').slice(0, 4) || 0;
// 盤名比對：titleMatch（exact／edition）之外，再放寬兩級——括號副標拿掉後相同（paren：卡片
// 「Gloryhallastoopid (or, Pin the Tail on the Funky)」↔ Apple「Gloryhallastoopid」）、短的一邊是長的開頭且 ≥8 字（prefix）。
// 放寬級別遇到「另一種作品」字樣（remix／live…）或泛稱盤名（greatest hits…）不收；全部列都進審核。
const GENERIC = /^(the)?(greatesthits|bestof|best|live|anthology|collection|hits|essential|essentials|gold|singles|demos?|selftitled|untitled|ep|album|lp|vol\d*|volume\d*)$/;
const base = x => normalize(String(x || '').replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' ').replace(/\s+-\s+(single|ep)$/i, ''));
function tmatch(cardAlbum, name) {
  const t = titleMatch(cardAlbum, name); if (t) return t;
  if (OTHER_WORK.test(name) && !OTHER_WORK.test(cardAlbum)) return '';
  const a = base(cardAlbum), b = base(name);
  if (!a || !b || GENERIC.test(a) || GENERIC.test(b)) return '';
  if (a === b) return 'paren';
  const [sh, lo] = a.length <= b.length ? [a, b] : [b, a];
  return sh.length >= 8 && lo.startsWith(sh) ? 'prefix' : '';
}
const RANK = { exact: 0, edition: 1, paren: 2, prefix: 3 };

async function processArtist(artist, items) {
  const rel = makeArtistRel(artist);
  const lang = langOf(artist + ' ' + items.map(t => t.card.album).join(' '));
  const raw = String(artist);
  const latin = raw.replace(/[^\x00-ɏ]+/g, ' ').replace(/^[\s&,+/-]+|[\s&,+/-]+$/g, '').trim();
  const first = raw.split(/\s+(?:&|and|with|\+|feat\.?|featuring|y|et|und|\/)\s+|,\s+/i)[0].trim();
  const names = [...new Set([raw, aliases[raw], latin.length >= 3 && latin, first.length >= 3 && first].filter(Boolean))].slice(0, 3);
  const out = { artist, lang, keys: items.map(t => t.card.kvKey), apple: [], rows: [] };
  const left = new Map(items.map(t => [t.card.kvKey, t]));
  let errs = 0;
  for (const sf of storefronts(lang)) {
    if (!left.size) break;
    const ids = new Map();
    for (const name of names) {
      const s = await it(`https://itunes.apple.com/search?entity=musicArtist&limit=10&country=${sf}&term=${encodeURIComponent(name)}`);
      if (s?.__error) { errs++; continue; }
      for (const a of s?.results || []) if (rel(a.artistName) && !ids.has(a.artistId)) ids.set(a.artistId, a.artistName);
      if ([...ids.values()].some(n => rel(n) === 'exact')) break;
    }
    for (const [aid, aname] of [...ids.entries()].slice(0, 3)) {
      const lk = await it(`https://itunes.apple.com/lookup?id=${aid}&entity=album&limit=200&country=${sf}`);
      if (lk?.__error) { errs++; continue; }
      const cols = (lk?.results || []).filter(x => x.wrapperType === 'collection');
      out.apple.push({ sf, artistId: aid, artistName: aname, albums: cols.length });
      for (const [k, t] of [...left.entries()]) {
        const hits = cols.filter(c => !t.exclude.has(String(c.collectionId)) && !(/ - Single$/.test(c.collectionName) && (c.trackCount || 0) < 4))
          .map(c => ({ c, tm: tmatch(t.card.album, c.collectionName), dy: Math.abs(yearOf(c.releaseDate) - (t.card.year || yearOf(c.releaseDate))) }))
          .filter(h => h.tm)
          .sort((p, q) => RANK[p.tm] - RANK[q.tm] || p.dy - q.dy || (q.c.trackCount || 0) - (p.c.trackCount || 0));
        for (const h of hits.slice(0, 2)) {
          const tl = await it(`https://itunes.apple.com/lookup?id=${h.c.collectionId}&country=${sf}&entity=song&limit=200`);
          const tracks = appleTracks(tl?.results, h.c.collectionId);
          if (!tracks.length) continue;
          const why = ['artist-browse', 'title-' + h.tm];
          if (t.card.year && yearOf(h.c.releaseDate) && yearOf(h.c.releaseDate) < t.card.year - 1) why.push(`year ${yearOf(h.c.releaseDate)}<${t.card.year}`);
          if (OTHER_WORK.test(h.c.collectionName) && !OTHER_WORK.test(t.card.album)) why.push('other-work-marker');
          if (rel(h.c.artistName) !== 'exact') why.push('artist-' + (rel(h.c.artistName) || 'differs'));
          const best = { src: 'artist', sf, cls: 'review', how: 'artist-browse', why, collectionId: String(h.c.collectionId), collectionName: h.c.collectionName,
            artistName: h.c.artistName, appleYear: yearOf(h.c.releaseDate), release: String(h.c.releaseDate || '').slice(0, 10), copyright: h.c.copyright || '',
            viewUrl: h.c.collectionViewUrl, nTracks: h.c.trackCount, tracks, rows: [] };
          const r = t.row;
          out.rows.push({ kvKey: k, mapKey: t.card.mapKey, artist: t.card.artist, album: t.card.album, year: t.card.year, lang: r.lang || lang, needPreview: true,
            needSpotify: r.needSpotify, preview: t.card.preview, spotify: t.card.spotify, cls: 'review', how: 'artist-browse', why, best, cands: (r.cands || []).slice(0, 4) });
          left.delete(k);
          break;
        }
      }
    }
  }
  if (errs && !out.rows.length) out.err = 'api';
  out.left = left.size;
  return out;
}

let n = 0, found = 0; const t0 = Date.now();
for (const [artist, items] of todo) {
  const g = await processArtist(artist, items);
  fs.appendFileSync(OUT, JSON.stringify(g) + '\n');
  n++; found += g.rows.length;
  if (n % 25 === 0) console.log(`${n}/${todo.length} artists, found ${found} cards, it ${itCalls}, 403 ${it403}, ${Math.round((Date.now() - t0) / 60000)} min`);
}
console.log(`identify-artist finished: ${n} artists, found ${found} cards, it ${itCalls}, 403 ${it403}`);
