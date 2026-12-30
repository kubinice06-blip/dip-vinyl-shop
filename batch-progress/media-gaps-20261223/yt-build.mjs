// 建 YouTube 試聽索引＋同步狀態檔（2026-12-23 店主：「確保所有專輯都能試聽 可以掛上yt音樂連結」）。
//   收：yt-classify 判 auto 的列＋送審後 yt-verdicts.json 判 accept 的列；Apple 索引已有的卡不收（Apple 優先）。
//   出：data/youtube-preview-runtime-v1.json  { version:1, generatedAt, entries:{ appleAudioKey: [清單ID, 最紅那首ID, 秒數, 曲名] } }
//       秒數＝播放器隨機取 30 秒的範圍；擴充版整張影片（yt-verdicts 的 cap）存「影片長度×cap」，只在前段取；
//       擴充版清單的最紅那首是加收曲（yt-verdicts 的 hl:"first"）就不存那首，從第一首播。
//       card-preview-status.js：收進索引、沒有固定連結的卡標 "youtube"（原本 unavailable／disabled 的改值，沒有狀態行的補一行）；
//       之前標 youtube、這次不在索引的改回 unavailable。
//   "youtube"＝Apple 沒有、播放器改播覆核過的 YouTube；首頁照常顯示試聽鈕，對戰／Roguelike 跳過（iOS iframe 音量控不了）。
// pv-apply.mjs 每次從分岔點重建狀態檔，所以它最後也會呼叫 applyYoutubeStatuses()（只同步狀態、不重建索引）。
// 用法：node yt-build.mjs [--dry]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = path.join(ROOT, 'data/youtube-preview-runtime-v1.json');
const STATUS = path.join(ROOT, 'card-preview-status.js');
const cardIdOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
// album_overrides 的文件 ID（overrides.json 的鍵）：各自 trim 後小寫、斜線換連字號（12-23 審查：直接拼 artist|album 會漏掉 23 張含斜線的固定卡）
const ovKeyOf = (a, b) => (String(a || '').trim() + '|' + String(b || '').trim()).toLowerCase().replace(/\//g, '-');
// 轉成 "youtube" 之前那張卡原本的狀態（unavailable／disabled／沒有狀態行＝null）；退回時照原樣還原（三盲鼠不會被退成 unavailable）
const PREV = D + 'yt-status-prev.json';

function previewNormalizer() {
  const src = fs.readFileSync(path.join(ROOT, 'dip-player.js'), 'utf8');
  const m = src.match(/function normalizePreviewText\([\s\S]*?\n  \}/);
  if (!m) throw new Error('dip-player.js 找不到 normalizePreviewText');
  return vm.runInNewContext(`(${m[0]})`);
}
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));

// 狀態檔同步：ids＝應標 youtube 的卡（card id）。其餘標 youtube 的行：Apple 索引已有那張就整行拿掉（Apple 優先、
// 試聽鈕照常顯示），沒有就改回 unavailable。保留原排版，只動值、刪行或在結尾前補行。
export function applyYoutubeStatuses(ids, { dry = false } = {}) {
  const raw = fs.readFileSync(STATUS, 'utf8');
  const lines = raw.split('\n');
  const want = new Set(ids);
  const seen = new Set();
  const norm = previewNormalizer();
  const apple = readJson(path.join(ROOT, 'data/apple-audio-runtime-v1.json')).entries || {};
  const keyOfId = new Map(readJson(D + 'inventory.json').map(c => [cardIdOf(c.artist, c.album), c.mapKey]));
  const prev = fs.existsSync(PREV) ? readJson(PREV) : {};
  const prevOut = { ...prev };
  const appleHas = id => { const k = keyOfId.get(id) || (i => i < 0 ? '' : norm(id.slice(0, i)) + '\u0000' + norm(id.slice(i + 1)))(id.indexOf('|')); return !!(k && apple[k]); };
  let changed = 0, reverted = 0, added = 0, dropped = 0;
  const out = lines.flatMap(l => {
    const m = l.match(/^(\s*)("(?:[^"\\]|\\.)*")(\s*:\s*)"(unavailable|disabled|youtube)"(,?)\s*$/);
    if (!m) return [l];
    const id = JSON.parse(m[2]);
    seen.add(id);
    if (want.has(id) && m[4] !== 'youtube') { changed++; prevOut[id] = m[4]; return [`${m[1]}${m[2]}${m[3]}"youtube"${m[5]}`]; }
    if (!want.has(id) && m[4] === 'youtube') {
      const was = id in prev ? prev[id] : 'unavailable';
      delete prevOut[id];
      if (appleHas(id) || was === null) { dropped++; return []; }   // Apple 配上了／原本就沒有狀態行
      reverted++; return [`${m[1]}${m[2]}${m[3]}"${was === 'disabled' ? 'disabled' : 'unavailable'}"${m[5]}`];
    }
    return [l];
  });
  const end = out.findIndex(l => /^\}\);\s*$/.test(l));
  if (end < 0) throw new Error('card-preview-status.js 結尾不是「});」，不寫入');
  const extra = [...want].filter(id => !seen.has(id)).sort().map(id => { if (!(id in prevOut)) prevOut[id] = null; return `  ${JSON.stringify(id)}: "youtube",`; });
  added = extra.length;
  out.splice(end, 0, ...extra);
  const text = out.join('\n');
  const box = { window: {} }; vm.runInNewContext(text, box);
  const st = box.window.DipPreviewStatus || {};
  const bad = [...want].filter(id => st[id] !== 'youtube');
  if (bad.length) throw new Error('youtube 狀態沒寫上：' + bad.slice(0, 3).join(', '));
  if (!dry && text !== raw) fs.writeFileSync(STATUS, text);
  if (!dry) fs.writeFileSync(PREV, JSON.stringify(Object.fromEntries(Object.keys(prevOut).sort().map(k => [k, prevOut[k]])), null, 1) + '\n');
  return { changed, reverted, dropped, added, total: Object.values(st).filter(v => v === 'youtube').length };
}

// Apple 索引已有的卡從 YouTube 索引拿掉（pv-apply 用；Apple 優先——播放器的 Apple 索引若一時沒載完，也不會先播到 YouTube）
export function pruneYoutubeMap({ dry = false } = {}) {
  if (!fs.existsSync(OUT)) return { pruned: 0 };
  const doc = readJson(OUT);
  const apple = readJson(path.join(ROOT, 'data/apple-audio-runtime-v1.json')).entries || {};
  const gone = Object.keys(doc.entries || {}).filter(k => apple[k]);
  if (gone.length && !dry) { for (const k of gone) delete doc.entries[k]; fs.writeFileSync(OUT, JSON.stringify(doc) + '\n'); }
  return { pruned: gone.length };
}

// 從已建好的索引反推應標 youtube 的卡（pv-apply 用；不重建索引）
export function statusIdsFromMap() {
  if (!fs.existsSync(OUT)) return [];
  const map = readJson(OUT).entries || {};
  const inv = readJson(D + 'inventory.json');
  const ov = fs.existsSync(D + 'overrides.json') ? readJson(D + 'overrides.json') : {};
  const norm = previewNormalizer();
  const apple = readJson(path.join(ROOT, 'data/apple-audio-runtime-v1.json')).entries || {};
  const ids = [];
  for (const c of inv) {
    const key = norm(c.artist) + '\u0000' + norm(c.album);
    if (!map[key] || apple[key]) continue;
    if (/youtu\.?be|youtube\.com/i.test(ov[ovKeyOf(c.artist, c.album)]?.url || '')) continue; // 固定連結卡走 album_overrides，不需要狀態行
    ids.push(cardIdOf(c.artist, c.album));
  }
  return ids;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const DRY = process.argv.includes('--dry');
  const { loadClassified } = await import('./yt-classify.mjs');
  const stale = [];
  // 只收 inventory 現有的卡：改名或下架後舊名的解析列不再進索引（否則留下對不到卡的舊鍵；程式碼審查 consumers-7）
  const invKeys = new Set(readJson(D + 'inventory.json').map(c => c.kvKey));
  const rows = loadClassified().filter(r => invKeys.has(r.kvKey) || (stale.push(r.kvKey), false));
  const verdicts = fs.existsSync(D + 'yt-verdicts.json') ? readJson(D + 'yt-verdicts.json') : {};
  const norm = previewNormalizer();
  const apple = readJson(path.join(ROOT, 'data/apple-audio-runtime-v1.json')).entries || {};
  const ov = fs.existsSync(D + 'overrides.json') ? readJson(D + 'overrides.json') : {};
  const entries = {};
  const stats = { auto: 0, reviewAccepted: 0, reviewRejected: 0, reviewPending: 0, appleWins: 0, keyClash: 0, noSource: 0, staleRows: stale.length };
  const statusIds = [];
  const built = [];
  for (const r of rows) {
    const cls = r.final.cls;
    // 審核結論只對「當時審的那個來源」有效（verdict.u）；來源換了就當沒審過
    const vv = verdicts[r.kvKey], v0 = vv && (vv.u || '') === (r.found?.url || '') ? vv : null;
    let ok = cls === 'auto' && v0?.verdict !== 'reject'; // 審核退過的，規則改了變 auto 也不收
    if (cls === 'auto' && !ok) stats.reviewRejected++;
    if (cls === 'review') {
      const v = v0;
      if (v?.verdict === 'accept') { ok = true; stats.reviewAccepted++; }
      else if (v?.verdict === 'reject') stats.reviewRejected++;
      else stats.reviewPending++;
    } else if (ok) stats.auto++;
    if (!ok) continue;
    const key = norm(r.artist) + '\u0000' + norm(r.album);
    if (apple[key]) { stats.appleWins++; continue; }
    const f = r.found, list = f.list || '';
    // 清單就是卡片那張的擴充版、但「最紅那首」是排在最後的加收曲（主線審稿在 yt-verdicts 標 hl:'first'）：
    // 不用那首，存成沒有最紅那首的清單——播放器從第一首（原盤開頭）播 30 秒
    const first = !!list && v0?.hl === 'first';
    const hl = first ? null : f.highlight || null;
    const video = hl?.videoId || '';
    if (!list && !video) { stats.noSource++; continue; }
    // 擴充版整張影片（主線審稿在 yt-verdicts 標 cap）：播放器在 [10, 長度−40) 秒隨機起播，
    // 把長度乘上 cap，30 秒就只會落在前段——加收曲照慣例排在最後，原盤內容在前
    const cap = !list && v0 && +v0.cap > 0 && +v0.cap < 1 ? +v0.cap : 1;
    const entry = [list, video, Math.round((+hl?.duration || 0) * cap), String(hl?.title || '').slice(0, 120)];
    if (entries[key] && JSON.stringify(entries[key]) !== JSON.stringify(entry)) { stats.keyClash++; continue; }
    entries[key] = entry;
    built.push({ kvKey: r.kvKey, artist: r.artist, album: r.album, reason: r.reason, cls, src: f.src, url: f.url, title: f.title, highlight: hl?.title || '', ...(cap < 1 ? { cap } : {}), ...(first ? { hl: 'first' } : {}) });
    if (!f.src.startsWith('pinned') && !/youtu\.?be|youtube\.com/i.test(ov[ovKeyOf(r.artist, r.album)]?.url || '')) statusIds.push(cardIdOf(r.artist, r.album));
  }
  // 12-30：yt-manual.json＝MusicBrainz 掛在該專輯／該錄音上的 YouTube 連結，主線逐條看過標題與頻道 { kvKey: [影片ID, 秒數, 曲名（整張影片留空）, 理由] }；自動流程已收的不蓋
  const inv = new Map(readJson(D + 'inventory.json').map(c => [c.kvKey, c])), man = fs.existsSync(D + 'yt-manual.json') ? readJson(D + 'yt-manual.json') : {}; stats.manual = 0;
  for (const [k, [video, sec, title]] of Object.entries(man)) { const c = inv.get(k); if (!c) { stale.push(k); continue; } const key = norm(c.artist) + '\u0000' + norm(c.album); if (apple[key]) { stats.appleWins++; continue; } if (entries[key]) continue; entries[key] = ['', video, sec, title]; stats.manual++; built.push({ kvKey: k, artist: c.artist, album: c.album, reason: 'manual', cls: 'manual', src: 'mb-url', url: `https://music.youtube.com/watch?v=${video}`, title, highlight: title }); statusIds.push(cardIdOf(c.artist, c.album)); }
  const sorted = Object.fromEntries(Object.keys(entries).sort().map(k => [k, entries[k]]));
  const doc = { version: 1, generatedAt: new Date().toISOString(), source: 'batch-progress/media-gaps-20261223 yt-resolve → yt-classify → review', entries: sorted };
  console.log(`entries ${Object.keys(sorted).length}`, stats);
  if (DRY) { console.log('dry: status', applyYoutubeStatuses(statusIds, { dry: true })); process.exit(0); }
  fs.writeFileSync(OUT, JSON.stringify(doc) + '\n');
  fs.writeFileSync(D + 'yt-built.json', JSON.stringify(built, null, 1));
  console.log('status', applyYoutubeStatuses(statusIds));
}
