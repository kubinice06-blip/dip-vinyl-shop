// v7 畫面設計稿：十二個狀態的假畫面（375×548、390×664 各一張）。
//   node game-lab/dev/v7/ui/mock/shots.mjs            全部
//   node game-lab/dev/v7/ui/mock/shots.mjs a,b 375     只跑幾個狀態／只跑一個寬
import { launch, toNight, toDuel, luGo, shot, sleep, jsClick, tapAt, waitTip, throwTop, tapGo, rects, SIZES, SHOTS } from './lib.mjs';
import { CSS, install } from './inject.mjs';
import fs from 'fs';
const want = (process.argv[2] || '').split(',').filter(Boolean), onlyW = +process.argv[3] || 0;
const on = k => !want.length || want.includes(k);
const M = {};   // 量到的數字（寫進 measure.json，PLAN.md 抄）
const inj = page => page.evaluate(install, CSS);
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
const next = async page => { await tapGo(page); await waitTip(page); };
const dress = async (page, o) => { await v7(page, 'strip'); const b = await v7(page, 'backs', (o && o.backs) || {}); await v7(page, 'chips', (o && o.chips) || {}); return b; };
const measure = (page) => rects(page, { backs: '.v7bk .bk .sq', backName: '.v7bk .bk .nm', backWord: '.v7bk .bk .wd', aceTag: '.v7bk .bk .at', who: '.dl-t .slot.e .who', chip: '.dl-p .tile .v7c', chipA: '.dl-p .tile .v7c .a', chipN: '.dl-p .tile .v7c .n', restTag: '.dl-p .tile .v7r', tiles: '.dl-p .tiles .tile', slotE: '.dl-t .slot.e', pile: '.dl-e .pile small' });

const browser = await launch();
for (const [w, h] of SIZES) {
  if (onlyW && onlyW !== w) continue;
  const sz = `${w}x${h}`; M[sz] = M[sz] || {};
  // ---------- a. 對決開場 ／ b. 打開一張牌 ----------
  if (on('a') || on('b')) {
    const { ctx, page } = await toDuel(browser, w, h, {});
    await waitTip(page); await inj(page);
    await dress(page);
    M[sz].a = await measure(page);
    if (on('a')) await shot(page, `a-${sz}-open-hand1`);
    if (on('a')) {
      await v7(page, 'namePop', ['<b>資深樂評級</b>', '品味 2：他剋中你，多扣 2', '底氣 1：你剋中他，少扣 1']);
      await shot(page, `a-${sz}-name-pop`);
      await page.evaluate(() => document.querySelector('.v7np').remove());
    }
    if (on('b')) {
      for (const i of [1, 3]) {
        await tapAt(page, 'dt:card-' + i); await sleep(500);
        await dress(page);
        if (i === 1) M[sz].b = await measure(page);
        await shot(page, `b-${sz}-card${i}-open`);
        await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
      }
      await tapAt(page, 'dt:card-ace'); await sleep(600);
      await dress(page);
      await shot(page, `b-${sz}-ace-open`);
      await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
      // 對照：小標寫成單行「經 5」（規格字面「寫法跟屬性鈕一致」）
      await tapAt(page, 'dt:card-1'); await sleep(500);
      await dress(page, { chips: { style: 'one' } });
      await shot(page, `b-${sz}-card1-open-chip-oneline`);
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
      if (on('c') && n <= 3) await shot(page, `c-${sz}-rest${rn}-hand${n}`);
      if (on('d') && n === 4) await shot(page, `d-${sz}-rest${rn}-hand4`);
      if ((on('c') && n === 3) || (on('d') && n === 4)) {
        const free = vv.rest.findIndex(x => !x);
        await tapAt(page, 'dt:card-' + free); await sleep(500);
        await dress(page);
        if (n === 4) M[sz]['d_open_rest' + rn] = await measure(page);
        await shot(page, `${n === 4 ? 'd' : 'c'}-${sz}-rest${rn}-hand${n}-open`);
        await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
      }
    }
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(`${SHOTS}/measure.json`, JSON.stringify(M, null, 1));
console.log('done');
