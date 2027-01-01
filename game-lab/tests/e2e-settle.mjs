// tests/e2e-settle.mjs — v15「打完一位的小結算、打贏傳說藏家的結算」驗收（店主 2026-12-24；規格 dev/v15/SPEC.md §3、§4；畫面 settle.js）
// 跑法：LAB_BASE=http://127.0.0.1:8765 node tests/e2e-settle.mjs（預設五種手機；LAB_SIZES 換尺寸、ST_ONLY=1,2 挑項目）。一次一頁，單支一個尺寸約 3 分鐘。
//   1  真的打贏一位：不蓋大章、不等點 → 小結算自己開（最後一手點掉之後 2.5 秒內）；字＝名字、連贏、最漂亮的一手、錢、經驗、聲望；他那句泡泡掛著；不捲、店景夠高
//   2  翻開他留下的三張：按一下 → 三張自己翻開 → 收一張 → 來客畫面；從最後一手點掉算起到下一場開打＝3 下
//   3  傳說藏家：章、「第 n 輪，五位都打贏了」、五格（頭像、封面、小詞、最漂亮、金框）；按「收下他的名盤」＝他送你一張名盤那一頁（「這張，送你」在那一頁才說），選完木箱自己掀，不用再點木箱
//   4  連點：從揭曉那一下起每 150 毫秒點同一個位置（五個位置），小結算不會被點穿、不會誤洗；停一下再點就算
//   5  重新整理：小結算開著、按過黑鈕翻到一半、傳說結算開著、木箱開著，回來都對；數字不重算、不重複入帳
//   6  洗片：一次一張，扣 $300、寫「洗好了」「剛洗好」、星數＝引擎，一秒後換下一張；重新整理還在；連點只洗一次；錢不夠＝灰的、寫差多少
//   7  沒有唱片可收：「回店裡」→ 來客畫面；重新整理也對
//   8  播壞一張寫在同一列（後面不再出小卡、重新整理不重演）；兩張以上也寫在同一列（店主 2026-12-25「每次出牌都會降」：壞掉那一手已經講過，不再跳小卡）
//   9  險勝、破紀錄、升級、升兩級、滿聲望、王牌收尾、比星贏、打第二次才贏：字都對；接下來的升級面板照舊
//   10 講好的：有拿到（✓、$500 一起跑）、差一點、三張都新的（鈕）、都還乾淨先記著；沒有講好＝沒有那行
//   11 沒有 run.v15 的一趟（舊存檔、?v9=0）：大章照舊停住等點、沒有這一頁、不寫 run.tally／run.set
//   12 減少動態、快轉、看過三次以後：0.4 秒內全部到齊；點空白＝馬上到齊
//   13 不滿五位的那一輪（中繼點開局、教學後接著的那趟）：只列打過的、寫「第 n 輪，打贏了傳說藏家」；打過很多輪也不會多列
//   14 下一場開打就收掉這一場的 run.tally；run.set 一場一筆、最多 60 筆；這一頁沒按過重新整理幾次都只記一筆
//   16 真的引擎：八樣講好的各打贏一次；配件也給你＝唱片拿完再挑配件，重新整理也在
//   17 升兩級接兩個面板、傳說那一頁連點、紅包與踢館帖重新整理過照演、?v15=0 開的一趟是舊流程
//   24 封面資料（cards-media.json）晚到：重新整理回到這一頁，先是專輯名字、資料一到原地補上圖（不重畫）；試玩那三顆等資料到了才開
//   15 紅包、踢館帖撐完、王牌升級、唱片架：該出的都出、同一件事不講兩次
//   25 第一次打贏他（多一列「拿到他的…」＋穿上）又有唱片要洗、播壞、傳說：都放得下，章不出邊；6、18、22 在最矮的手機＝先當作他的東西早就拿過（那一列讓小字先收）
import * as L from './e2e-lib.mjs';
const { SIZES, Q, sleep, launch, openTitle, seedRun, jsClick, waitScreen, tapReady, duelReady, passTally, passLoot, clearStall, record, results, hitPoint } = L;
if (!process.env.LAB_SIZES) SIZES.splice(0, SIZES.length, [390, 664], [375, 548], [430, 932], [360, 640], [393, 671]);
const ONLY = (process.env.ST_ONLY || '').split(',').filter(Boolean).map(Number), on = n => !ONLY.length || ONLY.includes(n);
const SEEN = { lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true, v7backs: true, hpLow: true, v8blind: true, v8ask: true, lotTold: true, bossSay: true, plantFirst: true, swapHint: true, profSay: true, tierNew: false, bossGift: 0 };
const B = await launch();
// 傳說那一頁要這一輪前面四位的歌單
const SET4 = "r.set=[]; var ws=['up','read','chain','clean'], es=Object.keys(C.enemies).filter(function(e){return C.enemies[e].cls!=='boss'&&e!=='man';}); for(var q=0;q<4;q++) r.set.push({p:q+1,r:1,e:es[q],c:r.bag[q],w:ws[q],n:6+q,v:q===2?14:7});";
// 沒有唱片可收：引擎給了就當場不收（錢不算），畫面拿到的是 out.offer=null、已經走到下一位
const noLoot = page => page.evaluate(() => { const E = window.DipLabEngine, o = E.finishFight; E.finishFight = function (...a) { const x = o.apply(E, a), r = a[0]; E.finishFight = o; if (r.pending && r.pending.type === 'reward') { const m = r.money; E.choose(r, window.DipLabContent, { type: 'skip' }); r.money = m; x.offer = null; } return x; }; });

// 種一趟：打到第 pos 位（v9 開著＝有片況、有 v15）。patch＝字串程式（s 存檔、r run、E、C）
async function open(w, h, o = {}, extra = '') {
  const ctx = await B.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'zh-TW', reducedMotion: o.reduce ? 'reduce' : 'no-preference' }); await L.labSwitches(ctx, o); const page = await ctx.newPage();
  page.setDefaultTimeout(20000); page._errors = []; page._clicks = 0;
  page.on('pageerror', e => page._errors.push('pageerror ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/CORS|ERR_|Failed to load/.test(m.text())) page._errors.push(m.text()); });
  const q = Q(extra);
  await openTitle(page, q);
  if (o.all30) o.ownIds = await page.evaluate(() => Object.values(window.DipLabContent.v9.ace.list).flat());   // 三十張名盤都有：他沒得送
  await seedRun(page, Object.assign({ v7: '1', v9: '1', ace: 'hall', runNo: 2, autoNext: false, pos: 3, hp: 12, maxHp: 24, level: 2, money: 600 }, o, { seen: Object.assign({}, SEEN, o.seen || {}) }));
  await page.evaluate(src => {
    const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run;
    const bs = r.pos % 5 === 0; r.want15 = { pos: r.pos, l: bs ? null : { k: 'more' }, r: bs ? null : { k: 'crate' }, pick: bs ? null : 1, u: [], q: [null, null] }; r.streak = 2;   // 講好的預設是「木箱多一張」（這一場的三張、錢都照舊）；要別樣的那幾項自己種
    (new Function('s', 'r', 'E', 'C', src))(s, r, window.DipLabEngine, window.DipLabContent);
    localStorage.dipGameLab_v1 = JSON.stringify(s);
  }, (GOT ? 'var K=window.DipLabChars.LOCKS; s.closet={got:{},arts:[]}; Object.keys(K).forEach(function(k){ s.closet.got[k]=1; }); ' : '') + (o.old ? 'delete r.v15; ' : '') + (o.patch || ''));
  await openTitle(page, q); await jsClick(page, '[data-a=cont]');
  return { page, ctx, q };
}
async function toDuel(page) {
  await waitScreen(page, 'night'); await sleep(400);
  // 來客畫面兩顆鈕（want.js）：點哪一顆就是講好哪一樣 → 照種的 want15.pick 那一顆點（[data-a=go] 永遠是左邊那顆）
  await tapReady(page, await page.evaluate(() => { const w = (window.__lab.run || {}).want15; return w && w.pick === 1 && document.querySelector('.wt-b[data-want="1"]') ? '.wt-b[data-want="1"]' : '[data-a=go]'; }), 8000);
  for (let k = 0; k < 200; k++) {
    const s = await page.evaluate(() => [window.__lab.screen(), !!document.querySelector('.lb-dqopt'), !!document.querySelector('.lb-dq .nx.on')]);
    if (s[0] === 'duel') break;
    if (s[0] === 'night' && k && k % 25 === 0) { console.log('（開打鈕再點一次）'); await tapReady(page, '[data-a=go]', 2000); }   // 高螢幕的舊面板還在滑就按下去＝點到上面那排頭像，再點一次
    if (s[1]) await tapReady(page, '.lb-dqopt', 3000); else if (s[2]) await jsClick(page, '.lb-dq');
    await sleep(150);
  }
  return duelReady(page, 30000);
}
// 直接打贏：把這一場的紀錄種成 rows（預設一手看穿他扣 7），再 forceWin。plays＝哪幾張出過（片況算耗）
async function win(page, o = {}) {
  await page.evaluate(o => {
    const r = window.__lab.run, d = window.__lab.rawDuel();
    const mk = (n, x) => Object.assign({ n, pId: r.bag[0], eId: d.e.hand[0].id, pAttr: 'c', eAttr: 'h', kind: 'counter', toE: 7, toP: 0, bluff: 1, pStar: 5, eStar: 4, pHp: d.p.hp, eHp: 0 }, x);
    (o.rows || [{}]).forEach((x, i) => d.log.push(mk(i + 1, x)));
    if (o.plays) { d.p.plays = {}; o.plays.forEach(i => { d.p.plays[r.bag[i]] = 1; }); }
    if (o.hp) d.p.hp = o.hp;
    if (o.run) (new Function('r', 'd', 'E', 'C', o.run))(r, d, window.DipLabEngine, window.DipLabContent);
    window.__lab.forceWin();
  }, o);
}
const sheet = page => page.evaluate(() => {
  const s = document.querySelector('#panel .lb-sheet.tally'), T = x => { const e = s && s.querySelector(x); return e && e.offsetParent !== null ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
  if (!s) return null;
  const p = document.querySelector('#panel').getBoundingClientRect(), g = s.querySelector('[data-a=next]').getBoundingClientRect(), app = document.querySelector('#app').getBoundingClientRect(), cut = [];
  // 沒有東西被黑鈕那條蓋住、沒有超出左右
  const ft = s.querySelector('.foot').getBoundingClientRect().top;
  s.querySelectorAll('.tl-top,.tl-xp,.tl-deal,.tl-note,.tl-w,.tl-bt,.tl-b5,.tl-row').forEach(e => { if (!e.offsetHeight) return; const b = e.getBoundingClientRect(); if (b.bottom > ft + 1.5) cut.push(e.className + ' 被黑鈕蓋 ' + Math.round(b.bottom - ft)); if (b.left < app.left - 1 || b.right > app.right + 1) cut.push(e.className + ' 出邊'); });
  const small = [...s.querySelectorAll('*')].filter(e => !e.closest('.lb-cv') && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.className || e.tagName);
  return { boss: s.classList.contains('boss'), st: T('.tl-st'), h: T('.tl-h') || T('.tl-bt h3'), b0: T('.tl-b0'), big: T('.tl-big'), al: T('.tl-al'), cash: [...s.querySelectorAll('.tl-cash')].filter(e => e.offsetParent !== null).map(e => e.textContent)[0] || null, xp: T('.tl-xp'), lv: s.querySelector('.tl-xp.up .lv') ? T('.tl-xp .lv') : null, hp: T('.tl-hp em'),
    deal: T('.tl-deal'), notes: [...s.querySelectorAll('.tl-note')].map(e => e.textContent), row: T('.tl-w'), rowCls: s.querySelector('.tl-w') ? s.querySelector('.tl-w').className : '', go: T('[data-a=next]'), rec: T('.tl-rec'),
    cells: [...s.querySelectorAll('.tl-b5 .c')].map(c => ({ w: (c.querySelector('small') || {}).textContent, top: c.classList.contains('top'), gold: c.classList.contains('gold'), cv: !!c.querySelector('.lb-cv:not(.empty)'), hd: !!c.querySelector('.hd svg,.hd canvas,.hd img') })),
    tot: T('.tl-row .tl-tot') || T('.tl-cl .tl-tot'), btn: s.querySelector('.tl-wb') ? s.querySelector('.tl-wb').innerText.replace(/\s+/g, ' ').trim() : null, w1: T('.tl-w .w1'), w2: T('.tl-w .w2'), sl: s.querySelectorAll('.tl-w .sl').length, fr: s.querySelectorAll('.tl-w .cnd.fr').length, money: window.__lab.run.money,
    gap: (() => { const f = s.querySelector('.foot'), a = [...s.children].filter(e => e !== f && !e.classList.contains('tl-sp') && e.offsetHeight > 0).pop(); return a ? Math.round((f.getBoundingClientRect().top - a.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(a).borderTopWidth) && a.classList.contains('tl-pk') ? 99 : 0)) * 10) / 10 : null; })(), last: (e => e && e.className)([...s.children].filter(e => !e.matches('.foot,.tl-sp') && e.offsetHeight > 0).pop()),
    say: [...document.querySelectorAll('.ds-say')].map(e => e.textContent).join('/'), cut, small, shop: Math.round(p.top - 32), sc: s.scrollHeight - s.clientHeight, doc: Math.max(document.documentElement.scrollHeight - innerHeight, 0), pre: s.querySelectorAll('.pre').length, goIn: g.bottom <= innerHeight + 1, pk: s.querySelector('.tl-pk') && !s.querySelector('.tl-pk').classList.contains('no') ? s.querySelector('.tl-pk').offsetHeight : 0,
    // 店主 12-26「下面三張被遮住」：蓋著的那一排要嘛整張看得到、離黑鈕那條線至少 8 px，要嘛整排不出現
    half: (() => { const r = s.querySelector('.tl-pk'), q = r && r.querySelector('.pk'); const g = s.querySelector('.foot .tl-go') || s.querySelector('.foot button'), un = g && innerHeight - g.getBoundingClientRect().bottom; if (r && un > 20) return '黑鈕下面空 ' + Math.round(un); if (!r || !q.offsetHeight) return ''; const b = q.getBoundingClientRect(), c = r.getBoundingClientRect(), t = s.querySelector('.foot').getBoundingClientRect().top; return c.bottom < b.bottom - 1 || t - b.bottom < 8 || b.height < 40 ? [b.top, b.bottom, c.bottom, t].map(Math.round).join() : ''; })(),
    foe: window.DipLabContent.enemies[window.__lab.run.tally.eid].name, tally: JSON.parse(JSON.stringify(window.__lab.run.tally)) };
});
const ready = (page, ms = 6000) => page.waitForFunction(() => { const s = document.querySelector('#panel .lb-sheet.tally'), S = window.DipLabSettle.state(); return !!s && !s.classList.contains('arming') && S && S.left === 0; }, null, { timeout: ms }).then(() => sleep(450)).then(() => true, () => false);
const run = (page, f, a) => page.evaluate(f, a);
const next = page => tapReady(page, '.lb-sheet.tally:not(.gone) [data-a=next]', 4000);
// 傳說藏家送名盤那一頁（2026-12-30）：等它出來、量一下放不放得下，再按 act（keep＝先帶原本的／swap＝換這張）
const gift = async (page, act = 'keep') => {
  const up = await page.waitForSelector('.lb-sheet.gv [data-a=keep]', { timeout: 6000 }).then(() => true, () => false); if (!up) return null; await sleep(1700);
  const g = await run(page, () => { const s = document.querySelector('.lb-sheet.gv'), f = s.querySelector('.foot').getBoundingClientRect(); return { t: s.querySelector('h3').textContent, al: (s.querySelector('.gv-new') || s).textContent.replace(/\s+/g, ' ').slice(0, 60), say: [...document.querySelectorAll('.ds-say')].map(e => e.textContent).join('/'), over: s.scrollHeight - s.clientHeight, in: f.bottom <= innerHeight + 1, small: [...s.querySelectorAll('*')].filter(e => !e.children.length && e.textContent.trim() && !e.closest('.lb-cv') && e.offsetWidth && parseFloat(getComputedStyle(e).fontSize) < 12).length }; });
  await tapReady(page, `.lb-sheet.gv [data-a=${act}]`, 5000); return g;
};
const okGift = g => !!g && g.t === '他送你一張名盤' && g.say.includes('這張，送你') && g.over <= 0 && g.in && !g.small;
const info = page => page.waitForFunction(() => { const I = window.DipLabCardInfo, c = I.isOpen() && I.current && I.current(); return c ? c.id : null; }, null, { timeout: 2500 }).then(h => h.jsonValue(), () => null);   // 唱片資訊開著的是哪一張
const okBox = s => !!s && !s.cut.length && !s.half && !s.small.length && s.sc <= 1 && s.doc <= 1 && s.goIn && s.shop >= 194;
const box = s => (s ? [s.cut.join("、"), s.half ? "那排唱片被遮住 " + s.half : "", s.small.length ? '字太小 ' + s.small.join(',') : '', 'shop ' + s.shop, 'sc ' + s.sc].filter(Boolean).join(' ') : '沒開');
let GOT = false;
async function T(n, w, h, fn) {
  if (!on(n)) return;
  GOT = h < 560 && [6, 18, 22].includes(n);
  const L0 = []; let e = null; const keep = [];
  try { await fn(async (o, x) => { const r = await open(w, h, o, x); keep.push(r); return r; }, (ok, d) => L0.push([!!ok, d])); } catch (x) { e = x; }
  const errs = keep.flatMap(r => r.page._errors);
  for (const r of keep) await r.ctx.close().catch(() => {});
  if (e) L0.push([false, '中斷 ' + String(e.message || e).slice(0, 200)]);
  if (errs.length) L0.push([false, '主控台 ' + errs.slice(0, 2).join(' | ').slice(0, 200)]);
  const bad = L0.filter(x => !x[0]);
  record(n, `${w}x${h}`, !bad.length, bad.length ? bad.map(x => x[1]).join('；') : L0.map(x => x[1]).filter(Boolean).join('；'));
}
// 真的打：最後一手停在揭曉
async function lastHand(page) {
  await page.waitForFunction(() => { const A = window.DipLabDuel.api(); return A && !A.busy() && !A.waiting(); }, null, { timeout: 15000 });
  await run(page, () => { const d = window.__lab.rawDuel(); d.e.hp = 5; window.__lab.force({ kind: 'counter', toE: 7, toP: 0 }); const A = window.DipLabDuel.api(), E = window.DipLabEngine; for (let i = 0; i < 6; i++) for (const a of ['c', 'o', 'h']) if (E.isLegal(d, { i, attr: a })) { A.play({ i, attr: a }); return; } });
  await page.waitForFunction(() => { const A = window.DipLabDuel.api(); return A && A.waiting(); }, null, { timeout: 15000 });
  await sleep(700);
}
// 連點：同一處一直點 ms 毫秒，回傳兩下之間最久隔多少（跟上一下隔 350 毫秒以內才算同一串連點，再慢的最多擋三下就放行；機器忙到點不快就重來）
const mash = async (page, x, y, ms = 4200) => { await run(page, () => { window.__pd = []; if (!window.__pdOn) { window.__pdOn = 1; document.addEventListener('pointerdown', () => window.__pd.push(Date.now()), true); } }); const t0 = Date.now(); while (Date.now() - t0 < ms) { await page.touchscreen.tap(x, y); await sleep(130); } return run(page, () => Math.max(0, ...window.__pd.slice(1).map((t, i) => t - window.__pd[i]))); };
const pt = async (page, sel) => { const p = await hitPoint(page, sel); if (!p) throw new Error('沒有 ' + sel); return p; };

for (const [w, h] of SIZES) {
  await T(1, w, h, async (go, ok) => {
    const { page } = await go({}); await toDuel(page); await lastHand(page);
    const p = await pt(page, '.dl .callout'), t0 = Date.now(); await page.touchscreen.tap(p.x, p.y);
    let stamp = false; const up = await page.waitForFunction(() => { if (document.querySelector('.dl .kost.on')) window.__kost = 1; return !!document.querySelector('.lb-sheet.tally'); }, null, { timeout: 6000, polling: 50 }).then(() => Date.now() - t0, () => -1);
    stamp = await run(page, () => !!window.__kost); await ready(page); const s = await sheet(page);
    ok(up > 0 && up < 2500 && !stamp, `點掉之後 ${up} 毫秒開小結算${stamp ? '、出了大章' : ''}`);
    ok(s && s.st === '品味勝出' && s.h.includes('打贏' + s.foe) && s.h.includes('連贏 3 位') && /扣 7$/.test(s.big) && s.cash === '+$1,500' && s.xp.includes('經驗') && s.hp === '+1', s ? `${s.st}｜${s.h}｜${s.b0} ${s.big} ${s.al || ''}｜${s.cash}｜${s.xp}` : '沒開');
    ok(s && s.say.length > 1 && s.say === s.tally.say, '泡泡「' + (s && s.say) + '」'); ok(okBox(s), box(s));
    await sleep(3000); const s2 = await sheet(page); ok(s2 && s2.say === s.say, '三秒後泡泡還在、頁面不自己走');
  });
  await T(2, w, h, async (go, ok) => {
    const { page } = await go({}); await toDuel(page); await lastHand(page);
    const p = await pt(page, '.dl .callout'); await page.touchscreen.tap(p.x, p.y); await ready(page);
    const s = await sheet(page); ok(s && /^翻開他掉的三張/.test(s.go), '鈕「' + (s && s.go) + '」');
    const c0 = page._clicks; await next(page);
    const t0 = Date.now(), open3 = await page.waitForFunction(() => { const L = window.DipLabLoot.state(); return L && L.flipped.length === 3 && L.flipped.every(Boolean); }, null, { timeout: 6000 }).then(() => Date.now() - t0, () => -1);
    ok(open3 > 0 && open3 < 3500, `三張 ${open3} 毫秒自己翻開`);
    await sleep(500); const m0 = await run(page, () => [window.__lab.run.money, window.__lab.run.bag.length]);
    await tapReady(page, '.lt-sheet [data-pick]'); await waitScreen(page, 'night', 6000);
    const st = await run(page, () => [window.__lab.run.money, window.__lab.run.bag.length, window.__lab.run.pos]);
    ok(st[1] === m0[1] + 1 && st[0] === m0[0] && st[2] === 4, `收一張 ${m0} → ${st}`);
    await sleep(2600);   // 「收這張」跟來客那顆鈕在矮的手機疊在同一處：2.5 秒內同一處再點不算（SPEC §9.3-17，e2e-want #17 在量）→ 像真的玩家看一眼再點
    await tapReady(page, '[data-a=go]', 8000); const du = await page.waitForFunction(() => ['duel', 'scene'].includes(window.__lab.screen()), null, { timeout: 8000 }).then(() => true, () => false);
    ok(du && page._clicks - c0 === 3, `到下一場開打 ${page._clicks - c0} 下`);
  });
  await T(3, w, h, async (go, ok) => {
    const { page } = await go({ pos: 5, patch: SET4 }); await toDuel(page); await win(page); await ready(page); const s = await sheet(page);
    ok(s && s.boss && s.h === '第 1 輪，五位都打贏了' && s.cells.length === 5 && s.cells[4].gold && s.cells.filter(c => c.top).length === 1 && s.cells.every(c => c.cv && c.hd), s ? `${s.h}｜${s.cells.map(c => (c.w || '') + (c.top ? '＊' : '')).join('、')}` : '沒開');
    ok(s && /^收下他的名盤/.test(s.go) && s.cash, `${s && s.go} ${s && s.cash}`); ok(okBox(s), box(s)); ok(s && !s.say, '這一頁他還沒開口「' + (s && s.say) + '」');
    await next(page); const gf = await gift(page); ok(okGift(gf), '送名盤 ' + JSON.stringify(gf)); const lid = await page.waitForFunction(() => { const L = window.DipLabLoot.state(); return L && L.kind === 'chest' && L.open && L.flipped.every(Boolean); }, null, { timeout: 6000 }).then(() => true, () => false);
    ok(lid, lid ? '木箱自己掀開' : '木箱沒掀'); await sleep(500); await tapReady(page, '.lt-sheet [data-pick]'); await page.waitForFunction(() => window.__lab.screen() !== 'reward' || document.querySelector('.lb-sheet.level'), null, { timeout: 6000 }).catch(() => {});
    const e = await run(page, () => [window.__lab.screen(), (window.__lab.run.pending || {}).type || null, window.__lab.save.seen.bossGift, !!document.querySelector('.lb-dqbox,.lb-dq.on')]); ok(e[2] === 1, '接 ' + JSON.stringify(e));
  });
  await T(4, w, h, async (go, ok) => {
    // 位置避開結果框裡的封面（點封面＝開唱片資訊，本來就是這樣）：430x932 的正中間往下挪一點
    for (const [nm, f] of [['結果框', () => ['.dl .callout']], ['黑鈕的位置', () => [w / 2, h - 30]], ['洗這張的位置', null], ['結果框左下角', 'L'], ['正中間', () => [w / 2, h * (h > 800 ? .8 : .7)]]]) {
      let page, p, s, gap; for (let k = 0; k < 8; k++) {
      ({ page } = await go({ patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=2;' })); await toDuel(page); await lastHand(page);
      if (f === 'L') p = await run(page, () => { const b = document.querySelector('.dl .callout').getBoundingClientRect(); return { x: b.left + 14, y: b.bottom - 14 }; }); else if (!f) p = { x: w - 55, y: h - (h < 600 ? 100 : h > 800 ? 220 : 165) }; else { const x = f(); p = x.length === 1 ? await pt(page, x[0]) : { x: x[0], y: x[1] }; }
      gap = await mash(page, p.x, p.y);
      s = await run(page, () => [!!document.querySelector('.lb-sheet.tally:not(.gone)'), window.__lab.run.tally && !window.__lab.run.tally.seen, ((window.__lab.run.tally || {}).washed || []).length, window.__lab.screen()]);
      if ((s[0] && s[1] && !s[2]) || gap < 345) break; if (k < 7) await page.context().close(); }
      ok(s[0] && s[1] && !s[2], `${nm} ${JSON.stringify(s)}（最久隔 ${gap}）`);
      if (nm === '黑鈕的位置') { await sleep(600); await next(page); await sleep(300); ok(await run(page, () => !!window.__lab.run.tally.seen), '停一下再點就算'); }
      await page.context().close();
    }
  });
  await T(5, w, h, async (go, ok) => {
    let { page, q } = await go({ patch: 'r.cond.c[r.bag[1]].h=2;' }); await toDuel(page); await win(page); await ready(page); const a = await sheet(page), m = await run(page, () => window.__lab.run.money);
    const re = async () => { await openTitle(page, q); await jsClick(page, '[data-a=cont]'); };
    await re(); await ready(page); const b = await sheet(page), m2 = await run(page, () => window.__lab.run.money);
    ok(b && b.big === a.big && b.cash === a.cash && b.h === a.h && b.say === a.say && b.row === a.row && m === m2 && b.pre === 0, `小結算開著 ${b ? b.big + ' ' + b.cash : '沒開'} 錢 ${m}/${m2}`);
    await next(page); await sleep(900); await re(); const up = await page.waitForFunction(() => { const L = window.DipLabLoot.state(); return L && L.flipped.every(Boolean) && !document.querySelector('.lb-sheet.tally'); }, null, { timeout: 6000 }).then(() => true, () => false);
    ok(up && (await run(page, () => window.__lab.run.money)) === m, '翻到一半：三張翻開著、沒有再出小結算'); await page.context().close();
    ({ page, q } = await go({ pos: 5, patch: SET4 })); await toDuel(page); await win(page); await ready(page); const c = await sheet(page), g = await run(page, () => [window.__lab.run.money, window.__lab.save.seen.bossGift]);
    await re(); await ready(page); const d = await sheet(page), g2 = await run(page, () => [window.__lab.run.money, window.__lab.save.seen.bossGift]);
    ok(d && d.boss && d.go === c.go && d.say === c.say && JSON.stringify(d.cells) === JSON.stringify(c.cells) && String(g) === String(g2), `傳說 ${d ? d.go : '沒開'} ${g}/${g2}`);
    await next(page); await page.waitForSelector('.lb-sheet.gv', { timeout: 6000 }).catch(() => {}); await sleep(900); await re(); const gf = await gift(page, 'swap'), id = await run(page, () => [window.__lab.run.aceId, window.__lab.save.seen.bossGift, !!window.__lab.run.give9]); ok(okGift(gf) && !!id[0] && id[1] === 1 && !id[2], '送名盤那一頁重新整理：回來還在，換了就帶它 ' + JSON.stringify([gf, id]));
    await sleep(1500); await re(); const e = await page.waitForFunction(() => { const L = window.DipLabLoot.state(); return L && L.kind === 'chest' && L.open; }, null, { timeout: 6000 }).then(() => true, () => false);
    ok(e && !(await page.$('.lb-sheet.tally')), '木箱開著回來＝三張翻開');
  });
  await T(6, w, h, async (go, ok) => {
    // 要洗的兩張以上：疊在一起、一顆鈕一次洗完
    const { page, q } = await go({ patch: 'r.cond.c[r.bag[1]].h=1; r.cond.c[r.bag[2]].h=2;' }); await toDuel(page); await win(page); await ready(page);
    const a = await sheet(page), L0 = await run(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent, l = E.condWashList(r, C); return { ids: l.map(x => x.id), al: l.map(x => C.cards[x.id].album), m: r.money, p: E.condWashQuote(r, C, l.map(x => x.id)) }; });
    ok(L0.p.ok && L0.p.price === 600, '引擎領獎時放行洗片 ' + JSON.stringify(L0.p).slice(0, 80));
    ok(a && a.w1 === '《' + L0.al[0] + '》等 2 張要洗了' && /其中 1 張快壞了/.test(a.w2) && a.btn === '洗 2 張 $600' && a.sl === 2, a && a.row + '｜' + a.btn); ok(okBox(a), box(a));
    await run(page, () => { window.__ch = []; const E = window.DipLabEngine, o = E.choose; E.choose = function (r, C, x) { if (x && x.type === 'wash') window.__ch.push((x.ids || []).length); return o.apply(E, arguments); }; });
    const p = await pt(page, '.tl-w .tl-wb'), t0 = Date.now(); await page.touchscreen.tap(p.x, p.y); await sleep(700); const mid = await run(page, () => (document.querySelector('.tl-w') || {}).className);
    const dt = await page.waitForFunction(() => document.querySelector('.tl-w.ok'), null, { timeout: 4000 }).then(() => Date.now() - t0, () => -1); await sleep(350); const b = await sheet(page);
    const r1 = await run(page, ids => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; return { m: r.money, w: (r.tally.washed || []).slice(), f: ids.map(id => { const c = E.effCard(C, r, id).cnd; return !!(c && !c.noisy); }), ch: window.__ch }; }, L0.ids);
    ok(/wash/.test(mid) && dt > 900 && dt <= 2900, `動畫 ${dt} 毫秒 ${mid}`);
    ok(b && b.w1 === '2 張都洗好了' && b.w2 === '第一次播多 1 星' && b.sl === 2 && b.fr === 2 && !b.btn && String(r1.w) === String(L0.ids) && r1.m === L0.m - 600 && r1.f.every(Boolean) && String(r1.ch) === '2', `${b && b.row}｜錢 ${L0.m}→${r1.m}｜${JSON.stringify(r1)}`);
    ok(b && (!b.tot || b.tot === '共 $' + r1.m.toLocaleString('en-US')), '共多少跟著掉：' + (b && b.tot)); ok(okBox(b), '洗好 ' + box(b));
    // 攤開的每一張都點得開（唱片資訊）
    for (const k of [0, 1]) { const x = await run(page, k => { const b = document.querySelectorAll('.tl-w .sl')[k].getBoundingClientRect(); return [b.left + 6, b.top + 12]; }, k); await page.touchscreen.tap(...x); const t = await info(page); ok(t === L0.ids[k], `點第 ${k + 1} 張封面看唱片資訊`); await run(page, () => window.DipLabCardInfo.close()); await sleep(500); }
    await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await ready(page); const d = await sheet(page); ok(d && d.row === b.row && d.sl === 2 && (await run(page, () => window.__lab.run.money)) === r1.m, '重新整理：' + (d && d.row)); await page.context().close();
    // 只有一張：洗這張、星數、只洗一次
    const o1 = await go({ patch: 'r.cond.c[r.bag[1]].h=1;' }); await toDuel(o1.page); await win(o1.page); await ready(o1.page); const e1 = await sheet(o1.page), al1 = await run(o1.page, () => window.DipLabContent.cards[window.__lab.run.bag[1]].album);
    ok(e1 && e1.w1 === '《' + al1 + '》快壞了' && e1.btn === '洗這張 $300' && e1.sl === 1, '一張：' + (e1 && e1.row)); const p1 = await pt(o1.page, '.tl-w .tl-wb'); for (let k = 0; k < 4; k++) { await o1.page.touchscreen.tap(p1.x, p1.y); await sleep(90); }
    await o1.page.waitForFunction(() => document.querySelector('.tl-w.ok'), null, { timeout: 3000 }).catch(() => {}); await sleep(350); const f1 = await sheet(o1.page), g1 = await run(o1.page, () => { const r = window.__lab.run, C = window.DipLabContent, c = C.cards[r.bag[1]]; return { w: (r.tally.washed || []).length, m: r.money, best: Math.max(c.c, c.o, c.h), n: (document.querySelector('.tl-w .ax em') || {}).textContent }; });
    ok(f1 && f1.w1 === '《' + al1 + '》洗好了' && f1.fr === 1 && g1.w === 1 && g1.m === e1.money - 300 && g1.n === (g1.best < 7 ? g1.best + '+1' : '7'), `一張洗好 ${f1 && f1.row} ${JSON.stringify(g1)}`); await o1.page.context().close();
    // 一張都不夠
    const z = await go({ money: 0, patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=2;' }); await toDuel(z.page); await win(z.page, { run: 'r.money=-1400;' }); await ready(z.page); const e = await sheet(z.page); ok(e && /還差 \$200/.test(e.btn) && /等 2 張有雜音$/.test(e.w1), '錢不夠：' + (e && e.row)); ok(okBox(e), box(e));
  });
  await T(7, w, h, async (go, ok) => {
    const { page, q } = await go({}); await toDuel(page); await noLoot(page); await win(page); await ready(page); const s = await sheet(page);
    ok(s && /^回店裡/.test(s.go) && s.pk === 0 && s.tally.pos === 3, `鈕「${s && s.go}」`); ok(okBox(s), box(s));
    await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await ready(page); const b = await sheet(page); ok(b && b.big === s.big && /第 3 位/.test(await run(page, () => document.querySelector('#top, .lb-top, header') ? document.body.innerText.slice(0, 20) : '第 3 位')), '重新整理還在');
    await next(page); ok(await waitScreen(page, 'night', 4000), '回到來客畫面'); const e = await run(page, () => [window.__lab.run.pos, !!window.__lab.run.tally.seen]); ok(e[0] === 4 && e[1], JSON.stringify(e));
  });
  await T(8, w, h, async (go, ok) => {
    let { page, q } = await go({ patch: 'r.cond.c[r.bag[0]].h=1; r.cond.c[r.bag[2]].h=2;', seen: { broke15: true } }); await toDuel(page); await win(page, { plays: [0] }); await ready(page); const s = await sheet(page);
    ok(s && /brk/.test(s.rowCls) && /》壞了/.test(s.row) && /陪你打到第 3 位/.test(s.row) && !/洗這張/.test(s.row), s && s.row); ok(okBox(s), box(s));
    await next(page); await page.waitForSelector('.lt-sheet', { timeout: 5000 }).catch(() => {}); await sleep(900); ok(!(await page.$('.cxcard')) && !!(await page.$('.lt-sheet')), '沒有再出小卡');
    await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await sleep(1500); ok(!(await page.$('.cxcard')) && !(await page.$('.lb-sheet.tally')) && !!(await page.$('.lt-sheet')), '重新整理不重演'); await page.context().close();
    ({ page } = await go({ patch: 'r.cond.c[r.bag[0]].h=1; r.cond.c[r.bag[1]].h=1;' })); await toDuel(page); await win(page, { plays: [0, 1] }); await ready(page); const t = await sheet(page); ok(t && /brk/.test(t.rowCls) && /》壞了/.test(t.row) && /《.+》也壞了/.test(t.row), '壞兩張：同一列講完 ' + (t && t.row)); ok(okBox(t), box(t));
    await next(page); ok(await page.waitForSelector('.lt-sheet', { timeout: 6000 }).then(() => true, () => false) && !(await page.$('.cxcard')), '壞兩張：不接小卡，直接翻唱片');
  });
  await T(9, w, h, async (go, ok) => {
    const one = async (nm, o, x, f) => { const { page } = await go(o); await toDuel(page); await win(page, x); await ready(page); const s = await sheet(page); const r = s ? f(s) : false; ok(r, `${nm}${r === true ? '' : '：' + JSON.stringify(s && { st: s.st, h: s.h, b0: s.b0, big: s.big, xp: s.xp, rec: s.rec })}`); ok(okBox(s), nm + ' ' + box(s)); return page; };
    const cl = p => p.context().close();
    await cl(await one('險勝', { hp: 2 }, {}, s => s.st === '險勝！' && s.tally.close === 1));
    await cl(await one('破紀錄', { patch: 'r.farBefore=3; r.streak=0;' }, {}, s => s.rec === '破紀錄！' && !/連贏/.test(s.h)));
    let p = await one('升級', { patch: 'r.xp=3;' }, {}, s => s.lv === '升到 Lv 3'); await next(p); await passLoot(p, { until: 'choice' }); ok(await p.waitForSelector('.lb-sheet.level [data-lv]', { timeout: 6000 }).then(() => true, () => false), '接升級面板'); await cl(p);
    await cl(await one('滿聲望', { hp: 24 }, {}, s => s.hp == null && !/聲望/.test(s.xp)));
    await cl(await one('名盤收尾', {}, { rows: [{ ace: true, kind: 'tie', bluff: 0, toE: 9 }] }, s => s.b0 === '名盤收尾' && /扣 9$/.test(s.big)));
    await cl(await one('比星贏', {}, { rows: [{ kind: 'mirrorWin', bluff: 0, toE: 4, pStar: 4, eStar: 3 }] }, s => /扣 4$/.test(s.big)));
    await cl(await one('以小贏大', {}, { rows: [{ bluff: 0, toE: 6, pStar: 2, eStar: 4 }] }, s => s.big === '2 星贏 4 星，扣 6'));
    p = await one('打第二次', { patch: "r.lastLoss={by:'hp'};" }, {}, s => s.tally.again === 1); ok(await run(p, () => window.__lab.run.set.slice(-1)[0].w === 'again'), '記成回頭贏'); await cl(p);
  });
  await T(10, w, h, async (go, ok) => {
    // 講好的（run.want）的結果：直接種 tally.want 看畫面（引擎那一半在 engine.test）
    const one = async (nm, want, x, f, patch) => { const { page, q } = await go({ patch: patch || '' }); await toDuel(page); await win(page); await ready(page); await run(page, ([w, x]) => { const s = JSON.parse(localStorage.dipGameLab_v1); s.run.tally.want = w; Object.assign(s.run.tally, x || {}); window.__seed = JSON.stringify(s); }, [want, x]);
      const raw = await run(page, () => window.__seed); await page.addInitScript(r => { if (!sessionStorage.__k) { sessionStorage.__k = 1; localStorage.dipGameLab_v1 = r; } }, raw); await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await ready(page); const s = await sheet(page); const r = s && f(s); ok(r, `${nm}：${s ? (s.deal || '沒有那行') + '｜' + s.cash + '｜' + s.go : '沒開'}`); ok(okBox(s), nm + ' ' + box(s)); await page.context().close(); };
    await one('多給', { k: 'cash', n: 500, ok: true }, { cash: 500 }, s => /✓/.test(s.deal || '') && s.cash === '+$2,000');
    await one('全部洗好先記著', { k: 'wash', all: 1, ok: true }, null, s => s.deal === '全部洗好，先幫你記著');
    await one('差一點', { k: 'cash', c: 'chain', ok: false, n: 1 }, null, s => /配件沒拿到：最多連剋 1 次/.test(s.deal || '') && !/✓/.test(s.deal || ''));
    await one('三張都新的', { k: 'fresh', ok: true }, null, s => /✓/.test(s.deal || '') && s.go === '翻開三張全新的 ▸');
    await one('先記著', { k: 'wash', ok: true }, null, s => /免費洗一張，先幫你記著/.test(s.deal || '') && !/✓/.test(s.deal || ''));
    await one('沒有講好', null, null, s => s.deal == null);
  });
  await T(11, w, h, async (go, ok) => {
    for (const [nm, o, x] of [['舊存檔', { old: true }, ''], ['?v9=0', { v9: '0', cond: false, old: true }, '&v9=0']]) {
      const { page } = await go(o, x); await toDuel(page); await lastHand(page).catch(() => {}); const p = await hitPoint(page, '.dl .callout'); if (p) await page.touchscreen.tap(p.x, p.y);
      const k = await page.waitForFunction(() => document.querySelector('.dl .kost.on') ? 'kost' : document.querySelector('.lb-sheet.tally') ? 'tally' : null, null, { timeout: 8000, polling: 50 }).then(h => h.jsonValue(), () => null); ok(k === 'kost', nm + ' 大章 ' + k);
      await L.passStamp(page); await page.waitForFunction(() => window.__lab.screen() !== 'duel', null, { timeout: 8000 }).catch(() => {}); await sleep(1200);
      const e = await run(page, () => [window.__lab.screen(), !!document.querySelector('.lb-sheet.tally'), 'tally' in window.__lab.run, 'set' in window.__lab.run]); ok(e[0] === 'reward' && !e[1] && !e[2] && !e[3], nm + ' ' + JSON.stringify(e)); await page.context().close();
    }
  });
  await T(12, w, h, async (go, ok) => {
    for (const [nm, o, pre] of [['減少動態', { reduce: true }, null], ['快轉', { patch: 's.settings.fastAnim=true;' }, null], ['看過三次', { seen: { tally15: 3 } }, null], ['點空白', {}, 'tap']]) {
      const { page } = await go(o); await toDuel(page); await win(page); await page.waitForSelector('.lb-sheet.tally', { timeout: 5000 });
      if (pre) { await page.waitForFunction(() => !document.querySelector('.lb-sheet.tally.arming'), null, { timeout: 4000 }); const x = await pt(page, '.lb-sheet.tally .tl-h'); await run(page, () => { const s = window.DipLabSettle.state(); window.__l0 = s && s.left; }); await page.touchscreen.tap(x.x, x.y); await sleep(60); } else await sleep(420);
      const s = await sheet(page); ok(s && s.pre === 0, `${nm} ${s ? '還沒出來的 ' + s.pre : '沒開'}`); ok(s && s.cash === '+$1,500', nm + ' ' + (s && s.cash)); ok(await run(page, () => !window.__lab.run.tally.seen), nm + ' 還在這一頁'); await page.context().close();
    }
  });
  await T(13, w, h, async (go, ok) => {
    const a = await go({ pos: 10, patch: "r.set=[{p:9,r:2,e:'broke',c:r.bag[0],w:'up',n:6,v:7}];" }); await toDuel(a.page); await win(a.page); await ready(a.page); const s = await sheet(a.page);
    ok(s && s.boss && s.cells.length === 2 && !!(await a.page.$('.tl-b5 .top .tt')) && s.h === '第 2 輪，打贏了傳說藏家', s ? s.h + ' ' + s.cells.length + ' 格' : '沒開'); ok(okBox(s), box(s)); await a.page.context().close();
    const b = await go({ pos: 5, patch: 'r.set=[];' }); await toDuel(b.page); await win(b.page); await ready(b.page); const t = await sheet(b.page); ok(t && t.cells.length === 1 && t.cells[0].gold && !(await b.page.$('.tl-b5 .tt')), '只打過傳說、不貼「最漂亮」 ' + (t && t.cells.length) + ' 格'); ok(okBox(t), box(t)); await b.page.context().close();
    const c = await go({ pos: 5, patch: SET4 + " r.set.unshift({p:1,r:0,e:'broke',c:r.bag[0],w:'ok',n:1,v:1});" }); await toDuel(c.page); await win(c.page); await ready(c.page); const u = await sheet(c.page); ok(u && u.cells.length === 5, '別輪的不列 ' + (u && u.cells.length));
  });
  await T(14, w, h, async (go, ok) => {
    const { page, q } = await go({ patch: "r.set=[]; for(var i=0;i<60;i++) r.set.push({p:i+1,r:9,e:'broke',c:r.bag[0],w:'ok',n:1,v:1});" }); await toDuel(page); await win(page); await ready(page);
    const n = () => run(page, () => [window.__lab.run.set.length, window.__lab.run.setN | 0, window.__lab.run.set.slice(-1)[0].p]); const a = await n(); ok(a[0] === 60 && a[1] === 1 && a[2] === 3, '60 筆封頂 ' + a);
    await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await ready(page); const b = await n(); ok(String(a) === String(b), '重新整理不多記 ' + b);
    await passLoot(page, { take: true }); await clearStall(page);
    await sleep(2700);                                     // 375×548 提示刪減之後「收這張」剛好疊在開打那兩顆上面：同一個地方緊接著按的那一下本來就不算（ui.js 的 _stick），停一下再按
    await toDuel(page); ok(await run(page, () => !('tally' in window.__lab.run) && window.__lab.screen() === 'duel'), '下一場開打就收掉');
  });
  await T(15, w, h, async (go, ok) => {
    // 紅包（逛一逛沒花錢之類的 pending.packet）、踢館帖撐完、唱片架、王牌升級：從引擎的結果種（包一層 finishFight）
    const wrap = (page, src) => run(page, s => { const E = window.DipLabEngine, o = E.finishFight; E.finishFight = function (...a) { const x = o.apply(E, a); E.finishFight = o; (new Function('r', 'x', 'C', s))(a[0], x, window.DipLabContent); return x; }; }, src);
    const a = await go({}); await toDuel(a.page); await wrap(a.page, "x.packetCash=500; r.pending.packet={kind:'cash',n:500}; r.money+=500; x.effects=(x.effects||[]).concat([{t:'rack'}]); r.pending.rack={k:3,max:27};"); await win(a.page); await ready(a.page); const s = await sheet(a.page);
    ok(s && s.notes.length >= 1, '唱片架寫在這一頁：' + (s && s.notes.join('／'))); ok(s && s.cash === '+$1,500', '紅包不算在這一頁 ' + (s && s.cash)); ok(okBox(s), box(s));
    await next(a.page); const t = await a.page.waitForFunction(() => { const x = document.querySelector('#app').innerText.replace(/\s+/g, ' '); const m = /酬勞再給一次 ?\+\$500/.exec(x); return m ? m[0] : null; }, null, { timeout: 6000 }).then(h => h.jsonValue(), () => null); ok(t, '紅包照出 ' + t); await a.page.context().close();
    const b = await go({ pos: 5, patch: SET4 }); await toDuel(b.page); await wrap(b.page, 'x.dareCash=5000; r.money+=5000;'); await win(b.page); await ready(b.page); const u = await sheet(b.page); ok(okBox(u), box(u)); await next(b.page); await gift(b.page);
    const d = await b.page.waitForFunction(() => { const x = [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join(' '); return /5,000/.test(x) ? x.slice(0, 60) : null; }, null, { timeout: 6000 }).then(h => h.jsonValue(), () => null); ok(d, '踢館帖 ' + d);
  });
  await T(16, w, h, async (go, ok) => {
    // 真的引擎：八樣一樣一樣講好 → 打贏 → 那一行、鈕、張數、錢都對；配件也給你＝唱片拿完再挑配件，重新整理也在
    const W = (l, r, p) => `r.want15={pos:r.pos,l:${JSON.stringify(l)},r:${JSON.stringify(r)},pick:${p},u:[],q:[null,null]};`;
    const run1 = async (nm, seed, o, f, more) => {
      const { page, q } = await go(Object.assign({}, o, { patch: seed + (o.patch || '') })); await toDuel(page); await win(page, o.win || {}); await ready(page); const s = await sheet(page);
      const g = await run(page, () => { const r = window.__lab.run, p = r.pending || {}, C = window.DipLabContent; return { m: r.money, n: (p.cards || []).length, need: p.need, w: p.want15 || null, tk: (r.cond || {}).tk | 0, al: (p.cards || []).map(x => C.cards[x].album), tags: Object.keys(p.tags || {}).length }; });
      ok(s && f(s, g), `${nm}：${s ? (s.deal || '沒有那行') + '｜' + s.cash + '｜' + s.go : '沒開'}｜${g.n} 張 ${JSON.stringify(g.w)}`); ok(okBox(s), nm + ' ' + box(s)); if (more) await more(page, q, s, g); await page.context().close();
    };
    const L1 = { k: 'more' };
    await run1('多翻一張', W(L1, { k: 'cash' }, 0), {}, (s, g) => /多翻一張 ✓/.test(s.deal || '') && g.n === 4 && /四張/.test(s.go), async page => {
      await next(page); await page.waitForFunction(() => document.querySelectorAll('.lt-sheet [data-pick]').length === 4, null, { timeout: 6000 }).catch(() => {}); await sleep(500);
      const m = await run(page, () => { const f = document.querySelector('.lt-sheet .foot').getBoundingClientRect(); return [...document.querySelectorAll('.lt-sheet [data-pick]')].map(e => Math.round(f.top - e.getBoundingClientRect().bottom)); }); ok(m.length === 4 && m.every(x => x >= 0), '四張都翻開、鈕都看得到 ' + m); });
    await run1('三張都全新', W({ k: 'fresh' }, { k: 'cash' }, 0), {}, (s, g) => /三張都全新 ✓/.test(s.deal || '') && s.go === '翻開三張全新的 ▸');
    await run1('多給錢', W(L1, { k: 'cash' }, 1), {}, (s, g) => /多給 \$500 ✓/.test(s.deal || '') && s.cash === '+$2,000' && g.m === 600 + 2000);
    await run1('免費洗一張（有雜音）', W(L1, { k: 'wash' }, 1), { patch: 'r.cond.c[r.bag[1]].h=2;' }, (s, g) => /免費洗一張 ✓/.test(s.deal || '') && /免費/.test(s.row || '') && g.tk === 1, async page => {
      const p = await pt(page, '.tl-w .tl-wb'); await page.touchscreen.tap(p.x, p.y); await sleep(1100); const g = await run(page, () => [window.__lab.run.money, (window.__lab.run.cond || {}).tk | 0]), s = await sheet(page); ok(g[0] === 2100 && g[1] === 0 && /洗好了/.test(s.row || ''), '免費洗：錢沒扣 ' + g + ' ' + s.row); });
    await run1('免費洗一張（都乾淨）', W(L1, { k: 'wash' }, 1), {}, (s, g) => s.deal === '免費洗一張，先幫你記著' && g.tk === 1);
    await run1('木箱多一張', W(L1, { k: 'crate' }, 1), {}, s => /木箱多一張 ✓/.test(s.deal || ''));
    await run1('他手上這張', "var D=E.guestDef?E.guestDef(r,C,r.order[r.idx],r.pos).deck:[],hx=D.map(c=>c&&c.id).filter(i=>C.cards[i]&&!C.cards[i].tier&&r.bag.indexOf(i)<0)[0];" + W({ k: 'his', id: 'ID' }, { k: 'cash' }, 0).replace('"ID"', 'hx'), {}, (s, g) => /^講好的：《.+》 ✓$/.test(s.deal || '') && !!g.w && g.w.k === 'his' && g.al.length === 3 && g.al.some(x => s.deal.includes('《' + x + '》')));
    // 配件也給你：做到（一次都沒被剋）→ 收一張 → 只剩配件那一頁 → 重新整理還在 → 拿了走
    await run1('配件也給你', W(L1, { k: 'gear', c: 'clean' }, 1), { pos: 9, relics: ['dustcover'] }, (s, g) => /配件也給你 ✓/.test(s.deal || '') && g.need === 'cardThenRelic', async (page, q) => {
      await next(page); await page.waitForFunction(() => document.querySelectorAll('.lt-sheet [data-pick]').length >= 3, null, { timeout: 6000 }).catch(() => {}); await sleep(500);
      const cap = await run(page, () => (document.querySelector('.lt-sheet .cap') || {}).textContent); ok(cap === '配件也給你', '唱片那一頁底下：' + cap);
      const n0 = await run(page, () => [window.__lab.run.bag.length, window.__lab.run.relics.length]); await tapReady(page, '.lt-sheet [data-pick]', 4000); await sleep(900);
      const two = () => run(page, () => { const s = document.querySelector('.lt-sheet'); return s && { h: s.querySelector('h3').textContent, r: s.querySelectorAll('[data-r]').length, p: s.querySelectorAll('[data-pick]').length, foot: s.querySelector('.foot').textContent, sc: s.scrollHeight - s.clientHeight }; });
      const a = await two(); ok(a && a.p === 0 && a.r >= 1 && /配件也給你/.test(a.h) && a.sc <= 1, '收了唱片：' + JSON.stringify(a));
      await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await sleep(1500); const b = await two(); ok(JSON.stringify(a) === JSON.stringify(b), '重新整理：' + JSON.stringify(b));
      await tapReady(page, '.lt-sheet [data-r]', 4000); await sleep(700); const x = await page.$('.lb-sheet [data-a=ok]'); if (x && !(await run(page, k => window.__lab.run.relics.length > k, n0[1]))) await tapReady(page, '.lb-sheet [data-a=ok]', 2000).catch(() => {});
      await page.waitForFunction(() => { const r = window.__lab.run; return !r.pending || r.pending.type !== 'reward'; }, null, { timeout: 5000 }).catch(() => {}); const n1 = await run(page, () => [window.__lab.run.bag.length, window.__lab.run.relics.length]); ok(n1[0] === n0[0] + 1 && n1[1] === n0[1] + 1, `背包、配件 ${n0} → ${n1}`);
    });
    await run1('配件：差一點', W(L1, { k: 'gear', c: 'clean' }, 1), { pos: 9, relics: ['dustcover'], win: { rows: [{ kind: 'countered', toE: 0, toP: 4 }, {}] } }, (s, g) => /配件沒拿到：被剋了 1 次/.test(s.deal || '') && g.need === 'cardOrRelic');
  });
  await T(17, w, h, async (go, ok) => {
    const re = async (page, q) => { await openTitle(page, q); await jsClick(page, '[data-a=cont]'); };
    // 升兩級：這一頁寫升到第幾級；接著兩個升級面板，選完才回來客畫面
    { const { page, q } = await go({ patch: 'r.xp=10;' }); await toDuel(page); await win(page); await ready(page); const s = await sheet(page); ok(s && s.lv === '升到 Lv 4', '升兩級 ' + (s && s.lv)); ok(okBox(s), box(s));
      await next(page); await passLoot(page, { until: 'choice' }); const lv = () => page.waitForSelector('.lb-sheet.level [data-lv]:not(.got)', { timeout: 6000 }).then(() => run(page, () => document.querySelector('.lb-sheet.level h3').textContent), () => null);
      const a = await lv(); await re(page, q); const a2 = await lv(); ok(a && a === a2, `第一個面板 ${a}；重新整理 ${a2}`); await tapReady(page, '.lb-sheet.level [data-lv]', 5000);
      await page.waitForFunction(x => { const h = document.querySelector('.lb-sheet.level h3'); return h && h.textContent !== x; }, a, { timeout: 6000 }).catch(() => {}); const b = await lv(); ok(b && b !== a, '第二個面板 ' + b); await sleep(500); await tapReady(page, '.lb-sheet.level [data-lv]', 5000);
      ok(await waitScreen(page, 'night', 8000).then(() => true, () => false), '選完回來客畫面'); await page.context().close(); }
    // 傳說那一頁：從揭曉那一下起連點同一個位置，不會點穿（木箱不會自己掀）
    { let page, s, gap; for (let k = 0; k < 8; k++) { ({ page } = await go({ pos: 5, patch: SET4 })); await toDuel(page); await lastHand(page); gap = await mash(page, w / 2, h - 30);
        s = await run(page, () => [!!document.querySelector('.lb-sheet.tally.boss:not(.gone)'), window.__lab.run.tally && !window.__lab.run.tally.seen, window.__lab.screen()]); if ((s[0] && s[1]) || gap < 345) break; if (k < 7) await page.context().close(); }
      ok(s[0] && s[1], '傳說連點 ' + JSON.stringify(s) + `（最久隔 ${gap}）`); await sleep(600); await next(page); await sleep(300); ok(await run(page, () => !!window.__lab.run.tally.seen), '停一下再點就算'); await page.context().close(); }
    // 紅包、踢館帖撐完：小結算開著時重新整理，翻唱片／掀木箱時照樣演
    const wrap = (page, src) => run(page, s => { const E = window.DipLabEngine, o = E.finishFight; E.finishFight = function (...a) { const x = o.apply(E, a); E.finishFight = o; (new Function('r', 'x', 'C', s))(a[0], x, window.DipLabContent); return x; }; }, src);
    { const { page, q } = await go({}); await toDuel(page); await wrap(page, "x.packetCash=500; r.pending.packet={kind:'cash',n:500}; r.money+=500;"); await win(page); await ready(page); await re(page, q); await ready(page); await next(page);
      const t = await page.waitForFunction(() => /酬勞再給一次 ?\+\$500/.test(document.querySelector('#app').innerText.replace(/\s+/g, ' ')), null, { timeout: 6000 }).then(() => true, () => false); ok(t, '重新整理過，紅包照演'); await page.context().close(); }
    { const { page, q } = await go({ pos: 5, patch: SET4 }); await toDuel(page); await wrap(page, 'x.dareCash=5000; r.money+=5000;'); await win(page); await ready(page); await re(page, q); await ready(page); await next(page); await gift(page);
      const t = await page.waitForFunction(() => /5,000/.test([...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join(' ')), null, { timeout: 6000 }).then(() => true, () => false); ok(t, '重新整理過，踢館帖照演'); await page.context().close(); }
    // 網址 ?v15=0 開的一趟：引擎就沒寫 run.v15 → 舊的流程
    { const { page } = await go({ v15: false, patch: 'delete r.want15;' }, '&v15=0'); await toDuel(page); await lastHand(page).catch(() => {}); const p = await hitPoint(page, '.dl .callout'); if (p) await page.touchscreen.tap(p.x, p.y);
      const k = await page.waitForFunction(() => document.querySelector('.dl .kost.on') ? 'kost' : document.querySelector('.lb-sheet.tally') ? 'tally' : null, null, { timeout: 8000, polling: 50 }).then(h => h.jsonValue(), () => null); const e = await run(page, () => ['v15' in window.__lab.run, 'tally' in window.__lab.run, 'set' in window.__lab.run, !!((window.__lab.run.cond || {}).k || {}).v15]); ok(k === 'kost' && !e.some(Boolean), `?v15=0 ${k} ${JSON.stringify(e)}`); await page.context().close(); }
  });
  await T(18, w, h, async (go, ok) => {
    // 洗片的各種情況：錢只夠洗兩張（洗完換成剩下的、還差多少）、講好免費的那張、第 2 輪的「全部洗好」（洗不動的也洗）、最後一次、點空白直接到齊
    const wash = async (page, ms = 2700) => { const p = await pt(page, '.tl-w .tl-wb'); await page.touchscreen.tap(p.x, p.y); await sleep(ms); }, W = (o) => `r.want15={pos:r.pos,l:{k:'more'},r:${JSON.stringify(o)},pick:1,u:[],q:[null,null]};`;
    const start = async (o, x) => { const { page, q } = await go(o); await toDuel(page); await win(page, x || {}); await ready(page); return [page, q, await sheet(page)]; }, end = page => page.context().close();
    { const [page, , a] = await start({ patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=2; r.cond.c[r.bag[3]].h=2;' }, { run: 'r.money=-800;' }); ok(a && /等 3 張有雜音$/.test(a.w1) && a.btn === '洗 2 張 $600' && a.money === 700, '錢夠兩張：' + (a && a.w1 + '｜' + a.btn));
      await wash(page, 1700); const b = await sheet(page); ok(b && b.w1 === '2 張都洗好了' && b.money === 100, '先講這兩張：' + (b && b.w1)); await sleep(1500); const c = await sheet(page); ok(c && /》有雜音了$/.test(c.w1) && /還差 \$200/.test(c.btn), '再換成剩下的：' + (c && c.w1 + '｜' + c.btn)); ok(okBox(c), box(c)); await end(page); }
    { const [page, , a] = await start({ patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=2; r.cond.c[r.bag[3]].h=2;' }, { run: 'r.money=-1100;' }); ok(a && /等 3 張有雜音$/.test(a.w1) && a.btn === '洗 1 張 $300' && a.money === 400, '錢只夠一張：' + (a && a.w1 + '｜' + a.btn));
      await wash(page, 1250); const b = await sheet(page); ok(b && /》洗好了$/.test(b.w1) && b.sl === 1 && b.fr === 1 && b.money === 100, '先講這一張：' + (b && b.w1 + ' ' + [b.sl, b.fr])); await sleep(1500); const c = await sheet(page); ok(c && /等 2 張有雜音$/.test(c.w1) && /還差 \$200/.test(c.btn), '再換成剩下的兩張：' + (c && c.w1 + '｜' + c.btn)); ok(okBox(c), box(c)); await end(page); }
    { const [page, , a] = await start({ patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=2;' + W({ k: 'wash' }) }); ok(a && a.btn === '洗這張 免費' && /》有雜音了$/.test(a.w1) && /免費洗一張 ✓/.test(a.deal), '兩張要洗、講好免費一張：先只列免費那張 ' + (a && a.btn)); ok(okBox(a), box(a)); const g1 = () => run(page, () => [window.__lab.run.money, window.__lab.run.cond.tk | 0, window.__lab.run.tally.washed.length]);
      await wash(page, 1250); const g = await g1(), b = await sheet(page); ok(String(g) === '2100,0,1' && b && /》洗好了$/.test(b.w1) && /\d\+1/.test(b.w2 || b.row || ''), '免費那張洗好（星數寫 5+1 那種）、沒扣錢 ' + g + ' ' + (b && b.row)); await sleep(1800); const c = await sheet(page); ok(c && c.btn === '洗這張 $300', '一秒後換成另一張、要錢 ' + (c && c.btn)); ok(okBox(c), box(c)); await wash(page, 1500); const g2 = await g1(); ok(String(g2) === '1800,0,2', '再按才扣 $300 ' + g2); await end(page); }
    for (const gap of [450, 1000, 2000]) {   // 免費那張洗好，同一個位置換成要花錢的：手指還在原地接著點，五秒內一毛都不扣；停一下再按才算
      const [page, , a] = await start({ patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=2; r.cond.c[r.bag[3]].h=2;' + W({ k: 'wash' }) }), p = await pt(page, '.tl-w .tl-wb'), g = () => run(page, () => [window.__lab.run.money, window.__lab.run.tally.washed.length]); let tip = 0, n = 0;
      for (const t0 = Date.now(); Date.now() - t0 < 4600; n++) { await page.touchscreen.tap(p.x, p.y); await sleep(gap); tip = tip || await run(page, () => +!!document.querySelector('.lb-stick')); } const x = await g(), b = await sheet(page); ok(a.btn === '洗這張 免費' && String(x) === a.money + ',1' && b.btn === '洗 2 張 $600' && (tip || gap === 2000), `免費那張之後每 ${gap} 毫秒再點、共 ${n} 下：沒多花錢 ${x} ${b.btn}`);
      await sleep(2700); await page.touchscreen.tap(p.x, p.y); await sleep(1900); const y = await g(); ok(String(y) === (a.money - 600) + ',3', '停一下再按才洗剩下的 ' + y); await end(page); }
    { const [page, , a] = await start({ pos: 7, patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=1; r.cond.c[r.bag[2]].w=3; r.cond.c[r.bag[3]].h=2;' + W({ k: 'wash', all: 1 }) }); const L = await run(page, () => window.DipLabEngine.condWashList(window.__lab.run, window.DipLabContent).length);
      ok(a && a.btn === `洗 ${L} 張 免費` && L === 3 && /全部洗好 ✓/.test(a.deal), `全部洗好：${a && a.deal}｜${a && a.btn}｜引擎 ${L} 張`); await wash(page, 2900); const b = await sheet(page), g = await run(page, () => [window.__lab.run.money, window.__lab.run.cond.tk | 0, window.__lab.run.tally.washed.length, window.DipLabEngine.condWashList(window.__lab.run, window.DipLabContent).length]); ok(b && b.w1 === '3 張都洗好了' && g[0] === a.money && g[1] === 0 && g[2] === 3 && g[3] === 0, '洗不動的也洗了 ' + g + ' ' + (b && b.w1)); await end(page); }
    { const [page, q, a] = await start({ patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[1]].w=2;' }); ok(a && /最後一次，洗到 VG\+/.test(a.w2), '最後一次：' + (a && a.w2)); await wash(page, 1500); const b = await sheet(page); ok(b && b.w2.includes('多 1 星，下次洗不動了'), '洗好：' + (b && b.w2)); ok(okBox(b), box(b)); await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await ready(page); const d = await sheet(page); ok(d && d.w2 === b.w2, '重新整理：' + (d && d.w2)); await end(page); }
    { const [page] = await start({ patch: [1, 2, 3, 4].map(i => `r.cond.c[r.bag[${i}]].h=2;`).join('') }); const p = await pt(page, '.tl-w .tl-wb'), x = await pt(page, '.tl-h'), t0 = Date.now(); await page.touchscreen.tap(p.x, p.y); await sleep(480); await page.touchscreen.tap(x.x, x.y); const dt = await page.waitForFunction(() => document.querySelector('.tl-w.ok'), null, { timeout: 4000 }).then(() => Date.now() - t0, () => -1); const b = await sheet(page); ok(dt > 0 && dt < 1000 && b && b.w1 === '4 張都洗好了' && b.fr >= 1, `點空白直接到齊 ${dt} 毫秒`); await end(page); }
    { const { page } = await go({ reduce: true, patch: 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=2;' }); await toDuel(page); await win(page); await ready(page); await wash(page, 250); const b = await sheet(page); ok(b && b.w1 === '2 張都洗好了', '減少動態：馬上到齊'); await end(page); }
  });
  await T(19, w, h, async (go, ok) => {
    // 誤點：(a) 還沒亮出來的鈕 (b) 跟「點一下繼續 ▼」同一個位置的第一下；換個地方按、手指停了再按就算
    const P2 = 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=2;', st = page => run(page, () => [((window.__lab.run.tally || {}).washed || []).length, window.__lab.run.money, document.querySelectorAll('.tally .pre').length, window.__lab.screen()]);
    const btnAt = async () => { const { page } = await go({ patch: P2 }); await toDuel(page); await win(page); await ready(page); const p = await pt(page, '.tl-w .tl-wb'), n = await pt(page, '[data-a=next]'); await page.context().close(); return [p, n]; };
    const [B0] = await btnAt();
    for (const g of [420, 620, 950]) {
      const { page } = await go({ patch: P2 }); await toDuel(page); await lastHand(page); const c = await pt(page, '.dl .callout'); await page.touchscreen.tap(c.x, c.y); await page.waitForSelector('.lb-sheet.tally', { timeout: 6000 }); await page.waitForFunction(() => !document.querySelector('.lb-sheet.tally.arming'), null, { timeout: 3000 }); await run(page, () => 0);
      const pre0 = await run(page, () => { const e = document.querySelector('.tally .tl-w'); return e ? e.classList.contains('pre') : null; }); await page.touchscreen.tap(B0.x, B0.y); await sleep(300); const s = await st(page); if (pre0) ok(s[0] === 0 && s[2] === 0 && s[3] === 'reward', `(a) 還沒亮就點到：只到齊 ${s}`); await page.context().close(); if (pre0) break;
    }
    { // (b) 最後一手揭曉點在洗片鈕的位置（機器忙到隔了 2.6 秒以上＝本來就算新的一下：重來）
      let page, m0, at, gap = 0; for (let k = 0; k < 4; k++) { ({ page } = await go({ patch: P2 })); await run(page, () => { window.__pd = []; document.addEventListener('pointerdown', () => window.__pd.push(Date.now()), true); }); await toDuel(page); await lastHand(page); await page.touchscreen.tap(B0.x, B0.y); await page.waitForSelector('.lb-sheet.tally:not(.arming)', { timeout: 6000 }).catch(() => {}); m0 = (await st(page))[1]; await page.touchscreen.tap(B0.x, B0.y); await ready(page);
        at = await run(page, () => !!document.querySelector('.lb-sheet.tally')); await page.touchscreen.tap(B0.x, B0.y); await sleep(250); gap = await run(page, () => { const a = window.__pd.slice(-2); return a[1] - a[0]; }); gap = await run(page, () => Math.max(...window.__pd.slice(-2).map((t, i, a) => t - (i ? a[0] : window.__pd[window.__pd.length - 3])))); if (gap < 2500 || k === 3) break; await page.context().close(); }
      const s = await st(page); ok(at && s[0] === 0 && s[1] === m0, `(b) 同一處第一下只晃一下（隔 ${gap} 毫秒） ${s}`);
      await sleep(900); await page.touchscreen.tap(B0.x, B0.y); await sleep(120); const y = await st(page), tip = await run(page, () => (document.querySelector('.lb-stick') || {}).textContent || ''); ok(y[0] === 0 && y[1] === m0 && tip === '停一下再按', `同一處第二下也不算、鈕上面寫「${tip}」 ${y}`);
      await sleep(1750); ok(!(await page.$('.lb-stick')), '那行字自己收掉'); await page.touchscreen.tap(B0.x, B0.y); await sleep(1600); const z = await st(page); ok(z[0] >= 2 && z[1] === m0 - 300 * z[0], '停一下再按就洗 ' + z); await page.context().close(); }
    for (const gap of [350, 1000]) {   // 從最後一手一路點同一處：不管多久都不花錢；點過別的地方再回來照常
      const { page } = await go({ patch: P2 }); await toDuel(page); await lastHand(page); let s; const m0 = (await st(page))[1]; for (let i = 0, t0 = Date.now(); Date.now() - t0 < 7000; i++) { await page.touchscreen.tap(B0.x, B0.y); await sleep(gap); } s = await st(page); const m1 = await run(page, () => window.__lab.run.money); ok(s[0] === 0 && s[3] === 'reward' && m1 >= m0 && await page.$('.lb-sheet.tally'), `每 ${gap} 毫秒點一下、點七秒：沒花錢 ${s}`);
      const x = await pt(page, '.tl-h'); await page.touchscreen.tap(x.x, x.y); await sleep(400); await page.touchscreen.tap(B0.x, B0.y); await sleep(1600); const z = await st(page); ok(z[0] >= 2 && z[1] === m1 - 300 * z[0], '點過別處再按就洗 ' + z); await page.context().close(); }
    { // 換個地方點進來的：第一下就算
      const { page } = await go({ patch: P2 }); await toDuel(page); await lastHand(page); const c = await pt(page, '.dl .callout'); await page.touchscreen.tap(c.x, c.y); await page.waitForSelector('.lb-sheet.tally', { timeout: 6000 }); await ready(page); const far = Math.hypot(c.x - B0.x, c.y - B0.y), m0 = (await st(page))[1]; await page.touchscreen.tap(B0.x, B0.y); await sleep(300); const s = await st(page); ok(s[0] >= 2 && s[1] === m0 - 300 * s[0], `別的地方點進來（差 ${Math.round(far)} px）：第一下就洗 ${s}`); await page.context().close(); }
    { // 「停一下再按」還掛著就按黑鈕：那行字跟著收掉，不會浮在領獎頁上
      const { page } = await go({ patch: P2 }); await toDuel(page); await lastHand(page); await page.touchscreen.tap(B0.x, B0.y); await page.waitForSelector('.lb-sheet.tally:not(.arming)', { timeout: 6000 }).catch(() => {}); let up = false; for (let i = 0; i < 6 && !up; i++) { await page.touchscreen.tap(B0.x, B0.y); await sleep(500); up = !!(await page.$('.lb-stick')); } const n = await pt(page, '[data-a=next]'); await page.touchscreen.tap(n.x, n.y); await sleep(120); const gone = !(await page.$('.lb-stick')); ok(up && gone, `按黑鈕：那行字跟著收掉 ${[up, gone]}`); await page.context().close(); }
    { // 點封面＝唱片資訊，不會花錢
      const { page } = await go({ patch: P2 }); await toDuel(page); await win(page); await ready(page); const b = await run(page, () => { const x = document.querySelector('.tl-w .sl.s0').getBoundingClientRect(); return [x.left + 20, x.top + 14]; }); await page.touchscreen.tap(...b); const up = await info(page); const s = await st(page); ok(up && s[0] === 0, '點封面看唱片資訊、沒洗 ' + s); await page.context().close(); }
  });
  await T(20, w, h, async (go, ok) => {
    // 講好的是洗片、又有一張壞在這一場：先洗、一秒後才講壞了；平常壞了的先講
    const want = "r.want15={pos:r.pos,l:{k:'more'},r:{k:'wash'},pick:1,u:[],q:[null,null]};", P1 = 'r.cond.c[r.bag[0]].h=1; r.cond.c[r.bag[1]].h=2;', re = async (page, q) => { await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await ready(page); return sheet(page); };
    { const { page, q } = await go({ patch: P1 + want }); await toDuel(page); await win(page, { plays: [0] }); await ready(page); const a = await sheet(page); ok(a && !/brk/.test(a.rowCls) && a.btn === '洗這張 免費' && /免費洗一張 ✓/.test(a.deal), '先給他洗：' + (a && a.row + '｜' + a.deal)); ok(okBox(a), box(a));
      const a2 = await re(page, q); ok(a2 && a2.row === a.row, '重新整理一樣'); const p = await pt(page, '.tl-w .tl-wb'); await page.touchscreen.tap(p.x, p.y); await sleep(1350); const b = await sheet(page); ok(b && /洗好了/.test(b.w1), '洗好：' + (b && b.w1)); await sleep(1300); const c = await sheet(page); ok(c && /brk/.test(c.rowCls) && /》壞了$/.test(c.w1), '一秒後：' + (c && c.w1)); ok(okBox(c), box(c)); const d = await re(page, q); ok(d && d.row === c.row, '重新整理：' + (d && d.w1)); await page.context().close(); }
    { const { page } = await go({ patch: P1 }); await toDuel(page); await win(page, { plays: [0] }); await ready(page); const a = await sheet(page); ok(a && /brk/.test(a.rowCls), '平常：壞了的先 ' + (a && a.w1)); await page.context().close(); }
    // 壞掉的存檔（洗過哪幾張不是陣列）：照樣開得起來
    { const { page, q } = await go({ patch: 'r.cond.c[r.bag[1]].h=2;' }); await toDuel(page); await win(page); await ready(page); await run(page, () => { const s = JSON.parse(localStorage.dipGameLab_v1); s.run.tally.washed = { a: 1 }; window.__seed = JSON.stringify(s); }); const raw = await run(page, () => window.__seed); await page.addInitScript(r => { if (!sessionStorage.__k) { sessionStorage.__k = 1; localStorage.dipGameLab_v1 = r; } }, raw); const s = await re(page, q); ok(s && /洗這張/.test(s.btn || ''), '洗過的紀錄是壞的：照樣開 ' + (s && s.btn)); const p = await pt(page, '.tl-w .tl-wb'); await page.touchscreen.tap(p.x, p.y); await sleep(1500); const b = await sheet(page), g = await run(page, () => window.__lab.run.tally.washed); ok(b && /洗好了/.test(b.w1) && Array.isArray(g) && g.length === 1, '照樣洗得好 ' + (b && b.w1) + ' ' + JSON.stringify(g)); await page.context().close(); }
  });
  await T(21, w, h, async (go, ok) => {
    // 版面：很長的片名（後面那幾個字完整）、最後一列離黑鈕、畫面變高變矮、泡泡寬度、共多少
    const LONG = "var L=Object.keys(C.cards).filter(function(i){var c=C.cards[i];return !c.tier&&c.album.length>40&&r.bag.indexOf(i)<0;}).sort(function(a,b){return C.cards[b].album.length-C.cards[a].album.length;}); ", put = i => `(function(){var o=r.bag[${i}],n=L.shift(); r.bag[${i}]=n; r.cond.c[n]=Object.assign({},r.cond.c[o]||{k:0,w:0}); r.cond.c[n].h=2; delete r.cond.c[o];})();`;
    const m = page => run(page, () => { const g = document.createRange(), ce = document.querySelector('.tl-w .tl-ce'), ct = document.querySelector('.tl-w .tl-ct'), f = document.querySelector('.foot').getBoundingClientRect(), sh = document.querySelector('.lb-sheet.tally').getBoundingClientRect(); if (!ce) return null; g.selectNodeContents(ce); const R = [...g.getClientRects()], btn = document.querySelector('.tl-wb'), r = ce.getBoundingClientRect(); return { lines: new Set(R.map(x => Math.round(x.top))).size, cut: ce.scrollWidth > ce.clientWidth + 1, ell: ct && ct.scrollWidth > ct.clientWidth + 1, over: btn ? Math.round(r.right - btn.getBoundingClientRect().left) : Math.round(r.right - sh.right), tx: ce.textContent, bot: Math.round(f.top - r.bottom) }; });
    const okL = x => x && x.lines === 1 && !x.cut && x.ell && x.over <= 0 && x.bot > 0;
    for (const [nm, P] of [['一張', LONG + put(1)], ['三張', LONG + put(1) + put(2) + put(3)]]) {
      const { page } = await go({ patch: P }); await toDuel(page); await win(page); await ready(page); const s = await sheet(page), a = await m(page); ok(okL(a), `長片名 ${nm}「${a && a.tx}」${JSON.stringify(a)}`); ok(okBox(s), box(s));
      if (nm === '一張') { const p = await pt(page, '.tl-w .tl-wb'); await page.touchscreen.tap(p.x, p.y); await sleep(1300); const b = await m(page); ok(okL(b) && b.tx === '洗好了', '洗好了 ' + JSON.stringify(b)); }
      // 畫面變矮再變回來（網址列收放）
      const k0 = s.pk, at = async y => { await page.setViewportSize({ width: w, height: y }); await sleep(900); return sheet(page); };
      if (h - 70 >= 548) { const t = await at(h - 70); ok(t && !t.cut.length && t.goIn && t.sc <= 1, '變矮 70：' + (t && (t.cut.join('、') || '沒有被切'))); }
      else { const t = await at(h + 70); ok(okBox(t), '變高 70：' + (t && box(t))); }        // 375×548 已經是最矮的：先變高再變回來
      const u = await at(h); ok(okBox(u) && Math.abs(u.pk - k0) <= 6, `變回來：探頭 ${k0}→${u && u.pk}`);
      if (nm === '三張' && h < 560) { const t = await at(h - 70), r = await run(page, () => { const e = document.querySelector('.lb-sheet.tally'), f = e.querySelector('.foot').getBoundingClientRect(); e.scrollTop = 9999; const q = e.querySelector('.tl-wb').getBoundingClientRect(); return [q.bottom <= f.top + 1, f.bottom <= innerHeight + 1, getComputedStyle(e).overflowY !== 'hidden']; }); ok(t && r.every(Boolean), '比最矮還矮：捲得到洗片那顆、黑鈕還在 ' + r); } await page.context().close();
    }
    { const { page } = await go({ patch: LONG + "(function(){var o=r.bag[0],n=L.shift(); r.bag[0]=n; r.cond.c[n]={h:1,k:0,w:0}; delete r.cond.c[o];})();" }); await toDuel(page); await win(page, { plays: [0] }); await ready(page); const a = await m(page), s = await sheet(page); ok(okL(a) && a.tx === '壞了', '壞了 ' + JSON.stringify(a)); ok(okBox(s), box(s)); await page.context().close(); }
    // 最後一列離黑鈕至少 8 px（沒有三張探頭的那幾種）
    { const { page } = await go({ patch: 'r.cond.c[r.bag[1]].h=2;' }); await toDuel(page); await noLoot(page); await win(page); await ready(page); const s = await sheet(page); ok(s && s.gap >= 8, `回店裡那種：最後一列離黑鈕 ${s && s.gap}`); await page.context().close(); }
    { const { page } = await go({ pos: 5, patch: SET4 + 'r.cond.c[r.bag[1]].h=2; r.cond.c[r.bag[2]].h=1;' }); await toDuel(page); await win(page); await ready(page); const s = await sheet(page); ok(s && s.gap >= 7.5 && /tl-w/.test(s.last), `傳說、有洗片：最後一列離黑鈕 ${s && s.gap}`); ok(okBox(s), box(s));
      // 藏家那句兩行（他要送名盤＝這一頁先不說，下一頁翻名盤時才講）：泡泡照最長那一行縮
      ok(!s.say, '這一頁他先不說話 ' + s.say); await next(page); await page.waitForSelector('.lb-sheet.gv [data-a=keep]', { timeout: 6000 }).catch(() => {}); await sleep(1700);
      const b = await run(page, () => { const e = [...document.querySelectorAll('.ds-say:not(.owner)')].pop(), g = document.createRange(); g.selectNodeContents(e); const R = [...g.getClientRects()].filter(x => x.width > 1), l = Math.min(...R.map(x => x.left)), r = Math.max(...R.map(x => x.right)), q = e.getBoundingClientRect(); return { lines: new Set(R.map(x => Math.round(x.top))).size, slack: Math.round(q.right - r), left: Math.round(l - q.left) }; }); ok(b.lines >= 2 && b.slack - b.left <= 6, '泡泡右邊沒有空一塊 ' + JSON.stringify(b)); await page.context().close(); }
    { const { page } = await go({ money: 3000 }); await toDuel(page); await win(page); await ready(page); const s = await sheet(page); ok(s && (s.tot === '共 $4,500'), '共多少 ' + (s && s.tot)); await page.context().close(); }
    // 高螢幕：上面空一大塊就放大
    const gapOf = page => run(page, () => { const e = document.querySelector('.lb-sheet.tally'), f = e.querySelector('.foot').getBoundingClientRect().top, l = [...e.children].filter(x => !x.matches('.foot,.tl-sp') && x.offsetHeight).pop().getBoundingClientRect().bottom; return Math.round(f - l); });
    { const { page } = await go({ pos: 5, patch: SET4 }); await toDuel(page); await win(page); await ready(page); const s = await gapOf(page); ok(s >= 8 && s <= 60, `傳說：黑鈕上面空 ${s}`); await page.context().close(); }
  });
  await T(22, w, h, async (go, ok) => {
    // 店裡的箱子、封面用哪一張、王牌已經有了、配件只有一件
    { const { page } = await go({}); await toDuel(page); await win(page); await ready(page); const s0 = await sheet(page); const pts = await run(page, () => { const c = document.querySelector('canvas'), b = c.getBoundingClientRect(), p = document.querySelector('#panel').getBoundingClientRect().top; const L = []; for (let y = b.top + 20; y < p - 10; y += 26) for (let x = b.left + 12; x < b.right - 8; x += 30) L.push([x, y]); return L; });
      let said = null; for (const p of pts) { await page.touchscreen.tap(...p); const t = await run(page, () => [...document.querySelectorAll('.ds-say')].map(e => e.textContent).join('/')); if (/打完再翻/.test(t)) { said = [p, t]; break; } } const s1 = await sheet(page); ok(!said && s1 && s1.say === s0.say, `店景點了 ${pts.length} 處：${said ? '老闆講了「' + said[1] + '」' : '只有他那句'}`); await page.context().close(); }
    { const { page } = await go({ pos: 5, patch: SET4 + 'r.set[1].s=r.bag[7]; r.set[1].b=r.bag[6]; r.set[3].b=r.bag[6];' }); await toDuel(page); await win(page); await ready(page); const b = await run(page, () => { const r = window.__lab.run, c = [...document.querySelectorAll('.tl-b5 .c')].map(x => x.querySelector('.lb-cv').getAttribute('data-cid')); return [c[1] === r.bag[7], c[3] === r.bag[3]]; }); ok(b[0] && b[1], '看穿他的那格用那一手的唱片、別的照舊 ' + b); await page.context().close(); }
    { const { page } = await go({ patch: '' }); await toDuel(page); await win(page, { rows: [{ pId: 'X0', toE: 7 }, { pId: 'X1', kind: 'mirrorWin', bluff: 0, toE: 2 }], run: 'd.log.forEach(function(x){ if(x.pId==="X0") x.pId=r.bag[4]; if(x.pId==="X1") x.pId=r.bag[5]; });' }); await ready(page); const g = await run(page, () => { const r = window.__lab.run, x = r.set[r.set.length - 1]; return [x.b === r.bag[4] || x.c === r.bag[4], x.c, x.b || null]; }); ok(g[0], '歌單記得最漂亮那一手是哪一張 ' + g); await page.context().close(); }
    // 破紀錄的黑章不蓋到標題（從第 10 位中繼點開始、第一場就打贏＝標題最長的那句）
    for (const rn of [2, 12]) { const { page } = await go({ pos: 10, patch: 'r.set=[]; r.cpFrom=10; r.farBefore=10;' }); await toDuel(page); await win(page); await ready(page); if (rn > 2) await run(page, rn => { const h = document.querySelector('.tl-bt h3'); h.innerHTML = '<span>第 ' + rn + ' 輪，</span><span>五位都打贏了</span>'; }, rn); await sleep(300);
      const z = await run(page, () => { const b = document.querySelector('.tl-bt .tl-rec'), q = b && b.getBoundingClientRect(); return [b && b.textContent, Math.round(Math.max(...[...document.querySelectorAll('.tl-bt h3 span')].map(e => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(); return a.bottom > q.top + 1 && a.top < q.bottom - 1 ? a.right - q.left : -99; })))]; }); const s = await sheet(page); ok(z[0] === '破紀錄！' && z[1] <= 0 && okBox(s), `第 ${rn} 輪的標題不碰到黑章 ${z} ${box(s)}`); await page.context().close(); }
    // 「看穿他」放看穿的那一手（不是最漂亮那一手）；那格貼了「最漂亮」＝封面是最漂亮那張、小詞換成講得通的
    { const { page } = await go({ pos: 5, patch: SET4 + 'r.set.forEach(function(x){ x.w="ok"; x.v=1; });' }); await toDuel(page); await win(page, { rows: [{ pId: 'X0', toE: 2 }, { pId: 'X1', bluff: 0, toE: 9 }, { pId: 'X2', bluff: 0, toE: 1 }], run: 'd.log.forEach(function(x){ if(/^X/.test(x.pId)) x.pId=r.bag[4 + +x.pId[1]]; });' }); await ready(page);
      const g = await run(page, () => { const r = window.__lab.run, x = r.set[r.set.length - 1], c = [...document.querySelectorAll('.tl-b5 .c')].pop(); return [x.w, x.s === r.bag[4], x.b === r.bag[5], x.w2 || '', c.classList.contains('top'), c.querySelector('.lb-cv').getAttribute('data-cid') === r.bag[5], c.querySelector('small').textContent]; });
      ok(g[0] === 'read' && g[1] && g[2] && g[4] && g[5] && g[3] && g[6] !== '看穿他', '最漂亮那格：封面、小詞講同一手 ' + g); await page.context().close(); }
    for (const [own, wash] of [[0, 0], [1, 0], [1, 1]]) { const { page } = await go({ pos: 5, all30: !!own, patch: SET4 + (wash ? 'r.xp=13; r.cond.c[r.bag[1]].h=2;' : '') }); await toDuel(page); await win(page); await ready(page); const s = await sheet(page); ok(s && (own ? /^掀開他的木箱/.test(s.go) && !!s.xp && s.say.includes('早就有了') : /^收下他的名盤/.test(s.go)), `三十張名盤${own ? '都有了：直接掀木箱、他說「' + (s && s.say) + '」' : '還沒收齊：' + (s && s.go)}`); ok(okBox(s), box(s)); if (own) { const g = await run(page, () => { const e = document.querySelector('.lb-sheet.tally'), f = e.querySelector('.foot').getBoundingClientRect().top, L = [...e.children].filter(x => !x.matches('.foot,.tl-sp') && x.offsetHeight).map(x => x.getBoundingClientRect()); return Math.round(f - L.pop().bottom); }); ok(!wash || /升到/.test(s.xp || ''), '有洗片列、又升級：經驗那一列還在 ' + s.xp); ok(g >= 8 && g <= 72, `${wash ? '有' : '沒有'}洗片列：黑鈕上面空 ${g}`); } await page.context().close(); }
  });
  await T(23, w, h, async (go, ok) => {
    // 從結算過來的領獎頁：三張全翻開之後 1.5 秒內，真手指按到「不收」「配件」不算；「收這張」不擋
    const up = page => page.waitForFunction(() => { const L = window.DipLabLoot.state(); return L && L.flipped.length >= 3 && L.flipped.every(Boolean); }, null, { timeout: 6000 }), st = page => run(page, () => [window.__lab.screen(), (window.__lab.run.pending || {}).type || null, window.__lab.run.bag.length, window.__lab.run.relics.length]);
    { const { page } = await go({}); await toDuel(page); await win(page); await ready(page); await next(page); await up(page); await sleep(260); const a = await st(page), p = await pt(page, '.lt-sheet [data-a=skip]'); for (let k = 0; k < 3; k++) { await page.touchscreen.tap(p.x, p.y); await sleep(330); } const b = await st(page); ok(String(a) === String(b), '剛翻開就連按三下「不收」：不算 ' + b); await sleep(1800); const p2 = await pt(page, '.lt-sheet [data-a=skip]'); await page.touchscreen.tap(p2.x, p2.y); await sleep(900); const c = await st(page); ok(c[1] !== 'reward' && c[2] === a[2], '過一下再按就算 ' + c); await page.context().close(); }
    { const { page } = await go({}); await toDuel(page); await win(page); await ready(page); await next(page); await up(page); await sleep(260); const a = await st(page), p = await pt(page, '.lt-sheet [data-pick]'); await page.touchscreen.tap(p.x, p.y); await sleep(900); const b = await st(page); ok(b[2] === a[2] + 1, '「收這張」不擋 ' + b); await page.context().close(); }
    // 配件那一頁只有一件＝不寫「挑一件」
    for (const n of [1, 2]) { const { page } = await go({ pos: 9, relics: ['dustcover'], patch: "r.want15={pos:r.pos,l:{k:'more'},r:{k:'gear',c:'clean'},pick:1,u:[],q:[null,null]};" }); await toDuel(page); await win(page); await ready(page); await run(page, n => { const p = window.__lab.run.pending; if (p && p.relics) { Object.keys(window.DipLabContent.relics).forEach(k => { if (p.relics.length < n && !p.relics.includes(k) && !window.__lab.run.relics.includes(k)) p.relics.push(k); }); p.relics = p.relics.slice(0, n); } }, n); const k = await run(page, () => ((window.__lab.run.pending || {}).relics || []).length); await next(page); await up(page); await sleep(400); await tapReady(page, '.lt-sheet [data-pick]', 4000); await sleep(1000); const t = await run(page, () => { const s = document.querySelector('.lt-sheet'); return s && [s.querySelector('h3').textContent, s.querySelectorAll('[data-r]').length]; }); ok(k === n && t && t[1] === n && (n > 1 ? t[0] === '配件也給你：挑一件' : t[0] === '配件也給你'), `配件 ${n} 件：${t}`); await page.context().close(); }
  });
  await T(24, w, h, async (go, ok) => {
    const cv = page => run(page, () => { const L = [...document.querySelectorAll('#panel .lb-cv')].filter(e => e.offsetParent); return [L.length, L.filter(e => !e.querySelector('img')).length, L.filter(e => e.querySelectorAll('img').length > 1 || (e.querySelector('img') && e.querySelector('.alt').nextElementSibling !== e.querySelector('img'))).length, document.querySelectorAll('[data-late]').length]; });
    { const { page, q } = await go({ pos: 5, patch: SET4 + 'var pl=Object.keys(C.cards).filter(function(k){ return C.cards[k].pool; }); r.set.forEach(function(x,i){ x.c=pl[40+i*7]; });' }); await toDuel(page); await win(page); await ready(page);
      let open; const gate = new Promise(z => { open = z; }); await page.route('**/cards-media.json*', async r => { await gate; await r.continue(); });
      await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await ready(page); await sleep(700); const a = await cv(page); await run(page, () => { window.__same = document.querySelector('#panel .lb-sheet.tally'); });
      open(); await page.waitForFunction(() => window.DipLabContent.mediaReady, null, { timeout: 15000 }); await sleep(600); const b = await cv(page), same = await run(page, () => window.__same === document.querySelector('#panel .lb-sheet.tally'));
      ok(a[0] >= 5 && a[1] >= 4 && b[0] === a[0] && !b[1] && !b[2] && !b[3] && same, `晚到：先空 ${a} → 補上 ${b}，同一頁 ${same}`); await page.context().close(); }
    for (const [k, sel] of [['tally', '#panel .lb-sheet.tally'], ['boss', '#panel .lb-sheet.tally'], ['end', '.lb-screen.end.e15']]) { const { page } = await go({ pos: 7 }, '&try=1'); await waitScreen(page, 'night'); await sleep(500);
      await page.route('**/cards-media.json*', async r => { await sleep(2500); await r.continue(); }); await jsClick(page, '.lb-try-chip'); await sleep(300); await jsClick(page, `.lb-try [data-t="s15:${k}"]`); await page.waitForSelector(sel, { timeout: 20000 }); await sleep(300);
      const z = await run(page, sel => { const L = [...document.querySelectorAll(sel + ' .lb-cv')]; return [window.DipLabContent.mediaReady, L.length, L.filter(e => e.querySelector('.alt') && e.hasAttribute('data-late')).length]; }, sel); ok(z[0] && z[1] >= 2 && !z[2], `試玩 ${k}：資料到了才開 ${z}`); await page.context().close(); }
  });
  await T(25, w, h, async (go, ok) => {
    const W1 = 'r.cond.c[r.bag[1]].h=2;', W2 = W1 + ' r.cond.c[r.bag[2]].h=1;';
    for (const [k, o] of [['洗一張', { patch: W1 }], ['洗兩張', { patch: W2 }], ['傳說洗兩張', { pos: 5, patch: SET4 + W2 }]]) {
      const { page } = await go(o); await toDuel(page); await win(page); await ready(page); const s = await sheet(page);
      const g = await run(page, () => { const e = document.querySelector('.tl-got'), b = e && e.querySelector('.lb-btn').getBoundingClientRect(), t = e && e.querySelector('b'), c = document.querySelector('.lb-sheet.tally .tl-st').getBoundingClientRect(); return e && { t: t.textContent, cut: t.scrollWidth > t.clientWidth + 1, h: Math.round(b.height), st: Math.round(c.left) }; });
      ok(g && /^拿到/.test(g.t) && !g.cut && g.h >= 30 && g.st >= 0, `${k}：${JSON.stringify(g)}`); ok(okBox(s), box(s));
      const p = await pt(page, '.tl-got .lb-btn'); await page.touchscreen.tap(p.x, p.y); await sleep(500); ok(await run(page, () => document.querySelector('.tl-got .lb-btn').disabled), k + '：按得到「穿上」'); await page.context().close();
    }
  });
}
await B.close();
const bad = results.filter(r => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} PASS`);
process.exit(bad.length ? 1 : 0);
