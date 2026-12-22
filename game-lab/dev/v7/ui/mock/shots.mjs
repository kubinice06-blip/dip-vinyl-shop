// v7 畫面設計稿：十三個狀態的假畫面（375×548、390×664 各一張）。r2＝照 CRITIQUE.md 修訂後的版本。
//   node game-lab/dev/v7/ui/mock/shots.mjs            全部
//   node game-lab/dev/v7/ui/mock/shots.mjs a,b 375     只跑幾個狀態／只跑一個寬
import { launch, toNight, toDuel, luGo, shot as shot0, sleep, jsClick, tapAt, waitTip, throwTop, tapGo, rects, duelReady, screen, resolveHands, advanceUntil, SIZES, SHOTS } from './lib.mjs';
import { CSS, install } from './inject.mjs';
import fs from 'fs';
const want = (process.argv[2] || '').split(',').filter(Boolean), onlyW = +process.argv[3] || 0;
const on = k => !want.length || want.includes(k);
const M = {};   // 量到的數字（寫進 measure.json，PLAN.md 抄）
const inj = page => page.evaluate(install, CSS);
const AUD = {};
const snap = async (page, name) => { const a = await page.evaluate(() => (window.V7M ? window.V7M.audit() : { issues: ['沒有注入'], taps: {} })); AUD[name] = a; if (a.issues.length) console.log('  !', name, a.issues.join('；')); await shot0(page, name); };
const v7 = (page, fn, arg) => page.evaluate(([f, a]) => window.V7M[f](a), [fn, arg]);
// 這一手挑「兩邊都扣最少」或「扣他最多」的一步（照他真的計畫預覽；只為了把對決帶到想拍的那一手）
const pickAct = (page, mode) => page.evaluate(mode => {
  const E = window.DipLabEngine, st = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), out = [];
  v.hand.forEach((c, i) => { if (!c || (v.rest && v.rest[i] > 0)) return; ['c', 'o', 'h'].forEach(a => { const act = { i, attr: a }; if (!E.isLegal || E.isLegal(st, act)) { const r = E.preview(st, act, { i: st.plan.idx, attr: st.plan.attr }); if (r) out.push({ i, a, toE: r.toE | 0, toP: r.toP | 0, kind: r.kind }); } }); });
  // soft＝兩邊都活最久（打完誰剩最少的那個數越大越好）；hit＝扣他最多；lose＝你被扣最多
  const sc = x => mode === 'hit' ? -x.toE * 10 + x.toP : mode === 'lose' ? -x.toP * 10 + x.toE : -Math.min(v.pHp - x.toP, v.eHp - x.toE) * 10 + x.toE + x.toP;
  out.sort((x, y) => sc(x) - sc(y));
  return out[0] || null;
}, mode);
const play = async (page, mode) => { const a = await pickAct(page, mode || 'soft'); if (!a) return null; await throwTop(page, a.i, a.a); return a; };
const next = async page => { await tapGo(page); await waitTip(page); await page.waitForFunction(() => { const t = document.querySelector('.dl-t .hint .tx'); return !t || (t.textContent || '').trim().length > 0; }, null, { timeout: 2500 }).catch(() => {}); };   // 提示句是換手之後才補上的：等它有字再拍（390×664 拍過一張空的）
const dress = async (page, o) => { await v7(page, 'strip'); const b = await v7(page, 'backs', (o && o.backs) || {}); await v7(page, 'chips', (o && o.chips) || {}); return b; };
const measure = (page) => rects(page, { cols: '.v7bk .bk', backs: '.v7bk .bk .sq', backName: '.v7bk .bk .nm', backWord: '.v7bk .bk .wd', aceTag: '.v7bk .bk .at', who: '.dl-t .slot.e .who', chip: '.dl-p .tile .v7c', chipA: '.dl-p .tile .v7c .a', chipN: '.dl-p .tile .v7c .n', restTag: '.dl-p .tile .v7r', tiles: '.dl-p .tiles .tile', slotE: '.dl-t .slot.e', pile: '.dl-e .pile small', caret: '.dl-e .nm' });
const closeSel = async page => { await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350); };
const tileXs = page => page.evaluate(() => [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace').map(t => ({ i: t.dataset.i, x: Math.round(t.getBoundingClientRect().left * 10) / 10, gone: t.classList.contains('gone') })));
const EXODUS = 'bob marley & the wailers|exodus';   // 王牌「調暗燈光」：發動後下一手封一色（view().eSeal）

const browser = await launch();
for (const [w, h] of SIZES) {
  if (onlyW && onlyW !== w) continue;
  const sz = `${w}x${h}`; M[sz] = M[sz] || {};
  // ---------- a. 對決開場 ／ b. 打開一張牌 ----------
  if (on('a') || on('b')) {
    const { ctx, page } = await toDuel(browser, w, h, { seed: { mixBag: true } });
    await waitTip(page); await inj(page);
    await dress(page);
    M[sz].a = await measure(page);
    M[sz].a_area = await v7(page, 'backArea');
    if (on('a')) await snap(page, `a-${sz}-open-hand1`);
    if (on('a')) {
      await v7(page, 'namePop', ['<b>資深樂評級</b>', '品味 2：他扣到你就多扣 2・底氣 1：他被扣時少扣 1']);   // 兩行；r2 往上開（蓋在舞台橫條下半），不蓋色背
      M[sz].a_pop = await rects(page, { pop: '.v7np', nm: '.dl-e .nm', backs: '.v7bk .bk', stage: '#stage', say: '.ds-say' });
      await snap(page, `a-${sz}-name-pop`);
      await page.evaluate(() => document.querySelector('.v7np').remove());
    }
    if (on('b')) {
      for (const i of [1, 3]) {
        await tapAt(page, 'dt:card-' + i); await sleep(500);
        const b = await dress(page);
        console.log(sz, 'b words', i, JSON.stringify(b.words));
        if (i === 1) M[sz].b = await measure(page);
        M[sz]['b_words' + i] = b.words;
        await snap(page, `b-${sz}-card${i}-open`);
        await closeSel(page);
      }
      await tapAt(page, 'dt:card-ace'); await sleep(600);
      await dress(page);
      await snap(page, `b-${sz}-ace-open-now`);            // 現行的框（230 寬）：蓋掉右邊兩張色背
      M[sz].aceBox = await v7(page, 'aceBox');
      await snap(page, `b-${sz}-ace-open`);
      await closeSel(page);
      // 對照：小標寫成單行「經 5」（規格字面「寫法跟屬性鈕一致」）
      await tapAt(page, 'dt:card-1'); await sleep(500);
      await dress(page, { chips: { style: 'one' } });
      await snap(page, `b-${sz}-card1-open-chip-oneline`);
    }
    console.log(sz, 'a/b', page._errors.slice(0, 2));
    await ctx.close();
    if (on('b')) {
      // M2：他的王牌跟另一張色背同色（種子 20261107 第 7 位：冷門／硬蕊／王牌硬蕊）。打開經典 4：一般那張「剋 −n」、王牌那張「剋不動」。
      const s2 = await toDuel(browser, w, h, { seed: { seedKey: '20261107' } });
      await waitTip(s2.page); await inj(s2.page);
      await dress(s2.page);
      const hand = await s2.page.evaluate(() => { const E = window.DipLabEngine; return window.DipLabDuel.api().view().hand.map(c => c && (E.topAttr(c) + c[E.topAttr(c)])); });
      const i4 = hand.findIndex(x => x === 'c4');
      console.log(sz, 'b ace-same', JSON.stringify(hand), i4, JSON.stringify(await s2.page.evaluate(() => window.DipLabDuel.api().view().eBacks)));
      await tapAt(s2.page, 'dt:card-' + (i4 < 0 ? 0 : i4)); await sleep(500);
      const b2 = await dress(s2.page);
      M[sz].b_aceSame = { words: b2.words, floor: await s2.page.evaluate(i => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), a = E.topAttr(v.hand[i]); return v.eBacks.map(b => ({ b, withAce: E.hitFloor(d, { i, attr: a }, { a: b.a, ace: !!b.ace }, { detail: true }), noAce: E.hitFloor(d, { i, attr: a }, { a: b.a }, { detail: true }) })); }, i4 < 0 ? 0 : i4) };
      console.log(sz, 'b ace-same words', JSON.stringify(M[sz].b_aceSame));
      await snap(s2.page, `b-${sz}-ace-same-color-open`);
      await s2.ctx.close();
      // M1：封色那一手（王牌 Exodus「調暗燈光」：第 1 手發動、第 2 手封一色）。被封的那一色變淡＋斜線，底下固定寫「封住」。
      const s3 = await toDuel(browser, w, h, { seed: { aceId: EXODUS, hp: 13 } });
      await waitTip(s3.page); await inj(s3.page);
      const ap = await s3.page.evaluate(() => { const v = window.DipLabDuel.api().view(); return v.apex ? { name: v.apex.name, can: v.apex.can } : null; });
      await tapAt(s3.page, 'dt:card-ace'); await sleep(450); await tapAt(s3.page, '.dl .apx-box .go'); await sleep(500);
      await play(s3.page, 'soft'); await next(s3.page);
      let seal = await s3.page.evaluate(() => { const v = window.DipLabDuel.api().view(); return { eSeal: v.eSeal || null, next: v.eSealNext || null, eBacks: v.eBacks, n: v.n }; });
      console.log(sz, 'b seal', JSON.stringify(ap), JSON.stringify(seal));
      const fake = !seal.eSeal || !seal.eBacks.some(b => b.a === seal.eSeal);
      const so = fake ? { seal: (seal.eBacks[seal.eBacks.length - 1] || {}).a } : {};
      if (fake) console.log(sz, 'b seal：這一手沒有真的封到色背上的顏色，改用蓋的', JSON.stringify(so));
      const bs = await dress(s3.page, { backs: so });
      M[sz].b_seal = { real: !fake, seal, aria: bs.aria, m: await measure(s3.page) };
      await snap(s3.page, `b-${sz}-seal-closed`);
      const free = await s3.page.evaluate(() => { const v = window.DipLabDuel.api().view(); return v.hand.findIndex((c, i) => c && !(v.rest && v.rest[i] > 0)); });
      await tapAt(s3.page, 'dt:card-' + free); await sleep(500);
      const bs2 = await dress(s3.page, { backs: so });
      M[sz].b_seal.words = bs2.words;
      console.log(sz, 'b seal words', JSON.stringify(bs2.words.map(x => x && x.t)));
      await snap(s3.page, `b-${sz}-seal-open`);
      await s3.ctx.close();
    }
  }
  // ---------- c. 第二手起有牌在休息 ／ d. 第四手只剩兩張 ----------
  for (const rn of [3, 2]) {
    if (!(on('c') || on('d'))) continue;
    const { ctx, page } = await toDuel(browser, w, h, { restN: rn, seed: { hp: 13 } });
    await waitTip(page); await inj(page);
    const log = [];
    for (let n = 2; n <= 5; n++) {
      const a = await play(page, 'soft'); log.push(a);
      const over = await page.evaluate(() => { const a = window.DipLabDuel.api(); return !a || a.view().over; });
      if (over) { console.log(sz, 'rest', rn, 'over at hand', n - 1, JSON.stringify(log)); break; }
      await next(page);
      const b = await dress(page);
      const vv = await page.evaluate(() => { const v = window.DipLabDuel.api().view(); return { rest: v.rest, n: v.n, eBacks: v.eBacks, p: v.pHp, e: v.eHp }; });
      console.log(sz, 'rest', rn, 'hand', n, JSON.stringify(vv));
      if (n === 4) M[sz]['d_rest' + rn] = await measure(page);
      if (n === 2 && rn === 3) M[sz].c = await measure(page);
      if (on('c') && n <= 3) await snap(page, `c-${sz}-rest${rn}-hand${n}`);
      if (on('d') && n === 4) await snap(page, `d-${sz}-rest${rn}-hand4`);
      if (on('d') && n === 4 && rn === 3) {   // 對照：六張手牌才用的兩行小籤，畫在五張手牌上（看得出為什麼五張時改橫籤）
        await v7(page, 'chips', { restTag: 'two' }); await snap(page, `d-${sz}-rest3-hand4-tag-two-lines`); await v7(page, 'chips', {});
      }
      if ((on('c') && n === 3) || (on('d') && n === 4)) {
        const free = vv.rest.findIndex(x => !x);
        await tapAt(page, 'dt:card-' + free); await sleep(500);
        await dress(page);
        if (n === 4) M[sz]['d_open_rest' + rn] = await measure(page);
        await snap(page, `${n === 4 ? 'd' : 'c'}-${sz}-rest${rn}-hand${n}-open`);
        await closeSel(page);
      }
    }
    await ctx.close();
  }
  // ---------- e. 揭曉後的結果句 ----------
  if (on('e')) {
    const { ctx, page } = await toDuel(browser, w, h, { seed: { hp: 13 } });
    await waitTip(page); await inj(page);
    await play(page, 'soft'); await next(page);
    const rest0 = await page.evaluate(() => window.DipLabDuel.api().view().rest);
    await dress(page);
    const x0 = await tileXs(page);
    await v7(page, 'handSnap');                                // M7：這一手還沒打開牌時每張的位置
    await play(page, 'hit');                                   // 第 2 手：真的剋中（數字、配件小字都是真的）
    const xNow = await tileXs(page);                           // 現行（layoutHand 濾掉丟出去的那張）：四張往左靠
    const out = await v7(page, 'handHold'); await sleep(250);  // v7：丟出去的那張原地留位，其他不動
    await v7(page, 'strip'); await v7(page, 'chips', { rest: rest0 });   // 揭曉停住時手牌的休息數還是丟出去之前的（丟的那張在牌桌上）
    const x1 = await tileXs(page);
    M[sz].e_hand = { before: x0, now: xNow, held: x1, out };
    console.log(sz, 'e hand x', JSON.stringify(M[sz].e_hand));
    const real = await page.evaluate(() => { const c = document.querySelector('.dl-t .callout'); return { l1: [...c.querySelectorAll('.l1 .sg')].map(x => x.textContent), l3: c.querySelector('.l3').textContent, nt: [...c.querySelectorAll('.l2 .nt .ns')].map(x => x.textContent) }; });
    console.log(sz, 'e real', JSON.stringify(real));
    const rule = real.l1.filter(x => x !== '讀對了。');
    const box = { box: '.dl-t .callout', l1: '.dl-t .callout .l1', l2: '.dl-t .callout .l2', nt: '.dl-t .callout .l2 .nt', l3: '.dl-t .callout .l3', l4: '.dl-t .callout .l4', enc: '.dl-t .callout .enc' };
    // e1 有線索（提示指了顏色、他照實出）才說「讀對了。」
    M[sz].e1_place = await v7(page, 'callout', { l1: ['讀對了。'].concat(rule), l3: '他照實出。' });
    M[sz].e1 = await rects(page, box);
    await snap(page, `e-${sz}-result-read-right`);
    // e2 沒線索（提示沒指顏色）剋中：不說「讀對了。」
    M[sz].e2_place = await v7(page, 'callout', { l1: rule, l3: '' });
    await snap(page, `e-${sz}-result-no-clue`);
    // e3 他想抓你上一手（why read）而你剋中、提示看不出來他在唬（半指／不露）：第一行是相剋那句，第三行新句；同一手翻面發動（via read）
    M[sz].e3_place = await v7(page, 'callout', { l1: rule, l3: '他想抓你上一手，被你看穿了。', enc: '翻面！再發動一次' });
    await page.evaluate(() => { const t = document.querySelector('.dl-p .tile.ace .enctag'); if (t) t.classList.add('lit'); });
    M[sz].e3 = await rects(page, box);
    console.log(sz, 'e3 place', JSON.stringify(M[sz].e3_place));
    await snap(page, `e-${sz}-result-caught-flip`);
    // 同一手、補充句整行收掉的樣子（N10 的對照：先試壓成一行，量不過才用這個）
    M[sz].e3x_place = await v7(page, 'callout', { l1: rule, l3: '他想抓你上一手，被你看穿了。', forceCut: true });
    await snap(page, `e-${sz}-result-caught-flip-notes-cut`);
    // e4 同一種手、提示是明指（八成是這種）：第一行已經是現成的「你看穿了！他出的是○○。」，第三行只補原因；大場面的章「看穿」
    const eZH = await page.evaluate(() => ({ c: '經典', o: '冷門', h: '硬蕊' })[window.DipLabDuel.api().view().last.eAttr]);
    M[sz].e4_place = await v7(page, 'callout', { l1: ['你看穿了！', `他出的是${eZH}。`], l3: '他想抓你上一手。' });
    await snap(page, `e-${sz}-result-caught-flip-saw`);
    const p4 = await v7(page, 'bigTag', '看穿');
    M[sz].e4 = Object.assign({ put: p4 }, await rects(page, { tag: '.dl-t .v7big', l4: '.dl-t .callout .l4', l3: '.dl-t .callout .l3', who: '.dl-t .slot.p .who', box: '.dl-t .callout' }), { check: await v7(page, 'tagCheck') });
    console.log(sz, 'e4 tag', JSON.stringify(M[sz].e4.put), JSON.stringify(M[sz].e4.check));
    await snap(page, `e-${sz}-result-big-moment`);
    // e5 最長的章「打穿王牌」（四個字）＋第三行最長的那句：量章會不會碰到字
    await v7(page, 'callout', { l1: rule, l3: '他想抓你上一手，被你看穿了。' });
    const p5 = await v7(page, 'bigTag', '打穿王牌');
    M[sz].e5 = { put: p5, check: await v7(page, 'tagCheck') };
    console.log(sz, 'e5 tag', JSON.stringify(M[sz].e5));
    await snap(page, `e-${sz}-result-big-moment-longest`);
    // e6 兩個字的章「翻盤」＋第三行最長的那句
    const p6 = await v7(page, 'bigTag', '翻盤');
    M[sz].e6 = { put: p6, check: await v7(page, 'tagCheck') };
    console.log(sz, 'e6 tag', JSON.stringify(M[sz].e6));
    await snap(page, `e-${sz}-result-big-moment-2char-long-l3`);
    await ctx.close();
  }
  // ---------- f. 他只剩兩張、一張色背 ----------
  if (on('f')) {
    const { ctx, page } = await toDuel(browser, w, h, { seed: { hp: 13 } });
    await waitTip(page); await inj(page);
    for (let n = 0; n < 3; n++) { await play(page, 'soft'); await next(page); }
    const free = await page.evaluate(() => window.DipLabDuel.api().view().rest.findIndex(x => !x));
    await v7(page, 'strip'); await v7(page, 'pile', [2, 8]);
    await v7(page, 'backs', { list: [{ a: 'c' }, { a: 'o', ace: true }] }); await v7(page, 'chips', {});
    M[sz].f2 = await measure(page); M[sz].f2_area = await v7(page, 'backArea');
    await snap(page, `f-${sz}-two-backs`);
    await tapAt(page, 'dt:card-' + free); await sleep(500);
    await v7(page, 'backs', { list: [{ a: 'c' }, { a: 'o', ace: true }], words: [['同色輸', 'r'], ['被剋', 'r']] }); await v7(page, 'chips', {});
    await snap(page, `f-${sz}-two-backs-open`);
    await closeSel(page);
    await v7(page, 'pile', [1, 8]);
    await v7(page, 'backs', { list: [{ a: 'h' }] }); await v7(page, 'chips', {});
    M[sz].f1 = await measure(page); M[sz].f1_area = await v7(page, 'backArea');
    await snap(page, `f-${sz}-one-back`);
    await tapAt(page, 'dt:card-' + free); await sleep(500);
    await v7(page, 'backs', { list: [{ a: 'h' }], words: [['剋 −7', 'g']] }); await v7(page, 'chips', {});
    await snap(page, `f-${sz}-one-back-open`);
    await ctx.close();
  }
  // ---------- g. 手牌 6 張（多拿牌配件）與他開場少一張 ----------
  //   全用真的引擎（E2 的 C4 接上之後）：身上帶唱片袋側袋（手牌多一張）＋碳纖維刷（每位客人開場少一張）。
  //   第 4 位＝還沒到上場五張，6 張都是真的；被刷掉的那張的色背＝view().g2Start 那筆的 backs。
  //   上場五張的場（第 6 位起）現在第 6 格是空的（view.hand[5] null、pCards 5）：見 PLAN「裁定」；第 2 手那張用 chips({rest}) 蓋休息手數，先看 6 張＋休息籤擠不擠。
  if (on('g')) {
    const { ctx, page } = await toDuel(browser, w, h, { seed: { pos: 4, forceRelics: ['sleeve', 'brush', 'monitor'], hp: 13, mixBag: true } });
    await waitTip(page); await inj(page);
    const g2 = await page.evaluate(() => { const v = window.DipLabDuel.api().view(); return { g2: v.g2Start, n: v.hand.filter(Boolean).length, pile: [v.pile, v.eHandN, v.pileMax], eBacks: v.eBacks }; });
    console.log(sz, 'g', JSON.stringify(g2));
    const cut = (((g2.g2 || []).find(x => x.relic === 'brush') || {}).backs || [])[0];
    const B = cut ? { cut: { a: cut } } : {};
    await page.evaluate(() => document.querySelectorAll('.dl .cutfx').forEach(e => e.remove()));   // 現成的「被拿掉」演出（封面＋章飛出來）是過場，演完就收；這裡拍演完以後停住的樣子
    await v7(page, 'strip'); await v7(page, 'backs', B); await v7(page, 'chips', {});
    M[sz].g = await measure(page);
    await snap(page, `g-${sz}-hand6-cut1`);
    await tapAt(page, 'dt:card-2'); await sleep(500);
    const gb = await v7(page, 'backs', B); await v7(page, 'chips', {});
    console.log(sz, 'g words', JSON.stringify(gb.words.map(x => x && x.t)));
    M[sz].g_open = await measure(page);
    await snap(page, `g-${sz}-hand6-cut1-open`);
    // 最擠的情形：三張底下都是最寬的詞（兩位數的「剋 −10」與三個字的詞；這張把詞蓋成最長的，量相鄰的間距）
    await v7(page, 'backs', Object.assign({ words: [['剋 −10', 'g'], ['擋得住', 'g'], ['同色輸', 'r']] }, B));
    M[sz].g_longest = await measure(page);
    await snap(page, `g-${sz}-hand6-cut1-open-longest-words`);
    await v7(page, 'backs', B);
    await closeSel(page);
    await play(page, 'soft'); await next(page);
    await v7(page, 'strip'); await v7(page, 'backs', {}); await v7(page, 'chips', { rest: [0, 3, 0, 0, 0, 0] });
    M[sz].g2 = await measure(page);
    await snap(page, `g-${sz}-hand6-hand2-rest`);
    await tapAt(page, 'dt:card-0'); await sleep(500);
    await v7(page, 'backs', {}); await v7(page, 'chips', { rest: [0, 3, 0, 0, 0, 0] });
    M[sz].g2_open = await measure(page);
    await snap(page, `g-${sz}-hand6-hand2-rest-open`);
    await ctx.close();
  }
  // ---------- h. 6 星的牌：手牌、包包、戰利品 ----------
  if (on('h')) {
    const keep6 = page => page.evaluate(() => { const r = window.__lab.run; r.plus = r.plus || {}; r.plus['david bowie|low'] = { c: 1, o: 0, h: 0, keep: 1 }; r.plus['can|ege bamyasi'] = { c: 0, o: 0, h: 0, keep: 1, press: 'c' }; });
    const a = await toNight(browser, w, h, { seed: { hp: 13 } });
    await keep6(a.page); await luGo(a.page);
    await jsClick(a.page, '[data-a=bag]'); await sleep(800); await inj(a.page);
    console.log(sz, 'h bag 6', JSON.stringify(await v7(a.page, 'starsFix', '.lb-sheet.bag')));
    M[sz].h_bag = await rects(a.page, { s6: '.lb-sheet.bag .stars b.s6', stars: '.lb-sheet.bag .lb-ct:nth-child(2) .stars' });
    await snap(a.page, `h-${sz}-bag-6star`);
    await jsClick(a.page, '.lb-sheet.bag [data-a=close]'); await sleep(400);
    await jsClick(a.page, '[data-a=go]'); await duelReady(a.page, 30000); await sleep(700); await waitTip(a.page);
    await v7(a.page, 'strip'); await v7(a.page, 'backs', {}); await v7(a.page, 'chips', {});
    const i6 = await a.page.evaluate(() => window.DipLabDuel.api().view().hand.findIndex(c => c.id === 'david bowie|low'));
    console.log(sz, 'h hand idx', i6, await a.page.evaluate(() => window.DipLabDuel.api().view().hand.map(c => c.c + '/' + c.o + '/' + c.h).join(' ')));
    await snap(a.page, `h-${sz}-hand-6star`);
    if (i6 >= 0) { await tapAt(a.page, 'dt:card-' + i6); await sleep(500); await v7(a.page, 'backs', {}); await v7(a.page, 'chips', {}); M[sz].h_hand = await measure(a.page); await snap(a.page, `h-${sz}-hand-6star-open`); await closeSel(a.page); }
    // 打贏 → 戰利品畫面（獎勵候選的星數＝他打出來那個版本：run.pending.kept）
    await resolveHands(a.page, 1, 'thoughtful'); await sleep(300);
    await a.page.evaluate(() => window.__lab.forceWin());
    await advanceUntil(a.page, () => document.querySelectorAll('#panel .lb-sheet.reward .lt-c.up').length >= 3, null, 25000);
    await sleep(1800);
    console.log(sz, 'h loot', await screen(a.page), JSON.stringify(await a.page.evaluate(() => ({ n: document.querySelectorAll('.lt-c').length, kept: (window.__lab.run.pending || {}).kept || null, cards: (window.__lab.run.pending || {}).cards }))));
    await inj(a.page);
    await a.page.evaluate(() => document.querySelectorAll('.lt-c').forEach(t => { if (!t.dataset.cid) { const el = t.querySelector('[data-cid]'); if (el) t.dataset.cid = el.dataset.cid; } }));
    console.log(sz, 'h loot 6', JSON.stringify(await v7(a.page, 'starsFix', '.lb-panel')));
    M[sz].h_loot = await rects(a.page, { s6: '.lt-c .stars b.s6', card: '.lt-c' });
    await snap(a.page, `h-${sz}-loot-6star`);
    await a.ctx.close();
  }
  // ---------- i. 來客畫面 ----------
  if (on('i')) {
    const NIGHT = { nc: '.lb-night .nc', main: '.lb-night .nc .v7m', tl: '.lb-night .nc .tl', nm: '.lb-night .nc .nm', lurow: '.lb-lurow', lk: '.lb-lurow .lk', mini: '.lb-lurow .lu-mini', sw: '.lb-lurow .v7sw', go: '[data-a=go]', bagline: '.lb-bagline', ct: '.lb-bagline .v7ct', ctTag: '.lb-bagline .v7ct span', night: '.lb-night' };
    // 三個時刻：第 6 位＝第 2 輪剛開始（「換」；櫃檯小籤一趟裡第一次亮延到第 7 位，N9）；第 7 位＝一輪中途（「已定」＋櫃檯到貨）；第 11 位＝第 3 輪剛開始（「換」＋櫃檯到貨）
    for (const [pos, name, o] of [[6, 'night-round-start', { counter: false }], [7, 'night-mid-round', { swap: 'locked' }], [11, 'night-round3-start', {}]]) {
      const { ctx, page } = await toNight(browser, w, h, { seed: { pos, hp: 13, money: 4000 } });
      await luGo(page); await sleep(500); await inj(page);
      console.log(sz, 'i', pos, JSON.stringify(await v7(page, 'night', o)));
      console.log(sz, 'i refit', await v7(page, 'refit')); await sleep(700);
      M[sz]['i_stage' + pos] = await rects(page, { stage: '#stage', panel: '.lb-panel.night' });
      M[sz]['i' + pos] = await rects(page, NIGHT);
      await snap(page, `i-${sz}-${name}`);
      if (pos === 7) {   // 來客資料卡（N3）：「常出：○○」那一行在 a3 的一趟改讀 v7 的字「主打：○○」
        await page.evaluate(() => { const nc = [...document.querySelectorAll('.lb-night .nc')].find(x => !x.classList.contains('done')); if (nc) nc.click(); }); await sleep(700);
        const n = await v7(page, 'guestCard');
        console.log(sz, 'i guest card', n, JSON.stringify(await page.evaluate(() => { const e = document.querySelector('.bl.ma'); return e ? e.textContent : null; })));
        M[sz].i_card = await rects(page, { ma: '.bl.ma' });
        await snap(page, `i-${sz}-guest-card`);
      }
      await ctx.close();
    }
    // 上場面板（現行是換輪自己跳出來的那一張；v7 改成按「換」才開）
    const b = await toNight(browser, w, h, { seed: { pos: 6, hp: 13, money: 4000 } });
    await sleep(500); await inj(b.page);
    await b.page.evaluate(() => { const r = window.__lab.run; r.plus = r.plus || {}; r.plus['david bowie|low'] = { c: 1, o: 0, h: 0, keep: 1 }; });   // 面板上那張 6 星也照這一趟手上的版本寫
    console.log(sz, 'i lu heads', await v7(b.page, 'luHeads'), JSON.stringify(await v7(b.page, 'starsFix', '.lb-sheet.lineup')));
    M[sz].i_panel = await rects(b.page, { heads: '.lb-sheet.lineup .v7m', sheet: '.lb-sheet.lineup' });
    await snap(b.page, `i-${sz}-lineup-panel-after-swap`);
    await b.ctx.close();
  }
  // ---------- j. 開局帶一件配件 ----------
  if (on('j')) {
    const CARRY = ['monitor', 'dustcover', 'preamp'];
    // 配件圖示：另開一頁（舊規則的一趟帶得了三件）從現成的配件面板抄
    const ic = await toNight(browser, w, h, { v7: '0', seed: { relics: CARRY } });
    await jsClick(ic.page, '[data-a=relics]'); await sleep(600);
    const icons = await ic.page.evaluate(() => [...document.querySelectorAll('.lb-sheet.relics .lb-relic .pix')].map(e => e.innerHTML));
    await ic.ctx.close();
    const { ctx, page } = await toNight(browser, w, h, { seed: { pos: 1, relics: [], hp: 14, maxHp: 14, atk: 0, def: 0, level: 1 }, seen: { apexPick: false } });
    await page.waitForSelector('#panel > .lb-sheet.apxpick', { timeout: 12000 }).catch(() => {}); await sleep(900);
    await inj(page);
    await snap(page, `j-${sz}-1-ace-pick-now`);              // 現成的畫面（叫的是不帶 run.v7 的查法）：寫「下一級：學會翻面」，跟對決裡 Lv1 就會翻面打架（M5）
    M[sz].j_ace = await v7(page, 'acePick');
    console.log(sz, 'j ace pick', JSON.stringify(M[sz].j_ace));
    M[sz].j_ace_r = await rects(page, { lv: '#panel > .lb-sheet .apx-lv', enc: '#panel > .lb-sheet .apx-enc', sheet: '#panel > .lb-sheet' });
    await snap(page, `j-${sz}-1-ace-pick`);                  // 改成帶 run.v7 的查法之後（按「就帶這張」之後接下一張）
    await v7(page, 'carry', { ids: CARRY, icons });
    M[sz].j = await rects(page, { sheet: '#panel > .lb-sheet', h3: '#panel > .lb-sheet h3', row: '#panel > .lb-sheet .lb-relic', nm: '#panel > .lb-sheet .lb-relic .nm', ds: '#panel > .lb-sheet .lb-relic .ds', note: '#panel > .lb-sheet .note', go: '#panel > .lb-sheet .foot .lb-btn' });
    console.log(sz, 'j icons', icons.length);
    await snap(page, `j-${sz}-2-carry-pick`);
    await ctx.close();
  }
  // ---------- k. 規則卡補充 ／ 老闆那句 ----------
  if (on('k')) {
    for (const [rn, name, o] of [[3, 'rules-v7-rest3', {}], [2, 'rules-v7-rest2', {}], [3, 'rules-v7-alt-wording', { back: 'alt', rest: '放過' }]]) {
      const { ctx, page } = await toNight(browser, w, h, { seed: { pos: 7, hp: 13 } });
      await luGo(page); await sleep(300); await inj(page);
      await jsClick(page, '[data-a=help]'); await sleep(700);
      if (name === 'rules-v7-rest3') await snap(page, `k-${sz}-rules-now`);
      const rr = await v7(page, 'rules', Object.assign({ n: rn }, o));
      if (name === 'rules-v7-rest3') console.log(sz, 'k rules', JSON.stringify(rr));
      const m = await page.evaluate(() => { const b = document.querySelector('.lb-help'), r = b.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight, scroll: [...document.querySelectorAll('.lb-help, .lb-help *')].filter(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)).length }; });
      M[sz]['k_' + name] = Object.assign(m, await rects(page, { rv7: '.lb-rules .rv7', rlu: '.lb-rules .rlu', renc: '.lb-rules .renc', wenc: '.lb-rules .wenc' }));
      await snap(page, `k-${sz}-${name}`);
      await ctx.close();
    }
    const d = await toDuel(browser, w, h, { seed: { hp: 13 } });
    await waitTip(d.page); await inj(d.page);
    await dress(d.page, { backs: { point: true } });
    await v7(d.page, 'say', '封套寫什麼，他才出得了什麼。'); await sleep(700);
    M[sz].k_say = await rects(d.page, { say: '.ds-say.owner', slotE: '.dl-t .slot.e', nm: '.dl-e .nmrow', bk: '.v7bk' });
    await snap(d.page, `k-${sz}-owner-line-first-backs`);
    await tapAt(d.page, 'dt:card-1'); await sleep(500);
    await dress(d.page, { backs: { point: true } });
    await snap(d.page, `k-${sz}-owner-line-card-open`);       // 打開牌、還沒丟：那句還在
    await d.ctx.close();
  }
  // ---------- l. 試玩面板「v7」一段 ----------
  if (on('l')) {
    const { ctx, page } = await toNight(browser, w, h, { seed: { pos: 7, hp: 13 }, q: '&try=1' });
    await luGo(page); await sleep(300); await inj(page);
    await jsClick(page, '.lb-try-chip'); await sleep(600);
    await v7(page, 'tryV7', 3);
    M[sz].l = await rects(page, { panel: '.lb-try', sec: '.lb-try .v7s', btn: '.lb-try [data-t^=v7_]', sub: '.lb-try [data-t^=v7_] .sub' });
    await snap(page, `l-${sz}-try-panel-v7`);
    await ctx.close();
  }
  // ---------- m. 聽膩、快膩、壓過併進小標（M9） ----------
  //   真的資料：開打前把這一趟的耐聽寫成「第 1 張聽膩一層、第 2 張只剩一格（再一次就膩）、第 3 張壓過＋聽膩一層」，view().hand 就會帶 worn／ear／pressed。
  if (on('m')) {
    const { ctx, page } = await toNight(browser, w, h, { seed: { hp: 13 } });
    await luGo(page);
    const set = await page.evaluate(() => {
      const r = window.__lab.run, L = (r.lineup || r.bag).slice(0, 5); r.wear = r.wear || {}; r.plus = r.plus || {};
      r.wear[L[0]] = { n: 1, g: 0 }; r.wear[L[1]] = { n: 0, g: 4 }; r.wear[L[2]] = { n: 1, g: 0 };
      r.plus[L[2]] = { c: 1, o: 0, h: 0 };   // 重壓過經典一次（pressCopy：pressed＝'c'）
      return L;
    });
    await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(700); await waitTip(page);
    const hv = await page.evaluate(() => window.DipLabDuel.api().view().hand.map(c => c && ({ id: c.id, c: c.c, o: c.o, h: c.h, worn: c.worn, ear: c.ear, pressed: c.pressed || null })));
    console.log(sz, 'm hand', JSON.stringify(set), JSON.stringify(hv));
    M[sz].m_view = hv;
    await page.screenshot({ path: `${SHOTS}/m-${sz}-wear-base.png` });   // 現成的記號（斜紋、左上「−1」、黃點、右上「壓」），沒有注入：店主看過的樣子
    await inj(page);
    await dress(page);
    M[sz].m = await rects(page, { chip: '.dl-p .tile .v7c', n: '.dl-p .tile .v7c .n', w: '.dl-p .tile .v7c .n .w', al: '.dl-p .tile .v7c .n .al', pz: '.dl-p .tile .v7c .pz', sk: '.dl-p .tile .sk' });
    await snap(page, `m-${sz}-wear-hand1`);
    const iP = hv.findIndex(c => c && c.pressed);
    await tapAt(page, 'dt:card-' + (iP < 0 ? 2 : iP)); await sleep(500);
    await dress(page);
    await snap(page, `m-${sz}-wear-hand1-open`);
    // 把壓過＋聽膩的那張丟出去 → 第 2 手它在休息：同一張牌上有小標（星數、−1、壓）＋休息籤
    const top = await page.evaluate(() => document.querySelector('.dl-p .pop .ab.top').dataset.a);
    await closeSel(page);
    await throwTop(page, iP < 0 ? 2 : iP, top); await next(page);
    await dress(page);
    M[sz].m2 = await rects(page, { chip: '.dl-p .tile .v7c', pz: '.dl-p .tile .v7c .pz', restTag: '.dl-p .tile .v7r', tiles: '.dl-p .tiles .tile', sk: '.dl-p .tile .sk' });
    M[sz].m2_view = await page.evaluate(() => { const v = window.DipLabDuel.api().view(); return { rest: v.rest, hand: v.hand.map(c => c && ({ worn: c.worn, ear: c.ear, pressed: c.pressed || null })) }; });
    console.log(sz, 'm hand2', JSON.stringify(M[sz].m2_view));
    await snap(page, `m-${sz}-wear-hand2-rest`);
    const free = M[sz].m2_view.rest.findIndex(x => !x);
    await tapAt(page, 'dt:card-' + free); await sleep(500);
    await dress(page);
    await snap(page, `m-${sz}-wear-hand2-rest-open`);
    await ctx.close();
  }
}
await browser.close();
// 量到的數字併進舊的（只跑幾個狀態／一個寬時不蓋掉其他的）
let old = {}; try { old = JSON.parse(fs.readFileSync(`${SHOTS}/measure.json`, 'utf8')); } catch (_) {}
for (const sz in M) old[sz] = Object.assign(old[sz] || {}, M[sz]);
old.audit = Object.assign(old.audit || {}, AUD);
fs.writeFileSync(`${SHOTS}/measure.json`, JSON.stringify(old, null, 1));
// r1 的圖裡 r2 不再有的（改名或拿掉的對照）：刪掉，免得清單對不上
for (const f of fs.readdirSync(SHOTS)) if (/-alt-rows(-open)?\.png$|-result-dodge-flip\.png$/.test(f)) fs.unlinkSync(`${SHOTS}/${f}`);
console.log('done');
