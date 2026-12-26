// 12-26：預抓藝人頁的「熱門歌所屬專輯」進快取，之後照常跑 sp-crawl.mjs。只抓還沒有這區的缺口卡藝人；可續跑、不花 API 額度。
// 用法：node sp-toptracks.mjs [--first=<藝人 ID 陣列 json>] [--only-first] [--skip=<已知沒有同名盤的藝人 ID 陣列 json>]
import fs from 'node:fs';
import { spArtist } from './sp-page.mjs';
const D = new URL('.', import.meta.url).pathname, J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const done = new Set(); for (const f of fs.readdirSync(D).filter(f => /^sp-applied-.*\.json$/.test(f) || /^sp-(classical-)?manual(-\d+)?\.json$/.test(f))) for (const a of J(D + f)) done.add(a.key || a);
const all = J(D + 'sp-artist-ids-all.json'), first = arg('first') ? J(arg('first')) : [], skip = new Set(arg('skip') ? J(arg('skip')) : []);
const ids = new Set(first);
if (!process.argv.includes('--only-first')) for (const r of J(D + 'inventory.json')) if (r.spotify !== 'url' && !done.has(r.kvKey)) for (const i of all[r.artist] || []) if (!skip.has(i)) ids.add(i);
let n = 0, bad = 0; console.log('artists', ids.size);
for (const i of ids) { const a = await spArtist(i, { needTop: true }); if (!a) bad++; if (++n % 100 === 0) console.log(n, 'failed', bad); }
console.log('sp-toptracks done', n, 'failed', bad);
