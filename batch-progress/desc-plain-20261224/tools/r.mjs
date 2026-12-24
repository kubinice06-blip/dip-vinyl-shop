#!/usr/bin/env node
// 補資料重寫（research-list.json）。repo 根執行。c 例：r01
//   node …/r.mjs cut <cards.json> <packs.json> [append]  切份（底稿不進 git，放 r/work）
//   node …/r.mjs kit <S> r38 …／fill <S> r38 …  在別的工作階段重建底稿（tools/wiki/kit.sh 包好了）
//   node …/r.mjs facts r01     驗研究稿
//   node …/r.mjs prep r01      併成寫作卡單 r/work/r01-w.json
//   node …/r.mjs qa r01        機器檢查成稿
//   node …/r.mjs view r01      只印新稿；pair r01 新稿＋facts＋舊稿
//   node …/r.mjs rows <name> r01 r02 …
//   node …/r.mjs apply e.json   主線改稿 [{id, old, new, why}] 或 [{id, need}]，記到 r/review/main.json
import fs from 'node:fs';
import { check } from './plain.mjs';
const [cmd, a, ...rest] = process.argv.slice(2), D = 'batch-progress/desc-plain-20261224', R = D + '/r';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8')), W = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1));
const cards = c => J(`${R}/work/${c}.json`), facts = c => new Map(J(`${R}/facts/${c}.json`).map(x => [x.id, x]));
// 底稿太長時：英文頁之外最多留兩種語言（藝人母語優先：日中韓 > 其他），總長約 14000 字
const trim = p => { const en = p.pages.filter(q => q.lang === 'en'), o = p.pages.filter(q => q.lang !== 'en').sort((x, y) => (/ja|zh|ko/.test(y.lang) - /ja|zh|ko/.test(x.lang)) || y.text.length - x.text.length).slice(0, 2); const L = en[0]?.text.length > 5000 ? 2200 : 4000; for (const q of o) q.text = q.text.slice(0, L); p.pages = [...en, ...o]; if (p.artistNative) p.artistNative = p.artistNative.slice(0, 2); if (en[0]?.text.length > 3000 && p.artist) p.artist.hit = p.artist.hit.slice(0, 600); };
// 只重建指定份的底稿：kit <S> r38 r39 → S/cards.json；抓完維基後 fill <S> r38 r39
if (cmd === 'kit' || cmd === 'fill') { const I = J(`${R}/index.json`).filter(x => rest.includes(x.id)); const all = new Map(fs.readdirSync(D + '/work').filter(f => /^c\d+\.json$/.test(f)).flatMap(f => J(`${D}/work/${f}`)).map(x => [x.id, x])), L = new Map(J(D + '/research-list.json').map(x => [x.key, x])), seed = new Map(J('seed_cards.json').map(r => [(r[0] + '|' + r[1]).toLowerCase(), r]));
  const mk = id => { const k = all.get(id), l = L.get(k.key), r = seed.get(k.key); return { id, key: k.key, artist: r[0], album: r[1], year: r[6], classic: r[2], genres: r[5], composer: r[7] || '', desc: k.desc, older: k.older || '', why: l.why, codes: l.codes }; };
  if (cmd === 'kit') { fs.mkdirSync(a, { recursive: true }); W(a + '/cards.json', I.flatMap(x => x.ids.map(mk))); console.log('cards', I.reduce((n, x) => n + x.n, 0)); }
  else { const P = J(a + '/packs.json'); fs.mkdirSync(R + '/work', { recursive: true }); for (const x of I) W(`${R}/work/${x.id}.json`, x.ids.map(mk).map(c => { const p = P[c.key]; const links = p.pages[0]?.links; for (const q of p.pages) delete q.links; trim(p); return { ...c, pack: { level: p.level, pages: p.pages, artist: p.artist, artistNative: p.artistNative, links } }; })); console.log('fill', I.length); } }
if (cmd === 'cut') {
  const C = J(a), P = J(rest[0]), full = [], thin = [];
  for (const c of C) (P[c.key].level === 'full' ? full : thin).push(c);
  const old = rest[1] === 'append' ? J(`${R}/index.json`) : [], idx = [...old]; let n = old.length; // append：接在既有份號後面
  const go = (list, size, kind) => { list.sort((x, y) => x.artist < y.artist ? -1 : 1); const N = Math.ceil(list.length / size); for (let i = 0; i < N; i++) { const s = list.slice(Math.floor(i * list.length / N), Math.floor((i + 1) * list.length / N)); const id = 'r' + String(++n).padStart(2, '0'); W(`${R}/work/${id}.json`, s.map(c => { const p = P[c.key]; const links = p.pages[0]?.links; for (const q of p.pages) delete q.links; trim(p); return { ...c, pack: { level: p.level, pages: p.pages, artist: p.artist, artistNative: p.artistNative, links } } })); idx.push({ id, kind, n: s.length, ids: s.map(c => c.id) }); } };
  go(full, 12, 'full'); go(thin, 8, 'thin'); fs.writeFileSync(`${R}/index.json`, JSON.stringify(idx)); console.log(full.length, thin.length, idx.length, '份', '新份', idx.slice(old.length).map(x => x.id + x.kind[0]).join(' '));
}
if (cmd === 'facts') { let bad = 0; const F = fs.existsSync(`${R}/facts/${a}.json`) ? facts(a) : new Map();
  for (const c of cards(a)) { const f = F.get(c.id), p = []; if (!f) p.push('缺'); else { if (!(f.facts || []).length) p.push('沒有 facts'); for (const x of f.facts || []) { if (!/^https?:\/\/\S+\.\S+/.test(x.src || '')) p.push('src 不是網址：' + String(x.src).slice(0, 40)); if (!['what', 'story', 'sound', 'after'].includes(x.block)) p.push('block ' + x.block); } const ns = (f.facts || []).filter(x => x.block === 'sound').length; if (ns < 3 && f.coverage?.sound === 'ok') p.push('sound 標 ok 卻只有 ' + ns + ' 條'); if (!f.feel && f.coverage?.sound !== 'none') p.push('缺 feel'); }
    if (p.length) { bad++; console.log('✗', c.id, c.artist, '/', c.album, p.join('；')); } }
  const v = [...F.values()]; console.log(bad ? `✗ ${bad} 張要修` : `✓ ${v.length} 張`, 'sound', JSON.stringify(v.reduce((m, x) => (m[x.coverage?.sound] = (m[x.coverage?.sound] || 0) + 1, m), {}))); process.exit(bad ? 1 : 0); }
const merged = c => { const F = facts(c); return cards(c).map(x => { const f = F.get(x.id) || {}; return { id: x.id, artist: x.artist, album: x.album, year: x.year, genres: x.genres, composer: x.composer || undefined, facts: f.facts, feel: f.feel, hook: f.hook, coverage: f.coverage, notes: f.notes, desc: x.desc, older: x.older, key: x.key }; }); };
if (cmd === 'prep') { W(`${R}/work/${a}-w.json`, merged(a).map(({ key, ...x }) => x)); console.log(`→ ${R}/work/${a}-w.json`); }
const qc = c => ({ ...c, desc: (c.facts || []).map(f => f.text).join(' ') + ' ' + (c.notes || ''), older: '' });
if (cmd === 'qa') { const M = new Map(merged(a).map(x => [x.id, x])), O = J(`${R}/out/${a}.json`); let bad = 0; const f4 = new Map(), seen = new Set();
  for (const r of O) { const c = M.get(r.id); seen.add(r.id); if (!c) { console.log('✗ id', r.id); bad++; continue; } if (r.need) continue; if (!r.desc) { console.log('✗', r.id, '沒有 desc'); bad++; continue; }
    const { p, s, n } = check(qc(c), r.desc); const k = [...r.desc.replace(/\s/g, '')].slice(0, 4).join(''); if (f4.has(k)) s.push('開頭四字同 ' + f4.get(k)); f4.set(k, r.id); if (p.length) bad++; if (p.length || s.length) console.log(p.length ? '✗' : '·', r.id, n, [...p, ...s.map(x => `（${x}）`)].join('、')); }
  for (const i of M.keys()) if (!seen.has(i)) { console.log('✗ 缺', i); bad++; }
  console.log(bad ? `✗ ${bad} 張有硬傷` : '✓ 沒有硬傷', `｜寫好 ${O.filter(r => r.desc && !r.need).length}、退回 ${O.filter(r => r.need).length}`); process.exit(bad ? 1 : 0); }
if (cmd === 'view') for (const r of J(`${R}/out/${a}.json`)) if (r.desc && !r.need) console.log(`${r.id} ${r.desc}\n`);
if (cmd === 'pair') { const O = new Map(J(`${R}/out/${a}.json`).map(x => [x.id, x])); for (const c of merged(a)) { const r = O.get(c.id) || {}; console.log(`\n#${c.id} ${c.artist}《${c.album}》${c.year} [${[].concat(c.genres || []).join('/')}]\n新：${r.need ? '【退回】' + r.need : r.desc}\nfacts：\n${(c.facts || []).map(f => `- [${f.block}] ${f.text} <${f.src}>`).join('\n')}\nnotes：${c.notes || '—'}`); } }
if (cmd === 'rows') { const sw = new Map(J(`${D}/rows/word-swap.json`).map(x => [x.key, x.desc])); /* 12-24 換過「主事者」的卡，現行稿是換詞後那版 */ const rows = [], need = []; let bad = 0; for (const c of rest) { const M = new Map(merged(c).map(x => [x.id, x])); for (const r of J(`${R}/out/${c}.json`)) { const k = M.get(r.id); if (r.need || !r.desc) { need.push({ key: k.key, id: k.id, why: r.need || '沒寫' }); continue; } const q = check(qc(k), r.desc); if (q.p.length) { console.log('✗', c, r.id, q.p.join('、')); bad++; continue; } rows.push({ key: k.key, artist: k.artist, album: k.album, desc: r.desc, from: sw.get(k.key) || k.desc }); M.delete(r.id); } }
  W(`${D}/rows/${a}.json`, rows); console.log(`${a}：上線列 ${rows.length}，退回 ${need.length}，問題 ${bad}`, need.map(x => x.key)); }
if (cmd === 'apply') { const E = J(a), lf = `${R}/review/main.json`, log = fs.existsSync(lf) ? J(lf) : []; let n = 0; const left = new Set(E);
  for (const f of fs.readdirSync(R + '/out')) { const o = J(`${R}/out/${f}`); let ch = 0;
    for (const e of E) { const r = o.find(x => x.id === e.id); if (!r) continue; left.delete(e);
      if (e.need) { r.need = e.need; delete r.desc; } else { const k = r.desc ? r.desc.split(e.old).length - 1 : 0; if (k !== 1) { console.log('✗ 找不到或不唯一', e.id, e.old); continue; } r.desc = r.desc.replace(e.old, () => e.new); }
      ch++; n++; log.push(e); }
    if (ch) W(`${R}/out/${f}`, o); }
  for (const e of left) console.log('✗ 沒有這個 id', e.id); W(lf, log); console.log(`套用 ${n}/${E.length}`); }
