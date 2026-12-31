// 內文用的思源黑體（Noto Sans TC，SIL OFL）：照 Google Fonts 的切法抓到自己站上，瀏覽器用到哪一塊才下載哪一塊。
// 產出 fonts/read/*.woff2 與 fonts/read.css。只有換字型版本才要重跑：node scripts/build-read-font.mjs
// 字型在站上叫 Dip Sans，不叫 Noto Sans TC：其他寫著 Noto Sans TC 的按鈕、標題才不會跟著下載。
import fs from 'node:fs';
const R = new URL('../', import.meta.url).pathname, D = R + 'fonts/read/', UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const css = await (await fetch('https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400&display=swap', { headers: { 'User-Agent': UA } })).text();
const F = [...css.matchAll(/url\((https:[^)]+\.woff2)\)[\s\S]*?unicode-range:\s*([^;]+);/g)].map((m, i) => ({ u: m[1], r: m[2].replace(/\s+/g, '').replace(/U\+0+(?=[0-9a-f])/gi, 'U+'), n: (m[1].match(/\.(\d+)\.woff2$/) || [])[1] || 'x' + i }));
if (F.length < 100 || new Set(F.map(f => f.n)).size !== F.length) throw new Error('切片數不對：' + F.length);
fs.mkdirSync(D, { recursive: true }); let kb = 0; const q = [...F];
await Promise.all(Array.from({ length: 6 }, async () => { for (let f; (f = q.shift());) { const b = Buffer.from(await (await fetch(f.u)).arrayBuffer()); if (b.toString('latin1', 0, 4) !== 'wOF2') throw new Error('不是字型：' + f.u); fs.writeFileSync(D + f.n + '.woff2', b); kb += b.length / 1024; } }));
fs.writeFileSync(R + 'fonts/read.css', '/* 內文的思源黑體（SIL Open Font License，授權在 read/OFL.txt）；由 scripts/build-read-font.mjs 產生，不要手改 */\n' + F.map(f => `@font-face{font-family:'Dip Sans';font-weight:400;font-display:swap;src:url(read/${f.n}.woff2) format('woff2');unicode-range:${f.r}}`).join('\n') + '\n');
console.log(`✓ ${F.length} 塊，共 ${Math.round(kb)} KB；read.css ${Math.round(fs.statSync(R + 'fonts/read.css').size / 1024)} KB`);
