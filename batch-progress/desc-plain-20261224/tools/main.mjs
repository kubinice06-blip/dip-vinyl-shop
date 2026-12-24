#!/usr/bin/env node
// 主線審稿。node …/main.mjs read c01 c02   緊湊印新稿（退回的不印）
//          node …/main.mjs src 12 45      印原稿與舊稿
//          node …/main.mjs apply e.json   套用 [{id, old, new, why}] 或 [{id, need}]，並累加到 review/main.json
import fs from 'node:fs';
const [cmd, ...a] = process.argv.slice(2), D = 'batch-progress/desc-plain-20261224', J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
if (cmd === 'read') for (const c of a) { console.log('== ' + c); for (const r of J(`${D}/out/${c}.json`)) if (r.desc && !r.need) console.log(r.id + ' ' + r.desc); }
const all = () => fs.readdirSync(D + '/work').filter(f => /^c\d+\.json$/.test(f)).flatMap(f => J(`${D}/work/${f}`));
if (cmd === 'src') { const m = new Map(all().map(x => [x.id, x])); for (const i of a) { const c = m.get(+i); console.log(`${i} ${c.artist}《${c.album}》${c.year} ${(c.genres || []).join('/')}\n原：${c.desc}\n舊：${c.older || '—'}\n`); } }
if (cmd === 'apply') { const E = J(a[0]), log = fs.existsSync(D + '/review/main.json') ? J(D + '/review/main.json') : []; let n = 0; const left = new Set(E);
  for (const f of fs.readdirSync(D + '/out')) { const o = J(`${D}/out/${f}`); let ch = 0;
    for (const e of E) { const r = o.find(x => x.id === e.id); if (!r) continue; left.delete(e);
      if (e.need) { r.need = e.need; delete r.desc; ch++; n++; log.push(e); continue; }
      const k = r.desc ? r.desc.split(e.old).length - 1 : 0; if (k !== 1) { console.log('✗ 找不到或不唯一', e.id, e.old); continue; }
      r.desc = r.desc.replace(e.old, () => e.new); ch++; n++; log.push(e); }
    if (ch) fs.writeFileSync(`${D}/out/${f}`, JSON.stringify(o, null, 1)); }
  for (const e of left) console.log('✗ 沒有這個 id', e.id);
  fs.writeFileSync(D + '/review/main.json', JSON.stringify(log, null, 1)); console.log(`套用 ${n}/${E.length}`); }
