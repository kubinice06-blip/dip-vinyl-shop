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
  /* 解牌：前四題算出心情，第五題是那件事現在怎樣，兩個一起挑一份。答案只拿來挑，不會出現在字裡。這一格最近都看過了，換第二像的心情 */
  const read = (A, t, recent = []) => {
    const p = post(A), mx = Math.max(...p), by = M.map((_, m) => m).sort((a, b) => p[b] - p[a]).map(m => M[m].id), n = A.reduce((s, [q, o]) => s + q + o, 0), at = k => D.read[k].map((x, i) => ({ k, id: k + i, ...x })).filter(x => x.t === t);
    const C = (mx < D.flat ? ['balance', by[0], by[1]] : by.slice(0, 3)).map(at), L = C.map(L => L.filter(x => !recent.includes(x.id))).find(L => L.length) || C[0], x = L[n % L.length];
    return { p, ...x, flat: x.k === 'balance', m: M.findIndex(m => m.id === x.k) };
  };
  return { P, post, next, top, read };
};
