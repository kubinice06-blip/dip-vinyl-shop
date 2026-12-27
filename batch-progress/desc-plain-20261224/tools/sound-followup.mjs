#!/usr/bin/env node
// 主線收尾小修：followup.txt 每行「編號<TAB>舊<TAB>新」，套在目前已上線的稿上 → rows。repo 根執行。
//   node …/sound-followup.mjs <followup.txt> <out rows.json> <已上線 rows.json …>
import fs from 'node:fs'; import { check } from './plain.mjs';
const [tf, of, ...rf] = process.argv.slice(2), J = f => JSON.parse(fs.readFileSync(f, 'utf8')), C = J('batch-progress/desc-plain-20261224/s2/cards.json'), M = new Map(C.map(x => [x.key, x.desc]));
for (const f of rf) for (const r of J(f)) M.set(r.key, r.desc);
const R = new Map();
for (const l of fs.readFileSync(tf, 'utf8').split('\n')) { if (!l.trim()) continue; const [n, a, b = ''] = l.split('\t'), x = C.find(y => y.n === +n), r = R.get(x.key) || { key: x.key, artist: x.artist, album: x.album, from: M.get(x.key), desc: M.get(x.key) }; if (r.desc.split(a).length !== 2) { console.log('✗ 找不到', n, a.slice(0, 20)); continue; } r.desc = r.desc.replace(a, () => b); R.set(x.key, r); }
for (const r of R.values()) { const c = check({ desc: r.from, artist: r.artist, album: r.album, year: '', genres: [] }, r.desc); if (c.p.length) console.log('✗', r.key, c.p); }
fs.writeFileSync(of, JSON.stringify([...R.values()], null, 1) + '\n'); console.log(R.size, '張');
