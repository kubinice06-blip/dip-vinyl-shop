#!/usr/bin/env node
// 輕修卡重查（desc-plain-20261224）。repo 根執行。
//   node …/audit.mjs cut <live.json> <dir>       切成每檔 50 張的讀稿檔 c01…c71
//   node …/audit.mjs check <chunk.json> <out.json> 檢查一份判定：張數、id、欄位、quotes 是不是原文
import fs from 'node:fs';
const [cmd, a, b] = process.argv.slice(2);
const G = new Set(['ok', 'wording', 'research']);
if (cmd === 'cut') {
  const r = JSON.parse(fs.readFileSync(a, 'utf8')); fs.mkdirSync(b, { recursive: true });
  // 打散同藝人同批，避免整份都是同一種寫法
  const N = Math.ceil(r.length / 50), bins = Array.from({ length: N }, () => []);
  r.forEach((c, i) => bins[i % N].push({ id: i + 1, artist: c.artist, album: c.album, year: c.year, desc: c.desc }));
  bins.forEach((x, i) => fs.writeFileSync(`${b}/c${String(i + 1).padStart(2, '0')}.json`, JSON.stringify(x, null, 1)));
  console.log(N, bins.map(x => x.length).join(','));
}
if (cmd === 'check') {
  const c = new Map(JSON.parse(fs.readFileSync(a, 'utf8')).map(x => [x.id, x])), o = JSON.parse(fs.readFileSync(b, 'utf8')); let bad = 0;
  const seen = new Set();
  for (const r of o) {
    const k = c.get(r.id); const p = [];
    if (!k) p.push('id 不在卡單'); else {
      if (seen.has(r.id)) p.push('重複'); seen.add(r.id);
      if (!G.has(r.grade)) p.push('grade ' + r.grade);
      if (!Array.isArray(r.codes)) p.push('codes 要陣列');
      if (r.grade !== 'ok' && !(r.codes || []).length) p.push('不合格要有 codes');
      if (typeof r.music !== 'string') p.push('缺 music');
      for (const q of r.quotes || []) if (!k.desc.includes(q)) p.push('quote 不是原文：' + q);
    }
    if (p.length) { bad++; console.log(r.id, p.join('；')); }
  }
  for (const id of c.keys()) if (!seen.has(id)) { bad++; console.log('缺', id); }
  console.log(bad ? `✗ ${bad} 處要修` : `✓ ${o.length} 張`, JSON.stringify(o.reduce((m, r) => (m[r.grade] = (m[r.grade] || 0) + 1, m), {})));
  process.exit(bad ? 1 : 0);
}
// —— 以下在 repo 根執行，c 例：c12 ——
//   node …/audit.mjs prep c12    判 wording 的卡 → work/c12-w.json（含毛病與改法）
//   node …/audit.mjs view c12    只印改寫後的新稿（把關的讀者先看這個，不看原稿）
//   node …/audit.mjs pair c12    原稿／舊稿／新稿並排
const D = 'batch-progress/desc-plain-20261224';
const J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
if (cmd === 'prep') {
  const m = new Map(J(`${D}/audit/${a}-m.json`).map(x => [x.id, x]));
  const r = J(`${D}/work/${a}.json`).filter(c => m.get(c.id)?.grade === 'wording').map(c => { const v = m.get(c.id); return { ...c, problems: { codes: v.codes, quotes: v.quotes, fix: v.fix } }; });
  fs.writeFileSync(`${D}/work/${a}-w.json`, JSON.stringify(r, null, 1)); console.log(`${a}：要改寫 ${r.length} 張 → ${D}/work/${a}-w.json\nids=${r.map(x => x.id).join(',')}`);
}
if (cmd === 'view') for (const r of J(`${D}/out/${a}.json`)) if (r.desc && !r.need) console.log(`${r.id}\n${r.desc}\n`);
if (cmd === 'pair') { const w = new Map(J(`${D}/work/${a}.json`).map(x => [x.id, x])); for (const r of J(`${D}/out/${a}.json`)) { const c = w.get(r.id); console.log(`\n#${r.id} ${c.artist}《${c.album}》${c.year} [${(c.genres || []).join('/')}]\n原：${c.desc}\n舊：${c.older || '—'}\n新：${r.need ? '【退回】' + r.need : r.desc}`); } }
