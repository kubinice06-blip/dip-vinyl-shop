# 天賦樹試算 1／4：把三棵樹（有的疊三次、有的一次、第三與第五層二選一）加進「引擎的複本」，遊戲本身不動。
#   cp -r game-lab <複本>; python3 rules.py game-lab/engine.js <複本>/engine.js
#   整趟模擬：TREE='h:3131L31R' node <複本>/sim.mjs …（寫法見下面 trParse）
#   數字都在 TRK；接點（哪一行之後算什麼）動工時照這裡的位置放。
import sys, re
src, p = sys.argv[1:3]
if src == p: raise SystemExit('輸出要是複本，不能蓋掉遊戲的 engine.js')
s = open(src, encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
rep("  // ---------- 三相剋＋門檻：一手的結算（§2.1.3） ----------","""  // ===== 試算：三棵天賦樹，點過的格子全部有效；有的疊三次、有的一次，第三、第五層二選一 =====
  const trNow = () => { const g = globalThis; if (g.TRCFG !== undefined) return g.TRCFG; const e = typeof process !== 'undefined' && process.env.TREE; return (g.TRCFG = e ? trParse(e) : null); };
  // 點法寫成「派:八個字」：第一層疊三次的點幾次、一次的有沒有、第二層同樣兩個、第三層 L｜R｜-、第四層兩個、第五層 L｜R｜-。例 h:3131L31R
  const trParse = x => { const [f, q] = x.split(':'); return { f, a1: +q[0], a2: +q[1], b1: +q[2], b2: +q[3], c: q[4] === '-' ? '' : q[4], d1: +q[5], d2: +q[6], e: !q[7] || q[7] === '-' ? '' : q[7] }; };
  const TRK = { mul: 2, mul3: 3, weakH: 2, hStar: 1, chain: 1, over: 3, scareN: 1, ramp: 3, rampMax: 12, echo: 2, chainOther: 0, sameW: 1, pent: 3, pentMax: 9, openS: 2, openW: 1,
    cut: 3, cut4: 5, cutL: 2, weakL: 1, again: 3, tieHeal: 2, back: 2, bass: 2, minHit: 1, keep: 1, slowMul: 2, slowW: 1, grow: 1, growMax: 10, growPay: 4,
    left: 1, dodge: 3, boxStar: 2, omax2: 2, ogain: 2, weakO: 1, rare: 1, digMul: 2, oneS: 2, oneW: 1 };
  function trInit(st, c) { const T = trNow(); if (!T || !st || !st.p) return; c = c || {};
    st.p.tr = Object.assign({}, T, { k: Object.assign({}, TRK, T.k || {}), s: c.s | 0, ramp: c.ramp | 0, up: 0, owe: 0, lost: 0, last: '', prev: false, dead: false, first: false, boom: false, pent: 0, sawO: 0, sawH: 0, dig: false, flip: false, cnt: { own: 0, on: 0, use: 0, save: 0, deal: 0 } });
    if (c.over > 0) { const d = Math.min(st.e.hp - 1, c.over | 0); st.e.hp -= d; st.p.tr.cnt.deal += d; } }
  const oMain = c => !!c && star(c, 'o') >= star(c, 'c') && star(c, 'o') >= star(c, 'h');
  function trStar(st, a, card) { const t = st.p.tr; if (!t) return 0; const k = t.k, own = a === t.f; let n = 0;
    if (t.f === 'h') { if (own) n += (t.a2 ? k.hStar : 0) + (t.prev && !(k.chainOther && t.last === 'h') ? t.a1 * k.chain : 0) - (t.e === 'L' && t.last === 'h' ? k.sameW : 0); if (t.e === 'R' && st.n === 1) n += own ? k.openS : -k.openW; }
    if (t.f === 'o' && own) { if (t.c === 'L' && t.s > 0) n += k.boxStar; const H = st.p.hand.filter(Boolean);
      if (t.d1 && oMain(card) && H.filter(oMain).length === 1) n += t.d1 * k.rare;
      if (t.e === 'L' && t.last) n += t.last !== 'o' ? k.oneS : -k.oneW; }
    return n; }
  // 改掉相剋本身的兩格：噪音牆（硬蕊對硬蕊算你剋中）、唱反調（出冷門被剋，一場一次反過來算你剋中）
  function trTie(st, p, e, r) { const t = st.p.tr; if (!t || p.attr !== t.f) return false; 
    if (t.f === 'o' && t.e === 'R' && !t.flip && r.kind === 'countered') { r.trFlip = 1; return true; } return false; }
  function trMul(st, r, a) { const t = st.p.tr, k = t.k, own = a === t.f; if (r.kind !== 'counter' || !(r.toE > 0)) return; const b = r.toE;
    if (t.f === 'h') { if (own) { r.toE = Math.ceil(b * (t.c === 'L' ? k.mul3 : k.mul)) + (t.c === 'R' ? t.ramp : 0) + (t.e === 'L' ? Math.min(k.pentMax, t.pent * k.pent) : 0); r.trOn = 1; } else if (t.c === 'L') r.toE = Math.max(1, b - k.weakH); }
    if (t.f === 'c') { const all = t.sawO && t.sawH; if (own && t.e === 'L' && all) r.toE = b * k.slowMul; if (own && t.b2 && t.owe > 0) { r.toE += t.owe; r.trPaid = 1; } if (own && t.c === 'L') r.toE += Math.ceil((st.p.def | 0) * k.bass); if (own && st.p.hp * 2 >= st.p.max) r.toE += t.d1 * k.keep;
      if (t.c === 'R' && !own) r.toE = Math.max(1, r.toE - k.weakL); if (t.e === 'L' && !(all && own) && !(t.sawO && t.sawH && t.up)) r.toE = Math.max(1, r.toE - k.slowW); }
    if (t.f === 'o') { if (own && t.d2 && t.dig) { r.toE = b * k.digMul; r.trDig = 1; } if (!own && t.c === 'R') r.toE = Math.max(1, r.toE - k.weakO); }
    r.trD = r.toE - b; }
  function trEnd(st, r, a, ea, ps, commit) { const t = st.p.tr, k = t.k, own = a === t.f, hit = r.kind === 'counter' && r.toE > 0, same = a === ea && !hit;
    let s = t.s, dead = t.dead || !!r.trFlip, first = t.first, ramp = t.ramp, up = t.up, owe = r.trPaid ? 0 : t.owe, dig = r.trDig ? false : t.dig, on = 0, save = 0, use = 0, heal = 0;
    const deal = n => { r.toE += n; r.trD = (r.trD | 0) + n; };
    if (t.f === 'h') { if (t.boom && t.d1) deal(t.d1 * k.echo); if (r.trOn) { on = 1; ramp = Math.min(k.rampMax, ramp + k.ramp); } if (r.toP > 0) ramp = 0; }
    if (t.f === 'c') { if (own) { if (!up) on = 1; up = 1; }
      if (r.toP > 0) { const v = r.toP, cut = (up ? (t.c === 'R' ? k.cut4 : t.c === 'L' ? k.cutL : k.cut) : 0) + (t.soft && t.a2 ? k.again : 0); r.toP = Math.max(Math.min(v, k.minHit), v - cut); save = v - r.toP; if (save) use = 1; if (t.b2) owe += r.toP; }
      if (own && same && t.a1 && !t.tied) { heal = t.a1 * k.tieHeal; on = 1; } }
    if (t.f === 'o') { const mx = t.c === 'R' ? k.omax2 : 1, f1 = own && !first; if (own) first = true; const out = () => { save = r.toP; use = 1; if (t.b1) deal(Math.min(r.toP, t.b1 * k.dodge)); r.toP = 0; dig = true; };
      if (r.toP > 0 && f1 && t.a2) { out(); on = 1; }
      else if (r.toP > 0 && s > 0) { s--; out(); if (t.c === 'L') dead = true; }
      if (own && !dead && hit) { if (s < mx) on = 1; s = Math.min(mx, s + (t.c === 'R' ? k.ogain : 1)); } }
    if (heal) { r.heal = (r.heal | 0) + heal; r.trHeal = heal; }
    if (commit) { const c = t.cnt; if (own) c.own++; c.on += on; c.use += use; c.save += save; c.deal += r.trD | 0; t.s = s; t.dead = dead; t.first = first; t.ramp = ramp; t.up = up; t.owe = owe; t.dig = dig; t.lost += r.toP | 0; t.last = a; t.prev = hit; t.soft = own && hit; t.boom = !!r.trOn; if (r.trFlip) t.flip = true; if (r.trHeal) t.tied = true;
      t.pent = own ? 0 : (t.pent | 0) + 1; if (a === 'o') t.sawO = 1; if (a === 'h') t.sawH = 1; t.stay = t.f === 'h' && !!t.d2 && !!r.trOn; t.fresh = (t.f === 'c' && !!t.d2 && own && hit) || t.stay;
      if (r.trOn) { t.scare = t.b2 ? st.n + k.scareN : 0; t.boomN = st.n; } } }
  // 打贏那一刻補回的：再版（最後一手出經典打贏，最多補到這場被扣的）、全身而退（還沒用掉）
  const trWinHeal = d => { const t = d.p.tr; if (!t || !d.over || !d.over.win) return 0; if (t.f === 'c' && t.b1 && t.last === 'c') return Math.min(t.lost, t.b1 * t.k.back); if (t.f === 'o' && t.a1 && t.s > 0) return t.a1 * t.k.left; return 0; };
  // ---------- 三相剋＋門檻：一手的結算（§2.1.3） ----------""")
rep("    if (M && M.tieHit && (pPlay.attr === ePlay.attr ||","    if (hyp !== 'off' && trTie(st, pPlay, ePlay, r)) Object.assign(r, { kind: 'counter', toE: ps, toP: 0, blocked: null, by: 'p' });\n    if (M && M.tieHit && (pPlay.attr === ePlay.attr ||")
rep("    if (EB && EB.give === 'hit' && EB.n > 0 && r.kind === 'counter' && r.toE > 0) { r.toE += EB.n;","    if (st.p.tr && hyp !== 'off') trMul(st, r, pPlay.attr);\n    if (EB && EB.give === 'hit' && EB.n > 0 && r.kind === 'counter' && r.toE > 0) { r.toE += EB.n;")
rep("    if (hyp !== 'off' && P.t17 && P.t17.cat === 1 && r.kind === 'countered' && r.toP > 0) {","    if (st.p.tr && hyp !== 'off') trEnd(st, r, pPlay.attr, ePlay.attr, ps, commit);\n    if (hyp !== 'off' && P.t17 && P.t17.cat === 1 && r.kind === 'countered' && r.toP > 0) {")
rep("    if (!E.hand.length && !E.pile.length) return finish(st, 'pile', events);\n    beginHand(st, events);\n    return events;","    if (!E.hand.length && !E.pile.length) return finish(st, 'pile', events);\n    beginHand(st, events);\n    st.trHonest = false; if (P.tr && P.tr.scare >= st.n && st.plan && Number.isInteger(st.plan.ri) && (st.plan.hint.kind || 'one') === 'one') { st.plan.idx = st.plan.ri; st.plan.attr = st.plan.hint.attr; st.plan.bluff = false; st.trHonest = true; }\n    return events;")
rep("    humanRead: () => ({ q: 0.7, rho: 0.4, beta: 0.7, wMain: 0.7 }),","    humanRead: st => (st && st.trHonest ? { q: 1, rho: 0, beta: 0.7, wMain: 0.7 } : { q: 0.7, rho: 0.4, beta: 0.7, wMain: 0.7 }),")
rep("    run.duel = r.duel; run.duelEnemy = enemyId;\n    return { duel: r.duel, events: r.events, enemyId };","    if (!prologue) { trInit(r.duel, run.trc); run.trc = null; }\n    run.duel = r.duel; run.duelEnemy = enemyId;\n    return { duel: r.duel, events: r.events, enemyId };")
rep("    const prologue = run.prologue === 'pending' && enemyId === (content.prologueEnemy || 'man');\n    const cls =","    if (duel.p.tr) run.trc = trCarry(duel);\n    const prologue = run.prologue === 'pending' && enemyId === (content.prologueEnemy || 'man');\n    const cls =")
rep("  // ---------- relics ----------\n  function relicObj","  // 帶到下一位的：硬蕊＝爆音扣過頭的、經典＝沒用完的點數、冷門＝沒用掉的那一次\n  function trCarry(d) { const t = d.p.tr; if (!t || !d.over || !d.over.win) return null; const o = {}; if (t.f === 'h' && t.b1 && t.boomN === d.n && d.e.hp < 0) o.over = Math.min(-d.e.hp, t.b1 * t.k.over); if (t.f === 'h' && t.c === 'R') o.ramp = t.ramp; if (t.f === 'o' && t.b2 && t.s > 0) o.s = t.s; return Object.keys(o).length ? o : null; }\n  // ---------- relics ----------\n  function relicObj")
rep("    let es = ePlay.star | 0;\n    if (M) { if (M.star) ps += M.star;","    if (hyp !== 'off' && st.p.tr && !pPlay.ace) ps = Math.max(0, ps + trStar(st, pPlay.attr, pPlay.card));\n    let es = ePlay.star | 0;\n    if (M) { if (M.star) ps += M.star;")
rep("const tw = back && P.t18 && st.pTag","const tw = back && P.tr && P.tr.stay ? true : back && P.t18 && st.pTag")
rep("if (tw) { (P.twin || (P.twin = {}))[back.id] = st.n;","if (tw) { if (!(P.tr && P.tr.stay)) (P.twin || (P.twin = {}))[back.id] = st.n;")
rep("    const W15 = act.ace ? null : condWear(st, bare17);","    let W15 = act.ace ? null : condWear(st, bare17);")
rep("    } else r = outcome(st, pPlay, ePlay, true);","    } else r = outcome(st, pPlay, ePlay, true);\n    if (P.tr && P.tr.fresh && W15) W15 = null;")
# 典藏：開局聲望上限少 4，之後最後一手出經典打贏就多 1（最多多 10）
rep("    if (!prologue) { trInit(r.duel, run.trc); run.trc = null; }","    if (!prologue) { trInit(r.duel, run.trc); run.trc = null; const T = r.duel.p.tr; if (T && T.f === 'c' && T.e === 'R' && run.trG == null) { run.trG = 0; run.maxHp -= T.k.growPay; run.hp = Math.min(run.hp, run.maxHp); r.duel.p.max = run.maxHp; r.duel.p.hp = Math.min(r.duel.p.hp, run.maxHp); } }")
rep("    if (duel.p.tr) run.trc = trCarry(duel);","    if (duel.p.tr) { run.trc = trCarry(duel); const T = duel.p.tr; if (T.f === 'c' && T.e === 'R' && duel.over.win && T.last === 'c' && (run.trG | 0) < T.k.growMax) { run.trG = (run.trG | 0) + T.k.grow; run.maxHp += T.k.grow; duel.p.max += T.k.grow; duel.p.hp += T.k.grow; } }")
rep("        run.hp = Math.min(run.maxHp, Math.max(1, duel.p.hp) + winHeal);","        winHeal += trWinHeal(duel); run.hp = Math.min(run.maxHp, Math.max(1, duel.p.hp) + winHeal);")
import re
m=re.search(r"\n(\s+)startFight,",s) or re.search(r"\bstartFight,",s)
i=m.start(); s=s[:i]+"\n    trInit, trCarry, trWinHeal, trParse, estStarsX: st => estStars(view(st)), starOf: star,"+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok')
