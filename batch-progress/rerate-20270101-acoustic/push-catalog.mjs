#!/usr/bin/env node
// card_catalog 兩欄（accessibility／rarity）PATCH，帶 updateMask＋exists=true；不動 tier。預設只讀現值，--write 才寫，寫完一律讀回。
import fs from 'node:fs';
const src = fs.readFileSync('batch-progress/rerate-20261104-loud/push-catalog.mjs', 'utf8');
const F = src.match(/const F = '([^']+)'/)[1], KEY = src.match(/const KEY = '([^']+)'/)[1];
const L = JSON.parse(fs.readFileSync('batch-progress/rerate-20270101-acoustic/applied.json', 'utf8')).hard, W = process.argv.includes('--write');
const get = async id => { const r = await fetch(F + encodeURIComponent(id) + '?key=' + KEY); const f = (await r.json()).fields || {}; return { status: r.status, c: f.classic?.integerValue, o: f.obscurity?.integerValue, h: f.accessibility?.integerValue, rarity: f.rarity?.stringValue, tier: f.tier?.stringValue }; };
let bad = 0;
for (const x of L) {
  const a = await get(x.docId); console.log('現值', x.key, JSON.stringify(a)); if (!W) continue;
  if (a.status !== 200 || (+a.h !== x.old.accessibility && +a.h !== x.new)) { console.log('✗ 現值不符，跳過'); bad++; continue; }
  const r = await fetch(`${F}${encodeURIComponent(x.docId)}?updateMask.fieldPaths=accessibility&updateMask.fieldPaths=rarity&currentDocument.exists=true&key=${KEY}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { accessibility: { integerValue: String(x.new) }, rarity: { stringValue: x.newRarity } } }) });
  const b = await get(x.docId), ok = r.ok && +b.h === x.new && b.rarity === x.newRarity && b.tier === a.tier && b.c === a.c && b.o === a.o; if (!ok) bad++; console.log(ok ? '✓' : '✗ ' + r.status, '讀回', JSON.stringify(b));
}
process.exit(bad ? 1 : 0);
