// 試聽缺口第五條路（12-23 約 08:50 UTC）：漢字／假名／韓文盤名的「羅馬拼音橋接」。
// iTunes Search API 對日韓藝人連盤名都回羅馬拼音（日本店也一樣，加 lang=ja_jp 無效）：
//   井上陽水《氷の世界》＝「Koorino Sekai (Remastered 2018)」、安全地帯《安全地帯II》＝「Anzenchitai 2」、松任谷由実《流線形'80》＝「Streamline '80 / Ryusenkei'80」。
// 所以藝人找到了、盤名卻永遠對不上。music.apple.com 的專輯頁 <title> 是在地盤名（「‎氷の世界 (Remastered 2018) - 井上陽水のアルバム - Apple Music」）。
// 做法：盤名含漢字／假名／韓文的缺口卡，若第一輪／第二輪已有藝人 Apple ID →
//   API 列該藝人在本地店面（假名或漢字日本藝人→JP、韓文→KR、中文→TW）的專輯 → 年份（發行日或版權欄 ℗ 年）與卡片相差 ≤1 的先挑（最多 6 張）
//   → 抓專輯頁取在地盤名（快取 am-titles.json）→ 盤名 exact／edition／paren 才收 → API 取曲目與試聽 → 一律送審（why 帶 romaji-bridge）。
// 可續跑：每張卡 append 一列到 identify-romaji.jsonl。用法：node identify-romaji.mjs   跑完：node identify-romaji.mjs --merge
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, OTHER_WORK, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'identify-romaji.jsonl';
const TITLES = D + 'am-titles.json';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

if (process.argv.includes('--merge')) {
  const { mergeRows } = await import('./merge-rows.mjs');
  console.log('romaji-bridge', mergeRows(D, readJsonl(OUT).filter(r => r.row).map(r => r.row), { dry: process.argv.includes('--dry') }));
  process.exit(0);
}

const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
const KANA = /[\u3040-\u30ff]/, HANGUL = /[\uac00-\ud7af]/;
// 缺口卡判定改用 gapset.mjs（12-23 10:45 UTC）
const { loadGapSet } = await import('./gapset.mjs');
const gapSet = loadGapSet(D);
const verdicts = JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8'));
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const idf = new Map(); for (const r of readJsonl(D + 'identify.jsonl')) idf.set(r.kvKey, r);
const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-map-v1.json'), 'utf8')).entries;
const pending = new Set();
for (const f of fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) if (!verdicts[x.k]) pending.add(x.k);
// 被否決過的 collectionId（現行裁定與 merge-rows 封存的 prev:）不再選
const rejectedCid = new Map();
const addRej = (k, cid) => { if (!cid) return; if (!rejectedCid.has(k)) rejectedCid.set(k, new Set()); rejectedCid.get(k).add(String(cid)); };
for (const [pk, pv] of Object.entries(verdicts)) { const m = pk.match(/^prev:(.*):(\d*)$/); if (m && pv?.verdict === 'reject') addRej(m[1], m[2]); }
for (const [k, r] of idf) if (verdicts[k]?.verdict === 'reject') addRej(k, r.best?.collectionId);
// 藝人 → Apple 藝人 ID（第一輪、第二輪記下的，專輯數 > 0）
const artistIds = new Map();
for (const f of ['identify-artist.jsonl', 'identify-artist2.jsonl']) for (const g of readJsonl(D + f)) for (const a of g.apple || []) {
  if (!a.albums) continue;
  const s = String(g.artist); if (!artistIds.has(s)) artistIds.set(s, new Map());
  artistIds.get(s).set(String(a.artistId), a.artistName);
}
// --cands（第二段）：第一輪 identify 的候選專輯（Deezer 條碼查到的同一個商品、或 iTunes 盤名搜尋的結果）當時因盤名是羅馬拼音被丟掉
// （RCサクセション《ラプソディー》→ 同條碼的 Apple「Rhapsody」）→ 抓專輯頁的在地盤名再比對一次。藝人目錄那段沒命中的卡才跑。
const CANDS = process.argv.includes('--cands');
const prevOut = readJsonl(OUT);
// 12-23 10:45 UTC：命中後被否決的卡重找（exclude 已排掉那張）。舊版只要命中過就永遠跳過。
const isRej = (k, cid) => !!cid && (rejectedCid.get(k)?.has(String(cid)) || false);
const lastHit = new Map(); for (const r of prevOut) if (r.row?.best) lastHit.set(r.kvKey, r.row.best.collectionId);
const hitKeys = new Set([...lastHit].filter(([k, cid]) => !isRej(k, cid)).map(([k]) => k));
const done = new Set(prevOut.filter(r => !r.err && (CANDS ? r.mode === 'cands' : r.mode !== 'cands') && !(lastHit.has(r.kvKey) && isRej(r.kvKey, lastHit.get(r.kvKey)))).map(r => r.kvKey));
const todo = [];
for (const c of inv) {
  if (process.env.ONLY && !process.env.ONLY.split(',').some(x => c.kvKey.includes(x))) continue; // 測試用
  if (!CJK.test(c.album) || done.has(c.kvKey) || pending.has(c.kvKey) || hitKeys.has(c.kvKey)) continue;
  if (verdicts[c.kvKey]?.verdict === 'accept') continue;
  if (!gapSet.isGap(c)) continue;
  if (CANDS) {
    const cands = (idf.get(c.kvKey)?.cands || []).filter(x => x.collectionId && x.note !== 'no-previews');
    const seen = new Set(), list = [];
    for (const x of cands) { const k = (x.sf || 'US') + ':' + x.collectionId; if (!seen.has(k)) { seen.add(k); list.push({ sf: x.sf || 'US', cid: String(x.collectionId), src: x.src }); } }
    if (list.length) todo.push({ c, ids: [], cands: list.slice(0, 6) });
    continue;
  }
  const ids = artistIds.get(String(c.artist));
  if (!ids?.size) continue;
  todo.push({ c, ids: [...ids.entries()].slice(0, 3) });
}
console.log(`cards ${todo.length}, done ${done.size}`);
if (process.argv.includes('--count')) { const t = {}; for (const x of todo) { const r = gapSet.gapReason(x.c) + (lastHit.has(x.c.kvKey) ? '+retry' : ''); t[r] = (t[r] || 0) + 1; } console.log(t); process.exit(0); }

let itNext = 0, amNext = 0, it403 = 0, itCalls = 0, amCalls = 0;
async function it(url) {
  let gap = 1200;
  for (let i = 0; i < 6; i++) {
    const now = Date.now(), at = Math.max(now, itNext); itNext = at + gap; if (at > now) await sleep(at - now);
    try {
      itCalls++;
      const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (media-gaps batch)' } });
      if (r.status === 403 || r.status === 429 || r.status >= 500) { it403++; itNext = Math.max(itNext, Date.now() + 45000); throw new Error('http ' + r.status); }
      if (!r.ok) return { __status: r.status };
      return await r.json();
    } catch { await sleep(2000 * (i + 1)); }
  }
  return { __error: true };
}
const titles = fs.existsSync(TITLES) ? JSON.parse(fs.readFileSync(TITLES, 'utf8')) : {};
async function amTitle(sf, cid) {
  const key = sf + ':' + cid;
  if (key in titles) return titles[key];
  for (let i = 0; i < 4; i++) {
    const now = Date.now(), at = Math.max(now, amNext); amNext = at + 1500; if (at > now) await sleep(at - now);
    try {
      amCalls++;
      const r = await fetch(`https://music.apple.com/${sf.toLowerCase()}/album/${cid}`, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
      if (r.status === 404) { titles[key] = null; return null; }
      if (!r.ok) throw new Error('http ' + r.status);
      const h = await r.text();
      const m = h.match(/<title>([\s\S]*?)<\/title>/);
      if (!m) throw new Error('no title');
      // 「‎{盤名} - {藝人}のアルバム - Apple Music」：從右邊切掉兩段
      const t = m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/^[\u200e\u200f\s]+/, '').trim();
      const parts = t.split(' - ');
      const name = parts.length >= 3 ? parts.slice(0, -2).join(' - ') : t;
      titles[key] = name;
      if (Object.keys(titles).length % 10 === 0) fs.writeFileSync(TITLES, JSON.stringify(titles, null, 1));
      return name;
    } catch { await sleep(3000 * (i + 1)); }
  }
  return undefined;
}
const base = x => normalize(String(x || '').replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' ').replace(/\s+-\s+(single|ep)$/i, ''));
const GENERIC = /^(the)?(greatesthits|bestof|best|live|anthology|collection|hits|essential|essentials|gold|singles|demos?|selftitled|untitled|ep|album|lp|vol\d*|volume\d*)$/;
function tmatch(cardAlbum, name) {
  const t = titleMatch(cardAlbum, name); if (t) return t;
  if (OTHER_WORK.test(name) && !OTHER_WORK.test(cardAlbum)) return '';
  const a = base(cardAlbum), b = base(name);
  if (a && b && a === b && !GENERIC.test(a)) return 'paren';
  return '';
}
const yearOf = s => +String(s || '').slice(0, 4) || 0;
const pYear = c => +((String(c.copyright || '').match(/(?:℗|\(P\)|Ⓟ)\s*(\d{4})/) || [])[1] || 0);
const appleTracks = (results, cid) => (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid) && x.previewUrl)
  .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
  .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));
const albumCache = new Map();
async function albumsOf(aid, sf) {
  const key = aid + ':' + sf;
  if (albumCache.has(key)) return albumCache.get(key);
  const lk = await it(`https://itunes.apple.com/lookup?id=${aid}&entity=album&limit=200&country=${sf}`);
  const cols = lk?.__error ? null : (lk?.results || []).filter(x => x.wrapperType === 'collection');
  albumCache.set(key, cols);
  return cols;
}

let n = 0, hit = 0;
for (const { c, ids, cands } of todo) {
  const text = c.artist + ' ' + c.album;
  // 店面：假名→JP；韓文→KR；其餘漢字先 JP 再 TW（被判成中文的日本藝人很多），中文藝人 TW 再 HK
  const sfs = KANA.test(text) ? ['JP'] : HANGUL.test(text) ? ['KR'] : ['TW', 'JP', 'HK'];
  const r0 = idf.get(c.kvKey);
  const exclude = new Set([r0?.best?.collectionId, map[c.mapKey]?.status !== 'matched' && map[c.mapKey]?.collectionId, ...(rejectedCid.get(c.kvKey) || [])].filter(Boolean).map(String));
  const out = { kvKey: c.kvKey, artist: c.artist, album: c.album, year: c.year, tried: [], row: null, err: '', ...(CANDS ? { mode: 'cands' } : {}) };
  let errs = 0;
  if (CANDS) for (const { sf, cid, src } of cands) {
    if (exclude.has(cid)) continue;
    const t = await amTitle(sf, cid);
    out.tried.push({ sf, cid, src, web: t ?? '(fail)' });
    if (t === undefined) { errs++; continue; }
    const tm = t ? tmatch(c.album, t) : '';
    if (!tm) continue;
    const tl = await it(`https://itunes.apple.com/lookup?id=${cid}&country=${sf}&entity=song&limit=200`);
    const col = (tl?.results || []).find(x => x.wrapperType === 'collection' && String(x.collectionId) === cid);
    const tracks = appleTracks(tl?.results, cid);
    if (!col || !tracks.length) continue;
    // 12-23 首跑：19 張裡 18 張是同名不同藝人（Kiryu《曼珠沙華》、ARK BRASS《展覧会の絵》、卡拉 OK）→ 藝人要對得上，
    // 條碼來源的另可用 Deezer 端藝人（同一個商品）；都不符就不收
    const names = nameVariants(c.artist, aliases);
    const dzArtists = (r0?.cands || []).filter(x => String(x.collectionId) === cid).map(x => x.dz?.artist).filter(Boolean);
    const artistOk = names.has(normalize(col.artistName)) || (src === 'upc' && dzArtists.some(a => names.has(normalize(a))));
    if (!artistOk) { out.tried[out.tried.length - 1].drop = 'artist-differs: ' + col.artistName; continue; }
    const why = ['romaji-bridge', 'identify-cand-' + (src || 'search'), 'title-' + tm, 'storefront-' + sf];
    if (c.year && yearOf(col.releaseDate) && yearOf(col.releaseDate) < c.year - 1) why.push(`year ${yearOf(col.releaseDate)}<${c.year}`);
    if (normalize(col.artistName) !== normalize(c.artist)) why.push('artist-differs');
    const best = { src: 'romaji', sf, cls: 'review', how: 'artist-browse', why, collectionId: cid, collectionName: t, apiName: col.collectionName,
      artistName: col.artistName, appleYear: yearOf(col.releaseDate), release: String(col.releaseDate || '').slice(0, 10), copyright: col.copyright || '',
      viewUrl: col.collectionViewUrl, nTracks: col.trackCount, tracks, rows: [] };
    out.row = { kvKey: c.kvKey, mapKey: c.mapKey, artist: c.artist, album: c.album, year: c.year, lang: r0?.lang || '', needPreview: true,
      needSpotify: r0?.needSpotify ?? (c.spotify !== 'url'), preview: c.preview, spotify: c.spotify, cls: 'review', how: 'artist-browse', why, best, cands: (r0?.cands || []).slice(0, 4) };
    hit++;
    break;
  }
  search: for (const sf of sfs) for (const [aid, aname] of ids) {
    const cols = await albumsOf(aid, sf);
    if (!cols) { errs++; continue; }
    const cand = cols.filter(x => !exclude.has(String(x.collectionId)) && !(/ - Single$/.test(x.collectionName) && (x.trackCount || 0) < 4))
      .map(x => ({ x, dy: Math.min(...[yearOf(x.releaseDate), pYear(x)].filter(Boolean).map(y => Math.abs(y - (c.year || y)))) }))
      .filter(h => h.dy <= 1)
      .sort((p, q) => p.dy - q.dy)
      .slice(0, 6);
    for (const { x } of cand) {
      const t = await amTitle(sf, x.collectionId);
      out.tried.push({ sf, cid: String(x.collectionId), api: x.collectionName, web: t ?? '(fail)' });
      if (t === undefined) { errs++; continue; }
      const tm = t ? tmatch(c.album, t) : '';
      if (!tm) continue;
      const tl = await it(`https://itunes.apple.com/lookup?id=${x.collectionId}&country=${sf}&entity=song&limit=200`);
      const tracks = appleTracks(tl?.results, x.collectionId);
      if (!tracks.length) continue;
      const why = ['artist-browse', 'romaji-bridge', 'title-' + tm, 'storefront-' + sf];
      if (c.year && yearOf(x.releaseDate) && yearOf(x.releaseDate) < c.year - 1) why.push(`year ${yearOf(x.releaseDate)}<${c.year}`);
      if (normalize(x.artistName) !== normalize(c.artist)) why.push('artist-romanized');
      const best = { src: 'romaji', sf, cls: 'review', how: 'artist-browse', why, collectionId: String(x.collectionId), collectionName: t, apiName: x.collectionName,
        artistName: x.artistName, appleYear: yearOf(x.releaseDate), release: String(x.releaseDate || '').slice(0, 10), copyright: x.copyright || '',
        viewUrl: x.collectionViewUrl, nTracks: x.trackCount, tracks, rows: [] };
      out.row = { kvKey: c.kvKey, mapKey: c.mapKey, artist: c.artist, album: c.album, year: c.year, lang: r0?.lang || '', needPreview: true,
        needSpotify: r0?.needSpotify ?? (c.spotify !== 'url'), preview: c.preview, spotify: c.spotify, cls: 'review', how: 'artist-browse', why, best, cands: (r0?.cands || []).slice(0, 4) };
      hit++;
      break search;
    }
  }
  if (errs && !out.row) out.err = 'api';
  fs.appendFileSync(OUT, JSON.stringify(out) + '\n');
  if (++n % 10 === 0) { fs.writeFileSync(TITLES, JSON.stringify(titles, null, 1)); console.log(`${n}/${todo.length} hit ${hit} | itunes ${itCalls} (403 ${it403}) web ${amCalls}`); }
}
fs.writeFileSync(TITLES, JSON.stringify(titles, null, 1));
console.log(`identify-romaji finished: ${n} cards, hit ${hit}, itunes ${itCalls} (403 ${it403}), web ${amCalls}`);
