// v7 畫面設計稿：十二個狀態的假畫面（375×548、390×664 各一張）。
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
  v.hand.forEach((c, i) => { if (v.rest && v.rest[i] > 0) return; ['c', 'o', 'h'].forEach(a => { const act = { i, attr: a }; if (!E.isLegal || E.isLegal(st, act)) { const r = E.preview(st, act, { i: st.plan.idx, attr: st.plan.attr }); if (r) out.push({ i, a, toE: r.toE | 0, toP: r.toP | 0, kind: r.kind }); } }); });
  // soft＝兩邊都活最久（打完誰剩最少的那個數越大越好）；hit＝扣他最多；lose＝你被扣最多
  const sc = x => mode === 'hit' ? -x.toE * 10 + x.toP : mode === 'lose' ? -x.toP * 10 + x.toE : -Math.min(v.pHp - x.toP, v.eHp - x.toE) * 10 + x.toE + x.toP;
  out.sort((x, y) => sc(x) - sc(y));
  return out[0] || null;
}, mode);
const play = async (page, mode) => { const a = await pickAct(page, mode || 'soft'); if (!a) return null; await throwTop(page, a.i, a.a); return a; };
const next = async page => { await tapGo(page); await waitTip(page); await page.waitForFunction(() => { const t = document.querySelector('.dl-t .hint .tx'); return !t || (t.textContent || '').trim().length > 0; }, null, { timeout: 2500 }).catch(() => {}); };   // 提示句是換手之後才補上的：等它有字再拍（390×664 拍過一張空的）
const dress = async (page, o) => { await v7(page, 'strip'); const b = await v7(page, 'backs', (o && o.backs) || {}); await v7(page, 'chips', (o && o.chips) || {}); return b; };
const measure = (page) => rects(page, { backs: '.v7bk .bk .sq', backName: '.v7bk .bk .nm', backWord: '.v7bk .bk .wd', aceTag: '.v7bk .bk .at', who: '.dl-t .slot.e .who', chip: '.dl-p .tile .v7c', chipA: '.dl-p .tile .v7c .a', chipN: '.dl-p .tile .v7c .n', restTag: '.dl-p .tile .v7r', tiles: '.dl-p .tiles .tile', slotE: '.dl-t .slot.e', pile: '.dl-e .pile small' });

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
    if (on('a')) await snap(page, `a-${sz}-open-hand1`);
    if (on('a')) {
      await v7(page, 'namePop', ['<b>資深樂評級</b>', '品味 2：他扣到你就多扣 2・底氣 1：他被扣時少扣 1']);   // 兩行（375×548 第 1 手：小框下緣 190，色背上緣 192，不蓋色背）
      M[sz].a_pop = await rects(page, { pop: '.dl .v7np', nm: '.dl-e .nm', backs: '.v7bk .bk' });
      await snap(page, `a-${sz}-name-pop`);
      await page.evaluate(() => document.querySelector('.v7np').remove());
    }
    if (on('b')) {
      for (const i of [1, 3]) {
        await tapAt(page, 'dt:card-' + i); await sleep(500);
        await dress(page);
        if (i === 1) M[sz].b = await measure(page);
        await snap(page, `b-${sz}-card${i}-open`);
        await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
      }
      await tapAt(page, 'dt:card-ace'); await sleep(600);
      await dress(page);
      await snap(page, `b-${sz}-ace-open-now`);            // 現行的框（230 寬）：蓋掉右邊兩張色背
      M[sz].aceBox = await v7(page, 'aceBox');
      await snap(page, `b-${sz}-ace-open`);
      await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
      await tapAt(page, 'dt:card-1'); await sleep(500);
      // 對照：色背排成三條橫的（字在右邊）
      await dress(page, { backs: { layout: 'rows' } });
      await snap(page, `b-${sz}-alt-rows-open`);
      await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
      await dress(page, { backs: { layout: 'rows' } });
      await snap(page, `a-${sz}-alt-rows`);
      // 對照：小標寫成單行「經 5」（規格字面「寫法跟屬性鈕一致」）
      await tapAt(page, 'dt:card-1'); await sleep(500);
      await dress(page, { chips: { style: 'one' } });
      await snap(page, `b-${sz}-card1-open-chip-oneline`);
    }
    console.log(sz, 'a/b', page._errors.slice(0, 2));
    await ctx.close();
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
      if ((on('c') && n === 3) || (on('d') && n === 4)) {
        const free = vv.rest.findIndex(x => !x);
        await tapAt(page, 'dt:card-' + free); await sleep(500);
        await dress(page);
        if (n === 4) M[sz]['d_open_rest' + rn] = await measure(page);
        await snap(page, `${n === 4 ? 'd' : 'c'}-${sz}-rest${rn}-hand${n}-open`);
        await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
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
    await play(page, 'hit');                                   // 第 2 手：真的剋中（數字、配件小字都是真的）
    await v7(page, 'strip'); await v7(page, 'chips', { rest: rest0 });   // 揭曉停住時手牌還是丟出去之前的樣子（丟的那張在牌桌上）
    const real = await page.evaluate(() => { const c = document.querySelector('.dl-t .callout'); return { l1: [...c.querySelectorAll('.l1 .sg')].map(x => x.textContent), l3: c.querySelector('.l3').textContent }; });
    console.log(sz, 'e real', JSON.stringify(real));
    const rule = real.l1.filter(x => x !== '讀對了。');
    // e1 有線索（提示指了顏色、他照實出）才說「讀對了。」
    console.log(sz, 'e place', JSON.stringify(await v7(page, 'callout', { l1: ['讀對了。'].concat(rule), l3: '他照實出。' })));
    M[sz].e1 = await rects(page, { box: '.dl-t .callout', l1: '.dl-t .callout .l1', l2: '.dl-t .callout .l2', l3: '.dl-t .callout .l3', l4: '.dl-t .callout .l4' });
    await snap(page, `e-${sz}-result-read-right`);
    // e2 沒線索（提示沒指顏色）剋中：不說「讀對了。」
    console.log(sz, 'e place', JSON.stringify(await v7(page, 'callout', { l1: rule, l3: '' })));
    await snap(page, `e-${sz}-result-no-clue`);
    // e3 新句＋翻面發動（他想抓你上一手而你剋中＝算看穿一次；翻面的金字、王牌格的籤都是現成的）
    console.log(sz, 'e place', JSON.stringify(await v7(page, 'callout', { l1: rule, l3: '他想抓你上一手，被你閃掉了。', enc: '翻面！再發動一次' })));
    await page.evaluate(() => { const t = document.querySelector('.dl-p .tile.ace .enctag'); if (t) t.classList.add('lit'); });
    M[sz].e3 = await rects(page, { box: '.dl-t .callout', l1: '.dl-t .callout .l1', l2: '.dl-t .callout .l2', l3: '.dl-t .callout .l3', l4: '.dl-t .callout .l4', enc: '.dl-t .callout .enc' });
    await snap(page, `e-${sz}-result-dodge-flip`);
    // e4 大場面（一手最多一個）：章收在停住的結果框左下角（「點一下繼續」那一行的左半），「點一下繼續」照樣在
    await v7(page, 'bigTag', '看穿');
    M[sz].e4 = await rects(page, { tag: '.dl-t .v7big', l4: '.dl-t .callout .l4', who: '.dl-t .slot.p .who' });
    await snap(page, `e-${sz}-result-big-moment`);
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
    M[sz].f2 = await measure(page);
    await snap(page, `f-${sz}-two-backs`);
    await tapAt(page, 'dt:card-' + free); await sleep(500);
    await v7(page, 'backs', { list: [{ a: 'c' }, { a: 'o', ace: true }], words: [['同色'], ['被剋', 'r']] }); await v7(page, 'chips', {});
    await snap(page, `f-${sz}-two-backs-open`);
    await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
    await v7(page, 'pile', [1, 8]);
    await v7(page, 'backs', { list: [{ a: 'h' }] }); await v7(page, 'chips', {});
    M[sz].f1 = await measure(page);
    await snap(page, `f-${sz}-one-back`);
    await tapAt(page, 'dt:card-' + free); await sleep(500);
    await v7(page, 'backs', { list: [{ a: 'h' }], words: [['剋 7', 'g']] }); await v7(page, 'chips', {});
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
    await v7(page, 'backs', B); await v7(page, 'chips', {});
    M[sz].g_open = await measure(page);
    await snap(page, `g-${sz}-hand6-cut1-open`);
    // 最擠的情形：三張底下都是三個字的詞（真的這一手是「剋 N／被剋／被剋」；這張把詞蓋成最長的，量相鄰的間距）
    await v7(page, 'backs', Object.assign({ words: [['剋不動', 'z'], ['剋不動', 'z'], ['不一定', 'z']] }, B));
    M[sz].g_longest = await measure(page);
    await snap(page, `g-${sz}-hand6-cut1-open-longest-words`);
    await v7(page, 'backs', B);
    await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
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
    if (i6 >= 0) { await tapAt(a.page, 'dt:card-' + i6); await sleep(500); await v7(a.page, 'backs', {}); await v7(a.page, 'chips', {}); M[sz].h_hand = await measure(a.page); await snap(a.page, `h-${sz}-hand-6star-open`); await a.page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350); }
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
    const { ctx, page } = await toNight(browser, w, h, { seed: { pos: 6, hp: 13, money: 4000 } });
    await luGo(page); await sleep(500); await inj(page);
    console.log(sz, 'i', JSON.stringify(await v7(page, 'night', {})));
    console.log(sz, 'i refit', await v7(page, 'refit')); await sleep(700);
    M[sz].i_stage = await rects(page, { stage: '#stage', panel: '.lb-panel.night' });
    M[sz].i = await rects(page, { nc: '.lb-night .nc', main: '.lb-night .nc .v7m', tl: '.lb-night .nc .tl', nm: '.lb-night .nc .nm', lurow: '.lb-lurow', lk: '.lb-lurow .lk', mini: '.lb-lurow .lu-mini', sw: '.lb-lurow .v7sw', go: '[data-a=go]', bagline: '.lb-bagline', ct: '.lb-bagline .v7ct', ctTag: '.lb-bagline .v7ct span', night: '.lb-night' });
    await snap(page, `i-${sz}-night-round-start`);
    // 「換」點了開的面板（現成的上場面板）：頂排色點換成主打色全名、星數照這一趟手上的版本
    await page.evaluate(() => { const r = window.__lab.run; r.plus = r.plus || {}; r.plus['david bowie|low'] = { c: 1, o: 0, h: 0, keep: 1 }; });
    const hasLu = await page.$('[data-a=lineup]');
    if (hasLu) {
      const opened = await page.evaluate(() => { try { const b = document.querySelector('.lb-lurow'); b.click(); return true; } catch (e) { return String(e); } });
      await sleep(800);
      const cls = await page.evaluate(() => [...document.querySelectorAll('.lb-sheet')].map(e => e.className).join(' | '));
      console.log(sz, 'i panel', opened, cls);
    }
    await ctx.close();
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
    await snap(page, `j-${sz}-1-ace-pick`);                  // 現成：挑王牌（按「就帶這張」之後接下一張）
    await v7(page, 'carry', { ids: CARRY, icons });
    M[sz].j = await rects(page, { sheet: '#panel > .lb-sheet', h3: '#panel > .lb-sheet h3', row: '#panel > .lb-sheet .lb-relic', nm: '#panel > .lb-sheet .lb-relic .nm', ds: '#panel > .lb-sheet .lb-relic .ds', note: '#panel > .lb-sheet .note', go: '#panel > .lb-sheet .foot .lb-btn' });
    console.log(sz, 'j icons', icons.length);
    await snap(page, `j-${sz}-2-carry-pick`);
    await ctx.close();
  }
  // ---------- k. 規則卡補充兩句 ／ 老闆那句 ----------
  if (on('k')) {
    for (const rn of [3, 2]) {
      const { ctx, page } = await toNight(browser, w, h, { seed: { pos: 7, hp: 13 } });
      await luGo(page); await sleep(300); await inj(page);
      await jsClick(page, '[data-a=help]'); await sleep(700);
      if (rn === 3) await snap(page, `k-${sz}-rules-now`);
      await v7(page, 'rules', rn);
      const m = await page.evaluate(() => { const b = document.querySelector('.lb-help'), r = b.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight, scroll: [...document.querySelectorAll('.lb-help, .lb-help *')].filter(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)).length }; });
      M[sz]['k_rules' + rn] = Object.assign(m, await rects(page, { rv7: '.lb-rules .rv7', rlu: '.lb-rules .rlu' }));
      await snap(page, `k-${sz}-rules-v7-rest${rn}`);
      await ctx.close();
    }
    const d = await toDuel(browser, w, h, { seed: { hp: 13 } });
    await waitTip(d.page); await inj(d.page);
    await dress(d.page);
    await v7(d.page, 'say', '封套寫什麼，他才出得了什麼。'); await sleep(700);
    M[sz].k_say = await rects(d.page, { say: '.ds-say.owner', slotE: '.dl-t .slot.e', nm: '.dl-e .nmrow' });
    await snap(d.page, `k-${sz}-owner-line-first-backs`);
    await tapAt(d.page, 'dt:card-1'); await sleep(500);
    await dress(d.page);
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
}
await browser.close();
// 量到的數字併進舊的（只跑幾個狀態／一個寬時不蓋掉其他的）
let old = {}; try { old = JSON.parse(fs.readFileSync(`${SHOTS}/measure.json`, 'utf8')); } catch (_) {}
for (const sz in M) old[sz] = Object.assign(old[sz] || {}, M[sz]);
old.audit = Object.assign(old.audit || {}, AUD);
fs.writeFileSync(`${SHOTS}/measure.json`, JSON.stringify(old, null, 1));
console.log('done');
