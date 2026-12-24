// 試聽補洞寫入：pv-plan.json → data/apple-audio-map-v1.json（status matched、記 previewPick／來源）
// → 從 card-preview-status.js 拿掉同卡的 unavailable（disabled 是店主手動關的，不動、也不寫入）→ 重建 runtime。
// 既有 matched 的地圖條目不覆蓋（YT 固定卡裡 312 張早有覆核過的 Apple 試聽）。用法：node pv-apply.mjs [--dry]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { titleMatch, normalize, nameVariants } from '../spotify-fill-20261106/match.mjs';
import { isClassical, accepted } from './pv-risk.mjs';
const aliases = JSON.parse(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data/artist-romanization.json'), 'utf8')).entries || {};
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const VA = /^(various artists?|v\.?a\.?|群星|合輯|オムニバス)$/i;
// 舊地圖條目的藝人複查（盤名完全相同那條路用）：Apple 藝人名對得上卡片藝人（別名、拆開的合作名、去 The／Trio 的部分包含，
// 較短的一方至少 4 字），或兩邊文字系統不同（Apple TW 把藝人譯成中文，無從比對，靠盤名＋十月重建的比分）。
// 合輯卡（Various Artists）配到具名藝人、藝人欄空白、其餘對不上的，一律送審。
function artistOk(cardArtist, appleArtist) {
  if (!appleArtist) return false;
  if (VA.test(cardArtist.trim())) return VA.test(appleArtist.trim());
  const vars = nameVariants(cardArtist, aliases);
  const parts = appleArtist.split(/\s*(?:,|&|\bfeat\.?|\band\b|、|與|和|\/)\s*/i).map(normalize).filter(Boolean);
  if (vars.has(normalize(appleArtist)) || parts.some(p => vars.has(p))) return true;
  const a = normalize(cardArtist), b = normalize(appleArtist);
  if (a && b && Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a))) return true;
  return CJK.test(appleArtist) !== CJK.test(cardArtist);
}
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const DRY = process.argv.includes('--dry');
const MAP = path.join(ROOT, 'data/apple-audio-map-v1.json');
const STATUS = path.join(ROOT, 'card-preview-status.js');
const plan = JSON.parse(fs.readFileSync(D + 'pv-plan.json', 'utf8'));
const mapDoc = JSON.parse(fs.readFileSync(MAP, 'utf8'));
const statusRaw = fs.readFileSync(STATUS, 'utf8');
const box = { window: {} }; vm.runInNewContext(statusRaw, box); const statusRawMap = box.window.DipPreviewStatus || {};
// 12-23 YouTube 試聽："youtube" 狀態對 Apple 管線＝unavailable；但轉成 youtube 前是 disabled 的（三盲鼠，店主 07-22 關掉 Apple 試聽）仍算 disabled，
// 原值記在 yt-status-prev.json（yt-build 寫）。PR 合併後分岔點的狀態檔就是 youtube，不這樣還原，店主的 disabled 保護會悄悄失效（程式碼審查 consumers-6）。
const ytPrev = fs.existsSync(D + 'yt-status-prev.json') ? JSON.parse(fs.readFileSync(D + 'yt-status-prev.json', 'utf8')) : {};
const appleView = (st, id) => st === 'youtube' ? (ytPrev[id] === 'disabled' ? 'disabled' : 'unavailable') : st;
const status = Object.fromEntries(Object.entries(statusRawMap).map(([id, st]) => [id, appleView(st, id)])); // 原物件被 freeze，不能用 Proxy 改值
const cardIdOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
const now = new Date().toISOString();
const applied = [], skipped = [];
const dropIds = new Set();
// 起點快照（分支與 main 的分岔點）：狀態檔每次都從這份重建＝「起點的 unavailable 行 − 這次判定可放行的卡」，
// 收回的卡自動恢復原本那行；地圖條目收回時也還原成起點的值（起點沒有就刪鍵）。
const BASE = execSync('git merge-base HEAD origin/main', { cwd: ROOT }).toString().trim();
const baseMap = JSON.parse(execSync(`git show ${BASE}:data/apple-audio-map-v1.json`, { cwd: ROOT, maxBuffer: 1 << 30 }).toString()).entries;
const baseStatusRaw = execSync(`git show ${BASE}:card-preview-status.js`, { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const baseBox = { window: {} }; vm.runInNewContext(baseStatusRaw, baseBox); const baseStatusRawMap = baseBox.window.DipPreviewStatus || {};
const baseStatus = Object.fromEntries(Object.entries(baseStatusRawMap).map(([id, st]) => [id, appleView(st, id)])); // 同上：youtube 經 appleView 還原
const verdicts0 = fs.existsSync(D + 'pv-verdicts.json') ? JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8')) : {};
const inv0 = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const cardByMapKey = new Map(inv0.map(c => [c.mapKey, c]));
// 審核互相打架時的主線裁定（rulings.md「古典錄音」段）：辨識審核 accept、舊條目覆核 reject、同一個 collection → 以這裡為準
const ACCEPT_OVERRIDE = new Set(['cover6:krzysztof komeda|knife in the water']);
// 收回：本輪自動（未經審核）寫進地圖的古典卡——同演奏家多次錄音，盤名對得上不算數，要審核 accept
const retracted = [];
for (const [mk, e] of Object.entries(mapDoc.entries)) {
  // 需要審核的條目（審核通過才寫進來的，或古典卡）：目前的裁定不是 accept 就收回——重審 reject 會蓋掉舊 accept
  if (e?.source !== 'media-gaps-20261223' || e.status !== 'matched' || !(e.note === 'review-accepted' || isClassical(e.artist, e.album))) continue;
  // 主線逐張查證過的修正（pv-audit-fix.mjs：audit-fix／track-audit）不收回——它們的身分由稽核＋主線核對，不靠辨識 accept
  // （12-23 05:35：John Zorn《The Big Gundown》被當成古典自動條目收回、又被 B 迴圈以舊條目覆核 accept 放回加收曲試聽）
  if (e.note === 'audit-fix' || e.note === 'track-audit') continue;
  const c = cardByMapKey.get(mk);
  if (c && (accepted(verdicts0, c.kvKey) || ACCEPT_OVERRIDE.has(c.kvKey))) continue;
  if (baseMap[mk]) mapDoc.entries[mk] = baseMap[mk]; else delete mapDoc.entries[mk];
  retracted.push({ mapKey: mk, artist: e.artist, album: e.album, collectionId: e.collectionId, collectionName: e.collectionName, why: e.note === 'review-accepted' ? 'review-now-' + (c ? verdicts0[c.kvKey]?.verdict || 'none' : 'no-card') : 'classical-auto' });
}
const fromPlan = new Set(); // 本輪計畫剛寫進地圖的卡：B／C 迴圈不可再把它當舊條目處理（否則會重複計數，C 類還會被誤扣）
for (const p of plan) {
  const id = cardIdOf(p.artist, p.album);
  if (status[id] === 'disabled' || baseStatus[id] === 'disabled') { skipped.push({ ...p, why: 'disabled-by-owner' }); continue; }
  // 古典卡要審核 accept（v4）；辨識 auto 又經審核 accept 的（古典重審 pv-045～050 那批）也算，標成 review-accepted
  if (isClassical(p.artist, p.album) && p.how !== 'review-accepted') { if (accepted(verdicts0, p.kvKey) || ACCEPT_OVERRIDE.has(p.kvKey)) p.how = 'review-accepted'; else { skipped.push({ key: p.kvKey, why: 'classical-needs-review' }); continue; } }
  const cur = mapDoc.entries[p.mapKey];
  if (cur?.status === 'review' && String(cur.collectionId) === String(p.collectionId) && verdicts0['stale:' + p.kvKey]?.verdict === 'reject' && !ACCEPT_OVERRIDE.has(p.kvKey)) { skipped.push({ key: p.kvKey, why: 'stale-rejected-same-collection' }); continue; }
  // 起點就有的舊條目（不是本輪寫的）若舊條目覆核 reject、且本輪候選是別的 collection → 直接換成本輪候選（否則同一輪先被跳過、B/C 迴圈又把舊條目降級，兩頭落空）
  const staleSwap = cur && cur.source !== 'media-gaps-20261223' && verdicts0['stale:' + p.kvKey]?.verdict === 'reject' && String(cur.collectionId) !== String(p.collectionId) && !ACCEPT_OVERRIDE.has(p.kvKey);
  if (!staleSwap && (cur?.status === 'matched' || cur?.hold) && cur.previewUrl) { skipped.push({ key: p.kvKey, why: cur.hold ? 'held-pending-review' : 'already-matched' }); continue; }
  mapDoc.entries[p.mapKey] = {
    artist: p.artist, album: p.album, pool: cur?.pool || 'seed', status: 'matched',
    // score／previewTrackCount／artistName 對齊既有條目欄位（scripts/verify-apple-audio-map.mjs 的結構檢查）：嚴格自動比對 95、審核通過 88
    storefront: p.storefront, collectionId: String(p.collectionId), artistName: p.artistName || '', collectionName: p.collectionName || '',
    score: p.how === 'review-accepted' ? 88 : 95, previewTrackCount: p.previewTrackCount || 1,
    previewUrl: p.pick.track.url, matchedAt: now, source: 'media-gaps-20261223', note: p.how,
    collectionViewUrl: p.viewUrl || '', previewTrackId: String(p.pick.track.id || ''), previewTrackName: p.pick.track.name || '',
    previewPick: p.pick.rank != null ? `${p.pick.source}:${p.pick.rank}` : p.pick.source,
  };
  if (baseStatus[id] === 'unavailable') dropIds.add(id);
  fromPlan.add(p.mapKey);
  applied.push({ key: p.kvKey, mapKey: p.mapKey, artist: p.artist, album: p.album, was: p.preview, collectionId: p.collectionId, track: p.pick.track.name, pick: p.pick.source, how: p.how });
}
// B／C. 地圖早有 matched 條目、但前台用不到的兩種卡：
//   B 狀態檔過期：卡被標 unavailable（多為上架當下 Apple 查無），地圖之後（10 月全池重建）才配上 → 前台一律隱藏試聽鈕。
//   C YouTube 固定卡：播放器過去遇 YT 固定一律靜音，地圖條目從沒被用到；本輪播放器改成先播地圖條目。
// 兩種都要「獨立再確認」才放行：本輪辨識 auto 選到同一個 collection，或地圖盤名與卡名完全相同（titleMatch exact）
// 且本輪辨識沒有選到別的 collection。其餘列給審核（pv-verdicts 的 accept 才放行；reject 把地圖條目降為 review，runtime 不收）。
// C 類待審的條目先「暫扣」（status review＋hold 標記，runtime 不收）：播放器已改成 YT 固定卡先播地圖條目，
// 不扣住的話沒審過的條目會直接上線。審核 accept 後還原成 matched；reject 照常降級、拿掉 hold。
const idf = new Map();
for (const l of fs.readFileSync(D + 'identify.jsonl', 'utf8').split('\n')) { if (!l.trim()) continue; try { const r = JSON.parse(l); if (r.needPreview) idf.set(r.mapKey, r); } catch {} }
const verdicts = fs.existsSync(D + 'pv-verdicts.json') ? JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8')) : {};
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const stale = [], demoted = [], held = [], released = [];
for (const c of inv) {
  const kind = c.preview === 'status-unavail' ? 'B' : c.preview === 'pinned-yt' ? 'C' : '';
  if (!kind) continue;
  const id = cardIdOf(c.artist, c.album);
  if (kind === 'B' && baseStatus[id] !== 'unavailable') continue; // disabled 不動（以起點狀態判斷：之前幾輪已拿掉的行要重新判定，判定不過就恢復）
  if (fromPlan.has(c.mapKey)) continue;
  const cur = mapDoc.entries[c.mapKey];
  // 本輪（含前幾次執行）自己寫的條目不屬於「舊條目覆核」：它們走辨識審核／收回迴圈。舊條目覆核的 reject 是針對起點那個條目，
  // 不能拿來降級本輪寫的（12-23 04:50 那次重跑誤降 Komeda／Harnoncourt／Scott Ross 三張）。拿掉起點狀態行由最後一個迴圈負責。
  if (cur?.source === 'media-gaps-20261223') continue;
  if (!(cur?.previewUrl && (cur.status === 'matched' || cur.hold === 'media-gaps-20261223'))) continue;
  const r = idf.get(c.mapKey);
  const rBest = r?.cls === 'auto' ? String(r.best?.collectionId || '') : '';
  const agree = rBest && rBest === String(cur.collectionId);
  const exact = cur.collectionName && titleMatch(c.album, cur.collectionName) === 'exact' && !(rBest && rBest !== String(cur.collectionId)) && artistOk(c.artist, cur.artistName || '');
  const v = verdicts['stale:' + c.kvKey]?.verdict;
  // 辨識審核 accept 的就是這個 collection，也算確認過；古典卡只認審核（agree／exact 兩條捷徑都只比藝人＋盤名，分不出哪一次錄音）
  const idAcc = accepted(verdicts, c.kvKey) && r?.best && String(r.best.collectionId) === String(cur.collectionId);
  const ok = accepted(verdicts, 'stale:' + c.kvKey) || (v !== 'reject' && (isClassical(c.artist, c.album) ? idAcc : (agree || exact || idAcc)));
  if (ok) {
    if (kind === 'B') dropIds.add(id);
    if (cur.hold) { const { hold, ...rest } = cur; mapDoc.entries[c.mapKey] = { ...rest, status: 'matched' }; released.push(c.mapKey); }
    applied.push({ key: c.kvKey, mapKey: c.mapKey, artist: c.artist, album: c.album, was: kind === 'B' ? 'status-unavail+map-matched' : 'pinned-yt+map-matched', collectionId: cur.collectionId, track: cur.previewTrackName || '', pick: cur.previewPick || '', how: v === 'accept' ? 'review-accepted' : agree ? 'identify-agrees' : 'map-title-exact' });
  } else if (v === 'reject') {
    demoted.push({ key: c.kvKey, mapKey: c.mapKey, kind, was: { ...cur } });
    const { hold, ...rest } = cur;
    mapDoc.entries[c.mapKey] = { ...rest, status: 'review', note: (cur.note ? cur.note + '；' : '') + 'media-gaps-20261223 覆核：配錯盤，撤下（' + (verdicts['stale:' + c.kvKey]?.reason || '').slice(0, 80) + '）' };
  } else {
    if (kind === 'C' && !cur.hold) { mapDoc.entries[c.mapKey] = { ...cur, status: 'review', hold: 'media-gaps-20261223' }; held.push(c.mapKey); }
    stale.push({ k: 'stale:' + c.kvKey, kind, card: `${c.artist} — ${c.album} (${c.year})`, map: `${cur.collectionName || '(無盤名)'} [${cur.storefront} ${cur.collectionId}] 試聽曲 ${cur.previewTrackName || ''}`, viewUrl: cur.collectionViewUrl || '', identify: r ? `${r.cls} ${r.best?.collectionName || ''} [${r.best?.collectionId || ''}] ${r.best?.artistName || ''} ${r.why || ''}` : '(未辨識)' });
  }
}
// 之前幾輪已寫進地圖、這輪不在計畫裡重跑的條目：仍是 matched 就繼續拿掉起點那行
for (const c of inv) {
  const e = mapDoc.entries[c.mapKey], id = cardIdOf(c.artist, c.album);
  if (baseStatus[id] === 'unavailable' && e?.status === 'matched' && e.previewUrl && e.source === 'media-gaps-20261223') dropIds.add(id);
}
fs.writeFileSync(D + 'pv-retracted.json', JSON.stringify(retracted, null, 1));
fs.writeFileSync(D + 'pv-demoted.json', JSON.stringify(demoted, null, 1));
fs.writeFileSync(D + 'pv-stale-status-review.json', JSON.stringify(stale, null, 1));
console.log(`retracted ${retracted.length}; plan ${plan.length}, applied ${applied.length}, skipped ${skipped.length}, status entries to drop ${dropIds.size}, stale/yt map entries needing review ${stale.length} (C held now ${held.length}), released from hold ${released.length}, demoted ${demoted.length}`);
if (DRY) { fs.writeFileSync(D + 'pv-apply-dry.json', JSON.stringify({ retracted, applied, skipped, demoted, held, released, drop: [...dropIds] }, null, 1)); process.exit(0); }
mapDoc.generatedAt = now;
fs.writeFileSync(MAP, JSON.stringify(mapDoc, null, 1) + '\n'); // 原檔是 1 格縮排
// 狀態檔逐行拿掉（保留其餘排版）
const lines = baseStatusRaw.split('\n');
const kept = lines.filter(l => { const m = l.match(/^\s*("(?:[^"\\]|\\.)*")\s*:\s*"unavailable",?\s*$/); return !(m && dropIds.has(JSON.parse(m[1]))); });
fs.writeFileSync(STATUS, kept.join('\n'));
const check = { window: {} }; vm.runInNewContext(fs.readFileSync(STATUS, 'utf8'), check);
const left = Object.keys(check.window.DipPreviewStatus || {}).filter(k => dropIds.has(k));
if (left.length) throw new Error('status entries not dropped: ' + left.slice(0, 3).join(', '));
execSync('node scripts/build-apple-audio-runtime-map.mjs', { cwd: ROOT, stdio: 'inherit' });
// 12-23：狀態檔剛從分岔點重建，YouTube 試聽索引的卡要重新標 "youtube"（Apple 這次配上的自動退出、Apple 優先）
{ const { applyYoutubeStatuses, statusIdsFromMap, pruneYoutubeMap } = await import('./yt-build.mjs'); console.log('youtube map', pruneYoutubeMap({ dry: DRY })); console.log('youtube status', applyYoutubeStatuses(statusIdsFromMap(), { dry: DRY })); }
fs.writeFileSync(D + 'pv-applied.json', JSON.stringify(applied, null, 1));
fs.writeFileSync(D + 'pv-skipped.json', JSON.stringify(skipped, null, 1));
console.log(`status lines dropped ${lines.length - kept.length}`);
