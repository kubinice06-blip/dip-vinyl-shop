  // ══ 放長線：規則核心 ═══════════════════════════════════════════════════════════════
  // 不碰畫面、不碰聲音；同樣的輸入永遠回同樣的結果（每日題靠這件事成立）。整段貼進 dip-tune-lab.js 的 IIFE 裡用；
  // node 直接 require 這個檔也能跑（最後兩行），驗收清單的測試向量就是這樣算出來的。
  // 卡片物件用引擎的 CARDS[i]：{ i, h, px, py, pz, cell, card:{artist,genres,year,tier,classic,obscurity,accessibility} }，另外要先補四個欄位：
  //   c.pv  有試聽   c.zh  華語   c.star  大家都認得（這三個用 line-table.js 的 tableFill() 從 tune/lab-table.json 填）
  //   c.subs  子類別 id 陣列（引擎 loadSubs() 本來就會填，例如 ['jazz/bop']）
  const LINE = {
    L0: 180,             // 一趟黑字線長（格）
    STEP: [16, 24, 32],  // 輕／中／猛 各放幾格
    ROOM: 8,             // 這個方向剩不到 8 格＝撞牆：彈回來，不扣線、不換歌
    HIT: 6,              // 亮著的星：線從旁邊過，另外兩軸都在 6 格內就會咬
    DING: 3.5,           // 暗的頂點牌：另外兩軸都在 3.5 格內擦過＝「噹」，亮起來
    KNOWN: 48,           // 前 48 格只出認得的
    HOME: [.6, .35],     // 每日第一趟：第一口六成、第二口三成五先往附近找華語熟面孔
    APEX_DARK: .03, APEX_RED: .45,
    SNAP: .05, STRANDS: 3, HOOKS: 3,
    DICE: 32,            // 亂拋固定扣 32 格
  };
  const L_AX = ['x', 'y', 'z'], L_OT = { x: ['y', 'z'], y: ['x', 'z'], z: ['x', 'y'] };
  const lMix = h => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; };
  const lFnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const lRng = str => { let a = lMix(lFnv(str)); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const lGr = c => ({ cl: +c.card.classic || 0, ob: +c.card.obscurity || 0, hd: +c.card.accessibility || 0 });

  // 四種池子；全部先要有試聽。ok(c)＝玩家自己設的篩選（類別／子類別／等級／只看唱片櫃）
  const L_SET = {
    home: c => { const g = lGr(c); return c.zh && g.ob <= 2 && g.cl >= 4; },                    // 華語熟面孔
    open: c => { const g = lGr(c); return g.ob <= 2 && (g.cl >= 5 || (c.zh && g.cl >= 4)); },   // 每天第一趟的頭兩口
    known: c => { const g = lGr(c); return g.cl >= 4 && g.ob <= 2; },
    any: () => true,
    deep: c => { const g = lGr(c); return g.cl >= 3 && (g.ob >= 4 || g.hd >= 4); },
    apex: c => !!c.card.tier,
  };
  // c.star＝大家認得的那 153 張（小表的 st）：只在每日第一趟的頭兩口加重，頭兩口至少一張認得的機會從四成拉到六成
  const L_WT = {
    home: c => (c.star ? 4 : 1), open: c => (c.zh ? 6 : 1) * (c.star ? 8 : 1), known: c => (c.zh ? 3 : 1), deep: () => 1, apex: () => 1,
    any: c => { const g = lGr(c); return (g.cl >= 5 ? 3 : g.cl >= 4 ? 2 : g.cl >= 3 ? 1 : .3) * (g.ob >= 4 && g.cl >= 3 ? 1.4 : 1); },
  };

  // 開一趟。day 有值＝每日第一趟（結果只看日期與撥法，不看個人紀錄）；seen＝近期咬過的雜湊，只有非每日的趟用得到
  function lineTrip({ tip, day = '', seed = '', first = false, comet = null, seen = null }) {
    return { p: { x: tip.px, y: tip.py, z: tip.pz }, cur: tip, day, seed: day || seed || String(Math.random()), first, k: 0, used: 0, left: LINE.STRANDS, hooks: [],
      lit: comet ? [{ c: comet, kind: 'comet' }] : [], out: new Set([tip.i]), artists: new Set(), seen: day ? null : seen, path: [tip], broken: false };
  }

  // 在落點附近挑一張：離落點越近、分數越高越容易中；找不到就把範圍放大，最多放到 cap 格
  // 先用最大範圍掃一遍全池收成小清單，再在小清單裡放大縮小——手機上放手那一格才不會頓
  function linePick(cards, S, ax, dir, D, kind, ok, rnd) {
    const [a, b] = L_OT[ax], km = 'p' + ax, ka = 'p' + a, kb = 'p' + b, m0 = S.p[ax], a0 = S.p[a], b0 = S.p[b], at = m0 + dir * D, set = L_SET[kind], wt = L_WT[kind];
    const few = kind === 'apex' || kind === 'home', need = few ? 1 : 3, cap = kind === 'apex' ? 14 : 17, near = [];
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i], m = c[km]; if ((m - m0) * dir < LINE.ROOM) continue; const dm = Math.abs(m - at); if (dm > cap) continue; const d1 = Math.abs(c[ka] - a0); if (d1 > cap) continue; const d2 = Math.abs(c[kb] - b0); if (d2 > cap) continue;
      if (!c.pv || S.out.has(c.i) || S.artists.has(c.card.artist) || S.seen?.has(c.h) || !set(c) || !ok(c)) continue; near.push([c, dm, d1, d2, wt(c)]);
    }
    for (let W = few ? 9 : 5; ; W = Math.min(cap, W * 1.5)) {
      const L = []; let sum = 0;
      for (const [c, dm, d1, d2, w0] of near) { if (dm > W || d1 > W || d2 > W) continue; const w = w0 * Math.exp(-2 * (dm * dm + 1.5 * (d1 * d1 + d2 * d2)) / (W * W)); L.push([c, w]); sum += w; }
      if (L.length >= need || (W >= cap && L.length)) { let u = rnd() * sum; for (const [c, w] of L) { u -= w; if (u <= 0) return c; } return L[L.length - 1][0]; }
      if (W >= cap) return null;
    }
  }

  // 有試聽的頂點牌（347 張），只篩一次。c.pv 改了要把 cards.apexPv 清掉
  const lineApex = cards => cards.apexPv || Object.defineProperty(cards, 'apexPv', { value: cards.filter(c => c.pv && c.card.tier), writable: true, configurable: true }).apexPv;

  // 放 mv 格線，紅字裡每多放一格 5% 斷一股，三股斷光就斷線（第一次玩的那趟，第三股撐到紅字 48 格才可能斷）
  function lineBurn(S, mv, rnd) {
    const breaks = [];
    for (let g = Math.max(1, Math.ceil(LINE.L0 - S.used + 1e-6)); g <= mv; g++) { if (S.left <= 0) break; if (rnd() >= LINE.SNAP) continue; if (S.first && S.left === 1 && S.used + g - LINE.L0 < 48) continue; breaks.push(g); S.left--; }
    const snap = S.left <= 0; return { breaks, snap, end: snap ? breaks[breaks.length - 1] : mv };
  }

  // 撥一下。回傳這一撥的完整劇本（畫面與聲音照著演就好），S 就地更新。
  //   hit：'wall' 撞牆｜'none' 這邊沒有了｜'comet'／'ding' 碰到亮著的星｜'bite' 暗處咬到｜'snap' 斷線（c 為 null）
  //   mv：主軸走幾格　breaks：第幾格斷一股（由這一撥的起點算）　ding：{ c, at } 半路擦亮的頂點牌　tug：另兩軸被扯幾格
  function lineCast(cards, S, ax, dir, lv, ok = () => true) {
    const [a, b] = L_OT[ax], room = dir > 0 ? 100 - S.p[ax] : S.p[ax]; if (room < LINE.ROOM) return { hit: 'wall', mv: 0 };
    if (!S.k) lv = 1;   // 一趟的第一撥不看力道：六個方向各只有一個答案，封面才來得及先備好
    const D = Math.min(LINE.STEP[lv], room), rnd = lRng([S.seed, S.k, S.cur.h, ax, dir, lv].join('|'));
    let c = null, hit = 'bite', kind = '';
    for (const l of S.lit) { const mv = (l.c['p' + ax] - S.p[ax]) * dir; if (mv < 4 || mv > D + 4 || Math.abs(l.c['p' + a] - S.p[a]) > LINE.HIT || Math.abs(l.c['p' + b] - S.p[b]) > LINE.HIT) continue; if (!c || mv < Math.abs(c['p' + ax] - S.p[ax])) { c = l.c; hit = l.kind; } }
    if (!c) {
      const red = S.used >= LINE.L0, u = rnd(), order = red ? (u < LINE.APEX_RED ? ['apex', 'deep', 'any'] : ['deep', 'any']) : S.day && S.k < 2 ? [...(u < LINE.HOME[S.k] ? ['home'] : []), 'open', 'known', 'any'] : S.used < LINE.KNOWN ? ['known', 'any'] : u < LINE.APEX_DARK ? ['apex', 'any'] : ['any'];
      for (const k of order) { c = linePick(cards, S, ax, dir, D, k, ok, rnd); if (c) { kind = k; break; } }
      if (!c) return { hit: 'none', mv: 0 };
    }
    const mv = Math.abs(c['p' + ax] - S.p[ax]), from = { ...S.p }, { breaks, snap, end } = lineBurn(S, mv, rnd);
    // 噹：路上擦過還沒亮的頂點牌，只亮離線最近的那顆
    let ding = null, bd = Infinity;
    for (const t of lineApex(cards)) { if (t === c || S.out.has(t.i) || S.lit.some(l => l.c === t)) continue; const m = (t['p' + ax] - S.p[ax]) * dir; if (m < 4 || m > end - 3) continue; const e = Math.max(Math.abs(t['p' + a] - S.p[a]), Math.abs(t['p' + b] - S.p[b])); if (e <= LINE.DING && e < bd) { bd = e; ding = { c: t, at: m }; } }
    S.k++; S.used += end;
    if (snap) { S.broken = true; S.p[ax] += dir * end; return { hit: 'snap', c: null, lost: c, mv: end, breaks, ding, from }; }
    if (ding) { S.lit.push({ c: ding.c, kind: 'ding' }); const d = S.lit.filter(l => l.kind === 'ding'); if (d.length > 2) S.lit.splice(S.lit.indexOf(d[0]), 1); }
    S.lit = S.lit.filter(l => l.c !== c); S.out.add(c.i); S.artists.add(c.card.artist); S.p = { x: c.px, y: c.py, z: c.pz }; S.cur = c; S.path.push(c);
    return { hit, kind, c, mv, breaks, ding, from, tug: { [a]: S.p[a] - from[a], [b]: S.p[b] - from[b] } };
  }

  // 偷看：照現在這樣撥下去會咬到誰。不動到 S，跟真的撥下去保證同一個答案（餌沒換的話）——預抓、判斷這邊走不走得了，都用它
  const linePeek = (cards, S, ax, dir, lv, ok) => lineCast(cards, { ...S, p: { ...S.p }, lit: S.lit.slice(), out: new Set(S.out), artists: new Set(S.artists), path: S.path.slice() }, ax, dir, lv, ok);

  // 骰子＝亂拋：三顆輪子一起轉到 24–60 格外（三軸合計）隨便一張，固定扣 32 格；從亮著的星旁邊飛過去，不算碰到
  function lineToss(cards, S, ok = () => true) {
    const rnd = lRng([S.seed, S.k, S.cur.h, 'toss'].join('|')), order = S.used >= LINE.L0 ? (rnd() < LINE.APEX_RED ? ['apex', 'deep', 'any'] : ['deep', 'any']) : S.day && S.k < 2 ? ['open', 'known', 'any'] : S.used < LINE.KNOWN ? ['known', 'any'] : ['any'];
    let c = null, kind = '';
    for (const k of order) {
      const L = []; let sum = 0;
      for (const t of cards) { if (!t.pv || S.out.has(t.i) || S.artists.has(t.card.artist) || S.seen?.has(t.h) || !L_SET[k](t) || !ok(t)) continue; const d = Math.abs(t.px - S.p.x) + Math.abs(t.py - S.p.y) + Math.abs(t.pz - S.p.z); if (d < 24 || d > 60) continue; const w = L_WT[k](t); L.push([t, w]); sum += w; }
      if (!L.length) continue; let u = rnd() * sum; for (const [t, w] of L) { u -= w; if (u <= 0) { c = t; break; } } c = c || L[L.length - 1][0]; kind = k; break;
    }
    if (!c) return { hit: 'none', mv: 0 };
    const from = { ...S.p }, { breaks, snap, end } = lineBurn(S, LINE.DICE, rnd); S.k++; S.used += end;
    if (snap) { S.broken = true; return { hit: 'snap', c: null, lost: c, mv: end, breaks, ding: null, from }; }
    S.lit = S.lit.filter(l => l.c !== c); S.out.add(c.i); S.artists.add(c.card.artist); S.p = { x: c.px, y: c.py, z: c.pz }; S.cur = c; S.path.push(c);
    return { hit: 'bite', kind, c, mv: LINE.DICE, breaks, ding: null, from, tug: { x: S.p.x - from.x, y: S.p.y - from.y, z: S.p.z - from.z } };
  }

  // 離亮著的星多近：軸向各差幾格、對上幾顆、一撥過得去沒有
  function lineNear(S, t) {
    const d = {}; let n = 0; for (const k of L_AX) { d[k] = t['p' + k] - S.p[k]; if (Math.abs(d[k]) <= LINE.HIT) n++; }
    const off = L_AX.filter(k => Math.abs(d[k]) > LINE.HIT);
    return { d, n, level: n >= 2 ? (off.length ? 2 : 3) : n, go: off.length === 1 && Math.abs(d[off[0]]) <= LINE.STEP[2] + 4 ? { ax: off[0], dir: Math.sign(d[off[0]]) } : null };
  }

  // ── 每日題 ──  day＝'2026-12-22'（台北日期）。彗星：有試聽的殿堂牌，用雜湊排名挑，避開前 30 天各自的第一名；起點：認得的盤，華語優先，三軸各差 14–60 格、合計 80–130 格
  const lineToday = (now = Date.now()) => new Date(now + 8 * 3600e3).toISOString().slice(0, 10);
  const lineRank = (h, day, salt) => lMix((h ^ lFnv(day + salt)) >>> 0);
  function lineDaily(cards, day) {
    const top = (list, d, salt, skip) => { let best = null, bv = Infinity; for (const c of list) { if (skip && skip.has(c.i)) continue; const v = lineRank(c.h, d, salt); if (v < bv || (v === bv && c.h < best.h)) { bv = v; best = c; } } return best; };
    const hall = cards.filter(c => c.pv && c.card.tier === 'hall'), open = cards.filter(c => c.pv && L_SET.open(c)); if (!hall.length || !open.length) return null;
    const back = (d, k) => new Date(Date.parse(d + 'T00:00:00Z') - k * 864e5).toISOString().slice(0, 10);
    const fits = (s, t) => { const d = L_AX.map(k => Math.abs(s['p' + k] - t['p' + k])), sum = d[0] + d[1] + d[2]; return Math.min(...d) >= 14 && Math.max(...d) <= 60 && sum >= 80 && sum <= 130; };
    const solve = (d, skip) => {
      const used = new Set(); for (let k = 1; k <= 30; k++) used.add(top(hall, back(d, k), '|comet').i);
      for (let tries = 0; tries < 12; tries++) { const comet = top(hall, d, '|comet', used); if (!comet) break; const ok = open.filter(s => s !== comet && !skip?.has(s.i) && fits(s, comet)), start = top(ok.filter(s => s.zh), d, '|start') || top(ok, d, '|start'); if (start) return { day: d, comet, start }; used.add(comet.i); }
      return null;
    };
    const skip = new Set(); for (let k = 1; k <= 14; k++) { const r = solve(back(day, k)); if (r) skip.add(r.start.i); }   // 前 14 天的起點不再用
    return solve(day, skip) || solve(day);
  }

  // ── 星座名（評語）──  從最少見的共同點開始找，第一個成立的就是名字
  // 名字比「同一個子類別」普通、又有兩張同子類別時，near＝「差一張就是」的那個名字（王冠座、同年座、已經是子類別座的不給，免得掃興）
  // subName／genreName／cellName 把 id 換成畫面上的字
  function lineName(list, { subName, genreName, cellName }) {
    const n = list.length, all = f => list.every(f), dec = y => (y > 0 ? Math.floor(y / 10) * 10 : 0), DEC = { 1950: '五〇年代', 1960: '六〇年代', 1970: '七〇年代', 1980: '八〇年代', 1990: '九〇年代', 2000: '兩千年代', 2010: '一〇年代', 2020: '二〇年代' };
    const both = (f, L) => (f(L[0]) || []).find(v => v && L.every(c => (f(c) || []).includes(v)));
    if (n < 2) return { name: '孤星', rule: 'one' };
    let near = ''; for (const L of n === 2 ? [list] : [[list[0], list[1]], [list[0], list[2]], [list[1], list[2]]]) { const s = both(c => c.subs, L); if (s) { near = subName(s) + '座'; break; } }
    const out = (name, rule) => (near ? { name, rule, near } : { name, rule });
    if (n === 2) return out('雙星', 'two');
    if (all(c => c.card.tier)) return { name: '王冠座', rule: 'crown' };
    const sub = both(c => c.subs, list); if (sub) return { name: subName(sub) + '座', rule: 'sub' };
    const y = +list[0].card.year; if (y && all(c => +c.card.year === y)) return { name: y + ' 座', rule: 'year' };
    const d = dec(y); if (DEC[d] && all(c => dec(+c.card.year) === d)) return out(DEC[d] + '座', 'decade');
    const g = both(c => c.card.genres, list); if (g) return out(genreName(g) + '座', 'genre');
    if (all(c => c.cell === list[0].cell)) return out(cellName(list[0].cell) + '座', 'cell');
    return out('散星', near ? 'near' : 'none');
  }
  if (typeof module === 'object') module.exports = { LINE, L_AX, L_OT, L_SET, L_WT, lMix, lFnv, lRng, lineTrip, linePick, lineBurn, lineCast, linePeek, lineToss, lineNear, lineToday, lineDaily, lineName };
