// game-lab/tests/e2e-gear.mjs：v6 第 4 段 新發燒配件（C.gear2；店主 11-28 第 5 條、12-01「朝 debuff 想」）的畫面 e2e。設計 scratchpad v6/s4/design.md B-5、試玩面板節。
//   需要靜態伺服器：cd dip-vinyl-shop && python3 -m http.server 8765
//   LAB_BASE=http://localhost:8790 node game-lab/tests/e2e-gear.mjs
//   環境變數（見 e2e-lib.mjs）：LAB_BASE／LAB_URL；LAB_SIZES（這支預設 390x664,375x548）；GEAR_ONLY＝只跑這幾項（例 1,3）；LAB_SHOTS＝截圖放哪（預設 系統暫存/e2e-gear-shots）
//
//   1 開場 debuff（菁英 critic；真空管＋放大鏡＋碳纖維刷）：view.g2Start 三件、他的聲望 −3（上限不動）、浮字「他的聲望 −3」、拿牌演出（cutfx 蓋「被拿掉」、條閃紅）、
//     第 1 手結果行最前面三句（真空管：他 −1／放大鏡：他 −2／碳纖維刷：他 −1 張）、第 2 手不再寫；一般客人（copycat）只有真空管生效；?apex=0（7 星王牌）也照演
//   2 監聽喇叭：他第一次唬人那手（setNext 照提示反著出）他封面蓋紅章「唬」、結果行「監聽喇叭：拆穿 −2」、一場一次
//   3 鑽石唱針：他剋中你那手結果行「鑽石唱針：被剋多 2」紅字（.ns.cost）
//   4 說明框：對決點配件圖示＝說明＋灰字（監聽喇叭「削弱對手」、鑽石唱針「有代價」；唱片架進度照這一趟的 run，測試對決沒有＝不寫）；包包的配件清單同樣灰字＋削弱類小紅點＋唱片架進度
//   5 菁英獎勵：打贏菁英（force KO）領獎框至少一件新配件（rewardTwo：抽到的都是舊的才補一件）、削弱類小紅點；挑新的削弱類＝老闆說一次「這件開打就整他，不用按。」（save.seen.tip_gearDebuff）
//   6 唱片架：已贏 4 位、打贏這位＝吐司「唱片架：聲望上限 +1」（有回聲望＝同一顆後面接「・聲望 +n」）、上限 +1、g2rackHp 1；配件清單進度「再贏 5 位（已加 1／3）」
//   7 退回開關 ?gear2=0：存檔身上的新配件讀檔就拿掉、測試對決帶新配件不生效（沒有 g2Start）、試玩面板沒有新配件那幾顆
//   9 市集器材行：新配件在攤位裡（器材行兩件；換幾個市集直到看到新的）、圖示是像素圖（不是退回的一個字）、說明照現行
//   8 試玩面板（?try=1）：乾淨存檔按「品相放大鏡：直接開打」→ 菁英、帶著它、開場 −2；同一頁再按一次（連按）也到位；洗碟機（手牌一張聽膩）、三件組合、說明框、菁英獎勵
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { launch, newPage, openTitle, Q, SIZES, record, results, sleep, seedRun, jsClick, waitScreen, duelReady, tapAt, watchSay } from './e2e-lib.mjs';

const require0 = createRequire(import.meta.url);
const ONLY = process.env.GEAR_ONLY ? new Set(process.env.GEAR_ONLY.split(',').map(s => s.trim())) : null;
const want = k => !ONLY || ONLY.has(String(k));
const SHOTS = process.env.LAB_SHOTS || path.join(os.tmpdir(), 'e2e-gear-shots');
fs.mkdirSync(SHOTS, { recursive: true });
const C = (page, fn, a) => page.evaluate(fn, a);
const errs = page => (page._errors || []).filter(e => !/favicon|Failed to load resource/.test(e));
const track = page => { page._errors = page._errors || []; };
const SQ = (extra = '') => Q('&fast=1' + extra);
const RELIC_NAMES = Object.fromEntries(Object.entries(require0('../content.js').relics).map(([k, v]) => [k, v.name]));
const window_name = id => RELIC_NAMES[id] || id;
const U2 = page => C(page, () => Object.assign({}, window.DipLabContent.gear2.ui, { relics: window.DipLabContent.relics, assist: window.DipLabContent.assist.ui, coach: window.DipLabContent.coachTips || {} }));
async function shot(page, name) { try { await page.screenshot({ path: path.join(SHOTS, name) }); } catch (_) {} }
async function watchToasts(page) {
  await page.evaluate(() => { window.__toasts = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('lb-toast')) window.__toasts.push(n.textContent); }))).observe(document.getElementById('app'), { childList: true }); });
}
// 對決的浮字、拿牌演出、「唬」章、結果行紅字：出現過就記（MutationObserver）
async function watchDuel(page) {
  await page.evaluate(() => {
    const W = window.__g2w = { fl: [], cut: null, stamp: [], cost: [] };
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
      if (!n.classList) return;
      if (n.classList.contains('fl')) W.fl.push(n.textContent);
      if (n.classList.contains('cutfx') && !W.cut) W.cut = { cc: n.querySelectorAll('.cc').length, st: [...n.querySelectorAll('.cc b')].map(b => b.textContent), red: document.querySelectorAll('.dl .pile .bars i.cut').length };
      if (n.classList.contains('g2st')) { const r = n.getBoundingClientRect(); W.stamp.push({ t: n.textContent, inView: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 }); }
      if (n.querySelectorAll) n.querySelectorAll('.ns.cost').forEach(x => W.cost.push(x.textContent.replace(/・$/, '')));
    }))).observe(document.body, { subtree: true, childList: true });
  });
}
const lab = (page, o) => C(page, o => window.__lab.duelLab.start(o), o).then(() => duelReady(page));
const dview = page => C(page, () => { const d = window.DipLabDuel.debug(); return { n: d.n, v: { eHp: d.view.eHp, eMax: d.view.eMax, pile: (d.view.pile | 0) + (d.view.eHandN | 0), g2Start: d.view.g2Start || null, cut: d.view.eCutIds || null }, log: d.log.filter(x => /^g2:/.test(x)), notes: (d.last || { ct: {} }).ct.notes || null, pileTx: (document.querySelector('.dl .pile small') || {}).textContent || '' }; });
// 出一張（第一個合法的）＝這手結束
async function playOne(page) {
  const pl = await C(page, () => {
    const E = window.DipLabEngine, d = window.__lab.rawDuel();
    for (let i = 0; i < d.p.hand.length; i++) for (const a of ['c', 'o', 'h']) if (d.p.hand[i] && E.isLegal(d, { i, attr: a })) return { i, a };
    return null;
  });
  if (!pl) return false;
  await C(page, pl => window.DipLabDuel.api().play({ i: pl.i, attr: pl.a }), pl);
  await duelReady(page, 15000); await sleep(300); return true;
}
// 他下一手照提示反著出（唬人）：hint one＝出別色、half＝出 not 那色；回 true＝排好了
const forceBluff = page => C(page, () => {
  const d = window.__lab.rawDuel(), h = d.plan && d.plan.hint; if (!h) return false;
  const k = h.kind || 'one', H = d.e.hand;
  for (let i = 0; i < H.length; i++) for (const a of ['c', 'o', 'h']) {
    const c = H[i]; if (!c || (c[a] | 0) < 1) continue;
    if ((k === 'one' && a !== h.attr) || (k === 'half' && a === h.not)) { window.__lab.duelLab.setNext({ i, attr: a }); return true; }
  }
  return false;
});
// 他剋中你：你出手牌最低星那張的某一色 X，他出剋 X 那色裡星最大那張（o 剋 c、c 剋 h、h 剋 o）
const BEAT = { c: 'o', h: 'c', o: 'h' };
async function playCountered(page) {
  const pl = await C(page, BEAT => {
    const E = window.DipLabEngine, d = window.__lab.rawDuel(); let best = null;
    for (let i = 0; i < d.p.hand.length; i++) for (const a of ['c', 'o', 'h']) {
      const c = d.p.hand[i]; if (!c || c.ace || !E.isLegal(d, { i, attr: a })) continue;
      const b = BEAT[a]; let ej = -1, es = -1;
      d.e.hand.forEach((x, j) => { if (x && (x[b] | 0) > es) { es = x[b] | 0; ej = j; } });
      if (ej < 0) continue;
      const gap = es - (c[a] | 0);
      if (!best || gap > best.gap) best = { i, a, ej, b, gap };
    }
    if (!best) return null;
    window.__lab.duelLab.setNext({ i: best.ej, attr: best.b });
    return best;
  }, BEAT);
  if (!pl) return null;
  await C(page, pl => window.DipLabDuel.api().play({ i: pl.i, attr: pl.a }), pl);
  await duelReady(page, 15000); await sleep(300);
  return pl;
}

async function runSize(browser, w, h) {
  const size = `${w}x${h}`;

  // 1 開場 debuff
  if (want(1)) {
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await openTitle(page, SQ());
      const u = await U2(page);
      await watchDuel(page);
      await lab(page, { ace: 'hall', enemy: 'critic', seed: 3, relics: ['tube', 'loupe', 'brush'] }); await sleep(2400);
      const a = await dview(page), W1 = await C(page, () => JSON.parse(JSON.stringify(window.__g2w)));
      await shot(page, `g1-start-${size}.png`);
      await playOne(page); const b = await dview(page);
      await playOne(page); const c = await dview(page);
      const want3 = [u.relics.tube.note, u.relics.loupe.note, u.relics.brush.note];
      // 一般客人：只有真空管
      await C(page, () => { window.__g2w.fl = []; window.__g2w.cut = null; });
      await lab(page, { ace: 'hall', enemy: 'copycat', seed: 3, relics: ['tube', 'loupe', 'brush'] }); await sleep(1800);
      const d = await dview(page), W2 = await C(page, () => JSON.parse(JSON.stringify(window.__g2w)));
      const ok1 = a.v.g2Start && a.v.g2Start.length === 3 && a.v.eHp === a.v.eMax - 3 && (a.v.cut || []).length === 1 &&
        a.log.includes('g2:start:tube,loupe,brush') && a.log.includes('g2:hp:3') && W1.fl.includes(u.hpCut.replace('{n}', 3)) &&
        W1.cut && W1.cut.cc === 1 && W1.cut.st.every(s => s === u.assist.cut) && W1.cut.red >= 1 &&
        JSON.stringify((b.notes || []).slice(0, 3)) === JSON.stringify(want3) && !(c.notes || []).some(x => want3.includes(x)) &&
        d.v.g2Start && d.v.g2Start.length === 1 && d.v.g2Start[0].relic === 'tube' && d.v.eHp === d.v.eMax - 1 && !W2.cut && W2.fl.includes(u.hpCut.replace('{n}', 1));
      record('G1 開場 debuff', size, ok1 && !errs(page).length, `菁英：${JSON.stringify(a)} 浮字 ${JSON.stringify(W1.fl)} 拿牌 ${JSON.stringify(W1.cut)}；第 1 手結果行 ${JSON.stringify(b.notes)}；第 2 手 ${JSON.stringify(c.notes)}；` +
        `一般客人 ${JSON.stringify(d.v)} 浮字 ${JSON.stringify(W2.fl)}；錯誤 ${errs(page).length}`);
    } catch (e) { record('G1 開場 debuff', size, false, 'error ' + e.message); }
    await ctx.close();
    // ?apex=0（7 星王牌、沒有輔助牌）：拿牌照樣演
    const { ctx: ctx2, page: p2 } = await newPage(browser, w, h); track(p2);
    try {
      await openTitle(p2, SQ('&apex=0'));
      await watchDuel(p2);
      await lab(p2, { ace: 'pearl', enemy: 'label', seed: 5, relics: ['brush'] }); await sleep(2200);
      const a = await dview(p2), W1 = await C(p2, () => JSON.parse(JSON.stringify(window.__g2w)));
      record('G1 ?apex=0 拿牌', size, a.v.g2Start && a.v.g2Start[0].relic === 'brush' && (a.v.cut || []).length === 1 && W1.cut && W1.cut.cc === 1 && !errs(p2).length, `${JSON.stringify(a)} ${JSON.stringify(W1.cut)}；錯誤 ${errs(p2).length}`);
    } catch (e) { record('G1 ?apex=0 拿牌', size, false, 'error ' + e.message); }
    await ctx2.close();
  }

  // 2 監聽喇叭
  if (want(2)) {
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await openTitle(page, SQ());
      const u = await U2(page);
      let got = null, notes = [], stamps = [], hands = 0;
      for (let seed = 1; seed <= 6 && !got; seed++) {
        await lab(page, { ace: 'hall', enemy: 'copycat', seed, relics: ['monitor'] }); await sleep(500);
        await watchDuel(page);
        for (let k = 0; k < 4; k++) {
          const fb = await forceBluff(page); if (!fb) { await playOne(page); continue; }
          await playOne(page); hands++;
          const dv = await dview(page);
          if ((dv.notes || []).includes(u.relics.monitor.note)) { got = dv; break; }
        }
      }
      stamps = await C(page, () => window.__g2w.stamp.slice());
      await shot(page, `g2-monitor-${size}.png`);
      // 同一場再唬一次：不再扣
      let again = false;
      for (let k = 0; k < 2; k++) { if (!(await forceBluff(page))) break; await playOne(page); const dv = await dview(page); if ((dv.notes || []).includes(u.relics.monitor.note)) again = true; }
      const st2 = await C(page, () => window.__g2w.stamp.length);
      record('G2 監聽喇叭', size, !!got && stamps.length === 1 && stamps[0].t === u.stampBluff && stamps[0].inView && !again && st2 === 1 && !errs(page).length,
        `拆穿那手結果行 ${JSON.stringify(got && got.notes)}；章 ${JSON.stringify(stamps)}；同一場再唬不再扣 ${!again}（章共 ${st2}）；錯誤 ${errs(page).length}`);
    } catch (e) { record('G2 監聽喇叭', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 3 鑽石唱針（代價紅字）
  if (want(3)) {
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await openTitle(page, SQ());
      const u = await U2(page);
      let hit = null;
      for (let seed = 1; seed <= 6 && !hit; seed++) {
        await lab(page, { ace: 'hall', enemy: 'needle', seed, relics: ['diamond'] }); await sleep(400);
        await watchDuel(page);
        for (let k = 0; k < 3 && !hit; k++) {
          const pl = await playCountered(page); if (!pl) break;
          const dv = await dview(page);
          if ((dv.notes || []).includes(u.relics.diamond.note2)) hit = { notes: dv.notes, cost: await C(page, () => window.__g2w.cost.slice()) };
        }
      }
      await shot(page, `g3-diamond-${size}.png`);
      record('G3 鑽石唱針紅字', size, !!hit && hit.cost.includes(u.relics.diamond.note2) && !errs(page).length, `${JSON.stringify(hit)}；錯誤 ${errs(page).length}`);
    } catch (e) { record('G3 鑽石唱針紅字', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 4 說明框（對決、包包配件清單）
  if (want(4)) {
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await openTitle(page, SQ());
      const u = await U2(page);
      await lab(page, { ace: 'hall', enemy: 'copycat', seed: 2, relics: ['monitor', 'diamond', 'rack'] }); await sleep(500);
      const pop = async id => { await tapAt(page, `.dl .relics .rl[data-relic="${id}"]`); await sleep(250); return C(page, () => { const p = document.querySelector('.dl .dl-pop'); const r = p.getBoundingClientRect(); return { t: p.hidden ? '' : p.textContent, g: [...p.querySelectorAll('.g2t')].map(x => x.textContent), inView: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 }; }); };
      const pm = await pop('monitor'), pd = await pop('diamond'), pr = await pop('rack');
      await shot(page, `g4-pop-${size}.png`);
      // 包包的配件清單：來客畫面點配件條
      await seedRun(page, { idx: 1, relics: ['monitor', 'rack', 'dustcover'] });
      await openTitle(page, SQ());
      await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(900);
      await jsClick(page, '[data-a=relics]'); await sleep(500);
      const sh = await C(page, () => { const s = document.querySelector('.lb-sheet.relics'); if (!s) return null; return [...s.querySelectorAll('.lb-relic')].map(b => ({ nm: (b.querySelector('.nm') || {}).textContent, g: [...b.querySelectorAll('.g2t')].map(x => x.textContent), dot: !!b.querySelector('.g2dot') })); });
      await shot(page, `g4-sheet-${size}.png`);
      const rl = u.rackLeft.replace('{n}', 5).replace('{k}', 0).replace('{max}', 3);
      const ok4 = pm.g.join() === u.tagDebuff && pm.t.includes(u.relics.monitor.desc) && pm.inView && pd.g.join() === u.tagCost && !pr.g.length &&
        sh && sh.length === 3 && sh[0].g.join() === u.tagDebuff && sh[0].dot && sh[1].g.join() === rl && !sh[1].dot && !sh[2].g.length && !sh[2].dot;
      record('G4 說明框', size, ok4 && !errs(page).length, `對決 監聽喇叭 ${JSON.stringify(pm)}、鑽石 ${JSON.stringify(pd.g)}、唱片架 ${JSON.stringify(pr.g)}；配件清單 ${JSON.stringify(sh)}；錯誤 ${errs(page).length}`);
    } catch (e) { record('G4 說明框', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 5 菁英獎勵（rewardTwo、小紅點、老闆小提示）
  if (want(5)) {
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await openTitle(page, SQ());
      const u = await U2(page);
      await seedRun(page, { idx: 3, relics: ['dustcover'] });   // 第 4 位＝菁英
      await openTitle(page, SQ());
      await watchSay(page); await watchToasts(page);
      await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(900);
      const cls = await C(page, () => window.DipLabEngine.classAt(window.__lab.run.pos));
      await jsClick(page, '[data-a=go]'); await duelReady(page); await sleep(300);
      await C(page, () => window.__lab.force({ kind: 'counter', toE: 99, toP: 0 }));
      await playOne(page).catch(() => {});
      await C(page, () => window.__lab.force(null));
      await page.waitForFunction(() => window.__lab.screen() === 'reward', null, { timeout: 20000 }).catch(() => {});
      await page.waitForSelector('[data-r]', { timeout: 12000 }).catch(() => {});
      await sleep(900);
      const rw = await C(page, () => ({ ids: [...document.querySelectorAll('[data-r]')].map(b => ({ id: b.dataset.r, dot: !!b.querySelector('.g2dot'), g2: (window.DipLabContent.relics[b.dataset.r] || {}).g2 || null })), pend: (window.__lab.run.pending || {}).relics || null }));
      await shot(page, `g5-reward-${size}.png`);
      const nw = rw.ids.find(x => x.g2 === 'debuff');
      if (nw) { await tapAt(page, `[data-r="${nw.id}"]`); }
      await sleep(2600);
      const after = await C(page, () => ({ relics: window.__lab.run.relics.slice(), seen: !!window.__lab.save.seen.tip_gearDebuff, said: (window.__said || []).map(x => x.t), toasts: window.__toasts.slice() }));
      const tip = u.tip, saidTip = after.said.includes(tip) || after.toasts.includes(tip);
      const ok5 = cls === 'elite' && rw.ids.length >= 1 && !!nw && rw.ids.every(x => x.dot === (x.g2 === 'debuff')) && after.relics.includes(nw.id) && after.seen && saidTip;
      record('G5 菁英獎勵', size, ok5 && !errs(page).length, `第 ${cls} 位；領獎框 ${JSON.stringify(rw)}；挑 ${nw && nw.id} → ${JSON.stringify(after)}；錯誤 ${errs(page).length}`);
    } catch (e) { record('G5 菁英獎勵', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 6 唱片架
  if (want(6)) {
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await openTitle(page, SQ());
      const u = await U2(page);
      await seedRun(page, { idx: 1, relics: ['rack'] });
      await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.run.g2rack = 4; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });
      await openTitle(page, SQ());
      await watchToasts(page);
      await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(900);
      const m0 = await C(page, () => window.__lab.run.maxHp);
      await jsClick(page, '[data-a=go]'); await duelReady(page); await sleep(300);
      await C(page, () => window.__lab.force({ kind: 'counter', toE: 99, toP: 0 }));
      await playOne(page).catch(() => {});
      await C(page, () => window.__lab.force(null));
      await page.waitForFunction(() => ['reward', 'night'].includes(window.__lab.screen()), null, { timeout: 20000 }).catch(() => {});
      await sleep(1800);
      const a = await C(page, () => ({ scr: window.__lab.screen(), maxHp: window.__lab.run.maxHp, k: window.__lab.run.g2rackHp | 0, wins: window.__lab.run.g2rack | 0, toasts: window.__toasts.slice() }));
      record('G6 唱片架', size, a.toasts.some(t => t === u.rackUp || t.startsWith(u.rackUp + '・')) && a.maxHp === m0 + 1 && a.k === 1 && a.wins === 5 && !errs(page).length, `上限 ${m0}→${a.maxHp}、${JSON.stringify(a)}；錯誤 ${errs(page).length}`);
    } catch (e) { record('G6 唱片架', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 7 退回開關 ?gear2=0
  if (want(7)) {
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await openTitle(page, SQ('&gear2=0'));
      await seedRun(page, { idx: 1, relics: ['dustcover'] });
      await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.run.relics = ['monitor', 'dustcover']; s.relics = ['monitor', 'dustcover']; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });
      await openTitle(page, SQ('&gear2=0'));
      await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(700);
      const r0 = await C(page, () => ({ on: window.DipLabContent.gear2.on, relics: window.__lab.run.relics.slice() }));
      await lab(page, { ace: 'hall', enemy: 'critic', seed: 3, relics: ['tube', 'loupe'] }); await sleep(800);
      const dv = await dview(page);
      // 試玩面板（?try=1&gear2=0）：第 4 段那節沒有新配件的鈕
      await openTitle(page, SQ('&gear2=0&try=1'));
      await jsClick(page, '.lb-try-chip'); await sleep(300);
      const tk = await C(page, () => ({ g2: document.querySelectorAll('.lb-try [data-t^="g2:"]').length, combo: !!document.querySelector('.lb-try [data-t=combo]'), tv: !!document.querySelector('.lb-try [data-t=tv]') }));
      record('G7 ?gear2=0', size, r0.on === false && JSON.stringify(r0.relics) === '["dustcover"]' && !dv.v.g2Start && dv.v.eHp === dv.v.eMax && tk.g2 === 0 && !tk.combo && tk.tv && !errs(page).length,
        `${JSON.stringify(r0)}；對決 ${JSON.stringify(dv.v)}；試玩面板 ${JSON.stringify(tk)}；錯誤 ${errs(page).length}`);
    } catch (e) { record('G7 ?gear2=0', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 9 市集器材行
  if (want(9)) {
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await openTitle(page, SQ());
      await seedRun(page, { idx: 0, autoNext: true });
      await openTitle(page, SQ());
      await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(800);
      let got = null, tried = [];
      for (const after of [15, 20, 25, 30, 35, 40, 45, 50]) {
        const ids = await C(page, after => {
          const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent;
          E.jumpTo(r, Cn, after + 1); E.stallSession(r, Cn);
          const p = r.pending; if (!p || p.mode !== 'market') return null;
          p.free = []; p.tiles = ['gear', 'snack', 'dig', 'fortune', 'doctor'];
          if (!(E.choose(r, Cn, { type: 'stallEnter', kind: 'gear' }) || {}).ok || !p.cur) return null;
          return (p.cur.relics || []).slice();
        }, after);
        tried.push(after + ':' + JSON.stringify(ids));
        if (ids && ids.length) {
          const g2 = await C(page, ids => ids.filter(id => (window.DipLabContent.relics[id] || {}).g2), ids);
          if (g2.length) { got = { after, ids, g2 }; break; }
        }
      }
      let rows = null;
      if (got) {
        await C(page, () => { window.__lab.money(20000); window.__lab.go('night'); });
        await page.waitForSelector('.lb-sheet.stall [data-relic]', { timeout: 8000 }).catch(() => {});
        await sleep(700);
        rows = await C(page, () => [...document.querySelectorAll('.lb-sheet.stall .st-rrow')].map(b => ({ id: (b.querySelector('[data-relic]') || { getAttribute: () => null }).getAttribute('data-relic'), pix: !!(b.querySelector('.pix') && b.querySelector('.pix').children.length) && !b.querySelector('.lb-ri'),
          dot: !!b.querySelector('.g2dot'), g: [...b.querySelectorAll('.g2t')].map(x => x.textContent), tx: (b.querySelector('.nm') || {}).textContent || '' })));
        await shot(page, `g9-gear-${size}.png`);
      }
      const deb = id => ((require0('../content.js').relics[id] || {}).g2 === 'debuff');
      const ok9 = !!got && rows && rows.length === got.ids.length && rows.every(r => r.pix && r.tx === window_name(r.id) && r.dot === deb(r.id)) && got.g2.every(id => rows.some(r => r.id === id));
      record('G9 市集器材行', size, ok9 && !errs(page).length, `${JSON.stringify(got)}；攤位 ${JSON.stringify(rows)}；試過 ${tried.join(' ')}；錯誤 ${errs(page).length}`);
    } catch (e) { record('G9 市集器材行', size, false, 'error ' + e.message); }
    await ctx.close();
  }

  // 8 試玩面板（乾淨存檔、連按）
  if (want(8)) {
    const press = async (page, t) => { await C(page, () => { const c = document.querySelector('.lb-try-chip'); if (c) c.click(); }); await sleep(300); return C(page, t => { const b = document.querySelector('.lb-try [data-t="' + t + '"]'); if (!b) return false; b.click(); return true; }, t); };
    const until = async (page, fn, ms = 30000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { let x = null; try { x = await C(page, fn); } catch (_) { x = null; } if (x) return x; await sleep(400); } return null; };   // 乾淨存檔的試玩鈕會重新整理一次
    const duelState = () => { const L = window.__lab; if (!L || L.screen() !== 'duel' || !window.DipLabDuel.debug()) return null; const d = window.DipLabDuel.debug(), r = L.save.run; return { pos: r.pos, cls: window.DipLabEngine.classAt(r.pos), relics: r.relics.slice(), g2: d.view.g2Start || null, hand: d.view.hand ? d.view.hand.map(c => c && c.worn) : null }; };
    const cases = [['g2:loupe', s => s.cls === 'elite' && s.relics[0] === 'loupe' && s.g2 && s.g2.some(x => x.relic === 'loupe')],
      ['g2:washer', s => s.relics[0] === 'washer' && (s.hand || []).some(x => (x | 0) > 0)],
      ['combo', (s, k) => k ? s.relics.slice(0, 3).join() === 'cabinet,rack,preamp' : s.relics.slice(0, 3).join() === 'monitor,tube,loupe' && s.cls === 'elite'],   // 每按一次換一組
      ['rew', s => s.cls === 'elite']];
    for (const [t, chk] of cases) {
      const { ctx, page } = await newPage(browser, w, h); track(page);
      try {
        await page.goto(SQ('&try=1&crowd=1'), { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.lb-try-chip', { timeout: 15000 }); await sleep(900);
        const b1 = await press(page, t), s1 = await until(page, duelState);
        // 連按：回來客畫面再按一次
        await C(page, () => window.__lab.jump(window.__lab.save.run.pos)); await sleep(1200);
        const b2 = await press(page, t), s2 = await until(page, duelState);
        if (t === 'g2:loupe') await shot(page, `g8-try-loupe-${size}.png`);
        record('G8 試玩 ' + t, size, b1 && b2 && s1 && chk(s1, 0) && s2 && chk(s2, 1) && !errs(page).length, `乾淨存檔 ${JSON.stringify(s1)}；連按 ${JSON.stringify(s2)}；錯誤 ${errs(page).length}` + (errs(page).length ? ' ' + errs(page).slice(0, 2).join(' | ') : ''));
      } catch (e) { record('G8 試玩 ' + t, size, false, 'error ' + e.message); }
      await ctx.close();
    }
    // 說明框（不用開打）
    const { ctx, page } = await newPage(browser, w, h); track(page);
    try {
      await page.goto(SQ('&try=1'), { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.lb-try-chip', { timeout: 15000 }); await sleep(900);
      const b = await press(page, 'box'); await sleep(500);
      const sh = await C(page, () => { const s = document.querySelector('.lb-sheet.relics'); return s ? { n: s.querySelectorAll('.lb-relic').length, dots: s.querySelectorAll('.g2dot').length, g: s.querySelectorAll('.g2t').length, h: (s.querySelector('h3') || {}).textContent } : null; });
      await shot(page, `g8-try-box-${size}.png`);
      record('G8 試玩 說明框', size, b && sh && sh.n === 11 && sh.dots === 6 && sh.g >= 7 && !errs(page).length, `${JSON.stringify(sh)}；錯誤 ${errs(page).length}`);
    } catch (e) { record('G8 試玩 說明框', size, false, 'error ' + e.message); }
    await ctx.close();
  }
}

const browser = await launch();
const sizes = process.env.LAB_SIZES ? SIZES : [[390, 664], [375, 548]];
for (const [w, h] of sizes) await runSize(browser, w, h);
await browser.close();
const bad = results.filter(r => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} 過；截圖 ${SHOTS}`);
process.exit(bad.length ? 1 : 0);
