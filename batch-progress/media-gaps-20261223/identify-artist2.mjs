// 試聽缺口第三條路・第二輪（12-23）：identify-artist.mjs 跑過、藝人在 Apple 上找得到、盤名卻沒對上的卡。
// 第一輪只看 US／TW 兩個店面、盤名只收 exact／edition／paren／prefix。第二輪：
//   1. 直接用第一輪記下的 Apple 藝人 ID（免再搜尋），加查更多店面：JP（冷門盤常只有日本重發）、GB，
//      以及依卡名字元判斷的本地店面（土耳其文→TR、希臘文→GR、葡文→BR、西文→ES／MX／AR、北歐→SE／NO／DK…）；
//   2. 盤名模糊比對（title-fuzzy）：卡名的實詞（去冠詞與版本字樣）八成以上出現在 Apple 盤名，數字（集數、號碼）要一致；
//      古典作品編號（D. 960、Op. 27、BWV 1007、K. 466…）一致也算（title-catalog）；
//   3. 第一輪連藝人都沒找到的：藝人名去掉 The／Trio／Quartet／Orchestra／& His …，「A & B」「A, B」逐一拆開再搜。
// 一律進審核（cls review、how artist-browse、why 帶 pass2 與比對級別）。可續跑：每查完一位藝人 append 到 identify-artist2.jsonl。
// 用法：node identify-artist2.mjs [--limit=N]   跑完：node identify-artist2.mjs --merge
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, langOf, OTHER_WORK, stripEdition } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const arg = (k, d) => { const m = process.argv.find(a => a.startsWith(`--${k}=`)); return m ? m.split('=').slice(1).join('=') : d; };
const LIMIT = +arg('limit', 0) || Infinity;
const OUT = D + 'identify-artist2.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

if (process.argv.includes('--merge')) {
  const { mergeRows } = await import('./merge-rows.mjs');
  console.log('artist-browse pass2', mergeRows(D, readJsonl(OUT).flatMap(g => g.rows || []), { dry: process.argv.includes('--dry') }));
  process.exit(0);
}

const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
// 缺口卡判定改用 gapset.mjs（12-23 10:43 UTC）：地圖 unavailable、狀態檔沒有行的卡也算（見 gapset.mjs 開頭）
const { loadGapSet } = await import('./gapset.mjs');
const gapSet = loadGapSet(D);
const verdicts = JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8'));
const inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).map(c => [c.kvKey, c]));
const idf = new Map(); for (const r of readJsonl(D + 'identify.jsonl')) idf.set(r.kvKey, r);
const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-map-v1.json'), 'utf8')).entries;
const pending = new Set();
for (const f of fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) if (!verdicts[x.k]) pending.add(x.k);
const found1 = new Set(readJsonl(D + 'identify-artist.jsonl').flatMap(g => (g.rows || []).map(r => r.kvKey)));
const foundWd = new Set(readJsonl(D + 'identify-wd.jsonl').filter(r => r.best).map(r => r.kvKey));
// 續跑按卡片鍵判斷（同一位藝人可能有兩個第一輪分組：舊版的缺口卡、--only-new 的 YT／斜線卡）
// v2（12-23 08:20）：舊版沒找到藝人 ID 的組（apple 空）要重跑；v2 跑過的卡不再跑，免得每次重來
const prevOut = readJsonl(OUT).filter(g => !g.err);
const doneKeys = new Set(prevOut.filter(g => (g.apple || []).length || (g.rows || []).length).flatMap(g => g.keys || []));
// v3（12-23 08:42）：漢字／假名／韓文名的藝人，iTunes API 一律回羅馬拼音（lang=ja_jp 也一樣），第一、二輪的藝人名比對全擋掉了。
// v2 跑過、但這類名字沒找到藝人 ID 的組要用 v3 重跑
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const triedV2 = new Set(prevOut.filter(g => g.v >= 3 || (g.v === 2 && !(CJK.test(g.artist) && !(g.apple || []).length))).flatMap(g => g.keys || []));
// 12-23 10:43 UTC：第二輪找到、合併、審核否決的卡，舊版因為 triedV2 永遠不再找——但每張卡只收第一個有曲目的命中，
// 第二、三個命中從沒機會。否決的那張已在 exclude（prevRejected／現行 best），所以重找會往下一張走；找不到就不會再有列，不會無限重試。
const lastV2Cid = new Map(); for (const g of prevOut) for (const r of g.rows || []) if (r?.kvKey && r.best?.collectionId) lastV2Cid.set(r.kvKey, String(r.best.collectionId));
// v4（12-23 10:57 UTC）：v3 以前沒找到任何 Apple 藝人的組（藝人名比對擋掉 The／消歧括號／Jazz Orchestra／尾端數字）用 v4 重跑一次
const noArtistPrev = new Set(prevOut.filter(g => (g.v || 0) < 4 && !(g.apple || []).length && !(g.rows || []).length).flatMap(g => g.keys || []));
for (const g of prevOut) if ((g.v || 0) >= 4) for (const k of g.keys || []) noArtistPrev.delete(k);

// 第一輪的藝人分組（含 Apple 藝人 ID）；只取還在缺口裡、第一輪沒找到、沒在審的卡
// merge-rows.mjs 移開的舊裁定（prev:<鍵>:<collectionId>）裡被否決的那幾張也不再選
const prevRejected = new Map();
for (const [pk, pv] of Object.entries(verdicts)) { const m = pk.match(/^prev:(.*):(\d*)$/); if (m && m[2] && pv?.verdict === 'reject') { if (!prevRejected.has(m[1])) prevRejected.set(m[1], []); prevRejected.get(m[1]).push(m[2]); } }
const groups = [];
// 第一輪的舊版輸出沒記 keys：用藝人名回推（同名藝人的所有卡）
const byArtist = new Map(); for (const c of inv.values()) { const a = String(c.artist); if (!byArtist.has(a)) byArtist.set(a, []); byArtist.get(a).push(c.kvKey); }
for (const g of readJsonl(D + 'identify-artist.jsonl')) {
  if (g.err) continue;
  const items = [];
  for (const k of g.keys || byArtist.get(String(g.artist)) || []) {
    const c = inv.get(k); if (!c) continue;
    // 第一輪／Wikidata 找到的候選若審核否決，第二輪再找一次（那張 collectionId 會在 exclude 裡）
    const rejected = verdicts[k]?.verdict === 'reject';
    const r = idf.get(k);
    const v2c = lastV2Cid.get(k);
    const v2Rejected = !!v2c && ((rejected && String(r?.best?.collectionId || '') === v2c) || (prevRejected.get(k) || []).includes(v2c));
    // 已跑過且候選被否決的也重找（exclude 會排掉被否決的那張）
    if ((triedV2.has(k) && !v2Rejected && !noArtistPrev.has(k)) || pending.has(k) || (!rejected && (doneKeys.has(k) || found1.has(k) || foundWd.has(k)))) continue;
    if (!gapSet.isGap(c)) continue;
    const exclude = new Set([r?.best?.collectionId, map[c.mapKey]?.status !== 'matched' && map[c.mapKey]?.collectionId, ...(prevRejected.get(k) || [])].filter(Boolean).map(String));
    items.push({ card: c, row: r || {}, exclude });
  }
  if (items.length) groups.push({ artist: g.artist, ids: [...new Map((g.apple || []).map(a => [a.artistId, a.artistName])).entries()], items });
}
const todo = groups.slice(0, LIMIT);
console.log(`groups ${groups.length} (with artist id ${groups.filter(g => g.ids.length).length}), cards ${groups.reduce((n, g) => n + g.items.length, 0)}, done keys ${doneKeys.size}, todo ${todo.length}`);
if (process.argv.includes('--dry')) { const t = {}; for (const g of groups) for (const x of g.items) { const why = gapSet.gapReason(x.card) + (noArtistPrev.has(x.card.kvKey) ? '+noartist' : triedV2.has(x.card.kvKey) ? '+retry' : ''); t[why] = (t[why] || 0) + 1; } console.log('by reason', t); process.exit(0); }

let next = 0, gap = +(process.env.ITGAP || 900), it403 = 0, itCalls = 0;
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
      if (gap > 900) gap = Math.max(900, Math.round(gap * 0.93));
      return j;
    } catch { await sleep(wait); wait = Math.min(wait * 2, 60000); }
  }
  return { __error: true };
}

// 依卡名字元猜本地店面（第一輪：en→US,TW；ja→JP,TW；ko→KR,TW；zh→TW,HK）
function storefronts2(lang, text) {
  const t = String(text);
  const local = [];
  if (/[ğşıİĞŞ]/.test(t)) local.push('TR');
  if (/[\u0370-\u03ff]/.test(t)) local.push('GR');
  if (/[\u0400-\u04ff]/.test(t)) local.push('RU');
  if (/[ãõ]/i.test(t)) local.push('BR', 'PT');
  if (/[ñ¿¡]/i.test(t)) local.push('ES', 'MX', 'AR');
  if (/[œ]|\b(le|la|les|des|du|et)\b/i.test(t) && /[éèêàçù]/i.test(t)) local.push('FR');
  if (/[ß]|\b(und|der|die|das)\b/i.test(t)) local.push('DE');
  if (/[łąęśżźćń]/i.test(t)) local.push('PL');
  if (/[řěů]/i.test(t)) local.push('CZ');
  if (/[őű]/i.test(t)) local.push('HU');
  if (/[åøæ]/i.test(t)) local.push('SE', 'NO', 'DK');
  if (/[\u0e00-\u0e7f]/.test(t)) local.push('TH');
  if (/[ơưăđ]/i.test(t)) local.push('VN');
  if (/[\u0900-\u097f]/.test(t)) local.push('IN');
  const base = lang === 'ja' ? ['JP', 'TW'] : lang === 'ko' ? ['KR', 'TW'] : lang === 'zh-TW' ? ['TW', 'HK'] : ['US', 'TW'];
  const extra = lang === 'ja' ? ['US'] : lang === 'ko' ? ['US', 'JP'] : lang === 'zh-TW' ? ['US', 'JP', 'SG'] : ['JP', 'GB'];
  return { base, more: [...new Set([...local, ...extra])].filter(s => !base.includes(s)) };
}
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function makeArtistRel(artist) {
  const set = nameVariants(artist, aliases);
  for (const p of splitNames(artist)) set.add(normalize(p));
  const a = String(artist).toLowerCase().trim();
  return name => {
    const n = normalize(name);
    if (!n) return '';
    if (set.has(n)) return 'exact';
    // v4：Apple 藝人名多一個開頭的 The（卡片 Art Ensemble of Chicago ↔ Apple The Art Ensemble of Chicago、Jimmy Giuffre 3 ↔ The Jimmy Giuffre 3）
    if (/^the[a-z0-9]{3}/.test(n) && set.has(n.slice(3))) return 'exact';
    const b = String(name || '').toLowerCase().trim();
    const re = x => new RegExp('^' + esc(x) + '\\s*(&|and|with|\\+|,|feat\\.?|featuring|y|et|und|e|/)\\s', 'i');
    if (a.length >= 3 && b.length >= 3 && (re(a).test(b) || re(b).test(a))) return 'prefix';
    return '';
  };
}
// 12-23 10:57 UTC（v4）：加 jazz orchestra（Maria Schneider Jazz Orchestra → Maria Schneider）、arkestra、尾端數字（Jimmy Giuffre 3）
const ENS = /\s+(jazz orchestra|trio|quartet|quintet|sextet|septet|octet|nonet|orchestra|arkestra|big band|band|group|ensemble|all[- ]?stars|unit|combo|\d|(?:&|and)\s+(?:his|her|the)\s+.*)$/i;
function splitNames(artist) {
  // 12-23 10:57 UTC（v4）：卡片藝人帶消歧括號（Air (US jazz trio)）→ 也比對括號前的名字
  const raw0 = String(artist).trim();
  const raw = raw0.replace(/\s*\([^)]*\)\s*$/, '').trim() || raw0;
  const out = new Set();
  const parts = raw.split(/\s+(?:&|and|with|\+|feat\.?|featuring|y|et|und|\/)\s+|,\s+/i).map(s => s.trim()).filter(s => s.length >= 3);
  if (raw !== raw0 && raw.length >= 3) out.add(raw);
  for (const p of [raw, ...parts]) {
    const s = p.replace(/^the\s+/i, '').replace(ENS, '').trim();
    if (s.length >= 3 && s !== p) out.add(s);
    if (p !== raw) out.add(p);
  }
  return [...out];
}

// 盤名比對：第一輪的級別＋模糊／作品編號
const base = x => normalize(String(x || '').replace(/\s*[\(\[（][^\)\]）]*[\)\]）]/g, ' ').replace(/\s+-\s+(single|ep)$/i, ''));
const GENERIC = /^(the)?(greatesthits|bestof|best|live|anthology|collection|hits|essential|essentials|gold|singles|demos?|selftitled|untitled|ep|album|lp|vol\d*|volume\d*)$/;
const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'in', 'on', 'at', 'to', 'for', 'de', 'la', 'le', 'les', 'el', 'los', 'las', 'il', 'lo', 'der', 'die', 'das', 'und', 'et', 'y', 'e', 'da', 'do', 'du', 'des',
  'vol', 'volume', 'edition', 'remastered', 'remaster', 'deluxe', 'version', 'expanded', 'original', 'album', 'mono', 'stereo', 'anniversary', 'bonus', 'tracks', 'track', 'reissue', 'digital', 'remasterizado', 'feat', 'no', 'nr', 'op', 'in', 'major', 'minor', 'dur', 'moll']);
const fold = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[øØ]/g, 'o').replace(/ß/g, 'ss');
const words = s => fold(s).split(/[^a-z0-9\u0370-\u03ff\u0400-\u04ff]+/).filter(Boolean);
const isYear = w => /^(19|20)\d\d$/.test(w);
const CAT = /\b(op|opus|bwv|kv|k|d|hob|rv|wwv|sz|bb|woo|l|s|fs|hwv|tws|m)\.?\s*(\d+[a-z]?)\b/gi;
const cats = s => new Set([...fold(s).matchAll(CAT)].map(m => (m[1].replace(/^opus$/, 'op').replace(/^kv$/, 'k')) + m[2]));
function tmatch(cardAlbum, name) {
  const t = titleMatch(cardAlbum, name); if (t) return t;
  if (OTHER_WORK.test(name) && !OTHER_WORK.test(cardAlbum)) return '';
  const a = base(cardAlbum), b = base(name);
  if (!a || !b) return '';
  if (!GENERIC.test(a) && !GENERIC.test(b)) {
    if (a === b) return 'paren';
    const [sh, lo] = a.length <= b.length ? [a, b] : [b, a];
    if (sh.length >= 8 && lo.startsWith(sh)) return 'prefix';
  }
  const ca = cats(cardAlbum), cb = cats(name);
  if (ca.size && [...ca].every(x => cb.has(x))) return 'catalog';
  const A = words(stripEdition(cardAlbum)).filter(w => !STOP.has(w)), B = new Set(words(name).filter(w => !STOP.has(w)));
  if (A.length < 2 && !(A.length === 1 && A[0].length >= 6)) return '';
  const hit = A.filter(w => B.has(w));
  if (hit.length / A.length < 0.8 || !hit.some(w => w.length >= 4 && !/^\d+$/.test(w))) return '';
  const nA = new Set(A.filter(w => /^\d+$/.test(w) && !isYear(w))), nB = new Set([...B].filter(w => /^\d+$/.test(w) && !isYear(w)));
  if ([...nA].some(x => !nB.has(x)) || [...nB].some(x => !nA.has(x))) return '';
  // 長的一邊多出很多字（「X: The Complete Recordings」之類）也不收
  if (B.size > A.length * 2 + 2) return '';
  return 'fuzzy';
}
const RANK = { exact: 0, edition: 1, paren: 2, prefix: 3, catalog: 4, fuzzy: 5 };
const appleTracks = (results, cid) => (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid) && x.previewUrl)
  .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
  .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));
const yearOf = s => +String(s || '').slice(0, 4) || 0;

async function processGroup(g) {
  const artist = g.artist;
  const rel = makeArtistRel(artist);
  const text = artist + ' ' + g.items.map(t => t.card.album).join(' ');
  const lang = langOf(text);
  const { base: sf1, more } = storefronts2(lang, text);
  const out = { v: 4, artist, lang, keys: g.items.map(t => t.card.kvKey), apple: [], rows: [] };
  const roman = new Set();
  const left = new Map(g.items.map(t => [t.card.kvKey, t]));
  let errs = 0;
  // 藝人 ID：第一輪有就用；沒有就搜：第一輪的店面只搜拆開的名字（原名第一輪搜過），其他店面連原名一起搜
  // （v2：漢字日本藝人被判成中文時第一輪只搜台灣／香港店，「安全地帯」「角松敏生」要到日本店才找得到）
  let ids = g.ids;
  if (!ids.length) {
    const m = new Map();
    const names = splitNames(artist).slice(0, 4);
    const tries = [];
    const cjk = CJK.test(artist);
    // 漢字名（含被判成中文的日本藝人）：本地店面＋日本店都用原名搜（第一輪搜過原名，但拿到的羅馬拼音被擋掉了）
    const cjkSf = cjk ? [...new Set([...sf1, ...(/[\u3400-\u9fff]/.test(artist) && !/[\uac00-\ud7af]/.test(artist) ? ['JP'] : [])])] : [];
    for (const sf of cjkSf) tries.push([sf, String(artist).trim()]);
    for (const sf of sf1) for (const name of names) tries.push([sf, name]);
    for (const sf of more.slice(0, 4)) for (const name of [String(artist).trim(), ...names].slice(0, 3)) if (!tries.some(([a, b]) => a === sf && b === name)) tries.push([sf, name]);
    for (const [sf, name] of tries) {
      const s = await it(`https://itunes.apple.com/search?entity=musicArtist&limit=10&country=${sf}&term=${encodeURIComponent(name)}`);
      if (s?.__error) { errs++; continue; }
      const res = s?.results || [];
      for (const a of res) if (rel(a.artistName) && !m.has(a.artistId)) m.set(a.artistId, a.artistName);
      // 用漢字／韓文原名搜時本人排第一，但名字是羅馬拼音：只暫收第一名，盤名要嚴格吻合（見下）才算，一律送審
      const top = res[0];
      if (cjk && CJK.test(name) && top && !CJK.test(top.artistName) && !m.has(top.artistId)) { m.set(top.artistId, top.artistName); roman.add(String(top.artistId)); }
    }
    // 名字吻合的排前面，暫收的羅馬拼音排後面
    ids = [...m.entries()].sort((a, b) => roman.has(String(a[0])) - roman.has(String(b[0]))).slice(0, 3);
  }
  // 店面順序：第一輪的店面（只為模糊比對重看）→ 其他店面
  const plan = [...(g.ids.length ? sf1 : []), ...more, ...(g.ids.length ? [] : sf1)];
  for (const sf of plan) {
    if (!left.size) break;
    for (const [aid, aname] of ids) {
      const lk = await it(`https://itunes.apple.com/lookup?id=${aid}&entity=album&limit=200&country=${sf}`);
      if (lk?.__error) { errs++; continue; }
      const cols = (lk?.results || []).filter(x => x.wrapperType === 'collection');
      out.apple.push({ sf, artistId: aid, artistName: aname, albums: cols.length });
      for (const [k, t] of [...left.entries()]) {
        const hits = cols.filter(c => !t.exclude.has(String(c.collectionId)) && !(/ - Single$/.test(c.collectionName) && (c.trackCount || 0) < 4))
          .map(c => ({ c, tm: tmatch(t.card.album, c.collectionName), dy: Math.abs(yearOf(c.releaseDate) - (t.card.year || yearOf(c.releaseDate))) }))
          .filter(h => h.tm && (!roman.has(String(aid)) || ['exact', 'edition', 'paren', 'catalog'].includes(h.tm)))
          .sort((p, q) => RANK[p.tm] - RANK[q.tm] || p.dy - q.dy || (q.c.trackCount || 0) - (p.c.trackCount || 0));
        for (const h of hits.slice(0, 2)) {
          const tl = await it(`https://itunes.apple.com/lookup?id=${h.c.collectionId}&country=${sf}&entity=song&limit=200`);
          const tracks = appleTracks(tl?.results, h.c.collectionId);
          if (!tracks.length) continue;
          const why = ['artist-browse', 'pass2', 'title-' + h.tm];
          if (!sf1.includes(sf)) why.push('storefront-' + sf);
          if (t.card.year && yearOf(h.c.releaseDate) && yearOf(h.c.releaseDate) < t.card.year - 1) why.push(`year ${yearOf(h.c.releaseDate)}<${t.card.year}`);
          if (OTHER_WORK.test(h.c.collectionName) && !OTHER_WORK.test(t.card.album)) why.push('other-work-marker');
          if (roman.has(String(aid))) why.push('artist-romanized');
          if (rel(h.c.artistName) !== 'exact') why.push('artist-' + (rel(h.c.artistName) || 'differs'));
          const best = { src: 'artist2', sf, cls: 'review', how: 'artist-browse', why, collectionId: String(h.c.collectionId), collectionName: h.c.collectionName,
            artistName: h.c.artistName, appleYear: yearOf(h.c.releaseDate), release: String(h.c.releaseDate || '').slice(0, 10), copyright: h.c.copyright || '',
            viewUrl: h.c.collectionViewUrl, nTracks: h.c.trackCount, tracks, rows: [] };
          const r = t.row;
          out.rows.push({ kvKey: k, mapKey: t.card.mapKey, artist: t.card.artist, album: t.card.album, year: t.card.year, lang: r.lang || lang, needPreview: true,
            needSpotify: r.needSpotify ?? (t.card.spotify !== 'url'), preview: t.card.preview, spotify: t.card.spotify, cls: 'review', how: 'artist-browse', why, best, cands: (r.cands || []).slice(0, 4) });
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
for (const g of todo) {
  const r = await processGroup(g);
  fs.appendFileSync(OUT, JSON.stringify(r) + '\n');
  n++; found += r.rows.length;
  if (n % 25 === 0) console.log(`${n}/${todo.length} artists, found ${found} cards, it ${itCalls}, 403 ${it403}, ${Math.round((Date.now() - t0) / 60000)} min`);
}
console.log(`identify-artist2 finished: ${n} artists, found ${found} cards, it ${itCalls}, 403 ${it403}`);
