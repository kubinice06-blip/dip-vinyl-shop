// 12-30：把 pv-song.jsonl 找到的「同一段錄音」寫進試聽地圖（note same-recording；不是整張都在的標 previewOnly，不給 Apple 專輯連結），拿掉「沒試聽」行。
// 退件寫 pv-song-reject.json { kvKey: 理由 }。店主關掉的（disabled）不動。寫完要跑 fetch-apple-album-urls（整張都在的補專輯網址）與 build-apple-audio-runtime-map。用法：node pv-song-apply.mjs [--dry]
import fs from 'node:fs'; import vm from 'node:vm'; import { silent } from './pv-song-tracks.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(D + f, 'utf8')), M = D + '../../data/apple-audio-map-v1.json', S = D + '../../card-preview-status.js', LOG = D + 'pv-song-log.json', DRY = process.argv.includes('--dry');
const rej = fs.existsSync(D + 'pv-song-reject.json') ? J('pv-song-reject.json') : {}, rows = new Map(fs.readFileSync(D + 'pv-song.jsonl', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).map(r => [r.kvKey, r]));
const doc = JSON.parse(fs.readFileSync(M, 'utf8')), raw = fs.readFileSync(S, 'utf8'), box = { window: {} }; vm.runInNewContext(raw, box); const st = box.window.DipPreviewStatus, idOf = c => ((c.artist || '') + '|' + (c.album || '')).toLowerCase().replace(/\//g, '-').trim();
const now = new Date().toISOString(), log = [], drop = new Set(); let full = 0, dis = 0;
for (const c of silent()) { const r = rows.get(c.kvKey); if (!r?.found || rej[c.kvKey]) continue; const id = idOf(c), p = r.pick, cur = doc.entries[c.mapKey]; if (st[id] === 'disabled') { dis++; continue; } if (r.full) full++; if (st[id]) drop.add(id);
  log.push({ kvKey: c.kvKey, before: cur || null, status: st[id] || '' });
  doc.entries[c.mapKey] = { artist: c.artist, album: c.album, pool: cur?.pool || 'seed', status: 'matched', storefront: p.sf, collectionId: String(p.collectionId), artistName: p.artistName, collectionName: p.collectionName, score: 90, previewTrackCount: r.inCol || 1, previewUrl: p.previewUrl, matchedAt: now, source: 'media-gaps-20261223', note: 'same-recording', ...(r.full ? {} : { previewOnly: true }), collectionViewUrl: '', previewTrackId: String(p.trackId), previewTrackName: p.trackName, previewPick: 'same-recording' }; }
console.log('寫入', log.length, '整張都在', full, '拿掉沒試聽行', drop.size, '店主關掉不動', dis); if (DRY) process.exit(0);
fs.writeFileSync(M, JSON.stringify(doc, null, 1) + '\n'); fs.writeFileSync(S, raw.split('\n').filter(l => { const m = l.match(/^\s*("(?:[^"\\]|\\.)*")\s*:\s*"unavailable",?\s*$/); return !(m && drop.has(JSON.parse(m[1]))); }).join('\n'));
fs.writeFileSync(LOG, JSON.stringify([...(fs.existsSync(LOG) ? J('pv-song-log.json') : []), ...log], null, 1));
