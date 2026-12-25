// 心情選歌準不準：同一批人回答「這種心情的人會選哪個」，拿兩個人的答案當判定表，用第三個人的答案來考
//   node batch-progress/mood-quiz-v2/sim.mjs                 舊題＋現在的規則、舊題＋新規則、新題＋新規則、一次問幾題（約 20 秒）
//   node batch-progress/mood-quiz-v2/sim.mjs --vectors out   另外輸出算命攤要用的 vectors（mood-quiz.json 那種格式）
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), D = JSON.parse(fs.readFileSync(path.join(ROOT, 'batch-progress/mood-quiz-v2/sim-votes.json'), 'utf8')), LIVE = JSON.parse(fs.readFileSync(path.join(ROOT, 'mood-quiz.json'), 'utf8'));
const MS = D.moods, nM = MS.length, NB = LIVE.targets._neighbors, AX = ['E', 'M', 'X', 'O', 'S'], sum = a => a.reduce((x, y) => x + y, 0), pct = x => (x * 100).toFixed(1) + '%';
const rand = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const roll = (p, r) => { let x = r(); for (let i = 0; i < p.length; i++) { x -= p[i]; if (x <= 0) return i; } return p.length - 1; };

/* ── 票 → 機率：每位答的人，每種心情十個人怎麼分到四個選項 ── */
export const table = (per, eps = .4) => MS.map((_, m) => { const s = [0, 0, 0, 0]; for (const v of per) v[m].forEach((n, o) => { s[o] += n + eps; }); const z = sum(s); return s.map(x => x / z); });

/* ── 新規則 ── */
export function engine(P, { K = 8, twin = [] } = {}) {
  const L = P.map(q => q.map(r => r.map(Math.log)));
  const post = A => { const s = MS.map((_, m) => sum(A.map(([q, o]) => L[q][m][o]))), mx = Math.max(...s), e = s.map(x => Math.exp(x - mx)), z = sum(e); return e.map(x => x / z); };      // 五個答案乘起來
  const gain = (p, q) => { let e = 0; const T = P[q]; for (let o = 0; o < 4; o++) { let z = 0, h = 0; for (let m = 0; m < nM; m++) { const x = p[m] * T[m][o]; z += x; if (x > 1e-15) h -= x * Math.log(x); } e += h + z * Math.log(z); } return e; };      // 問完這題，還剩多少分不清楚
  const next = (A, r) => { const no = new Set(A.map(a => a[0])); for (const g of twin) if (g.some(x => no.has(x))) for (const x of g) no.add(x); const p = post(A), R = P.map((_, q) => q).filter(q => !no.has(q)).map(q => [q, gain(p, q)]).sort((a, b) => a[1] - b[1]); return R[Math.floor(r() * Math.min(A.length ? K : 20, R.length))][0]; };
  return { post, next, best: A => { const p = post(A); return p.indexOf(Math.max(...p)); } };
}

/* ── 現在網站上的規則（五軸向量，跟 index.html 的 DipMood 同一套算式）── */
const TWIN = 'q_006 q_108 q_110 q_112 q_125,q_103 q_120,q_001 q_104 q_127,q_106 q_122 q_123,q_051 q_093,q_047 q_071,q_057 q_094,q_089 q_097,q_055 q_090,q_086 q_116,q_026 q_070,q_011 q_114'.split(',').map(g => g.split(' '));      // 跟 index.html 的 TWIN 一樣
function current(Q, vectors) {
  const at = new Map(Q.map((q, i) => [q.id, i])), tw = Q.map(q => TWIN.filter(g => g.includes(q.id)).flat().map(x => at.get(x)).filter(x => x != null)), block = A => { const no = new Set(A.map(a => a[0])); for (const [q] of A) for (const x of tw[q]) no.add(x); return no; };
  const T = LIVE.targets, tv = MS.map(m => AX.map(k => T[m][k] || 0)), W = AX.map(k => T._axisWeight?.[k] ?? 1), V = Q.map(q => q.o.map((_, i) => AX.map(k => vectors[`${q.id}-${i}`]?.[k] || 0))), dot = (a, b) => sum(a.map((x, i) => x * b[i])), len = a => Math.hypot(...a);
  const open = V.map(vs => { let t = 0; for (const m of tv) { const s = vs.map(v => dot(v, m)); t += Math.max(...s) - Math.min(...s); } return Math.pow(Math.max(t, .01), 4); }), pick = V.map(vs => tv.map(m => vs.reduce((b, v, k) => (dot(v, m) > dot(vs[b], m) ? k : b), 0)));
  const sep = (q, a, b) => { const d = tv[a].map((x, i) => x - tv[b][i]); return Math.abs(dot(V[q][pick[q][a]], d) - dot(V[q][pick[q][b]], d)); }, add = A => A.reduce((s, [q, o]) => s.map((x, i) => x + V[q][o][i]), [0, 0, 0, 0, 0]);
  const opener = (no, r) => { const w = open.map((x, q) => (no.has(q) ? 0 : x)), z = sum(w); return roll(w.map(x => x / z), r); };
  const next = (A, r) => { const no = block(A); if (A.length < 2) return opener(no, r); const c = add(A), n = len(c); if (n < .5) return opener(no, r); const C = tv.map((t, i) => [i, dot(c, t) / (n * len(t))]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); let bq = 0, bs = -1; for (let q = 0; q < Q.length; q++) { if (no.has(q)) continue; const s = sep(q, C[0], C[1]) + sep(q, C[0], C[2]) + sep(q, C[1], C[2]); if (s > bs) { bs = s; bq = q; } } return bq; };
  const best = A => { const s = add(A).map((x, i) => x * W[i]), n = len(s); if (n < (T._minMagnitude ?? 1.8)) return -1; const u = s.map(x => x * 2.4 / n); return tv.map((t, i) => [i, len(t.map((x, a) => u[a] - x))]).sort((a, b) => a[1] - b[1])[0][0]; };
  return { next, best };
}

/* ── 算命攤還在讀 vectors：從票數換算（這個選項的人偏哪幾種心情，就往那幾種的座標走）── */
export function vectorsOf(Q) { const out = {}; let L = []; for (const q of Q) { const P = table(q.per); q.o.forEach((_, o) => { const z = sum(P.map(r => r[o])), v = AX.map(k => sum(MS.map((m, i) => (P[i][o] / z - 1 / nM) * (LIVE.targets[m][k] || 0)))); out[`${q.id}-${o}`] = v; L.push(Math.hypot(...v)); }); } const k = 2 / (sum(L) / L.length); return Object.fromEntries(Object.entries(out).map(([id, v]) => [id, Object.fromEntries(AX.map((a, i) => [a, +(v[i] * k).toFixed(2)]))])); }

function exam(Q, make, { n = 5, N = 300 } = {}) { let hit = 0, near = 0, t = 0; const seen = new Map(), by = MS.map(() => 0);
  for (let f = 0; f < 3; f++) { const E = make(Q.map(q => q.per.filter((_, i) => i !== f))), real = Q.map(q => table([q.per[f]], .05)), r = rand(100 + f); for (let m = 0; m < nM; m++) for (let g = 0; g < N; g++) { const A = []; while (A.length < n) { const q = E.next(A, r); seen.set(q, (seen.get(q) || 0) + 1); A.push([q, roll(real[q][m], r)]); } const c = E.best(A); t++; if (c === m) { hit++; by[m]++; } if (c === m || NB[MS[m]].includes(MS[c])) near++; } }
  const use = [...seen.values()].map(x => x / t / n); return { hit: hit / t, near: near / t, many: Math.exp(-sum(use.map(x => x * Math.log(x)))), top: Math.max(...use) * n, by: by.map(x => x / 3 / N) }; }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ix = new Map(D.new.map((q, i) => [q.id, i])), twin = (D.twin || []).map(g => g.map(x => ix.get(x)).filter(x => x != null)), say = (t, s) => console.log(t.padEnd(18, '　'), '猜對', pct(s.hit), '｜連相近的也算', pct(s.near), '｜常出現的題', Math.round(s.many), '題，最常見的一題', pct(s.top));
  const live = Object.fromEntries(D.old.flatMap(q => q.o.map((_, i) => [`${q.id}-${i}`, LIVE.vectors[`${q.id}-${i}`]]))), nw = p => engine(p.map(x => table(x)), { twin }), S = exam(D.new, nw);
  say('舊題＋現在的規則', exam(D.old, () => current(D.old, live))); say('舊題＋新規則', exam(D.old, p => engine(p.map(x => table(x))))); say('新題＋新規則', S); console.log('  各種心情：' + MS.map((m, i) => `${m} ${Math.round(S.by[i] * 100)}`).join('、'));
  say('新題＋算命攤的規則', exam(D.new, p => { const Q = D.new.map((q, i) => ({ ...q, per: p[i] })); return current(Q, vectorsOf(Q)); }));
  for (const n of [3, 4, 5, 6, 7]) { const s = exam(D.new, nw, { n, N: 150 }); console.log(`  一次問 ${n} 題：猜對 ${pct(s.hit)}、連相近的也算 ${pct(s.near)}`); }
  const at = process.argv.indexOf('--vectors'); if (at > 0) { fs.writeFileSync(process.argv[at + 1], JSON.stringify(vectorsOf(D.new))); console.log('寫好', process.argv[at + 1]); }
}
