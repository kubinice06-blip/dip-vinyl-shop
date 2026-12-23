// inventory.json 斜線卡修正（12-23）：inventory.mjs 查狀態檔與 album_overrides 用的是「artist|album」小寫，
// 但前台與狀態檔的鍵是 cardIdOf（斜線換成連字號；Firestore 文件 ID 也不能有斜線）→ 盤名或藝人含斜線的卡
// （AC/DC《Dirty Deeds Done Dirt Cheap》、Keith Jarrett《Solo Concerts: Bremen/Lausanne》…）讀不到自己的狀態行與固定試聽，
// 被標成 ready／map-*，pv-apply 的 B／C 迴圈與 identify 都跳過它們。
// 這裡只重算這些卡的 preview 欄位，用起點（分支分岔點 aa0d51f33）的地圖、runtime、狀態檔，與現在的 album_overrides，
// 結果等同起點當下用正確鍵建的 inventory。log：inv-slash-fix-log.json。
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
const D = path.dirname(new URL(import.meta.url).pathname) + '/';
const ROOT = path.resolve(D, '..', '..');
const BASE = 'aa0d51f33';
const show = f => execSync(`git -C ${ROOT} show ${BASE}:${f}`, { maxBuffer: 1 << 30 }).toString();
const src = fs.readFileSync(path.join(ROOT, 'dip-player.js'), 'utf8');
const norm = eval('(' + src.match(/function normalizePreviewText\(value\) \{[\s\S]*?\n  \}/)[0] + ')');
const akey = (a, b) => `${norm(a)}\u0000${norm(b)}`;
const runtime = JSON.parse(show('data/apple-audio-runtime-v1.json')).entries;
const mapEntries = JSON.parse(show('data/apple-audio-map-v1.json')).entries;
const status = (() => { const box = { window: {} }; vm.runInNewContext(show('card-preview-status.js'), box); return box.window.DipPreviewStatus || {}; })();
const cardIdOf = (a, b) => ((a || '') + '|' + (b || '')).toLowerCase().replace(/\//g, '-').trim();
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const slash = inv.filter(c => /\//.test(c.artist + c.album));
const ov = {};
for (const c of slash) {
  const id = cardIdOf(c.artist, c.album);
  const u = 'https://firestore.googleapis.com/v1/projects/price-manager-e8846/databases/(default)/documents/album_overrides/' + encodeURIComponent(id) + '?mask.fieldPaths=previewUrl&mask.fieldPaths=previewStatus';
  const r = await fetch(u);
  if (r.status === 404) continue;
  if (!r.ok) throw new Error('firestore ' + r.status + ' ' + id);
  const f = (await r.json()).fields || {};
  ov[id] = { url: f.previewUrl?.stringValue || '', st: f.previewStatus?.stringValue || '' };
}
const log = [];
for (const c of slash) {
  const id = cardIdOf(c.artist, c.album), o2 = ov[id];
  let preview;
  if (o2?.url && /itunes\.apple\.com|\.m4a/i.test(o2.url)) preview = 'pinned-m4a';
  else if (o2?.url && /youtu/i.test(o2.url)) preview = 'pinned-yt';
  else if (o2?.st === 'unavailable' || o2?.st === 'disabled' || status[id] === 'unavailable' || status[id] === 'disabled') preview = 'status-unavail';
  else if (runtime[akey(c.artist, c.album)]) preview = 'ready';
  else if (mapEntries[akey(c.artist, c.album)]) preview = 'map-' + mapEntries[akey(c.artist, c.album)].status;
  else preview = 'none';
  if (preview !== c.preview) { log.push({ kvKey: c.kvKey, id, was: c.preview, now: preview, ov: o2 || null }); c.preview = preview; }
}
fs.writeFileSync(D + 'inventory.json', JSON.stringify(inv));
fs.writeFileSync(D + 'inv-slash-fix-log.json', JSON.stringify(log, null, 1));
const tally = {}; for (const x of log) tally[x.was + '→' + x.now] = (tally[x.was + '→' + x.now] || 0) + 1;
console.log(`slash cards ${slash.length}, overrides ${Object.keys(ov).length}, changed ${log.length}`, tally);
