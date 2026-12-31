#!/usr/bin/env node
// 合成上線列：node …/rows.mjs <name> c12 c33 …  → rows/<name>.json；退回的卡累加在 need.json（重跑不重複）
import fs from 'node:fs';
import { check } from './plain.mjs';
const [name, ...cs] = process.argv.slice(2), D = 'batch-progress/desc-plain-20261224', J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const rows = [], need = new Map(fs.existsSync(D + '/need.json') ? J(D + '/need.json').map(x => [x.key, x]) : []); let bad = 0;
for (const c of cs) { const w = new Map(J(`${D}/work/${c}.json`).map(x => [x.id, x])), ids = new Set(J(`${D}/audit/${c}-m.json`).filter(x => x.grade === 'wording').map(x => x.id)), o = J(`${D}/out/${c}.json`);
  for (const r of o) { const k = w.get(r.id); if (!k) { console.log('✗ id', c, r.id); bad++; continue; } ids.delete(r.id);
    if (r.need || !r.desc) { need.set(k.key, { key: k.key, id: k.id, why: r.need || '沒寫' }); continue; }
    const q = check(k, r.desc); if (q.p.length) { console.log('✗', c, r.id, q.p.join('、')); bad++; continue; }
    rows.push({ key: k.key, artist: k.artist, album: k.album, desc: r.desc, from: k.desc }); }
  if (ids.size) { console.log('✗ 缺稿', c, [...ids].join(',')); bad += ids.size; } }
fs.writeFileSync(`${D}/rows/${name}.json`, JSON.stringify(rows, null, 1)); fs.writeFileSync(D + '/need.json', JSON.stringify([...need.values()], null, 1));
console.log(`${name}：上線列 ${rows.length}，累計退回 ${need.size}，問題 ${bad}`);
