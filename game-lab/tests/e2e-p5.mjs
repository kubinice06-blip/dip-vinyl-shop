// 開局五張自己挑（店主 2026-12-26「老闆送的就是在唱片櫃給玩家挑，而不是挑完後才自動補進包包」；ui.js pick5Flow）
//   P5_ONLY=1,2… 挑項；LAB_SIZES 挑尺寸。要帶 LAB_V9=1（newPage 這裡自己寫 v9:'1'）
import { Q, sleep, launch, openTitle, seedRun, jsClick, newPage, answerBargain } from './e2e-lib.mjs';
const SIZES = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640,393x671').split(',').map(s => s.split('x').map(Number));
const ONLY = (process.env.P5_ONLY || '').split(',').filter(Boolean).map(Number), want = n => !ONLY.length || ONLY.includes(n);
let pass = 0, fail = 0; const rec = (n, sz, ok, d) => { ok ? pass++ : fail++; console.log(`${ok ? '✓' : '✗'} #${n} ${sz} ${typeof d === 'string' ? d : JSON.stringify(d)}`); };
const S = '.lb-sheet.seeds.p5';
// 第二趟：唱片櫃裡 own 張（不含老闆送的），標題推門進來，走到挑五張那一頁（沒有那一頁＝走到店裡）
async function open(b, w, h, own, o = {}) {
  const { ctx, page } = await newPage(b, w, h, { v9: '1' }), er = []; page.on('pageerror', e => er.push(e.message)); page._er = er;
  await openTitle(page, Q('&debug=1&fast=1')); await seedRun(page, { v7: '1', v9: '1', ace: 'hall', runNo: 2 });
  await page.evaluate(([n, o]) => { const s = JSON.parse(localStorage.dipGameLab_v1), C = window.DipLabContent, E = window.DipLabEngine, G = ['hall', 'pearl', 'heresy'].flatMap(t => E.giftsOf(C, t));
    s.run = null; s.prologueDone = true; s.lastAce = 'hall'; s.runs = [{ seedKey: 'e2e', runNo: 1, ace: 'hall', result: 'lose', reached: 7, bestStreak: 3, taken: 5, wins: 6 }];
    Object.keys(s.shelf || {}).forEach(k => { if (!C.cards[k].tier) delete s.shelf[k]; });
    Object.assign(s, o.save || {}); localStorage.dipGameLab_v1 = JSON.stringify(s); }, [own, o]);
  await openTitle(page, Q('&debug=1&fast=1')); page._sent = [];
  await page.evaluate(n => { const C = window.DipLabContent, E = window.DipLabEngine, G = ['hall', 'pearl', 'heresy'].flatMap(t => E.giftsOf(C, t)); if (window.__lab.run) throw new Error('還有沒打完的一趟');
    if (n) window.__lab.own(Object.keys(C.cards).filter(id => E.canSeed(C, id) && !G.includes(id)).filter((x, i) => i % 41 === 5).slice(0, n), 'run'); }, own);
  await jsClick(page, '[data-a=quiet]');
  for (let i = 0; i < 80; i++) { if (await page.$(S + ' .lb-ct')) { await sleep(700); return { ctx, page, up: true }; } if (await night(page)) return { ctx, page, up: false }; await step(page); }
  return { ctx, page, up: null };
}
const night = page => page.evaluate(() => window.__lab.screen() === 'night' && !!window.__lab.run && !!document.querySelector('.lb-night [data-a=go]'));
async function step(page) { if (await answerBargain(page)) return sleep(250);
  if (await page.evaluate(() => { const b = document.querySelector('.lb-sheet.apxpick:not(.gone) [data-a=ok]'); if (b && !b.disabled) b.click(); return !!b; })) return sleep(600);   // 「帶哪一張？」（手上不只一張名盤才有，2026-12-30）
  const t = await page.evaluate(() => { const d = document.querySelector('.lb-dq'), t = d ? d.innerText : ''; if (d && d.querySelector('.nx.on')) d.click(); return t; }); if (t) (page._sent = page._sent || []).push(t); await sleep(250); }
const see = page => page.evaluate(S => { const s = document.querySelector(S); if (!s) return null; const U = window.DipLabContent.seeds.ui, f = s.querySelector('.foot').getBoundingClientRect(), R = e => e.getBoundingClientRect(), T = [...s.querySelectorAll('.lb-seeds .lb-ct')], sb = R(s);
  const small = [...s.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.offsetWidth && !e.closest('.lb-cv') && parseFloat(getComputedStyle(e).fontSize) < 11).map(e => e.className + ':' + getComputedStyle(e).fontSize);
  return { g: [...s.querySelectorAll('.p5g .lb-ct')].map(e => e.dataset.cid), o: [...s.querySelectorAll('.p5o .lb-ct')].map(e => e.dataset.cid), sel: T.filter(e => e.classList.contains('sel')).map(e => e.dataset.cid), no: T.filter(e => e.getAttribute('aria-disabled') === 'true').map(e => e.dataset.cid),
    tray: [...s.querySelectorAll('.p5c')].map(e => e.dataset.out || ''), cnt: s.querySelector('.cnt').textContent, sub: s.querySelector('.sdn').textContent, subH: s.querySelector('.sdn').offsetHeight, ok: [s.querySelector('[data-a=ok]').textContent, s.querySelector('[data-a=ok]').disabled], no2: s.querySelector('[data-a=none]').textContent,
    gr: Object.fromEntries(T.map(e => [e.dataset.cid, (e.querySelector('.cnd') || {}).textContent || ''])), cut: T.filter(e => !e.classList.contains('off') && R(e).bottom > f.top + 1).length, side: [...s.querySelectorAll('.lb-seeds,.p5s,.hd,.p5r,.stars,.foot .lb-btn')].filter(e => e.scrollWidth > e.clientWidth + 1 || R(e).right > sb.right + 1).map(e => e.className),
    small, foot: f.bottom <= innerHeight + 1, doc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight], scr: s.scrollHeight - s.clientHeight, that: s.innerText.includes('那張'), toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent), U }; }, S);
const tap = (page, ids) => page.evaluate(([S, ids]) => ids.forEach(id => document.querySelector(`${S} [data-pick="${CSS.escape(id)}"]`).click()), [S, ids]);
const ran = async page => { for (let i = 0; i < 80 && !(await night(page)); i++) await step(page); return page.evaluate(() => { const r = window.__lab.run, E = window.DipLabEngine; return r && { bag: r.bag.slice(0, 5), n: r.bag.length, seeds: r.seeds, gifts: r.gifts, gr: Object.fromEntries(r.bag.map(x => [x, E.condOf(r, x).g])), ace: r.ace }; }); };
const J = JSON.stringify, sorted = a => J(a.slice().sort());
const b = await launch();
for (const [w, h] of SIZES) { const sz = w + 'x' + h, go = async (n, own, o, fn) => { if (!want(n)) return; let c; try { c = await open(b, w, h, own, o); await fn(c.page, c.up); } catch (e) { rec(n, sz, false, '中斷：' + e.message.slice(0, 200)); } finally { if (c) await c.ctx.close(); } };
  // 1 老闆送的五張＋自己的收藏同一頁、整頁放得下、挑兩張老闆的＋三張自己的 → 背包就是這五張，片況跟那一頁寫的一樣
  await go(1, 5, {}, async (page, up) => {
    const a = await see(page), G = await page.evaluate(() => window.DipLabEngine.giftsOf(window.DipLabContent, 'hall'));
    rec(1, sz, up && sorted(a.g) === sorted(G) && a.o.length === 5 && !a.sel.length && a.cut === 0 && a.foot && a.doc.every(x => x <= 0) && !a.side.length && !a.small.length && !a.that && a.subH <= 20 && a.ok[1] && a.ok[0] === a.U.p5Left.replace('{n}', 5) && a.no2 === a.U.p5All && Object.values(a.gr).every(Boolean), { 送: a.g.length, 自己: a.o.length, 切到: a.cut, 超出: a.side, 小字: a.small, 捲: a.doc, 說明: a.sub, 鈕: a.ok });
    const pick = [a.g[4], a.o[0], a.o[1], a.g[2], a.o[2]]; await tap(page, pick); await sleep(200); const z = await see(page);
    rec(1, sz, J(z.tray) === J(pick) && z.cnt === '5／5' && !z.ok[1] && z.ok[0] === z.U.p5Go && z.no.length === 5, { 上面五格: z.tray.length, 張數: z.cnt, 鈕: z.ok, 不能再挑: z.no.length });
    await jsClick(page, S + ' [data-a=ok]'); const r = await ran(page), gone = a.g.filter(x => !pick.includes(x));
    rec(1, sz, r && sorted(r.bag) === sorted(pick) && sorted(r.seeds) === sorted([a.o[0], a.o[1], a.o[2]]) && sorted(r.gifts) === sorted([a.g[4], a.g[2]]) && r.n === 8 && pick.every(x => r.gr[x] === a.gr[x]) && gone.every(x => !r.bag.includes(x)) && !(page._sent || []).some(t => /也替你留著/.test(t)) && !page._er.length, r ? { 背包: r.n, 自己: r.seeds.length, 送: r.gifts.length, 片況: pick.map(x => a.gr[x] + '=' + r.gr[x]).join(' '), 錯: page._er } : '沒開成');
  });
  // 2 自己的第四張、第六張挑不進去（說一句）；點上面那格拿掉；補滿、連點不會清掉、重挑
  await go(2, 5, {}, async page => {
    const a = await see(page); await tap(page, a.o.slice(0, 4)); await sleep(150); const m = await see(page);
    await tap(page, [a.g[0], a.g[1], a.g[2]]); await sleep(150); const f = await see(page);
    await page.evaluate(S => document.querySelector(S + ' .p5c[data-out]').click(), S); await sleep(150); const o = await see(page);
    await jsClick(page, S + ' [data-a=none]'); await jsClick(page, S + ' [data-a=none]'); await sleep(200); const n = await see(page); await sleep(700); await jsClick(page, S + ' [data-a=none]'); await sleep(150); const c = await see(page);
    rec(2, sz, m.sel.length === 3 && m.toast.includes(m.U.p5OwnFull.replace('{max}', 3)) && m.no.length === 2 && f.sel.length === 5 && f.toast.includes(f.U.p5Full) && o.sel.length === 4 && !o.sel.includes(a.o[0]) && o.no2 === o.U.p5Fill && n.sel.length === 5 && n.no2 === n.U.p5Clear && c.sel.length === 0, { 自己最多: m.sel.length, 話: [m.toast, f.toast], 拿掉一格: o.sel.length, 補滿連點: n.sel.length, 重挑: c.sel.length });
  });
  // 3 一下就用老闆的五張
  await go(3, 3, {}, async page => { const a = await see(page); await jsClick(page, S + ' [data-a=none]'); const r = await ran(page); rec(3, sz, r && J(r.bag) === J(a.g) && !r.seeds.length && a.g.every(x => r.gr[x] === a.gr[x]), r ? { 背包: r.bag.length } : '沒開成'); });
  // 4 按住看唱片資訊，不算挑；點一下才算；鍵盤 Enter 也行
  await go(4, 3, {}, async page => { const a = await see(page), p = await page.evaluate(S => { const r = document.querySelector(S + ' .p5g .lb-cv').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, S);
    await page.mouse.move(...p); await page.mouse.down(); await sleep(650); await page.mouse.up(); await sleep(500); const inf = await page.evaluate(() => { const m = document.querySelector('#cardInfoMask'); return !!m && getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().width > 0 ? m.innerText.slice(0, 80) : ''; }), z = await see(page);
    await page.keyboard.press('Escape'); await sleep(500); await page.mouse.click(...p); await sleep(200); const y = await see(page); await page.evaluate(([S, id]) => document.querySelector(`${S} [data-pick="${CSS.escape(id)}"]`).focus(), [S, a.g[1]]); await page.keyboard.press('Enter'); await sleep(200); const k = await see(page);
    rec(4, sz, inf && !z.sel.length && J(y.sel) === J([a.g[0]]) && k.sel.length === 2, { 資訊: inf.replace(/\s+/g, ' ').slice(0, 40), 按住後: z.sel.length, 點一下: y.sel.length, Enter: k.sel.length }); });
  // 5 收藏很多：只有收藏那一區照顏色篩；標題列（五格＋張數）捲到底還看得到
  await go(5, 24, {}, async page => { const a = await see(page); await jsClick(page, S + ' [data-f=h]'); await sleep(250);
    const q = await page.evaluate(S => { const s = document.querySelector(S), v = [...s.querySelectorAll('.p5o .lb-ct')].filter(e => e.offsetWidth), g = [...s.querySelectorAll('.p5g .lb-ct')].filter(e => e.offsetWidth).length; const ft = s.querySelector('.foot').getBoundingClientRect().top, m = s.querySelector('.lb-more12.on'), low = v.filter(e => e.getBoundingClientRect().top > ft - 16).length; return { cue: m ? +m.textContent.replace(/\D/g, '') === low : true, 寫: m && m.textContent, g, n: v.length, ok: v.every(e => (' ' + e.dataset.ax + ' ').includes(' h ')) }; }, S); await jsClick(page, S + ' [data-f=all]');
    const t = await page.evaluate(S => { const s = document.querySelector(S); s.scrollTop = 9999; const r = s.querySelector('.p5s').getBoundingClientRect(), x = document.elementFromPoint(r.left + 10, r.top + 10), L = [...s.querySelectorAll('.p5o .lb-ct')].pop().getBoundingClientRect(), f = s.querySelector('.foot').getBoundingClientRect(); return { top: !!x && !!x.closest('.p5s'), last: L.bottom <= f.top + 1, y: s.scrollTop }; }, S); await sleep(100);
    rec(5, sz, a.o.length === 24 && q.g === 5 && q.cue && q.n > 0 && q.n < 24 && q.ok && t.top && t.last && t.y > 0 && a.doc.every(x => x <= 0), { 自己: a.o.length, 篩硬蕊: q, 捲到底: t }); });
  // 6 唱片櫃沒有自己的 → 沒得挑，直接給老闆那五張
  await go(6, 0, {}, async (page, up) => { const r = await ran(page); rec(6, sz, up === false && r && r.gifts.length === 5 && !r.seeds.length && !page._er.length, { 有那一頁: up, 送: r && r.gifts.length }); });
}
console.log(`\n${pass} passed, ${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
