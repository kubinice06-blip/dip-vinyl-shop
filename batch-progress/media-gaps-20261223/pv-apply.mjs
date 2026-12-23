// 試聽補洞寫入：pv-plan.json → data/apple-audio-map-v1.json（status matched、記 previewPick／來源）
// → 從 card-preview-status.js 拿掉同卡的 unavailable（disabled 是店主手動關的，不動、也不寫入）→ 重建 runtime。
// 既有 matched 的地圖條目不覆蓋（YT 固定卡裡 312 張早有覆核過的 Apple 試聽）。用法：node pv-apply.mjs [--dry]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { titleMatch, normalize, nameVariants } from '../spotify-fill-20261106/match.mjs';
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
const box = { window: {} }; vm.runInNewContext(statusRaw, box); const status = box.window.DipPreviewStatus || {};
const cardIdOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
const now = new Date().toISOString();
const applied = [], skipped = [];
const dropIds = new Set();
const fromPlan = new Set(); // 本輪計畫剛寫進地圖的卡：B／C 迴圈不可再把它當舊條目處理（否則會重複計數，C 類還會被誤扣）
for (const p of plan) {
  const id = cardIdOf(p.artist, p.album);
  if (status[id] === 'disabled') { skipped.push({ ...p, why: 'disabled-by-owner' }); continue; }
  const cur = mapDoc.entries[p.mapKey];
  if ((cur?.status === 'matched' || cur?.hold) && cur.previewUrl) { skipped.push({ key: p.kvKey, why: cur.hold ? 'held-pending-review' : 'already-matched' }); continue; }
  mapDoc.entries[p.mapKey] = {
    artist: p.artist, album: p.album, pool: cur?.pool || 'seed', status: 'matched',
    // score／previewTrackCount／artistName 對齊既有條目欄位（scripts/verify-apple-audio-map.mjs 的結構檢查）：嚴格自動比對 95、審核通過 88
    storefront: p.storefront, collectionId: String(p.collectionId), artistName: p.artistName || '', collectionName: p.collectionName || '',
    score: p.how === 'review-accepted' ? 88 : 95, previewTrackCount: p.previewTrackCount || 1,
    previewUrl: p.pick.track.url, matchedAt: now, source: 'media-gaps-20261223', note: p.how,
    collectionViewUrl: p.viewUrl || '', previewTrackId: String(p.pick.track.id || ''), previewTrackName: p.pick.track.name || '',
    previewPick: p.pick.rank != null ? `${p.pick.source}:${p.pick.rank}` : p.pick.source,
  };
  if (status[id] === 'unavailable') dropIds.add(id);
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
  if (kind === 'B' && status[id] !== 'unavailable') continue; // disabled 不動
  if (fromPlan.has(c.mapKey)) continue;
  const cur = mapDoc.entries[c.mapKey];
  if (!(cur?.previewUrl && (cur.status === 'matched' || cur.hold === 'media-gaps-20261223'))) continue;
  const r = idf.get(c.mapKey);
  const rBest = r?.cls === 'auto' ? String(r.best?.collectionId || '') : '';
  const agree = rBest && rBest === String(cur.collectionId);
  const exact = cur.collectionName && titleMatch(c.album, cur.collectionName) === 'exact' && !(rBest && rBest !== String(cur.collectionId)) && artistOk(c.artist, cur.artistName || '');
  const v = verdicts['stale:' + c.kvKey]?.verdict;
  const ok = v === 'accept' || (v !== 'reject' && (agree || exact));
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
fs.writeFileSync(D + 'pv-demoted.json', JSON.stringify(demoted, null, 1));
fs.writeFileSync(D + 'pv-stale-status-review.json', JSON.stringify(stale, null, 1));
console.log(`plan ${plan.length}, applied ${applied.length}, skipped ${skipped.length}, status entries to drop ${dropIds.size}, stale/yt map entries needing review ${stale.length} (C held now ${held.length}), released from hold ${released.length}, demoted ${demoted.length}`);
if (DRY) { fs.writeFileSync(D + 'pv-apply-dry.json', JSON.stringify({ applied, skipped, demoted, held, released, drop: [...dropIds] }, null, 1)); process.exit(0); }
mapDoc.generatedAt = now;
fs.writeFileSync(MAP, JSON.stringify(mapDoc, null, 1) + '\n'); // 原檔是 1 格縮排
// 狀態檔逐行拿掉（保留其餘排版）
const lines = statusRaw.split('\n');
const kept = lines.filter(l => { const m = l.match(/^\s*("(?:[^"\\]|\\.)*")\s*:\s*"unavailable",?\s*$/); return !(m && dropIds.has(JSON.parse(m[1]))); });
fs.writeFileSync(STATUS, kept.join('\n'));
const check = { window: {} }; vm.runInNewContext(fs.readFileSync(STATUS, 'utf8'), check);
const left = Object.keys(check.window.DipPreviewStatus || {}).filter(k => dropIds.has(k));
if (left.length) throw new Error('status entries not dropped: ' + left.slice(0, 3).join(', '));
execSync('node scripts/build-apple-audio-runtime-map.mjs', { cwd: ROOT, stdio: 'inherit' });
fs.writeFileSync(D + 'pv-applied.json', JSON.stringify(applied, null, 1));
fs.writeFileSync(D + 'pv-skipped.json', JSON.stringify(skipped, null, 1));
console.log(`status lines dropped ${lines.length - kept.length}`);
