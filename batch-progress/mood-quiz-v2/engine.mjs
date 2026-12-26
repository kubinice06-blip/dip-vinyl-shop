// 五題 → 看他洩了哪一種底、什麼心情 → 挑一份解題、一張牌。頁面跟檢查腳本共用這一份。
export const makeEngine = D => {
  const M = D.moods.map(m => m.id), bare = t => t.replace(/[「」『』。，？！、：\s]/g, ''), U = Object.entries(D.read).flatMap(([k, L]) => L.map((x, i) => ({ k, id: k + i, ...x, all: bare(x.out + x.say + x.p.join('')) })));
  const sum = (A, key) => { const s = {}; for (const [q, o] of A) { const L = D.q[q][key]; for (const w of L) for (const k in w) s[k] = (s[k] || 0) - w[k] / 4 * D.base; for (const k in L[o]) s[k] = (s[k] || 0) + L[o][k]; } return s; };
  const top = (q, o) => { const w = D.q[q].m[o], k = Object.keys(w).sort((a, b) => w[b] - w[a])[0]; return M.indexOf(k); };      // 這個選項最像哪一種心情，星星用那個顏色；沒有就 -1
  const cut = o => { const t = bare(o), L = []; for (let i = 0; i + 4 <= t.length; i++) L.push(t.slice(i, i + 4)); return L; };
  const hits = (A, t) => A.some(([q, o]) => { const x = D.q[q].x[o]; return cut(D.q[q].o[o]).some(g => t.includes(g)) || (x && new RegExp(x).test(t)); });      // 唸到他剛剛選的字，就不要給他
  const next = (A, asked = [], not = -1, rnd = Math.random) => {      // 二十題分五類，一局一類一題，玩四次才會重複。前兩題隨便抽，第三題開始問能確認前面猜測的
    if (!asked.length && !A.length && not < 0) return 0;      // 第一次玩，從店主那一題開始
    const done = new Set(A.map(a => D.q[a[0]].g)); let L = [...new Set(D.q.map(x => x.g))].filter(g => !done.has(g)).flatMap(g => { const C = D.q.map((_, i) => i).filter(i => D.q[i].g === g && i !== not), F = C.filter(i => !asked.includes(i)); return F.length ? F : C.sort((a, b) => asked.indexOf(a) - asked.indexOf(b)).slice(0, 2); }); const F = L.filter(i => !asked.includes(i)); if (F.length) L = F;
    const K = A.length < 2 ? [] : Object.entries(sum(A, 't')).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return L.map(i => [i, K.reduce((s, [k, v]) => s + v * Math.max(...D.q[i].t.map(w => w[k] || 0)), 0) + rnd()]).sort((a, b) => b[1] - a[1])[0][0];
  };
  const read = (A, recent = []) => {
    const K = sum(A, 't'), Q = sum(A, 'm'), n = A.reduce((s, [q, o]) => s * 7 + q * 4 + o, 1), fit = x => x.t === '*' ? D.any : (D.lean[x.t[0]] || 0) + [...x.t].reduce((s, k, i) => s + (i ? Math.max(0, K[k] || 0) / 2 : K[k] || 0), 0);      // 第一個字母是主要的，後面的算一半
    let L = U.map((x, i) => [x, 2 * fit(x) + (x.k === 'balance' ? D.calm : Q[x.k] || 0) + ((n * 31 + i * 17) % 97) / 97 * .3]); const ok = L.filter(([x]) => !hits(A, x.all)); if (ok.length) L = ok; const F = L.filter(([x]) => !recent.includes(x.id)); if (F.length) L = F;
    const x = L.sort((a, b) => b[1] - a[1])[0][0]; return { ...x, K, Q };
  };
  const kind = x => 'HKPCL'.includes(x.t[0]) ? 'p' : x.t[0] === 'G' ? 'g' : 'n', tell = (c, x) => c.s + c[kind(x)];      // 牌那一段：先講這張專輯，再講那件事；好事一句，講人的一句
  const head = x => 'HK'.includes(x.t[0]) ? '講到那個人，' : 'PCL'.includes(x.t[0]) ? '最近的你，' : '你放在心裡的那件事，';
  const cards = (x, A) => { const of = m => D.cards.filter(c => (!m || c.m === m) && !hits(A, bare(tell(c, x)))); return [of(x.k), of('balance'), of()].find(L => L.length) || D.cards.filter(c => c.m === x.k); };      // 那種心情的牌全都唸到他選的，就換別種心情的
  return { sum, top, next, read, tell, head, cards, hits, bare };
};
