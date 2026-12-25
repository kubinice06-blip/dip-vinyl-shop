// 五題 → 心情 → 抽牌 → 解牌。頁面跟檢查腳本共用這一份。
export const makeEngine = D => {
  const M = D.moods, nM = M.length, S4 = 1.2;
  const P = D.q.map(q => M.map((_, m) => { const s = q.p.reduce((t, r) => t + r[m], 0); return q.p.map(r => (r[m] + S4) / (s + 4 * S4)); }));
  const avg = P.map(T => [0, 1, 2, 3].map(o => T.reduce((t, r) => t + r[o], 0) / nM));
  const lift = (q, o, m) => Math.log(P[q][m][o] / avg[q][o]);      // 這個答案有多像「這種心情的人才會選的」
  const post = A => { const s = M.map((_, m) => A.reduce((t, [q, o]) => t + Math.log(P[q][m][o]), 0)), mx = Math.max(...s), e = s.map(x => Math.exp(x - mx)), z = e.reduce((a, b) => a + b); return e.map(x => x / z); };
  const H = p => -p.reduce((t, x) => t + (x > 1e-9 ? x * Math.log(x) : 0), 0);
  const top = (q, o) => { const c = M.map((_, m) => P[q][m][o]); return c.indexOf(Math.max(...c)); };
  const next = (A, asked = [], not = -1, rnd = Math.random) => {      // 問完最能縮小範圍的八題裡抽一題；最近問過的、同一個梗的先不問；第一題一定是憑直覺的
    const used = [...A.map(a => a[0]), not], twin = new Set(D.twin.filter(g => g.some(i => used.includes(i))).flat()), old = new Set(asked), p = post(A);
    let L = D.q.map((_, i) => i).filter(i => !used.includes(i) && !twin.has(i)); const F = L.filter(i => !old.has(i)); if (F.length > 8) L = F;
    if (!A.length) { const T = L.filter(i => D.q[i].id[0] === 'p'); if (T.length) L = T; }
    const R = L.map(i => { let e = 0; for (let o = 0; o < 4; o++) { const r = p.map((x, m) => x * P[i][m][o]), z = r.reduce((a, b) => a + b); e += z * H(r.map(x => x / z)); } return [i, e]; }).sort((a, b) => a[1] - b[1]).slice(0, A.length ? 8 : 20);
    return R[Math.floor(rnd() * R.length)][0];
  };
  /* 也帶一點哪一種：第一種心情講不通的地方，誰最講得通。跟「這種心情的人本來就會答成這樣」比，多出來的才算；都沒有多就是很純的一種 */
  const more = (q, o, m, j) => Math.max(0, lift(q, o, j) - Math.max(0, lift(q, o, m)));
  const second = (A, m) => {
    const z = M.map((_, j) => { if (j === m) return -9; let g = 0, v = 0; for (const [q, o] of A) { const e = P[q][m].reduce((t, x, k) => t + x * more(q, k, m, j), 0); g += more(q, o, m, j) - e; v += P[q][m].reduce((t, x, k) => t + x * (more(q, k, m, j) - e) ** 2, 0); } return g / Math.sqrt(v + .02); });
    return M.map((_, j) => j).filter(j => z[j] > D.gap).sort((x, y) => z[y] - z[x]);
  };
  /* 解牌：先看是哪一種心情，再看也帶一點哪一種，拿那一份。五題的答案只拿來挑，不會出現在字裡。最近看過的先不拿 */
  const read = (A, recent = []) => {
    const p = post(A), m = p.indexOf(Math.max(...p)), flat = p[m] < D.flat, k = flat ? 'balance' : M[m].id, L = D.read[k], seen = i => recent.includes(k + i);
    const C = flat ? L.map((_, i) => (i + A.reduce((t, [q, o]) => t + q + o, 0)) % L.length) : [...second(A, m).slice(0, 2), m].map(j => L.findIndex(x => x.w.includes(M[j].id)));
    const i = C.find(x => !seen(x)) ?? L.findIndex((_, x) => !seen(x)), at = i < 0 ? C[0] : i;
    return { p, flat, m: flat ? -1 : m, two: flat ? -1 : (second(A, m)[0] ?? m), id: k + at, ...L[at] };
  };
  return { P, post, second, next, top, lift, read };
};
