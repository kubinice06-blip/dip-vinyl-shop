// 試聽：審核理由裡點名的 Apple 專輯 ID（12-23 11:03 UTC）。例：Магомаев 同名卡 pv-122 被否決時，審核寫「那張 LP 的再版應是 Apple 1536974403」，
// 但沒有任何路徑會去問那張。掃 pv-verdicts 的 reject 理由裡 9～10 位數字（不是當題問過的、不是被否決過的），
// 查 iTunes（TW→US→卡片語系店面），有試聽就寫一列到 identify-alts.jsonl（why 帶 reviewer-named），再由 identify-alts.mjs --merge 合併出題。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const ROOT = path.resolve(D, '..', '..');
const OUT = D + 'identify-alts.jsonl';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJsonl = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) : [];
const v = JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8'));
const inv = new Map(JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).map(c => [c.kvKey, c]));
const rt = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/apple-audio-runtime-v1.json'), 'utf8')).entries;
const idf = new Map(); for (const r of readJsonl(D + 'identify.jsonl')) idf.set(r.kvKey, r);
const asked = new Set(); for (const f of fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f))) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) if (x.cid) asked.add(x.k + '|' + x.cid);
const rej = new Set(); for (const [k, x] of Object.entries(v)) { const m = k.match(/^prev:(.*):(\d+)$/); if (m && x?.verdict === 'reject') rej.add(m[1] + '|' + m[2]); }
for (const [k, r] of idf) if (v[k]?.verdict === 'reject' && r.best?.collectionId) rej.add(k + '|' + r.best.collectionId);
const already = new Set(readJsonl(OUT).filter(r => r.why?.includes('reviewer-named')).map(r => r.kvKey + '|' + r.best?.collectionId));
const todo = [];
for (const [k, x] of Object.entries(v)) {
  if (x?.verdict !== 'reject') continue;
  const kk = k.startsWith('prev:') ? k.slice(5).replace(/:\d*$/, '') : k;
  const c = inv.get(kk); if (!c || rt[c.mapKey]) continue;
  for (const id of new Set(String(x.reason || '').match(/(?<!\d)\d{9,10}(?!\d)/g) || [])) {
    const kc = kk + '|' + id;
    if (asked.has(kc) || rej.has(kc) || already.has(kc)) continue;
    todo.push({ c, id });
  }
}
console.log(`reviewer-named apple ids to check: ${todo.length}`);
let n = 0, hit = 0;
for (const { c, id } of todo) {
  const r = idf.get(c.kvKey) || {};
  const sfs = [...new Set(['TW', 'US', r.best?.sf, /[\u0400-\u04ff]/.test(c.artist + c.album) ? 'RU' : '', /[\u3040-\u30ff]/.test(c.artist + c.album) ? 'JP' : ''].filter(Boolean))];
  for (const sf of sfs) {
    await sleep(1500);
    let j; try { j = await (await fetch(`https://itunes.apple.com/lookup?id=${id}&country=${sf}&entity=song&limit=200`, { signal: AbortSignal.timeout(25000) })).json(); } catch { continue; }
    const col = (j.results || []).find(x => x.wrapperType === 'collection' && String(x.collectionId) === id);
    const tracks = (j.results || []).filter(x => x.wrapperType === 'track' && String(x.collectionId) === id && x.previewUrl)
      .map(x => ({ id: String(x.trackId), name: x.trackName || '', disc: x.discNumber || 1, n: x.trackNumber || 0, ms: x.trackTimeMillis || 0, url: x.previewUrl }))
      .sort((p, q) => (p.disc - q.disc) || (p.n - q.n));
    if (!col || !tracks.length) continue;
    const why = ['alt-cand', 'reviewer-named', 'storefront-' + sf];
    const best = { src: 'alt', how: 'alt-cand', sf, cls: 'review', why, collectionId: id, collectionName: col.collectionName, artistName: col.artistName,
      appleYear: +String(col.releaseDate || '').slice(0, 4) || 0, release: String(col.releaseDate || '').slice(0, 10), copyright: col.copyright || '',
      viewUrl: col.collectionViewUrl, nTracks: col.trackCount, tracks, rows: [] };
    fs.appendFileSync(OUT, JSON.stringify({ ...r, kvKey: c.kvKey, mapKey: c.mapKey, artist: c.artist, album: c.album, year: c.year, needPreview: true, preview: c.preview, spotify: c.spotify, cls: 'review', how: 'alt-cand', why, best }) + '\n');
    hit++;
    break;
  }
  n++;
}
console.log(`identify-named finished: ${n} checked, rows ${hit}`);
