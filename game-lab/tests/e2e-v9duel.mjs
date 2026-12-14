// tests/e2e-v9duel.mjs — v9 新牌桌（出牌前那一段；dev/v9/SPEC.md 第 1 節 D1、D3、D4、D9、D10、D12、D13、D14、D16、D17、D19；施工筆記 dev/v9/build/NOTES-UI.md Board B8）
// 跑法：LAB_BASE=http://localhost:8801 node tests/e2e-v9duel.mjs（四個尺寸；LAB_SIZES 可以換；V9D_ONLY=W1,W5 只跑幾條）。這支一律帶 v9（newPage({v9:'1'})、seedRun({v9:'1'})），不看 LAB_V9。
//   W1 舉牌：舉的那張推高、黑框、小旗「他說要出」（小旗底色＝hint.attr 那一色）；也可能＝虛線框＋「也可能」；淡掉＝eOut；相剋圖只亮一條（指向他說的那色）；泡泡＝那句話、尖角指著舉的；頂欄「第 1／6 手」；讀屏字
//   W2 手牌的詞＝view().words（實線對舉的、虛線對也可能、'unk'＝「？」）；王牌＝aceWord；每顆 12 級字以上；每張都留「本」那一格；被剋是橘色不是紅色
//   W3 第 11 位起蓋一張：有「？」那一格；舉的那張一定亮著（D10）；蓋著那張掛也可能時手牌的虛線詞＝「？」
//   W4 第 16 位起不舉牌的手：沒有旗、沒有虛線、沒有淡、手牌沒有詞、相剋圖三條照常
//   W5 手牌 6、7 張（run.handPlus）：不捲、每張露出 ≥30、封面整張在手牌區裡、王牌格在最右
//   W6 出牌前沒有一次性小提示（小提示全部沒看過的存檔；SPEC 總則 1、D13、D14）：等 3 秒，沒有小提示、老闆沒講封套那句
//   W7 紅色只給硬蕊（D12）：盤面每一個 HTML 元素的字色、底色、框色，接近硬蕊紅的只能在硬蕊那一色的東西裡；盤面看得見的字都 12 級以上
//   W8 真的用手指：點一張手牌（打開）→ 點最大那顆屬性鈕出牌 → 第 2 手：封套一排換新、上一手小列出現、手牌封面跟第 1 手一樣大、不捲；D19 大圖有預抓
//   W9 新帳號第一趟（標題推門 → 序章 → 跳過教學那條路）：這一趟 run.v9demo＝0（待演）、序章那一場是新牌桌
//   W10 沒有快照的一趟（seedRun v9 '0'、網址 ?v9=0）：舊牌桌（沒有 .v9b、沒有封套一排）
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, waitScreen, duelReady, seedRun, openTitle, tapAt, noScroll, scrollOk, prologueToDuel } from './e2e-lib.mjs';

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
async function toDuel(page, seed, o = {}) {
  const q = o.q || Q('&fast=1');
  await openTitle(page, q);
  await seedRun(page, Object.assign({}, MAIN, { seen: seenAll() }, seed));
  if (o.patch) await page.evaluate(src => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); (0, eval)('(' + src + ')')(s.run, s); localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, String(o.patch));
  await openTitle(page, q);
  await jsClick(page, '[data-a=cont]');
  await waitScreen(page, 'night', 20000); await sleep(700);
  if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); }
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
    return { k: +e.dataset.k, a: e.dataset.a || null, cls: e.className, r: R(sq), op: +cs.opacity, fg: fg ? fg.textContent : null, fgCls: fg ? fg.className : null, fgBg: fg ? getComputedStyle(fg).backgroundColor : null, fgBd: fg ? getComputedStyle(fg).borderTopStyle : null,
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
        const R = b.raise, M = b.may, up = b.bks.find(x => x.k === R), others = b.bks.filter(x => x.k !== R && x.k !== M);
        const upOk = !!up && /\bup\b/.test(up.cls) && up.fg === b.ui.raise && up.fgBg === RGB[b.hintAttr] && b.bks.filter(x => x.fg === b.ui.raise).length === 1 && up.bd.startsWith('3px solid')
          && b.bks.filter(x => x.k !== R).every(x => x.r.t - up.r.t >= 14);
        const may = M == null ? null : b.bks.find(x => x.k === M);
        const mayOk = M == null ? b.bks.every(x => x.fg !== b.ui.may) : !!may && /\bmay\b/.test(may.cls) && may.fg === b.ui.may && may.fgBd === 'dashed' && may.ol === 'dashed';
        const outOk = (b.eOut || []).every(k => { const x = b.bks.find(y => y.k === k); return x && /\bout\b/.test(x.cls) && x.op < 0.5 && !x.fg; }) && others.every(x => (b.eOut || []).includes(x.k));
        const tri = await triTones(page), lit = Object.keys(tri).filter(e => tri[e] === 'g');
        const triOk = lit.length === 1 && lit[0][1] === b.hintAttr && Object.keys(tri).filter(e => e !== lit[0]).every(e => tri[e] === 'f');
        const topOk = /第 1／6 手/.test(b.top) && /第 3 位/.test(b.top);
        const ariaOk = b.aria.includes(b.ui.raise) && (M == null || b.aria.includes(b.ui.may));
        const ptOk = b.pt && b.ptx > 0;
        record('W1', size, ok && b.v9b && b.shown && upOk && mayOk && outOk && triOk && b.hintTx.length > 0 && ptOk && topOk && ariaOk && scrollOk(sc) && !errs(page).length,
          `新牌桌 ${b.v9b}；相剋圖 ${J(tri)}；舉 ${R}（${up && up.a}，小旗「${up && up.fg}」底 ${up && up.fgBg}＝hint ${b.hintAttr}、框 ${up && up.bd}、高出 ${up ? Math.round(Math.min(...b.bks.filter(x => x.k !== R).map(x => x.r.t - up.r.t))) : '-'}）；也可能 ${M}（${may ? may.fg + '／' + may.fgBd + '／' + may.ol : '-'}）；淡掉 ${J(b.eOut)} ${outOk}；泡泡「${b.hintTx}」尖角 ${b.ptx}；頂欄「${b.top}」；讀屏「${b.aria}」；捲 ${J(sc)}；console ${errs(page).length}`);
      }
      if (want('W2')) {
        const bad = [];
        b.tiles.forEach(t => {
          const wv = t.i === 'ace' ? b.aceWord : (b.words || [])[+t.i];
          const exp = wv ? [[wv.raise, false], [wv.may, true]].filter(x => x[0]).map(([k, d]) => ({ t: wordOf(b, k), k, d })) : [];
          const got = t.w.map(x => ({ t: x.t, k: x.k, d: x.d }));
          if (J(got) !== J(exp)) bad.push([t.i, got, exp]);
          if (t.w.some(x => x.fs < 12 || x.h < 16)) bad.push([t.i, 'size', t.w.map(x => x.fs + '/' + x.h)]);
          if (t.w.some(x => x.k === 'lose' && x.col === RGB.h)) bad.push([t.i, 'red']);
          if (t.w.some(x => x.d !== (x.bd === 'dashed'))) bad.push([t.i, 'dash']);
          if (t.i !== 'ace' && !t.hold) bad.push([t.i, 'no 本 slot']);
          if (wv && wv.raise && !t.aria.includes(b.ui.wordAria.replace('{w}', wv.raise === 'unk' ? '' : wordOf(b, wv.raise)))) bad.push([t.i, 'aria', t.aria]);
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
      const flat = b.bks.every(x => !/\b(up|may|out)\b/.test(x.cls) && !x.fg) && b.tiles.every(t => !t.w.length);
      const tri = await triTones(page), triOk = Object.values(tri).length === 3 && Object.values(tri).every(t => t === 'k');
      record('W4', size, ok && b.v9b && b.raise == null && b.words == null && flat && !b.pt && b.bks.length === 3 && triOk && !errs(page).length,
        `raise ${b.raise}、words ${J(b.words)}；封套 ${b.bks.map(x => x.cls).join(' | ')}；泡泡「${b.hintTx}」（${b.hintKind}）尖角 ${b.pt}；相剋圖 ${J(tri)}`);
    } catch (e) { record('W4', size, false, 'exception ' + e.message); }
    await ctx.close();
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
          `手牌上限 ${b.pHand}（總共 ${b.pCards}）、畫了 ${cards.length} 張＋王牌 ${!!ace}；封面 ${cards[0] && Math.round(cards[0].r.w)}、露出最窄 ${Math.round(strip)}；都在手牌區 ${inside}；王牌在最右 ${aceRight}；捲 ${J(sc)}`);
        await page.screenshot({ path: `${process.env.V9D_SHOTS || '/tmp/claude-0/s/913273823859/scratchpad/v9/ui/shots'}/w5-${5 + plus}-${size}.png` }).catch(() => {});
      } catch (e) { record('W5', size, false, 'exception ' + e.message); }
      await ctx.close();
    }
  }

  // ---- W6 出牌前沒有一次性小提示（小提示一則都沒看過的存檔）----
  if (want('W6')) {
    const { ctx, page } = await fresh();
    try {
      const ok = await toDuel(page, { pos: 3, seen: Object.assign({}, SEEN0) }, { settle: 300 });
      await sleep(3200);
      const st = await page.evaluate(() => {
        const tip = document.querySelector('#tutTip .tut-tip'), D = window.DipLabDuel;
        const owner = [...document.querySelectorAll('.ds-say.owner')].map(e => e.textContent);
        const sent = ((D.debug && D.debug().log) || []).filter(x => /^hint:/.test(x));
        return { tip: !!(tip && !tip.hidden && tip.offsetWidth), tipTx: tip ? tip.textContent : '', owner, sent, phase: D.debug().phase };
      });
      const backsLine = await page.evaluate(() => [window.DipLabContent.v7.ui.ownerBacks, window.DipLabContent.v7.ui.ownerBacksHide]);
      record('W6', size, ok && !st.tip && st.sent.length === 0 && !st.owner.some(t => backsLine.includes(t)) && !errs(page).length,
        `等 3 秒：小提示 ${st.tip ? '有「' + st.tipTx + '」' : '沒有'}；送出去的 ${J(st.sent)}；老闆泡泡 ${J(st.owner)}；phase ${st.phase}`);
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
      const opened = await page.evaluate(i => !!document.querySelector(`.dl .hand .tile[data-i="${i}"].up`) && !!document.querySelector('.dl .v9s:not([hidden])'), i0);
      await tapAt(page, '.dl .hand .pop .ab.top'); await sleep(600);
      const ok2 = await duelReady(page, 30000); await sleep(1500);
      const b2 = await board(page), sc = await noScroll(page);
      const w1 = Math.round(b1.tiles.find(t => t.i !== 'ace').r.w), w2 = Math.round(b2.tiles.find(t => t.i !== 'ace').r.w);
      const big = await page.evaluate(() => (performance.getEntriesByType('resource') || []).map(e => e.name).filter(u => /600x600bb|ab67616d0000b273|-500(\.jpg)?$/.test(u)).length);
      record('W8', size, ok && opened && ok2 && b2.n === 2 && b2.shown && b2.lp && w1 === w2 && /第 2／6 手/.test(b2.top) && scrollOk(sc) && big > 0 && !errs(page).length,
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
      record('W10', size, ok && !st.b && !st.s && !st.w && !st.raise && !/／6 手/.test(st.top) && !errs(page).length, `舊牌桌：.v9b ${st.b}、封套一排 ${st.s}、詞 ${st.w}、view 有 raise ${st.raise}、頂欄「${st.top}」`);
    } catch (e) { record('W10', size, false, 'exception ' + e.message); }
    await ctx.close();
  }
}

const browser = await launch();
for (const [w, h] of SIZES) await runSize(browser, w, h);
await browser.close();
const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} 通過`);
process.exit(fail.length ? 1 : 0);
