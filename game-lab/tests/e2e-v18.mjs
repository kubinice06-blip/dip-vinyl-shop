// tests/e2e-v18.mjs — v18：唱片標籤十四種、移除標籤、配件六件、店長私藏釋出（規格 dev/v18/SPEC.md；店主 2026-12-27）
// 跑法：LAB_BASE=http://127.0.0.1:8790 node tests/e2e-v18.mjs（預設五種手機；LAB_SIZES 換尺寸、V18_ONLY=1,2 挑項目、V18_SHOT=資料夾 拍照）
//   1  店長私藏釋出：十格＝五張頂點、五張一般唱片＋三個標籤；每一格翻過去抽屜一樣高（窄手機片名折兩行最多差 10 px）、不捲不切字；買一般那張＝付 $7,000、背包寫「三標籤」、剩下的都漲價；重新整理還在
//   2  移除標籤：點老闆那張小卡有一顆（寫幾張有標籤）→ 只列有標籤的 → 點一張看它是什麼 → 付 $200 拿掉；錢不夠按不下去；一張都沒有＝按不下去；牆上買的不列
//   3  背包、唱片資訊：十四種標籤每一種都看得到名字、資訊頁寫得出好處跟代價、不留沒填的字
//   4  見本盤：賣給老闆那一頁點不下去
//   5  對決：台上的標籤、打開那張寫得出是誰加的星；一直播到打完，結果框的字跟引擎算的一樣、不捲不切
//   6  附歌詞本：抽上台那一手，他那句話旁邊蓋「真話」或「騙你的」，跟引擎算的一樣
//   7  雙片裝：第一次出完還在同一格、背包張數不變；第二次出完就換一張
//   8  未拆封：出過一次標籤就沒了（這場之後背包裡也沒有）
//   9  配件：六件都有圖、有名字有說明；收掉的那幾件這一趟不會再出現
//   10 小結算：標價貼紙多賺的寫得出來，頁面不用捲
//   13 鑑定攤：十四種標籤的卡片字都放得下
//   11 ?v18=0＝牆上十張都是頂點、沒有移除標籤；改版前開的那一趟（沒有 run.v18）讀檔就有
//   12 試玩面板三顆：換標籤、移除標籤、換配件
import { launch, newPage, record, results, sleep, Q, SEED, jsClick, waitScreen, duelReady, seedRun, openTitle as ot, tapReady, tapHot, passLoot } from './e2e-lib.mjs';
const ONLY = (process.env.V18_ONLY || '').split(',').filter(Boolean), want = n => !ONLY.length || ONLY.includes(String(n));
const SIZES = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640,393x671').split(',').filter(Boolean).map(s => s.split('x').map(Number));
const openTitle = (p, q) => ot(p, q).catch(() => ot(p, q)), J = JSON.stringify, C = (p, f, a) => p.evaluate(f, a), SHOT = process.env.V18_SHOT || '';
const b = await launch(); let SZ = ''; const rec = (n, ok, d) => record(n, SZ, !!ok, typeof d === 'string' ? d : J(d));
const SEEN = { night: true, apexPick: true, v8blind: true, v8ask: true, unlockHint: true, counterSell: true, aceSwap: true, lotHint: true, lotAll: true, lotTold: true, bossSay: true, plantFirst: true, swapHint: true, regHint: true, zhouHint: true, today: true, fastTip: true, encore: true, v7backs: true, hpLow: true, mkMoons: true, lineup: true, ev16: true, wear: true, wear15: true, fresh15: true };
async function open(W, H, o = {}, extra = '') {
  const { ctx, page } = await newPage(b, W, H, { v9: '1', v16: '1', v17: o.v17 == null ? '1' : o.v17, hints: '0', dpr: 1 }); page.setDefaultTimeout(20000);
  if (o.reduce) await page.emulateMedia({ reducedMotion: 'reduce' });
  await openTitle(page, Q(extra));
  await seedRun(page, Object.assign({ v7: '1', v9: '1', ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: 7, money: 12600 }, o, { v17: o.seed17 === false ? false : null, seed17: null, reduce: null, patch: null, seen: Object.assign({}, SEEN, o.seen || {}) }));
  await C(page, src => { const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run; if (src) (new Function('s', 'r', 'E', 'C', src))(s, r, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, o.patch || '');
  await openTitle(page, Q(extra)); if (!o.noCont) { await jsClick(page, '[data-a=cont]'); await night(page); } return { ctx, page };
}
const until = (p, f, a, ms = 8000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
const errs = p => (p._errors || []).slice(0, 3), scr = p => C(p, () => window.__lab.screen());
const night = async page => { await waitScreen(page, 'night'); await until(page, () => document.querySelector('.lb-night') && !document.querySelector('.lb-night .arming'), null, 5000); await sleep(900); };
const again = async (page, extra = '') => { await openTitle(page, Q(extra)); await jsClick(page, '[data-a=cont]'); await night(page); };
const toPre = async (page, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(120)) { const s = await scr(page); if (s === 'pre' || s === 'duel') break; await C(page, () => { const d = document.querySelector('.lb-dq'); if (d) d.click(); }); } await sleep(900); return scr(page); };
const go = async page => { await tapReady(page, '[data-a=go]'); return toPre(page); };
const fight = async page => { await go(page); await tapReady(page, '[data-a=fight]'); await until(page, () => window.__lab.screen() === 'duel', null, 15000); return duelReady(page, 30000); };
// 一塊畫面量一次：不捲、不超出、字不切、字夠大、兩塊不互蓋、嗆聲泡泡不壓到
const geo = (page, sel, parts) => C(page, ([sel, parts]) => {
  const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, box = document.querySelector(sel); if (!box) return null;
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && +s.opacity > .05; }, B = R(box);
  const leaf = [...box.querySelectorAll('*')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest('[aria-hidden=true]'));
  const P = parts.map(s => [s, [...box.querySelectorAll(s)].filter(vis)[0]]).filter(x => x[1]), hit = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = R(P[i][1]), c = R(P[j][1]); if (a.l < c.r - 1 && a.r > c.l + 1 && a.t < c.b - 1 && a.b > c.t + 1) hit.push(P[i][0] + '×' + P[j][0]); }
  const tr = leaf.filter(e => !e.closest('.e16-row, .ec-wall')).map(e => { const g = document.createRange(), n = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()); g.setStart(n[0], 0); g.setEnd(n[n.length - 1], n[n.length - 1].length); const r = g.getBoundingClientRect(), o = getComputedStyle(e).overflowY === 'hidden' ? e.getBoundingClientRect() : r, l = Math.max(r.left, o.left), t = Math.max(r.top, o.top); return [e, new DOMRect(l, t, Math.max(0, Math.min(r.right, o.right) - l), Math.max(0, Math.min(r.bottom, o.bottom) - t))]; }), over = [];
  for (let i = 0; i < tr.length; i++) { const a = tr[i][1]; if (a.right > innerWidth + 1 || a.left < -1) over.push('出界:' + tr[i][0].textContent.slice(0, 10)); for (let j = i + 1; j < tr.length; j++) { const c = tr[j][1]; if (tr[i][0].contains(tr[j][0]) || tr[j][0].contains(tr[i][0])) continue; const ia = a.height * .24, ic = c.height * .24; if (a.left < c.right - 2 && a.right > c.left + 2 && a.top + ia < c.bottom - ic && a.bottom - ia > c.top + ic) over.push('疊到:' + tr[i][0].textContent.slice(0, 8) + '×' + tr[j][0].textContent.slice(0, 8)); } }
  const bub = [...document.querySelectorAll('.ds-say')].filter(vis).map(R);
  return { scroll: box.scrollHeight - box.clientHeight, docY: document.documentElement.scrollHeight - innerHeight, docX: document.documentElement.scrollWidth - innerWidth, h: Math.round(B.h / innerHeight * 100), out: [...box.querySelectorAll('button')].filter(vis).filter(e => { const r = R(e); return !e.closest('.sc') && (r.b > innerHeight + 1 || r.l < -1 || r.r > innerWidth + 1 || r.t < 0); }).map(e => e.textContent.slice(0, 12)),
    cut: leaf.filter(e => { const s = getComputedStyle(e); return s.display !== 'inline' && s.textOverflow !== 'ellipsis' && s.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1; }).map(e => e.textContent.slice(0, 14)).concat(over), small: leaf.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent.slice(0, 10) + getComputedStyle(e).fontSize), hit, bub: bub.filter(q => q.b > B.t + 2 && q.t < B.b).length };
}, [sel, parts]);
const geoOk = g => !!g && g.scroll <= 1 && g.docY <= 1 && g.docX <= 1 && !g.out.length && !g.cut.length && !g.small.length && !g.hit.length && !g.bub;
// v17 面板量一次：版面＋有沒有漏掉沒填的字；回 'ok'｜哪裡不對
const g17 = async page => { const g = await geo(page, '.lb-sheet.ev17', []), t = await C(page, () => (document.querySelector('.lb-sheet.ev17') || {}).innerText || ''); if (!g) return '沒有面板'; const leak = /\{\w+\}|undefined|NaN|null/.exec(t); return geoOk(Object.assign({}, g, { bub: 0 })) && !leak ? 'ok' : J({ g, leak: leak && leak[0], t: t.replace(/\s+/g, ' ').slice(0, 120) }); };
const tapXY = async (page, q) => { if (!q) return false; await page.touchscreen.tap(q[0], q[1]); return true; };
const hush = async page => { const q = await C(page, () => { const e = [...document.querySelectorAll('.ds-say.wait')].find(x => x.offsetWidth); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); if (q) { await tapXY(page, q); await sleep(500); } return !!q; };
const tapTry = async (page, f, n = 9) => { for (let i = 0; i < n; i++) { const r = await tapHot(page, f); if (r) return r; if (!(await hush(page))) await sleep(500); } return null; };
const openHot = async (page, act) => { const t = await tapTry(page, `h => h.action === '${act}'`, act === 'x17:cat' ? 2 : 9) || (act === 'x17:cat' ? await tapTry(page, `h => h.action === 'cat'`) : null);   // 店貓：泡泡讓給別人的時候，點牠本人也一樣
  const ok = t && await until(page, () => !!document.querySelector('.lb-sheet.ev17'), null, 5000); await sleep(ok ? 500 : 0); return ok; };
// 某個動作現在在螢幕上的哪裡（面板開著也算；不先收面板）
const hotAt = (page, act) => C(page, a => { const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), by = {}; (st.hotspots() || []).forEach(h => { by[h.id] = h; }); for (const q of sh.hotPoints()) { const h = by[q.id]; if (!h || h.action !== a) continue; const x = hb.left + q.x, y = hb.top + q.y; if (document.elementFromPoint(x, y) === sh.canvas) return [x, y]; } return null; }, act);
const S7 = page => C(page, () => window.DipLabEv17.state()), done7 = page => until(page, () => { const s = window.DipLabEv17.state(); return !!s && s.st === 2 && !s.busy; }, null, 6000);
const shut = async page => { await tapIn(page, '[data-ev=back]').then(async ok => ok || tapIn(page, '[data-ev=no]')).then(async ok => ok || tapIn(page, '.x')); const ok = await until(page, () => !document.querySelector('.lb-sheet.ev17'), null, 5000); await night(page); return ok; };
const bang = page => C(page, () => ((window.__lab.stage.bangState() || {}).list || []).filter(x => !x.off).map(x => x.id).join());
const shot = async (page, n) => { if (SHOT) await page.screenshot({ path: `${SHOT}/v18-${n}-${SZ}.png` }).catch(() => {}); };
// 這一趟現在的樣子（錢、聲望、背包、片況、星、下一場才算的…）
const me = page => C(page, () => {
  const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent, tot = id => { const c = E.effCard(Cn, r, id); return (c.c | 0) + (c.o | 0) + (c.h | 0); };
  return { m: r.money, hp: r.hp, max: r.maxHp, bag: r.bag.length, ids: r.bag.slice(), dup: r.bag.filter(id => /~\d$/.test(id)).length, lost: (r.cond.lost || []).length, h: Object.fromEntries(r.bag.map(id => [id, (r.cond.c[id] || {}).h])), g: Object.fromEntries(r.bag.map(id => [id, (E.condOf(r, id) || {}).i])), star: r.bag.reduce((n, id) => n + tot(id), 0), nx: E.nxOf(r) || {}, pk: r.pk17 || null, slv: r.slv17 || {}, dec: Object.keys(r.decor17 || {}), tk: r.cond.tk || 0, tip: r.tip17 || null, tag: r.bag.filter(id => (E.tagsOf(r, id) || []).length).length, sup: (E.supOf(r, Cn) || []).map(e => e.k + e.st), N: Cn.v17 };
});
const older = (a, z) => Object.keys(a.g).filter(id => id in z.g && z.g[id] === a.g[id] + 1).length;
const swap = async (page, j, js, o = {}) => { await C(page, ([j, x]) => { const s = window.__lab.save, r = s.run = j ? JSON.parse(j) : s.run; (new Function('s', 'r', 'E', 'C', x))(s, r, window.DipLabEngine, window.DipLabContent); window.__lab.go('night'); }, [j, (o.raw ? '' : BAG) + js]); await sleep(700); for (let i = 0; i < 3; i++) if (!(await hush(page))) break; };
const item = async (n, W, H, o, extra, f) => { if (!want(n)) return; let ctx, page; try { ({ ctx, page } = await open(W, H, o, extra)); await f(page, ctx); } catch (x) { rec(n, false, String(x && x.message).slice(0, 300) + ' @' + (String(x && x.stack).match(/e2e-v18\.mjs:\d+/g) || []).slice(0, 3).join()); if (page) await shot(page, n + '-x'); } finally { if (ctx) await ctx.close(); } };const money = page => C(page, () => window.__lab.run.money), wallOf = page => C(page, () => window.DipLabEngine.wallOf(window.__lab.run).list), KS = await (async () => { const m = await import('../engine.js'); return (m.default || m).TAG_KINDS; })();
// 背包裡前幾張（不是頂點）照順序貼上標籤；片況全部調好，不會打到一半壞掉
const TAGS = L => `r.tag={}; var T=${J(L)}, B=r.bag.filter(function(x){return !C.cards[x].tier;}); B.forEach(function(id,i){ r.tag[id]=T[i%T.length]; if(r.cond&&r.cond.c)r.cond.c[id]={h:r.cond.k.start.own,w:0}; });`;
const winNow = page => C(page, () => { const r = window.__lab.run, d = window.__lab.rawDuel(); d.log.push({ n: 1, pId: r.bag[0], eId: d.e.hand[0].id, pAttr: 'c', eAttr: 'h', kind: 'counter', toE: 7, toP: 0, bluff: 1, pStar: 5, eStar: 4, pHp: d.p.hp, eHp: 0 }); window.__lab.forceWin(); });
const leak = s => (/\{\w+\}|undefined|NaN|null|\[object/.exec(s || '') || [])[0];
const page0 = (page, sel) => geo(page, sel, []).then(g => (geoOk(Object.assign({}, g, { bub: 0 })) ? 'ok' : J(g)));

for (const [W, H] of SIZES) {
  SZ = `${W}x${H}`;
  // ---------------------------------------------------------------- 1 店長私藏釋出
  await item(1, W, H, { pos: 7, money: 42600 }, '', async page => {
    await C(page, () => void window.DipLabEcon.openBin('picks')); await until(page, () => document.querySelector('.ec-drawer.on, .ec-drawer') && document.querySelector('.ec-wall, .ec-wtag'), null, 6000); await sleep(1500); await hush(page);
    const L = await wallOf(page), bad = [], hs = new Set(); let st0 = null; const reg = L.filter(x => x.reg), sel = '.ec-drawer';
    for (let i = 0; i < L.length; i++) { const T = await C(page, i => { const e = document.querySelectorAll('.ec-ths .ec-th')[i]; if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, i); await tapXY(page, T); await sleep(420);
      const g = await C(page, () => { const d = document.querySelector('.ec-drawer'), r = d.getBoundingClientRect(), t = d.innerText, over = [...d.querySelectorAll('.ec-wtag, .ec-wtag *, .ec-buy, button')].filter(e => { const q = e.getBoundingClientRect(); return q.width && !e.closest('.ec-ths') && (q.right > innerWidth + 1 || q.left < -1 || q.bottom > innerHeight + 1); }).map(e => e.className); const wt = document.querySelector('.ec-wtag'); return { h: Math.round(r.height), sc: d.scrollHeight - d.clientHeight, doc: document.documentElement.scrollHeight - innerHeight, t, over, tri: wt && wt.classList.contains('tri') ? wt.querySelectorAll('p').length : 0, small: [...d.querySelectorAll('.ec-wtag *')].filter(e => e.childElementCount === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12).length }; });
      hs.add(g.h); if (g.sc > 1 || g.doc > 1 || g.over.length || g.small || leak(g.t) || (L[i].reg ? g.tri !== 3 : g.tri !== 0) || !g.t.includes(L[i].price.toLocaleString('en-US'))) bad.push([i, Object.assign(g, { t: g.t.replace(/\s+/g, ' ').slice(0, 160) })]); if (L[i].reg && !st0) st0 = g.t.replace(/\s/g, '').match(/經(\d)冷(\d)硬(\d)/); if (i < 2) await shot(page, '1-' + i); }
    const k = L.findIndex(x => x.reg), m0 = await money(page); await C(page, i => document.querySelectorAll('.ec-ths .ec-th')[i].click(), k); await sleep(500); await jsClick(page, '.ec-drawer .lb-btn.pri, .ec-drawer [data-a=buy]'); await sleep(2600);
    const z = await C(page, id => { const r = window.__lab.run, E = window.DipLabEngine; return { st: 'coh'.split('').map(a => E.star(E.effCard(window.DipLabContent, r, id), a)).join(''), m: r.money, own: r.bag.includes(id), tag: E.tagOf(r, id), left: [...new Set(E.wallOf(r).list.filter(x => !x.sold).map(x => x.price))].sort() }; }, L[k].id), sign = await C(page, () => window.DipLabContent.v16.ui.wall);
    await again(page); const w2 = await wallOf(page); await C(page, () => { const b = document.querySelector('[data-a=bag]'); if (b) b.click(); }); await sleep(900); const bagT = await C(page, () => { const s = document.querySelector('.lb-sheet'); return s ? s.innerText : ''; }); await shot(page, '1-bag');
    rec(1, L.length === 10 && reg.length === 5 && Math.max(...hs) - Math.min(...hs) <= 10 && !bad.length && z.own && st0 && st0.slice(1).join('') === z.st && z.tag === L[k].tag && z.m === m0 - 7000 && J(z.left) === J([10500, 15000 + 7500].sort()) && sign.plate === 'PRIVATE' && /店長私藏釋出/.test(J(sign)) && J(w2.map(x => x.id)) === J(L.map(x => x.id)) && /三標籤/.test(bagT) && !errs(page).length, { n: L.length, reg: reg.length, hs: [...hs], bad: bad.slice(0, 2), z, m0, bagT: /三標籤/.test(bagT), e: errs(page) });
  });
  // ---------------------------------------------------------------- 2 移除標籤
  await item(2, W, H, { pos: 7, money: 5000, patch: TAGS(['r45', 'skip', 'promo', 'first']) }, '', async page => {
    const n = await C(page, () => window.DipLabEngine.stripList(window.__lab.run, window.DipLabContent).length), t = await tapTry(page, "h => h.id === 'owner' || h.action === 'owner'"); await until(page, () => document.querySelector('.lb-strip18'), null, 5000); await sleep(500);
    const row = await C(page, () => { const e = document.querySelector('.lb-strip18'); return e ? [e.innerText.replace(/\s+/g, ' '), e.disabled] : null; }), g0 = await page0(page, '.lb-sheet, .lb-owner'); await shot(page, '2-owner'); await jsClick(page, '.lb-strip18'); await until(page, () => document.querySelector('[data-a=sgo18]'), null, 6000); await sleep(1200); await hush(page);
    const a = await C(page, () => ({ n: document.querySelectorAll('[data-a=spk18]').length, off: document.querySelector('[data-a=sgo18]').disabled, t: document.querySelector('.ec-drawer').innerText })), g1 = await page0(page, '.ec-drawer');
    const id = await C(page, () => { const e = document.querySelector('[data-a=spk18]'); e.click(); return e.dataset.cid; }); await sleep(500); const b0 = await C(page, () => ({ t: document.querySelector('.ec-st18').innerText, go: document.querySelector('[data-a=sgo18]').innerText, off: document.querySelector('[data-a=sgo18]').disabled })), g2 = await page0(page, '.ec-drawer'); await shot(page, '2-pick');
    const m0 = await money(page); await jsClick(page, '[data-a=sgo18]'); await sleep(800); const z = await C(page, id => { const r = window.__lab.run; return { m: r.money, tag: r.tag[id] || null, own: r.bag.includes(id), n: document.querySelectorAll('[data-a=spk18]').length }; }, id);
    await C(page, () => { window.__lab.run.money = 50; const e = document.querySelector('[data-a=spk18]'); if (e) e.click(); }); await sleep(400); const poor = await C(page, () => { const e = document.querySelector('[data-a=sgo18]'); return [e.disabled, e.innerText]; });
    rec(2, t && row && !row[1] && row[0].includes(String(n)) && a.n === n && a.off && !leak(a.t) && !b0.off && /200/.test(b0.go) && b0.t.length > 6 && !leak(b0.t) && z.m === m0 - 200 && !z.tag && z.own && z.n === n - 1 && poor[0] && /150/.test(poor[1]) && [g1, g2].every(x => x === 'ok') && !errs(page).length, { t: !!t, n, row, a: [a.n, a.off], b0, z, poor, g0, g1, g2, e: errs(page) });
  });
  // ---------------------------------------------------------------- 3 背包、唱片資訊：十四種標籤
  await item(3, W, H, { pos: 7, patch: `var X=Object.keys(C.cards).filter(function(id){var c=C.cards[id];return !c.tier&&(c.localCover||c.coverUrl)&&r.bag.indexOf(id)<0;}).slice(60,68); X.forEach(function(id){r.bag.push(id);r.stats.bought.push(id);});` + TAGS(KS) }, '', async page => {
    const N = await C(page, () => { const C0 = window.DipLabContent, r = window.__lab.run, E = window.DipLabEngine, o = {}; for (const id of r.bag) { const k = r.tag[id]; if (k && !o[k]) { const t = E.v8TagInfo(r, C0, k); o[k] = { id, name: t.name, fx: t.fx }; } } return o; }), bad = [];
    await C(page, () => document.querySelector('[data-a=bag]').click()); await sleep(900); const bt = await C(page, () => document.querySelector('.lb-sheet').innerText); await shot(page, '3-bag');
    for (const k of Object.keys(N)) { if (!bt.includes(N[k].name)) bad.push([k, '背包沒寫', N[k].name]); await C(page, id => { window.DipLabCardInfo.open(window.DipLabContent.cards[id]); }, N[k].id); await until(page, () => !!document.querySelector('#cardInfoMask .v8line'), null, 1500); await sleep(150);
      const t = await C(page, () => { const m = document.querySelector('#cardInfoMask'), L = [...m.querySelectorAll('.v8line')].map(e => { const r = e.getBoundingClientRect(); return [e.innerText.replace(/\s+/g, ''), r.left >= -1 && r.right <= innerWidth + 1]; }); return L; }); if (!t.length || !t[0][0].includes(N[k].name.replace(/\s+/g, '')) || leak(t[0][0]) || !t.every(x => x[1])) bad.push([k, t]); await jsClick(page, '#ciClose'); await sleep(200); }
    rec(3, Object.keys(N).length === 14 && !bad.length && new Set(Object.values(N).map(x => x.fx)).size === 14 && !errs(page).length, { n: Object.keys(N).length, bad: bad.slice(0, 4), e: errs(page) });
  });
  // ---------------------------------------------------------------- 4 見本盤：賣不掉
  await item(4, W, H, { pos: 7, patch: TAGS(['promo']) }, '', async page => {
    await tapTry(page, "h => h.id === 'owner' || h.action === 'owner'"); await until(page, () => document.querySelector('[data-a=osell]'), null, 5000); await sleep(300); await jsClick(page, '[data-a=osell]'); await sleep(1800); await hush(page);
    const t = await C(page, () => [...document.querySelectorAll('.ec-drawer .ec-cs')].map(e => [e.dataset.cid || '', e.disabled, e.innerText.replace(/\s+/g, ' ')])), ids = await C(page, () => Object.keys(window.__lab.run.tag)); const p = t.filter(x => /非賣品/.test(x[2])); await shot(page, '4');
    rec(4, p.length >= Math.min(3, ids.length) && p.every(x => x[1]) && (await page0(page, '.ec-drawer')) === 'ok' && !errs(page).length, { p: p.slice(0, 2), t: t.slice(0, 3), n: ids.length, g: await page0(page, '.ec-drawer'), e: errs(page) });
  });
  // ---------------------------------------------------------------- 5 對決：台上、打開、結果框；6 附歌詞本；7 雙片裝；8 未拆封
  const dst = page => C(page, () => { const d = window.DipLabDuel.api().duel(), v = window.DipLabDuel.api().view(); return { n: d.n, over: !!d.over, hand: d.p.hand.map(c => c && c.id), tags: d.p.hand.map(c => (c && d.pTag && d.pTag[c.id]) || null), draw: d.p.draw.length, l18: d.p.hand.map(c => (c && c.l18) || null), lyric: v.lyric || null, log: d.log.length, last: (d.log || []).slice(-1)[0] || null }; });
  const seen9 = sel => `(function(){var e=document.querySelector('${sel}');return !!(e&&e.offsetWidth&&getComputedStyle(e).visibility!=='hidden');})()`;
  // 打開第 i 格：結果框還在就先點掉；真的打開了（看得到「出這張」）才算
  const openI = async (page, i) => { for (let q = 0; q < 20; q++) { if (await C(page, seen9('.dl .callout.on'))) await page.touchscreen.tap(W / 2, H * .75); else if (await C(page, seen9('.v9go')) && await C(page, i => ((window.DipLabDuel.debug() || {}).sel || {}).i === i, i)) return true; else await C(page, i => { const e = document.querySelector('.hand .tile[data-i="' + i + '"] .cvw'); if (e) e.click(); }, i); await sleep(420); } return false; };
  const playI = async (page, i) => { const n0 = (await dst(page)).log; if (!(await openI(page, i))) return false; await C(page, () => document.querySelector('.v9go').click()); const ok = await until(page, n => window.DipLabDuel.api().duel().log.length > n, n0, 6000); await until(page, seen9('.dl .callout.on'), null, 5000); await sleep(700); return ok; };
  const nextI = async page => { for (let q = 0; q < 20; q++) { if (await C(page, () => { const d = window.DipLabDuel.api().duel(); return !d || !!d.over; })) return false; if (await C(page, seen9('.dl .callout.on'))) await page.touchscreen.tap(W / 2, H * .75); else if (await duelReady(page, 1500).then(() => true, () => false)) { await sleep(300); if (!(await C(page, seen9('.dl .callout.on')))) return true; } await sleep(350); } return true; };
  const box18 = page => C(page, () => { const b = document.querySelector('.dl .callout.on'); if (!b) return null; const r = b.getBoundingClientRect(), out = [...b.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1 || q.bottom > r.bottom + 1 || q.right > innerWidth + 1); }).map(x => x.textContent.slice(0, 12)); return { t: b.innerText.replace(/\s+/g, ' '), out, small: [...b.querySelectorAll('*')].filter(x => x.childElementCount === 0 && x.textContent.trim() && x.offsetWidth && parseFloat(getComputedStyle(x).fontSize) < 12).length }; });
  await item(5, W, H, { pos: 7, patch: TAGS(['skip', 'price', 'promo', 'pic', 'skip', 'price', 'color']) }, '', async page => {
    await fight(page); await sleep(900); await C(page, () => { const d = window.DipLabDuel.api().duel(); d.p.max = 60; d.p.hp = 40; d.e.hp = d.e.max = 60; }); const bad = []; let seen = 0, k = 0;
    const s0 = await dst(page), stk = await C(page, () => [...document.querySelectorAll('.hand .tile')].map(e => { const t = e.querySelector('.v8t'); return t ? t.innerText : ''; })); s0.tags.forEach((t, i) => { if (t && !stk[i]) bad.push(['台上沒寫標籤', i, t]); }); await shot(page, '5-hand');
    for (; k < 5; k++) { const s = await dst(page), i = await C(page, () => { const E = window.DipLabEngine, d = window.DipLabDuel.api().duel(), H = d.p.hand, w = H.findIndex(c => c && d.pTag[c.id] && E.beats(E.topAttr(c), d.plan.attr) && E.star(c, E.topAttr(c)) + 1 >= d.plan.star); return w >= 0 ? w : Math.max(0, H.findIndex(c => c && c.l18)); }); await openI(page, i); const g = await C(page, () => { const o = document.querySelector('.v9o'); return o ? { t: o.innerText, wn: [...o.querySelectorAll('.v9wn')].map(e => e.innerText).join(' '), out: [...o.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).length } : null; }); if (!g || leak(g.t) || g.out) bad.push(['打開', k, g]); if (k === 0) await shot(page, '5-open');
      const n0 = s.log; await C(page, () => document.querySelector('.v9go').click()); await until(page, n => window.DipLabDuel.api().duel().log.length > n, n0, 6000); await until(page, seen9('.dl .callout.on'), null, 5000); await sleep(900); const z = await dst(page), b = await box18(page); if (!b || leak(b.t) || b.out.length || b.small) bad.push(['結果框', k, b]); if (b && z.last && z.last.tag) { seen++; if (!/彩膠|重量盤|跳針|側標|標價|見本|\$/.test(b.t)) bad.push(['結果框沒寫標籤', z.last.tag, b.t]); } if (k < 2) await shot(page, '5-res' + k); if (!(await nextI(page))) break; }
    rec(5, k >= 3 && seen > 0 && !bad.length && !errs(page).length, { k, seen, log: await C(page, () => window.DipLabDuel.api().duel().log.map(l => [l.kind, l.tag && l.tag.k].join())), bad: bad.slice(0, 3), e: errs(page) });
  });
  await item(6, W, H, { pos: 7, patch: TAGS(['lyric']) }, '', async page => {
    await fight(page); await sleep(900); await C(page, () => { const d = window.DipLabDuel.api().duel(); d.p.hp = d.p.max = 60; d.e.hp = d.e.max = 60; }); const bad = []; let n = 0; for (let k = 0; k < 4; k++) { const s = await dst(page); await until(page, () => { const e = document.querySelector('.ly18'); return !e || e.innerText.trim().length > 3; }, null, 2500); const y = await C(page, () => { const e = document.querySelector('.ly18'); if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ''), in: r.left >= -1 && r.right <= innerWidth + 1, c: e.className }; }); if (!!s.lyric !== !!y) bad.push(['有沒有蓋章', k, s.lyric, y]); else if (y) { n++; if (!y.in || y.t.includes('騙') !== s.lyric.lie || /lie/.test(y.c) !== s.lyric.lie) bad.push(['字不對', k, s.lyric, y]); if (k === 0) await shot(page, '6'); } await playI(page, k % 5); if (!(await nextI(page))) break; }
    rec(6, n > 0 && !bad.length && !errs(page).length, { n, bad, e: errs(page) });
  });
  await item(7, W, H, { pos: 7, patch: TAGS(['twin']) }, '', async page => {
    await fight(page); await sleep(900); await C(page, () => { const d = window.DipLabDuel.api().duel(); d.p.hp = d.p.max = 60; d.e.hp = d.e.max = 60; }); const a = await dst(page), i = a.tags.findIndex(t => t === 'twin'); await playI(page, i); await nextI(page); const b1 = await dst(page); await sleep(500); const img = await C(page, i => { const e = document.querySelector('.hand .tile[data-i="' + i + '"]'); return e && e.innerText.length > 0; }, i); await playI(page, i); await nextI(page); const c = await dst(page);
    rec(7, i >= 0 && b1.hand[i] === a.hand[i] && b1.draw === a.draw && img && (a.draw === 0 || c.hand[i] !== a.hand[i]) && !errs(page).length, { i, a: a.hand[i], b: b1.hand[i], c: c.hand[i], d: [a.draw, b1.draw, c.draw], e: errs(page) });
  });
  await item(8, W, H, { pos: 7, patch: TAGS(['seal']) }, '', async page => {
    await fight(page); await sleep(900); const a = await dst(page), i = a.tags.findIndex(t => t === 'seal'), id = a.hand[i]; await playI(page, i); const b0 = await box18(page); await shot(page, '8'); await nextI(page); await C(page, () => { const A = window.DipLabDuel.api(), d = A.duel(); d.e.hp = 0; d.over = { win: true, by: 'hp' }; }); const op = await C(page, id => { const d = window.DipLabDuel.api().duel(); return [(d.opened || []).includes(id), !!d.pTag[id]]; }, id);
    rec(8, i >= 0 && op[0] && !op[1] && b0 && /拆封了/.test(b0.t) && !b0.out.length && !errs(page).length, { op, b: b0, e: errs(page) });
  });
  // ---------------------------------------------------------------- 9 配件
  await item(9, W, H, { pos: 7, patch: "r.relics=['eq','mixer','puck'];" }, '', async page => {
    const N = await C(page, () => { const C0 = window.DipLabContent; return C0.v18.gear.add.map(id => [id, !!(window.LAB_ICONS || {})[id] || true, (C0.relics[id] || {}).name, (C0.relics[id] || {}).desc]); }); await C(page, () => { const e = document.querySelector('[data-a=relics]'); if (e) e.click(); }); await sleep(900); const t = await C(page, () => { const s = document.querySelector('.lb-sheet.relics'); return s ? { t: s.innerText, pix: [...s.querySelectorAll('.pix')].map(e => e.innerHTML.length) } : null; }); await shot(page, '9');
    const s = await C(page, () => { const r = window.__lab.run, bad = []; for (const id of r.shop.relics || []) if (r.v18.gear.off.includes(id)) bad.push(id); return bad; });
    rec(9, N.length === 6 && N.every(x => x[2] && x[3] && !/按|選一|用一次/.test(x[3])) && t && ['eq', 'mixer', 'puck'].every(id => t.t.includes(N.find(x => x[0] === id)[2])) && t.pix.length >= 3 && t.pix.slice(0, 3).every(n => n > 60) && !leak(t.t) && !s.length && !errs(page).length, { N, t: t && [t.t.replace(/\s+/g, ' ').slice(0, 200), t.pix], s, e: errs(page) });
  });
  // ---------------------------------------------------------------- 10 小結算：標價貼紙
  await item(10, W, H, { pos: 7, patch: 'delete r.ask;' + TAGS(['price']) }, '', async page => {
    await fight(page); await sleep(700); await playI(page, 0); await nextI(page); await C(page, () => { const l = window.DipLabDuel.api().duel().log[0]; l.tag = { k: 'price', to: 'e', n: 0, cash: 200 }; }); await winNow(page); await until(page, () => document.querySelector('.lb-sheet.tally'), null, 20000); await sleep(3000); const q = await C(page, () => { const s = document.querySelector('.lb-sheet.tally'); return { over: s.scrollHeight - s.clientHeight, scr: s.classList.contains('scr'), n: [...s.querySelectorAll('.tl-note')].map(e => e.innerText) }; }); await shot(page, '10');
    rec(10, !q.scr && q.over <= 1 && q.n.some(t => /標價貼紙 \+\$200/.test(t)) && !errs(page).length, { q, e: errs(page) });
  });
  // ---------------------------------------------------------------- 13 鑑定攤：十四種的卡片字都放得下
  await item(13, W, H, { pos: 11, money: 5000, patch: "delete r.ask; E.stallSession(r, C); r.pending.free = []; r.pending.tiles = ['dig', 'fortune', 'doctor', 'snack']; r.pending.left = 3;" }, '', async page => {
    await until(page, () => !!document.querySelector('.st-mt[data-k=fortune]'), null, 12000); await sleep(900); const bad = [], seen = [];
    await jsClick(page, '.st-mt[data-k=fortune]'); await until(page, () => !!document.querySelector('.lb-sheet.stall [data-pk]'), null, 8000); await sleep(600);
    await C(page, () => document.querySelector('.lb-sheet.stall [data-pk]').click()); await sleep(300); await jsClick(page, '[data-a=pay9]'); await until(page, () => document.querySelectorAll('.st-apk').length === 2, null, 8000); await sleep(1500);
    for (let i = 0; i < KS.length; i += 2) {
      await C(page, k => { const s = JSON.parse(localStorage.dipGameLab_v1); s.run.pending.cur.ap.opts = k; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, [KS[i], KS[i + 1]]);
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await until(page, () => !!document.querySelector('.st-mt[data-k=fortune], .st-apk'), null, 8000); await C(page, () => { const e = document.querySelector('.st-mt[data-k=fortune]'); if (e && !document.querySelector('.st-apk')) e.click(); }); await until(page, () => document.querySelectorAll('.st-apk').length === 2, null, 8000); await sleep(600);
      await jsClick(page, '.st-apk'); await sleep(350);
      const g = await C(page, () => { const s = document.querySelector('.lb-sheet.stall'), R = s.getBoundingClientRect(); return { over: s.scrollHeight - s.clientHeight, x: document.documentElement.scrollWidth - innerWidth, b: [...s.querySelectorAll('.st-apk')].map(e => { const r = e.getBoundingClientRect(); return { t: e.innerText.replace(/\s+/g, ' '), out: e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 || r.right > R.right + 1 || r.bottom > R.bottom + 1, fs: Math.min(...[...e.querySelectorAll('*')].map(z => parseFloat(getComputedStyle(z).fontSize))) }; }) }; });
      seen.push(...g.b.map(b => b.t.slice(0, 5))); if (g.over > 1 || g.x > 1 || g.b.length !== 2 || g.b.some(b => b.out || b.fs < 12 || /undefined|\{|「」/.test(b.t))) bad.push([KS[i], KS[i + 1], g]); await shot(page, '13-' + i / 2);
    }
    rec(13, seen.length === KS.length && new Set(seen).size === KS.length && !bad.length && !errs(page).length, { n: new Set(seen).size, seen, bad: bad.slice(0, 3), e: errs(page) });
  });
  // ---------------------------------------------------------------- 11 關掉＝沒有；改版前的一趟讀檔就有
  await item(11, W, H, { pos: 7, patch: "delete r.v18; delete r.wall16.t;" }, '', async page => {
    const a = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine; return [E.v18On(r), E.wallOf(r).list.filter(x => x.reg).length]; });
    const { ctx, page: p2 } = await open(W, H, { pos: 7, patch: 'delete r.v18; delete r.wall16;' }, '&fast=1&v18=0'); let z; try { z = await C(p2, () => { const r = window.__lab.run, E = window.DipLabEngine; return [E.v18On(r), E.wallOf(r).list.filter(x => x.reg).length, E.wallOf(r).list.length]; }); await tapTry(p2, "h => h.id === 'owner' || h.action === 'owner'"); await sleep(900); z.push(await C(p2, () => !!document.querySelector('.lb-strip18'))); } finally { await ctx.close(); }
    rec(11, a[0] && a[1] === 5 && !z[0] && z[1] === 0 && z[2] === 10 && !z[3] && !errs(page).length, { a, z, e: errs(page) });
  });
  // ---------------------------------------------------------------- 12 試玩面板三顆
  await item(12, W, H, { pos: 7 }, '&fast=1&try=1', async page => {
    const out = {}; for (const k of ['tag', 'strip', 'gear']) { await until(page, () => { const e = document.querySelector('.lb-try-chip'); return e && e.offsetWidth; }, null, 9000); await jsClick(page, '.lb-try-chip'); await sleep(400); const t = await jsClick(page, `.lb-try [data-t="s17:18${k}"]`); await sleep(1500); await until(page, () => !!document.querySelector('.lb-sheet, .ec-drawer'), null, 14000); await sleep(1500); await shot(page, '12-' + k);
      out[k] = t && await C(page, k => { const r = window.__lab.run, E = window.DipLabEngine; if (k === 'strip') return !!document.querySelector('[data-a=spk18]'); if (k === 'gear') return r.relics.filter(id => r.v18.gear.add.concat(['tube']).includes(id)).length === 3 && !!document.querySelector('.lb-sheet.relics'); return new Set(Object.values(r.tag)).size >= 5 && !!document.querySelector('.lb-sheet'); }, k); await C(page, () => { const e = document.querySelector('.ec-drawer .x, .lb-sheet .x'); if (e) e.click(); }); await sleep(900); if (await scr(page) !== 'night') await night(page); }
    rec(12, Object.values(out).every(x => x === true) && !errs(page).length, { out, e: errs(page) });
  });
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} 通過`); if (bad.length) { console.log('沒過：' + bad.map(r => `#${r.n}[${r.size}]`).join(' ')); process.exit(1); }
