#!/usr/bin/env node
// 同一首曲子的不同版本：data/classical-works.txt（人手維護）→ data/classical-works.json（詳情頁「…的其他版本」讀這份）
//   node scripts/build-classical-works.mjs           只印結果
//   node scripts/build-classical-works.mjs --write   寫出 json
// 盤名對正則、第 8 欄要有那位作曲家（或藝人就是本人）；不到兩張的不輸出。輸出：[[曲名, [[藝人, 盤名, 年份], …]], …]，版本照年份排。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readComposers } from './build-composers.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = f => path.join(ROOT, f);
const seed = JSON.parse(fs.readFileSync(at('seed_cards.json'), 'utf8')).filter(r => r[5]?.[0] === 'classical');
const full = new Map(readComposers().map(c => [c.name, c.full]));
const out = [], thin = [], bad = [];
for (const line of fs.readFileSync(at('data/classical-works.txt'), 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [name, who, ...rest] = line.split('|');
  // 正則本身會用到「|」：以「不收：」開頭的最後一段才是排除
  const no = rest.at(-1)?.startsWith('不收：') ? new RegExp(rest.pop().slice(3), 'i') : null;
  const yes = new RegExp(rest.join('|'), 'i');
  if (!full.has(who)) { bad.push(`${name}：作曲家不在對照表：${who}`); continue; }
  const list = seed.filter(r => ((r[7] || '').split(' / ').includes(who) || r[0] === full.get(who)) && yes.test(r[1]) && !no?.test(r[1]))
    .map(r => [r[0], r[1], r[6] || 0]).sort((a, b) => a[2] - b[2]);
  if (list.length < 2) thin.push(`${name}（${list.length}）`); else out.push([name, list]);
}
if (process.argv.includes('--list')) for (const [n, l] of out) console.log(`${n}\n${l.map(v => `   ${v[2]} ${v[0]}｜${v[1]}`).join('\n')}`);
console.log(`${out.length} 首、${new Set(out.flatMap(w => w[1].map(v => v[0] + '|' + v[1]))).size} 張卡；不到兩張而略過：${thin.join('、') || '無'}`);
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
if (process.argv.includes('--write')) { fs.writeFileSync(at('data/classical-works.json'), '[\n' + out.map(w => JSON.stringify(w)).join(',\n') + '\n]\n'); console.log('已寫 data/classical-works.json'); }
