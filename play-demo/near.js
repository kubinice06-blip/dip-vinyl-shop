// 「像不像」：子類型（第二、三層，越少見的類別越算數）× 星圖座標近不近。跟評估時試算的同一套
window.SkyNear = (() => {
  const L = (p, n) => p.split('/').slice(0, n).join('/');
  // cards：[{ i, a, x, y, z, p:[路徑…] }]，全部同一個主類型 g
  function build(cards, g) {
    const N = cards.length, df = new Map(), nodes = cards.map(c => { const s = new Set(); for (const p of c.p) if (p.startsWith(g + '/')) { s.add(L(p, 2)); if (p.split('/').length > 2) s.add(p); } for (const n of s) df.set(n, (df.get(n) || 0) + 1); return s; });
    const vec = nodes.map(s => { const m = new Map(); let q = 0; for (const n of s) { const v = Math.log(N / df.get(n)); m.set(n, v); q += v * v; } q = Math.sqrt(q) || 1; for (const [k, v] of m) m.set(k, v / q); return m; });
    const by = new Map(); cards.forEach((c, k) => { if (!by.has(c.a)) by.set(c.a, []); by.get(c.a).push(k); });
    return { cards, vec, by, nodes };
  }
  // 某位藝人的「附近」：每張卡一個 0～1 的分數
  function around(B, artist, sigma = .6, pow = 2) {
    const ids = B.by.get(artist) || [], w = new Float64Array(B.cards.length); if (!ids.length) return w;
    const q = new Map(); let s = 0; for (const i of ids) for (const [n, v] of B.vec[i]) q.set(n, (q.get(n) || 0) + v / ids.length); for (const v of q.values()) s += v * v; s = Math.sqrt(s) || 1;
    for (let i = 0; i < w.length; i++) { let c = 0; for (const [n, v] of B.vec[i]) { const x = q.get(n); if (x) c += x / s * v; } if (!c) continue; let d = 1e9; const m = B.cards[i]; for (const k of ids) { const o = B.cards[k], e = (m.x - o.x) ** 2 + (m.y - o.y) ** 2 + (m.z - o.z) ** 2; if (e < d) d = e; } w[i] = Math.pow(c, pow) * Math.exp(-d / (2 * sigma * sigma)); }
    return w;
  }
  return { build, around };
})();
