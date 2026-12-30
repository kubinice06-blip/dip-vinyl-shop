# 天賦樹試算 1／4：把三棵樹的規則加進「引擎的複本」（遊戲本身不動）。
#   cp -r game-lab <複本>; python3 rules.py game-lab/engine.js <複本>/engine.js
#   整趟模擬：TREE='{"f":"h","a":"L","b":"R","c":"L"}' node <複本>/sim.mjs …（f＝派 h｜c｜o；a、b、c＝三層各挑左 L 或右 R，空字串＝還沒開）
#   數字都在 TRK；接點（哪一行之後算什麼）動工時照這裡的位置放。
import sys, re
src, p = sys.argv[1:3]
if src == p: raise SystemExit('輸出要是複本，不能蓋掉遊戲的 engine.js')
s = open(src, encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
rep("  // ---------- 三相剋＋門檻：一手的結算（§2.1.3） ----------","""  // ===== 試算：上一版三棵樹的規則，每一格都要「出自己那一派」才有用（TR＝{f 哪一派, a,b,c 三層各挑哪個, k 數字}）=====
  const trNow = () => { const g = globalThis; if (g.TRCFG !== undefined) return g.TRCFG; const e = typeof process !== 'undefined' && process.env.TREE; return (g.TRCFG = e ? JSON.parse(e) : null); };
  const TRK = { mul: 2, mul3: 3, weakH: 2, hStar: 1, chain: 2, scareN: 1, ramp: 3, rampMax: 12, cut: 3, cut4: 5, cutL: 2, again: 3, againOwn: 0, minHit: 1,  tieHeal: 3, bass: 2, weakC: 0, weakO: 1, boxStar: 2, ogain: 2, weakL: 1, gem: 3, leftHeal: 2, omax2: 2, half: 0.5, any: 1 };
  function trInit(st, c) { const T = trNow(); if (!T || !st || !st.p) return; c = c || {};
    st.p.tr = { f: T.f, a: T.a || '', b: T.b || '', c: T.c || '', k: Object.assign({}, TRK, T.k || {}), s: c.s | 0, ramp: c.ramp | 0, up: 0, owe: 0, lost: 0, last: '', prev: false, dead: false, first: false, cnt: { own: 0, on: 0, use: 0, save: 0, deal: 0 } };
    if (c.over > 0) { const d = Math.min(st.e.hp - 1, c.over | 0); st.e.hp -= d; st.p.tr.cnt.deal += d; } }
  const trTie = () => false;
  // 出自己那一派時加的星：破音（硬蕊多 1 星）、連播（上一手剋中，這一手出硬蕊多 2 星）
  const trStar = (st, a) => { const t = st.p.tr; if (!t || a !== t.f) return 0; if (t.f === 'o') return t.c === 'L' && t.s > 0 ? t.k.boxStar : 0; if (t.f !== 'h') return 0; return t.a === 'L' ? t.k.hStar : t.a === 'R' && t.prev ? t.k.chain : 0; };
  function trMul(st, r, a) { const t = st.p.tr, k = t.k, own = a === t.f; if (r.kind !== 'counter' || !(r.toE > 0)) return; const b = r.toE;
    if (t.f === 'h') { if (own) { r.toE = Math.ceil(b * (t.c === 'L' ? k.mul3 : k.mul)) + (t.c === 'R' ? t.ramp : 0); r.trOn = 1; } else if (t.c === 'L') r.toE = Math.max(1, b - k.weakH); }
    if (t.f === 'c') { if (own && t.b === 'L' && t.owe > 0) { r.toE += t.owe; r.trPaid = 1; } if (own && t.c === 'L') r.toE += Math.ceil((st.p.def | 0) * k.bass) + (k.bassAdd | 0); if (!own && t.c === 'L' && k.weakC) r.toE = Math.max(1, r.toE - k.weakC); if (t.c === 'R' && !own) r.toE = Math.max(1, r.toE - k.weakL); }
    if (t.f === 'o' && !own && t.c === 'R') r.toE = Math.max(1, r.toE - k.weakO);
    r.trD = r.toE - b; }
  function trEnd(st, r, a, ea, ps, commit) { const t = st.p.tr, k = t.k, own = a === t.f, hit = r.kind === 'counter' && r.toE > 0, same = a === ea && !hit, lost = r.kind === 'countered';
    let s = t.s, dead = t.dead, first = t.first, ramp = t.ramp, up = t.up, owe = r.trPaid ? 0 : t.owe, on = 0, save = 0, use = 0, heal = 0;
    const deal = n => { r.toE += n; r.trD = (r.trD | 0) + n; };
    if (t.f === 'h') { if (r.trOn) { on = 1; ramp = Math.min(k.rampMax, ramp + k.ramp); } if (r.toP > 0) ramp = 0; }
    if (t.f === 'c') { if (own && (k.any || hit)) { if (!up) on = 1; up = 1; }
      if (r.toP > 0) { let v = r.toP; const cut = (up ? (t.c === 'R' ? k.cut4 : t.c === 'L' ? k.cutL : k.cut) : 0) + (t.a === 'L' && (k.againOwn ? own : t.soft) ? k.again : 0); r.toP = Math.max(Math.min(v, k.minHit), v - cut); save = v - r.toP; if (save) use = 1; if (t.b === 'L') owe += r.toP; }
      if (own && same && t.a === 'R' && !t.tied) { heal = k.tieHeal; on = 1; } }
    if (t.f === 'o') { const mx = t.c === 'R' ? k.omax2 : 1, f1 = own && !first; if (own) first = true;
      if (r.toP > 0 && f1 && t.a === 'R') { save = r.toP; use = 1; on = 1; if (t.b === 'L') deal(r.toP); r.toP = 0; }
      else if (r.toP > 0 && s > 0) { s--; save = r.toP; use = 1; if (t.b === 'L') deal(r.toP); r.toP = 0; if (t.c === 'L') dead = true; }
      if (own && !dead && hit) { if (s < mx) on = 1; s = Math.min(mx, s + (t.c === 'R' ? k.ogain : 1)); } }
    if (heal) { r.heal = (r.heal | 0) + heal; r.trHeal = heal; }
    if (commit) { const c = t.cnt; if (own) c.own++; c.on += on; c.use += use; c.save += save; c.deal += r.trD | 0; t.s = s; t.dead = dead; t.first = first; t.ramp = ramp; t.up = up; t.owe = owe; t.lost += r.toP | 0; t.last = a; t.prev = hit; t.soft = own && hit; if (r.trHeal) t.tied = true;
      if (r.trOn) { t.scare = t.b === 'L' ? st.n + k.scareN : 0; t.boomN = st.n; } } }
  // 打贏那一刻補回的：再版（最後一手出經典打贏，這場被扣的補回一半）、全身而退（還沒用掉，補 2）
  const trWinHeal = d => { const t = d.p.tr; if (!t || !d.over || !d.over.win) return 0; if (t.f === 'c' && t.b === 'R' && t.last === 'c') return Math.floor(t.lost * t.k.half); if (t.f === 'o' && t.b === 'R' && t.s > 0) return t.k.leftHeal; return 0; };
  // ---------- 三相剋＋門檻：一手的結算（§2.1.3） ----------""")
rep("    if (M && M.tieHit && (pPlay.attr === ePlay.attr ||","    if (hyp !== 'off' && trTie(st, { attr: pPlay.attr, star: ps }, { attr: ePlay.attr, star: es }, thr)) Object.assign(r, { kind: 'counter', toE: ps, toP: 0, blocked: null, by: 'p' });\n    if (M && M.tieHit && (pPlay.attr === ePlay.attr ||")
rep("    if (EB && EB.give === 'hit' && EB.n > 0 && r.kind === 'counter' && r.toE > 0) { r.toE += EB.n;","    if (st.p.tr && hyp !== 'off') trMul(st, r, pPlay.attr);\n    if (EB && EB.give === 'hit' && EB.n > 0 && r.kind === 'counter' && r.toE > 0) { r.toE += EB.n;")
rep("    if (hyp !== 'off' && P.t17 && P.t17.cat === 1 && r.kind === 'countered' && r.toP > 0) {","    if (st.p.tr && hyp !== 'off') trEnd(st, r, pPlay.attr, ePlay.attr, ps, commit);\n    if (hyp !== 'off' && P.t17 && P.t17.cat === 1 && r.kind === 'countered' && r.toP > 0) {")
rep("    if (!E.hand.length && !E.pile.length) return finish(st, 'pile', events);\n    beginHand(st, events);\n    return events;","    if (!E.hand.length && !E.pile.length) return finish(st, 'pile', events);\n    beginHand(st, events);\n    st.trHonest = false; if (P.tr && P.tr.scare >= st.n && st.plan && Number.isInteger(st.plan.ri) && (st.plan.hint.kind || 'one') === 'one') { st.plan.idx = st.plan.ri; st.plan.attr = st.plan.hint.attr; st.plan.bluff = false; st.trHonest = true; }\n    return events;")
rep("    humanRead: () => ({ q: 0.7, rho: 0.4, beta: 0.7, wMain: 0.7 }),","    humanRead: st => (st && st.trHonest ? { q: 1, rho: 0, beta: 0.7, wMain: 0.7 } : { q: 0.7, rho: 0.4, beta: 0.7, wMain: 0.7 }),")
rep("    run.duel = r.duel; run.duelEnemy = enemyId;\n    return { duel: r.duel, events: r.events, enemyId };","    if (!prologue) { trInit(r.duel, run.trc); run.trc = null; }\n    run.duel = r.duel; run.duelEnemy = enemyId;\n    return { duel: r.duel, events: r.events, enemyId };")
rep("    const prologue = run.prologue === 'pending' && enemyId === (content.prologueEnemy || 'man');\n    const cls =","    if (duel.p.tr) run.trc = trCarry(duel);\n    const prologue = run.prologue === 'pending' && enemyId === (content.prologueEnemy || 'man');\n    const cls =")
rep("  // ---------- relics ----------\n  function relicObj","  // 帶到下一位的：硬蕊＝爆音扣過頭的、經典＝沒用完的點數、冷門＝沒用掉的那一次\n  function trCarry(d) { const t = d.p.tr; if (!t || !d.over || !d.over.win) return null; const o = {}; if (t.f === 'h' && t.b === 'R' && t.boomN === d.n && d.e.hp < 0) o.over = -d.e.hp; if (t.f === 'h' && t.c === 'R') o.ramp = t.ramp; if (t.f === 'o' && t.a === 'L' && t.s > 0) o.s = t.s; return Object.keys(o).length ? o : null; }\n  // ---------- relics ----------\n  function relicObj")
rep("    let es = ePlay.star | 0;\n    if (M) { if (M.star) ps += M.star;","    if (hyp !== 'off' && st.p.tr && !pPlay.ace) ps += trStar(st, pPlay.attr);\n    let es = ePlay.star | 0;\n    if (M) { if (M.star) ps += M.star;")
import re
m=re.search(r"\n(\s+)startFight,",s) or re.search(r"\bstartFight,",s)
i=m.start(); s=s[:i]+"\n    trInit, trCarry, trWinHeal, estStarsX: st => estStars(view(st)), starOf: star,"+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok')
