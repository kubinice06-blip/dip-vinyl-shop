// 試聽稽核（rv-audit-pv）退回條目的主線修正：換成正確的 Apple 版本／換試聽曲。清單預設 pv-audit-fix.json（可傳別的，如 pv-track-fix.json）；log＝<清單>-log.json，有 before 可還原。
// 寫進地圖的條目 note='audit-fix'（pv-apply 的收回迴圈只收 review-accepted／古典，計畫迴圈遇到已 matched 會跳過，所以重跑不會被蓋掉）。
// 改完要重建 runtime（pv-apply 會重建；或 node scripts/build-apple-audio-runtime-map.mjs）。用法：node pv-audit-fix.mjs [--dry]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..') + '/';
const DRY = process.argv.includes('--dry');
const MAP = ROOT + 'data/apple-audio-map-v1.json';
const mapDoc = JSON.parse(fs.readFileSync(MAP, 'utf8'));
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const byKv = new Map(inv.map(c => [c.kvKey, c]));
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u3040-\u9fff]+/g, '');
const LIST = process.argv.slice(2).find(a => a.endsWith('.json')) || 'pv-audit-fix.json';
const fixes = JSON.parse(fs.readFileSync(D + LIST, 'utf8'));
const log = [];
const failed = [];
const doneKeys = new Set(fs.existsSync(D + LIST.replace(/\.json$/, '-log.json')) ? JSON.parse(fs.readFileSync(D + LIST.replace(/\.json$/, '-log.json'), 'utf8')).map(x => x.kvKey) : []);
for (const f of fixes) { try {
  if (doneKeys.has(f.kvKey)) continue; // 已套用過（log 有）→ 跳過，清單可以累積
  const c = byKv.get(f.kvKey); if (!c) throw new Error('no card ' + f.kvKey);
  const cur = mapDoc.entries[c.mapKey]; if (!cur) throw new Error('no map entry ' + c.mapKey);
  const cid = f.collectionId || cur.collectionId, sf = f.storefront || cur.storefront || 'TW';
  const r = await fetch(`https://itunes.apple.com/lookup?id=${cid}&entity=song&country=${sf}&limit=200`, { signal: AbortSignal.timeout(30000) });
  const res = (await r.json()).results || [];
  const col = res.find(x => x.wrapperType === 'collection'); if (!col) throw new Error('no collection ' + cid);
  const tracks = res.filter(x => x.wrapperType === 'track' && x.previewUrl && String(x.collectionId) === String(cid));
  const t = (f.trackId && tracks.find(x => String(x.trackId) === String(f.trackId))) || tracks.find(x => norm(x.trackName) === norm(f.track)) || tracks.find(x => norm(x.trackName).startsWith(norm(f.track)));
  if (!t) throw new Error(`track not found ${f.track} in ${cid}: ${tracks.map(x => x.trackName).join(' / ')}`);
  const next = { ...cur, status: 'matched', storefront: sf, collectionId: String(cid), artistName: col.artistName, collectionName: col.collectionName,
    score: 90, previewTrackCount: tracks.length, previewUrl: t.previewUrl, matchedAt: new Date().toISOString(), source: 'media-gaps-20261223', note: f.note || 'audit-fix',
    collectionViewUrl: col.collectionViewUrl || '', previewTrackId: String(t.trackId), previewTrackName: t.trackName, previewPick: f.note || 'audit-fix' };
  delete next.hold;
  log.push({ kvKey: f.kvKey, mapKey: c.mapKey, why: f.why, before: cur, after: next });
  console.log(`${c.artist} — ${c.album}: ${cur.collectionName} ♪${cur.previewTrackName} → ${next.collectionName} ♪${next.previewTrackName}`);
  mapDoc.entries[c.mapKey] = next;
  await new Promise(r => setTimeout(r, 3000));
} catch (err) { failed.push({ kvKey: f.kvKey, error: String(err.message || err).slice(0, 300) }); console.log('FAILED', f.kvKey, String(err.message || err).slice(0, 200)); await new Promise(r => setTimeout(r, 3000)); } }
if (failed.length) fs.writeFileSync(D + LIST.replace(/\.json$/, '-failed.json'), JSON.stringify(failed, null, 1));
if (DRY) process.exit(0);
fs.writeFileSync(MAP, JSON.stringify(mapDoc, null, 1) + '\n'); // 原檔是 1 格縮排（同 pv-apply）
const prevLog = fs.existsSync(D + LIST.replace(/\.json$/, '-log.json')) ? JSON.parse(fs.readFileSync(D + LIST.replace(/\.json$/, '-log.json'), 'utf8')) : [];
fs.writeFileSync(D + LIST.replace(/\.json$/, '-log.json'), JSON.stringify([...prevLog, ...log], null, 1));
console.log('map updated', log.length);
