// game-lab/tests/e2e-v8.mjs：v8「唱片行本身要好玩」的畫面（dev/v8/SPEC.md r2 §6；施工筆記 dev/v8/build/NOTES-U1.md）
// 跑法：LAB_BASE=http://localhost:8790 LAB_SIZES=390x664,375x548 node game-lab/tests/e2e-v8.mjs
//       V8_ONLY=U1,U2 只跑幾項；V8_SHOTS=<資料夾>＝截圖放哪（預設 scratchpad v8/shots/u1）；沒給 LAB_SIZES＝四個尺寸
//
// 第一部分（唱片籤；第 3 棒）：
//   U1  手牌的籤：帶籤的每一張封面左下角一行小字（字＝C.v8.ui.tag、class＝那一種、跟 view().tags／duel.pTag／run.tag 一致；沒籤的、王牌沒有）；
//       字級 ≥10、顏色照那一種（首版深紅、近全新青綠、簽名藍黑；不是金色）、白底；疊著時露出來的那一條整個看得到（左、中、右三點都點得到籤本身）；
//       讀屏字（封面鈕 aria-label 接「・籤名」）；打開一張：屬性鈕不蓋到任何籤、小標（.v7c）跟籤不相交、牌桌你那格也掛著那張的籤
//   U1b 休息中的牌（第 2 輪起）：籤疊在休息籤上面（橫籤、兩行籤兩種），兩個都整個看得到、不相交
//   U2  結果框：首版剋中＝數字後面一顆「首版 +n」（n＝clash 事件的 tag.n）、近全新被剋＝「近全新 −n」、簽名剋中＝另起一行「簽名：算你看穿」＋「看穿」的章照走；
//       小籤與那一行在結果框裡、不蓋數字；下一手：上一手那行一樣掛著、上一手小列你那張的專輯名前面掛籤（他那張沒有）；
//       簽名也算翻面的觸發（王牌出過、翻面等條件時，他照實出、你簽名剋中＝encore via 'sign'，簽名那句在翻面那句上面、都在框裡）
//   U3  唱片資訊：手牌長按＝三軸下面多一行「首版：剋中多扣 2，被剋多扣 1。」（數字照這一場的快照）；上一手小列你那張有、他那張沒有
//   U4  戰利品列（新的一趟第一次）：翻開前沒有籤、翻開後只有 pending.tags 那一張有（近全新）；第一次那句說完才出等點的小提示（那句是等點的吐司＝點掉之後才出；字＝C.v8.ui.tipTag、圈著那張的籤、
//       過 3 秒還在）；點一下收掉、記成看過；收下那張＝包包裡帶著同一種籤
//   U5  包包、上場面板、賣給老闆：每一張的籤＝run.tag（沒籤的沒有）、字級 ≥9、在封面裡、讀屏字；包包點帶籤那張＝唱片資訊那一行
//   U6  對決裡的備援小提示：沒看過 tip_v8tag、手牌有帶籤的 → 圈著那張的籤、字＝tipTag、等點（過 3 秒還在）；點了收掉、記成看過（對決裡的小提示照 tutorial.js 現行：停滿 READ_MS 就算看過）；下一場不再出
//   U7  v8 關（沒有快照的一趟）：包包、對決、上場面板一個 .v8t／.v8c 都沒有；duel 沒有 v8／pTag；view() 沒有 tags
//
// 第二部分（盲選、委託、第一次；第 4 棒；施工筆記 dev/v8/build/NOTES-U2.md；截圖 V8_SHOTS2，預設 scratchpad v8/shots/u2）：
//   U8  盲選（第 9 位，那一包帶籤）：新進那箱上有牛皮紙小包（stage blindState）；真點箱子 → 抽屜第一格是那一包（三個手寫詞＝blindView.words、價錢、「買下拆開」、縮圖列第一格牛皮紙）；
//       買 → 拆紙（≤1.2 秒、拆的時候吐司還沒出）→ 那一格換成翻開那張（帶籤＝封面那顆籤）、進包包、吐司；關抽屜＝小包不在了。
//   U8b 點一下略過拆紙（點了 0.3 秒內就翻開、吐司出）；小包真的畫在舞台上（開／關那一塊的像素不一樣）。U8c 減少動態：小包不晃、買了直接翻開（沒有拆紙那一層）
//   U9  委託（活店 &crowd=1、有聲音〔假播放器〕、冷知識保證段講過了）：熟客頭上「！」→ 點他 → 三段（每段等點；▶ 放的是目標那張、按 ▶ 不換句）→ 提示那句出現＝「！」收掉
//       → 點那一箱（翻箱子不算）→ 買 → 確認（先留著／交給老闆）→ 換籤面板（只有 swap 裡的能點）→ 點一張＝換好籤、退錢、吐司；整件 ≤6 下；關抽屜＝細條、「！」都不在
//   U10 這份存檔第一次點熟客：冷知識保證段照舊先講，委託三段接在後面（那一句他把手上那張放下、▶ 是目標那張）
//   U11 細條（活店關）：在「下一位」正上方、不捲動；點它＝小泡泡三段（每段等點、▶）；聽過再點＝提示＋名字；點外面收。買到還沒決定＝細條變色、按「下一位」先回到確認；先留著＝進包包、細條不在
//   U12 第一次的老闆泡泡：委託那句先（不計時、不擋操作：點包包照開、泡泡收掉、記成看過）→ 下一次來客畫面盲選那句 → 之後不再出；靜音時細條第一段直接是提示
//   U12b 委託過期（這一輪打完沒交）：下一次來客畫面一則吐司「名字：那句」、細條不在、一件只講一次
//   U13 ?v8=0（沒有快照的一趟）＝畫面跟改版前（HEAD 往回第一個沒有 C.v8 的提交的 game-lab，另開一個本機伺服器）逐像素一樣：來客畫面、新進那箱的抽屜；假時鐘＋固定亂數，
//       店裡的人那幾框不比（眨眼、呼吸照店景時間走）；HEAD 連拍三張（選中框的虛線一明一暗）對到哪一張都算；沒對上整個重拍、最多三次（同 e2e-v7 V0）；第一個尺寸另外拍 v8 開著的一張當對照（一定要差）
//   U14 新帳號（沒有存檔）真的走：序章 → 第 1 位打完的戰利品有籤 → 一路到第 4 位的來客畫面（每個來客畫面先看一下店、最多 2.5 秒）；第 1–3 位出現的 v8 等點小提示（唱片籤那則）≤1 則；
//       老闆第一次那兩句（舞台泡泡、不擋操作，規格 §6-5 另列，不算等點小提示）另外列：每句最多一次、第 1 位不出
import fs from 'fs';
import { spawn, execFileSync } from 'child_process';
import { launch, newPage, SIZES as SIZES0, record, results, sleep, Q, SEED, jsClick, waitScreen, duelReady, seedRun, openTitle, resolveHands, longPress, infoOpen, closeInfo, tapHot, noScroll, scrollOk, prologueToDuel } from './e2e-lib.mjs';

const SIZES = process.env.LAB_SIZES ? SIZES0 : [[390, 664], [375, 548], [430, 932], [360, 640]];
const ONLY = (process.env.V8_ONLY || '').split(',').filter(Boolean);
const want = n => !ONLY.length || ONLY.includes(n);
const SHOTS = process.env.V8_SHOTS || '/tmp/claude-0/s/913273823859/scratchpad/v8/shots/u1';
fs.mkdirSync(SHOTS, { recursive: true });
const C = (page, f, a) => page.evaluate(f, a);
const J = x => JSON.stringify(x);
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));
const errTxt = page => `錯誤 ${errs(page).length}${errs(page).length ? '：' + errs(page).slice(0, 2).join(' / ') : ''}`;
const shot = (page, name, w, h) => page.screenshot({ path: `${SHOTS}/u1-${name}-${w}x${h}.png` }).catch(() => {});

// 一次性老闆小提示全部記成看過（不要蓋住要量的東西）；要測的那一則再傳 false
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7color', 'tip_v7hint', 'tip_v7look', 'tip_v7tone', 'tip_v8tag'];
const seenAll = extra => Object.assign({ night: true, apexPick: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true, v7backs: true, firstLoot: true }, Object.fromEntries(TIPS.map(k => [k, true])), extra || {});
const MAIN = { v7: '1', runNo: 2, ace: 'hall', ownAces: ['hall'], pos: 3, seedKey: '20261107', hp: 13, maxHp: 13, atk: 2, def: 1, level: 4 };
const KS = ['first', 'mint', 'sign'];
// 籤的字色（duel.css／style.css .v8t）：不准是金色
const RGB = { first: 'rgb(163, 23, 31)', mint: 'rgb(10, 125, 112)', sign: 'rgb(28, 43, 82)' };

// 包包裡不是王牌的牌照順序輪流掛三種籤（E.tagSet：王牌、送的王牌那張會被擋掉）
const TAG_ALL = (run, s, Ct, E) => { let n = 0; for (const id of run.bag) { const r = E.tagSet(run, Ct, id, ['first', 'mint', 'sign'][n % 3]); if (r.ok) n++; } };

// 頁面裡共用的量法：一顆籤 t 在框 box 裡的樣子（三點都點得到籤本身＝整個看得到）
const M8 = `window.__v8m = function (t, box) {
  var r = t.getBoundingClientRect(), cs = getComputedStyle(t), y = r.top + r.height / 2, pe = t.style.pointerEvents, pe0 = cs.pointerEvents;
  t.style.pointerEvents = 'auto';   // 籤本身 pointer-events:none（不吃點擊）：量的時候暫時打開，elementFromPoint 才點得到它
  var hit = function (x, yy) { var e = document.elementFromPoint(x, yy); return !!e && (e === t || t.contains(e)); };
  var inV = r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth;
  var b = box ? box.getBoundingClientRect() : r;
  var out = { k: t.getAttribute('data-v8t'), cls: t.className, tx: t.textContent, fs: parseFloat(cs.fontSize), color: cs.color, bg: cs.backgroundColor,
    vis: inV && hit(r.left + 1.5, y) && hit(r.left + r.width / 2, y) && hit(r.right - 1.5, y) && hit(r.left + r.width / 2, r.top + 1.5) && hit(r.left + r.width / 2, r.bottom - 1.5),
    inBox: r.left >= b.left - 0.5 && r.right <= b.right + 0.5 && r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5,
    box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], v: t.classList.contains('v'), r: t.classList.contains('r'), pe: pe0 };
  t.style.pointerEvents = pe;
  return out;
};`;
async function page8(browser, w, h) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
  await page.addInitScript(M8);
  return { ctx, page };
}

// 種一趟 → 標題「繼續試煉」→ 來客畫面。o.seed＝seedRun 的參數；o.patch＝種好之後直接改存檔的 run（(run, save, C, E) => {…}，在頁面裡跑）；o.v8off＝種檔前把 content 的 v8 關掉（＝沒有快照的一趟）
async function start(page, o = {}) {
  const q = o.q || Q('&fast=1');
  await openTitle(page, q);
  if (o.v8off) await C(page, () => { window.DipLabContent.v8.on = false; });
  // 主線驗收把出貨數字挪回規格（盲選第 2 位、委託第 3 位起；TUNING §3）。這支的測項是照第 2 輪（6／8）的位置寫的（第 9 位那一件委託），
  //   種存檔那一刻照舊用 6／8 擺（重新整理後的頁面是出貨數字；已經擺好的委託不會重擲）。o.ship＝不改
  if (!o.ship) await C(page, () => { const V = window.DipLabContent.v8; if (V && V.blind) V.blind.from = 6; if (V && V.ask) V.ask.from = 8; });
  await seedRun(page, Object.assign({ seen: seenAll(o.seen) }, MAIN, o.seed || {}));
  if (o.patch) await C(page, src => {
    const s = JSON.parse(localStorage.getItem('dipGameLab_v1'));
    (0, eval)('(' + src + ')')(s.run, s, window.DipLabContent, window.DipLabEngine);
    localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  }, String(o.patch));
  await openTitle(page, q);
  await jsClick(page, '[data-a=cont]');
  await waitScreen(page, 'night', 20000);
  await sleep(o.wait || 800);
}
const luGo = async page => { if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); return true; } return false; };
async function toDuel(page, o = {}) {
  await start(page, o);
  await luGo(page);
  await jsClick(page, '[data-a=go]');
  const ok = await duelReady(page, 30000);
  await sleep(o.settle || 600);
  return ok;
}
// 對決裡直接改這一場手牌的籤（duel.pTag 與 run.tag 一起改；ks[i]＝第 i 張的籤，null＝拿掉）→ 重畫
const setHandTags = (page, ks) => C(page, ks => {
  const d = window.__lab.rawDuel(), r = window.__lab.run;
  if (!r.tag) r.tag = {};
  d.p.hand.forEach((c, i) => { if (!c) return; const k = ks[i]; if (k) { d.pTag[c.id] = k; r.tag[c.id] = k; } else if (i < ks.length) { delete d.pTag[c.id]; delete r.tag[c.id]; } });
  window.DipLabDuel.api().rerender();
  return d.p.hand.map(c => c && c.id);
}, ks);
// 手牌的籤現在的樣子（每一格：引擎那邊的籤、畫面上那顆、讀屏字、小標相不相交）
const handTags = page => C(page, () => {
  const D = window.DipLabDuel, v = D.api().view(), d = window.__lab.rawDuel(), r = window.__lab.run, U = window.DipLabContent.v8.ui;
  const R = e => e.getBoundingClientRect(), X = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const abs = [...document.querySelectorAll('.dl .ab')].filter(e => e.offsetParent).map(R);
  return { tags: Array.isArray(v.tags) ? v.tags.slice() : null, open: D.debug().open,
    tiles: [...document.querySelectorAll('.dl-p .tiles .tile')].map(t => {
      const i = t.dataset.i, c = i === 'ace' ? null : v.hand[+i], g = t.querySelector('.v8t'), ch = t.querySelector('.v7c'), rt = t.querySelector('.v7r'), b = t.querySelector('.cvw');
      const want = c && i !== 'ace' ? (v.tags || [])[+i] || null : null;
      return { i, id: c && c.id, want, pTag: c ? d.pTag[c.id] || null : null, runTag: c ? (r.tag || {})[c.id] || null : null, name: want ? U.tag[want] : '',
        m: g ? window.__v8m(g, t) : null, aria: b ? b.getAttribute('aria-label') : '', cls: t.classList.contains('v8tg'),
        chipHit: !!(g && ch && ch.offsetParent && X(R(g), R(ch))), restHit: !!(g && rt && rt.offsetParent && X(R(g), R(rt))), abHit: !!(g && abs.some(a => X(R(g), a))) };
    }) };
});
// 結果框（與上一手那行、上一手小列）現在的樣子
const callLook = page => C(page, () => {
  const D = window.DipLabDuel, c = document.querySelector('.dl .callout'), R = e => e.getBoundingClientRect(), r1 = n => Math.round(n * 10) / 10;
  const shown = e => !!e && e.offsetParent !== null && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const inBox = (e, box) => { const a = R(e), b = R(box); return a.width > 0 && a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1; };
  const X = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
  const hd = D.debug().hands.slice(-1)[0], cl = hd && hd.evs.find(e => e.t === 'clash'), te = hd && hd.evs.find(e => e.t === 'tag');
  const g = c && c.querySelector('.v8c'), s = c && c.querySelector('.v8s'), v = c && c.querySelector('.l2 .v');
  const big = [...document.querySelectorAll('.dl-t .v7big')].map(e => e.textContent);
  const ll = document.querySelector('.dl .lastline'), lg = ll && ll.querySelector('.v8c'), ls = ll && ll.querySelector('.v8s');
  const lpP = document.querySelector('.dl .lastplay .lp.p'), lpE = document.querySelector('.dl .lastplay .lp.e'), lt = lpP && lpP.querySelector('.v8t');
  return { on: !!(c && c.classList.contains('on')), waiting: D.api().waiting(), tag: cl && cl.tag ? Object.assign({}, cl.tag) : null, tagEv: te ? { k: te.k, n: te.n, to: te.to } : null, kind: cl && cl.kind, toE: cl && cl.toE, toP: cl && cl.toP,
    chip: g && shown(g) ? { tx: g.textContent, k: g.className, in: inBox(g, c), overV: !!(v && X(R(g), R(v))), fs: parseFloat(getComputedStyle(g).fontSize), color: getComputedStyle(g).color } : null,
    sign: s && shown(s) ? { tx: s.textContent, in: inBox(s, c), fs: parseFloat(getComputedStyle(s).fontSize) } : null, big,
    last: ll && ll.textContent.trim() ? { chip: lg ? lg.textContent : null, sign: ls ? ls.textContent : null, tx: ll.textContent } : null,
    lp: lpP ? { tag: lt ? { tx: lt.textContent, k: lt.dataset.v8t, in: inBox(lt, lpP), fs: parseFloat(getComputedStyle(lt).fontSize) } : null, card: lpP.dataset.card, eTag: !!(lpE && lpE.querySelector('.v8t')) } : null };
});
// 他下一手照這樣出：讓第 i 張（出它最高的那一軸 X）剋中他（hit）或被他剋（hurt）；挑差最多的那一張（差 2 星剋不動）
const rigTag = (page, o) => C(page, o => {
  const E = window.DipLabEngine, d = window.__lab.rawDuel(), B = { o: 'c', c: 'h', h: 'o' }, CO = { c: 'o', o: 'h', h: 'c' };
  const pc = d.p.hand[o.i]; if (!pc) return null;
  const X = ['c', 'o', 'h'].reduce((a, k) => (pc[k] > pc[a] ? k : a), 'c');
  if (!E.legalActions(d).some(a => !a.ace && !a.apex && a.i === o.i && a.attr === X)) return null;
  let best = null;
  d.e.hand.forEach((c, j) => { if (!c || Math.max(c.c, c.o, c.h) >= 7) return;
    const Y = o.mode === 'hit' ? B[X] : CO[X], gap = o.mode === 'hit' ? pc[X] - c[Y] : c[Y] - pc[X];
    if (!best || gap > best.gap) best = { j, Y, i: o.i, X, gap }; });
  if (!best) return null;
  // 差 2 星剋不動：差不夠就把他那張（換成複本，不動卡池原卡）那一軸調到剛好剋得動（hit＝不比你高；hurt＝比你高 1）
  if (best.gap < 0) { const c = d.e.hand[best.j], v = o.mode === 'hit' ? Math.min(c[best.Y], pc[X]) : Math.max(c[best.Y], pc[X] + 1); d.e.hand[best.j] = Object.assign({}, c, { [best.Y]: v }); best.adj = v; }
  window.__lab.duelLab.setNext({ i: best.j, attr: best.Y });
  window.DipLabDuel.api().rerender();
  return best;
}, o);
// 丟一手、等到揭曉停住（autoNext:false、不加速）
async function throwHold(page, act) {
  C(page, a => { window.DipLabDuel.api().play(a); }, act).catch(() => {});
  const ok = await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && (D.api().waiting() || !!D.debug().endTx); }, null, { timeout: 15000 }).then(() => true, () => false);
  await sleep(800);
  return ok;
}
async function tapGo(page) {
  const r = await C(page, () => { const b = document.querySelector('.dl .dl-t').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 0.3 }; });
  await page.touchscreen.tap(r.x, r.y);
  await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && !D.api().waiting() && ((!D.api().busy() && D.debug().phase === 'choose') || (D.api().view() || {}).over || D.debug().phase === 'over'); }, null, { timeout: 15000 }).catch(() => {});
  await sleep(700);
}
const infoLine = page => C(page, () => { const e = document.querySelector('#cardInfoMask .v8line'); return e ? { tx: e.textContent, k: e.className, b: (e.querySelector('b') || {}).textContent || '' } : null; });
// 這一趟／這一場快照的數字代進唱片資訊那一行（測試自己算）
const wantLine = (page, k, where) => C(page, ([k, where]) => {
  const U = window.DipLabContent.v8.ui, r = window.__lab.run, V = where === 'duel' ? r.duel.v8 : r.v8, T = (V.tag || {})[k] || {};
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, x) => (x in o ? o[x] : m));
  return f(U.infoLine, { name: U.tag[k], fx: f(U.fx[k], { hit: T.hit | 0, pen: T.pen | 0, cut: T.cut | 0 }) });
}, [k, where]);
const tagOk = (m, k, U, minFs = 10) => !!m && m.k === k && m.tx === U.tag[k] && m.cls.includes(k) && m.fs >= minFs && m.color === RGB[k] && m.bg === 'rgb(255, 255, 255)' && m.pe === 'none';
const softTip = page => C(page, () => {
  const b = document.querySelector('#tut .tut-bub'), t = document.getElementById('tut'), on = !!(t && t.classList.contains('on') && b && !b.hidden);
  const hole = [...document.querySelectorAll('#tut .tut-rings .tut-ring')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const s = (JSON.parse(localStorage.getItem('dipGameLab_v1')).seen) || {};
  return { on, tx: on ? ((b.querySelector('.tx') || b).textContent || '') : '', hole, seen: !!s.tip_v8tag, mem: !!window.__lab.save.seen.tip_v8tag, mode: window.DipLabTutorial && window.DipLabTutorial.debug ? window.DipLabTutorial.debug().mode : null };
});
const duelTip = page => C(page, () => {
  const b = document.querySelector('#tutTip .tut-tip'), ring = document.querySelector('#tutTip .tip-ring'), on = !!(b && !b.hidden);
  const rr = ring && !ring.hidden ? ring.getBoundingClientRect() : null, r = b && b.getBoundingClientRect();
  const s = (JSON.parse(localStorage.getItem('dipGameLab_v1')).seen) || {};
  return { on, id: on ? b.getAttribute('data-tip') : null, tx: on ? ((b.querySelector('.tx') || {}).textContent || '') : '', tap: on && b.classList.contains('tap'), ring: rr ? [rr.left, rr.top, rr.right, rr.bottom] : null,
    x: r ? r.left + r.width / 2 : 0, y: r ? r.top + r.height / 2 : 0, fit: !!r && r.left >= -0.5 && r.right <= innerWidth + 0.5, seen: !!s.tip_v8tag, mem: !!window.__lab.save.seen.tip_v8tag };
});
const contains = (ring, box) => !!ring && !!box && ring[0] <= box[0] + 1 && ring[1] <= box[1] + 1 && ring[2] >= box[0] + box[2] - 1 && ring[3] >= box[1] + box[3] - 1;

async function runSize(browser, w, h) {
  const size = `${w}x${h}`;
  console.log(`\n=== ${size} ===`);

  // ---------------- U1–U3：對決（停住等點、不加速） ----------------
  if (want('U1') || want('U2') || want('U3')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 }, patch: TAG_ALL });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const snap = await C(page, () => { const d = window.__lab.rawDuel(); return { v8: !!(d.v8 && d.v8.rules && d.v8.rules.tag), pTag: Object.keys(d.pTag || {}).length, n: d.p.hand.length }; });
      // 他的聲望拉高（這一場要打五手：三種籤＋王牌那一手＋簽名翻面）；第 0、1、2 張＝首版、近全新、簽名，其餘拿掉（同一場三種都在手上）
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 60; });
      await setHandTags(page, ['first', 'mint', 'sign', null, null, null]);
      await sleep(500);
      // ---- U1 疊著
      if (want('U1')) {
        const a = await handTags(page);
        await shot(page, 'hand', w, h);
        const tagged = a.tiles.filter(t => t.want);
        const okTiles = a.tiles.every(t => t.i === 'ace' ? !t.m : t.want ? (t.want === t.pTag && t.want === t.runTag && tagOk(t.m, t.want, U) && t.m.vis && t.m.inBox && t.aria.includes('・' + t.name) && t.cls && !t.chipHit && !t.restHit) : (!t.m && !t.cls));
        // 打開一張（第 0 張＝首版；再試簽名那張）：屬性鈕不蓋籤、牌桌你那格也掛著
        const opens = [];
        for (const i of [0, 2]) {
          await C(page, i => window.DipLabDuel.api().select(i), i); await sleep(450);
          const b = await handTags(page);
          const slot = await C(page, () => { const g = document.querySelector('.dl .slot.p .cvw .v8t'); return g ? { k: g.dataset.v8t, m: window.__v8m(g, g.closest('.cvw')) } : null; });
          if (i === 0) await shot(page, 'open', w, h);
          const t = b.tiles.find(x => x.i === String(i)), others = b.tiles.filter(x => x.m && x.i !== String(i));
          opens.push({ i, ok: b.open === i && !!t && tagOk(t.m, t.want, U) && t.m.vis && !t.abHit && !b.tiles.some(x => x.abHit) && others.every(x => x.m.vis && !x.chipHit) && !!slot && slot.k === t.want && slot.m.inBox,
            d: `第 ${i} 張「${t && t.m && t.m.tx}」${J(t && t.m && t.m.box)}、看得到 ${t && t.m && t.m.vis}、屬性鈕蓋到 ${b.tiles.filter(x => x.abHit).map(x => x.i)}、其他張看得到 ${others.filter(x => x.m.vis).length}/${others.length}${others.some(x => x.m.v) ? '（直排 ' + others.filter(x => x.m.v).map(x => x.i) + '）' : ''}${others.some(x => x.m.r) ? '（露右緣 ' + others.filter(x => x.m.r).map(x => x.i) + '）' : ''}、牌桌你那格「${slot && slot.m.tx}」` });
        }
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(300);
        record('U1', size, ok && snap.v8 && okTiles && tagged.length === 3 && opens.every(o => o.ok) && !errs(page).length,
          `快照 tag ${snap.v8}、種的籤 ${snap.pTag} 張；疊著：${a.tiles.filter(t => t.i !== 'ace').map(t => `${t.i}:${t.m ? `${t.m.tx}${t.m.v ? '(直)' : ''} ${t.m.fs}px ${t.m.vis ? '看得到' : '被蓋'}` : '—'}`).join('、')}；` +
          `顏色 ${J([...new Set(tagged.map(t => t.m && t.m.color))])}；讀屏 ${tagged.every(t => t.aria.includes('・' + t.name))}；王牌沒有 ${a.tiles.filter(t => t.i === 'ace').every(t => !t.m)}\n      ／打開：${opens.map(o => o.d).join('；')}；${errTxt(page)}`);
      }
      // ---- U2 結果框：首版剋中 → 近全新被剋 → 簽名剋中
      const res = [];
      if (want('U2') || want('U3')) {
        for (const [k, mode] of [['first', 'hit'], ['mint', 'hurt'], ['sign', 'hit']]) {
          const v = await C(page, () => window.DipLabDuel.api().view());
          const i = (v.tags || []).findIndex(x => x === k);
          if (i < 0) { res.push({ k, ok: false, d: `手上沒有${U.tag[k]}` }); continue; }
          const rig = await rigTag(page, { i, mode });
          if (!rig) { res.push({ k, ok: false, d: `${U.tag[k]}那張造不出${mode}` }); continue; }
          await throwHold(page, { i, attr: rig.X });
          const m = await callLook(page);
          await shot(page, k, w, h);
          let ok1;
          const wantChip = m.tag && m.tag.n ? U.chip.replace('{name}', U.tag[k]).replace('{d}', (m.tag.n > 0 ? '+' : '−') + Math.abs(m.tag.n)) : null;
          if (k === 'sign') ok1 = !!m.tag && m.tag.k === 'sign' && !m.chip && !!m.sign && m.sign.tx === U.signLine && m.sign.in && m.sign.fs >= 10 && m.big.includes(await C(page, () => window.DipLabContent.v7.ui.bigSaw));
          else ok1 = !!m.tag && m.tag.k === k && m.tag.to === (mode === 'hit' ? 'e' : 'p') && !!m.chip && m.chip.tx === wantChip && m.chip.k.includes(k) && m.chip.in && !m.chip.overV && m.chip.fs >= 10 && !m.sign && !!m.tagEv && m.tagEv.n === m.tag.n;
          // 下一手：上一手那行與上一手小列
          await tapGo(page);
          const n2 = await callLook(page);
          const ok2 = !!n2.lp && !!n2.lp.tag && n2.lp.tag.k === k && n2.lp.tag.tx === U.tag[k] && n2.lp.tag.in && !n2.lp.eTag &&
            (!n2.last || (k === 'sign' ? n2.last.sign === U.signLine : n2.last.chip === wantChip));
          await shot(page, k + '-next', w, h);
          // U3：上一手小列點你那張＝唱片資訊有那一行；他那張沒有
          let ok3 = true, d3 = '';
          if (want('U3') && k === 'first') {
            await jsClick(page, '.dl .lastplay .lp.p'); const o1 = await infoOpen(page); await sleep(300); const lpP = await infoLine(page); await closeInfo(page);
            await jsClick(page, '.dl .lastplay .lp.e'); const o2 = await infoOpen(page); await sleep(300); const lpE = await infoLine(page); await closeInfo(page);
            const wl = await wantLine(page, 'first', 'duel');
            ok3 = o1 && o2 && !!lpP && lpP.tx === wl && lpP.b === U.tag.first && !lpE;
            d3 = `；唱片資訊：上一手你那張「${lpP && lpP.tx}」（要「${wl}」）、他那張 ${lpE ? '有' : '沒有'}`;
          }
          res.push({ k, ok: ok1 && ok2 && ok3, d: `${U.tag[k]}（第 ${i} 張出${rig.X}、他第 ${rig.j} 張出${rig.Y}、差 ${rig.gap}${rig.adj != null ? "→調成 " + rig.adj : ""}）：${m.kind} 扣他 ${m.toE}／扣你 ${m.toP}、事件 ${J(m.tag)}；` +
            (k === 'sign' ? `那一行「${m.sign && m.sign.tx}」在框裡 ${m.sign && m.sign.in}、章 ${J(m.big)}` : `小籤「${m.chip && m.chip.tx}」（要「${wantChip}」）在框裡 ${m.chip && m.chip.in}、蓋數字 ${m.chip && m.chip.overV}`) +
            `；下一手：小列你那張「${n2.lp && n2.lp.tag && n2.lp.tag.tx}」他那張有籤 ${n2.lp && n2.lp.eTag}、上一手那行 ${n2.last ? `「${n2.last.chip || n2.last.sign}」` : '（沒顯示）'}${d3}` });
          await setHandTags(page, ['first', 'mint', 'sign', null, null, null]); await sleep(300);
        }
        // 簽名也是翻面的觸發來源（王牌丟出去之後、看穿→再一次）：先丟王牌，下一手簽名剋中＝encore 事件 via 'sign'、結果框那兩行（簽名那句在翻面那句前面）都在框裡
        if (want('U2')) {
          let okE = false, dE = '';
          const enc0 = await C(page, () => { const d = window.__lab.rawDuel(); return d.p.enc ? { when: d.p.enc.when, give: d.p.enc.give, state: d.p.enc.state } : null; });
          if (enc0 && enc0.when === 'caught') {
            // 王牌那一手當作已經出過（翻面開始等條件＝state 'wait'；丟王牌／發動那一手的畫面不是這裡要量的）
            await C(page, () => { const Q = window.__lab.rawDuel().p.enc; Q.state = 'wait'; Q.start = Q.from = 0; });
            // 挑一張出得了最高那一軸的（休息中、被封的那一色不算）掛簽名
            const si = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), L = E.legalActions(d);
              return d.p.hand.findIndex((c, k) => c && L.some(x => x.i === k && x.attr === ['c', 'o', 'h'].reduce((m, a) => (c[a] > c[m] ? a : m), 'c'))); });
            await setHandTags(page, Array.from({ length: 6 }, (_, k) => (k === si ? 'sign' : null))); await sleep(300);
            const rig = si >= 0 ? await rigTag(page, { i: si, mode: 'hit' }) : null;
            // 他照實出（提示明指他出的那一色）：不是「看得出來的唬」，看穿只能是簽名給的（via 'sign'）
            if (rig) await C(page, Y => { const p = window.__lab.rawDuel().plan; p.hint.attr = Y; p.hint.kind = 'one'; p.hint.not = null; }, rig.Y);
            if (rig) {
              await throwHold(page, { i: si, attr: rig.X });
              const m = await callLook(page);
              const ev = await C(page, () => { const hd = window.DipLabDuel.debug().hands.slice(-1)[0], e = hd && hd.evs.find(x => x.t === 'encore'); return e ? { via: e.via || null, give: e.give } : null; });
              const ln = await C(page, () => { const c = document.querySelector('.dl .callout'), R = e => e.getBoundingClientRect(), cr = R(c), s = c.querySelector('.v8s'), e = c.querySelector('.l2 .nt .enc');
                const inB = x => { const r = R(x); return r.width > 0 && r.left >= cr.left - 1 && r.right <= cr.right + 1 && r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1; };
                return { s: s ? s.textContent : null, e: e ? e.textContent : null, sIn: !!s && inB(s), eIn: !!e && inB(e), order: !!(s && e) && R(s).top < R(e).top }; });
              await shot(page, 'sign-enc', w, h);
              await tapGo(page);
              okE = !!ev && ev.via === 'sign' && ln.s === U.signLine && !!ln.e && ln.sIn && ln.eIn && ln.order && m.big.length >= 1;
              dE = `王牌出過之後簽名剋中（他照實出）：翻面 ${J(ev)}、結果框「${ln.s}」＋「${ln.e}」都在框裡 ${ln.sIn && ln.eIn}、簽名那句在上 ${ln.order}、章 ${J(m.big)}`;
            } else dE = '簽名那張造不出剋中' + J(await C(page, () => { const d = window.__lab.rawDuel(); return { over: d.over, n: d.n }; }));
          } else { okE = false; dE = `這一場王牌沒有「看穿」翻面：${J(enc0)}`; }
          res.push({ k: 'enc', ok: okE, d: dE });
          record('U2', size, res.length === 4 && res.every(r => r.ok) && !errs(page).length, res.map(r => (r.ok ? '' : '✗') + r.d).join('\n      ／') + '；' + errTxt(page));
        }
      }
      // ---- U3 手牌長按＝唱片資訊那一行；沒籤的那張沒有
      if (want('U3')) {
        await setHandTags(page, ['mint', null, null, null, null, null]); await sleep(400);
        const v = await C(page, () => window.DipLabDuel.api().view());
        const lp = await longPress(page, ctx, '.dl-p .tile[data-i="0"] .cvw'); const o1 = await infoOpen(page); await sleep(400);
        const l1 = await infoLine(page); await shot(page, 'info', w, h); await closeInfo(page);
        const j = (v.tags || []).findIndex((x, k) => !x && k > 0 && v.hand[k]);
        let l2 = 'skip';
        if (j > 0) { await longPress(page, ctx, `.dl-p .tile[data-i="${j}"] .cvw`); await infoOpen(page); await sleep(300); l2 = await infoLine(page); await closeInfo(page); }
        const wl = await wantLine(page, 'mint', 'duel');
        const u2 = res.find(r => r.k === 'first');
        record('U3', size, lp && o1 && !!l1 && l1.tx === wl && l1.b === U.tag.mint && l1.k.includes('mint') && !l2 && (!u2 || u2.ok) && !errs(page).length,
          `手牌長按近全新那張「${l1 && l1.tx}」（要「${wl}」）；沒籤的第 ${j} 張 ${l2 ? J(l2) : '沒有那一行'}${u2 ? u2.d.slice(u2.d.indexOf('；唱片資訊')) : ''}；${errTxt(page)}`);
      }
    } catch (e) { record('U1', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U1b：休息中的牌（第 2 輪起；v7 休息）：籤疊在休息籤上面、兩個都整個看得到 ----------------
  if (want('U1')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { pos: 7, autoNext: false, hp: 40, maxHp: 40 }, patch: TAG_ALL });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 60; });
      await setHandTags(page, ['first', 'mint', 'sign', 'first', 'mint', 'sign']); await sleep(400);
      // 出第 0 張（最高那一軸）→ 下一手它在休息
      const act = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), L = E.legalActions(d), c = d.p.hand[0], X = ['c', 'o', 'h'].reduce((m, a) => (c[a] > c[m] ? a : m), 'c');
        return L.find(x => x.i === 0 && x.attr === X) || L.find(x => !x.ace && !x.apex); });
      await throwHold(page, act); await tapGo(page);
      await setHandTags(page, ['first', 'mint', 'sign', 'first', 'mint', 'sign']); await sleep(500);
      const a = await handTags(page);
      const rest = await C(page, () => [...document.querySelectorAll('.dl-p .tiles .tile.v7rest')].map(t => { const r = t.querySelector('.v7r'), g = t.querySelector('.v8t'); if (!r) return { i: t.dataset.i, r: null };
        const pe = r.style.pointerEvents; r.style.pointerEvents = 'auto'; const b = r.getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); r.style.pointerEvents = pe;
        return { i: t.dataset.i, r: !!(e && (e === r || r.contains(e))), h: r.classList.contains('h'), g: !!g }; }));
      await shot(page, 'rest', w, h);
      const tiles = a.tiles.filter(t => t.want), rs = tiles.filter(t => rest.some(x => x.i === t.i));
      record('U1b', size, ok && rest.length > 0 && rest.every(x => x.r && x.g) && rs.length === rest.length && rs.every(t => tagOk(t.m, t.want, U) && t.m.vis && !t.restHit) && tiles.every(t => t.m && t.m.vis) && !errs(page).length,
        `第 7 位、出過第 0 張之後：休息中 ${rest.length} 張（${rest.map(x => `${x.i}${x.h ? ' 橫籤' : ' 兩行籤'} 休息籤看得到 ${x.r}`).join('、')}）；它的籤「${rs.map(t => t.m && t.m.tx).join('、')}」看得到 ${rs.every(t => t.m && t.m.vis)}、跟休息籤相交 ${rs.some(t => t.restHit)}；整手 ${tiles.filter(t => t.m && t.m.vis).length}/${tiles.length} 顆籤看得到；${errTxt(page)}`);
    } catch (e) { record('U1b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U4：戰利品列（新的一趟第一次）＋第一次的小提示 ----------------
  if (want('U4')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: null, idx: 0 }, seen: { firstLoot: false, tip_v8tag: false } });
      await jsClick(page, '[data-a=go]');
      await duelReady(page, 30000); await sleep(500);
      await resolveHands(page, 1, 'thoughtful'); await sleep(300);
      await C(page, () => window.__lab.forceWin());
      await waitScreen(page, 'reward', 20000);
      // 翻開前：沒有籤
      const pre = await C(page, () => ({ down: document.querySelectorAll('.lt-c:not(.up)').length, tags: document.querySelectorAll('.lt-c:not(.up) .v8t').length }));
      await page.waitForFunction(() => document.querySelectorAll('.lt-c').length && document.querySelectorAll('.lt-c:not(.up)').length === 0, null, { timeout: 15000 }).catch(() => {});
      await sleep(400);
      const up = await C(page, () => { const p = window.__lab.run.pending, U = window.DipLabContent.v8.ui;
        return { tags: p.tags || null, tiles: [...document.querySelectorAll('.lt-c')].map(t => { const id = (t.querySelector('[data-cid]') || t).dataset.cid || (t.querySelector('[data-pick]') || { dataset: {} }).dataset.pick, g = t.querySelector('.v8t'), cv = t.querySelector('.lb-cv');
          return { id, k: g ? g.dataset.v8t : null, m: g ? window.__v8m(g, cv || t) : null, aria: cv ? cv.getAttribute('aria-label') || '' : '' }; }), U: U.tag }; });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const tid = up.tags && Object.keys(up.tags)[0], tk = tid && up.tags[tid];
      const upOk = !!tid && tk === 'mint' && up.tiles.filter(t => t.k).length === 1 && up.tiles.every(t => (t.id === tid ? t.k === tk && tagOk(t.m, tk, U) && t.m.inBox && t.aria.includes('・' + U.tag[tk]) : !t.k));
      // 第一次那句說完 → 小提示（等點）。375 寬那句改成吐司、真人要點掉：吐司還在時小提示不出（同一時間只有一則等點的），點掉吐司才出
      const toast = await page.waitForSelector('.lb-toast.say:not(.out)', { timeout: 8000 }).then(() => true, () => false);
      let early = null;
      if (toast) {
        await sleep(2500);
        early = (await softTip(page)).on;
        const tr = await C(page, () => { const e = document.querySelector('.lb-toast.say:not(.out)'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
        if (tr) { await sleep(700); await page.touchscreen.tap(tr.x, tr.y); }
      }
      const t0 = Date.now();
      await page.waitForFunction(() => { const t = document.getElementById('tut'), b = t && t.querySelector('.tut-bub'); return !!(t && t.classList.contains('on') && b && !b.hidden && /來歷/.test(b.textContent)); }, null, { timeout: 15000 }).catch(() => {});
      const ms = Date.now() - t0;
      const s1 = await softTip(page);
      const tagBox = await C(page, () => { const g = document.querySelector('.lt-c.up .v8t'); if (!g) return null; const r = g.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
      await sleep(3000);
      const s2 = await softTip(page);
      await shot(page, 'loot', w, h);
      // 點一下標題（不是任何按鈕）→ 收掉、記成看過
      const hd = await C(page, () => { const e = document.querySelector('.lt-sheet .hd h3'); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      await page.touchscreen.tap(hd.x, hd.y); await sleep(600);
      const s3 = await softTip(page);
      // 收下帶籤那張 → 包包裡帶著
      await jsClick(page, `.lt-c [data-pick="${tid}"]`); await sleep(1200);
      const kept = await C(page, id => ({ tag: (window.__lab.run.tag || {})[id] || null, bag: window.__lab.run.bag.includes(id) }), tid);
      const tipOk = early !== true && s1.on && s1.tx === U.tipTag && s1.hole.some(r => contains(r, tagBox)) && s2.on && s2.tx === U.tipTag && !s2.seen && !s3.on && s3.seen && s3.mem;
      record('U4', size, pre.tags === 0 && upOk && tipOk && kept.bag && kept.tag === tk && !errs(page).length,
        `翻開前 ${pre.down} 張蓋著、籤 ${pre.tags}；翻開後 pending.tags ${J(up.tags)}、畫面上 ${up.tiles.map(t => t.k ? `${t.m.tx} ${t.m.fs}px` : '—').join('／')}；` +
        `${toast ? `第一次那句是吐司（吐司還在時小提示 ${early ? '出了' : '沒出'}、點掉吐司之後）` : '第一次那句在舞台上（泡泡）'}小提示 ${ms} ms 後出「${s1.tx}」圈著籤 ${s1.hole.some(r => contains(r, tagBox))}、3 秒後還在 ${s2.on}（還沒算看過 ${!s2.seen}）、點標題收掉 ${!s3.on} 記成看過 ${s3.seen}；收下 → 包包裡「${kept.tag}」；${errTxt(page)}`);
    } catch (e) { record('U4', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U5：包包、上場面板、賣給老闆 ----------------
  if (want('U5')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { seed: { pos: 6 }, patch: TAG_ALL });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      // 包包
      await jsClick(page, '.lb-bagline [data-a=bag]');
      await page.waitForSelector('.lb-sheet.float.bag', { timeout: 5000 }).catch(() => {}); await sleep(700);
      const look = sel => C(page, sel => { const r = window.__lab.run, s = document.querySelector(sel.root); if (!s) return null; const sr = s.getBoundingClientRect();
        return [...s.querySelectorAll(sel.tile)].map(t => { const id = t.getAttribute(sel.id), g = t.querySelector('.v8t'), cv = t.querySelector(sel.cv) || t, tr = t.getBoundingClientRect();
          // 這張的籤那一塊沒有被面板的底欄／捲動邊蓋住（籤本身不吃點擊：點下去是底下的封面＝在畫面上）；在畫面上的才要求整顆看得到
          const gr = g && g.getBoundingClientRect(), on = (x, y) => { const u = document.elementFromPoint(x, y); return !!u && t.contains(u); };
          const inView = !!gr && on(gr.left + 1.5, gr.top + 1.5) && on(gr.right - 1.5, gr.top + 1.5) && on(gr.left + 1.5, gr.bottom - 1.5) && on(gr.right - 1.5, gr.bottom - 1.5) && tr.top >= Math.max(0, sr.top);
          return { id, want: (r.tag || {})[id] || null, k: g ? g.dataset.v8t : null, m: g ? window.__v8m(g, cv) : null, inView, aria: (sel.aria ? (t.querySelector(sel.aria) || t) : t).getAttribute('aria-label') || '' }; }); }, sel);
      const chk = (L, minFs, aria) => !!L && L.length > 0 && L.every(t => t.want ? (t.k === t.want && tagOk(t.m, t.want, U, minFs) && t.m.inBox && (!t.inView || t.m.vis) && (!aria || t.aria.includes('・' + U.tag[t.want]))) : !t.k);
      const bag = await look({ root: '.lb-sheet.float.bag', tile: '.lb-ct[data-cid]', id: 'data-cid', cv: '.lb-cv', aria: '.lb-cv' });
      await shot(page, 'bag', w, h);
      // 包包點帶籤那張＝唱片資訊那一行
      const bt = bag && bag.find(t => t.want && t.inView);
      let bl = null, wl = '';
      if (bt) { await jsClick(page, `.lb-sheet.float.bag .lb-ct[data-cid="${bt.id}"] .lb-cv`); await infoOpen(page); await sleep(300); bl = await infoLine(page); wl = await wantLine(page, bt.want, 'run'); await closeInfo(page); }
      await jsClick(page, '.lb-sheet.float.bag [data-a=close]'); await sleep(500);
      if (await page.$('.lb-sheet.float.bag')) { await page.keyboard.press('Escape'); await sleep(400); }
      // 上場面板（第 6 位：點上場列「換」）
      await jsClick(page, '.lb-lurow'); await page.waitForSelector('#panel > .lb-sheet.lineup', { timeout: 5000 }).catch(() => {}); await sleep(700);
      const lbt = await look({ root: '.lb-sheet.lineup', tile: '.lu-bt[data-id]', id: 'data-id', cv: '.cv' });
      // 上場格的封面沒有 data-cid（info:false）：照封面的讀屏字「藝人《專輯》」對回包包裡那張
      const lsl = await C(page, () => { const r = window.__lab.run, Ct = window.DipLabContent; return [...document.querySelectorAll('.lb-sheet.lineup .lu-slot')].filter(t => t.querySelector('.lu-mini .lb-cv')).map(t => { const g = t.querySelector('.lu-mini .v8t'), mini = t.querySelector('.lu-mini'), cv = t.querySelector('.lu-mini .lb-cv');
        const lab = (cv.getAttribute('aria-label') || '').split('・')[0], id = r.bag.find(x => Ct.cards[x] && Ct.cards[x].artist + '《' + Ct.cards[x].album + '》' === lab) || null;
        return { id, want: id ? (r.tag || {})[id] || null : null, k: g ? g.dataset.v8t : null, m: g ? window.__v8m(g, mini) : null }; }); });
      await shot(page, 'lineup', w, h);
      await luGo(page);
      if (await page.$('#panel > .lb-sheet.lineup')) { await jsClick(page, '.lb-sheet.lineup [data-a=close]'); await sleep(400); }
      // 賣給老闆
      C(page, () => { window.DipLabEcon.openCounterSell(); }).catch(() => {});
      await page.waitForFunction(() => document.querySelector('.ec-drawer .ec-tile.ec-cs'), null, { timeout: 12000 }).catch(() => {}); await sleep(700);
      const sell = await look({ root: '.ec-drawer', tile: '.ec-tile.ec-cs[data-cid]', id: 'data-cid', cv: '.ec-tcv' });
      await shot(page, 'sell', w, h);
      const okBag = chk(bag, 10, true), okBt = chk(lbt, 9, true), okSell = chk(sell, 9, true);
      const bad = (L, minFs) => (L || []).filter(t => !(t.want ? (t.k === t.want && tagOk(t.m, t.want, U, minFs) && t.m.inBox && (!t.inView || t.m.vis)) : !t.k)).map(t => ({ id: t.id, want: t.want, k: t.k, m: t.m, inView: t.inView }));
      if (process.env.V8_DEBUG) console.log(J({ bag: bad(bag, 10), lbt: bad(lbt, 9), sell: bad(sell, 9), sellAria: (sell || []).map(t => t.aria) }));
      const okSl = lsl.length > 0 && lsl.every(t => t.want ? t.k === t.want && tagOk(t.m, t.want, U, 9) && t.m.inBox : !t.k) && lsl.some(t => t.k);
      const okInfo = !!bl && bl.tx === wl;
      const cnt = L => L ? `${L.filter(t => t.k).length}/${L.filter(t => t.want).length}${L.some(t => 'inView' in t) ? `（整顆在畫面上 ${L.filter(t => t.k && t.inView).length}）` : ''}` : '沒開';
      record('U5', size, okBag && okBt && okSl && okSell && okInfo && !errs(page).length,
        `包包 ${cnt(bag)} 張掛籤（${okBag}、看得到的都整個看得到）、點「${bt && U.tag[bt.want]}」那張＝「${bl && bl.tx}」（要「${wl}」）；上場面板 包包格 ${cnt(lbt)}（${okBt}）、上場格 ${cnt(lsl)}（${okSl}）；賣給老闆 ${cnt(sell)}（${okSell}）；` +
        `字級 ${J([...new Set([].concat(bag || [], lbt || [], lsl, sell || []).filter(t => t.m).map(t => t.m.fs))])}；${errTxt(page)}`);
    } catch (e) { record('U5', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U6：對決裡的備援小提示 ----------------
  if (want('U6')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const U = await (async () => { await openTitle(page, Q('')); return C(page, () => window.DipLabContent.v8.ui); })();
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 }, patch: TAG_ALL, seen: { tip_v8tag: false } });
      await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return b && !b.hidden && b.getAttribute('data-tip') === 'tip_v8tag'; }, null, { timeout: 12000 }).catch(() => {});
      await sleep(400);
      const t1 = await duelTip(page);
      const v = await C(page, () => window.DipLabDuel.api().view()), ti = (v.tags || []).findIndex(Boolean);
      const gb = await C(page, ti => { const g = document.querySelector(`.dl-p .tile[data-i="${ti}"] .v8t`); if (!g) return null; const r = g.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, ti);
      await shot(page, 'tip', w, h);
      await sleep(3000);
      const t2 = await duelTip(page);
      await page.touchscreen.tap(t2.x || w / 2, t2.y || h / 2);
      await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return !b || b.hidden || b.getAttribute('data-tip') !== 'tip_v8tag'; }, null, { timeout: 4000 }).catch(() => {});
      await sleep(400);
      const t3 = await duelTip(page);
      // 下一場不再出：重進同一場（重新整理回標題、繼續）
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]');
      await duelReady(page, 30000).catch(() => {}); await sleep(3500);
      const t4 = await C(page, () => document.querySelector('#tutTip .tut-tip:not([hidden])[data-tip="tip_v8tag"]') ? 1 : 0);
      const okT = ok && t1.on && t1.id === 'tip_v8tag' && t1.tx === U.tipTag && t1.tap && t1.fit && contains(t1.ring, gb) && t2.on && t2.id === 'tip_v8tag' && !(t3.on && t3.id === 'tip_v8tag') && t3.seen && t3.mem && t4 === 0;
      record('U6', size, okT && !errs(page).length,
        `${ok ? '' : '（進對決 duelReady 沒等到）'}手牌第 ${ti} 張有籤：小提示「${t1.tx}」（${t1.id}、等點 ${t1.tap}、圈著籤 ${contains(t1.ring, gb)}、在畫面裡 ${t1.fit}）；3 秒後還在 ${t2.on}；點了收掉 ${!(t3.on && t3.id === 'tip_v8tag')}、記成看過 ${t3.seen}；重進那一場不再出 ${t4 === 0}；${errTxt(page)}`);
    } catch (e) { record('U6', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U7：v8 關（沒有快照的一趟） ----------------
  if (want('U7')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      const STALE = (run, s, Ct) => { run.tag = {}; run.bag.forEach((id, k) => { run.tag[id] = ['first', 'mint', 'sign'][k % 3]; }); };
      await start(page, { seed: { pos: 6 }, v8off: true, patch: STALE });
      const r0 = await C(page, () => ({ v8: window.__lab.run.v8 == null, tag: Object.keys(window.__lab.run.tag || {}).length }));
      await jsClick(page, '.lb-bagline [data-a=bag]'); await page.waitForSelector('.lb-sheet.float.bag', { timeout: 5000 }).catch(() => {}); await sleep(500);
      const nBag = await C(page, () => document.querySelectorAll('.v8t').length);
      await jsClick(page, '.lb-sheet.float.bag [data-a=close]'); await sleep(400);
      await jsClick(page, '.lb-lurow'); await page.waitForSelector('#panel > .lb-sheet.lineup', { timeout: 5000 }).catch(() => {}); await sleep(500);
      const nLu = await C(page, () => document.querySelectorAll('.v8t').length);
      await luGo(page);
      await jsClick(page, '[data-a=go]'); const ok = await duelReady(page, 30000); await sleep(600);
      const d = await C(page, () => { const d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(); return { v8: 'v8' in d, pTag: 'pTag' in d, tags: 'tags' in v, n: document.querySelectorAll('.v8t, .v8c, .v8s, .v8tg').length }; });
      await C(page, () => window.DipLabDuel.api().play(window.DipLabEngine.legalActions(window.__lab.rawDuel()).find(a => !a.ace && !a.apex)));
      await sleep(2500);
      const n2 = await C(page, () => document.querySelectorAll('.v8t, .v8c, .v8s, .v8tg').length);
      record('U7', size, r0.v8 && r0.tag > 0 && nBag === 0 && nLu === 0 && ok && !d.v8 && !d.pTag && !d.tags && d.n === 0 && n2 === 0 && !errs(page).length,
        `run.v8 沒有 ${r0.v8}（存檔裡殘留 ${r0.tag} 個籤）：包包 ${nBag}、上場面板 ${nLu}、對決 ${d.n}（duel.v8 ${d.v8}、pTag ${d.pTag}、view().tags ${d.tags}）、出一手後 ${n2}；${errTxt(page)}`);
    } catch (e) { record('U7', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
}


// ===================================================================================== 第二部分（第 4 棒：盲選、委託、第一次）
const SHOTS2 = process.env.V8_SHOTS2 || '/tmp/claude-0/s/913273823859/scratchpad/v8/shots/u2';
try { fs.mkdirSync(SHOTS2, { recursive: true }); } catch (_) {}
const shot2 = (page, name, w, h) => page.screenshot({ path: `${SHOTS2}/u2-${name}-${w}x${h}.png` }).catch(() => {});
const SEEN2 = { v8blind: true, v8ask: true };
// 假播放器（e2e-bgm 那一套的精簡版）：試聽網址只回 64 bytes、記下每一次 play 的那張（fx.js 讀 window.__dipFakeAudio）
const FAKE = () => {
  window.__dipFakeAudio = { calls: [] };
  const of = window.fetch;
  window.fetch = function (u) { const s = String((u && u.url) || u); if (/itunes-assets\//.test(s)) return Promise.resolve(new Response(new ArrayBuffer(64), { status: 200 })); return of.apply(this, arguments); };
  try { Object.defineProperty(navigator, 'audioSession', { value: { type: 'auto' }, configurable: true }); } catch (_) {}
};
const audioIds = page => C(page, () => (window.__dipFakeAudio ? window.__dipFakeAudio.calls : []).map(c => c.id));
const box = (page, sel) => C(page, s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; }, sel);
const tapBox = async (page, sel, dx, dy) => { const b = await box(page, sel); if (!b) return null; await page.touchscreen.tap(dx == null ? b.cx : b.x + dx, dy == null ? b.cy : b.y + dy); return b; };
const until = async (page, f, a, ms = 5000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const askV = page => C(page, () => window.DipLabEngine.askView(window.__lab.run, window.DipLabContent));
const ecDbg = page => C(page, () => window.DipLabEcon.debug());
// 抽屜放得下（e2e-econ 第 2 項的量法）：抽屜內容不溢出（或走格子自己捲的 .ec-scroll）、整個在畫面裡、整頁不捲（#app 本身 overflow hidden，不量它）
const drawerFit = page => C(page, () => { const el = document.querySelector('.ec-drawer'); if (!el) return null; const r = el.getBoundingClientRect(), de = document.documentElement;
  return { sh: el.scrollHeight, ch: el.clientHeight, top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight, docY: de.scrollHeight - innerHeight, docX: de.scrollWidth - innerWidth, grid: el.classList.contains('ec-scroll') }; });
const drawerOk = m => !!m && (m.grid || m.sh <= m.ch + 1) && m.top >= -0.5 && m.bottom <= m.vh + 0.5 && m.docY <= 1 && m.docX <= 1;
const toasts = page => C(page, () => [...document.querySelectorAll('.lb-toast')].map(e => e.textContent));
// 截圖前等那個東西淡入完（泡泡、吐司都是淡入的；偵測到就截會截到透明的）
const opaque = (page, sel, ms = 1500) => until(page, s => { const e = [...document.querySelectorAll(s)].pop(); return !!e && getComputedStyle(e).opacity === '1'; }, sel, ms);
const saveV8 = page => C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); return { v8: s.v8 || null, seen: s.seen || {} }; });
// 抽屜開好、人走到了（走路中抽屜的鈕不收點擊）
const drawerReady = page => until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.open && !d.walking && document.querySelector('.ec-drawer .ec-one, .ec-drawer .ec-ask')); }, null, 10000);
// 抽屜翻到某一張（翻箱子：不算點擊）
const flipTo = async (page, id) => { const d = await ecDbg(page), i = d.ids.indexOf(id); if (i >= 0 && i !== d.idx) { await C(page, i => { const b = document.querySelector('.ec-drawer .ec-th[data-i="' + i + '"]'); if (b) b.click(); }, i); await sleep(700); } return i; };
// 等熟客進門、停下來（活店）：回他那一格
const waitRegular = async (page, who, ms = 25000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const cs = await C(page, () => window.__lab.crowd.state());
    const sl = cs && cs.ask && cs.ask.done && (cs.slots || []).find(x => x.on && x.who === who && !x.walking && !x.hidden);
    if (sl) return { cs, sl };
    await sleep(300);
  }
  return null;
};

// 改版前的 game-lab：git archive 到 scratchpad、其他頂層檔案用連結，另開一個本機伺服器（只關自己開的）
let HEAD_SRV = null;
async function headBase() {
  if (process.env.V8_HEAD) return process.env.V8_HEAD.replace(/\/+$/, '');
  if (HEAD_SRV) return HEAD_SRV.base;
  const root = new URL('../../', import.meta.url).pathname.replace(/\/+$/, '');
  // 改版前＝HEAD 往回第一個還沒有 C.v8 的提交（v8 提交之後 HEAD 本身就有 v8，不能拿來當基準）；V8_BASE_REV 可指定
  const git = a => execFileSync('git', ['-C', root].concat(a)).toString();
  let rev = process.env.V8_BASE_REV || null;
  if (!rev) for (const c of git(['rev-list', '--first-parent', '--max-count=60', 'HEAD']).trim().split('\n')) {
    let tx = ''; try { tx = git(['show', c + ':game-lab/content.js']); } catch (_) { continue; }
    if (!/\bC\.v8 = \{/.test(tx)) { rev = c; break; }
  }
  if (!rev) throw new Error('找不到改版前的提交（V8_BASE_REV 指定）');
  const sha = git(['rev-parse', rev]).trim().slice(0, 12);
  const dir = process.env.V8_HEAD_DIR || `/tmp/claude-0/s/913273823859/scratchpad/v8/head-${sha}`;
  if (!fs.existsSync(dir + '/game-lab/index.html')) {
    fs.mkdirSync(dir, { recursive: true });
    execFileSync('bash', ['-c', `git -C "${root}" archive ${sha} game-lab | tar -x -C "${dir}"`]);
    for (const f of fs.readdirSync(root)) if (f !== 'game-lab' && f !== '.git' && !fs.existsSync(dir + '/' + f)) fs.symlinkSync(root + '/' + f, dir + '/' + f);
  }
  const srv = spawn('python3', ['-u', '-m', 'http.server', '0', '--bind', '127.0.0.1', '--directory', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  const port = await new Promise((res, rej) => { let b = ''; const on = d => { b += d; const m = /port (\d+)/.exec(b); if (m) res(+m[1]); }; srv.stdout.on('data', on); srv.stderr.on('data', on); setTimeout(() => rej(new Error('HEAD 伺服器沒起來 ' + b)), 10000); });
  HEAD_SRV = { srv, base: `http://127.0.0.1:${port}`, sha };
  return HEAD_SRV.base;
}
// 固定亂數（mulberry32）：人物的待機相位等用 Math.random 的地方兩邊一樣
const RNG = () => { let a = 20261210; Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// 假時鐘往前推（每 100 ms 讓頁面喘一下，載圖、字型照真的時間）
const clockUntil = async (page, f, ms) => { for (let t = 0; t < ms; t += 100) { if (await page.evaluate(f).catch(() => false)) return true; await page.clock.runFor(100); await sleep(15); } return false; };
const clockRun = async (page, ms) => { for (let t = 0; t < ms; t += 100) { await page.clock.runFor(100); await sleep(15); } };
// 店裡的人（老闆、你、客人）在畫面上的框：拿兩個熱點的場景格與畫面點換算；人＝腳底往上 56 格、左右各 15 格（頭上的表情符號也算進去）
const ACTOR_RECTS = () => {
  const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), pts = sh.hotPoints(); let a = null, b = null;
  for (const p of pts) { for (const q of pts) if (Math.abs(p.art[0] - q.art[0]) > 30 && Math.abs(p.art[1] - q.art[1]) > 30) { a = p; b = q; break; } if (a) break; }
  if (!a) return [];
  const sx = (b.x - a.x) / (b.art[0] - a.art[0]), sy = (b.y - a.y) / (b.art[1] - a.art[1]), X = x => hb.left + a.x + (x - a.art[0]) * sx, Y = y => hb.top + a.y + (y - a.art[1]) * sy;
  return ['p', 'f', 'o'].map(id => sh.pos(id)).filter(q => q && !q.hidden).map(q => [Math.floor(X(q.x - 18)), Math.floor(Y(q.y - 58)), Math.ceil(X(q.x + 18)), Math.ceil(Y(q.y + 4))]);   // ±18 格：手上拿著唱片、走路擺手的那幾格會多出 1–2 格（430×932 實測框外一條 1 點寬）
};
// 拍一份「?v8=0 的來客畫面＋新進那箱的抽屜」（base＝哪一個伺服器；v8off＝種檔前把 content 的 v8 關掉；v8on＝對照組，不帶 ?v8=0）
async function v0Shots(browser, w, h, base, o = {}) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
  try {
    await page.addInitScript(RNG);
    await page.clock.install({ time: new Date('2026-12-01T20:00:00+08:00') });
    const url = `${base}/game-lab/index.html?debug=1&seed=${SEED}${o.v8on ? '' : '&v8=0'}`;
    const title = () => window.__lab && window.__lab.screen && window.__lab.screen() === 'title';
    // 假時鐘一律推固定的量（店景時間、選中框的虛線、眨眼都照它走：兩頁推得一樣多＝同一格）；推完還沒到才多推（照實記在 late）
    let late = 0;
    const fixed = async (ms, f) => { await clockRun(page, ms); if (f && !(await page.evaluate(f).catch(() => false))) { late++; await clockUntil(page, f, 20000); } };
    await page.goto(url); await fixed(3000, title);
    if (o.v8off) await C(page, () => { window.DipLabContent.v8.on = false; });
    await seedRun(page, Object.assign({ seen: seenAll() }, MAIN, { pos: 9, money: 6000 }));
    await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.player = { name: '你', avatar: { head: 'neat', hair: 'k', shirt: 'b', pants: 'k', skin: 's' } }; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); });
    await page.goto(url); await fixed(3000, title);
    await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 8000 }).catch(() => {});
    await clockRun(page, 1000);
    await C(page, () => document.querySelector('[data-a=cont]').click());
    await fixed(8000, () => window.__lab.screen() === 'night');
    // 一拍＝連拍三張（間隔 100 ms）：選中那一箱的虛線框一明一暗（每 1/6 秒換一次），兩頁對到同一相位的那一張就算
    const snap3 = async () => { const out = []; for (let i = 0; i < 3; i++) { if (i) await page.clock.runFor(100); await sleep(30); out.push((await page.screenshot({ animations: 'disabled' })).toString('base64')); } return out; };
    // 封面圖是真的網路載入（不吃假時鐘）：機器忙的時候 HEAD 那頁可能還有一張沒畫上去（390×664 實測一塊 14×12 的差三次都一樣）→ 先等網路靜下來、兩頁一樣再推 300 ms 讓舞台重畫
    const settle = async () => { await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {}); await clockRun(page, 300); };
    await settle();
    const night = await snap3(), mN = await C(page, ACTOR_RECTS);
    const dom1 = await C(page, () => ({ v8: document.querySelectorAll('.v8ask, .v8askw, .v8pop, .cw-askmk, .ds-say.v8s, .v8t').length, blind: window.__lab.stage.blindState ? window.__lab.stage.blindState() : null }));
    await C(page, () => { window.DipLabEcon.openBin('new'); });
    await clockRun(page, 3000);
    await settle();
    // 抽屜那一張只比抽屜本身（上面的舞台在來客畫面那一張比過了；抽屜開著時選中那一箱的虛線框一明一暗，相位跟著開抽屜那一格走）
    const drawer = await snap3(), mD = await C(page, () => { const d = document.querySelector('.ec-drawer'); return d ? [[0, 0, innerWidth, Math.floor(d.getBoundingClientRect().top) - 1]] : []; });
    const dom2 = await C(page, () => ({ v8: document.querySelectorAll('.ec-pk, .ec-thpk, .ec-unw, .ec-ask, .v8t').length, first: window.DipLabEcon.debug().ids[0] || null }));
    return { night, drawer, mN, mD, dom1, dom2, late, errs: errs(page) };
  } finally { await ctx.close(); }
}
// 兩張 PNG 的差；skip＝不比的框（[x0, y0, x1, y1]，畫面 px）：店裡的人（眨眼、呼吸、老闆的手照店景時間走，兩頁的時間點對不齊）
async function pxDiff(browser, a, b, skip) {
  const { ctx, page } = await newPage(browser, 100, 100, { dpr: 1 });
  try {
    await page.setContent('<html><body></body></html>');
    return await C(page, async ([a, b, skip]) => {
      const load = s => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + s; });
      const [ia, ib] = await Promise.all([a, b].map(load));
      const W = ia.width, H = ia.height;
      if (ib.width !== W || ib.height !== H) return { n: -1 };
      const px = im => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, W, H).data; };
      const da = px(ia), db = px(ib), out = q => skip.some(r => q[0] >= r[0] && q[0] <= r[2] && q[1] >= r[1] && q[1] <= r[3]);
      let n = 0, masked = 0, bb = null;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; if (da[k] === db[k] && da[k + 1] === db[k + 1] && da[k + 2] === db[k + 2]) continue; if (out([x, y])) { masked++; continue; } n++; bb = bb ? [Math.min(bb[0], x), Math.min(bb[1], y), Math.max(bb[2], x), Math.max(bb[3], y)] : [x, y, x, y]; }
      return { n, masked, bb };
    }, [a, b, skip || []]);
  } finally { await ctx.close(); }
}

async function runSize2(browser, w, h, first) {
  const size = `${w}x${h}`;

  // ---------------- U8：盲選 ----------------
  if (want('U8')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 3000 }, seen: SEEN2 });       // 第 9 位那一包帶籤（近全新）：順便看翻開那張的籤
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const bv = await C(page, () => window.DipLabEngine.blindView(window.__lab.run, window.DipLabContent));
      const bs0 = await C(page, () => window.__lab.stage.blindState());
      await shot2(page, 'blind-stage', w, h);
      const hot = await tapHot(page, `h => h.id === 'bin:new'`);
      await page.waitForSelector('.ec-drawer .ec-one', { timeout: 8000 }).catch(() => {});
      await sleep(1500);
      const d0 = await ecDbg(page);
      const look = await C(page, () => {
        const one = document.querySelector('.ec-drawer .ec-one'), pk = one && one.querySelector('.ec-pk'), wd = pk && pk.querySelector('.ec-pkw'), bt = one && one.querySelector('[data-a=blind]'), pv = one && one.querySelector('.ec-bpv'), th = document.querySelector('.ec-drawer .ec-th[data-i="0"]');
        const R = e => e.getBoundingClientRect(), inside = (a, b) => a.left >= b.left - .5 && a.right <= b.right + .5 && a.top >= b.top - .5 && a.bottom <= b.bottom + .5;
        return { pk: !!pk, words: wd ? [...wd.children].map(e => e.textContent) : [], wordsTx: wd ? wd.textContent : '', wIn: !!(pk && wd && inside(R(wd), R(pk))), bt: bt ? bt.textContent : '', pv: pv ? pv.textContent : '', thpk: !!(th && th.classList.contains('ec-thpk')), cover: !!(one && one.querySelector('.ec-cv img, img.ec-cvimg')) };
      });
      const sc0 = await drawerFit(page);
      await shot2(page, 'blind-pack', w, h);
      // 買：拆紙（≤1.2 秒）、拆的時候吐司還沒出
      const t0 = Date.now();
      await tapBox(page, '.ec-drawer .ec-one [data-a=blind]');
      await sleep(120);
      const mid = await C(page, () => ({ unw: window.DipLabEcon.debug().unw, layer: !!document.querySelector('.ec-unw'), toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }));
      await sleep(250); await shot2(page, 'blind-unwrap', w, h);
      await until(page, () => !window.DipLabEcon.debug().unw, null, 4000);
      const ms = Date.now() - t0;
      await sleep(500);
      const fin = await C(page, () => { const r = window.__lab.run, B = r.shop.blind, one = document.querySelector('.ec-drawer .ec-one'), g = one && one.querySelector('.v8t');
        return { id: B && B.id, bought: !!(B && B.bought), tag: B && B.tag || null, bag: r.bag.includes(B && B.id), rtag: (r.tag || {})[B && B.id] || null, chip: g ? g.textContent : null, chipK: g ? g.dataset.v8t || g.className : null,
          album: B && window.DipLabContent.cards[B.id] ? window.DipLabContent.cards[B.id].album : '', toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|'), pk: !!document.querySelector('.ec-drawer .ec-one .ec-pk') }; });
      await opaque(page, '.lb-toast'); await shot2(page, 'blind-open', w, h);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer'), null, 5000); await sleep(800);
      const bs1 = await C(page, () => window.__lab.stage.blindState());
      const wOk = bv && look.words.length === 3 && bv.words.every((x, i) => look.words[i] === x);
      const ok = !!bv && !!bs0 && bs0.bin === 'new' && !!hot && d0.ids[0] === '#blind' && d0.idx === 0 && look.pk && wOk && look.wIn && look.bt === U.blindBuy && /1,500/.test(look.pv) && look.thpk && drawerOk(sc0) &&
        mid.unw && mid.layer && !mid.toast.includes(fin.album) && ms <= 1300 && fin.bought && fin.bag && !fin.pk && fin.toast.includes('《' + fin.album + '》') &&
        (fin.tag ? fin.rtag === fin.tag && fin.chip === U.tag[fin.tag] : !fin.rtag && !fin.chip) && bs1 === null && !errs(page).length;
      record('U8', size, ok, `舞台小包 ${J(bs0)}；真點箱子 ${hot ? hot.id : '沒點到'} → 抽屜第一格 ${d0.ids[0]}（idx ${d0.idx}）：牛皮紙 ${look.pk}、手寫詞 ${J(look.words)}（要 ${J(bv && bv.words)}、在紙上 ${look.wIn}）、` +
        `價錢「${look.pv}」、鈕「${look.bt}」、縮圖列第一格牛皮紙 ${look.thpk}、捲動 ${J(sc0)}；買了 0.12 秒：拆紙中 ${mid.unw}／那一層 ${mid.layer}、吐司「${mid.toast}」；拆完 ${ms} ms；` +
        `翻開《${fin.album}》進包包 ${fin.bag}、籤 ${fin.tag}（run.tag ${fin.rtag}、封面「${fin.chip}」）、吐司「${fin.toast}」；關抽屜後小包 ${J(bs1)}；${errTxt(page)}`);
    } catch (e) { record('U8', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
  // ---------------- U8b：點一下略過；小包真的畫在舞台上 ----------------
  if (want('U8b')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 6, money: 3000 }, seen: SEEN2 });
      // 小包那一塊（場景格 → 畫面座標：拿兩個熱點的場景格與畫面點換算）
      const rect = await C(page, () => {
        const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), B = st.blindState(); if (!B || !B.rect) return null;
        const pts = sh.hotPoints(); let a = null, b = null;
        for (const p of pts) for (const q of pts) if (Math.abs(p.art[0] - q.art[0]) > 30 && Math.abs(p.art[1] - q.art[1]) > 30) { a = p; b = q; break; }
        if (!a) return null;
        const sx = (b.x - a.x) / (b.art[0] - a.art[0]), sy = (b.y - a.y) / (b.art[1] - a.art[1]);
        const x = hb.left + a.x + (B.rect[0] - a.art[0] - 0.5) * sx, y = hb.top + a.y + (B.rect[1] - a.art[1] - 0.5) * sy;
        return { x: Math.round(x), y: Math.round(y), w: Math.round(B.rect[2] * sx), h: Math.round(B.rect[3] * sy) };
      });
      let px = null;
      if (rect) {
        const clip = { x: Math.max(0, rect.x), y: Math.max(0, rect.y), width: rect.w, height: rect.h };
        const on = (await page.screenshot({ clip })).toString('base64');
        await C(page, () => { window.__lab.stage.blind(null); }); await sleep(400);
        const off = (await page.screenshot({ clip })).toString('base64');
        await C(page, () => { window.__lab.stage.blind(function () { var r = window.__lab.run, v = r && window.DipLabEngine.blindView(r, window.DipLabContent); return window.__lab.screen() === 'night' && v && !v.bought && v.why !== 'notNow' ? { bin: 'new' } : null; }); });
        const dd = await pxDiff(browser, on, off);
        px = { rect, n: dd.n, area: rect.w * rect.h };
      }
      await C(page, () => { window.DipLabEcon.openBin('new'); });
      await page.waitForSelector('.ec-drawer .ec-one [data-a=blind]', { timeout: 8000 }).catch(() => {});
      await sleep(1200);
      await tapBox(page, '.ec-drawer .ec-one [data-a=blind]');
      await sleep(150);
      const u1 = (await ecDbg(page)).unw;
      const t0 = Date.now();
      await tapBox(page, '.ec-drawer .ec-one');                      // 點一下＝略過
      await until(page, () => !window.DipLabEcon.debug().unw, null, 2000);
      const ms = Date.now() - t0;
      await sleep(200);
      const fin = await C(page, () => { const r = window.__lab.run, B = r.shop.blind, c = B && window.DipLabContent.cards[B.id]; return { bag: r.bag.includes(B && B.id), album: c ? c.album : '', toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }; });
      await opaque(page, '.lb-toast'); await shot2(page, 'blind-skip', w, h);
      const ok = !!px && px.n >= px.area * 0.25 && u1 && ms <= 300 && fin.bag && fin.toast.includes('《' + fin.album + '》') && !errs(page).length;
      record('U8b', size, ok, `舞台小包那一塊 ${J(px && px.rect)}：畫／不畫差 ${px ? px.n : '?'} 點（面積 ${px ? px.area : '?'}）；拆紙中 ${u1} → 點一下 ${ms} ms 就翻開、進包包 ${fin.bag}、吐司「${fin.toast}」；${errTxt(page)}`);
    } catch (e) { record('U8b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
  // ---------------- U8c：減少動態 ----------------
  if (want('U8c')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await start(page, { q: Q(''), seed: { pos: 6, money: 3000 }, seen: SEEN2 });
      const bs = await C(page, () => window.__lab.stage.blindState());
      await C(page, () => { window.DipLabEcon.openBin('new'); });
      await page.waitForSelector('.ec-drawer .ec-one [data-a=blind]', { timeout: 8000 }).catch(() => {});
      await sleep(1200);
      await tapBox(page, '.ec-drawer .ec-one [data-a=blind]');
      await sleep(100);
      const r = await C(page, () => { const run = window.__lab.run, B = run.shop.blind, c = B && window.DipLabContent.cards[B.id];
        return { unw: window.DipLabEcon.debug().unw, layer: !!document.querySelector('.ec-unw'), pk: !!document.querySelector('.ec-drawer .ec-one .ec-pk'), bag: run.bag.includes(B && B.id), album: c ? c.album : '', toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }; });
      const ok = !!bs && bs.rm && !r.unw && !r.layer && !r.pk && r.bag && r.toast.includes('《' + r.album + '》') && !errs(page).length;
      record('U8c', size, ok, `減少動態：小包 ${J(bs)}（rm＝不晃）；買了 0.1 秒：拆紙中 ${r.unw}、那一層 ${r.layer}、還是牛皮紙 ${r.pk}、進包包 ${r.bag}、吐司「${r.toast}」；${errTxt(page)}`);
    } catch (e) { record('U8c', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U9：委託（活店；從「！」到換好籤，數點擊） ----------------
  if (want('U9')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500,
        patch: (run, s) => { s.settings.sound = true; s.regulars = Object.assign(s.regulars || {}, { tv: { first: true, said: [] } }); } });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const A = await askV(page), L = A.lines;
      const reg = await waitRegular(page, A.who);
      await sleep(1200);
      const hp = await C(page, who => { const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), byId = {}; (st.hotspots() || []).forEach(h => { byId[h.id] = h; });
        const q = sh.hotPoints().find(p => byId[p.id] && byId[p.id].action === 'talk:' + who); return q ? { x: hb.left + q.x, y: hb.top + q.y } : null; }, A.who);
      const mk = await box(page, '.cw-askmk');
      const mkN = await C(page, () => document.querySelectorAll('.cw-askmk').length);
      await shot2(page, 'ask-mark', w, h);
      let clicks = 0;
      const p1 = await tapHot(page, `h => h.action === 'talk:${A.who}'`); if (p1) clicks++;
      await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.open, 8000);
      const s1 = await C(page, () => window.__lab.crowd.talk());
      const pl1 = await box(page, '.ds-say.chat .pl');
      await opaque(page, '.ds-say.chat'); await shot2(page, 'ask-chat-1', w, h);
      await sleep(3000);
      const s1b = await C(page, () => window.__lab.crowd.talk());
      const mk1 = await C(page, () => document.querySelectorAll('.cw-askmk').length);
      // ▶（聽：不算）
      await tapBox(page, '.ds-say.chat .pl');
      await until(page, id => (window.__dipFakeAudio.calls || []).some(c => c.id === id), A.id, 4000);
      const au = await audioIds(page);
      const plOn = await C(page, () => !!document.querySelector('.ds-say.chat .pl.on'));
      const s1c = await C(page, () => window.__lab.crowd.talk());
      // 第二段（提示＋「還有呢？」）
      await tapBox(page, '.ds-say.chat', 10, 8); clicks++;
      await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.hint, 4000);
      await sleep(300);
      const s2 = await C(page, () => window.__lab.crowd.talk());
      const nx2 = await C(page, () => { const e = document.querySelector('.ds-say.chat .nx.tx2'); return e ? e.textContent : null; });
      const mk2 = await C(page, () => document.querySelectorAll('.cw-askmk').length);
      const sv = await saveV8(page);
      await opaque(page, '.ds-say.chat'); await shot2(page, 'ask-chat-2', w, h);
      await tapBox(page, '.ds-say.chat', 10, 8); clicks++;
      await until(page, t => { const s = window.__lab.crowd.talk(); return !!(s && s.text === t); }, L.ini, 4000);
      const s3 = await C(page, () => window.__lab.crowd.talk());
      // 那一箱（翻箱子：不算）
      const bh = await tapHot(page, `h => h.id === 'bin:${A.bin}'`);
      await page.waitForSelector('.ec-drawer .ec-one', { timeout: 8000 }).catch(() => {});
      await sleep(1500);
      const ti = await flipTo(page, A.id);
      const m0 = await C(page, () => window.__lab.run.money);
      await tapBox(page, '.ec-drawer .ec-one [data-a=buy]'); clicks++;
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askGot'); }, null, 4000);
      await sleep(400);
      const got = await C(page, id => ({ sub: window.DipLabEcon.debug().sub, q: (document.querySelector('.ec-drawer .ec-askq') || {}).textContent || '', keep: (document.querySelector('.ec-drawer [data-a=askKeep]') || {}).textContent || '', give: (document.querySelector('.ec-drawer [data-a=askGive]') || {}).textContent || '',
        money: window.__lab.run.money, inBag: window.__lab.run.bag.includes(id), state: window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state }), A.id);
      const scG = await drawerFit(page);
      await shot2(page, 'ask-got', w, h);
      await tapBox(page, '.ec-drawer [data-a=askGive]'); clicks++;
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askSwap'); }, null, 4000);
      await sleep(400);
      const sw = await C(page, () => { const A = window.DipLabEngine.askView(window.__lab.run, window.DipLabContent), dr = document.querySelector('.ec-drawer');
        const t = [...dr.querySelectorAll('[data-a=apick]')]; return { swap: A.swap || [], all: t.length, on: t.filter(b => !b.disabled).map(b => b.dataset.cid || b.getAttribute('data-id')), hd: dr.textContent, askt: (dr.querySelector('.ec-askt') || {}).textContent || '', scroll: window.DipLabEcon.debug().scroll }; });
      const scS = await drawerFit(page);
      await shot2(page, 'ask-swap', w, h);
      const pick = await C(page, () => { const b = [...document.querySelectorAll('.ec-drawer [data-a=apick]')].find(b => !b.disabled && !b.querySelector('.v8t')); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: b.dataset.cid || b.getAttribute('data-id') }; });
      if (pick) { await page.touchscreen.tap(pick.x, pick.y); clicks++; }
      await until(page, () => window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state === 'done', null, 4000);
      await sleep(500);
      const done = await C(page, () => { const r = window.__lab.run; return { tag: r.tag || {}, money: r.money, toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|'), sub: window.DipLabEcon.debug().sub }; });
      const pickId = pick && (pick.id || null);
      const album = await C(page, id => { const c = id && window.DipLabContent.cards[id]; return c ? c.album : ''; }, pickId);
      await shot2(page, 'ask-done', w, h);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer') && window.__lab.screen() === 'night', null, 5000); await sleep(900);
      const after = await C(page, () => ({ bar: !!document.querySelector('.v8ask'), mk: document.querySelectorAll('.cw-askmk').length, ask: (window.__lab.crowd.state() || {}).ask || null }));
      const swapOk = sw.on.length === sw.swap.length && sw.on.every(id => sw.swap.includes(id));
      const markOk = mkN === 1 && !!mk && !!hp && Math.abs(mk.cx - hp.x) < 40 && mk.b < hp.y;
      const ok = !!reg && markOk && !!p1 && s1 && s1.cat === 'ask' && s1.play === A.id && s1.wait && !!pl1 && s1b && s1b.i === s1.i && s1b.text === L.open && mk1 === 1 && au.includes(A.id) && plOn && s1c.i === s1.i &&
        s2 && s2.text === L.hint && nx2 && nx2.includes(L.more) && mk2 === 0 && sv.v8 && sv.v8.told && s3 && s3.text === L.ini && !s3.more && !!bh && ti >= 0 &&
        got.sub && got.sub.kind === 'askGot' && got.q === L.got && got.keep === L.keep && got.give === L.give && got.money === m0 - A.price && !got.inBag && got.state === 'got' && drawerOk(scG) &&
        sw.askt.includes(A.name) && sw.askt.includes(L.thanks) && sw.hd.includes(L.pick) && swapOk && sw.all > 0 && drawerOk(scS) &&
        !!pickId && done.tag[pickId] === A.k && done.money === m0 && done.toast.includes(U.askDone.replace('{album}', album).replace('{tag}', U.tag[A.k])) && !done.sub &&
        !after.bar && after.mk === 0 && !after.ask && clicks <= 6 && !errs(page).length;
      record('U9', size, ok, `${A.name}（${A.who}）找《${A.id}》（${A.binZh}、${A.price}）：進門停下 ${!!reg}、頭上「！」${mkN} 個（在他頭上 ${markOk}）→ 點他 → 「${s1 && s1.text}」（▶ ${s1 && s1.play}、等點 ${s1 && s1.wait}；3 秒後還在 ${s1b && s1b.i === s1.i}；` +
        `按 ▶ 放了 ${J(au)}、鈕亮 ${plOn}、沒換句 ${s1c && s1c.i === s1.i}）→「${s2 && s2.text}」（鈕「${nx2}」、「！」剩 ${mk2}、記成聽過 ${!!(sv.v8 && sv.v8.told)}）→「${s3 && s3.text}」→ 點${A.binZh}那箱、翻到第 ${ti} 張 → 買：` +
        `確認「${got.q}」［${got.keep}］［${got.give}］、錢 ${m0}→${got.money}、不在包包 ${!got.inBag}、捲動 ${J(scG)} → 交給老闆：換籤面板「${sw.askt}」、${sw.all} 格能點 ${sw.on.length}（swap ${sw.swap.length}、一致 ${swapOk}）、抽屜捲動 ${sw.scroll}／${J(scS)} → ` +
        `點《${album}》：籤 ${done.tag[pickId]}、錢回到 ${done.money}、吐司「${done.toast}」；關抽屜：細條 ${after.bar}、「！」${after.mk}、導演的委託 ${J(after.ask)}；點了 ${clicks} 下（≤6）；${errTxt(page)}`);
    } catch (e) { record('U9', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U10：冷知識保證段照舊先講 ----------------
  if (want('U10')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q('&crowd=1'), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1500, patch: (run, s) => { s.settings.sound = true; } });
      const A = await askV(page), L = A.lines;
      const tv0 = await C(page, () => { const r = window.__lab.crowd.regulars(); return !!(r && r.tv && r.tv.first); });
      const reg = await waitRegular(page, A.who);
      await sleep(800);
      await C(page, who => window.__lab.crowd.chat(who), A.who);
      await until(page, () => { const s = window.__lab.crowd.talk(); return !!(s && s.text && !s.pending); }, null, 8000);
      const seq = [];
      for (let g = 0; g < 16; g++) {
        const s = await C(page, () => window.__lab.crowd.talk()); if (!s || !s.text) break;
        seq.push({ i: s.i, cat: s.cat, text: s.text, quote: !!s.quote, hold: s.hold || null, play: s.play || null });
        if (s.text === L.open) break;
        await C(page, () => window.__lab.crowd.next()); await sleep(150);
      }
      const last = seq[seq.length - 1] || {}, firstAsk = seq.findIndex(x => x.text === L.open);
      await opaque(page, '.ds-say.chat'); await shot2(page, 'ask-trivia', w, h);   // 透過 API 叫他講（不是真點）：老闆今天留的那張那句還在，跟他的泡泡疊著是測試才有的樣子
      await C(page, () => window.__lab.crowd.next()); await sleep(200);
      const nx = await C(page, () => window.__lab.crowd.talk());
      const tv1 = await C(page, () => { const r = window.__lab.crowd.regulars(); return !!(r && r.tv && r.tv.first); });
      const ok = !tv0 && !!reg && firstAsk > 0 && seq.slice(0, firstAsk).some(x => x.quote) && seq[0].text !== L.open && !!seq[0].hold && last.hold === null && last.play === A.id && nx && nx.text === L.hint && tv1 && !errs(page).length;
      record('U10', size, ok, `保證段講過 ${tv0} → 點${A.name}：先 ${firstAsk} 泡冷知識（${J(seq.slice(0, firstAsk).map(x => (x.quote ? '「' : '') + x.text.slice(0, 10)))}、拿著 ${seq[0] && seq[0].hold}）→「${last.text}」（放下 ${last.hold === null}、▶ ${last.play}）→「${nx && nx.text}」；` +
        `記成講過保證段 ${tv1}；${errTxt(page)}`);
    } catch (e) { record('U10', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U11：細條（活店關）、買到還沒決定、先留著 ----------------
  if (want('U11')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await page.addInitScript(FAKE);
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 1200, patch: (run, s) => { s.settings.sound = true; } });
      const A = await askV(page), L = A.lines;
      const bar = await box(page, '.lb-night .v8askw .v8ask'), go = await box(page, '.lb-night [data-a=go]');
      const barTx = await C(page, () => (document.querySelector('.v8ask') || {}).textContent || '');
      // 矮螢幕（375×548）：細條收成「下一位」左邊一格（.v8askw.cmp）：同一排、等高、在左邊；字＝熟客名字，整段在 aria-label
      const cmp = await C(page, () => { const w = document.querySelector('.v8askw.cmp'), b = w && w.querySelector('.v8ask'); return w ? { aria: b.getAttribute('aria-label') || '', row: !!w.closest('.v8gorow') } : null; });
      const sc = await noScroll(page);
      await shot2(page, 'ask-bar', w, h);
      const popTx = () => C(page, () => { const e = document.querySelector('.v8pop'); return e ? { tx: (e.querySelector('.tx') || {}).textContent || '', pl: !!e.querySelector('.pl'), nx: (e.querySelector('.nx') || {}).textContent || '' } : null; });
      await tapBox(page, '.v8ask'); await sleep(350);
      const p1 = await popTx();
      await shot2(page, 'ask-pop', w, h);
      if (p1 && p1.pl) { await tapBox(page, '.v8pop .pl'); await until(page, id => (window.__dipFakeAudio.calls || []).some(c => c.id === id), A.id, 4000); }
      const au = await audioIds(page);
      await sleep(3000);
      const p1b = await popTx();
      await tapBox(page, '.v8pop', 12, 8); await sleep(300);
      const p2 = await popTx();
      const sv = await saveV8(page);
      await tapBox(page, '.v8pop', 12, 8); await sleep(300);
      const p3 = await popTx();
      await tapBox(page, '.v8pop', 12, 8); await sleep(300);
      const p4 = await popTx();
      // 聽過再點＝提示（▶）＋名字；點外面收
      await tapBox(page, '.v8ask'); await sleep(300);
      const q1 = await popTx();
      await tapBox(page, '.lb-night .nh'); await sleep(300);
      const q2 = await popTx();
      // 買到、還沒決定：關抽屜 → 細條變色；按「下一位」＝先回到確認；先留著（箱子照真的點：關抽屜才會重畫來客畫面）
      await tapHot(page, `h => h.id === 'bin:${A.bin}'`);
      await drawerReady(page); await sleep(600);
      await flipTo(page, A.id);
      await tapBox(page, '.ec-drawer .ec-one [data-a=buy]');
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.sub && d.sub.kind === 'askGot'); }, null, 4000);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer') && !!document.querySelector('.v8ask'), null, 5000); await sleep(700);
      const g1 = await C(page, () => ({ got: !!document.querySelector('.v8ask.got'), st: window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state }));
      await shot2(page, 'ask-bar-got', w, h);
      await tapBox(page, '.lb-night [data-a=go]');
      await until(page, () => { const d = window.DipLabEcon.debug(); return !!(d.open && d.sub && d.sub.kind === 'askGot'); }, null, 6000);
      await drawerReady(page); await sleep(400);
      const g2 = await C(page, () => ({ scr: window.__lab.screen(), sub: (window.DipLabEcon.debug().sub || {}).kind || null }));
      await tapBox(page, '.ec-drawer [data-a=askKeep]'); await sleep(600);
      const k = await C(page, id => ({ st: window.DipLabEngine.askView(window.__lab.run, window.DipLabContent).state, bag: window.__lab.run.bag.includes(id), toast: [...document.querySelectorAll('.lb-toast')].map(e => e.textContent).join('|') }), A.id);
      await tapBox(page, '.ec-drawer [data-a=close]');
      await until(page, () => !document.querySelector('.ec-drawer') && window.__lab.screen() === 'night', null, 5000); await sleep(800);
      const gone = await C(page, () => !document.querySelector('.v8ask'));
      const barOk = cmp ? !!bar && !!go && cmp.row && Math.abs(bar.y - go.y) <= 1 && Math.abs(bar.h - go.h) <= 1 && bar.r <= go.x && go.x - bar.r <= 8 && bar.w <= 60 && barTx.includes(A.name) && cmp.aria.includes(L.bar) && cmp.aria.includes(A.name)
        : !!bar && !!go && bar.b <= go.y + .5 && go.y - bar.b <= 12 && bar.h <= 32 && barTx.includes(L.bar) && barTx.includes(A.name);
      const ok = barOk && (h < 600 || !cmp) && scrollOk(sc) &&
        p1 && p1.tx === L.open && p1.pl && au.includes(A.id) && p1b && p1b.tx === L.open && p2 && p2.tx === L.hint && p2.nx.includes(L.more) && sv.v8 && sv.v8.told && p3 && p3.tx === L.ini && !p4 &&
        q1 && q1.tx === L.hint && q1.pl && !q2 && g1.got && g1.st === 'got' && g2.scr === 'night' && g2.sub === 'askGot' && k.st === 'kept' && k.bag && k.toast.includes(A.name + '：' + L.kept) && gone && !errs(page).length;
      record('U11', size, ok, `${cmp ? '矮螢幕收成一格「' + barTx + '」（aria「' + cmp.aria + '」）' + J(bar && { x: Math.round(bar.x), y: Math.round(bar.y), w: Math.round(bar.w), h: Math.round(bar.h) }) + '、「下一位」' + J(go && { x: Math.round(go.x), y: Math.round(go.y), h: Math.round(go.h) }) : '細條「' + barTx + '」' + J(bar && { y: Math.round(bar.y), h: Math.round(bar.h) }) + '、「下一位」上緣 ' + (go && Math.round(go.y)) + '（間距 ' + (bar && go ? Math.round(go.y - bar.b) : '?') + '）'}、捲動 ${J(sc)}；點它：「${p1 && p1.tx}」▶ ${p1 && p1.pl}（放了 ${J(au)}、3 秒後還在 ${p1b && p1b.tx === L.open}）→「${p2 && p2.tx}」［${p2 && p2.nx}］→「${p3 && p3.tx}」→ 收 ${!p4}；` +
        `聽過再點「${q1 && q1.tx}」▶ ${q1 && q1.pl}、點外面收 ${!q2}；買到沒決定：細條變色 ${g1.got}（${g1.st}）→ 按「下一位」＝${g2.scr} 畫面、抽屜 ${g2.sub} → 先留著：${k.st}、進包包 ${k.bag}、吐司「${k.toast}」→ 細條不在 ${gone}；${errTxt(page)}`);
    } catch (e) { record('U11', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U12：盲選、委託第一次的老闆泡泡 ----------------
  if (want('U12')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, wait: 300 });
      const U = await C(page, () => window.DipLabContent.v8.ui);
      const v8say = () => C(page, () => [...document.querySelectorAll('.ds-say.v8s')].map(e => e.textContent));
      // 等點的那一句（老闆今天留的那張、客人到對戰台的開場白）在的話先點掉：老闆第一次那句排在它們後面
      const waitSay = async ms => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await v8say(); if (v.length) return v; const ow = await box(page, '.ds-say.wait:not(.v8s)'); if (ow) { await sleep(700); await page.touchscreen.tap(ow.cx, ow.cy); } await sleep(300); } return []; };
      const a1 = await waitSay(15000);
      const sv1 = await saveV8(page);
      await opaque(page, '.ds-say.v8s'); await shot2(page, 'first-ask', w, h);
      await sleep(3000);
      const a2 = await v8say();
      // 不擋操作：點包包照開、泡泡收掉
      await tapBox(page, '.lb-bagline [data-a=bag]');
      const bagOpen = await until(page, () => !!document.querySelector('.lb-sheet.float.bag'), null, 4000);
      const a3 = await v8say();
      await jsClick(page, '.lb-sheet.float.bag [data-a=close]'); await sleep(500);
      // 盲選那句：同一個來客畫面不出第二則；下一次來客畫面（重新整理、繼續）才說
      let b1 = await waitSay(4000), via = 'same';
      if (!b1.length) { await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); b1 = await waitSay(15000); via = 'reload'; }
      const sv2 = await saveV8(page);
      await opaque(page, '.ds-say.v8s'); await shot2(page, 'first-blind', w, h);
      await page.touchscreen.tap(Math.round(w / 2), 50); await sleep(400);
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000);
      const c1 = await waitSay(6000);
      // 靜音：細條第一段直接是提示
      await tapBox(page, '.v8ask'); await sleep(300);
      const p1 = await C(page, () => { const e = document.querySelector('.v8pop'); return e ? { tx: (e.querySelector('.tx') || {}).textContent || '', pl: !!e.querySelector('.pl') } : null; });
      const A = await askV(page);
      const ok = a1.length === 1 && a1[0] === U.ownerAsk && sv1.seen.v8ask && !sv1.seen.v8blind && a2.length === 1 && bagOpen && !a3.length && b1.length === 1 && b1[0] === U.ownerBlind && sv2.seen.v8blind && !c1.length &&
        p1 && p1.tx === A.lines.hint && !p1.pl && !errs(page).length;
      record('U12', size, ok, `委託第一次：「${a1.join('｜')}」（記成看過 ${sv1.seen.v8ask}、盲選還沒 ${!sv1.seen.v8blind}）、3 秒後還在 ${a2.length === 1}；點包包照開 ${bagOpen}、泡泡收掉 ${!a3.length}；` +
        `盲選第一次（${via === 'same' ? '關包包重畫來客畫面' : '下一次來客畫面'}）：「${b1.join('｜')}」（記成看過 ${sv2.seen.v8blind}）；再進來：${c1.length ? '又出 ' + c1.join('｜') : '不再出'}；靜音的細條第一段「${p1 && p1.tx}」▶ ${p1 && p1.pl}；${errTxt(page)}`);
    } catch (e) { record('U12', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U12b：委託過期（這一輪打完沒交）＝下一次來客畫面他說一句（吐司，一件一次） ----------------
  if (want('U12b')) {
    const { ctx, page } = await page8(browser, w, h);
    try {
      await start(page, { q: Q(''), seed: { pos: 9, money: 6000 }, seen: SEEN2, wait: 300, patch: (run, s, Ct, E) => { E.jumpTo(run, Ct, 11); } });
      const A = await askV(page);
      const want0 = A ? A.name + '：' + A.lines.lapse : '';
      const t0 = Date.now(); let got = '';
      while (Date.now() - t0 < 15000) {
        const tx = (await toasts(page)).join('|'); if (want0 && tx.includes(want0)) { got = tx; break; }
        const ow = await box(page, '.ds-say.wait'); if (ow) { await sleep(600); await page.touchscreen.tap(ow.cx, ow.cy); }
        await sleep(300);
      }
      const bar = await C(page, () => !!document.querySelector('.v8ask'));
      const sv = await saveV8(page);
      await opaque(page, '.lb-toast'); await shot2(page, 'ask-lapse', w, h);
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000);
      let again = false; const t1 = Date.now();
      while (Date.now() - t1 < 8000) { if ((await toasts(page)).join('|').includes(want0)) { again = true; break; } const ow = await box(page, '.ds-say.wait'); if (ow) { await sleep(600); await page.touchscreen.tap(ow.cx, ow.cy); } await sleep(300); }
      const ok = !!A && A.state === 'gone' && !!got && !bar && sv.v8 && !!sv.v8.lapse && !again && !errs(page).length;
      record('U12b', size, ok, `第 9 位的委託沒交、跳到第 11 位：${A && A.state}；吐司「${got}」（要「${want0}」）、細條 ${bar}、記著講過 ${!!(sv.v8 && sv.v8.lapse)}；再進來又講 ${again}；${errTxt(page)}`);
    } catch (e) { record('U12b', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }

  // ---------------- U13：?v8=0＝改版前的畫面（逐像素） ----------------
  if (want('U13')) {
    try {
      const hb = await headBase();
      const cur = process.env.LAB_BASE ? process.env.LAB_BASE.replace(/\/+$/, '') : new URL(Q('')).origin;
      // 逐像素：店裡的人那幾框不比（眨眼、呼吸照店景時間走）；其他全比。沒對上就整個重拍（HEAD、現在各一頁），最多三次（同 e2e-v7 V0：字的邊緣偶爾描粗）
      let H1, W1, dN, dD, att = 0;
      const best = async (hs, b, skip) => { let m = null; for (const a of hs) { const d = await pxDiff(browser, a, b, skip); if (!m || d.n < m.n) m = d; if (d.n === 0) break; } return m; };
      const miss = [];
      for (att = 1; att <= 3; att++) {
        H1 = await v0Shots(browser, w, h, hb); W1 = await v0Shots(browser, w, h, cur, { v8off: true });
        dN = await best(H1.night, W1.night[0], H1.mN.concat(W1.mN)); dD = await best(H1.drawer, W1.drawer[0], H1.mD.concat(W1.mD));
        if (dN.n === 0 && dD.n === 0) break;
        miss.push(`來客 ${dN.n}${dN.bb ? J(dN.bb) : ''}／抽屜 ${dD.n}${dD.bb ? J(dD.bb) : ''}`);
        if (process.env.V8_PXDUMP) { const P = process.env.V8_PXDUMP; [['h1', H1], ['w1', W1]].forEach(([k, x]) => { fs.writeFileSync(`${P}/${k}-night-${size}-${att}.png`, Buffer.from(x.night[0], 'base64')); fs.writeFileSync(`${P}/${k}-drawer-${size}-${att}.png`, Buffer.from(x.drawer[0], 'base64')); }); }
      }
      let ctl = null;
      if (first) { const V = await v0Shots(browser, w, h, cur, { v8on: true }); ctl = { n: (await best(H1.night, V.night[0], H1.mN.concat(V.mN))).n, d: (await best(H1.drawer, V.drawer[0], H1.mD.concat(V.mD))).n, dom: V.dom1.v8 + V.dom2.v8 }; }
      const ok = dN.n === 0 && dD.n === 0 && W1.dom1.v8 === 0 && W1.dom1.blind === null && W1.dom2.v8 === 0 && W1.dom2.first !== '#blind' && (!ctl || (ctl.n > 0 && ctl.d > 0)) && !W1.errs.length && !H1.errs.length;
      record('U13', size, ok, `改版前 ${HEAD_SRV ? HEAD_SRV.sha : '(V8_HEAD)'} vs 現在 ?v8=0（第 ${Math.min(att, 3)} 次拍${miss.length ? '；前面沒對上：' + miss.join('、') : ''}）：來客畫面差 ${dN.n} 點（人那幾框不比 ${dN.masked} 點、框 ${J(H1.mN)}）、新進那箱抽屜差 ${dD.n}（不比 ${dD.masked}）；假時鐘多推 ${H1.late + W1.late} 次；` +
        `v8 的元素 ${W1.dom1.v8 + W1.dom2.v8} 個、舞台小包 ${J(W1.dom1.blind)}、抽屜第一格 ${W1.dom2.first}${ctl ? `；對照（v8 開著）來客畫面差 ${ctl.n}、抽屜差 ${ctl.d}、v8 元素 ${ctl.dom}` : ''}；錯誤 ${W1.errs.length + H1.errs.length}`);
    } catch (e) { record('U13', size, false, 'exception ' + e.stack); }
  }

  // ---------------- U14：新帳號真的走（第 1–3 位） ----------------
  if (want('U14')) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await page.addInitScript(() => {
        // 等點小提示的紀錄：教學泡泡（#tut 開著的那一則）、對決裡的小提示（#tutTip）、老闆舞台泡泡（v8 第一次那兩句）；同一則連續出現只記一次
        window.__tips = []; let last = '';
        const look = () => {
          const out = [], t = document.getElementById('tut'), b = t && t.querySelector('.tut-bub'), tt = document.querySelector('#tutTip .tut-tip');
          if (t && t.classList.contains('on') && b && !b.hidden) out.push('tut:' + (b.getAttribute('data-tip') || '') + ':' + b.textContent.trim().slice(0, 40));
          if (tt && !tt.hidden && tt.offsetParent) out.push('tip:' + (tt.getAttribute('data-tip') || '') + ':' + tt.textContent.trim().slice(0, 40));
          document.querySelectorAll('.ds-say.v8s').forEach(e => out.push('say:' + e.textContent.trim().slice(0, 40)));
          const k = out.join('|');
          if (k && k !== last) { const L = window.__lab, r = L && L.run; out.forEach(x => { if (!last.includes(x)) window.__tips.push({ x, pos: r ? r.pos : 0, scr: L && L.screen ? L.screen() : '' }); }); }
          last = k;
        };
        setInterval(look, 120);
      });
      await openTitle(page, Q('&fast=1'));
      await page.click('[data-a=quiet]').catch(() => {});
      const pro = await prologueToDuel(page, 'direct');
      await duelReady(page, 30000);
      await C(page, () => window.__lab.forceWin());
      const U = await C(page, () => window.DipLabContent.v8.ui);
      let loot1 = null, reached = 0, stuck = '';
      const t0 = Date.now();
      while (Date.now() - t0 < 240000) {
        const s = await C(page, () => {
          const L = window.__lab, r = L.run, q = s => document.querySelector(s);
          return { scr: L.screen(), pos: r ? r.pos : 0, pro: r ? r.prologue : null, pend: r && r.pending ? r.pending.type : null, tags: r && r.pending && r.pending.tags ? r.pending.tags : null,
            one: !!q('#panel > .lb-sheet.one [data-i]'), rel: !!q('.lb-sheet.relics [data-r]'), cx: !!q('.lb-sheet.cxcard'), lv: !!q('.lb-sheet.level [data-lv]'), nx: !!q('.lb-dq .nx.on'), lu: !!q('.lb-sheet.lineup [data-a=luGo]'), apx: !!q('.lb-sheet.apxpick [data-a=ok]'),
            go: !!q('.lb-night [data-a=go]'), tut: !!(q('#tut') && q('#tut').classList.contains('on')), ow: !!q('.ds-say.wait'), tx: !!q('.lb-toast.tapx, .lb-toast.say:not(.out)'), reward: !!q('#panel .lb-sheet.reward'), sheet: (q('#panel > .lb-sheet') || {}).className || '' };
        });
        if (s.scr === 'night' && s.pos >= 4) { reached = s.pos; break; }
        stuck = J(s);
        // 對決：像真人一樣先看一下手牌（小提示有機會出來；出來了就點掉）再直接結算
        if (s.scr === 'duel') { for (let k = 0; k < 8; k++) { await sleep(400); const tb = await box(page, '#tutTip .tut-tip:not([hidden])'); if (tb && tb.w) { await sleep(600); await page.touchscreen.tap(tb.cx, tb.cy); } } await C(page, () => window.__lab.forceWin()); await sleep(800); continue; }
        if (s.scr === 'reward' && s.reward) {
          if (s.pos === 1 && !loot1) {
            await page.waitForFunction(() => { const L = window.DipLabLoot && window.DipLabLoot.state(); return !!L && L.open && L.flipped.every(Boolean) && !L.busy; }, null, { timeout: 10000 }).catch(() => {});
            // 像真人：第一次那句（等點的吐司）點掉、等小提示出來看一下再點掉，最多 10 秒
            for (let k = 0, seenTip = 0; k < 25 && seenTip < 2; k++) {
              await sleep(400);
              const tb = await box(page, '.lb-toast.tapx, .lb-toast.say:not(.out)'); if (tb) { await sleep(500); await page.touchscreen.tap(tb.cx, tb.cy); continue; }
              const on = await C(page, () => { const t = document.getElementById('tut'); return !!(t && t.classList.contains('on')); });
              if (on) { seenTip++; if (seenTip === 2) { const hd = await box(page, '.lt-sheet .hd h3, #panel .lb-sheet.reward h3'); if (hd) await page.touchscreen.tap(hd.cx, hd.cy); } }
            }
            loot1 = await C(page, () => { const p = window.__lab.run.pending; return { tags: p && p.tags ? p.tags : null, chips: [...document.querySelectorAll('.lt-c .v8t')].map(e => e.textContent) }; });
            await shot2(page, 'fresh-loot', w, h);
          }
          const tid = loot1 && loot1.tags && s.pos === 1 ? Object.keys(loot1.tags)[0] : null;
          const sel = tid ? `.lb-sheet.reward [data-pick="${tid.replace(/"/g, '\\"')}"]` : '.lb-sheet.reward [data-pick]';
          await sleep(600);
          if (await page.$(sel)) await jsClick(page, sel); else if (await page.$('.lb-sheet.reward [data-a=skip]')) await jsClick(page, '.lb-sheet.reward [data-a=skip]');
          await sleep(700); continue;
        }
        if (s.tut) { const b = await box(page, '#tut .tut-bub'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(400); continue; }
        if (s.ow) { const b = await box(page, '.ds-say.wait'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(300); continue; }
        if (s.tx) { const b = await box(page, '.lb-toast.tapx, .lb-toast.say:not(.out)'); if (b) await page.touchscreen.tap(b.cx, b.cy); await sleep(300); continue; }
        if (s.one) { await jsClick(page, '#panel > .lb-sheet.one [data-i="0"]'); await sleep(450); continue; }
        if (s.rel) { await jsClick(page, '.lb-sheet.relics [data-r]'); await sleep(450); continue; }
        if (s.cx) { await jsClick(page, '.lb-sheet.cxcard .lb-btn[data-a=next]'); await sleep(450); continue; }
        if (s.lv) { await jsClick(page, '.lb-sheet.level [data-lv]'); await sleep(450); continue; }
        if (s.lu) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(500); continue; }
        if (s.apx) { await sleep(400); await jsClick(page, '.lb-sheet.apxpick [data-a=ok]'); await sleep(600); continue; }   // 帶一件／挑王牌面板：照預設
        if (s.nx) { await jsClick(page, '.lb-dq'); await sleep(150); continue; }
        // 來客畫面：像真人先看一下店（老闆第一次那句〔盲選、委託〕安靜 0.6 秒才說）：最多等 2.5 秒，出來了看一下再按「下一位」（按下去＝下一個動作，泡泡收）
        if (s.scr === 'night' && s.go) { for (let k = 0; k < 10; k++) { await sleep(250); if (await page.$('.ds-say.v8s')) { await sleep(800); break; } } await jsClick(page, '.lb-night [data-a=go]'); await sleep(900); continue; }
        if (/float/.test(s.sheet)) { const c = await page.$('#panel > .lb-sheet.float [data-a=close]'); if (c) { await jsClick(page, '#panel > .lb-sheet.float [data-a=close]'); await sleep(400); continue; } }
        await sleep(250);
      }
      const tips = await C(page, () => window.__tips);
      // 規格 §6-5：「等點小提示」v8 ≤1 則（唱片籤那則）；老闆第一次那兩句是舞台泡泡、不擋操作（不算等點小提示），另外列：每句一輩子最多一次、第 1 位不出（盲選第 2 位起、委託第 3 位起）
      const v8re = new RegExp([U.tipTag].map(x => x.slice(0, 8).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + '|tip_v8tag');
      const in13 = tips.filter(t => t.pos >= 1 && t.pos <= 3), v8n = in13.filter(t => !/^say:/.test(t.x) && v8re.test(t.x));
      const says = tips.filter(t => /^say:/.test(t.x)), sayOk = says.every(t => t.pos >= 2 && [U.ownerAsk, U.ownerBlind].some(q => t.x.slice(4).startsWith(q.slice(0, 12)))) && new Set(says.map(t => t.x)).size === says.length;
      const lt = loot1 && loot1.tags ? Object.entries(loot1.tags) : [];
      const ok = pro && reached >= 4 && lt.length >= 1 && lt.every(([, k]) => !!U.tag[k]) && loot1.chips.length >= 1 && v8n.length <= 1 && sayOk && !errs(page).length;
      record('U14', size, ok, `新帳號：序章 ${pro} → 走到第 ${reached} 位${reached ? '' : '（停在 ' + stuck + '）'}；第 1 位的戰利品籤 ${J(loot1 && loot1.tags)}（封面 ${J(loot1 && loot1.chips)}）；第 1–3 位等點小提示 ${in13.length} 則，其中 v8 ${v8n.length} 則 ${J(v8n.map(t => t.pos + '@' + t.scr + ' ' + t.x.slice(0, 30)))}；` +
        `全部 ${J(in13.map(t => t.pos + ' ' + t.x.slice(0, 18)))}；老闆第一次那句（舞台泡泡、不擋操作、不算等點） ${J(says.map(t => t.pos + ' ' + t.x.slice(4)))}（各一次、第 2 位起 ${sayOk}）；${errTxt(page)}`);
    } catch (e) { record('U14', size, false, 'exception ' + e.stack); }
    await ctx.close();
  }
}

const browser = await launch();
for (const [w, h] of SIZES) await runSize(browser, w, h);
for (let i = 0; i < SIZES.length; i++) await runSize2(browser, SIZES[i][0], SIZES[i][1], i === 0);
await browser.close();
if (HEAD_SRV) HEAD_SRV.srv.kill();
const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} 通過`);
process.exit(fail.length ? 1 : 0);
