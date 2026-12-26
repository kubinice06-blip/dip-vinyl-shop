#!/usr/bin/env node
// 作曲家對照表：data/composers.txt（人手維護）→ data/composers.json（網站、搜尋、曲風樹讀這份）
//   node scripts/build-composers.mjs            只檢查
//   node scripts/build-composers.mjs --write    寫出 json
// 檢查：對照表短名／全名／別名不重複、時期合法、卡池第 8 欄每個名字都在表上且用短名、
//       古典卡盤名寫了「作曲家: 」卻沒填第 8 欄、二十世紀以前的作曲家被拿來當藝人名（標 self 的自己演奏除外）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = f => path.join(ROOT, f);
export const ERAS = ['baroque', 'classical-era', 'romantic', 'modern', 'contemporary'];

export function readComposers() {
  const rows = fs.readFileSync(at('data/composers.txt'), 'utf8').split('\n').filter(l => l.trim() && !l.startsWith('#'));
  return rows.map(l => { const [name, full, zh, era, alias, flags] = l.split('|').map(s => (s || '').trim()); return { name, full, zh, era, alias: alias ? alias.split(';') : [], self: /self/.test(flags || '') }; });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const list = readComposers(), seed = JSON.parse(fs.readFileSync(at('seed_cards.json'), 'utf8'));
  const errs = [], canon = new Map();
  for (const c of list) {
    if (!c.name || !c.full) errs.push(`缺欄位：${JSON.stringify(c)}`);
    if (!ERAS.includes(c.era)) errs.push(`時期不合法：${c.name}（${c.era}）`);
    for (const n of new Set([c.name, c.full, ...c.alias])) { if (canon.has(n)) errs.push(`名字重複：${n}`); canon.set(n, c.name); }
  }
  // 「先列全名、再加短名」的卡名前綴：Bach: …／Franck / Debussy: …／Bach & Handel …
  const lead = t => t.split(/ \/ |; /).flatMap(s => { const m = s.match(/^(.+?): /); return m ? m[1].split(/ & |, /) : []; }).map(s => s.trim());
  const used = new Set();
  for (const r of seed) {
    if (r[7]) for (const n of r[7].split(' / ')) {
      if (canon.get(n) !== n) errs.push(`作曲家欄不在對照表或不是短名：${r[0]}《${r[1]}》＝${n}${canon.has(n) ? `（應為 ${canon.get(n)}）` : ''}`);
      else used.add(n);
    }
    if (r[5]?.[0] !== 'classical') continue;
    if (!r[7] && lead(r[1]).some(n => canon.has(n) && canon.get(n) !== r[0] && !list.find(c => c.name === canon.get(n))?.full.includes(r[0]))) errs.push(`漏填作曲家：${r[0]}《${r[1]}》`);
    const self = list.find(c => c.full === r[0] || c.name === r[0]);
    if (canon.has(r[0])) used.add(canon.get(r[0]));      // 自己掛名的作曲家也要寫進 json：卡片上才標得出「作曲：」
    if (self && !self.self && ERAS.indexOf(self.era) < 3) errs.push(`作曲家當藝人掛名（藝人欄要放演奏者）：${r[0]}《${r[1]}》`);
  }
  const unused = list.filter(c => !used.has(c.name)).map(c => c.name);
  console.log(`對照表 ${list.length} 位，卡池用到 ${used.size} 位；沒用到的：${unused.join('、') || '無'}`);
  for (const e of errs) console.log('✗ ' + e);
  if (errs.length) { console.log(`共 ${errs.length} 個問題`); process.exit(1); }
  if (process.argv.includes('--write')) {
    const out = Object.fromEntries(list.filter(c => used.has(c.name)).map(c => [c.name, [c.full, c.zh, c.era, ...c.alias]]));
    fs.writeFileSync(at('data/composers.json'), '{\n' + Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n') + '\n}\n');
    console.log(`已寫 data/composers.json（${Object.keys(out).length} 位）`);
  }
}
