// 12-28：把配錯盤、又找不到正確版本的試聽撤下（status 改 review，不進 runtime）。清單 [{kvKey, cid, why}]，cid 要等於現值才動；log 有 before 可還原。用法：node pv-withdraw.mjs <清單.json>
import fs from 'node:fs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(f, 'utf8')), M = D + '../../data/apple-audio-map-v1.json', m = J(M), inv = new Map(J(D + 'inventory.json').map(r => [r.kvKey, r])), F = process.argv[2], log = [];
for (const x of J(D + F)) { const c = inv.get(x.kvKey), e = c && m.entries[c.mapKey]; if (!e || e.status !== 'matched' || String(e.collectionId) !== String(x.cid)) { console.log('略過', x.kvKey, e?.status, e?.collectionId); continue; }
  log.push({ kvKey: x.kvKey, why: x.why, before: { ...e } }); m.entries[c.mapKey] = { ...e, status: 'review', note: (e.note ? e.note + '；' : '') + 'media-gaps-20261223 覆核：配錯盤，撤下（' + x.why + '）' }; }
fs.writeFileSync(M, JSON.stringify(m, null, 1) + '\n'); fs.writeFileSync(D + F.replace(/\.json$/, '-log.json'), JSON.stringify(log, null, 1)); console.log('撤下', log.length);
