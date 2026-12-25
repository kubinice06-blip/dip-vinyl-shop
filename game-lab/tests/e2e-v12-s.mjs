// tests/e2e-v12-s.mjs — v143「一趟的流程」（S 線；規格 S-04～S-07、S-11、S-17、S-18、D-11 後半；合併報告 17、26、37）
// 跑法：LAB_BASE=http://localhost:8804 node tests/e2e-v12-s.mjs（預設 390x664；LAB_SIZES 換尺寸）。一次一頁。
//   一個尺寸全部跑約 3 分鐘，單支要壓在 110 秒內就分段：S_ONLY=1,2,3　S_ONLY=4,5,6　S_ONLY=7,8　S_ONLY=9,10,11
//   一律新牌桌（v9），不看 LAB_V9；11 是 ?v9=0：這一批的字一個都不出現。
//   1  S-04 輸了：三顆選單（小字的聲望＝這一場開始前的）→ 真手指點「先回店裡準備」→ 來客那行、大鈕、機會用掉 → 重新整理接得回來 → 再打一次＝同一位、同一副唱片；第二次輸＝沒有「回店裡」
//   2  S-05 結算（真手指打到輸）：第一行＝引擎最後一手的數字；三個數字跑完＝這一趟的；不用捲、字 12px 以上；到了結算不再播輸的聲音；沒挑就按「再挑戰一趟」＝先提醒、還在這一頁
//   3  S-06 帶走一張（接著 2）：好的排前面；三句說明、買的不在清單裡；挑了＝真的擁有、金框換字
//   4  S-07 來客列：五位都有「i」；藏家寫的星數＝他真的帶的那張；「離下個中繼點…」點得開、點別處收；達人、兩樣都 0 的客人卡各多一行
//   5  S-11 一次一件：第二張王牌＋盆栽長大＋委託同時到＝先老闆那句（等點、不自己收）、點掉才輪到下一件；點小封面＝開「帶哪一張？」；剛解鎖的派下一趟第 1 位前講一次
//   6  D-11 後半：輸的那一場有唱片聽膩了＝選單上面講
//   7  S-17 樂歷頁：三句字；有點數＝點得下去的那幾格亮（跟引擎 boardView 一致）；「去點天賦」開到天賦那一頁；第一趟結束講一次動畫加速（升級卡收掉才出、等點、第二趟不講）
//   8  S-18 打贏藏家領獎頁：「聽膩」泡泡整個在舞台框裡（標題右邊那格不切字）；木箱的三張封面在翻開之前就抓好
//   9  S-18 老闆送五張那頁：藝人名、專輯名不切、面板不捲；紀錄頁藝人名不切、字 12px 以上
//   10 合併報告 37：切磋邀請單多一行「切磋照舊玩法…」
//   12 打完藏家的領獎頁：換一輪就好了的唱片不說它聽膩、老闆也不叫人去喝冬瓜茶；真的膩得深的、第 4 位照說
//   11 ?v9=0：選單兩顆、來客、結算都沒有這一批的字；11b 沒有兩支同名的函式、規則頁「為什麼這樣剋」那行有字
import fs from 'fs';
import { launch, newPage, record, results, sleep, Q, URL0, SEED, jsClick, waitScreen, duelReady, seedRun, openTitle as openTitle0, tapAt, tapReady, advanceUntil, passStamp, passTally, prologueToDuel } from './e2e-lib.mjs';

const ONLY = (process.env.S_ONLY || '').split(',').filter(Boolean), want = n => !ONLY.length || ONLY.includes(String(n));
const SIZES = (process.env.LAB_SIZES || '390x664').split(',').filter(Boolean).map(s => s.split('x').map(Number));
const openTitle = (p, q) => openTitle0(p, q).catch(() => openTitle0(p, q));   // 機器很忙時標題 8 秒還沒好：再開一次
const J = JSON.stringify, C = (p, f, a) => p.evaluate(f, a);
const b = await launch();
let SZ = '';
const rec = (n, ok, d) => record(n, SZ, !!ok, typeof d === 'string' ? d : J(d));

// 看過的小提示一律先記看過（要測哪一則就在 seen 裡關掉）
const SEEN = { v8blind: true, v8ask: true, unlockHint: true, counterSell: true, aceSwap: true, lotHint: true, lotAll: true, lotTold: true, bossSay: true, againTold: false, night: true, plantFirst: true, swapHint: true, regHint: true, zhouHint: true, today: true, fastTip: true };
async function open(W, H, o = {}, extra = '', v9 = '1') {
  const { ctx, page } = await newPage(b, W, H, { v9 });
  page.setDefaultTimeout(20000);
  await openTitle(page, Q(extra));
  await seedRun(page, Object.assign({ v7: '1', v9, ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED }, o, { seen: Object.assign({}, SEEN, o.seen || {}) }));
  if (o.patch) await C(page, src => { const s = JSON.parse(localStorage.dipGameLab_v1); (new Function('s', 'r', 'E', 'C', src))(s, s.run, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, o.patch);
  await openTitle(page, Q(extra)); await jsClick(page, '[data-a=cont]');
  return { ctx, page };
}
const T = (page, sel) => C(page, s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const FL = page => C(page, () => window.DipLabContent.flow.ui);
const fill = (s, o) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => (o && o[k] != null ? String(o[k]) : m));
// 畫面上看得到、小於 12px 的字（不看封面角落的籤與箭頭）；被切掉的字（overflow hidden、放不下）
// 畫面上印出來的「{n}」「{hp}」＝字裡的代號沒人代入（期望值跟畫面同一份字代出來的，拼錯會兩邊一起錯、比不出來，所以另外找）
const holes = page => C(page, () => [...new Set((document.body.innerText.match(/\{\w+\}/g) || []))]);
const small = (page, sel) => C(page, s => { const out = [], root = document.querySelector(s); if (!root) return ['沒有 ' + s]; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, t = n.nodeValue.trim(), e = n.parentElement; if (!t || !e || e.closest('.lb-cv,.cvb,[aria-hidden=true]')) continue; const r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect(); if (q.width < 2 || q.height < 2) continue; if (parseFloat(getComputedStyle(e).fontSize) < 12) out.push(t.slice(0, 14)); }
  return [...new Set(out)]; }, sel);
const cut = (page, sel) => C(page, s => [...document.querySelectorAll(s)].filter(e => e.getBoundingClientRect().width > 1 && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) && /hidden|clip/.test(getComputedStyle(e).overflow + getComputedStyle(e).overflowX)).map(e => e.textContent.slice(0, 24)), sel);
const noScr = (page, sel) => C(page, s => { const e = document.querySelector(s); return !e || e.scrollHeight <= e.clientHeight + 1; }, sel);
async function toDuel(page) {                      // 來客 → 對決（藏家要先走門口那段對白）
  await waitScreen(page, 'night'); await sleep(500); await tapReady(page, '[data-a=go]', 8000);
  for (let k = 0; k < 60; k++) { const s = await C(page, () => [window.__lab.screen(), !!document.querySelector('.lb-dqopt')]); if (s[0] === 'duel') break; if (s[1]) await tapReady(page, '.lb-dqopt', 3000); else if (s[0] === 'scene' && await page.$('.lb-dq .nx.on')) await jsClick(page, '.lb-dq'); await sleep(200); }
  return duelReady(page, 30000);
}
async function toMenu(page) {                      // 打完（輸）→ 老闆說情那張選單
  for (let k = 0; k < 80; k++) { const s = await C(page, () => [window.__lab.screen(), !!document.querySelector('.lb-dq.hasmenu .lb-dqopt')]); if (s[1]) { await sleep(500); return true; } if (s[0] === 'end') return false; if (await page.$('.kost.on.wait')) await passStamp(page, 1500).catch(() => {}); if (await page.$('.lb-dq .nx.on')) await jsClick(page, '.lb-dq'); await sleep(200); }
  return false;
}
async function toEnd(page, ms = 45000) {
  const v = page.viewportSize(), t0 = Date.now();
  while (Date.now() - t0 < ms) { const s = await C(page, () => [window.__lab.screen(), !!document.querySelector('.dl .callout.wait'), !!document.querySelector('.kost.on.wait')]); if (s[0] === 'end') return true; if (s[2]) await passStamp(page, 1500).catch(() => {}); else if (s[1]) await page.touchscreen.tap(6, v.height * .6); else if (s[0] === 'scene') await page.touchscreen.tap(v.width / 2, v.height * .9); await sleep(120); }
  return false;
}
const tapSel = async (page, sel, ms = 6000) => { const ok = await tapReady(page, sel, ms); await sleep(150); return ok; };
// 真的手指：按下去、停 0.12 秒、放開（touchscreen.tap 按下與放開之間沒有間隔，「按下就收、放開又開」這種錯看不出來）
async function press(ctx, page, at, ms = 120) {
  const c = page.__cdp || (page.__cdp = await ctx.newCDPSession(page)); let q = at;
  if (typeof at === 'string') { const r = await (await page.waitForSelector(at, { timeout: 6000 })).boundingBox(); q = [r.x + r.width / 2, r.y + r.height / 2]; }
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q[0], y: q[1] }] }); await sleep(ms); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(400);
}
const opts = page => C(page, () => [...document.querySelectorAll('.lb-dqopt')].map(x => x.innerText.replace(/[▸▶]/g, '').replace(/\s+/g, ' ').trim()));   // 箭頭是游標、不是字
const enemy = page => C(page, () => { const d = window.__lab.rawDuel(); return [d.e.id, d.e.deckIds.slice().sort().join('|')]; });
// 真手指打一手：在盤面複本上用引擎把台上每一張、每一種屬性各出一次，挑「這一手就輸」的那個（沒有＝扣最多的）
async function throwBad(page) {
  await duelReady(page, 25000);
  const a = await C(page, () => { const E = window.DipLabEngine, d0 = JSON.stringify(window.__lab.rawDuel()), d = JSON.parse(d0), out = [];
    (d.p.hand || []).forEach((c, i) => { if (!c) return; ['c', 'o', 'h'].forEach(at => { const x = JSON.parse(d0), act = { i, attr: at }; if (!E.isLegal(x, act)) return; const cl = (E.resolveTurn(x, act) || []).filter(v => v && v.type === 'clash')[0] || {}; out.push({ i, attr: at, toP: cl.toP | 0, over: x.over }); }); });
    return out.filter(x => x.over === 'lose')[0] || out.sort((p, q) => q.toP - p.toP)[0]; });
  if (!a) return null;
  await tapAt(page, `.dl .hand .tile[data-i="${a.i}"] .cvw`); await sleep(450);
  if (await C(page, () => (document.querySelector('.v9go') || { dataset: {} }).dataset.a) !== a.attr) { await tapAt(page, `.dl .v9o .v9alt[data-a="${a.attr}"]`); await sleep(350); }
  await tapAt(page, '.dl .v9o .v9go'); return a;
}

for (const [W, H] of SIZES) {
  SZ = W + 'x' + H;
  // ---------------------------------------------------------------- 1 S-04
  if (want(1)) try {
    const { ctx, page } = await open(W, H, { pos: 3, hp: 11, money: 5200 }), F = await FL(page);
    await toDuel(page); const e0 = await enemy(page), hp0 = await C(page, () => window.__lab.rawDuel().p.hp);
    await C(page, () => window.__lab.forceLose()); const m = await toMenu(page), o = await opts(page), hl = await holes(page);
    const dl = await C(page, () => window.DipLabEndPage.deal(window.__lab.run));   // v15：第一顆後面多一句「講好的還在：多翻一張」
    const wantO = [F.retry.go + ' ' + fill(F.retry.goSub, { hp: hp0 }) + (dl ? '。' + dl : ''), F.retry.shop + ' ' + F.retry.shopSub, F.retry.end + ' ' + F.retry.endSub].map(t => t.replace('▶ ', ''));
    rec('1a', m && /講好的還在/.test(dl) && J(o) === J(wantO) && !hl.length && o.every(t => /\d/.test(t) || !/聲望/.test(t)), { 選單: o, 沒代入的字: hl });
    await tapSel(page, '.lb-dqopt[data-i="1"]'); await waitScreen(page, 'night'); await sleep(1500);
    const rd = () => C(page, () => { const r = window.__lab.run; return { nh: document.querySelector('.lb-night .nh').innerText.replace(/\s+/g, ' '), go: (document.querySelector('.lb-night [data-a=go] .wt-x b') || document.querySelector('.lb-night [data-a=go]')).innerText.trim(), left: r.retryLeft, again: r.again && [r.again.pos, r.again.id], pend: r.pending, over: !!r.over }; });
    const n1 = await rd(), nm = await C(page, () => { const r = window.__lab.run; return window.DipLabContent.enemies[r.again.id].name; });
    await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(900); const n2 = await rd();
    // v15：有小圖那顆寫不下的時候收掉「第 3 位」（want.js，頂欄就有）
    rec('1b', n1.nh.includes(F.againSub) && [fill(F.nextAgain, { n: 3, name: nm }), fill(F.nextAgain, { n: 3, name: nm }).replace(/第[^　]*　/, '')].includes(n1.go) && n1.left === 0 && !!n1.again && !n1.pend && J(n1.again) === J(n2.again) && n2.go === n1.go, { 回店裡: n1, 重新整理: n2.go });
    await C(page, () => { const x = document.querySelector('.ds-say.wait'); if (x) x.click(); }); await toDuel(page); const e1 = await enemy(page), a1 = await C(page, () => !!window.__lab.run.again);
    rec('1c', J(e0) === J(e1) && !a1, { 同一位同一副: J(e0) === J(e1), 客人: e1[0] });
    await C(page, () => window.__lab.forceLose()); const m2 = await toMenu(page), o2 = m2 ? await opts(page) : [];
    rec('1d', !o2.some(t => t.includes(F.retry.shop.replace('▶ ', ''))), { 第二次輸: m2 ? o2 : '直接結束' });
    await ctx.close();
  } catch (e) { rec(1, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 2、3 S-05、S-06
  if (want(2) || want(3)) try {
    const { ctx, page } = await open(W, H, { v15: false, pos: 3, hp: 3, money: 2600, seen: { fastTip: true }, patch: "s.seen.againTold = true; r.retryLeft = 0; r.safety = false; const ids = Object.keys(C.cards).filter(x => !C.cards[x].tier && r.bag.indexOf(x) < 0 && !(s.shelf[x] && s.shelf[x].own)).slice(40, 46); r.entered = (r.entered || []).concat(ids); r.bag = r.bag.concat(ids.slice(0, 2)); r.stats.bought = ids.slice(0, 1);" }), F = await FL(page);
    await toDuel(page); let hands = 0;
    for (; hands < 8; hands++) { if (await C(page, () => window.__lab.screen() !== 'duel' || !!(window.__lab.rawDuel() || {}).over)) break; await throwBad(page); await C(page, () => 1); for (let k = 0; k < 40; k++) { await sleep(200); const s = await C(page, () => [window.__lab.screen(), !!document.querySelector('.dl .callout.wait'), !!(window.__lab.rawDuel() || {}).over, !!document.querySelector('.kost.on.wait')]); if (s[0] !== 'duel' || s[2]) break; if (s[1]) { await page.touchscreen.tap(6, H * .6); await sleep(500); break; } } }
    await C(page, () => { window.__sfx = []; const f = window.DipLabFx, o = f.sfx; f.sfx = function (n) { window.__sfx.push([n, window.__lab.screen()]); return o.apply(this, arguments); }; });
    const at = await toEnd(page); await sleep(4200);
    const r2 = await C(page, () => { const r = window.__lab.run, L = r.lastLoss || {}, log = (r.lastFight || {}).log || [], q = s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; };
      return { why: q('.lb-screen.end .ed-why'), L, last: log[log.length - 1] || null, nums: [...document.querySelectorAll('.lb-screen.end .rn')].map(x => +x.textContent), real: [r.pos | 0, r.bestStreak | 0, (r.taken | 0) + (r.aceId || (window.DipLabContent.aces || {})[r.ace] ? 1 : 0)], lose: (window.__sfx || []).filter(x => x[0] === 'lose' && x[1] === 'end').length, sfx: (window.__sfx || []).filter(x => x[1] === 'end').map(x => x[0]).join(' ') }; });
    const zh = { c: '經典', o: '冷門', h: '硬蕊' }, d = r2.last ? (r2.last.toP | 0) : 0;
    if (want(2)) {
      rec('2a', at && !!r2.why && r2.why.includes('扣 ' + d) && r2.why.includes(zh[(r2.last || {}).eAttr] || '？'), { 第一行: r2.why, 引擎: r2.last && [r2.last.eAttr, r2.last.pAttr, r2.last.toP] });
      rec('2b', J(r2.nums) === J(r2.real) && (await noScr(page, '.lb-screen.end .lb-scroll')), { 三個數字: r2.nums, 引擎: r2.real, 不用捲: await noScr(page, '.lb-screen.end .lb-scroll') });
      rec('2c', !r2.lose && !(await small(page, '.lb-screen.end')).length && !(await holes(page)).length, { 結算頁聲音: r2.sfx, 小字: await small(page, '.lb-screen.end'), 沒代入的字: await holes(page) });
    }
    for (let k = 0; k < 6 && await page.$('.lb-sheet.cxcard'); k++) { await tapSel(page, '.lb-sheet.cxcard .lb-btn.pri', 2000); await sleep(350); }
    await tapSel(page, '.lb-screen.end [data-a=again]'); await sleep(400);
    if (want(2)) rec('2d', (await T(page, '.lb-screen.end [data-a=again]')) === F.keepWarn && await C(page, () => window.__lab.screen() === 'end'), { 提醒: await T(page, '.lb-screen.end [data-a=again]') });
    if (want(3)) {
      await tapSel(page, '.lb-keep'); await sleep(700);
      const k3 = await C(page, () => { const E = window.DipLabEngine, Cn = window.DipLabContent, S = document.querySelector('.lb-sheet.keep'); return { note: S && S.querySelector('.note').innerText.replace(/\s+/g, ' '), ids: S ? [...S.querySelectorAll('[data-pick]')].map(x => x.getAttribute('data-pick') || (x.closest('[data-cid]') || { getAttribute() {} }).getAttribute('data-cid')) : [], peaks: S ? [...S.querySelectorAll('.lb-keeps [data-cid]')].filter(x => x.classList.contains('lb-ct')).map(x => E.peak(Cn.cards[x.getAttribute('data-cid')])) : [], bought: window.__lab.run.stats.bought || [] }; });
      const all3 = [F.keepSub, F.keepStar, F.keepBuy].every(t => (k3.note || '').replace(/\s/g, '').includes(t.replace(/\s/g, '')));
      rec('3a', all3 && k3.peaks.length > 1 && k3.peaks.every((v, i) => !i || k3.peaks[i - 1] >= v) && !k3.bought.some(x => k3.ids.includes(x)), k3);
      await tapSel(page, '.lb-sheet.keep [data-pick]'); await sleep(1300); const showTx = await T(page, '.lb-sheet.keepshow');
      await tapSel(page, '.lb-sheet.keepshow [data-a=ok]'); await sleep(1200);
      const got = await C(page, () => { const id = window.__lab.run.kept, s = window.__lab.save.shelf[id]; return { id, own: !!(s && s.own), box: (document.querySelector('.lb-keep.done') || { innerText: '' }).innerText.replace(/\s+/g, ' ') }; });
      rec('3b', !!got.id && got.own && got.box.includes(F.keepDone) && (await noScr(page, '.lb-screen.end .lb-scroll')), { got, 演出: (showTx || '').slice(0, 60) });
    }
    await ctx.close();
  } catch (e) { rec(2, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 4 S-07
  if (want(4)) try {
    const { ctx, page } = await open(W, H, { pos: 2, hp: 12, money: 1200 }), F = await FL(page); await waitScreen(page, 'night'); await sleep(900);
    // 藏家那張真的幾星：把這一趟複製一份跳到第 5 位開打，看他的牌組裡最高的那一張
    const ro = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent, q = JSON.parse(JSON.stringify(r)); delete q.duel; q.pending = null; E.jumpTo(q, Cn, 5); const f = E.startFight(q, Cn, {}), d = q.duel || (f && f.duel); let top = 0; if (d) [].concat(d.e.hand || [], d.e.draw || []).forEach(c => { if (c) top = Math.max(top, c.c | 0, c.o | 0, c.h | 0); });
      return { tx: document.querySelector('.lb-night').innerText.replace(/\s+/g, ' '), top, peak: r.bossCard ? E.peak(Cn.cards[r.bossCard]) : 0, i: [...document.querySelectorAll('.lb-night .nc')].map(x => x.classList.contains('done') || !!x.querySelector('.ni')), g: E.roundGuests(r, Cn).map(x => ({ cls: x.cls, atk: x.atk | 0, def: x.def | 0 })) }; });
    const seven = fill(F.seven, { n: ro.peak });
    rec('4a', ro.i.length === 5 && ro.i.every(Boolean) && ro.peak > 0 && ro.tx.includes(seven) && ro.top === ro.peak, { 五位都有i: ro.i, 寫: seven, 牌組最高: ro.top });
    const cpB = '.lb-night .nh button', on4 = () => C(page, () => !!document.querySelector('.cp-pop')); await press(ctx, page, cpB); const pop = await T(page, '.cp-pop'), f12 = await small(page, '.cp-pop');
    await press(ctx, page, [60, 16]); const gone1 = !(await on4()); await press(ctx, page, cpB); const again4 = await on4(); await press(ctx, page, cpB); const gone2 = !(await on4());
    await press(ctx, page, cpB); await press(ctx, page, '.cp-pop p:last-child'); const gone3 = !(await on4()) && !(await page.$('.lb-sheet.guest'));
    rec('4b', !!pop && pop.includes(F.cpInfo) && pop.includes(F.retryInfo) && !f12.length && gone1 && again4 && gone2 && gone3, { 小卡: pop, 點別處收: gone1, 再點開: again4, 再點同一行收: gone2, 點小卡自己收_沒點穿: gone3 });
    const card = async k => { await tapSel(page, `.lb-night .nc[data-i="${k}"]`); await sleep(450); const t = await T(page, '.lb-sheet.guest'), f = await small(page, '.lb-sheet.guest'); await tapSel(page, '.lb-sheet.guest [data-a=close]'); await sleep(350); return (t || '') + (f.length ? '【小字 ' + f.join('、') + '】' : ''); };
    const el = ro.g.findIndex(x => x.cls === 'elite'), t4 = el >= 0 ? await card(el) : null, z = ro.g.findIndex(x => !x.atk && !x.def && x.cls !== 'elite' && x.cls !== 'boss'), t0 = z >= 0 ? await card(z) : null;
    rec('4c', el >= 0 && t4.includes(F.eliteRelic) && /稱號：.+級/.test(t4) && z >= 0 && t0.includes(F.flat) && !/小字/.test(t4 + t0), { 達人: t4 && t4.slice(0, 120), 兩樣都0: t0 && t0.slice(0, 120), 五位: ro.g });
    const t5 = await card(4), un = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent; return Cn.aceTitle[E.tierOfApex(Cn, r.bossCard)]; });
    rec('4d', t5.includes('解鎖' + un), { 藏家: t5.slice(0, 120), 他帶的那張是: un });
    await ctx.close();
  } catch (e) { rec(4, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 5 S-11
  const look = page => C(page, () => { const v = s => [...document.querySelectorAll(s)].filter(e => { const q = e.getBoundingClientRect(); return q.width > 2 && q.height > 2 && getComputedStyle(e).opacity > .2; }).map(e => e.innerText.replace(/\s+/g, ' ').trim()); return { o: v('.ds-say.owner').join('|'), t: v('.lb-toast:not(.out):not(.cash)').join('|'), c: v('.pl-pop.on').join('|'), s: v('.lb-sheet').join('|').slice(0, 40) }; });
  if (want(5)) try {
    const PL = "s.plant = { v: 1, st: 1, g: 0, w: 3, buds: [], ear: { c: 0, o: 0, h: 0 }, heard: 6, col: null, at: 'x', pend: { st: 0, g: 0 }, wn: 1, said: true, hint: true }; s.v8 = {};";
    const A = await open(W, H, { pos: 4, hp: 9, money: 4300, seen: { v8ask: false, bossSay: false }, patch: 'const t = r.ace; s.seen.ace2 = s.seen.ace2 || {}; s.seen.ace2[t] = 1; s.seen.ace2Say = t;' + PL }), F = await FL(A.page), page = A.page;
    await waitScreen(page, 'night'); const seq = []; let last = '', most = 0, tapped = false, saidAt = 0, held = null; const t0 = Date.now();
    while (Date.now() - t0 < 15000) {
      const L = await look(page), on = ['o', 't', 'c', 's'].filter(k => L[k]); most = Math.max(most, on.length); const k = on.map(x => x + ':' + L[x].slice(0, 26)).join('＋'); if (k !== last) { last = k; seq.push(k || '（安靜）'); }
      if (L.o && !saidAt) saidAt = Date.now();
      if (saidAt && !tapped && Date.now() - saidAt > 4200) { held = !!L.o; tapped = true; const q = await C(page, () => { const e = document.querySelector('.ds-say.owner.wait'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.right - 26, r.top + r.height / 2]; }); if (q) await page.touchscreen.tap(q[0], q[1]); }
      if (tapped && L.c) break; await sleep(150);
    }
    const nm = await C(page, () => { const E = window.DipLabEngine; return ''; });
    rec('5a', most === 1 && held === true && seq.some(x => /^o:/.test(x)) && seq.findIndex(x => /^c:/.test(x)) > seq.findIndex(x => /^o:/.test(x)) && seq.some(x => x.includes(F.ace2Say.split('{')[0].slice(0, 6))), { 同時最多: most, 等點: held, 順序: seq });
    await A.ctx.close();
    // 點小封面＝開「帶哪一張？」
    const B2 = await open(W, H, { pos: 4, hp: 9, money: 4300, patch: 'const t = r.ace; s.seen.ace2 = s.seen.ace2 || {}; s.seen.ace2[t] = 1; s.seen.ace2Say = t; s.v8 = {};' }); await waitScreen(B2.page, 'night');
    const cv = await B2.page.waitForSelector('.ds-say.owner .say-cv', { timeout: 9000 }).catch(() => null); await sleep(700); const q2 = cv && await cv.boundingBox(); if (q2) await press(B2.ctx, B2.page, [q2.x + q2.width / 2, q2.y + q2.height / 2]); await sleep(700);
    const pick = await C(B2.page, () => { const s = document.querySelector('.lb-sheet'); return s ? s.innerText.replace(/\s+/g, ' ').slice(0, 80) : null; });
    rec('5b', !!pick && /帶哪一張/.test(pick), { 點封面開: pick }); await B2.ctx.close();
    // 剛解鎖的派：下一趟第 1 位前講一次
    const D = await open(W, H, { pos: 1, hp: 14, money: 1000, ownAces: ['hall', 'pearl'], patch: "s.seen.tierNew = 'pearl'; s.v8 = {};" }); await waitScreen(D.page, 'night');
    const line = await C(D.page, () => window.DipLabContent.aceTitle.pearl), ok5 = await D.page.waitForFunction(t => [...document.querySelectorAll('.ds-say.owner')].some(e => e.innerText.replace(/\s/g, '').includes(t)), fill(F.tierSay, { name: line }).replace(/\s/g, ''), { timeout: 9000 }).then(() => true, () => false);
    await sleep(700); await C(D.page, () => { const e = document.querySelector('.ds-say.owner.wait'); if (e) e.click(); }); await sleep(600);
    const g5 = await C(D.page, () => ({ mark: window.__lab.save.seen.tierNew || null, say: !!document.querySelector('.ds-say.owner.wait') }));
    rec('5c', ok5 && !g5.mark, { 說了: ok5, 記號: g5.mark }); await D.ctx.close();
  } catch (e) { rec(5, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 6 D-11 後半
  if (want(6)) try {
    const { ctx, page } = await open(W, H, { pos: 3, hp: 11, money: 900, cond: false }), g = await C(page, () => (window.DipLabContent.v9.duel.ui || {}).deckGotN || '');
    await toDuel(page); await C(page, () => { const r = window.__lab.run, d = window.__lab.rawDuel(); r.bag.slice(0, 1).forEach(x => { d.p.plays[x] = 9; }); window.__lab.forceLose(); });
    const m = await toMenu(page), t = await T(page, '.lb-dq');
    rec(6, m && /聽膩了/.test(t || '') && /冬瓜茶/.test(t || ''), { 選單上面: (t || '').slice(0, 90) }); await ctx.close();
  } catch (e) { rec(6, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 7 S-17
  if (want(7)) try {
    const { ctx, page } = await newPage(b, W, H, { v9: '1' }), q = Q(''); page.setDefaultTimeout(20000); await openTitle(page, q); const F = await FL(page);
    const set = (lv, own) => C(page, ([lv, own]) => { const E = window.DipLabEngine, Cn = window.DipLabContent; let xp = 0; while (E.careerLevel(Cn, xp).level < lv) xp += 10; const s = JSON.parse(JSON.stringify(window.__lab.save)); s.career = Object.assign({}, s.career, { xp: xp + 10, spent: {}, board: undefined, curve: (window.__lab.save.career || {}).curve }); s.runs = [{ reached: 3 }, { reached: 4 }]; s.prologueDone = true; s.tutorialDone = true; s.seen = Object.assign({}, s.seen, { talMoved: true });
      s.shelf = {}; if (own) Object.keys(Cn.cards).filter(x => !Cn.cards[x].tier).slice(0, 3).forEach(x => { s.shelf[x] = { at: 'x#1', seen: true, own: true, src: 'gift' }; }); localStorage.dipGameLab_v1 = JSON.stringify(s); }, [lv, own]);
    const rd = () => C(page, () => { const p = document.querySelector('.lb-page'), E = window.DipLabEngine, Cn = window.DipLabContent, sh = window.__lab.save.shelf, V = E.boardView(Cn, window.__lab.save.career, id => !!(sh[id] && sh[id].own)); if (!p) return null; const f = V.rows.find(R => R.id === 'fav'), buy = [].concat(...V.rows.map(R => (R.nodes || []).filter(N => N.can === 'buy').map(N => N.id)));
      return { nr: (p.querySelector('.cx-nr') || { innerText: '' }).innerText.replace(/\s+/g, ' '), pick: (p.querySelector('.tl-pick') || {}).innerText || null, why: (p.querySelector('.tl-fav .why') || {}).innerText || null, lit: [...p.querySelectorAll('.tl-cell.lit')].map(x => x.dataset.node), favLit: !!p.querySelector('.tl-fav.lit'), left: V.points.left, buy, favCan: !!(f && f.open && !f.bin && f.bins.some(b => b.can)), tab: (p.querySelector('.cx-tabs .on') || {}).dataset && p.querySelector('.cx-tabs .on').dataset.tab, need3: V.rows.filter(R => R.needFav).reduce((k, R) => k + R.nodes.length, 0) }; });
    const outs = [];
    for (const [lv, own] of [[2, true], [3, true], [2, false]]) { await set(lv, own); await openTitle(page, q); await sleep(300); await jsClick(page, '[data-a=career]'); await sleep(600); const x = await rd(); if (!x) { outs.push([lv, own, false, '沒開']); continue; }
      const any = x.left > 0 && (x.buy.length || x.favCan), wantPick = !any ? null : fill(x.buy.length ? F.tal.pick : F.tal.pickFav, { n: x.left });
      outs.push([lv, own, x.nr.includes(F.tal.what) && x.pick === wantPick && x.why === fill(F.tal.favHow, { n: x.need3 }) && J(x.lit) === J(x.left > 0 ? x.buy : []) && x.favLit === !!(x.left > 0 && x.favCan) && x.tab === 'talent' && !(await small(page, '.lb-page')).length, x.pick, x.lit.join('、') + (x.favLit ? '＋本命' : '')]); }
    rec('7a', outs.every(x => x[2]), outs); await ctx.close();
    // 第一趟結束：升級卡收掉才出、等點；「去點天賦」開到天賦那一頁（先讓分頁停在階梯那一頁）
    const E2 = await open(W, H, { pos: 1, hp: 10, money: 900, runNo: 1, seen: { fastTip: false }, patch: 's.runs = []; r.retryLeft = 0; r.safety = false; delete s.seen.fastTip;' }); const p2 = E2.page; await toDuel(p2); await C(p2, () => { window.__lab.run.retryLeft = 0; window.__lab.forceLose(); }); await C(p2, () => { const r = window.__lab.run; if (r) r.retryLeft = 0; });
    let en = false; for (let k = 0; k < 3 && !en; k++) { en = await toEnd(p2, 15000); if (!en && await p2.$('.lb-dqopt')) { const n = (await opts(p2)).length; await tapSel(p2, `.lb-dqopt[data-i="${n - 1}"]`); } }
    const seq = []; let last = '', card = false, ask = 0, together = false, tip = 0, tipHeld = false; const t0 = Date.now();   // v15：升級那張面板等玩家點第一下才出來（SPEC §9.3-24）→ 停一下點空白叫它
    while (Date.now() - t0 < 20000) { const s = await C(p2, () => [!!document.querySelector('.lb-sheet.cxcard'), [...document.querySelectorAll('.lb-toast:not(.out)')].map(x => x.innerText).join('|')]); const k = J(s); if (k !== last) { last = k; seq.push(s); } if (s[0] && s[1].includes('動畫加速')) together = true; if (!s[0] && !card && Date.now() - t0 > 4500 + 1500 * ask) { ask++; await p2.touchscreen.tap(W / 2, H * .45); } if (s[0] && !card) { card = true; await sleep(500); await tapSel(p2, '.lb-sheet.cxcard .lb-btn.pri', 2500); } if (s[1].includes('動畫加速')) { if (!tip) tip = Date.now(); else if (Date.now() - tip > 4500) { tipHeld = true; break; } } await sleep(200); }
    await p2.touchscreen.tap(W / 2, H * .45); await sleep(700); const gone = await C(p2, () => ![...document.querySelectorAll('.lb-toast:not(.out)')].some(x => /動畫加速/.test(x.innerText)) && window.__lab.save.seen.fastTip === true);
    rec('7b', en && card && tipHeld && !together && gone, { 結算: en, 點幾下叫出面板: ask, 等點: tipHeld, 跟升級卡同時: together, 點掉: gone, 順序: seq });
    const E3 = await C(p2, () => { const X = window.DipLabEngine; return window.__lab.save.career.xp; }); await E2.ctx.close();
  } catch (e) { rec(7, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 8 S-18 領獎頁
  if (want(8)) try {
    const { ctx, page } = await open(W, H, { pos: 5, hp: 12, money: 1200, cond: false, ownAces: ['hall'], seen: { wear: false }, patch: 's.v8 = {};' });
    await page.evaluate(() => { window.__img = []; const O = window.Image; window.Image = function () { const im = new O(...arguments); const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(im, 'src', { get() { return d.get.call(im); }, set(v) { window.__img.push([Date.now(), String(v)]); d.set.call(im, v); } }); return im; }; });
    const say8 = await C(page, () => window.DipLabEngine.tierOfApex(window.DipLabContent, window.__lab.run.bossCard));
    await toDuel(page); await C(page, () => { const r = window.__lab.run, d = window.__lab.rawDuel(); r.bag.slice(0, 3).forEach(x => { d.p.plays[x] = 9; }); window.__lab.forceWin(); });
    const t0 = Date.now(); let got = null, up = null, shut = null;
    while (Date.now() - t0 < 30000 && !got) {
      const s = await C(page, () => { const ar = document.querySelector('.lt-area'); return [window.__lab.screen(), !!document.querySelector('.lb-dq .nx.on'), !!document.querySelector('.lb-sheet:not(.lt-sheet) .lb-btn.pri'), ar ? [ar.classList.contains('shut'), document.querySelectorAll('.lt-c.up').length] : null]; });
      if (s[3] && s[3][0] && !shut) shut = Date.now(); if (s[3] && s[3][1] && !up) up = await C(page, () => Date.now());
      got = await C(page, () => { const e = [...document.querySelectorAll('.ds-say.owner')].find(x => /冬瓜茶|聽膩/.test(x.textContent)); if (!e) return null; const q = e.getBoundingClientRect(), o = document.querySelector('.ds-overlay').getBoundingClientRect(); return { t: e.textContent, in: q.left >= o.left - 1 && q.right <= o.right + 1 && q.top >= o.top - 1 && q.bottom <= o.bottom + 1, box: [q.left, q.right].map(Math.round), vw: innerWidth }; });
      if (await page.$('.kost.on.wait')) await passStamp(page, 1500).catch(() => {}); await passTally(page); if (s[1]) await jsClick(page, '.lb-dq'); if (s[0] === 'scene' && s[2]) { await jsClick(page, '.lb-sheet .lb-btn.pri'); await sleep(300); } await sleep(120);
    }
    await passTally(page); for (let k = 0; !up && k < 100; k++) { if (await page.$('.lt-c.up')) up = await C(page, () => Date.now()); else await sleep(100); }   // v143：木箱等你點（4 秒沒點才自己開），老闆那句會先到：等到真的翻開那一刻
    rec('8a', !!got && got.in && got.box[1] <= got.vw, got || '沒看到那句'); rec('8b', !(await cut(page, '.lb-worn.s')).length, { 標題那格: await T(page, '.lb-worn'), 切: await cut(page, '.lb-worn.s') });
    const pre = await C(page, ids => { const C0 = window.DipLabContent; const p = window.__lab.run.pending; return (p && p.cards || []).map(id => { const c = C0.cards[id], u = c.localCover || c.coverUrl || ''; const h = (window.__img || []).find(x => x[1] === u); return h ? h[0] : 0; }); });
    const un8 = await C(page, () => [window.__lab.save.seen.tierNew || null, window.__lab.save.seen.profSay || null]); rec('8d', !!un8[0] && un8[0] === say8 && un8[1] === say8, { 預告: say8, 真的解鎖: un8[0], 蓋章那句等回店裡講: un8[1] });
    rec('8c', pre.length > 0 && !!up && pre.every(t => t && t <= up), { 先抓的早幾毫秒: up ? pre.map(t => (t ? up - t : null)) : '沒翻' }); await ctx.close();
  } catch (e) { rec(8, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 12 打完藏家那一頁的「聽膩」：一離開就換輪、每張回幾格，那時候就好了的不說（也不叫人去喝冬瓜茶）
  if (want(12)) try {
    const got = [];
    for (const [pos, deep] of [[4, 0], [5, 0], [5, 1]]) {
      const { ctx, page } = await open(W, H, { pos, hp: 12, money: 1200, cond: false, seen: { wear: false, loot: true, firstLoot: true }, patch: `r.pending = null; const f = E.startFight(r, C, {}); f.duel.e.hp = 0; f.duel.over = { win: true, by: 'ko' }; E.finishFight(r, C); const L = r.bag.slice(0, 3); r.wear = {}; r.rested = (r.rested || []).filter(x => !L.includes(x));   // 這場出過＝不算整輪沒出（那種換輪會回滿）
        r.wear[L[0]] = { g: 0, n: 1 }; r.wear[L[1]] = { g: 0, n: 1 }; r.wear[L[2]] = ${deep ? '{ g: 3, n: 1 }' : '{ g: 1, n: 0 }'}; r.pending.worn = L.slice(0, ${deep ? 3 : 2}).map(id => ({ id, n: 1 }));` });
      await page.waitForFunction(() => document.querySelector('.lb-sheet .hd'), null, { timeout: 15000 }); let say = ''; const t0 = Date.now();
      while (Date.now() - t0 < 12000 && !say) { say = await C(page, () => { const L = [...document.querySelectorAll('.ds-say.owner')], e = L.find(x => /冬瓜茶|聽膩/.test(x.textContent)), o = L.find(x => /試聽機/.test(x.textContent)); if (o && !e) { const q = o.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; } return e ? e.textContent : ''; }); if (Array.isArray(say)) { await page.touchscreen.tap(say[0], say[1]); say = ''; await sleep(500); } await sleep(150); }   // 標題畫面先講的「今天幫你留了一張」等你點才收：點掉，才輪得到這句（真人也是點掉）
      // 真的離開這一頁（什麼都不拿）之後，那幾張還膩不膩：照引擎
      const x = await C(page, () => { const E = window.DipLabEngine, C0 = window.DipLabContent, q = JSON.parse(JSON.stringify(window.__lab.run)), L = q.pending.worn.map(w => w.id), al = L.map(id => C0.cards[id].album); for (let k = 0; k < 8 && q.pending && (q.pending.type === 'reward' || q.pending.type === 'level'); k++) { const o = (q.pending.offer || [])[0]; if (!E.choose(q, C0, q.pending.type === 'level' ? { type: 'level', pick: o.pick, id: o.id } : { type: 'skip' }).ok) break; }   // 跳過獎勵、升級隨便點一個＝真的走到下一位（第 5 位打完＝換輪）
        const e = document.querySelector('.lb-worn'), i = e && e.querySelector('.ph12'); return { 小字: e ? e.textContent : '', 還膩: L.filter(id => ((q.wear || {})[id] || {}).n > 0).map(id => C0.cards[id].album), 全部: al, 走了: !q.pending || !/^(reward|level)$/.test(q.pending.type), 片語幾行: i ? i.getClientRects().length : 0 }; });
      got.push({ 位: pos, 膩得深: !!deep, 老闆: say, ...x }); await ctx.close();
    }
    const own = (t, g) => g.全部.filter(a => t.includes(a.replace(/^[….\s]+|[….\s]+$/g, ''))).length, tall = H >= 600;
    rec(12, got.every(g => g.走了 && !!g.小字 === g.還膩.length > 0 && !!g.老闆 === g.還膩.length > 0 && (own(g.小字, g) === g.還膩.length || g.小字.includes(g.還膩.length + ' 張')) && (!g.小字 || !tall || g.片語幾行 === 1)) && got.some(g => !g.還膩.length) && got.some(g => g.還膩.length), got);
  } catch (e) { rec(12, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 9 S-18 送五張、紀錄頁
  if (want(9)) try {
    const { ctx, page } = await newPage(b, W, H, { v9: '1' }); page.setDefaultTimeout(20000);
    await page.addInitScript(() => { const f = () => { const s = document.querySelector('.lb-sheet.recs'); if (s && !s.__held) { s.__held = 1; const x = s.querySelector('[data-a=ok]'); if (x) x.setAttribute('data-a', 'hold'); window.__recs = 1; } requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=push]'); prologueToDuel(page, 'tut', 'heresy', { until: 'tutintro' }).catch(() => {});
    const on = await page.waitForFunction(() => window.__recs, null, { timeout: 60000 }).then(() => true, () => false); await sleep(900);
    const r9 = on ? await C(page, () => { const s = document.querySelector('.lb-sheet.recs'); return { n: s.querySelectorAll('.rc').length, cut: [...s.querySelectorAll('.rc .ar,.rc .al')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), h: [s.scrollHeight, s.clientHeight], tx: [...s.querySelectorAll('.rc .ar')].map(e => e.textContent) }; }) : null;
    rec('9a', !!r9 && r9.n === 5 && !r9.cut.length && r9.h[0] <= r9.h[1] + 1, r9 || '沒走到'); await ctx.close();
    const E9 = await open(W, H, { pos: 2, hp: 12, money: 1200 }), p9 = E9.page; await toDuel(p9); await throwBad(p9); await sleep(3500); for (let k = 0; k < 20 && !(await C(p9, () => !!document.querySelector('.dl-top [data-l=recap], [data-a=recap]') || [...document.querySelectorAll('#top button')].some(x => /紀錄/.test(x.innerText)))); k++) await sleep(200);
    await p9.touchscreen.tap(6, H * .6); await sleep(900); await C(p9, () => { const x = [...document.querySelectorAll('button')].find(x => /紀錄/.test(x.innerText)); if (x) x.click(); }); await sleep(500); await tapSel(p9, '.dl-rc .rc-row', 3000); await sleep(400);
    // 藝人名換成最長的那種再量一次（版面撐不撐得住）
    const r92 = await C(p9, () => { const r = document.querySelector('.dl-rc'); if (!r || !r.querySelector('.rc-cd .ar')) return null; const a = [...r.querySelectorAll('.rc-cd .ar')]; a[0].textContent = 'The Velvet Underground'; if (a[1]) a[1].textContent = 'Pharoah Sanders'; return { ten: r.classList.contains('ten'), cut: a.filter(e => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), fs: a.map(e => parseFloat(getComputedStyle(e).fontSize)) }; });
    rec('9b', !!r92 && r92.ten && !r92.cut.length && r92.fs.every(x => x >= 12) && !(await small(p9, '.dl-rc')).length, { r92, 小字: await small(p9, '.dl-rc') }); await E9.ctx.close();
  } catch (e) { rec(9, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 10 切磋邀請單
  if (want(10)) try {
    const { ctx, page } = await open(W, H, { pos: 7, hp: 12, money: 2500 }, '&crowd=1&enc=force&fast=1'), F = await FL(page); await waitScreen(page, 'night'); await sleep(800); let ok = false; const t0 = Date.now();
    while (Date.now() - t0 < 30000 && !ok) {
      const p = await C(page, () => { const e = window.__lab.crowd.enc(); if (!e || !e.ui || e.ui.phase !== 'roam') return null; const st = window.__lab.crowd.state(), sl = st && st.slots.find(x => x.on && x.who === e.ui.who && !x.hidden && x.phase === 'stay' && !x.walking && x.y >= 150); if (!sl) return null; const S = window.__lab.stage, hb = S.host.getBoundingClientRect(), q = S.shop.hotPoints().find(q => q.id === 'cw-' + sl.slot); return q ? [hb.left + q.x, hb.top + q.y] : null; });
      if (p) { await page.touchscreen.tap(p[0], p[1]); await sleep(900); ok = !!(await page.$('.lb-sheet.float.enc')); } await sleep(150);
    }
    const x = await C(page, () => { const s = document.querySelector('.lb-sheet.float.enc'); if (!s) return null; const r = s.getBoundingClientRect(); return { old: (s.querySelector('.en-old') || {}).innerText, short: (s.querySelector('.en-short') || {}).innerText, in: r.top >= 0 && r.bottom <= innerHeight + 1 }; });
    rec(10, ok && x.old === F.encOld && !!x.short && x.in && !(await small(page, '.lb-sheet.float.enc')).length, x || '邀請單沒開'); await ctx.close();
  } catch (e) { rec(10, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 11 ?v9=0
  if (want(11)) try {
    const { ctx, page } = await open(W, H, { pos: 3, hp: 11, money: 5200 }, '', '0'), F = await FL(page), L = []; const walk = o => { for (const k in o) typeof o[k] === 'string' ? L.push(o[k].split(/\{\w+\}/).map(x => x.trim()).sort((a, b) => b.length - a.length)[0]) : walk(o[k]); }; walk(F);
    const uniq = L.filter(x => x.length >= 5), seen = []; const sweep = async () => { const t = (await C(page, () => document.getElementById('app').innerText)).replace(/\s+/g, ' '); uniq.forEach(x => { if (t.includes(x)) seen.push(x); }); };
    await waitScreen(page, 'night'); await sleep(1500); await sweep(); await toDuel(page); await C(page, () => window.__lab.forceLose()); const m = await toMenu(page), o = await opts(page); await sweep();
    if (m) await tapSel(page, `.lb-dqopt[data-i="${o.length - 1}"]`); const e = await toEnd(page); await sleep(1500); await sweep();
    // 舊牌桌自己本來就有的句子（C.flow 以外的地方也寫著同樣的字，例如「到這裡就好」）不算混進來
    const old = await C(page, () => { const X = Object.assign({}, window.DipLabContent); delete X.flow; delete X.cards; return JSON.stringify(X); }), bad = [...new Set(seen)].filter(x => !old.includes(x.replace(/^▶ /, '')));
    rec(11, m && o.length === 2 && e && !bad.length, { 選單: o, 混進來的: bad }); await ctx.close();
    // 11b 最外層不准有兩支同名的函式（後面那支會蓋掉前面那支：結算頁的 whyHTML 蓋過規則頁那支，「為什麼這樣剋」整行空白過一次）；新舊兩種牌桌的規則頁那一行都要有字
    const dup = []; for (const f of ['ui', 'loot', 'shop', 'stage', 'recap', 'duel', 'econ', 'stalls', 'tutorial', 'crowd']) { const u = new URL('../' + f + '.js', import.meta.url); if (!fs.existsSync(u)) continue;
      const c = {}; for (const m of fs.readFileSync(u, 'utf8').matchAll(/^ {2}(?:async )?function ([\w$]+)\(/gm)) c[m[1]] = (c[m[1]] || 0) + 1; for (const k in c) if (c[k] > 1) dup.push(f + '.js ' + k); }
    const why = []; for (const v of ['1', '0']) { const x = await open(W, H, { pos: 3, hp: 11, money: 1200 }, '', v); await waitScreen(x.page, 'night'); await sleep(800); await jsClick(x.page, '[data-a=help]'); await sleep(700); why.push(await C(x.page, () => { const e = document.querySelector('.lb-rules .rwhy'); return e ? e.innerText.replace(/\s+/g, '') : ''; })); await x.ctx.close(); }
    rec('11b', !dup.length && why.every(t => t.length >= 8 && /剋/.test(t)), { 同名: dup, 規則頁那行: why.map(t => t.slice(0, 24)) });
  } catch (e) { rec(11, false, 'threw ' + (e.stack || e)); }
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} PASS`); process.exit(bad.length ? 1 : 0);
