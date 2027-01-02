// tests/e2e-v9duel.mjs — v9 新牌桌（出牌前那一段 W1–W10、打開一張牌那一段 O1–O15；dev/v9/SPEC.md 第 1 節 D1、D3、D4、D9、D10、D12、D13、D14、D16、D17、D19；施工筆記 dev/v9/build/NOTES-UI.md Board B8）
// 跑法：LAB_BASE=http://localhost:8801 node tests/e2e-v9duel.mjs（四個尺寸；LAB_SIZES 可以換；V9D_ONLY=W1,W5 只跑幾條）。這支一律帶 v9（newPage({v9:'1'})、seedRun({v9:'1'})），不看 LAB_V9。
//   W1 舉牌：舉的那張推高、黑框、小旗「他說要出這張」（小旗底色＝hint.attr 那一色）；也可能＝虛線框＋「也可能出這張」；淡掉＝eOut、掛「這張不出」；相剋圖只亮一條（指向他說的那色）；泡泡＝那句話、尖角指著舉的；頂欄「第 1／6 手」；讀屏字
//   W2 手牌的詞＝view().words（實線對舉的、虛線對也可能、'unk'＝「？」）；王牌＝aceWord；每顆 12 級字以上；每張都留「本」那一格；被剋是橘色不是紅色
//   W3 第 11 位起蓋一張：有「？」那一格；舉的那張一定亮著（D10）；蓋著那張掛也可能時手牌的虛線詞＝「？」
//   W11 他手上三張每張都掛字、由左到右固定排 舉的→也可能→不出的（什麼都沒說＝三張都「可能出這張」）：平常與打開一張牌時字都 12 級以上、不淡、不疊、不蓋到屬性與隔壁；讀屏講得出哪張不出
//       王牌小籤不被小旗蓋到；丟出去那一下（封套複本）字照丟出前的樣子、不疊到隔壁
//   W4 第 16 位起不舉牌的手：三張都掛「可能出這張」、沒有舉、沒有淡、手牌沒有詞、相剋圖三條照常
//   W5 手牌 6、7 張（run.handPlus）：不捲、每張露出 ≥30、封面整張在手牌區裡、王牌格在最右
//   W6 出牌前沒有一次性小提示（小提示全部沒看過的存檔；SPEC 總則 1、D13、D14）：等 3 秒，沒有小提示、老闆沒講封套那句
//   W7 紅色只給硬蕊（D12）：盤面每一個 HTML 元素的字色、底色、框色，接近硬蕊紅的只能在硬蕊那一色的東西裡；盤面看得見的字都 12 級以上
//   W8 真的用手指：點一張手牌（打開）→ 點黑色大鈕「出這張」出牌（Open 段起；舊的屬性鈕在新牌桌不畫）→ 第 2 手：封套一排換新、上一手小列出現、手牌封面跟第 1 手一樣大、不捲；D19 大圖有預抓
//   W9 新帳號第一趟（標題推門 → 序章 → 跳過教學那條路）：這一趟 run.v9demo＝0（待演）、序章那一場是新牌桌
//   W10 沒有快照的一趟（seedRun v9 '0'、網址 ?v9=0）：舊牌桌（沒有 .v9b、沒有封套一排）
//   F1–F4 修正（NOTES-UI「## 修正」）：F1 王牌／最右那張再點同一處不出牌不開唱片資訊（B1、M3）＋王牌打開時出這張讓開王牌格＋他那張封面預抓、牌位屬性色底、−n 在畫面裡、停住 1 秒內不動、第 1 手空帶、360 封面 144、頂欄小字 12；
//     F2 撞牌那一段暫停（M1）＋第 2 手空帶；F3 規則卡頁尾不寫舊出法＋新句（不擋路 1）、390 真的切磋不寫新句（M2）；F4 第 6 手 tip_rounds 圈頂欄（M4）
//   K1–K6 整包輪流（店主 2026-12-22「台上固定五張，丟完之後回到卡池，再抽一張上來」；content duel.deck；dev/v9/build/RULINGS.md 17 起）：
//     K1 包包 10 張、照一般速度真手指打三手：台上五張、「卡池 5」、出掉的那格換成卡池頂那張、其他四張不動；換手時張數 5→6→5、飛的那張收得乾淨；那一疊在王牌格上面、不壓到手牌、12 級字、沒有紅色
//     K2 補牌還在飛就點另一張：當場打開、飛的收掉、張數回正；?fast=1／減少動態：不飛、直接換好
//     K3 手牌 6、7 張與包包剛好 5 張：那一疊／「卡池 n」一小條／虛線 0，都不壓到王牌與手牌、不捲
//     K4 規則卡寫「台上固定五張…」、整張沒有「挑五張」「休息」；來客畫面沒有「這一輪上場」那一列；換輪（第 10→11 位）不跳挑五張
//     K5 舊存檔（這條規則上線前、第 8 位、已經挑好五張）：讀進來就是整包輪流、包包一張不少、開得了打
//     K6 切磋（390）：舊牌桌、沒有那一疊，牌照樣輪（出掉的那格換成別張）；?v9=0 的一趟照舊有「這一輪上場」
//     K7 試玩面板「輪流上場」那段第一顆「帶唱片上場：10 張＋王牌」（v10 起最上面一段是王牌）：真手指按下去直接開打，台上五張、卡池 5；挑五張、休息那兩顆不在
//     K8 打到有唱片聽膩：領獎那行小字照層數併成一句（一、兩張寫名字、三張以上寫張數）＋「冬瓜茶能回滿一張」（矮螢幕寫短的、全句在讀屏字）；只膩一張、膩四張都不捲
//   N1–N3 換花樣＋不限手數（店主 2026-12-22；content duel.mix／noCap；dev/v9/build/RULINGS.md 28 起）：N1 兩種騙法各自的字、頂欄「第 n 手」、紀錄那一手也是同一句；
//     N2 打超過六手、打到聲望歸零、紀錄捲得到、打完的紀錄沒有紅字；N3 規則卡最後一句、舊存檔打到一半照舊「第 n／6 手」、下一場換新規則；
//     N4 打中他的「−n」看得到（沒被盤面上緣切掉）、拿牌王牌拿走哪兩張看得到；切磋不寫「他還有 n 張」在 F3 量
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, waitScreen, duelReady, seedRun, openTitle, tapAt, noScroll, scrollOk, prologueToDuel, longPress, infoOpen, closeInfo, HIT_PT, tapHot, tapReady, lootReady } from './e2e-lib.mjs';

const ONLY = (process.env.V9D_ONLY || '').split(',').filter(Boolean);
const want = n => !ONLY.length || ONLY.includes(n);
const J = x => JSON.stringify(x);
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));
const ZH = { c: '經典', o: '冷門', h: '硬蕊' };
const RGB = { c: 'rgb(31, 95, 174)', o: 'rgb(106, 63, 160)', h: 'rgb(193, 22, 40)' };
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7color', 'tip_v7hint', 'tip_v7look', 'tip_v7tone', 'tip_v8tag'];
const SEEN0 = { night: true, apexPick: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true };
const seenAll = () => Object.assign({}, SEEN0, { v7backs: true }, Object.fromEntries(TIPS.map(k => [k, true])));
const MAIN = { v7: '1', v9: '1', runNo: 2, ace: 'hall', ownAces: ['hall'], seedKey: '20261107', hp: 13, maxHp: 13, atk: 2, def: 1, level: 4 };

// 種一趟 → 標題「繼續試煉」→ 來客 → 開打（上場面板有就照列上那五張）。o.patch＝種好之後直接改存檔的 run（函式字串，(run) => {…}）
const NODECK = ['raise', 'may', 'nohalf', 'hidefrom', 'nonefrom', 'readfrom', 'arc', 'board'].map(k => 'duel.' + k).join(',');   // 新對決、不開整包輪流（deck）。first／demo 也不開：只少 deck 一條＝認成舊存檔、讀檔會自動換成整包輪流（engine deckMove；K5）
async function toDuel(page, seed, o = {}) {
  const q = o.q || Q('&fast=1');
  await openTitle(page, q);
  await seedRun(page, Object.assign({}, MAIN, { seen: seenAll() }, seed));
  if (o.patch) await page.evaluate(src => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); (0, eval)('(' + src + ')')(s.run, s); localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, String(o.patch));
  await openTitle(page, q);
  if (o.old) await page.evaluate(() => { window.DipLabContent.v9.ace.on = false; });   // 改版前就開打的那一場（存檔裡的對決沒有 v10 王牌）：新牌桌、舊的王牌規則與小框
  await jsClick(page, '[data-a=cont]');
  await waitScreen(page, 'night', 20000); await sleep(700);
  if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); }
  if (o.noGo) return true;   // 停在來客畫面（F3 去切磋）
  await jsClick(page, '[data-a=go]');
  const ok = await duelReady(page, 30000);
  await sleep(o.settle || 700);
  return ok;
}
// 盤面現況：view 的新欄位＋畫出來的東西
const board = page => page.evaluate(() => {
  const D = window.DipLabDuel, A = D.api(), v = A.view(), root = document.querySelector('.dl');
  const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
  const bks = [...document.querySelectorAll('.dl .v9s .bk[data-k]')].map(e => { const fg = e.querySelector('.fg'), sq = e.querySelector('.sq'), cs = getComputedStyle(e), sqs = getComputedStyle(sq);
    return { k: +e.dataset.k, a: e.dataset.a || null, cls: e.className, r: R(sq), op: +cs.opacity * +sqs.opacity, fg: fg ? fg.textContent : null, fgCls: fg ? fg.className : null, fgBg: fg ? getComputedStyle(fg).backgroundColor : null, fgBd: fg ? getComputedStyle(fg).borderTopStyle : null,
      q: (e.querySelector('.q') || {}).textContent || null, nm: (e.querySelector('.nm') || {}).textContent || null, bd: sqs.borderTopWidth + ' ' + sqs.borderTopStyle, ol: sqs.outlineStyle }; });
  const tiles = [...document.querySelectorAll('.dl .hand .tile')].map(t => { const ws = [...t.querySelectorAll('.v9w')];
    return { i: t.dataset.i, r: R(t), up: t.classList.contains('up'), w: ws.map(x => ({ t: x.textContent, k: x.dataset.w, d: x.classList.contains('d'), fs: parseFloat(getComputedStyle(x).fontSize), h: x.getBoundingClientRect().height, col: getComputedStyle(x).color, bd: getComputedStyle(x).borderTopStyle })),
      hold: !!t.querySelector('.v9h'), aria: (t.querySelector('.cvw') || { getAttribute: () => '' }).getAttribute('aria-label') || '' }; });
  const top = document.querySelector('#top .tt, .lb-top .tt');
  return { v9b: !!A.v9b && root.classList.contains('v9b'), n: v.n, raise: v.raise, may: v.may, eOut: v.eOut, eBacks: v.eBacks, hintAttr: v.hint && v.hint.attr, hintKind: v.hint && v.hint.kind, words: v.words, aceWord: v.aceWord,
    hand: (v.hand || []).map(c => c ? c.id : null), pHand: v.pHand, pCards: v.pCards,
    shown: !!document.querySelector('.dl .v9s:not([hidden])'), bks, tiles, handR: R(document.querySelector('.dl .hand')), hintR: R(document.querySelector('.dl .hint')), hintTx: (document.querySelector('.dl .hint .tx') || {}).textContent || '',
    pt: document.querySelector('.dl .hint').classList.contains('pt'), ptx: parseFloat(getComputedStyle(document.querySelector('.dl .hint')).getPropertyValue('--ptx')) || null,
    aria: (document.querySelector('.dl .v9s') || { getAttribute: () => '' }).getAttribute('aria-label') || '', top: top ? top.textContent : '', ui: window.DipLabContent.v9.duel.ui,
    hidMark: window.DipLabContent.v7.ui.backHidMark, lp: !!document.querySelector('.dl .lastplay:not([hidden])'), rootR: R(root) };
});
// 相剋圖三條箭頭的樣子（duel.js triMarkup：<g data-tut="tri-ab" class="eg 調子">，a 剋 b；k 照常、g 亮綠、f 淡）→ { ab: 'g', … }
const triTones = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.dl .tri svg g.eg')].map(g => [g.getAttribute('data-tut').slice(4), [...g.classList].find(c => c !== 'eg')])));
const wordOf = (b, k) => k === 'unk' ? b.hidMark : (b.ui.word || {})[k];

async function runSize(browser, w, h) {
  const size = `${w}x${h}`;
  const fresh = async () => { const x = await newPage(browser, w, h, { v9: '1' }); return x; };

  // ---- W1 舉牌、也可能、淡掉、相剋圖一條、泡泡、頂欄、讀屏 ----
  if (want('W1') || want('W2') || want('W7')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 });
      const b = await board(page), sc = await noScroll(page);
      if (want('W1')) {
        const R = b.raise, M = b.may, up = b.bks.find(x => x.k === R), others = b.bks.filter(x => x.k !== R && x.k !== M), UP = b.ui.raise + b.ui.raiseTail, MAY = b.ui.may + b.ui.mayTail;
        const upOk = !!up && /\bup\b/.test(up.cls) && up.fg === UP && up.fgBg === RGB[b.hintAttr] && b.bks.filter(x => x.fg === UP).length === 1 && up.bd.startsWith('3px solid')
          && b.bks.filter(x => x.k !== R).every(x => x.r.t - up.r.t >= 14);
        const may = M == null ? null : b.bks.find(x => x.k === M);
        const mayOk = M == null ? b.bks.every(x => x.fg !== MAY) : !!may && /\bmay\b/.test(may.cls) && may.fg === MAY && may.fgBd === 'dashed' && may.ol === 'dashed';
        const outOk = (b.eOut || []).every(k => { const x = b.bks.find(y => y.k === k); return x && /\bout\b/.test(x.cls) && x.op < 0.5 && x.fg === b.ui.out; }) && others.every(x => (b.eOut || []).includes(x.k));
        const tri = await triTones(page), lit = Object.keys(tri).filter(e => tri[e] === 'g');
        const triOk = lit.length === 1 && lit[0][1] === b.hintAttr && Object.keys(tri).filter(e => e !== lit[0]).every(e => tri[e] === 'f');
        const topOk = /第 1 手/.test(b.top) && !/／/.test(b.top) && /第 3 位/.test(b.top);
        const ariaOk = b.aria.includes(b.ui.raise) && (M == null || b.aria.includes(b.ui.may));
        const ptOk = b.pt && b.ptx > 0;
        record('W1', size, ok && b.v9b && b.shown && upOk && mayOk && outOk && triOk && b.hintTx.length > 0 && ptOk && topOk && ariaOk && scrollOk(sc) && !errs(page).length,
          `新牌桌 ${b.v9b}；相剋圖 ${J(tri)}；舉 ${R}（${up && up.a}，小旗「${up && up.fg}」底 ${up && up.fgBg}＝hint ${b.hintAttr}、框 ${up && up.bd}、高出 ${up ? Math.round(Math.min(...b.bks.filter(x => x.k !== R).map(x => x.r.t - up.r.t))) : '-'}）；也可能 ${M}（${may ? may.fg + '／' + may.fgBd + '／' + may.ol : '-'}）；淡掉 ${J(b.eOut)} ${outOk}；泡泡「${b.hintTx}」尖角 ${b.ptx}；頂欄「${b.top}」；讀屏「${b.aria}」；捲 ${J(sc)}；console ${errs(page).length}`);
      }
      if (want('W2')) {
        const bad = [];
        b.tiles.forEach(t => {
          const wv = t.i === 'ace' ? b.aceWord : (b.words || [])[+t.i];
          const tg = wv && (wv.tag !== undefined ? wv.tag : wv.raise), tm = wv && (wv.tagMay !== undefined ? wv.tagMay : wv.may);   // v12 D-1：畫面寫的詞改讀 tag／tagMay（剋他／難剋／比星／被剋）
          const exp = wv ? [[tg, false], [tm, true]].filter(x => x[0]).map(([k, d]) => ({ t: wordOf(b, k), k, d })) : [];
          const got = t.w.map(x => ({ t: x.t, k: x.k, d: x.d }));
          if (J(got) !== J(exp)) bad.push([t.i, got, exp]);
          if (t.w.some(x => x.fs < 12 || x.h < 16)) bad.push([t.i, 'size', t.w.map(x => x.fs + '/' + x.h)]);
          if (t.w.some(x => x.k === 'lose' && x.col === RGB.h)) bad.push([t.i, 'red']);
          if (t.w.some(x => x.d !== (x.bd === 'dashed'))) bad.push([t.i, 'dash']);
          if (t.i !== 'ace' && !t.hold) bad.push([t.i, 'no 本 slot']);
          if (tg && !t.aria.includes(b.ui.wordAria.replace('{w}', tg === 'unk' ? '' : wordOf(b, tg)))) bad.push([t.i, 'aria', t.aria]);
        });
        record('W2', size, ok && b.v9b && b.tiles.length > 0 && bad.length === 0, `手牌 ${b.tiles.length} 格、詞 ${b.tiles.map(t => t.i + ':' + t.w.map(x => x.t + (x.d ? '~' : '')).join('/')).join(' ')}；不對 ${J(bad.slice(0, 3))}`);
      }
      if (want('W7')) {
        const red = await page.evaluate(() => {
          const isRed = s => { const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(s || ''); if (!m || (m[4] != null && +m[4] < 0.2)) return false; const r = +m[1], g = +m[2], b = +m[3]; return r > 150 && g < 70 && b < 80 && r - g > 110; };
          const out = [];
          document.querySelectorAll('.dl *').forEach(e => {
            if (e.closest('svg') || e.tagName === 'IMG') return;
            const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return;
            const b = e.getBoundingClientRect(); if (!b.width || !b.height) return;
            const hit = [['color', cs.color], ['bg', cs.backgroundColor], ['bd', cs.borderTopWidth !== '0px' && cs.borderTopStyle !== 'none' ? cs.borderTopColor : ''], ['ol', cs.outlineStyle !== 'none' ? cs.outlineColor : '']].filter(x => isRed(x[1]));
            if (!hit.length) return;
            const hard = e.closest('[data-a="h"]') || e.classList.contains('h') || (e.closest('.v7r') && /休息/.test(e.textContent || ''));
            if (!hard) out.push((e.className || e.tagName) + ':' + hit.map(x => x[0]).join(','));
          });
          return out;
        });
        record('W7', size, ok && b.v9b && red.length === 0, `紅色不在硬蕊上的 ${red.length} 處${red.length ? '：' + red.slice(0, 4).join(' ') : ''}`);
        // 12 級字以上（總則）：盤面看得見、自己有字的元素
        const small = await page.evaluate(() => {
          const out = [];
          document.querySelectorAll('.dl *').forEach(e => {
            if (e.closest('svg')) return;
            const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!own) return;
            const cs = getComputedStyle(e), b = e.getBoundingClientRect(); if (cs.visibility === 'hidden' || cs.display === 'none' || !b.width || !b.height || e.closest('[hidden]')) return;
            if (parseFloat(cs.fontSize) < 12) out.push((e.className || e.tagName) + ' ' + cs.fontSize + '「' + e.textContent.trim().slice(0, 6) + '」');
          });
          return out;
        });
        record('W7', size, ok && b.v9b && small.length === 0, `12 級以下的字 ${small.length} 處${small.length ? '：' + small.slice(0, 5).join(' ') : ''}`);
      }
    } catch (e) { ['W1', 'W2', 'W7'].filter(want).forEach(n => record(n, size, false, 'exception ' + e.message)); }
    await ctx.close();
  }

  // ---- W3 第 11 位起蓋一張（第 13 位、種子 20261108：第 1 手蓋著那張掛也可能）----
  if (want('W3')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 13, seedKey: '20261108' });
      const b = await board(page);
      const hid = b.bks.find(x => /\bhid\b/.test(x.cls)), up = b.bks.find(x => x.k === b.raise);
      const hidMay = hid && b.may === hid.k;
      const unk = (b.words || []).filter(Boolean).every(x => !hidMay || x.may === 'unk');
      const chipQ = b.tiles.filter(t => t.i !== 'ace' && t.w.length).every(t => !hidMay || (t.w[1] && t.w[1].t === b.hidMark && t.w[1].d));
      record('W3', size, ok && b.v9b && !!hid && hid.q === b.hidMark && !!up && !/\bhid\b/.test(up.cls) && !!up.nm && unk && chipQ && !errs(page).length,
        `封套 ${b.bks.map(x => (x.q || x.nm) + (/\bup\b/.test(x.cls) ? '↑' : '') + (/\bmay\b/.test(x.cls) ? '~' : '') + (/\bout\b/.test(x.cls) ? '淡' : '')).join(' ')}；蓋著那張掛也可能 ${!!hidMay}；手牌虛線詞 ${b.tiles.map(t => (t.w[1] || {}).t || '').join(',')}`);
    } catch (e) { record('W3', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---- W4 第 16 位起不舉牌的手（種子 20261109 第 16 位第 1 手）----
  if (want('W4')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 16, seedKey: '20261109' });
      const b = await board(page);
      const flat = b.bks.every(x => !/\b(up|may|out)\b/.test(x.cls) && x.op === 1 && x.fg === b.ui.any + b.ui.anyTail) && b.tiles.every(t => !t.w.length);
      const tri = await triTones(page), triOk = Object.values(tri).length === 3 && Object.values(tri).every(t => t === 'k');
      record('W4', size, ok && b.v9b && b.raise == null && b.words == null && flat && !b.pt && b.bks.length === 3 && triOk && !errs(page).length,
        `raise ${b.raise}、words ${J(b.words)}；封套 ${b.bks.map(x => x.cls).join(' | ')}；泡泡「${b.hintTx}」（${b.hintKind}）尖角 ${b.pt}；相剋圖 ${J(tri)}`);
    } catch (e) { record('W4', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---- W11 他手上三張每張都掛字、由左到右固定排（店主 2026-12-22「然後這是啥意思？」「他說要出 也可能硬蕊 也可能冷門？」）----
  if (want('W11')) {
    // 三種局面：第 3 位（舉＋也可能＋不出）、第 13 位（只有舉＝另外兩張都不出、其中一張蓋著）、第 16 位（什麼都沒說＝三張都有可能）；各量平常那一排與打開一張牌時
    for (const [pos, seedKey, tag] of [[3, '20261107', '舉＋也可能'], [13, '20261108', '只有舉'], [16, '20261109', '沒說'], [6, '20261110', '不出的是名盤']]) {
      const { ctx, page } = await fresh();
      try {
        const ok = await toDuel(page, { pos, seedKey });
        const look = () => page.evaluate(() => {
          const B = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
          const op = e => { let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o; };
          const cx = document.createElement('canvas').getContext('2d'), inkOf = e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), cs = getComputedStyle(e); cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const m = cx.measureText(e.textContent), k = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), y = r.top + m.fontBoundingBoxAscent * k; return { l: r.left, r: r.right, t: y - m.actualBoundingBoxAscent * k, b: y + m.actualBoundingBoxDescent * k }; };   // 字真正有墨的範圍（字框比字高，「？」尤其差很多；k＝封套縮小的比例）
          const vis = f => [...f.childNodes].filter(n => n.nodeType === 3 || getComputedStyle(n).display !== 'none').map(n => n.textContent).join('');
          const v = window.DipLabDuel.api().view(), row = document.querySelector('.dl .v9s'), hit = (x, y) => Math.min(x.r, y.r) - Math.max(x.l, y.l) > 0.5 && Math.min(x.b, y.b) - Math.max(x.t, y.t) > 0.5;
          const list = [...row.querySelectorAll('.bk[data-k]')].map(e => { const f = e.querySelector('.fg');
            return { k: +e.dataset.k, sq: B(e.querySelector('.sq')), nm: inkOf(e.querySelector('.nm, .q')), at: B(e.querySelector('.at')), t: f ? vis(f) : null, f: B(f), fs: f ? parseFloat(getComputedStyle(f).fontSize) : 0, op: f ? op(f) : 0 }; });
          const fl = list.filter(x => x.f), nmrow = B(document.querySelector('.dl .dl-e .hp') || document.querySelector('.dl .dl-e')), bad = [];
          fl.forEach((x, i) => { if (x.fs < 12) bad.push('字小'); if (x.op < 1) bad.push('字淡'); if (x.f.l < 0 || x.f.r > innerWidth) bad.push('出畫面'); if (hit(x.f, x.nm)) bad.push('蓋到屬性'); if (x.at && hit(x.f, x.at)) bad.push('蓋到名盤'); if (nmrow && x.f.t < nmrow.b - 0.5) bad.push('碰到血條');
            if (Math.abs((x.f.l + x.f.r) / 2 - (x.sq.l + x.sq.r) / 2) > 1.5) bad.push('沒對中'); fl.forEach((y, j) => { if (j > i && hit(x.f, y.f)) bad.push('兩面疊到'); if (j !== i && hit(x.f, y.sq)) bad.push('蓋到隔壁'); }); });
          return { raise: v.raise, may: v.may, out: v.eOut, list: list.slice().sort((x, y) => x.sq.l - y.sq.l).map(x => ({ k: x.k, t: x.t, ace: !!x.at })), bad, open: document.querySelector('.dl').classList.contains('v9open'), aria: row.getAttribute('aria-label'), ui: window.DipLabContent.v9.duel.ui };
        });
        const a = await look(), U = a.ui, wantOrd = a.raise == null && a.may == null ? [0, 1, 2] : [a.raise, a.may, ...(a.out || [])].filter(k => k != null);
        const word = (x, k, open) => x.raise == null && x.may == null ? U.any + (open ? '' : U.anyTail) : k === x.raise ? U.raise + (open ? '' : U.raiseTail) : k === x.may ? U.may + (open ? '' : U.mayTail) : U.out;
        const good = (x, open) => x.open === open && J(x.list.map(y => y.k)) === J(wantOrd) && x.list.every(y => y.t === word(x, y.k, open)) && !x.bad.length;
        const shape = pos === 3 ? a.raise != null && a.may != null && a.out.length === 1 : pos === 13 ? a.raise != null && a.may == null && a.out.length === 2 : pos === 6 ? a.raise != null && a.out.length === 1 && a.list[2].ace : a.raise == null && a.may == null;
        const ariaOk = !(a.out || []).length || a.aria.includes(U.outAria.replace('{a}', ''));
        await tapAt(page, '.dl .hand .tile[data-i="1"] .cvw'); await sleep(700);
        const o = await look(), sc = await noScroll(page);
        record('W11', size + ' ' + tag, ok && shape && good(a, false) && good(o, true) && ariaOk && scrollOk(sc) && !errs(page).length,
          `平常 ${a.list.map(x => x.t).join('｜')}${a.bad.length ? ' 不對 ' + J(a.bad) : ''}；打開 ${o.list.map(x => x.t).join('｜')}${o.bad.length ? ' 不對 ' + J(o.bad) : ''}；排法 ${J(a.list.map(x => x.k))}（舉 ${a.raise}、也可能 ${a.may}、不出 ${J(a.out)}）；讀屏「${a.aria}」；捲 ${J(sc)}`);
      } catch (e) { record('W11', size + ' ' + tag, false, 'exception ' + e.message); }
      await ctx.close();
    }
    // 丟出去那一下：封套複本照丟出那一刻的字（只寫前半句），不然小旗變長、疊到隔壁
    { const { ctx, page } = await fresh();
      try {
        const ok = await toDuel(page, { pos: 3, seedKey: '20261107' }, { q: Q('') });
        await tapAt(page, '.dl .hand .tile[data-i="1"] .cvw'); await sleep(700);
        const vis = `f => [...f.childNodes].filter(n => n.nodeType === 3 || getComputedStyle(n).display !== 'none').map(n => n.textContent).join('')`;
        const before = await page.evaluate(vis => { const V = (0, eval)(vis), read = p => [...p.querySelectorAll('.bk[data-k]')].map(e => { const f = e.querySelector('.fg'), r = f && f.getBoundingClientRect(); return { k: +e.dataset.k, t: f ? V(f) : '', l: r ? r.left : 0, r: r ? r.right : 0 }; }).sort((a, b) => a.l - b.l);
          window.__rv = null; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('v9f') && !window.__rv) window.__rv = read(n); }))).observe(document.querySelector('.dl'), { childList: true, subtree: true });
          return read(document.querySelector('.dl .v9s')); }, vis);
        await tapAt(page, '.dl .v9o .v9go');
        const rv = await page.waitForFunction(() => window.__rv, null, { timeout: 6000 }).then(h => h.jsonValue(), () => null);
        const lap = l => l.some((x, i) => i && l[i - 1].r > x.l + 0.5);
        record('W11', size + ' 丟出去', ok && !!rv && before.length === 3 && J(rv.map(x => [x.k, x.t])) === J(before.map(x => [x.k, x.t])) && !lap(before) && !lap(rv) && !errs(page).length, `丟出前 ${before.map(x => x.t).join('｜')}；複本 ${rv ? rv.map(x => x.t).join('｜') : '沒出現'}${rv && lap(rv) ? '（字疊到隔壁）' : ''}`);
      } catch (e) { record('W11', size + ' 丟出去', false, 'exception ' + e.message); }
      await ctx.close(); }
  }

  // ---- W5 手牌 6、7 張 ----
  if (want('W5')) {
    for (const plus of [1, 2]) {
      const { ctx, page } = await fresh();
      try {
        // 包包補到 5＋plus 張（照試玩面板「手牌 6→7」那條：從各派送的牌補；ui.js tryHands）
        const ok = await toDuel(page, { pos: 3 }, { patch: `(run) => { run.handPlus = ${plus}; const C = window.DipLabContent, pool = [];
          Object.keys(C.gifts || {}).forEach(t => (C.gifts[t] || []).forEach(id => { if (!run.bag.includes(id) && !pool.includes(id)) pool.push(id); }));
          while (run.bag.length < ${5 + plus} && pool.length) run.bag.push(pool.shift()); run.duel = null; run.duelEnemy = null; }` });
        const b = await board(page), sc = await noScroll(page);
        const cards = b.tiles.filter(t => t.i !== 'ace').sort((x, y) => x.r.l - y.r.l), ace = b.tiles.find(t => t.i === 'ace');
        let strip = Infinity; for (let k = 0; k + 1 < cards.length; k++) strip = Math.min(strip, cards[k + 1].r.l - cards[k].r.l);
        const inside = b.tiles.every(t => t.r.l >= b.handR.l - 1 && t.r.r <= b.handR.r + 1 && t.r.b <= b.handR.b + 1 && t.r.t >= b.handR.t - 1);
        const aceRight = !ace || cards.every(t => t.r.r <= ace.r.l + 1);
        const tall = cards.every(t => t.r.h >= 44);
        record('W5', size, ok && b.v9b && b.pHand === 5 + plus && cards.length === 5 + plus && strip >= 30 && inside && aceRight && tall && scrollOk(sc) && !errs(page).length,
          `手牌上限 ${b.pHand}（總共 ${b.pCards}）、畫了 ${cards.length} 張＋名盤 ${!!ace}；封面 ${cards[0] && Math.round(cards[0].r.w)}、露出最窄 ${Math.round(strip)}；都在手牌區 ${inside}；名盤在最右 ${aceRight}；捲 ${J(sc)}`);
        await page.screenshot({ path: `${process.env.V9D_SHOTS || '/tmp/claude-0/s/913273823859/scratchpad/v9/ui/shots'}/w5-${5 + plus}-${size}.png` }).catch(() => {});
      } catch (e) { record('W5', size, false, 'exception ' + e.message); }
      await ctx.close();
    }
  }

  // ---- W6 出牌前：舊的一次性小提示、「看他手上」那句都不出（小提示一則都沒看過的存檔）----
  //   v12 T-8（dev/v12 規格）改了「一則都沒有」：第一次遇到的事老闆當場講一句，一手最多一則 → 第 3 位第 1 手（他有品味與底氣）送出去的剛好一則、是那十則之一；不擋手（真的打開一張、泡泡不蓋「出這張」）。
  //   十則都看過＝一則都沒有：tests/e2e-v12-h.mjs T8c「全部看過」
  if (want('W6')) {
    const { ctx, page } = await fresh();
    try {
      const T8 = ['tip_low', 'tip_may', 'tip_swap', 'tip_alt', 'tip_pool', 'tip_worn', 'tip_atk', 'tip_tell', 'tip_six', 'tip_hid'];
      const ok = await toDuel(page, { pos: 3, seen: Object.assign({}, SEEN0, Object.fromEntries(T8.map(k => [k, false]))) }, { settle: 300 });
      await sleep(3200);
      const st = await page.evaluate(() => {
        const tip = document.querySelector('#tutTip .tut-tip'), D = window.DipLabDuel;
        const owner = [...document.querySelectorAll('.ds-say.owner')].map(e => e.textContent);
        const sent = ((D.debug && D.debug().log) || []).filter(x => /^hint:/.test(x));
        return { tip: !!(tip && !tip.hidden && tip.offsetWidth), tipTx: tip ? tip.textContent : '', owner, sent, phase: D.debug().phase };
      });
      const backsLine = await page.evaluate(() => [window.DipLabContent.v7.ui.ownerBacks, window.DipLabContent.v7.ui.ownerBacksHide]);
      const i0 = await page.evaluate(() => [...document.querySelectorAll('.dl .hand .tile')].map(t => t.dataset.i).find(i => i !== 'ace'));
      await tapAt(page, `.dl .hand .tile[data-i="${i0}"] .cvw`); await sleep(500);
      const free = await page.evaluate(() => { const g = document.querySelector('.dl.v9open .v9o:not([hidden]) .v9go'), t = document.querySelector('#tutTip .tut-tip:not([hidden])'); if (!g) return false; if (!t) return true; const a = g.getBoundingClientRect(), b = t.getBoundingClientRect(); return !(b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top); });
      const one = st.sent.length === 1 && T8.includes(st.sent[0].slice(5));
      record('W6', size, ok && st.tip && one && free && !st.owner.some(t => backsLine.includes(t)) && !errs(page).length,
        `等 3 秒：小提示 ${st.tip ? '有「' + st.tipTx + '」' : '沒有'}；送出去的 ${J(st.sent)}（剛好一則、是新的十則之一）；打得開一張、不蓋「出這張」${free}；老闆泡泡 ${J(st.owner)}；phase ${st.phase}`);
    } catch (e) { record('W6', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---- W8 真的用手指：打開一張 → 出牌 → 第 2 手 ----
  if (want('W8')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 });
      const b1 = await board(page);
      const i0 = b1.tiles.find(t => t.i !== 'ace').i;
      await tapAt(page, `.dl .hand .tile[data-i="${i0}"] .cvw`); await sleep(400);
      const opened = await page.evaluate(i => String((window.DipLabDuel.api().debug().sel || {}).i) === String(i) && !!document.querySelector('.dl .v9s:not([hidden])') && !!document.querySelector('.dl.v9open .v9o:not([hidden]) .v9go'), i0);
      await tapAt(page, '.dl .v9o .v9go'); await sleep(600);
      const ok2 = await duelReady(page, 30000); await sleep(1500);
      const b2 = await board(page), sc = await noScroll(page);
      const w1 = Math.round(b1.tiles.find(t => t.i !== 'ace').r.w), w2 = Math.round(b2.tiles.find(t => t.i !== 'ace').r.w);
      const big = await page.evaluate(() => (performance.getEntriesByType('resource') || []).map(e => e.name).filter(u => /600x600bb|ab67616d0000b273|-500(\.jpg)?$/.test(u)).length);
      record('W8', size, ok && opened && ok2 && b2.n === 2 && b2.shown && b2.lp && w1 === w2 && /第 2 手/.test(b2.top) && scrollOk(sc) && big > 0 && !errs(page).length,
        `點第 ${i0} 張打開 ${opened}；出牌後第 ${b2.n} 手：封套一排 ${b2.shown}、上一手小列 ${b2.lp}、手牌封面 ${w1}→${w2}、頂欄「${b2.top}」、捲 ${J(sc)}；大圖預抓 ${big} 張`);
    } catch (e) { record('W8', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---- W9 新帳號第一趟：v9demo、序章那一場新牌桌（跳過教學那條路）----
  if (want('W9') && (w === 390 || process.env.V9D_ALL)) {
    const { ctx, page } = await fresh();
    try {
      await openTitle(page, Q('&fast=1'));
      await jsClick(page, '[data-a=push]');
      const ok = await prologueToDuel(page, 'direct');
      const ok2 = await duelReady(page, 40000); await sleep(800);
      const st = await page.evaluate(() => { const r = window.__lab.run, A = window.DipLabDuel.api(), v = A.view(); return { demo: r.v9demo, v9: !!r.v9, b: !!A.v9b, raise: v.raise, may: v.may, show: !!(A.duel() && A.duel().v9show) }; });
      record('W9', size, ok && ok2 && st.demo === 0 && st.v9 && st.show && st.b && st.raise != null && st.may == null && !errs(page).length, `序章那一場：run.v9demo ${st.demo}、run.v9 ${st.v9}、v9show ${st.show}、新牌桌 ${st.b}、舉 ${st.raise}、也可能 ${st.may}`);
    } catch (e) { record('W9', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---- W10 沒有快照的一趟：舊牌桌 ----
  if (want('W10')) {
    const { ctx, page } = await newPage(browser, w, h, { v9: '0' });
    try {
      const ok = await toDuel(page, { pos: 3, v9: '0' }, { q: Q('&fast=1') });
      const st = await page.evaluate(() => ({ b: document.querySelector('.dl').classList.contains('v9b'), s: !!document.querySelector('.dl .v9s'), w: document.querySelectorAll('.dl .v9w').length, raise: 'raise' in window.DipLabDuel.api().view(), top: (document.querySelector('#top .tt, .lb-top .tt') || {}).textContent || '' }));
      record('W10', size, ok && !st.b && !st.s && !st.w && !st.raise && !/第 \d+(／6)? 手/.test(st.top) && !errs(page).length, `舊牌桌：.v9b ${st.b}、封套一排 ${st.s}、詞 ${st.w}、view 有 raise ${st.raise}、頂欄「${st.top}」`);
    } catch (e) { record('W10', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ======================== Open 段：打開一張牌（SPEC D5、D6、D17、D19、D20、第 2 節；J-ux 5-3、5-4、5-8；NOTES-UI Open）========================
  //   O1 打開：大封面 ≥ 276／228／320／264、÷ 現在（108／97／120／98）≥ 2.3；底下一排（44 高以上、每格 ≥49、目前這張粗框、留「本」那一格）；疊著的手牌、泡泡、相剋圖、上一手小列收起；
  //      封套縮小；他那一列與你那一列不動；不捲；大圖（D19）
  //   O2 出這張只有一顆（舊的屬性鈕一顆都不畫；64×112 以上）；預設＝最高那一軸；「或改出」兩顆（64×44 以上）點了只換屬性、不出牌，詞與預告跟著換；按「出這張」才出牌
  //   O3／O4 每一張（點頁籤換）：舉的與也可能兩張封套底下的詞＝engine v9Tag（v12 D-1；原本 v9Word）；兩條聲望條的斜紋＝engine v9Peek（他的到 e.to、你的到 p.to；zero＝整條）
  //   O5 「i」：看得到的圓 28、可點 44、在大封面右下角；點了開唱片資訊；長按大封面、長按頁籤也開
  //   O6 可能歸零（聲望剩 2）：整條斜紋、橘框、「可能歸零」小籤、大鈕讀屏字接「可能歸零」；不會見底的那張沒有
  //   O7 收起來與換牌：點別的頁籤＝直接換；點目前這張的頁籤、再點大封面、點封套那一排＝收起來；王牌頁籤＝打開王牌（沒有或改出）
  //   O8 第 2 手打開的大封面跟第 1 手一樣大、「你」那一列在同一個位置、聲望條沒被壓扁（8 px；原本第 1 手只剩 4）；打開時紅色只給硬蕊、字 12 級以上、不捲
  //   O9 手牌 7 張打開：頁籤都在一排、44 高、不捲
  //   O10 休息中的牌（舊的上場制、第 6 位起；整包輪流那一條關掉才有）也打得開：大鈕灰的寫「休息 n」、沒有或改出、按了不出牌；換到別張照常
  //   O11 底下那排是小封面（店主 2026-12-22「下面變成封面很小張，也保留最高屬性」；RULINGS.md 47）：每格＝那張的封面＋上緣屬性色條寫「屬性 星數」（最高那一軸、12 級以上、不超出格子），
  //      詞的小籤在右下、蓋住封面不到三成五、不碰到上緣那條；王牌格＝王牌的封面＋「王牌」；那排的高 58／52／66／56；發動過的王牌寫「這手／用過」
  //   O12 換一張、換屬性時小封面沿用同一張圖（不重畫）；一般速度換一張：大封面從那張小封面長出來、墊底的舊封面收乾淨；遠端封面載不到＝有本機的退回本機、沒有的寫一行專輯名（不切字）
  //   O14 放大、縮小接得順（v145，店主「轉換的有點突兀」）：點下去第 0 毫秒，大封面、每張手牌、他那三張的色塊與字都還在原本的位置；最後一毫秒跟停好的位置一樣；中間真的在長（縮）；0.2–0.42 秒；沒有殘留；點到一半又點也接得起來；減少動態與 ?fast=1 直接到位
  //   O15 放大、換一張的那一小段裡點「i」＝開那一張的唱片資訊（停在 0／30%／70%／98% 各點一次，真手指點在「i」停好的位置），不會變成收起來
  //   O13 封套那一排的字不疊在一起（出牌前與打開都量）：小旗不蓋到屬性字、他舉王牌封套時「王牌」整個看得見、封住那張「屬性」與「封住」分開、「封住」沒有框（style.css 全域 .sw 的框）
  const NOW = { 390: 108, 393: 108, 375: 97, 430: 120, 360: 98 }, BIGT = { 390: 276, 393: 276, 375: 228, 430: 320, 360: 264 }, STRIP = { 390: 58, 393: 58, 375: 52, 430: 66, 360: 56 }, BKW = { 390: 76, 393: 76, 375: 64, 430: 84, 360: 72 };
  const shot = (page, name) => page.screenshot({ path: `${process.env.V9D_SHOTS || '/tmp/claude-0/s/913273823859/scratchpad/v9/ui/shots'}/${name}-${size}.png` }).catch(() => {});
  const openSt = page => page.evaluate(() => {
    const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return b.width || b.height ? { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height } : null; };
    const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
    const A = window.DipLabDuel.api(), d = A.debug(), v = A.view(), E = window.DipLabEngine, duel = A.duel();
    const sel = d.sel, act = sel ? (sel.i === 'ace' ? { ace: true, attr: sel.attr } : { i: sel.i, attr: sel.attr }) : null;
    const vis = e => { if (!e) return false; const cs = getComputedStyle(e), b = e.getBoundingClientRect(); return cs.visibility !== 'hidden' && cs.display !== 'none' && b.width > 0 && b.height > 0 && !e.closest('[hidden]'); };
    const bar = sec => { const hp = q(sec + ' .hp'), pk = q(sec + ' .v9pk'); return { hp: R(hp), pk: pk && !pk.hidden ? R(pk) : null, zero: hp.classList.contains('v9zero'), ol: getComputedStyle(hp).outlineStyle }; };
    const card = sel ? (sel.i === 'ace' ? (v.aceCard || v.ace) : v.hand[sel.i]) : null;
    return {
      open: q('.dl').classList.contains('v9open') && vis(q('.dl .v9o')), sel, n: v.n, busy: A.busy(),
      top: card ? ((v.words || [])[sel.i] && ((v.words[sel.i].eq || v.words[sel.i].alt) ? v.words[sel.i].attr : null)) || E.topAttr(card) : null,   // v12：並列最高的那張，預設選對你最好的那一面（words[i].eq）
      cover: R(q('.v9o .v9cv')), img: (q('.v9o .v9cv img.cv') || {}).src || '', big: card ? A.bigSrc(card) : '', coverId: (q('.v9o .v9cv') || { dataset: {} }).dataset.card || null, cardId: card ? card.id : null,
      ab: q('.v9o .v9cv .v9ab.big') ? q('.v9o .v9cv .v9ab.big').dataset.a : null,
      go: qa('.v9o .v9go').filter(vis).map(e => ({ r: R(e), a: e.dataset.a, t: e.textContent, aria: e.getAttribute('aria-label') || '', rest: e.classList.contains('rest') })),
      oldAb: qa('.dl .ab').filter(vis).length,
      alts: qa('.v9o .v9alt').filter(vis).map(e => ({ r: R(e), a: e.dataset.a, t: e.textContent })), altLab: (q('.v9o .v9al') || {}).textContent || '',
      tabs: qa('.v9o .v9tab').map(e => ({ r: R(e), i: e.dataset.i, cur: e.classList.contains('cur'), t: e.textContent, w: (e.querySelector('.v9w') || { dataset: {} }).dataset.w || null, hold: !!e.querySelector('.v9h') })),
      i: R(q('.v9o .v9i')), iv: R(q('.v9o .v9i i')),
      backs: qa('.dl .v9s .bk[data-k]').map(e => ({ k: +e.dataset.k, r: R(e.querySelector('.sq')), w: (e.querySelector('.bw') || { dataset: {} }).dataset.w || null, d: !!e.querySelector('.bw.d'), wb: R(e.querySelector('.bw')) })),
      wantW: act ? { r: v.raise != null ? E.v9Tag(duel, act, 'raise') : null, m: v.may != null ? E.v9Tag(duel, act, 'may') : null } : null,   // v12 D-1
      peek: act ? E.v9Peek(duel, act) : null,
      eBar: bar('.dl-e'), pBar: bar('.dl-p'), zero: (q('.dl-p .v9z') || {}).textContent || '', zeroR: R(q('.dl-p .v9z')), hpnR: R(q('.dl-p .hpn')),
      hidden: { hand: !vis(q('.dl .hand .tile')), hint: !vis(q('.dl .hint')), tri: !vis(q('.dl .tri')), lp: !vis(q('.dl .lastplay')) },
      eRow: R(q('.dl-e')), pRow: R(q('.dl-p .nmrow')), raise: v.raise, may: v.may, eHp: v.eHp, eMax: v.eMax, pHp: v.pHp, pMax: v.pMax,
      handN: (v.hand || []).filter(Boolean).length, ace: !!(v.aceCard || v.ace), apex: !!v.apex, apxBox: vis(q('.dl .apx-box')), ui: window.DipLabContent.v9.duel.ui,
    };
  });
  // 封套底下的詞＝v9Tag（舉的實線、也可能虛線、淡掉的那張沒有）
  const wordsOk = st => st.backs.every(b => b.k === st.raise ? b.w === (st.wantW.r || null) && !b.d : b.k === st.may ? b.w === (st.wantW.m || null) && (!b.w || b.d) : !b.w);
  // 聲望條斜紋＝v9Peek（±1.5 px）
  const peekOk = st => {
    const P = st.peek, near = (a, b) => Math.abs(a - b) <= 1.5;
    const seg = (bar, hp, max, to, on) => {
      if (!on || hp <= to) return !bar.pk;
      return !!bar.pk && near(bar.pk.l, bar.hp.l + bar.hp.w * Math.max(0, to) / max) && near(bar.pk.r, bar.hp.l + bar.hp.w * Math.max(0, hp) / max);
    };
    if (!P) return !st.eBar.pk && !st.pBar.pk && !st.zero;
    const z = !!P.zero;
    return seg(st.eBar, st.eHp, st.eMax, P.e ? P.e.to : 0, !!(P.e && P.e.hit > 0)) && seg(st.pBar, st.pHp, st.pMax, z ? 0 : P.p.to, P.p.hit > 0 || z)
      && st.pBar.zero === z && (st.zero === (z ? st.ui.zero : '')) && (!z || (st.pBar.ol === 'solid' && !!st.zeroR && st.go[0] && st.go[0].aria.includes(st.ui.zero)));
  };
  const tabSel = i => `.dl .v9o .v9tab[data-i="${i}"]`;

  if (want('O1') || want('O2') || want('O5')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 });
      const c0 = await openSt(page), sc0 = await noScroll(page);
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(500);
      const st = await openSt(page), sc = await noScroll(page);
      if (want('O1')) {
        const cv = st.cover, ratio = cv ? cv.w / NOW[w] : 0;
        const nTabs = st.handN + (st.ace ? 1 : 0), tabsOk = st.tabs.length === nTabs && st.tabs.every(t => t.r && t.r.h >= 44 - 0.5 && t.r.w >= 49 && t.r.t >= cv.b && t.r.b <= st.pRow.t)
          && st.tabs.filter(t => t.cur).length === 1 && st.tabs.find(t => t.cur).i === String(st.sel.i) && st.tabs.filter(t => t.i !== 'ace').every(t => t.hold);
        const hid = Object.values(st.hidden).every(Boolean);
        const bk = st.backs.filter(b => b.r), bkOk = bk.every(b => b.k === st.raise || b.k === st.may ? Math.abs(b.r.w - BKW[w]) <= 1 : b.r.w <= BKW[w] + 1)
          && Math.max(...bk.map(b => (b.wb || b.r).b)) <= cv.t + 0.5 && Math.min(...bk.map(b => b.r.t)) >= st.eRow.b - 22;
        const still = Math.abs(st.eRow.b - c0.eRow.b) <= 1 && Math.abs(st.pRow.t - c0.pRow.t) <= 1;
        await sleep(1500);
        const big = await openSt(page);
        const bigOk = !!big.img && big.img === big.big && (big.big !== '' );
        record('O1', size, ok && st.open && cv && Math.abs(cv.w - cv.h) <= 1 && cv.w >= BIGT[w] && ratio >= 2.3 && tabsOk && hid && bkOk && still && scrollOk(sc) && scrollOk(sc0) && bigOk && !errs(page).length,
          `大封面 ${cv && Math.round(cv.w)}×${cv && Math.round(cv.h)}（目標 ${BIGT[w]}；現在 ${NOW[w]} → ${ratio.toFixed(2)} 倍）；頁籤 ${st.tabs.length}/${nTabs} 格 ${st.tabs.map(t => Math.round(t.r.w) + '×' + Math.round(t.r.h)).join(' ')}、目前 ${(st.tabs.find(t => t.cur) || {}).i}；收起 ${J(st.hidden)}；封套 ${bk.map(b => Math.round(b.r.w)).join('/')}；他那一列 ${Math.round(c0.eRow.b)}→${Math.round(st.eRow.b)}、你那一列 ${Math.round(c0.pRow.t)}→${Math.round(st.pRow.t)}；捲 ${J(sc)}；大圖 ${bigOk}（${big.img.slice(-24)}）`);
        await shot(page, 'open-o1');
      }
      if (want('O2')) {
        const g = st.go[0], others = ['c', 'o', 'h'].filter(a => a !== st.sel.attr);
        const one = st.go.length === 1 && st.oldAb === 0 && g.r.w >= 64 && g.r.h >= 112 && g.t.includes(st.ui.go) && g.a === st.sel.attr && st.sel.attr === st.top && st.ab === st.sel.attr;
        const altOk = st.alts.length === 2 && J(st.alts.map(a => a.a)) === J(others) && st.alts.every(a => a.r.w >= 64 && a.r.h >= 44 - 0.5) && st.altLab === st.ui.alt;
        const steps = [];
        for (const a of others) {
          await tapAt(page, `.dl .v9o .v9alt[data-a="${a}"]`); await sleep(450);
          const s2 = await openSt(page);
          steps.push({ a, ok: s2.open && !s2.busy && s2.n === st.n && s2.sel.attr === a && s2.go.length === 1 && s2.go[0].a === a && s2.ab === a && s2.alts.every(x => x.a !== a) && wordsOk(s2) && peekOk(s2), w: s2.backs.map(b => b.w).join('/'), pk: s2.peek && s2.peek.p.to });
        }
        await tapAt(page, '.dl .v9o .v9go'); await sleep(300);
        const busy = await page.evaluate(() => window.DipLabDuel.api().busy() || window.DipLabDuel.api().view().n === 2);
        const ok2 = await duelReady(page, 30000); const n2 = await page.evaluate(() => window.DipLabDuel.api().view().n);
        record('O2', size, ok && st.open && one && altOk && steps.every(x => x.ok) && busy && ok2 && n2 === 2 && !errs(page).length,
          `出這張 ${st.go.length} 顆（${g && Math.round(g.r.w)}×${g && Math.round(g.r.h)}「${g && g.t}」預設 ${st.sel.attr}＝最高 ${st.top}）、舊屬性鈕 ${st.oldAb}；或改出「${st.altLab}」${st.alts.map(a => a.a + ' ' + Math.round(a.r.w) + '×' + Math.round(a.r.h)).join('、')}；換屬性 ${J(steps)}；按出這張 → 出牌 ${busy}、第 ${n2} 手`);
      }
    } catch (e) { ['O1', 'O2'].filter(want).forEach(n => record(n, size, false, 'exception ' + e.message)); }
    await ctx.close();
  }

  if (want('O3') || want('O4') || want('O5')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 });
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450);
      const st0 = await openSt(page), res = [];
      for (const t of st0.tabs.filter(x => x.i !== 'ace')) {
        if (t.i !== String((await openSt(page)).sel.i)) { await tapAt(page, tabSel(t.i)); await sleep(450); }
        const s = await openSt(page);
        res.push({ i: t.i, open: s.open && String(s.sel.i) === t.i, w: wordsOk(s), p: peekOk(s), words: s.backs.map(b => b.w || '-').join('/'), e: s.peek && s.peek.e ? s.peek.e.to : null, to: s.peek && s.peek.p.to, z: s.peek && s.peek.zero, tabW: (s.tabs.find(x => x.cur) || {}).w, want: s.wantW && s.wantW.r });
      }
      if (want('O3')) record('O3', size, ok && res.length >= 4 && res.every(r => r.open && r.w && r.tabW === r.want) && !errs(page).length, `每一張（頁籤換）：${res.map(r => r.i + ':' + r.words + (r.w ? '' : '✗')).join(' ')}`);
      if (want('O4')) record('O4', size, ok && res.length >= 4 && res.every(r => r.open && r.p) && res.some(r => r.to != null) && !errs(page).length, `預告＝v9Peek：${res.map(r => r.i + ':他→' + r.e + '/你→' + r.to + (r.z ? '歸零' : '') + (r.p ? '' : '✗')).join(' ')}`);
      if (want('O5')) {
        const s = await openSt(page), cv = s.cover;
        const geo = !!s.iv && Math.abs(s.iv.w - 28) <= 1 && Math.abs(s.iv.h - 28) <= 1 && s.i.w >= 44 && s.i.h >= 44 && s.i.r <= cv.r + 1 && s.i.b <= cv.b + 1 && s.i.l >= cv.l + cv.w / 2 && s.i.t >= cv.t + cv.h / 2;
        await tapAt(page, '.dl .v9o .v9i'); const tap = await infoOpen(page); await closeInfo(page);
        const still1 = (await openSt(page)).open;
        await longPress(page, ctx, '.dl .v9o .v9cv'); const lp1 = await infoOpen(page); await closeInfo(page);
        const still2 = (await openSt(page)).open;
        const other = s.tabs.find(t => !t.cur && t.i !== 'ace');
        await longPress(page, ctx, tabSel(other.i)); const lp2 = await infoOpen(page); await closeInfo(page);
        const s3 = await openSt(page);
        record('O5', size, ok && geo && tap && still1 && lp1 && still2 && lp2 && s3.open && String(s3.sel.i) === String(s.sel.i) && !errs(page).length,
          `i：圓 ${s.iv && Math.round(s.iv.w)}、可點 ${Math.round(s.i.w)}×${Math.round(s.i.h)}、在右下 ${geo}；點 i 開唱片資訊 ${tap}；長按大封面 ${lp1}；長按頁籤 ${lp2}；關掉後還開著 ${still1 && still2 && s3.open}`);
      }
    } catch (e) { ['O3', 'O4', 'O5'].filter(want).forEach(n => record(n, size, false, 'exception ' + e.message)); }
    await ctx.close();
  }

  if (want('O6')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3, hp: 2 });
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450);
      const st0 = await openSt(page); let zs = null, nz = null;
      for (const t of st0.tabs.filter(x => x.i !== 'ace')) {
        if (t.i !== String((await openSt(page)).sel.i)) { await tapAt(page, tabSel(t.i)); await sleep(450); }
        const s = await openSt(page);
        if (s.peek && s.peek.zero && !zs) { zs = s; zs.sc = await noScroll(page); await shot(page, 'open-zero'); }
        if (s.peek && !s.peek.zero && !nz) nz = s;
      }
      const zOk = !!zs && peekOk(zs) && !!zs.pBar.pk && Math.abs(zs.pBar.pk.l - zs.pBar.hp.l) <= 1.5 && zs.zero === zs.ui.zero && zs.zeroR && zs.zeroR.r <= zs.hpnR.l + 1 && scrollOk(zs.sc);
      const nOk = !nz || (peekOk(nz) && !nz.zero && !nz.pBar.zero);
      record('O6', size, ok && zOk && nOk && !errs(page).length,
        `聲望 2：會見底的那張 ${zs ? zs.sel.i : '沒有'}（斜紋 ${zs && zs.pBar.pk ? Math.round(zs.pBar.pk.l - zs.pBar.hp.l) + '→' + Math.round(zs.pBar.pk.w) : '-'}、框 ${zs && zs.pBar.ol}、小籤「${zs && zs.zero}」、讀屏「${zs && zs.go[0] && zs.go[0].aria}」、捲 ${zs && J(zs.sc)}）；不會見底的 ${nz ? nz.sel.i + '：小籤「' + nz.zero + '」' : '沒有'}`);
    } catch (e) { record('O6', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  if (want('O7')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 });
      const steps = {};
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450);
      await tapAt(page, tabSel(1)); await sleep(450);
      let s = await openSt(page); steps.switch = s.open && s.sel.i === 1 && s.coverId === s.cardId;
      await tapAt(page, tabSel(1)); await sleep(450);
      s = await openSt(page); steps.tabClose = !s.open && !s.sel && !s.hidden.hand;
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(500);
      await tapAt(page, '.dl .v9o .v9cv'); await sleep(450);
      s = await openSt(page); steps.coverClose = !s.open && !s.sel;
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(500);
      const r = await page.evaluate(() => { const b = document.querySelector('.dl .v9s').getBoundingClientRect(); return { x: b.left + 4, y: b.top + b.height / 2 }; });
      await page.touchscreen.tap(r.x, r.y); await sleep(450);
      s = await openSt(page); steps.blankClose = !s.open && !s.sel;
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450);
      s = await openSt(page);
      if (s.ace && s.apex) {
        // v10（店主 2026-12-22「現在的王牌模式無法融入遊戲」）：王牌點開跟唱片同一個殼（大封面、右欄、底下那排），不再另外跳一個小框
        //   王牌頁籤＝換到王牌那一頁（一顆「播這張」，沒有「出這張／或改出」）；再點唱片頁籤＝換回那張；在王牌那一頁再點王牌頁籤＝收起來
        const a10St = () => page.evaluate(() => { const q = x => document.querySelector('.dl ' + x), v = window.DipLabDuel.api().view(); return { open: q('').classList.contains('v9open'), cover: !!q('.v9o .v9cv.a10') && q('.v9o .v9cv.a10').dataset.card === v.aceCard.id, go: document.querySelectorAll('.dl .v9o .a10go').length, rec: document.querySelectorAll('.dl .v9o .v9go, .dl .v9o .v9alt').length, cur: [...document.querySelectorAll('.dl .v9o .v9tab.cur')].map(e => e.dataset.i).join() }; });
        await tapAt(page, tabSel('ace')); await sleep(450);
        s = await openSt(page); const p1 = await a10St(); steps.ace = s.open && !s.sel && !s.apxBox && p1.open && p1.cover && p1.go === 1 && p1.rec === 0 && p1.cur === 'ace';
        await shot(page, 'open-apex');
        await tapAt(page, tabSel(0)); await sleep(450);
        s = await openSt(page); const p2 = await a10St(); steps.aceBack = s.open && !!s.sel && s.sel.i === 0 && s.go.length === 1 && !p2.cover && p2.go === 0;
        await tapAt(page, tabSel('ace')); await sleep(450); await tapAt(page, tabSel('ace')); await sleep(450);
        s = await openSt(page); steps.aceClose = !s.open && !s.sel && !s.hidden.hand;
      } else if (s.ace) {
        await tapAt(page, tabSel('ace')); await sleep(450);
        s = await openSt(page); steps.ace = s.open && s.sel.i === 'ace' && s.alts.length === 0 && s.go.length === 1;
        await shot(page, 'open-ace');
      }
      record('O7', size, ok && Object.values(steps).every(Boolean) && !errs(page).length, `點別的頁籤換 ${steps.switch}、點目前頁籤收 ${steps.tabClose}、再點大封面收 ${steps.coverClose}、點封套那一排收 ${steps.blankClose}${'ace' in steps ? '、名盤頁籤 ' + steps.ace : ''}${'aceBack' in steps ? '（跟唱片同一個殼）、從名盤換回唱片 ' + steps.aceBack + '、再點名盤頁籤收 ' + steps.aceClose : ''}`);
    } catch (e) { record('O7', size, false, 'exception ' + e.message); }
    await ctx.close();
    // 7 星王牌（?apex=0，王牌是一張可以丟的唱片）：王牌頁籤＝打開王牌，沒有「或改出」，一顆出這張
    const f2 = await fresh();
    try {
      const ok = await toDuel(f2.page, { pos: 3 }, { q: Q('&fast=1&apex=0') });
      await tapAt(f2.page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450);
      let s = await openSt(f2.page);
      const had = s.ace && !s.apex && s.tabs.some(t => t.i === 'ace');
      await tapAt(f2.page, tabSel('ace')); await sleep(450);
      s = await openSt(f2.page);
      const aceOk = s.open && s.sel && s.sel.i === 'ace' && s.alts.length === 0 && s.go.length === 1 && s.coverId === s.cardId && wordsOk(s) && peekOk(s);
      await shot(f2.page, 'open-ace7');
      record('O7', size, ok && had && aceOk && !errs(f2.page).length, `7 星名盤：有名盤頁籤 ${had}、點了打開名盤 ${aceOk}（或改出 ${s.alts.length}、出這張 ${s.go.length}「${(s.go[0] || {}).t || ''}」）`);
    } catch (e) { record('O7', size, false, '7 星名盤 exception ' + e.message); }
    await f2.ctx.close();
  }

  if (want('O8')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 });
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450);
      const s1 = await openSt(page);
      await tapAt(page, '.dl .v9o .v9go'); await sleep(400);
      const ok2 = await duelReady(page, 30000); await sleep(1500);
      const lp = await page.evaluate(() => !!document.querySelector('.dl .lastplay:not([hidden])'));
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(500);
      const s2 = await openSt(page), sc = await noScroll(page);
      await shot(page, 'open-h2');
      const red = await page.evaluate(() => {
        const isRed = s => { const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/.exec(s || ''); if (!m || (m[4] != null && +m[4] < 0.2)) return false; const r = +m[1], g = +m[2], b = +m[3]; return r > 150 && g < 70 && b < 80 && r - g > 110; };
        const out = [];
        document.querySelectorAll('.dl *').forEach(e => {
          if (e.closest('svg') || e.tagName === 'IMG') return;
          const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return;
          const b = e.getBoundingClientRect(); if (!b.width || !b.height) return;
          const hit = [['color', cs.color], ['bg', cs.backgroundColor], ['bd', cs.borderTopWidth !== '0px' && cs.borderTopStyle !== 'none' ? cs.borderTopColor : ''], ['ol', cs.outlineStyle !== 'none' ? cs.outlineColor : '']].filter(x => isRed(x[1]));
          if (!hit.length) return;
          if (!(e.closest('[data-a="h"]') || e.classList.contains('h'))) out.push((e.className || e.tagName) + ':' + hit.map(x => x[0]).join(','));
        });
        return out;
      });
      const small = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('.dl *').forEach(e => {
          if (e.closest('svg')) return;
          const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!own) return;
          const cs = getComputedStyle(e), b = e.getBoundingClientRect(); if (cs.visibility === 'hidden' || cs.display === 'none' || !b.width || !b.height || e.closest('[hidden]')) return;
          if (parseFloat(cs.fontSize) < 12) out.push((e.className || e.tagName) + ' ' + cs.fontSize + '「' + e.textContent.trim().slice(0, 6) + '」');
        });
        return out;
      });
      const same = Math.abs(s1.cover.w - s2.cover.w) <= 0.5 && Math.abs(s1.cover.t - s2.cover.t) <= 0.6 && Math.abs(s1.pRow.t - s2.pRow.t) <= 0.6 && s2.cover.w >= BIGT[w] - 0.6, bar8 = [s1, s2].every(x => Math.abs(x.pBar.hp.h - 8) <= 0.2 && Math.abs(x.eBar.hp.h - 8) <= 0.2);
      record('O8', size, ok && ok2 && lp && s1.open && s2.open && s2.n === 2 && same && bar8 && s2.hidden.lp && red.length === 0 && small.length === 0 && scrollOk(sc) && !errs(page).length,
        `第 1 手大封面 ${Math.round(s1.cover.w)}、第 2 手 ${Math.round(s2.cover.w)}；你那一列 ${Math.round(s1.pRow.t)}→${Math.round(s2.pRow.t)}、聲望條 ${s1.pBar.hp.h}→${s2.pBar.hp.h}；上一手小列打開時收起 ${s2.hidden.lp}；紅色不在硬蕊上 ${red.length}${red.length ? '：' + red.slice(0, 3).join(' ') : ''}；12 級以下 ${small.length}${small.length ? '：' + small.slice(0, 3).join(' ') : ''}；捲 ${J(sc)}`);
    } catch (e) { record('O8', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  if (want('O9')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 }, { patch: `(run) => { run.handPlus = 2; const C = window.DipLabContent, pool = [];
        Object.keys(C.gifts || {}).forEach(t => (C.gifts[t] || []).forEach(id => { if (!run.bag.includes(id) && !pool.includes(id)) pool.push(id); }));
        while (run.bag.length < 7 && pool.length) run.bag.push(pool.shift()); run.duel = null; run.duelEnemy = null; }` });
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450);
      const s = await openSt(page), sc = await noScroll(page);
      const row = s.tabs.every(t => t.r && t.r.h >= 44 - 0.5 && Math.abs(t.r.t - s.tabs[0].r.t) <= 0.5 && t.r.l >= s.eRow.l + 11 && t.r.r <= s.eRow.r - 11);
      const minW = Math.min(...s.tabs.map(t => t.r.w));
      await shot(page, 'open-7');
      record('O9', size, ok && s.open && s.handN === 7 && s.tabs.length === 7 + (s.ace ? 1 : 0) && row && minW >= 36 && s.cover.w >= BIGT[w] && scrollOk(sc) && !errs(page).length,
        `手牌 ${s.handN} 張：頁籤 ${s.tabs.length} 格、最窄 ${Math.round(minW)}、都在一排 ${row}；大封面 ${Math.round(s.cover.w)}；捲 ${J(sc)}`);
    } catch (e) { record('O9', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  if (want('O10')) {
    const { ctx, page } = await newPage(browser, w, h, { v9: NODECK });   // 整包輪流沒有休息這件事：關掉那一條、其他照開（舊的上場制配新牌桌）
    try {
      const ok = await toDuel(page, { pos: 13, seedKey: '20261108', v9: NODECK }, { q: Q('&fast=1&v9=' + NODECK) });
      await page.evaluate(() => { const A = window.DipLabDuel.api(), v = A.view(); return A.play({ i: 1, attr: window.DipLabEngine.topAttr(v.hand[1]) }); });
      await duelReady(page, 30000); await sleep(1200);
      const rn = await page.evaluate(() => (window.DipLabDuel.api().view().rest || [])[1] | 0);
      const restFs = await page.evaluate(() => { const fs = [...document.querySelectorAll('.dl .hand .tile .v7r, .dl .hand .tile .v7r *')].filter(e => e.textContent.trim() && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0).map(e => parseFloat(getComputedStyle(e).fontSize)); return fs.length ? Math.min(...fs) : null; });   // 休息籤 12 級（修正・不擋路 6）
      await tapAt(page, '.dl .hand .tile[data-i="1"] .cvw'); await sleep(450);
      let s = await openSt(page);
      const g = s.go[0] || {};
      const restOk = s.open && s.sel && s.sel.i === 1 && g.rest && s.alts.length === 0 && (s.tabs.find(t => t.i === '1') || {}).cur && !s.pBar.pk && !s.eBar.pk;
      await shot(page, 'open-rest');
      await tapAt(page, '.dl .v9o .v9go'); await sleep(500);
      const s2 = await openSt(page); const stay = s2.open && s2.n === s.n && s2.sel && s2.sel.i === 1;
      await tapAt(page, tabSel(0)); await sleep(450);
      const s3 = await openSt(page); const back = s3.open && s3.sel.i === 0 && !(s3.go[0] || {}).rest && s3.alts.length === 2 && s3.go[0].t.includes(String(s3.ui.go));
      record('O10', size, ok && rn > 0 && restOk && stay && back && restFs >= 12 && !errs(page).length, `休息中的牌（還 ${rn} 手）手牌上的休息籤 ${restFs} 級；打開：大鈕灰「${g.t}」${restOk}、按了不出牌 ${stay}；換到別張 ${back}`);
    } catch (e) { record('O10', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // 底下那排每一格：封面、上緣那條、小籤各在哪、寫什麼、字有沒有超出去
  const stripSt = page => page.evaluate(() => {
    const A = window.DipLabDuel.api(), E = window.DipLabEngine, v = A.view(), sel = A.debug().sel;
    const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const T = e => { const g = document.createRange(); g.selectNodeContents(e); return R(g); };
    return [...document.querySelectorAll('.dl .v9o .v9tab')].map(t => {
      const ace = t.dataset.i === 'ace', c = ace ? (v.aceCard || v.ace) : v.hand[+t.dataset.i], tl = t.querySelector('.tl'), tc = t.querySelector('.v9tc'), im = tc.querySelector('.cv'), w = t.querySelector('.v9w, .rs');
      const tile = document.querySelector(`.dl .hand .tile[data-i="${t.dataset.i}"] .cv`), fs = [...t.querySelectorAll('.a, .n, .v9w, .rs, .noimg span')].map(e => parseFloat(getComputedStyle(e).fontSize));
      const cur = t.classList.contains('cur'), ZA = window.DipLabContent.attrZh || { c: '經典', o: '冷門', h: '硬蕊' }, tie = ace ? null : ['c', 'o', 'h'].find(k => c[k] === c[E.topAttr(c)] && tl.textContent.startsWith(ZA[k])) || E.topAttr(c);   // 並列最高：寫剋得到他的那一種
      const a = ace ? null : cur ? sel.attr : tie;
      return { i: t.dataset.i, cls: t.className, r: R(t), tl: R(tl), tx: T(tl), t: tl.textContent, bg: getComputedStyle(tl).backgroundColor, tc: R(tc), w: w ? R(w) : null, wt: w ? w.textContent : '', wx: w ? T(w) : null,
        a, top: tie, src: im.src || '', tileSrc: tile ? tile.src || '' : null, nat: im.naturalWidth || 0, no: im.classList.contains('noimg'), album: c.album, local: !!c.localCover, fs: Math.min(...fs), z: t.contains(document.elementFromPoint(R(tc).l + R(tc).w / 2, R(tc).t + 6)) };
    });
  });
  const inBox = (x, b, e = 0.6) => x.l >= b.l - e && x.r <= b.r + e && x.t >= b.t - 2.5 && x.b <= b.b + 2.5;

  if (want('O11')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 13, seedKey: '20261108', hp: 24, maxHp: 40 });   // 聲望多給一點：要打到第三手看王牌「用過」
      const stars = await page.evaluate(() => { const v = window.DipLabDuel.api().view(), E = window.DipLabEngine; return (v.hand || []).map(c => c ? c[E.topAttr(c)] : null); });
      await tapAt(page, '.dl .hand .tile[data-i="1"] .cvw'); await sleep(700);
      const s = await stripSt(page), st = await openSt(page), sc = await noScroll(page), bad = [];
      const hand = s.filter(t => t.i !== 'ace'), ace = s.find(t => t.i === 'ace');
      hand.forEach(t => {
        if (!t.src || t.src !== t.tileSrc || !t.nat) bad.push([t.i, '封面', t.src.slice(-30), String(t.tileSrc).slice(-30), t.nat]);
        if (t.a !== t.top || t.bg !== RGB[t.top] || t.t !== ZH[t.top] + stars[+t.i]) bad.push([t.i, '屬性', t.t, t.bg, stars[+t.i]]);
        if (t.fs < 12) bad.push([t.i, '字', t.fs]);
        if (!inBox(t.tx, t.tl)) bad.push([t.i, '屬性字超出', Math.round(t.tx.w), Math.round(t.tl.w)]);
        if (!t.w || !inBox(t.w, t.tc) || !inBox(t.wx, t.w) || t.w.t < t.tl.b + 4) bad.push([t.i, '小籤', t.wt]);
        if (t.w && t.w.w * t.w.h > t.tc.w * t.tc.h * 0.35) bad.push([t.i, '小籤蓋太多', Math.round(100 * t.w.w * t.w.h / t.tc.w / t.tc.h)]);
        if (t.tc.h < 32 || !t.z) bad.push([t.i, '封面太矮或被蓋住', t.tc.h]);
      });
      const aceOk = !!ace && ace.t === '名盤' && !!ace.nat && ace.bg === 'rgb(184, 134, 11)' && inBox(ace.tx, ace.tl) && ace.r.l - hand[hand.length - 1].r.r >= 9.5;
      const hOk = s.every(t => Math.abs(t.r.h - STRIP[w]) <= 0.6 && Math.abs(t.r.t - s[0].r.t) <= 0.6 && t.r.w <= t.r.h + 4.6) && s[0].r.t >= st.cover.b + 1.5 && s[0].r.b <= st.pRow.t - 1.5;
      await shot(page, 'open-o11');
      // 出一手、播王牌：那一手寫「正在播」，下一手寫還差什麼（v10：「看穿他／再播」；看穿過了＝可以播 B 面，這一格不寫字、上緣那條寫「B 面」）；手牌右下那格同一個狀態
      await tapAt(page, '.dl .v9o .v9go'); await sleep(300); await duelReady(page, 30000); await sleep(900);
      const fired = await page.evaluate(() => window.DipLabDuel.api().fireApex()); await sleep(900); await duelReady(page, 20000);
      const aceNow = async () => { await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(500); return Object.assign({ a: (await stripSt(page)).find(t => t.i === 'ace') }, await page.evaluate(() => { const U = window.DipLabContent.v9.ace.ui, v = window.DipLabDuel.api().view(), X = v.apex, on = X.on === v.n, one = x => String(x || '').replace(/／/g, ''); return { want: on ? one(U.st.live) : X.why == null ? '' : X.why === 'used' ? one(U.off.used) : one(U.st.done), b: X.side === 'B' && X.why == null, sideB: U.sideB, tile: ((document.querySelector('.dl .hand .tile.a10 .a10b') || {}).textContent || '').replace(/\s+/g, '') }; })); };
      const live = fired ? await aceNow() : null; await shot(page, 'open-o11-live');
      if (fired) { await tapAt(page, '.dl .v9o .v9go'); await sleep(300); await duelReady(page, 30000); await sleep(900); }
      const over = await page.evaluate(() => window.DipLabDuel.api().view().over), used = fired && !over ? await aceNow() : null; await shot(page, 'open-o11-used');
      const lv = !fired || (live.a.wt === live.want && live.want.length > 0 && live.tile.includes(live.want) && inBox(live.a.wx, live.a.w) && inBox(live.a.w, live.a.tc)), us = !used || (used.a.wt === used.want && (used.b ? used.a.t === used.sideB : used.want.length > 0 && used.tile.length > 0) && (!used.a.w || inBox(used.a.w, used.a.tc)));
      record('O11', size, ok && st.open && s.length === st.handN + 1 && !bad.length && aceOk && hOk && fired && lv && us && scrollOk(sc) && !errs(page).length,
        `小封面 ${hand.map(t => t.t + (t.wt ? '／' + t.wt : '')).join('、')}；每格 ${Math.round(s[0].r.w)}×${Math.round(s[0].r.h)}、封面 ${Math.round(s[0].tc.w)}×${Math.round(s[0].tc.h)}、小籤蓋 ${hand[0].w ? Math.round(100 * hand[0].w.w * hand[0].w.h / hand[0].tc.w / hand[0].tc.h) : '-'}％；名盤 ${aceOk}；高 ${hOk}；發動 ${fired}：「${live && live.a.wt}」→「${used && used.a.wt}」；捲 ${J(sc)}；不對 ${J(bad.slice(0, 4))}`);
    } catch (e) { record('O11', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  if (want('O12')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 }, { q: Q('') });   // 一般速度：動畫會跑
      await sleep(600); await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(700);
      const mark = () => page.evaluate(() => { document.querySelectorAll('.dl .v9o .v9tab .v9tc .cv').forEach((e, n) => { e.__m = n + 1; }); });
      const kept = () => page.evaluate(() => [...document.querySelectorAll('.dl .v9o .v9tab .v9tc .cv')].every((e, n) => e.__m === n + 1));
      const c0 = (await openSt(page)).cover;
      await mark(); await tapAt(page, '.dl .v9o .v9alt'); await sleep(300); const k1 = await kept();
      await tapAt(page, tabSel(3));
      const mid = await page.evaluate(async () => { const o = []; for (let n = 0; n < 40; n++) { const cw = document.querySelector('.dl .v9o .v9cw .v9cv'), r = cw.getBoundingClientRect(), pv = document.querySelector('.dl .v9o .v9pv .cv'); o.push({ w: Math.round(r.width), pv: !!pv }); await new Promise(requestAnimationFrame); } return o; });
      await sleep(400);
      const s1 = await openSt(page), k2 = await kept(), left = await page.evaluate(() => document.querySelectorAll('.dl .v9o .v9pv').length);
      const grew = mid.some(m => m.pv && m.w < c0.w - 4) && mid.every(m => m.pv || m.w >= c0.w - 1), end = s1.open && String(s1.sel.i) === '3' && Math.abs(s1.cover.w - c0.w) <= 0.6 && Math.abs(s1.cover.l - c0.l) <= 0.6 && Math.abs(s1.cover.t - c0.t) <= 0.6 && !left;
      // 很快連點兩張（第一張還在長大）：第二下點得到
      await tapAt(page, tabSel(1)); await tapAt(page, tabSel(4)); await sleep(450);
      const s2 = await openSt(page), quick = s2.open && String(s2.sel.i) === '4' && Math.abs(s2.cover.w - c0.w) <= 0.6 && await page.evaluate(() => !document.querySelector('.dl .v9o .v9pv') && getComputedStyle(document.querySelector('.dl .v9o .v9cw')).pointerEvents !== 'none');
      // 遠端封面全部載不到（重開一頁）
      const x = await fresh(); let fb = null;
      try {
        await x.page.route(/mzstatic|scdn|coverartarchive|archive\.org|cloudinary|discogs|bcbits/, r => r.abort());
        await toDuel(x.page, { pos: 3 }); await tapAt(x.page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(900);
        const t = await stripSt(x.page), sc = await noScroll(x.page);
        const nm = await x.page.evaluate(() => [...document.querySelectorAll('.dl .v9o .v9tab .noimg > span')].map(e => { const a = e.getBoundingClientRect(), b = e.closest('.v9tc').getBoundingClientRect(); return { t: e.textContent, in: a.left >= b.left - 0.5 && a.right <= b.right + 0.5, one: a.height <= 15, fs: parseFloat(getComputedStyle(e).fontSize) }; }));
        // 有本機那張的：打開的大封面也退回本機（不是變成名稱卡）
        const li = t.findIndex(y => y.local); await tapAt(x.page, tabSel(t[li].i)); await sleep(700);
        const big = await x.page.evaluate(() => { const e = document.querySelector('.dl .v9o .v9cv .cv'); return /\/(art\/)?covers\//.test(e.src || '') && e.naturalWidth > 0; });
        fb = { t, big, ok: big && t.every(y => y.local ? !y.no && /\/(art\/)?covers\//.test(y.src) && y.nat > 0 : y.no) && t.some(y => y.local) && nm.length > 0 && nm.every(y => y.in && y.one && y.fs >= 12 && y.t.length > 0) && t.every(y => inBox(y.tx, y.tl)) && scrollOk(sc), nm };
        await shot(x.page, 'open-o12-noimg');
      } finally { await x.ctx.close(); }
      record('O12', size, ok && k1 && k2 && grew && end && quick && fb && fb.ok && !errs(page).length,
        `換屬性沿用同一張圖 ${k1}、換一張 ${k2}；長出來 ${grew}（${mid.filter(m => m.pv).map(m => m.w).filter((q, n, r) => n % 3 === 0).slice(0, 6).join('→')}）、收尾 ${end}（墊底 ${left}）；很快連點兩張 ${quick}；載不到（大封面退回本機 ${fb && fb.big}）：${fb && fb.t.map(y => y.album + (y.no ? '（名稱）' : '（本機）')).join('、')} ${fb && fb.ok}`);
    } catch (e) { record('O12', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  if (want('O14')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 }, { q: Q('') });   // 一般速度：動畫會跑
      await sleep(1200);
      // 每一塊看得到的東西現在在哪：手牌（打開時＝底下那排自己的小封面換算成整張）、大封面、他那三張封套的色塊與字
      const look = () => page.evaluate(() => {
        const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? [b.left, b.top, b.width, b.height].map(x => Math.round(x * 10) / 10) : null; }, o = { t: {}, b: {}, n: {}, q: {}, c: {} };
        document.querySelectorAll('.dl .hand .tile:not(.gone)').forEach(t => { o.t[t.dataset.i] = R(t.querySelector('.cvw')); });
        document.querySelectorAll('.dl .v9s .bk').forEach(b => { const q = R(b.querySelector('.sq')); o.q[b.dataset.k] = q; o.b[b.dataset.k] = q && q.slice(0, 3); o.n[b.dataset.k] = R(b.querySelector('.nm, .q')); });
        { const bk = [...document.querySelectorAll('.dl .v9s .bk')]; document.querySelectorAll('.dl .v9sx > *').forEach((c, j) => { o.c[bk[j].dataset.k] = R(c.children[[...bk[j].children].findIndex(x => x.classList.contains('sq'))]); }); }   // 舊樣子的複本：打開時色塊是矮的一截，高度靠它淡出接
        o.cv = R(document.querySelector('.dl .v9o .v9cw .v9cv') || document.querySelector('.dl .v9og .v9cw .v9cv')); o.open = document.querySelector('.dl').classList.contains('v9open');
        o.tab = Object.fromEntries([...document.querySelectorAll('.dl .v9o .v9tab')].map(t => { const r = t.querySelector('.v9tc').getBoundingClientRect(); return [t.dataset.i, [r.left, r.top + r.height / 2 - r.width / 2, r.width, r.width]]; }));
        o.left = ['.v9og', '.v9sx', '.v9pv', '.v9colg', '.dl.v9mv', '.dl.v9mg'].filter(x => document.querySelector(x)); return o;
      });
      // 點下去、停在第 0 毫秒；再撥到一半、撥到最後
      const press = sel => page.evaluate(async s => {
        const e = document.querySelector(s), b = e.getBoundingClientRect(), x = b.left + Math.min(12, b.width / 2), y = b.top + b.height * .6, ev = (C, t) => e.dispatchEvent(new C(t, { bubbles: true, clientX: x, clientY: y, button: 0, detail: 1 }));
        ev(PointerEvent, 'pointerdown'); ev(PointerEvent, 'pointerup'); ev(MouseEvent, 'click'); for (let q = 0; q < 6; q++) await Promise.resolve();
        window.__mv = document.getAnimations().filter(a => { const t = a.effect && a.effect.getComputedTiming(), g = a.effect && a.effect.target; return t && isFinite(t.endTime) && a.playState !== 'finished' && g && g.closest && g.closest('.dl'); }); window.__mv.forEach(a => { a.pause(); a.currentTime = 0; }); return Math.max(0, ...window.__mv.map(a => a.effect.getComputedTiming().endTime));
      }, sel);
      const seek = f => page.evaluate(f => window.__mv.forEach(a => { a.currentTime = a.effect.getComputedTiming().endTime * f; }), f), end = async () => { await page.evaluate(() => window.__mv.forEach(a => { try { a.finish(); } catch (_) {} })); await sleep(250); };
      const far = (a, b) => !a || !b ? 999 : Math.max(...a.map((x, i) => Math.abs(x - b[i]))), worst = (A, B) => Math.max(0, ...Object.keys(A).filter(k => A[k] && B[k]).map(k => far(A[k], B[k])));
      const out = [], bad = [];
      for (const i of [1, 4, 0]) {
        const a = await look(), ms1 = await press(`.dl .hand .tile[data-i="${i}"] .cvw`), s0 = await look(); await seek(.35); const m1 = await look(); await seek(.9999); const s1 = await look(); await end(); const b = await look();
        const o1 = { ms: ms1, cv0: far(s0.cv, a.t[i]), t0: worst(a.t, s0.t), b0: worst(a.b, s0.b), c0: Object.keys(s0.c).length === 3 ? worst(a.q, s0.c) : 99, n0: worst(a.n, s0.n), mid: m1.cv[2] > a.t[i][2] * 1.15 && m1.cv[2] < b.cv[2] * .995, cv1: far(s1.cv, b.cv), t1: worst(s1.t, b.tab), b1: worst(s1.b, b.b), n1: worst(s1.n, b.n), left: b.left };
        const ms2 = await press('.dl .v9o .v9cw .v9cv'), c0 = await look(); await seek(.35); const m2 = await look(); await seek(.9999); const c1 = await look(); await end(); const c = await look();
        const o2 = { ms: ms2, cv0: far(c0.cv, b.cv), t0: worst(Object.fromEntries(Object.entries(b.tab).filter(([k]) => k !== String(i))), c0.t), b0: worst(b.b, c0.b), c0: Object.keys(c0.c).length === 3 ? worst(b.q, c0.c) : 99, n0: worst(b.n, c0.n), mid: m2.cv[2] < b.cv[2] * .98 && m2.cv[2] > c.t[i][2] * 1.005, cv1: far(c1.cv, c.t[i]), t1: worst(c1.t, c.t), b1: worst(c1.b, c.b), n1: worst(c1.n, c.n), left: c.left };
        for (const [k, q] of [['放大', o1], ['縮小', o2]]) { const mx = Math.max(q.cv0, q.t0, q.b0, q.c0, q.n0, q.cv1, q.t1, q.b1, q.n1); out.push(`${k}${i}：${q.ms} 毫秒、最多差 ${Math.round(mx * 10) / 10}`); if (!(q.ms >= 200 && q.ms <= 420 && q.mid && mx <= 2.6 && !q.left.length)) bad.push([k, i, q]); }
        if (worst(a.t, c.t) > .6 || worst(a.b, c.b) > .6 || b.open !== true || c.open !== false) bad.push(['回不到原位', i]);
      }
      // 還在長大就收、收到一半又點開：接得起來、收得乾淨
      const tapNow = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const b = e.getBoundingClientRect(), o = { bubbles: true, clientX: b.left + Math.min(12, b.width / 2), clientY: b.top + b.height * .6, button: 0, detail: 1 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); e.dispatchEvent(new MouseEvent('click', o)); return true; }, sel);
      const base = await look(); await tapNow('.dl .hand .tile[data-i="2"] .cvw'); await sleep(400); await tapNow('.dl .v9o .v9cw'); await sleep(90); await tapNow('.dl .hand .tile[data-i="3"] .cvw'); await sleep(110); await tapNow('.dl .v9o .v9tab[data-i="1"]'); await sleep(420); const q1 = await look(); await tapNow('.dl .v9o .v9cw'); await sleep(600); const q2 = await look();
      const quick = q1.open && !q1.left.length && !q2.open && !q2.left.length && worst(base.t, q2.t) <= .6 && worst(base.b, q2.b) <= .6;
      // 減少動態、?fast=1：直接到位，沒有轉場
      const still = async (reduce, q) => { const x = await fresh(); try { if (reduce) await x.page.emulateMedia({ reducedMotion: 'reduce' }); await toDuel(x.page, { pos: 3 }, { q }); return await x.page.evaluate(async () => { const e = document.querySelector('.dl .hand .tile[data-i="1"] .cvw'), b = e.getBoundingClientRect(), o = { bubbles: true, clientX: b.left + 10, clientY: b.top + b.height * .6, button: 0, detail: 1 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); e.dispatchEvent(new MouseEvent('click', o)); for (let k = 0; k < 6; k++) await Promise.resolve(); return document.querySelector('.dl').classList.contains('v9open') && !document.querySelector('.dl.v9mv, .v9sx, .v9og'); }); } finally { await x.ctx.close(); } };
      const [rd, fs] = [await still(true, Q('')), await still(false, Q('&fast=1'))];
      record('O14', size, ok && !bad.length && quick && rd && fs && !errs(page).length, `${out.join('；')} px；點到一半又點 ${quick}；減少動態直接到位 ${rd}、快轉直接到位 ${fs}；不對 ${J(bad.slice(0, 2))} ${J(errs(page).slice(0, 2))}`);
    } catch (e) { record('O14', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  if (want('O15')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 }, { q: Q('') }); await sleep(1200); const out = [], bad = [];   // 一般速度：動畫會跑
      const mid = s => page.evaluate(q => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, s);
      const press = (sel, f) => page.evaluate(async ([s, f]) => {
        const e = document.querySelector(s), b = e.getBoundingClientRect(), o = { bubbles: true, clientX: b.left + Math.min(12, b.width / 2), clientY: b.top + b.height * .6, button: 0, detail: 1 };
        e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); e.dispatchEvent(new MouseEvent('click', o)); if (f == null) return 0; for (let q = 0; q < 6; q++) await Promise.resolve();
        window.__mv = document.getAnimations().filter(a => { const t = a.effect && a.effect.getComputedTiming(), g = a.effect && a.effect.target; return t && isFinite(t.endTime) && a.playState !== 'finished' && g && g.closest && g.closest('.dl'); });
        window.__mv.forEach(a => { a.pause(); a.currentTime = a.effect.getComputedTiming().endTime * f; }); return document.querySelector('.dl').classList.contains('v9mv') ? window.__mv.length : 0;
      }, [sel, f]);
      const end = () => page.evaluate(() => (window.__mv || []).forEach(a => { try { a.finish(); } catch (_) {} })), st = () => page.evaluate(() => { const s = window.DipLabDuel.api().debug().sel, m = document.querySelector('#cardInfoMask'); return { info: !!m, tx: m ? m.innerText.replace(/\s+/g, ' ') : '', sel: s ? String(s.i) : null, open: document.querySelector('.dl').classList.contains('v9open') }; });
      const shut = async () => { for (let k = 0; k < 5; k++) { const s = await st(); if (s.info) await jsClick(page, '#ciClose'); else if (s.open) await press('.dl .v9o .v9cw'); else break; await sleep(450); } await sleep(300); };
      await press('.dl .hand .tile[data-i="2"] .cvw'); await sleep(700); const P = await mid('.dl .v9o .v9i'); await shut();
      const nameOf = i => page.evaluate(i => { const h = window.DipLabDuel.api().view().hand, x = h.find(c => String(c.i) === i) || h[+i]; return x && (x.album || x.c && x.c.album || x.card && x.card.album) || ''; }, i);
      for (const [k, i] of [['放大', '2'], ['換一張', '4']]) for (const f of [0, .3, .7, .98]) {
        if (k === '換一張') { await press('.dl .hand .tile[data-i="2"] .cvw'); await sleep(700); }
        const n = await press(k === '放大' ? `.dl .hand .tile[data-i="${i}"] .cvw` : `.dl .v9o .v9tab[data-i="${i}"]`, f); await page.touchscreen.tap(P[0], P[1]); await page.waitForSelector('#cardInfoMask', { timeout: 1500 }).catch(() => {});
        const s = await st(), nm = await nameOf(i); out.push(`${k} ${f * 100}%${s.info && s.sel === i ? '✓' : '✗'}`); if (!(n > 0 && s.info && s.sel === i && (!nm || s.tx.includes(nm)))) bad.push([k, f, n, s.info, s.sel, nm, s.tx.slice(0, 40)]);
        await end(); await sleep(150); await shut();
      }
      record('O15', size, ok && !bad.length && !errs(page).length, `${out.join('、')}；不對 ${J(bad.slice(0, 2))} ${J(errs(page).slice(0, 2))}`);
    } catch (e) { record('O15', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  if (want('O13')) for (const old of [false, true]) {   // v10（2026-12-22）：Exodus＝他說要出的那張不准出（貼一條膠帶）；old＝改版前開打的那一場：封住一種（.sld）
    const { ctx, page } = await fresh();
    try {
      const EXO = 'bob marley & the wailers|exodus';   // 第 1 手就播；這個種子第 3 手他舉自己的 7 星
      const ok = await toDuel(page, { pos: 13, seedKey: '20261106', ace: 'hall', aceId: EXO, ownAces: ['hall'], ownIds: [EXO], hp: 40, maxHp: 40 }, { old });
      const fired = await page.evaluate(() => window.DipLabDuel.api().fireApex()); await sleep(700); await duelReady(page, 20000); await sleep(old ? 0 : 900);   // v10：播下去那一段約 1.4 秒
      const look = () => page.evaluate(() => {
        const T = e => { if (!e) return null; const g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
        const B = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
        const cx = document.createElement('canvas').getContext('2d'), inkOf = e => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), cs = getComputedStyle(e); cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const m = cx.measureText(e.textContent), k = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), y = r.top + m.fontBoundingBoxAscent * k; return { l: r.left, r: r.right, t: y - m.actualBoundingBoxAscent * k, b: y + m.actualBoundingBoxDescent * k }; };   // 字真正有墨的範圍（字框比字高，「？」尤其差很多；k＝封套縮小的比例）
        const hit = (x, y, e) => !!x && !!y && Math.min(x.r, y.r) - Math.max(x.l, y.l) > e && Math.min(x.b, y.b) - Math.max(x.t, y.t) > e;
        const v = window.DipLabDuel.api().view(), out = [];
        document.querySelectorAll('.dl .v9s .bk[data-k]').forEach(b => {
          const fg = B(b.querySelector('.fg')), nm = b.querySelector('.nm, .q'), at = b.querySelector('.at'), sl = b.querySelector('.sld'), sq = B(b.querySelector('.sq'));
          const n = T(nm), ink = nm && inkOf(nm), tp = b.querySelector('.tape'), tx = T(tp), kr = B(b);
          out.push({ k: b.dataset.k, up: b.classList.contains('up'), ace: !!at, at: at ? at.textContent : '', seal: !!sl, tape: tp ? tp.textContent : '', bad: [tp && (parseFloat(getComputedStyle(tp).fontSize) < 12 || tx.l < 0 || tx.r > innerWidth || tx.l < kr.l - 8 || tx.r > kr.r + 8 || tx.t < kr.t - 2) ? '膠帶字太小或跑到隔壁' : '', tp && fg ? '膠帶那張還掛著小旗' : '', tp && ink && B(tp).b > ink.t + 1 ? '膠帶壓到屬性' : '',
            hit(fg, ink, 0.5) ? '小旗蓋到屬性' : '', at && hit(fg, B(at), 0.6) ? '小旗蓋到名盤' : '', at && hit(T(at), n, 0.5) ? '名盤疊到屬性' : '', sl && hit(T(sl), n, 0.5) ? '封住疊到屬性' : '',
            sl && getComputedStyle(sl).borderTopWidth !== '0px' ? '封住有框' : '', [n, T(at), T(sl)].some(x => x && (x.l < sq.l - 0.6 || x.r > sq.r + 0.6 || x.t < sq.t - 2 || x.b > sq.b + 2)) ? '字超出封套' : ''].filter(Boolean) });
        });
        return { n: v.n, seal: v.eSeal || null, r: v.raise, list: out };
      });
      const seen13 = { seal: 0, ace: 0, hands: 0, tape: 0, up: 0, at: '' }, bad = [], UB = await page.evaluate(() => ({ ban: window.DipLabContent.v9.ace.ui.ban, s7: window.DipLabContent.v9.ace.ui.backAce }));
      for (let n = 0; n < 8 && !((old ? seen13.seal : seen13.tape) && seen13.ace); n++) {
        if (await page.evaluate(() => { const A = window.DipLabDuel.api(), v = A && A.view(); return !v || !!v.over; })) break;
        const a = await look(); await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450);
        const o = await look(); seen13.hands++;
        [a, o].forEach((x, j) => x.list.forEach(b => { if (b.bad.length) bad.push([`第 ${x.n} 手${j ? '打開' : '出牌前'}`, b.k, ...b.bad]); }));
        if (o.list.some(b => b.seal)) seen13.seal = 1;
        if (n === 0 && !old && a.list.filter(b => b.tape === UB.ban).length === 1 && o.list.filter(b => b.tape === UB.ban).length === 1) { seen13.tape = 1; seen13.up = a.list.some(b => b.up && !b.tape) ? 1 : 0; await shot(page, 'open-o13-ban'); }
        if (o.list.some(b => b.ace && b.up)) { seen13.ace = 1; seen13.at = o.list.find(b => b.ace && b.up).at; await shot(page, 'open-o13-ace' + (old ? '-old' : '')); }
        await tapAt(page, '.dl .v9o .v9go'); await sleep(300); await duelReady(page, 30000); await sleep(700);
      }
      const got = old ? !!seen13.seal && !!seen13.ace : !!seen13.tape && !!seen13.up && !!seen13.ace && seen13.at === UB.s7;   // v10：他帶的 7 星一律寫「7 星」（你的才叫王牌）
      record('O13', size, ok && fired && got && !bad.length && !errs(page).length, `${old ? '改版前開打的那一場：' : ''}${seen13.hands} 手；${old ? '看過封住 ' + !!seen13.seal : '說要出的那張貼「' + UB.ban + '」' + !!seen13.tape + '、改說另一張 ' + !!seen13.up}、他舉 7 星封套 ${!!seen13.ace}「${seen13.at}」；字疊在一起 ${bad.length} ${J(bad.slice(0, 4))}`);
    } catch (e) { record('O13', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ======== Reveal（揭曉）R1–R8：真時序（沒有 ?fast=1）、真玩家停住等點（autoNext false）。R1–R4、R6、R7 用種子 rv-380 第 1 位、每手打開 RVACTS 那一張按「出這張」：
  //   第 1 手照實（被剋）、第 2 手照實（剋中）、第 3 手偷換（他唬你：被剋）、第 4 手偷換、第 5 手剋不動（NOTES-UI「Reveal」量過的那一串）。
  //   他怎麼騙的規則一改，哪一手偷換就跟著變：用 dev/v9/build/rvseed.mjs 重找一個有這五種樣子的種子（2026-12-22 換花樣之後從 20261106 換成 rv-25750；同一天 v10 起第 1 位台上固定是老闆送的五張，再換成 rv-380，每手出哪一張也一起找）
  const RVSEED = { seedKey: '20261106', autoNext: false }, RVFIVE = { seedKey: 'rv-380', autoNext: false }, RVACTS = [0, 1, 2, 3, 0];
  const ORG = 'rgb(194, 87, 0)';
  // 整包輪流：等出掉的那張飛回去、新的那張抽上來（約 0.6 秒）再點；不等的話點的時候那張還在飛，會點到別張
  const poolStill = page => page.waitForFunction(() => !document.querySelector('.dl .v9pg, .dl .v9pw, .dl .v9pf'), null, { timeout: 8000 }).then(() => true, () => false);
  const rvGo = async (page, i = 0) => {
    await poolStill(page); await tapAt(page, `.dl .hand .tile[data-i="${i}"] .cvw`); await sleep(450);
    const pre = await page.evaluate(() => ({ e: document.querySelector('.dl .dl-e .hp .fill').getBoundingClientRect().width, p: document.querySelector('.dl .dl-p .hp .fill').getBoundingClientRect().width, n: window.DipLabDuel.api().view().n, hint: (window.DipLabDuel.api().view().hint || {}).attr || null }));
    await tapAt(page, '.dl .v9o .v9go');
    return pre;
  };
  // 停住那一刻（頁面裡每一格問一次 waiting()，一停住就量：聲望條掉的那一段還在）
  const rvHold = (page, maxMs = 9000) => page.evaluate(async maxMs => {
    const A = () => window.DipLabDuel.api(), t0 = performance.now();
    while (performance.now() - t0 < maxMs) { const a = A(); if (a && a.waiting()) break; await new Promise(r => requestAnimationFrame(r)); }
    const a = A(); if (!a || !a.waiting()) return null;
    const D = a.debug(), q = s => document.querySelector(s), U = window.DipLabContent.v9.duel.ui;
    const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    const hp = side => { const bar = q(`.dl .dl-${side} .hp`), f = bar.querySelector('.fill'), l = bar.querySelector('.lost'); return { fill: f.getBoundingClientRect().width, lost: l.getBoundingClientRect().width, bg: getComputedStyle(l).backgroundImage }; };
    const slot = s => { const el = q('.dl .slot.' + s), cv = el.querySelector('.cvw'), sd = el.querySelector('.v9said'), sm = el.querySelector('.v9stamp');
      return { cls: el.className, aria: el.getAttribute('aria-label') || '', back: el.classList.contains('back'), said: sd ? sd.textContent : null, saidS: sd && sd.querySelector('s') ? getComputedStyle(sd.querySelector('s')).textDecorationLine : null, saidA: sd && sd.querySelector('s') ? sd.querySelector('s').dataset.a : null, saidHid: sd ? sd.getAttribute('aria-hidden') : null,
        stamp: sm ? sm.textContent : null, stampCol: sm ? getComputedStyle(sm).color : null, stampHid: sm ? sm.getAttribute('aria-hidden') : null, st: (el.querySelector('.v9st') || {}).textContent || null, cv: R(cv), tf: cv ? getComputedStyle(cv).transform : null, flt: cv ? getComputedStyle(cv).filter : null, hurt: el.classList.contains('v9hurt') }; };
    const c = q('.dl .callout'), l1 = c.querySelector('.l1'), l2 = c.querySelector('.l2'), l3 = c.querySelector('.l3'), l4 = c.querySelector('.l4'), r3 = c.querySelector('.v9r3');
    const lines = e => { if (!e || e.hidden || !e.textContent.trim()) return 0; const lh = parseFloat(getComputedStyle(e).lineHeight); return Math.round(e.getBoundingClientRect().height / lh); };
    const fs = e => e ? parseFloat(getComputedStyle(e).fontSize) : 0;
    const hd = D.last, cl = hd && hd.evs.find(x => x.t === 'clash');
    const vis = e => !!e && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none';
    const lg = D.log.filter(x => /^rv:/.test(x)), from = lg.map(x => /^rv:(honest|swap)/.test(x)).lastIndexOf(true);   // 這一手的（從這一手的 rv:honest／rv:swap 起）
    const t2 = performance.now(), out = { rv: D.rv, call9: D.call9, cls: D.cls, log: lg.slice(Math.max(0, from)), hp: { e: hp('e'), p: hp('p') }, e: slot('e'), p: slot('p'),
      clash: cl ? { n: cl.n, kind: cl.kind, toE: cl.toE | 0, toP: cl.toP | 0, blocked: cl.blocked || null, by: cl.by == null ? null : cl.by, v9: cl.v9, eAttr: cl.eAttr } : null,
      ct: hd ? { l1: hd.ct.l1, rule: hd.ct.rule, l2: hd.ct.l2, bluff: hd.ct.bluff, saw: hd.ct.saw, gotRead: hd.ct.gotRead, notes: hd.ct.notes } : null,
      box: R(c), on: c.classList.contains('on'), live: c.getAttribute('aria-live'), txt: c.textContent, l1: l1.textContent, l1n: lines(l1), l2v: (l2.querySelector('.v') || {}).textContent, l2h: l2.getBoundingClientRect().height,
      led: [...l2.querySelectorAll('.lr')].map(r => ({ v: r.querySelector('.v').textContent, vn: lines(r.querySelector('.v')), n: [...r.querySelectorAll('.ns')].map(x => x.textContent), out: [...r.querySelectorAll('.ns')].filter(x => { const b = x.getBoundingClientRect(), k = c.getBoundingClientRect(); return !b.width || b.left < k.left || b.right > k.right || b.top < k.top || b.bottom > k.bottom; }).length })),
      side: [...c.querySelectorAll('.v9sd .ns')].filter(x => x.getBoundingClientRect().width > 0).map(x => x.textContent), rvx: q('.dl').classList.contains('v9rvx'),
      chips: [...l2.querySelectorAll('.nt .ns')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.textContent), l3: l3.hidden ? '' : l3.textContent, l3n: lines(l3), l3col: getComputedStyle(l3).color, r3h: r3 ? r3.getBoundingClientRect().height : 0,
      l4: vis(l4) ? l4.textContent : '', dark: !vis(l4), lit: 0, fs: { l1: fs(l1), l2: fs(l2.querySelector('.v')), l3: fs(l3), l4: fs(l4), ns: Math.min(99, ...[...l2.querySelectorAll('.nt .ns')].map(fs)) },
      hand: R(q('.dl .dl-p .hand')), nm: R(q('.dl .dl-p > .nmrow')), lpVis: vis(q('.dl .lastplay')) && !q('.dl .lastplay').hidden, v9s: vis(q('.dl .dl-t > .v9s')), clones: !!q('.dl .v9f'), U: { said: U.said, stamp: U.stamp, raiseAria: U.raiseAria },
      DT: { bluffPlain: window.DipLabDuel._fmt.text(window.DipLabContent)('bluffPlain', { e: '' }), tapOn: window.DipLabDuel._fmt.text(window.DipLabContent)('tapOn') }, scroll: document.scrollingElement.scrollHeight - innerHeight };
    // v12 D-9：停住那一刻「點一下繼續 ▼」還沒亮（保護 250 ms），亮了才收點：其他的照停住那一刻量，這一行等它亮了再讀（lit＝停住後幾 ms 亮）
    while (!vis(l4) && a.waiting() && performance.now() - t2 < 1500) await new Promise(r => requestAnimationFrame(r));
    out.l4 = vis(l4) ? l4.textContent : ''; out.lit = Math.round(performance.now() - t2);
    return out;
  }, maxMs);
  const waitingNow = page => page.evaluate(() => { const a = window.DipLabDuel.api(); return !!(a && a.waiting()); });
  const rvNext = async page => { await sleep(600); await tapAt(page, '.dl .dl-t'); return duelReady(page, 15000); };
  const lim = (rv, k) => (rv.ms - (rv.imgMs | 0)) <= k;   // 演出的時間（不算等他那張封面圖的那一段：網路慢時最多多等 150）
  // v12 D-3：小籤不再只留兩顆——這個數字怎麼來的每一項都在（放不下往下折），而且小籤上寫的數字加起來＝大字。大字自己還是一行；框不蓋到「你」那一列，也不蓋到縮小的那排唱片（很長時那排先藏起來＝.v9rvx）
  const chipN = t => { const m = /([+−]?)(\d+)(?!.*\d)/.exec(String(t).replace(/（.*?）/g, '')); return m ? (m[1] === '−' ? -1 : 1) * +m[2] : 0; }, bigN = t => +((/−(\d+)/.exec(t || '') || [])[1] || 0);
  const ledOk = (h, cl) => h.led.length >= 1 && h.led.every(r => r.vn === 1 && !r.out && r.n.reduce((s, t) => s + chipN(t), 0) === bigN(r.v)) && h.led.reduce((s, r) => s + bigN(r.v), 0) === (cl ? cl.toE + cl.toP : bigN(h.l2v));
  const boxOk = h => h && h.on && h.l1n >= 1 && h.l1n <= 2 && ledOk(h, h.clash) && h.l2h <= 64 && h.l3n <= 1 && h.r3h <= 24 && (h.box.b <= h.hand.t + 0.5 || h.rvx) && h.box.b <= h.nm.t + 0.5 && h.box.l >= 11.5 && h.fs.l1 >= 15 && h.fs.l2 >= 22 && (!h.l3 || h.fs.l3 >= 13) && h.fs.l4 >= 12 && h.fs.ns >= 12;

  if (['R1', 'R2', 'R3', 'R4', 'R6', 'R7'].some(want)) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, RVFIVE, { q: Q('') });
      const H = [];
      // 第 1 手：照實（停住之後 10 秒〔390〕／3 秒不動；停住後 250 ms「▼」才亮，亮之前點不算：v12 D-9，原本 500 ms 而且 ▼ 一開始就亮）
      let pre = await rvGo(page, RVACTS[0]); let h = await rvHold(page); await shot(page, 'rv-h1'); H.push({ pre, h });
      const stay = w === 390 ? 10000 : 3000, s0 = h && h.txt;
      await sleep(stay);
      const still = await page.evaluate(() => { const a = window.DipLabDuel.api(); return { w: a.waiting(), n: a.view().n, txt: document.querySelector('.dl .callout').textContent, hpE: document.querySelector('.dl .dl-e .hp .fill').getBoundingClientRect().width, lost: document.querySelector('.dl .dl-p .hp .lost').getBoundingClientRect().width, fill: document.querySelector('.dl .dl-p .hp .fill').getBoundingClientRect().width }; });
      const ok1 = await rvNext(page);
      const strip = await page.evaluate(() => { const lp = document.querySelector('.dl .lastplay'), r = lp.getBoundingClientRect(), e = document.querySelector('.dl .dl-e').getBoundingClientRect();
        return { vis: !lp.hidden && getComputedStyle(lp).visibility !== 'hidden', e: (lp.querySelector('.lp.e') || { dataset: {} }).dataset.card || null, p: (lp.querySelector('.lp.p') || { dataset: {} }).dataset.card || null, t: r.top, h: r.height, eB: e.bottom, lpH: parseFloat(getComputedStyle(document.querySelector('.dl')).getPropertyValue('--lp-h')), g: parseFloat(getComputedStyle(document.querySelector('.dl')).getPropertyValue('--v9g')), cls: document.querySelector('.dl').className }; });
      // 第 2 手：演出中點一下（丟出後 520 ms，牌桌上）＝跳到停住那一格；停住那一刻馬上再點一下＝▼ 還沒亮，不算
      pre = await rvGo(page, RVACTS[1]); await sleep(520);
      const midLp = await page.evaluate(() => { const lp = document.querySelector('.dl .lastplay'); return { vis: !lp.hidden && getComputedStyle(lp).visibility !== 'hidden', live: window.DipLabDuel.api().debug().rvLive, cls: document.querySelector('.dl').className }; });
      await tapAt(page, '.dl .dl-t'); const tSkip = Date.now();
      const g2 = await page.evaluate(async () => { const A = window.DipLabDuel.api(), t0 = performance.now(), l4 = document.querySelector('.dl .callout .l4'), raf = () => new Promise(r => requestAnimationFrame(r));
        while (!A.waiting() && performance.now() - t0 < 3000) await raf();
        const at = Date.now(), dark = getComputedStyle(l4).visibility === 'hidden'; document.querySelector('.dl .dl-t').click(); await new Promise(r => setTimeout(r, 90));
        return { at, dark, still: A.waiting() }; });
      h = await rvHold(page, 3000); const dSkip = g2.at - tSkip; H.push({ pre, h });
      const guard = g2.dark && g2.still && await waitingNow(page);
      await sleep(250); await shot(page, 'rv-h2-skip');   // 截圖等大章那一下白閃（120 ms）過去
      const ok2 = await rvNext(page);
      // 第 3 手：偷換（他唬你）；第 4 手：偷換；第 5 手：剋不動
      for (let k = 3; k <= 5; k++) { pre = await rvGo(page, RVACTS[k - 1]); h = await rvHold(page); await shot(page, 'rv-h' + k); H.push({ pre, h }); if (k < 5) await rvNext(page); }
      const sc = await noScroll(page);
      const [a1, a2, a3, a4, a5] = H.map(x => x.h);
      const okH = H.every(x => !!x.h);
      if (want('R1')) {
        const hon = x => x && !x.rv.swap && x.clash.v9.slot === x.clash.v9.raise && !x.log.some(l => /^rv:(drop|pop)/.test(l)) && x.log.includes('rv:slide:' + x.clash.v9.slot);
        const blf = x => x && x.rv.swap && x.clash.v9.slot === x.clash.v9.may && x.log.includes('rv:drop:' + x.clash.v9.raise) && x.log.includes('rv:pop:' + x.clash.v9.slot) && x.log.includes('rv:slide:' + x.clash.v9.slot)
          && x.log.indexOf('rv:drop:' + x.clash.v9.raise) < x.log.indexOf('rv:pop:' + x.clash.v9.slot);
        const noMark = x => x && !x.e.said && !x.e.stamp;
        const mark = (x, pre) => x && x.e.said === x.U.said + (({ c: '經典', o: '冷門', h: '硬蕊' })[pre.hint]) && x.e.saidA === pre.hint && x.e.saidS === 'line-through' && x.e.stamp === x.U.stamp && x.e.stampCol === ORG && x.e.saidA !== x.clash.eAttr;
        const tOk = lim(a1.rv, 1600) && lim(a3.rv, 2200) && lim(a4.rv, 2200);
        record('R1', size, ok && okH && hon(a1) && hon(a5) && noMark(a1) && noMark(a5) && blf(a3) && blf(a4) && mark(a3, H[2].pre) && mark(a4, H[3].pre) && tOk && !a3.clones && !errs(page).length,
          `照實（第 1、5 手）：滑過去的是舉的那格 ${hon(a1)}／${hon(a5)}、沒有章 ${noMark(a1) && noMark(a5)}；偷換（第 3、4 手）：掉回去→彈出來→滑過去 ${blf(a3)}／${blf(a4)}，「${a3.e.said}」劃掉 ${a3.e.saidS}、章「${a3.e.stamp}」${a3.e.stampCol}；`
          + `停住在 ${a1.rv.ms}（圖 ${a1.rv.imgMs}）／${a3.rv.ms}（圖 ${a3.rv.imgMs}）／${a4.rv.ms} ms（照實 ≤1600、偷換 ≤2200）${tOk}；log ${J(a3.log)}`);
      }
      if (want('R2')) {
        const loser = x => (x.clash.toE > x.clash.toP ? 'e' : x.clash.toP > x.clash.toE ? 'p' : null);
        const kindOk = x => x.rv.bump === (x.clash.blocked === 'gap' ? 'block-' + x.clash.by + '-' + (loser(x) === 'e' ? 'p' : loser(x) === 'p' ? 'e' : 'tie') : x.clash.kind === 'counter' ? 'counter' : x.clash.kind === 'countered' ? 'countered' : loser(x) ? 'mirror-' + (loser(x) === 'e' ? 'p' : 'e') : 'tie');
        const hurtOk = x => { const L = loser(x); if (!L) return !x.e.hurt && !x.p.hurt; const s = x[L], o = x[L === 'e' ? 'p' : 'e']; return s.hurt && s.tf !== 'none' && /brightness/.test(s.flt) && !o.hurt; };
        const hpOk = (x, pre) => { const L = loser(x); if (!L) return true; const b = x.hp[L]; return b.fill < pre[L] - 1 && b.lost > b.fill + 1 && /repeating-linear-gradient/.test(b.bg); };
        const bumped = [a1, a3, a4, a5].every(x => x.rv.hitBy === 'bump' && x.log.some(l => /^rv:bump:/.test(l)) && x.log.indexOf('rv:hit:bump') > x.log.findIndex(l => /^rv:bump:/.test(l)));
        const gone = Math.abs(still.lost - still.fill) <= 1;
        record('R2', size, ok && okH && [a1, a3, a4, a5].every(kindOk) && bumped && [a1, a2, a3, a4, a5].every(hurtOk) && [0, 2, 3, 4].every(k => hpOk(H[k].h, H[k].pre)) && gone && !errs(page).length,
          `撞法 ${[a1, a2, a3, a4, a5].map(x => x.clash.kind + (x.clash.blocked ? '/gap-' + x.clash.by : '') + '→' + x.rv.bump + (kindOk(x) ? '' : '✗')).join(' ')}；撞到那一刻才出結果 ${bumped}；扣的那張歪下去變暗 ${[a1, a2, a3, a4, a5].map(x => (loser(x) || '-') + (hurtOk(x) ? '' : '✗')).join('')}；`
          + `聲望條掉一段（斜紋）${[0, 2, 3, 4].map(k => { const x = H[k].h, L = loser(x); return L ? L + Math.round(H[k].pre[L]) + '→' + Math.round(x.hp[L].fill) + '（段 ' + Math.round(x.hp[L].lost - x.hp[L].fill) + '）' : '-'; }).join(' ')}、之後收掉 ${gone}`);
      }
      if (want('R3')) {
        const l3Ok = x => (x.ct.gotRead || x.ct.bluff || x.ct.saw) ? x.l3 === x.ct.l1 && (x.ct.saw ? true : x.l3col === ORG) && x.l1 === x.ct.rule : x.l3 === '' && x.l1 === x.ct.l1;
        record('R3', size, ok && okH && [a1, a2, a3, a4, a5].every(boxOk) && [a1, a2, a3, a4, a5].every(l3Ok) && [a1, a2, a3, a4, a5].every(x => x.call9 && x.call9.over === 0 && x.l4 === x.DT.tapOn + ' ▼') && scrollOk(sc) && !errs(page).length,
          `結果框（每手）：${[a1, a2, a3, a4, a5].map(x => `第 ${x.clash.n} 手 ${x.l1n}+1+${x.l3n ? 1 : 0}行「${x.l1}｜${x.l2v}${x.chips.length ? '〔' + x.chips.join('、') + '〕' : ''}｜${x.l3}」高 ${Math.round(x.box.h)}、離手牌 ${Math.round(x.hand.t - x.box.b)}${boxOk(x) && l3Ok(x) ? '' : '✗'}`).join('；')}；捲 ${J(sc)}`);
      }
      if (want('R4')) {
        const stayOk = still.w && still.n === 1 && still.txt === s0;
        const skipOk = a2 && a2.rv.skip && a2.rv.hitBy === 'stop' && dSkip < 400 && a2.rv.ms < 1300 && !a2.e.back && a2.on && !a2.clones && (a2.clash.toE === a2.clash.toP || a2.e.hurt || a2.p.hurt);
        const litOk = [a1, a3, a4, a5].every(x => x.dark && x.lit >= 150 && x.lit <= 420);   // 停住後約 250 ms 才亮
        record('R4', size, ok && okH && stayOk && ok1 && midLp.live && skipOk && guard && litOk && ok2 && !errs(page).length,
          `停住 ${stay / 1000} 秒不動、不換手 ${stayOk}；點一下才換手 ${ok1}；演出中點一下（${a2 && a2.rv.ms} ms 停住、點了 ${dSkip} ms 內）跳到停住那一格 ${skipOk}；停住那一刻 ▼ 沒亮、點了還停著 ${guard}；▼ 停住後 ${[a1, a3, a4, a5].map(x => x.lit).join('／')} ms 才亮（150–420）${litOk}；亮了點才走 ${ok2}`);
      }
      if (want('R6')) {
        const c1 = H[0].h.clash;
        const stripOk = strip.vis && !!strip.e && !!strip.p && Math.abs(strip.h - strip.lpH) <= 1 && strip.t - strip.eB >= strip.g - 1;
        record('R6', size, ok && okH && stripOk && !midLp.vis && /v9rv/.test(midLp.cls) && !/v9rv/.test(strip.cls) && [a1, a3].every(x => !x.lpVis && !x.v9s) && !errs(page).length,
          `第 2 手開始：上一手小列 ${strip.vis}（${strip.e}／${strip.p}、高 ${Math.round(strip.h)}＝${strip.lpH}、離他那一列 ${Math.round(strip.t - strip.eB)}＝縫 ${strip.g}）；揭曉中收起 ${!midLp.vis}、停住時收起 ${[a1, a3].every(x => !x.lpVis)}、封套一排收起 ${[a1, a3].every(x => !x.v9s)}`);
      }
      if (want('R7')) {
        const sr = a3.live === 'polite' && a3.txt.includes(a3.ct.l1) && a3.e.aria.includes(a3.U.raiseAria.replace('{a}', ({ c: '經典', o: '冷門', h: '硬蕊' })[H[2].pre.hint])) && a3.e.saidHid === 'true' && a3.e.stampHid === 'true' && !a1.e.aria.includes(a1.U.raiseAria.replace('{a}', ''));
        record('R7', size, ok && okH && sr && !errs(page).length, `偷換那一手：他那張讀屏「${a3.e.aria}」、結果框（aria-live ${a3.live}）念「${a3.ct.l1}」；章與小標讀屏不念 ${a3.e.saidHid}/${a3.e.stampHid}；照實那手沒有「他說要出」${!a1.e.aria.includes(a1.U.raiseAria.replace('{a}', ''))}`);
      }
    } catch (e) { ['R1', 'R2', 'R3', 'R4', 'R6', 'R7'].filter(want).forEach(n => record(n, size, false, 'exception ' + e.message)); }
    await ctx.close();
  }

  // R5 新帳號第一趟的示範偷換（D11；J-ux 5-6）：run.v9demo＝0、第 1 位：第 2 手偷換、放慢演（每一段慢一倍、中間多停），只演一次
  if (want('R5')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, RVSEED, { q: Q(''), patch: '(run) => { run.v9demo = 0; }' });
      const H = [];
      for (let k = 1; k <= 3; k++) { const pre = await rvGo(page); const h = await rvHold(page, 12000); H.push(h); if (k === 2) await shot(page, 'rv-demo'); if (k < 3) await rvNext(page); }
      const d = H.filter(x => x && x.rv.demo), n = H.filter(x => x && !x.rv.demo);
      const dm = d[0], slow = !!dm && dm.rv.K === 2 && dm.rv.swap && (dm.rv.ms - (dm.rv.imgMs | 0)) >= 3000 && (dm.rv.ms - (dm.rv.imgMs | 0)) <= 4200 && n.every(x => lim(x.rv, 2200));
      const once = d.length === 1 && dm.clash.n === 2 && dm.log.filter(l => /:demo/.test(l)).length === 1;
      const runDemo = await page.evaluate(() => (window.DipLabDuel.api().duel() || {}).v9demo);
      record('R5', size, ok && H.every(Boolean) && slow && once && runDemo === 2 && !errs(page).length,
        `示範那一手：第 ${dm ? dm.clash.n : '-'} 手、慢 ${dm && dm.rv.K} 倍、停住在 ${dm ? dm.rv.ms : '-'} ms（圖 ${dm ? dm.rv.imgMs : '-'}；平常偷換 ≤2200）；其他手 ${n.map(x => x.rv.ms).join('/')} ms；只演一次 ${once}（duel.v9demo ${runDemo}）`);
    } catch (e) { record('R5', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // R3b 最長的那一手（他唬你、兩邊都扣、他的品味與底氣、三件配件、首版、王牌、翻到 B 面、開打前就生效的放大鏡）：餵給真的結果框（api._callout）
  //   v12 D-3 起一項都不收：每一項都在框裡、加起來＝大字、跟扣分無關的另外一行；框不蓋到「你」那一列、不捲（原本驗的是「三行內、小籤最多兩顆」，店主拿著加不起來的帳回報）
  if (want('R3')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 });
      const cl = { n: 2, pAttr: 'c', eAttr: 'o', pStar: 3, eStar: 6, pBase: 2, kind: 'countered', toE: 4, toP: 8, blocked: null, why: 'bluff', bluff: true, rel: 'third', hint: { attr: 'h', line: 'x', kind: 'one' }, apex: { op: 'heal', hit: true, dE: 0, dP: 0 }, enc: { give: 'again', mode: 'apex', any: true }, tag: { k: 'first', to: 'p', n: 1 },
        notes: [{ relic: 'boost_c', text: '重量盤：+1 星' }, { relic: 'mat', text: '唱盤墊：反扣 3' }, { relic: 'diamond', text: '鑽石唱針：被剋多 2', cost: true }, { relic: 'monitor', text: '監聽喇叭：唬人 −2' }, { stat: 'eDef', n: 1, text: '他的底氣：少扣 1' }, { stat: 'eAtk', n: 2, text: '他的品味：多扣 2' }, { stat: 'def', n: 3, text: '底氣：少扣 3' }, { apex: 'x', op: 'heal', hit: true, text: '名盤：聲望 +3' }] };
      const dl = { p: { atk: 2, def: 3, relics: [{ id: 'mat', fx: { backHit: 3 } }, { id: 'diamond', fx: { hurt: 2 } }, { id: 'monitor', fx: { bluffHit: 2 } }] }, e: { atk: 2, def: 1 } };
      await page.evaluate(([c, d]) => window.DipLabDuel.api()._callout(c, { wait: true, duel: d, pre: ['放大鏡：他 −2'] }), [cl, dl]);
      await sleep(500);
      const m = await page.evaluate(() => { const D = window.DipLabDuel.api().debug(), c = document.querySelector('.dl .callout'), l1 = c.querySelector('.l1'), l2 = c.querySelector('.l2'), hand = document.querySelector('.dl .dl-p .hand').getBoundingClientRect(), r = c.getBoundingClientRect();
        const inBox = x => { const b = x.getBoundingClientRect(); return b.width > 0 && b.left >= r.left && b.right <= r.right && b.top >= r.top && b.bottom <= r.bottom; };
        return { call9: D.call9, l1n: Math.round(l1.getBoundingClientRect().height / parseFloat(getComputedStyle(l1).lineHeight)), led: [...l2.querySelectorAll('.lr')].map(x => ({ v: x.querySelector('.v').textContent, vn: 1, n: [...x.querySelectorAll('.ns')].map(y => y.textContent), out: [...x.querySelectorAll('.ns')].filter(y => !inBox(y)).length })), side: [...c.querySelectorAll('.v9sd .ns')].filter(inBox).map(x => x.textContent),
          b: r.bottom, ht: hand.top, nm: document.querySelector('.dl .dl-p > .nmrow').getBoundingClientRect().top, txt: c.innerText.replace(/\s+/g, ' '), l3: c.querySelector('.l3').textContent }; });
      const sc = await noScroll(page); await shot(page, 'rv-longest');
      await page.evaluate(() => window.DipLabDuel.api()._callout(null));
      record('R3', size, ok && m.call9 && m.call9.over === 0 && m.l1n <= 2 && ledOk(m, cl) && m.led.length === 2 && m.led[0].n.length === 5 && m.led[1].n.length === 3 && m.side.length === 3 && m.b <= m.nm + 0.5 && scrollOk(sc) && !errs(page).length,
        `最長那一手：「${m.txt}」規則句 ${m.l1n} 行、帳 ${m.led.map(x => x.v + '＝' + x.n.join(' ')).join('；')}、另外一行 ${m.side.join('｜')}、框底離「你」那一列 ${Math.round(m.nm - m.b)}、超出 ${m.call9 && m.call9.over}；捲 ${J(sc)}`);
    } catch (e) { record('R3', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // R8 ?fast=1／autoplay：不滑、不撞，直接到同一個停住那一格；打完一場：紀錄三個屬性的票數加起來＝手數（D18）
  if (want('R8')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { seedKey: '20261106' });
      const res = await page.evaluate(async () => {
        const D = window.DipLabDuel, frames = [];
        let log = null;
        const off1 = D.on('resolved', () => { setTimeout(() => { const a = D.api(); if (!a) return; const d = a.debug(); frames.push({ rv: d.rv, back: document.querySelector('.dl .slot.e').classList.contains('back'), hurt: !!document.querySelector('.dl .slot.v9hurt'), on: document.querySelector('.dl .callout').classList.contains('on'), clones: !!document.querySelector('.dl .v9f') }); }, 0); });
        const off2 = D.on('over', () => { const a = D.api(); log = a && a.duel() ? a.duel().log.map(x => ({ n: x.n, a: x.pAttr })) : null; });
        D.api().autoplay('novice');
        const t0 = performance.now();
        while (!log && performance.now() - t0 < 60000) await new Promise(r => setTimeout(r, 100));
        off1(); off2();
        return { frames, log };
      });
      const v = res.log ? { c: 0, o: 0, h: 0 } : null; if (v) res.log.forEach(x => { if (x.a in v) v[x.a]++; });
      const fr = res.frames, instOk = fr.length > 0 && fr.every(f => f.rv && f.rv.instant && !f.back && f.on && !f.clones);
      const d18 = !!v && res.log.length >= 1 && v.c + v.o + v.h === res.log.length && res.log.length === fr.length;
      record('R8', size, ok && instOk && d18 && !errs(page).length, `autoplay ${fr.length} 手：每手直接停住那一格 ${instOk}（${fr.map(f => f.rv && f.rv.ms).join('/')} ms）；紀錄 ${res.log && res.log.length} 手、票數 ${J(v)} 加起來＝手數 ${d18}`);
    } catch (e) { record('R8', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ======== 修正（驗收 VERIFY-UI 與程式審查 BUGS-UI 之後；NOTES-UI「## 修正」）F1–F6 ========
  // 空帶（比照 e2e-duel bands：看得到的東西的上下範圍聯集裡最大的縫，含盤面上緣、下緣到畫面底）＋疊著的封面
  const bandsOf = page => page.evaluate(() => {
    const dl = document.querySelector('.dl'), R = dl.getBoundingClientRect(), bot = Math.min(R.bottom, innerHeight), iv = [];
    const vis = el => { for (let x = el; x && x.nodeType === 1; x = x.parentElement) { if (x.hidden) return false; const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    for (const q of ['.dl-e .nmrow', '.dl-e .hp', '.lastplay .lp', '.v9s .bk .sq', '.v9s .bk .fg', '.v9s .bk .bw', '.slot.e .cvw', '.slot.p .cvw', '.slot .who', '.tri svg', '.hint', '.callout.on', '.dl-p .nmrow', '.dl-p .hp', '.tile:not(.gone) .cvw', '.v9o .v9cv', '.v9o .v9col', '.v9o .v9tabs', '.v9o .v9go', '.v9o .v9alt'])
      dl.querySelectorAll(q).forEach(el => { if (vis(el)) { const b = el.getBoundingClientRect(); iv.push([b.top, b.bottom, q]); } });
    iv.sort((a, b) => a[0] - b[0]);
    let y = R.top, max = 0, at = '';
    for (const [t, b, q] of iv) { if (t - y > max) { max = t - y; at = q; } if (b > y) y = b; }
    if (bot - y > max) { max = bot - y; at = 'bottom'; }
    const F = (document.querySelector('.dl .hand .tile:not([data-i="ace"]) .cvw') || { getBoundingClientRect: () => ({ width: 0 }) }).getBoundingClientRect().width;
    return { max: Math.round(max), at, F: Math.round(F) };
  });
  const tapSt = page => page.evaluate(() => { const a = window.DipLabDuel.api(), d = a.debug(); return { busy: a.busy(), hands: d.hands.length, sel: d.sel ? d.sel.i : null, info: !!document.querySelector('#cardInfoMask') }; });
  const ptOf = (page, sel) => page.evaluate(([sel, src]) => (0, eval)(src)(document.querySelector(sel)), [sel, HIT_PT]);

  // F1 擋路 B1＋M3：7 星王牌（?apex=0）與最右那張，點開之後再點同一處——120 ms（雙擊的第二下）還開著、600 ms＝收起來；都不出牌、不開唱片資訊。
  //   王牌打開時「出這張」讓開王牌格；過 1.5 秒點「出這張」正中間照樣出牌。順便：第 1 手出牌前空帶 ≤24、360 寬 5 張封面 144（修正・不擋路 7、9）、頂欄小字 12 級（不擋路 6）
  //   這一手出去的揭曉：他那張的封面在出牌前就在抓（rv:img:pre）、牌位底下有屬性色底（.v9ld，不是白塊）；「−n」在畫面裡；停住之後 1 秒內牌桌不動（不擋路 2、3、4、8）
  if (want('F1')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3, autoNext: false }, { q: Q('&apex=0') });
      const b1 = await bandsOf(page), top = await page.evaluate(() => { const e = document.querySelector('#top .tt small, .lb-top .tt small'); return e ? { t: e.textContent, fs: parseFloat(getComputedStyle(e).fontSize) } : null; });
      const ids = await page.evaluate(() => [...document.querySelectorAll('.dl .hand .tile')].map(t => t.dataset.i));
      const last = String(Math.max(...ids.filter(i => i !== 'ace').map(Number)));
      const rows = [];
      for (const i of ['ace', last]) for (const gap of [120, 600]) {
        const pt = await ptOf(page, `.dl .hand .tile[data-i="${i}"] .cvw`);
        await page.touchscreen.tap(pt.x, pt.y); await sleep(gap); await page.touchscreen.tap(pt.x, pt.y); await sleep(300);
        const st = await tapSt(page), want2 = gap < 320 ? 'open' : 'closed', got = st.busy || st.hands > 0 ? 'THROWN' : st.info ? 'INFO' : st.sel != null ? 'open' : 'closed';
        rows.push({ i, gap, got, ok: got === want2 });
        if (st.info) { await jsClick(page, '#ciClose'); await sleep(300); }
        if (got === 'THROWN') break;
        await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(300);
      }
      const aceR = s => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; }, s);
      const ace0 = await aceR('.dl .hand .tile[data-i="ace"] .cvw');   // 沒打開時王牌格的位置（再點同一處量的就是這一格）
      const pa = await ptOf(page, '.dl .hand .tile[data-i="ace"] .cvw'); await page.touchscreen.tap(pa.x, pa.y); await sleep(500);
      const geo = { go: await aceR('.dl .v9o .v9go'), ace: ace0 };
      const goClear = !!geo.go && !!geo.ace && geo.go.b <= geo.ace.t - 4;
      await shot(page, 'f1-ace'); await sleep(1300);
      await tapAt(page, '.dl .v9o .v9go');
      const h = await rvHold(page, 9000);
      const stop = await page.evaluate(async () => {
        const dl = document.querySelector('.dl'), t0 = performance.now(), fl = [...dl.querySelectorAll('.dl-fx .fl')].map(e => { const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom) }; });
        const ld = dl.querySelector('.slot.e .v9ld'), ldBg = ld ? getComputedStyle(ld).backgroundColor : null;
        let last = 0;
        for (let k = 0; k <= 20; k++) { if (document.getAnimations().some(a => a.playState === 'running' && a.effect && a.effect.target && dl.contains(a.effect.target))) last = Math.round(performance.now() - t0); await new Promise(r => setTimeout(r, 100)); }
        return { fl, vh: innerHeight, ld: !!ld, ldBg, ldA: ld ? ld.dataset.a : null, last, log: window.DipLabDuel.api().debug().log.filter(l => /^rv:img:/.test(l)) };
      });
      const thrown = !!h && h.clash && h.clash.n === 1;
      const flOk = stop.fl.every(f => f.t >= 0 && f.b <= stop.vh);
      const ldOk = stop.ld && stop.ldBg && stop.ldBg !== 'rgb(238, 238, 238)' && stop.ldBg !== 'rgba(0, 0, 0, 0)' && stop.ldA === (h && h.clash && h.clash.eAttr);
      const bandOk = b1.max <= 24 && (w !== 360 || b1.F === 144);
      const sc = await noScroll(page);
      record('F1', size, ok && rows.every(r => r.ok) && goClear && thrown && stop.log.includes('rv:img:pre') && ldOk && flOk && stop.last <= 1000 && bandOk && top && top.fs >= 12 && scrollOk(sc) && !errs(page).length,
        `再點同一處 ${rows.map(r => `${r.i}@${r.gap}:${r.got}${r.ok ? '' : '!!'}`).join(' ')}；名盤打開「出這張」下緣 ${geo.go && Math.round(geo.go.b)}、名盤格上緣 ${geo.ace && Math.round(geo.ace.t)} ${goClear}；1.5 秒後點出這張＝出牌 ${thrown}；` +
        `他那張封面 ${J(stop.log)}、牌位底色 ${stop.ldBg}（${stop.ldA}） ${ldOk}；−n ${J(stop.fl)}／畫面高 ${stop.vh} ${flOk}；停住後最後一個動畫 ${stop.last} ms；第 1 手空帶 ${b1.max}（${b1.at}）、疊著封面 ${b1.F} ${bandOk}；頂欄小字「${top && top.t}」${top && top.fs} 級；捲 ${J(sc)}`);
    } catch (e) { record('F1', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // F2 M1：撞牌那一段按暫停（api.hold＝⏸／規則／唱片資訊同一條）：暫停 2 秒內不出結果框、聲望不掉、沒有聲音；放開之後照常停住、結果框出來（第 2 手空帶 ≤24）
  if (want('F2')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, RVSEED, { q: Q('') });
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450); await tapAt(page, '.dl .v9o .v9go');
      const at = await page.evaluate(async () => {
        const A = window.DipLabDuel.api(), t0 = performance.now();
        while (performance.now() - t0 < 5000) { if (A.debug().log.some(l => /^rv:bump:/.test(l))) break; await new Promise(r => setTimeout(r, 5)); }
        const hit0 = A.debug().log.some(l => /^rv:hit/.test(l));
        A.hold(true);
        return { bump: A.debug().log.some(l => /^rv:bump:/.test(l)), hit0, snd: A.debug().sounds.length, p: document.querySelector('.dl .dl-p .hpn .num').textContent, e: document.querySelector('.dl .dl-e .hpn .num').textContent };
      });
      await sleep(2000);
      const mid = await page.evaluate(() => { const A = window.DipLabDuel.api(), d = A.debug(); return { held: d.held, call: document.querySelector('.dl .callout').classList.contains('on'), hit: d.log.filter(l => /^rv:(hit|stop)/.test(l)), snd: d.sounds.length, p: document.querySelector('.dl .dl-p .hpn .num').textContent, e: document.querySelector('.dl .dl-e .hpn .num').textContent, waiting: A.waiting() }; });
      await page.evaluate(() => window.DipLabDuel.api().hold(false));
      const h = await rvHold(page, 6000);
      const still = at.bump && !at.hit0 && !mid.call && mid.hit.length === 0 && mid.snd === at.snd && mid.p === at.p && mid.e === at.e && !mid.waiting;
      const after = !!h && h.on && h.log.some(l => /^rv:hit/.test(l));
      let b2 = null;
      if (after) { await rvNext(page); await sleep(500); b2 = await bandsOf(page); }
      record('F2', size, ok && still && after && b2 && b2.max <= 24 && !errs(page).length,
        `撞牌開始就暫停 ${at.bump}（暫停前沒撞到 ${!at.hit0}）：2 秒內結果框 ${mid.call}、${J(mid.hit)}、聲音 ${at.snd}→${mid.snd}、聲望 你 ${at.p}→${mid.p} 他 ${at.e}→${mid.e} ${still}；放開之後停住、結果框出來 ${after}；第 2 手空帶 ${b2 && b2.max}（${b2 && b2.at}）`);
    } catch (e) { record('F2', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // F3 規則卡（不擋路 1、M2）：v9 新牌桌的一趟＝不寫舊牌桌的出法（「點專輯再點屬性就出」那行拿掉）、底下那一句是新句、整張不捲。
  //   v12 S-16（店主 2026-12-23「大膽優化」；SPEC S-16）：六行底下改成一行一件、左邊小標（.rx12 [data-rx]）：「他會換」＝那一句新句、「怎麼出」＝新牌桌真的出法；頁尾那三行（.rfoot）整段換掉。切磋照舊
  //   390 另外真的去切磋（舊規則、舊牌桌）：規則卡不寫新句（也不寫色背那句）
  if (want('F3')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3 });
      const rules = async () => { await jsClick(page, '#top [data-a=help]'); await page.waitForSelector('.lb-help', { timeout: 5000 }).catch(() => {}); await sleep(400);
        const r = await page.evaluate(() => { const m = document.querySelector('.lb-help'), C = window.DipLabContent, mo = m && m.closest('.lb-modal'); if (!m) return null;
          return { foot: (m.querySelector('.rfoot') || {}).textContent || '', old: ((C.rules || {}).foot || [])[0] || '', rv9: (m.querySelector('.rx12 [data-rx=may] span') || m.querySelector('.rv9') || {}).textContent || null, how: (m.querySelector('.rx12 [data-rx=open] span') || {}).textContent || '', all: m.textContent, rx: m.querySelectorAll('.rx12').length, rv7: !!m.querySelector('.rv7'), want: C.v9.duel.ui.rule, sc: mo ? mo.scrollHeight - mo.clientHeight : 0, lis: m.querySelectorAll('ol.rl li').length }; });
        await page.evaluate(() => { const m = document.querySelector('.lb-modal'), x = m && m.querySelector('[data-x]'); if (x) x.click(); }); await sleep(400);
        return r; };
      const r1 = await rules();
      const oldGone = !!r1 && !!r1.old && !r1.all.includes(r1.old.split('；')[0].slice(0, 6)) && r1.foot === '' && r1.how === '點一張打開，再按「出這張」。按 i 看唱片資訊。' && r1.rv9 === r1.want && r1.sc <= 1 && r1.lis === 6;
      let spar = null;
      if (w === 390) {
        await page.goto('about:blank');
        const who = 'akai';
        await toDuel(page, { pos: 6, hp: 60, maxHp: 60, atk: 9, seen: Object.assign(seenAll(), { crowdIntro: true, expertIntro: true }) }, { q: Q('&fast=1&crowd=1'), noGo: true });
        await page.evaluate(a => { const c = window.__lab.crowd; c.close(); c.freezeAt([]); c.spawn(a, 'c-elec', { ms: 120000 }); }, who); await sleep(600);
        await page.evaluate(a => window.__lab.crowd.enc(a), who);
        let sheet = false;
        for (let k = 0; k < 4 && !sheet; k++) {
          let slot = null; const t0 = Date.now();
          while (Date.now() - t0 < 20000 && !slot) {
            slot = await page.evaluate(a => { const s = window.__lab.crowd.enc(); if (!(s && s.ui && s.ui.phase === 'roam' && s.ui.who === a)) return null; const x = window.__lab.crowd.state().slots.find(x => x.on && x.who === a && !x.hidden && x.phase === 'stay' && !x.walking && x.y >= 150); return x ? x.slot : null; }, who);
            if (!slot) await sleep(150);
          }
          if (!slot) break;
          await tapHot(page, `h => h.id === 'cw-${slot}'`);
          sheet = await page.waitForSelector('.lb-sheet.float.enc', { timeout: 3000 }).then(() => true, () => false);
        }
        await sleep(500);
        const yes = sheet && await tapReady(page, '.lb-sheet.float.enc [data-a=encYes]');
        const dOk = await duelReady(page, 40000); await sleep(1500);
        const isSpar = await page.evaluate(() => { const A = window.DipLabDuel.api(); return { v9b: !!A.v9b, rec: !!document.querySelector('.dl .rec') && document.querySelector('.dl .rec').getBoundingClientRect().width > 0, nth: (document.querySelector('.dl .rounds') || {}).textContent || '', enc: !!((window.__lab.crowd.enc() || {}).ui || {}).duel, run: !!window.__lab.run.duel }; });
        const r2 = dOk ? await rules() : null;
        spar = { yes: !!yes, dOk, isSpar, r2, ok: !!yes && dOk && !isSpar.v9b && !isSpar.rec && /^第\s*1\s*手$/.test(isSpar.nth.trim()) && !!r2 && r2.rv9 == null && !r2.rv7 && r2.rx === 0 && r2.foot.includes(r2.old) && r2.lis === 6 };
        await shot(page, 'f3-spar');
      }
      record('F3', size, ok && oldGone && (!spar || spar.ok) && !errs(page).length,
        `v9 的一趟：出法「${r1 && r1.how}」（舊的「${r1 && r1.old}」拿掉）、底下那一句「${r1 && r1.rv9}」、六行 ${r1 && r1.lis}、捲 ${r1 && r1.sc} ${oldGone}` +
        (spar ? `；切磋（接受 ${spar.yes}、進對決 ${spar.dOk}、新牌桌 ${spar.isSpar.v9b}、「${spar.isSpar.nth}」、「他還有 n 張」${spar.isSpar.rec}、UI.enc.duel ${spar.isSpar.enc}、run.duel ${spar.isSpar.run}）：新句 ${spar.r2 && spar.r2.rv9}、色背那句 ${spar.r2 && spar.r2.rv7} ${spar.ok}` : ''));
    } catch (e) { record('F3', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // F4 M4：第 6 手的 tip_rounds（D14 留著的三則之一）圈的是頂欄「第 6／6 手」那一段（新牌桌沒有「第 R 輪」那一格）。
  //   店主 2026-12-22 取消六手：只剩改版前開打、還沒打完的那一場有（這裡把這一場的 noCap 拿掉來測）；不限手數的場不會出（N2）
  if (want('F4')) {
    const { ctx, page } = await fresh();
    try {
      const seen = seenAll(); delete seen.tip_rounds;
      const ok = await toDuel(page, { pos: 3, seen });
      await page.evaluate(() => { const d = window.__lab.rawDuel(); delete d.noCap; delete d.mix; d.e.hp = d.e.max = 90; d.p.hp = d.p.max = 90; window.DipLabDuel.api().rerender(); });
      const r = await page.evaluate(async () => {
        const D = window.DipLabDuel; D.api().autoplay('novice');
        const t0 = performance.now(); let got = null, man = false;
        while (performance.now() - t0 < 60000 && !got) {
          const a = D.api(), ring = document.querySelector('.tip-ring'), tip = document.querySelector('.tut-tip');
          // 第 6 手留給人出：自動出牌開打後 40 毫秒就出掉，提示跟著收，30 毫秒看一次會漏看（12-22 查到，十次漏一次）
          if (a && a.view()) { if (!man && (a.view().n | 0) === 5 && a.debug().phase === 'resolve') { a.stopAuto(); man = true; } if (man && (a.view().n | 0) < 6) { const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); } }
          if (a && a.view() && (a.view().n | 0) >= 6 && tip && !tip.hidden && ring && !ring.hidden) {
            const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, tt = document.querySelector('#top .tt small, .lb-top .tt small');
            got = { n: a.view().n, tip: tip.textContent, ring: R(ring), tt: tt ? R(tt) : null, ttx: tt ? tt.textContent : '', log: a.debug().log.filter(l => /^hint:/.test(l)) };
          }
          await new Promise(r => setTimeout(r, 30));
        }
        try { D.api().stopAuto(); } catch (_) {}
        return got;
      });
      const inR = !!r && !!r.tt && r.ring.l <= r.tt.l + 1 && r.ring.r >= r.tt.r - 1 && r.ring.t <= r.tt.t + 1 && r.ring.b >= r.tt.b - 1;
      record('F4', size, ok && inR && r.log.includes('hint:tip_rounds') && !errs(page).length, `第 ${r && r.n} 手「${r && r.tip}」：圈 ${J(r && r.ring)} 框住頂欄「${r && r.ttx}」${J(r && r.tt)} ${inR}`);
    } catch (e) { record('F4', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---- K1–K6 整包輪流 ----
  const bag10 = n => `(run) => { const C = window.DipLabContent, ids = Object.keys(C.cards).filter(id => !C.cards[id].tier && !run.bag.includes(id)); let k = 5; while (run.bag.length < ${n}) { run.bag.push(ids[k]); k += 37; } run.bag = run.bag.slice(0, ${n}); }`;
  const deckNow = page => page.evaluate(() => { const d = window.__lab.rawDuel(), v = window.DipLabDuel.api().view(), P = document.querySelector('.dl .v9pl:not([hidden])'), R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
    return { n: v.n, deck: d.deck === true, hand: d.p.hand.map(c => c.id), draw: d.p.draw.map(c => c.id), pool: v.pool, pl: P && { r: R(P), cls: P.className, n: P.querySelector('.n').textContent, lb: P.querySelector('.lb').textContent, aria: P.getAttribute('aria-label'), fs: [...P.querySelectorAll('.n,.lb')].map(e => parseFloat(getComputedStyle(e).fontSize)) },
      tiles: [...document.querySelectorAll('.dl .hand .tile')].map(t => ({ i: t.dataset.i, r: R(t), vis: getComputedStyle(t).visibility, z: t.style.zIndex })), ghost: document.querySelectorAll('.dl .v9pg').length, wait: document.querySelectorAll('.dl .v9pw').length, over: d.over }; });
  const apart = (a, b) => a.r <= b.l + 1 || b.r <= a.l + 1 || a.b <= b.t + 1 || b.b <= a.t + 1;
  const plOk = s => !!s.pl && s.pl.lb === '背包' && s.pl.n === String(s.pool) && new RegExp(`^背包還有 ${s.pool} 張(，點了看還有哪些)?$`).test(s.pl.aria) && s.pl.fs.every(x => x >= 12) && s.tiles.every(t => apart(t.r, s.pl.r));
  if (want('K1')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 8, hp: 60, maxHp: 60, atk: 2, def: 6 }, { patch: bag10(10), q: Q(''), settle: 1500 });
      await page.evaluate(() => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; window.DipLabDuel.api().rerender(); });
      const s0 = await deckNow(page), bag = s0.hand.concat(s0.draw).sort().join('|'); let bad = [], seen = new Set(s0.hand), counts = [];
      if (!(s0.deck && s0.hand.length === 5 && s0.draw.length === 5 && s0.pool === 5 && plOk(s0))) bad.push(['開打', s0.pool, s0.pl]);
      for (let k = 0; k < 3; k++) {
        const a = await deckNow(page), i = [2, 0, 4][k];
        await tapAt(page, `.dl .hand .tile[data-i="${i}"] .cvw`); await page.waitForSelector('.dl.v9open .v9o .v9go', { timeout: 4000 }); await sleep(520);
        const hid = await page.evaluate(() => { const p = document.querySelector('.dl .v9pl'); return p ? getComputedStyle(p).visibility : null; });
        await page.evaluate(() => { const L = window.__pl = [], t0 = performance.now(); const tick = () => { const n = document.querySelector('.dl .v9pl .n'), g = document.querySelector('.dl .v9pg'), x = (n ? n.textContent : '-') + (g ? 'g' : ''); if (L[L.length - 1] !== x) L.push(x); if (performance.now() - t0 < 12000) requestAnimationFrame(tick); }; tick(); });
        await tapAt(page, '.dl .v9o .v9go');
        const n0 = a.n; await page.waitForFunction(n => { const A = window.DipLabDuel.api(); if (A.view().n > n && !document.querySelector('.dl .v9pg') && !document.querySelector('.dl .v9pw') && document.querySelector('.dl[data-phase=choose]')) return true; const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); return false; }, n0, { timeout: 20000, polling: 120 });
        await sleep(700);
        const b = await deckNow(page); b.hand.forEach(x => seen.add(x)); counts.push((await page.evaluate(() => window.__pl)).join('>'));
        if (!(b.hand[i] === a.draw[0] && a.hand.every((x, j) => j === i || b.hand[j] === x) && b.draw[b.draw.length - 1] === a.hand[i] && b.pool === 5 && plOk(b) && !b.ghost && !b.wait && b.tiles.every(t => t.vis === 'visible' && t.z !== '60') && hid === 'hidden' && b.hand.concat(b.draw).sort().join('|') === bag)) bad.push([k + 1, i, b.pool, b.ghost, b.wait, hid, b.pl && b.pl.n]);
        if (!/5g?>6(g)?>5$/.test(counts[k].replace(/5g>5>6/, '5g>6'))) bad.push(['張數', counts[k]]);
      }
      const sc = await noScroll(page); await shot(page, 'k1');
      record('K1', size, ok && !bad.length && seen.size === 8 && scrollOk(sc) && !errs(page).length, `10 張：台上 ${s0.hand.length}、卡池 ${s0.pool}；三手後上過台 ${seen.size} 張；換手的張數 ${counts.join('｜')}；不對 ${J(bad.slice(0, 3))}；捲 ${J(sc)}`);
    } catch (e) { record('K1', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('K2')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 8, hp: 60, maxHp: 60, def: 6 }, { patch: bag10(10), q: Q(''), settle: 1500 });
      await page.evaluate(() => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; window.DipLabDuel.api().rerender(); });
      const turn = async i => { await tapAt(page, `.dl .hand .tile[data-i="${i}"] .cvw`); await page.waitForSelector('.dl.v9open .v9o .v9go', { timeout: 4000 }); await sleep(320); await tapAt(page, '.dl .v9o .v9go');
        return page.waitForFunction(() => { if (document.querySelector('.dl .v9pg')) return true; const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); return false; }, null, { timeout: 15000, polling: 30 }).then(() => true, () => false); };
      const flew = await turn(1);
      const mid = await page.evaluate(() => { const t = document.querySelector('.dl .hand .tile[data-i="3"] .cvw'); window.DipLabDuel.api().open ? 0 : 0; t.click(); const n = document.querySelector('.dl .v9pl .n'); return { open: !!document.querySelector('.dl.v9open'), ghost: document.querySelectorAll('.dl .v9pg').length, wait: document.querySelectorAll('.dl .v9pw').length, n: n && n.textContent }; });
      await sleep(900); const after = await deckNow(page), openStill = await page.evaluate(() => !!document.querySelector('.dl.v9open .v9o:not([hidden]) .v9go'));
      const midOk = flew && !mid.ghost && !mid.wait && !after.ghost && after.pool === 5 && after.pl && after.pl.n === '5' && (mid.open ? openStill : true);
      // 收起來、再打一手：照常飛、照常收
      let fly = null;
      if (openStill) { await tapAt(page, '.dl .v9o .v9go');
        // 抽上來的那張經過別張上面時不擋點擊：停在每一格，疊到的地方點下去都是底下那張
        fly = await page.evaluate(async () => { const t0 = performance.now(); let t = null, seen = 0, hit = 0;
          while (performance.now() - t0 < 15000 && !(t = document.querySelector('.dl .tile.v9pf'))) { const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); await new Promise(r => requestAnimationFrame(r)); }
          const an = t && t.getAnimations()[0]; if (!an) return null; an.pause();
          for (let ms = 0; ms <= 270; ms += 15) { an.currentTime = ms; const b = t.getBoundingClientRect();
            for (const x of document.querySelectorAll('.dl .hand .tile')) { if (x === t) continue; const r = x.getBoundingClientRect(), l = Math.max(b.left, r.left), q = Math.min(b.right, r.right), u = Math.max(b.top, r.top), d = Math.min(b.bottom, r.bottom); if (q - l < 6 || d - u < 6) continue; seen++; const e = document.elementFromPoint((l + q) / 2, (u + d) / 2); if (e && e.closest('.tile') === t) hit++; } }
          an.currentTime = 0; an.play(); return { seen, hit }; });
        await page.waitForFunction(n => { const A = window.DipLabDuel.api(); if (A.view().n > n && !document.querySelector('.dl .v9pg') && !document.querySelector('.dl .v9pw')) return true; const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); return false; }, after.n, { timeout: 20000, polling: 120 }); await sleep(600); }
      const end = await deckNow(page), endOk = (!openStill || (fly && fly.seen > 0 && fly.hit === 0)) && end.pool === 5 && plOk(end) && !end.ghost && end.tiles.every(t => t.vis === 'visible');
      // 減少動態：不飛，直接換好
      await page.emulateMedia({ reducedMotion: 'reduce' }); const a = await deckNow(page); let g = 0;
      await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await page.waitForSelector('.dl.v9open .v9o .v9go', { timeout: 4000 }); await sleep(200); await page.evaluate(() => { window.__g = 0; const t = () => { window.__g += document.querySelectorAll('.dl .v9pg').length; requestAnimationFrame(t); }; t(); });
      await tapAt(page, '.dl .v9o .v9go'); await page.waitForFunction(n => { const A = window.DipLabDuel.api(); if (A.view().n > n || A.view().over) return true; const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); return false; }, a.n, { timeout: 20000, polling: 100 }); await sleep(400);
      g = await page.evaluate(() => window.__g); const r = await deckNow(page), rmOk = g === 0 && r.hand[0] === a.draw[0] && (r.over || plOk(r));
      record('K2', size, ok && midOk && endOk && rmOk && !errs(page).length, `飛到一半點另一張：打開 ${mid.open}、飛的留下 ${mid.ghost}／${mid.wait}、張數 ${mid.n}→${after.pl && after.pl.n} ${midOk}；再打一手 ${endOk}（飛過別張 ${fly && fly.seen} 處、擋到點擊 ${fly && fly.hit}）；減少動態：飛的 ${g} 格、直接換好 ${rmOk}`);
    } catch (e) { record('K2', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('K3')) {
    const out = [], bad = [];
    for (const [n, plus] of [[5, 0], [12, 1], [12, 2]]) {
      const { ctx, page } = await fresh();
      try {
        const ok = await toDuel(page, { pos: 8 }, { patch: bag10(n).replace(/\}$/, ` if (${plus}) run.handPlus = ${plus}; }`) }), s = await deckNow(page), sc = await noScroll(page), hr = await page.evaluate(() => { const b = document.querySelector('.dl .hand').getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; });
        const good = ok && s.hand.length === 5 + plus && s.pool === n - 5 - plus && plOk(s) && scrollOk(sc) && s.pl.r.t >= hr.t - 1 && s.pl.r.r <= hr.r + 1 && (n > 5 || /\bnone\b/.test(s.pl.cls)) && !errs(page).length;
        out.push(`${n} 張／台上 ${s.hand.length}：卡池 ${s.pool}（${s.pl && (/\bsm\b/.test(s.pl.cls) ? '一小條' : Math.round(s.pl.r.w) + ' px')}）`); if (!good) bad.push([n, plus, s.pool, s.pl, sc]);
      } catch (e) { bad.push([n, plus, e.message]); }
      await ctx.close();
    }
    record('K3', size, !bad.length, `${out.join('；')}；不對 ${J(bad.slice(0, 2))}`);
  }
  if (want('K4')) {
    const { ctx, page } = await fresh();
    try {
      await toDuel(page, { pos: 9, hp: 60, maxHp: 60, atk: 9, cond: false }, { patch: bag10(12), noGo: true }); const ban = /挑五張|這一輪上場|就這五張|休息|替補/;
      const night = await page.evaluate(() => document.getElementById('panel').innerText); await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(600);
      const table = await page.evaluate(() => document.querySelector('.dl').innerText); await jsClick(page, '#top [data-a=help]'); await page.waitForSelector('.lb-help', { timeout: 5000 }); await sleep(400);
      const r = await page.evaluate(() => { const m = document.querySelector('.lb-help'), mo = m.closest('.lb-modal'), C = window.DipLabContent; const T = k => (m.querySelector('.rx12 [data-rx=' + k + ']') || {}).textContent || ''; return { rlu: T('deck') + '｜' + T('wear'), want: '台上' + C.v9.duel.ui.deckRule + '｜聽膩' + C.v9.duel.ui.deckWear, all: m.innerText, sc: mo.scrollHeight - mo.clientHeight }; });
      await page.evaluate(() => { const x = document.querySelector('.lb-modal [data-x]'); if (x) x.click(); }); await sleep(300);
      // 打完第 10 位、換輪到第 11 位：一路照「幫我挑」走完領獎與市集，不會停在挑五張
      const w10 = await page.evaluate(async () => { const E = window.DipLabEngine, C = window.DipLabContent, r = JSON.parse(JSON.stringify(window.__lab.run)); E.jumpTo(r, C, 10); E.startFight(r, C, {}); let k = 0; while (!r.duel.over && k++ < 6) E.resolveTurn(r.duel, E.legalActions(r.duel)[0], { debugOutcome: { kind: 'counter', toE: 99, toP: 0 } }); E.finishFight(r, C); const T = []; for (let g = 0; g < 60 && (r.pending || r.pos === 10); g++) { const st = E.nextStep(r), ch = r.pending ? (st === 'level' || st === 'retry' ? E.runPolicy(r, C) : E.cPolicy(r, C, {})) : null; if (!ch) break; T.push(ch.type + (ch.act ? ':' + ch.act : '')); if (!E.choose(r, C, ch).ok) break; } return { pos: r.pos, step: E.nextStep(r), T, due: 'lineupDue' in r }; });
      const ruleOk = r.rlu === r.want && r.sc <= 1;
      record('K4', size, ruleOk && !ban.test(night) && !ban.test(table) && !ban.test(r.all) && w10.pos === 11 && w10.step === 'fight' && !w10.due && !w10.T.some(t => /lineup|bench/.test(t)) && !errs(page).length, `規則卡「${r.rlu}」捲 ${r.sc}；來客畫面／牌桌／規則卡沒有挑五張、休息、替補 ${!ban.test(night)}／${!ban.test(table)}／${!ban.test(r.all)}；第 10→${w10.pos} 位：${w10.T.join('、')} → ${w10.step}`);
    } catch (e) { record('K4', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('K5')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 8 }, { patch: `(run) => { const C = window.DipLabContent, E = window.DipLabEngine; (${bag10(11)})(run); const v9 = JSON.parse(JSON.stringify(C.v9)); delete v9.duel.rules.deck; const K = Object.assign({}, C, { v9 }), o = E.newRun(K, { seedKey: run.seedKey, runNo: run.runNo, ace: run.ace, prologue: false }); o.bag = run.bag.slice(); o.shop.bargainPicked = true; E.jumpTo(o, K, 8); if (o.lineupDue) E.choose(o, K, E.runPolicy(o, K)); window.__old = 0; Object.keys(run).forEach(k => delete run[k]); Object.assign(run, o); sessionStorage.setItem('k5', JSON.stringify([o.lineup && o.lineup.length, !!(o.v7.rules.b2 && o.v7.rules.b3), 'deck' in o.v9.duel.rules, o.bag.slice().sort().join('|')])); }` });
      const was = await page.evaluate(() => JSON.parse(sessionStorage.getItem('k5'))), s = await deckNow(page), run = await page.evaluate(() => { const r = window.__lab.run; return { lu: 'lineup' in r || 'lineupDue' in r, b: !!(r.v7.rules.b2 || r.v7.rules.b3), deck: r.v9.duel.rules.deck, bag: r.bag.slice().sort().join('|') }; });
      record('K5', size, ok && was[0] === 5 && was[1] && !was[2] && s.deck && s.pool === 6 && plOk(s) && !run.lu && !run.b && run.deck === true && run.bag === was[3] && !errs(page).length, `存檔原本挑好 ${was[0]} 張、有休息 ${was[1]} → 讀進來：卡池 ${s.pool}、挑五張的欄位 ${run.lu}、休息 ${run.b}、包包一樣 ${run.bag === was[3]}`);
    } catch (e) { record('K5', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('K6') && (w === 390 || process.env.V9D_ALL)) {
    const { ctx, page } = await fresh();
    try {
      const who = 'akai';
      await toDuel(page, { pos: 6, hp: 60, maxHp: 60, atk: 2, def: 6, seen: Object.assign(seenAll(), { crowdIntro: true, expertIntro: true }) }, { q: Q('&fast=1&crowd=1'), noGo: true, patch: bag10(9) });
      await page.evaluate(a => { const c = window.__lab.crowd; c.close(); c.freezeAt([]); c.spawn(a, 'c-elec', { ms: 120000 }); }, who); await sleep(600);
      await page.evaluate(a => window.__lab.crowd.enc(a), who); let sheet = false;
      for (let k = 0; k < 4 && !sheet; k++) { let slot = null; const t0 = Date.now();
        while (Date.now() - t0 < 20000 && !slot) { slot = await page.evaluate(a => { const s = window.__lab.crowd.enc(); if (!(s && s.ui && s.ui.phase === 'roam' && s.ui.who === a)) return null; const x = window.__lab.crowd.state().slots.find(x => x.on && x.who === a && !x.hidden && x.phase === 'stay' && !x.walking && x.y >= 150); return x ? x.slot : null; }, who); if (!slot) await sleep(150); }
        if (!slot) break; await tapHot(page, `h => h.id === 'cw-${slot}'`); sheet = await page.waitForSelector('.lb-sheet.float.enc', { timeout: 3000 }).then(() => true, () => false); }
      await sleep(500); const yes = sheet && await tapReady(page, '.lb-sheet.float.enc [data-a=encYes]'), dOk = await duelReady(page, 40000); await sleep(1500);
      const sp = () => page.evaluate(() => { const d = window.DipLabDuel.api().duel(), v = window.DipLabDuel.api().view(); return { deck: d && d.deck, hand: v.hand.map(c => c.id), pool: v.pool, n: v.n, over: v.over, pl: !!document.querySelector('.dl .v9pl'), top: d && d.p.draw[0] && d.p.draw[0].id, luTag: document.querySelector('.dl').innerText.match(/休息|替補/) }; });
      const a = await sp(), rs = await page.evaluate(() => { const A = window.DipLabDuel.api(), x = window.DipLabEngine.legalActions(A.duel()).find(q => !q.ace && !q.apex); A.play(x); return x; });
      await page.waitForFunction(n => { const v = window.DipLabDuel.api().view(); if (v.n > n || v.over) return true; const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); return false; }, a.n, { timeout: 25000, polling: 120 }); await sleep(600);
      const b = await sp(), turn = b.over || (b.hand[rs.i] === a.top && b.hand.every((x, i) => i === rs.i || x === a.hand[i]));
      await shot(page, 'k6-spar'); await page.goto('about:blank');
      const p2 = await newPage(browser, w, h, { v9: '0' }); await toDuel(p2.page, { pos: 8, v9: '0' }, { q: Q('&fast=1&v9=0'), noGo: true, patch: bag10(10) }); const old = await p2.page.evaluate(() => ({ row: /這一輪上場/.test(document.getElementById('panel').innerText) || !!document.querySelector('.lb-sheet.lineup'), lu: Array.isArray(window.__lab.run.lineupFresh) })); await p2.ctx.close();
      record('K6', size, !!yes && dOk && a.deck === true && a.hand.length === 5 && a.pool === 4 && !a.pl && !a.luTag && turn && old.row && old.lu && !errs(page).length, `切磋：台上 ${a.hand.length}、卡池 ${a.pool}（舊牌桌不畫那一疊 ${!a.pl}）、出掉的那格換成卡池頂 ${turn}；?v9=0：照舊有「這一輪上場」 ${old.row}`);
    } catch (e) { record('K6', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('K7')) {
    const { ctx, page } = await fresh();
    try {
      await openTitle(page, Q('&fast=1&try=1')); await page.waitForSelector('.lb-try-chip', { timeout: 8000 });
      await tapReady(page, '.lb-try-chip'); await page.waitForSelector('.lb-try [data-t=v7_deck]', { timeout: 5000 }); await sleep(300);
      const P = await page.evaluate(() => { const U = window.DipLabContent.v9.duel.ui, bs = [...document.querySelectorAll('.lb-try [data-t]')].filter(b => !b.classList.contains('x')), b = bs.find(x => x.dataset.t === 'v7_deck'), r = b.getBoundingClientRect(), sub = b.querySelector('.sub');
        let sc = b.previousElementSibling; while (sc && !sc.classList.contains('sec')) sc = sc.previousElementSibling; b.scrollIntoView({ block: 'center' });   // 最上面是最近改的（v15 結算三顆、片況……），「輪流上場」排在後面
        return { first: b.dataset.t, top: bs.slice(0, 5).map(x => x.dataset.t).join(), tx: b.firstChild.textContent === U.tryDeck && sub.textContent === U.tryDeckSub, sec: !!sc && sc.textContent === U.trySec && sc.nextElementSibling === b, h: r.height, fs: parseFloat(getComputedStyle(sub).fontSize), ow: b.scrollWidth - b.clientWidth, no: ['v7_lu', 'v7_rest'].filter(k => bs.some(x => x.dataset.t === k)), back: window.DipLabCond && window.DipLabCond.live() ? !document.querySelector('.lb-try [data-t=back]') : (document.querySelector('.lb-try [data-t=back] .sub') || {}).textContent === U.tryBack.replace('{n}', window.DipLabContent.v9.duel.deck.back) }; });
      await sleep(250); await shot(page, 'k7-try');
      const tapped = await tapReady(page, '.lb-try [data-t=v7_deck]'), dOk = await duelReady(page, 40000); await sleep(900);
      const s = await deckNow(page), sc = await noScroll(page);
      record('K7', size, P.top === 'tut10,gift5,s15:give,all30,tal18' && P.first === 'v7_deck' && P.tx && P.sec && P.h >= 44 && P.fs >= 11 && P.ow <= 1 && !P.no.length && P.back && tapped && dOk && s.deck && s.hand.length === 5 && s.pool === 5 && plOk(s) && scrollOk(sc) && !errs(page).length,
        `由上往下 ${P.top}（最上面是名盤那一段）；輪流上場那段第一顆 ${P.first}（字對 ${P.tx}、高 ${Math.round(P.h)}）、挑五張與休息那兩顆還在 ${J(P.no)}、「換輪回耐聽」那顆（片況的一趟收掉）對 ${P.back}；按下去 ${dOk}：台上 ${s.hand.length}、卡池 ${s.pool}；捲 ${J(sc)}`);
    } catch (e) { record('K7', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('K8')) {
    const out = [], bad = [];
    for (const many of [1, 4]) {
      const { ctx, page } = await fresh();
      try {
        const ok = await toDuel(page, { pos: 8, hp: 60, maxHp: 60, atk: 2, def: 6, cond: false }, { patch: bag10(9).replace(/\}$/, ` run.wear = {}; run.bag.forEach(id => { run.wear[id] = { g: ${many > 1 ? 4 : 0}, n: 0 }; }); }`) });
        if (many === 1) await page.evaluate(() => { const r = window.__lab.run; r.wear[r.duel.p.hand[0].id] = { g: 4, n: 0 }; r.duel.e.hp = 1; });   // 只有台上第一張快膩：下面固定先出它
        else await page.evaluate(() => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; window.DipLabDuel.api().rerender(); });               // 前四手打不倒、第五手起剩 1＝一場膩好幾張
        for (let k = 0; k < 7; k++) { const over = await page.evaluate(i => { const A = window.DipLabDuel.api(); if (!A || A.view().over) return true; if (A.view().n >= 5) { const d = A.duel(); d.e.hp = 1; } const L = window.DipLabEngine.legalActions(A.duel()).filter(a => !a.ace && !a.apex); A.play(L.find(a => a.i === i) || L[0]); return false; }, k % 5); if (over) break;
          await page.waitForFunction(n => { const A = window.DipLabDuel.api(); if (!A || A.view().n > n || A.view().over) return true; const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); return false; }, k + 1, { timeout: 20000, polling: 80 }).catch(() => {}); await sleep(250); }
        await page.evaluate(() => { const t = setInterval(() => { const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); if (window.__lab.screen() === 'reward') clearInterval(t); }, 200); });
        await waitScreen(page, 'reward', 60000); await lootReady(page, 15000); await sleep(500);
        const r = await page.evaluate(() => { const C = window.DipLabContent, U = C.v9.duel.ui, EU = ((C.flow || {}).ui || {}).end, p = window.__lab.run.pending, e = document.querySelector('.lb-sheet.reward .lb-worn'), w = (p && p.worn) || [], short = !!(e && e.classList.contains('s')), full = e ? (short ? e.getAttribute('aria-label') : e.textContent) : '';
          const alb = w.map(x => C.cards[x.id].album), n = w.length ? w[0].n : 0, same = w.every(x => x.n === n), want = !w.length ? null : (w.length > 2 ? U.deckGotN.replace('{album}', alb[0]).replace('{k}', w.length).replace('{n}', n) : '《' + alb.join('》《') + '》聽膩了（−' + n + '）');
          const cs = e && getComputedStyle(e), lh = e ? parseFloat(cs.lineHeight) : 1; return { n: w.length, same, tx: e ? e.textContent : '', ok: !!want && full === want + U.deckGot && (!short || [want, w.length === 1 && EU ? EU.wornOne.replace('{album}', alb[0]) : want, EU ? EU.wornN.replace('{k}', w.length) : want].includes(e.textContent)), fs: e ? parseFloat(cs.fontSize) : 0, lines: e ? Math.round(e.getBoundingClientRect().height / lh) : 0 }; });
        const sc = await noScroll(page); await shot(page, 'k8-worn' + many);
        out.push(`膩 ${r.n} 張「${r.tx.slice(0, 60)}」${r.fs}px ${r.lines} 行`); if (!(ok && (many === 1 ? r.n === 1 : r.n > 2) && r.same && r.ok && r.fs >= 12 && r.lines <= 2 && scrollOk(sc) && !errs(page).length)) bad.push([many, r, sc]);
      } catch (e) { bad.push([many, 'exception ' + e.message.slice(0, 200)]); }
      await ctx.close();
    }
    record('K8', size, !bad.length, `${out.join('；')}；不對 ${J(bad)}`);
  }
  // ---- N1–N4 換花樣＋不限手數（店主 2026-12-22；content duel.rules.mix／noCap；dev/v9/build/RULINGS.md 28 起） ----
  const topTx = page => page.evaluate(() => { const e = document.querySelector('#top .tt small, .lb-top .tt small'), a = document.querySelector('#top .tt, .lb-top .tt'); return { s: e ? e.textContent : '', all: a ? a.textContent : '' }; });
  // 直接出一手（act；沒給＝第一張不是王牌的），等停住；回停住那一刻的字
  const playHold = (page, act) => page.evaluate(async act => {
    const A = () => window.DipLabDuel.api(), a = A(), x = act || window.DipLabEngine.legalActions(a.duel()).find(q => !q.ace && !q.apex); a.play({ i: x.i, attr: x.attr });
    const t0 = performance.now(); while (performance.now() - t0 < 12000 && !(A() && A().waiting())) await new Promise(r => setTimeout(r, 30)); await new Promise(r => setTimeout(r, 260));
    const c = document.querySelector('.dl .callout'), l3 = c && c.querySelector('.l3'), L = a.duel().log.slice(-1)[0], cs = l3 && getComputedStyle(l3);
    return { wait: !!(A() && A().waiting()), n: L.n, trick: L.trick || null, bluff: !!L.bluff, beat: window.DipLabEngine.beats(L.pAttr, L.eAttr), e: L.eAttr, hint: L.hint || null, gap: L.blocked === 'gap' ? Math.abs((L.eStar | 0) - (L.pStar | 0)) : 0, U: window.DipLabContent.v9.duel.ui, tx: l3 && !l3.hidden ? l3.textContent : '', fs: cs ? parseFloat(cs.fontSize) : 0, col: cs ? cs.color : '',
      lines: l3 && l3.textContent ? Math.round(l3.getBoundingClientRect().height / parseFloat(cs.lineHeight)) : 0, cut: l3 ? l3.scrollWidth - l3.clientWidth : 0, T: window.DipLabContent.duelText }; }, act || null);
  const nextHand = async (page, n) => { await sleep(560); return page.waitForFunction(n => { const A = window.DipLabDuel.api(); if (!A || A.view().over || (A.view().n > n && document.querySelector('.dl[data-phase=choose]'))) return true; const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); return false; }, n, { timeout: 15000, polling: 60 }).then(() => true, () => false); };
  if (want('N1')) {   // 兩種騙法、看穿與沒看穿：各一句，一行放得下；頂欄每一手都是「第 n 手」；紀錄面板那一手也是同一句
    const { ctx, page } = await fresh();
    try {
      await openTitle(page, Q('&fast=1'));
      const F = await page.evaluate(() => { const E = window.DipLabEngine, C = window.DipLabContent; let best = null;   // 找一場：前七手裡四種都出現（每一手挑能湊出還沒看過的那一種的牌）
        for (let s = 0; s < 400 && !(best && best.k === 4 && best.n <= 6); s++) for (const pos of [3, 4]) { const r = E.newRun(C, { seedKey: 'n1-' + s, runNo: 2, ace: 'hall', prologue: false, relics: [], v7: true, v9: true }), ch = E.bargainPolicy(r, C); if (ch) E.choose(r, C, ch); E.jumpTo(r, C, pos); const f = E.startFight(r, C, {}); if (!f) continue;
          const d = f.duel, U = new Set(), acts = []; d.e.hp = d.e.max = d.p.hp = d.p.max = 90;
          for (let k = 0; k < 7; k++) { const L = E.legalActions(d).filter(q => !q.ace && !q.apex), P = d.log[k - 1], pl = d.plan, tk = !P || pl.attr === pl.hint.attr ? null : pl.hint.attr === P.eAttr ? 'switch' : pl.attr === P.eAttr ? 'again' : null, a = (tk && L.find(q => !U.has(tk + E.beats(q.attr, pl.attr)))) || L[0]; acts.push({ i: a.i, attr: a.attr });
            E.resolveTurn(d, a); const l = d.log[k]; if (l.trick) U.add(l.trick + E.beats(l.pAttr, l.eAttr)); if (!best || U.size > best.k || (U.size === best.k && k + 1 < best.n)) best = { k: U.size, n: k + 1, pos, sk: 'n1-' + s, acts: acts.slice() }; } } return best; });
      const ok = await toDuel(page, { pos: F.pos, seedKey: F.sk, autoNext: false }, { q: Q('') }); await page.evaluate(() => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = d.p.hp = d.p.max = 90; window.DipLabDuel.api().rerender(); });
      const bad = [], got = {}, rows = [];
      for (let k = 1; k <= F.n; k++) {
        const t = await topTx(page), h = await playHold(page, F.acts[k - 1]); rows.push(h.tx); if (!t.s.startsWith(`第 ${k} 手`) || /／/.test(t.all)) bad.push([k, t]);
        const key = h.trick ? (h.beat ? 'saw' : 'bluff') + (h.trick === 'switch' ? 'Switch' : 'Again') : null;
        // v12 D-4：「還是出」會讀成他照說的出 → 說要換、其實還是那一種的那一手寫「他說冷門，出的是經典」；猜對了可是他高你 2 星以上＝sawGap（可以折成兩行，不是橘字）
        if (key) { const miss = h.beat && h.gap > 0, w0 = (miss ? h.U.sawGap.replace('{n}', h.gap) : /Again$/.test(key) ? h.U[h.beat ? 'sawSaid' : 'bluffSaid'].replace('{hint}', ZH[h.hint]) : h.T[key]).replace('{e}', ZH[h.e]); if (!got[key]) await shot(page, 'n1-' + key); got[key] = h.tx; if (h.tx !== w0 || h.lines > (miss ? 2 : 1) || h.cut > 0 || h.fs < 13 || (h.beat ? h.col === ORG : h.col !== ORG)) bad.push([k, key, h.tx, w0, h.lines, h.cut, h.col]); }
        else if (h.bluff ? !h.tx : /換成|他說|還是出/.test(h.tx)) bad.push([k, h.tx]);
        if (!h.wait) bad.push([k, 'wait']); if (!(await nextHand(page, k))) bad.push([k, 'next']);
      }
      // 這場紀錄：列表每列標「被唬／看穿」；點進去那一手的詳情寫的是同一句、標題沒有「／6」
      await page.evaluate(() => window.DipLabDuel.api().recap('list')); await sleep(400); await shot(page, 'n1-recap');
      const rc = await page.evaluate(async () => { const A = window.DipLabDuel.api(), p = () => document.querySelector('.dl .dl-rc'), list = [...p().querySelectorAll('.rc-row')].map(r => (r.querySelector('.tg:not(.enc)') || {}).textContent || ''), tx = [p().innerText], h = [];
        for (let k = 1; k <= list.length; k++) { A.recap('hand', k); await new Promise(r => setTimeout(r, 60)); tx.push(p().innerText); h.push([...p().querySelectorAll('.rc-res .v1')].map(e => e.textContent).join('｜')); } return { list, h, six: tx.some(t => /／6/.test(t)), ttl: (p().querySelector('.rc-t') || {}).textContent }; });
      await shot(page, 'n1-recap-hand'); const rcOk = !!rc && rc.list.length === F.n && !rc.six && rows.every((t, i) => (t ? rc.h[i].includes(t) && rc.list[i] === (/^你(看穿|猜對)/.test(t) ? '看穿' : '被唬') : !rc.list[i]));
      const sc = await noScroll(page); record('N1', size, ok && F.k === 4 && Object.keys(got).length === 4 && !bad.length && rcOk && scrollOk(sc) && !errs(page).length, `${F.sk} 第 ${F.pos} 位 ${F.n} 手：${J(got)}；紀錄 ${rcOk}${rcOk ? '' : ' ' + J([rc, rows])}；不對 ${J(bad.slice(0, 4))}；捲 ${J(sc)}`);
    } catch (e) { record('N1', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('N2')) {   // 打超過六手：第 6 手沒有「剩最後一手」的小提示、第 9 手照打、打到聲望歸零才結束；紀錄 9 列以上捲得到、標題沒有「／6」；領獎他出過的唱片一張不重複、放得下
    const { ctx, page } = await fresh();
    try {
      const seen = seenAll(); delete seen.tip_rounds; const ok = await toDuel(page, { pos: 7, seen, hp: 90, maxHp: 90, atk: 0, def: 9 });
      await page.evaluate(() => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 400; d.p.hp = d.p.max = 400; window.DipLabDuel.api().rerender(); window.__tip = 0; setInterval(() => { const t = document.querySelector('.tut-tip'); if (t && !t.hidden) window.__tip++; }, 40); });
      const tops = [], bad = [];
      for (let k = 1; k <= 24; k++) { tops.push((await topTx(page)).s); if (k === 11) await page.evaluate(() => { const d = window.__lab.rawDuel(); d.e.hp = 1; d.p.hp = 400; });
        await page.evaluate(() => { const a = window.DipLabDuel.api(), E = window.DipLabEngine, d = a.duel(), L = E.legalActions(d).filter(q => !q.ace && !q.apex); a.play(L.find(q => E.beats(q.attr, d.plan.attr) && d.p.hand[q.i][q.attr] >= d.e.hand[d.plan.idx][d.plan.attr] - 1) || L[0]); });
        await nextHand(page, k); if (await page.evaluate(() => !!window.__lab.rawDuel().over)) break; }
      const mid = await page.evaluate(() => { const d = window.__lab.rawDuel(); return { n: d.log.length, over: d.over, tip: window.__tip, uniq: new Set(d.log.filter(l => !l.eAce).map(l => l.eId)).size, met: window.DipLabEngine.metOf(d).length }; });
      if (!tops.every((t, i) => t.startsWith(`第 ${i + 1} 手`) && !/／/.test(t)) || tops.length < 11) bad.push(tops.join('｜')); if (!mid.over || mid.over.by !== 'hp' || mid.n < 11 || mid.tip) bad.push(mid);
      await page.evaluate(() => { const t = setInterval(() => { const c = document.querySelector('.dl .callout.wait'); if (c) c.click(); if (window.__lab.screen() === 'reward') clearInterval(t); }, 200); });
      await waitScreen(page, 'reward', 60000); await lootReady(page, 15000); await sleep(600);
      const lt = await page.evaluate(() => { const p = window.__lab.run.pending || {}, ids = p.cards || [], els = [...document.querySelectorAll('#panel .lb-sheet.reward .lt-c, #panel .lb-sheet.reward [data-loot]')], R = els.map(e => e.getBoundingClientRect()); return { type: p.type || null, kind: p.kind || null, n: ids.length, uniq: new Set(ids).size, from: ids.filter(id => window.__lab.run.duel && window.__lab.run.duel.log.some(l => l.eId === id)).length, els: els.length, vis: R.every(b => b.width > 20 && b.top >= 0 && b.bottom <= innerHeight + 1) }; });
      const sc = await noScroll(page); await shot(page, 'n2-loot'); if (!(lt.els >= 1 && lt.vis && lt.n === lt.uniq)) bad.push(lt);
      await jsClick(page, '#top [data-a=recap]'); await page.waitForSelector('.dl-rc', { timeout: 4000 }).catch(() => {}); await sleep(500);
      const rc = await page.evaluate(() => { const p = document.querySelector('.dl-rc'), l = p && p.querySelector('.rc-list'); if (!l) return null; const li = [...l.children], b0 = l.getBoundingClientRect(); let sc = l; while (sc && sc !== document.body && sc.scrollHeight <= sc.clientHeight + 1) sc = sc.parentElement; if (sc && sc !== document.body) sc.scrollTop = 99999; const last = li[li.length - 1].getBoundingClientRect(); return { rows: li.length, tx: p.innerText, reach: last.bottom <= innerHeight + 1 && last.top >= 0, w: b0.width, fs: Math.min(...[...l.querySelectorAll('*')].filter(e => e.children.length === 0 && e.textContent.trim()).map(e => parseFloat(getComputedStyle(e).fontSize))) }; });
      const red = await page.evaluate(() => [...document.querySelectorAll('.dl-rc .tg, .dl-rc .d')].filter(e => { const c = getComputedStyle(e); return c.color === 'rgb(193, 22, 40)' || c.backgroundColor === 'rgb(193, 22, 40)'; }).map(e => e.textContent).slice(0, 3));
      await shot(page, 'n2-recap'); if (red.length) bad.push(['紅字', red]); if (!(rc && rc.rows === mid.n && rc.reach && !/／6/.test(rc.tx) && rc.fs >= 12)) bad.push(rc && Object.assign({}, rc, { tx: rc.tx.slice(0, 120) }));
      record('N2', size, ok && !bad.length && scrollOk(sc) && !errs(page).length, `打了 ${mid.n} 手（${mid.over && mid.over.by}）、小提示 ${mid.tip}；他出過 ${mid.uniq} 張、領獎 ${lt.els} 格；紀錄 ${rc && rc.rows} 列、捲得到最後一列 ${rc && rc.reach}；不對 ${J(bad).slice(0, 600)}；捲 ${J(sc)}`);
    } catch (e) { record('N2', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('N3')) {   // 規則卡最後一句：新的一趟＝打到聲望歸零；舊存檔打到一半（上線前開打的那一場）＝照舊「第 n／6 手」與原本那句、小提示照舊；下一場就是新的
    const { ctx, page } = await fresh();
    try {
      const rules = async () => { await jsClick(page, '#top [data-a=help]'); await page.waitForSelector('.lb-help', { timeout: 5000 }); await sleep(400); const r = await page.evaluate(() => { const m = document.querySelector('.lb-help'), mo = m.closest('.lb-modal'), L = [...m.querySelectorAll('ol.rl li')], E = window.DipLabContent.rules.end; return { n: L.length, last: L[L.length - 1].textContent, open: E.open, cap: E.cap, all: m.innerText, sc: mo.scrollHeight - mo.clientHeight }; }); await shot(page, 'n3-rules' + (r.last.includes(r.cap) ? '-old' : '')); await page.evaluate(() => { const x = document.querySelector('.lb-modal [data-x]'); if (x) x.click(); }); await sleep(300); return r; };
      const ok = await toDuel(page, { pos: 4 }), r1 = await rules(), good1 = r1.n === 6 && r1.last.endsWith(r1.open) && !/六手|6 手/.test(r1.all) && r1.sc <= 1;
      const ok2 = await toDuel(page, { pos: 4 }, { patch: `(run) => { const C = window.DipLabContent, E = window.DipLabEngine, v9 = JSON.parse(JSON.stringify(C.v9)); delete v9.duel.rules.mix; delete v9.duel.rules.noCap; delete v9.duel.mix; const K = Object.assign({}, C, { v9 }), o = E.newRun(K, { seedKey: run.seedKey, runNo: 2, ace: run.ace, prologue: false }); const ch = E.bargainPolicy(o, K); if (ch) E.choose(o, K, ch); E.jumpTo(o, K, 4); E.startFight(o, K, {}); o.duel.e.hp = o.duel.e.max = 90; o.duel.p.hp = o.duel.p.max = 90; E.resolveTurn(o.duel, E.legalActions(o.duel)[0]); for (const k of Object.keys(run)) delete run[k]; Object.assign(run, o); }`, q: Q('&fast=1') });
      const t2 = await topTx(page), r2 = await rules(), m2 = await page.evaluate(() => { const r = window.__lab.run, d = window.__lab.rawDuel(); return { run: !!r.v9.duel.rules.noCap && !!r.v9.duel.rules.mix, duel: 'noCap' in d || 'mix' in d, n: d.n }; }), good2 = /^第 2／6 手/.test(t2.s) && r2.last.endsWith(r2.cap) && r2.sc <= 1 && m2.run && !m2.duel;
      await page.evaluate(() => window.DipLabDuel.api().autoplay('novice')); await page.waitForFunction(() => { const d = window.__lab.rawDuel(); return !d || d.over || window.__lab.screen() !== 'duel'; }, null, { timeout: 60000 }).catch(() => {});
      const m3 = await page.evaluate(() => { const r = JSON.parse(JSON.stringify(window.__lab.run)), E = window.DipLabEngine, C = window.DipLabContent; const n = (window.__lab.rawDuel() || { log: [] }).log.length; r.duel = null; r.pending = null; r.over = null; E.jumpTo(r, C, 5); for (let g = 0; g < 9 && r.pending; g++) E.choose(r, C, E.cPolicy(r, C, {}) || E.runPolicy(r, C)); const f = E.startFight(r, C, {}); return { n, cap: f ? f.duel.noCap === true && !!f.duel.mix : null }; });
      record('N3', size, ok && ok2 && good1 && good2 && m3.cap === true && !errs(page).length, `新的一趟最後一句「${r1.last}」捲 ${r1.sc} ${good1}；舊存檔打到一半：頂欄「${t2.s}」、「${r2.last}」捲 ${r2.sc}、這一趟補上新規則 ${m2.run}、那一場沒動 ${!m2.duel} ${good2}；下一場是新規則 ${m3.cap}`);
    } catch (e) { record('N3', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
  if (want('N4')) for (const old of [false, true]) {   // 打中他：他那邊的「−n」整段動畫都沒有被盤面上緣切掉；拿牌王牌（Kollaps）：被拿掉的兩張封面蓋章看得到、字 12 級以上、是綠的，王牌那行小字不壓到提示字也不壓到手牌；都收得乾淨、不捲
    const { ctx, page } = await fresh();
    try {
      const K = 'einstürzende neubauten|kollaps', ok = await toDuel(page, { pos: 7, ace: 'heresy', aceId: K, ownAces: ['heresy'], ownIds: [K], hp: 40, maxHp: 40, seedKey: 'cut-1', autoNext: false }, { q: Q(''), old });
      await page.evaluate(() => { const D = document.querySelector('.dl'); window.__fl = []; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (!(n.classList && n.classList.contains('fl'))) return; const rec = { t: n.textContent, col: getComputedStyle(n).color, out: -99, mine: false }; window.__fl.push(rec);
        const tick = () => { if (!n.isConnected) return; const r = n.getBoundingClientRect(), b = D.getBoundingClientRect(), z = document.querySelector('.dl .dl-p').getBoundingClientRect(); rec.mine = r.top > z.top; if (+getComputedStyle(n).opacity > .3) rec.out = Math.max(rec.out, b.top - r.top, r.bottom - Math.min(b.bottom, innerHeight), b.left - r.left, r.right - b.right); requestAnimationFrame(tick); }; tick(); }))).observe(D, { subtree: true, childList: true }); });
      const p0 = await page.evaluate(() => { const v = window.DipLabDuel.api().view(); return v.pile + v.eHandN; });
      let fired, cutOk, say;
      if (!old) {   // v10（2026-12-22）：金底大字「拿走 2 張」蓋在提示那一條、收掉之後他那一排空出來的兩格放被拿走的那兩張封面、貼「拿走了」，留到這一手揭曉
        fired = await page.evaluate(() => window.DipLabDuel.api().fireApex()); await sleep(300); await page.waitForFunction(() => !document.querySelector('.a10cut'), null, { timeout: 8000, polling: 20 }); await sleep(250); await shot(page, 'n4-cut');   // v194：先演「甩出唱片」，演完才是金底大字
        const g = await page.evaluate(() => { const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, e = document.querySelector('.dl .a10ban'), D = R(document.querySelector('.dl')), on = !!e && !e.hidden, B = on ? R(e) : null, tb = on ? e.querySelector('b') : null, U = window.DipLabContent.v9.ace.ui; return { on, t: tb && tb.textContent, want: U.big.deckCut.replace('{n}', '2'), fs: tb ? parseFloat(getComputedStyle(tb).fontSize) : 0, in: !!B && B.l >= D.l && B.r <= D.r + .5 && B.t >= D.t && B.b <= innerHeight, over: on && [...document.querySelectorAll('.dl .hand .tile .cvw')].map(R).some(h => h.t < B.b - .5 && h.b > B.t + .5) }; });
        await page.waitForFunction(() => !window.DipLabDuel.api().busy(), null, { timeout: 8000 }).catch(() => {}); await sleep(500);
        await page.waitForFunction(() => [...document.querySelectorAll('.dl .v9s .bk.none.cutd img')].every(i => i.naturalWidth > 0), null, { timeout: 8000 }).catch(() => {}); await shot(page, 'n4-cut-after');   // 這裡一開場零秒就播王牌：他整副的封面每手開始就在抓（prefetchE），等圖到再看
        const c = await page.evaluate(() => { const v = window.DipLabDuel.api().view(), U = window.DipLabContent.v9.ace.ui, h = [...document.querySelectorAll('.dl .v9s .bk.none.cutd')]; return { n: h.length, im: h.every(e => { const i = e.querySelector('img'); return i ? i.naturalWidth > 0 : !!e.querySelector('.noimg, .cv'); }), tp: h.map(e => { const t = e.querySelector('.tape'); return [t.textContent, parseFloat(getComputedStyle(t).fontSize)]; }), want: U.cut, left: v.pile + v.eHandN, hand: v.eHandN, ids: (v.apex.cut || []).length, ban: document.querySelector('.dl .a10ban').hidden, fly: document.querySelectorAll('.dl .a10fly, .dl .cutfx').length }; });
        cutOk = fired && g.on && g.t === g.want && g.fs >= 20 && g.in && !g.over && c.n === 2 && c.im && c.tp.every(x => x[0] === c.want && x[1] >= 12) && c.left === p0 - 2 && c.hand === 1 && c.ids === 2 && c.ban && c.fly === 0;
        say = `播 Kollaps：大字「${g.t}」${g.fs} 級、壓到手牌 ${g.over}；${p0}→${c.left} 張、他手上剩 ${c.hand}、空出來的兩格 ${J(c.tp)}、收乾淨 ${c.ban && !c.fly}、封面圖到了 ${c.im}、整條 ${cutOk}`;
      } else {
        fired = await page.evaluate(() => window.DipLabDuel.api().fireApex()); await sleep(420); await shot(page, 'n4-cut');
        const c = await page.evaluate(() => { const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, hit = (a, b) => !!a && !!b && a.l < b.r - .5 && b.l < a.r - .5 && a.t < b.b - .5 && b.t < a.b - .5;
        const box = document.querySelector('.dl .cutfx'), f = document.querySelector('.dl .apxf'), tx = document.querySelector('.dl .hint .tx'), rg = document.createRange(); rg.selectNodeContents(tx); const D = R(document.querySelector('.dl')), tiles = [...document.querySelectorAll('.dl .hand .tile .cvw, .dl .hand .aceslot')].map(R), B = R(box), F = f && !f.hidden ? R(f) : null, v = window.DipLabDuel.api().view();
        return { cc: box ? box.querySelectorAll('.cc img, .cc .cv').length : 0, st: box ? [...box.querySelectorAll('.cc b')].map(e => [e.textContent, parseFloat(getComputedStyle(e).fontSize), getComputedStyle(e).color]) : [], inside: !!B && B.l >= D.l && B.r <= D.r + .5 && B.t >= D.t && B.b <= innerHeight, f: f && !f.hidden ? f.textContent : null, ffs: f ? parseFloat(getComputedStyle(f).fontSize) : 0, onTx: hit(F, rg.getBoundingClientRect ? (b => ({ l: b.left, t: b.top, r: b.right, b: b.bottom }))(rg.getBoundingClientRect()) : null), onHand: tiles.some(t => hit(F, t)), left: v.pile + v.eHandN, cut: (v.eCutIds || []).length, win: getComputedStyle(document.querySelector('.dl')).getPropertyValue('--v9win'), want: window.DipLabContent.assist.ui }; });
        await sleep(1900); const gone = await page.evaluate(() => ({ cut: document.querySelectorAll('.dl .cutfx').length, f: document.querySelector('.dl .apxf').hidden, fl: document.querySelectorAll('.dl .dl-fx .fl').length }));
        cutOk = fired && c.cc >= 2 && c.st.length === 2 && c.st.every(x => x[0] === c.want.cut && x[1] >= 12 && x[2] === 'rgb(46, 125, 82)') && c.inside && !!c.f && c.ffs >= 12 && !c.onTx && !c.onHand && c.left === p0 - 2 && c.cut === 2 && gone.cut === 0 && gone.f && gone.fl === 0;
        say = `改版前開打的那一場：拿牌 ${p0}→${c.left} 張、${J(c.st)}、小字「${c.f}」${c.ffs} 級壓到提示 ${c.onTx}／手牌 ${c.onHand}、收乾淨 ${J(gone)} ${cutOk}`;
      }
      let hits = 0;   // 打到他被扣一次為止（最多六手；每手挑剋得中的那張）
      for (let k = 1; k <= 6 && !hits; k++) { await page.evaluate(() => { const a = window.DipLabDuel.api(), E = window.DipLabEngine, d = a.duel(), L = E.legalActions(d).filter(q => !q.ace && !q.apex), P = d.plan; a.play(L.find(q => E.beats(q.attr, P.attr) && d.p.hand[q.i][q.attr] >= d.e.hand[P.idx][P.attr] - 1) || L[0]); });
        await page.waitForFunction(() => window.DipLabDuel.api().waiting(), null, { timeout: 12000 }).catch(() => {}); await sleep(1500); hits = await page.evaluate(() => window.__fl.filter(x => /^−\d+$/.test(x.t) && !x.mine).length); if (!hits) { await tapAt(page, '.dl .dl-t'); await duelReady(page, 15000); } }
      const fl = await page.evaluate(() => window.__fl), sc = await noScroll(page), flOk = hits > 0 && fl.every(x => x.out <= 0.5) && (!old || fl.some(x => x.t.includes('2') && /少了/.test(x.t)));
      record('N4', size, ok && cutOk && flOk && scrollOk(sc) && !errs(page).length, `${say}；浮字（切掉幾 px）${fl.map(x => x.t + ' ' + Math.round(x.out)).join('、')} ${flOk}；捲 ${J(sc)}`);
    } catch (e) { record('N4', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
}

const browser = await launch();
for (const [w, h] of SIZES) await runSize(browser, w, h);
await browser.close();
const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} 通過`);
process.exit(fail.length ? 1 : 0);
