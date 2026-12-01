// rewrite 線切批（2026-12-01）：retriage.json 裡 grade ∈ {severe, rewrite} 且經典度 ≥4、仍在 seed 且無 tier 的一般卡。
// 順序：中日韓台（藝人或盤名有 CJK）→ 其餘；同類內按藝人聚在一起（藝人以其最高經典度排前），每批 30。
//   node …/cut.mjs [--write]   → batches.json（{"rw-001":[key…]}）、rewrite-descs.json（11-18 當下現行簡介）、batch-table.md
import fs from 'node:fs';
const D = 'batch-progress/desc-rewrite-20261201', R = 'batch-progress/desc-retriage-20261118';
const cjk = v => /[぀-ヿ㐀-鿿豈-﫿가-힯]/.test(String(v || ''));
const seed = new Map(JSON.parse(fs.readFileSync('seed_cards.json', 'utf8')).map(r => [`${r[0].toLowerCase()}|${r[1].toLowerCase()}`, r]));
const tri = JSON.parse(fs.readFileSync(R + '/retriage.json', 'utf8'));
const want = tri.filter(x => (x.grade === 'severe' || x.grade === 'rewrite') && (x.classic || 0) >= 4);
const drop = { notInSeed: [], tier: [] };
const pool = want.filter(x => { const s = seed.get(x.k); if (!s) { drop.notInSeed.push(x.k); return false; } if (s[8]) { drop.tier.push(x.k); return false; } return true; });
const descs = new Map(fs.readdirSync(R + '/triage/in').flatMap(f => JSON.parse(fs.readFileSync(R + '/triage/in/' + f, 'utf8'))).map(c => [c.k, c]));
const cls = x => cjk(x.artist) || cjk(x.album) ? 0 : 1;
const label = ['中日韓台', '經典度≥4'];
const by = new Map();
for (const x of pool) { const c = cls(x), a = x.artist.toLowerCase(); const g = by.get(c + '|' + a) || { c, a, max: 0, rows: [] }; g.rows.push(x); g.max = Math.max(g.max, x.classic || 0); by.set(c + '|' + a, g); }
const groups = [...by.values()].sort((p, q) => p.c - q.c || q.max - p.max || (p.a < q.a ? -1 : 1));
const order = groups.flatMap(g => g.rows.sort((p, q) => (q.classic || 0) - (p.classic || 0) || (p.album < q.album ? -1 : 1)));
const out = {}, rows = [];
for (let i = 0, n = 1; i < order.length; i += 30, n++) {
  const part = order.slice(i, i + 30), name = 'rw-' + String(n).padStart(3, '0');
  out[name] = part.map(x => x.k);
  const cs = [...new Set(part.map(cls))].map(c => label[c]).join('＋');
  rows.push(`| ${name} | ${cs}（${part[0].artist} … ${part[part.length - 1].artist}） | ${part.length} | | |`);
}
console.log(`目標 ${want.length}（severe ${want.filter(x => x.grade === 'severe').length}＋rewrite ${want.filter(x => x.grade === 'rewrite').length}）；不在 seed ${drop.notInSeed.length}、已有 tier ${drop.tier.length}；切 ${order.length} 張 → ${rows.length} 批；中日韓台 ${order.filter(x => cls(x) === 0).length}、其餘 ${order.filter(x => cls(x) === 1).length}`);
if (drop.notInSeed.length || drop.tier.length) console.log('排除：', JSON.stringify(drop));
if (process.argv.includes('--write')) {
  fs.writeFileSync(D + '/batches.json', JSON.stringify(out, null, 1));
  fs.writeFileSync(D + '/rewrite-descs.json', JSON.stringify(order.map(x => { const c = descs.get(x.k) || {}; return { k: x.k, artist: x.artist, album: x.album, year: x.year, classic: x.classic, grade: x.grade, codes: x.codes, why: x.why, desc: c.desc ?? null }; }), null, 1));
  fs.writeFileSync(D + '/batch-table.md', rows.join('\n') + '\n'); console.log('已寫 batches.json、rewrite-descs.json、batch-table.md');
} else console.log(rows.slice(0, 5).join('\n'));
