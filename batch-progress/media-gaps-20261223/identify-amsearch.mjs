// 試聽缺口第六條路（12-23 約 09:22 UTC 起寫）：Apple Music 網頁版搜尋（music.apple.com/{sf}/search?term=）。
// iTunes Search API 對日韓藝人回羅馬拼音、排序也常把別的藝人頂上來（山口百恵 → 第一名是 Miyuki Nakajima），
// 網頁版搜尋是伺服器端渲染（serialized-server-data），專輯結果帶在地盤名與在地藝人名：
//   山口百恵《曼珠沙華》→「二十才の記念碑 曼珠沙華」（1536753405，1978 年原盤的正式全名）。
// 做法：缺口卡（狀態檔 unavailable，或 YT 固定卡在新播放器下仍靜音），沒在審、沒通過、其他新路徑沒命中的
//   → 搜「藝人 盤名」（店面：假名→JP、韓文→KR、漢字→TW/JP/HK、西里爾等→當地＋US、拉丁→US）
//   → 專輯結果裡藝人吻合（在地名、別名表、合作名拆開任一相符）且盤名 exact／edition／paren／contains（卡名是 Apple 盤名的一段）
//   → iTunes lookup 取曲目與試聽 → 一律送審（why 帶 amsearch；contains 另標 title-contains）。
// 可續跑：每張卡 append 一列到 identify-amsearch.jsonl。
// 用法：node identify-amsearch.mjs [--scope=nonlatin|latin|all]（預設 nonlatin）　跑完：node identify-amsearch.mjs --merge
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, OTHER_WORK, nameVariants } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = process.env.AMS_OUT ? path.resolve(process.env.AMS_OUT) : D + 'identify-amsearch.jsonl'; // 抽樣測試另寫一檔，免得和正式跑的程序同時 append
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];

if (process.argv.includes('--merge')) {
  const { mergeRows } = await import('./merge-rows.mjs');
  console.log('amsearch', mergeRows(D, readJsonl(OUT).filter(r => r.row).map(r => r.row), { dry: process.argv.includes('--dry') }));
  process.exit(0);
}

const SCOPE = (process.argv.find(a => a.startsWith('--scope=')) || '--scope=nonlatin').slice(8);
// --classical：只跑古典卡（iTunes API 對古典的盤名／演奏者搜尋特別弱，網頁版搜尋有作品與演奏者欄）
const CLASSICAL_ONLY = process.argv.includes('--classical');
const { isClassical } = await import('./pv-risk.mjs');
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const KANA = /[\u3040-\u30ff]/, HANGUL = /[\uac00-\ud7af]/;
const OTHER_SCRIPTS = [[/[\u0400-\u04ff]/, 'RU'], [/[\u0370-\u03ff]/, 'GR'], [/[\u0590-\u05ff]/, 'IL'], [/[\u0600-\u06ff]/, 'EG'], [/[\u0e00-\u0e7f]/, 'TH']];
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
// 缺口卡判定改用 gapset.mjs（12-23 10:44 UTC）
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
// 其他新路徑已有候選的卡不重找（第二輪 v3 還在跑、羅馬拼音橋接已命中）
// 12-23 10:44 UTC（漏洞稽核 state-amsearch-otherhit-ignores-verdict）：只算候選還活著的（沒被否決）。舊版只要有列就跳過，
// 候選被否決後羅馬拼音、第二輪都不會再找，網頁搜尋是最後一條路卻被擋（傅聰《Mazurkas》、渡辺貞夫）。
const isRej = (k, cid) => !!cid && (rejectedCid.get(k)?.has(String(cid)) || false);
const otherHit = new Set();
for (const r of readJsonl(D + 'identify-romaji.jsonl')) if (r.row?.best && !isRej(r.kvKey, r.row.best.collectionId)) otherHit.add(r.kvKey);
for (const g of readJsonl(D + 'identify-artist2.jsonl')) for (const r of g.rows || []) if (r?.kvKey && !isRej(r.kvKey, r.best?.collectionId)) otherHit.add(r.kvKey);
const prevOut = readJsonl(OUT);
// 網頁搜尋自己找到、後來被否決的卡也重找（exclude 會排掉那張）
const lastAms = new Map(); for (const r of prevOut) if (!r.err) lastAms.set(r.kvKey, r.row?.best?.collectionId || '');
const done = new Set([...lastAms].filter(([k, cid]) => !isRej(k, cid)).map(([k]) => k));
const nonLatin = c => CJK.test(c.artist + c.album) || OTHER_SCRIPTS.some(([re]) => re.test(c.artist + c.album));
const todo = [];
for (const c of inv) {
  if (process.env.ONLY && !process.env.ONLY.split(',').some(x => c.kvKey.includes(x))) continue; // 測試用
  if (done.has(c.kvKey) || pending.has(c.kvKey) || otherHit.has(c.kvKey)) continue;
  if (verdicts[c.kvKey]?.verdict === 'accept') continue;
  if (!gapSet.isGap(c)) continue;
  const nl = nonLatin(c);
  if (CLASSICAL_ONLY && !isClassical(c.artist, c.album)) continue;
  if (SCOPE === 'nonlatin' && !nl) continue;
  if (SCOPE === 'latin' && nl) continue;
  todo.push(c);
}
// --sample=N：等距抽 N 張（量命中率用）
const SAMPLE = +((process.argv.find(a => a.startsWith('--sample=')) || '').slice(9)) || 0;
if (SAMPLE && todo.length > SAMPLE) { const step = todo.length / SAMPLE; const pick = Array.from({ length: SAMPLE }, (_, i) => todo[Math.floor(i * step)]); todo.length = 0; todo.push(...pick); }
console.log(`scope ${SCOPE}: cards ${todo.length}, done ${done.size}`);
if (process.argv.includes('--count')) { const t = {}; for (const c of todo) { const r = gapSet.gapReason(c) + (lastAms.has(c.kvKey) ? '+retry' : ''); t[r] = (t[r] || 0) + 1; } console.log(t); process.exit(0); }

let itNext = 0, amNext = 0, it403 = 0, itCalls = 0, amCalls = 0, amErr = 0;
async function it(url) {
  for (let i = 0; i < 6; i++) {
    const now = Date.now(), at = Math.max(now, itNext); itNext = at + 1200; if (at > now) await sleep(at - now);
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
// 搜尋頁 → 專輯結果 [{id, title, artist, n}]；失敗回 null
async function amSearch(sf, term) {
  for (let i = 0; i < 4; i++) {
    const now = Date.now(), at = Math.max(now, amNext); amNext = at + 2000; if (at > now) await sleep(at - now);
    try {
      amCalls++;
      const r = await fetch(`https://music.apple.com/${sf.toLowerCase()}/search?term=${encodeURIComponent(term)}`, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } });
      if (r.status === 404) return [];
      if (r.status === 403 || r.status === 429 || r.status >= 500) { amErr++; amNext = Math.max(amNext, Date.now() + 30000); throw new Error('http ' + r.status); }
      if (!r.ok) throw new Error('http ' + r.status);
      const h = await r.text();
      const m = h.match(/<script type="application\/json" id="serialized-server-data">([\s\S]*?)<\/script>/);
      if (!m) throw new Error('no serialized-server-data');
      const d = JSON.parse(m[1]);
      const out = new Map();
      for (const s of d?.data?.[0]?.data?.sections || []) for (const x of s.items || []) {
        const cd = x.contentDescriptor || {};
        if (cd.kind !== 'album') continue;
        const id = String(cd.identifiers?.storeAdamID || ''); if (!id) continue;
        const title = x.titleLinks?.[0]?.title || x.title || '';
        let artist = (x.subtitleLinks || []).map(y => y.title).filter(Boolean).join(', ');
        if (!artist && x.subtitle) artist = String(x.subtitle).split(' · ').slice(1).join(' · ');
        const p = out.get(id) || {};
        out.set(id, { id, title: p.title || title, artist: p.artist || artist, n: p.n || x.trackCount || 0 });
      }
      return [...out.values()].filter(x => x.title);
    } catch { await sleep(3000 * (i + 1)); }
  }
  return null;
}
const base = x => normalize(String(x || '').replace(/\s*[\(\[（【][^\)\]）】]*[\)\]）】]/g, ' ').replace(/\s+-\s+(single|ep)$/i, ''));
const GENERIC = /^(the)?(greatesthits|bestof|best|live|anthology|collection|hits|essential|essentials|gold|singles|demos?|selftitled|untitled|ep|album|lp|vol\d*|volume\d*)$/;
function tmatch(cardAlbum, name) {
  const t = titleMatch(cardAlbum, name); if (t) return t;
  if (OTHER_WORK.test(name) && !OTHER_WORK.test(cardAlbum)) return '';
  const a = base(cardAlbum), b = base(name);
  if (a && b && a === b && !GENERIC.test(a)) return 'paren';
  // 卡名只是 Apple 盤名的一段（正式全名、副標）：中日韓 ≥2 字、拉丁 ≥6 字才算，一律標 title-contains 送審
  if (a && b && b.includes(a) && a.length >= (CJK.test(cardAlbum) ? 2 : 6) && !GENERIC.test(a)) return 'contains';
  return '';
}
const RANK = { exact: 0, edition: 1, paren: 2, prefix: 3, contains: 4 };
const ENS_SUFFIX = /(トリオ|カルテット|クインテット|セクステット|オーケストラ|ビッグバンド|バンド|trio|quartet|quintet|sextet|orchestra|bigband|band|ensemble|group)$/;
const ITAIJI = { '濱': '浜', '邊': '辺', '邉': '辺', '齋': '斎', '齊': '斉', '髙': '高', '﨑': '崎', '德': '徳', '澤': '沢', '櫻': '桜', '廣': '広', '國': '国', '藝': '芸', '龍': '竜', '嶋': '島', '學': '学', '眞': '真', '惠': '恵', '圓': '円', '實': '実' };
const itaiji = s => String(s).replace(/[濱邊邉齋齊髙﨑德澤櫻廣國藝龍嶋學眞惠圓實]/g, ch => ITAIJI[ch] || ch);
const SEP = /\s*(?:,|，|、|&|＆|\/|\bfeat\.?|\bfeaturing\b)\s*/i; // 不拆 and／with／x（Earth, Wind & Fire 已經會被拆，再多拆只會放進雜訊）
const yearOf = s => +String(s || '').slice(0, 4) || 0;
const appleTracks = (results, cid) => (results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === String(cid) && x.previewUrl)
  .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
  .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));

let n = 0, hit = 0;
for (const c of todo) {
  const text = c.artist + ' ' + c.album;
  const other = OTHER_SCRIPTS.find(([re]) => re.test(text));
  const sfs = KANA.test(text) ? ['JP'] : HANGUL.test(text) ? ['KR'] : CJK.test(text) ? ['TW', 'JP', 'HK'] : other ? [other[1], 'US'] : ['US'];
  const r0 = idf.get(c.kvKey);
  const exclude = new Set([r0?.best?.collectionId, map[c.mapKey]?.status !== 'matched' && map[c.mapKey]?.collectionId, ...(rejectedCid.get(c.kvKey) || [])].filter(Boolean).map(String));
  const names = new Set([...nameVariants(c.artist, aliases), ...String(c.artist).split(SEP).filter(p => normalize(p).length >= (CJK.test(p) ? 2 : 4)).flatMap(p => [...nameVariants(p, aliases)])]);
  // 12-23 10:44 UTC（漏洞稽核 pv-selection-amsearch-artist-filter）：卡片藝人帶編制字尾（秋吉敏子トリオ → Apple 列「秋吉敏子」）、
  // 異體字（濱瀬／浜瀬）也算同一人
  for (const n of [...names]) { const t = n.replace(ENS_SUFFIX, ''); if (t && t !== n && t.length >= (CJK.test(t) ? 2 : 4)) names.add(t); }
  for (const n of [...names]) names.add(itaiji(n));
  const artistOk = a => { const s = String(a || ''); return [s, ...s.split(SEP)].some(p => { const q = normalize(p); return names.has(q) || names.has(itaiji(q)); }); };
  const out = { kvKey: c.kvKey, artist: c.artist, album: c.album, year: c.year, tried: [], row: null, err: '' };
  let errs = 0;
  search: for (const sf of sfs) {
    const term = `${c.artist} ${String(c.album).replace(/\s*[\(\[（][^\)\]）]*[\)\]）]\s*/g, ' ').trim()}`.trim();
    const res = await amSearch(sf, term);
    if (!res) { errs++; out.tried.push({ sf, err: 'search' }); continue; }
    const cand = res.filter(x => !exclude.has(x.id) && artistOk(x.artist))
      .map(x => ({ x, tm: tmatch(c.album, x.title) })).filter(h => h.tm)
      .sort((p, q) => (RANK[p.tm.split('+')[0]] ?? 5) - (RANK[q.tm.split('+')[0]] ?? 5));
    out.tried.push({ sf, albums: res.slice(0, 12).map(x => `${x.id}|${x.artist}|${x.title}`), cand: cand.map(h => h.x.id + ':' + h.tm) });
    for (const { x, tm } of cand.slice(0, 3)) {
      // 搜尋到的店面查不到曲目或沒有試聽時，換 JP／TW／KR／US 再查（難波弘之《Sense of Wonder》TW 0 軌、JP 11/11；Epik High KR 沒試聽、TW 有）
      let tl, col, tracks = [], lsf = sf;
      for (const s2 of [...new Set([sf, 'JP', 'TW', 'KR', 'US'])]) {
        tl = await it(`https://itunes.apple.com/lookup?id=${x.id}&country=${s2}&entity=song&limit=200`);
        if (tl?.__error) { errs++; continue; }
        col = (tl?.results || []).find(y => y.wrapperType === 'collection' && String(y.collectionId) === x.id);
        tracks = appleTracks(tl?.results, x.id);
        lsf = s2;
        if (col && tracks.length) break;
      }
      if (!col || !tracks.length) { out.tried.push({ sf, cid: x.id, note: col ? 'no-previews' : 'no-lookup' }); continue; }
      if ((col.trackCount || 0) <= 3 && !/single|ep\b/i.test(c.album)) { out.tried.push({ sf, cid: x.id, note: 'single ' + col.trackCount }); continue; }
      const why = ['amsearch', 'title-' + tm, 'storefront-' + lsf];
      if (c.year && yearOf(col.releaseDate) && yearOf(col.releaseDate) < c.year - 1) why.push(`year ${yearOf(col.releaseDate)}<${c.year}`);
      if (normalize(x.artist) !== normalize(c.artist)) why.push('artist-variant');
      if ((col.trackCount || 0) <= 6) why.push('short-' + col.trackCount);
      const best = { src: 'amsearch', sf: lsf, cls: 'review', how: 'artist-browse', why, collectionId: x.id, collectionName: x.title, apiName: col.collectionName,
        artistName: x.artist || col.artistName, appleYear: yearOf(col.releaseDate), release: String(col.releaseDate || '').slice(0, 10), copyright: col.copyright || '',
        viewUrl: col.collectionViewUrl, nTracks: col.trackCount, tracks, rows: [] };
      out.row = { kvKey: c.kvKey, mapKey: c.mapKey, artist: c.artist, album: c.album, year: c.year, lang: r0?.lang || '', needPreview: true,
        needSpotify: r0?.needSpotify ?? (c.spotify !== 'url'), preview: c.preview, spotify: c.spotify, cls: 'review', how: 'artist-browse', why, best, cands: (r0?.cands || []).slice(0, 4) };
      hit++;
      break search;
    }
  }
  if (errs && !out.row) out.err = 'api';
  fs.appendFileSync(OUT, JSON.stringify(out) + '\n');
  if (++n % 10 === 0) console.log(`${n}/${todo.length} hit ${hit} | web ${amCalls} (err ${amErr}) itunes ${itCalls} (403 ${it403})`);
}
console.log(`identify-amsearch finished (${SCOPE}): ${n} cards, hit ${hit}, web ${amCalls} (err ${amErr}), itunes ${itCalls} (403 ${it403})`);
