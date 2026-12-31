// 抽樣：藝人在 Apple 上、專輯沒對到的拉丁字缺口卡，列出藝人目錄裡和卡片盤名有共同字的專輯，看比對器漏了什麼
// 用法：node audit-nearmiss.mjs [張數 15] [亂數種子 7]（12-23 11:53 UTC 兩次抽樣：種子 7、99 各 15 張，0/30 是比對器漏抓）
import fs from 'node:fs';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url)) + '/';
const { loadGapSet } = await import(D + 'gapset.mjs');
const g = loadGapSet(D);
const inv = JSON.parse(fs.readFileSync(D + 'inventory.json', 'utf8'));
const ia = fs.readFileSync(D + 'identify-artist.jsonl', 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const byArtist = new Map(); for (const r of ia) byArtist.set(r.artist, r);
const N = +process.argv[2] || 15, SEED = +process.argv[3] || 7;
const cards = inv.filter(c => g.gapReason(c) === 'status' && !/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0400-\u04ff]/.test(c.artist + c.album) && byArtist.get(c.artist)?.apple?.some(a => a.albums > 0));
let x = SEED; const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = []; const used = new Set(); while (pick.length < N && used.size < cards.length) { const i = Math.floor(rnd() * cards.length); if (used.has(i)) continue; used.add(i); pick.push(cards[i]); }
const toks = s => new Set(String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w.length >= 3 && !['the', 'and', 'vol', 'volume', 'live', 'edition', 'remastered', 'deluxe'].includes(w)));
const sleep = ms => new Promise(r => setTimeout(r, ms));
console.log('pool', cards.length);
for (const c of pick) {
  const ids = [...new Set(byArtist.get(c.artist).apple.filter(a => a.albums > 0).map(a => a.artistId))].slice(0, 2);
  const T = toks(c.album); const near = []; let total = 0;
  for (const id of ids) {
    let j = null;
    for (let t = 0; t < 4 && !j; t++) { const r = await fetch(`https://itunes.apple.com/lookup?id=${id}&entity=album&limit=200&country=TW`).catch(() => null); if (r?.ok) j = await r.json(); else await sleep(8000); }
    for (const a of (j?.results || []).filter(r => r.wrapperType === 'collection')) { total++; const A = toks(a.collectionName); const share = [...T].filter(w => A.has(w)).length; if (share) near.push(`${a.collectionName} (${String(a.releaseDate).slice(0, 4)}, ${a.trackCount})`); }
    await sleep(3500);
  }
  console.log(`\n# ${c.artist} — ${c.album} (${c.year}) | apple albums ${total}`); for (const n of near.slice(0, 6)) console.log('   ~', n);
}
