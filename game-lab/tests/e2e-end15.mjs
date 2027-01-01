// tests/e2e-end15.mjs — v15「一趟結束那一頁、輸了的選單」（dev/v15/SPEC.md §5、§6；endpage.js、endpage.css、ui.js endPage15／endKeep／retryFlow 的 ask15）
// 跑法：LAB_BASE=http://127.0.0.1:8884 LAB_SIZES=393x671 node tests/e2e-end15.mjs（預設 390x664）。一次一頁；END_ONLY=1,2 分段（單支壓在 100 秒內：1｜2｜3,4｜5,6｜7,8,9｜10｜11,12）。
//   一律新牌桌（v9）；存檔用種的（run.v15、run.set 照 onDuelEnd 會寫的形狀），2、10 是真的手指打到輸。
//   1  版面：第 1 位就輸（有、沒有唱片可以帶）、第 3 位、第 14 位破紀錄、第 40 位、從中繼點開始、輸給藏家、沒有唱片可以帶、有升級卡、名字很長、沒有 run.set 的
//      → 不用捲、12px 以上、不超出畫面、沒有一大塊空白；標題＝走到第幾位、第二行只有一種；今晚的唱片＝最近 6 位＋橘框那格；三顆鈕都在
//   2  真的打到輸：大章照舊停住 → 點一下 → 老闆那句＋兩個選項同一個畫面（不用再點）、「講好的還在：…」；「到這裡就好」→ 老闆那句等點、不自己走 → 新的這一頁
//   3  備用說情：老闆前一句照舊等點，最後一句跟兩顆同一個畫面；新手保底照舊（沒有選單）
//   4  舊的一趟（沒有 run.v15）：選單要先點掉老闆那句；結算照舊（三格數字、「這一趟帶走一張」），新的字一個都沒有
//   5  帶一張回去：先挑好的＝最強的那張；按「再挑戰一趟」＝真的進唱片櫃、只收一次、下一趟開得起來
//   6  唱片櫃、出門看看：按了就收；回來＝同一頁、寫「收進唱片櫃了」；再按別的不會收第二張；重新整理也一樣
//   7  換一張：清單、先挑好的那張框起來、排第一格；沒挑就關＝還是帶那張；挑了第二張＝收第二張，離開時不會再收
//   8  沒按鈕就離開（在這一頁關掉再開、按「推門」）＝先挑好的那張一樣收；還沒離開不會先收
//   9  手感：剛跳出來那一下連點，不會按到底下的鈕；動畫播到一半點空白＝全部直接到底；減少動態＝一開始就在
//   10 升級卡不自己跑出來：點第一下才出（點哪裡都算，那一下只叫出面板、不離開也不收唱片）、加速提示等它收掉才講一次；「去點天賦」回來還在這一頁、再按才走；沒看過就重新整理＝還在等第一下；?fast=1 一樣
//   11 帶一張回去：背包裡有的先（他掉的、當場沒收的比較強也不挑），「換一張」框的是同一張
//   12 試玩面板「之前加的：結算」三顆：直接看得到那一頁（小結算要有三張要洗的）、不動真的紀錄、回得去原本那一趟
//   13 帶一張回去的片名太長：「…」後面緊接「》」（不空一格）、一行、不蓋到「換一張」；畫面變寬變窄照新的寬度重截
import { launch, newPage, record, results, sleep, Q, SEED, jsClick, waitScreen, duelReady, seedRun, openTitle as openTitle0, tapAt, tapReady, passStamp } from './e2e-lib.mjs';

const ONLY = (process.env.END_ONLY || '').split(',').filter(Boolean), want = n => !ONLY.length || ONLY.includes(String(n));
const SIZES = (process.env.LAB_SIZES || '390x664').split(',').filter(Boolean).map(s => s.split('x').map(Number));
const openTitle = (p, q) => openTitle0(p, q).catch(() => openTitle0(p, q));   // 機器很忙時標題 8 秒還沒好：再開一次
const J = JSON.stringify, C = (p, f, a) => p.evaluate(f, a);
const b = await launch();
let SZ = '';
const rec = (n, ok, d) => record(n, SZ, !!ok, typeof d === 'string' ? d : J(d));
const SEEN = { v8blind: true, v8ask: true, unlockHint: true, counterSell: true, aceSwap: true, lotHint: true, lotAll: true, lotTold: true, bossSay: true, againTold: true, night: true, plantFirst: true, swapHint: true, regHint: true, zhouHint: true, today: true, fastTip: true };

async function open(W, H, o = {}, src = '') {
  const { ctx, page } = await newPage(b, W, H, Object.assign({ v9: '1' }, o.page || {}));
  page.setDefaultTimeout(20000);
  if (o.reduce) await page.emulateMedia({ reducedMotion: 'reduce' });
  await openTitle(page, Q(''));
  await seedRun(page, Object.assign({ v7: '1', v9: '1', ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED }, o, { seen: Object.assign({}, SEEN, o.seen || {}) }));
  if (src) await C(page, t => { const s = JSON.parse(localStorage.dipGameLab_v1); (new Function('s', 'r', 'E', 'C', t))(s, s.run, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, src);
  await openTitle(page, Q(''));
  return { ctx, page };
}
// 種一趟剛輸掉的（在瀏覽器裡跑；o 見 CASES）：run.set 照 B 的格式 { p, r, e, c, w, n, a? }
const DEAD = o => `var o=${J(o)};(${(function (o, s, r, E, C) {
  const ok = Object.keys(C.cards).filter(id => { const c = C.cards[id]; return !c.tier && c.album && E.canSeed(C, id); }), pick = i => ok[(i * 137 + 11) % ok.length], longs = ok.slice().sort((x, y) => C.cards[y].album.length - C.cards[x].album.length);
  const en = Object.keys(C.enemies).filter(k => k !== 'boss' && k !== 'man' && C.enemies[k].name && C.enemies[k].cls !== 'boss'), from = o.cp || 1, W = ['close', 'up', 'read', 'ace', 'chain', 'clean', 'quick', 'ok'];
  if (!o.old) r.v15 = { want: {} }; else delete r.v15;
  if (o.cp) r.cpFrom = o.cp;
  r.pos = o.pos; r.round = E.roundOf(o.pos); r.idx = (o.pos - 1) % 5; r.over = 'dead'; r.pending = null; r.duel = null; r.stats = r.stats || {}; r.stats.beaten = o.pos - from; r.bestStreak = Math.min(o.pos - from, 9); r.farBefore = o.far; r.checkpoints = o.cps || [];
  const eid = o.boss ? 'boss' : en[o.pos % en.length], hid = o.long ? longs[3] : pick(99); r.stats.lostAt = { enemyId: eid, pos: o.pos };
  if (!o.noset) { r.set = []; for (let p = from; p < o.pos; p++) r.set.push(Object.assign({ p, r: Math.ceil(p / 5), e: p % 5 ? en[p % en.length] : 'boss', c: p % 5 ? (o.long ? longs[p] : pick(p)) : (r.aceId || C.aces[r.ace]), w: W[p % 8], n: 3 + p % 9, v: 5 }, p % 5 ? {} : { a: 1 })); if (r.set.length > 60) { r.setN = r.set.length - 60; r.set = r.set.slice(-60); } }
  const mine = r.bag[0];
  r.lastFight = { eid, name: C.enemies[eid].name, pMax: 14, eMax: 22, maxRounds: 0, over: { win: false, by: 'hp' }, v9: true, v7: true, cards: {}, log: [{ n: 1, pAttr: 'o', eAttr: 'h', hint: 'h', kind: 'countered', toE: 0, toP: 6, pHp: 0, eHp: 10, pId: mine, eId: hid, pStar: 4, eStar: 5 }] };
  r.lastLoss = { eHp: 10, eMax: 22, flip: null, at: eid, last: { k: 'countered', gap: 0, a: 'h', s: 5, ace: 0, p: 4, n: 6, id: mine, hp: 6, better: { id: o.long ? longs[5] : r.bag[2], a: 'c', k: 3 } } };
  if (o.pos > from) r.proud = { p: o.long ? longs[1] : pick(5), e: o.long ? longs[2] : pick(6), n: 11, pos: Math.max(from, o.pos - 3), v: 14, w: 'read', ps: 5, es: 4 };
  r.entered = []; for (let i = 0; i < (o.keepN | 0); i++) { const id = o.long ? longs[10 + i] : pick(200 + i); r.entered.push(id); r.bag.push(id); }
  r.drops = o.drop ? ok.filter(id => !r.bag.includes(id)).sort((x, y) => E.peak(C.cards[y]) - E.peak(C.cards[x]) || E.power(C.cards[y]) - E.power(C.cards[x])).slice(0, 2) : []; r.recorded = false;
  s.runs = (o.runs || []).map((x, i) => Object.assign({ seedKey: 'x' + i, runNo: 1, ace: r.ace, result: 'dead', bestStreak: 3, taken: 2, wins: 2, level: 2, checkpoints: [], seeds: [], from: 1 }, typeof x === 'object' ? x : { reached: x }));
  s.best = { far: o.far, checkpoints: [], bestStreak: 5 }; if (s.career && o.xp != null) s.career.xp = o.xp; if (o.fastTip) s.seen.fastTip = false;
}).toString()})(o,s,r,E,C);`;
// [名字, 種什麼, 標題的第幾位, 第二行是哪一種, 今晚的唱片幾格（0＝沒有這一塊）, 有沒有「帶一張回去」]
const CASES = [
  ['第 1 位就輸', { pos: 1, far: 9, runs: [5], keepN: 0 }, 1, 'one', 0, false],
  ['第 1 位就輸、有唱片', { pos: 1, far: 9, runs: [5], keepN: 2 }, 1, 'one', 0, true],
  ['第 3 位', { pos: 3, far: 12, runs: [5], keepN: 3 }, 3, 'less', 3, true],
  ['第 14 位破紀錄', { pos: 14, far: 11, runs: [11], keepN: 8 }, 14, 'rec', 7, true],
  ['第 40 位', { pos: 40, far: 55, runs: [37], keepN: 20 }, 40, 'more', 7, true],
  ['第 75 位', { pos: 75, far: 77, runs: [20], keepN: 20 }, 75, 'near', 7, true],
  ['從第 10 位開始', { pos: 13, far: 25, runs: [{ reached: 21, from: 10 }, 3], keepN: 4, cp: 10 }, 13, 'less', 4, true],
  ['輸給藏家', { pos: 10, far: 25, runs: [13], keepN: 5, boss: 1, cps: [10] }, 10, 'less', 7, true],
  ['沒有唱片可以帶', { pos: 9, far: 30, runs: [9], keepN: 0 }, 9, 'same', 7, false],
  ['有升級卡', { pos: 12, far: 5, runs: [], keepN: 6, xp: 0, cps: [10] }, 12, 'rec', 7, true],
  ['第一趟', { pos: 6, far: 0, runs: [], keepN: 4 }, 6, 'first', 6, true],
  ['名字很長', { pos: 14, far: 40, runs: [12], keepN: 6, long: 1, cps: [10] }, 14, 'more', 7, true],
  ['沒有 run.set', { pos: 8, far: 20, runs: [6], keepN: 3, noset: 1 }, 8, 'more', 0, true]
];
async function toEndPage(page) { await page.waitForSelector('[data-a=end]', { timeout: 15000 }); await jsClick(page, '[data-a=end]'); return waitScreen(page, 'end'); }
async function dead(W, H, o, x = {}) { const { ctx, page } = await open(W, H, Object.assign({ pos: 3 }, x), DEAD(o)); await toEndPage(page); return { ctx, page }; }
const queued = page => C(page, () => { const r = window.__lab.run; return window.__lab.screen() === 'end' && !!document.querySelector('.lb-screen.end.e15') && ((r && r.cxq) || []).length; });
const still15 = async (page, ms = 9000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) if (await C(page, () => !document.querySelector('.lb-screen.end .pre') && !document.querySelector('.lb-screen.end .wait0'))) break; await sleep(1900); };   // 這一頁演完了（樂歷那一行最後跑）
const first15 = async page => { if (!await queued(page) || await page.$('.cxcard')) return; await still15(page); await tapAt(page, '.lb-screen.end .e-at'); await page.waitForSelector('.cxcard', { timeout: 3000 }).catch(() => {}); };   // v15：升級那張面板等點第一下
const cards = async page => { await first15(page); for (let k = 0; k < 16; k++) { if (!await jsClick(page, '.cxcard .lb-btn[data-a=next]')) { if (k > 1) break; await sleep(350); } else await sleep(420); } };   // 升級卡一張一張點掉
const shelf = page => C(page, () => { const s = window.__lab.save, r = s.run, own = Object.keys(s.shelf).filter(id => s.shelf[id].own && s.shelf[id].src === 'run'), L = s.runs[s.runs.length - 1] || {}; return { scr: window.__lab.screen(), own, kept: r && r.over ? r.kept || null : null, rec: L.kept || null, over: !!(r && r.over), bar: ((document.querySelector('.lb-screen.end .lb-keep') || {}).innerText || '').replace(/\s+/g, '') }; });
const bestId = page => C(page, () => { const E = window.DipLabEngine, K = window.DipLabContent, s = window.__lab.save, ids = E.keepCandidates(s.run, K, s.shelf), m = id => [E.peak(K.cards[id]), E.power(K.cards[id])]; ids.sort((x, y) => m(y)[0] - m(x)[0] || m(y)[1] - m(x)[1] || (x < y ? -1 : 1)); const top = ids.filter(id => s.run.bag.includes(id))[0] || ids[0]; return [top].concat(ids.filter(id => id !== top)); });   // 先挑好的那張（背包裡的先）排第一格
const page15 = page => C(page, () => {
  const q = s => document.querySelector(s), bx = q('.lb-screen.end'), sc = q('.lb-screen.end .lb-scroll'), pad = q('.lb-screen.end .lb-pad'), t = s => { const e = q(s); return e && e.getBoundingClientRect().height ? e.innerText.replace(/\s+/g, ' ').trim() : ''; };
  const small = [...bx.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.lb-cv,.cvb,.alt') && e.getBoundingClientRect().height && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent.slice(0, 12));
  const over = [...bx.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1); }).length;
  return { e15: bx.classList.contains('e15'), scroll: sc.scrollHeight - sc.clientHeight, blank: Math.round(sc.clientHeight - pad.offsetHeight), small, over, h2: t('.e-at'), at: q('.e-at') ? parseFloat(getComputedStyle(q('.e-at')).fontSize) : 0, l2: (q('.e-l2') || {}).className || '', n2: bx.querySelectorAll('.e-l2').length, cells: bx.querySelectorAll('.e-set li').length, lost: bx.querySelectorAll('.e-set li.lost').length,
    proud: t('.e-proud'), why: t('.e-why'), keep: t('.lb-keep'), btns: [...bx.querySelectorAll('.lb-endbtns [data-a]')].map(x => x.dataset.a).join(), biggest: Math.max(...[...bx.querySelectorAll('.lb-pad *')].filter(e => e.getBoundingClientRect().height).map(e => parseFloat(getComputedStyle(e).fontSize))), text: bx.innerText, pre: bx.querySelectorAll('.pre').length };
});
const BAN = /手牌|牌組|出牌|頂點卡|輔助牌|菁英|寶箱|戰利品|戰力|打倒|命中|對戰台|卡池|包包|遺物|派對|安可|氣勢|櫃台|版本|\{\w+\}|undefined|NaN/;

// 真手指打到輸（盤面複本用引擎試每一張、每一種：挑這一手就輸的；沒有＝扣最多的）；回來時停在大章
async function throwBad(page) {
  await duelReady(page, 25000);
  const a = await C(page, () => { const E = window.DipLabEngine, d0 = J0(), out = []; function J0() { return JSON.stringify(window.__lab.rawDuel()); }
    (JSON.parse(d0).p.hand || []).forEach((c, i) => { if (!c) return; ['c', 'o', 'h'].forEach(at => { const x = JSON.parse(d0), act = { i, attr: at }; if (!E.isLegal(x, act)) return; E.resolveTurn(x, act); out.push({ i, attr: at, hp: x.p.hp, over: x.over && !x.over.win }); }); });
    return out.filter(x => x.over)[0] || out.sort((p, q) => p.hp - q.hp)[0]; });
  if (!a) return;
  await tapAt(page, `.dl .hand .tile[data-i="${a.i}"] .cvw`); await sleep(450);
  if (await C(page, () => (document.querySelector('.v9go') || { dataset: {} }).dataset.a) !== a.attr) { await tapAt(page, `.dl .v9o .v9alt[data-a="${a.attr}"]`); await sleep(350); }
  await tapAt(page, '.dl .v9o .v9go');
}
async function lose(page, H) {
  await waitScreen(page, 'night'); await sleep(500); await tapReady(page, '[data-a=go]', 8000);
  for (let k = 0; k < 60 && await C(page, () => window.__lab.screen()) !== 'duel'; k++) { if (await page.$('.lb-dq .nx.on')) await jsClick(page, '.lb-dq'); await sleep(200); }
  for (let h = 0; h < 10; h++) {
    await throwBad(page);
    for (let k = 0; k < 80; k++) { await sleep(150); const s = await C(page, () => [!!document.querySelector('.kost.on.wait'), !!document.querySelector('.dl .callout.wait'), !!(window.__lab.rawDuel() || {}).over, window.__lab.screen()]); if (s[0]) return true; if (s[3] !== 'duel') return false; if (s[1]) { await page.touchscreen.tap(6, H * .6); await sleep(300); if (!s[2]) break; } }
  }
  return false;
}
const dq = page => C(page, () => { const n = document.querySelector('.lb-dq'); return { scr: window.__lab.screen(), tx: n ? n.querySelector('.tx').textContent : '', nx: !!document.querySelector('.lb-dq .nx.on'), o: [...document.querySelectorAll('.lb-dqopt')].map(x => x.innerText.replace(/[▸▶]/g, '').replace(/\s+/g, ' ').trim()) }; });
const dqUntil = async (page, f, ms = 9000) => { const t = Date.now(); let s; do { s = await dq(page); if (f(s)) return s; await sleep(60); } while (Date.now() - t < ms); return s; };
// 講好的那一樣、打贏過的那兩位（真的引擎 run.want15、小結算寫的 run.set）
const DEAL = "r.want15={pos:r.pos,l:{k:'more'},r:{k:'wash'},pick:0,u:[],q:[null,null]};", SET2 = "r.set=[1,2].map(function(p){return {p:p,r:1,e:Object.keys(C.enemies).filter(function(e){return C.enemies[e].cls!=='boss'&&e!=='man';})[p],c:r.bag[p],w:'ok',n:6,v:7};});";

for (const [W, H] of SIZES) {
  SZ = W + 'x' + H;
  // ---------------------------------------------------------------- 1 版面
  if (want(1)) for (const [name, o, at, k2, cells, keep] of CASES) try {
    const { ctx, page } = await dead(W, H, o); await cards(page); await sleep(900); await page.touchscreen.tap(W / 2, 60); await sleep(300);
    const p = await page15(page), U = await C(page, () => window.DipLabContent.v15.ui), one = k2 === 'one';
    const ok = p.e15 && p.scroll <= 0 && p.blank >= 0 && p.blank <= 6 && !p.small.length && !p.over && p.h2.endsWith(U.endAt.replace('{n}', at)) && p.biggest === p.at && p.n2 === 1 && p.l2.split(' ')[1] === k2 && p.cells === cells && p.lost === (cells ? 1 : 0) &&
      !!p.proud === !one && !!p.why && !!p.keep === keep && p.btns === 'shelf,taipei,again' && !p.pre && !BAN.test(p.text) && !/打敗幾位|連勝|還沒挑/.test(p.text);
    rec('1 ' + name, ok && !page._errors.length, ok ? { 標題: p.h2, 第二行: p.l2.split(' ')[1], 格: p.cells, 空白: p.blank } : Object.assign(p, { 錯誤: page._errors.slice(0, 2) }));
    await ctx.close();
  } catch (e) { rec('1 ' + name, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 2 真的打到輸
  if (want(2)) try {
    const { ctx, page } = await open(W, H, { pos: 3, hp: 2 }, DEAL + SET2 + 'r.safety=false;'); await jsClick(page, '[data-a=cont]');
    const st = await lose(page, H); await sleep(1500); const still = await C(page, () => !!document.querySelector('.kost.on.wait') && window.__lab.screen() === 'duel');
    await passStamp(page, 5000); const s0 = await dqUntil(page, s => s.o.length || s.nx), F = await C(page, () => window.DipLabContent.flow.ui.retry), U = await C(page, () => window.DipLabContent.v15.ui);
    const deal = U.keep.replace('{t}', U.more);
    rec('2a', st && still && s0.o.length === 2 && !s0.nx && s0.o[0].includes(deal) && s0.o[0].includes('聲望 2'), { 大章停住: still, 選項: s0.o, 還要點嗎: s0.nx });
    await sleep(1200); const s1 = await dq(page), fit = await C(page, () => { const e = [...document.querySelectorAll('.lb-dqopt')].pop().getBoundingClientRect(); return Math.round(innerHeight - e.bottom); });
    rec('2b', /再一場/.test(s1.tx) && fit >= 0, { 老闆: s1.tx, 最後一顆離底: fit });
    await tapReady(page, '.lb-dqopt[data-i="1"]'); await sleep(700); const sure = await dq(page);   // 「到這裡就好」照舊要按兩次（第一下換成「再按一次」）
    await tapReady(page, '.lb-dqopt[data-i="1"]'); const s2 = await dqUntil(page, s => s.nx && !s.o.length); await sleep(2600); const s3 = await dq(page);
    rec('2c', sure.o[1].includes(F.endAsk) && s2.nx && s3.scr === 'scene' && s3.tx === s2.tx, { 老闆: s3.tx, 等點: s3.nx });
    await page.touchscreen.tap(W / 2, H * .9); await waitScreen(page, 'end'); await sleep(2600); const p = await page15(page), won = await C(page, () => [window.__lab.run.lastFight.log.slice(-1)[0].eId, window.DipLabContent.flow.ui.retry.end]);
    rec('2d', p.e15 && p.scroll <= 0 && !p.pre && p.cells === 3 && p.lost === 1 && p.why && !page._errors.length, { 標題: p.h2, 格: p.cells, 為什麼: p.why, eid: won[0], 錯誤: page._errors.slice(0, 2) });
    await ctx.close();
  } catch (e) { rec(2, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 3 備用說情、新手保底
  if (want(3)) try {
    let x = await open(W, H, { pos: 3, hp: 2 }, DEAL + 'r.safety=false;r.retryLeft=0;r.plea=1;'); await jsClick(x.page, '[data-a=cont]'); await lose(x.page, H); await passStamp(x.page, 5000);
    const a = await dqUntil(x.page, s => s.nx || s.o.length); await sleep(500); await x.page.touchscreen.tap(W / 2, H * .9); const c = await dqUntil(x.page, s => s.o.length), OL = await C(x.page, () => window.DipLabContent.lines.owner.retryPlea);
    await sleep(1500); const c2 = await dq(x.page);
    rec('3a', !a.o.length && a.nx && c.o.length === 2 && !c.nx && c2.tx.includes(OL) && c.o[0].includes(await C(x.page, () => { const U = window.DipLabContent.v15.ui; return U.keep.replace('{t}', U.more); })), { 先點掉: a.tx, 再來: c2.tx, 選項: c.o }); await x.ctx.close();
    x = await open(W, H, { pos: 1, hp: 2 }, 'r.safety=true;'); await jsClick(x.page, '[data-a=cont]'); await lose(x.page, H); await passStamp(x.page, 5000);
    const d = await dqUntil(x.page, s => (s.scr === 'scene' && s.nx) || s.o.length); let back = false, one = []; for (let k = 0; k < 40 && !back; k++) { if (await x.page.$('.lb-dqopt')) { one = (await dq(x.page)).o; await tapReady(x.page, '.lb-dqopt', 2000); } else if (await x.page.$('.lb-dq .nx.on')) await jsClick(x.page, '.lb-dq'); back = await C(x.page, () => window.__lab.screen() === 'duel' && !(window.__lab.rawDuel() || { over: 1 }).over); await sleep(200); }
    rec('3b', !d.o.length && d.nx && one.length === 1 && back, { 老闆: d.tx, 只有一顆: one, 免費重打: back }); await x.ctx.close();
  } catch (e) { rec(3, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 4 舊的一趟
  if (want(4)) try {
    let x = await open(W, H, { pos: 3, hp: 2 }, DEAL + 'delete r.v15;r.safety=false;'); await jsClick(x.page, '[data-a=cont]'); await lose(x.page, H); await passStamp(x.page, 5000);
    const a = await dqUntil(x.page, s => s.nx || s.o.length); await sleep(500); await x.page.touchscreen.tap(W / 2, H * .9); const c = await dqUntil(x.page, s => s.o.length);
    rec('4a', !a.o.length && a.nx && c.o.length === 2 && !/講好/.test(c.o.join()), { 先點掉: a.tx, 選項: c.o }); await x.ctx.close();
    x = await dead(W, H, { pos: 14, far: 11, runs: [11], keepN: 8, old: 1 }); await cards(x.page); await sleep(3500);
    const o = await C(x.page, () => { const e = document.querySelector('.lb-screen.end'); return { cls: e.className, n3: e.querySelectorAll('.rn').length, keep: (e.querySelector('.lb-keep') || {}).innerText || '', text: e.innerText }; }), U = await C(x.page, () => window.DipLabContent.v15.ui);
    await tapReady(x.page, '.lb-endbtns [data-a=again]'); await sleep(700); const ask = await C(x.page, () => [window.__lab.screen(), (window.__lab.run || {}).kept || null]);
    rec('4b', !/e15/.test(o.cls) && /ten/.test(o.cls) && o.n3 >= 3 && !o.text.includes(U.listSub) && !o.text.includes(U.keepSub) && !o.text.includes('今晚聽到') && ask[0] === 'end' && !ask[1], { 樣子: o.cls, 數字: o.n3, 帶走: o.keep.replace(/\s+/g, ' '), 沒挑就按: ask }); await x.ctx.close();
  } catch (e) { rec(4, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 5 再挑戰一趟
  if (want(5)) try {
    const { ctx, page } = await dead(W, H, { pos: 14, far: 40, runs: [11], keepN: 8 }); await sleep(3200); await cards(page); const best = await bestId(page), s0 = await shelf(page), bar = await C(page, () => document.querySelector('.lb-keep').dataset.keep);
    rec('5a', bar === best[0] && !s0.kept && !s0.own.length, { 先挑好: bar, 引擎排的: best.slice(0, 2), 還沒按就收了嗎: s0.own });
    await tapReady(page, '.lb-endbtns [data-a=again]'); await sleep(60); const s1 = await shelf(page); await page.touchscreen.tap(W / 2, H - 40); await sleep(1800); await cards(page); await sleep(1200); const s2 = await shelf(page);
    rec('5b', s1.kept === best[0] && /收進唱片櫃了/.test(s1.bar) && s2.own.length === 1 && s2.own[0] === best[0] && s2.rec === best[0] && s2.scr !== 'end' && !page._errors.length, { 按下去: s1.bar, 收了: s2.own, 紀錄: s2.rec, 到了: s2.scr, 錯誤: page._errors.slice(0, 2) });
    await ctx.close();
  } catch (e) { rec(5, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 6 唱片櫃、出門看看、重新整理
  if (want(6)) for (const first of ['shelf', 'taipei']) try {
    const { ctx, page } = await dead(W, H, { pos: 14, far: 40, runs: [11], keepN: 8 }), best = await bestId(page); await sleep(3200); await cards(page);
    await tapReady(page, `.lb-endbtns [data-a=${first}]`); await sleep(900); const s1 = await shelf(page);
    const back = async w => { if (w === 'shelf') await jsClick(page, '.lb-page [data-a=close]'); else { await jsClick(page, '.lnk[data-a=back]'); await waitScreen(page, 'end'); } await sleep(700); };
    await back(first); const s2 = await shelf(page), p = await page15(page), other = first === 'shelf' ? 'taipei' : 'shelf';
    await tapReady(page, `.lb-endbtns [data-a=${other}]`); await sleep(900); await back(other); const s3 = await shelf(page);
    await openTitle(page, Q('')); await toEndPage(page); await sleep(3000); const s4 = await shelf(page), p4 = await page15(page);
    const only = s => s.own.length === 1 && s.own[0] === best[0] && s.kept === best[0];
    const ok6 = [s1, s2, s3, s4].map(only); rec('6 ' + first, ok6.every(Boolean) && /收進唱片櫃了/.test(s2.bar) && /收進唱片櫃了/.test(s4.bar) && !p.pre && !p4.pre && p.scroll <= 0 && !page._errors.length, { 收了: s4.own, 回來: s2.bar, 重新整理: s4.bar, 四次都對: ok6, 還沒出來: [p.pre, p4.pre], 捲: p.scroll, 錯誤: page._errors.slice(0, 2) });
    await ctx.close();
  } catch (e) { rec('6 ' + first, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 7 換一張
  if (want(7)) try {
    const { ctx, page } = await dead(W, H, { pos: 9, far: 40, runs: [11], keepN: 5 }), best = await bestId(page); await sleep(3200); await cards(page);
    await tapReady(page, '.lb-keep [data-a=keep]'); await sleep(800);
    const a = await C(page, () => { const s = document.querySelector('.lb-sheet.keep'); return { ids: [...s.querySelectorAll('[data-pick]')].map(x => x.dataset.pick), sel: s.querySelectorAll('.lb-ct.sel').length, foot: s.querySelector('.foot').innerText.trim() }; });
    await tapReady(page, '.lb-sheet.keep .foot [data-a=close]'); await sleep(700); const s1 = await shelf(page), p1 = await page15(page);
    rec('7a', J(a.ids) === J(best) && a.sel === 1 && /回去/.test(a.foot) && !s1.kept && p1.scroll <= 0 && /換一張/.test(s1.bar), { 清單: a.ids.length, 框起來: a.sel, 底下那顆: a.foot, 關掉: s1.bar });
    await tapReady(page, '.lb-keep [data-a=keep]'); await sleep(800); await jsClick(page, `.lb-sheet.keep [data-pick="${best[1]}"]`); await sleep(1300); await tapReady(page, '.lb-sheet.keepshow [data-a=ok]'); await sleep(1500);
    const s2 = await shelf(page), p2 = await page15(page); await tapReady(page, '.lb-endbtns [data-a=shelf]'); await sleep(700); const s3 = await shelf(page);
    rec('7b', s2.kept === best[1] && J(s3.own) === J([best[1]]) && /收進唱片櫃了/.test(s2.bar) && p2.scroll <= 0 && p2.blank <= 6 && !page._errors.length, { 挑第二張: best[1], 收了: s3.own, 這一頁: s2.bar, 捲: p2.scroll, 錯誤: page._errors.slice(0, 2) });
    await ctx.close();
  } catch (e) { rec(7, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 8 沒按鈕就離開
  if (want(8)) try {
    const { ctx, page } = await dead(W, H, { pos: 9, far: 40, runs: [11], keepN: 5 }), best = await bestId(page); await sleep(1500);
    await openTitle(page, Q('')); const s1 = await shelf(page); const btn = await C(page, () => { const e = [...document.querySelectorAll('[data-a]')].map(x => x.dataset.a); return e; });
    const go = ['start', 'new', 'again', 'play', 'push'].filter(x => btn.includes(x))[0]; await jsClick(page, `[data-a=${go}]`); await sleep(2000); const s2 = await C(page, () => { const s = window.__lab.save; return { own: Object.keys(s.shelf).filter(id => s.shelf[id].own && s.shelf[id].src === 'run'), over: !!(s.run && s.run.over), rec: (s.runs.filter(x => x.kept)[0] || {}).kept }; });
    rec('8', !s1.own.length && s2.own.length === 1 && s2.own[0] === best[0] && !s2.over && s2.rec === best[0] && !page._errors.length, { 標題的鈕: btn, 按: go, 收了: s2.own, 紀錄: s2.rec, 錯誤: page._errors.slice(0, 2) });
    await ctx.close();
  } catch (e) { rec(8, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 9 手感
  if (want(9)) try {
    let x = await open(W, H, { pos: 3 }, DEAD({ pos: 14, far: 40, runs: [11], keepN: 8, xp: 60 })); await x.page.waitForSelector('[data-a=end]'); await jsClick(x.page, '[data-a=end]'); await waitScreen(x.page, 'end');
    const at = await C(x.page, () => { const r = document.querySelector('.lb-endbtns [data-a=again]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await x.page.touchscreen.tap(at[0], at[1]); await sleep(120); await x.page.touchscreen.tap(at[0], at[1]); await sleep(300); const s = await shelf(x.page);
    rec('9a', s.scr === 'end' && !s.kept, { 剛跳出來連點兩下: s.scr, 收了嗎: s.kept });
    await x.page.reload(); await toEndPage(x.page); await sleep(250); const p0 = (await page15(x.page)).pre; await x.page.touchscreen.tap(W / 2, 80); await sleep(120); const p1 = (await page15(x.page)).pre; await sleep(500);
    rec('9b', p1 === 0, { 點之前還沒出來: p0, 點之後: p1 }); await x.ctx.close();
    x = await open(W, H, { pos: 3, reduce: true }, DEAD({ pos: 14, far: 40, runs: [11], keepN: 8 })); await toEndPage(x.page); await sleep(150); const p2 = await page15(x.page);
    rec('9c', p2.pre === 0 && p2.e15 && !x.page._errors.length, { 減少動態還沒出來: p2.pre }); await x.ctx.close();
  } catch (e) { rec(9, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 10 升級卡（點第一下才出來）、加速提示
  const st10 = page => C(page, () => ({ card: !!document.querySelector('.cxcard'), info: !!document.querySelector('.lb-modal, .ci, [class*=cardinfo]'), scr: window.__lab.screen(), kept: window.__lab.run && window.__lab.run.over ? window.__lab.run.kept || null : null, page: !!document.querySelector('.lb-page'), q: ((window.__lab.run || {}).cxq || []).length, tip: !!window.__lab.save.seen.fastTip }));
  const L10 = { pos: 12, far: 5, runs: [], keepN: 6, xp: 0, cps: [10] };
  if (want(10)) try {
    let x = await dead(W, H, Object.assign({}, L10, { fastTip: 1 })); await still15(x.page); await sleep(2500); const a = await st10(x.page), p = await page15(x.page);   // 放著不點：這一頁好好的，什麼都沒蓋上來
    await tapAt(x.page, '.lb-screen.end .e-set li .lb-cv'); await sleep(700); const a1 = await st10(x.page);                                                             // 點封面：先叫出面板，不是唱片資訊
    await cards(x.page); let tip = ''; for (let k = 0; k < 30 && !tip; k++) { tip = await C(x.page, () => { const e = document.querySelector('.lb-toast'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }); await sleep(100); }
    const FT = await C(x.page, () => window.DipLabContent.flow.ui.fastTip), a2 = await st10(x.page);
    rec('10a', !a.card && a.q > 0 && !a.tip && p.pre === 0 && a1.card && !a1.info && a1.scr === 'end' && !a1.kept && !a1.tip && !a2.card && !a2.q && a2.tip && (!tip || tip.includes(FT.slice(0, 6))) && !x.page._errors.length, { 放著不點: a, 點封面: a1, 收掉: a2, 加速提示: tip || '（已經收掉）', 錯誤: x.page._errors.slice(0, 2) }); await x.ctx.close();
    x = await dead(W, H, Object.assign({}, L10, { runs: [3] })); const best = await bestId(x.page); await still15(x.page); await tapReady(x.page, '.lb-endbtns [data-a=again]'); await sleep(900); const s0 = await st10(x.page);
    let tal = false; for (let k = 0; k < 16 && !tal; k++) { tal = await jsClick(x.page, '.cxcard [data-a=talent]'); if (!tal) await jsClick(x.page, '.cxcard .lb-btn[data-a=next]'); await sleep(450); }
    await sleep(700); const pg = await C(x.page, () => !!document.querySelector('.lb-page')); await jsClick(x.page, '.lb-page [data-a=close]'); await sleep(700); const s1 = await shelf(x.page); await tapReady(x.page, '.lb-endbtns [data-a=again]'); await sleep(1600); const s2 = await shelf(x.page);
    rec('10b', s0.card && s0.scr === 'end' && !s0.kept && tal && pg && s1.scr === 'end' && !s1.own.length && s2.scr !== 'end' && J(s2.own) === J([best[0]]) && !x.page._errors.length, { 第一下按再挑戰: s0, 去點天賦: [tal, pg], 回來: s1.bar, 再按: s2.scr, 收了: s2.own, 錯誤: x.page._errors.slice(0, 2) }); await x.ctx.close();
    // 還沒看過就重新整理：回到這一頁一樣等第一下；唱片櫃、出門看看、店裡都一樣只叫出面板；看完就不再出
    x = await dead(W, H, Object.assign({}, L10, { runs: [3] })); await still15(x.page); await openTitle(x.page, Q('')); await toEndPage(x.page); await still15(x.page); const r0 = await st10(x.page); await tapReady(x.page, '.lb-endbtns [data-a=shelf]'); await sleep(900); const r1 = await st10(x.page);
    await cards(x.page); await openTitle(x.page, Q('')); await toEndPage(x.page); await still15(x.page); await tapReady(x.page, '.lb-endbtns [data-a=shelf]'); await sleep(900); const r2 = await st10(x.page);
    rec('10c', !r0.card && r0.q > 0 && r1.card && !r1.page && !r1.kept && !r2.card && r2.page && !!r2.kept && !x.page._errors.length, { 重新整理回來: r0, 按唱片櫃: r1, 看完再重新整理再按: r2, 錯誤: x.page._errors.slice(0, 2) }); await x.ctx.close();
    // 還在演的時候：點空白＝先到底、還不蓋上來；再點（店裡）才出。?fast=1 一樣等點、不會卡住
    x = await dead(W, H, Object.assign({}, L10, { runs: [3] })); await sleep(300); await tapAt(x.page, '.lb-screen.end .e-at'); await sleep(700); const m0 = await st10(x.page), pre = (await page15(x.page)).pre; await x.page.touchscreen.tap(W / 2, 80); await sleep(800); const m1 = await st10(x.page);
    await C(x.page, () => { const s = window.__lab.save; s.run.kept = undefined; delete s.run.kept; localStorage.dipGameLab_v1 = JSON.stringify(s); }); await openTitle(x.page, Q()); await toEndPage(x.page); await sleep(1500); const f0 = await st10(x.page); await jsClick(x.page, '.lb-endbtns [data-a=taipei]'); await sleep(500); const f1 = await st10(x.page); for (let k = 0; k < 8 && await jsClick(x.page, '.cxcard .lb-btn[data-a=next]'); k++) await sleep(300); await jsClick(x.page, '.lb-endbtns [data-a=taipei]'); await sleep(900); const f2 = await st10(x.page);
    rec('10d', !m0.card && !pre && m1.card && !f0.card && f0.q > 0 && f1.card && f1.scr === 'end' && f2.scr === 'taipei' && !x.page._errors.length, { 演到一半點: m0.card, 還沒出來: pre, 再點店裡: m1.card, 加速模式: [f0.card, f1.card, f1.scr, f2.scr], 錯誤: x.page._errors.slice(0, 2) }); await x.ctx.close();
  } catch (e) { rec(10, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 11 帶一張回去：背包裡有的先
  if (want(11)) try {
    const { ctx, page } = await dead(W, H, { pos: 9, far: 40, runs: [11], keepN: 5, drop: 1 }), best = await bestId(page); await sleep(3200); await cards(page);
    const bar = await C(page, () => document.querySelector('.lb-keep').dataset.keep), k = await C(page, ([a]) => { const E = window.DipLabEngine, K = window.DipLabContent.cards, r = window.__lab.run; return { bag: r.bag.includes(a), up: r.drops.some(d => E.peak(K[d]) > E.peak(K[a]) || (E.peak(K[d]) === E.peak(K[a]) && E.power(K[d]) > E.power(K[a]))) }; }, [bar]);
    await tapReady(page, '.lb-keep [data-a=keep]'); await sleep(800); const a = await C(page, () => { const L = [...document.querySelectorAll('.lb-sheet.keep [data-pick]')], s = document.querySelector('.lb-sheet.keep .lb-ct.sel'), q = s && (s.matches('[data-pick]') ? s : s.querySelector('[data-pick]') || s.closest('[data-pick]')), h = s && s.getBoundingClientRect(); return { first: L[0].dataset.pick, sel: q ? q.dataset.pick : null, see: !!h && h.top >= 0 && h.top < innerHeight - 60, n: L.length }; });
    rec('11', bar === best[0] && k.bag && k.up && a.first === bar && a.sel === bar && a.see && a.n === best.length && !page._errors.length, { 先挑好: bar, 在背包裡: k.bag, 他掉的有更強的: k.up, 換一張: a, 錯誤: page._errors.slice(0, 2) }); await ctx.close();
  } catch (e) { rec(11, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 12 試玩面板三顆
  if (want(12)) try {
    const { ctx, page } = await open(W, H, { pos: 7, money: 4000 }), T = Q('&try=1'); await openTitle(page, T); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night'); await sleep(900);
    const me = () => C(page, () => { const r = window.__lab.run; return JSON.stringify([r.pos, r.bag, r.money, r.seedKey, !!r.tryc]); }), book = () => C(page, () => { const s = window.__lab.save; return JSON.stringify([Object.keys(s.shelf).sort(), s.career.xp, s.best, s.runs.length]); });
    const m0 = await me(), b0 = await book(), out = [], U = await C(page, () => window.DipLabContent.v15.ui.try);
    for (const [k, sel] of [['tally', '.lb-sheet.tally'], ['boss', '.lb-sheet.tally'], ['end', '.lb-screen.end.e15']]) {
      await tapAt(page, '.lb-try-chip'); await sleep(400); const top = await C(page, k => { const e = document.querySelector(`.lb-try [data-t="s15:${k}"]`); let h = e; while (h && !(h.matches && h.matches('.sec'))) h = h.previousElementSibling || h.parentElement; if (e) e.scrollIntoView({ block: 'center' }); return [h ? h.textContent : '', [...document.querySelectorAll('.lb-try [data-t]')].map(x => x.dataset.t).filter(x => /^s15:(tally|boss|end)$/.test(x)).join(), document.querySelectorAll('.lb-try [data-t="cond:mine"]').length]; }, k); await sleep(200);   // 最上面那一段換成名盤了（先看新的）：結算那三顆要先捲過去
      await tapAt(page, `.lb-try [data-t="s15:${k}"]`); const see = await page.waitForSelector(sel, { timeout: 15000 }).then(() => true, () => false); await sleep(1500);
      const z = await C(page, () => { const r = window.__lab.run, t = r.tally || {}; return { pos: r.pos, n: (r.set || []).length, wash: window.DipLabEngine.condWashList(r, window.DipLabContent).filter(x => !x.spent).length, row: !!document.querySelector('.tl-w'), boss: !!t.boss, over: r.over || null, q: (r.cxq || []).length }; });
      out.push(Object.assign({ k, 看得到: see, 面板: top, 帳沒動: await book() === b0 }, z)); await page.waitForTimeout(300);
    }
    const [t, bs, e] = out;
    await tapAt(page, '.lb-try-chip'); await sleep(400); await C(page, () => document.querySelector('.lb-try [data-t="cond:mine"]').scrollIntoView({ block: 'center' })); await sleep(200); await tapAt(page, '.lb-try [data-t="cond:mine"]'); await sleep(2500); await waitScreen(page, 'night', 15000).catch(() => {}); const m1 = await me();
    rec('12', out.every(o => o.看得到 && o.帳沒動 && o.面板[0] === U.sec && o.面板[1] === 's15:tally,s15:boss,s15:end') && !t.面板[2] && bs.面板[2] === 1 && t.wash === 3 && t.row && t.n === 3 && bs.boss && bs.n === 5 && e.over === 'dead' && e.n >= 8 && e.q > 0 && m1 === m0 && !page._errors.length, { 三顆: out, 回得去: m1 === m0, 錯誤: page._errors.slice(0, 3) }); await ctx.close();
  } catch (e) { rec(12, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 13 片名太長
  if (want(13)) try {
    const { ctx, page } = await dead(W, H, { pos: 9, far: 40, runs: [11], keepN: 5 }); await sleep(3200);
    const gap = () => C(page, () => { const n = document.querySelector('.lb-keep.k15 .nm'), a = n.querySelector('.al'), k = n.lastElementChild, r = document.createRange(); r.selectNodeContents(a); const q = document.querySelector('.lb-keep.k15 [data-a=keep]').getBoundingClientRect(); return { t: a.textContent, gap: k.getBoundingClientRect().left - r.getBoundingClientRect().right, in: k.getBoundingClientRect().right <= q.left && n.scrollWidth <= n.clientWidth }; });
    const out = [];
    for (const nm of ['Soundtrack From Twin Peaks and Other Long Stories', '終わりなき日本のロックとその周辺の長い長い物語']) {
      await C(page, nm => { const id = document.querySelector('.lb-keep').dataset.keep; window.DipLabContent.cards[id].album = nm; const o = document.querySelector('.lb-keep.k15 .al'); o.textContent = nm; o.removeAttribute('data-al'); }, nm);
      await page.setViewportSize({ width: W === 430 ? 393 : 430, height: H }); await sleep(700); const x = await gap(); await page.setViewportSize({ width: W, height: H }); await sleep(700); const y = await gap(); out.push(x, y);
    }
    rec('13', out.every(o => /…$/.test(o.t) && Math.abs(o.gap) < 1 && o.in) && out[0].t !== out[1].t && !page._errors.length, { out, 錯誤: page._errors.slice(0, 2) }); await ctx.close();
  } catch (e) { rec(13, false, 'threw ' + (e.stack || e)); }

  // ---------------------------------------------------------------- 14 升級面板的「繼續」連點：第二下不會直接開新的一趟（面板底下正好是「再挑戰一趟」）；停一下再點照常
  if (want(14)) for (const g of [250, 500, 850]) try {
    const { ctx, page } = await dead(W, H, Object.assign({}, L10, { fastTip: 1 })); await still15(page); await sleep(2500); await tapAt(page, '.lb-screen.end .e-set li .lb-cv'); await page.waitForSelector('.cxcard'); await sleep(1300);
    const A = await C(page, () => { const r = document.querySelector('.lb-endbtns [data-a=again]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); let at = null;
    for (let k = 0; k < 16; k++) { const q = await C(page, () => { const e = document.querySelector('.cxcard .lb-btn[data-a=next]'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }); if (!q) break; at = [Math.max(q[0] + 6, Math.min(q[2] - 6, A[0])), Math.max(q[1] + 4, Math.min(q[3] - 4, A[1]))]; await page.touchscreen.tap(...at); const gone = await page.waitForFunction(() => !document.querySelector('.cxcard'), null, { timeout: Math.min(g, 400) }).then(() => true, () => false); if (gone) break; await sleep(1100); }
    const over = Math.abs(at[1] - A[1]) < 26; await sleep(g); await page.touchscreen.tap(...at); await sleep(700); const s1 = await C(page, () => [window.__lab.screen(), !!(window.__lab.run || {}).over, !!(window.__lab.run || {}).kept]);
    await sleep(2700); await tapReady(page, '.lb-endbtns [data-a=again]'); await sleep(2200); const s2 = await C(page, () => window.__lab.screen());
    rec('14', s1[0] === 'end' && s1[1] && !s1[2] && s2 !== 'end' && !page._errors.length, { 隔: g, 疊到: over, 連點之後: s1, 停一下再點: s2, 錯誤: page._errors.slice(0, 2) }); await ctx.close();
  } catch (e) { rec(14, false, 'threw ' + (e.stack || e)); }
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`e2e-end15：${results.length - bad.length}/${results.length} 過`); if (bad.length) { console.log('沒過：' + bad.map(r => `${r.n}@${r.size}`).join('、')); process.exitCode = 1; }
