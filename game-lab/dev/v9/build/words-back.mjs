#!/usr/bin/env node
// words-back.mjs：t8.sh、t9.sh 比 JSON 之前，把「畫面上的字」換回基準那一份（2026-12-22 店主「避免出現跟黑膠唱片無關的詞」改了 26 句，sim 的 JSON 會把 content 的字一起寫進去）。
//
// 用法：node words-back.mjs <基準.json> <現在.json> <輸出.json>
//   只換下面 TEXT 列的那幾塊（純文字、引擎不讀），而且兩邊同一個位置都是字串才換。數字、陣列長度、鍵、其他地方的字串一個都不碰：規則或數字有變，換完照樣比得出來。
//   印一行換了幾句；基準重寫一次跟原檔不一樣（格式變了）＝不敢保證是逐位元比，直接失敗。
import fs from 'node:fs';
const [, , baseF, nowF, outF] = process.argv;
const TEXT = [
  /^\/trial\/tiers\/\d+\/(name|text)$/,          // 試煉每一階的名字與說明（數值在別的鍵）
  /^\/trial\/ui\//,                              // 試煉畫面的字
  /^\/lineup\/cfg\/ui\//,                        // 帶唱片上場那個畫面的字
  /^\/v7\/cfg\/relics\/text\/[^/]+\/(name|desc|note)$/,   // 配件的名字與說明
];
const raw = fs.readFileSync(baseF, 'utf8'), base = JSON.parse(raw), now = JSON.parse(fs.readFileSync(nowF, 'utf8'));
const tail = raw.endsWith('\n') ? '\n' : '', dump = o => JSON.stringify(o, null, 1) + tail;   // 縮排 1＝sim.mjs 寫檔的格式
if (dump(base) !== raw) { console.log('words-back：基準 JSON 重寫一次就跟原檔不同，沒辦法保證逐位元比'); process.exit(2); }
let n = 0;
const walk = (a, b, p) => {
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return;
  for (const k of Object.keys(b)) {
    if (!(k in a)) continue;
    const q = p + '/' + k;
    if (typeof a[k] === 'string' && typeof b[k] === 'string') { if (a[k] !== b[k] && TEXT.some(r => r.test(q))) { b[k] = a[k]; n++; } }
    else walk(a[k], b[k], q);
  }
};
walk(base, now, '');
fs.writeFileSync(outF, dump(now));
console.log('畫面上的字有 ' + n + ' 句跟基準不同，換回基準那一句再比');
