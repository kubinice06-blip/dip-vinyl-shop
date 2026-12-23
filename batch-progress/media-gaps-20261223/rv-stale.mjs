// 把 pv-apply 列出的「舊地圖條目待覆核」（B 狀態過期、C YT 固定卡）查 Apple 補齊資訊，切成 pv 審核批次。
// 題目的 k 是 'stale:'+kvKey（與一般試聽題不撞鍵）。可重跑：已出過題、已有裁定的跳過。
import fs from 'node:fs';
import { isClassicalKv } from './pv-risk.mjs';
const D = new URL('.', import.meta.url).pathname;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stale = JSON.parse(fs.readFileSync(D + 'pv-stale-status-review.json', 'utf8'));
const verdicts = fs.existsSync(D + 'pv-verdicts.json') ? JSON.parse(fs.readFileSync(D + 'pv-verdicts.json', 'utf8')) : {};
const files = fs.readdirSync(D + 'rv-batches').filter(f => /^pv-\d+\.json$/.test(f)).sort();
const asked = new Set(); for (const f of files) for (const x of JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'))) asked.add(x.k);
let next = files.length ? +files.at(-1).match(/\d+/)[0] + 1 : 0;
let gap = 1200;
async function lookup(id, sf) {
  for (let i = 0; i < 6; i++) {
    await sleep(gap);
    try {
      const r = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=song&limit=200&country=${sf || 'TW'}`, { signal: AbortSignal.timeout(20000) });
      if (r.status === 403 || r.status === 429) { gap = Math.min(gap * 1.5, 6000); await sleep(5000 * (i + 1)); continue; }
      const j = await r.json(); gap = Math.max(1200, gap * 0.9); return j.results || [];
    } catch { await sleep(3000); }
  }
  return null;
}
const items = [];
for (const s of stale) {
  if (asked.has(s.k) || verdicts[s.k]) continue;
  const m = s.map.match(/\[(\w+) (\d+)\]/);
  const res = m ? await lookup(m[2], m[1]) : null;
  const col = res?.find(x => x.wrapperType === 'collection');
  const songs = (res || []).filter(x => x.wrapperType === 'track').sort((a, b) => (a.discNumber - b.discNumber) || (a.trackNumber - b.trackNumber));
  const idfOther = /^\w+ .*\[(\d+)\]/.exec(s.identify);
  const other = idfOther && m && idfOther[1] && idfOther[1] !== m[2];
  items.push({
    k: s.k, card: s.card,
    apple: col ? `${col.artistName} — ${col.collectionName} (${(col.releaseDate || '').slice(0, 4)}, ${col.trackCount} tracks; preview track: ${s.map.split('試聽曲 ')[1] || ''})` : `(Apple lookup failed) ${s.map}`,
    deezer: `this round's independent search: ${s.identify}`,
    flags: ['stale-map-entry', s.kind === 'C' ? 'youtube-pinned-card' : 'status-was-unavailable', other ? 'identify-picked-other' : '', isClassicalKv(s.k) ? 'classical-recording' : ''].filter(Boolean).join(', '),
    tracks: songs.slice(0, 14).map(x => x.trackName),
  });
}
for (let i = 0; i < items.length; i += 40) {
  const f = `pv-${String(next++).padStart(3, '0')}.json`;
  fs.writeFileSync(D + 'rv-batches/' + f, JSON.stringify(items.slice(i, i + 40), null, 1));
  console.log(f, items.slice(i, i + 40).length);
}
console.log('stale items', items.length, 'lookup failed', items.filter(x => x.apple.startsWith('(Apple lookup failed)')).length);
