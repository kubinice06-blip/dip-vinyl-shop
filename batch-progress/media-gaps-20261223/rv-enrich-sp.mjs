// 給 Spotify 審核題目補上 Spotify 專輯的曲目（前 12 首），讓審核代理能比對原盤曲序。可重跑（已有 tracks 的跳過）。
import fs from 'node:fs';
import { spAlbum } from './sp-page.mjs';
const D = new URL('.', import.meta.url).pathname;
const files = fs.readdirSync(D + 'rv-batches').filter(f => /^sp-\d+\.json$/.test(f)).sort();
let n = 0;
for (const f of files) {
  const items = JSON.parse(fs.readFileSync(D + 'rv-batches/' + f, 'utf8'));
  let changed = false;
  for (const x of items) {
    if (!x.id || Array.isArray(x.tracks)) continue;
    const p = await spAlbum(x.id, { needTracks: true });
    x.tracks = (p?.tracks || []).slice(0, 12); changed = true; n++;
  }
  if (changed) fs.writeFileSync(D + 'rv-batches/' + f, JSON.stringify(items, null, 1));
}
console.log('enriched', n);
