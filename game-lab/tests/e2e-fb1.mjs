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
//     F6g 老闆的一句話改用吐司出的那一顆（戰利品列第一次那句；375 寬＝吐司、390 寬＝泡泡）：一樣等點
//     F6h 對決裡的小說明框（按發燒配件）：不自己消失、不吃點擊，點別處才收而且那一下照常作用
//     F6x 相容：?fast=1 與自動遊玩照舊自己走（旁白、對白框、唱盤前那六句不點也會往下）
// 每一項印 PASS／FAIL；任何 FAIL → exit 1。
import fs from 'fs';
import { launch, newPage, record, results, sleep, hitPoint, jsClick, openTitle, prologueToDuel, waitScreen, seedRun, duelReady, URL0 } from './e2e-lib.mjs';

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
const dbg = page => page.evaluate(() => { const d = window.DipLabDuel.debug(); return { n: d.n, phase: d.phase, hold: d.hold, busy: d.busy, shown: d.shown, recap: d.recap, open: d.open, sel: d.sel ? d.sel.i : null }; });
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
        if (ok && side === 'e' && w === 375) { await sleep(600); await shot(page, 'lastplay-tap-info.png'); }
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

// ================================================================== 四＋六（序章那一段：對白框 F6b、唱盤前那六句 F6c、上色 F4）
const QUIET = 8000;   // 「等 8 秒不點」
const beatNow = page => page.evaluate(() => ({ s: window.__lab.screen(), beat: window.__lab.beat || null, nx: !!document.querySelector('.lb-dq .nx.on'), choice: !!document.querySelector('.lb-dq .nx.on.choice'), tx: (document.querySelector('.lb-dq .tx') || {}).textContent || '' }));
const introNow = page => page.evaluate(() => {
  const s = document.querySelector('.lb-sheet.tutintro'); if (!s) return null;
  const say = s.querySelector('.say'), tx = say.querySelector('.tx'), nx = say.querySelector('.nx'), R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const sg = [...tx.querySelectorAll('.sg')].map(R), tops = [...new Set(sg.map(r => Math.round(r.t)))], nr = R(nx), sr = R(say);
  const hit = sg.some(r => r.l < nr.r - 0.5 && r.r > nr.l + 0.5 && r.t < nr.b - 0.5 && r.b > nr.t + 0.5);
  return { id: s.getAttribute('data-line'), text: tx.textContent, lines: tops.length, hitNx: hit, inBox: sg.every(r => r.l >= sr.l - 0.5 && r.r <= sr.r + 0.5 && r.b <= sr.b + 0.5),
    words: [...tx.querySelectorAll('b')].map(b => [b.textContent, b.className, getComputedStyle(b).color]), base: getComputedStyle(tx).color,
    scroll: [s.scrollHeight, s.clientHeight], bottom: Math.round(s.getBoundingClientRect().bottom), vh: innerHeight, sayW: Math.round(sr.r - sr.l) };
});
// 黑底（#111）上的對比
const lum = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c) || [0, 0, 0, 0]; const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(+m[1]) + 0.7152 * f(+m[2]) + 0.0722 * f(+m[3]); };
const contrast = c => (lum(c) + 0.05) / (lum('rgb(17,17,17)') + 0.05);
async function runPrologue(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await openTitle(page, QQ(''));
    await page.click('[data-a=push]');
    await waitScreen(page, 'scene', 15000);
    // ---- F6b 劇本對白框：第一句的 ▼ 亮了之後 8 秒不點＝還是同一句；點一下才下一句
    if (want('F6b')) {
      await page.waitForFunction(() => !!document.querySelector('.lb-dq .nx.on:not(.choice)'), null, { timeout: 20000 }).catch(() => {});
      const b0 = await beatNow(page);
      await sleep(QUIET);
      const b1 = await beatNow(page);
      await jsClick(page, '.lb-dq');
      await page.waitForFunction(id => window.__lab.beat !== id, b0.beat, { timeout: 4000 }).catch(() => {});
      const b2 = await beatNow(page);
      const ok = !!b0.beat && b0.nx && !b0.choice && b0.tx.length > 0 && b1.beat === b0.beat && b1.nx && b1.tx === b0.tx && b2.beat !== b0.beat;
      record('F6b', size, ok, `對白框 ${b0.beat}「${b0.tx.slice(0, 18)}…」▼ ${b0.nx}；${QUIET / 1000} 秒不點 → 還是 ${b1.beat}（▼ ${b1.nx}）；點一下 → ${b2.beat}`);
    }
    const okI = await prologueToDuel(page, 'tut', 'hall', { until: 'tutintro' });
    await sleep(500);
    // ---- F6c 唱盤前老闆那六句：T1 8 秒不點＝還是 T1；點一下 → T2
    const I0 = await introNow(page);
    if (want('F6c')) {
      await sleep(QUIET);
      const I1 = await introNow(page);
      await jsClick(page, '.lb-sheet.tutintro .say'); await sleep(350);
      const I2 = await introNow(page);
      const ok = okI && I0 && I0.id === 'T1' && I1 && I1.id === 'T1' && I1.text === I0.text && I2 && I2.id === 'T2';
      record('F6c', size, ok, `唱盤前 ${I0 && I0.id}「${I0 && I0.text.slice(0, 14)}…」；${QUIET / 1000} 秒不點 → 還是 ${I1 && I1.id}；點一下 → ${I2 && I2.id}`);
    }
    // ---- F4 T3–T5 的屬性色、兩行、不擠到 ▼
    if (want('F4')) {
      const WANT = { T3: [['冷門', 'o'], ['經典', 'c']], T4: [['經典', 'c'], ['硬蕊', 'h']], T5: [['硬蕊', 'h'], ['冷門', 'o']] };
      const RGB = { c: 'rgb(127, 176, 238)', o: 'rgb(185, 155, 224)', h: 'rgb(255, 138, 148)' };
      const w4 = [], seen = [];
      for (let k = 0; k < 8; k++) {
        const I = await introNow(page); if (!I) break;
        if (WANT[I.id]) {
          if (I.id === 'T3' && w === 375) await shot(page, 'intro-T3-color.png');
          const got = I.words.map(x => [x[0], x[1]]);
          if (JSON.stringify(got) !== JSON.stringify(WANT[I.id])) w4.push(`${I.id} 上色 ${short(got)}`);
          for (const [t, cls, col] of I.words) { if (col !== RGB[cls]) w4.push(`${I.id}「${t}」顏色 ${col}`); if (contrast(col) < 4.5) w4.push(`${I.id}「${t}」對比 ${contrast(col).toFixed(1)}`); if (col === I.base) w4.push(`${I.id}「${t}」跟內文同色`); }
          if (I.lines > 2) w4.push(`${I.id} 排了 ${I.lines} 行`);
          if (I.hitNx) w4.push(`${I.id} 擠到 ▼`);
          if (!I.inBox) w4.push(`${I.id} 字跑出對白框`);
          if (I.scroll[0] > I.scroll[1] + 1 || I.bottom > I.vh + 1) w4.push(`${I.id} 面板捲動／出畫面 ${short([I.scroll, I.bottom, I.vh])}`);
          seen.push(`${I.id} ${I.lines} 行（${I.words.map(x => x[0] + '＝' + x[1]).join('、')}；對比 ${I.words.map(x => contrast(x[2]).toFixed(1)).join('／')}）`);
        }
        if (I.id === 'T6') break;
        // v9 回饋六：T3–T5 牌會撞，▼ 亮了才點（撞到一半的點只會把動畫做完、不換句）
        await page.waitForFunction(() => !!document.querySelector('.lb-sheet.tutintro .say .nx.on'), null, { timeout: 5000 }).catch(() => {});
        await sleep(320); await jsClick(page, '.lb-sheet.tutintro .say'); await sleep(250);
      }
      if (seen.length !== 3) w4.push('沒走到 T3–T5（' + seen.length + '）');
      record('F4', size, !w4.length, `${w4.join('；') || 'ok'}；${seen.join('；')}；對白框寬 ${I0 && I0.sayW}`);
    }
    if (page._errors.length) record('序章 console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('F4／F6b／F6c', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ================================================================== 六：開頭旁白 F6a、?fast=1 照舊 F6x
const veilNow = page => page.evaluate(() => { const v = document.querySelector('.lb-intro'); return v ? { id: v.getAttribute('data-line'), nx: !!v.querySelector('.nx.on'), edit: v.classList.contains('edit') } : null; });
async function runVeil(browser, w, h) {
  const size = `${w}x${h}`;
  if (want('F6a')) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, QQ('&intro=1'));
      await page.click('[data-a=push]');
      await page.waitForFunction(() => { const v = document.querySelector('.lb-intro'); return v && v.getAttribute('data-line') === 'I1' && v.querySelector('.nx.on'); }, null, { timeout: 6000 }).catch(() => {});
      const v0 = await veilNow(page);
      await sleep(QUIET);
      const v1 = await veilNow(page);
      await page.click('.lb-intro');
      await page.waitForFunction(() => { const v = document.querySelector('.lb-intro'); return !v || v.getAttribute('data-line') !== 'I1' || v.classList.contains('edit'); }, null, { timeout: 4000 }).catch(() => {});
      const v2 = await veilNow(page);
      const ok = v0 && v0.id === 'I1' && v0.nx && v1 && v1.id === 'I1' && v1.nx && (!v2 || v2.id !== 'I1' || v2.edit);
      record('F6a', size, ok, `開頭旁白 ${v0 && v0.id}（▼ ${v0 && v0.nx}）；${QUIET / 1000} 秒不點 → 還是 ${v1 && v1.id}；點一下 → ${v2 ? (v2.edit ? '捏人' : v2.id) : '進店'}`);
      if (page._errors.length) record('F6a console', size, false, page._errors.slice(0, 3).join(' | '));
    } catch (e) { record('F6a', size, false, 'error ' + (e && e.message)); }
    await ctx.close();
  }
  if (want('F6x')) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      // ?fast=1：旁白不點也會往下（照舊）；序章的對白框也自己走（prologueToDuel 在 ?fast=1 不點沒有選項的 ▼，走得到唱盤前＝自己走了）
      await openTitle(page, QQ('&intro=1&fast=1'));
      await page.click('[data-a=push]');
      await page.waitForFunction(() => { const v = document.querySelector('.lb-intro'); return v && v.getAttribute('data-line') === 'I1'; }, null, { timeout: 6000 }).catch(() => {});
      const t0 = Date.now();
      const moved = await page.waitForFunction(() => { const v = document.querySelector('.lb-intro'); return !v || v.getAttribute('data-line') !== 'I1' || v.classList.contains('edit'); }, null, { timeout: 6000 }).then(() => true, () => false);
      const ms1 = Date.now() - t0;
      await openTitle(page, QQ('&fast=1'));
      await page.click('[data-a=push]');
      await waitScreen(page, 'scene', 15000);
      const b0 = await beatNow(page);
      const t1 = Date.now();
      const okI = await prologueToDuel(page, 'tut', 'hall', { until: 'tutintro' });
      const I0 = await introNow(page);
      const auto = await page.waitForFunction(() => { const s = document.querySelector('.lb-sheet.tutintro'); return !s || s.getAttribute('data-line') !== 'T1'; }, null, { timeout: 6000 }).then(() => true, () => false);
      record('F6x', size, moved && okI && !!I0 && auto, `?fast=1：旁白 I1 不點 ${ms1} ms 後自己往下 ${moved}；序章對白（從 ${b0.beat}）不點沒有選項的 ▼ 走到唱盤前 ${okI}（${Date.now() - t1} ms）；唱盤前 T1 不點自己往下 ${auto}`);
    } catch (e) { record('F6x', size, false, 'error ' + (e && e.message)); }
    await ctx.close();
  }
}

// ================================================================== 六：老闆小提示 F6d、打完的大章 F6f（測試對決，hold:true＝真玩家的停住）
const tipNow = page => page.evaluate(() => {
  const b = document.querySelector('#tutTip .tut-tip'); if (!b || b.hidden) return null;
  const r = b.getBoundingClientRect(), nx = b.querySelector('.nx');
  return { id: b.getAttribute('data-tip'), tx: (b.querySelector('.tx') || {}).textContent || '', tap: b.classList.contains('tap'), pe: getComputedStyle(b).pointerEvents, nx: !!nx && getComputedStyle(nx).display !== 'none',
    x: r.left + r.width / 2, y: r.top + r.height / 2, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] };
});
const waitTipOn = (page, ms = 5000) => page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return b && !b.hidden; }, null, { timeout: ms }).then(() => true, () => false);
async function runTips(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await bootLab(page, { enemy: 'copycat', seed: 11, pos: 9, hold: true });
    await playOne(page);
    await waiting(page); await sleep(650);
    await tapSel(page, '.dl .dl-e .nmrow');
    await ready(page, 4000);
    const w6 = [];
    // 第 2 手：第一則小提示出來
    const on = await waitTipOn(page, 6000);
    await sleep(400);
    const A0 = await tipNow(page);
    if (A0 && w === 375 && SHOTS) { await page.addStyleTag({ content: '#tutTip .tut-tip .nx{animation:none!important;-webkit-animation:none!important}' }); await sleep(100); await shot(page, 'tip-wait.png'); }   // 截圖時 ▼ 不閃（不然有一半機率拍到暗的那半拍）
    await sleep(QUIET);
    const A1 = await tipNow(page);
    if (!on || !A0) w6.push('第 2 手沒有小提示');
    else {
      if (!A0.tap || A0.pe !== 'auto' || !A0.nx) w6.push(`不是等點的樣子（tap ${A0.tap}、pointer-events ${A0.pe}、▼ ${A0.nx}）`);
      if (!A1 || A1.id !== A0.id) w6.push(`${QUIET / 1000} 秒後不見了（${A1 && A1.id}）`);
    }
    // 不擋操作：提示還在的時候點一張手牌，打得開；提示還在
    await tapSel(page, '.dl-p .tile:not(.gone) .cvw'); await sleep(350);
    const open1 = (await dbg(page)).sel, A2 = await tipNow(page);
    if (open1 == null) w6.push('提示在的時候手牌打不開');
    if (!A2 || !A0 || A2.id !== A0.id) w6.push('點手牌把提示收掉了');
    await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(200);
    // 點提示＝收掉（那一下不丟牌、不換手），算看過
    if (A2) await page.touchscreen.tap(A2.x, A2.y);
    await sleep(500);
    const A3 = await tipNow(page), d3 = await dbg(page);
    const seenA = await page.evaluate(id => { try { return !!(JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {})[id]; } catch (_) { return null; } }, A0 && A0.id);
    if (A3 && A0 && A3.id === A0.id) w6.push('點了提示沒收');
    if (d3.n !== 2 || d3.phase !== 'choose') w6.push('點提示動到對決 ' + short(d3));
    // 下一則（排著的那一則）：不點它，丟這一手 → 揭曉停住時還在 → 按了繼續（下一手開始）才收
    const onB = await waitTipOn(page, 4000);
    await sleep(300);
    const B0 = await tipNow(page);
    let B1 = null, B2 = null, d5 = null;
    if (onB && B0) {
      await playOne(page, 7);
      await waiting(page); await sleep(700);
      B1 = await tipNow(page);
      await sleep(3000);
      const B1b = await tipNow(page);
      if (!B1 || B1.id !== B0.id || !B1b || B1b.id !== B0.id) w6.push(`丟出去之後、還沒按繼續，第二則就不見了（${B1 && B1.id}／${B1b && B1b.id}）`);
      await tapSel(page, '.dl .dl-e .nmrow');
      await ready(page, 4000); await sleep(600);
      B2 = await tipNow(page); d5 = await dbg(page);
      if (B2 && B2.id === B0.id) w6.push('按了繼續、下一手開始了第二則還在');
      if (!d5 || d5.n !== 3) w6.push('沒換到第 3 手 ' + short(d5));
    } else w6.push('沒有第二則小提示可以量（這個種子本來有兩則）');
    record('F6d', size, !w6.length, `${w6.join('；') || 'ok'}；第一則 ${A0 && A0.id}「${A0 && A0.tx}」等點（▼ ${A0 && A0.nx}）；${QUIET / 1000} 秒後還在 ${!!A1}；提示在時手牌打得開 ${open1 != null}；點提示 → 收掉 ${!A3 || (A0 && A3.id !== A0.id)}、記看過 ${seenA}；第二則 ${B0 && B0.id}：丟出去停住時還在 ${!!B1}、按繼續後收掉 ${!B2 || (B0 && B2.id !== B0.id)}`);
    if (page._errors.length) record('F6d console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('F6d', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}
const sayNow = (page, sel = '.ds-say') => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent !== null || e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { tx: e.textContent, cls: e.className, wait: e.classList.contains('wait'), x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), sel);
async function runStamp(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await bootLab(page, { enemy: 'copycat', seed: 3, pos: 4, hold: true });
    await page.evaluate(() => window.__lab.force({ kind: 'counter', toE: 99, toP: 0, by: 'p' }));
    await playOne(page);
    await waiting(page); await sleep(650);
    await page.evaluate(() => window.__lab.force(null));
    await tapSel(page, '.dl .dl-e .nmrow');                       // 最後一手：點了才出大章
    const okK = await page.waitForFunction(() => !!document.querySelector('.dl .kost.on'), null, { timeout: 4000 }).then(() => true, () => false);
    await sleep(900);
    const K = () => page.evaluate(() => { const k = document.querySelector('.dl .kost'), t = k && k.querySelector('.tap'); return { on: !!k && k.classList.contains('on'), wait: !!k && k.classList.contains('wait'), tap: t ? t.textContent.replace(/\s+/g, ' ').trim() : null, tapVis: !!t && getComputedStyle(t).display !== 'none',
      ended: !!window.__lab.duelLab.ended, hold: window.DipLabDuel.debug().hold, waiting: window.DipLabDuel.api().waiting(), over: window.__ev.filter(e => e[0] === 'over').length }; });
    const k0 = await K(), s0 = await sayNow(page, '.ds-say:not(.owner):not(.chat)');
    if (w === 375) await shot(page, 'stamp-wait.png');
    await sleep(QUIET);
    const k1 = await K(), s1 = await sayNow(page, '.ds-say:not(.owner):not(.chat)');
    await tapSel(page, '.dl .dl-e .nmrow');
    const okE = await page.waitForFunction(() => !!window.__lab.duelLab.ended, null, { timeout: 15000 }).then(() => true, () => false);
    const w6 = [];
    if (!okK || !k0.on || !k0.wait || !k0.tapVis || k0.tap !== '點一下繼續 ▼' || k0.hold !== 'tap' || !k0.waiting) w6.push('大章沒停住等點 ' + short(k0));
    if (k0.over !== 1) w6.push('over 事件 ' + k0.over);
    if (!k1.on || !k1.wait || k1.ended) w6.push(`${QUIET / 1000} 秒後自己走了 ` + short(k1));
    if (s0.length && (!s0[0].wait || !s1.length || s1[0].tx !== s0[0].tx)) w6.push('他打完那一句沒留著 ' + short([s0, s1]));
    if (!okE) w6.push('點了之後沒往下');
    record('F6f', size, !w6.length, `${w6.join('；') || 'ok'}；大章「${k0.tap}」停住 ${k0.wait}；他那一句「${s0[0] ? s0[0].tx : '（這位沒有）'}」等點 ${s0[0] ? s0[0].wait : '—'}；${QUIET / 1000} 秒後還在（章 ${k1.on}、句 ${s1.length}、ended ${k1.ended}）；點一下 → 打完 ${okE}`);
    if (page._errors.length) record('F6f console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('F6f', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ================================================================== 六：舞台上老闆／客人的泡泡 F6e（真的一趟、v7、第一次看到色背）
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7color', 'tip_v7hint', 'tip_v7look', 'tip_v7tone', 'tip_v8tag'];
async function runSay(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    const q = QQ('');
    await openTitle(page, q);
    await seedRun(page, { v7: '1', runNo: 2, ace: 'hall', ownAces: ['hall'], pos: 7, seedKey: '20261107', hp: 13, maxHp: 13, atk: 2, def: 1, level: 4, autoNext: false,
      seen: Object.assign({ night: true, apexPick: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true, v7backs: false }, Object.fromEntries(TIPS.map(k => [k, true]))) });
    await openTitle(page, q);
    await jsClick(page, '[data-a=cont]');
    await waitScreen(page, 'night', 20000);
    await sleep(1500);
    const w6 = [];
    // ---- 來客畫面：老闆說一句（走舞台同一條路：計時的句子在真玩家＝等點）
    await page.evaluate(() => { window.__lab.stage.say('o', '要什麼自己翻。', { tone: 'owner', ms: 2600 }); });
    await sleep(400);
    const o0 = await sayNow(page, '.ds-say.owner');
    await sleep(QUIET);
    const o1 = await sayNow(page, '.ds-say.owner');
    // 點別的地方（頂欄的標題：沒有作用的地方）＝收掉
    const tb = await page.evaluate(() => { const t = document.querySelector('#top'); const r = t.getBoundingClientRect(); return { x: r.left + 40, y: r.top + r.height / 2 }; });
    await page.touchscreen.tap(tb.x, tb.y); await sleep(300);
    const o2 = await sayNow(page, '.ds-say.owner');
    // 再說一句：點泡泡本身＝收掉，而且不算點到底下的舞台（不會叫出別的東西）
    await page.evaluate(() => { window.__taps6 = 0; const st = window.__lab.stage, f = st.onAction; window.__onAct = f; st.onAction = function () { window.__taps6++; return f.apply(this, arguments); }; window.__lab.stage.say('o', '打完再翻。', { tone: 'owner', ms: 1600 }); });
    await sleep(900);
    const o3 = await sayNow(page, '.ds-say.owner');
    if (o3[0]) await page.touchscreen.tap(o3[0].x, o3[0].y);
    await sleep(300);
    const o4 = await sayNow(page, '.ds-say.owner'), acts = await page.evaluate(() => { const n = window.__taps6; window.__lab.stage.onAction = window.__onAct; return n; });
    if (!o0.length || !o0[0].wait) w6.push('老闆那句不是等點的泡泡 ' + short(o0));
    if (!o1.length || o1[0].tx !== (o0[0] || {}).tx) w6.push(`老闆那句 ${QUIET / 1000} 秒後不見了`);
    if (o2.length) w6.push('點別的地方沒收');
    if (!o3.length || o4.length) w6.push('點泡泡沒收 ' + short([o3, o4]));
    if (acts) w6.push('點泡泡那一下點到舞台了（' + acts + '）');
    const nightTxt = `來客畫面老闆「${(o0[0] || {}).tx}」等點 ${!!(o0[0] && o0[0].wait)}、${QUIET / 1000} 秒後還在 ${o1.length === 1}、點別處收 ${!o2.length}；第二句點泡泡收 ${o3.length === 1 && !o4.length}（舞台動作 ${acts}）`;
    // ---- 進對決：客人的開場白等點；8 秒不點＝還在、老闆那句色背還沒出來；點客人的泡泡 → 換老闆說；老闆那句 8 秒還在；丟第一手才收
    if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); }
    await jsClick(page, '[data-a=go]');
    const okD = await duelReady(page, 30000);
    await page.waitForFunction(() => !!document.querySelector('.ds-say:not(.owner):not(.chat)'), null, { timeout: 6000 }).catch(() => {});
    await sleep(300);
    const g0 = await sayNow(page, '.ds-say:not(.owner):not(.chat)');
    await sleep(QUIET);
    const g1 = await sayNow(page, '.ds-say:not(.owner):not(.chat)'), v1 = await sayNow(page, '.ds-say.owner.v7s');
    if (g1[0]) await page.touchscreen.tap(g1[0].x, g1[0].y);
    await sleep(300);
    const g2 = await sayNow(page, '.ds-say:not(.owner):not(.chat)'), d2 = await dbg(page);
    const okV = await page.waitForFunction(() => !!document.querySelector('.ds-say.owner.v7s'), null, { timeout: 4000 }).then(() => true, () => false);
    const v2 = await sayNow(page, '.ds-say.owner.v7s');
    await sleep(QUIET);
    const v3 = await sayNow(page, '.ds-say.owner.v7s');
    // 打開一張、丟出去
    await tapSel(page, '.dl-p .tile:not(.gone):not(.rest) .cvw'); await sleep(400);
    const v4 = await sayNow(page, '.ds-say.owner.v7s');
    await tapSel(page, '.dl .pop .ab.top'); await sleep(600);
    const v5 = await sayNow(page, '.ds-say.owner.v7s');
    const seenV = await page.evaluate(() => !!(JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}).v7backs);
    if (!okD) w6.push('沒進對決');
    if (!g0.length || !g0[0].wait) w6.push('客人的開場白不是等點的泡泡 ' + short(g0));
    if (!g1.length || g1[0].tx !== (g0[0] || {}).tx) w6.push(`客人的開場白 ${QUIET / 1000} 秒後不見了`);
    if (v1.length) w6.push('客人那句還沒點掉，老闆就蓋過去了');
    if (g2.length) w6.push('點客人的泡泡沒收');
    if (d2.n !== 1 || d2.sel != null || d2.phase !== 'choose') w6.push('點泡泡動到盤面 ' + short(d2));
    if (!okV || !v2.length) w6.push('客人那句點掉之後老闆沒說色背那句');
    if (!v3.length) w6.push(`老闆那句色背 ${QUIET / 1000} 秒後不見了`);
    if (!v4.length) w6.push('打開一張牌，老闆那句就收了');
    if (v5.length || !seenV) w6.push(`丟第一手之後 老闆那句還在 ${v5.length}、記看過 ${seenV}`);
    record('F6e', size, !w6.length, `${w6.join('；') || 'ok'}；${nightTxt}；對決開場客人「${(g0[0] || {}).tx}」等點 ${!!(g0[0] && g0[0].wait)}、${QUIET / 1000} 秒後還在 ${g1.length === 1}、這時老闆還沒開口 ${!v1.length}；點掉 → 老闆「${(v2[0] || {}).tx}」、${QUIET / 1000} 秒後還在 ${v3.length === 1}、開一張牌還在 ${v4.length === 1}、丟第一手收掉 ${!v5.length}`);
    if (page._errors.length) record('F6e console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('F6e', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ================================================================== 六：老闆的一句話改用吐司出的那一顆 F6g（戰利品列第一次那句；375 寬放不進泡泡＝吐司、390 寬＝泡泡；都等點）
async function runLoot(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    const q = QQ('');
    await openTitle(page, q);
    await seedRun(page, { v7: '1', runNo: 2, ace: 'hall', ownAces: ['hall'], pos: 2, seedKey: '20261107', hp: 30, maxHp: 30, atk: 2, def: 1, level: 2, autoNext: true,
      seen: Object.assign({ night: true, apexPick: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true, v7backs: true, firstLoot: false }, Object.fromEntries(TIPS.map(k => [k, true]))) });
    await openTitle(page, q);
    await jsClick(page, '[data-a=cont]');
    await waitScreen(page, 'night', 20000);
    await sleep(1200);
    if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); }
    await jsClick(page, '[data-a=go]');
    const okD = await duelReady(page, 30000);
    await page.evaluate(() => window.__lab.forceWin());
    const okR = await waitScreen(page, 'reward', 20000).then(() => true, () => false);
    const said = await page.waitForFunction(() => window.__lab.save.seen.firstLoot, null, { timeout: 12000 }).then(() => true, () => false);
    // 那一句的字：上場制開著的一趟換成另一句（content 裡兩句 firstLoot）；比到第一個要代入的地方，兩句都認
    const want6 = await page.evaluate(() => { const out = []; const walk = o => { if (!o || typeof o !== 'object') return; for (const k in o) { if (k === 'firstLoot' && typeof o[k] === 'string') out.push(o[k].split('$')[0].split('{')[0]); else walk(o[k]); } }; walk(window.DipLabContent); return out; });
    const L = () => page.evaluate(t => {
      const vis = e => e.getClientRects().length > 0;
      const pick = e => { const r = e.getBoundingClientRect(), af = getComputedStyle(e, e.classList.contains('lb-toast') ? '::after' : '::before'); return { tx: e.textContent.slice(0, 16), cls: e.className, x: r.left + r.width / 2, y: r.top + r.height / 2, nx: af.content, pe: getComputedStyle(e).pointerEvents, l: Math.round(r.left), r: Math.round(r.right), vw: innerWidth }; };
      const hit = e => t.some(x => e.textContent.indexOf(x) === 0);
      const toast = [...document.querySelectorAll('.lb-toast:not(.out)')].filter(e => vis(e) && hit(e)).map(pick);
      const bub = [...document.querySelectorAll('.ds-say.owner')].filter(e => vis(e) && hit(e)).map(pick);
      return { toast, bub, screen: window.__lab.screen(), sheet: !!document.querySelector('.lb-sheet.reward') };
    }, want6);
    await sleep(1700);                                   // 泡泡放不進去 → 最慢 1.4 秒那一次量才改成吐司
    const a = await L();
    await sleep(QUIET);
    const b = await L();
    const it = (b.toast[0] || b.bub[0]);
    if (SHOTS && w === 375) { await page.addStyleTag({ content: '.lb-toast.tapx::after,.ds-say.wait::before{animation:none!important;opacity:1!important}' }); await sleep(120); await shot(page, 'loot-say-wait.png'); }
    if (it) await page.touchscreen.tap(it.x, it.y);
    await sleep(700);
    const c = await L();
    const w6 = [];
    if (!okD || !okR) w6.push(`沒到戰利品列（對決 ${okD}、reward ${okR}）`);
    if (!said) w6.push('老闆第一次那句沒說');
    if (a.toast.length + a.bub.length !== 1) w6.push('那一句不是剛好一顆 ' + short(a));
    const a0 = a.toast[0] || a.bub[0];
    if (a0 && !/(^|\s)(tapx|wait)(\s|$)/.test(a0.cls)) w6.push('那一句不是等點的 ' + short(a0));
    if (a0 && (a0.pe !== 'auto' || !/▼/.test(a0.nx))) w6.push('那一句點不到或沒有 ▼ ' + short(a0));
    if (a0 && (a0.l < 0 || a0.r > a0.vw)) w6.push('那一句超出畫面 ' + short(a0));
    if (b.toast.length + b.bub.length !== 1) w6.push(`${QUIET / 1000} 秒後不見了 ` + short(b));
    if (c.toast.length + c.bub.length !== 0) w6.push('點了沒收 ' + short(c));
    if (c.screen !== 'reward' || !c.sheet) w6.push('點那一句動到戰利品列 ' + short({ screen: c.screen, sheet: c.sheet }));
    record('F6g', size, !w6.length, `${w6.join('；') || 'ok'}；戰利品列老闆第一次那句「${a0 && a0.tx}…」用${a.toast.length ? '吐司' : '泡泡'}（${a0 && a0.cls}）、▼ ${a0 && a0.nx}、${QUIET / 1000} 秒不點還在 ${b.toast.length + b.bub.length === 1}、點它 → 收 ${c.toast.length + c.bub.length === 0}、戰利品列還在 ${c.sheet}`);
    if (page._errors.length) record('F6g console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('F6g', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ================================================================== 六：對決裡的小說明框 F6h（按發燒配件；不自己消失、不擋操作、點別處才收）
async function runPop(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await bootLab(page, { ace: 'hall', enemy: 'copycat', seed: 2, relics: ['monitor', 'diamond', 'rack'] });
    const P = () => page.evaluate(() => { const p = document.querySelector('.dl .dl-pop'); return { on: !!p && !p.hidden, tx: p && !p.hidden ? p.textContent.slice(0, 24) : '', pe: p ? getComputedStyle(p).pointerEvents : null }; });
    const okT = await tapSel(page, '.dl .relics .rl[data-relic="monitor"]');
    await sleep(300);
    const a = await P();
    await sleep(QUIET);
    const b = await P(), d0 = await dbg(page);
    await tapSel(page, '.dl-p .tiles .tile .cvw');                 // 點一張手牌：說明框收掉，那張也照常打開
    await sleep(400);
    const c = await P(), d1 = await dbg(page);
    const w6 = [];
    if (!okT || !a.on || !a.tx) w6.push('按發燒配件沒有說明框 ' + short(a));
    if (a.pe !== 'none') w6.push('說明框會吃點擊（' + a.pe + '）');
    if (!b.on || b.tx !== a.tx) w6.push(`${QUIET / 1000} 秒後說明框不見了 ` + short(b));
    if (c.on) w6.push('點別處沒收');
    if (d1.sel == null) w6.push('點手牌那一下只收了說明框、牌沒打開 ' + short(d1));
    if (d1.n !== d0.n || d1.phase !== 'choose') w6.push('點那一下動到盤面 ' + short([d0, d1]));
    record('F6h', size, !w6.length, `${w6.join('；') || 'ok'}；按發燒配件 → 說明框「${a.tx}…」（pointer-events ${a.pe}）、${QUIET / 1000} 秒不點還在 ${b.on}；點一張手牌 → 說明框收 ${!c.on}、那張照常打開（第 ${d1.sel} 格）`);
    if (page._errors.length) record('F6h console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('F6h', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ================================================================== main
const browser = await launch();
try {
  for (const [w, h] of SIZES) {
    if (want('F3')) await runF3(browser, w, h);
    if (want('F4') || want('F6b') || want('F6c')) await runPrologue(browser, w, h);
    if (want('F6a') || want('F6x')) await runVeil(browser, w, h);
    if (want('F6d')) await runTips(browser, w, h);
    if (want('F6e')) await runSay(browser, w, h);
    if (want('F6f')) await runStamp(browser, w, h);
    if (want('F6g')) await runLoot(browser, w, h);
    if (want('F6h')) await runPop(browser, w, h);
  }
} finally { await browser.close(); }
const bad = results.filter(r => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} PASS`);
process.exit(bad.length ? 1 : 0);
