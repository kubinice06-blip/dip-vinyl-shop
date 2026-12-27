#!/usr/bin/env node
// 抓英文維基條目全文，給聽感對照用（樂評段常引兩位以上的樂評）。一次一筆、間隔 0.9 秒，太快會被擋。
//   node …/tools/sound-wiki.mjs <cards.json [{n,artist,album}]> <out.json>   可續跑；印出的條目名要自己看有沒有抓錯張
import fs from 'node:fs';
const [cf, of] = process.argv.slice(2), P = JSON.parse(fs.readFileSync(cf)), W = fs.existsSync(of) ? JSON.parse(fs.readFileSync(of)) : {};
const z = ms => new Promise(r => setTimeout(r, ms));
for (const x of P) {
  if (W[x.n]) continue;
  const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrlimit=1&prop=extracts&explaintext=1&maxlag=5&gsrsearch=' + encodeURIComponent(`${x.album.replace(/\(.*?\)/g, '')} ${x.artist} album`);
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, { headers: { 'User-Agent': 'dip-vinyl-shop/1.0 (+https://dipvinyl.tw)' } }).catch(() => null);
    if (!r || r.status !== 200) { await z(8000 * (i + 1)); continue; }
    const g = Object.values((await r.json()).query?.pages || {})[0]; W[x.n] = { t: g?.title || '', x: g?.extract || '' }; break;
  }
  fs.writeFileSync(of, JSON.stringify(W)); console.log(x.n, x.artist, '|', x.album, '=>', W[x.n]?.t ?? '沒抓到'); await z(900);
}
