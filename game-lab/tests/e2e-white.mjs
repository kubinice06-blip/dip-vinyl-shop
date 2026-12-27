// tests/e2e-white.mjs — v159「玩到一半白畫面」（店主 2026-12-27，手機、第 3 位第 3 手）
//   1 動畫時鐘停住（每一支動畫都不往前走）：從第一手打到分出勝負，不留全螢幕的白、每一手都接得下去
//   2 動畫沒有回報播完、但沒停（timeline 拿掉）：同上
//   3 翻牌翻到一半程式出錯：照引擎現在的樣子重畫、接著打到分出勝負
//   4 舞台載不起來：照樣到標題；舞台一直沒回來：等的時候看得到「推門中……」
//   5 標題畫不出來：看得到「這裡卡住了」與重新整理；6 頁面在對決裡被關掉重開：試玩面板有一行紀錄
import { launch, newPage, seedRun, openTitle, jsClick, waitScreen, tapReady, duelReady, record, sleep, results, Q } from './e2e-lib.mjs';
const only = (process.env.WHITE_ONLY || '').split(',').filter(Boolean).map(Number), want = n => !only.length || only.includes(n);
const b = await launch(), O = { v9: '1', v16: '1', v17: '1', hints: '0', mu: '0' };
async function fight(n, SZ, mode, seedKey) {
  const { ctx, page } = await newPage(b, ...SZ, O);
  await page.addInitScript(m => { window.__stall = 0; const o = Element.prototype.animate; Element.prototype.animate = function (k, t) { const a = o.call(this, k, t); if (window.__stall && m !== 'throw') { if (m === 'pause') { a.pause(); a.play = () => {}; Object.defineProperty(a, 'playState', { get: () => a.__f ? 'finished' : 'running' }); const f = a.finish.bind(a); a.finish = () => { a.__f = 1; f(); }; } else a.timeline = null; } return a; }; }, mode);
  await openTitle(page, Q('')); await seedRun(page, { v7: '1', v9: '1', ace: 'hall', runNo: 3, autoNext: false, seedKey, pos: 3, money: 9600, seen: { night: true, apexPick: true } });
  await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(1500);
  await tapReady(page, '[data-a=go]'); await page.waitForFunction(() => ['pre', 'duel'].includes(__lab.screen()), null, { timeout: 15000 }); await tapReady(page, '[data-a=fight]'); await page.waitForFunction(() => __lab.screen() === 'duel', null, { timeout: 15000 }); await duelReady(page, 30000);
  let hands = 0, white = 0, stuck = 0, end = false;
  for (let k = 0; k < 20 && !end && !stuck; k++) {
    await page.evaluate(m => { const A = DipLabDuel.api(), t = [...document.querySelectorAll('.tile[data-i]:not([data-i=ace])')]; window.__stall = 1; if (m === 'throw') { const g = document.querySelector('.slot.e'); g.classList.toggle = function () { delete g.classList.toggle; throw new Error('boom'); }; } const v = A.view(), i = +t[0].dataset.i, c = v.hand[i], a = ['c', 'o', 'h'].sort((x, y) => (c[y] | 0) - (c[x] | 0))[0]; A.play({ i, attr: a }); }, mode); hands++;
    for (let t = Date.now(), st = 'busy'; ; await sleep(150)) {
      st = await page.evaluate(() => { const A = window.DipLabDuel && DipLabDuel.api(); if (!A || __lab.screen() !== 'duel') return 'gone'; if (A.waiting()) document.querySelector('.dl').click(); return A.busy() ? 'busy' : 'idle'; });
      if (st === 'gone') { end = true; break; } if (st === 'idle') break; if (Date.now() - t > 9000) { stuck = 1; break; }
    }
    await sleep(200); white += await page.evaluate(() => [...document.querySelectorAll('.dlfx-flash')].length);
  }
  const errs = page._errors.filter(e => !(mode === 'throw' && /boom/.test(e)));
  record(n, SZ.join('x'), end && !stuck && !white && !errs.length && hands >= 2, `${mode} ${hands} 手 白幕 ${white} 卡住 ${stuck} 打完 ${end} ${errs.slice(0, 2).join('｜')}`); await ctx.close();
}
async function boot(n, SZ, m) {
  const { ctx, page } = await newPage(b, ...SZ, O);
  await page.addInitScript(m => {
    if (m === 'log') return sessionStorage.setItem('dipGameLab_try.at', 'duel');
    if (m === 'title') return addEventListener('DOMContentLoaded', () => Object.defineProperty(DipLabContent.trial.ui, 'game', { get() { throw new Error('title boom'); } }), true);
    let v; Object.defineProperty(window, 'DipLabStage', { configurable: true, get: () => v, set(x) { v = x; x.mount = () => m === 'slow' ? new Promise(() => {}) : Promise.reject(new Error('mount boom')); } });
  }, m);
  await page.goto(Q('&try=1'), { waitUntil: 'commit' }); await page.waitForSelector('.lb-try-chip'); const tx = () => page.evaluate(() => document.querySelector('#panel').innerText), t0 = await tx(); await sleep(2500); const t1 = await tx();
  let log = ''; if (m === 'log') { await jsClick(page, '.lb-try-chip'); log = await page.evaluate(() => document.querySelector('.lb-try').innerText); }
  record(n, SZ.join('x'), m === 'title' ? /這裡卡住了/.test(t1) && /重新整理/.test(t1) : /推門（有聲音）/.test(t1) && (m !== 'slow' || /推門中/.test(t0)) && (m !== 'log' || /頁面被關掉重開（停在 duel）/.test(log)), `${m} 一開始「${t0.slice(0, 8)}」`); await ctx.close();
}
const S1 = [393, 671], S2 = [360, 640], jobs = [];
if (want(1)) jobs.push(() => fight(1, S1, 'pause', 'wk1')); if (want(2)) jobs.push(() => fight(2, S2, 'idle', 'wk4')); if (want(3)) jobs.push(() => fight(3, S1, 'throw', 'wk7'));
if (want(4)) jobs.push(() => boot(4, S1, 'mount'), () => boot(4, S1, 'slow')); if (want(5)) jobs.push(() => boot(5, S1, 'title')); if (want(6)) jobs.push(() => boot(6, S1, 'log'));
await Promise.all(jobs.map(j => j().catch(e => record(0, '', false, e.message.slice(0, 200)))));
await b.close(); process.exit(results.some(r => !r.ok) ? 1 : 0);
