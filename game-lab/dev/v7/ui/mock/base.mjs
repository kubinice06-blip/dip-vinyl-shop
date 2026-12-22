// 現行畫面當底（?v7=0，舊規則）：對決、來客、挑上場面板、配件／櫃檯、王牌面板；375×548 與 390×664 各一張。
import { launch, toNight, toDuel, luGo, shot, sleep, jsClick, tapAt, waitTip, throwTop, tapGo, SIZES } from './lib.mjs';
const only = process.argv[2] || '';
const browser = await launch();
for (const [w, h] of SIZES) {
  const sz = `${w}x${h}`;
  if (!only || only === 'duel') {
    const { ctx, page, ok } = await toDuel(browser, w, h, { v7: '0' });
    await waitTip(page);
    await shot(page, `base-${sz}-duel-1-closed`);
    await tapAt(page, 'dt:card-1'); await sleep(500);
    await shot(page, `base-${sz}-duel-2-open`);
    await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(300);
    await throwTop(page, 1);
    await shot(page, `base-${sz}-duel-3-result`);
    await tapGo(page); await waitTip(page);
    await shot(page, `base-${sz}-duel-4-hand2`);
    await tapAt(page, 'dt:card-ace'); await sleep(600);
    await shot(page, `base-${sz}-duel-5-acebox`);
    console.log(sz, 'duel', ok, page._errors.slice(0, 2));
    await ctx.close();
  }
  if (!only || only === 'night') {
    const { ctx, page } = await toNight(browser, w, h, { v7: '0' });
    await shot(page, `base-${sz}-night-pos7`);
    await jsClick(page, '[data-a=relics]'); await sleep(600);
    await shot(page, `base-${sz}-relics-sheet`);
    await ctx.close();
    // 第 16 位：上場五張（舊規則 lineupFrom 16）→ 面板自己跳出來
    const b = await toNight(browser, w, h, { v7: '0', seed: { pos: 16 } });
    await sleep(600);
    await shot(b.page, `base-${sz}-lineup-panel`);
    await luGo(b.page); await sleep(500);
    await shot(b.page, `base-${sz}-night-pos16-lurow`);
    await b.ctx.close();
  }
  if (!only || only === 'ace') {
    // 第 1 位開打前：老闆那句＋挑王牌面板（seen.apexPick false）
    const { ctx, page } = await toNight(browser, w, h, { v7: '0', seed: { pos: 1, relics: [], hp: 14, maxHp: 14, atk: 0, def: 0, level: 1 }, seen: { apexPick: false } });
    await sleep(4200);
    await shot(page, `base-${sz}-acepick`);
    console.log(sz, 'ace sheet', await page.evaluate(() => (document.querySelector('#panel > .lb-sheet') || {}).className || ''));
    await ctx.close();
  }
  if (!only || only === 'counter') {
    const { ctx, page } = await toNight(browser, w, h, { v7: '0', seed: { money: 9000 } });
    const hs = await page.evaluate(() => (window.__lab.stage.hotspots() || []).map(h => h.id + ':' + h.action));
    console.log(sz, 'hotspots', hs.join(' '));
    const ok = await page.evaluate(() => { try { window.__lab.stage.onAction('counter'); return true; } catch (e) { return String(e); } });
    await sleep(1200);
    await shot(page, `base-${sz}-counter`);
    console.log(sz, 'counter', ok, await page.evaluate(() => !!document.querySelector('.ec-drawer')));
    await ctx.close();
  }
}
await browser.close();
console.log('done');
