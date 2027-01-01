// game-lab/tests/e2e-v12-m.mjs：v12 M 線（市集、櫃檯、規則頁）端對端檢查。規格 SPEC.md S-03、S-08、S-09、S-10、S-13、S-14、S-15、S-16；筆記 NOTES-M。
//   一律新牌桌（?v9=1＝照 content），真手指（touchscreen.tap 打在看得到的那一點）；把 run 擺到某一場市集／某一位用 engine。
//   LAB_BASE=http://localhost:8765 node game-lab/tests/e2e-v12-m.mjs
//   環境變數：LAB_SIZES（預設 390x664,360x640）；V12M_ONLY＝只跑這幾項（例 1,2；整支超過 110 秒就分段跑：1,2,3 ／ 4,5 ／ 6,7 ／ 8,9）
//   1 S-03 同業調貨：老闆送的、櫃裡帶來的不在「賣唱片給他」那一頁；點一下＝選（錢、背包不動）、再按「賣 $n」才賣；買唱片一樣選了再付、買完那格寫「收進背包了」
//   2 S-09 算命翻完第一張停住（兩顆鈕）；「再翻一張」按了才出題、「不用了」不扣錢；挖寶慢慢翻＋有聲音＋金框那張寫好貨；唱片醫生付錢前寫效果、錢不夠也看得到；錄音室演兩秒；公關片、門票各一句
//   3 S-08 第一次進市集第二句（一個存檔一次）；每一攤名字下面寫會得到什麼；收攤寫剩幾個時段；聲望一半以下飲料攤亮；聲望不到六成又沒喝茶就收攤＝先問一聲
//   4 S-10 委託：老闆那句「點下面那條」等點＋那一條圈起來到第一次點它；六位第三句沒有「樂手」；泡泡寫找到了會怎樣；「交給老闆」底下寫退多少；挑之前先寫效果；點一下＝選、「就換這張」才算；退錢說一聲
//   5 S-13、S-14 櫃檯：一次挑好幾張、鈕寫「賣 3 張 $n」、至少留五張；老闆送的／帶來的單獨問；買配件先點再按；買不起＝灰的寫還差多少；拆開的盲選寫「收進背包了」；箱子標題底下「客人走了就換一排」
//   6 S-15 配件的說明：櫃檯、身上那排、小物攤、對決裡點圖示，都是「誰做什麼、扣誰」那一句（C.shop12.gear；數字對不對在 test/v12-m.test.mjs）、12 px、沒切字；?v9=0 照舊那一句
//   7 S-16 規則頁：六行照舊；底下一行一件、統一靠左、小標 2–3 字；還沒遇到的不寫（新帳號、第 1 位、第 2 位、有黃點、打完過一趟）；打贏回幾照試煉階級、跟引擎真的回的一樣；五種尺寸不捲；切磋與 ?v9=0 照舊
//   8 合併報告（MERGED 21、26、37、40）：第一次有小字那句與「簽名」的效果句換成新寫法；盲選封面晚到＝紙包抖著等、圖到了才撕；一開箱就先抓整排；「從哪裡開始？」每顆鈕寫會怎樣（張數、級數跟真的開出來的一樣）；430×932 真手指點箱子，店面下面沒有黑的一塊
//   10 連點兩下（真手指同一點隔 200 毫秒，v143 審查 money A、B、F、H、I）：付錢只付一次（特賣門票換成下一張更貴的、算命沒題庫、小物攤買完那顆變「回攤位」）、收攤先問的那一句不會被第二下按掉、
//      「下一位」底下滑出來的委託不會被當成「先留著」、櫃檯換主修那張單子不會直接成交；同一顆同一個價錢（門票加減）照樣連點
//   12 唱片醫生的重壓：剛打完那五位之間拿到的壓得下去（「這一輪新到的」），更早就有的不行（RULINGS 153）
//   11 市集配件滿三件（審查 money K、G、J、C、D）：先寫換來哪一件、舊的賣多少，點一件＝選、再按「賣這件」才算；市集與櫃檯「還差」同一個數；倉庫那格寫的跟給的一樣；飲料買不起也寫會怎樣；福袋拆開重新整理停在福袋那頁
//   13 v143 試玩（RULINGS 168 起）：攤位格「$n 起」＝真的最低價、不花錢的攤寫「不花錢」；福袋／倉庫／店裡唱盤拿完吐司一句；算命第二題有「上一步」、答完阿姨接你那句；唱片醫生先寫能做幾件、做完一件寫剩幾件、那一排不跳回最左邊
//   9 清單比畫面長、下一排整排藏在下面：背包、賣給老闆寫「下面還有 n 張」，捲到底收掉（RULINGS 143）
import { launch, newPage, SIZES as SIZES0, record, results, sleep, Q, waitScreen, seededContinue, hitPoint, noScroll, duelReady, openTitle, seedRun, jsClick, tapHot } from './e2e-lib.mjs';

const SIZES = process.env.LAB_SIZES ? SIZES0 : [[390, 664], [360, 640]];
const ONLY = (process.env.V12M_ONLY || '').split(',').filter(Boolean).map(Number);
const run = n => !ONLY.length || ONLY.includes(n);
const ev = (p, f, a) => p.evaluate(f, a);

async function open(browser, w, h, o = {}) {
  const { ctx, page } = await newPage(browser, w, h, { v9: '1' });
  await page.addInitScript(() => {
    window.__toasts = []; window.__snd = []; const t0 = performance.now();
    const T = setInterval(() => { const F = window.DipLabFx; if (!F || F.__w || !F.sfx) return; F.__w = 1; clearInterval(T); const f = F.sfx; F.sfx = function (n) { window.__snd.push([Math.round(performance.now() - t0), n]); return f.apply(this, arguments); }; }, 20);
    const go = () => new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('lb-toast')) window.__toasts.push(n.textContent); }))).observe(document.documentElement, { childList: true, subtree: true });
    if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go);
  });
  await seededContinue(page, Object.assign({ ace: 'hall', idx: 0, autoNext: false, v7: '1', v9: '1', seen: Object.assign({ apexPick: true, mkMoons: true }, o.seen) }, o.seed || {}), Q(o.q || ''));   // 不帶 &fast=1：泡泡等點、演出照真的速度
  await waitScreen(page, 'night'); await sleep(500);
  return { ctx, page };
}
// 擺到「打完第 after 位」那一場市集；tiles／free 指定這一場擺哪幾攤，extra＝背包多塞幾張一般唱片
async function market(page, after, o = {}) {
  await ev(page, o => {
    const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent;
    E.jumpTo(r, C, o.after + 1); Object.assign(r, o.run || {});
    if (o.seeds) { r.seeds = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && r.bag.indexOf(id) < 0).slice(60, 60 + o.seeds); r.bag.push(...r.seeds); }   // 櫃裡帶來的
    if (o.extra) r.bag.push(...Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && r.bag.indexOf(id) < 0).slice(30, 30 + o.extra));
    E.stallSession(r, C); const p = r.pending;
    if (o.tiles) { p.free = (o.free || p.free || []).slice(); p.tiles = o.tiles.concat(p.free); }
    if (o.first != null) p.first = o.first;
    if (o.left != null) p.left = o.left;
    window.__lab.money(o.money == null ? 20000 : o.money); window.__lab.go('night');
  }, Object.assign({ after }, o));
  await page.waitForSelector('.st-mk .st-mt', { timeout: 15000 }); await sleep(450);
}
async function tap(page, sel) { const p = await hitPoint(page, sel); if (!p) throw new Error('點不到 ' + sel); await page.touchscreen.tap(p.x, p.y); await sleep(260); }
async function enter(page, k) {
  for (let p = null, n = 0, i = 0; i < 40 && n < 8; i++) { const t = await page.evaluate(k => { const e = document.querySelector(`.st-mt[data-k=${k}]`); return e ? Math.round(e.getBoundingClientRect().top) : null; }, k); n = t != null && t === p ? n + 1 : 0; p = t; await sleep(70); }   // 直接跳進市集，版面還在定位：停住了再點
  for (let i = 0; i < 4; i++) { await tap(page, `.st-mt[data-k=${k}]`); if (await page.waitForSelector(`.lb-sheet.stall.st-k-${k}`, { timeout: 2500 }).then(() => true, () => false)) { await sleep(500); return; } }
  throw new Error('進不去 ' + k);
}
const S = page => ev(page, () => { const r = window.__lab.run, p = r.pending || {}; return { money: r.money, bag: r.bag.slice(), left: p.left, n: (p.cur || {}).n, kind: (p.cur || {}).kind, hp: r.hp }; });
const body = page => ev(page, () => { const s = document.querySelector('.lb-sheet.stall'); return s ? s.innerText.replace(/\s+/g, ' ') : ''; });
// 面板裡 12 px 以下的字、跑出畫面的鈕
const audit = page => ev(page, () => {
  const s = document.querySelector('.lb-sheet.stall') || document.querySelector('.st-mk'), bad = [];
  s.querySelectorAll('*').forEach(x => { const b = x.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || x.closest('[aria-hidden=true],.st-lxs')) return; const own = [...x.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()); if (own && parseFloat(getComputedStyle(x).fontSize) < 12) bad.push('小字 ' + x.textContent.trim().slice(0, 12)); });
  s.querySelectorAll('.st-foot button').forEach(x => { const b = x.getBoundingClientRect(); if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.height < 40) bad.push('鈕 ' + x.textContent); });
  return bad;
});

const browser = await launch(); const t0 = Date.now();
for (const [w, h] of SIZES) {
  const sz = w + 'x' + h;
  // ---------------------------------------------------------------- 1 同業調貨
  if (run(1)) {
    const { ctx, page } = await open(browser, w, h);
    try {
      await market(page, 10, { tiles: ['trade', 'dig', 'snack'], extra: 4, seeds: 2, money: 9000, left: 4, first: false });
      await enter(page, 'trade');
      const a = await S(page), want = await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; return { gift: r.bag.filter(id => E.isGift(r, C, id)).length, seed: r.bag.filter(id => E.isSeed(r, C, id)).length, ok: r.bag.filter(id => !E.isGift(r, C, id) && !E.isSeed(r, C, id)) }; });
      await tap(page, '.lb-sheet.stall .st-pk');
      const b = await S(page), on = await ev(page, () => [document.querySelectorAll('.lb-sheet.stall .st-pk.on').length, document.querySelector('.st-pay').textContent]);
      record(1, sz, b.money === a.money && b.bag.length === a.bag.length && on[0] === 1 && /^買 \$[\d,]+$/.test(on[1]), `買：點一下＝選（錢 ${a.money}→${b.money}、背包 ${a.bag.length}→${b.bag.length}），底下寫「${on[1]}」`);
      const id = await ev(page, () => document.querySelector('.lb-sheet.stall .st-pk.on').getAttribute('data-pk'));
      await tap(page, '.st-pay'); await sleep(700);
      const c = await S(page), had = await ev(page, id => { const x = document.querySelector(`.lb-sheet.stall [data-pk="${id}"]`); return x ? x.innerText.replace(/\s+/g, ' ') : ''; }, id);
      const pr = await ev(page, id => window.DipLabEngine.priceOf(window.DipLabContent, id), id);
      record(1, sz, a.money - c.money === pr && c.bag.includes(id) && a.left - c.left === 1 && /收進背包了/.test(had), `再按一次才付：−$${a.money - c.money}（標價 ${pr}）、月亮 ${a.left}→${c.left}、那一格「${had.slice(-6)}」`);
      await tap(page, '.lb-sheet.stall [data-a=sell]'); await sleep(300);
      const list = await ev(page, () => [...document.querySelectorAll('.lb-sheet.stall [data-pk]')].map(x => x.getAttribute('data-pk')));
      const bad = await ev(page, ids => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; return ids.filter(id => E.isGift(r, C, id) || E.isSeed(r, C, id)); }, list);
      const tx = await body(page);
      record(1, sz, want.gift > 0 && want.seed > 0 && bad.length === 0 && list.length === want.ok.length + 1 && !/交還/.test(tx), `賣唱片給他：背包有送的 ${want.gift}、帶來的 ${want.seed} 張，清單 ${list.length} 張一張都沒有列；沒有「交還老闆」`);
      const d = await S(page); await tap(page, `.lb-sheet.stall [data-pk="${list[0]}"]`); await tap(page, `.lb-sheet.stall [data-pk="${list[1]}"]`);
      const e = await S(page), lab = await ev(page, () => document.querySelector('.st-pay').textContent), sum = await ev(page, ids => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; return ids.reduce((n, id) => n + E.sellCore(r, C, id).earn, 0); }, list.slice(0, 2));
      record(1, sz, e.money === d.money && e.bag.length === d.bag.length && lab.replace(/[^\d]/g, '') === '2' + sum, `點兩張＝選（錢、背包都沒動），鈕寫「${lab}」（引擎算 $${sum}）`);
      record(1, sz, !(await audit(page)).length && await noScroll(page), '賣唱片那一頁：字 ≥12 px、鈕都在畫面裡、不用捲整頁' + JSON.stringify(await audit(page)));
      await tap(page, '.st-pay'); await sleep(700);
      const f = await S(page), ts = await ev(page, () => window.__toasts.slice(-2));
      record(1, sz, f.money === d.money + sum && f.bag.length === d.bag.length - 2 && !f.bag.includes(list[0]) && ts.some(t => /賣掉 2 張/.test(t)), `再按一次才賣：+$${f.money - d.money}、背包 ${d.bag.length}→${f.bag.length}、吐司「${ts[ts.length - 1]}」`);
      record(1, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(1, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  // ---------------------------------------------------------------- 2 要付錢的每一頁
  if (run(2)) {
    const { ctx, page } = await open(browser, w, h);
    try {
      await market(page, 10, { tiles: ['fortune', 'dig', 'doctor', 'gig', 'promo'], free: ['studio'], money: 6000, left: 6, first: false });
      const m0 = (await S(page)).money;
      await enter(page, 'fortune');
      if (await ev(page, () => !!document.querySelector('.lb-sheet.stall [data-mo]'))) { await tap(page, '.lb-sheet.stall [data-mo]'); }
      await sleep(1500);
      const a = await S(page), btn = await ev(page, () => [...document.querySelectorAll('.lb-sheet.stall .st-foot button')].map(x => x.textContent));
      record(2, sz, a.n === 1 && a.money === m0 && btn.join('|') === '不用了|再翻一張（$1,000）', `算命翻完第一張停住：鈕「${btn.join('」「')}」、沒扣錢`);
      await tap(page, '.st-pay'); await sleep(300);
      const q1 = await ev(page, () => document.querySelectorAll('.lb-sheet.stall [data-mo]').length), b = await S(page);
      await tap(page, '.lb-sheet.stall .st-foot [data-a=back]'); await sleep(300);
      const c = await S(page), back = await ev(page, () => [document.querySelectorAll('.lb-sheet.stall [data-mo]').length, !!document.querySelector('.st-pay')]);
      record(2, sz, q1 > 1 && b.money === m0 && c.money === m0 && c.n === 1 && back[0] === 0 && back[1], `按了才出題（${q1} 個選項）；「不用了」＝回到停住那一頁、沒扣錢`);
      await tap(page, '.st-pay'); await sleep(250); await tap(page, '.lb-sheet.stall [data-mo]'); await sleep(1500);
      const d = await S(page), omen = await ev(page, () => document.querySelector('.st-fx').textContent);
      record(2, sz, d.n === 2 && m0 - d.money === 1000 && /凶籤/.test(omen), `答完才翻、−$${m0 - d.money}；第三張之前寫「${omen}」`);
      await tap(page, '.lb-sheet.stall .st-foot [data-a=back]'); await sleep(700);
      // 挖寶
      await enter(page, 'dig');
      const g = await ev(page, () => { const c = window.__lab.run.pending.cur, t = [...document.querySelectorAll('.lb-sheet.stall .st-tag.gd')].map(x => x.textContent); return { gold: c.gold ? c.cards.indexOf(c.gold) : -1, t }; });
      record(2, sz, g.gold < 0 ? g.t.length === 0 : g.t.join() === '好貨', `挖寶：金框那張寫「${g.t.join()}」（第 ${g.gold} 張）`);
      await ev(page, () => { window.__snd.length = 0; }); const bag0 = (await S(page)).bag.length, di = Math.max(0, g.gold);
      await tap(page, `[data-dig="${di}"]`); const mid = await body(page); await sleep(2000);
      const sn = await ev(page, () => window.__snd.map(x => x[1])), ts = await ev(page, () => window.__snd.map(x => x[0])), got = await body(page), bag1 = (await S(page)).bag.length;
      const fi = sn.indexOf('flip'), last = g.gold < 0 ? 'pop' : 'ding';
      record(2, sz, bag1 === bag0 + 1 && fi > 0 && ts[fi] - ts[0] >= 350 && sn.lastIndexOf(last) > fi && !/收進背包了/.test(mid) && /收進背包了/.test(got), `翻開：聲音 ${sn.join('→')}（按下去到翻開 ${ts[fi] - ts[0]} 毫秒）、背包 ${bag0}→${bag1}、停半拍才寫「收進背包了」`);
      await tap(page, '.lb-sheet.stall [data-a^=noted]'); await sleep(600);
      // 錄音室：演出兩秒、樂歷條往前
      await tap(page, '.st-mt[data-k=studio]'); await sleep(350);
      const st = await ev(page, () => { const x = document.querySelector('.lb-sheet.stall .st-rec'); return x ? { on: x.classList.contains('on'), av: !!x.querySelector('.av *'), mic: !!x.querySelector('.mic *'), nt: x.querySelectorAll('.nt i').length } : null; });
      await sleep(2200); const rc = await body(page);
      record(2, sz, !!st && st.on && st.av && st.mic && st.nt >= 3 && /錄了一段 demo，樂歷 \+15/.test(rc), `錄音室：小人對著麥克風、音符 ${st && st.nt} 個；演完「${(rc.match(/錄了一段.*?\d+/) || [''])[0]}」`);
      await tap(page, '.lb-sheet.stall [data-a^=noted]'); await sleep(600);
      // 門票、公關片各一句
      await enter(page, 'gig'); const gg = await body(page); await tap(page, '.lb-sheet.stall .st-foot [data-a=back]'); await sleep(500);
      await enter(page, 'promo'); const pp = await body(page), promoA = await audit(page); await tap(page, '.lb-sheet.stall .st-foot [data-a=back]'); await sleep(500);
      record(2, sz, /聽現場長樂歷/.test(gg) && /收進唱片櫃/.test(pp) && !promoA.length, '門票、公關片各寫一句做什麼用 ' + promoA.join());
      // 唱片醫生：一張帶「首版」籤、一張聽膩（有片況＝有雜音的那級，照這一趟的等級表算：v15 的 3 是 VG+，沒有雜音，不會排第一張）；錢剩 $500＝付不起也看得到會怎樣
      await ev(page, () => { const r = window.__lab.run, C = window.DipLabContent, b = r.bag.filter(id => !C.cards[id].tier); if (r.cond) r.cond.c[b[0]] = { h: r.cond.k.grades.find(g => g.k === 'VG').at, w: 0 }; else { r.wear = r.wear || {}; r.wear[b[0]] = { n: 1, g: 2 }; } r.tag = r.tag || {}; r.tag[b[2]] = 'first'; r.fresh = [b[2], b[3]]; window.__lab.money(500); });
      await enter(page, 'doctor');
      const seen = [];
      const cnd = await ev(page, () => window.DipLabCond.on(window.__lab.run));
      for (const k of cnd ? ['mint', 'press'] : ['wash', 'mint', 'press']) { await tap(page, `[data-do=${k}]`); seen.push(await ev(page, () => [(document.querySelector('.lb-sheet.stall .st-fx') || {}).textContent || '', document.querySelector('.st-pay').disabled, document.querySelector('.st-pay').textContent])); }
      const dm = await S(page), fx = await ev(page, () => window.DipLabEngine.v8Cfg ? 1 : 1);
      record(2, sz, fx && dm.money === 500 && seen.some(x => /被剋少扣 3，剋中少扣 2/.test(x[0])) && (!cnd || /VG → NEW/.test(seen[0][0])) && seen.every(x => x[0].length > 4 && x[1] === true), `醫生（只剩 $500）三件事都寫會怎樣、付錢那顆是灰的：${seen.map(x => x[0] + '｜' + x[2]).join(' ／ ')}`);
      await ev(page, () => { window.__lab.money(9000); }); await tap(page, '.lb-sheet.stall .st-foot [data-a=back]'); await sleep(500); await enter(page, 'doctor');
      const fr = await ev(page, () => window.__lab.run.pending.cur.fresh[0]); await tap(page, `[data-doc="${fr}"]`); await tap(page, '[data-do=press]');
      const ax = await ev(page, () => [...document.querySelectorAll('.lb-sheet.stall [data-axp]')].map(x => x.textContent)); await tap(page, '.lb-sheet.stall [data-axp]:not([disabled])');
      const p1 = await S(page), pay = await ev(page, () => document.querySelector('.st-pay').textContent), dA = await audit(page);
      await tap(page, '.st-pay'); await sleep(900); const p2 = await S(page);
      record(2, sz, ax.length === 3 && ax.every(t => /^(經典|冷門|硬蕊) /.test(t)) && p1.money === 9000 && /重壓 \$2,000/.test(pay) && p2.money === 7000 && !dA.length, `重壓：先挑哪一種（${ax.join('、')}）→「${pay}」→ 按了才 −$${p1.money - p2.money} ${dA.join()}`);
      // 飲料攤三杯：點一杯＝選（錢不動、按了才付）；說明照意思換行（「底氣」跟「+1」不拆成兩行）
      await tap(page, '.lb-sheet.stall .st-foot [data-a=back]').catch(() => {}); await sleep(400);
      await market(page, 10, { tiles: ['snack', 'dig', 'gear'], run: { hp: 6 }, left: 4, first: false, money: 9000 }); await enter(page, 'snack');
      await tap(page, '[data-pk=coffee]'); const m1 = await S(page);
      const cup = await ev(page, () => { const s = document.querySelector('.lb-sheet.stall'), V = window.DipLabContent, D = (window.__lab.run.pending.cur.drinks || []), W = V.waveC.ui, F = (k, o) => String((W[k] || '')).replace(/\{(\w+)\}/g, (m, x) => o[x]), nz = t => t.replace(/\s+/g, '');
        const t = k => (s.querySelector(`[data-pk=${k}] small`) || {}).textContent || '', d = k => D.find(x => x.kind === k) || {};
        return { n: s.querySelectorAll('.st-cup3').length, same: nz(t('coffee')) === nz(F('mkCoffeeHint', { n: d('coffee').n, d: d('coffee').def })) && nz(t('sorghum')) === nz(F('mkSorghumHint', { n: d('sorghum').n, a: d('sorghum').atk, pen: d('sorghum').pen })), t: t('sorghum'),
          split: [...s.querySelectorAll('.st-cup3 .ph12')].filter(x => x.getBoundingClientRect().height > 20).map(x => x.textContent), ph: s.querySelectorAll('.st-cup3 .ph12').length, pay: document.querySelector('.st-pay').textContent, over: s.scrollHeight - s.clientHeight }; });
      record(2, sz, cup.n === 3 && cup.same && cup.ph >= 5 && !cup.split.length && m1.money === 9000 && /\$1,500/.test(cup.pay) && cup.over <= 1 && !(await audit(page)).length, `三杯：點一杯＝選、「${cup.pay}」；「${cup.t}」照意思換行（拆開的 ${cup.split.join('、') || '沒有'}）、不捲`);
      record(2, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(2, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  // ---------------------------------------------------------------- 3 第一次進市集
  if (run(3)) {
    const { ctx, page } = await open(browser, w, h, { seen: { mkMoons: false } });
    try {
      await market(page, 5, { money: 3400, run: { hp: 5 } });
      const say = () => ev(page, () => [...document.querySelectorAll('.ds-say.owner')].map(x => x.textContent.replace(/\n/g, '')).join('|'));
      await page.waitForFunction(() => !!document.querySelector('.ds-say.owner.wait'), null, { timeout: 6000 }).catch(() => {}); const s1 = await say(); await sleep(800);
      await page.touchscreen.tap(w * .24, h * .12); await page.waitForFunction(() => /月亮/.test((document.querySelector('.ds-say.owner') || {}).textContent || ''), null, { timeout: 4000 }).catch(() => {});
      const s2 = await say(), n = await ev(page, () => [window.__lab.run.pending.slots, window.DipLabContent.waveC.stall.fair.slotCash]);
      await sleep(2500); const s3 = await say();
      record(3, sz, /慢慢逛/.test(s1) && s2 === `三個月亮逛三攤。沒逛完的，一個換 $${n[1]}。` && n[0] === 3 && s3 === s2, `先「${s1}」，點掉後「${s2}」（時段 ${n[0]}、一個 $${n[1]}）；等點，不會自己收`);
      const t = await ev(page, () => [...document.querySelectorAll('.st-mt')].map(x => ({ k: x.getAttribute('data-k'), g: (x.querySelector('.get') || {}).textContent, hot: x.classList.contains('hot9'), cut: [...x.querySelectorAll('.nm,.get,.pr')].some(y => y.scrollWidth > y.clientWidth + 1) })));
      const tea = await ev(page, () => { const r = window.__lab.run; return Math.min(window.DipLabContent.waveC.stall.fair.drinks.tea.hp, r.maxHp - r.hp); }), sn = t.find(x => x.k === 'snack');
      record(3, sz, t.every(x => x.g && !x.cut) && sn.g === '聲望 +' + tea && sn.hot && t.filter(x => x.hot).length === 1, `每一攤寫會得到什麼：${t.map(x => x.k + '「' + x.g + '」').join('、')}；聲望 5 飲料攤亮`);
      const lv = await ev(page, () => document.querySelector('.st-mleave').textContent);
      record(3, sz, lv === `收攤回店（剩 3 個時段，+$${n[1] * 3}）`, `收攤鈕「${lv}」`);
      record(3, sz, !(await audit(page)).length && await noScroll(page), '攤位格：字 ≥12 px、不用捲 ' + JSON.stringify(await audit(page)));
      await sleep(700); await tap(page, '.st-mleave'); if (!(await ev(page, () => !!document.querySelector('.st-ask')))) await tap(page, '.st-mleave'); await sleep(300);
      const ask = await ev(page, () => (document.querySelector('.st-ask') || {}).innerText || '');
      const left0 = (await S(page)).left; await tap(page, '[data-a=leaveTea]'); await page.waitForSelector('.lb-sheet.stall.st-k-snack', { timeout: 4000 }); await sleep(500);
      record(3, sz, /聲望 5\/\d+，先喝杯茶/.test(ask) && left0 === 3, `聲望不到六成就收攤＝先問「${ask.split('\n')[0]}」；「去喝茶」＝進飲料攤`);
      await tap(page, '.lb-sheet.stall .st-cup'); await sleep(900); const hp = (await S(page)).hp;
      record(3, sz, hp === 5 + tea, `喝了聲望 5→${hp}`);
      // 第二趟（同一個存檔）不再講
      await market(page, 5, { money: 3400, run: { hp: 14 } }); await sleep(1500);
      await page.touchscreen.tap(w * .24, h * .12); await sleep(1500); const s4 = await say();
      record(3, sz, !/月亮/.test(s4), '這句一個存檔只講一次' + s4);
      record(3, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(3, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  // ---------------------------------------------------------------- 4 熟客委託
  if (run(4)) {
    const { ctx, page } = await open(browser, w, h, { seen: { v8blind: true }, q: '&crowd=1' });
    try {
      const A = await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; E.jumpTo(r, C, 7); r.pending = null; window.__lab.money(20000); const a = E.askView(r, C); window.__lab.go('night'); return a && { who: a.who, name: a.name, id: a.id, k: a.k, tag: a.tagZh, ini: a.ini, st: a.state }; });
      await page.waitForFunction(() => !!document.querySelector('.ds-say.v8s'), null, { timeout: 15000 }).catch(() => {});
      const s0 = await ev(page, () => [(document.querySelector('.ds-say.v8s') || {}).textContent || '', !!document.querySelector('.v8ask.ring12'), !!document.querySelector('.v8askw.cmp')]);
      await sleep(3200); const s1 = await ev(page, () => (document.querySelector('.ds-say.v8s') || {}).textContent || '');
      record(4, sz, A && A.st === 'open' && s0[0] === '熟客託我找一張，點下面那' + (s0[2] ? '格' : '條') + '。' && s1 === s0[0] && s0[1], `第一次有委託：老闆「${s0[0]}」等點（3 秒後還在）、那一條圈起來 ${s0[1]}`);
      await tap(page, '[data-a=v8ask]');
      const pop = () => ev(page, () => { const p = document.querySelector('.v8pop'); return p ? [p.querySelector('.tx').textContent, (p.querySelector('.wy12') || {}).textContent || '', !!document.querySelector('.v8ask.ring12')] : ['', '', null]; });
      const p1 = await pop(); await tap(page, '.v8pop .tx'); await tap(page, '.v8pop .tx'); const p3 = await pop();
      const inis = await ev(page, () => window.DipLabContent.shop12.ask.ini), old = await ev(page, () => window.DipLabContent.v8.ui.askBy);
      record(4, sz, p1[2] === false && p1[1] === `找到交給老闆：退錢，再挑一張換成${A.tag}。限這一輪。` && p3[0] === inis[A.who].replace('{ini}', A.ini), `點那一條＝圈收掉；泡泡下面寫「${p1[1]}」；第三段「${p3[0]}」`);
      record(4, sz, Object.keys(old).every(k => inis[k] && inis[k].includes('「{ini}」') && !/樂手/.test(inis[k])) && Object.keys(old).every(k => /樂手/.test(old[k].ini)), '六位熟客第三句都拿掉「樂手」（C.v8.ui 那一份＝?v9=0 的字，沒動）');
      // 主線試玩：他剛說在哪一箱，卡還開著就去點那一箱＝收掉、直接開那一箱（原本那一下只收卡，要點第二次）；點櫃檯也一樣（v143）；點唱盤台（一點就開打）＝只收卡
      const bin = await ev(page, () => window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).bin);
      await tapHot(page, "h => h.id === 'deck'"); await sleep(700); const k0 = await ev(page, () => [!!document.querySelector('.v8pop'), window.__lab.screen()]); await tap(page, '[data-a=v8ask]');
      await tapHot(page, "h => h.id === 'counter'"); await page.waitForSelector('.ec-drawer', { timeout: 4000 }).catch(() => {}); await sleep(500); const k1 = await ev(page, () => [!!document.querySelector('.v8pop'), !!document.querySelector('.ec-drawer')]); await ev(page, () => window.DipLabEcon.close()); await sleep(500);
      await tap(page, '[data-a=v8ask]'); const k2 = await ev(page, () => !!document.querySelector('.v8pop')); await tapHot(page, `h => h.id === 'bin:${bin}'`); await page.waitForSelector('.ec-drawer', { timeout: 4000 }).catch(() => {}); await sleep(500);
      const k3 = await ev(page, b => [!!document.querySelector('.v8pop'), !!document.querySelector('.ec-drawer'), ((document.querySelector('.ec-drawer') || {}).innerText || '').includes(window.DipLabContent.bins[b].name || window.DipLabContent.bins[b].zh)], bin);
      record(4, sz, !k0[0] && k0[1] === 'night' && !k1[0] && k1[1] && k2 && !k3[0] && k3[1] && k3[2], `卡開著點唱盤台＝只收卡、不開打 ${JSON.stringify(k0)}；點櫃檯＝一下就開 ${JSON.stringify(k1)}；點他說的那一箱（${bin}）＝一下就開 ${JSON.stringify(k3)}`);
      await tap(page, '.ec-drawer [data-a=close]'); await sleep(700);
      // 買到（引擎買，畫面走細條）；背包裡一張先掛另一種籤
      const B = await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent, a = E.askView(r, C), o = r.bag.filter(x => !C.cards[x].tier); r.tag = r.tag || {}; r.tag[o[1]] = a.k === 'first' ? 'mint' : 'first'; const q = E.choose(r, C, { type: 'buy', key: a.onShelf || a.bin, cardId: a.id }), v = E.askView(r, C); window.__lab.go('night'); return { ok: q.ok, st: v.state, paid: v.paid, other: o[1], swap: v.swap, money: r.money, fx: v.k === 'sign' ? C.shop12.tag.sign : E.v8TagInfo(r, C, v.k, { plain: true }).fx }; });   // 簽名：新牌桌的寫法（MERGED 21）
      await sleep(900); const bar = await ev(page, () => document.querySelector('.v8ask .tx').textContent); await tap(page, '[data-a=v8ask]');
      await page.waitForSelector('.ec-drawer .ec-ask', { timeout: 6000 }); await sleep(500);
      const g = await ev(page, () => { const t = q => (document.querySelector('.ec-drawer ' + q) || {}).innerText || ''; return { give: t('[data-a=askGive]').replace(/\n/g, ''), keep: t('[data-a=askKeep]').replace(/\n/g, ''), fx: t('.ec-fx12') }; });
      const mt = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
      record(4, sz, B.ok && B.st === 'got' && /^找到[^，]+要的唱片了(，點這裡交。)?$/.test(bar) && bar.startsWith(`找到${A.name}要的唱片了`) && g.give === `交給老闆退你 $${mt(B.paid)}，挑一張換成${A.tag}` && g.keep === '先留著收進背包，委託就結束' && g.fx.includes(B.fx), `買到：細條「${bar}」→「${g.give}」「${g.keep}」、效果「${g.fx}」`);
      await tap(page, '.ec-drawer [data-a=askGive]'); await sleep(400);
      const pick = async id => { await ev(page, id => document.querySelector(`.ec-drawer [data-a=apick][data-cid="${id}"]`).scrollIntoView({ block: 'nearest' }), id); await sleep(120); await tap(page, `.ec-drawer [data-a=apick][data-cid="${id}"]`); };
      const st = () => ev(page, () => { const r = window.__lab.run; return { ask: r.ask.state, tag: JSON.stringify(r.tag || {}), money: r.money, go: document.querySelector('.ec-drawer [data-a=ago]') && [document.querySelector('.ec-drawer [data-a=ago]').textContent, document.querySelector('.ec-drawer [data-a=ago]').disabled], line: (document.querySelector('.ec-drawer .ec-askl') || {}).innerText || '', fx: (document.querySelector('.ec-drawer .ec-fx12') || {}).innerText || '' }; });
      const c0 = await st(), plain = B.swap.find(x => x !== B.other); await pick(plain); const c1 = await st(); await pick(B.other); const c2 = await st();
      record(4, sz, c0.go[1] && c0.fx.includes(B.fx) && c1.ask === 'got' && c1.tag === c0.tag && c1.money === c0.money && c1.go[0] === '就換這張' && !c1.go[1] && /會消失/.test(c2.line), `挑之前先寫「${c0.fx}」；點一張＝選（委託、籤、錢都沒動）；挑到有籤的寫「${c2.line.split('\n')[0]}」`);
      await tap(page, '.ec-drawer [data-a=aback]'); const bk = await ev(page, () => !!document.querySelector('.ec-drawer [data-a=askKeep]')); await tap(page, '.ec-drawer [data-a=askGive]'); await sleep(350); await pick(plain); await tap(page, '.ec-drawer [data-a=ago]'); await sleep(600);
      const d = await ev(page, id => { const r = window.__lab.run; return { ask: r.ask.state, k: (r.tag || {})[id], money: r.money, t: window.__toasts.slice(-1)[0] }; }, plain);
      record(4, sz, bk && d.ask === 'done' && d.k === A.k && d.money === B.money + B.paid && d.t.startsWith(`${A.name}把 $${mt(B.paid)} 還你。`), `「上一步」回到交不交那頁；按「就換這張」才換：錢 +$${d.money - B.money}、吐司「${(d.t || '').replace('\n', ' ')}」`);
      record(4, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(4, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  // ---------------------------------------------------------------- 5 櫃檯、箱子
  if (run(5)) {
    const { ctx, page } = await open(browser, w, h, { seen: { v8blind: true, v8ask: true, lotHint: true, lotAll: true, aceSwap: true, unlockHint: true } });
    try {
      const K = await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; E.jumpTo(r, C, 8); r.pending = null; const ex = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && r.bag.indexOf(id) < 0); r.seeds = [ex[60]]; r.bag.push(ex[60], ...ex.slice(30, 34)); window.__lab.money(20000); window.__lab.go('night'); const q = id => E.sellQuote(r, C, id); return { gift: r.bag.filter(id => E.isGift(r, C, id)), seed: r.seeds.slice(), plain: r.bag.filter(id => { const x = q(id); return x.ok && !x.reclaim; }), earn: Object.fromEntries(r.bag.map(id => [id, q(id).earn | 0])), min: E.bagKeep(r), bag: r.bag.length, bin: Object.keys(r.shop.bins).find(k => k !== 'feature' && k !== 'new' && r.shop.bins[k].length > 1) }; });
      const op = async (f, a) => { await ev(page, ([f, a]) => { window.DipLabEcon[f](a); }, [f, a]); await page.waitForSelector('.ec-drawer .ec-hd', { timeout: 9000 }); await sleep(650); };
      const shut = async () => { await ev(page, () => window.DipLabEcon.close()); await sleep(500); };
      const D = () => ev(page, () => { const t = q => (document.querySelector('.ec-drawer ' + q) || {}).innerText || '', g = document.querySelector('.ec-drawer [data-a=cgo]'), r = window.__lab.run; return { picks: window.DipLabEcon.debug().picks, go: g ? g.innerText : '', off: g ? g.disabled : null, note: t('.ec-cnote'), line: t('.ec-cl'), bag: r.bag.length, money: r.money, toast: window.__toasts.slice(-1)[0] || '' }; });
      const cp = async id => { await ev(page, id => document.querySelector(`.ec-drawer [data-a=cpick][data-cid="${id}"]`).scrollIntoView({ block: 'nearest' }), id); await sleep(100); await tap(page, `.ec-drawer [data-a=cpick][data-cid="${id}"]`); };
      await op('openCounterSell'); const three = K.plain.slice(0, 3), sum = three.reduce((n, id) => n + K.earn[id], 0), mt = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
      for (const id of three) await cp(id); const a = await D();
      record(5, sz, a.picks.join() === three.join() && a.go === `賣 3 張 $${mt(sum)}` && a.bag === K.bag && a.money === 20000, `賣給老闆：點三張＝選（背包、錢都沒動），鈕寫「${a.go}」`);
      await cp(K.gift[0]); const b = await D(); await cp(three[0]); const b2 = await D();
      record(5, sz, b.picks.join() === K.gift[0] && b.go === '交還老闆' && /沒有錢，這一趟拿不回來/.test(b.line) && b2.picks.join() === three.join() && b2.go === a.go, `老闆送的那張單獨問：「${b.go}」「${b.line.replace(/\n/g, ' ')}」；再點要賣的＝先前勾好的 ${b2.picks.length} 張都放回來（v143；不會一起送走、同一張不會算兩次）、鈕「${b2.go}」`);
      await tap(page, '.ec-drawer [data-a=cgo]'); await sleep(600); const c = await D();
      record(5, sz, c.bag === K.bag - 3 && c.money === 20000 + sum && c.toast === `賣掉 3 張，+$${mt(sum)}` && c.picks.length === 0, `再按一次才賣：背包 ${K.bag}→${c.bag}、+$${c.money - 20000}、吐司「${c.toast}」`);
      // 至少留幾張（舊的一趟 5、片況的一趟 8；引擎 bagKeep）：把背包擺成「多兩張」→ 第三張點不起來、上面寫原因
      await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; r.gifts = []; r.seeds = []; r.bag = r.bag.filter(id => !C.cards[id].tier).slice(0, 5); const ex = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && r.bag.indexOf(id) < 0); while (r.bag.length < E.bagKeep(r) + 2) r.bag.push(ex[80 + r.bag.length]); if (r.cond) E.fixLineup(r, C); }); await shut(); await op('openCounterSell');
      const all = await ev(page, () => [...document.querySelectorAll('.ec-drawer [data-a=cpick]:not([disabled])')].map(x => x.dataset.cid)); for (const id of all.slice(0, 3)) await cp(id); const m = await D();
      record(5, sz, m.picks.length === 2 && new RegExp('至少留 ' + K.min + ' 張').test(m.note), `背包 ${K.min + 2} 張只能挑 2 張；第三張不選、寫「${m.note}」`); await shut();
      // 配件：先點、再按
      const R0 = await ev(page, () => ({ money: window.__lab.run.money, n: window.__lab.run.relics.length })); await op('openRelicShop');
      const r0 = await ev(page, () => { const b = document.querySelector('.ec-drawer [data-a=rbuy]'); return [b.innerText, b.disabled]; }); await tap(page, '.ec-drawer [data-a=rpick]');
      const r1 = await ev(page, () => { const b = document.querySelector('.ec-drawer [data-a=rbuy]'), r = window.__lab.run; return [b.innerText, b.disabled, r.money, r.relics.length]; }); await tap(page, '.ec-drawer [data-a=rbuy]'); await sleep(600); const r2 = await ev(page, () => [window.__lab.run.money, window.__lab.run.relics.length]);
      record(5, sz, r0[0] === '先點一件' && r0[1] && /^買 \$[\d,]+$/.test(r1[0]) && !r1[1] && r1[2] === R0.money && r1[3] === R0.n && r2[1] === R0.n + 1 && r2[0] < R0.money, `配件：「${r0[0]}」→ 點一件＝選、「${r1[0]}」→ 再按才付（−$${R0.money - r2[0]}）`); await shut();
      // 買不起、背包有得賣（v143）：這顆可以按＝直接過去櫃檯「賣給老闆」；沒得賣＝灰的一行字（不是黑塊）、寫還差多少
      await ev(page, () => window.__lab.money(100)); await op('openBin', K.bin);
      const poor = () => ev(page, () => { const b = document.querySelector('.ec-drawer .ec-buy'), c = getComputedStyle(b), r = window.__lab.run, id = document.querySelector('.ec-drawer .ec-one .ec-cv').dataset.cid; return { a: b.dataset.a, t: b.innerText.replace(/\n/g, ' '), off: b.disabled, bg: c.backgroundColor, op: c.opacity, cutB: b.scrollWidth > b.clientWidth + 1, price: window.DipLabEngine.priceOf(window.DipLabContent, id), rot: (document.querySelector('.ec-drawer .ec-rot') || {}).innerText || '', cut: [...document.querySelectorAll('.ec-drawer .ec-ttl2 > *')].some(x => x.scrollWidth > x.clientWidth + 1) }; });
      const g0 = await poor(); await shut(); await ev(page, () => { const r = window.__lab.run; r._keepBag = r.bag.slice(); r.bag = r.bag.slice(0, 5); }); await op('openBin', K.bin); const n0 = await poor(); await shut();
      record(5, sz, n0.off && n0.op === '1' && n0.bg === 'rgb(236, 236, 236)' && n0.t.startsWith(`還差 $${mt(n0.price - 100)}`) && n0.rot === '客人走了就換一排' && !n0.cut, `買不起又沒得賣：「${n0.t}」灰底；標題底下「${n0.rot}」沒切字`);
      await ev(page, () => { const r = window.__lab.run; r.bag = r._keepBag; delete r._keepBag; window.__lab.go('night'); }); await sleep(500);
      { const h = await ev(page, k => { const r = window.__lab.stage.hotRect('bin:' + k); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, K.bin); await page.touchscreen.tap(h.x, h.y); await page.waitForSelector('.ec-drawer [data-a=sellgo]', { timeout: 9000 }).catch(() => {}); await sleep(700);
        await tap(page, '.ec-drawer [data-a=sellgo]'); const ok = await page.waitForFunction(() => document.querySelectorAll('.ec-drawer [data-a=cpick]').length > 0, null, { timeout: 9000 }).then(() => true, () => false);
        record(5, sz, g0.a === 'sellgo' && !g0.off && !g0.cutB && g0.t === `去櫃檯賣唱片 $${mt(g0.price)}・還差 $${mt(g0.price - 100)}` && ok, `買不起、有得賣：「${g0.t}」按下去＝走到櫃檯、開「賣給老闆」（${ok}）`); }
      await shut(); await ev(page, () => window.__lab.money(20000)); await op('openBin', 'new');
      const bl = await ev(page, () => { const b = document.querySelector('.ec-drawer [data-a=blind]'); return b ? b.innerText.replace(/\n/g, ' ') : ''; }); await tap(page, '.ec-drawer [data-a=blind]'); await sleep(2600);
      const got = await ev(page, () => { const b = document.querySelector('.ec-drawer .ec-buy'); return b ? b.innerText : ''; });
      record(5, sz, bl === '買下拆開 一包一張' && got === '收進背包了', `盲選：「${bl}」→ 拆開那張寫「${got}」`);
      record(5, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(5, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  // ---------------------------------------------------------------- 6 配件的說明
  if (run(6)) {
    const nsp = t => String(t || '').replace(/\s+/g, '');
    const small = (page, sel) => ev(page, s => [...document.querySelectorAll(s)].filter(e => e.textContent.trim() && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1 || parseFloat(getComputedStyle(e).fontSize) < 12)).map(e => e.textContent.trim().slice(0, 14) + ' ' + getComputedStyle(e).fontSize), sel);
    const { ctx, page } = await open(browser, w, h, { seen: { v8blind: true, v8ask: true, tip_gearDebuff: true, tip_draftRelic: true } });
    try {
      const G = await ev(page, () => window.DipLabContent.shop12.gear);
      await ev(page, () => { const r = window.__lab.run; window.DipLabEngine.jumpTo(r, window.DipLabContent, 8); r.pending = null; r.relics = ['cleaner', 'monitor']; r.shop.relics = ['preamp', 'cabinet', 'gauge']; window.__lab.money(20000); window.__lab.go('night'); }); await sleep(800);
      await ev(page, () => { window.DipLabEcon.openRelicShop(); }); await page.waitForSelector('.ec-drawer .ec-tx small', { timeout: 9000 }); await sleep(600);
      const c = await ev(page, () => [...document.querySelectorAll('.ec-drawer .ec-tx small')].map(e => e.innerText)), c0 = await small(page, '.ec-drawer .ec-tx b,.ec-drawer .ec-tx small');
      record(6, sz, ['preamp', 'cabinet', 'gauge'].every((id, i) => nsp(c[i]).startsWith(nsp(G[id]))) && !c0.length, `櫃檯三件：「${c.map(nsp).join('」「')}」；切字／小字 ${JSON.stringify(c0)}`);
      await ev(page, () => window.DipLabEcon.close()); await sleep(500); await tap(page, '[data-a=relics]'); await page.waitForSelector('.lb-sheet.relics .ds', { timeout: 5000 }); await sleep(350);
      const m = await ev(page, () => [...document.querySelectorAll('.lb-sheet.relics .lb-relic')].map(e => [e.querySelector('.nm').innerText, e.querySelector('.ds').innerText])), m0 = await small(page, '.lb-sheet.relics .nm,.lb-sheet.relics .ds');
      record(6, sz, m[0][0].trim() === '唱片清潔液' && nsp(m[0][1]) === nsp(G.cleaner) && nsp(m[1][1]).startsWith(nsp(G.monitor)) && !m0.length, `身上那排：${m.map(x => nsp(x[0]) + '「' + nsp(x[1]) + '」').join('、')}；切字／小字 ${JSON.stringify(m0)}`);
      await tap(page, '.lb-sheet.relics [data-a=close]'); await tap(page, '[data-a=go]'); const ok = await duelReady(page, 30000); await sleep(900);
      await tap(page, '.dl [data-relic=monitor]'); await sleep(250); const d = await ev(page, () => (document.querySelector('.dl') || {}).innerText || '');
      record(6, sz, ok && nsp(d).includes(nsp(G.monitor)), `對決裡點監聽喇叭：「${G.monitor}」 ${nsp(d).includes(nsp(G.monitor))}`);
      record(6, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(6, sz, false, '中斷：' + e.message); }
    await ctx.close();
    const o = await newPage(browser, w, h, { v9: '0' });
    try {
      await seededContinue(o.page, { ace: 'hall', idx: 0, autoNext: false, v7: '1', v9: '0', relics: ['cleaner', 'dustcover'], seen: { apexPick: true } }, Q('')); await waitScreen(o.page, 'night'); await sleep(500);
      await tap(o.page, '[data-a=relics]'); await o.page.waitForSelector('.lb-sheet.relics .ds', { timeout: 5000 }); await sleep(350);
      const q = await ev(o.page, () => { const C = window.DipLabContent, T = C.v7.relics.text; return { tx: [...document.querySelectorAll('.lb-sheet.relics .ds')].map(e => e.innerText), want: window.__lab.run.relics.map(k => (T[k] && T[k].desc) || C.relics[k].desc), v9: !!window.__lab.run.v9 }; });
      record(6, sz, !q.v9 && q.want.length >= 1 && q.want.length === q.tx.length && q.want.every((t, i) => nsp(q.tx[i]).startsWith(nsp(t))), `?v9=0 照舊：「${q.tx.map(nsp).join('」「')}」`);
    } catch (e) { record(6, sz, false, '中斷：' + e.message); }
    await o.ctx.close();
  }
  // ---------------------------------------------------------------- 7 規則頁
  if (run(7)) {
    const open7 = async page => { await tap(page, '#top [data-a=help]'); await page.waitForSelector('.lb-help .lb-rules', { timeout: 6000 }); await sleep(350); };
    const shut7 = async page => { await tap(page, '.lb-modal [data-x]'); await sleep(350); };
    const read = page => ev(page, () => {
      const m = document.querySelector('.lb-help'), rows = [...m.querySelectorAll('.rx12 .r')], C = window.DipLabContent, L = [...m.querySelectorAll('ol.rl li > div')].map(x => x.textContent);
      return { keys: rows.map(e => e.getAttribute('data-rx')).join(), tx: Object.fromEntries(rows.map(e => [e.getAttribute('data-rx'), e.querySelector('span').textContent])), k: rows.map(e => e.querySelector('b').textContent),
        left: [new Set(rows.map(e => Math.round(e.querySelector('b').getBoundingClientRect().left))).size, new Set(rows.map(e => Math.round(e.querySelector('span').getBoundingClientRect().left))).size],
        small: [...m.querySelectorAll('.rx12 *,.rl *,.rwhy')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && !e.closest('[aria-hidden]') && parseFloat(getComputedStyle(e).fontSize) < 12).length,
        six: L.length === 6 && L.slice(0, 5).join('|') === C.rules.lines.slice(0, 5).join('|') && L[5].startsWith('提示會暗示他這手的打算，但有些人會唬你。') && L[5].endsWith(C.rules.end.open), why: (m.querySelector('.rwhy') || {}).textContent === C.rules.why,
        sc: [document.querySelector('.lb-modal'), ...document.querySelectorAll('.lb-modal *')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1).length, bottom: Math.round(m.querySelector('.mfoot').getBoundingClientRect().bottom), chips: m.querySelectorAll('.lb-learned span').length };
    });
    const good = r => r.six && r.why && r.sc === 0 && r.bottom <= h && r.small === 0 && r.left[0] <= 1 && r.left[1] <= 1 && r.k.every(t => t.length >= 2 && t.length <= 3) && r.chips === 0;
    const n0 = await newPage(browser, w, h, { v9: '1' });
    try {
      await openTitle(n0.page, Q('')); await open7(n0.page); const r = await read(n0.page);
      record(7, sz, good(r) && r.keys === 'open' && r.tx.open === '點一張打開，再按「出這張」。按 i 看唱片資訊。', `新帳號（標題頁）：只寫「${r.k.join()}」「${r.tx.open}」；六行與為什麼照舊 ${r.six && r.why}；底 ${r.bottom} ≤ ${h}`);
    } catch (e) { record(7, sz, false, '中斷：' + e.message); }
    await n0.ctx.close();
    const { ctx, page } = await open(browser, w, h, { seed: { cond: false } });   // 比的是「聽膩」那一行＝舊規則的一趟；片況那一行在 e2e-cond #9
    try {
      await ev(page, () => { window.__lab.save.learned = { L1: 1, L2: 1, L3: 1, L4: 1, L5: 1, L6: 1 }; });
      const at = async (pos, f) => { await ev(page, ([pos, f]) => { const r = window.__lab.run; r.pending = null; if (pos > 1) window.DipLabEngine.jumpTo(r, window.DipLabContent, pos); r.pending = null; (new Function('r', 's', f || ''))(r, window.__lab.save); window.__lab.go('night'); }, [pos, f]); await sleep(700); await open7(page); const r = await read(page); await shut7(page); return r; };
      const a = await at(1), b = await at(2, 'r.wear = {};'), c = await at(3, 'r.wear = {}; r.wear[r.bag[0]] = { g: 4, n: 0 };'), d = await at(8, "s.runs = [{ no: 1, reached: 9 }]; r.relics = ['cleaner']; r.tableSwap = 1;");
      record(7, sz, good(a) && a.keys === 'open,tags,deck,lose', `第一趟第 1 位：${a.k.join('、')}`);
      record(7, sz, good(b) && b.keys === 'open,tags,may,deck,heal,lose,atk,def', `打贏第 1 位之後：${b.k.join('、')}`);
      record(7, sz, good(c) && c.keys === 'open,tags,may,deck,wear,heal,lose,atk,def' && c.tx.wear.startsWith('出 5 次少 1 星'), `有黃點：多「聽膩」「${c.tx.wear}」`);
      record(7, sz, good(d) && d.keys === 'open,tags,may,deck,swap,wear,heal,lose,atk,def,relic' && d.tx.tags === '剋剋得到難剋差太多星平手比星數被剋你被扣' && d.tx.lose === '這一趟結束；老闆說情，一趟可重打一次。' && d.tx.relic === '自動生效，最多帶三件。', `打完過一趟（十一行全開）：${d.k.join('、')}；左緣對齊 ${d.left.join()}、捲 ${d.sc}、底 ${d.bottom} ≤ ${h}`);
      // 打贏回幾：試煉 0／12 兩種，規則頁寫的＝引擎真的回的（一般、達人、藏家）
      const heal = await ev(page, () => { const E = window.DipLabEngine, C = window.DipLabContent, o = {}; for (const tier of [0, 12]) o[tier] = [1, 4, 5].map(pos => { const r = JSON.parse(JSON.stringify(window.__lab.run)); r.pending = null; r.duel = null; r.tier = tier; E.jumpTo(r, C, pos); r.pending = null; r.maxHp = 99; r.hp = 20; const f = E.startFight(r, C, {}); f.duel.p.hp = 20; f.duel.e.hp = 0; f.duel.over = { win: true, by: 'ko' }; E.finishFight(r, C); return r.hp - 20; }); return o; });
      const t12 = await at(8, 'r.tier = 12;'), txt = (H, T) => H[0] ? T.startsWith(`打贏回 ${H[0]}，達人 ${H[1]}、藏家 ${H[2]}，`) : T.startsWith(`打贏達人回 ${H[1]}、藏家回 ${H[2]}，`);
      record(7, sz, txt(heal[0], d.tx.heal) && txt(heal[12], t12.tx.heal) && good(t12), `補聲望：「${d.tx.heal}」（引擎 ${heal[0].join('／')}）；試煉最高階「${t12.tx.heal}」（引擎 ${heal[12].join('／')}）`);
      record(7, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(7, sz, false, '中斷：' + e.message); }
    await ctx.close();
    const o = await newPage(browser, w, h, { v9: '0' });
    try {
      await seededContinue(o.page, { ace: 'hall', idx: 0, autoNext: false, v7: '1', v9: '0', seen: { apexPick: true } }, Q('')); await waitScreen(o.page, 'night'); await sleep(500); await open7(o.page);
      const q = await ev(o.page, () => { const m = document.querySelector('.lb-help'); return { rx: m.querySelectorAll('.rx12').length, foot: (m.querySelector('.rfoot') || {}).textContent || '', want: window.DipLabContent.rules.foot[0] }; });
      record(7, sz, q.rx === 0 && q.foot.includes(q.want), `?v9=0 照舊：頁尾「${q.foot.slice(0, 24)}…」、沒有新的那幾行`);
    } catch (e) { record(7, sz, false, '中斷：' + e.message); }
    await o.ctx.close();
  }
  // ---------------------------------------------------------------- 8 合併報告裡 M 線的四條
  if (run(8)) {
    const nsp = t => String(t || '').replace(/\s+/g, '');
    {
      const { ctx, page } = await open(browser, w, h, { seen: { v8blind: true, v8ask: true, tip_v8tag: false, firstLoot: true } });
      try {
        const T = await ev(page, () => ({ t: window.DipLabContent.shop12.tag, old: window.DipLabContent.v8.ui.fx.sign }));
        const P = await ev(page, () => { const r = window.__lab.run, C = window.DipLabContent; window.DipLabEngine.jumpTo(r, C, 9); r.pending = null; const B = r.shop.blind; B.packs[0].tag = 'sign'; window.__lab.money(20000); window.__lab.go('night'); return { urls: B.packs.map(x => C.cards[x.id].localCover || C.cards[x.id].coverUrl), bins: r.shop.bins.new.map(id => C.cards[id].localCover || C.cards[id].coverUrl) }; });
        await sleep(700); const asked = [], t0 = Date.now(), PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqPtfDwAEOgIHq0x6kQAAAABJRU5ErkJggg==', 'base64'); let gate = null; const gone = new Promise(r => { gate = r; });
        await ctx.route(u => P.urls.concat(P.bins).some(x => u.href === x || u.href.endsWith(x)), async rt => { const u = rt.request().url(); asked.push([Date.now() - t0, u]); if (P.urls.some(x => u.endsWith(x))) await gone; try { await rt.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PNG }); } catch (_) {} });
        await ev(page, () => { window.DipLabEcon.openBin('new'); }); await sleep(150); const early = asked.length; await page.waitForSelector('.ec-drawer [data-a=blind]', { timeout: 9000 }); await sleep(500);
        await tap(page, '.ec-drawer [data-a=blind]'); await sleep(250); const a = await ev(page, () => ({ d: window.DipLabEcon.debug(), w: !!document.querySelector('.ec-unwait') }));
        await sleep(300); gate(); await sleep(350); const b = await ev(page, () => { const i = document.querySelector('.ec-drawer .ec-cv img'); return { d: window.DipLabEcon.debug(), w: !!document.querySelector('.ec-unwait'), img: !!i && i.complete && i.naturalWidth > 0 }; });
        await sleep(1700); const c = await ev(page, () => ({ d: window.DipLabEcon.debug(), toast: window.__toasts.slice(-1)[0] || '' }));
        record(8, sz, early >= 2 && a.d.unw && a.d.unwait && a.w && b.d.unw && !b.d.unwait && !b.w && b.img && !c.d.unw, `盲選：開箱 0.15 秒就抓了 ${early} 張；封面晚到＝紙包抖著等（${a.d.unwait}）、到了才撕（圖已經在 ${b.img}）、撕完（${!c.d.unw}）`);
        record(8, sz, nsp(c.toast).includes(nsp('簽名：' + T.t.sign)) && !c.toast.includes(T.old), `簽名的效果句：「${c.toast.replace(/\n/g, ' ')}」`);
        await ev(page, () => window.DipLabEcon.close()); await sleep(500);
        await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; const f = E.startFight(r, C, {}); f.duel.e.hp = 0; f.duel.over = { win: true, by: 'ko' }; E.finishFight(r, C); const p = r.pending; p.tags = { [p.cards[0]]: 'mint' }; window.__lab.go('reward'); });
        await page.waitForFunction(() => { const T = window.DipLabTut; return !!(T && T.softOn && T.softOn('tip_v8tag')); }, null, { timeout: 15000 }); await sleep(300);
        const tip = await ev(page, () => { const b = document.querySelector('#tut .tut-bub'); return b ? ((b.querySelector('.tx') || b).textContent || '') : ''; });
        record(8, sz, nsp(tip) === nsp(await ev(page, () => window.DipLabEngine.condOn(window.__lab.run) ? window.DipLabContent.cond.tip.v8tag : '') || T.t.tip), `第一次看到封面角落有小字：老闆「${tip}」`);
        record(8, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
      } catch (e) { record(8, sz, false, '中斷：' + e.message); }
      await ctx.close();
    }
    {
      const { ctx, page } = await newPage(browser, w, h, { v9: '1' });
      try {
        await openTitle(page, Q('&fast=1')); await seedRun(page, { ace: 'hall', idx: 0, v7: '1', v9: '1' });
        await ev(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), C = window.DipLabContent; s.run = null; s.prologueDone = true; s.best = { far: 34, checkpoints: [10, 20], bestStreak: 3 }; s.runs = [{ seedKey: '20261105', runNo: 1, ace: 'hall', result: 'dead', reached: 34, bestStreak: 3, taken: 2, wins: 5 }]; s.v = 6; Object.values(C.aces).forEach(id => { s.shelf[id] = { at: '20261105#1', seen: true, own: true, src: 'boss' }; }); s.trial = { open: 1, pick: 1, best: {} }; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });
        await openTitle(page, Q('&fast=1')); const t0 = Date.now();
        while (Date.now() - t0 < 30000 && !(await page.$('.lb-sheet.st-cp [data-cp]'))) { if (await page.$('.lb-sheet.seeds [data-a=none]')) { await jsClick(page, '.lb-sheet.seeds [data-a=none]'); await sleep(300); continue; } if (await page.$('.lb-sheet.apxpick [data-a=ok]')) { await jsClick(page, '.lb-sheet.apxpick [data-a=ok]'); await sleep(300); continue; } await ev(page, () => { const p = document.querySelector('[data-a=push]'); if (p && p.offsetParent) { p.click(); return; } if (document.querySelector('.lb-dq .nx.on')) document.querySelector('.lb-dq').click(); }); await sleep(250); }
        await sleep(500); const m = await ev(page, () => { const s = document.querySelector('.lb-sheet.st-cp'), E = window.DipLabEngine, C = window.DipLabContent; return { b: [...s.querySelectorAll('[data-cp]')].map(b => [+b.dataset.cp, [...b.querySelectorAll('b,small')].map(x => x.textContent)]), note: s.querySelector('.st-cpn').textContent, sc: s.scrollHeight - s.clientHeight, plan: { 10: E.draftPlan(C, 10), 20: E.draftPlan(C, 20) }, boss: [10, 20].every(n => E.classAt(n) === 'boss'), T: C.shop12.start, over: [...s.querySelectorAll('small,b,p')].filter(x => x.scrollWidth > x.clientWidth + 1).length }; });
        const say = n => m.T.at.replace('{k}', m.plan[n].k).replace('{m}', m.plan[n].m);
        record(8, sz, m.boss && m.b.length === 3 && m.b[0][1][1] === m.T.first && m.b[1][1].slice(1).join() === say(10) && m.b[2][1].slice(1).join() === [say(20), m.T.shut].join() && m.note === m.T.note && m.sc <= 0 && !m.over, `「從哪裡開始？」：${m.b.map(x => x[1].join('｜')).join('；')}；「${m.note}」；捲 ${m.sc}`);
        await tap(page, '.lb-sheet.st-cp [data-cp="10"]'); await page.waitForSelector('.lb-sheet.st-draft [data-dpick]', { timeout: 10000 }); const d = await ev(page, () => { const r = window.__lab.run; return [r.cpFrom, r.pending.k, r.pending.m]; });
        record(8, sz, d.join() === [10, m.plan[10].k, m.plan[10].m].join(), `挑第 10 位：真的補 ${d[1]} 張、升 ${d[2]} 級`);
        record(8, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
      } catch (e) { record(8, sz, false, '中斷：' + e.message); }
      await ctx.close();
    }
    if (w === SIZES[0][0] && h === SIZES[0][1]) {   // 只在大手機才會空一塊（430×932）
      const { ctx, page } = await open(browser, 430, 932, {});
      try {
        await sleep(900); const top0 = await ev(page, () => Math.round(document.querySelector('#panel').getBoundingClientRect().top)), p = await ev(page, () => { const r = window.__lab.stage.hotRect('bin:tw'); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
        await page.touchscreen.tap(p.x, p.y); await sleep(220); const top1 = await ev(page, () => Math.round(document.querySelector('#panel').getBoundingClientRect().top)); await page.waitForSelector('.ec-drawer .ec-hd', { timeout: 9000 }); await sleep(800);
        const g = await ev(page, () => { const d = document.querySelector('.ec-drawer').getBoundingClientRect(), x = document.querySelector('.ds-floorx'), c = document.querySelector('.ds-canvas').getBoundingClientRect(), f = x && getComputedStyle(x).display !== 'none' ? x.getBoundingClientRect().bottom : 0; return Math.round(d.top - Math.max(c.bottom, f)); });
        record(8, '430x932', g <= 0 && Math.abs(top1 - top0) <= 2, `真手指點箱子：抽屜上面空 ${Math.max(0, g)} px、底下那塊沒有往上跳（${top0}→${top1}）`);
        // 有委託的時候底下那塊比較高，抽屜比較矮（交給老闆那一頁最矮）：一樣不空一條黑、鈕貼著底
        const gap = () => ev(page, () => { const D = document.querySelector('.ec-drawer'), d = D.getBoundingClientRect(), x = document.querySelector('.ds-floorx'), c = document.querySelector('.ds-canvas').getBoundingClientRect(), f = x && getComputedStyle(x).display !== 'none' ? x.getBoundingClientRect().bottom : 0, k = D.querySelector('.ec-foot'); return { g: Math.round(d.top - Math.max(c.bottom, f)), h: Math.round(d.height), foot: k ? Math.round(d.bottom - k.getBoundingClientRect().bottom) : null, over: D.scrollHeight - D.clientHeight }; });
        await tap(page, '.ec-drawer [data-a=close]'); await sleep(900);
        const ask = await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; for (let q = 6; q <= 12; q++) { E.jumpTo(r, C, q); if (r.pending) { r.pending = null; continue; } if (r.ask && r.ask.state === 'open') break; } window.__lab.money(20000); const A = E.askView(r, C); window.__lab.go('night'); return A && { id: A.id, bin: A.bin, st: A.state }; });
        await sleep(1500); await page.touchscreen.tap(p.x, p.y); await page.waitForSelector('.ec-drawer .ec-hd', { timeout: 9000 }); await sleep(1000); const g1 = await gap(); await tap(page, '.ec-drawer [data-a=close]'); await sleep(900);
        await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent, A = E.askView(r, C); E.choose(r, C, { type: 'buy', key: A.onShelf || A.bin, cardId: A.id }); window.__lab.go('night'); }); await sleep(1500);
        await tap(page, '[data-a=v8ask]'); await page.waitForSelector('.ec-drawer [data-a=askGive]', { timeout: 9000 }); await sleep(900); const g2 = await gap();
        record(8, '430x932', ask && g1.g <= 1 && g2.g <= 1 && g2.foot != null && g2.foot <= 24 && g1.over <= 1 && g2.over <= 1, `有委託：箱子抽屜（高 ${g1.h}）、交給老闆（高 ${g2.h}）上面空 ${g1.g}、${g2.g} px；鈕離底 ${g2.foot} px`);
      } catch (e) { record(8, '430x932', false, '中斷：' + e.message); }
      await ctx.close();
    }
  }
  if (run(9)) {   // 主線試玩：賣給老闆、背包兩張清單，下一排整排藏在下面看不出能捲
    const { ctx, page } = await open(browser, w, h, { seed: { pos: 4, idx: 3 } });
    try {
      const M = await ev(page, () => window.DipLabContent.shop12.econ.more), say = k => M.replace('{k}', k), got = [];
      for (const n of [8, 15, 20, 26]) {
        await ev(page, n => { const r = window.__lab.run, C = window.DipLabContent, pool = Object.keys(C.cards).filter(id => !C.cards[id].tier && !C.cards[id].pool && r.bag.indexOf(id) < 0); while (r.bag.length > n) r.bag.pop(); r.bag.push(...pool.slice(40, 40 + Math.max(0, n - r.bag.length))); }, n);
        await tap(page, '#panel [data-a=bag]'); await page.waitForSelector('.lb-sheet.float.bag', { timeout: 6000 }); await sleep(600);
        const B = () => ev(page, () => { const s = document.querySelector('.lb-sheet.float.bag'), b = s.getBoundingClientRect().bottom, m = s.querySelector('.lb-more12.on'), T = [...s.querySelectorAll('.lb-ct')].map(t => t.getBoundingClientRect()); return { hid: T.filter(r => r.top > b - 16).length, cut: T.some(r => r.top <= b - 16 && r.top + r.width > b + 4), tx: m ? m.textContent : '', fits: !m || m.firstChild.getBoundingClientRect().bottom <= b + 1 }; });
        const b0 = await B(); await ev(page, () => { document.querySelector('.lb-sheet.float.bag').scrollTop = 9999; }); await sleep(150); const b1 = await B(); await tap(page, '.lb-sheet.float.bag [data-a=close]'); await sleep(250);
        await ev(page, () => { window.DipLabEcon.openCounterSell(); }); await page.waitForSelector('.ec-drawer .ec-grid', { timeout: 6000 }); await sleep(800);
        const D = () => ev(page, () => { const g = document.querySelector('.ec-drawer .ec-grid'), b = g.getBoundingClientRect().bottom; return { hid: g.closest('.ec-drawer').classList.contains('ec-scroll') ? [...g.children].filter(t => { const q = t.getBoundingClientRect(); return window.__lab.run.cond ? q.bottom > b + 3 : q.top > b - 14; }).length : 0, tx: document.querySelector('.ec-drawer .ec-line.ec-cl').textContent.trim() }; });
        const d0 = await D(); await ev(page, () => { document.querySelector('.ec-drawer .ec-grid').scrollTop = 9999; }); await sleep(150); const d1 = await D(); await tap(page, '.ec-drawer .ec-x'); await sleep(500);
        got.push({ n, bag: b0, bagEnd: b1.tx, sell: d0, sellEnd: d1.tx, ok: b0.tx === (b0.hid && !b0.cut ? say(b0.hid) : '') && b0.fits && !b1.tx && d0.tx === (d0.hid ? say(d0.hid) : '') && !d1.tx });
      }
      record(9, sz, got.every(x => x.ok) && got.some(x => x.sell.hid) && !got[0].sell.tx && !got[0].bag.tx, '清單藏了一排就寫下面還有幾張、捲到底收掉：' + got.map(x => `${x.n} 張（背包「${x.bag.tx}」、賣「${x.sell.tx}」）`).join('；') + (got.every(x => x.ok) ? '' : ' ' + JSON.stringify(got.filter(x => !x.ok))));
      record(9, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(9, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  if (run(10)) {
    const { ctx, page } = await open(browser, w, h, { seen: { v8ask: true, tutFortune: true } });
    // 同一點按兩下：回傳第二下那一刻底下是哪一顆
    const twice = async (sel, gap = 200) => { const p = await hitPoint(page, sel); if (!p) throw new Error('點不到 ' + sel); await page.touchscreen.tap(p.x, p.y); await sleep(gap); const u = await ev(page, p => { const e = document.elementFromPoint(p.x, p.y), b = e && e.closest('button'); return b ? b.innerText.replace(/\s+/g, ' ').trim() : ''; }, p); await page.touchscreen.tap(p.x, p.y); await sleep(500); return u; };
    try {
      await market(page, 10, { tiles: ['market', 'gear', 'snack'], left: 3, first: false, money: 30000 });
      await enter(page, 'market'); await tap(page, '[data-tab="2"]'); const a0 = await S(page), p1 = await ev(page, () => window.DipLabEngine.gigPrice(window.__lab.run, window.DipLabContent, 1)), u1 = await twice('.st-pay'), a1 = await S(page);
      record(10, sz, a0.money - a1.money === p1 && /買 1 張/.test(u1), `特賣門票連點：${a0.money}→${a1.money}（一張 ${p1}），第二下底下是「${u1}」`);
      // v143：一次最多買到「還算樂歷的那幾張」（原本加號可以一直加，錢花了、樂歷不算）
      const room = () => ev(page, () => { const b = document.querySelector('[data-a=gigPlus]'); return { room: window.DipLabEngine.gigRoom(window.__lab.run, window.DipLabContent), n: +document.querySelector('.st-gn').textContent, off: b.disabled, t: (document.querySelector('.st-lx') || {}).textContent || '' }; });
      const c0 = await room(); record(10, sz, c0.room > 0 && c0.n === c0.room && c0.off && c0.t.includes(`今天還能算 ${c0.room} 張`), `門票：還能算 ${c0.room} 張、現在 ${c0.n} 張 → 加號按不下去；「${c0.t}」`);
      await ev(page, () => { window.__lab.run.bestStreak = 60; }); await sleep(700); await tap(page, '[data-tab="0"]'); await sleep(700); await tap(page, '[data-tab="2"]');
      await sleep(700); const g0 = await ev(page, () => document.querySelector('.st-gn').textContent); await twice('[data-a=gigPlus]', 180); const g1 = await ev(page, () => document.querySelector('.st-gn').textContent);
      record(10, sz, +g1 === +g0 + 2, `同一顆加號連點兩下＝加兩張（${g0}→${g1}）`);
      await sleep(700); await tap(page, '[data-a=done]'); await page.waitForSelector('.st-mk .st-mt', { timeout: 6000 }); await sleep(500);
      await enter(page, 'gear'); await tap(page, '.st-rrow[data-pk]'); const b0 = await S(page), r0 = await ev(page, () => window.__lab.run.relics.length), u2 = await twice('.st-pay'), b1 = await S(page), r1 = await ev(page, () => window.__lab.run.relics.length);
      record(10, sz, b0.money - b1.money === 3000 && r1 === r0 + 1 && b1.kind === 'gear' && await ev(page, () => !!document.querySelector('.lb-sheet.stall.st-k-gear')), `小物攤買配件連點：${b0.money}→${b1.money}、配件 ${r0}→${r1}，第二下底下是「${u2}」、還在這一攤（轉蛋還轉得到）`);
      await sleep(700); await tap(page, '[data-a=back]'); await page.waitForSelector('.st-mk [data-a=leave]', { timeout: 6000 }); await sleep(500);
      await ev(page, () => { const r = window.__lab.run; r.hp = 4; r.stats = r.stats || {}; r.stats.c = Object.assign({}, r.stats.c, { leave: 1 }); }); const l0 = await S(page), u3 = await twice('.st-mk [data-a=leave]'), l1 = await S(page), q3 = await ev(page, () => (document.querySelector('.st-ask p') || {}).textContent || '');
      record(10, sz, l1.left === l0.left && l1.money === l0.money && q3 === (await ev(page, () => window.DipLabContent.shop12.ui.teaAsk)).replace('{k}', l0.left).replace('{hp}', 4).replace('{max}', await ev(page, () => window.__lab.run.maxHp)), `「收攤」連點：還在問「${q3}」（第二下底下是「${u3}」），時段 ${l0.left}→${l1.left}`);
      // 委託：買到還沒決定，按「下一位」連點
      const info = await ev(page, () => {
        const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; r.pending = null; r.ask = null; r.hp = 14; let ok = null;
        for (let p = 4; p < 60 && !ok; p++) { if ((p - 1) % 5 === 0 || p % 5 === 0) continue; E.jumpTo(r, C, p); if (r.ask && r.ask.state === 'open') ok = p; }
        r.pending = null; window.__lab.money(20000); const A = E.askView(r, C); if (!A) return null; E.choose(r, C, { type: 'buy', key: A.onShelf || A.bin, cardId: A.id }); window.__lab.go('night'); return { st: r.ask.state, money: r.money };
      });
      await waitScreen(page, 'night'); await sleep(900); const u4 = await twice('.lb-night [data-a=go]'); await sleep(900);
      const z = await ev(page, () => ({ st: window.__lab.run.ask.state, open: !!document.querySelector('.ec-drawer [data-a=askGive]') }));
      record(10, sz, info && info.st === 'got' && z.st === 'got' && z.open, `委託買到了，按「下一位」連點：那一頁開著等你決定（${info && info.st}→${z.st}，第二下底下是「${u4}」）`);
      record(10, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(10, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  if (run(13)) {
    const { ctx, page } = await open(browser, w, h, { seen: { v8ask: true, tutFortune: true } });
    try {
      await market(page, 10, { tiles: ['trade', 'market', 'dig', 'fortune', 'promo'], left: 6, first: false, money: 30000 });
      const t = await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent, q = k => { const e = document.querySelector(`.st-mt[data-k=${k}]`); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }; return { from: ['trade', 'market'].map(k => [q(k), E.stallFrom(r, C, k)]), free: ['dig', 'fortune', 'promo'].map(q), no: C.shop12.ui.mkNoCost || C.waveC.ui.mkNoCost || '不花錢' }; });
      record(13, sz, t.from.every(([x, n]) => n > 0 && x.includes('$' + String(n).replace(/\B(?=(\d{3})+$)/g, ',') + ' 起')) && t.free.every(x => x.includes(t.no)), `攤位格：${t.from.map(x => x[0]).join('／')}（真的最低 ${t.from.map(x => x[1]).join('、')}）；不花錢的 ${t.free.map(x => x.includes(t.no)).join()}`);
      const nT = () => ev(page, () => window.__toasts.length), lastT = () => ev(page, () => window.__toasts.slice(-1)[0] || ''), back = async () => { await tap(page, '.lb-sheet.stall .st-foot [data-a=back], .lb-sheet.stall [data-a=done], .lb-sheet.stall [data-a^=noted]'); await page.waitForSelector('.st-mk .st-mt', { timeout: 6000 }); await sleep(500); };
      // 福袋：拿走那一張＝吐司講是哪一張
      await enter(page, 'market'); await tap(page, '[data-tab="3"]'); await tap(page, '.st-pay'); await sleep(700); const bg0 = (await S(page)).bag; await tap(page, '.lb-sheet.stall .st-pk'); await sleep(300); await tap(page, '.st-pay'); await sleep(700);
      const bg1 = (await S(page)).bag, got = bg1.find(x => !bg0.includes(x)), al = await ev(page, id => id && window.DipLabContent.cards[id].album, got), x1 = await lastT();
      record(13, sz, bg1.length === bg0.length + 1 && x1 === `《${al}》進背包。`, `福袋：背包 ${bg0.length}→${bg1.length}、吐司「${x1}」`); await back();
      // 算命：第二題有「上一步」；答完阿姨接你剛剛那句
      await enter(page, 'fortune'); await sleep(300);
      const q0 = await ev(page, () => [...document.querySelectorAll('.lb-sheet.stall [data-mo]')].map(e => e.textContent.trim())); let heard = '', a0 = '';
      if (q0.length) { a0 = q0[0]; await tap(page, '.lb-sheet.stall [data-mo]'); await page.waitForFunction(() => /來，看這張/.test((document.querySelector('.lb-sheet.stall') || {}).innerText || '') || document.querySelectorAll('.lb-sheet.stall .st-slip').length > 1, null, { timeout: 5000 }).catch(() => {}); heard = await body(page); }
      await sleep(1500); await tap(page, '.st-pay'); await sleep(400); const pv = await ev(page, () => [...document.querySelectorAll('.lb-sheet.stall .st-foot button')].map(e => e.textContent.trim())); await tap(page, '.lb-sheet.stall .st-foot [data-a=back]'); await sleep(400);
      const st1 = await ev(page, () => !!document.querySelector('.lb-sheet.stall .st-pay'));
      record(13, sz, pv.join() === '上一步' && st1 && (!q0.length || heard.includes(`『${a0.split(/[，。,]/)[0]}』啊。來，看這張。`)), `算命：第二題的鈕「${pv.join('」「')}」、按了回到停住那一頁；答「${a0}」→ 阿姨${/『.*?』啊。來，看這張。/.exec(heard) || '（沒接）'}`); await back();
      // 唱片醫生：能做兩件的時候先講；做完一件寫剩幾件；那一排捲到右邊再點不會跳回最左邊
      await market(page, 15, { tiles: ['doctor', 'snack'], left: 3, first: false, money: 30000, extra: 10 });
      await ev(page, () => { const r = window.__lab.run, C = window.DipLabContent; const L = r.bag.filter(id => !C.cards[id].tier); if (r.cond) { const vg = r.cond.k.grades.find(g => g.k === 'VG').at; L.forEach(id => { r.cond.c[id] = { h: vg, w: 0 }; }); r.fresh = []; r.fresh0 = L.slice(0, 2); } else { r.wear = r.wear || {}; L.forEach(id => { r.wear[id] = { n: 1, g: 2 }; }); } }); await enter(page, 'doctor');
      const mx = await ev(page, () => window.__lab.run.pending.cur.max), L0 = await ev(page, () => (document.querySelector('.st-pay') || {}).textContent || '');
      await ev(page, () => { const w = document.querySelector('.st-drow'); w.scrollLeft = w.scrollWidth; }); await sleep(250); const s0 = await ev(page, () => document.querySelector('.st-drow').scrollLeft); const idR = await ev(page, () => { const w = document.querySelector('.st-drow').getBoundingClientRect(); const e = [...document.querySelectorAll('.st-drow [data-doc]')].filter(x => { const b = x.getBoundingClientRect(); return b.left >= w.left && b.right <= w.right + 1; }).pop(); return e && e.getAttribute('data-doc'); });
      await tap(page, `[data-doc="${idR}"]`); await sleep(300); const s1 = await ev(page, () => document.querySelector('.st-drow').scrollLeft);
      await tap(page, `[data-do=${await ev(page, () => window.DipLabCond.on(window.__lab.run) ? 'mint' : 'wash')}]`); await tap(page, '.st-pay'); await sleep(1100); const L1 = await ev(page, () => ({ n: (window.__lab.run.pending.cur || {}).n, foot: [...document.querySelectorAll('.lb-sheet.stall .st-foot button')].map(e => e.textContent.trim()) }));
      record(13, sz, mx > 1 && L0 === `先點一件事（這次能做 ${mx} 件）` && s0 > 40 && Math.abs(s1 - s0) < 4 && L1.n === 1 && L1.foot.some(x => x === `不做了（剩 ${mx - 1} 件）`), `唱片醫生：「${L0}」；那一排捲到 ${Math.round(s0)}，點一張之後 ${Math.round(s1)}；做完一件「${L1.foot[0]}」`);
      // 倉庫、店裡唱盤：不花錢拿到一張／放好了，都說一句
      await market(page, 10, { tiles: ['home', 'warehouse', 'snack'], left: 4, first: false, money: 9000 });
      await enter(page, 'home'); const hb = await ev(page, () => { const e = document.querySelector('.lb-sheet.stall [data-home], .lb-sheet.stall .st-pk'); return e && (e.getAttribute('data-home') || e.getAttribute('data-pk') || e.getAttribute('data-cid')); }); await tap(page, '.lb-sheet.stall [data-home], .lb-sheet.stall .st-pk'); await sleep(300); if (await page.$('.lb-sheet.stall .st-pay:not([disabled])')) await tap(page, '.st-pay'); await sleep(800);
      const h1 = await lastT(); if (await page.$('.lb-sheet.stall')) await back();
      // 倉庫：身上配件還沒滿給配件、滿了才給唱片 → 先塞滿三件
      await market(page, 10, { tiles: ['warehouse', 'snack'], left: 4, first: false, money: 9000, run: { relics: ['obi', 'tube', 'gauge'] } });
      await enter(page, 'warehouse'); const w0 = (await S(page)).bag; await tap(page, '.lb-sheet.stall .st-pk, .lb-sheet.stall [data-take]'); await sleep(300); if (await page.$('.lb-sheet.stall .st-pay:not([disabled])')) await tap(page, '.st-pay'); await sleep(800);
      const w1 = (await S(page)).bag, wg = w1.find(x => !w0.includes(x)), wa = await ev(page, id => id && window.DipLabContent.cards[id].album, wg), x2 = await lastT();
      record(13, sz, /^今天店裡放《.+》。$/.test(h1) && w1.length === w0.length + 1 && x2 === `《${wa}》進背包。`, `店裡唱盤（${hb}）吐司「${h1}」；倉庫拿一張 ${w0.length}→${w1.length}、吐司「${x2}」`);
      // 櫃檯配件：身上一件、背包裡沒有賣得出錢的唱片、錢不夠但賣掉那件就夠：鈕底下寫清楚是錢不夠（有唱片可賣的時候先帶去賣唱片＝e2e-v12-x 第 38 項）
      await ev(page, () => { const r = window.__lab.run; r.pending = null; r.relics = ['dustcover']; r.shop.relics = ['tube', 'gauge']; r.bag = r.bag.filter(id => (r.gifts || []).includes(id) || (r.seeds || []).includes(id)); window.__lab.money(1500); window.__lab.go('night'); }); await sleep(900); await ev(page, () => { window.DipLabEcon.openRelicShop({}); }); await page.waitForSelector('.ec-drawer', { timeout: 6000 }); await sleep(700);
      const row = await page.$('.ec-drawer .ec-row9, .ec-drawer [data-a=rsel], .ec-drawer [data-r]'); if (row) await tap(page, '.ec-drawer [data-r]'); await sleep(400); const lk = await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; return { t: document.querySelector('.ec-drawer').innerText.replace(/\s+/g, ' '), back: E.sellValue(C, r.relics[0]) }; });
      record(13, sz, lk.t.includes(`錢不夠，先賣一件 +$${String(lk.back).replace(/\B(?=(\d{3})+$)/g, ',')}`), `櫃檯配件、錢不夠但賣一件就夠：「${(/錢不夠，先賣一件 \+\$[\d,]+/.exec(lk.t) || ['（沒寫）' + lk.t.slice(0, 80)])[0]}」`);
      record(13, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(13, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  if (run(12)) {
    const { ctx, page } = await open(browser, w, h);
    try {
      // 剛打完那五位之間拿到的一張：市集裡的唱片醫生壓得下去（換輪那一刻 run.fresh 會清空，移到 run.fresh0）；更早拿的那張照樣寫不行
      const id = await ev(page, () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent; E.jumpTo(r, C, 10); const id = Object.keys(C.cards).find(x => !C.cards[x].tier && !C.cards[x].pool && !r.bag.includes(x) && ['c', 'o', 'h'].every(a => C.cards[x][a] < 5)); r.bag.push(id); r.fresh = [id]; r.wear = {}; r.wear[r.bag[0]] = { g: 2, n: 0 }; return id; });
      await market(page, 10, { tiles: ['doctor', 'snack'], left: 3, first: false, money: 5000 }); await enter(page, 'doctor');
      const fx = () => ev(page, () => { const b = document.querySelector('.st-pay'); return { fx: ((document.querySelector('.lb-sheet.stall .st-fx') || {}).textContent || '').trim(), dis: b.disabled, t: b.innerText.replace(/\s+/g, ' ').trim() }; });
      const X = await ev(page, () => ({ no: window.DipLabContent.shop12.ui.pressNo.replace('{k}', 1), fx: ((window.__lab.run.cond && Object.values(window.DipLabContent.cond).map(g => g && g.docPressFx).find(x => typeof x === 'string')) || window.DipLabContent.shop12.ui.pressFx).replace('{k}', 1), old: window.__lab.run.bag[0] }));
      await tap(page, `[data-doc="${id}"]`); await tap(page, '[data-do=press]'); const f0 = await fx();
      const ax = await ev(page, () => document.querySelector('.st-dax [data-axp]:not([disabled])').getAttribute('data-axp')); await tap(page, `.st-dax [data-axp="${ax}"]`); const m0 = await S(page), f1 = await fx(); await tap(page, '.st-pay'); await sleep(600);
      const m1 = await S(page), pl = await ev(page, id => window.__lab.run.plus && window.__lab.run.plus[id], id);
      record(12, sz, f0.fx === X.fx && f0.dis && !f1.dis && m0.money - m1.money === 2000 && pl && pl[ax] === 1, `剛打完那五位之間拿的：「${f0.fx}」→ 點一種 →「${f1.t}」→ 錢 ${m0.money}→${m1.money}、那一種加 ${pl && pl[ax]} 星`);
      await sleep(400); await tap(page, `[data-doc="${X.old}"]`); await tap(page, '[data-do=press]'); const f2 = await fx();
      record(12, sz, f2.fx === X.no && f2.dis, `更早就有的那張：「${f2.fx}」、鈕灰的`);
      // 時段用完了，點島台上算命那一箱：先講沒時段，不先出題
      await market(page, 10, { tiles: ['fortune', 'snack'], left: 0, first: false, money: 5000 }); await sleep(500);
      const ht = await tapHot(page, h => h.id === 'bin:rock');   // 第一格＝島台左上那一箱
      await sleep(700); const nz = await ev(page, () => ({ ask: !!document.querySelector('.st-ask,.st-mood'), t: [...document.querySelectorAll('.lb-toast,.toast')].map(x => x.textContent).join('|'), kind: (window.__lab.run.pending.cur || {}).kind || null }));
      record(12, sz, !!ht && !nz.ask && !nz.kind && nz.t.includes(await ev(page, () => window.DipLabContent.waveC.ui.mkNoSlot)), `沒時段了點島台的算命：「${nz.t}」、沒有出題`);
      record(12, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(12, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
  if (run(11)) {
    const { ctx, page } = await open(browser, w, h);
    try {
      const X = await ev(page, () => { const C = window.DipLabContent; return { u: C.shop12.ui, g: C.shop12.gets, sell: C.shopUi.relicSell, nm: Object.fromEntries(Object.entries(C.relics).map(([k, v]) => [k, v.name])) }; }), full = ['dustcover', 'cabinet', 'rack'];
      await market(page, 10, { tiles: ['gear', 'warehouse', 'snack'], left: 3, first: false, money: 5000, run: { relics: full.slice() } });
      const wt = await ev(page, () => document.querySelector('.st-mt[data-k=warehouse] .get').textContent);
      await enter(page, 'gear'); const id = await ev(page, () => document.querySelector('.st-rrow[data-pk]').getAttribute('data-pk'));
      await tap(page, '.st-rrow[data-pk]'); await tap(page, '.st-pay'); await page.waitForSelector('.lb-sheet.r12s', { timeout: 5000 }); await sleep(800);
      const q = () => ev(page, () => { const s = document.querySelector('.lb-sheet.r12s'); return s ? { tx: s.innerText.replace(/\s+/g, ' '), top: s.querySelector('.rs12').innerText.replace(/\s+/g, ' '), rows: [...s.querySelectorAll('.lb-relic .sv')].map(x => x.textContent), ok: s.querySelector('[data-a=ok]').innerText.replace(/\s+/g, ' ').trim(), dis: s.querySelector('[data-a=ok]').disabled, sc: s.scrollHeight - s.clientHeight } : null; });
      const q0 = await q(), m0 = await S(page); await tap(page, '.lb-sheet.r12s .lb-relic[data-r="cabinet"]'); const q1 = await q(), m1 = await S(page), sv = await ev(page, () => window.DipLabEngine.sellValue(window.DipLabContent, 'cabinet'));
      await tap(page, '.lb-sheet.r12s [data-a=ok]'); await sleep(500); const m2 = await S(page), rel = await ev(page, () => window.__lab.run.relics.slice());
      record(11, sz, q0.top.includes(X.u.relNew) && q0.top.includes(X.nm[id]) && q0.rows.length === 3 && q0.dis && q0.ok === X.u.pickItem && q0.sc <= 0, `滿三件：最上面「${q0.top}」、三件各寫 ${q0.rows.join(' ')}、還沒選＝「${q0.ok}」灰、多出 ${q0.sc} px`);
      record(11, sz, !q1.dis && q1.ok.includes(X.sell) && q1.ok.includes(X.nm[id]) && m1.money === m0.money && m2.money === m0.money + sv - 3000 && !rel.includes('cabinet') && rel.includes(id) && rel.length === 3, `點一件＝選（錢 ${m0.money}→${m1.money}）、鈕「${q1.ok}」、按了才算（→${m2.money}、${rel.join(',')}）`);
      await sleep(500); await tap(page, '[data-a=back]'); await page.waitForSelector('.st-mk .st-mt', { timeout: 6000 }); await sleep(400); await enter(page, 'warehouse');
      const gv = await ev(page, () => { const c = window.__lab.run.pending.cur; return { rel: (c.relics || []).length, cards: (c.cards || []).length }; });
      record(11, sz, wt === X.g.warehouseRec && !gv.rel && gv.cards === 2, `倉庫那格寫「${wt}」、進去給 ${gv.cards} 張唱片挑一張（配件 ${gv.rel}）`);
      // 還差多少：市集與櫃檯同一個數
      const lack = [];
      for (const money of [1499, 1400, 500]) {
        await market(page, 10, { tiles: ['gear', 'snack'], left: 3, first: false, money, run: { relics: full.slice() } }); await enter(page, 'gear'); await tap(page, '.st-rrow[data-pk]');
        const a = await ev(page, () => document.querySelector('.st-pay').innerText.replace(/\s+/g, ' ').trim()); await tap(page, '[data-a=back]').catch(() => {}); await sleep(300);
        if (money === 500) { await page.waitForSelector('.st-mk .st-mt', { timeout: 6000 }); await enter(page, 'snack'); }
        const cup = money === 500 ? await ev(page, () => { const r = window.__lab.run, C = window.DipLabContent, no = (C.shopUi || {}).noMoney || '錢不夠'; return [...document.querySelectorAll('.st-cup3.low small')].map(x => x.innerText.replace(/\s+/g, '')).filter(t => t.includes(no.replace(/。$/, ''))); }) : [];
        lack.push([money, a, cup]);
      }
      const cnt = await ev(page, async () => { const r = window.__lab.run, E = window.DipLabEngine, C = window.DipLabContent, o = []; for (const money of [1499, 1400, 500]) { E.jumpTo(r, C, 12); r.pending = null; r.relics = ['dustcover', 'cabinet', 'rack']; window.__lab.money(money); window.__lab.go('night'); await new Promise(s => setTimeout(s, 700));
        window.DipLabEcon.openRelicShop({}); for (let k = 0; k < 40 && !document.querySelector('.ec-drawer .ec-rpick'); k++) { await new Promise(s => setTimeout(s, 150)); }
        const b = document.querySelector('.ec-drawer .ec-rpick'); if (!b) { o.push([money, '沒開']); continue; } b.click(); await new Promise(s => setTimeout(s, 200)); o.push([money, (document.querySelector('.ec-rbuy12') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim()]); window.DipLabEcon.close(); await new Promise(s => setTimeout(s, 300)); } return o; });
      const num = t => +((/還差 \$([\d,]+)/.exec(t) || [])[1] || '-1').replace(/,/g, '');
      record(11, sz, lack.every(([m, a], i) => num(a) === 3000 - 1500 - m && (cnt[i][1] === '沒開' ? false : num(cnt[i][1]) === num(a))), `還差：市集 ${lack.map(x => x[0] + '→' + x[1]).join('、')}；櫃檯 ${cnt.map(x => x[0] + '→' + x[1]).join('、')}`);
      record(11, sz, lack.every(x => !x[2].length), `錢不夠的飲料也寫喝了會怎樣（只寫「錢不夠」的 ${JSON.stringify(lack[2][2])}）`);
      // 福袋拆開沒挑就重新整理
      await market(page, 10, { tiles: ['market', 'snack'], left: 3, first: false, money: 9000, run: { relics: [] } }); await enter(page, 'market'); await tap(page, '[data-tab="3"]'); await tap(page, '.st-pay'); await sleep(600);
      const t0 = await ev(page, () => { window.__lab.persist && window.__lab.persist(); return document.querySelectorAll('.lb-sheet.stall .st-pk').length; });
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await page.waitForSelector('.lb-sheet.stall', { timeout: 15000 }); await sleep(700);
      const t1 = await ev(page, () => ({ tab: (document.querySelector('.st-tabs .on') || { getAttribute() {} }).getAttribute('data-tab'), n: document.querySelectorAll('.lb-sheet.stall .st-pk').length }));
      record(11, sz, t0 === 3 && t1.tab === '3' && t1.n === 3, `福袋拆開（${t0} 張）→ 重新整理 → 停在第 ${t1.tab} 頁、${t1.n} 張等你挑`);
      record(11, sz, page._errors.length === 0, '主控台 0 錯誤 ' + page._errors.slice(0, 2).join(' | '));
    } catch (e) { record(11, sz, false, '中斷：' + e.message); }
    await ctx.close();
  }
}
await browser.close();
const bad = results.filter(r => !r.ok).length;
console.log(`\n${results.length - bad}/${results.length} 通過，${Math.round((Date.now() - t0) / 1000)} 秒`);
process.exit(bad ? 1 : 0);
