// v162（dev/v21/SPEC.md）：店面重排、唱盤台地毯、沙發區（留下來的人坐著）、七吋單曲轉架、工作檯、扭蛋機
// LAB_BASE=… LAB_SIZES=393x671 node tests/e2e-v21.mjs　V21_ONLY=1,2…
import { launch, newPage, openTitle, Q, SEED, jsClick, waitScreen, seedRun, sleep, tapReady } from './e2e-lib.mjs';
const SZ = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640,393x671').split(',').map(s => s.split('x').map(Number)), ONLY = process.env.V21_ONLY ? process.env.V21_ONLY.split(',').map(Number) : null, want = n => !ONLY || ONLY.includes(n);
const R = []; const rec = (n, sz, ok, d) => { R.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + ` V21-${n} ${sz} ` + JSON.stringify(d).slice(0, 700)); };
const SEEN = { night: true, glass: true, guide: true, binHint: true, lotAll: true, lotHint: true, deckIn: true };
const b = await launch();
async function shop(W, H, patch, pos) {
  const { ctx, page } = await newPage(b, W, H, { v9: '1', v16: '1', v17: '1', hints: '0' }); page.setDefaultTimeout(12000); const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await openTitle(page, Q('')); await seedRun(page, { v7: '1', v9: '1', ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: pos || 8, money: 9250, seen: SEEN });
  if (patch) await page.evaluate(p => { const s = JSON.parse(localStorage.dipGameLab_v1); new Function('r', 'E', 'C', 's', p)(s.run, window.DipLabEngine, window.DipLabContent, s); localStorage.dipGameLab_v1 = JSON.stringify(s); }, patch);
  await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(1500); return { ctx, page, errs };
}
const saved = page => page.evaluate(() => JSON.parse(localStorage.dipGameLab_v1));
// 真的用手指點店裡的東西（點熱點中間、看不到就算沒過）
const spot = (page, id) => page.evaluate(id => { const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), q = sh.hotPoints().find(z => z.id === id); if (!q) return null; const x = hb.left + q.x, y = hb.top + q.y; return document.elementFromPoint(x, y) === sh.canvas ? [x, y] : null; }, id);
// 有人剛好走過去、泡泡剛好蓋著：等他走開再點（最多 4 秒）
const open = async (page, id) => { let p = null; for (let i = 0; i < 20 && !(p = await spot(page, id)); i++) await sleep(200); if (!p) return false; await page.mouse.click(...p); try { await page.waitForSelector('.lb-sheet.ev17', { timeout: 4000 }); } catch (e) { return false; } await sleep(450); return true; };
// 面板：整塊在畫面裡、不用捲、沒有小於 12px 的字、沒有字被切掉、店裡那一樣看得到（不被面板蓋住）
const fit = (page, id) => page.evaluate(id => {
  const s = document.querySelector('.lb-sheet.ev17'); if (!s) return ['沒有面板']; const bad = [], q = s.getBoundingClientRect(); if (q.bottom > innerHeight + 1 || q.top < 0) bad.push('出畫面'); if (s.scrollHeight > s.clientHeight + 1) bad.push('要捲 ' + s.scrollHeight + '>' + s.clientHeight);
  s.querySelectorAll('.e17 *, .e16 *').forEach(x => { if (x.closest('.lb-cv, .lb-cd, .v9m')) return; if ([...x.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) { const f = parseFloat(getComputedStyle(x).fontSize); if (f < 12) bad.push(f + 'px ' + x.textContent.slice(0, 10)); if (getComputedStyle(x).display !== 'inline' && x.scrollWidth > x.clientWidth + 1 && !x.closest('.e17-row, .rw')) bad.push('切字 ' + x.className + ' ' + x.textContent.slice(0, 12)); } });
  const S = window.__lab.stage.shop, h = S.hotspots().find(z => z.id === id), v = S.view(), c = S.canvas.getBoundingClientRect(); if (h) { const t = c.y + (h.rect[1] - v.y) * v.scale, b0 = c.y + (h.rect[1] + h.rect[3] - v.y) * v.scale, mid = (t + b0) / 2; if (mid > q.top || mid < 0) bad.push('店裡那一樣被蓋住 ' + Math.round(mid) + '>' + Math.round(q.top)); }
  return bad; }, id);
const x = async page => { await page.locator('.lb-sheet.ev17 [data-ev=back], .lb-sheet.ev17 [data-ev=no], .lb-sheet.ev17 .x').first().click(); await sleep(500); };
for (const [W, H] of SZ) {
  const sz = W + 'x' + H, jobs = []; const item = (n, fn) => { if (want(n)) jobs.push(fn().catch(e => rec(n, sz, false, String(e).slice(0, 300)))); };
  // 1 轉架：三張、買一張扣錢、下一場的籤在開打前畫面、同一場不能再買；重新整理還在
  item(1, async () => {
    const { ctx, page, errs } = await shop(W, H), o = await open(page, 'x21-rack'), f = await fit(page, 'x21-rack'), m = (await saved(page)).run.money, n = await page.locator('[data-sel]').count(); await page.locator('[data-sel="1"]').click(); await sleep(150); await page.locator('[data-ev=go]').click(); await sleep(500);
    const f2 = await fit(page, 'x21-rack'), s = (await saved(page)).run; await page.locator('.lb-sheet.ev17 .lb-btn').last().click(); await sleep(500); await open(page, 'x21-rack'); const no = await page.locator('[data-sel]:not([disabled])').count(), here = await page.locator('.here').count(); await x(page);
    await tapReady(page, '[data-a=go]'); await waitScreen(page, 'pre'); await sleep(700); const t = await page.evaluate(() => document.querySelector('#app, body').innerText), name = await page.evaluate(k => window.DipLabContent.v21.ui.rack.fx[k][0], s.nx17.sg.k);
    rec(1, sz, o && n === 3 && !f.length && !f2.length && s.money < m && s.sg21.got.join() === '1' && no === 0 && here === 1 && t.includes(name) && !errs.length, { o, n, f, f2, m: [m, s.money], sg: s.nx17.sg, no, here, name, pre: t.includes(name), errs }); await ctx.close();
  });
  // 壓平會壓壞（v184）：先在一份拷貝上試哪一張會壓好、哪一張會壓壞（結果是定好的，不會重抽）
  const flatIds = page => page.evaluate(() => { const r = JSON.parse(localStorage.dipGameLab_v1).run, E = window.DipLabEngine, C = window.DipLabContent, o = {}; for (const id of E.benchOf(r, C).flat.ids) { const z = JSON.parse(JSON.stringify(r)), x = E.choose(z, C, { type: 'x21', w: 'flat', id }).effects.find(y => y.x21 === 'flat'), k = x.bust ? 'bust' : 'ok'; if (!o[k]) o[k] = id; } return o; });
  // 2 工作檯：換內袋、壓平，各一次；鏡頭看得到工作檯；洗唱片走到這裡
  item(2, async () => {
    const { ctx, page, errs } = await shop(W, H, 'r.bag.slice(0,3).forEach(function(id){r.cond.c[id].h=2;});'), bad = [], o = await open(page, 'x21-bench'); bad.push(...await fit(page, 'x21-bench'));
    for (const k of ['sleeve', 'flat']) { if (k === 'flat') await open(page, 'x21-bench'); await page.locator(`[data-bn=${k}]`).click(); await sleep(500); await (k === 'flat' ? page.locator(`[data-pick="${(await flatIds(page)).ok}"]`) : page.locator('[data-pick]').first()).click(); await sleep(450); bad.push(...(await fit(page, 'x21-bench')).map(q => k + ' ' + q)); await page.locator('[data-ev=go]').click(); await sleep(k === 'flat' ? 1600 : 500); await page.locator('.lb-sheet.ev17 .lb-btn').last().click(); await sleep(500); }
    const s = (await saved(page)).run; await open(page, 'x21-bench'); const dis = await page.evaluate(() => [...document.querySelectorAll('[data-bn]')].map(q => q.dataset.bn + (q.disabled ? 0 : 1)).join()); await page.locator('[data-bn=wash]').click(); await sleep(2600);
    const w = await page.evaluate(() => { const q = document.querySelector('.ec-wash'), p = window.__lab.stage.pos('p'); return [!!q, p && Math.round(p.x), p && Math.round(p.y)]; });
    rec(2, sz, o && !bad.length && s.bn21.sleeve === 1 && s.bn21.flat === 1 && Object.values(s.slv17 || {}).includes(2) && Object.values(s.tag || {}).includes('mint') && dis === 'wash1,sleeve0,flat0' && w[0] && Math.abs(w[1] - 206) < 4 && !errs.length, { o, bad, bn: s.bn21, dis, w, errs }); await ctx.close();
  });
  // 10 壓平壓壞（店主 2026-12-28「工作台的平整 可能會把唱片壓壞減損片況值」）：挑之前寫越舊越容易、挑了寫多險跟壞了變哪一級；壓壞＝付錢、降一級、沒有平整、下一場照用；重新整理還是一樣
  item(10, async () => {
    const { ctx, page, errs } = await shop(W, H, 'r.bag.forEach(function(id,i){E.condOf(r,id);r.cond.c[id]={h:2+i%5,w:0};});'), id = (await flatIds(page)).bust, h0 = (await saved(page)).run.cond.c[id].h, m = (await saved(page)).run.money, o = await open(page, 'x21-bench'), U = await page.evaluate(() => window.DipLabContent.v21.ui.bench), tx = () => page.evaluate(() => document.querySelector('.lb-sheet.ev17').innerText);
    await page.locator('[data-bn=flat]').click(); await sleep(450); const t0 = await tx(), n = await page.evaluate(() => [document.querySelectorAll('[data-pick]').length, document.querySelectorAll('[data-pick] .e21-g0 .cnd').length]), bad = await fit(page, 'x21-bench');
    await page.locator(`[data-pick="${id}"]`).click(); await sleep(400); const t1 = await tx(); bad.push(...await fit(page, 'x21-bench')); await page.locator('[data-ev=go]').click(); await sleep(250); const t2 = await tx(); await sleep(1500); const t3 = await tx(); bad.push(...await fit(page, 'x21-bench')); const s = (await saved(page)).run;
    rec(10, sz, o && id && !bad.length && t0.includes(U.rule) && n[0] > 1 && n[0] === n[1] && U.risk.some(q => t1.includes(q)) && t1.includes(U.drop) && t2.includes(U.going) && !t2.includes(U.bust) && t3.includes(U.bust) && s.cond.c[id].h === h0 - 1 && s.money === m - 500 && !(s.tag || {})[id] && !((s.nx17 || {}).hold || []).includes(id) && !errs.length, { o, id, h: [h0, s.cond.c[id].h], bad, n, t1: t1.slice(-60), t3: t3.slice(0, 60), errs }); await ctx.close();
  });
  // 3 扭蛋：三次、衣服進衣櫃、穿上、衣櫃那頁看得到；第四次轉不了
  item(3, async () => {
    const { ctx, page, errs } = await shop(W, H, 's.closet={got:{},arts:[]};'), o = await open(page, 'x21-caps'), bad = await fit(page, 'x21-caps'); let worn = null; const got = [];
    for (let i = 0; i < 3; i++) { await page.locator('[data-ev=go]').click(); await sleep(1900); bad.push(...(await fit(page, 'x21-caps')).map(q => i + ' ' + q)); got.push(await page.locator('.e21-g .x b').innerText()); if (!worn && await page.locator('[data-ev=wear21]').count()) { await page.locator('[data-ev=wear21]').click(); await sleep(250); worn = await page.locator('[data-ev=wear21]').innerText(); } }
    const off = await page.locator('[data-ev=go]').isDisabled(), s = await saved(page), caps = Object.keys(s.closet.got).filter(k => /^cap/.test(k)); await x(page); await page.mouse.click(...await spot(page, 'x20-mirror')); await page.waitForSelector('.ce'); await sleep(500);
    const c = await page.evaluate(() => [document.querySelectorAll('.ce-got[data-got^=cap]').length, document.querySelectorAll('.ce-got[data-got^=cap]:not([disabled])').length, document.querySelectorAll('.ce-got.on[data-got^=cap]').length]);
    rec(3, sz, o && !bad.length && off && s.run.cp21.n === 3 && caps.length >= 1 && worn && c[0] === 12 && c[1] === caps.length && c[2] >= 1 && !errs.length, { o, bad, got, worn, off, caps, c, errs }); await ctx.close();
  });
  // 4 留下來的人平常在店裡各待各的（四位都在、彼此不疊）、過一陣子有人換地方；唱盤台上有泡泡｜6 開打前就走過來圍在對戰區，不擋兩個對決的人（v166）
  const until = (p, f, a, ms) => p.waitForFunction(f, a, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const P = page => page.evaluate(() => { const s = window.__lab.stage; return ['s0', 's1', 's2', 's3', 'p', 'f'].map(k => { const q = s.pos(k); return q && !q.hidden ? [Math.round(q.x), Math.round(q.y)] : null; }); });
  const STAY = "var L=['copycat','already','needle','critic'].slice(0,r.idx); r.decor17={sofa:1,lamp:1,neon:1}; r.stay17={r:r.round,L:L.map(function(id,i){return {id:id,pos:r.pos-L.length+i,k:E.STAY_K[id],st:0};})};";
  item(4, async () => {
    const { ctx, page, errs } = await shop(W, H, STAY, 10), a = await P(page), S4 = a.slice(0, 4), ok = S4.every(q => q) && S4.every((q, i) => S4.every((z, j) => i === j || Math.abs(q[0] - z[0]) >= 26 || Math.abs(q[1] - z[1]) >= 30)), moved = await until(page, b => { const s = window.__lab.stage; return ['s0', 's1', 's2', 's3'].some((k, i) => { const q = s.pos(k); return q && b[i] && Math.hypot(q.x - b[i][0], q.y - b[i][1]) > 12; }); }, S4, 25000), bub = await spot(page, 'x20-bub');
    if (bub) await page.mouse.click(...bub); await sleep(1200); const go = await page.evaluate(() => window.__lab.screen());
    rec(4, sz, ok && !!moved && !!bub && go !== 'night' && !errs.length, { a, moved: !!moved, bub, go, errs }); await ctx.close();
  });
  item(6, async () => {
    const { ctx, page, errs } = await shop(W, H, STAY, 9), a = await P(page); await page.mouse.click(...await spot(page, 'x20-bub')); await waitScreen(page, 'pre'); await tapReady(page, '[data-a=fight]'); await waitScreen(page, 'duel'); await sleep(4000); if (process.env.V21_SHOT) await page.screenshot({ path: process.env.V21_SHOT + sz + '.png' });
    const d = await P(page), W3 = d.slice(0, 3).filter(Boolean); rec(6, sz, a.slice(0, 3).every(q => q) && W3.length >= (H < 600 ? 2 : 3) && W3.every(q => q[1] >= 340 && d.slice(4).every(z => z && Math.hypot(q[0] - z[0], q[1] - z[1]) > 20)) && !errs.length, { a, d, errs }); await ctx.close();
  });
  // 7 盆栽搬到沙發旁邊：水滴點得到、澆得到水、點盆出特寫小卡（整張在畫面裡）；五朵全開點它＝分株確認單，兩顆鈕按得到
  item(7, async () => {
    const { ctx, page, errs } = await shop(W, H, STAY + "r.ev16={pos:r.pos,L:[],h:[]};", 9), pl = () => page.evaluate(() => { const L = window.__lab.plant, p = L.save(), e = document.querySelector('.pl-pop'), q = e && e.getBoundingClientRect(); return { w: p && p.w, st: p && p.st, pop: !!L.pop(), r: q && [q.left, q.top, q.right, q.bottom].map(Math.round) }; });
    await page.evaluate(() => window.__lab.plant.set({ st: 2, g: 0, w: 0 })); await sleep(600); const d = await spot(page, 'plant-drop'); if (d) await page.mouse.click(...d); await sleep(1500); const a = await pl(); await page.mouse.click(W - 40, 60); await sleep(5200);
    const q = await spot(page, 'plant'); if (q) await page.mouse.click(...q); await sleep(600); const c = await pl(), inn = r => r && r[0] >= 0 && r[1] >= 0 && r[2] <= W && r[3] <= H; await page.mouse.click(W - 40, 60); await sleep(400);
    await page.evaluate(() => window.__lab.plant.set({ st: 5, g: 0, w: 0, buds: ['c', 'c', 'o', 'h', 'c'], col: 'c' })); await sleep(700); const z = await spot(page, 'plant'); if (z) await page.mouse.click(...z); await sleep(700); if (process.env.V21_SHOT) await page.screenshot({ path: process.env.V21_SHOT + sz + '-plant.png' });
    const y = await page.evaluate(() => ['plYes', 'plNo'].map(k => { const b = document.querySelector('[data-a=' + k + ']'); if (!b) return 0; const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b.contains(e) ? 1 : 0; }).join('')); if (y === '11') await page.locator('[data-a=plYes]').click(); await sleep(3200); const f = await pl();
    rec(7, sz, !!d && a.w === 3 && !!q && c.pop && inn(c.r) && !!z && y === '11' && f.st < 5 && !errs.length, { d, a, q, c, z, y, f, errs }); await ctx.close();
  });
  // 8 新進那箱（v164）：只冒一顆、跟別的泡泡一樣大、箱子上不再畫小紙包；點了＝打開那箱、第一格是盲選；錢不夠＝收掉；買一包＝收掉
  item(8, async () => {
    const { ctx, page, errs } = await shop(W, H, '', 9), st = () => page.evaluate(() => { const S = window.__lab.stage, L = S.bangState() ? S.bangState().list : [], b = L.filter(x => !x.off && x.action === 'bin:new'), h = S.shop.hotspots(), z = i => { const q = h.find(x => x.id === i); return q && q.rect.slice(2).join(); }, o = L.find(x => !x.off && x.pic && x.id !== 'bang-blind' && !x.man); const B = S.blindState(); return { n: b.length, pic: b[0] && b[0].pic, sz: z('bang-blind'), same: o ? z(o.id) : null, pack: !!(B && B.rect), has: !!B, bub: L.filter(x => !x.off).every((x, i, A) => A.every((y, j) => i === j || Math.abs(x.x - y.x) >= 20 || Math.abs(x.y - y.y) >= 24)) }; });
    await page.evaluate(() => { const r = window.__lab.run, C = window.DipLabContent, I = Object.keys(C.cards).filter(i => C.cards[i].pool && !r.bag.includes(i)).slice(0, 2); r.shop.blind = { pos: r.pos, packs: I.map(id => ({ id, price: 1500 })), bought: null }; }); await sleep(500);
    const a = await st(), m = await page.evaluate(() => { const r = window.__lab.run, m = r.money; r.money = 100; return m; }); await sleep(300); const z0 = await st(); await page.evaluate(m => { window.__lab.run.money = m; }, m); await sleep(300);
    const p = await spot(page, 'bang-blind'); if (p) await page.mouse.click(...p); await sleep(1500); const d = await page.evaluate(() => !!document.querySelector('[class*=ec-blind]')); if (process.env.V21_SHOT) await page.screenshot({ path: process.env.V21_SHOT + sz + '-blind.png' });
    await page.evaluate(() => { window.__lab.run.shop.blind.bought = 0; }); await page.evaluate(() => window.__lab.go('night')); await sleep(1500); const c = await st();
    rec(8, sz, a.n === 1 && a.pic === 'blind' && a.has && !a.pack && (!a.same || a.same === a.sz) && a.bub && z0.n === 0 && !!p && d && c.n === 0 && !errs.length, { a, 錢不夠: z0.n, p, d, 買了: c.n, errs }); await ctx.close();
  });
  // 9 店裡底下跟劇情畫面同一排唱片（v173）：背包每一張＋名盤都在、點封面＝唱片資訊、點「背包」＝背包；聲望、錢、配件在頂欄、不壓到「?」；店面還是整間看得到
  item(9, async () => {
    const { ctx, page, errs } = await shop(W, H, "r.money=12345; r.hp=5; r.relics=Object.keys(C.relics).filter(function(k){return C.relics[k]&&C.relics[k].name;}).slice(0,7); r.bag=Object.values(C.gifts).flat().concat(C.bargain.pool).filter(function(x,i,a){return a.indexOf(x)===i&&x!==r.aceId;}).slice(0,17);", 12);
    const a = await page.evaluate(() => { const q = (s, p) => [...(p || document).querySelectorAll(s)].filter(e => e.getClientRects().length), R = e => e.getBoundingClientRect(), r = window.__lab.run, top = document.getElementById('top'), hp = q('[data-a=help]', top)[0], T = q('.tt,.res21 .me,.res21 .money,.res21 .rl', top).concat(hp).map(R), st = q('.b21 .lb-strip')[0], al = q('.b21 .slot.filled');
      return { n: al.length, want: r.bag.length + 1, lab: (q('.b21 [data-a=bag]')[0] || {}).innerText, order: T.length === 5 && T.every((x, i) => !i || x.left >= T[i - 1].right - 1), cut: q('.res21 .rl').some(e => e.scrollWidth > e.clientWidth + 1), bottom: !!st && Math.abs(R(st).bottom - R(document.getElementById('app')).bottom) <= 1, tiny: q('.res21 *,.b21 *').filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length, stage: Math.round(R(document.querySelector('.lb-night')).top) }; });
    await page.locator('.b21 .slot.ace').click(); const info = await page.waitForSelector('#cardInfoMask', { timeout: 3000 }).then(() => true, () => false); await page.evaluate(() => document.querySelector('#ciClose').click()); await sleep(500);
    await page.locator('.b21 .bag.lab').click(); const bag = await page.waitForSelector('.lb-sheet.bag', { timeout: 3000 }).then(() => true, () => false); await page.evaluate(() => window.__lab.go('night')); await sleep(1200);
    await page.locator('.res21 .rl').click(); const rl = await page.waitForSelector('.lb-sheet', { timeout: 3000 }).then(() => true, () => false);
    rec(9, sz, a.n === a.want && /背包/.test(a.lab) && a.order && !a.cut && a.bottom && !a.tiny && info && bag && rl && !errs.length, { a, info, bag, rl, errs }); await ctx.close();
  });
  // 5 改版前的一趟（沒有 v17）：三樣都不能點、店照樣開得起來
  item(5, async () => {
    const { ctx, page, errs } = await newPage(b, W, H, { v9: '1', v16: '1', v17: '0', hints: '0' }).then(async ({ ctx, page }) => { const errs = []; page.on('pageerror', e => errs.push(String(e))); await openTitle(page, Q('&v17=0')); await seedRun(page, { v7: '1', v9: '1', ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: 8, money: 9250, seen: SEEN, v17: false }); await openTitle(page, Q('&v17=0')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(1000); return { ctx, page, errs }; });
    const h = await page.evaluate(() => [!!window.__lab.run.v17, window.__lab.stage.shop.hotspots().filter(q => /^x21/.test(q.id)).length]); rec(5, sz, !h[0] && h[1] === 0 && !errs.length, { h, errs }); await ctx.close();
  });
  await Promise.all(jobs);
}
await b.close(); console.log(`${R.filter(Boolean).length}/${R.length} ${R.every(Boolean) && R.length ? 'PASS' : 'FAIL'}`); process.exit(R.every(Boolean) && R.length ? 0 : 1);
