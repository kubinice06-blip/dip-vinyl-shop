// 試聽缺口・近似盤名（12-23 下午，接在 Spotify 的 sp-nearmiss 之後）：藝人在 Apple 有 ID 的缺口卡，
// 把藝人全部專輯（每個店面各列一次）用字元 bigram Dice 相似度跟卡名比，找第一、二輪結構化模糊比對（tmatch：實詞八成）
// 漏掉的寫法差異——拼字（Whisky／Whiskey）、詞序、副標、只在某一店面有的版本（陳必先 Boulez 只在 HK 店）。
// 12-23 抽樣（16:40 UTC 前）60 張：約 5% 有像樣的候選；試跑 40 張（16:43 UTC 前）命中 5，約一半像樣。
// 濾掉：卷號／續集號不同、Apple 盤名是「A / B」二合一而卡片不是、單曲（- Single 或 ≤2 軌，卡片本身是單曲除外）、
// 問過的 (卡, collectionId)、被否決封存的、現在 identify 的 best。每張卡取前三名，第一個抓得到試聽的出列。
// 一律進審核（cls review、how artist-browse、why 帶 dice 與相似度），審核用 v4 腳本。
// 可續跑：每張卡 append 一列到 identify-dice.jsonl；藝人目錄快取 am-artist-albums.json。
// 用法：node identify-dice.mjs --pass=1 [--limit=N] [--min=0.5]；再 --pass=2   跑完：node identify-dice.mjs --merge [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const arg = (k, d) => { const m = process.argv.find(a => a.startsWith(`--${k}=`)); return m ? m.split('=').slice(1).join('=') : d; };
const LIMIT = +arg('limit', 0) || Infinity;
const MIN = +arg('min', 0.5);
// --pass=1：每個 Apple 藝人 ID 只查一個店面（TW→US→JP→GB→其他，前台主店面優先），約 3,500 次；--pass=2（預設）：所有店面，只跑第一輪沒命中的卡
const PASS = +arg('pass', 2);
const SFPREF = ['TW', 'US', 'JP', 'GB'];
const OUT = D + 'identify-dice.jsonl';
const CACHE = D + 'am-artist-albums.json';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

if (process.argv.includes('--merge')) {
  const { mergeRows } = await import('./merge-rows.mjs');
  console.log('dice', mergeRows(D, readJsonl(OUT).filter(r => r.best), { dry: process.argv.includes('--dry') }));
  process.exit(0);
}

const { loadGapSet } = await import('./gapset.mjs');
const gapSet = loadGapSet(D);
const verdicts = JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8'));
const inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).map(c => [c.kvKey, c]));
const idf = new Map(); for (const r of readJsonl(D + 'identify.jsonl')) idf.set(r.kvKey, r);
const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-map-v1.json'), 'utf8')).entries;
// 問過的 (卡, collectionId)、還在審的卡
const asked = new Set(); const pending = new Set();
for (const f of fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) { if (x.cid) asked.add(x.k + '|' + x.cid); if (!verdicts[x.k]) pending.add(x.k); }
const prevRej = new Set(Object.entries(verdicts).filter(([pk, pv]) => pk.startsWith('prev:') && pv?.verdict === 'reject').map(([pk]) => pk.slice(5)));
// 卡 → Apple 藝人 ID × 店面（第一輪 identify-artist、第二輪 identify-artist2 記下的；albums 0 的不算）
const aid = new Map();
for (const f of ['identify-artist.jsonl', 'identify-artist2.jsonl']) for (const g of readJsonl(D + f)) for (const k of g.keys || []) for (const a of g.apple || []) if (a.albums > 0 && a.artistId) { if (!aid.has(k)) aid.set(k, new Map()); aid.get(k).set(a.sf + ':' + a.artistId, { sf: a.sf, id: a.artistId }); }
const done = new Set(readJsonl(OUT).filter(r => PASS === 1 || r.best || r.pass === 2).map(r => r.kvKey));
// 每張卡要查的 (店面, 藝人 ID)：第一輪每個 ID 只留偏好最前的店面
const sfRank = sf => { const i = SFPREF.indexOf(sf); return i < 0 ? SFPREF.length : i; };
const pairsOf = k => { const all = [...aid.get(k).values()]; if (PASS !== 1) return all; const by = new Map(); for (const p of all.sort((a, b) => sfRank(a.sf) - sfRank(b.sf))) if (!by.has(p.id)) by.set(p.id, p); return [...by.values()]; };
const todo = [...inv.values()].filter(c => gapSet.isGap(c) && aid.has(c.kvKey) && !pending.has(c.kvKey) && !done.has(c.kvKey)).slice(0, LIMIT);
const pairs = new Set(todo.flatMap(c => pairsOf(c.kvKey).map(p => p.sf + ':' + p.id)));
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
console.log(`pass ${PASS}: cards ${todo.length}, artist×storefront ${pairs.size} (cached ${[...pairs].filter(p => cache[p]).length})`);
if (process.argv.includes('--count')) process.exit(0);

let next = 0, gap = +(process.env.ITGAP || 900), it403 = 0, itCalls = 0;
async function it(url) {
  let wait = 3000;
  for (let i = 0; i < 6; i++) {
    const now = Date.now(), at = Math.max(now, next); next = at + gap; if (at > now) await sleep(at - now);
    try {
      itCalls++;
      const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'dip-vinyl-tools/1.0 ( media-gaps audit )' } });
      if (r.status === 403 || r.status === 429 || r.status >= 500) { it403++; gap = Math.min(4000, Math.round(gap * 1.4)); next = Math.max(next, Date.now() + 45000); throw new Error('http ' + r.status); }
      if (!r.ok) return { __status: r.status };
      const j = await r.json();
      if (gap > 900) gap = Math.max(900, Math.round(gap * 0.93));
      return j;
    } catch { await sleep(wait); wait = Math.min(wait * 2, 60000); }
  }
  return { __error: true };
}
async function albumsOf(sf, id) {
  const ck = sf + ':' + id;
  if (cache[ck]) return cache[ck];
  const j = await it(`https://itunes.apple.com/lookup?id=${id}&entity=album&limit=200&country=${sf.toLowerCase()}`);
  if (j.__error || j.__status) return [];
  cache[ck] = (j.results || []).filter(x => x.wrapperType === 'collection').map(x => ({ cid: String(x.collectionId), name: x.collectionName || '', artistName: x.artistName || '', release: x.releaseDate || '', n: x.trackCount || 0, copyright: x.copyright || '', viewUrl: x.collectionViewUrl || '' }));
  return cache[ck];
}

const bigr = s => { const t = normalize(s).replace(/\s+/g, ''); const m = new Map(); for (let i = 0; i < t.length - 1; i++) { const g = t.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return [m, Math.max(0, t.length - 1)]; };
const dice = (a, b) => { const [A, na] = bigr(a), [B, nb] = bigr(b); if (!na || !nb) return 0; let x = 0; for (const [g, c] of A) x += Math.min(c, B.get(g) || 0); return 2 * x / (na + nb); };
// 卷號規則同 sp-nearmiss.mjs
const ROMAN = { ii: 2, iii: 3, iv: 4, vi: 6, vii: 7, viii: 8, ix: 9 };
const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const nums = t => { const s = new Set(); for (const w of String(t).toLowerCase().replace(/[^0-9a-z\u00c0-\u024f]+/g, ' ').split(' ')) { if (!w) continue; if (/^\d+$/.test(w)) { const n = +w; if (!(n >= 1900 && n <= 2099)) s.add(n); } else if (ROMAN[w]) s.add(ROMAN[w]); else if (WORDS[w]) s.add(WORDS[w]); } return s; };
const sameNums = (a, b) => { const A = nums(a), B = nums(b); const key = S => [...S].sort((x, y) => x - y).join(','); if (key(A) === key(B)) return true; const one = S => S.size === 1 && S.has(1); return (one(A) && !B.size) || (one(B) && !A.size); };
const isSingleCard = c => /\bsingle\b|シングル/i.test(c.album);
// 合輯、混音、伴唱、致敬盤（規則 129 一律不收）：Apple 名稱有、卡名沒有就不列（12 張試跑：Jacques Dutronc 同名卡 → Best of Jacques Dutronc 0.81）
const COMP = /\b(best of|greatest hits|the best|very best|collection|anthology|essentials?|gold|hits|singles|rarities|definitive|remix(es)?|karaoke|instrumentals?|tribute|box set|platinum)\b|ベスト|精選|全集|金曲/i;
const appleTracks = (results, cid) => (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid) && x.previewUrl)
  .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
  .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));

let n = 0, hit = 0; const t0 = Date.now();
for (const c of todo) {
  const r = idf.get(c.kvKey) || {};
  const exclude = new Set([r?.best?.collectionId, map[c.mapKey]?.status !== 'matched' && map[c.mapKey]?.collectionId].filter(Boolean).map(String));
  const list = [];
  // 同名專輯（卡名＝藝人名）：完全相同的早被前幾輪找過，近似只會對到「Best of＋藝人名」之類，不比
  if (normalize(c.album) === normalize(c.artist)) { fs.appendFileSync(OUT, JSON.stringify({ kvKey: c.kvKey, pass: PASS, best: null, skip: 'self-titled' }) + '\n'); n++; continue; }
  for (const { sf, id } of pairsOf(c.kvKey)) for (const a of await albumsOf(sf, id)) {
    if (exclude.has(a.cid) || asked.has(c.kvKey + '|' + a.cid) || prevRej.has(c.kvKey + ':' + a.cid)) continue;
    if (!normalize(c.album).replace(/\s+/g, '') || !normalize(a.name).replace(/\s+/g, '')) continue;
    if (!sameNums(c.album, a.name)) continue;
    if (/\s\/\s/.test(a.name) && !/\s\/\s/.test(c.album)) continue; // 二合一
    if (COMP.test(a.name) && !COMP.test(c.album)) continue;
    if (!isSingleCard(c) && (/ - Single$/i.test(a.name) || a.n <= 2)) continue;
    const s = dice(c.album, a.name.replace(/ - (EP|Single)$/i, ''));
    if (s >= MIN) list.push({ ...a, sf, s: +s.toFixed(2) });
  }
  // 同一張 collectionId 在多個店面：留第一個（TW 優先，與前台主店面一致）
  const seen = new Map(); for (const a of list.sort((p, q) => q.s - p.s || (q.sf === 'TW') - (p.sf === 'TW'))) if (!seen.has(a.cid)) seen.set(a.cid, a);
  const top = [...seen.values()].slice(0, 3);
  let row = null;
  for (const a of top) {
    const j = await it(`https://itunes.apple.com/lookup?id=${a.cid}&entity=song&limit=200&country=${a.sf.toLowerCase()}`);
    const tracks = appleTracks(j.results, a.cid);
    if (!tracks.length) continue;
    const why = ['artist-browse', 'dice', 'sim ' + a.s, 'storefront-' + a.sf];
    row = { ...r, pass: PASS, kvKey: c.kvKey, mapKey: c.mapKey, artist: c.artist, album: c.album, year: c.year, cls: 'review', how: 'artist-browse', why,
      best: { src: 'dice', sf: a.sf, cls: 'review', how: 'artist-browse', why, collectionId: a.cid, collectionName: a.name, artistName: a.artistName, appleYear: +String(a.release).slice(0, 4) || 0, release: String(a.release).slice(0, 10), copyright: a.copyright, viewUrl: a.viewUrl, nTracks: a.n, tracks } };
    break;
  }
  fs.appendFileSync(OUT, JSON.stringify(row || { kvKey: c.kvKey, pass: PASS, best: null, top: top.map(a => ({ cid: a.cid, name: a.name, s: a.s, sf: a.sf })) }) + '\n');
  n++; if (row) hit++;
  if (n % 25 === 0) { fs.writeFileSync(CACHE, JSON.stringify(cache)); console.log(`${n}/${todo.length} cards, hit ${hit}, it ${itCalls}, 403 ${it403}, ${Math.round((Date.now() - t0) / 60000)} min`); }
}
fs.writeFileSync(CACHE, JSON.stringify(cache));
console.log(`identify-dice finished: ${n} cards, hit ${hit}, it ${itCalls} (403 ${it403})`);
