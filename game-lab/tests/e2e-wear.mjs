// tests/e2e-wear.mjs — v15「每出一次降一級」接上畫面（店主 2026-12-25「然後讓唱片每次出牌都會降耐久度」；規格 dev/v15/SPEC.md §8 第 7–9 條）
// 跑法：LAB_BASE=http://127.0.0.1:8887 LAB_V9=1 node tests/e2e-wear.mjs（預設五種手機；LAB_SIZES 換尺寸、WR_ONLY=1,2 挑項目、WR_SHOT=資料夾＝順便拍照，WR_DPR=2＝拍細一點）。一次一頁，單支一個尺寸約 2 分半。
//   1  打贏、打輸那一手都降一級：中間那張的貼紙先是原本那級、停住（撞完）才翻成下一級，翻完 ▼ 才亮、不多等；跟引擎給的一樣；沒掉到有雜音的不多寫字
//   2  VG+ → VG：結果框一行「有雜音了，下次少 1 星」；在背包裡（點那一疊）、同一場再輪到台上＝VG 貼紙、最高那種少 1 星、跟引擎一樣；唱片資訊、這場紀錄寫的也一樣
//   3  VG → FAIR：一行「再出就壞」；打開一張 FAIR 寫「FAIR 再出就壞」（出過、沒出過都一樣）
//   4  FAIR 再出＝《X》壞了：封面裂開、變灰、貼紙「壞了」；換手不飛回背包、背包少一張、台上補一張；上一手小封面也裂；唱片資訊寫壞了。背包抽完＝台上少一張、版面不歪
//   5  剛洗好：貼紙從「剛洗好」翻成普通的那級；一行「剛洗好，多 1 星」；輸了這一場也用掉、沒出的照留；跟「有雜音」搶的時候先寫有雜音
//      靠剛洗好那 1 星才贏的那一手又掉到有雜音＝寫「就靠剛洗好那 1 星」（SPEC §9.4-28），貼紙自己翻成 VG；這場紀錄同一句、黑底白字（不是金色）
//   6  打到一半重新整理：台上貼紙、背包、上一手（壞了的）都一樣，再打完不會多扣
//   7  減少動態、?fast=1：不翻、直接換字，結果一樣
//   8  舊的一趟（沒有 run.v15；?v15=0 也是）：中間那張沒有貼紙、沒有多一行字、台上的貼紙不變；打贏才扣
//   9  規則頁那一格寫「每出一次降一級」、不捲、不切；沒有那張表的規則卡（切磋、舊牌桌）學會零張、六張也不捲、六行一字不變、字 ≥12（SPEC §9.4-30）
//   10 老闆第一次那句「出一次就降一級，看貼紙。」：第一次降級之後的下一手、等點、圈貼紙、只講一次；教相剋的先講
//   11 打贏、壞了一張或兩張：小結算那一列講一次（兩張寫在同一列），後面不跳小卡；老闆補滿五張那句有講；重新整理不重演
//   12 打輸、壞了：說情那一頁寫老闆補了哪張（兩顆都在畫面裡），不跳小卡；選了之後不再講；重新整理回來那句還在
//   13 六級貼紙在台上（五張、七張）：字完整、≥12 px、不壓到「剋他／被剋」、有雜音白底橘字、快壞整塊橘；中間那顆 15 px、不出畫面
//   14 台上全部剛洗好（五張、七張）：疊著的貼紙要直就全部直、要橫就全部橫；字完整、不壓到底下的詞（SPEC §9.4-29）
import { launch, newPage, record, results, sleep, Q, SEED, jsClick, waitScreen, duelReady, seedRun, tapHot, tapReady, openTitle as ot } from './e2e-lib.mjs';
const ONLY = (process.env.WR_ONLY || '').split(',').filter(Boolean), want = n => !ONLY.length || ONLY.includes(String(n));
const SIZES = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640,393x671').split(',').filter(Boolean).map(s => s.split('x').map(Number));
const openTitle = (p, q) => ot(p, q).catch(() => ot(p, q)), J = JSON.stringify, C = (p, f, a) => p.evaluate(f, a);
const b = await launch(); let SZ = ''; const rec = (n, ok, d) => record(n, SZ, !!ok, typeof d === 'string' ? d : ok ? J(d).slice(0, 220) : J(d));
// 老闆那些「第一次」都算看過（要測的自己關掉）
const SEEN = Object.assign({}, ...'v8blind v8ask unlockHint counterSell aceSwap lotHint lotAll lotTold bossSay night plantFirst swapHint regHint zhouHint today fastTip encore v7backs hpLow hpCarry mkMoons lineup wear apexPick giftFirst want15 condNoise condLast condBroke broke15 wear15 fresh15 tip_v8tag tip_low tip_may tip_swap tip_alt tip_pool tip_worn tip_atk tip_atkA tip_atkD tip_tell tip_six tip_hid tip_mute tip_cond tip_fair'.split(' ').map(k => ({ [k]: true })));
async function open(W, H, o = {}, extra = '', v9 = '1') {
  const { ctx, page } = await newPage(b, W, H, { v9, dpr: +process.env.WR_DPR || 1 }); page.setDefaultTimeout(20000);
  if (o.reduce) await page.emulateMedia({ reducedMotion: 'reduce' });
  await openTitle(page, Q(extra));
  await seedRun(page, Object.assign({ v7: '1', v9, ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: 3, money: 3000 }, o, { seen: Object.assign({}, SEEN, o.seen || {}) }));
  await C(page, src => { const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run; (new Function('s', 'r', 'E', 'C', src))(s, r, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, `delete r.ask; r.want15 && Object.assign(r.want15, { pos: r.pos, l: { k: 'more' }, r: { k: 'wash' }, pick: null, u: [], q: [null, null] });` + (o.patch || ''));
  await openTitle(page, Q(extra)); await jsClick(page, '[data-a=cont]'); return { ctx, page };
}
const until = (p, f, a, ms = 8000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
const errs = p => (p._errors || []).slice(0, 3);
// 背包每張還能放幾次（照順序；沒寫的＝rest）；fresh＝第幾張剛洗好；n＝背包只留幾張
const BAG = (H, o = {}) => (o.n ? `r.bag = r.bag.slice(0, ${o.n}); if (Array.isArray(r.lineup)) r.lineup = r.bag.slice(0, 5); for (const k of Object.keys(r.cond.c)) if (!r.bag.includes(k)) delete r.cond.c[k];` : '') +
  `r.bag.forEach((id, i) => { r.cond.c[id] = Object.assign({ h: ${J(H)}[i] || ${o.rest || 5}, w: 0 }, ${J(o.fresh || [])}.includes(i) ? { w: 1, f: 1 } : {}); });`;
const OLD = 'delete r.v15; delete r.want15; if (r.cond) delete r.cond.k.v15;';
const clearSay = p => C(p, () => { [...document.querySelectorAll('.ds-say')].forEach(x => x.click()); });
async function toDuel(page) { await waitScreen(page, 'night'); await until(page, () => document.querySelector('.lb-night') && !document.querySelector('.lb-night .arming'), null, 5000); await sleep(700); await jsClick(page, '[data-a=go]'); return inDuel(page); }
async function inDuel(page) { await until(page, () => window.__lab.screen() === 'duel', null, 15000); await duelReady(page, 30000); await clearSay(page); await sleep(900); }
const openTile = async (page, i) => { await C(page, i => document.querySelector(`.dl .hand .tile[data-i="${i}"] .cvw`).click(), i); const ok = await until(page, () => !!document.querySelector('.dl.v9open .v9go'), null, 4000); await sleep(420); return ok; };
const at = (page, g) => C(page, g => window.__lab.run.duel.p.hand.findIndex(c => c && c.cnd && (g === 'fx' ? !!c.cnd.fx : c.cnd.g === g && !c.cnd.fx)), g);
// 讓這一手贏或輸（他三張都 1 星｜都 9 星；ko＝這一手就分出勝負）
const rig = (page, win, ko) => C(page, ([win, ko]) => { const D = window.__lab.run.duel; D.e.hand.forEach(c => { if (c) c.c = c.o = c.h = win ? 1 : 9; }); D.e.def = 0; D.e.atk = 0; if (ko) { if (win) D.e.hp = 1; else D.p.hp = 1; } else { D.p.hp = D.p.max; D.e.hp = D.e.max; } }, [win, ko]);
// 出那一張，從丟出去到停住每一格記下來：中間那顆貼紙的字、掛在哪、結果框、▼ 亮了沒
async function throwIt(page, i, o = {}) {
  const id = await C(page, i => window.__lab.run.duel.p.hand[i].id, i); if (!await openTile(page, i)) throw new Error('打不開那張'); if (o.attr) { await C(page, a => { const e = document.querySelector(`.dl.v9open [data-tut="v9-alt-${a}"]`); if (e) e.click(); }, o.attr); await sleep(420); }
  await C(page, () => { const L = window.__wr = { L: [], t0: 0, pool: [] }, go = document.querySelector('.dl.v9open .v9go'), f = () => {
    const d = document.querySelector('.dl'); if (!d || window.__wr !== L) return; const s = d.querySelector('.slot.p'), k = s && s.querySelector('.cnd'), c = d.querySelector('.callout'), t = Math.round(performance.now() - L.t0);
    const x = [k ? k.textContent : '', k ? (k.parentNode === s ? 'out' : 'in') : '', c.classList.contains('on') ? 1 : 0, c.classList.contains('hold') && !c.classList.contains('grd') ? 1 : 0, s && s.classList.contains('v9bk') ? 1 : 0, d.querySelector('.v9pg.v9brk') ? 1 : 0].join('|'), p = L.L[L.L.length - 1];
    if (!p || p[1] !== x) L.L.push([t, x]); const n = d.querySelector('.v9pl .n'), nn = n ? n.textContent : ''; if (L.pool[L.pool.length - 1] !== nn) L.pool.push(nn); requestAnimationFrame(f); };
    L.t0 = performance.now(); go.click(); requestAnimationFrame(f); });
  const ok = o.fast ? true : await until(page, () => { const c = document.querySelector('.dl .callout'); return !!c && c.classList.contains('hold') && !c.classList.contains('grd'); }, null, 15000); await sleep(o.fast ? 0 : 260);
  const h = o.fast ? null : await C(page, id => {
    const d = document.querySelector('.dl'), D = window.__lab.run.duel, l = D.log.slice(-1)[0], s = d.querySelector('.slot.p'), k = s.querySelector(':scope>.cnd') || s.querySelector('.cnd'), w = d.querySelector('.callout .v9sd .ns.wr'), fx = d.querySelector('.callout .v9sd .ns.fx'), r = k && k.getBoundingClientRect(), cs = k && getComputedStyle(k), cb = d.querySelector('.callout').getBoundingClientRect(), wr = w && w.getBoundingClientRect();
    return { id, wear: l.wear || null, kind: l.kind, toE: l.toE, toP: l.toP, stk: k && k.textContent, cls: k && k.className, fs: k && parseFloat(cs.fontSize), in: !!r && r.left >= 0 && r.right <= innerWidth && r.bottom <= cb.top + 1, line: w ? [...w.querySelectorAll('i')].map(e => e.textContent).join('') : '', lk: w ? w.className.replace(/ns wr\s*/, '') : '', fx: fx ? fx.textContent : '',
      lineIn: !w || (wr.left >= cb.left && wr.right <= cb.right && wr.bottom <= cb.bottom), n: d.querySelectorAll('.callout .v9sd .ns.wr, .callout .v9sd .ns.fx').length, bk: s.classList.contains('v9bk'), halves: s.querySelectorAll('.v9brk .h').length, gray: s.querySelector('.v9brk .h') ? /grayscale\(1\)/.test(getComputedStyle(s.querySelector('.v9brk .h')).filter) : false };
  }, id);
  return { ok, h, id, i };
}
// 「點一下繼續」點在結果框上（中間那兩張點了會開唱片資訊；430×932 時 0.72 高剛好是封面）
const tapGo = async (page, W, H) => { const q = await C(page, ([x, y]) => { const c = document.querySelector('.dl .callout.on'), r = c && c.getBoundingClientRect(), D = window.__lab.screen() === 'duel' && window.__lab.run.duel; return r && r.width ? [r.left + r.width / 2, r.top + 12] : D && D.over && D.over.win ? 0 : [x, y]; }, [W / 2, H * .72]); if (q) await page.touchscreen.tap(...q); };   // 打贏之後不用點，小結算自己開
const nextHand = async (page, W, H) => { for (let k = 0; k < 16; k++) { if (await C(page, () => { const d = document.querySelector('.dl'); return !d || d.dataset.phase === 'choose' || d.dataset.phase === 'over'; })) break; await tapGo(page, W, H); await sleep(350); } await sleep(1000); return C(page, () => window.__wr); };
// 引擎那邊那一張現在的樣子（台上、背包都找）
const engOf = (page, id) => C(page, id => { const r = window.__lab.run, D = r.duel, c = D && [...D.p.hand, ...D.p.draw, ...(D.p.disc || [])].find(x => x && x.id === id), q = window.DipLabEngine.condOf(r, id), e = window.DipLabEngine.effCard(window.DipLabContent, r, id); return { cnd: c && c.cnd, s: c && [c.c, c.o, c.h], q, eff: e && [e.c, e.o, e.h], bag: r.bag.length, hand: D && D.p.hand.map(x => x && x.id), draw: D && D.p.draw.length, h: r.cond.c[id] && r.cond.c[id].h }; }, id);
const tiles = page => C(page, () => {
  const D = window.__lab.run.duel, H = D.p.hand, all = [...document.querySelectorAll('.dl .hand .tile')].filter(t => t.dataset.i !== 'ace'), hr = document.querySelector('.dl .hand').getBoundingClientRect();
  return all.map((t, k) => { const c = H[+t.dataset.i], s = t.querySelector('.cnd'), rg = document.createRange(), r = (rg.selectNodeContents(s), rg.getBoundingClientRect()), cs = getComputedStyle(s), x = t.querySelector('.v7c'), nt = all[k + 1], lim = nt ? nt.getBoundingClientRect().left : innerWidth, tr = t.getBoundingClientRect(), A = { 經典: 'c', 冷門: 'o', 硬蕊: 'h' }[(x.textContent.match(/經典|冷門|硬蕊/) || [''])[0]];
    const words = [...t.querySelectorAll('.v9w')].map(w => w.getBoundingClientRect());
    return { id: c.id, g: c.cnd.g, t: s.textContent, bad: !!(c.cnd.noisy || c.cnd.last), last: !!c.cnd.last, vis: cs.visibility, fs: parseFloat(cs.fontSize), bg: cs.backgroundColor, col: cs.color, whole: r.right <= lim + 1 && r.left >= tr.left - 1, onWord: words.some(w => w.bottom > r.top + 1 && w.top < r.bottom - 1 && w.left < r.right - 1 && w.right > r.left + 1), star: +((x.querySelector('.n') || {}).textContent || '').replace(/\D.*$/, ''), eng: A && c[A], in: tr.left >= hr.left - 1 && tr.right <= hr.right + 1 }; });
});
const infoLine = async page => { await until(page, () => !!document.querySelector('#cardInfoMask .cndline'), null, 4000); const x = await C(page, () => ({ t: document.querySelector('#cardInfoMask .cndline').innerText.replace(/\s+/g, ' ').trim(), st: [...document.querySelectorAll('#cardInfoMask .st')].map(e => e.querySelectorAll('.pip.on').length) })); await jsClick(page, '#ciClose'); await sleep(300); return x; };
const lastInfo = async page => { await C(page, () => document.querySelector('.dl .lastplay .lp.p').click()); return infoLine(page); };
const recapOf = async page => { await C(page, () => [...document.querySelectorAll('.lb-top button, #top button')].find(e => /紀錄/.test(e.textContent)).click()); await sleep(450); await C(page, () => { const L = document.querySelectorAll('.dl-rc .rc-row'); if (L[0]) L[0].click(); }); await sleep(400); const t = await C(page, () => [...document.querySelectorAll('.dl-rc .nts li.wr, .dl-rc .nts li.fx')].map(e => e.textContent)); await C(page, () => window.DipLabDuel.api().closeRecap && window.DipLabDuel.api().closeRecap()); await page.keyboard.press('Escape'); await sleep(200); if (await page.$('.dl-rc')) { await page.keyboard.press('Escape'); await sleep(300); } return t; };
const shot = async (page, n) => { if (process.env.WR_SHOT) await page.screenshot({ path: `${process.env.WR_SHOT}/wr-${n}-${SZ}.png` }); };
const tip = page => C(page, () => { const b = [...document.querySelectorAll('.tut-tip')].filter(e => !e.hidden && e.offsetWidth)[0], r = document.querySelector('.tip-ring'); if (!b) return null; const q = r && !r.hidden ? r.getBoundingClientRect() : null, on = q && [...document.querySelectorAll('.dl .hand .cnd')].some(s => { const z = s.getBoundingClientRect(); return Math.abs(q.left - z.left) < 8 && Math.abs(q.bottom - z.bottom) < 8; }); return { id: b.dataset.tip, t: b.querySelector('.tx').textContent, tap: b.classList.contains('tap'), ring: !!on }; });
// 一格一格的紀錄：翻之前、翻的時候、翻完、▼ 亮的時間
function times(L) { const P = L.map(([t, x]) => { const [s, w, on, ok, bk, gone] = x.split('|'); return { t, s, w, on: +on, ok: +ok, bk: +bk, gone: +gone }; }), on = P.find(x => x.on), out = P.find(x => x.w === 'out'), ok = P.find(x => x.ok), last = ok && [...P].reverse().find(x => x.t <= ok.t && x.w === 'out'), end = last && P.find(x => x.w === 'out' && x.s === last.s); return { on: on && on.t, flip: out && out.t, end: end && end.t, ok: ok && ok.t, first: (P.find(x => x.s) || {}).s, fin: last && last.s, gone: P.some(x => x.gone) }; }

for (const [W, H] of SIZES) {
  SZ = `${W}x${H}`;
  const T = async (n, o, f, extra, v9) => { if (!want(n)) return; const { ctx, page } = await open(W, H, o, extra, v9); try { await f(page); } catch (x) { rec(n, false, x.message.slice(0, 300) + ' ' + J(errs(page))); await shot(page, n + 'x'); } finally { await ctx.close(); } };
  // ---------------------------------------------------------------- 1 贏、輸都降一級
  await T(1, { patch: BAG([], { rest: 5 }) }, async page => {
    await toDuel(page); const out = [];
    for (const win of [true, false]) {
      await rig(page, win); const i = await at(page, 'NM+'), a = await throwIt(page, i), wr = await C(page, () => window.__wr), k = times(wr.L), e = await engOf(page, a.id);
      const ok = a.ok && (win ? a.h.toE > a.h.toP : a.h.toP > a.h.toE) && J(a.h.wear) === J({ from: 'NM+', g: 'NM' }) && k.first === 'NM+' && k.fin === 'NM' && a.h.stk === 'NM' && !a.h.line && a.h.n === 0 && a.h.fs >= 15 && a.h.in && e.cnd.g === 'NM' && e.q.g === 'NM' && k.flip - k.on >= (Math.max(a.h.toE, a.h.toP) >= 3 ? 300 : 240) /* 扣 1–2 點的輕一下，停頓本來就短（reveal9 的 lv） */ && k.end - k.flip <= 320 && k.ok - k.on <= 1100;
      out.push({ win, ok, 翻: k, wear: a.h.wear, 貼紙: a.h.stk, 引擎: e.cnd.g }); if (win) await shot(page, 1); await nextHand(page, W, H);
    }
    rec(1, out.every(x => x.ok) && !errs(page).length, out.every(x => x.ok) ? out.map(x => `${x.win ? '贏' : '輸'}：NM+ → NM；結果框出來 ${x.翻.flip - x.翻.on} ms 後翻、翻 ${x.翻.end - x.翻.flip} ms、▼ 在翻完後 ${x.翻.ok - x.翻.end} ms`).join('｜') : { out, e: errs(page) });
  });
  // ---------------------------------------------------------------- 2 掉到有雜音
  await T(2, { patch: BAG([3, 3, 3, 3, 3, 6], { n: 6 }) }, async page => {
    await toDuel(page); await rig(page, false); const i = await at(page, 'VG+'), a = await throwIt(page, i); await shot(page, 2); await nextHand(page, W, H); const e = await engOf(page, a.id), inf = await lastInfo(page), rc = await recapOf(page);
    // 背包裡那一疊
    await C(page, () => { const p = document.querySelector('.dl .v9pl'); if (p) p.click(); }); await sleep(450); const pk = await C(page, id => { const x = [...document.querySelectorAll('.dl .v9bag .pk')].find(q => q.dataset.card === id); return x && { g: (x.querySelector('.cnd') || {}).textContent, n: +x.querySelector('.tl .n').textContent }; }, a.id); await shot(page, '2b'); await page.keyboard.press('Escape'); await sleep(250);
    // 再輪到
    let back = null, st = null; for (let k = 0; k < 4 && !back; k++) { const L = await tiles(page); back = L.find(x => x.id === a.id) || null; if (back) { st = L; break; } await rig(page, true); await throwIt(page, await at(page, await C(page, () => window.__lab.run.duel.p.hand.find(Boolean).cnd.g))); await nextHand(page, W, H); }
    const top = x => Math.max(...x), eOk = e.cnd.g === 'VG' && e.cnd.noisy === 1 && top(e.s) === top(e.eff) && J(e.s) === J(e.eff) && e.cnd.from - e.cnd.n === e.s[['c', 'o', 'h'].indexOf(e.cnd.ax)];
    rec(2, a.h.line === '有雜音了，下次少 1 星' && a.h.lk === 'vg' && a.h.n === 1 && a.h.lineIn && a.h.stk === 'VG' && eOk && /^片況 VG 有雜音，(經典|冷門|硬蕊)少 1 星$/.test(inf.t) && J(inf.st) === J(e.s) && rc.length === 1 && rc[0] === a.h.line && (!pk || (pk.g === 'VG' && pk.n === top(e.s))) && back && back.t === 'VG' && back.star === back.eng && back.col === 'rgb(194, 87, 0)' && back.whole && !errs(page).length, { h: a.h, e, inf, rc, 背包那一疊: pk, 再輪到: back, err: errs(page) });
  });
  // ---------------------------------------------------------------- 3 掉到快壞
  await T(3, { patch: BAG([2, 2, 2, 2, 2, 1, 1, 1, 1], {}) }, async page => {
    await toDuel(page); let i = await at(page, 'VG'); if (i < 0) throw new Error('台上沒有 VG'); await rig(page, true); const a = await throwIt(page, i); await shot(page, 3); await nextHand(page, W, H);
    i = await at(page, 'FAIR'); let o = null; if (i >= 0) { await openTile(page, i); o = await C(page, () => (document.querySelector('.v9cv .gf.cd') || {}).textContent); }
    rec(3, a.h.line === '再出就壞' && a.h.lk === 'fair' && a.h.stk === 'FAIR' && /\bfair\b/.test(a.h.cls) && a.h.wear.fair === 1 && (o == null || o === 'FAIR 再出就壞') && !errs(page).length, { h: a.h, 打開: o, e: errs(page) });
  });
  // ---------------------------------------------------------------- 4 壞了
  await T(4, { patch: BAG([], { rest: 1 }) }, async page => {
    await toDuel(page); await rig(page, false); const n0 = (await tiles(page)).length, d0 = await C(page, () => window.__lab.run.duel.p.draw.length), a = await throwIt(page, 0); await shot(page, 4); const wr = await nextHand(page, W, H), k = times(wr.L), e = await engOf(page, a.id), T1 = await tiles(page), lp = await C(page, () => !!document.querySelector('.dl .lastplay .lp.p .lpc.v9brk')), inf = await lastInfo(page), rc = await recapOf(page); await shot(page, '4b');
    const al = await C(page, id => window.DipLabContent.cards[id].album, a.id), pool = wr.pool.filter(x => x !== '').map(Number);
    rec(4, a.h.line === `《${al}》壞了` && a.h.lk === 'broke' && a.h.lineIn && a.h.stk === '壞了' && a.h.bk && a.h.halves === 2 && a.h.gray && k.gone && Math.max(...pool) === d0 && !e.cnd && e.q.broke && !e.hand.includes(a.id) && T1.length === n0 && e.draw === d0 - 1 && lp && /片況 FAIR 壞了/.test(inf.t) && rc[0] === a.h.line && !errs(page).length, { h: a.h, k, pool, d0, e, lp, inf, rc, e2: errs(page) });
  });
  await T(4, { patch: BAG([1, 1, 4, 6, 3], { n: 5 }) }, async page => {   // 背包抽完
    await toDuel(page); const got = []; for (let k = 0; k < 2; k++) { await rig(page, true); const i = await at(page, 'FAIR'); await throwIt(page, i); await nextHand(page, W, H); const L = await tiles(page), q = await C(page, () => ({ sx: document.documentElement.scrollWidth - innerWidth, hand: window.__lab.run.duel.p.hand.map(x => (x ? 1 : 0)) })); got.push({ n: L.length, in: L.every(x => x.in && x.whole), star: L.every(x => x.star === x.eng), sx: q.sx, hand: q.hand.join('') }); } await shot(page, '4c');
    const i = await C(page, () => window.__lab.run.duel.p.hand.findIndex(Boolean)); await rig(page, true); const a = await throwIt(page, i);
    rec(4, got[0].n === 4 && got[1].n === 3 && got.every(x => x.in && x.star && x.sx <= 0) && a.ok && a.h.wear && !errs(page).length, { 背包抽完: got, 照樣出得了: a.ok, e: errs(page) });
  });
  // ---------------------------------------------------------------- 5 剛洗好
  await T(5, { patch: BAG([], { rest: 5, fresh: [0, 1] }) }, async page => {
    await toDuel(page); const both = await C(page, () => window.__lab.run.duel.p.hand.filter(c => c && c.cnd.fx).map(c => c.id)); await rig(page, false, true); const i = await at(page, 'fx'), a = await throwIt(page, i), k = times((await C(page, () => window.__wr)).L); await shot(page, 5); for (let j = 0; j < 24 && await C(page, () => window.__lab.screen() === 'duel'); j++) { await tapGo(page, W, H); await sleep(400); } await sleep(500);
    const q = await C(page, L => { const r = window.__lab.run; return L.map(id => ({ id, f: r.cond.c[id].f || 0, h: r.cond.c[id].h })); }, both), used = q.find(x => x.id === a.id), kept = q.filter(x => x.id !== a.id);
    rec(5, both.length === 2 && k.first === '剛洗好' && a.h.stk === 'NM' && a.h.fx.length > 0 && !a.h.line && a.h.n === 1 && used.f === 0 && used.h === 4 && kept.every(x => x.f === 1 && x.h === 5) && !errs(page).length, { k, 貼紙: a.h.stk, 行: a.h.fx, 輸了之後: q, e: errs(page) });
  });
  await T(5, { patch: BAG([], { rest: 3, fresh: [0, 1, 2, 3, 4, 5, 6, 7] }) }, async page => { await toDuel(page); await rig(page, true); const a = await throwIt(page, 0); rec(5, a.h.n === 1 && a.h.line === '有雜音了，下次少 1 星' && !a.h.fx && !errs(page).length, { 兩行搶: [a.h.line, a.h.fx], e: errs(page) }); });
  // 靠那 1 星才贏、同一手又掉到有雜音（洗滿的那張＝VG+ 剛洗好）：他出的那張同一種、星數＝你原本的
  await T(5, { patch: BAG([], { rest: 3, fresh: [0, 1, 2, 3, 4, 5, 6, 7] }) }, async page => {
    await toDuel(page); await rig(page, true); const at0 = await C(page, () => { const D = window.__lab.run.duel, P = D.plan, m = D.p.hand[0], c = D.e.hand[P.idx]; c[P.attr] = m.cnd.fx[P.attr]; return P.attr; });
    const a = await throwIt(page, 0, { attr: at0 }), k = times((await C(page, () => window.__wr)).L), q = await C(page, () => { const l = window.__lab.run.duel.log.slice(-1)[0], x = document.querySelector('.dl .callout .v9sd .ns.fx'), c = document.querySelector('.dl .callout').getBoundingClientRect(), r = x && x.getBoundingClientRect(); return { key: l.fxKey, cls: x && x.className, in: !!r && r.left >= c.left && r.right <= c.right && r.bottom <= c.bottom }; }); await shot(page, '5c'); await nextHand(page, W, H);
    await C(page, () => [...document.querySelectorAll('.lb-top button, #top button')].find(e => /紀錄/.test(e.textContent)).click()); await sleep(450); await C(page, () => document.querySelector('.dl-rc .rc-row').click()); await sleep(400); await shot(page, '5d');
    const rc = await C(page, () => [...document.querySelectorAll('.dl-rc .nts li.fx, .dl-rc .nts li.wr')].map(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(), p = e.closest('.rc-res').getBoundingClientRect(); return { t: e.textContent, col: s.color, bg: s.backgroundColor, fs: parseFloat(s.fontSize), in: r.left >= p.left && r.right <= p.right }; }));
    rec(5, a.h.kind === 'mirrorWin' && q.key === 1 && a.h.wear && a.h.wear.noisy === 1 && a.h.fx === '就靠剛洗好那 1 星' && /key/.test(q.cls) && q.in && !a.h.line && a.h.n === 1 && k.first === '剛洗好' && a.h.stk === 'VG' && rc.length === 1 && rc[0].t === a.h.fx && rc[0].col === 'rgb(255, 255, 255)' && rc[0].bg === 'rgb(17, 17, 17)' && rc[0].fs >= 12 && rc[0].in && !errs(page).length, { 靠那一星贏又有雜音: a.h.fx, 有雜音那行: a.h.line, kind: a.h.kind, wear: a.h.wear, 貼紙: a.h.stk, q, 紀錄: rc, e: errs(page) });
  });
  // ---------------------------------------------------------------- 6 重新整理
  await T(6, { patch: BAG([3, 3, 3, 1, 1, 1, 5, 5], {}) }, async page => {
    await toDuel(page); const ids = []; for (const g of ['VG+', 'FAIR']) { const i = await at(page, g); if (i < 0) continue; await rig(page, true); const a = await throwIt(page, i); ids.push(a.id); await nextHand(page, W, H); }
    const snap = () => C(page, () => { const r = window.__lab.run, D = r.duel; return JSON.stringify([D.p.hand.map(c => c && [c.id, c.cnd, c.c, c.o, c.h]), D.p.draw.map(c => [c.id, c.cnd.g]), D.p.cond.h, [...document.querySelectorAll('.dl .hand .tile .cnd')].map(e => e.textContent), !!document.querySelector('.dl .lastplay .lpc.v9brk'), D.p.plays]); }), s1 = await snap(), h0 = await C(page, () => JSON.stringify(window.__lab.run.cond.c));
    await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await inDuel(page); const s2 = await snap(), h1 = await C(page, () => JSON.stringify(window.__lab.run.cond.c)), dh = await C(page, () => window.__lab.run.duel.p.cond.h);
    await rig(page, true, true); const i = await C(page, () => window.__lab.run.duel.p.hand.findIndex(c => c && c.cnd.g !== 'FAIR')), a = await throwIt(page, i); const plays = await C(page, () => Object.assign({}, (window.__lab.run.duel || { p: {} }).p.plays)); for (let j = 0; j < 24 && await C(page, () => window.__lab.screen() === 'duel'); j++) { await tapGo(page, W, H); await sleep(350); } await sleep(600);
    const af = await C(page, () => { const r = window.__lab.run, o = {}; for (const id of r.bag) o[id] = r.cond.c[id].h; return o; }), before = JSON.parse(h1), bad = Object.keys(af).filter(id => before[id] && af[id] !== Math.max(0, before[id].h - (plays[id] | 0)));
    rec(6, ids.length === 2 && s1 === s2 && h0 === h1 && a.ok && !bad.length && !(ids[1] in af) && !errs(page).length, s1 === s2 ? { 一樣: true, 打完扣的對: !bad.length, 壞的離開背包: !(ids[1] in af), e: errs(page) } : { s1, s2, dh });
  });
  // ---------------------------------------------------------------- 7 減少動態、快轉
  await T(7, { reduce: true, patch: BAG([], { rest: 3 }) }, async page => { await toDuel(page); await rig(page, false); const a = await throwIt(page, 0), k = times((await C(page, () => window.__wr)).L); await nextHand(page, W, H); rec(7, a.h.stk === 'VG' && a.h.line === '有雜音了，下次少 1 星' && k.first === 'VG+' && !errs(page).length, { 減少動態: a.h.stk, k, e: errs(page) }); });
  await T(7, { patch: BAG([], { rest: 1 }) }, async page => { await toDuel(page); await rig(page, false); const a = await throwIt(page, 0, { fast: true }); await until(page, () => (window.__lab.run.duel.log || []).length > 0 && document.querySelector('.dl').dataset.phase === 'choose', null, 8000); const wr = await C(page, () => window.__wr), k = times(wr.L), e = await engOf(page, a.id); rec(7, wr.L.some(x => /^壞了\|out/.test(x[1])) && !k.gone === false || (wr.L.some(x => /^壞了\|out/.test(x[1])) && !e.cnd && !errs(page).length), { 快轉: wr.L.map(x => x[1]).slice(0, 8), 壞了: e.q, e: errs(page) }); }, '&fast=1');
  // ---------------------------------------------------------------- 8 舊的一趟
  for (const [who, extra, patch] of [['沒有 run.v15', '', OLD], ['?v15=0', '&v15=0', '']]) await T(8, { v15: false, patch: patch + BAG([], { rest: 3 }) }, async page => {
    await toDuel(page); const v = await C(page, () => [!!window.__lab.run.v15, !!window.__lab.run.duel.p.cond, JSON.stringify(window.__lab.run.cond.c)]); const T0 = await tiles(page); await rig(page, false); const a = await throwIt(page, 0), wr = await C(page, () => window.__wr); const sl = await C(page, () => document.querySelector('.dl .slot.p').className); await nextHand(page, W, H); const e = await engOf(page, a.id), v2 = await C(page, () => JSON.stringify(window.__lab.run.cond.c));
    rec(8, !v[0] && !v[1] && T0.every(x => x.t === x.g) && !a.h.wear && !a.h.stk && !a.h.line && a.h.n === 0 && wr.L.every(x => x[1][0] === '|') && !/\bwr\b/.test(sl) && e.cnd.g === T0.find(x => x.id === a.id).g && v2 === v[2] && !errs(page).length, { who, v: v.slice(0, 2), 貼紙: a.h.stk, 行: a.h.line, sl, 出過之後: e.cnd && e.cnd.g, e: errs(page) });
  }, extra);
  // ---------------------------------------------------------------- 9 規則頁
  await T(9, { patch: BAG([], { rest: 5 }) }, async page => {
    await waitScreen(page, 'night'); await sleep(700); await jsClick(page, '[data-a=pause]'); await sleep(400); await jsClick(page, '[data-a=rules]'); await sleep(600); await shot(page, 9);
    const q = await C(page, () => { const r = document.querySelector('.rx12 [data-rx=cond]'), P = document.querySelector('.lb-help'), M = P.closest('.lb-modal'); return { t: r.innerText.replace(/\s+/g, ''), y: M.scrollHeight - M.clientHeight, py: P.scrollHeight - P.clientHeight, cut: [...P.querySelectorAll('.t,.cdl')].some(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > P.getBoundingClientRect().right), n: document.querySelectorAll('.rx12 .r').length }; });
    rec(9, /每出一次降一級；VG起少1星，FAIR再出就壞。/.test(q.t) && /找老闆洗，第一次播多1星。/.test(q.t) && !/打贏/.test(q.t) && q.y <= 1 && q.py <= 1 && !q.cut && !errs(page).length, { q, e: errs(page) });
  });
  // 沒有那張表的規則卡：一種是 v15 的一趟裡的切磋（真的會看到的），一種是舊牌桌（e2e-encore #7 那個狀態）。學會零張、六張都量
  const card = async page => { const out = []; for (const n of [0, 6]) {
    await C(page, n => { window.__lab.save.learned = n ? { L1: true, L2: true, L3: true, L4: true, L5: true, L6: true } : {}; window.__lab.rules(); }, n); await sleep(500);
    out.push(await C(page, () => { const P = document.querySelector('.lb-help'), M = P.closest('.lb-modal'), R = window.DipLabContent.rules, li = [...P.querySelectorAll('.rl li>div')].map(e => e.textContent), fs = [...P.querySelectorAll('.rl li>div,.rl li .n,.rwhy,.rlu .t,.rlu .cnd,.lb-learned span,.lb-h3')].map(e => parseFloat(getComputedStyle(e).fontSize)); return { y: M.scrollHeight - M.clientHeight, slack: Math.round(innerHeight - P.getBoundingClientRect().bottom), learned: P.querySelectorAll('.lb-learned span').length, old: !P.querySelector('.rx12') && !!P.querySelector('.rlu'), t: P.querySelector('.rlu').innerText.replace(/\s+/g, ''), five: li.slice(0, 5).join('|') === R.lines.slice(0, 5).join('|') && li.length === 6, why: P.querySelector('.rwhy').textContent === R.why, fs: Math.min(...fs) }; }));
    await shot(page, '9-' + (await C(page, () => (window.__lab.run.duel ? 'lab' : 'spar'))) + n); await C(page, () => document.querySelector('.lb-modal [data-x]').click()); await sleep(250); } return out; };
  const cardOk = (L, fs) => L.every((x, i) => x.old && x.y <= 0 && x.slack >= 0 && x.learned === (i ? 6 : 0) && /每出一次降一級；VG起少1星，FAIR再出就壞。/.test(x.t) && /找老闆洗，第一次播多1星。/.test(x.t) && x.five && x.why && x.fs >= fs);
  await T(9, { pos: 8, hp: 60, maxHp: 60, patch: 'r.tableSwap = 1;' + BAG([], { rest: 5 }), seen: { crowdIntro: true, expertIntro: true } }, async page => {   // 熟客找你切磋：走法照 e2e-v9duel F3
    await waitScreen(page, 'night'); await sleep(1500); const who = 'akai'; await C(page, a => { const c = window.__lab.crowd; c.close(); c.freezeAt([]); c.spawn(a, 'c-elec', { ms: 120000 }); }, who); await sleep(600); await C(page, a => window.__lab.crowd.enc(a), who); let sheet = false;
    for (let k = 0; k < 4 && !sheet; k++) { let slot = null; for (const t0 = Date.now(); Date.now() - t0 < 20000 && !slot; await sleep(150)) slot = await C(page, a => { const s = window.__lab.crowd.enc(); if (!(s && s.ui && s.ui.phase === 'roam' && s.ui.who === a)) return null; const x = window.__lab.crowd.state().slots.find(x => x.on && x.who === a && !x.hidden && x.phase === 'stay' && !x.walking && x.y >= 150); return x ? x.slot : null; }, who); if (!slot) break; await tapHot(page, `h => h.id === 'cw-${slot}'`); sheet = await page.waitForSelector('.lb-sheet.float.enc', { timeout: 3000 }).then(() => true, () => false); }
    await sleep(500); await tapReady(page, '.lb-sheet.float.enc [data-a=encYes]'); const ok = await duelReady(page, 40000); await sleep(1200); const v = await C(page, () => [!!window.__lab.run.v15, window.__lab.screen() === 'duel' && !window.__lab.run.duel]), L = await card(page);
    rec(9, ok && v[0] && v[1] && cardOk(L, 12) && !errs(page).length, { 切磋的規則卡: L.map(x => [x.learned, x.y, x.slack, x.fs]), v, ...(cardOk(L, 12) ? {} : { L }), e: errs(page) });
  }, '&fast=1&crowd=1');
  await T(9, {}, async page => { await waitScreen(page, 'night'); await C(page, () => localStorage.clear()); await openTitle(page, Q('&fast=1&apex=0')); await C(page, () => window.__lab.duelLab.start({ ace: 'hall', enemy: 'copycat', seed: 2, encore: true })); await duelReady(page, 20000); await sleep(400); const L = await card(page); rec(9, cardOk(L, 11) && !errs(page).length, { 舊牌桌的規則卡: L.map(x => [x.learned, x.y, x.slack, x.fs]), ...(cardOk(L, 11) ? {} : { L }), e: errs(page) }); }, '&fast=1&apex=0', '0');   // 這一張（只有 ?v9=0 的網址看得到）「學會的規則」原本就是 11 px，不是這次改的
  // ---------------------------------------------------------------- 10 老闆第一次那句
  await T(10, { patch: BAG([], { rest: 5 }), seen: { wear15: false } }, async page => {
    await toDuel(page); await sleep(900); const z0 = await tip(page); await rig(page, false); await throwIt(page, 0); await nextHand(page, W, H); await until(page, () => [...document.querySelectorAll('.tut-tip')].some(e => !e.hidden && e.offsetWidth), null, 6000); await sleep(300); const a = await tip(page); await shot(page, 10); await sleep(2500); const a2 = await tip(page);
    await C(page, () => [...document.querySelectorAll('.tut-tip')].filter(e => !e.hidden && e.offsetWidth).forEach(e => { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); })); await sleep(500); const sn = await C(page, () => window.__lab.save.seen.wear15); await rig(page, false); await throwIt(page, await C(page, () => window.__lab.run.duel.p.hand.findIndex(Boolean))); await nextHand(page, W, H); await sleep(1500); const z = await tip(page);
    rec(10, !z0 && a && a.id === 'wear15' && a.t === '出一次就降一級，看貼紙。' && a.tap && a.ring && a2 && a2.id === 'wear15' && sn === true && (!z || z.id !== 'wear15') && !errs(page).length, { 出之前: z0, a, 等點: !!a2, sn, 再出: z, e: errs(page) });
  });
  await T(10, { patch: BAG([], { rest: 5 }), seen: { wear15: false, tip_may: false } }, async page => {
    await toDuel(page); let a = null; for (let k = 0; k < 12 && !a; k++) { await clearSay(page); await sleep(500); a = await tip(page); } await C(page, () => [...document.querySelectorAll('.tut-tip')].forEach(e => { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); })); await sleep(500);
    await rig(page, false); await throwIt(page, 0); await nextHand(page, W, H); await clearSay(page); await sleep(1800); const z = await tip(page), sn = await C(page, () => [window.__lab.save.seen.tip_may, window.__lab.save.seen.wear15]);
    rec(10, a && a.id === 'tip_may' && (!z || z.id !== 'wear15') && sn[0] === true && !sn[1] && !errs(page).length, { 教相剋的先講: a && a.id, 這一位就不再講: sn, 下一手: z && z.id, e: errs(page) });
  });
  // ---------------------------------------------------------------- 11 打贏、壞了
  for (const n of [1, 2]) await T(11, { seen: { broke15: false }, patch: BAG(n === 1 ? [1, 4, 4, 6, 5] : [1, 1, 4, 6, 5], { n: 5 }) }, async page => {
    await toDuel(page); const ids = []; for (let k = 0; k < n; k++) { await rig(page, true, k === n - 1); const a = await throwIt(page, await at(page, 'FAIR')); ids.push(a.id); if (k < n - 1) await nextHand(page, W, H); }
    for (let j = 0; j < 24 && !(await page.$('.lb-tly .tl-w, .tl-w')); j++) { await tapGo(page, W, H); await sleep(350); } await sleep(1800); await shot(page, '11-' + n);
    const row = () => C(page, () => { const w = document.querySelector('.tl-w'), P = w && w.closest('.lb-sheet, .tly') || document.body, r = w && w.getBoundingClientRect(), m = w && w.querySelector('.mo i:last-child'), q = m && m.getBoundingClientRect(); return w && { cls: w.className, t: w.querySelector('.wt').innerText.replace(/\n/g, '｜'), in: r.right <= innerWidth && r.bottom <= innerHeight, more: !m || (q.right <= r.right && q.width > 0), sc: P.scrollHeight - P.clientHeight, card: !!document.querySelector('.cxcard.brk') }; }), a = await row();
    await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await until(page, () => !!document.querySelector('.tl-w'), null, 8000); await sleep(900); const a2 = await row(), al = await C(page, L => L.map(id => window.DipLabContent.cards[id].album), ids);
    const says = []; let card = false; await C(page, () => { const b = [...document.querySelectorAll('.lb-sheet .foot button, .tl-ft button, [data-a=next]')].find(e => e.offsetWidth); if (b) b.click(); }); for (let j = 0; j < 44; j++) { const q = await C(page, () => [[...document.querySelectorAll('.ds-say')].map(e => e.innerText.replace(/\n/g, '')).join('|'), !!document.querySelector('.cxcard.brk')]); if (q[0]) says.push(q[0]); card = card || q[1]; if (/補了/.test(q[0])) break; if (q[0] && j % 6 === 5) await clearSay(page); await sleep(250); }
    const news = await C(page, () => window.__lab.run.cond.news.length);
    rec(11, a && /\bbrk\b/.test(a.cls) && al.every(x => a.t.includes(x.slice(0, 6)) || a.t.includes('張也壞了')) && (n === 1 ? /陪你打到第 3 位/.test(a.t) : /也壞了/.test(a.t)) && a.in && a.more && !a.card && a2 && a2.t === a.t && !card && says.some(x => /背包不滿五張，老闆補了/.test(x)) && !news && !errs(page).length, { n, a, 重新整理一樣: a2 && a2.t === a.t, 小卡: card, 老闆: says.slice(-1), news, e: errs(page) });
  });
  // ---------------------------------------------------------------- 12 打輸、壞了
  await T(12, { patch: BAG([1, 1, 4, 6, 5], { n: 5 }) }, async page => {
    await toDuel(page); for (let k = 0; k < 2; k++) { await rig(page, false, k === 1); await throwIt(page, await at(page, 'FAIR')); if (!k) await nextHand(page, W, H); }
    const menu = async () => { for (let j = 0; j < 30 && !(await page.$('.lb-dqopt')); j++) { await tapGo(page, W, H); await sleep(400); } await sleep(1300); return C(page, () => { const O = [...document.querySelectorAll('.lb-dqopt')].map(e => e.getBoundingClientRect()), n = document.querySelector('.lb-dqnote.worn'); return { t: n && n.innerText.replace(/\n/g, ''), n: O.length, in: O.every(r => r.bottom <= innerHeight + 1), card: !!document.querySelector('.cxcard.brk'), bag: window.__lab.run.bag.length }; }); };
    const a = await menu(); await shot(page, 12); await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); const a2 = await menu(); await C(page, () => document.querySelectorAll('.lb-dqopt')[0].click()); await until(page, () => window.__lab.screen() === 'night', null, 9000); await sleep(2200); await shot(page, '12b');
    const z = await C(page, () => ({ s: window.__lab.screen(), card: !!document.querySelector('.cxcard.brk'), news: window.__lab.run.cond.news.length }));
    rec(12, a.t && /背包不滿五張，老闆補了(《.+》| \d 張)/.test(a.t) && a.n === 2 && a.in && !a.card && a.bag === 5 && a2.t === a.t && a2.in && z.s === 'night' && !z.card && z.news === 0 && !errs(page).length, { a, 重新整理: a2.t === a.t, z, e: errs(page) });
  });
  // ---------------------------------------------------------------- 13 六級都看得清楚
  for (const k of [5, 7]) await T(13, { patch: BAG([6, 5, 4, 3, 2, 1, 3, 2, 1], { n: k }) + (k === 7 ? 'r.handPlus = 2;' : '') }, async page => {
    await toDuel(page); const L = await tiles(page); await shot(page, '13-' + k);
    const ok = L.length === k && L.every(x => x.t === x.g && x.vis === 'visible' && x.fs >= 12 && x.whole && !x.onWord && x.star === x.eng && (x.last ? x.bg === 'rgb(194, 87, 0)' && x.col === 'rgb(255, 255, 255)' : x.bad ? x.bg === 'rgb(255, 255, 255)' && x.col === 'rgb(194, 87, 0)' : x.bg === 'rgb(255, 255, 255)' && x.col === 'rgb(17, 17, 17)'));
    rec(13, ok && !errs(page).length, ok ? `台上 ${L.length} 張：${L.map(x => x.t).join(' ')}，都完整、顏色對` : { L, e: errs(page) });
  });
  // ---------------------------------------------------------------- 14 全部剛洗好：直排一起直
  for (const k of [5, 7]) await T(14, { patch: BAG([], { n: 9, rest: 5, fresh: [0, 1, 2, 3, 4, 5, 6, 7, 8] }) + (k === 7 ? 'r.handPlus = 2;' : '') }, async page => {
    await toDuel(page); await shot(page, '14-' + k);
    const L = await C(page, () => { const all = [...document.querySelectorAll('.dl .hand .tile')].filter(t => t.dataset.i !== 'ace'), H = window.__lab.run.duel.p.hand; return all.map((t, i) => { const s = t.querySelector('.cnd'), r = s.getBoundingClientRect(), nt = all[i + 1], tr = t.getBoundingClientRect(), lim = nt ? nt.getBoundingClientRect().left : tr.right, w = [...t.querySelectorAll('.v9w')].map(x => x.getBoundingClientRect()); return { fx: !!H[+t.dataset.i].cnd.fx, dir: s.classList.contains('cdv') ? '直' : s.classList.contains('cdw') ? '兩字' : '橫', vis: Math.round(lim - tr.left), top: i === all.length - 1, see: getComputedStyle(s).visibility === 'visible', whole: r.right <= lim + 1, onWord: w.some(q => q.bottom > r.top + 1 && q.top < r.bottom - 1 && q.left < r.right - 1 && q.right > r.left + 1), fs: parseFloat(getComputedStyle(s).fontSize) }; }); }), under = L.filter(x => !x.top);
    const ok = L.length === k && L.every(x => x.fx && x.see && x.whole && !x.onWord && x.fs >= 12) && new Set(under.map(x => x.dir)).size === 1;
    rec(14, ok && !errs(page).length, ok ? `台上 ${k} 張都剛洗好：疊著的 ${under.map(x => x.dir + x.vis).join(' ')}，最上面 ${L[k - 1].dir}` : { L, e: errs(page) });
  });
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} 通過`); if (bad.length) { console.log('沒過：' + bad.map(r => `#${r.n}[${r.size}]`).join(' ')); process.exit(1); }
