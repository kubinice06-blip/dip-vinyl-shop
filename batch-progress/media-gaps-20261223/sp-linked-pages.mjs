// 12-28：把「已接連結但沒抓過頁面」的專輯公開頁全部抓進 sp-pages/（節流 0.8 秒，不花 API 額度，可續跑）。
// 用途：① 查有沒有把整張專輯接到同名單曲；② 專輯頁的「更多專輯」給 sp-crawl／sp-official-artists 當候選池。用法：node sp-linked-pages.mjs [--min=110]
import fs from 'node:fs';
import { spAlbum } from './sp-page.mjs';
import { kvBulk } from './kv-bulk.mjs';
const D = new URL('.', import.meta.url).pathname, MIN = +(process.argv.find(a => a.startsWith('--min='))?.split('=')[1] ?? 110), t0 = Date.now();
const ks = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8')).filter(c => c.spotify === 'url').map(c => c.kvKey), ids = new Set();
await Promise.all([...Array(6)].map(async (_, i) => { for (const v of (await kvBulk(ks.filter((_, j) => j % 6 === i))).values()) { const id = v?.spotifyUrl?.match(/album\/([A-Za-z0-9]{22})/)?.[1]; if (id && !fs.existsSync(D + 'sp-pages/' + id + '.json')) ids.add(id); } }));
console.log('to fetch', ids.size); let n = 0, bad = 0;
for (const id of ids) { if ((Date.now() - t0) / 60000 > MIN) { console.log('time limit'); break; } const p = await spAlbum(id, { needTracks: true, needAll: true }).catch(() => null); n++; if (!p) bad++; if (bad > 40 && bad > n / 4) { console.log('too many failures, stop'); break; } if (n % 200 === 0) console.log(n, 'failed', bad, Math.round((Date.now() - t0) / 60000) + ' min'); }
console.log('done', n, 'failed', bad);
