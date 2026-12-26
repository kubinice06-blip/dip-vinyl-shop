// 印幾份來讀：node try.mjs 7 14　　跑統計：node try.mjs 3 6000
import { data as D, MS, KIND } from './data.mjs'; import { makeEngine } from './engine.mjs';
let s = +(process.argv[2] || 7); const n = +(process.argv[3] || 14), rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const E = makeEngine(D), T = Object.keys(KIND), one = L => L[Math.floor(rnd() * L.length)];
/* 假玩家：心裡有一種事、一種心情，照這兩樣去選，偶爾隨便按。只拿來看規則有沒有壞掉，不代表真人 */
const pick = (q, t, m) => { const w = D.q[q].o.map((_, o) => Math.exp(1.2 * (D.q[q].t[o][t] || 0) + .7 * (D.q[q].m[o][m] || 0))); let r = rnd() * w.reduce((a, b) => a + b); for (let o = 0; o < 4; o++) { r -= w[o]; if (r < 0) return o; } return 3; };
let asked = [], recent = [];
const play = (t, m) => { const A = []; for (let k = 0; k < 5; k++) { const q = E.next(A, asked, -1, rnd); asked = [...asked.filter(i => i !== q), q]; A.push([q, pick(q, t, m)]); } const R = E.read(A, recent); recent = [...recent, R.id].slice(-16); return [A, R, one(E.cards(R, A))]; }, text = (R, c) => [...R.p, E.tell(c, R)].join('\n');
if (n > 100) {
  const pc = x => (x / n * 100).toFixed(1) + '%', got = {}, ids = {}, moods = {}; let k = 0, m2 = 0, say = 0; const len = [];
  for (let i = 0; i < n; i++) { if (i % 4 === 0) { asked = []; recent = []; } const t = one(T), m = one(MS), [A, R, c] = play(t, m); (got[t] ??= [0, 0])[1]++; if (R.t.includes(t)) { k++; got[t][0]++; } if (R.k === m) m2++; if (E.hits(A, E.bare(R.out + R.say + text(R, c)))) say++; len.push(text(R, c).length); ids[R.id] = (ids[R.id] || 0) + 1; moods[R.k] = (moods[R.k] || 0) + 1; }
  len.sort((a, b) => a - b); const u = Object.entries(ids).sort((a, b) => b[1] - a[1]), all = Object.entries(D.read).flatMap(([k, L]) => L.map((_, i) => k + i));
  console.log('那種心事有講到', pc(k), '（亂猜大約 13%）　心情一樣', pc(m2), '（亂猜 9%）　唸到他選的', say, '次　字數 中位', len[n >> 1], '最長', len.at(-1));
  console.log('每一種', Object.entries(got).map(([k, [a, b]]) => k + ' ' + Math.round(a / b * 100) + '%').join('  ')); console.log('心情', Object.entries(moods).map(([k, v]) => k + ' ' + pc(v)).join('  '));
  console.log('用到', u.length, '/', all.length, '　最常見', u.slice(0, 6).map(x => x[0] + ' ' + pc(x[1])).join(' '), '　沒抽到', all.filter(k => !ids[k]).join(' ') || '無');
} else for (let i = 0; i < n; i++) { const t = one(T), m = one(MS), [A, R, c] = play(t, m); console.log(`\n── 心裡：${KIND[t]}｜${m}\n${A.map(([q, o]) => '   ' + D.q[q].q + '　' + D.q[q].o[o]).join('\n')}\n→ ${R.id} ${R.t}　${c.a}《${c.b}》\n${E.head(R)}嘴巴上說「${R.out}」，心裡那句是「${R.say}」\n${text(R, c)}`); }
