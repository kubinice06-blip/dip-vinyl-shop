// game-lab/tests/e2e-fb1.mjs：v7 店主第一次試玩回饋（dev/v7/ui/FEEDBACK-1.md）B 段「畫面」＝三、四的上色、六。
//   需要靜態伺服器：cd <repo 根> && python3 -m http.server 8790
//   LAB_BASE=http://localhost:8790 LAB_SIZES=390x664,375x548 node game-lab/tests/e2e-fb1.mjs（FB1_ONLY=F3,F6c 只跑幾項；LAB_SHOTS＝目錄 → 另存截圖，deviceScaleFactor 1）
// 全部不加 ?fast=1（真玩家的時序；?fast=1 與自動遊玩照舊自己走，見 F6x）。每個尺寸：
//   三　上一手小列點一下＝那一邊那張的唱片資訊
//     F3a 選牌時：點左邊＝他那張（last-e、開的是上一手他丟的那張）、點右邊＝你那張（last-p）；沒開詳情面板；關掉回到對決還是同一手、沒有多丟一手
//     F3b 揭曉停住等點時：點小列（他那張、你那張）＝唱片資訊，關掉後照樣停著（不算「繼續」、手數沒動）；之後點盤面才換手
//     F3c 上一手詳情還在：頂欄「紀錄」→ 點第 1 手＝「第 1 手」面板
//   四　F4 唱盤前老闆那三句（T3–T5）：「冷門」「經典」「硬蕊」各自上屬性色（跟三張底下的小標同色系、黑底上讀得到）；兩行放得下、不擠到 ▼、面板不捲
//   六　對話不自動跳（每一類：等 8 秒不點＝還在；點了才收／才下一句）
//     F6a 開頭旁白（黑幕 I1）　F6b 劇本對白框（序章 O2）　F6c 唱盤前老闆那六句（T1）　F6d 老闆小提示（tip_lastplay：不擋操作、點它才收；另一則留到這一手打完按了繼續）
//     F6e 舞台上老闆／客人的泡泡（對決開場客人那一句、v7 老闆講色背那一句、來客畫面點老闆那一句）　F6f 打完的大章與他那一句（停住等點）
//     F6x 相容：?fast=1 與自動遊玩照舊自己走（旁白、對白框、唱盤前那六句不點也會往下）
// 每一項印 PASS／FAIL；任何 FAIL → exit 1。
import fs from 'fs';
import { launch, newPage, record, results, sleep, hitPoint, jsClick, URL0 } from './e2e-lib.mjs';

const SIZES = (process.env.LAB_SIZES || '390x664,375x548').split(',').filter(Boolean).map(s => s.split('x').map(Number));
const SHOTS = process.env.LAB_SHOTS ? process.env.LAB_SHOTS.replace(/\/+$/, '') + '/' : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ONLY = (process.env.FB1_ONLY || '').split(',').filter(Boolean);
const want = k => !ONLY.length || ONLY.some(x => k.indexOf(x) === 0);
const SEED = '20261210';
const QQ = (extra = '') => `${URL0}?debug=1&seed=${SEED}${extra}`;
const short = s => JSON.stringify(s).slice(0, 300);
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: SHOTS + name }); };

const ready = (page, ms = 30000) => page.waitForFunction(() => { const D = window.DipLabDuel; if (!D || !D.api()) return false; const d = D.debug(); return d.enterDone && !D.api().busy() && d.phase === 'choose' && !d.held; }, null, { timeout: ms }).then(() => true, () => false);
const waiting = (page, ms = 8000) => page.waitForFunction(() => window.DipLabDuel.api().waiting(), null, { timeout: ms }).then(() => true, () => false);
const playOne = (page, seed = 99) => page.evaluate(s => { const E = window.DipLabEngine, C = window.DipLabContent, d = window.__lab.rawDuel() || window.__lab.duelLab.duel; window.DipLabDuel.api().play(E.policies.thoughtful(d, E.makeRng(s), {}, C)); }, seed);
async function tapSel(page, sel) { const p = await hitPoint(page, sel); if (!p) return false; await page.touchscreen.tap(p.x, p.y); return true; }
const dbg = page => page.evaluate(() => { const d = window.DipLabDuel.debug(); return { n: d.n, phase: d.phase, hold: d.hold, busy: d.busy, shown: d.shown, recap: d.recap, open: d.open }; });
const infoOpen = (page, ms = 3000) => page.waitForSelector('#cardInfoMask', { timeout: ms }).then(() => true, () => false);
const infoCard = page => page.evaluate(() => { const m = document.querySelector('#cardInfoMask'), c = m && m.querySelector('.drawcard'); return m ? { from: m.getAttribute('data-from'), card: c ? c.getAttribute('data-card') : null } : null; });
async function closeInfo(page) { await page.evaluate(() => { const b = document.querySelector('#ciClose'); if (b) b.click(); }); await page.waitForSelector('#cardInfoMask', { state: 'detached', timeout: 2000 }).catch(() => {}); await sleep(200); }
const logOf = page => page.evaluate(() => { const d = window.__lab.rawDuel() || window.__lab.duelLab.duel; return d.log.map(L => ({ n: L.n, e: L.eId, p: L.pId })); });

async function bootLab(page, o, extra = '') {
  await page.goto(QQ(extra), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__lab && window.__lab.duelLab && !document.body.classList.contains('stage-wait'), null, { timeout: 20000 });
  await page.evaluate(() => { try { localStorage.removeItem('dipGameLab_v1'); } catch (_) {} });
  await page.evaluate(o => window.__lab.duelLab.start(o), o);
  await ready(page);
  await page.evaluate(() => {
    const D = window.DipLabDuel; window.__ev = [];
    if (!window.__evOn) { window.__evOn = true; for (const k of ['waitTap', 'settled', 'over', 'info', 'recap', 'recapClosed']) D.on(k, v => window.__ev.push([k, k === 'info' || k === 'waitTap' ? v : (v && v.view) || null])); }
  });
  await sleep(250);
}

// ================================================================== 三
async function runF3(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await bootLab(page, { enemy: 'copycat', seed: 11, pos: 9, hold: true });
    // 第 1 手：丟、停住、點盤面放行 → 第 2 手（小列＝第 1 手）
    await playOne(page);
    await waiting(page); await sleep(650);
    await tapSel(page, '.dl .dl-e .nmrow');
    await ready(page, 4000); await sleep(350);
    const L1 = (await logOf(page))[0];
    // ---- F3a 選牌時
    {
      const w3 = [], got = {};
      for (const side of ['e', 'p']) {
        await page.evaluate(() => { window.__ev.length = 0; });
        const d0 = await dbg(page);
        const tapped = await tapSel(page, `.dl .lastplay .lp.${side}`);
        const ok = await infoOpen(page);
        const I = await infoCard(page);
        const panel = !!(await page.$('.dl .dl-rc'));
        if (ok && side === 'e' && w === 375) await shot(page, 'lastplay-tap-info.png');
        if (ok) await closeInfo(page);
        const d1 = await dbg(page), ev = await page.evaluate(() => window.__ev.map(e => e[0] + (e[1] != null ? ':' + e[1] : '')));
        const log1 = await logOf(page);
        got[side] = { I, ev };
        if (!tapped || !ok) w3.push(`${side}：唱片資訊沒開`);
        if (!I || I.card !== L1[side] || I.from !== 'duel:last-' + side) w3.push(`${side}：開的是 ${short(I)}，要 ${L1[side]}／duel:last-${side}`);
        if (panel || ev.some(x => /^recap/.test(x))) w3.push(`${side}：開了詳情面板（${ev.join(',')}）`);
        if (ev.filter(x => /^info/.test(x)).join() !== 'info:last-' + side) w3.push(`${side}：info 事件 ${ev.join(',')}`);
        if (d1.n !== d0.n || d1.n !== 2 || d1.phase !== 'choose' || d1.hold || log1.length !== 1) w3.push(`${side}：關掉後 ${short(d1)}、log ${log1.length} 手`);
      }
      record('F3a', size, !w3.length, `${w3.join('；') || 'ok'}；點左邊 → ${got.e.I && got.e.I.card}（${got.e.I && got.e.I.from}）、點右邊 → ${got.p.I && got.p.I.card}（${got.p.I && got.p.I.from}）；第 1 手他丟 ${L1.e}、你丟 ${L1.p}；關掉後還是第 2 手、log 1 手`);
    }
    // ---- F3b 揭曉停住等點時
    {
      await playOne(page, 7);
      const okW = await waiting(page); await sleep(700);
      const w3 = [], seen = [];
      for (const side of ['e', 'p']) {
        await page.evaluate(() => { window.__ev.length = 0; });
        const tapped = await tapSel(page, `.dl .lastplay .lp.${side}`);
        const ok = await infoOpen(page);
        const I = await infoCard(page);
        if (ok) await closeInfo(page);
        await sleep(400);
        const d1 = await dbg(page), ev = await page.evaluate(() => window.__ev.map(e => e[0] + (e[1] != null ? ':' + e[1] : '')));
        seen.push(`${side} → ${I && I.card}（停著 ${d1.hold}、第 ${d1.n} 手）`);
        if (!tapped || !ok || !I || I.card !== L1[side] || I.from !== 'duel:last-' + side) w3.push(`${side}：停住時點小列沒開那張（${short(I)}）`);
        if (d1.hold !== 'tap' || d1.n !== 2 || d1.phase !== 'resolve' || ev.includes('waitTap:false') || ev.includes('settled')) w3.push(`${side}：變成繼續了（${short(d1)}；${ev.join(',')}）`);
      }
      // 等 3 秒還停著；點盤面才換手
      await sleep(3000);
      const d2 = await dbg(page);
      await tapSel(page, '.dl .dl-e .nmrow');
      const okN = await ready(page, 4000);
      const d3 = await dbg(page), log3 = await logOf(page);
      if (!okW) w3.push('第 2 手沒停住');
      if (d2.hold !== 'tap' || d2.n !== 2) w3.push('3 秒後沒停著 ' + short(d2));
      if (!okN || d3.n !== 3 || log3.length !== 2) w3.push(`點盤面後第 ${d3.n} 手、log ${log3.length} 手`);
      record('F3b', size, !w3.length, `${w3.join('；') || 'ok'}；停住時 ${seen.join('、')}；3 秒後 ${d2.hold}；點盤面 → 第 ${d3.n} 手（log ${log3.length} 手）`);
    }
    // ---- F3c 上一手詳情還在「紀錄」裡
    {
      await sleep(300);
      const link = await page.evaluate(() => { const b = document.querySelector('#top [data-a=recap]'); return !!b && !b.hidden; });
      await jsClick(page, '#top [data-a=recap]');
      await page.waitForSelector('.dl .dl-rc', { timeout: 3000 }).catch(() => {});
      await sleep(200);
      const list = await page.evaluate(() => { const el = document.querySelector('.dl .dl-rc'); return el ? { view: el.dataset.view, rows: el.querySelectorAll('.rc-row').length } : null; });
      await page.evaluate(() => { const b = document.querySelector('.dl .dl-rc .rc-row[data-rc-n="1"]'); if (b) b.click(); });
      await sleep(250);
      const hand = await page.evaluate(() => { const el = document.querySelector('.dl .dl-rc'); return el ? { view: el.dataset.view, n: el.dataset.n, title: (el.querySelector('.rc-t') || {}).textContent || '' } : null; });
      await page.evaluate(() => { const b = document.querySelector('.dl .dl-rc [data-rc=x]'); if (b) b.click(); });
      await sleep(200);
      const d = await dbg(page);
      const ok = link && list && list.view === 'list' && list.rows === 2 && hand && hand.view === 'hand' && hand.n === '1' && /^第 1 手/.test(hand.title) && !d.recap && d.n === 3;
      record('F3c', size, ok, `「紀錄」${link} → 列表 ${list && list.rows} 列 → 點第 1 手 → ${hand && hand.view}「${hand && hand.title}」；關掉後第 ${d.n} 手`);
    }
    if (page._errors.length) record('F3 console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('F3', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ================================================================== main
const browser = await launch();
try {
  for (const [w, h] of SIZES) {
    if (want('F3')) await runF3(browser, w, h);
  }
} finally { await browser.close(); }
const bad = results.filter(r => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} PASS`);
process.exit(bad.length ? 1 : 0);
