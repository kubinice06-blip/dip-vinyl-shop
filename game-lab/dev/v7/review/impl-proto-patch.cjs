// 把 A1（色背 view）、A2（有本錢才唬）、A3（偏科牌）、v7safe／v7reader 補進 proto/engine.js（只在 scratchpad；repo 不動）
// 開關：環境變數 V7＝逗號分隔 a2,a3（沒有＝原樣）；V7STAT＝檔名 → 結束時寫每手統計
const fs = require('fs');
let s = fs.readFileSync(__dirname + '/engine.orig.js', 'utf8');
function rep(a, b) { const k = s.split(a).length - 1; if (k !== 1) throw new Error('anchor x' + k + ': ' + a.slice(0, 80)); s = s.replace(a, () => b); }

// 0) 開關與色背
rep("  const isAce = c => !!(c && c.tier);",
`  const isAce = c => !!(c && c.tier);
  const V7 = (() => { const e = (typeof process !== 'undefined' && process.env && process.env.V7) || ''; const o = {}; for (const k of e.split(',')) if (k) o[k] = true; return o; })();
  const backOf = c => !c ? null : isAce(c) ? (TIER_AXIS[c.tier] || topAttr(c)) : (c.back || (c.plus && c.plus.attr) || topAttr(c));
  const V7S = (typeof process !== 'undefined' && process.env && process.env.V7STAT) ? { rows: {} } : null;
  if (V7S) process.on('exit', () => { try { require('fs').writeFileSync(process.env.V7STAT, JSON.stringify(V7S.rows)); } catch (_) {} });
  const v7bump = (k, f) => { const r = V7S.rows[k] || (V7S.rows[k] = {}); r[f] = (r[f] || 0) + 1; };`);

// 1) A3：偏科牌（trialDeck；有主屬性、沒釘牌才換）
rep("    const deck = pin || (API._noCache || !POOL_INFO ? deckSlow(content, K, base, id, fl, M, u) : deckFast(content, K, base, E, id, tag, fl, M));",
`    let deck = pin || (API._noCache || !POOL_INFO ? deckSlow(content, K, base, id, fl, M, u) : deckFast(content, K, base, E, id, tag, fl, M));
    if (V7.a3 && M0 && !pin) {
      const n = base.length, cnt = d <= 5 ? [5, 2, 0] : d <= 15 ? [4, 2, 1] : [3, 2, 2];
      const oth = ATTRS.filter(a => a !== M0), sw = u('v7sub') < 0.5, cols = [M0, sw ? oth[0] : oth[1], sw ? oth[1] : oth[0]];
      const spec = a => trialPool(content).filter(c => topAxes(c).length === 1 && topAttr(c) === a && star(c, a) >= 4 && ATTRS.every(x => x === a || star(c, x) <= 3));
      const out2 = [], used = new Set();
      for (let k = 0; k < 3; k++) {
        const need = Math.round(cnt[k] * n / 7); if (!need) continue;
        const cand = spec(cols[k]).map(c => [u('v7|' + id + '|' + c.id), c]).sort((a, z) => a[0] - z[0] || (a[1].id < z[1].id ? -1 : 1)).map(x => x[1]);
        let got = 0; for (const c of cand) { if (got >= need || out2.length >= n) break; if (used.has(c.id)) continue; used.add(c.id); out2.push(c); got++; }
      }
      if (out2.length === n) deck = out2;
    }`);
rep("      return nv === s0 ? Object.assign({}, c) : Object.assign({}, c, { [m]: nv, plus: { attr: m, n: nv - s0 } });",
`      if (V7.a3 && M0 && !pin) { const m2 = topAttr(c), z0 = star(c, m2), z = b && !c.tier ? Math.min(K.buffCap, z0 + b) : z0; return z === z0 ? Object.assign({}, c, { back: m2 }) : Object.assign({}, c, { [m2]: z, plus: { attr: m2, n: z - z0 }, back: m2 }); }
      return nv === s0 ? Object.assign({}, c) : Object.assign({}, c, { [m]: nv, plus: { attr: m, n: nv - s0 } });`);

// 2) startDuel：記位數（統計用）
rep("    if (E.main && +eDef.mainBias > 0) E.mainBias = +eDef.mainBias;",
`    if (E.main && +eDef.mainBias > 0) E.mainBias = +eDef.mainBias;
    if (V7S && eDef.pos) E.v7pos = eDef.pos;
    if (V7.a2 && eDef.pos && !sc) st.v7 = { own: true };`);

// 3) A2：beginHand
rep("    const best = {}; for (const a of ATTRS) best[a] = bestIdx(E.hand, a, false);",
`    const own = !!(st.v7 && st.v7.own) && !(st.script && st.script.plays[st.n - 1]);
    const has = { c: false, o: false, h: false }, hasNA = { c: false, o: false, h: false };
    for (const c of E.hand) if (c) { has[backOf(c)] = true; if (!isAce(c)) hasNA[backOf(c)] = true; }
    const bestOwn = (a, noAce) => { let bi = -1, bs = -1, bp = -1; E.hand.forEach((c, i) => { if (!c || backOf(c) !== a || (noAce && isAce(c))) return; const z = eStarOf(c, a), p = power(c); if (z > bs || (z === bs && p > bp)) { bi = i; bs = z; bp = p; } }); return bi; };
    const best = {}; for (const a of ATTRS) best[a] = own ? bestOwn(a, false) : bestIdx(E.hand, a, false);`);
rep("      if (rel && hu('read') < rhoOf(st, CFG.mercy ? m : 0)) {\n        const pred = rel === 'counter' ? COUNTER_OF[plan] : rel === 'mirror' ? plan : BEATS[plan];\n        attr = COUNTER_OF[pred]; why = attr === plan ? 'readHonest' : 'read';\n      } else if (r < qNowOf(st, mOn)) {",
`      let rd = false;
      if (rel && hu('read') < rhoOf(st, CFG.mercy ? m : 0)) {
        const pred = rel === 'counter' ? COUNTER_OF[plan] : rel === 'mirror' ? plan : BEATS[plan];
        const t = COUNTER_OF[pred];
        if (!own || t === plan || hasNA[t]) { attr = t; why = attr === plan ? 'readHonest' : 'read'; rd = true; }
      }
      if (rd) {} else if (r < qNowOf(st, mOn)) {`);
rep("        attr = E.beta != null && E.beta < 1 && hu('beta') >= E.beta ? COUNTER_OF[plan] : BEATS[plan]; why = 'bluff';",
`        attr = E.beta != null && E.beta < 1 && hu('beta') >= E.beta ? COUNTER_OF[plan] : BEATS[plan]; why = 'bluff';
        if (own && !hasNA[attr]) { const o2 = ATTRS.find(a => a !== plan && a !== attr); if (hasNA[o2]) attr = o2; else { attr = plan; why = 'honest'; } }`);
rep("    if (idx < 0) idx = bestIdx(E.hand, attr, true);       // 唬人、讀你絕不出王牌",
`    if (idx < 0 && own) idx = bestOwn(attr, true);
    if (idx < 0 && own) idx = bestOwn(attr, false);
    if (idx < 0) idx = bestIdx(E.hand, attr, true);       // 唬人、讀你絕不出王牌`);
rep("      else if (u < nn + hh) { kind = 'half'; const two = ATTRS.filter(a => a !== plan); not = two[hu('not') < 0.5 ? 0 : 1]; }",
`      else if (u < nn + hh) { kind = 'half'; const two = ATTRS.filter(a => a !== plan); not = two[hu('not') < 0.5 ? 0 : 1]; if (own) { const hv = two.filter(a => has[a]); if (hv.length === 1) not = hv[0]; } }`);
// 統計：這手他有幾色、有沒有不虧色、不虧色是不是就是「照提示剋」
rep("    st.plan = { hint: { attr: plan, line, kind, not }, attr, idx, bluff: attr !== plan, why, mercy: mOn, rel };",
`    st.plan = { hint: { attr: plan, line, kind, not }, attr, idx, bluff: attr !== plan, why, mercy: mOn, rel };
    if (V7S && E.v7pos) {
      const S = ATTRS.filter(a => has[a]), p = E.v7pos, bk = p <= 5 ? 'p01-05' : p <= 10 ? 'p06-10' : p <= 15 ? 'p11-15' : p <= 30 ? 'p16-30' : 'p31+';
      const safe = ATTRS.filter(y => !S.some(x => BEATS[x] === y));           // 他手上沒有任何一色剋得到 y
      const key = bk + '|n' + st.n;
      for (const k of [bk, key, 'all']) {
        v7bump(k, 'hands'); v7bump(k, 'col' + S.length);
        if (S.length === 2) { const sf = safe[0]; if (kind === 'one' && sf === COUNTER_OF[plan]) v7bump(k, 'two_safeIsCounter'); else if (kind === 'one') v7bump(k, 'two_tension'); else v7bump(k, 'two_other'); }
        v7bump(k, 'why_' + why); if (attr !== plan) v7bump(k, 'offplan');
        if (S.length === 1 || (S.length === 2 && kind === 'one' && safe[0] === COUNTER_OF[plan])) v7bump(k, 'free');
      }
    }`);

// 4) view：色背
rep("      eDeck: (E.deckPub || []).map(x => Object.assign({}, x, { plus: x.plus ? Object.assign({}, x.plus) : null })),\n    };",
`      eDeck: (E.deckPub || []).map(x => Object.assign({}, x, { plus: x.plus ? Object.assign({}, x.plus) : null })),
    };
    if (st.v7 && st.v7.own && !st.over) { out.eBacks = E.hand.map(c => ({ a: backOf(c), ace: isAce(c) })); out.eDeckBack = {}; for (const c of E.pile.concat(E.hand, E.thrown)) if (c) out.eDeckBack[c.id] = backOf(c); }`);

// 5) 策略：v7safe、v7reader（精確數字）、v7readerH（數字抓大概）
rep("    // 先知：知道他這手出哪張、哪色（王牌成本 0.5）",
`    v7safe: (st, R, mem, content) => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      if (!v.eBacks || !v.hint) return policyFns.formula0(st, R, mem, content);
      const S = ATTRS.filter(a => v.eBacks.some(b => b.a === a)), safe = ATTRS.filter(y => !S.some(x => BEATS[x] === y));
      if (!safe.length) return policyFns.formula0(st, R, mem, content);
      const win = safe.filter(y => S.some(x => BEATS[y] === x));               // 不虧而且剋得到他某一色
      const y = (win.length ? win : safe)[0], o = onAxis(os, y);
      return (o && o.star > 1 ? o : pickMax(os)).act;
    },
    v7reader: (st, R, mem, content) => v7read(st, content, PRM.thoughtful),
    v7readerH: (st, R, mem, content) => v7read(st, content, PRM.humanRead),
    // 先知：知道他這手出哪張、哪色（王牌成本 0.5）`);
rep("  const policyFns = {",
`  // v7：看色背的分布（照 beginHand＋A2 的退路逐步算）；星數＝公開牌單裡還沒丟、色背是那色的平均
  function v7dist(v, prm) {
    const S = ATTRS.filter(a => v.eBacks.some(b => b.a === a)), SN = ATTRS.filter(a => v.eBacks.some(b => b.a === a && !b.ace));
    const h = v.hint || {}, rel = v.honesty ? v.honesty.rel : null, main = v.eMain;
    let set = (h.set || (ATTRS.includes(h.attr) ? [h.attr] : ATTRS)).filter(a => S.includes(a)); if (!set.length) set = S.slice();
    const w = {}; let tot = 0; for (const a of set) { const p0 = main ? (a === main ? prm.wMain : (1 - prm.wMain) / 2) : 1; w[a] = p0; tot += p0; }
    const D = { c: 0, o: 0, h: 0 };
    for (const a of set) {
      const wa = tot > 0 ? w[a] / tot : 1 / set.length; let rho = rel ? prm.rho || 0 : 0; const q = prm.q, b = prm.beta != null ? prm.beta : 1;
      if (rel) { const pred = rel === 'counter' ? COUNTER_OF[a] : rel === 'mirror' ? a : BEATS[a], t = COUNTER_OF[pred]; if (t === a || SN.includes(t)) D[t] += wa * rho; else rho = 0; }
      const rest = wa * (1 - rho); D[a] += rest * q;
      const bl = (prim, p) => { if (!(p > 0)) return; const o2 = ATTRS.find(x => x !== a && x !== prim); if (SN.includes(prim)) D[prim] += p; else if (SN.includes(o2)) D[o2] += p; else D[a] += p; };
      bl(BEATS[a], rest * (1 - q) * b); bl(COUNTER_OF[a], rest * (1 - q) * (1 - b));
    }
    return D;
  }
  function v7stars(v, content) {
    const left = v.eDeckIds.slice(); for (const id of v.eThrownIds.concat(v.eCutIds || [])) { const k = left.indexOf(id); if (k >= 0) left.splice(k, 1); }
    const pub = {}; for (const x of v.eDeck || []) pub[x.id] = x; const est = {}, B = v.eDeckBack || {};
    for (const a of ATTRS) { const xs = left.filter(id => B[id] === a && pub[id] && !pub[id].tier).map(id => star(pub[id], a)); est[a] = xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : 4; }
    return est;
  }
  function v7read(st, content, prmOf) {
    const v = view(st), os = pubOpts(v); if (!os.length) return null;
    if (!v.hint) return pickMax(os).act;
    if (!v.eBacks) return evPick(st, v, os, distSides(guestDist(v, prmOf(st, v)), estStars(v, content)), 2).act;
    const D = v7dist(v, prmOf(st, v)), est = v7stars(v, content);
    return evPick(st, v, os, distSides(D, est), 2).act;
  }
  const policyFns = {`);
// formula0＝沒包王牌發動那層的兩步公式（v7safe 的退路）
rep("    // 跟提示同色（對照）：只看明指",
`    formula0: st => {
      const v = view(st), os = pubOpts(v); if (!os.length) return null;
      const g = guessAttr(st, v); if (!g) return pickMax(os).act;
      const two = !!(v.honesty && v.honesty.rel === 'counter');
      const o = onAxis(os, two ? g : COUNTER_OF[g]);
      return (o && o.star > 1 ? o : pickMax(os)).act;
    },
    // 跟提示同色（對照）：只看明指`);
fs.writeFileSync(__dirname + '/engine.js', s);
console.log('patched ok');
