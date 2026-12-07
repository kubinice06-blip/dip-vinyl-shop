// game-lab/tests/e2e-v7.mjs：v7「讓對決更好玩」的畫面（dev/v7/ui/PLAN.md §3、§1 各項（f）；實作紀錄 dev/v7/ui/BUILD.md）
// 跑法：LAB_BASE=http://localhost:8790 LAB_SIZES=390x664,375x548 node game-lab/tests/e2e-v7.mjs
//       V7_ONLY=V1,V2 只跑幾項；V7_BASE=<資料夾>＝V0 逐像素比對用的底圖（dev/v7/ui/mock/base.mjs 拍的 base-<尺寸>-duel-*.png；沒有就略過那一小項、照實寫）
//
// 第一段（對決：色背與手牌）：
//   V0   v7 全關＝舊畫面：整頁沒有 v7 開頭的 class、他那格是「？」＋「蓋著」、稱號籤／品底小籤／頻率圓點／相剋說明那行照舊、封面上的 −1 與「壓」照舊；有底圖就逐像素比（舞台以下）
//   V0b  v7 全關的其他畫面：來客、包包、配件、戰利品、挑王牌面板都沒有 v7 開頭的 class
//   V1   色背開場：三欄、全名、王牌籤、「他・手上三張」、讀屏字、沒有封面與卡片 id、收掉的四樣、面積 ≥80%、字級 ≥11
//   V2   色背底下的詞：逐張打開，字與顏色＝測試自己用 E.preview 算的；「剋 −N」＝hitFloor；王牌跟同色的一般牌分開；收回＝清空；詞不相碰；點副色直接丟
//   V2b  封色那一手：那一色的欄 .seal、沒開牌就寫「封住」、開哪張都是、讀屏字（封住）、下一手收掉
//   V3   點名字小框：往上開、不蓋色背、整個在畫面裡、點擊區 ≥40×40、「▾」≥12px、點別處關、離開對決不留
//   V4   手牌小標：全名＝主打色、數字＝那一軸的星、點得到自己那張、字級 ≥11；打開一張後右邊那疊換到右上
//   V4b  聽膩、快膩、壓過併進小標：−1、黃點、「壓」；斜紋留在封面；封面上沒有舊的三個記號；v7 全關＝照舊
//   V6   王牌能力框：不蓋色背、不蓋他的聲望條、不蓋提示框（發動前要看得到提示那句）、「發動」≥44 高、打開王牌不寫詞
//   V6b  能力五行字的王牌（黃道借星，框更高）：一樣不蓋色背／聲望條／提示框；矮盤面收成精簡版（.v7s：註腳收掉，字與「發動」都在）
//   V10  他剩兩張、一張：空位從最右邊開始、三欄 x 不動、「手上兩張」「最後一張」、讀屏只念還在的
//   V11  手牌六張＋碳纖維刷拿掉的那張：六張都有小標而且點得到、拿掉那一欄（全名、顏色、沒有刪除線、「拿掉」）、詞不相碰、第 2 手起不畫
//   V12  六星（手牌那一半）：戰利品保留壓到 6 星的那張，小標星數格實心、不掛「壓」
// 第二段（對決：休息與結果）：
//   V5   休息：揭曉停住時丟出去那張 .v7out（不是 .gone）、其餘的牌 x 不動、休息表還沒套；點繼續＝原地變成休息（壓暗、休息籤的數字＝view().rest、讀屏字、小標不變淡）；
//        點休息中的那張＝抖一下不打開；每手數字 −1、到 0 恢復；第 4 手可出的張數、籤與小標都點得到自己那張、橫籤 ≥36×16；休息 3 手與 2 手各跑一遍；第 3 位不休息、照舊補牌
//   V5b  第一次休息的小提示：字＝tipRest 代入這一場休息幾手、不擋點擊、同一時間最多一則提示、看過就不再出現
//   V5c  打到一半回標題重進：休息表、休息籤、他手上兩張色背＋一個空位都照舊
//   V5d  只開一部分規則（v7 'b2,b3'）：有 .v7r 沒有 .v7；休息籤與壓暗都有樣式；沒有小標與色背；聽膩的牌照現行畫斜紋與「−1」
//   V7   結果句（直接餵 clashText 五組）：沒線索不加「讀對了。」、有線索照舊、readHonest 照舊「他照實出。」、read＋唬人兩種第三行；不帶 o 逐字照舊
//   V8   大場面的章：他唬人你看穿的一手一顆「看穿」、不蓋字、不擋點擊、停住等點、點了一起收；最擠的字（打穿王牌＋14 個字的第三行）不相交；收尾那一手不蓋小章
//   V9   結果框放得下：三句補充句＋翻面＋新句，矮盤面先壓成一行（.v7x1）、紀錄裡是全文
import fs from 'fs';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { launch, newPage, SIZES as SIZES0, record, results, sleep, Q, jsClick, waitScreen, duelReady, seedRun, openTitle, tapAt, lootReady } from './e2e-lib.mjs';

const SIZES = process.env.LAB_SIZES ? SIZES0 : [[390, 664], [375, 548]];
const ONLY = (process.env.V7_ONLY || '').split(',').filter(Boolean);
const want = n => !ONLY.length || ONLY.includes(n);
const BASE_DIR = process.env.V7_BASE || '/tmp/claude-0/s/913273823859/scratchpad/v7/ui/shots';
const C = (page, f, a) => page.evaluate(f, a);
const J = x => JSON.stringify(x);
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));
const errTxt = page => `錯誤 ${errs(page).length}${errs(page).length ? '：' + errs(page).slice(0, 2).join(' / ') : ''}`;
const ZH = { c: '經典', o: '冷門', h: '硬蕊' };

// 一次性老闆小提示全部記成看過（不要蓋住要量的東西）
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest'];
const seenAll = extra => Object.assign({ night: true, apexPick: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true }, Object.fromEntries(TIPS.map(k => [k, true])), extra || {});
// 種一趟（v7 的一趟：v7 '1'；舊規則：'0'）→ 標題「繼續試煉」→ 來客畫面。o.seed＝seedRun 的參數；o.patch＝種好之後直接蓋進存檔的 run（函式字串在頁面裡跑：(run, save, C, E) => {…}）
const MAIN = { runNo: 2, ace: 'hall', ownAces: ['hall'], pos: 7, seedKey: '20261107', hp: 13, maxHp: 13, atk: 2, def: 1, level: 4 };
async function start(page, o = {}) {
  const q = o.q || Q('&fast=1');
  await openTitle(page, q);
  if (o.restN) await C(page, n => { window.DipLabContent.v7.rest.n = n; }, o.restN);   // 休息幾手是開這一趟時拍進快照的：種檔前先改 content（重新整理之後 content 回到出貨值，這一趟照快照）
  await seedRun(page, Object.assign({ v7: '1', seen: seenAll(o.seen) }, MAIN, o.seed || {}));
  if (o.patch) await C(page, src => {
    const s = JSON.parse(localStorage.getItem('dipGameLab_v1'));
    (0, eval)('(' + src + ')')(s.run, s, window.DipLabContent, window.DipLabEngine);
    localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  }, String(o.patch));
  await openTitle(page, q);
  await jsClick(page, '[data-a=cont]');
  await waitScreen(page, 'night', 20000);
  await sleep(o.fastWait || 700);
}
const luGo = async page => { if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); return true; } return false; };
const patchSave = (page, fn) => C(page, src => {
  const s = JSON.parse(localStorage.getItem('dipGameLab_v1'));
  const r = (0, eval)('(' + src + ')')(s.run, s, window.DipLabContent, window.DipLabEngine);
  localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  return r === undefined ? null : r;
}, String(fn));
// o.patch2＝上場五張挑好（存檔裡有 run.lineup）之後再蓋存檔，回標題重進（要指定上場哪一張的測項用）
async function toDuel(page, o = {}) {
  await start(page, o);
  await luGo(page);
  if (o.patch2) {
    const q = o.q || Q('&fast=1');
    await patchSave(page, o.patch2);
    await openTitle(page, q);
    await jsClick(page, '[data-a=cont]');
    await waitScreen(page, 'night', 20000);
    await sleep(700);
    await luGo(page);
  }
  await jsClick(page, '[data-a=go]');
  const ok = await duelReady(page, 30000);
  await sleep(o.settle || 500);
  return ok;
}
const waitTip = async page => { await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return !b || b.hidden; }, null, { timeout: 9000 }).catch(() => {}); await sleep(250); };
// 整頁有沒有 class 以 v7 開頭的元素（回前幾個的 class）
const v7Classes = page => C(page, () => [...document.querySelectorAll('*')].filter(e => e.classList && [...e.classList].some(c => /^v7/.test(c))).slice(0, 5).map(e => e.className));
// 丟一手、等到下一手可以選牌（autoNext 預設開著＝自己換手）
async function playHand(page, act) {
  const ok = await C(page, a => window.DipLabDuel.api().play(a), act);
  await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && !D.api().busy() && (D.debug().phase === 'choose' || (D.api().view() || {}).over); }, null, { timeout: 15000 }).catch(() => {});
  await sleep(350);
  return ok;
}
// ---- 第二段：停住等點的檔（autoNext:false、不加速）----
// 丟一手、等到揭曉停住（「點一下繼續」）
async function throwHold(page, act) {
  C(page, a => { window.DipLabDuel.api().play(a); }, act).catch(() => {});
  const ok = await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && D.api().waiting(); }, null, { timeout: 15000 }).then(() => true, () => false);
  await sleep(700);   // 停住後 500 ms 內的點擊不算（HOLD_GUARD）
  return ok;
}
// 點一下繼續、等到下一手可以選牌（或這一場打完）
async function tapGo(page) {
  const r = await C(page, () => { const b = document.querySelector('.dl .dl-t').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 0.3 }; });
  await page.touchscreen.tap(r.x, r.y);
  await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && !D.api().waiting() && ((!D.api().busy() && D.debug().phase === 'choose') || (D.api().view() || {}).over || D.debug().phase === 'over'); }, null, { timeout: 15000 }).catch(() => {});
  await sleep(600);
}
// 手牌現在的樣子（每張的 x、是不是休息／留空位、休息籤、小標、封面的 filter、讀屏字）＋引擎那邊真的休息表
const handLook = page => C(page, () => {
  const D = window.DipLabDuel, v = D.api().view(), raw = window.__lab.rawDuel(), R = e => e.getBoundingClientRect(), r1 = n => Math.round(n * 10) / 10;
  const own = (t, e) => { if (!e) return null; const r = R(e), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && t.contains(hit)); };
  return { n: v.n, rest: Array.isArray(v.rest) ? v.rest.slice() : null, restN: v.restN || null, raw: raw && raw.p && Array.isArray(raw.p.rest) ? raw.p.rest.slice() : null, cls: document.querySelector('.dl').className, waiting: D.api().waiting(), open: D.debug().open, pop: !!document.querySelector('.dl-p .pop .ab'), over: !!v.over,
    tiles: [...document.querySelectorAll('.dl-p .tiles .tile')].map(t => { const tg = t.querySelector('.v7r'), ch = t.querySelector('.v7c'), cv = t.querySelector('.cv'), b = t.querySelector('.cvw'), tr = tg && R(tg), sk = t.querySelector('.sk');
      return { i: t.dataset.i, x: r1(R(t).left), rest: t.classList.contains('v7rest'), out: t.classList.contains('v7out'), gone: t.classList.contains('gone'), shk: t.classList.contains('v7shk'), vis: getComputedStyle(t).visibility,
        tag: tg ? { h: tg.classList.contains('h'), r: tg.classList.contains('r'), n: tg.querySelector('.n').textContent, tx: tg.textContent, box: [r1(tr.left), r1(tr.top), r1(tr.width), r1(tr.height)], bottom: r1(tr.bottom), fs: [...tg.children].map(e => parseFloat(getComputedStyle(e).fontSize)), own: own(t, tg), vis: !!tg.offsetParent } : null,
        chip: ch ? { op: getComputedStyle(ch).opacity, own: own(t, ch) } : null, filter: cv ? getComputedStyle(cv).filter : '', aria: b.getAttribute('aria-label'), dis: b.getAttribute('aria-disabled'), sk: !!(sk && sk.offsetParent), wn: !!(t.querySelector('.cvw .wn') && t.querySelector('.cvw .wn').offsetParent) }; }) };
});
const near = (a, b) => Math.abs(a - b) <= 0.5;
// 休息的一整輪（V5）：第 7 位、停住等點、打四手。回 { ok, msg }
async function restPass(browser, w, h, restN) {
  const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
  let out;
  try {
    const ok = await toDuel(page, { q: Q(''), restN, seed: { autoNext: false, hp: 40, maxHp: 40 } });
    await waitTip(page);
    await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; window.DipLabDuel.api().rerender(); }); await sleep(300);
    const U = await C(page, () => window.DipLabContent.v7.ui);
    const S = [await handLook(page)], H = [], bad = [];
    let tap = null, open4 = null, vh = null;
    for (let k = 1; k <= 4; k++) {
      const act = await anyAct(page);
      const held = await throwHold(page, act);
      const hk = await handLook(page); hk.act = act; hk.held = held; H.push(hk);
      await tapGo(page);
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = Math.max(d.e.hp, 60); d.p.hp = Math.max(d.p.hp, 30); });
      S.push(await handLook(page));
      if (k === 1) {   // 第 2 手：點休息中的那張
        const before = S[1], n0 = before.n;
        await tapAt(page, '.dl-p .tile.v7rest .cvw'); await sleep(90);
        const a = await handLook(page);
        tap = { shk: a.tiles.some(t => t.rest && t.shk), pop: a.pop, open: a.open, n: a.n === n0 };
        await sleep(520);
        tap.off = !(await handLook(page)).tiles.some(t => t.shk);
        // 另一張可以出的牌打開著，再點休息中的那張：打開的那張照樣開著
        const free = before.tiles.find(t => t.i !== 'ace' && !t.rest);
        await tapAt(page, `.dl-p .tile[data-i="${free.i}"] .cvw`); await sleep(350);
        await tapAt(page, '.dl-p .tile.v7rest .cvw'); await sleep(200);
        const b = await handLook(page); tap.keep = b.open === +free.i;
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(650);
      }
      if (k === 3) {   // 第 4 手（最擠）：打開一張可出的牌，右邊那疊的籤與小標換到右側，仍然點得到自己那張
        const free = S[3].tiles.find(t => t.i !== 'ace' && !t.rest);
        await C(page, i => window.DipLabDuel.api().select(i), +free.i); await sleep(350);
        const o = await handLook(page);
        open4 = { i: free.i, tags: o.tiles.filter(t => t.tag).map(t => [t.i, t.tag.r, t.tag.own]), chips: o.tiles.filter(t => t.chip && t.i !== free.i).map(t => t.chip.own) };
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(350);
        vh = await C(page, () => innerHeight);
      }
    }
    // ---- 揭曉停住（四次）：丟的那張 .v7out 不是 .gone；其餘每張 x 跟這一手開始時一樣；休息表還沒套（畫面上的休息＝這一手開始時的）而引擎那邊已經算完
    H.forEach((hk, k) => {
      const s0 = S[k], t = hk.tiles.find(x => x.i === String(hk.act.i));
      if (!hk.held || !hk.waiting) bad.push(`第 ${k + 1} 手沒停住`);
      if (!t || !t.out || t.gone || t.vis !== 'hidden') bad.push(`第 ${k + 1} 手丟的那張不是 .v7out（${J(t && [t.out, t.gone, t.vis])}）`);
      if (hk.tiles.length !== s0.tiles.length || !hk.tiles.every((x, j) => near(x.x, s0.tiles[j].x))) bad.push(`第 ${k + 1} 手揭曉停住時牌動了 ${J(s0.tiles.map(x => x.x))} → ${J(hk.tiles.map(x => x.x))}`);
      if (J(hk.tiles.map(x => x.rest)) !== J(s0.tiles.map(x => x.rest))) bad.push(`第 ${k + 1} 手休息表在點繼續之前就套了`);
      if (!hk.raw || !(hk.raw[hk.act.i] > 0)) bad.push(`第 ${k + 1} 手引擎那邊沒有休息 ${J(hk.raw)}`);
    });
    // ---- 每一手開始：休息中的格子＝view().rest > 0 的格子，籤的數字、讀屏字、壓暗、小標不變淡、張數不變
    S.forEach((sk, k) => {
      const non = sk.tiles.filter(t => t.i !== 'ace');
      if (non.length !== 5) bad.push(`第 ${k + 1} 手手牌 ${non.length} 張`);
      non.forEach(t => { const r = sk.rest[+t.i] | 0;
        if (t.rest !== (r > 0)) bad.push(`第 ${k + 1} 手第 ${t.i} 格 .v7rest ${t.rest}、rest ${r}`);
        if (r > 0) { const want = U.rest.replace('{n}', r);
          if (!t.tag || t.tag.n !== String(r) || !t.tag.tx.includes(U.restTag)) bad.push(`第 ${k + 1} 手第 ${t.i} 格籤「${t.tag && t.tag.tx}」要 ${r}`);
          if (!t.aria.includes(want) || t.dis !== 'true') bad.push(`第 ${k + 1} 手第 ${t.i} 格讀屏「${t.aria}」`);
          if (!/brightness/.test(t.filter) || !/grayscale/.test(t.filter)) bad.push(`第 ${k + 1} 手第 ${t.i} 格沒壓暗 ${t.filter}`);
          if (!t.chip || t.chip.op !== '1') bad.push(`第 ${k + 1} 手第 ${t.i} 格小標 opacity ${t.chip && t.chip.op}`);
          if (r > sk.restN) bad.push(`籤 ${r} 超過 ${sk.restN}`);
          if (t.sk) bad.push(`休息中的牌還畫斜紋`);
        } else if (t.tag || t.dis || /brightness/.test(t.filter)) bad.push(`第 ${k + 1} 手第 ${t.i} 格沒在休息卻有籤或壓暗`);
      });
      if (k >= 1) { const p = S[k - 1].rest, a = H[k - 1].act.i; sk.rest.forEach((r, i) => { const want = i === a ? sk.restN : Math.max(0, (p[i] | 0) - 1); if (r !== want) bad.push(`第 ${k + 1} 手第 ${i} 格 ${r}（上一手 ${p[i]}、丟的是 ${a}）`); }); }
      if (k >= 2 && !sk.tiles.every((x, j) => near(x.x, S[1].tiles[j].x))) bad.push(`第 ${k + 1} 手牌的位置跟第 2 手不一樣 ${J(sk.tiles.map(x => x.x))}`);
    });
    // 第 1 手換第 2 手：上一手小列第一次長出來、整個盤面縮一號（現成的行為，舊規則也一樣）：x 會變，但順序不變、丟的那張還在原來那一格
    const order = S[1].tiles.map(t => t.i).join() === S[0].tiles.map(t => t.i).join() && S[1].tiles.every((t, j) => j === 0 || t.x > S[1].tiles[j - 1].x);
    // ---- 第 4 手（最擠）：可出的張數、籤與小標的中心點都落在自己那張、橫籤 ≥36×16、最下面一顆籤在畫面裡
    const s4 = S[3], non4 = s4.tiles.filter(t => t.i !== 'ace'), rest4 = non4.filter(t => t.rest), free4 = non4.filter(t => !t.rest);
    const wantRest4 = Math.min(3, restN);
    const d4 = rest4.length === wantRest4 && free4.length === 5 - wantRest4 && free4.length >= 1 && rest4.every(t => t.tag.own && t.tag.h && t.tag.box[2] >= 36 && t.tag.box[3] === 16 && t.tag.fs.every(f => f >= 11) && t.tag.bottom <= vh) && non4.every(t => t.chip.own) &&
      !!open4 && open4.tags.every(x => x[2]) && open4.chips.every(Boolean) && open4.tags.some(x => x[1]) === open4.tags.some(x => +x[0] > +open4.i);
    // ---- 到 0 恢復：休息 3 手＝第 1 手丟的那格在第 5 手回來；2 手＝第 4 手就回來
    const first = H[0].act.i, backAt = S.findIndex((sk, k) => k >= 1 && (sk.rest[first] | 0) === 0), backOk = backAt === restN + 1 && !S[backAt].tiles.find(t => t.i === String(first)).rest;
    const maxTag = Math.max(...S.flatMap(sk => sk.tiles.filter(t => t.tag).map(t => +t.tag.n)));
    const tapOk = !!tap && tap.shk && !tap.pop && tap.open == null && tap.n && tap.off && tap.keep;
    const okAll = ok && !bad.length && order && d4 && backOk && maxTag === restN && tapOk && S[0].restN === restN && /\bv7r\b/.test(S[0].cls) && !errs(page).length;
    out = { ok: okAll, msg: `休息 ${restN} 手（restN ${S[0].restN}、.dl「${S[0].cls}」）：四次揭曉停住都 .v7out、其餘牌不動、休息表點繼續才套 ${!bad.length}${bad.length ? '（' + bad.slice(0, 3).join('；') + '）' : ''}；` +
      `x 第 1 手 ${J(S[0].tiles.map(t => t.x))} → 第 2 手起 ${J(S[1].tiles.map(t => t.x))}（盤面縮一號那一次，順序不變 ${order}）；休息表 ${S.map(sk => J(sk.rest)).join(' → ')}；` +
      `點休息中的牌：抖 ${tap && tap.shk}（收掉 ${tap && tap.off}）、沒有屬性鈕 ${tap && !tap.pop}、沒打開 ${tap && tap.open == null}、手數沒變 ${tap && tap.n}、別張開著時點它照樣開著 ${tap && tap.keep}；` +
      `第 4 手可出 ${free4.length} 張、休息 ${rest4.length} 張，橫籤 ${J(rest4.map(t => t.tag.box))}（字 ${J(rest4[0] && rest4[0].tag.fs)}px）、籤與小標都點得到自己那張 ${d4}、打開第 ${open4 && open4.i} 張後 ${J(open4 && open4.tags)}；第 1 手丟的那格第 ${backAt + 1} 手回來 ${backOk}；籤最大 ${maxTag}；${errTxt(page)}` };
  } catch (e) { out = { ok: false, msg: 'exception ' + e.message }; }
  await ctx.close();
  return out;
}
// 王牌能力框打開時量到的東西（V6、V6b）：框、色背右緣、他的聲望條下緣、提示框、精簡版（.v7s）、註腳看不看得到、框裡的字
const apxLook = page => C(page, () => { const bx = document.querySelector('.dl .apx-box'), R = e => e.getBoundingClientRect(); if (!bx || bx.hidden) return null;
  const r1 = n => Math.round(n * 10) / 10, b = R(bx), bk = R(document.querySelector('.v7bk')), e = R(document.querySelector('.dl-e')), hp = R(document.querySelector('.dl-e .hp')), hint = R(document.querySelector('.dl .hint')), go = bx.querySelector('.go'), sp = R(document.querySelector('.slot.p')), rr = R(document.querySelector('.dl')), v = window.DipLabDuel.api().view();
  const sm = [...bx.querySelectorAll('.ft small')];
  return { v7n: bx.classList.contains('v7n'), v7s: bx.classList.contains('v7s'), box: [b.left, b.top, b.width, b.height].map(r1), bottom: r1(b.bottom), bkRight: r1(bk.right), eBottom: r1(e.bottom), hpBottom: r1(hp.bottom), hintTop: r1(hint.top), hintH: r1(hint.height),
    go: go ? Math.round(R(go).height) : null, goW: go ? Math.round(R(go).width) : null, goIn: go ? R(go).bottom <= b.bottom + .5 && R(go).top >= b.top - .5 : false, goOff: go ? go.disabled : null,
    left: r1(b.left - sp.left), right: r1(rr.right - b.right), small: sm.filter(x => x.offsetParent).map(x => parseFloat(getComputedStyle(x).fontSize)), note: sm.map(x => [x.textContent, !!x.offsetParent, x.classList.contains('full')]),
    tx: (bx.querySelector('.tx') || {}).textContent || '', enc: (bx.querySelector('.enc') || {}).textContent || '',
    wd: [...document.querySelectorAll('.v7bk .bk[data-k]')].filter(k => !k.classList.contains('seal')).map(k => k.querySelector('.wd').textContent), seal: v.eSeal || null }; });
// 這一手隨便一個合法的出法（第一張可以出的牌的主打色）
const anyAct = page => C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(); const a = E.legalActions(d).find(x => !x.ace && !x.apex); return a ? { i: a.i, attr: a.attr } : null; });
// 兩張 PNG（base64）在 y ≥ y0 的區域差幾個像素（在頁面裡用 canvas 比；尺寸不同＝-1）
async function pngDiff(page, a64, b64, y0) {
  return C(page, async ([a, b, y0]) => {
    const load = s => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + s; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    if (ia.width !== ib.width || ia.height !== ib.height) return { n: -1 };
    const px = im => { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, y0, im.width, im.height - y0).data; };
    const da = px(ia), db = px(ib); let n = 0, minY = null, maxY = null;
    for (let k = 0; k < da.length; k += 4) if (da[k] !== db[k] || da[k + 1] !== db[k + 1] || da[k + 2] !== db[k + 2]) { n++; const y = y0 + Math.floor(k / 4 / ia.width); if (minY == null) minY = y; maxY = y; }
    return { n, minY, maxY };
  }, [a64, b64, y0]);
}

// 逐張打開手牌：每張色背底下的詞（字、顏色）跟測試自己算的對照（V2 用；兩個種子共用）
async function wordRows(page) {
  const rows = [];
  const n = await C(page, () => window.DipLabDuel.api().view().hand.length);
  for (let i = 0; i < n; i++) {
    const sel = await C(page, i => { const v = window.DipLabDuel.api().view(); if (!v.hand[i]) return false; return window.DipLabDuel.api().select(i); }, i);
    if (!sel) continue;
    await sleep(260);
    rows.push(await C(page, i => {
      const E = window.DipLabEngine, U = window.DipLabContent.v7.ui, d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), se = document.querySelector('.dl .slot.e');
      const x = document.querySelector('.dl-p .pop .ab.top').dataset.a, act = { i, attr: x };
      // 測試自己照 PLAN 裁定 34 算（只用公開的 view 欄位＋E.preview；不叫 E.backLook）
      const gone = (v.eThrownIds || []).concat(v.eCutIds || []), left = []; for (const c of v.eDeck) { const k = gone.indexOf(c.id); if (k >= 0) { gone.splice(k, 1); continue; } left.push(c); }
      const want = v.eBacks.map(b => {
        if (v.eSeal === b.a) return [U.backSeal, ''];
        const ms = left.filter(c => c.back === b.a && !!c.tier === !!b.ace).map(c => { const r = E.preview(d, act, { attr: b.a, star: b.ace ? E.CFG.aceStar : c[b.a], ace: !!b.ace }); return { e: r.toE, p: r.toP }; });
        const g = ms.filter(m => m.e > m.p).length, bd = ms.filter(m => m.p > m.e).length, allG = g === ms.length, allB = bd === ms.length;
        if (E.BEATS[x] === b.a) return allG ? [U.backHit.replace('{n}', Math.min(...ms.map(m => m.e))), 'g'] : allB ? [U.backMiss, 'r'] : [U.backMaybe, ''];
        if (E.BEATS[b.a] === x) return bd > 0 ? [U.backLose, 'r'] : [U.backHold, allG ? 'g' : ''];
        return allG ? [U.backSameWin, 'g'] : allB ? [U.backSameLose, 'r'] : [U.backSame, ''];
      });
      const cols = [...se.querySelectorAll('.v7bk .bk[data-k]')], got = cols.map(c => { const wd = c.querySelector('.wd'); return [wd.textContent, wd.classList.contains('g') ? 'g' : wd.classList.contains('r') ? 'r' : '']; });
      const floor = v.eBacks.map((b, k) => (!b.ace && E.BEATS[x] === b.a && want[k][1] === 'g' ? [want[k][0], U.backHit.replace('{n}', E.hitFloor(d, act, { a: b.a, ace: false }, { detail: true }).n)] : null)).filter(Boolean);
      // 詞的字（不是欄）彼此的水平距離、有沒有超出他那格
      const sr = se.getBoundingClientRect(), tr = cols.map(c => { const t = c.querySelector('.wd').firstChild; if (!t) return null; const rg = document.createRange(); rg.selectNodeContents(t); return rg.getBoundingClientRect(); }).filter(Boolean);
      let gap = 99; for (let k = 0; k + 1 < tr.length; k++) gap = Math.min(gap, tr[k + 1].left - tr[k].right);
      const colors = cols.map(c => getComputedStyle(c.querySelector('.wd')).color);
      return { i, x, got, want, floor, gap: Math.round(gap * 10) / 10, inside: tr.every(r => r.left >= sr.left && r.right <= sr.right && r.bottom <= sr.bottom), fs: cols.map(c => parseFloat(getComputedStyle(c.querySelector('.wd')).fontSize)), colors, backs: v.eBacks };
    }, i));
  }
  return rows;
}

// ---- 第二段：結果句、大場面的章、結果框放不下 ----
// origin/main 的 duel.js（V7「不帶 o 逐字照舊」的對照；沒有 git 或沒有這個分支＝null，那一小項照實寫略過）
let OLD_DUEL = null;
try { OLD_DUEL = execFileSync('git', ['show', 'origin/main:game-lab/duel.js'], { cwd: fileURLToPath(new URL('.', import.meta.url)), encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { OLD_DUEL = null; }
// 造一手「你剋中」：他照 setNext 出第 j 張的 Y 色（Y 不是提示那一色＝他唬人），你出剋 Y 的 X 色裡星數差最大的那張。
//   o.kind＝這一手的提示改成明指 one／不露 none；o.why＝他這一手的理由（read＝想抓你上一手）；o.Y＝指定他出哪一色；o.pHp／o.eHp／o.eMax／o.eDef＝直接改聲望與底氣
const rigCounter = (page, o = {}) => C(page, o => {
  const E = window.DipLabEngine, d = window.__lab.rawDuel(), CO = { c: 'o', o: 'h', h: 'c' };
  if (o.why) d.plan.why = o.why;
  if (o.kind) { d.plan.hint.kind = o.kind; d.plan.hint.not = null; }
  if (o.Y && d.plan.hint.attr === o.Y) d.plan.hint.attr = CO[o.Y];
  for (const [k, f] of [['pHp', () => { d.p.hp = o.pHp; }], ['eHp', () => { d.e.hp = o.eHp; }], ['eMax', () => { d.e.max = o.eMax; }], ['eDef', () => { d.e.def = o.eDef; }]]) if (o[k] != null) f();
  const hintA = d.plan.hint.attr, acts = E.legalActions(d).filter(a => !a.ace && !a.apex);
  let best = null;
  d.e.hand.forEach((c, j) => { if (!c || Math.max(c.c, c.o, c.h) >= 7) return;   // 他的王牌不拿來造
    for (const Y of ['c', 'o', 'h']) { if (Y === hintA || (o.Y && Y !== o.Y)) continue; const X = CO[Y];
      for (const a of acts) { if (a.attr !== X) continue; const gap = d.p.hand[a.i][X] - c[Y]; if (!best || gap > best.gap) best = { j, Y, i: a.i, X, gap }; } } });
  if (best) window.__lab.duelLab.setNext({ i: best.j, attr: best.Y });
  window.DipLabDuel.api().rerender();
  return best;
}, o);
// 丟一手、等到揭曉停住；回結果框亮起來的那一格畫面章在不在（不延遲＝跟結果框同一格出現）
async function throwBig(page, act) {
  C(page, a => { window.DipLabDuel.api().play(a); }, act).catch(() => {});
  const first = await page.waitForFunction(() => { const c = document.querySelector('.dl .callout.on'); return c ? { big: document.querySelectorAll('.dl-t .v7big').length } : false; }, null, { timeout: 15000, polling: 'raf' }).then(x => x.jsonValue(), () => null);
  const held = await page.waitForFunction(() => { const D = window.DipLabDuel; return D && D.api() && (D.api().waiting() || !!D.debug().endTx); }, null, { timeout: 15000 }).then(() => true, () => false);
  await sleep(700);
  return { first, held };
}
// 結果框與章現在的樣子：章的框跟框裡每一行字的範圍（Range）相交幾處、離「你」那一列多遠、補充句那一行
const callLook = page => C(page, () => {
  const D = window.DipLabDuel, c = document.querySelector('.dl .callout'), tb = document.querySelector('.dl-t'), bs = [...document.querySelectorAll('.dl-t .v7big')], b = bs[0], R = e => e.getBoundingClientRect(), r1 = n => Math.round(n * 10) / 10;
  const tw = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
  const shown = e => !!e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const br = b && R(b), cr = R(c), hit = [];
  if (b) c.querySelectorAll('.l1, .l2 .v, .l2 .nt .ns, .l3, .l4').forEach(e => { if (!(e.textContent || '').trim() || !shown(e)) return; const r = tw(e), ox = Math.min(br.right, r.right) - Math.max(br.left, r.left), oy = Math.min(br.bottom, r.bottom) - Math.max(br.top, r.top); if (ox > 0.5 && oy > 0.5) hit.push(e.className.split(' ')[0] + ' ' + r1(ox) + '×' + r1(oy)); });
  const you = document.querySelector('.dl-p .nmrow'), youTop = you ? Math.min(...[...you.children].map(R).filter(r => r.width && r.height).map(r => r.top)) : null, you1 = you && you.firstElementChild ? R(you.firstElementChild).top : null;
  const nt = c.querySelector('.l2 .nt'), ns = nt ? [...nt.querySelectorAll('.ns:not(.enc)')] : [], enc = c.querySelector('.l2 .nt .enc'), l3 = c.querySelector('.l3'), inBox = e => { const r = R(e); return r.width > 0 && r.height > 0 && r.left >= cr.left - 1 && r.right <= cr.right + 1 && r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1; };
  const hd = D.debug().hands.slice(-1)[0], cl = hd && hd.evs.find(e => e.t === 'clash');
  return { on: c.classList.contains('on'), cls: c.className, x1: c.classList.contains('v7x1'), x: c.classList.contains('v7x'), box: [r1(cr.left), r1(cr.top), r1(cr.width), r1(cr.height)], over: r1(cr.bottom - R(tb).bottom), youGap: youTop == null ? null : r1(youTop - cr.bottom),
    n: bs.length, tx: b ? b.textContent : '', small: !!(b && b.classList.contains('s')), fs: b ? getComputedStyle(b).fontSize : '', pe: b ? getComputedStyle(b).pointerEvents : '', big: br ? [r1(br.left), r1(br.top), r1(br.width), r1(br.height)] : null, hit, rowGap: br && you1 != null ? r1(you1 - br.bottom) : null, rowGapAll: br && youTop != null ? r1(youTop - br.bottom) : null,
    sr: (c.querySelector('.v7sr') || {}).textContent || '', l1: (c.querySelector('.l1') || {}).textContent || '', l3: l3 && shown(l3) ? l3.textContent : '', l3in: !!(l3 && shown(l3) && inBox(l3)), l4: shown(c.querySelector('.l4')),
    nt: nt && shown(nt) ? { tops: [...new Set(ns.filter(shown).map(e => r1(R(e).top)))], shown: ns.filter(shown).length, lineH: enc && shown(enc) ? r1(R(enc).top - R(nt).top) : r1(R(nt).height), cut: nt.scrollWidth > nt.clientWidth + 1, in: inBox(nt), first: ns[0] && shown(ns[0]) ? r1(R(ns[0]).left - cr.left) : null, tx: ns.map(e => e.textContent).join('') } : null,
    enc: enc && shown(enc) ? { tx: enc.textContent, in: inBox(enc) } : null,
    cl: cl ? { n: cl.n, kind: cl.kind, why: cl.why, bluff: !!cl.bluff, hk: cl.hint && cl.hint.kind, eAce: !!cl.eAce, toE: cl.toE, toP: cl.toP, blocked: cl.blocked || null, notes: (cl.notes || []).map(x => (x && x.stat) || (x && x.relic) || 'x') } : null,
    ct: hd && hd.ct ? { l1: hd.ct.l1, l3: hd.ct.l3, saw: !!hd.ct.saw, caught: !!hd.ct.caught, big: hd.ct.big || '', notes: hd.ct.notes, encLine: hd.ct.encLine || '' } : null,
    waiting: D.api().waiting(), phase: D.debug().phase, bigLog: D.debug().log.filter(x => /^big:/.test(x)), hintLog: D.debug().log.filter(x => /^hint:/.test(x)), endTx: D.debug().endTx || null, vn: (D.api().view() || {}).n };
});
// 章擺對了沒：一顆、14px、高 ≥16、不擋點擊、不壓字、下緣不超過「你」那一列
const bigOk = (m, text) => !!m && m.n === 1 && m.tx === text && m.fs === '14px' && m.big[3] >= 16 && m.pe === 'none' && !m.hit.length && m.rowGap >= 0 && m.rowGapAll >= 0;
const bigTxt = m => (m ? `「${m.tx}」×${m.n} ${m.fs} ${J(m.big)}${m.small ? '（不轉的那一版）' : ''}、壓到字 ${J(m.hit)}、離「你」那一列 ${m.rowGap}` : '沒量到');

async function runSize(browser, w, h) {
  const size = `${w}x${h}`;

  // ---------------------------------------------------------------- V0 v7 全關＝舊畫面
  // 逐像素那一小項偶爾會差一千多個像素（375×548 固定 1214／1584、390×664 固定 1455／1837），差的全是字的邊緣：同一份 DOM、同樣的字型載入狀態，
  //   整頁的字有時候描得粗一點（原因沒查到底；不是外站字型沒抓到：那樣會差 5869）。畫面動工前的程式也一樣（BUILD.md 第二段裁定 19：567c9259f 跑 32 次中 3 次）。
  //   所以沒對上就重開一頁再拍，最多三次；有一次兩張都差 0＝畫面真的沒變（真的改到畫面會三次都差）。第幾次才對上照實寫
  if (want('V0')) {
   const missed = [];
   for (let attempt = 1; attempt <= 3; attempt++) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    let again = false;
    try {
      // 跟底圖同一份種法（dev/v7/ui/mock/lib.mjs toDuel：種子 20261106、第 7 位、三件配件、不加速、停住等點）
      const ok = await toDuel(page, { q: Q('&v7=0'), seed: { v7: '0', seedKey: '20261106', relics: ['boost_c', 'dustcover', 'monitor'], hp: 9, autoNext: false }, settle: 700 });
      await waitTip(page);
      const cls0 = await v7Classes(page);
      const a = await C(page, () => { const dl = document.querySelector('.dl'), se = dl.querySelector('.slot.e'), v = window.DipLabDuel.api().view(), vis = e => !!(e && e.offsetParent);
        return { dl: dl.className, q: !!se.querySelector('.esl .q'), who: se.querySelector('.who').textContent, hasBacks: 'eBacks' in v, title: v.eTitle, ttl: vis(dl.querySelector('.dl-e .ttl')), st: dl.querySelectorAll('.dl-e .st > span').length, atk: v.eAtk, def: v.eDef,
          tn: !!dl.querySelector('.hint .tn'), tune: !!(window.DipLabContent.tunes && window.DipLabContent.tunes.colors), chips: dl.querySelectorAll('.v7c').length, nb: !!dl.querySelector('.v7nb'), pile: getComputedStyle(dl.querySelector('.pile small')).fontSize, top: Math.round(dl.getBoundingClientRect().top) }; });
      // 字型是外站的（Google Fonts，display=swap，用到哪一塊才抓哪一塊）：哪一塊晚到，那幾個字就先用替代字型畫、整頁的字邊緣跟底圖差一千多個像素。
      //   所以拍之前等字型都抓完（沒有任何一塊還在抓）、再多等一格重畫。等不到（8 秒）就照拍，差多少照實寫
      const fontsDone = async () => { const ok = await page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.fonts].every(f => f.status !== 'loading'), null, { timeout: 8000 }).then(() => true, () => false); await sleep(200); return ok; };
      const fr1 = await fontsDone();
      const shot1 = (await page.screenshot()).toString('base64');
      await tapAt(page, 'dt:card-1'); await sleep(500);
      const fr2 = await fontsDone();
      const fonts = await C(page, () => { const c = { all: 0, loaded: 0, error: 0, loading: 0 }; for (const f of document.fonts) { c.all++; if (c[f.status] != null) c[f.status]++; } return c; });
      const b = await C(page, () => { const dl = document.querySelector('.dl'), leg = dl.querySelector('.trileg'); return { leg: !leg.hidden && !!leg.offsetParent, legTx: leg.textContent, wd: dl.querySelectorAll('.wd').length }; });
      const shot2 = (await page.screenshot()).toString('base64');
      const cls1 = await v7Classes(page);
      // 逐像素（舞台橫條有動畫：只比盤面上緣以下）
      let px = '底圖不在（V7_BASE），略過逐像素';
      let pxOk = true;
      const f1 = `${BASE_DIR}/base-${size}-duel-1-closed.png`, f2 = `${BASE_DIR}/base-${size}-duel-2-open.png`;
      if (fs.existsSync(f1) && fs.existsSync(f2)) {
        const d1 = await pngDiff(page, fs.readFileSync(f1).toString('base64'), shot1, a.top), d2 = await pngDiff(page, fs.readFileSync(f2).toString('base64'), shot2, a.top);
        pxOk = d1.n === 0 && d2.n === 0; px = `逐像素（y ≥ ${a.top}）沒開牌差 ${d1.n}、打開一張差 ${d2.n}${pxOk ? '' : ' ' + J([d1, d2]) + `（字型抓完了 ${fr1}／${fr2}）`}；字型 ${J(fonts)}`;
        if (!pxOk && process.env.V7_SHOT) { fs.writeFileSync(`${process.env.V7_SHOT}/v0-fail-${size}-1.png`, Buffer.from(shot1, 'base64')); fs.writeFileSync(`${process.env.V7_SHOT}/v0-fail-${size}-2.png`, Buffer.from(shot2, 'base64')); }   // 沒過時把這次拍到的存下來看（V7_SHOT＝資料夾）
      }
      if (!pxOk && attempt < 3) { missed.push(px.replace(/^逐像素（[^）]*）/, '').replace(/ \[.*$/, '')); again = true; }
      const okS = ok && !cls0.length && !cls1.length && !/\bv7/.test(a.dl) && a.q && a.who === '他・蓋著' && !a.hasBacks && (!a.title || a.ttl) && a.st === (a.atk > 0 ? 1 : 0) + (a.def > 0 ? 1 : 0) && a.tn === a.tune && !a.chips && !a.nb && a.pile === '10px' && b.leg && /剋/.test(b.legTx) && !b.wd;
      if (!again) record('V0', size, okS && pxOk && !errs(page).length, `v7 全關：v7 開頭的 class ${cls0.length + cls1.length} 個、.dl「${a.dl}」、他那格「？」${a.q}／「${a.who}」、view 沒有 eBacks ${!a.hasBacks}、稱號籤 ${a.ttl}（${a.title}）、品底小籤 ${a.st} 顆（品 ${a.atk} 底 ${a.def}）、頻率圓點 ${a.tn}、` +
        `「他還有 N 張」${a.pile}、打開牌相剋說明「${b.legTx}」${b.leg}；${px}${missed.length ? `（第 ${attempt} 次拍；前 ${missed.length} 次${missed.join('／')}，差在字的邊緣）` : ''}；${errTxt(page)}`);
    } catch (e) { record('V0', size, false, 'exception ' + e.message); }
    await ctx.close();
    if (!again) break;
   }
  }

  // ---------------------------------------------------------------- V0b v7 全關的其他畫面
  if (want('V0b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const got = {};
      await start(page, { q: Q('&fast=1&v7=0'), seed: { v7: '0', hp: 60, maxHp: 60, atk: 9 } });
      got.night = await v7Classes(page);
      const nc = await C(page, () => { const e = document.querySelector('.lb-night .nc'); return e ? Math.round(e.getBoundingClientRect().height * 10) / 10 : null; });
      const say = await C(page, () => document.querySelectorAll('.ds-say.v7s').length);
      await jsClick(page, '.lb-bagline [data-a=bag]'); await sleep(600);
      const bagOpen = await C(page, () => !!document.querySelector('.lb-sheet'));
      got.bag = await v7Classes(page);
      await C(page, () => { const x = document.querySelector('.lb-sheet [data-a=close], .lb-sheet .x, .lb-modal [data-a=close]'); if (x) x.click(); else { const m = document.querySelector('.lb-modal'); if (m) m.click(); } }); await sleep(400);
      await jsClick(page, '.lb-bagline [data-a=relics]'); await sleep(600);
      got.relics = await v7Classes(page);
      await C(page, () => { const x = document.querySelector('.lb-sheet [data-a=close], .lb-sheet .x, .lb-modal [data-a=close]'); if (x) x.click(); else { const m = document.querySelector('.lb-modal'); if (m) m.click(); } }); await sleep(400);
      // 打一場到戰利品
      await luGo(page); await jsClick(page, '[data-a=go]');
      const dOk = await duelReady(page, 30000);
      got.duel = await v7Classes(page);
      await C(page, () => { window.DipLabDuel.autoplay('thoughtful'); });
      const loot = await lootReady(page, 60000); await sleep(400);
      got.loot = await v7Classes(page);
      // 挑王牌面板（第 1 位開打前；seen.apexPick 沒看過）
      await start(page, { q: Q('&fast=1&v7=0'), seed: { v7: '0', pos: 1, hp: 14, maxHp: 14, atk: 0, def: 0, level: 1 }, seen: { apexPick: false } });
      const pick = await page.waitForSelector('.lb-sheet.apxpick', { timeout: 15000 }).then(() => true, () => false);
      got.acePick = await v7Classes(page);
      const bad = Object.entries(got).filter(([, v]) => v.length);
      record('V0b', size, !bad.length && bagOpen && dOk && loot && pick && say === 0 && nc > 0 && !errs(page).length,
        `v7 全關：來客／包包（開了 ${bagOpen}）／配件／對決（${dOk}）／戰利品（到了 ${loot}）／挑王牌面板（開了 ${pick}）都沒有 v7 開頭的 class（${bad.length ? J(bad) : '0 個'}）；來客一格高 ${nc}px；舞台沒有 .ds-say.v7s ${say === 0}；${errTxt(page)}`);
    } catch (e) { record('V0b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V1 色背開場、V3 點名字小框、V4 手牌小標、V6 王牌能力框（同一場：種子 20261107 第 7 位）
  if (want('V1') || want('V3') || want('V4') || want('V6')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q('') });
      await waitTip(page);
      if (want('V1')) {
        const a = await C(page, () => {
          const dl = document.querySelector('.dl'), se = dl.querySelector('.slot.e'), v = window.DipLabDuel.api().view(), U = window.DipLabContent.v7.ui, ZH = { c: '經典', o: '冷門', h: '硬蕊' };
          const R = e => e.getBoundingClientRect(), vis = e => !!(e && e.offsetParent), sr = R(se), bk = se.querySelector('.v7bk');
          const cols = [...bk.querySelectorAll('.bk:not(.none):not(.cut)')], none = [...bk.querySelectorAll('.bk.none')];
          const inside = [...bk.querySelectorAll('.bk')].every(e => { const r = R(e); return r.left >= sr.left - .5 && r.right <= sr.right + .5 && r.top >= sr.top - .5 && r.bottom <= sr.bottom + .5; });
          const area = cols.reduce((s, e) => s + R(e).width * R(e).height, 0) / (sr.width * sr.height);
          const fonts = [...se.querySelectorAll('.nm, .at, .wd, .who, .who .z')].concat([dl.querySelector('.pile small')]).map(e => parseFloat(getComputedStyle(e).fontSize));
          const aria = U.backsAria.replace('{list}', v.eBacks.map(b => (b.ace ? U.backAce : '') + ZH[b.a] + (v.eSeal === b.a ? '（' + U.backSeal + '）' : '')).join('、'));
          return { dl: dl.className, n: cols.length, none: none.length, backs: v.eBacks, names: cols.map(e => e.querySelector('.nm').textContent), want: v.eBacks.map(b => ZH[b.a]), aces: cols.filter(e => e.classList.contains('ace')).map(e => (e.querySelector('.at') || {}).textContent),
            who: se.querySelector('.who').textContent, whoWant: '他・' + U['backs' + v.eBacks.length], aria: bk.getAttribute('aria-label'), ariaWant: aria, img: se.querySelectorAll('img').length, card: se.dataset.card || null, tx: se.textContent,
            gone: ['.dl-e .ttl', '.dl-e .st', '.hint .tn', '.trileg'].map(s => vis(dl.querySelector(s))), inside, area: Math.round(area * 1000) / 10, minFont: Math.min(...fonts), pile: getComputedStyle(dl.querySelector('.pile small')).fontSize,
            col: cols.map(e => { const r = R(e); return [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10); }), slot: [sr.left, sr.top, sr.width, sr.height].map(x => Math.round(x * 10) / 10) };
        });
        await tapAt(page, 'dt:card-1'); await sleep(450);
        const leg = await C(page, () => { const l = document.querySelector('.dl .trileg'); return !!(l && l.offsetParent); });
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(250);
        const okA = ok && /\bv7\b/.test(a.dl) && a.n === a.backs.length && a.n + a.none === 3 && J(a.names) === J(a.want) && a.aces.length === a.backs.filter(b => b.ace).length && a.aces.every(t => t === '王牌') && a.who === a.whoWant && a.aria === a.ariaWant &&
          a.img === 0 && !a.card && !/[?？]|蓋著/.test(a.tx) && a.gone.every(x => !x) && !leg && a.inside && a.area >= 80 && a.minFont >= 11 && a.pile === '11px';
        record('V1', size, okA && !errs(page).length, `色背 ${a.n} 欄＋空位 ${a.none}（view ${J(a.backs)}）、全名 ${J(a.names)}、王牌籤 ${J(a.aces)}、「${a.who}」、讀屏「${a.aria}」${a.aria === a.ariaWant}、他那格沒有封面／卡片 id／「？」「蓋著」 ${a.img === 0 && !a.card && !/[?？]|蓋著/.test(a.tx)}、` +
          `收掉的四樣看不到 ${a.gone.every(x => !x)}（打開牌也沒有相剋說明 ${!leg}）、都在格子裡 ${a.inside}、封套佔他那格 ${a.area}%、最小字 ${a.minFont}px、「他還有 N 張」${a.pile}；他那格 ${J(a.slot)}、三欄 ${J(a.col)}；${errTxt(page)}`);
      }
      if (want('V4')) {
        const m = await C(page, () => { const v = window.DipLabDuel.api().view(), E = window.DipLabEngine, ZH = { c: '經典', o: '冷門', h: '硬蕊' };
          const tiles = [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace');
          return { n: tiles.length, hand: v.hand.filter(Boolean).length, ace: !!document.querySelector('.dl-p .tile[data-i=ace] .v7c'), rows: tiles.map(t => { const i = +t.dataset.i, c = v.hand[i], a = E.topAttr(c), ch = t.querySelector('.v7c'); if (!ch) return { i, miss: true };
            const r = ch.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return { i, a: ch.querySelector('.a').textContent, aw: ZH[a], n: ch.querySelector('.n').firstChild.textContent, nw: String(c[a]), own: !!(hit && t.contains(hit)), fs: [...ch.querySelectorAll('b')].map(e => parseFloat(getComputedStyle(e).fontSize)), box: [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10), r: ch.classList.contains('r'), hid: ch.getAttribute('aria-hidden') }; }) }; });
        await tapAt(page, 'dt:card-1'); await sleep(450);
        const o2 = await C(page, () => [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace').map(t => { const ch = t.querySelector('.v7c'), r = ch.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { i: +t.dataset.i, r: ch.classList.contains('r'), own: !!(hit && t.contains(hit)), x: Math.round(r.left) }; }));
        await C(page, () => window.DipLabDuel.api().select(null)); await sleep(250);
        const okM = m.n === m.hand && m.n >= 5 && !m.ace && m.rows.every(r => !r.miss && r.a === r.aw && r.n === r.nw && r.own && r.fs.every(f => f >= 11) && !r.r && r.hid === 'true' && r.box[2] === 24) &&
          o2.every(r => r.own && r.r === (r.i > 1));
        record('V4', size, okM && !errs(page).length, `手牌 ${m.n} 張都有小標（王牌那格沒有 ${!m.ace}）：${m.rows.map(r => `${r.a}${r.n}`).join('／')}＝主打色全名＋那一軸的星 ${m.rows.every(r => r.a === r.aw && r.n === r.nw)}、中心點落在自己那張 ${m.rows.every(r => r.own)}、最小字 ${Math.min(...m.rows.flatMap(r => r.fs || [0]))}px、` +
          `小標 ${J(m.rows[0] && m.rows[0].box)}；打開第 2 張：右邊那疊換到右上 ${J(o2.map(r => r.r))}、都還點得到自己那張 ${o2.every(r => r.own)}、x ${J(o2.map(r => r.x))}；${errTxt(page)}`);
      }
      if (want('V3')) {
        const b0 = await C(page, () => { const nb = document.querySelector('.dl .v7nb'), nm = document.querySelector('.dl-e .nm'), r = nb.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + 30, r.top + r.height / 2);
          return { box: [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10), hit: hit === nb, arrow: getComputedStyle(nm, '::after').content, arrowFs: parseFloat(getComputedStyle(nm, '::after').fontSize), exp: nb.getAttribute('aria-expanded') }; });
        await tapAt(page, '.dl .v7nb'); await sleep(250);
        const p = await C(page, () => { const p = document.querySelector('.v7np'), v = window.DipLabDuel.api().view(); if (!p) return null; const r = p.getBoundingClientRect(), nm = document.querySelector('.dl-e .nm').getBoundingClientRect(), bk = document.querySelector('.v7bk').getBoundingClientRect();
          return { tx: p.innerText, box: [r.left, r.top, r.width, r.height].map(x => Math.round(x * 10) / 10), inVp: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, above: r.bottom <= nm.top, noBack: r.bottom <= bk.top, title: v.eTitle, atk: v.eAtk, def: v.eDef, body: p.parentElement === document.body, exp: document.querySelector('.v7nb').getAttribute('aria-expanded') }; });
        await page.touchscreen.tap(Math.round(w * 0.75), Math.round(h * 0.6)); await sleep(250);
        const closed = await C(page, () => !document.querySelector('.v7np'));
        await tapAt(page, '.dl .v7nb'); await sleep(200);
        const reopened = await C(page, () => !!document.querySelector('.v7np'));
        await tapAt(page, '.dl .v7nb'); await sleep(200);
        const toggled = await C(page, () => !document.querySelector('.v7np'));
        if (!want('V6')) { await tapAt(page, '.dl .v7nb'); await sleep(200); await C(page, () => window.DipLabDuel.unmount()); }
        const okP = !!p && b0.box[2] >= 40 && b0.box[3] >= 40 && b0.hit && /▾/.test(b0.arrow) && b0.arrowFs >= 12 && b0.exp === 'false' && p.exp === 'true' && p.inVp && p.above && p.noBack && p.body &&
          (!p.title || p.tx.includes(p.title)) && (!(p.atk > 0) || p.tx.includes('品味 ' + p.atk)) && (!(p.def > 0) || p.tx.includes('底氣 ' + p.def)) && closed && reopened && toggled;
        record('V3', size, okP && !errs(page).length, `點擊區 ${J(b0.box)}（點得到 ${b0.hit}）、「▾」${b0.arrowFs}px；小框「${p && p.tx.replace(/\n/g, '｜')}」${J(p && p.box)}、整個在畫面裡 ${p && p.inVp}、下緣在名字上面 ${p && p.above}、不蓋色背 ${p && p.noBack}、掛在 body ${p && p.body}；點別處關 ${closed}、再點名字開 ${reopened}／再點收 ${toggled}；${errTxt(page)}`);
      }
      if (want('V6')) {
        await tapAt(page, 'dt:card-ace'); await sleep(450);
        const x = await apxLook(page);
        await C(page, () => window.DipLabDuel.api().apex(false)); await sleep(200);
        // 開著小框離開對決：body 底下不留（V3 的最後一條）
        let left = null;
        if (want('V3')) { await tapAt(page, '.dl .v7nb'); await sleep(200); const had = await C(page, () => !!document.querySelector('.v7np')); await C(page, () => window.DipLabDuel.unmount()); left = { had, gone: await C(page, () => !document.querySelector('.v7np')) }; }
        const okX = !!x && x.v7n && x.box[0] >= x.bkRight && x.box[1] >= x.hpBottom && x.hintH > 0 && x.bottom <= x.hintTop && x.go >= 44 && x.goIn && Math.abs(x.left) <= 1 && Math.abs(x.right - 12) <= 1 && x.small.every(f => f >= 11) && x.wd.every(t => t === '') && (!left || (left.had && left.gone));
        record('V6', size, okX && !errs(page).length, `能力框 .v7n ${x && x.v7n} ${J(x && x.box)}：左緣 ${x && x.box[0]} ≥ 色背右緣 ${x && x.bkRight}、上緣 ${x && x.box[1]} ≥ 他的聲望條下緣 ${x && x.hpBottom}（他那一列下緣 ${x && x.eBottom}）、下緣 ${x && x.bottom} ≤ 提示框上緣 ${x && x.hintTop}（不蓋提示）、精簡版 ${x && x.v7s}、左緣對齊你那格（差 ${x && x.left}）、右邊留 ${x && x.right}、「發動」${x && x.goW}×${x && x.go}、註腳 ${J(x && x.small)}px；` +
          `打開王牌時色背底下沒有詞 ${x && x.wd.every(t => t === '')}${left ? `；開著名字小框離開對決：body 不留 ${left.gone}` : ''}；${errTxt(page)}`);
      }
    } catch (e) { for (const n of ['V1', 'V3', 'V4', 'V6']) if (want(n) && !results.some(r => r.n === n && r.size === size)) record(n, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V6b 能力五行字的王牌（黃道借星）：框更高，矮盤面的第 1 手也不能蓋住提示框
  if (want('V6b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // 另一派的預設王牌（黃道借星：說明 25 個字，170 寬的框裡三行＋翻面兩行＝五行）；V2 第二個種子的同一場
      await toDuel(page, { q: Q(''), seed: { ace: 'pearl', ownAces: ['pearl'], seedKey: '20261106', pos: 9 } });
      await waitTip(page);
      const rows = [];
      for (let hand = 1; hand <= 2; hand++) {
        await tapAt(page, 'dt:card-ace'); await sleep(450);
        rows.push(await apxLook(page));
        await C(page, () => window.DipLabDuel.api().apex(false)); await sleep(200);
        if (hand === 1) await playHand(page, await anyAct(page));
      }
      const fit = x => !!x && x.v7n && x.box[0] >= x.bkRight && x.box[1] >= x.hpBottom && x.hintH > 0 && x.bottom <= x.hintTop && x.go >= 44 && x.goIn && x.goOff === false && Math.abs(x.left) <= 1 && Math.abs(x.right - 12) <= 1 &&
        x.tx.length > 0 && x.enc.length > 0 && x.small.every(f => f >= 11) && (x.v7s ? x.note.every(n => n[2] || !n[1]) : x.note.some(n => n[1]));
      const okB = rows.length === 2 && rows.every(fit) && rows[0].tx.length > 20;
      record('V6b', size, okB && !errs(page).length, `王牌「${rows[0] && rows[0].tx}｜${rows[0] && rows[0].enc}」（說明 ${rows[0] && rows[0].tx.length} 個字）：` + rows.map((x, k) => x ? `第 ${k + 1} 手 框 ${J(x.box)}、上緣 ${x.box[1]} ≥ 聲望條下緣 ${x.hpBottom}、下緣 ${x.bottom} ≤ 提示框上緣 ${x.hintTop}、不蓋色背 ${x.box[0] >= x.bkRight}、精簡版 ${x.v7s}（註腳 ${J(x.note.map(n => n[1]))}）、「發動」${x.goW}×${x.go} 在框裡 ${x.goIn}` : `第 ${k + 1} 手 沒開`).join('；') + `；${errTxt(page)}`);
    } catch (e) { record('V6b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V2 色背底下的詞（種子 20261107 第 7 位：一張王牌跟一張一般牌同色）
  if (want('V2')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q('') });
      await waitTip(page);
      const rows = await wordRows(page);
      await C(page, () => window.DipLabDuel.api().select(null)); await sleep(250);
      const cleared = await C(page, () => [...document.querySelectorAll('.v7bk .bk[data-k] .wd')].every(e => e.textContent === ''));
      // 王牌那一欄跟同色的一般欄不一樣（這個種子：冷門／硬蕊／王牌硬蕊，開經典 4 → 被剋／剋 −6／剋不動）
      const bk = rows[0] ? rows[0].backs : [], ka = bk.findIndex(b => b.ace), kn = bk.findIndex(b => !b.ace && ka >= 0 && b.a === bk[ka].a);
      const split = ka >= 0 && kn >= 0 && rows.some(r => r.got[ka][0] !== r.got[kn][0]);
      // 點副色的屬性鈕：直接丟（中間沒有確認框）
      await tapAt(page, 'dt:card-0'); await sleep(400);
      const sub = await C(page, () => { const b = [...document.querySelectorAll('.dl-p .pop .ab')].find(e => !e.classList.contains('top')); return b ? b.dataset.tut : null; });
      await tapAt(page, 'dt:' + sub);
      const thrown = await page.waitForFunction(() => window.DipLabDuel.api().busy() || window.DipLabDuel.api().waiting() || window.DipLabDuel.debug().n > 1, null, { timeout: 4000 }).then(() => true, () => false);
      const modal = await C(page, () => !!document.querySelector('.lb-modal'));
      // 第二個種子（另一派、手牌不只一色）：同一套對照，多看幾種詞
      const ok2 = await toDuel(page, { q: Q(''), seed: { ace: 'pearl', ownAces: ['pearl'], seedKey: '20261106', pos: 9 } });
      await waitTip(page);
      const rows2 = await wordRows(page);
      rows.push(...rows2);
      const okR = ok && ok2 && rows2.length >= 4 && rows.length >= 9 && rows.every(r => J(r.got) === J(r.want) && r.floor.every(f => f[0] === f[1]) && r.gap >= 2 && r.inside && r.fs.every(f => f >= 11)) && cleared && split && thrown && !modal;
      const kinds = [...new Set(rows.flatMap(r => r.got.map(g => g[0].replace(/\d+/, 'N') + (g[1] ? '(' + g[1] + ')' : ''))))];
      record('V2', size, okR && !errs(page).length, `兩個種子逐張打開 ${rows.length} 張：字與顏色＝測試自己用 E.preview 算的 ${rows.every(r => J(r.got) === J(r.want))}（${rows.map(r => ZH[r.x] + '→' + r.got.map(g => g[0]).join('／')).join('；')}）；出現過 ${kinds.join(' ')}；` +
        `「剋 −N」＝hitFloor ${rows.every(r => r.floor.every(f => f[0] === f[1]))}（${rows.reduce((s, r) => s + r.floor.length, 0)} 格）；王牌欄跟同色的一般欄不一樣 ${split}；相鄰的詞最近 ${Math.min(...rows.map(r => r.gap))}px、都在他那格裡 ${rows.every(r => r.inside)}、字級 ${J(rows[0] && rows[0].fs)}；收回＝清空 ${cleared}；點副色直接丟 ${thrown}（沒有確認框 ${!modal}）；${errTxt(page)}`
        + (okR ? '' : ' ' + J(rows.filter(r => J(r.got) !== J(r.want)).slice(0, 2))));
    } catch (e) { record('V2', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V2b 封色那一手（王牌 Exodus＝調暗燈光：第 1 手發動、第 2 手封住）
  if (want('V2b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const EXO = 'bob marley & the wailers|exodus';
      const ok = await toDuel(page, { seed: { seedKey: '20261106', aceId: EXO, ownIds: [EXO] } });
      const ap = await C(page, () => { const v = window.DipLabDuel.api().view(); return v.apex ? { op: v.apex.op, name: v.apex.name, can: v.apex.can } : null; });
      await C(page, () => { window.DipLabDuel.api().apex(true); }); await sleep(250);
      const fired = await C(page, () => window.DipLabDuel.api().fireApex()); await sleep(300);
      const h1 = await C(page, () => { const v = window.DipLabDuel.api().view(); return { seal: v.eSeal || null, next: v.eSealNext || null, cols: document.querySelectorAll('.v7bk .bk.seal').length }; });
      await playHand(page, await anyAct(page));
      const h2 = await C(page, () => { const v = window.DipLabDuel.api().view(), U = window.DipLabContent.v7.ui, bk = document.querySelector('.v7bk'); if (!bk) return null;
        const cols = [...bk.querySelectorAll('.bk[data-k]')];
        return { n: v.n, seal: v.eSeal || null, backs: v.eBacks, sealCols: cols.map(c => c.classList.contains('seal')), words: cols.map(c => c.querySelector('.wd').textContent), sl: cols.filter(c => c.querySelector('.sl')).length, aria: bk.getAttribute('aria-label'), wordSeal: U.backSeal,
          op: cols.filter(c => c.classList.contains('seal')).map(c => getComputedStyle(c.querySelector('.sq')).opacity), stamp: !!document.querySelector('.dl .hint .sealst:not([hidden])') }; });
      // 逐張打開：那一欄永遠是「封住」，其他欄有別的詞
      const opens = [];
      if (h2) for (let i = 0; i < 6; i++) {
        const sel = await C(page, i => { const v = window.DipLabDuel.api().view(); return v.hand[i] ? window.DipLabDuel.api().select(i) : false; }, i); if (!sel) continue; await sleep(220);
        opens.push(await C(page, () => [...document.querySelectorAll('.v7bk .bk[data-k]')].map(c => [c.classList.contains('seal'), c.querySelector('.wd').textContent])));
      }
      await C(page, () => window.DipLabDuel.api().select(null)); await sleep(200);
      await playHand(page, await anyAct(page));
      const h3 = await C(page, () => { const v = window.DipLabDuel.api().view(); return { n: v.n, seal: v.eSeal || null, cols: document.querySelectorAll('.v7bk .bk.seal').length, over: !!v.over }; });
      const nSeal = h2 ? h2.backs.filter(b => b.a === h2.seal).length : 0;
      const okS = ok && fired && !!h2 && !!h2.seal && nSeal >= 1 && J(h2.sealCols) === J(h2.backs.map(b => b.a === h2.seal)) && h2.sl === nSeal && h2.words.every((t, k) => (h2.sealCols[k] ? t === h2.wordSeal : t === '')) && h2.aria.includes('（' + h2.wordSeal + '）') &&
        h2.op.every(o => +o < 0.5) && opens.length >= 3 && opens.every(o => o.every(([s, t]) => (s ? t === h2.wordSeal : t !== '' && t !== h2.wordSeal))) && !h3.seal && h3.cols === 0 && h1.cols === 0;
      record('V2b', size, okS && !errs(page).length, `王牌 ${ap && ap.name}（${ap && ap.op}）第 1 手發動 ${fired}（那一手還沒封：.seal ${h1.cols} 欄、下一手封 ${h1.next}）；第 ${h2 && h2.n} 手 eSeal ${h2 && h2.seal}、色背 ${J(h2 && h2.backs.map(b => (b.ace ? '王牌' : '') + ZH[b.a]))}：.seal 欄 ${J(h2 && h2.sealCols)}、沒開牌的詞 ${J(h2 && h2.words)}、斜線 ${h2 && h2.sl}、` +
        `色塊透明度 ${J(h2 && h2.op)}、讀屏「${h2 && h2.aria}」、提示框的章 ${h2 && h2.stamp}；逐張打開 ${opens.length} 張那一欄都是「封住」${opens.every(o => o.every(([s, t]) => !s || t === (h2 && h2.wordSeal)))}（例 ${J(opens[0] && opens[0].map(x => x[1]))}）；第 ${h3.n} 手 eSeal ${h3.seal}、.seal ${h3.cols} 欄；${errTxt(page)}`);
    } catch (e) { record('V2b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V4b 聽膩、快膩、壓過併進小標
  if (want('V4b')) {
    const patch = (run, s, C) => { const A = run.lineup[0], B = run.lineup[1]; run.wear = run.wear || {}; run.wear[A] = { n: 1, g: 0 }; run.wear[B] = { n: 0, g: C.wear.grooves - 1 }; run.plus = run.plus || {}; run.plus[A] = { c: 1, o: 0, h: 0 }; s.__ab = [A, B]; };
    const read = () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), [A, B] = s.__ab || [], v = window.DipLabDuel.api().view(), q = id => document.querySelector(`.dl-p .tile[data-card="${CSS.escape(id)}"]`);
      const tA = q(A), tB = q(B), own = (t, e) => { if (!e) return null; const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && t.contains(hit)); }, vis = e => !!(e && e.offsetParent);
      const cA = v.hand.find(c => c && c.id === A), cB = v.hand.find(c => c && c.id === B);
      if (!tA || !tB) return { miss: true, A, B, hand: v.hand.map(c => c && c.id) };
      const ch = t => t.querySelector('.v7c');
      return { view: { A: cA && { worn: cA.worn, ear: cA.ear, pressed: cA.pressed || null, wornAxis: cA.wornAxis || null }, B: cB && { worn: cB.worn, ear: cB.ear } },
        chipA: ch(tA) ? { tx: ch(tA).textContent, w: (ch(tA).querySelector('.w') || {}).textContent || null, pz: (ch(tA).querySelector('.pz') || {}).textContent || null, own: [own(tA, ch(tA).querySelector('.w')), own(tA, ch(tA).querySelector('.pz'))], h: Math.round(ch(tA).getBoundingClientRect().height),
          fs: [...ch(tA).querySelectorAll('b, i.w')].map(e => parseFloat(getComputedStyle(e).fontSize)) } : null,
        chipB: ch(tB) ? { tx: ch(tB).textContent, al: !!ch(tB).querySelector('.al'), own: own(tB, ch(tB).querySelector('.al')), alBox: ch(tB).querySelector('.al') ? Math.round(ch(tB).querySelector('.al').getBoundingClientRect().width) : null } : null,
        skA: vis(tA.querySelector('.cvw .sk')), old: { wn: vis(tA.querySelector('.cvw .wn')), al: vis(tB.querySelector('.cvw .al')), pz: vis(tA.querySelector('.cvw .pz')) }, ariaA: tA.querySelector('.cvw').getAttribute('aria-label'), ariaB: tB.querySelector('.cvw').getAttribute('aria-label') }; };
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), patch2: patch });
      await waitTip(page);
      const a = await C(page, read);
      // v7 全關、同樣的資料（舊規則的上場五張從第 16 位起：種在第 16 位）
      const ok0 = await toDuel(page, { q: Q('&v7=0'), seed: { v7: '0', pos: 16 }, patch2: patch });
      await waitTip(page);
      const z = await C(page, read), z7 = await v7Classes(page);
      const okA = ok && !a.miss && a.view.A.worn === 1 && a.view.A.pressed === 'c' && a.view.B.ear === 1 && a.chipA && a.chipA.w === '−1' && a.chipA.pz === '壓' && a.chipA.own.every(Boolean) && a.chipA.fs.every(f => f >= 11) && a.chipB && a.chipB.al && a.chipB.own && a.skA && !a.old.wn && !a.old.al && !a.old.pz && /聽膩/.test(a.ariaA) && /壓/.test(a.ariaA);
      const okZ = ok0 && !z.miss && !z.chipA && !z.chipB && !z7.length && (z.view.A.worn === 1 ? z.old.wn && z.skA : true) && z.old.pz;
      record('V4b', size, okA && okZ && !errs(page).length, `v7：A（聽膩 ${a.view && a.view.A.worn} 層、壓過 ${a.view && a.view.A.pressed}）小標「${a.chipA && a.chipA.tx}」有「${a.chipA && a.chipA.w}」與「${a.chipA && a.chipA.pz}」（${a.chipA && a.chipA.h}px 高、點得到自己那張 ${J(a.chipA && a.chipA.own)}、字級 ${J(a.chipA && a.chipA.fs)}）；` +
        `B（只剩 ${a.view && a.view.B.ear} 格）小標「${a.chipB && a.chipB.tx}」有黃點 ${a.chipB && a.chipB.al}（${a.chipB && a.chipB.alBox}px、點得到 ${a.chipB && a.chipB.own}）；A 的封面斜紋還在 ${a.skA}、封面上舊的 −1／黃點／壓 看不到 ${J(a.old)}；讀屏「${a.ariaA}」；` +
        `v7 全關同樣的資料：沒有小標 ${!z.chipA && !z.chipB}、封面上 −1 ${z.old && z.old.wn}／壓 ${z.old && z.old.pz}／斜紋 ${z.skA}（照舊）、v7 開頭的 class ${z7.length}；${errTxt(page)}${a.miss ? ' ' + J(a) : ''}`);
    } catch (e) { record('V4b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V10 他剩兩張、一張（把他的牌堆直接清空：手上三張 → 兩張 → 一張；數字都是引擎的 view）
  if (want('V10')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, {});
      const snap = () => C(page, () => { const v = window.DipLabDuel.api().view(), U = window.DipLabContent.v7.ui, bk = document.querySelector('.v7bk'); if (!bk) return { none: true, n: v.n, over: !!v.over };
        const all = [...bk.children].filter(e => e.classList.contains('bk')), X = e => Math.round(e.getBoundingClientRect().left * 10) / 10;
        return { n: v.n, backs: v.eBacks.length, cols: all.map(e => (e.classList.contains('none') ? 'none' : e.classList.contains('cut') ? 'cut' : 'bk')), x: all.map(X), w: Math.round(all[0].getBoundingClientRect().width * 10) / 10, who: document.querySelector('.slot.e .who').textContent, want: '他・' + U['backs' + v.eBacks.length],
          aria: bk.getAttribute('aria-label'), hid: all.filter(e => e.classList.contains('none')).every(e => e.getAttribute('aria-hidden') === 'true'), pile: v.pile, hand: v.eHandN }; });
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; d.p.hp = d.p.max = 90; });
      await playHand(page, await anyAct(page));
      // 第 2 手：他的牌堆清空（搬進丟過的那一疊）→ 手上三張不再補
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = 90; d.p.hp = 90; d.e.thrown.push(...d.e.pile.splice(0)); window.DipLabDuel.api().rerender(); }); await sleep(300);
      const s3 = await snap();
      await playHand(page, await anyAct(page)); await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = Math.max(d.e.hp, 50); d.p.hp = Math.max(d.p.hp, 50); });
      const s2 = await snap();
      const act2 = await anyAct(page);
      const sel2 = await C(page, i => [i, window.DipLabDuel.api().select(i)], act2.i); await sleep(300);
      const w2 = await C(page, () => [...document.querySelectorAll('.v7bk .bk[data-k] .wd')].map(e => e.textContent));
      await C(page, () => window.DipLabDuel.api().select(null));
      await playHand(page, await anyAct(page));
      const s1 = await snap();
      const near = (a, b) => Math.abs(a - b) <= 0.5;
      const okT = ok && s3.backs === 3 && J(s3.cols) === J(['bk', 'bk', 'bk']) && s2.backs === 2 && J(s2.cols) === J(['bk', 'bk', 'none']) && s2.who === s2.want && /手上兩張/.test(s2.who) && s2.x.every((x, k) => near(x, s3.x[k])) && s2.w === s3.w && s2.hid &&
        s1.backs === 1 && J(s1.cols) === J(['bk', 'none', 'none']) && /最後一張/.test(s1.who) && s1.x.every((x, k) => near(x, s3.x[k])) && s1.hid && s2.aria.split('、').length === 2 && s1.aria.split('、').length === 1 && w2.length === 2 && w2.every(t => t !== '');
      record('V10', size, okT && !errs(page).length, `第 ${s3.n} 手三張 ${J(s3.cols)} x ${J(s3.x)}（每欄 ${s3.w}）；第 ${s2.n} 手 ${s2.backs} 張 ${J(s2.cols)} x ${J(s2.x)}「${s2.who}」讀屏「${s2.aria}」、打開牌（${J(sel2)}）兩欄都有詞 ${J(w2)}；第 ${s1.n} 手 ${s1.backs} 張 ${J(s1.cols)} x ${J(s1.x)}「${s1.who}」讀屏「${s1.aria}」；` +
        `留下的欄 x 不動 ${s2.x.every((x, k) => near(x, s3.x[k])) && s1.x.every((x, k) => near(x, s3.x[k]))}、空位都 aria-hidden ${s2.hid && s1.hid}；${errTxt(page)}`);
    } catch (e) { record('V10', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V11 手牌六張（樂歷加手牌那條路 run.handPlus；側袋這一版不改效果）＋碳纖維刷拿掉的那張
  if (want('V11')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { pos: 4, relics: ['brush'], seedKey: '20261106' }, patch: (run) => { run.handPlus = 1; } });
      await waitTip(page); await sleep(1600);   // 開場拿牌的演出（封面蓋章飛走）演完
      const a = await C(page, () => { const v = window.DipLabDuel.api().view(), ZH = { c: '經典', o: '冷門', h: '硬蕊' }, U = window.DipLabContent.v7.ui, R = e => e.getBoundingClientRect();
        const tiles = [...document.querySelectorAll('.dl-p .tiles .tile')], non = tiles.filter(t => t.dataset.i !== 'ace'), ace = tiles.find(t => t.dataset.i === 'ace');
        const own = non.map(t => { const ch = t.querySelector('.v7c'); if (!ch) return false; const r = R(ch), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && t.contains(hit)); });
        const cut = [...document.querySelectorAll('.v7bk .bk.cut')], g = (v.g2Start || []).find(x => Array.isArray(x.backs)), c0 = cut[0], nm = c0 && c0.querySelector('.nm'), cs = nm && getComputedStyle(nm), sr = R(document.querySelector('.slot.e'));
        return { hand: v.hand.filter(Boolean).length, non: non.length, aceRight: !!ace && non.every(t => R(t).left < R(ace).left), own, xs: non.map(t => Math.round(R(t).left)), relics: (v.relics || []).map(r => r.id), g2: g || null,
          cut: cut.length, cutNm: nm && nm.textContent, cutWant: g && ZH[g.backs[0]], deco: cs && cs.textDecorationLine, color: cs && cs.color, border: c0 && getComputedStyle(c0).borderTopColor, bStyle: c0 && getComputedStyle(c0).borderTopStyle, cutWd: c0 && c0.querySelector('.wd').textContent, wdWant: U.backCut,
          cutBox: c0 && [R(c0).left, R(c0).top, R(c0).width, R(c0).height].map(x => Math.round(x * 10) / 10), cols: [...document.querySelectorAll('.v7bk .bk[data-k]')].map(e => [Math.round(R(e).left * 10) / 10, Math.round(R(e).width * 10) / 10]), inside: !c0 || (R(c0).right <= sr.right + .5 && R(c0).left >= sr.left - .5),
          fs: [...document.querySelectorAll('.v7bk .nm, .v7bk .wd')].map(e => parseFloat(getComputedStyle(e).fontSize)), n3: document.querySelectorAll('.v7bk .bk[data-k]').length + document.querySelectorAll('.v7bk .bk.none').length }; });
      // 逐張打開：所有詞（含「拿掉」）兩兩相隔 ≥2px
      let gap = 99, widest = '';
      for (let i = 0; i < 6; i++) {
        const sel = await C(page, i => { const v = window.DipLabDuel.api().view(); return v.hand[i] ? window.DipLabDuel.api().select(i) : false; }, i); if (!sel) continue; await sleep(220);
        const g = await C(page, () => { const tr = [...document.querySelectorAll('.v7bk .bk .wd')].map(e => { const t = e.firstChild; if (!t) return null; const rg = document.createRange(); rg.selectNodeContents(t); const r = rg.getBoundingClientRect(); return { l: r.left, r: r.right, t: e.textContent }; }).filter(Boolean);
          let gap = 99; for (let k = 0; k + 1 < tr.length; k++) gap = Math.min(gap, tr[k + 1].l - tr[k].r); return { gap: Math.round(gap * 10) / 10, tx: tr.map(x => x.t).join('／') }; });
        if (g.gap < gap) { gap = g.gap; widest = g.tx; }
      }
      const o3 = await C(page, () => { window.DipLabDuel.api().select(2); const non = [...document.querySelectorAll('.dl-p .tiles .tile')].filter(t => t.dataset.i !== 'ace'); return non.map(t => { const ch = t.querySelector('.v7c'), r = ch.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(hit && t.contains(hit)); }); });
      await C(page, () => window.DipLabDuel.api().select(null)); await sleep(200);
      await playHand(page, await anyAct(page));
      const after = await C(page, () => ({ n: window.DipLabDuel.api().view().n, cut: document.querySelectorAll('.v7bk .bk.cut').length, cols: document.querySelectorAll('.v7bk .bk[data-k]').length }));
      const gray = c => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); return !m || (Math.abs(m[1] - m[2]) < 12 && Math.abs(m[2] - m[3]) < 12); };
      const okC = ok && a.hand === 6 && a.non === 6 && a.aceRight && a.own.every(Boolean) && o3.every(Boolean) && a.cut === 1 && a.cutNm === a.cutWant && a.deco === 'none' && !gray(a.color) && a.color === a.border && a.bStyle === 'dashed' && a.cutWd === a.wdWant && a.n3 === 3 && a.inside && a.fs.every(f => f >= 11) && gap >= 2 && after.cut === 0;
      record('V11', size, okC && !errs(page).length, `第 4 位、handPlus 1、帶 ${J(a.relics)}：手牌 ${a.non} 張（x ${J(a.xs)}）、王牌在最右 ${a.aceRight}、每顆小標點得到自己那張 ${a.own.every(Boolean)}（打開第 3 張後 ${o3.every(Boolean)}）；` +
        `拿掉那一欄 ${a.cut} 條 ${J(a.cutBox)}「${a.cutNm}」（g2Start ${J(a.g2 && a.g2.backs)}）字色 ${a.color}＝框色 ${a.border === a.color}（${a.bStyle}）、沒有刪除線 ${a.deco === 'none'}、底下「${a.cutWd}」；三欄 ${J(a.cols)}、最小字 ${Math.min(...a.fs)}px；詞最近相隔 ${gap}px（${widest}）；第 ${after.n} 手拿掉那一欄 ${after.cut} 條；${errTxt(page)}`);
    } catch (e) { record('V11', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V12 六星（手牌那一半；包包、戰利品、櫃檯箱子在第三段）
  if (want('V12')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // 上場五張裡找一張經典 5 星的：run.plus 記成戰利品保留、經典 +1（＝6 星，不掛「壓」）
      const patch = (run, s, C, E) => { const id = run.lineup.find(id => { const c = E.v7Card(C, run, id) || C.cards[id]; return c.c === 5 && c.o < 5 && c.h < 5; }); if (id) { run.plus = run.plus || {}; run.plus[id] = Object.assign({ c: 0, o: 0, h: 0 }, run.plus[id] || {}, { keep: 1 }); run.plus[id].c = (run.plus[id].c | 0) + 1; } s.__six = id || null; };
      const ok = await toDuel(page, { q: Q(''), patch2: patch });
      await waitTip(page);
      const a = await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), id = s.__six, v = window.DipLabDuel.api().view(), c = v.hand.find(x => x && x.id === id), t = id && document.querySelector(`.dl-p .tile[data-card="${CSS.escape(id)}"]`), ch = t && t.querySelector('.v7c'), n = ch && ch.querySelector('.n');
        const cs = n && getComputedStyle(n), others = [...document.querySelectorAll('.dl-p .tile .v7c .n')].filter(e => e !== n);
        return { id, card: c && { c: c.c, o: c.o, h: c.h, kept: !!c.kept, pressed: c.pressed || null }, n: n && n.textContent, s6: !!(n && n.classList.contains('s6')), bg: cs && cs.backgroundColor, fg: cs && cs.color, nameBg: ch && getComputedStyle(ch.querySelector('.a')).backgroundColor, pz: !!(ch && ch.querySelector('.pz')),
          others: others.map(e => [e.textContent, e.classList.contains('s6'), getComputedStyle(e).backgroundColor]), aceS6: !!document.querySelector('.dl-p .tile[data-i=ace] .s6') }; });
      const okA = ok && !!a.id && a.card && a.card.c === 6 && a.n === '6' && a.s6 && a.bg === a.nameBg && a.fg === 'rgb(255, 255, 255)' && !a.pz && a.others.every(o => !o[1] && o[2] === 'rgb(255, 255, 255)') && !a.aceS6;
      record('V12', size, okA && !errs(page).length, `戰利品保留壓到 6 星的那張（${a.id}；view ${J(a.card)}）：小標星數「${a.n}」.s6 ${a.s6}、底色 ${a.bg}＝屬性色 ${a.bg === a.nameBg}、白字 ${a.fg === 'rgb(255, 255, 255)'}、沒有「壓」${!a.pz}；其他張照舊白底 ${a.others.every(o => !o[1])}；（包包、戰利品、櫃檯箱子在第三段）；${errTxt(page)}`);
    } catch (e) { record('V12', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V5 休息（休息 3 手、2 手各一遍；第 3 位不休息）
  if (want('V5')) {
    const a3 = await restPass(browser, w, h, 3), a2 = await restPass(browser, w, h, 2);
    let c3 = { ok: false, msg: '' };
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { seed: { pos: 3, hp: 40, maxHp: 40 } });
      const a = await handLook(page);
      await playHand(page, await anyAct(page)); const b = await handLook(page);
      await playHand(page, await anyAct(page)); const c = await handLook(page);
      const ev = await C(page, () => window.DipLabDuel.debug().hands.map(x => x.evs.map(e => e.t)));
      const none = [a, b, c].every(x => x.rest === null && !/\bv7r\b/.test(x.cls) && /\bv7\b/.test(x.cls) && x.tiles.every(t => !t.rest && !t.out && !t.tag));
      const cls = await C(page, () => document.querySelectorAll('.v7rest, .v7out, .dl .tile .v7r').length);
      c3 = { ok: ok && none && !cls && ev.length === 2 && ev.every(e => e.includes('draw') && !e.includes('rest')) && !errs(page).length, msg: `第 3 位（不是上場五張的場）：.dl「${a.cls}」、view 沒有 rest ${a.rest === null}、兩手都沒有 .v7rest／.v7out／休息籤 ${none && !cls}、照舊補牌（事件 ${J(ev.map(e => e.filter(t => t === 'draw' || t === 'rest')))}）；${errTxt(page)}` };
    } catch (e) { c3 = { ok: false, msg: 'exception ' + e.message }; }
    await ctx.close();
    record('V5', size, a3.ok && a2.ok && c3.ok, `${a3.msg}\n      ／${a2.msg}\n      ／${c3.msg}`);
  }

  // ---------------------------------------------------------------- V5b 第一次休息的小提示
  if (want('V5b')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { pos: 6, autoNext: false, hp: 40, maxHp: 40 }, seen: { tip_rest: false } });
      await sleep(600);
      const tipNow = () => C(page, () => { const b = document.querySelector('#tutTip .tut-tip'), vis = e => !!e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05;
        const ring = document.querySelector('#tutTip .tip-ring'), rr = ring && !ring.hidden ? ring.getBoundingClientRect() : null;
        return { on: vis(b), id: b ? b.getAttribute('data-tip') : null, tx: b ? b.querySelector('.tx').textContent : '', pe: b ? getComputedStyle(b).pointerEvents : '', ring: rr ? [Math.round(rr.left), Math.round(rr.top), Math.round(rr.width), Math.round(rr.height)] : null,
          owner: [...document.querySelectorAll('.ds-say.owner')].filter(vis).length, enc: [...document.querySelectorAll('.lb-toast.enc')].filter(vis).length, seen: !!(JSON.parse(localStorage.getItem('dipGameLab_v1')).seen || {}).tip_rest, log: window.DipLabDuel.debug().log.filter(x => /^hint:/.test(x)) }; });
      const t0 = await tipNow();
      const act = await anyAct(page);
      await throwHold(page, act);
      const tHeld = await tipNow();
      await tapGo(page);
      await page.waitForFunction(() => { const b = document.querySelector('#tutTip .tut-tip'); return b && !b.hidden && b.getAttribute('data-tip') === 'tip_rest'; }, null, { timeout: 6000 }).catch(() => {});
      await sleep(300);
      const t1 = await tipNow(), v = await handLook(page);
      const want = await C(page, () => window.DipLabContent.v7.ui.tipRest.replace('{n}', window.DipLabDuel.api().view().restN));
      // 不擋點擊：提示還在的時候直接點另一張可以出的牌，打得開
      const free = v.tiles.find(t => t.i !== 'ace' && !t.rest);
      await tapAt(page, `.dl-p .tile[data-i="${free.i}"] .cvw`); await sleep(350);
      const opened = await C(page, () => window.DipLabDuel.debug().open);
      const t2 = await tipNow();
      await C(page, () => window.DipLabDuel.api().select(null));
      await sleep(1500);   // 至少看 1.2 秒才算看過
      const t3 = await tipNow();
      // 再進一次對決（回標題重進同一場，休息中的牌還在）：不再出現
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'duel', 20000); await duelReady(page, 20000); await sleep(1800);
      const t4 = await tipNow(), v4 = await handLook(page);
      const restI = v.tiles.find(t => t.rest), cover = await C(page, i => { const e = document.querySelector(`.dl-p .tile[data-i="${i}"]`); return e ? e.getBoundingClientRect().left : null; }, restI ? restI.i : '0');
      const one = x => (x.on ? 1 : 0) + x.owner + x.enc <= 1;
      const okB = ok && !t0.on && !tHeld.on && t1.on && t1.id === 'tip_rest' && t1.tx === want && [...want].length <= 20 && !/\{/.test(want) && opened === +free.i && [t0, tHeld, t1, t2].every(one) && t3.seen && !t4.on && t4.log.includes('hint:tip_rest') && v4.tiles.some(t => t.rest) && !!t1.ring;
      record('V5b', size, okB && !errs(page).length, `第 6 位、seen.tip_rest 沒記：開場沒有提示 ${!t0.on}、揭曉停住時沒有 ${!tHeld.on}、點繼續之後出現 ${t1.on}（${t1.id}）「${t1.tx}」＝tipRest 代入 ${v.restN} ${t1.tx === want}（${[...want].length} 字）、圈住休息中的那張 ${J(t1.ring)}（那張 x ${cover == null ? '?' : Math.round(cover)}）；` +
        `不擋點擊：提示在的時候點第 ${free.i} 張打得開 ${opened === +free.i}；同一時間提示數（小提示＋老闆泡泡＋翻面吐司）${J([t0, tHeld, t1, t2].map(x => (x.on ? 1 : 0) + x.owner + x.enc))} 都 ≤1；看過記進存檔 ${t3.seen}；重進同一場（休息中的牌還在 ${v4.tiles.some(t => t.rest)}、對決有送 ${t4.log.includes('hint:tip_rest')}）不再出現 ${!t4.on}；${errTxt(page)}`);
    } catch (e) { record('V5b', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V5c 打到一半回標題重進
  if (want('V5c')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { seed: { hp: 40, maxHp: 40 } });
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; });
      await playHand(page, await anyAct(page));
      // 他的牌堆清空（搬進丟過的那一疊）：再打一手之後他手上只剩兩張
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = 90; d.e.thrown.push(...d.e.pile.splice(0)); window.DipLabDuel.api().rerender(); }); await sleep(250);
      await playHand(page, await anyAct(page));
      const look = async () => Object.assign(await handLook(page), await C(page, () => { const bk = document.querySelector('.v7bk'), all = bk ? [...bk.children].filter(e => e.classList.contains('bk')) : []; return { cols: all.map(e => (e.classList.contains('none') ? 'none' : 'bk')), who: (document.querySelector('.slot.e .who') || {}).textContent, backs: (window.DipLabDuel.api().view().eBacks || []).length }; }));
      const a = await look();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'duel', 20000); await duelReady(page, 20000); await sleep(700);
      const b = await look();
      const U = await C(page, () => window.DipLabContent.v7.ui);
      const tg = x => x.tiles.filter(t => t.tag).map(t => [t.i, t.tag.n, t.tag.h]);
      const okC = ok && a.n === 3 && b.n === 3 && J(a.rest) === J(b.rest) && a.rest.filter(n => n > 0).length === 2 && J(tg(a)) === J(tg(b)) && tg(b).length === 2 && tg(b).every(x => x[1] === String(b.rest[+x[0]])) && b.tiles.filter(t => t.rest).length === 2 &&
        J(b.cols) === J(['bk', 'bk', 'none']) && b.who === '他・' + U.backs2 && /\bv7\b/.test(b.cls) && /\bv7r\b/.test(b.cls) && b.tiles.every((t, j) => near(t.x, a.tiles[j].x)) && b.tiles.every(t => !t.out && !t.gone);
      record('V5c', size, okC && !errs(page).length, `第 7 位打完兩手（第 ${a.n} 手）休息表 ${J(a.rest)}、籤 ${J(tg(a))}、色背 ${J(a.cols)}「${a.who}」→ 重新整理、回標題重進 → 第 ${b.n} 手休息表 ${J(b.rest)}、籤 ${J(tg(b))}、色背 ${J(b.cols)}「${b.who}」、.dl「${b.cls}」、牌的位置一樣 ${b.tiles.every((t, j) => near(t.x, a.tiles[j].x))}；${errTxt(page)}`);
    } catch (e) { record('V5c', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V5d 只開一部分規則（v7 'b2,b3'：有休息、沒有色背與小標）
  if (want('V5d')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      // 上場五張裡第 2 張記成聽膩一層（舊記號：封面斜紋＋「−1」）
      const patch = (run, s, C) => { const A = run.lineup[1]; run.wear = run.wear || {}; run.wear[A] = { n: 1, g: 0 }; s.__worn = A; };
      const ok = await toDuel(page, { q: Q(''), seed: { v7: 'b2,b3', autoNext: false, hp: 40, maxHp: 40 }, patch2: patch });
      await waitTip(page);
      const a = await handLook(page);
      const rules = await C(page, () => Object.keys((window.__lab.run.v7 || {}).rules || {}));   // 這一趟的快照（對決那一份只留對決層的 b2）
      await throwHold(page, { i: 0, attr: await C(page, () => { const c = window.DipLabDuel.api().view().hand[0]; return ['c', 'o', 'h'].sort((x, y) => c[y] - c[x])[0]; }) });
      const hd = await handLook(page);
      await tapGo(page);
      const b = await handLook(page);
      const x = await C(page, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), t = document.querySelector(`.dl-p .tile[data-card="${CSS.escape(s.__worn)}"]`), vis = e => !!(e && e.offsetParent), se = document.querySelector('.dl .slot.e');
        return { chips: document.querySelectorAll('.dl .v7c').length, bk: document.querySelectorAll('.dl .v7bk').length, q: !!se.querySelector('.esl .q') || /蓋著/.test(se.textContent), worn: t ? { sk: vis(t.querySelector('.cvw .sk')), wn: vis(t.querySelector('.cvw .wn')), wnTx: (t.querySelector('.cvw .wn') || {}).textContent || '', rest: t.classList.contains('v7rest') } : null }; });
      const t0 = b.tiles.find(t => t.i === '0');
      const okD = ok && /\bv7r\b/.test(a.cls) && !/\bv7\b/.test(a.cls) && J(rules.sort()) === J(['b2', 'b3']) && hd.tiles.find(t => t.i === '0').out && !hd.tiles.find(t => t.i === '0').gone && hd.tiles.every((t, j) => near(t.x, a.tiles[j].x)) &&
        t0 && t0.rest && t0.tag && t0.tag.vis && t0.tag.fs.every(f => f >= 11) && t0.tag.n === String(b.rest[0]) && /brightness/.test(t0.filter) && !x.chips && !x.bk && x.q && x.worn && x.worn.sk && x.worn.wn && x.worn.wnTx === '−1' && !x.worn.rest;
      record('V5d', size, okD && !errs(page).length, `v7 'b2,b3'（快照 ${J(rules)}）第 7 位：.dl「${a.cls}」有 .v7r 沒有 .v7；揭曉停住時丟的那張 .v7out、其餘不動；點繼續後休息籤看得到 ${t0 && t0.tag && t0.tag.vis}「${t0 && t0.tag && t0.tag.tx}」${J(t0 && t0.tag && t0.tag.box)} 字 ${J(t0 && t0.tag && t0.tag.fs)}px、封面壓暗 ${t0 && /brightness/.test(t0.filter)}；` +
        `沒有小標（${x.chips}）、沒有色背（${x.bk}）、他那格照舊蓋著 ${x.q}；聽膩的那張照現行畫斜紋 ${x.worn && x.worn.sk} 與「${x.worn && x.worn.wnTx}」${x.worn && x.worn.wn}；${errTxt(page)}`);
    } catch (e) { record('V5d', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V7 結果句（直接餵 clashText）
  if (want('V7')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      await openTitle(page, Q('&fast=1'));
      const r = await C(page, src => {
        const Cn = window.DipLabContent, D = window.DipLabDuel, T = D._fmt.text(Cn), U = Cn.v7.ui, DT = Cn.duelText;
        const base = { n: 2, pAttr: 'c', eAttr: 'h', pStar: 5, eStar: 5, kind: 'counter', toE: 6, toP: 0, blocked: null, notes: [] };
        const G = [
          ['1 沒線索', Object.assign({}, base, { bluff: false, why: 'honest', hint: { attr: 'h', line: 'x', kind: 'none', not: null } })],
          ['2 明指照實', Object.assign({}, base, { bluff: false, why: 'honest', hint: { attr: 'h', line: 'x', kind: 'one', not: null } })],
          ['3 readHonest', Object.assign({}, base, { bluff: false, why: 'readHonest', rel: 'counter', hint: { attr: 'h', line: 'x', kind: 'one', not: null } })],
          ['4 read＋明指唬人', Object.assign({}, base, { bluff: true, why: 'read', rel: 'counter', hint: { attr: 'o', line: 'x', kind: 'one', not: null } })],
          ['5 read＋不露', Object.assign({}, base, { bluff: true, why: 'read', rel: 'counter', hint: { attr: 'o', line: 'x', kind: 'none', not: null } })],
          ['6 半指', Object.assign({}, base, { bluff: false, why: 'honest', hint: { attr: 'h', line: 'x', kind: 'half', not: 'o' } })],
          ['7 他讀到你', Object.assign({}, base, { pAttr: 'o', eAttr: 'h', kind: 'countered', toE: 0, toP: 5, bluff: true, why: 'read', rel: 'mirror', hint: { attr: 'c', line: 'x', kind: 'one', not: null } })],
          ['8 看穿但剋不動', Object.assign({}, base, { kind: 'tie', toE: 0, blocked: 'gap', by: 'p', eStar: 7, bluff: true, why: 'read', rel: 'counter', hint: { attr: 'o', line: 'x', kind: 'one', not: null } })]
        ];
        let old = null, oldErr = '';
        if (src) { const cur = window.DipLabDuel; try { (0, eval)(src); old = window.DipLabDuel._fmt.clashText; } catch (e) { oldErr = e.message; } window.DipLabDuel = cur; }
        const cnt = t => (String(t).match(/看穿/g) || []).length;
        return { U: { readWhy: U.readWhy, readDodge: U.readDodge }, readRight: DT.readRight, honest: DT.honestPlain, saw: T('seeThroughPlain', { e: '硬蕊' }), oldErr, hasOld: !!old,
          rows: G.map(([name, cl]) => { const a = D._fmt.clashText(cl, T, Cn.hints, undefined, { v7: true }), a2 = D._fmt.clashText(cl, T, Cn.hints, undefined, { v7: true, ui: U }), b = D._fmt.clashText(cl, T, Cn.hints), o = old ? old(cl, T, Cn.hints) : null;
            const noC = Object.assign({}, a); delete noC.caught;
            return { name, l1: a.l1, l3: a.l3, caught: a.caught, n: cnt(a.l1 + a.l3), same2: JSON.stringify(a) === JSON.stringify(a2), b1: b.l1, b3: b.l3, bKey: 'caught' in b, vsOld: o ? JSON.stringify(b) === JSON.stringify(o) : null, asOld: JSON.stringify(noC) === JSON.stringify(b) }; }) };
      }, OLD_DUEL);
      const [g1, g2, g3, g4, g5, g6, g7, g8] = r.rows, RR = r.readRight;
      const okNew = !g1.l1.includes(RR) && g1.l3 === '' && g1.caught === false &&
        g2.l1.startsWith(RR) && g2.l3 === r.honest &&
        g3.l1.startsWith(RR) && g3.l3 === r.honest && g3.n === 0 && g3.caught === false &&
        g4.l1 === r.saw && g4.l3 === r.U.readWhy && g4.n === 1 && g4.caught === true &&
        !g5.l1.includes(RR) && g5.l3 === r.U.readDodge && g5.n === 1 && g5.caught === true &&
        g6.l1.startsWith(RR) && g7.asOld && g8.asOld && r.rows.every(x => x.same2);
      // 不帶 o＝舊算法：剋中一律加「讀對了。」、沒有新句、回傳值沒有 caught 這把鍵；有 origin/main 的檔就整個回傳值逐字比
      const okOld = g1.b1.startsWith(RR) && g5.b1.startsWith(RR) && g4.b3 === '' && g5.b3 === '' && r.rows.every(x => !x.bKey) && (r.hasOld ? r.rows.every(x => x.vsOld === true) : true);
      const words = [r.U.readWhy, r.U.readDodge].every(t => !/閃掉|櫃台|——|—/.test(t)) && [...r.U.readDodge].length === 14;
      record('V7', size, okNew && okOld && words && !errs(page).length, `帶 {v7:true}：(1) 提示沒指顏色、你剋中「${g1.l1}」不加「${RR}」；(2) 明指照實「${g2.l1}」／「${g2.l3}」；(3) readHonest「${g3.l3}」、看穿 ${g3.n} 次；(4) read＋明指唬人「${g4.l1}」／「${g4.l3}」＝readWhy ${g4.l3 === r.U.readWhy}、看穿 ${g4.n} 次；` +
        `(5) read＋不露「${g5.l1}」／「${g5.l3}」＝readDodge ${g5.l3 === r.U.readDodge}（${[...r.U.readDodge].length} 字）、看穿 ${g5.n} 次；(6) 半指也算有線索 ${g6.l1.startsWith(RR)}；(7) 他讀到你、(8) 看穿但剋不動＝跟舊算法一樣 ${g7.asOld && g8.asOld}；ui 給不給都一樣 ${r.rows.every(x => x.same2)}。` +
        `不帶 o：(1)(5) 照舊加「${RR}」${g1.b1.startsWith(RR) && g5.b1.startsWith(RR)}、(4)(5) 沒有新句 ${g4.b3 === '' && g5.b3 === ''}、沒有 caught 鍵 ${r.rows.every(x => !x.bKey)}；` +
        (r.hasOld ? `八組整個回傳值跟 origin/main 的 duel.js 逐字相同 ${r.rows.every(x => x.vsOld === true)}` : `（origin/main 的 duel.js 讀不到${r.oldErr ? '：' + r.oldErr : ''}，逐字比略過）`) + `；${errTxt(page)}`);
    } catch (e) { record('V7', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- V8 大場面的章
  if (want('V8')) {
    const out = [], oks = [];
    const feedCl = { n: 2, pAttr: 'c', eAttr: 'h', pStar: 5, eStar: 5, kind: 'counter', toE: 6, toP: 0, why: 'read', bluff: true, hint: { attr: 'o', line: 'x', kind: 'none', not: null }, notes: [] };
    // ---- (a) 真的一手「他唬人、你看穿」→ (b) 最擠的字直接餵 → (c) 翻盤那一手 → (d) 收尾那一手
    {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      try {
        const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40 } });
        await waitTip(page);
        const U = await C(page, () => window.DipLabContent.v7.ui), DT = await C(page, () => window.DipLabContent.duelText);
        const p1 = await rigCounter(page, { kind: 'one' });
        const f1 = await throwBig(page, { i: p1.i, attr: p1.X });
        const a = await callLook(page);
        await sleep(3000);
        const a3 = await callLook(page);
        await tapGo(page);
        const aGone = await callLook(page);
        const okA = ok && !!p1 && a.cl.kind === 'counter' && a.cl.bluff && a.ct.saw && bigOk(a, U.bigSaw) && f1.first && f1.first.big === 1 && a.waiting && a.l4 && a.sr === U.bigSaw && a3.waiting && bigOk(a3, U.bigSaw) && J(a3.big) === J(a.big) && aGone.n === 0 && aGone.phase === 'choose' && aGone.vn === 2 && J(a.bigLog) === J(['big:' + U.bigSaw]);
        oks.push(okA);
        out.push(`(a) 第 1 手他唬人你看穿（他出第 ${p1 && p1.j} 張的${ZH[p1 && p1.Y]}、你出${ZH[p1 && p1.X]}；${a.cl.kind}、唬人 ${a.cl.bluff}）「${a.l1}」：章 ${bigTxt(a)}；結果框亮的那一格章就在 ${!!(f1.first && f1.first.big === 1)}；停住等點 ${a.waiting}、過 3 秒還在 ${bigOk(a3, U.bigSaw)}、仍等點 ${a3.waiting}；讀屏字接「${a.sr}」；點一下 → 第 ${aGone.vn} 手選牌、章 ${aGone.n} 顆`);
        // (b) 最擠的字：「打穿王牌」＋14 個字的第三行（第 2 手：上一手小列在、盤面最小）
        const feed = async o => { const ct = await C(page, ([cl, o]) => { const t = window.DipLabDuel.api()._callout(cl, o); return { l3: t.l3 }; }, [feedCl, o]); await sleep(700); const m = await callLook(page); await C(page, () => { window.DipLabDuel.api()._callout(null); }); await sleep(400); return Object.assign(m, { l3fed: ct.l3 }); };
        const b1 = await feed({ wait: true, big: U.bigAce }), b2 = await feed({ big: U.bigAce }), b3 = await callLook(page);
        const okB = [b1, b2].every(m => bigOk(m, U.bigAce) && [...m.l3fed].length === 14 && m.l3 === U.readDodge) && b1.l4 && !b2.l4 && b3.n === 0;
        oks.push(okB);
        out.push(`(b) 直接餵「${U.bigAce}」＋第三行「${b1.l3fed}」（${[...b1.l3fed].length} 字）：有「點一下繼續」那一行 ${bigTxt(b1)}；沒有那一行 ${bigTxt(b2)}；收掉後章 ${b3.n} 顆`);
        // (c) 翻盤：你落後（20/40 對 10/19）→ 這一手剋中之後領先；同一手也是看穿＝只蓋「翻盤」一顆
        const p2 = await rigCounter(page, { kind: 'one', pHp: 20, eHp: 10 });
        const f2 = await throwBig(page, { i: p2.i, attr: p2.X });
        const c = await callLook(page);
        await tapGo(page);
        const okC = !!p2 && c.cl.kind === 'counter' && c.ct.saw && c.cl.toE > 0 && c.cl.toP === 0 && bigOk(c, U.bigTurn) && f2.first && f2.first.big === 1 && c.bigLog.length === b3.bigLog.length + 1 && c.bigLog[c.bigLog.length - 1] === 'big:' + U.bigTurn;
        oks.push(okC);
        out.push(`(c) 第 2 手落後變領先（你 20/40、他 10/19，剋中扣他 ${c.cl.toE}）而且也是看穿 ${c.ct.saw}：只蓋一顆 ${bigTxt(c)}`);
        // (d) 收尾那一手（他剩 1、你看穿而且剋中）：不蓋小章，收尾的大章照舊
        const p3 = await rigCounter(page, { kind: 'one', eHp: 1 });
        C(page, a => { window.DipLabDuel.api().play(a); }, { i: p3.i, attr: p3.X }).catch(() => {});
        let seenBig = 0;
        for (let k = 0; k < 60; k++) { const x = await C(page, () => ({ big: document.querySelectorAll('.dl-t .v7big').length, end: !!window.DipLabDuel.debug().endTx, wait: window.DipLabDuel.api().waiting() })); seenBig = Math.max(seenBig, x.big); if (x.end) break; if (x.wait) { await sleep(600); await tapGo(page); } else await sleep(150); }
        await sleep(500);
        const d = await callLook(page);
        const okD = !!p3 && d.cl.kind === 'counter' && d.ct.saw && d.ct.big === '' && seenBig === 0 && d.n === 0 && J(d.bigLog) === J(c.bigLog) && d.endTx && d.endTx.title === DT.koWin;
        oks.push(okD && !errs(page).length);
        out.push(`(d) 第 3 手把他打到 0（${d.cl.kind}、看穿 ${d.ct.saw}）：小章 ${seenBig} 顆、紀錄沒多 ${J(d.bigLog) === J(c.bigLog)}、收尾大章「${d.endTx && d.endTx.title}」＝koWin ${!!(d.endTx && d.endTx.title === DT.koWin)}；${errTxt(page)}`);
      } catch (e) { oks.push(false); out.push('(a–d) exception ' + e.message); }
      await ctx.close();
    }
    // ---- (e) 打穿王牌（真的一手：他照實丟王牌、你剋中）→ (f) v7 的場不送 tip_hit
    {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      try {
        const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 40, maxHp: 40, relics: ['boost_c'] }, seen: { tip_hit: false } });
        await waitTip(page);
        const U = await C(page, () => window.DipLabContent.v7.ui);
        const pl = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), CO = { c: 'o', o: 'h', h: 'c' }, X = CO[d.plan.attr];
          const a = E.legalActions(d).filter(x => !x.ace && !x.apex && x.attr === X).sort((x, y) => d.p.hand[y.i][X] - d.p.hand[x.i][X])[0]; return { why: d.plan.why, attr: d.plan.attr, hint: d.plan.hint.attr, hk: d.plan.hint.kind, i: a.i, X }; });
        const f = await throwBig(page, { i: pl.i, attr: pl.X });
        const e = await callLook(page);
        await tapGo(page);
        const okE = ok && pl.why === 'ace' && e.cl.eAce && e.cl.kind === 'counter' && !e.ct.saw && !e.ct.caught && bigOk(e, U.bigAce) && f.first && f.first.big === 1;
        oks.push(okE);
        out.push(`(e) 第 1 手他照實丟王牌（${ZH[pl.attr]}，提示${ZH[pl.hint]}）、你出${ZH[pl.X]}剋中（${e.cl.kind}、eAce ${e.cl.eAce}、扣他 ${e.cl.toE}）：章 ${bigTxt(e)}`);
        // (f) 被唬到多扣那句小字硬塞進來（v7 的場本來是 0）：他唬人而且剋中你 → 小字在、對決不送 tip_hit
        const pf = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), CO = { c: 'o', o: 'h', h: 'c' };
          d.e.hit = 2; d.plan.hint.kind = 'one'; d.plan.hint.not = null; d.p.hp = 40;
          const hintA = d.plan.hint.attr, acts = E.legalActions(d).filter(a => !a.ace && !a.apex); let best = null;
          d.e.hand.forEach((c, j) => { if (!c || Math.max(c.c, c.o, c.h) >= 7) return; for (const a of acts) { const Y = CO[a.attr]; if (Y === hintA) continue; const gap = c[Y] - d.p.hand[a.i][a.attr]; if (!best || gap > best.gap) best = { j, Y, i: a.i, X: a.attr, gap }; } });
          window.__lab.duelLab.setNext({ i: best.j, attr: best.Y }); window.DipLabDuel.api().rerender(); return best; });
        await throwBig(page, { i: pf.i, attr: pf.X });
        const g = await callLook(page), tip = await C(page, () => { const b = document.querySelector('#tutTip .tut-tip'); return b && !b.hidden ? b.getAttribute('data-tip') : null; });
        const okF = g.cl.kind === 'countered' && g.cl.notes.includes('feint') && !g.hintLog.includes('hint:tip_hit') && tip !== 'tip_hit' && g.n === 0;
        oks.push(okF && !errs(page).length);
        out.push(`(f) v7 的場第 2 手被唬到（${g.cl.kind}、小字 ${J(g.cl.notes)}，feint 是測試硬塞的）：對決送出的提示 ${J(g.hintLog)} 沒有 tip_hit ${!g.hintLog.includes('hint:tip_hit')}、這一手也沒有章 ${g.n === 0}；${errTxt(page)}`);
      } catch (e) { oks.push(false); out.push('(e–f) exception ' + e.message); }
      await ctx.close();
    }
    // ---- (g) 對照：舊規則的場同樣的一手照舊送 tip_hit、沒有章
    {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      try {
        await toDuel(page, { q: Q('&v7=0'), seed: { v7: '0', autoNext: false, hp: 40, maxHp: 40 }, seen: { tip_hit: false } });
        await waitTip(page);
        const pf = await C(page, () => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), CO = { c: 'o', o: 'h', h: 'c' };
          d.e.hit = 2; d.plan.hint.kind = 'one'; d.plan.hint.not = null;
          const hintA = d.plan.hint.attr, acts = E.legalActions(d).filter(a => !a.ace && !a.apex); let best = null;
          d.e.hand.forEach((c, j) => { if (!c || Math.max(c.c, c.o, c.h) >= 7) return; for (const a of acts) { const Y = CO[a.attr]; if (Y === hintA) continue; const gap = c[Y] - d.p.hand[a.i][a.attr]; if (!best || gap > best.gap) best = { j, Y, i: a.i, X: a.attr, gap }; } });
          window.__lab.duelLab.setNext({ i: best.j, attr: best.Y }); window.DipLabDuel.api().rerender(); return best; });
        await throwBig(page, { i: pf.i, attr: pf.X });
        const g = await callLook(page), cls = await v7Classes(page);
        const okG = g.cl.kind === 'countered' && g.cl.notes.includes('feint') && g.hintLog.includes('hint:tip_hit') && g.n === 0 && !cls.length && !('caught' in (await C(page, () => window.DipLabDuel.debug().hands.slice(-1)[0].ct)));
        oks.push(okG && !errs(page).length);
        out.push(`(g) 對照，舊規則的場同樣被唬到（小字 ${J(g.cl.notes)}）：照舊送 ${J(g.hintLog.filter(x => /tip_hit/.test(x)))}、沒有章 ${g.n === 0}、整頁沒有 v7 開頭的 class ${!cls.length}；${errTxt(page)}`);
      } catch (e) { oks.push(false); out.push('(g) exception ' + e.message); }
      await ctx.close();
    }
    // ---- (h) 六手打完比聲望條贏的那一場：收尾大章的標題照舊（RULINGS 18：不改）
    {
      const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
      try {
        await toDuel(page, { seed: { hp: 40, maxHp: 40 } });
        const DT = await C(page, () => window.DipLabContent.duelText);
        // 打完對決馬上會收掉（加速檔）：收尾大章一出來就先記下來
        await C(page, () => { window.__end = null; const t = setInterval(() => { const D = window.DipLabDuel, g = D && D.debug && D.debug(); if (!g || !g.endTx || !D.api()) return; const v = D.api().view() || {};
          window.__end = { endTx: g.endTx, n: v.n, over: v.over || null, big: document.querySelectorAll('.dl-t .v7big').length }; clearInterval(t); }, 25); });
        for (let k = 0; k < 6; k++) {
          await C(page, k => { const d = window.__lab.rawDuel(); d.p.hp = d.p.max; d.e.max = 300; d.e.hp = k === 5 ? 150 : 300; window.DipLabDuel.api().rerender(); }, k);
          const act = await anyAct(page);
          if (k < 5) await playHand(page, act); else C(page, a => { window.DipLabDuel.api().play(a); }, act).catch(() => {});
        }
        await page.waitForFunction(() => !!window.__end, null, { timeout: 20000 }).catch(() => {});
        const x = (await C(page, () => window.__end)) || {};
        const okH = !!x.endTx && x.over && x.over.by === 'rounds' && x.over.win === true && x.endTx.title === DT.roundsOut && x.endTx.title !== DT.koWin && !x.big;
        oks.push(okH && !errs(page).length);
        out.push(`(h) 六手打完比聲望條贏（${J(x.over)}）：大章標題「${x.endTx && x.endTx.title}」＝現行的 roundsOut ${!!(x.endTx && x.endTx.title === DT.roundsOut)}（RULINGS 18：不改）、副標「${x.endTx && x.endTx.sub}」、沒有小章 ${!x.big}；${errTxt(page)}`);
      } catch (e) { oks.push(false); out.push('(h) exception ' + e.message); }
      await ctx.close();
    }
    record('V8', size, oks.length === 8 && oks.every(Boolean), out.join('\n      ／') + (oks.every(Boolean) ? '' : `\n      小項 ${J(oks)}`));
  }

  // ---------------------------------------------------------------- V9 結果框放得下（三句補充句＋翻面＋新句）
  if (want('V9')) {
    const { ctx, page } = await newPage(browser, w, h, { dpr: 1 });
    try {
      const ok = await toDuel(page, { q: Q(''), seed: { autoNext: false, hp: 30, maxHp: 40, relics: ['boost_c'] } });
      await waitTip(page);
      const U = await C(page, () => window.DipLabContent.v7.ui);
      // 第 1 手：先發動王牌（之後才等得到翻面），隨便出一張
      await C(page, () => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; window.DipLabDuel.api().rerender(); window.DipLabDuel.api().apex(true); });
      await sleep(450);
      const fired = await C(page, () => window.DipLabDuel.api().fireApex());
      await sleep(500);
      await throwHold(page, await anyAct(page));
      await tapGo(page);
      // 第 2 手：他想抓你上一手（why read）、提示不露、出硬蕊；你出經典剋中（重量盤 +1 星、品味多扣、他的底氣少扣）→ 翻面成立
      const p2 = await rigCounter(page, { why: 'read', kind: 'none', Y: 'h', eDef: 1 });
      await throwBig(page, { i: p2.i, attr: p2.X });
      const m = await callLook(page);
      const shot = process.env.V7_SHOT ? await page.screenshot({ path: `${process.env.V7_SHOT}/v9-${size}.png` }).then(() => true, () => false) : false;
      await tapGo(page);
      // 本場紀錄裡那一手：補充句是全文
      const rc = await C(page, n => { const D = window.DipLabDuel; D.recap('hand', n); const el = document.querySelector('.dl .dl-rc'); const li = el ? [...el.querySelectorAll('.rc-res .nts li')].map(x => x.textContent) : null, cut = el ? [...el.querySelectorAll('.rc-res .nts li')].some(x => x.scrollWidth > x.clientWidth + 1) : null, v3 = el ? (el.querySelector('.rc-res .v3') || {}).textContent || '' : ''; const row = D.api().recapRows().find(r => r.n === n); D.recap(false); return { li, cut, v3, row: row && row.ct ? row.ct.notes : null }; }, m.cl ? m.cl.n : 2);
      const real = ok && fired && !!p2 && m.cl.kind === 'counter' && m.cl.why === 'read' && m.cl.hk === 'none' && J(m.cl.notes) === J(['boost_c', 'atk', 'eDef']) && m.ct.notes.length === 4 && !!m.ct.encLine && m.ct.l3 === U.readDodge && m.ct.caught;
      const fits = m.over <= 4 && m.youGap >= 0 && !!m.enc && m.enc.in && m.enc.tx === m.ct.encLine && m.l3 === U.readDodge && m.l3in && m.l4 && m.waiting && !m.x;
      const small = h <= 548;
      const line = small
        ? m.x1 && m.nt && m.nt.shown === 3 && m.nt.tops.length === 1 && m.nt.lineH <= 13 && m.nt.in && m.nt.cut && m.nt.first != null && m.nt.first >= 0
        : !m.x1 && m.nt && m.nt.shown === 3 && m.nt.in && !m.nt.cut;
      const full = rc.li && J(rc.li) === J(m.ct.notes) && rc.cut === false && J(rc.row) === J(m.ct.notes) && rc.v3 === U.readDodge;
      record('V9', size, real && fits && line && full && bigOk(m, U.bigSaw) && !errs(page).length, `第 2 手真的打出三句補充句＋翻面＋新句（${J(m.cl.notes)}、「${m.ct.encLine}」、「${m.ct.l3}」）：結果框「${m.cls}」${J(m.box)}、超出牌桌 ${m.over}px（≤4）、離「你」那一列 ${m.youGap}px；` +
        (small ? `壓成一行 .v7x1 ${m.x1}（沒有整行收 ${!m.x}）：補充句三句同一行 ${m.nt && m.nt.tops.length === 1}、行高 ${m.nt && m.nt.lineH}px（≤13）、尾端省略 ${m.nt && m.nt.cut}、在框裡 ${m.nt && m.nt.in}` : `不需要壓（沒有 .v7x1 ${!m.x1}、.v7x ${!m.x}）：補充句三句都在、沒被切 ${m.nt && !m.nt.cut}`) +
        `；翻面金字「${m.enc && m.enc.tx}」與第三行都在框裡 ${!!(m.enc && m.enc.in && m.l3in)}；章 ${bigTxt(m)}；紀錄第 ${m.cl.n} 手的補充句 ${J(rc.li)}＝全文 ${!!full}、第三行「${rc.v3}」；${errTxt(page)}`);
    } catch (e) { record('V9', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
}

const browser = await launch();
for (const [w, h] of SIZES) await runSize(browser, w, h);
await browser.close();
const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} 通過`);
process.exit(fail.length ? 1 : 0);
