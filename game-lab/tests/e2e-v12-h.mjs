// tests/e2e-v12-h.mjs — v12 H 線：第一次遇到的事，老闆當場講一句（T-8）；開店第一次老闆講的話（S-01）；聲望低告訴你去哪裡補（S-02）
// 跑法：LAB_BASE=http://localhost:8805 V12H_ONLY=T8a node tests/e2e-v12-h.mjs（分段：T8a、T8b＝十一則各自真的打出來；T8c＝一手一則、一輩子一次、不出的場合；S01、S02。一段 ≤110 秒）
//   LAB_SIZES 換尺寸（沒給＝五個尺寸：390×664 真的開，其餘四個在同一頁換大小量；給了＝每個尺寸都真的開）；V12H_P＝一次開幾頁（預設 3）；V12H_SHOTS＝截圖放哪個資料夾（沒給＝不拍）；V12H_ID＝只跑哪幾則（tip_low,tip_may）
//   一律帶 v9、真玩家的時序（不加 fast）、真手指點（touchscreen.tap）。字照 content C.v9.duel.ui.tips 比，改字不用改這支
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, waitScreen, duelReady, seedRun, openTitle as openTitle0, tapAt, tapSay, prologueToDuel, passLoot } from './e2e-lib.mjs';
const openTitle = (p, q) => openTitle0(p, q).catch(() => openTitle0(p, q));   // 機器很忙時標題 8 秒還沒好：再開一次

const ONLY = (process.env.V12H_ONLY || '').split(',').filter(Boolean), IDS = (process.env.V12H_ID || '').split(',').filter(Boolean), SHOTS = process.env.V12H_SHOTS || '';
const FIVE = [[390, 664], [375, 548], [430, 932], [360, 640], [393, 671]], REAL = !!process.env.LAB_SIZES, sizes = REAL ? SIZES : [FIVE[0]], P = Math.max(1, +(process.env.V12H_P || 3));
const want = k => !ONLY.length || ONLY.includes(k);
const T8 = ['tip_low', 'tip_may', 'tip_swap', 'tip_alt', 'tip_pool', 'tip_worn', 'tip_atk', 'tip_tell', 'tip_six', 'tip_hid', 'tip_mute'];      // 前十則＝規格 T-8；tip_mute＝他什麼都沒說的那一手（合併報告 38）
const T8x = ['tip_atkA', 'tip_atkD'];      // tip_atk 分開記的兩半
const OLD = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7back', 'tip_v7read', 'tip_v8tag', 'tip_v8sign', 'tip_enc'];
const SEEN = Object.assign({ night: true, apexPick: true, ace10: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, v7backs: true, encore: true, giftFirst: true, crowdIntro: true, expertIntro: true }, Object.fromEntries(OLD.concat(T8).map(k => [k, true])), Object.fromEntries(T8x.map(k => [k, false])), { tip_cond: true, tip_fair: true, condNoise: true, condLast: true });
const b = await launch();
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }).catch(() => {}); };
const saveOf = p => p.evaluate(() => JSON.parse(localStorage.dipGameLab_v1));
const patch = (p, src) => p.evaluate(src => { const s = JSON.parse(localStorage.dipGameLab_v1); (new Function('s', 'E', 'C', src))(s, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, src);

// 種一趟（seed＝e2e-lib seedRun 的參數）、開打；seen＝哪幾則還沒看過
async function toDuel(W, H, o = {}) {
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), q = Q(o.q || ''), errs = []; page.on('pageerror', e => errs.push(e.message));
  const seen = Object.assign({}, SEEN); (o.fresh || []).forEach(k => { seen[k] = false; }); (o.seen || []).forEach(k => { seen[k] = true; });
  await openTitle(page, q);
  await seedRun(page, Object.assign({ v7: '1', v9: '1', runNo: 2, ace: 'hall', seedKey: '20261100', pos: 3, hp: 30, maxHp: 30, autoNext: false, seen }, o.seed || {}));
  if (o.patch) await patch(page, o.patch);
  await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(500);
  if (!o.stop) { await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(o.q ? 300 : 1100); }
  return { ctx, page, errs, q };
}
const rd = page => page.evaluate(() => {
  const D = window.DipLabDuel, A = D && D.api && D.api(), v = A ? A.view() : null, g = (D && D.debug && D.debug()) || {}, T = window.DipLabTut.debug();
  const bx = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null; }, q = s => document.querySelector(s);
  const tip = q('#tutTip .tut-tip'), ring = q('#tutTip .tip-ring'), on = !!(tip && !tip.hidden && tip.offsetWidth), tx = on ? tip.querySelector('.tx') : null;
  // 每一行有幾個字（量字的位置分行）：最後一行不准只剩一兩個字
  let lines = []; if (tx) { const rs = document.createRange(), w = document.createTreeWalker(tx, 4); let n, ys = {}; while ((n = w.nextNode())) for (let i = 0; i < n.data.length; i++) { rs.setStart(n, i); rs.setEnd(n, i + 1); const r = rs.getClientRects()[0]; if (!r || !r.width) continue; const y = Math.round(r.top / 6); const k = Object.keys(ys).find(z => Math.abs(z - y) <= 1) || y; ys[k] = (ys[k] || '') + n.data[i]; } lines = Object.keys(ys).map(Number).sort((a, b) => a - b).map(k => ys[k]); }
  return { v: v && { n: v.n, may: v.may, raise: v.raise, over: v.over, pHp: v.pHp, hand: v.hand.length }, phase: g.phase, id: T.tip, q: T.tipQ, tip: on ? { t: tx.textContent, box: bx(tip), tap: tip.classList.contains('tap'), lines, cut: Math.max(tx.scrollWidth - tx.clientWidth, tip.scrollHeight - tip.clientHeight) } : null,
    ring: ring && !ring.hidden ? bx(ring) : null, open: !!q('.dl.v9open'), go: bx(q('.dl.v9open .v9go')), hud: bx(q('.dl [data-tut=e-hud]')), sl: bx(q('.dl .v9s')), hand: bx(q('.dl .hand')), top: bx(q('#top')), stage: bx(q('#stage')), say: [...document.querySelectorAll('.ds-say')].filter(e => e.getBoundingClientRect().width).map(e => e.textContent),
    sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight], win: [innerWidth, innerHeight] };
});
const over = (a, c) => !!a && !!c && a.l < c.r - .5 && a.r > c.l + .5 && a.t < c.b - .5 && a.b > c.t + .5;
const clearSay = async p => { for (let i = 0; i < 4; i++) if (!(await tapSay(p, '.ds-say.wait', 500))) break; };
// 固定出法（跟 dev/v12 掃局那支同一個）：剋他的最高那張 → 比星 → …；用真手指出：點那張 → 點「出這張」
const pickAct = page => page.evaluate(() => { const v = window.DipLabDuel.api().view(), W = v.words || []; let b = null; (v.hand || []).forEach((c, i) => { if (!c) return; const w = W[i] || { attr: ['c', 'o', 'h'].reduce((x, y) => ((c[y] | 0) > (c[x] | 0) ? y : x), 'c') }, s = (c[w.attr] | 0) + ({ win: 100, tie: 50, hard: 20, lose: 0 }[w.tag] || 0); if (!b || s > b.s) b = { s, i, attr: w.attr }; }); return b; });   // 他什麼都沒說＝沒有標籤：挑星數最高的
async function throwOne(page) {
  const a = await pickAct(page); if (!a) return false;
  await tapAt(page, `.dl .hand .tile[data-i="${a.i}"] .cvw`); await sleep(420);
  const cur = await page.evaluate(() => { const g = document.querySelector('.dl .v9o .v9go'); return g ? g.dataset.a : null; });
  if (cur !== a.attr) { await tapAt(page, `.dl .v9o .v9alt[data-a="${a.attr}"]`); await sleep(250); }
  await tapAt(page, '.dl .v9o .v9go'); return true;
}
async function passHold(page, W, H) {      // 揭曉停住：點一下繼續
  await page.waitForSelector('.dl .callout.wait', { timeout: 8000 }).catch(() => {});
  for (let k = 0; k < 5; k++) { await sleep(620); await page.touchscreen.tap(W / 2, H * .6); await sleep(320); if (!(await page.evaluate(() => !!document.querySelector('.dl .callout.wait')))) break; }
}
async function nextHand(page, W, H) {
  const n0 = (await rd(page)).v.n; if (!(await throwOne(page))) return false; await passHold(page, W, H);
  await page.waitForFunction(n => { const A = window.DipLabDuel && window.DipLabDuel.api && window.DipLabDuel.api(); if (!A) return true; const v = A.view(); return v.over || (v.n > n && !A.busy()); }, n0, { timeout: 15000 }).catch(() => {});
  await sleep(700); return (await rd(page)).v;
}
const waitTip = async (page, id, ms = 3500) => { const t0 = Date.now(); let r = await rd(page); while (Date.now() - t0 < ms && !(r.tip && (!id || r.id === id))) { await sleep(120); r = await rd(page); } return r; };

// 每一則：種子（真的對局打得出來的那一手）、圈的東西要在哪個元素上、字用到的數字
const CASE = {
  tip_low: { seed: { pos: 3, hp: 5, maxHp: 30, ace: 'hall', seedKey: '20261100' }, at: '.dl .hand .tile.ace' },
  tip_may: { seed: { pos: 3, ace: 'hall', seedKey: '20261102' }, at: '.dl .v9s .bk.may' },
  tip_swap: { seed: { pos: 3, ace: 'hall', seedKey: '20261113' }, at: '.dl .hand .tile:not(.ace)', hands: 5 },
  tip_alt: { seed: { pos: 2, ace: 'pearl', seedKey: '20261100' }, at: '.dl .hand .tile' },
  tip_pool: { seed: { pos: 1, ace: 'hall', seedKey: '20261100' }, at: '.dl .v9pl', hands: 3 },
  tip_worn: { seed: { pos: 3, ace: 'hall', seedKey: '20261100', cond: false }, at: '.dl .hand .v7c .n', patch: 's.run.wear = {}; s.run.bag.forEach((id, k) => { s.run.wear[id] = { g: k % 2 ? 4 : 1, n: 0 }; });' },
  tip_atk: { seed: { pos: 3, ace: 'hall', seedKey: '20261100' }, at: '.dl [data-tut^="e-stat"]', chip: true, fresh: ['tip_atk'] },                                      // 品味、底氣都有、兩個都沒講過：圈他名字旁那兩顆小籤（chip＝D-7；還沒有小籤的那一版圈他的名字）
  tip_atkA: { seed: { pos: 2, ace: 'hall', seedKey: '20261100' }, at: '.dl [data-tut^="e-stat"] [data-st="a"]', chip: true, one: true, fresh: ['tip_atk', 'tip_atkA'] },            // 第 2 位只有品味
  tip_atkD: { seed: { pos: 3, ace: 'hall', seedKey: '20261100' }, at: '.dl [data-tut^="e-stat"] [data-st="d"]', chip: true, one: true, fresh: ['tip_atk'], seen: ['tip_atkA'] },   // 品味講過了：第 3 位只補底氣那半句，只圈「底」那一顆（one＝不碰到隔壁那顆）
  tip_tell: { seed: { pos: 2, ace: 'hall', seedKey: '20261104' }, at: '.dl [data-tut="e-hint"]' },
  tip_six: { seed: { pos: 6, ace: 'hall', seedKey: '20261101' }, at: '.dl .v9s .bk.up' },
  // 片況（v144）：台上第一次有不一樣的貼紙、第一次有快壞的；圈的是那張唱片
  //   v15 的一趟不講「越出越舊」那一句，直接講「出一次就降一級，看貼紙。」（wear15；同一件事一輩子只講一次）；沒有 v15 的一趟照舊
  tip_cond: { seed: { pos: 3, ace: 'hall', seedKey: '20261100', v15: false }, at: '.dl .hand .tile:not(.ace)', patch: 's.run.bag.forEach((id, k) => { s.run.cond.c[id].h = k % 2 ? 9 : 5; });', fresh: ['tip_cond', 'wear15'] },
  wear15: { seed: { pos: 2, ace: 'hall', seedKey: '20261100' }, at: '.dl .hand .tile:not(.ace)', patch: 's.run.bag.forEach((id, k) => { s.run.cond.c[id].h = k % 2 ? 9 : 5; });', fresh: ['tip_cond', 'wear15'] },
  tip_fair: { seed: { pos: 4, ace: 'hall', seedKey: '20261100' }, at: '.dl .hand .tile:not(.ace)', patch: 's.run.bag.forEach((id, k) => { s.run.cond.c[id].h = k % 2 ? 9 : 1; });' },
  tip_hid: { seed: { pos: 11, ace: 'hall', seedKey: '20261101' }, at: '.dl .v9s .bk.hid' },
  tip_hid2: { id: 'tip_hid', seed: { pos: 11, ace: 'hall', seedKey: '20261104' }, at: '.dl .v9s .bk.hid', two: true },       // 蓋著那張掛著「也可能」：不會是他說的那一種，只剩兩種
  tip_mute: { seed: { pos: 16, ace: 'hall', seedKey: '20261103' }, at: '.dl .v9s .bk' }                                       // 第 16 位起他有時候什麼都不說：三張都掛「可能」、台上沒有標籤；圈三張封套
};
const checkTip = (r, id, texts, ringOk) => {
  const bad = [];
  if (!r.tip) return ['沒有出來'];
  if (r.id !== id) bad.push('出的是 ' + r.id);
  if (!texts.some(t => new RegExp('^' + t.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{n\}/g, '.{1,2}').replace(/\{list\}/g, '..、..') + '$').test(r.tip.t))) bad.push('字 ' + r.tip.t);
  if (/[{}]/.test(r.tip.t)) bad.push('沒代入 ' + r.tip.t);
  if (r.tip.cut > 0) bad.push('切字 ' + r.tip.cut);
  if (r.tip.lines.length > 2 || (r.tip.lines.length > 1 && [...r.tip.lines[r.tip.lines.length - 1]].length < 4)) bad.push('分行 ' + r.tip.lines.join('／'));
  if (r.tip.box.l < 0 || r.tip.box.r > r.win[0] || (r.top && r.tip.box.t < r.top.b)) bad.push('泡泡出界或蓋到頂欄');
  if (over(r.tip.box, r.hud)) bad.push('蓋到他那一列'); if (over(r.tip.box, r.sl)) bad.push('蓋到封套'); if (over(r.tip.box, r.hand)) bad.push('蓋到台上'); if (r.go && over(r.tip.box, r.go)) bad.push('蓋到「出這張」'); if (r.ring && over(r.tip.box, r.ring)) bad.push('蓋到圈的東西');
  if (!r.ring) bad.push('沒有圈'); else if (!ringOk) bad.push('圈錯地方 ' + JSON.stringify(r.ring));
  if (r.sc[0] > 0 || r.sc[1] > 0) bad.push('捲 ' + r.sc);
  return bad;
};
const ringOn = (page, sel) => page.evaluate(sel => { const g = document.querySelector('#tutTip .tip-ring'); if (!g || g.hidden) return false; const r = g.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; return [...document.querySelectorAll(sel)].some(e => { const q = e.getBoundingClientRect(); return q.width && cx >= q.left - 1 && cx <= q.right + 1 && cy >= q.top - 1 && cy <= q.bottom + 1; }); }, sel);
const textsOf = (page, id) => page.evaluate(id => { if (id === 'wear15') return [window.DipLabContent.cond.tip15.wear]; const U = window.DipLabContent.v9.duel.ui.tips, k = id.slice(4), ct = window.__lab.run && window.__lab.run.cond ? window.DipLabContent.cond.tip : null; if (ct && { cond: 1, fair: 1, six: 1 }[k]) return [ct[k === 'cond' ? 'look' : k]]; return Object.keys(U).filter(x => x === k || new RegExp('^' + k + '[A-Z0-9]').test(x)).map(x => U[x]); }, id);

const jobs = [];
async function oneTip(tag, W, H) {
  const o = CASE[tag], id = o.id || tag, size = `${W}x${H}`;
  const { ctx, page, errs } = await toDuel(W, H, { seed: o.seed, patch: o.patch, fresh: o.fresh || [id], seen: o.seen });
  try {
    const texts = await textsOf(page, id), at = o.chip && !(await page.evaluate(() => [...document.querySelectorAll('.dl [data-tut^="e-stat"] [data-st]')].some(e => e.getBoundingClientRect().width))) ? '.dl [data-tut="e-name"]' : o.at; await clearSay(page);
    let r = await waitTip(page, id, 1800), h = 1; const before = r.tip ? [] : [r.say.join('')];
    for (; h < (o.hands || 1) && !r.tip; h++) { const v = await nextHand(page, W, H); if (!v || v.over) break; r = await waitTip(page, id, 1500); }
    await sleep(350); r = await rd(page);
    const bad = checkTip(r, id, texts, await ringOn(page, at)); await shot(page, `${tag}-${size}`);
    if (o.one && r.ring && at === o.at) { const n = await page.evaluate(g => [...document.querySelectorAll('.dl [data-tut^="e-stat"] [data-st]')].filter(e => { const q = e.getBoundingClientRect(), x = q.left + q.width / 2; return q.width && x > g.l && x < g.r; }).length, r.ring); if (n !== 1) bad.push('框到 ' + n + ' 顆小籤'); }
    if (o.two && r.tip) { const h = await page.evaluate(() => window.DipLabDuel.api().view().hint.attr), ZH = { c: '經典', o: '冷門', h: '硬蕊' }; if (r.tip.t.indexOf(ZH[h]) >= 0 || Object.keys(ZH).filter(a => r.tip.t.indexOf(ZH[a]) >= 0).length !== 2) bad.push('兩種寫錯：他說' + ZH[h] + '，' + r.tip.t); }
    const more = [];
    if (!REAL) for (const [w, h2] of FIVE.slice(1)) {        // 同一頁換大小：每個尺寸都量一次
      await page.setViewportSize({ width: w, height: h2 }); await sleep(650); const q = await rd(page), e = checkTip(q, id, texts, await ringOn(page, at)); if (e.length) more.push(`${w}x${h2}：${e.join('、')}`); await shot(page, `${tag}-${w}x${h2}`);
    }
    if (!REAL) { await page.setViewportSize({ width: W, height: H }); await sleep(400); }
    // 不擋手：泡泡還在，照樣打開一張、出得去；泡泡不蓋「出這張」
    const n0 = r.v ? r.v.n : 0; const a = await pickAct(page); await tapAt(page, `.dl .hand .tile[data-i="${a.i}"] .cvw`); await sleep(520); const r2 = await rd(page), bad2 = [];
    if (!r2.open || !r2.go) bad2.push('打不開唱片'); if (!r2.tip) bad2.push('打開唱片泡泡就不見'); else if (over(r2.tip.box, r2.go) || over(r2.tip.box, r2.sl)) bad2.push('打開之後蓋到東西');
    await shot(page, `${tag}-${size}-open`);
    await tapAt(page, '.dl .v9o .v9go'); await sleep(500); const r3 = await rd(page); if (r3.ring) bad2.push('揭曉中還圈著'); await passHold(page, W, H); await sleep(1300);
    const r4 = await rd(page), sv = await saveOf(page); if (r4.tip && r4.id === id) bad2.push('下一手還在'); if (!sv.seen[id]) bad2.push('沒記看過'); if (r4.v && !r4.v.over && r4.v.n !== n0 + 1) bad2.push('沒有換手');
    record('T8 ' + tag, size, !bad.length && !more.length && !bad2.length && !errs.length, bad.concat(more, bad2, errs).join('；') || `第 ${r.v.n} 手「${r.tip.t}」${r.tip.lines.length} 行；五種尺寸都不蓋東西；打開、出掉都行，換手就收、記看過`);
  } catch (e) { record('T8 ' + tag, size, false, 'exception ' + e.message.slice(0, 200)); await shot(page, `${tag}-${size}-err`); }
  await ctx.close();
}
for (const [W, H] of sizes) for (const id of Object.keys(CASE).filter(k => !IDS.length || IDS.includes(k))) { const k = T8.indexOf(id) >= 0 && T8.indexOf(id) < 5 ? 'T8a' : 'T8b'; if (want(k)) jobs.push(() => oneTip(id, W, H)); }

// ---- T8c：一手一則、一輩子一次、不出的場合 --------------------------------------------------------------------------------
const T8all = T8.concat(T8x);
// 打到「這一手出這張就看穿他」的那一刻、寫進存檔（跟 e2e-v10ace prep 同一個做法）
const toSee = page => page.evaluate(() => {
  const E = window.DipLabEngine, C = window.DipLabContent, s = JSON.parse(localStorage.dipGameLab_v1), J = x => JSON.parse(JSON.stringify(x)), lcg = z => () => ((z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let sd = 0; sd < 20; sd++) {
    const r0 = J(s.run); r0.seedKey = String(+r0.seedKey + sd); delete r0.duel; r0.pending = null; if (!E.startFight(r0, C, {})) return null; const d0 = J(r0.duel);
    for (let t = 0; t < 40; t++) {
      const rnd = lcg(sd * 1000 + t + 1), st = J(d0); let g = 0;
      while (!st.over && g++ < 12) {
        if (st.plan && st.plan.bluff && st.p.enc && st.p.enc.lit == null && st.e.hp >= 12) { const a = E.legalActions(st).find(a => { const q = J(st), ev = E.resolveTurn(q, { i: a.i, attr: a.attr }); return a.attr && !a.apex && !q.over && ev.some(e => e.t === 'encore' && e.via !== 'sign'); }); if (a) { r0.duel = st; r0.duelEnemy = st.e.id; s.run = r0; localStorage.dipGameLab_v1 = JSON.stringify(s); return { i: a.i, attr: a.attr, n: st.n }; } }
        const L = E.legalActions(st); E.resolveTurn(st, L[Math.floor(rnd() * L.length)]);
      }
    }
  }
  return null;
});
const throwAct = async (page, a) => { await tapAt(page, `.dl .hand .tile[data-i="${a.i}"] .cvw`); await sleep(450); if ((await page.evaluate(() => (document.querySelector('.v9go') || { dataset: {} }).dataset.a)) !== a.attr) { await tapAt(page, `.dl .v9o .v9alt[data-a="${a.attr}"]`); await sleep(300); } await tapAt(page, '.dl .v9o .v9go'); };
const chips = page => page.evaluate(() => { const c = document.querySelector('.callout'); return c ? { t: c.innerText.replace(/\s+/g, ' ').trim(), n: [...c.querySelectorAll('.ns')].map(e => e.textContent) } : null; });
const T8C = [
  ['一手一則', async (W, H, ok) => {
    const { ctx, page, errs } = await toDuel(W, H, { seed: CASE.tip_tell.seed, fresh: T8 }), say = (await rd(page)).say.length, r0 = await rd(page); await clearSay(page); const r = await waitTip(page, null, 2500);
    ok('同一手成立好幾則：只出最前面那一則（也可能偷換）；客人的開場白還在的時候不出', r.id === 'tip_may' && !!r.tip && !r.q.length && (!say || !r0.tip), { say, id: r.id, q: r.q, before: r0.tip && r0.tip.t });
    await sleep(1400); await page.touchscreen.tap(r.tip.box.l + r.tip.box.w / 2, r.tip.box.t + r.tip.box.h / 2); await sleep(900); const c = await rd(page), sv = await saveOf(page);
    ok('點泡泡就收、不會點到底下的東西；這一手不再出第二則；只記那一則看過', !c.tip && !c.ring && !c.open && c.v.n === r.v.n && !c.q.length && sv.seen.tip_may === true && !T8all.some(k => k !== 'tip_may' && sv.seen[k]), { tip: c.tip, open: c.open, seen: T8all.filter(k => sv.seen[k]) });
    await openTitle(page, Q()); await jsClick(page, '[data-a=cont]'); await duelReady(page, 30000); await sleep(1200); await clearSay(page); const d = await waitTip(page, null, 2500);
    ok('看過的不再出：重開同一場，輪到下一則沒看過的（他有品味）', !!d.tip && d.id !== 'tip_may' && T8all.includes(d.id) && !errs.length, { id: d.id, t: d.tip && d.tip.t, errs }); await ctx.close();
  }],
  ['全部看過', async (W, H, ok) => {
    const { ctx, page, errs } = await toDuel(W, H, { seed: CASE.tip_tell.seed, fresh: [] }); await clearSay(page); await sleep(1800); const r = await rd(page), v = await nextHand(page, W, H); await sleep(1200); const c = await rd(page);
    ok('全部看過：兩手都沒有泡泡', !r.tip && !!v && !c.tip && !errs.length, { a: r.tip && r.tip.t, b: c.tip && c.tip.t, errs }); await ctx.close();
  }],
  ['第 1 位第 1 手', async (W, H, ok) => {
    const { ctx, page, errs } = await toDuel(W, H, { seed: { pos: 1, runNo: 1, seedKey: '20261100' }, fresh: T8.concat('giftFirst') }); let said = [], tip = false;
    for (let k = 0; k < 50; k++) { const r = await rd(page); said = said.concat(r.say); tip = tip || !!r.tip; if (/送你的五張/.test(said.join())) break; if (r.say.length) await tapSay(page, '.ds-say.wait', 100); else await sleep(180); }   // 先讀再點：不然老闆那句在等的時候冒出來、被自己點掉就沒讀到
    await clearSay(page); await sleep(1500); const r = await rd(page); tip = tip || !!r.tip; const v = await nextHand(page, W, H); await clearSay(page); const d = await waitTip(page, null, 2500);
    ok('老闆說「先用我送你的五張」那一手不出小提示，下一手才出', /送你的五張/.test(said.join()) && !tip && !!v && v.n === 2 && !!d.tip && T8all.includes(d.id) && !errs.length, { said: said.slice(-2), tip, id: d.id, errs }); await ctx.close();
  }],
  ...[false, true].map(old => ['看穿他 ' + (old ? '第二次以後' : '第一次'), async (W, H, ok) => {
    const { ctx, page, errs, q } = await toDuel(W, H, { stop: true, seed: { pos: 7, maxHp: 30, hp: 30, aceId: 'radiohead|ok computer', ownAces: ['hall'], ownIds: ['radiohead|ok computer'] }, fresh: T8.concat(old ? [] : ['encore']) });
    const a = await toSee(page); if (!a) { ok('找局面', false, '沒找到'); await ctx.close(); return; }
    await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await duelReady(page, 30000); await sleep(1200); await clearSay(page); await throwAct(page, a); await page.waitForSelector('.dl .callout.wait', { timeout: 8000 }).catch(() => {}); await sleep(300); const c = await chips(page); if (!old) await shot(page, 'see-first-box');
    await passHold(page, W, H); let say = null, tip = null; for (let k = 0; k < 24; k++) { const r = await rd(page), t = r.say.join(''); if (/翻到 ?B/.test(t.replace(/\u00a0/g, ' '))) { say = t; if (r.tip) tip = r.tip.t; await sleep(500); await shot(page, 'see-first-say'); break; } if (r.tip) { tip = r.tip.t; if (old) break; } await sleep(250); }
    if (!old) { await sleep(1200); await clearSay(page); await sleep(1500); const r = await rd(page); if (r.tip) tip = r.tip.t; }
    const sv = await saveOf(page), gold = !!c && c.n.some(x => /B 面/.test(x));
    if (old) ok('結果框照常掛「王牌翻到 B 面」、老闆不再說', gold && !say && !errs.length, { chips: c && c.n, say, errs });
    else ok('結果框先不寫「翻到 B 面」，換手之後老闆講；講的字說的是王牌；那一手不出小提示、記看過', !!c && !gold && !!say && /王牌就翻到/.test(say) && !/唱片就翻/.test(say) && !tip && sv.seen.encore === true && !errs.length, { chips: c && c.n, say, tip, seen: sv.seen.encore, errs });
    await ctx.close();
  }]),
  ['揭曉縮成一行', async (W, H, ok) => {      // 出掉之後泡泡還在（要讀的字等點），但縮成貼著舞台上緣的一行：台上兩個人的頭、結果框、他的聲望都看得到；點了才收，收掉不會順便點過揭曉
    const { ctx, page, errs } = await toDuel(W, H, { seed: CASE.tip_may.seed, fresh: ['tip_may'] }); await clearSay(page); const r0 = await waitTip(page, 'tip_may', 2500), a = await pickAct(page); await throwAct(page, a); await page.waitForSelector('.dl .callout.wait', { timeout: 9000 }); await sleep(500); const bad = [];
    for (const [w, h] of REAL ? [[W, H]] : FIVE) {
      if (!REAL) { await page.setViewportSize({ width: w, height: h }); await sleep(700); }
      const r = await rd(page), x = await page.evaluate(() => { const st = window.__lab.stage, top = id => { const e = st.anchor(id); return e && e.getBoundingClientRect ? e.getBoundingClientRect().top : null; }, c = document.querySelector('.dl .callout'), q = c.getBoundingClientRect(), tx = document.querySelector('#tutTip .tut-tip .tx'), keep = tx.innerHTML, U = window.DipLabContent.v9.duel.ui.tips;
        const lines = t => { tx.textContent = t; const rs = document.createRange(); rs.selectNodeContents(tx); return new Set([...rs.getClientRects()].map(b => Math.round(b.top / 6))).size; };
        const two = Object.keys(U).filter(k => lines(U[k].replace('{n}', '四').replace('{list}', '冷門、硬蕊')) > 1); tx.innerHTML = keep;      // 每一則都放進去量：縮小之後都要一行放得下
        return { heads: [top('f'), top('p')], call: { l: q.left, t: q.top, r: q.right, b: q.bottom }, two }; });
      const e = !r.tip ? ['不見了'] : [r.tip.t !== r0.tip.t && '字變了', r.tip.lines.length !== 1 && '不是一行', r.tip.cut > 0 && '切字 ' + r.tip.cut, x.two.length && '放不進一行 ' + x.two, x.heads.some(t => t != null && t < r.tip.box.b - 2) && '蓋到頭 ' + x.heads, over(r.tip.box, x.call) && '蓋到結果框', over(r.tip.box, r.hud) && '蓋到他那一列', r.ring && '還圈著', r.top && r.tip.box.t < r.top.b - 1 && '蓋到頂欄 ' + r.top.b].filter(Boolean);
      if (e.length) bad.push([w, h, e.join('、'), r.tip && r.tip.box]);
      await shot(page, 'mini-' + w + 'x' + h);
    }
    if (!REAL) { await page.setViewportSize({ width: W, height: H }); await sleep(500); }
    const r1 = await rd(page); if (r1.tip) await page.touchscreen.tap(r1.tip.box.l + r1.tip.box.w / 2, r1.tip.box.t + r1.tip.box.h / 2); await sleep(400); const r2 = await rd(page), hold = await page.evaluate(() => !!document.querySelector('.dl .callout.wait')), sv = await saveOf(page);
    ok('揭曉停住時縮成一行、不蓋兩個人的頭與結果框（五種尺寸、每一則都放得下）；點它才收，揭曉照樣停著', !bad.length && !!r0.tip && (r0.tip.lines.length === 2 || W >= 420) && !r2.tip && hold && !!sv.seen.tip_may && !errs.length, { bad, a: r0.tip && r0.tip.lines, left: r2.tip && r2.tip.t, hold, errs }); await ctx.close();
  }],
  ['?v9=0', async (W, H, ok) => {
    const { ctx, page } = await newPage(b, W, H, { v9: '0' }), errs = [], q = Q('&v9=0'); page.on('pageerror', e => errs.push(e.message)); await openTitle(page, q); await seedRun(page, { v7: '1', v9: '0', runNo: 2, ace: 'hall', seedKey: '20261104', pos: 2, hp: 5, maxHp: 30, autoNext: false, seen: Object.assign({}, SEEN, Object.fromEntries(T8.map(k => [k, false]))) });
    await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(500); await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(1100); await clearSay(page); await sleep(1500);
    const r = await rd(page), x = await page.evaluate(T => ({ b: !!document.querySelector('.dl.v9b'), t: T.filter(k => window.DipLabContent.coachTips[k]) }), T8); ok('舊規則：新的小提示一則都沒有、固定十則沒有多字', !(r.tip && T8all.includes(r.id)) && !x.b && !x.t.length && !errs.length, { tip: r.tip && r.tip.t, x, errs }); await ctx.close();
  }],
  ['序章', async (W, H, ok) => {
    const { ctx, page } = await newPage(b, W, H, { v9: '1' }), errs = []; page.on('pageerror', e => errs.push(e.message)); await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=push]'); const d = await prologueToDuel(page, 'direct'); await duelReady(page, 30000); let tip = null, hands = 0;
    for (let k = 0; k < 3 && d; k++) { await sleep(900); const r = await rd(page); if (r.tip && T8all.includes(r.id)) tip = r.id; if (!r.v || r.v.over) break; const n = r.v.n, a = await pickAct(page); if (!a) break; await throwAct(page, a); hands++; await page.waitForFunction(n => { const A = window.DipLabDuel.api(); return !A || A.view().over || (A.view().n > n && !A.busy()); }, n, { timeout: 15000 }).catch(() => {}); }
    const sv = await saveOf(page); ok('序章那一場：一則都不出、不記看過', !!d && hands >= 2 && !tip && !T8all.some(k => sv.seen && sv.seen[k]) && !errs.length, { d, hands, tip, errs }); await ctx.close();
  }]
];
if (want('T8c')) for (const [W, H] of sizes) for (const [nm, f] of T8C) if (!IDS.length || IDS.some(k => nm.indexOf(k) === 0)) jobs.push(async () => {
  const size = `${W}x${H}`; let n = 0; const ok = (t, y, d) => { n++; record('T8c ' + nm, size, !!y, t + (y ? '' : '　' + JSON.stringify(d || {}).slice(0, 700))); };
  try { await f(W, H, ok); } catch (e) { record('T8c ' + nm, size, false, 'exception ' + e.message.slice(0, 260)); }
});

const READ = 2000;   // 老闆回店那兩句掛滿 1.8 秒才算講過（v143，RULINGS 173；泡泡出來 0.6 秒內的點本來就不算）
// ================ S-01 開店第一次那三句、打贏第 1 位回到店裡那句；S-02 聲望剩一半以下、「打贏，聲望 +n」、小卡灰字
const SHOP = p => p.evaluate(() => window.DipLabContent.v9.duel.ui.shop);
const fill = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => o[k] == null ? m : o[k]);
// 店裡現在的樣子：圈著看那幾句（#tut）、舞台上的泡泡、開著的東西
const rs = page => page.evaluate(() => {
  const T = window.DipLabTut.debug(), q = s => document.querySelector(s), bx = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null; };
  const tut = q('#tut'), bub = q('#tut .tut-bub'), on = !!(tut && /\bon\b/.test(tut.className) && bub && !bub.hidden), tx = on ? bub.querySelector('.tx') : null, nx = on ? bub.querySelector('.nx') : null;
  const rows = el => { const ys = {}, rg = document.createRange(), w = document.createTreeWalker(el, 4); let n; while ((n = w.nextNode())) for (let i = 0; i < n.data.length; i++) { if (/\s/.test(n.data[i])) continue; rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getClientRects()[0]; if (r) { const y = Math.round(r.top / 6); ys[y] = (ys[y] || 0) + 1; } } return Object.values(ys); };
  const X = window.DipLabEcon, CI = window.DipCardInfo, st = window.__lab.stage, dk = st && st.hotRect ? st.hotRect('deck') : null;
  return { scr: window.__lab.screen(), walk: !!(tut && /\bwalk\b/.test(tut.className)), soft: T.soft, text: on ? tx.textContent : null, rows: on ? rows(tx) : [], bub: on ? bx(bub) : null, nx: !!(nx && getComputedStyle(nx).display !== 'none' && nx.offsetWidth), holes: T.holeRects,
    cur: bx(q('.lb-night .nc.cur')), money: bx(q('[data-tut="money"]')), next: bx(q('[data-tut="night-next"]')), deck: dk && { l: dk.left, t: dk.top, r: dk.right, b: dk.bottom }, top: bx(q('#top')),
    says: [...document.querySelectorAll('.ds-say')].filter(e => e.offsetWidth).map(e => ({ t: e.textContent, o: /owner/.test(e.className), b: bx(e), rows: rows(e) })), toasts: [...document.querySelectorAll('.lb-toast:not(.out)')].map(e => e.textContent),
    open: [!!q('.lb-sheet'), !!q('.ec-drawer'), !!(X && X.isOpen && X.isOpen()), !!q('.lb-modal'), !!q('#cardInfoMask')].map(Number).join(''), seen: { night: !!window.__lab.save.seen.night, hpCarry: !!window.__lab.save.seen.hpCarry, low: (window.__lab.save.v8 || {}).hpLow || '' },
    run: { hp: window.__lab.run.hp, max: window.__lab.run.maxHp, pos: window.__lab.run.pos, idx: window.__lab.run.idx }, sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight], win: [innerWidth, innerHeight] };
});
const until = async (page, f, ms = 6000) => { const t0 = Date.now(); let r = await rs(page); while (Date.now() - t0 < ms && !f(r)) { await sleep(120); r = await rs(page); } return r; };
// 換大小之後店裡重擺、底下那一塊會再滑進來一次：等圈、圈的東西、泡泡連兩次量到一樣才算（機器忙時一格畫面要好幾百毫秒）；一直停不住就照最後那次量
const still = async page => { let a = ''; for (let i = 0; i < 18; i++) { await sleep(160); const r = await rs(page), k = JSON.stringify([r.holes, r.cur, r.money, r.next, r.bub, r.says.map(x => x.b)]); if (k === a) return r; a = k; } return rs(page); };
const ownerSay = async (page, ms = 7000) => { const r = await until(page, r => r.says.some(x => x.o), ms); await sleep(120); return r.says.some(x => x.o) ? rs(page) : r; };
const tap = (page, b) => page.touchscreen.tap((b.l + b.r) / 2, (b.t + b.b) / 2);
// 種一趟進到來客畫面（不是從序章）；o.stall＝這一位之前有市集
async function toShop(W, H, seed, o = {}) {
  const { ctx, page } = await newPage(b, W, H, { v9: o.v9 || '1' }), q = Q(''), errs = []; page.on('pageerror', e => errs.push(e.message));
  await openTitle(page, q);
  await seedRun(page, Object.assign({ v7: '1', v9: o.v9 || '1', runNo: 1, ace: 'hall', seedKey: '20261100', pos: 1, hp: 14, maxHp: 14, autoNext: false }, seed, { seen: Object.assign({}, SEEN, seed.seen || {}) }));
  if (o.stall) await patch(page, 'E.stallSession(s.run, C);'); if (o.patch) await patch(page, o.patch);
  const again = async () => { await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); }; await again();
  return { ctx, page, errs, again };
}
// 真的打贏這一位（對手剩 1 點，用真手指出剋他的那張）→ 領獎不收 → 回到店裡；回看到的吐司
async function winBack(page, W, H, inDuel) {
  if (!inDuel) await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(900);
  await page.evaluate(() => { window.__lab.rawDuel().e.hp = 1; window.__ts = []; new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => { if (n.classList && n.classList.contains('lb-toast')) window.__ts.push(n.textContent); }))).observe(document.body, { childList: true, subtree: true }); });
  for (let k = 0; k < 8; k++) { const r = await page.evaluate(() => { const A = window.__lab.screen() === 'duel' && window.DipLabDuel.api(), v = A && A.view(); if (v) window.__hpEnd = v.pHp; return v ? !!v.over : true; }); if (r) break; if (!(await throwOne(page))) break; await passHold(page, W, H); await sleep(700); }
  for (let i = 0; i < 40 && (await page.evaluate(() => window.__lab.screen() === 'duel')); i++) { await sleep(350); if (i % 3 === 2) await page.touchscreen.tap(W / 2, H * .6); }   // 打完那格結果也等點
  await passLoot(page, { until: 'night', ms: 25000 }); await waitScreen(page, 'night', 20000); return page.evaluate(() => ({ ts: window.__ts, hpEnd: window.__hpEnd }));
}
const badBub = (r, k, L) => {   // 圈著看的那一句有哪裡不對（空字串＝都對）
  const h = r.holes[0], tg = [r.cur, r.money, r.next][k], B = r.bub, o = [];
  if (r.text !== L[k]) o.push('字「' + r.text + '」'); if (!r.walk || !r.nx) o.push('沒有 ▼'); if (r.holes.length !== 1 || !tg) o.push('圈了 ' + r.holes.length + ' 個');
  else if (h.l > tg.l + 1 || h.t > tg.t + 1 || h.l + h.w < tg.r - 1 || h.t + h.h < tg.b - 1 || h.w > tg.w + 24 || h.h > tg.h + 24) o.push('圈錯東西 ' + JSON.stringify([h, tg]));
  if (h && over(B, { l: h.l, t: h.t, r: h.l + h.w, b: h.t + h.h })) o.push('泡泡蓋住圈的東西'); if (over(B, r.deck)) o.push('泡泡蓋住唱盤台'); if (B && (B.l < 0 || B.r > r.win[0] || B.t < (r.top ? r.top.b : 0) - 1 || B.b > r.win[1])) o.push('泡泡出界');
  if (r.rows.length > 2 || r.rows[r.rows.length - 1] < 3) o.push('斷行 ' + r.rows.join('+')); if (r.sc[0] > 1 || r.sc[1] > 1) o.push('會捲 ' + r.sc);
  return o.join('、');
};
const S01 = [
  ['三句各圈各的、點別的地方都是下一句', async (W, H, ok) => {
    const { ctx, page, errs } = await toShop(W, H, { seen: { night: false } }), L = (await SHOP(page)).night; let r = await until(page, r => r.soft === 'night'); await sleep(2300);
    for (let k = 0; k < 3; k++) {
      const bad = []; for (const [w, h] of REAL ? [[W, H]] : FIVE) { if (!REAL) { await page.setViewportSize({ width: w, height: h }); await sleep(420); } r = await still(page); const x = badBub(r, k, L); if (x) bad.push(w + '×' + h + ' ' + x); await shot(page, 's01-' + k + '-' + w + 'x' + h); }
      if (!REAL) { await page.setViewportSize({ width: W, height: H }); await sleep(420); }
      r = await rs(page); ok('第 ' + (k + 1) + ' 句「' + L[k] + '」圈對、▼ 亮、沒蓋住', !bad.length, bad);
      ok('第 ' + (k + 1) + ' 句還在時：客人先不開口、還沒算看過', !r.says.length && !r.seen.night, { says: r.says, seen: r.seen });
      // 三句都點在店裡（箱子、地板）：都只是下一句，底下的東西不能動
      await page.touchscreen.tap(r.win[0] * [.49, .3, .7][k], r.top.b + 110); await sleep(420);
      r = await rs(page); ok(['點店裡的箱子', '點旁邊的箱子', '點另一邊'][k] + '＝' + (k < 2 ? '下一句' : '講完、收掉') + '，那個東西沒有動', r.scr === 'night' && r.open === '00000' && (k < 2 ? r.text === L[k + 1] : !r.soft && r.seen.night), { scr: r.scr, open: r.open, text: r.text, seen: r.seen });
    }
    r = await until(page, r => r.says.some(x => !x.o), 4000); ok('講完之後客人才開口', r.says.length === 1 && !r.says[0].o, r.says);
    await tap(page, r.next); const go = await page.waitForFunction(() => window.__lab.screen() !== 'night', null, { timeout: 6000 }).then(() => true, () => false); ok('再點「下一位」就開打', go && !errs.length, errs); await ctx.close();
  }],
  ['照他說的點就真的有事', async (W, H, ok) => {      // RULINGS 240：「點他的頭像」＝打開他的小卡（關掉再講下一句）、「準備好就按這裡」＝開打
    const { ctx, page, errs } = await toShop(W, H, { seen: { night: false } }), L = (await SHOP(page)).night; let r = await until(page, r => r.soft === 'night'); await sleep(900); r = await still(page); await tap(page, r.cur); await sleep(500);
    r = await rs(page); const who = await page.evaluate(() => { const s = document.querySelector('.lb-sheet.float.guest'), g = window.DipLabEngine.roundGuests(window.__lab.run, window.DipLabContent).find(x => x.cur); return { up: !!s, name: s && s.querySelector('.pv-who b').textContent, want: g && window.DipLabContent.enemies[g.id].name }; });
    await shot(page, 's01-act-0-' + W + 'x' + H); ok('點他的頭像＝打開他的小卡，老闆先不講話、沒算看過', who.up && who.name === who.want && !r.text && r.soft === 'night' && !r.seen.night && !r.says.length, { who, t: r.text, soft: r.soft, says: r.says });
    await tapAt(page, '.lb-sheet.float.guest .two [data-a=close]'); r = await until(page, r => r.text === L[1], 3000); ok('關掉小卡＝接著講第二句', r.text === L[1] && r.open === '00000', { t: r.text, o: r.open });
    await sleep(600); r = await still(page); await tap(page, r.money); await sleep(420); r = await rs(page); ok('第二句照舊', r.text === L[2] && r.open === '00000', { t: r.text, o: r.open });
    await sleep(600); r = await still(page); await tap(page, r.next); const go = await page.waitForFunction(() => window.__lab.screen() !== 'night', null, { timeout: 6000 }).then(() => true, () => false); r = await rs(page); ok('第三句按「下一位」＝一下就開打', go && r.seen.night && !r.soft && !errs.length, { go, seen: r.seen, soft: r.soft, errs }); await ctx.close();
  }],
  ['小卡裡直接開打', async (W, H, ok) => {      // RULINGS 256：照他說的點頭像、在小卡按「就他了」＝這一句講過了；打贏回店從第二句接著講，不從第一句重來
    const { ctx, page, errs } = await toShop(W, H, { seen: { night: false } }), L = (await SHOP(page)).night; let r = await until(page, r => r.soft === 'night'); await sleep(900); r = await still(page); await tap(page, r.cur); await sleep(900);
    await tapAt(page, '.lb-sheet.float.guest .two [data-a=go]'); await winBack(page, W, H, true); r = await until(page, r => r.soft === 'night', 9000); ok('打贏回店：從第二句接著講', r.text === L[1] && !r.seen.night, { t: r.text, s: r.seen });
    await sleep(600); r = await still(page); await tap(page, r.money); await sleep(500); r = await rs(page); const t3 = r.text; await sleep(500); const p = await rs(page); await page.touchscreen.tap(p.win[0] * .49, p.top.b + 110); await sleep(500); r = await rs(page); ok('第三句照講，點掉就算看過', t3 === L[2] && !r.soft && r.seen.night && r.scr === 'night' && !errs.length, { t3, soft: r.soft, s: r.seen, scr: r.scr, errs }); await ctx.close();
  }],
  ['小卡開著就重置存檔', async (W, H, ok) => {      // RULINGS 259：照他說的點頭像、小卡開著就去 ⏸ 重置：新的那份存檔第一次進店，從第一句講（原本記到新的那份、從第二句接）
    const { ctx, page, errs } = await toShop(W, H, { seen: { night: false } }), L = (await SHOP(page)).night; let r = await until(page, r => r.soft === 'night'); await sleep(900); r = await still(page); await tap(page, r.cur); await sleep(900);
    await page.evaluate(() => { window.__r0 = JSON.parse(JSON.stringify(window.__lab.save.run)); }); await tapAt(page, '#top [data-a=pause]'); await page.waitForSelector('.lb-pause [data-a=reset]', { timeout: 8000 }); await sleep(800);
    await page.evaluate(() => document.querySelector('.lb-pause [data-a=reset]').scrollIntoView({ block: 'nearest' })); await sleep(200); for (let k = 0; k < 2; k++) { await tapAt(page, '.lb-pause [data-a=reset]'); await sleep(1000); }
    const cleared = await page.waitForFunction(() => window.__lab.screen() === 'title' && !window.__lab.save.run, null, { timeout: 6000 }).then(() => true, () => false);
    await page.evaluate(sn => { const s = window.__lab.save; s.tut = true; s.seen = Object.assign(s.seen || {}, sn, { night: false }); s.run = window.__r0; window.__lab.go('night'); }, SEEN);
    r = await until(page, r => r.soft === 'night', 9000); ok('重置之後第一次進店：從第一句講', cleared && r.text === L[0] && !errs.length, { cleared, t: r.text, errs }); await ctx.close();
  }],
  ['一路在「下一位」連點', async (W, H, ok) => {      // 沒在看、同一個地方一直點的人：三句翻完，不會順手開打
    const { ctx, page, errs } = await toShop(W, H, { seen: { night: false } }), L = (await SHOP(page)).night; await until(page, r => r.soft === 'night'); await sleep(600); let r = await still(page); const p = r.next, got = []; for (let k = 0; k < 3; k++) { await tap(page, p); await sleep(430); got.push((await rs(page)).text); }
    await sleep(700); r = await rs(page); ok('三下翻完三句，人還在店裡', got[0] === L[1] && got[1] === L[2] && !got[2] && r.scr === 'night' && r.seen.night && !errs.length, { got, scr: r.scr, errs }); await ctx.close();
  }],
  ['中途離開、連點、⏸、鍵盤', async (W, H, ok) => {
    const { ctx, page, errs, again } = await toShop(W, H, { seen: { night: false } }), L = (await SHOP(page)).night; await until(page, r => r.soft === 'night'); await sleep(500);
    const pt = async () => { const r = await rs(page); await page.touchscreen.tap(r.win[0] * .49, r.top.b + 110); }; await pt(); await sleep(60); await pt(); await sleep(300); let r = await rs(page); ok('連點兩下只換一句', r.text === L[1], r.text);
    await tapAt(page, '#top [data-a=pause]'); await sleep(400); r = await rs(page); const op = r.open[3]; await page.evaluate(() => { const x = document.querySelector('.lb-modal [data-x], .lb-modal [data-a=resume], .lb-modal .lb-btn'); if (x) x.click(); }); await sleep(400); r = await rs(page);
    ok('⏸ 照樣按得到，關掉之後這一句還在', op === '1' && r.open === '00000' && r.text === L[1], { op, open: r.open, text: r.text });
    await again(); r = await until(page, r => r.soft === 'night'); await sleep(400); r = await rs(page); ok('講到一半離開：沒算看過，回來從第一句講', r.text === L[0] && !r.seen.night, { t: r.text, s: r.seen });
    for (let k = 0; k < 3; k++) { await page.keyboard.press('Enter'); await sleep(420); } r = await rs(page); ok('Enter 也是下一句，三下講完', !r.soft && r.seen.night && r.scr === 'night' && !errs.length, { r: r.soft, s: r.seen, scr: r.scr, errs });
    await again(); await sleep(2600); r = await rs(page); ok('一輩子一次：重新進來不再講', !r.soft && !r.walk, r.text); await ctx.close();
  }],
  ['連點帶進店裡', async (W, H, ok) => {      // 上一頁一直點同一個地方（正好是第 3 位客人的頭像）：一進店不會點開他的小卡，三句照講
    const { ctx, page, errs } = await toShop(W, H, { seen: { night: false } }, { quick: true }), L = (await SHOP(page)).night, got = []; const p = await page.evaluate(() => { const e = document.querySelectorAll('.lb-night .nc')[2]; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    for (let k = 0; k < 4; k++) { await page.touchscreen.tap(p[0], p[1]); const r = await rs(page); got.push(r.open + (r.soft ? ' ' + (L.indexOf(r.text) + 1) : '')); if (r.soft) break; await sleep(110); }
    let r = await until(page, r => r.soft === 'night', 5000); ok('沒有點開東西，第一句照樣出來', r.text === L[0] && got.every(x => x.slice(0, 5) === '00000') && !errs.length, { got, t: r.text, errs });
    await sleep(400); await page.touchscreen.tap(p[0], p[1]); await sleep(300); r = await rs(page); ok('讀完再點一下＝第二句', r.text === L[1] && r.open === '00000', { t: r.text, o: r.open }); await ctx.close();
  }],
  ['剛進來就點開箱子', async (W, H, ok) => {
    const { ctx, page, errs } = await toShop(W, H, { seen: { night: false } }), L = (await SHOP(page)).night; await page.evaluate(() => { const E = window.DipLabEcon; E.openBin ? E.openBin('jazz') : E.openRelicShop(); }); await sleep(2200);
    let r = await rs(page); ok('抽屜開著：先不講', r.open !== '00000' && !r.soft, { o: r.open, s: r.soft }); await page.evaluate(() => window.DipLabEcon.close()); r = await until(page, r => r.soft === 'night', 5000); ok('抽屜關掉再從第一句講', r.text === L[0] && !errs.length, { t: r.text, errs }); await ctx.close();
  }],
  ['舊規則（?v9=0）', async (W, H, ok) => {
    const { ctx, page, errs } = await toShop(W, H, { seen: { night: false } }, { v9: '0' }), old = await page.evaluate(() => window.DipLabContent.shopLines.nightIntro.slice()), got = []; await until(page, r => r.soft === 'night');
    for (let k = 0; k < 4; k++) { await sleep(350); const r = await rs(page); got.push(r.text); if (r.walk) got.push('walk'); if (r.bub) await tap(page, r.bub); } await sleep(300); const r = await rs(page); ok('照舊四句、逐字一樣', got.join('|') === old.join('|') && !r.soft && r.seen.night && !errs.length, { got, errs });
    await tapAt(page, '[data-a=me]'); await sleep(400); const t = await page.evaluate(() => document.querySelector('.lb-me li').textContent); ok('舊規則：聲望小卡沒有多字', /^聲望 \d+\/\d+$/.test(t), t); await ctx.close();
  }],
  ['打贏第 1 位回到店裡', async (W, H, ok) => {
    const { ctx, page, errs, again } = await toShop(W, H, { v15: false, hp: 11, seen: { night: true, hpCarry: false } }), U = await SHOP(page); await sleep(900); const { ts, hpEnd } = await winBack(page, W, H); let r = await ownerSay(page);
    const heal = await page.evaluate(() => { const h = window.__lab.run.history || [], x = h[h.length - 1] || {}; return x; }), n = ts.map(t => /^打贏，聲望 \+(\d+)$/.exec(t)).filter(Boolean)[0];
    ok('吐司「打贏，聲望 +n」，n＝引擎真的補的點數（舊的一趟；v15 寫在小結算）', !!n && +n[1] > 0 && r.run.hp === hpEnd + +n[1] && !ts.some(t => /^聲望 \+/.test(t)), { ts, hpEnd, hp: r.run.hp, heal });
    const bad = []; for (const [w, h] of REAL ? [[W, H]] : FIVE) { if (!REAL) { await page.setViewportSize({ width: w, height: h }); await sleep(500); } const x = await still(page), y = x.says[0]; await shot(page, 's01-won-' + w + 'x' + h); if (x.says.length !== 1 || y.t !== U.won || y.b.l < 0 || y.b.r > w || y.b.t < x.top.b - 1 || y.rows[y.rows.length - 1] < 3) bad.push([w, h, x.says]); }
    if (!REAL) { await page.setViewportSize({ width: W, height: H }); await sleep(500); }
    ok('老闆說「' + U.won + '」，只有這一顆泡泡、沒出界', !bad.length && r.run.pos === 2, bad); r = await rs(page); await sleep(READ); await tap(page, r.says[0].b); r = await until(page, r => r.says.length && !r.says[0].o, 4000); ok('點掉之後客人才開口；記成講過了', r.seen.hpCarry && r.says.length === 1 && !r.says[0].o, { says: r.says, seen: r.seen });
    await again(); r = await ownerSay(page, 3200); ok('一輩子一次：重新進來不再講', !r.says.some(x => x.t === U.won) && !errs.length, { says: r.says, errs }); await ctx.close();
  }]
];
const S02 = [
  ['打贏回來聲望剩一半以下', async (W, H, ok) => {
    const { ctx, page, errs, again } = await toShop(W, H, { pos: 2, hp: 4 }), U = await SHOP(page); await sleep(900); await winBack(page, W, H); let r = await ownerSay(page);
    const n = await page.evaluate(() => { const E = window.DipLabEngine, C = window.DipLabContent, x = JSON.parse(JSON.stringify(window.__lab.run)); let k = 0; while (k < 9 && !(x.pending && x.pending.type === 'stall')) { E.jumpTo(x, C, x.pos + 1); k++; if (x.idx === 0) E.stallSession(x, C); } return k; }), want1 = fill(U.low, { hp: r.run.hp, n });
    const bad = []; for (const [w, h] of REAL ? [[W, H]] : FIVE) { if (!REAL) { await page.setViewportSize({ width: w, height: h }); await sleep(500); } const x = await still(page), y = x.says[0]; await shot(page, 's02-low-' + w + 'x' + h); if (x.says.length !== 1 || y.t.replace(/\n/g, '') !== want1 || y.b.l < 0 || y.b.r > w || y.b.t < x.top.b - 1 || y.rows.length > 2 || y.rows[y.rows.length - 1] < 3) bad.push([w, h, x.says]); }
    if (!REAL) { await page.setViewportSize({ width: W, height: H }); await sleep(500); }
    ok('聲望 ' + r.run.hp + '/' + r.run.max + '、引擎算再 ' + n + ' 位開市集：老闆說「' + want1 + '」', !bad.length && r.run.hp * 2 <= r.run.max && n === 3, { bad, run: r.run });
    r = await rs(page); await sleep(READ); await tap(page, r.says[0].b); await sleep(400); r = await rs(page); ok('記成這一趟講過', !!r.seen.low, r.seen);
    await patch(page, 'E.jumpTo(s.run, C, 4); s.run.hp = 3;'); await again(); r = await ownerSay(page, 3000); ok('同一趟不再講', !r.says.some(x => /市集|冬瓜茶/.test(x.t)), r.says);
    await patch(page, 's.run.runNo += 1; s.run.hp = 3;'); await again(); r = await ownerSay(page); ok('下一趟聲望又低：再講一次', r.says.some(x => x.t.replace(/\n/g, '') === fill(U.low, { hp: 3, n: 2 })) && !errs.length, { says: r.says, errs }); await ctx.close();
  }],
  ['還有一半以上、滿的', async (W, H, ok) => {
    const { ctx, page, errs, again } = await toShop(W, H, { pos: 3, hp: 8 }); let r = await ownerSay(page, 3200); ok('8/14 不講', !r.says.some(x => /市集|冬瓜茶/.test(x.t)) && !r.seen.low, r.says);
    await patch(page, 's.run.hp = 7;'); await again(); r = await ownerSay(page); ok('7/14（剛好一半）講', r.says.some(x => /^聲望剩 7。/.test(x.t)) && !errs.length, { says: r.says, errs }); await ctx.close();
  }],
  ['市集就在眼前', async (W, H, ok) => {
    const { ctx, page, errs, again } = await toShop(W, H, { pos: 11, hp: 5 }, { stall: true }), U = await SHOP(page); let r = await ownerSay(page);
    const bad = []; for (const [w, h] of REAL ? [[W, H]] : FIVE) { if (!REAL) { await page.setViewportSize({ width: w, height: h }); await sleep(500); } const x = await still(page), y = x.says[0]; await shot(page, 's02-market-' + w + 'x' + h); if (x.says.length !== 1 || y.t !== U.lowNow || y.b.l < 0 || y.b.r > w || y.b.t < x.top.b - 1) bad.push([w, h, x.says]); }
    if (!REAL) { await page.setViewportSize({ width: W, height: H }); await sleep(500); }
    const name = await page.evaluate(() => { const e = document.querySelector('.st-mt[data-k=snack] .nm'); return e ? e.textContent : ''; }); ok('老闆說「' + U.lowNow + '」，市集真的有「' + name + '」這一格', !bad.length && !!name && U.lowNow.includes(name), { bad, name });
    await sleep(READ); await patch(page, 'delete s.v8.hpLow; s.run.pending.went = { snack: 1 };'); await again(); r = await ownerSay(page, 3000); ok('喝過了就不講', !r.says.some(x => x.t === U.lowNow) && !errs.length, { says: r.says, errs }); await ctx.close();
  }],
  ['第一個市集：先講市集那句', async (W, H, ok) => {
    // 逛過市集的人（mkMoons 看過）：市集那句 → 冬瓜茶那句；這輩子第一次：市集那句 → 幾個月亮那句，不接第三句，飲料攤那格亮著
    for (const old of [true, false]) {
      const { ctx, page, errs } = await toShop(W, H, { pos: 6, hp: 5, seen: { mkMoons: old } }, { stall: true }), U = await SHOP(page), hint = await page.evaluate(() => window.DipLabContent.waveC.ui.mkHint); const got = [];
      for (let k = 0; k < 4; k++) { const r = await ownerSay(page, 3500), x = r.says.filter(y => y.o); if (!x.length) break; got.push(x.map(y => y.t).join('＋')); await sleep(650); await tap(page, x[0].b); await sleep(350); }
      const hot = await page.evaluate(() => { const e = document.querySelector('.st-mt[data-k=snack]'); return e ? [e.classList.contains('hot9'), (e.querySelector('.get') || {}).textContent || ''] : null; });
      if (old) ok('逛過市集的人：市集那句先、冬瓜茶那句最後，一次一顆泡泡', got[0] === hint && got.length === 2 && got[1] === U.lowNow && !errs.length, { got, errs });
      else ok('第一次逛市集：只講兩句（市集、月亮），飲料攤亮著寫「聲望 +n」', got[0] === hint && got.length === 2 && /月亮/.test(got[1]) && !!hot && hot[0] && /^聲望 \+\d/.test(hot[1]) && !errs.length, { got, hot, errs });
      await ctx.close();
    }
  }],
  ['盆栽那句讓它先', async (W, H, ok) => {
    const { ctx, page, errs } = await toShop(W, H, { pos: 3, hp: 5 }, { patch: 's.plant = { v: 1, st: 1, g: 0, w: 0, seen: 3, hint: false };' }), U = await SHOP(page), dry = await page.evaluate(() => window.DipLabContent.v9.plant.ui.ownerHint); let r = await ownerSay(page); const a = r.says.map(y => y.t.replace(/\n/g, ''));
    await sleep(5200); r = await rs(page); const b2 = r.says.map(y => y.t.replace(/\n/g, '')); await tap(page, r.says[0].b); r = await until(page, x => x.says.some(y => y.t.indexOf(dry) >= 0), 9000);
    ok('盆栽渴了、聲望也低：先講聲望那句（沒點掉就一直在），點掉之後才輪到「' + dry + '」', a.length === 1 && a[0] === fill(U.low, { hp: 5, n: 3 }) && b2.join() === a.join() && r.says.some(y => y.t.indexOf(dry) >= 0) && !errs.length, { a, b2, c: r.says, errs }); await ctx.close();
  }],
  ['兩句都成立、聲望小卡', async (W, H, ok) => {
    const { ctx, page, errs, again } = await toShop(W, H, { pos: 2, hp: 5, seen: { hpCarry: false } }), U = await SHOP(page), got = []; for (let k = 0; k < 3; k++) { const r = await ownerSay(page, k ? 2500 : 7000), x = r.says.filter(y => y.o); if (!x.length) break; got.push(r.says.map(y => y.t.replace(/\n/g, '')).join('＋')); await sleep(650); await tap(page, x[0].b); await sleep(300); }
    ok('先講聲望會帶到下一位，點掉再講哪裡能補', got.length === 2 && got[0] === U.won && got[1] === fill(U.low, { hp: 5, n: 4 }), got);
    const bad = []; for (const [w, h] of REAL ? [[W, H]] : FIVE) { if (!REAL) { await page.setViewportSize({ width: w, height: h }); await sleep(500); } await tapAt(page, '[data-a=me]'); await sleep(450);
      const x = await page.evaluate(() => { const l = document.querySelector('.lb-me li'), s = l && l.querySelector('.sub'), b = l && l.querySelector('b'); if (!s) return null; const R = l.getBoundingClientRect(), S = s.getBoundingClientRect(), B = b.getBoundingClientRect(); return { t: b.textContent, s: s.textContent, ok: S.right <= R.right + 1 && S.left >= B.right && S.height < 30 && s.scrollWidth <= s.clientWidth + 1, fs: parseFloat(getComputedStyle(s).fontSize) }; }); await shot(page, 's02-me-' + w + 'x' + h);
      if (!x || x.s !== fill(U.zeroN, { n: 1 }) || !/^聲望 5\/14$/.test(x.t) || !x.ok || x.fs < 12) bad.push([w, h, x]); await jsClick(page, '.lb-sheet.float [data-a=close]'); await sleep(250); }
    ok('點「聲望」：第一行右邊灰字「' + fill(U.zeroN, { n: 1 }) + '」，一行放得下', !bad.length, bad);
    // v143：最後一行說怎麼補（打贏下一位回幾、冬瓜茶回幾；下一位是達人就寫達人的），五種尺寸一行；滿的時候照舊寫「聲望上限」
    const fx = [], last = () => page.evaluate(() => { const l = [...document.querySelectorAll('.lb-me li')].pop(), s = l && l.querySelector('.sub'), b = l && l.querySelector('b'), R = l.getBoundingClientRect(), S = s ? s.getBoundingClientRect() : null, B = b.getBoundingClientRect(), N = window.DipLabContent, E = window.DipLabEngine, r = window.__lab.save.run, tea = N.waveC.stall.fair.drinks.tea.hp, h = r.v7 && r.v7.arc && r.v7.arc.heal || N.assist.winHeal; return { b: b.textContent, s: s ? s.textContent : '', tea, heal: h[E.classAt(r.pos)], cls: E.classAt(r.pos), ok: !S || (S.right <= R.right + 1 && S.left >= B.right && S.height < 30) }; });
    for (const [w, h] of REAL ? [[W, H]] : FIVE) { if (!REAL) { await page.setViewportSize({ width: w, height: h }); await sleep(500); } await tapAt(page, '[data-a=me]'); await sleep(450); const x = await last(); if (x.b !== U.fixK || x.s !== fill(U.fix, { n: x.heal, m: x.tea }) || !x.ok || x.cls !== 'normal') fx.push([w, h, x]); await jsClick(page, '.lb-sheet.float [data-a=close]'); await sleep(250); }
    ok('同一張小卡最後一行：怎麼補聲望，一行放得下', !fx.length, fx);
    await page.evaluate(() => { window.__lab.save.run.hp = window.__lab.save.run.maxHp; }); await tapAt(page, '[data-a=me]'); await sleep(450); const fu = await last(); ok('聲望滿的：最後一行照舊寫「聲望上限」', /^聲望上限 \d+$/.test(fu.b) && !fu.s, fu); await jsClick(page, '.lb-sheet.float [data-a=close]'); await sleep(250);
    await patch(page, 's.run.retryLeft = 0;'); await again(); await sleep(900); await jsClick(page, '[data-a=me]'); await sleep(450); const z = await page.evaluate(() => (document.querySelector('.lb-me li .sub') || {}).textContent); ok('這一輪的說情用掉了：「' + U.zero + '」', z === U.zero && !errs.length, { z, errs }); await ctx.close();
  }]
];
for (const [tag, L] of [['S01', S01], ['S02', S02]]) if (want(tag)) for (const [W, H] of sizes) for (const [nm, f] of L) if (!IDS.length || IDS.some(k => nm.indexOf(k) >= 0)) jobs.push(async () => {
  const size = `${W}x${H}`; const ok = (t, y, d) => record(tag + ' ' + nm, size, !!y, t + (y ? '' : '　' + JSON.stringify(d || {}).slice(0, 900)));
  try { await f(W, H, ok); } catch (e) { record(tag + ' ' + nm, size, false, 'exception ' + e.message.slice(0, 300)); }
});

let ji = 0; await Promise.all(Array.from({ length: P }, async () => { while (ji < jobs.length) await jobs[ji++](); }));
await b.close();
const bad = results.filter(r => !r.ok).length; console.log(`\n${results.length - bad}/${results.length} 通過`); process.exit(bad ? 1 : 0);
