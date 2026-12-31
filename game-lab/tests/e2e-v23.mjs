// v185 iPhone 對決玩到一半凍住、回來店面全黑；v186 只重畫有動的地方、底下那排掉出畫面、連點關不掉（店主 2026-12-28「玩到一半變這樣」「我回去看變這樣」）：送 GPU 的量、畫布被清空自己重畫、揭曉卡住自己跳過
// LAB_BASE=… LAB_SIZES=393x671 node tests/e2e-v23.mjs　V23_ONLY=1,2…
import { launch, newPage, openTitle, Q, jsClick, waitScreen, seedRun, sleep } from './e2e-lib.mjs';
const SZ = (process.env.LAB_SIZES || '393x671,375x548').split(',').map(s => s.split('x').map(Number)), ONLY = process.env.V23_ONLY ? process.env.V23_ONLY.split(',').map(Number) : null, want = n => !ONLY || ONLY.includes(n);
const R = []; const rec = (n, sz, ok, d) => { R.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + ` V23-${n} ${sz} ` + JSON.stringify(d).slice(0, 900)); };
const b = await launch();
// 記住每一張畫布；數直接送 GPU 的方塊（willReadFrequently 的那些在一般記憶體，不算）
const HOOK = () => {
  const P = CanvasRenderingContext2D.prototype, f = P.fillRect; window.__gpu = 0; P.fillRect = function () { if (this.__s === undefined) this.__s = !!this.getContextAttributes().willReadFrequently; if (!this.__s) window.__gpu++; return f.apply(this, arguments); };
  const ce = document.createElement; window.__cv = []; document.createElement = function (t) { const e = ce.apply(document, arguments); if (String(t).toLowerCase() === 'canvas') window.__cv.push(new WeakRef(e)); return e; };
  window.__wipe = all => { let n = 0; for (const w of window.__cv) { const c = w.deref(); if (!c || !c.width || c.isConnected) continue; const g = c.getContext('2d'); if (!all && g.getContextAttributes().willReadFrequently) continue; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.restore(); n++; } return n; };
  // 看得到的店面有幾成是「什麼都沒有」的底色
  window.__dark = async b64 => { const v = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()), q = document.createElement('canvas'); q.width = 40; q.height = 40; const g = q.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 34 && d[i + 1] < 26 && d[i + 2] < 20) n++; return Math.round(n / 16); };
};
async function start(W, H, fight, noImg) {
  const { ctx, page } = await newPage(b, W, H, { v9: '1', v16: '1', v17: '1', hints: '0', mu: '1' }); page.setDefaultTimeout(12000); if (noImg) await page.route(/^https:/, r => r.request().resourceType() === 'image' ? r.abort() : r.continue()); await ctx.addInitScript(HOOK);
  const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await openTitle(page, Q('')); await seedRun(page, { v7: '1', v9: '1', ace: 'hall', runNo: 3, autoNext: false, seedKey: 'v23', pos: 3, money: 4000, seen: { night: true, glass: true, guide: true, binHint: true, lotAll: true, lotHint: true, deckIn: true } });
  await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(1200);
  if (fight) {
    await jsClick(page, '[data-a=go]'); await waitScreen(page, 'pre'); await sleep(900); await page.evaluate(() => { const u = document.querySelector('[data-a=up]'); u && u.click(); });
    for (let i = 0; i < 14 && await page.evaluate(() => window.__lab.screen()) !== 'duel'; i++) { await jsClick(page, '[data-a=fight]'); await page.evaluate(() => { const d = document.querySelector('.lb-dq'); d && d.click(); }); await sleep(350); }
    for (let i = 0; i < 40; i++) { const s = await dbg(page); if (s && s.phase === 'choose' && !s.busy && !s.held) break; await page.evaluate(() => { const d = document.querySelector('.lb-dq'); d && d.click(); }); await sleep(250); }
    await sleep(500);
  }
  return { ctx, page, errs };
}
const dbg = page => page.evaluate(() => { const d = window.__lab.screen() === 'duel' && window.DipLabDuel.debug(); return d ? { n: d.n, phase: d.phase, busy: d.busy, held: d.held, hold: d.hold, rv: d.rv, log: d.log.slice(-30) } : null; });
// 出第 slot 張；prep＝出之前先改（在頁面裡跑）
async function throw1(page, slot) {
  const t = await page.evaluate(s => { const r = [...document.querySelectorAll('.dl .tile .cvw')][s].getBoundingClientRect(); return [r.left + 8, r.top + r.height / 2]; }, slot); await page.mouse.click(...t); await sleep(650);
  const o = await page.evaluate(() => { const q = [...document.querySelectorAll('.v9o button')].filter(b => /播|出/.test(b.textContent) && !b.disabled)[0], r = q && q.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; }); if (!o) return false; await page.mouse.click(...o); return true;
}
for (const [W, H] of SZ) {
  const sz = W + 'x' + H, jobs = []; const item = (n, fn) => { if (want(n)) jobs.push(fn().catch(e => rec(n, sz, false, String(e).slice(0, 300)))); };
  // 1 出一張的那一秒送 GPU 的方塊不到 8,000 個（改之前 5 萬多）；揭曉照常走到停住那一格
  item(1, async () => {
    const { ctx, page, errs } = await start(W, H, true); const idle = await page.evaluate(async () => { const a = window.__gpu; await new Promise(r => setTimeout(r, 1000)); return window.__gpu - a; }), o = await throw1(page, 0), a = await page.evaluate(() => window.__gpu); await sleep(1000); const n = await page.evaluate(() => window.__gpu) - a; await sleep(2600); const d = await dbg(page);
    rec(1, sz, o && n > 0 && n < 8000 && idle < 6000 && d.hold && !errs.length, { idle, n, hold: d.hold, ms: d.rv && d.rv.ms, errs }); await ctx.close();
  });
  // 2 店裡、對決：GPU 上的畫布全被清空 → 3 秒內自己畫回來；切走再回來也會重畫（連一般記憶體那些都清掉）
  item(2, async () => {
    const { ctx, page, errs } = await start(W, H, true), D = async () => { const r = await page.evaluate(() => { const q = window.__lab.stage.host.getBoundingClientRect(); return { x: q.x, y: q.y, width: q.width, height: q.height }; }), s = await page.screenshot({ clip: r }); return page.evaluate(x => window.__dark(x), s.toString('base64')); }, d0 = await D(), w = await page.evaluate(() => window.__wipe(false)); await sleep(250); const d1 = await D(); await sleep(2600); const d2 = await D();
    const vis = h => page.evaluate(h => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    await vis(true); await sleep(300); const w2 = await page.evaluate(() => window.__wipe(true)); await vis(false); await sleep(500); const d3 = await D(), rv = await page.evaluate(() => window.__lab.stage.shop.cacheInfo().revived), log = await page.evaluate(() => sessionStorage.getItem('dipGameLab_try.err') || '');
    rec(2, sz, w > 0 && Math.abs(d2 - d0) < 6 && Math.abs(d3 - d0) < 6 && rv === 2 && !errs.length, { d0, d1, d2, d3, w, w2, rv, log: log.slice(0, 120), errs }); await ctx.close();
  });
  // 3 揭曉演到一半被暫停、又沒有視窗開著（沒人會放開）：8 秒內自己走到停住那一格，點一下照樣換下一手
  item(3, async () => {
    const { ctx, page, errs } = await start(W, H, true), n0 = (await dbg(page)).n, o = await throw1(page, 0); await sleep(150); await page.evaluate(() => window.DipLabDuel.hold(true)); await sleep(3000); const a = await dbg(page); await sleep(5200); const d = await dbg(page);
    await page.mouse.click(W / 2, H * .62); await sleep(1600); const e = await dbg(page);
    rec(3, sz, o && !a.hold && a.held === 1 && d.hold && !d.held && d.log.some(x => /^rv:watchdog/.test(x)) && (!e || e.phase === 'choose' && e.n === n0 + 1) && !errs.length, { a: [a.hold, a.held], d: [d.hold, d.held], n: [n0, e && e.n, e && e.phase], errs }); await ctx.close();
  });
  // 4 看穿他（他說的跟他出的不同色、被你剋中，王牌翻到 B 面；店主「好像在看穿的時候容易bug」）：連著看穿兩手，都走到停住那一格、換得了手
  item(4, async () => {
    const { ctx, page, errs } = await start(W, H, true), out = [];
    for (let i = 0; i < 2; i++) {
      const p = await page.evaluate(() => { const D = window.__lab.run.duel, E = window.DipLabEngine, B = { c: 'h', h: 'o', o: 'c' }, t = D.plan.attr, my = Object.keys(B).find(k => B[k] === t); D.p.hp = D.p.maxHp = 40; D.e.hp = D.e.maxHp = 40; const c = D.p.hand[0]; ['c', 'o', 'h'].forEach(k => { c[k] = k === my ? 5 : 1; }); D.plan.hint.attr = ['c', 'o', 'h'].find(k => k !== t && k !== my) || t; D.plan.hint.not = null; D.plan.bluff = true; try { window.DipLabDuel.rerender(); } catch (_) {} return [t, my, D.plan.hint.attr]; });
      await sleep(300); const o = await throw1(page, 0); await sleep(3800); const d = await dbg(page), tx = await page.evaluate(() => (document.querySelector('.dl .callout') || {}).innerText || ''); await page.mouse.click(W / 2, H * .62); await sleep(1700); const e = await dbg(page); out.push({ p, o, hold: d.hold, ms: d.rv && d.rv.ms, tag: d.rv && d.rv.tag, stamp: d.rv && d.rv.stamp, saw: /看穿/.test(tx), next: e && e.phase }); await page.evaluate(() => { const q = document.querySelector('.lb-dq'); q && q.click(); }); await sleep(400);
    }
    rec(4, sz, out.every(x => x.o && x.hold && x.tag && !x.stamp && x.saw && x.next === 'choose') && !errs.length, { out, errs }); await ctx.close();
  });
  // 5 只重畫有動的地方（v186）：同一刻跟整張重畫比，一個像素都不能差；平常重畫的量不到整張的三成（外站的封面擋掉，不然瀏覽器不准讀像素）
  item(5, async () => {
    const { ctx, page, errs } = await start(W, H, false, true), bad = []; let n = 0;
    const chk = async (k, gap) => { for (let i = 0; i < k; i++) { await sleep(gap); const r = await page.evaluate(() => window.__lab.stage.shop.paintCheck()); n += r.n >= 0; if (r.n) bad.push(r); } };
    await chk(10, 260); const p = await page.evaluate(async () => { const S = window.__lab.stage.shop, a = Object.assign({}, S.cacheInfo().paint); await new Promise(r => setTimeout(r, 4000)); const b = S.cacheInfo().paint; return (b.px - a.px) / (b.all - a.all); });
    // 只有看得到的那一張被清掉：3 秒內自己補回來
    await page.evaluate(() => { const c = document.querySelector('canvas.ds-canvas'), g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.restore(); }); await sleep(2900); const h = await page.evaluate(() => { const c = document.querySelector('canvas.ds-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) k++; return k; });
    rec(5, sz, n === 10 && !bad.length && p < .3 && h === 0 && !errs.length, { n, bad: bad.slice(0, 3), 重畫: +p.toFixed(3), 沒補回來: h, errs }); await ctx.close();
  });
  // 6 之一 關箱子、鏡頭還沒回來又開一箱：底下那排（對手、背包）不准掉到畫面外；之二 唱片資訊：一直快點「關閉」也關得掉（以前隔不到 0.35 秒的連點永遠不算）
  item(6, async () => {
    const { ctx, page, errs } = await start(W, H, false), low = () => page.evaluate(() => Math.round(document.querySelector('.nmini').getBoundingClientRect().bottom)), b0 = await low(), out = [];
    const bin = i => page.evaluate(i => { const p = window.__lab.stage.shop.hotPoints().filter(p => /^bin:/.test(p.id))[i], c = document.querySelector('canvas.ds-canvas').getBoundingClientRect(); return [c.left + p.x, c.top + p.y]; }, i), p0 = await bin(0);
    await page.mouse.click(...p0); await sleep(60); await page.evaluate(() => window.__lab.stage.shop.floorExt(293)); for (const t of [400, 500, 900]) { await sleep(t); out.push(await low()); }
    await jsClick(page, '[data-a=close]'); await sleep(1200); out.push(await low());
    await page.mouse.click(30, 16); await sleep(80); await page.evaluate(() => { const r = window.__lab.run; window.DipLabCardInfo.open(r.bag[0], {}); }); const t0 = Date.now(); let ms = null;
    for (let i = 0; i < 24; i++) { const q = await page.evaluate(() => { const e = document.querySelector('#ciClose'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (!q) { ms = Date.now() - t0; break; } await page.mouse.click(...q); await sleep(130); }
    rec(6, sz, out.every(x => x <= b0 + 1) && ms != null && ms < 3000 && !errs.length, { b0, out, 關閉: ms, errs }); await ctx.close();
  });
  await Promise.all(jobs);
}
await b.close(); console.log(`${R.filter(Boolean).length}/${R.length} ${R.every(Boolean) && R.length ? 'PASS' : 'FAIL'}`); process.exit(R.every(Boolean) && R.length ? 0 : 1);
