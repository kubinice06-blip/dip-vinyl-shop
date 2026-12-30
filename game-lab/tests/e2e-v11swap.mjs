// tests/e2e-v11swap.mjs — 樂歷 Lv 3：開打換一張台上的唱片（店主 2026-12-23「樂歷 Lv 3 就改成開打換一張台上的唱片」；dev/v10/SPEC-swap.md；裁定 dev/v9/build/RULINGS.md 87 起）
// 跑法：LAB_BASE=http://localhost:8801 node tests/e2e-v11swap.mjs（五個尺寸；LAB_SIZES 換尺寸；V11_ONLY=W1,W4 只跑幾條；V11_P＝一次開幾頁，預設 3）。一律帶 v9，不看 LAB_V9。
//   一律真手指點（touchscreen.tap）；字一律照 content C.v9.duel.ui 比，改字不用改這支。引擎那一層（規則、存檔、說情重打、對手計畫不變）在 engine.test 第 72 節
//   W1 台上：背包那一疊束一條「可換一張」、整段看得到、不蓋住張數；打開一張：鈕在大封面裡、≥44×44、點得到、不蓋住屬性籤與唱片籤；大封面、「出這張」跟沒有這個獎勵時一樣大；不捲
//   W2 按下去：同一格換成背包最上面那張、舊的在背包最底下、背包張數不變、還是第 1 手、他的牌與打算不變；停在新那張的大封面、選好最高屬性、字（剋他／比星／被剋）是新那張的；鈕與那條收掉；接著一下就能出
//   W3 不用它：出一張一樣兩下；出了第一張兩處都收掉、第 2 手打開也沒有
//   W4 演出：約一秒內做完；演出中再點＝直接看結果、不會出唱片也不會收起來；連點兩下鈕只換一張、新的那張還開著；換完馬上點大封面不會收起來
//   W5 先播王牌再換、先換再播王牌都行；王牌那一頁沒有這顆鈕
//   W6 重新整理：換之前還能換、換之後不能再換而且還是新的那張、演到一半重新整理也一樣
//   W7 沒有的時候一個元素都沒有：樂歷沒到、背包沒有剩（剛好五張）、切磋、?v9=0；序章那一場也沒有
//   W8 台上 6、7 張（側袋）：那一疊縮成一小條字、不吃點擊；打開照樣能換
//   W9 減少動態、?fast=1：按下去就是新的那張；讀屏念得出換了什麼；鍵盤 Enter 按得動、焦點留在新的那張
//   W10 點背包那一疊：直接打開台上最弱那張、看得到那顆鈕；連點三下、隔 0.7 秒再點同一處都不會出掉；鍵盤 Enter 也行；演出中按 ⏸ 再放開照樣演完
//   W11 規則卡：有這個獎勵才多一句；不捲   W12 試玩面板：第一段就是這個、按下去直接開打、有得換
//   W13 第 1 位客人（台上是老闆送的五張）：換掉一張之後老闆不說「先用我送你的五張」   W14 標題那行、樂歷頁、升級過場卡：Lv 3 寫的是這個、不寫替補   W15 說情再打一次＝新的一場，又能換
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, waitScreen, duelReady, retryDuel, seedRun, openTitle as openTitle0, tapAt, tapSay, tapHot, tapReady, prologueToDuel } from './e2e-lib.mjs';
const openTitle = (p, q) => openTitle0(p, q).catch(() => openTitle0(p, q));   // 機器很忙時標題 8 秒還沒好：再開一次

const ONLY = (process.env.V11_ONLY || '').split(',').filter(Boolean), sizes = process.env.LAB_SIZES ? SIZES : [[390, 664], [375, 548], [430, 932], [360, 640], [393, 671]];
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7back', 'tip_v7read', 'tip_v8tag', 'tip_v8sign', 'tip_enc'];
const SEEN = Object.assign({ night: true, apexPick: true, ace10: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, v7backs: true, encore: true, giftFirst: true, crowdIntro: true, expertIntro: true }, Object.fromEntries(TIPS.map(k => [k, true])));
const OKC = 'radiohead|ok computer';
const b = await launch();
const saveOf = p => p.evaluate(() => JSON.parse(localStorage.dipGameLab_v1));
const clearSay = async p => { for (let i = 0; i < 5; i++) if (!(await tapSay(p, '.ds-say.wait', 500))) break; };
const patch = (p, src) => p.evaluate(src => { const s = JSON.parse(localStorage.dipGameLab_v1); (new Function('s', 'E', 'C', src))(s, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, src);

// 種一趟、開打：o.swap === 0＝這一趟沒有這個獎勵；o.bag＝包包留幾張；o.stop＝停在來客畫面
const mk = async (W, H, o = {}) => {
  const { ctx, page } = await newPage(b, W, H, Object.assign({ v9: o.v9 || '1' }, o.np || {})), q = Q(o.q || ''), errs = []; page.on('pageerror', e => errs.push(e.message));
  await openTitle(page, q);
  await seedRun(page, Object.assign({ v7: '1', v9: o.v9 || '1', runNo: 2, ace: 'hall', aceId: OKC, ownAces: ['hall'], ownIds: [OKC], seedKey: '20261105', pos: 4, hp: 16, maxHp: 24, atk: 1, def: 1, level: 3, autoNext: false, seen: Object.assign({}, SEEN, o.seen || {}) }, o.seed || {}));
  await patch(page, `if (${o.swap === 0 ? 0 : 1}) s.run.tableSwap = 1; else delete s.run.tableSwap;` + (o.bag ? `s.run.bag = s.run.bag.slice(0, ${o.bag});` : '') + (o.patch || ''));
  await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(700);
  if (!o.stop) { await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(o.q && /fast=1/.test(o.q) ? 500 : 1300); await clearSay(page); }
  return { ctx, page, errs, q };
};
// 重新整理後回到同一場
const back = async (page, q) => { await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await duelReady(page, 30000); await sleep(1200); await clearSay(page); };
const rd = page => page.evaluate(() => {
  const R = document.querySelector('.dl'), box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10) : null; }, q = s => R && R.querySelector(s), tx = s => { const e = q(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
  const A = window.DipLabDuel.api(), d = A.duel(), v = A.view(), g = window.DipLabDuel.debug() || {}, sw = q('.v9pl .swt'), bt = q('.v9sw'), o = q('.v9o');
  const hit = e => { if (!e) return null; const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t)); };
  return { n: v.n, over: v.over, hand: v.hand.map(c => c && c.id), pile: d.p.draw.map(c => c.id), left: 'tswap' in v ? v.tswap : null, sel: g.sel, run: g.swap ? g.swap.run : null, open: !!o && !o.hidden,
    opp: JSON.stringify([d.e.hand.map(c => c && c.id), d.e.hp, d.plan]), hp: v.pHp,
    strip: sw && { t: sw.textContent, box: box(sw), fit: sw.scrollWidth - sw.clientWidth }, pl: box(q('.v9pl')), plCls: q('.v9pl') ? q('.v9pl').className : null, plRole: q('.v9pl') ? q('.v9pl').getAttribute('role') : null, plN: box(q('.v9pl .n')),
    btn: bt && { t: bt.innerText.replace(/\s+/g, ' ').trim(), box: box(bt), hit: hit(bt), aria: bt.getAttribute('aria-label'), cut: Math.max(bt.scrollWidth - bt.clientWidth, bt.scrollHeight - bt.clientHeight) },
    cv: box(q('.v9o .v9cv')), go: box(q('.v9o .v9go')), goA: (q('.v9o .v9go') || { dataset: {} }).dataset.a || null, star: box(q('.v9o .v9cv .s9, .v9o .v9cv .big, .v9o .v9cv .tg9')), cvId: o ? o.dataset.id || null : null, cvT: tx('.v9o .v9cv'), word: tx('.v9s .bw, .v9o .bw'),
    nSw: document.querySelectorAll('.v9sw, .v9pl .swt').length, pop: q('.dl-pop') && !q('.dl-pop').hidden ? q('.dl-pop').textContent : null, sr: tx('.v9sr') || (q('.v9sr') ? q('.v9sr').textContent : null), foc: document.activeElement ? document.activeElement.className : '',
    sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight] };
});
const ui = page => page.evaluate(() => window.DipLabContent.v9.duel.ui);
const openI = async (p, i) => { await tapAt(p, `.dl .hand .tile[data-i="${i}"] .cvw`); await sleep(520); };
const inside = (a, B, m = 0) => !!a && !!B && a[0] >= B[0] - m && a[1] >= B[1] - m && a[0] + a[2] <= B[0] + B[2] + m && a[1] + a[3] <= B[1] + B[3] + m;
const over = (a, B) => !!a && !!B && a[0] < B[0] + B[2] && a[0] + a[2] > B[0] && a[1] < B[1] + B[3] && a[1] + a[3] > B[1];
const passHold = async (p, W, H) => { await p.waitForSelector('.dl .callout.wait', { timeout: 6000 }).catch(() => {}); for (let k = 0; k < 4; k++) { await sleep(600); await p.mouse.click(W / 2, H * .55); await sleep(300); if (!(await p.evaluate(() => !!document.querySelector('.dl .callout.wait')))) break; } };
const toHand = async (p, W, H, n) => { await passHold(p, W, H); await p.waitForFunction(n => { const A = window.DipLabDuel.api(); return A && (A.view().over || (A.view().n >= n && !A.busy())); }, n, { timeout: 15000 }).catch(() => {}); await sleep(900); };

const S = {};
S.W1 = [['W1', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), U = await ui(page), a = await rd(page);
  ok('台上：背包那一疊束一條字、整段看得到', !!a.strip && a.strip.t === U.swapTag && a.strip.fit <= 0 && a.left === 1 && !a.btn && a.plRole === 'button' && !over(a.strip.box, a.plN), { strip: a.strip, pl: a.pl, n: a.plN, cls: a.plCls });
  await openI(page, 2); const o = await rd(page);
  ok('打開一張：鈕在大封面裡、夠大、點得到、字沒切', !!o.btn && o.btn.t === U.swap + ' ' + U.swapSub && o.btn.box[2] >= 44 && o.btn.box[3] >= 44 && o.btn.hit && o.btn.cut <= 0 && inside(o.btn.box, o.cv, 6) && !over(o.btn.box, o.go) && !!o.btn.aria && !/[{}]|《《/.test(o.btn.aria), { btn: o.btn, cv: o.cv, go: o.go });
  const cover = await page.evaluate(() => { const B = document.querySelector('.v9sw').getBoundingClientRect(), hit = []; document.querySelectorAll('.dl .v9o .v9cv *, .dl .v9o .v9cw > *').forEach(e => { if (e.contains(document.querySelector('.v9sw')) || e.closest('.v9sw')) return; const tx = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (!tx) return; const r = e.getBoundingClientRect(); if (r.width && r.left < B.right && r.right > B.left && r.top < B.bottom && r.bottom > B.top) hit.push(e.className + ':' + e.textContent.trim().slice(0, 12)); }); return hit; });
  ok('鈕不蓋住大封面上的字（屬性、星數、籤、歌名）', !cover.length, cover); ok('不捲', o.sc[0] <= 0 && o.sc[1] <= 0 && !errs.length, { sc: o.sc, errs }); await ctx.close();
  const z = await mk(W, H, { swap: 0 }), a0 = await rd(z.page); await openI(z.page, 2); const o0 = await rd(z.page), same = (x, y) => !!x && !!y && x.every((v, i) => Math.abs(v - y[i]) <= .6);
  ok('大封面、「出這張」、背包那一疊跟沒有這個獎勵時一樣大', same(o.cv, o0.cv) && same(o.go, o0.go) && same(a.pl, a0.pl) && a0.nSw === 0 && o0.nSw === 0, { cv: [o.cv, o0.cv], go: [o.go, o0.go], pl: [a.pl, a0.pl] }); await z.ctx.close();
}], ['W1 帶籤的唱片', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, { patch: "s.run.tag = Object.fromEntries(s.run.bag.map((id, k) => [id, ['first', 'mint', 'sign'][k % 3]]));", seed: { v8: '1' } }), bad = []; let n = 0;
  for (let i = 0; i < 5; i++) {
    await openI(page, i); const r = await page.evaluate(() => { const b = document.querySelector('.v9sw'), t = document.querySelector('.dl .v9o .v9cv .v8t, .dl .v9o .v9cw .v8t'); if (!b) return null; const B = b.getBoundingClientRect(), T = t && t.getBoundingClientRect(); return { b: [B.left, B.top, B.right, B.bottom], t: T && T.width ? [T.left, T.top, T.right, T.bottom, t.textContent] : null, cls: b.className }; });
    if (r && r.t) { n++; if (r.t[0] < r.b[2] && r.t[2] > r.b[0] && r.t[1] < r.b[3] && r.t[3] > r.b[1]) bad.push(r); } await tapAt(page, '.dl .v9o .v9cv'); await sleep(420);
  }
  ok('唱片籤（首版…）跟鈕不疊', n > 0 && !bad.length && !errs.length, { n, bad, errs }); await ctx.close();
}]];
S.W2 = [['W2', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), a = await rd(page); await openI(page, 3); const t0 = Date.now(); await tapAt(page, '.dl .v9sw');
  await page.waitForFunction(() => { const g = window.DipLabDuel.debug(); return g.swap && !g.swap.run && !g.swap.on; }, null, { timeout: 6000, polling: 30 }).catch(() => {}); const ms = Date.now() - t0; await sleep(120); const c = await rd(page), sv = await saveOf(page);
  ok('同一格換成背包最上面那張、舊的放到最底下、張數不變、還是第 1 手', c.hand[3] === a.pile[0] && c.pile[c.pile.length - 1] === a.hand[3] && c.pile.length === a.pile.length && c.hand.every((x, i) => i === 3 || x === a.hand[i]) && c.n === 1, { out: a.hand[3], in: c.hand[3], pile: [a.pile, c.pile] });
  ok('他的牌與打算不變', c.opp === a.opp, c.opp === a.opp ? '' : [a.opp, c.opp]);
  const want = await page.evaluate(id => { const c = window.DipLabDuel.api().view().hand.find(c => c && c.id === id), K = window.DipLabEngine.ATTRS || ['c', 'o', 'h'], hi = Math.max(...K.map(k => c[k] | 0)); return K.filter(k => (c[k] | 0) === hi); }, c.hand[3]);
  ok('停在新那張的大封面、選好最高屬性；鈕與那條收掉', c.open && c.cvId && c.cvId.indexOf(c.hand[3]) >= 0 && want.includes(c.goA) && c.nSw === 0 && c.left === 0, { cvId: c.cvId, goA: c.goA, want, nSw: c.nSw });
  ok('按下去到能出約一秒；存檔已經是換好的', ms < 1900 && sv.run.duel && sv.run.duel.p.hand[3].id === c.hand[3], { ms }); ok('不捲、沒有錯誤', c.sc[0] <= 0 && c.sc[1] <= 0 && !errs.length, { sc: c.sc, errs });
  await sleep(400); await tapAt(page, '.dl .v9o .v9go'); await page.waitForFunction(() => window.DipLabDuel.api().busy(), null, { timeout: 3000 }).catch(() => {}); const last = await page.evaluate(() => { const l = window.DipLabDuel.api().duel().log || []; return l.length ? JSON.stringify(l[l.length - 1]).slice(0, 200) : null; });
  await toHand(page, W, H, 2); const e = await rd(page); ok('換上來的那張接著一下就能出', e.n === 2 && e.hand[3] !== c.hand[3], { n: e.n, last, hand: e.hand[3] }); await ctx.close();
}]];
S.W3 = [['W3', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), a = await rd(page), k0 = page._clicks; await openI(page, 0); await tapAt(page, '.dl .v9o .v9go'); const taps = page._clicks - k0; await sleep(700); const m = await rd(page);
  ok('不用它：出一張一樣兩下；按下去那一刻兩處就收掉', taps === 2 && m.nSw === 0, { taps, nSw: m.nSw }); await toHand(page, W, H, 2); const c = await rd(page); await openI(page, 1); const o = await rd(page);
  ok('第 2 手：台上沒有那條、打開也沒有鈕', c.n === 2 && c.nSw === 0 && o.open && o.nSw === 0 && a.left === 1 && c.left === 0 && c.plRole === 'button' && /\btip\b/.test(c.plCls) && !/\bcan\b/.test(c.plCls) && !errs.length, { n: c.n, left: [a.left, c.left], role: c.plRole, cls: c.plCls, errs }); await ctx.close();   // v12 D-14：沒得換之後，那一疊是「點了看背包裡還有哪些」（.tip，也是鈕），不再是換唱片（.can）
}]];
S.W4 = [['W4 演出中點一下', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), a = await rd(page); await openI(page, 1); const bx = (await rd(page)).go; await tapAt(page, '.dl .v9sw'); await sleep(480); const t0 = Date.now(); await page.touchscreen.tap(bx[0] + bx[2] / 2, bx[1] + bx[3] / 2);   // 演出中點的那一下剛好在「出這張」上
  await page.waitForFunction(() => { const g = window.DipLabDuel.debug(); return g.swap && !g.swap.run; }, null, { timeout: 5000, polling: 20 }).catch(() => {}); const ms = Date.now() - t0; await sleep(500); const c = await rd(page);
  ok('直接看結果；不會出唱片、不會收起來', ms < 260 && c.n === 1 && c.open && c.hand[1] === a.pile[0] && c.nSw === 0 && !errs.length, { ms, n: c.n, open: c.open, errs }); await ctx.close();
}], ['W4 連點兩下鈕', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), a = await rd(page); await openI(page, 2); const B = (await rd(page)).btn.box, x = B[0] + B[2] / 2, y = B[1] + B[3] / 2; await page.touchscreen.tap(x, y); await sleep(110); await page.touchscreen.tap(x, y); await sleep(1700); const c = await rd(page);
  ok('只換一張、新的那張還開著、沒有出掉', c.hand[2] === a.pile[0] && c.pile.length === a.pile.length && c.pile[c.pile.length - 1] === a.hand[2] && c.open && c.n === 1 && !errs.length, { hand: [a.hand[2], c.hand[2]], open: c.open, n: c.n, errs }); await ctx.close();
}], ['W4 換完馬上點大封面', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H); await openI(page, 2); const cv = (await rd(page)).cv; await tapAt(page, '.dl .v9sw'); await page.waitForFunction(() => { const g = window.DipLabDuel.debug(); return g.swap && !g.swap.run && !g.swap.on; }, null, { timeout: 6000, polling: 20 }).catch(() => {});
  await page.touchscreen.tap(cv[0] + cv[2] / 2, cv[1] + cv[3] / 2); await sleep(400); const a = await rd(page); await sleep(400); await page.touchscreen.tap(cv[0] + cv[2] / 2, cv[1] + cv[3] / 2); await sleep(500); const c = await rd(page);
  ok('剛換完那一下不會收起來；看過了再點就收', a.open && !c.open && c.n === 1 && !errs.length, { a: a.open, c: c.open, errs }); await ctx.close();
}], ['W4 打開時同一個位置再點一下', async (W, H, ok) => {   // 台上那張的位置打開後剛好是鈕：手指沒移動又點一下＝當收起來，不會換掉
  const { ctx, page, errs } = await mk(W, H), a = await rd(page); await openI(page, 2); const B = (await rd(page)).btn.box; await tapAt(page, '.dl .v9o .v9cv'); await sleep(500);
  const hitI = await page.evaluate(([x, y]) => { const t = document.elementFromPoint(x, y), e = t && t.closest('.tile'); return e ? e.dataset.i : null; }, [B[0] + B[2] / 2, B[1] + B[3] / 2]); let c = null;
  if (hitI != null && hitI !== 'ace') { await page.touchscreen.tap(B[0] + B[2] / 2, B[1] + B[3] / 2); await sleep(330); await page.touchscreen.tap(B[0] + B[2] / 2, B[1] + B[3] / 2); await sleep(900); c = await rd(page); }
  ok('手指沒移動連點兩下不會換掉', c == null || (JSON.stringify(c.hand) === JSON.stringify(a.hand) && c.left === 1 && !errs.length), { hitI, left: c && c.left, errs }); await ctx.close();
}]];
S.W5 = [['W5 先播名盤', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), a = await rd(page); await tapAt(page, '.dl .hand .tile.ace .cvw'); await sleep(560); const x = await rd(page); await tapAt(page, '.dl .v9o .a10go'); await sleep(2200); const m = await rd(page); await openI(page, 4); const o = await rd(page); await tapAt(page, '.dl .v9sw'); await sleep(1500); const c = await rd(page);
  ok('名盤那一頁沒有這顆鈕；播完還能換', x.open && !x.btn && m.n === 1 && m.hp > a.hp && !!m.strip && !!o.btn && c.hand[4] === a.pile[0] && c.n === 1 && !errs.length, { ace: x.open, btn: x.btn, hp: [a.hp, m.hp], strip: !!m.strip, hand: c.hand[4], errs }); await ctx.close();
}], ['W5 先換再播', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), a = await rd(page); await openI(page, 0); await tapAt(page, '.dl .v9sw'); await sleep(1500); await tapAt(page, '.dl .v9o .v9cv'); await sleep(500); await tapAt(page, '.dl .hand .tile.ace .cvw'); await sleep(560); await tapAt(page, '.dl .v9o .a10go'); await sleep(2200); const c = await rd(page);
  ok('換完還能播名盤', c.hand[0] === a.pile[0] && c.hp > a.hp && c.n === 1 && c.nSw === 0 && !errs.length, { hp: [a.hp, c.hp], n: c.n, errs }); await ctx.close();
}]];
S.W6 = [['W6', async (W, H, ok) => {
  const { ctx, page, q, errs } = await mk(W, H), a = await rd(page); await back(page, q); const r1 = await rd(page); await openI(page, 2); const o = await rd(page);
  ok('還沒換就重新整理：還能換', r1.left === 1 && !!r1.strip && !!o.btn && JSON.stringify(r1.hand) === JSON.stringify(a.hand), { left: r1.left, strip: r1.strip });
  await tapAt(page, '.dl .v9sw'); await sleep(300); await back(page, q); const c = await rd(page); await openI(page, 2); const o2 = await rd(page);
  ok('演到一半重新整理：已經換好、不能再換、不會變回來', c.left === 0 && c.hand[2] === a.pile[0] && c.nSw === 0 && o2.open && o2.nSw === 0 && c.n === 1 && !errs.length, { left: c.left, hand: c.hand[2], want: a.pile[0], errs }); await ctx.close();
}]];
S.W7 = [['W7 沒有的時候', async (W, H, ok) => {
  for (const [nm, o] of [['這一趟沒有這個獎勵', { swap: 0 }], ['背包剛好五張、沒有剩', { bag: 5 }], ['?v9=0', { v9: '0', q: '&v9=0' }]]) {
    const { ctx, page, errs } = await mk(W, H, o), a = await rd(page); let c = a;
    if (o.v9 !== '0') { await openI(page, 1); c = await rd(page); }
    ok(nm + '：一個元素都沒有', a.nSw === 0 && c.nSw === 0 && !a.left && !errs.length, { left: a.left, pile: a.pile.length, open: c.open, errs }); await ctx.close();
  }
  { const { ctx, page, errs } = await mk(W, H, { bag: 6 }), a = await rd(page); await openI(page, 0); const c = await rd(page); await tapAt(page, '.dl .v9sw'); await sleep(1500); const d = await rd(page); ok('背包剩一張也換得到', a.pile.length === 1 && !!a.strip && !!c.btn && d.hand[0] === a.pile[0] && d.pile[0] === a.hand[0] && !errs.length, { pile: a.pile, now: d.pile, errs }); await ctx.close(); }
}], ['W7 切磋', async (W, H, ok) => {
  if (W !== 390 && !process.env.V11_ALL) { ok('切磋（只跑 390；V11_ALL=1 全跑）', true); return; }
  const { ctx, page, errs } = await mk(W, H, { q: '&fast=1&crowd=1', stop: true, seed: { pos: 6, hp: 60, maxHp: 60 } }), who = 'akai';
  await page.evaluate(a => { const c = window.__lab.crowd; c.close(); c.freezeAt([]); c.spawn(a, 'c-elec', { ms: 120000 }); }, who); await sleep(600); await page.evaluate(a => window.__lab.crowd.enc(a), who); let sheet = false;
  for (let k = 0; k < 4 && !sheet; k++) { let slot = null; const t0 = Date.now(); while (Date.now() - t0 < 20000 && !slot) { slot = await page.evaluate(a => { const s = window.__lab.crowd.enc(); if (!(s && s.ui && s.ui.phase === 'roam' && s.ui.who === a)) return null; const x = window.__lab.crowd.state().slots.find(x => x.on && x.who === a && !x.hidden && x.phase === 'stay' && !x.walking && x.y >= 150); return x ? x.slot : null; }, who); if (!slot) await sleep(150); }
    if (!slot) break; await tapHot(page, `h => h.id === 'cw-${slot}'`); sheet = await page.waitForSelector('.lb-sheet.float.enc', { timeout: 3000 }).then(() => true, () => false); }
  await sleep(500); const yes = sheet && await tapReady(page, '.lb-sheet.float.enc [data-a=encYes]'), dOk = await duelReady(page, 40000); await sleep(1200); const a = await rd(page), sv = await saveOf(page);
  ok('切磋：沒有；這一趟的獎勵還在', !!yes && dOk && a.nSw === 0 && a.left == null && a.pile.length > 0 && sv.run.tableSwap === 1 && !errs.length, { yes, dOk, left: a.left, nSw: a.nSw, errs }); await ctx.close();
}], ['W7 序章', async (W, H, ok) => {
  if (W !== 390 && !process.env.V11_ALL) { ok('序章（只跑 390；V11_ALL=1 全跑）', true); return; }
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), errs = []; page.on('pageerror', e => errs.push(e.message)); await openTitle(page, Q('&fast=1'));
  await page.evaluate(() => { const s = JSON.parse(localStorage.dipGameLab_v1 || 'null'); if (s) { s.career = Object.assign({}, s.career, { xp: 400, drawn: [2, 3] }); localStorage.dipGameLab_v1 = JSON.stringify(s); } }); await openTitle(page, Q('&fast=1'));
  await jsClick(page, '[data-a=push]'); const d = await prologueToDuel(page, 'direct'); await duelReady(page, 30000); await sleep(900); const a = d ? await rd(page) : null; ok('序章那一場沒有（樂歷已經 Lv 3 也一樣）', !!a && a.nSw === 0 && !a.left && !errs.length, { d, left: a && a.left, nSw: a && a.nSw, errs }); await ctx.close();
}]];
for (const hp of [1, 2]) (S.W8 = S.W8 || []).push(['W8 台上 ' + (5 + hp) + ' 張', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, { patch: `s.run.handPlus = ${hp};` }), U = await ui(page), a = await rd(page), sm = /\bsm\b/.test(a.plCls); await openI(page, 1); const o = await rd(page); await tapAt(page, '.dl .v9sw'); await sleep(1500); const c = await rd(page);
  ok('那條字看得到、不切；打開照樣能換', a.hand.length === 5 + hp && !!a.strip && a.strip.fit <= 0 && a.strip.t === (sm ? U.swapTagSm || U.swapTag : U.swapTag) && a.plRole === (sm ? 'img' : 'button') && !!o.btn && o.btn.hit && inside(o.btn.box, o.cv, 6) && c.hand[1] === a.pile[0] && c.nSw === 0 && !errs.length && o.sc[1] <= 0, { n: a.hand.length, strip: a.strip, cls: a.plCls, btn: o.btn, cv: o.cv, errs }); await ctx.close();
}]);
S.W9 = [['W9 減少動態', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), U = await ui(page), a = await rd(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await openI(page, 2); const t0 = Date.now(); await tapAt(page, '.dl .v9sw'); await page.waitForFunction(() => { const g = window.DipLabDuel.debug(); return g.swap && !g.swap.on; }, null, { timeout: 4000, polling: 16 }).catch(() => {}); const ms = Date.now() - t0, c = await rd(page);
  const rm = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches); ok('減少動態：按下去就是新的那張；讀屏念得出來', rm && ms < 400 && c.hand[2] === a.pile[0] && c.open && !!c.sr && c.sr.length > 8 && !/[{}]|《《|undefined/.test(c.sr) && c.sr.indexOf(U.swapDone.slice(0, 3)) === 0 && !errs.length, { rm, ms, sr: c.sr, errs }); await ctx.close();
}], ['W9 ?fast=1', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, { q: '&fast=1' }), a = await rd(page); await openI(page, 2); await tapAt(page, '.dl .v9sw'); await sleep(120); const c = await rd(page); ok('?fast=1：按下去就是新的那張', c.hand[2] === a.pile[0] && c.run === false && c.nSw === 0 && !errs.length, { hand: c.hand[2], run: c.run, errs }); await ctx.close();
}], ['W9 鍵盤', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), a = await rd(page); await openI(page, 2); await page.focus('.dl .v9sw'); await page.keyboard.press('Enter'); await sleep(1500); const c = await rd(page); ok('鍵盤 Enter 按得動、焦點留在新的那張', c.hand[2] === a.pile[0] && c.open && /v9cv/.test(c.foc) && c.n === 1 && !errs.length, { foc: c.foc, n: c.n, errs }); await ctx.close();
}]];
S.W10 = [['W10', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), z = await rd(page), wk = await page.evaluate(() => window.DipLabEngine.weakOnTable(window.DipLabDuel.api().duel())), x = z.pl[0] + z.pl[2] / 2, y = z.pl[1] + z.pl[3] / 2, tap = () => page.touchscreen.tap(x, y);
  await tap(); await sleep(700); const a = await rd(page); ok('點背包那一疊：打開台上最弱那張、鈕看得到點得到', a.open && a.cvId.indexOf(z.hand[wk]) === 0 && !!a.btn && a.btn.hit && a.n === 1 && a.left === 1, { wk, cvId: a.cvId, btn: a.btn && a.btn.hit });
  await tap(); await sleep(600); const c = await rd(page); ok('隔 0.7 秒再點同一處：收起來、不會出掉', !c.open && c.n === 1 && c.left === 1, { open: c.open, n: c.n });
  for (let k = 0; k < 3; k++) { await tap(); await sleep(110); } await sleep(900); const d = await rd(page); ok('連點三下：不會出掉、不會換掉', d.n === 1 && d.left === 1 && !errs.length, { open: d.open, n: d.n, errs }); await ctx.close();
}], ['W10 改屬性再出', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), z = await rd(page); await page.touchscreen.tap(z.pl[0] + z.pl[2] / 2, z.pl[1] + z.pl[3] / 2); await sleep(450);
  const at = s => page.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s), p = await at('.dl .v9alt'), g = await at('.dl .v9go'); await page.touchscreen.tap(...p); await sleep(350); await page.touchscreen.tap(...g); await sleep(120);
  const c = await page.evaluate(() => { const l = window.DipLabDuel.api().log || [], t = typeof l === 'function' ? l() : l; return { open: !!document.querySelector('.dl .v9o:not([hidden]) .v9go'), busy: !!document.querySelector('.dl.busy') || window.DipLabDuel.debug().S && window.DipLabDuel.debug().S.busy, t: (t || []).slice(-4) }; }); await sleep(3500);
  const n = await page.evaluate(() => (window.DipLabDuel.api().duel().log || []).length); ok('點背包打開 → 改屬性 → 馬上按「出這張」：真的出掉、不是收起來', n >= 1 && !errs.length, { n, c, errs }); await ctx.close();
}], ['W10 鍵盤', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H); await page.focus('.dl .hand .v9pl'); await page.keyboard.press('Enter'); await sleep(600); const a = await rd(page); ok('背包那一疊按 Enter 也打得開', a.open && !!a.btn && a.n === 1 && !errs.length, { open: a.open, errs }); await ctx.close();
}], ['W10 演出中暫停', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), a = await rd(page); await openI(page, 2); await tapAt(page, '.dl .v9sw'); await sleep(150); await page.evaluate(() => window.DipLabDuel.api().hold(true)); await sleep(900); const m = await rd(page); await page.evaluate(() => window.DipLabDuel.api().hold(false)); await sleep(1300); const c = await rd(page);
  ok('停得住、放開照樣演完、不留東西', m.run === true && c.run === false && c.open && c.hand[2] === a.pile[0] && c.n === 1 && !(await page.evaluate(() => document.querySelector('.v9o .v9pl') || document.querySelector('.v9swg'))) && !errs.length, { m: m.run, c: c.run, errs }); await ctx.close();
}]];
S.W11 = [['W11', async (W, H, ok) => {
  for (const sw of [1, 0]) {
    const { ctx, page, errs } = await mk(W, H, { swap: sw }), U = await ui(page); await page.evaluate(() => { const e = [...document.querySelectorAll('#top button, .lb-top button')].find(x => /規則|說明/.test(x.getAttribute('aria-label') || '') || x.textContent.trim() === '?'); if (e) e.click(); }); await page.waitForSelector('.lb-modal .rx12', { timeout: 5000 }).catch(() => {}); await sleep(400);
    const r = await page.evaluate(() => { const m = document.querySelector('.lb-modal'); if (!m) return null; const sc = [...m.querySelectorAll('*')].concat(m).filter(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)).length, u = m.querySelector('.rx12'); return { sc, ln: u ? [...u.querySelectorAll('[data-rx=deck] span,[data-rx=swap] span')].map(x => x.textContent) : [], bt: m.innerText.length }; });
    ok(sw ? '規則卡：多一句、不捲' : '沒有這個獎勵：規則卡沒有那一句', !!r && r.sc === 0 && r.ln.includes(U.swapRule) === !!sw && r.ln[0] === U.deckRule && !errs.length, r); await ctx.close();
  }
}]];
S.W12 = [['W12', async (W, H, ok) => {
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), errs = []; page.on('pageerror', e => errs.push(e.message)); await openTitle(page, Q('&try=1')); const U = await ui(page); await tapAt(page, '.lb-try-chip'); await sleep(450);
  const p = await page.evaluate(() => { const P = document.querySelector('.lb-try'), e = P && P.querySelector('[data-t=swap]'); let s = e; while (s && !s.classList.contains('sec')) s = s.previousElementSibling; return { sec: s && s.textContent, t: e && e.firstChild.textContent, sub: e && (e.querySelector('.sub') || {}).textContent, k: e && e.dataset.t, w: e ? e.scrollWidth - e.clientWidth : 9 }; });
  await page.evaluate(() => { const e = document.querySelector('.lb-try [data-t=swap]'); if (e) e.scrollIntoView({ block: 'center' }); }); await sleep(120);   // v15 上面多了結算三顆：這一顆要往下捲才看得到
  await tapAt(page, '.lb-try [data-t=swap]'); const d = await duelReady(page, 40000); await sleep(1200); const a = d ? await rd(page) : null;
  ok('試玩面板有這一段；按下去直接開打、有得換', p.sec === U.trySwapSec && p.t === U.trySwap && p.sub === U.trySwapSub && p.k === 'swap' && p.w <= 0 && !!a && a.left === 1 && !!a.strip && a.pile.length >= 1 && !errs.length, { p, left: a && a.left, pile: a && a.pile.length, errs }); await ctx.close();
}]];
S.W13 = [['W13', async (W, H, ok) => {
  const go = async swap => {
    const { ctx, page, errs } = await mk(W, H, { stop: true, seed: { pos: 1, runNo: 1 }, seen: { giftFirst: false } }); await sleep(500); await clearSay(page); await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); if (!swap) await sleep(1500); const a = await rd(page), five = await page.evaluate(() => window.DipLabDuel.api().view().hand.every(c => c && window.DipLabEngine.isGift(window.__lab.run, window.DipLabContent, c.id)));
    let sw = null; if (swap) sw = await page.evaluate(() => { const A = window.DipLabDuel.api(), said = [...document.querySelectorAll('.ds-say.owner')].length; document.querySelector('.dl .hand .tile[data-i="2"] .cvw').click(); const r = A.swap(); return [r, said]; });   // 上桌那一刻就換（用程式按：搶在老闆開口之前）
    if (swap) await sleep(1600);
    await tapSay(page, '.ds-say.wait', 900); let t = ''; for (let i = 0; i < 12; i++) { await sleep(200); t = await page.evaluate(() => [...document.querySelectorAll('.ds-say')].map(e => e.innerText).join('|')); if (/先用我/.test(t)) break; } const c = await rd(page), sv = await saveOf(page); await ctx.close();
    return { t, sw, left: [a.left, c.left], five, errs, seen: !!(sv.seen || {}).giftFirst };
  };
  const [x, y] = await Promise.all([go(false), go(true)]);
  ok('第 1 位客人：沒換＝老闆說「先用我送你的五張」；換掉一張之後就不說', x.five && x.left[0] === 1 && /先用我送你的五張/.test(x.t) && y.five && y.left[1] === 0 && !/先用我/.test(y.t) && !y.seen && y.sw[0] === true && y.sw[1] === 0 && !x.errs.length && !y.errs.length, { x, y });
}]];
S.W14 = [['W14', async (W, H, ok) => {
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), errs = []; page.on('pageerror', e => errs.push(e.message)); await openTitle(page, Q()); const RUN0 = { seedKey: '20261101', runNo: 1, ace: 'hall', result: 'dead', reached: 4, bestStreak: 2, taken: 0, wins: 3, level: 2, checkpoints: [] };
  await page.evaluate(R => { localStorage.dipGameLab_v1 = JSON.stringify({ v: 8, seen: { night: true, apexPick: true, unlockHint: true }, learned: {}, settings: { fastAnim: false, sound: false, autoNext: true }, player: null, run: null, runs: [R], best: { far: 4, checkpoints: [], bestStreak: 2 }, shelf: {}, relics: [], tutorialDone: true, prologueDone: true, lastAce: 'hall', career: { xp: 160, drawn: [2], spent: {}, off: false }, lexpBank: { base: 0, gig: 0, home: 0, promo: 0, packet: 0, demo: 0, runs: 0 } }); }, RUN0); await openTitle(page, Q()); await sleep(900);
  const x = await page.evaluate(() => { const nm = window.DipLabContent.career.ui.ladder.swap1, e = [...document.querySelectorAll('button')].find(b => /樂歷/.test(b.textContent) && b.getBoundingClientRect().width > 0 && b.closest('#panel')), vis = e ? [...e.querySelectorAll('*')].concat(e).filter(z => z.children.length === 0 && z.getBoundingClientRect().width > 0).map(z => z.textContent).join('') : ''; return { nm, vis, box: e ? [e.scrollWidth - e.clientWidth, Math.round(e.getBoundingClientRect().height)] : null }; });
  await page.evaluate(() => { const c = document.querySelector('[data-a=career], [data-page=career]'); if (c) c.click(); }); await sleep(800); await page.evaluate(() => { const t = [...document.querySelectorAll('.lb-page [role=tab]')]; const g = t.find(e => /等級/.test(e.textContent)) || t[1]; if (g) g.click(); }); await sleep(400);
  const p = await page.evaluate(() => { const P = document.querySelector('.lb-page'); return P ? { li: [...P.querySelectorAll('.cx-ladder li')].map(l => l.textContent.trim()), h: [...P.querySelectorAll('.cx-ladder li')].map(l => Math.round(l.getBoundingClientRect().height)), bad: /替補/.test(P.textContent) } : null; });
  ok('標題那行放得下；樂歷頁 Lv 3 寫的是這個、一行、不寫替補', !!x.box && x.box[0] <= 0 && !!p && p.li.some(t => t === 'Lv3 ' + x.nm) && new Set(p.h).size === 1 && !p.bad && !errs.length, { x, p, errs });
  await patch(page, 's.career.xp = 230; s.career.drawn = [2]; s.lexpBank.base = 50; s.lexpBank.runs = 1;'); await openTitle(page, Q()); const cd = await page.waitForSelector('.lb-sheet.cxcard', { timeout: 6000 }).then(() => true, () => false); await sleep(600);
  const k = await page.evaluate(() => { const U = window.DipLabContent.career.ui, m = document.querySelector('.lb-sheet.cxcard'), e = m && [...m.querySelectorAll('*')].find(z => !z.children.length && z.textContent.trim() === U.ladderOpen.replace('{name}', U.ladder.swap1)); return { hd: m && (m.querySelector('.cx-hd b') || {}).textContent, line: !!e, h: e ? Math.round(e.getBoundingClientRect().height) : null, bad: !!m && /替補/.test(m.textContent), more: !!m && m.textContent.includes(U.goTalent) }; });
  ok('升到 Lv 3 的過場卡：寫「開了：開打換一張台上的唱片」、一行', cd && k.line && k.h <= 24 && !k.bad && /Lv 3/.test(k.hd || '') && !errs.length, { k, errs });
  const how = () => page.evaluate(() => { const U = window.DipLabContent.career.ui, m = document.querySelector('.lb-sheet.cxcard'), e = m && [...m.querySelectorAll('.cx-open.tr')].find(z => z.textContent === U.ladderHow.swap1), c = m && m.querySelector('.cx-card'), r = c && c.getBoundingClientRect(); return { how: !!e, h: e ? Math.round(e.getBoundingClientRect().height) : null, fs: e ? parseFloat(getComputedStyle(e).fontSize) : 0, list: !!m && !!m.querySelector('.cx-card.list'), fit: !!r && r.top >= 0 && r.bottom <= innerHeight && c.scrollHeight <= c.clientHeight + 1 && m.scrollHeight <= m.clientHeight + 1 }; }), h1 = await how();
  await patch(page, 's.career.xp = 60; s.career.drawn = []; s.lexpBank.base = 260; s.lexpBank.runs = 1;'); await openTitle(page, Q()); const cd2 = await page.waitForSelector('.lb-sheet.cxcard', { timeout: 6000 }).then(() => true, () => false); await sleep(600); const h2 = await how();
  ok('過場卡下面一行小字教怎麼換；一次升好幾級也有、放得下', h1.how && h1.h <= 20 && h1.fs >= 12 && h1.fit && cd2 && h2.how && h2.list && h2.fit && !errs.length, { h1, h2, errs }); await ctx.close();
}]];
S.W15 = [['W15', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, { seed: { pos: 3, retryLeft: 1 } }), a = await rd(page); await openI(page, 2); await tapAt(page, '.dl .v9sw'); await sleep(1500); const c = await rd(page), n0 = await page.evaluate(() => { window.__d0 = window.DipLabDuel.api().duel(); window.__lab.forceLose(); return (window.__lab.run.pending || {}).type || null; }); let at = null, menu = null; const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    const x = await page.evaluate(() => { const o = [...document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt')]; return { s: window.__lab.screen(), m: o.map(e => e.textContent.trim()), arming: !!document.querySelector('.lb-dq .menu.arming'), nx: !!document.querySelector('.lb-dq .nx.on'), fresh: !!(window.DipLabDuel.api() && window.DipLabDuel.api().duel() !== window.__d0), hold: !!document.querySelector('.dl .callout.wait') }; });
    if (x.s === 'duel' && x.fresh) { at = 'duel'; break; } if (x.s === 'end') { at = 'end'; break; }
    if (menu && x.s === 'night') { await retryDuel(page); continue; }   // v171：先回店裡、再走過去開打
    if (x.m.length && !x.arming) { menu = menu || x.m; await sleep(400); await tapAt(page, '.lb-dq .lb-dqopt[data-i="0"]').catch(() => {}); } else if (x.nx) await jsClick(page, '.lb-dq'); else if (x.hold) await page.touchscreen.tap(W / 2, H * .55); await sleep(220);
  }
  await duelReady(page, 30000); await sleep(1300); await clearSay(page); const d = await rd(page);
  ok('說情再打一次＝新的一場：又能換一張', a.left === 1 && c.left === 0 && n0 === 'retry' && at === 'duel' && d.n === 1 && d.left === 1 && !!d.strip && !errs.length, { pending: n0, at, menu, left: [a.left, c.left, d.left], strip: d.strip, errs }); await ctx.close();
}]];

for (const [W, H] of sizes) {
  const sz = W + 'x' + H, jobs = Object.keys(S).filter(k => !ONLY.length || ONLY.includes(k)).flatMap(k => S[k]);
  await Promise.all(Array.from({ length: +(process.env.V11_P || 3) }, async () => { while (jobs.length) { const [nm, fn] = jobs.shift(); const ok = (t, c, d) => record(nm, sz, !!c, t + '　' + JSON.stringify(d == null ? '' : d).slice(0, 700)); try { await fn(W, H, ok); } catch (e) { ok('例外', false, String(e.stack || e).slice(0, 500)); } } }));
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} PASS`); process.exit(bad.length ? 1 : 0);
