#!/usr/bin/env node
// 聽感逐張改稿：把代理交的「原文=>新文」套到現行稿、檢查、匯出。repo 根執行。
//   node …/sound-apply.mjs check <cards.json> <in.txt> <out.txt>      代理自查用
//   node …/sound-apply.mjs show <cards.json> <in.txt> <out.txt> [--full|--new]   主線審稿用：每張只印拿掉與換上的字（--new 只印有加新字的地方）
//   node …/sound-apply.mjs rows <cards.json> <rows.json> <log.json> <out.txt …>
import fs from 'node:fs'; import { check } from './plain.mjs';
const [cmd, cf, a1, a2, ...rest] = process.argv.slice(2), J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const C = new Map(J(cf).map(x => [x.n, x])), TY = ['fix', 'more', 'cut', 'word', 'keep'], N = { fix: '寫錯，改正', more: '改成有根據的寫法', cut: '沒把握，拿掉', word: '只改錯字', keep: '不用動' };
function parse(f) { const M = new Map(), err = []; let k;
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l.trim()) continue;
    if (l[0] === '@') { const [i, v, ...w] = l.slice(1).split('|'); k = +i; if (!TY.includes(v)) err.push(`${k} 類型不對：${v}`); if (M.has(k)) err.push(`${k} 重複`); M.set(k, { v, w: w.join('|').trim(), e: [], s: [], note: [] }); }
    else if (!k) err.push('開頭不是 @'); else if (l[0] === '!') M.get(k).note.push(l.slice(1).trim());
    else if (l[0] === '=' && l[1] !== '>') M.get(k).s.push(l.slice(1).trim());
    else { const i = l.indexOf('=>'); if (i < 1) err.push(`${k} 看不懂這行：${l.slice(0, 30)}`); else M.get(k).e.push([l.slice(0, i), l.slice(i + 2)]); } }
  return { M, err }; }
function apply(x, m, wikiText) { let t = x.desc; const p = [];
  for (const [a, b] of m.e) { const c = t.split(a).length - 1; if (c !== 1) { p.push(`原文找到 ${c} 次：「${a.slice(0, 24)}」`); continue; } t = t.replace(a, () => b); }
  t = t.replace(/班鳩琴|班卓琴/g, '斑鳩琴');
  if (m.v === 'keep' && m.e.length) p.push('keep 不該有改動'); if (m.v !== 'keep' && t === x.desc) p.push('說要改，但沒有改到');
  if (m.v !== 'keep' && !m.w) p.push('沒寫理由');
  const r = m.v === 'keep' ? { p: [], s: [], n: 0 } : check({ desc: x.desc + ' ' + (x.facts || []).map(f => f.text).join(' ') + ' ' + wikiText, artist: x.artist, album: x.album, year: x.year, genres: x.genres }, t);
  if (/。。|，。|，，|；。|、。|：。|^[，。]/.test(t)) p.push('標點接錯'); return { t, p: [...p, ...r.p], s: r.s, n: [...t].length }; }
if (cmd === 'check' || cmd === 'show') { const inp = fs.readFileSync(a1, 'utf8'), bl = new Map(inp.split('\n\n----\n\n').map(b => [+b.match(/^@(\d+)/)[1], b])), { M, err } = parse(a2); let bad = err.length; err.forEach(e => console.log('✗', e)); const c = {};
  for (const n of bl.keys()) if (!M.has(n)) { bad++; console.log('✗ 缺', n); }
  for (const [n, m] of M) { if (!bl.has(n)) { console.log('✗ 不在這份', n); bad++; continue; } c[m.v] = (c[m.v] || 0) + 1; const x = C.get(n), r = apply(x, m, bl.get(n)); if (r.p.length) bad++;
    if (cmd === 'show' && (m.v !== 'keep' || m.note.length)) { console.log(`\n#${n} ${m.v} ${x.artist}《${x.album}》${r.n || ''}${rest.includes('--new') && m.v === 'cut' ? '' : '｜' + m.w}${m.s.length && !rest.includes('--new') ? '｜' + m.s.join('；') : ''}`); if (rest.includes('--full')) console.log(r.t); else if (rest.includes('--new')) { for (const [a, b] of m.e) { let i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; if (b.length - i - j > 3) console.log(` −${a.length > 46 ? a.slice(0, 22) + '⋯' + a.slice(-20) : a}\n +${b}`); } } else for (const [a, b] of m.e) console.log(` −${a}\n +${b}`); m.note.forEach(q => console.log(' !' + q)); }
    if (r.p.length || r.s.length) console.log(r.p.length ? '✗' : '·', n, [...r.p, ...r.s.map(q => `（${q}）`)].join('、')); }
  console.log(bad ? `✗ ${bad} 處要修` : '✓ 沒有硬傷', c); process.exit(bad && cmd === 'check' ? 1 : 0); }
if (cmd === 'rows') { const R = [], L = []; for (const f of rest) { const { M } = parse(f); for (const [n, m] of M) { const x = C.get(n), r = apply(x, m, x.desc + ' '); const hard = r.p.filter(q => !/字數/.test(q)); if (hard.length || r.p.length) console.log('✗', f, n, r.p); if (hard.length) continue; L.push({ key: x.key, type: N[m.v], why: m.w || null, edits: m.e, sources: m.s, note: m.note.length ? m.note : undefined }); if (m.v !== 'keep') R.push({ key: x.key, artist: x.artist, album: x.album, from: x.desc, desc: r.t }); } }
  fs.writeFileSync(a1, JSON.stringify(R, null, 1) + '\n'); fs.writeFileSync(a2, JSON.stringify(L, null, 1) + '\n'); console.log(`共 ${L.length} 張，要動 ${R.length} 張`, L.reduce((q, l) => (q[l.type] = (q[l.type] || 0) + 1, q), {})); }
