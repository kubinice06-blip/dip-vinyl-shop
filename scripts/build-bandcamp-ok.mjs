// 產生 data/bandcamp-ok.json：放在廠牌（或別人）頁面上、但逐頁查過確實是這位藝人的 Bandcamp 連結。比對規則見 dip-bandcamp.js。
// 用法：node scripts/build-bandcamp-ok.mjs 後端快取.json
//   後端快取.json＝{ "bc2:藝人|片名": "{\"bandcampUrl\":…}" }，用 KV 的 bulk/get 讀下來（唯讀）
// 查過的來源：batch-progress/genre-reps/bandcamp-links.json 的 ok、same、later.new_same、later.new_ok
import fs from 'node:fs';
import '../dip-bandcamp.js';
const { own, host } = globalThis.DipBandcamp, R = new URL('../', import.meta.url).pathname;
const kv = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), d = JSON.parse(fs.readFileSync(R + 'batch-progress/genre-reps/bandcamp-links.json', 'utf8'));
const good = new Set([...d.ok, ...Object.keys(d.same), ...d.later.new_same.map(x => x[0].slice(4)), ...d.later.new_ok.map(x => x[0].slice(4))]), ok = {};
let n = 0, self = 0, none = 0;
for (const k of [...good].sort()) {
  const u = kv['bc2:' + k] && JSON.parse(kv['bc2:' + k]).bandcampUrl; if (!u) { none++; continue; }
  if (own(k.split('|')[0], u)) { self++; continue; }
  (ok[host(u)] ??= []).push(k); n++;
}
const S = Object.fromEntries(Object.entries(ok).sort(([a], [b]) => (a < b ? -1 : 1)));
fs.writeFileSync(R + 'data/bandcamp-ok.json', '{"note":"逐頁查過、放在廠牌頁上的 Bandcamp 連結；由 scripts/build-bandcamp-ok.mjs 產生，不要手改","ok":{\n' + Object.entries(S).map(([h, v]) => JSON.stringify(h) + ':' + JSON.stringify(v)).join(',\n') + '\n}}\n');
console.log(`✓ data/bandcamp-ok.json：${n} 張、${Object.keys(S).length} 個頁面；本人頁面不用列 ${self}；沒有連結的 ${none}；${(fs.statSync(R + 'data/bandcamp-ok.json').size / 1024).toFixed(1)} KB`);
