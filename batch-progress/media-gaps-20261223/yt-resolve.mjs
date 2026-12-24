// 試聽缺口改掛 YouTube Music 官方專輯播放清單（12-23 店主：「確保所有專輯都能試聽 可以掛上yt音樂連結
// （照之前的方式 避免掛到live版之類的）」）。
//
// 「之前的方式」＝Worker /yt-music-link（2026-07-18 起）：搜 music.youtube.com，只收 YouTube Music 自動產生的
// OLAK 專輯播放清單（類型是 Album），盤名、藝人都要對上，標題帶 live／concert／sessions／interview／cover／tribute／
// karaoke／re-recorded／Taylor's Version 等「卡名沒有的版本字樣」一律不收；找不到才退「標題寫 Full Album、≥20 分鐘」的整張影片；
// 再從播放清單挑觀看數最高的一首當 highlight。
// 12-23 17:04～17:07 UTC 實測：從這台機器（GCP 美國出口）直接搜 music.youtube.com，前幾次有專輯結果，之後一律回降級版（只有影片、
// 連《Kind of Blue》都沒有專輯列）。不繞過，改成直接呼叫正式站 Worker 的 /yt-music-link（從 Cloudflare 搜，就是之前的方式本身；
// 結果快取 30 天，也替前台預熱）。間隔 2.5 秒、併發 ≤3；Worker 找到清單時算 highlight 會用 1 單位 YouTube Data API（videos.list）。
// Worker 的比對偏寬（二合一「A / B」、標題包含、CJK 頂部大卡片只驗藝人都會收），所以這支在本機再驗一層：
//   1. 盤名分級（同名／版本字樣／括號／並列語段／包含／前綴）、二合一（卡名沒有「 / 」）、版本字樣（Worker 的清單＋remix／instrumental／
//      acoustic／demo／精選字樣），藝人分級（含 artist-romanization 別名），類型 Album，年份；
//   2. 播放清單頁（www.youtube.com/playlist，gl=TW）讀曲目、時長、觀看數；同一清單有時整張被藏（版本不一，重試最多 3 次），
//      都藏住就記 tw-hidden（台灣不一定聽不到，前台播不出來會照舊提示，不會更糟）；
//   3. 曲目層級：過半曲名帶 Live／Remix／Demo… 而卡名沒有 → 送審；卡片有 Spotify 連結的，比對曲目重疊率（公開頁，不花 API 額度）；
//   4. 最紅那首：本機有曲目就照觀看數重挑（≥90 秒、不是 live／remix 等變體；店主 2026-11-05：試聽播該盤最紅的歌），
//      沒有就用 Worker 給的；oEmbed 確認可嵌入（401＝不能嵌入，換下一首）。
// cls：auto＝盤名同名／版本字樣差異、藝人對上、類型 Album、沒有任何旗標、年份差 ≤1 或曲目重疊 ≥0.7；其餘 review（送 judge＋反方審）；
// 找不到＝none。可續跑：每張卡一列 append 到 yt-resolve.jsonl。
// 用法：node yt-resolve.mjs [--limit=N] [--sample=N] [--only=子字串] [--conc=3] [--out=檔名]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalize, titleMatch, nameVariants, stripEdition } from '../spotify-fill-20261106/match.mjs';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const arg = (k, d) => { const m = process.argv.find(a => a.startsWith(`--${k}=`)); return m ? m.split('=').slice(1).join('=') : d; };
const LIMIT = +arg('limit', 0) || Infinity;
const ONLY = arg('only', '');
const CONC = Math.max(1, +arg('conc', 1));
const OUT = D + (arg('out', '') || 'yt-resolve.jsonl');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.trim()).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

// ── 目標卡 ──
const { loadGapSet, cardIdOf } = await import('./gapset.mjs');
const gapSet = loadGapSet(D);
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const statusText = fs.readFileSync(path.join(ROOT, 'card-preview-status.js'), 'utf8');
const fold = s => String(s).replace(/[\u2010-\u2015\u2212]/g, '-');
const disabled = new Set([...statusText.matchAll(/^\s*"(.*)": "disabled"/gm)].map(m => fold(JSON.parse('"' + m[1] + '"'))));
const ov = fs.existsSync(D + 'overrides.json') ? JSON.parse(fs.readFileSync(D + 'overrides.json', 'utf8')) : {};
// album_overrides 的文件 ID：各自 trim、小寫、斜線換連字號（12-23 審查：原本漏掉 23 張含斜線的固定卡）
const ovKeyOf = (a, b) => (String(a || '').trim() + '|' + String(b || '').trim()).toLowerCase().replace(/\//g, '-');
const pinnedOf = c => { const u = ov[ovKeyOf(c.artist, c.album)]?.url || ''; return /youtu\.?be|youtube\.com/i.test(u) ? u : ''; };
const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/artist-romanization.json'), 'utf8')).entries || {};
// 同一張卡可能有多列（重試），以最後一列為準。--retry-none：Worker 空結果只快取 15 分鐘，隔一陣子把「找不到」的再問一次（每張最多兩次）
const prior = new Map(); for (const r of readJsonl(OUT)) prior.set(r.kvKey, r);
const RETRY = process.argv.includes('--retry-none');
// --alias：還是「找不到」、藝人在 data/artist-romanization.json 有羅馬字寫法的卡（多半是日本爵士、三盲鼠），改用羅馬字藝人名再問 Worker 一次。
// 比對規則不變（yt-classify 用卡片原名＋同一份別名表比對），只是換查詢字串。
const ALIAS = process.argv.includes('--alias');
// --spname：還是找不到、卡片已連上 Spotify 而 Spotify 上的藝人名或盤名寫法不同（Charlie Parker → Charlie Parker Quintet、
// 今田勝カルテット → 今田　勝四重奏団）：改用 Spotify 的寫法再問一次 Worker（YouTube Music 與 Spotify 多半是同一份發行商資料）。比對規則不變。
const SPNAME = process.argv.includes('--spname');
const spAltOf = (artist, album, spId) => {
  const f = D + 'sp-pages/' + spId + '.json';
  if (!spId || !fs.existsSync(f)) return null;
  let p; try { p = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; }
  const names = (p.artists || []).map(a => a?.name).filter(Boolean);
  const qa = names.find(n => normalize(n) === normalize(artist)) || names[0] || artist, qb = p.name || album;
  return normalize(qa) === normalize(artist) && normalize(qb) === normalize(album) ? null : { artist: qa, album: qb };
};
// --short：還是找不到、盤名帶尾端括號或副標的卡（Love Can Be Found Anywhere (Even in a Guitar)、Harlem Bush Music - Taifa），
// 去掉括號／副標再問一次 Worker（YouTube Music 的盤名常沒有副標）。比對規則不變：yt-classify 仍拿卡片原盤名比，標題不同的一律送審。
const SHORT = process.argv.includes('--short');
const shortAlbumOf = album => {
  const a = String(album || '').trim();
  let s = a.replace(/\s*[(\[（【][^()\[\]（）【】]*[)\]）】]\s*$/, '').trim();
  if (s === a) {
    const d = a.match(/^(.+?)\s+[-–]\s+(.+)$/);
    if (d) s = d[1].trim();
    else {
      const c = a.match(/^([^:：]+?)\s*[:：]\s+(.+)$/);
      if (c) s = /^\S+$/.test(c[1].trim()) ? c[2].trim() : c[1].trim(); // 「作曲家: 作品」取作品；「主標: 副標」取主標
    }
  }
  return s && s !== a && normalize(s).length >= 3 ? s : null;
};
// --alt=<檔案>：手動指定的查詢寫法（kvKey → [{artist, album}, …]，依序問 Worker、問到有結果為止），給前幾輪（原名、重問、羅馬字、Spotify 寫法、去副標）
// 都找不到的卡（12-24 三盲鼠：藝人名去掉 Trio／Quintet 等編制字樣、日文盤名改羅馬字）。比對規則不變：yt-classify 照舊拿卡片原名比，換過寫法查的一律送審（alt-query）。
const ALT = arg('alt', '') ? JSON.parse(fs.readFileSync(path.resolve(D, arg('alt', '')), 'utf8')) : null;
const altSpecOf = k => (ALT?.[k] || []).map(x => `${x.artist} — ${x.album}`).join(' ｜ ');
// --redo=<檔案>：指定的 kvKey 一律重解（例：固定連結鍵修正後，含斜線的固定卡要用固定連結重算）
const REDO = new Set(arg('redo', '') ? JSON.parse(fs.readFileSync(path.resolve(D, arg('redo', '')), 'utf8')) : []);
const done = new Set([...prior.values()].filter(r => !r.err && !REDO.has(r.kvKey) && !(RETRY && r.cls === 'none' && !r.worker?.url && (r.attempt || 1) < 2)
  && !(ALIAS && r.cls === 'none' && !r.worker?.url && aliases[r.artist] && !r.aliasQuery && !r.spQuery)
  && !(SPNAME && r.cls === 'none' && !r.worker?.url && r.sp?.id && !r.spQuery && spAltOf(r.artist, r.album, r.sp.id))
  && !(SHORT && r.cls === 'none' && !r.worker?.url && !r.shortQuery && shortAlbumOf(r.album))
  && !(ALT?.[r.kvKey] && r.altTried !== altSpecOf(r.kvKey))).map(r => r.kvKey));
const targets = [];
for (const c of inv) {
  // 三盲鼠（disabled）重解時沿用原因：狀態改成 "youtube" 之後 gapset 會把它當一般缺口，tbm-disabled 旗標不能因此掉
  const reason = prior.get(c.kvKey)?.reason === 'disabled' ? 'disabled' : (gapSet.gapReason(c) || (disabled.has(fold(cardIdOf(c.artist, c.album))) ? 'disabled' : ''));
  if (!reason || done.has(c.kvKey)) continue;
  if (ONLY && !c.kvKey.includes(ONLY)) continue;
  targets.push({ c, reason });
}
const SAMPLE = +arg('sample', 0);
const todo = SAMPLE ? targets.filter((_, i) => i % Math.max(1, Math.floor(targets.length / SAMPLE)) === 0).slice(0, SAMPLE) : targets.slice(0, LIMIT);
console.log(`targets ${targets.length + done.size} (done ${done.size}), todo ${todo.length}`);
if (process.argv.includes('--count')) { const t = {}; for (const x of targets) t[x.reason] = (t[x.reason] || 0) + 1; console.log(t); process.exit(0); }

// ── Spotify 對照組（KV 現值；讀 KV 不花 Spotify 額度）──
const { kvBulk } = await import('./kv-bulk.mjs');
const { spAlbum } = await import('./sp-page.mjs');
const kv = await kvBulk(todo.map(x => x.c.kvKey));
const spIdOf = k => { const u = kv.get(k)?.spotifyUrl || ''; const m = u.match(/album\/([A-Za-z0-9]{22})/); return m ? m[1] : ''; };

// ── 節流：每個主機各自排隊，遇 429／403／5xx 拉長間隔並停 60 秒 ──
const GAP = { 'dip-vinyl-worker.kubinice06.workers.dev': 2500, 'www.youtube.com': 1500 };
const hosts = {};
let blocked = 0;
async function get(url, { tries = 4, okStatus = [200] } = {}) {
  const host = new URL(url).host;
  const base = GAP[host] || 1500;
  const h = hosts[host] || (hosts[host] = { next: 0, gap: base });
  let wait = 4000;
  for (let i = 0; i < tries; i++) {
    const now = Date.now(), at = Math.max(now, h.next); h.next = at + h.gap; if (at > now) await sleep(at - now);
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(60000), redirect: 'follow', headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' } });
      if (r.status === 429 || r.status >= 500) { blocked++; h.gap = Math.min(8000, Math.round(h.gap * 1.5)); h.next = Math.max(h.next, Date.now() + 60000); throw new Error('http ' + r.status); }
      const text = await r.text();
      if (h.gap > base) h.gap = Math.max(base, Math.round(h.gap * 0.95));
      return { status: r.status, text };
    } catch (e) { await sleep(wait); wait = Math.min(wait * 2, 60000); }
  }
  return { status: 0, text: '' };
}

// ── 候選：正式站 Worker /yt-music-link（之前的方式本身）──
const WORKER = 'https://dip-vinyl-worker.kubinice06.workers.dev';
async function workerLink(artist, album) {
  const { status, text } = await get(`${WORKER}/yt-music-link?artist=${encodeURIComponent(artist)}&album=${encodeURIComponent(album)}`);
  if (status !== 200) return null;
  try { return JSON.parse(text); } catch { return null; }
}

// ── 播放清單頁（gl=TW）：標題、曲目、被藏的曲數；整張被藏時重試（YouTube 回的版本不一）──
const yt = v => v?.simpleText || (v?.runs || []).map(r => r.text || '').join('') || v?.content || '';
const findDeep = (node, pred) => { let found = null; const visit = v => { if (found || !v || typeof v !== 'object') return; if (pred(v)) { found = v; return; } for (const c of Object.values(v)) visit(c); }; visit(node); return found; };
const parseDur = s => { const p = String(s || '').trim().split(':').map(Number); return p.length >= 2 && p.length <= 3 && p.every(Number.isFinite) ? p.reduce((a, b) => a * 60 + b, 0) : 0; };
const parseViews = s => { const m = String(s || '').replace(/,/g, '').match(/^([\d.]+)\s*([KMB])?/i); if (!m) return 0; return Math.round(+m[1] * ({ k: 1e3, m: 1e6, b: 1e9 }[String(m[2] || '').toLowerCase()] || 1)); };
function initialData(html) {
  const m = 'var ytInitialData = '; const s = html.indexOf(m); if (s < 0) return null;
  const e = html.indexOf(';</script>', s); if (e < 0) return null;
  try { return JSON.parse(html.slice(s + m.length, e)); } catch { return null; }
}
async function playlistOnce(list) {
  const { text } = await get(`https://www.youtube.com/playlist?list=${encodeURIComponent(list)}&hl=en&gl=TW`);
  const d = text ? initialData(text) : null;
  if (!d) return null;
  const hdr = d.header?.playlistHeaderRenderer || {};
  const title = yt(hdr.title) || d.metadata?.playlistMetadataRenderer?.title || '';
  const hiddenMsg = findDeep(d, v => v.messageRenderer && /unavailable videos? (?:is|are) hidden/i.test(yt(v.messageRenderer.text)));
  const hidden = hiddenMsg ? +((yt(hiddenMsg.messageRenderer.text).match(/(\d+)/) || [])[1] || 0) : 0;
  const tracks = [];
  const visit = n => {
    if (!n || typeof n !== 'object') return;
    if (n.lockupViewModel?.contentId && /VIDEO/.test(n.lockupViewModel.contentType || '')) {
      const l = n.lockupViewModel, md = l.metadata?.lockupMetadataViewModel || {};
      const rows = md.metadata?.contentMetadataViewModel?.metadataRows || [];
      const parts = rows.map(r => (r.metadataParts || []).map(p => p.text?.content || ''));
      let dur = '';
      for (const o of l.contentImage?.thumbnailViewModel?.overlays || []) for (const b of o.thumbnailBottomOverlayViewModel?.badges || []) dur = b.thumbnailBadgeViewModel?.text || dur;
      tracks.push({ id: l.contentId, title: md.title?.content || '', dur: parseDur(dur), channel: parts[0]?.[0] || '', views: parseViews(parts[1]?.[0] || '') });
      return;
    }
    if (n.playlistVideoRenderer?.videoId) { const v = n.playlistVideoRenderer; tracks.push({ id: v.videoId, title: yt(v.title), dur: +v.lengthSeconds || parseDur(yt(v.lengthText)), channel: yt(v.shortBylineText), views: parseViews(yt(v.videoInfo)) }); return; }
    for (const v of Object.values(n)) visit(v);
  };
  visit(d.contents);
  const seen = new Set();
  return { title, hidden, tracks: tracks.filter(t => !seen.has(t.id) && seen.add(t.id)) };
}
async function playlist(list) {
  let last = null;
  for (let i = 0; i < 2; i++) {
    const p = await playlistOnce(list);
    if (p) { last = p; if (p.tracks.length) return { ...p, tries: i + 1 }; }
  }
  return last ? { ...last, tries: 2 } : null;
}
// oEmbed：200＝存在且可嵌入；401＝不能嵌入；404＝下架／私人
async function oembed(videoId) {
  const { status, text } = await get(`https://www.youtube.com/oembed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + videoId)}&format=json`, { okStatus: [200, 401, 404] });
  if (status === 200) { try { const j = JSON.parse(text); return { ok: true, title: j.title || '', author: j.author_name || '' }; } catch { return { ok: true }; } }
  return { ok: false, status };
}

// ── 比對 ──
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
// Worker PLAYBACK_VERSION_FLAGS 全收，另加 remix／instrumental／acoustic／demo／精選字樣（規則 129：合輯不收）
const VERSION = [/\blive\b/i, /\bconcert\b/i, /\bsessions?\b/i, /\binterview\b/i, /\bpodcast\b/i, /\bcommentary\b/i, /\btrack[\s-]*by[\s-]*track\b/i, /\breaction\b/i, /\breview\b/i, /\bcovers?\b/i, /\btribute\b/i, /\bkaraoke\b/i, /\btransformed\b/i, /\btaylor['’]?s\s+version\b/i, /\bre-?record(?:ed|ing|ings)?\b/i,
  /\bremix(?:es|ed)?\b/i, /\binstrumentals?\b/i, /\bacoustic\b/i, /\bdemos?\b/i, /\bsped\s*up\b/i, /\bslowed\b/i, /\blullab(?:y|ies)\b/i, /\bgreatest\s+hits\b/i, /\bbest\s+of\b/i, /\bthe\s+best\b/i, /\banthology\b/i, /\bessentials?\b/i, /\bcollection\b/i, /\bhits\b/i, /\bhighlights\b/i, /\bselections?\b/i, /ベスト|精選|現場|演唱會|ライブ|라이브/];
const versionFlags = (cand, card) => VERSION.filter(re => re.test(cand) && !re.test(card)).map(re => String(re.source).replace(/\\[bs]|\(\?:|[()\\?*+]/g, '').slice(0, 18));
const dropParens = s => String(s || '').replace(/\s*[\(\[（【][^\)\]）】]*[\)\]）】]/g, ' ').replace(/\s+-\s+(single|ep)$/i, '').trim();
function titleLevel(card, cand) {
  const t = titleMatch(card, cand); if (t) return t; // exact／edition
  const a = normalize(dropParens(card)), b = normalize(dropParens(cand));
  if (a && a === b) return 'paren';
  for (const v of nameVariants(card)) if (v && (v === normalize(cand) || v === b)) return 'variant'; // 「中文 English」並列卡名任一段
  for (const v of nameVariants(cand)) if (v && (v === normalize(card) || v === a)) return 'variant';
  const A = normalize(stripEdition(card)), B = normalize(stripEdition(cand));
  if (A.length >= 4 && B.includes(A)) return 'contains';
  if (B.length >= 6 && A.startsWith(B)) return 'prefix';
  return '';
}
const splitArtists = s => String(s || '').split(/\s*(?:,|&|＆|\band\b|\bwith\b|\bfeat\.?|\bfeaturing\b|\bx\b|\/|、|•)\s*/i).map(normalize).filter(x => x.length >= 2);
function artistLevel(card, candText) {
  const vars = nameVariants(card, aliases);
  const whole = normalize(candText);
  if (!whole) return '';
  if (vars.has(whole)) return 'exact';
  const parts = splitArtists(candText);
  if (parts.some(p => vars.has(p))) return 'exact';
  for (const cp of splitArtists(card)) if (cp.length >= 3 && (parts.includes(cp) || whole === cp)) return 'exact';
  if (/^variousartists$/.test(whole)) return 'various';
  for (const v of vars) if (v.length >= 3 && (whole.includes(v) || (whole.length >= 3 && v.includes(whole)))) return 'contains';
  // 卡名去掉樂團編制字樣再比（Art Blakey and the Jazz Messengers → Art Blakey）
  const core = normalize(String(card).replace(/\s*(?:&|and)\s+(?:his|her|the)\s+.*$/i, '').replace(/\s+(?:trio|quartet|quintet|sextet|septet|octet|orchestra|big band|band|group|ensemble|all[- ]?stars)$/i, ''));
  if (core.length >= 3 && parts.some(p => p.includes(core) || core.includes(p))) return 'contains';
  return '';
}
const TYPE = /^(Album|EP|Single|アルバム|シングル|專輯|专辑|單曲|单曲|앨범|싱글)$/i;
function parseSubtitle(sub) {
  const parts = String(sub || '').split(/\s*[•·]\s*/).map(s => s.trim()).filter(Boolean);
  const type = TYPE.test(parts[0] || '') ? parts.shift() : '';
  const year = /^(19|20)\d\d$/.test(parts[parts.length - 1] || '') ? +parts.pop() : 0;
  return { type, artistText: parts.join(' • '), year };
}
const cleanTrack = s => normalize(stripEdition(dropParens(String(s || '').replace(/\s+-\s+(?:\d{4}\s+)?(?:remaster(?:ed)?|mono|stereo|single|album)\b.*$/i, ''))));
function overlap(ytTracks, spTracks) {
  const A = new Set(ytTracks.map(cleanTrack).filter(Boolean)), B = new Set((spTracks || []).map(cleanTrack).filter(Boolean));
  if (!A.size || !B.size) return null;
  let hit = 0; for (const x of B) if (A.has(x)) hit++;
  return +(hit / Math.min(A.size, B.size)).toFixed(2);
}
const VARIANT_TRACK = /\b(live|remix|demo|instrumental|karaoke|edit|version|acoustic|rehearsal|outtake|alternate|take \d)\b/i;
function rankHighlights(tracks, card) {
  const ok = tracks.filter(t => t.id && t.dur >= 60);
  const good = ok.filter(t => t.dur >= 90 && !(VARIANT_TRACK.test(t.title) && !VARIANT_TRACK.test(card)));
  const rest = (good.length ? ok.filter(t => !good.includes(t)) : ok);
  const byViews = a => a.slice().sort((x, y) => (y.views - x.views) || (tracks.indexOf(x) - tracks.indexOf(y)));
  return [...byViews(good), ...byViews(rest), ...tracks.filter(t => t.id && !ok.includes(t))];
}

const VARIANT_WORDS = /\b(live|remix|demo|instrumental|karaoke|rehearsal|outtake|alternate take)\b|ライブ|現場/i;
const inSp = (title, sp) => { if (!sp?.tracks?.length || !title) return null; const t = cleanTrack(title); return t ? sp.tracks.some(x => cleanTrack(x) === t) : null; };

async function resolveCard({ c, reason }) {
  const row = { kvKey: c.kvKey, mapKey: c.mapKey, artist: c.artist, album: c.album, year: +c.year || 0, reason, attempt: (prior.get(c.kvKey)?.attempt || 0) + 1, at: new Date().toISOString() };
  const spId = spIdOf(c.kvKey);
  let sp = null;
  if (spId) { const p = await spAlbum(spId, { needTracks: true }); if (p && !p.gone) sp = { id: spId, name: p.name, year: p.year, n: p.n, tracks: p.tracks || [] }; }
  if (sp) row.sp = { id: sp.id, name: sp.name, year: sp.year, n: sp.n, tracks: sp.tracks.slice(0, 20) };

  const pinned = pinnedOf(c);
  const alt = SPNAME && sp ? spAltOf(c.artist, c.album, sp.id) : null;
  const qArtist = alt ? alt.artist : ALIAS && aliases[c.artist] ? aliases[c.artist] : c.artist;
  const shortAlb = SHORT && !alt ? shortAlbumOf(c.album) : null;
  const qAlbum = alt ? alt.album : shortAlb || c.album;
  if (alt) row.spQuery = `${alt.artist} — ${alt.album}`;
  else if (qArtist !== c.artist) row.aliasQuery = qArtist;
  if (shortAlb) row.shortQuery = shortAlb;
  let w;
  if (ALT?.[c.kvKey]) {
    delete row.aliasQuery; delete row.spQuery; delete row.shortQuery;
    row.altTried = altSpecOf(c.kvKey);
    for (const m of ALT[c.kvKey]) { w = await workerLink(m.artist, m.album); row.altQuery = `${m.artist} — ${m.album}`; if (w === null || w.url) break; }
  } else w = await workerLink(qArtist, qAlbum);
  if (w === null) { row.err = 'worker'; return row; }
  row.worker = w.url ? { url: w.url, source: w.source, title: w.matchedTitle || '', artist: w.matchedArtist || '', highlight: w.highlight || null } : {};

  let list = '', video = '', src = '', title = '', meta = { type: '', artistText: '', year: 0 }, hlCand = w.highlight || null;
  if (pinned) {
    const u = new URL(pinned);
    list = u.searchParams.get('list') || '';
    video = list ? '' : (u.searchParams.get('v') || (/youtu\.be$/i.test(u.hostname) ? u.pathname.slice(1) : ''));
    src = list ? 'pinned-list' : 'pinned-video';
    if (list && w.playlistId === list) { title = w.matchedTitle || ''; meta = parseSubtitle(w.matchedArtist); }
    else hlCand = null; // Worker 找到的是別張（或沒找到）：最紅那首另算
    row.pinned = pinned;
  } else if (w.playlistId) { list = w.playlistId; src = 'worker-album'; title = w.matchedTitle || ''; meta = parseSubtitle(w.matchedArtist); }
  else if (w.source === 'youtube-full-album' && w.url) { video = new URL(w.url).searchParams.get('v') || ''; src = 'worker-full-album'; title = w.matchedTitle || ''; meta = { type: 'video', artistText: '', year: 0 }; }
  if (!list && !video) { row.cls = 'none'; return row; }

  const flags = [];
  // 最紅那首的候選：Worker（YouTube Data API 依觀看數排序）優先；沒有、或是 live／remix 等變體，才讀播放清單頁重挑（本機讀常被藏，讀不到就算了）
  let tracks = [], plTitle = '';
  const needPage = list && (!hlCand?.videoId || (VARIANT_WORDS.test(hlCand.title || '') && !VARIANT_WORDS.test(c.album)) || (src === 'pinned-list' && !title));
  if (needPage) {
    const pl = await playlist(list);
    if (pl) { tracks = pl.tracks; plTitle = pl.title.replace(/^(Album|EP|Single|專輯|アルバム)\s*-\s*/i, ''); row.page = { n: tracks.length, hidden: pl.hidden, tries: pl.tries }; }
  }
  if (!title && plTitle) title = plTitle;
  const order = [];
  if (hlCand?.videoId && !(VARIANT_WORDS.test(hlCand.title || '') && !VARIANT_WORDS.test(c.album) && tracks.length)) order.push({ id: hlCand.videoId, title: hlCand.title || '', dur: +hlCand.duration || 0, views: +hlCand.views || 0, from: src === 'worker-full-album' ? 'video' : 'worker' });
  for (const t of rankHighlights(tracks, c.album)) if (!order.some(o => o.id === t.id)) order.push({ ...t, from: 'page' });
  if (video && !order.length) order.push({ id: video, title, dur: 0, views: 0, from: 'video' });
  let hl = null;
  for (const t of order.slice(0, 3)) {
    const oe = await oembed(t.id);
    if (oe.ok) { hl = { videoId: t.id, title: t.title || oe.title || '', duration: t.dur, views: t.views, author: oe.author || '', from: t.from }; if (!title && video) title = oe.title || ''; break; }
    (row.dropped ||= []).push({ id: t.id, why: 'oembed ' + oe.status });
  }
  if (!hl && video) { row.cls = 'none'; row.why = ['video-not-embeddable']; return row; }
  if (!hl) flags.push('highlight-none'); // 播放清單本身仍可從第一首播

  // 盤名／藝人／版本
  const tl = title ? titleLevel(c.album, title) : (src.startsWith('pinned') ? 'pinned' : '');
  if (!tl) flags.push('title-differs');
  else if (!['exact', 'edition', 'pinned'].includes(tl) && !src.startsWith('pinned')) flags.push('title-' + tl); // 固定連結的影片標題本來就比盤名長，只看完全對不上
  if (/\s\/\s/.test(title) && !/\s\/\s/.test(c.album)) flags.push('twofer');
  for (const f of versionFlags(title.replace(/\bfull[\s-]*album\b/ig, ''), c.album)) flags.push('yt-adds-' + f);
  let al = '';
  const authorCore = (hl?.author || '').replace(/\s+-\s+Topic$/i, '');
  if (meta.artistText) al = artistLevel(c.artist, meta.artistText);
  if (!al && authorCore) al = artistLevel(c.artist, authorCore) ? 'channel' : '';
  if (!al && src === 'worker-full-album' && title) al = artistLevel(c.artist, title.split(/\s+[-–—|:]\s+/)[0]) ? 'video-title' : '';
  if (!al && !src.startsWith('pinned')) flags.push(CJK.test(c.artist) ? 'artist-romanized?' : 'artist-differs');
  else if (al && !['exact', 'channel'].includes(al)) flags.push('artist-' + al);
  if (meta.type && /^(EP|Single|シングル|單曲|单曲|싱글)$/i.test(meta.type) && !/\b(ep|single)\b|シングル|單曲/i.test(c.album)) flags.push('type-' + meta.type.toLowerCase());
  if (meta.year && row.year && Math.abs(meta.year - row.year) > 1) flags.push('year-gap-' + (meta.year - row.year));
  if (hl && VARIANT_WORDS.test(hl.title) && !VARIANT_WORDS.test(c.album)) flags.push('highlight-variant');
  if (hl && list && hl.author && !/\s-\s+Topic$/i.test(hl.author) && !artistLevel(c.artist, hl.author)) flags.push('highlight-uploader-' + hl.author.slice(0, 30));
  if (hl && list && /^various artists/i.test(authorCore) && !/various/i.test(c.artist)) flags.push('highlight-various');
  const hlIn = hl && src !== 'worker-full-album' && src !== 'pinned-video' ? inSp(hl.title, sp) : null;
  if (hlIn === false && sp.n && sp.n <= 20) flags.push('highlight-not-on-spotify-album');
  if (src === 'worker-full-album') flags.push('full-album-video');

  row.found = {
    src, list, video, url: list ? `https://music.youtube.com/playlist?list=${list}` : `https://music.youtube.com/watch?v=${video}`,
    title, artistText: meta.artistText || authorCore, year: meta.year, type: meta.type, tl, al, hlInSp: hlIn,
    tracks: tracks.slice(0, 30).map(t => ({ title: t.title, dur: t.dur, views: t.views })),
    highlight: hl,
  };
  const strongYear = !meta.year || !row.year || Math.abs(meta.year - row.year) <= 1;
  const auto = src === 'worker-album' && ['exact', 'edition'].includes(tl) && al === 'exact' && /^(Album|アルバム|專輯|专辑|앨범)$/i.test(meta.type) && !flags.length && (strongYear || hlIn === true);
  // 固定連結（2026-07-22 店主批次覆核過）：只要沒有新旗標（highlight-none 不算：清單照樣從第一首播）就直接收
  const pinnedOk = src.startsWith('pinned') && flags.every(f => f === 'highlight-none');
  row.cls = auto || pinnedOk ? 'auto' : 'review';
  row.why = flags;
  return row;
}

let n = 0, found = 0, auto = 0, errs = 0; const t0 = Date.now();
const queue = todo.slice();
async function worker() {
  while (queue.length) {
    const x = queue.shift();
    let row;
    try { row = await resolveCard(x); } catch (e) { row = { kvKey: x.c.kvKey, err: String(e?.message || e).slice(0, 200) }; }
    fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
    n++; if (row.found) found++; if (row.cls === 'auto') auto++; if (row.err) errs++;
    if (n % 20 === 0) console.log(`${n}/${todo.length} found ${found} auto ${auto} err ${errs} blocked ${blocked} ${Math.round((Date.now() - t0) / 60000)} min`);
  }
}
await Promise.all(Array.from({ length: CONC }, worker));
console.log(`yt-resolve finished: ${n} cards, found ${found}, auto ${auto}, err ${errs}, blocked ${blocked}, ${Math.round((Date.now() - t0) / 60000)} min`);
