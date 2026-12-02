// game-lab/tests/e2e-duel.mjs：對決盤面 v4 的端對端（SPEC-v4 §5.5「e2e-duel」；B1）。
//   預設跑 index.html 的真對決畫面（C 整合：ui.js ?debug=1 的 __lab.duelLab 開場、打完停在大章；這裡的 indexShim 做出跟 harness 同介面的 window.__h）；
//   LAB_DUEL_PAGE=harness 跑 B1 的 dev/duel-harness.html（harness 自己提供 __lab.force／__lab.stage／__h）。
//   需要靜態伺服器：cd <repo 根> && python3 -m http.server 8765
//   node game-lab/tests/e2e-duel.mjs                        # index.html（LAB_BASE 預設 http://localhost:8765）
//   LAB_DUEL_PAGE=harness node game-lab/tests/e2e-duel.mjs  # harness（LAB_BASE 預設 http://localhost:8781）
// 環境變數：LAB_DUEL_URL（harness 的整個網址）；或 LAB_URL（網址裡有 duel-harness 才用）；或 LAB_BASE（伺服器根，預設 http://localhost:8781）；
//          LAB_SIZES（預設四個驗收尺寸 390x664,375x548,430x932,360x640）；
//          LAB_SHOTS＝目錄 → 另存段 3「對戰畫面」截圖（deviceScaleFactor 2）：出牌前、命中／剋不動／唬人（揭曉浮框出現後停格）、最後一手 KO、（另加）王牌擋下。
//
// 每個尺寸（v5 手風琴：手牌疊成水平一排（錯開，像新接龍；店主 17:1x 不要扇形）、封面同一個大小；點一張＝在那張打開（右邊的往右滑開、它整張露出來並浮起）、正上方三顆屬性鈕；點屬性鈕＝丟）：
//   1 版面：疊著（手牌 5 張＋王牌，同一條水平線、不轉角，每張露出左邊約 3 成、都在畫面裡、封面一樣大）；
//     打開中間那張（1b）、最左那張（1c）、王牌（1f）：封面跟疊著一樣大、打開那張整張露出來而且在畫面裡、其他照樣疊著（露出 22–35%）、
//     屬性鈕（三顆 ≥44×44、最高那顆 .top；王牌一顆）在那張上面、不蓋提示句；盤面與文件都不捲動；沒有超過 24 px 的空帶（FIXLIST 9）；
//     屬性鈕整組的中心在打開那張上面、不蓋看得到的「你」／發燒配件／聲望數字（蓋到的先藏起來；審查 F1／F2）；
//     打開時只有右邊那疊往右滑開：第 0 張不動、k 和左邊那幾張最多往左 24 px（F4）；
//     1h 每一張都打開一次（同上）；1g 帶 3 件發燒配件再每一張打開一次（只有 index 版），收回後全部出來；
//     1i（v5 無限試煉）3 件配件＋品味／底氣小籤（「你」那一列最擠；他第 12 位帶品味／底氣）：兩列的小籤＝view 的 pAtk／pDef、eAtk／eDef（content.trial.ui.atkShort／defShort）、
//        不疊到聲望數字；每一張打開時屬性鈕不蓋看得到的小籤（蓋到的先藏，跟配件同一套讓位）、收回後全部出來；
//     名牌只有新名字（沒有副標、沒有誠實度，FIXLIST 6）
//   2 點一張（疊著）＝在那張打開、預覽屬性＝engine.topAttr、「你丟的」半透明預覽；3 點別張＝換那張打開；4 再點打開那張＝收回（不出手）、點手牌外面＝收回；
//     4b 雙擊的第二下（同一點 120 ms 後）不算「再點＝收回」；4c 點在打開那張（浮起 6 px）封面下緣下面 3 px＝點打開那張（收回），不是打開左邊那張（F3）
//   5 丟（剋中）：280 ms 前 slot-e 是「蓋著」、之後才翻成他的牌；他還有 N 張丟出就少一；浮框三行＝_fmt.clashText(事件)；第 n／6 手加一；提示句換字
//   6 剋不動（gap）／7 唬人（被剋，「他唬你！」）／8 平手（舞台 sfx('chime',{attr:null})、唱盤空）／9 王牌被 ≤5 星剋＝剋不動（gap；FIXLIST 2 沒有「不會被剋」）＋tip_ace：浮框＝clashText
//  10 __lab.force：counter 之後 1.6 s clashState().deck.by==='p'；tie 時 deck===null
//  11 長按手牌封面 450 ms＝唱片資訊（不選牌）
//  12 六手比聲望條剩幾成（FIXLIST 3）：最後一手他贏、你靠聲望贏整場 → 大章 roundsOut／roundsScore（%＝E.pctPair）、勝利曲只叫一次而且是你最後丟的那張；tip_rounds；
//     每手的提示句：有字、不寫「經典／冷門／硬蕊」、跟上一手不同、＝C.hints 或句庫 C.hintLines 那句（11-17）
//  13 最後一手 KO：你 KO 他 → 「品味勝出」、勝利曲＝你那張；他 KO 你 → 「聲望歸零」、勝利曲＝他那張
//  14 autoplay('thoughtful') 打完一場（走正常點擊流程）
//  15 主控台 0 錯誤
//  16 上一手小列（店主 11-16「打完要把上一手的專輯留在檯面上」）：16a 第 1 手沒有小列、--lp＝0；
//     16b 第 2 手開始：小列兩張＝第 1 手他丟的／你丟的（專輯名、「上一手他・」「上一手你・」、讀屏字）、兩項字首的「上一手」籤看得到（白字對底色 ≥4.5:1）、
//         屬性字是灰的（不上三軸色：不會被讀成他這手）、不淡；他這手的大格照樣整格蓋著（沒有封面、沒有 data-card、不含他這手要出的那張）；
//         不捲動、沒有 .tighter、空帶 ≤24；16c 你挑一張：你那格＝新挑的那張（半透明預覽），小列照舊是上一手；小列跟屬性鈕／提示框／相剋圖／相剋圖旁那行／手牌／大格不相交；
//     16d 點小列他那張＝上一手詳情（11-17：面板 .dl-rc「第 1 手」蓋住盤面）；面板裡點他那張封面＝唱片資訊（where recap-e、那張）；✕ 關掉後手牌還開著；
//     16e 點小列你那張＝上一手詳情；面板裡點你那張封面＝唱片資訊（recap-p）；Esc 關掉後手牌還開著；
//     16f 丟出：揭曉中小列變淡（.fade、約 .4）、「上一手」籤藏起、仍是第 1 手那兩張；揭曉中點它＝點牌桌（不開資訊、不開詳情），按住＝唱片資訊（last-e）；
//     16g 第 3 手：小列換成第 2 手那兩張、不淡、籤出來；
//     16h（?fast=1）長按淡掉的小列他那張、按住期間跨過換手（小列整列重建）：唱片資訊開的是手指按下去那張（第 1 手他丟的），不是換上來的第 2 手那張；
//     16i（在 12 那場）打完、大章在中間：小列淡著留在原位（.over、約 .4、籤藏起），沒有空帶（≤24）、大格緊接在小列下面
// 只跑一次（不分尺寸）：0 合成事件逐字（D 的三個例句、key 為 null 的退路句、其他規則句）。
// 每一項印 PASS／FAIL；任何 FAIL → exit 1。
import fs from 'fs';
import { launch, newPage, SIZES, record, results, sleep, hitPoint, longPress } from './e2e-lib.mjs';

// 跑哪一頁（C 整合後）：LAB_DUEL_PAGE＝index（預設；index.html 的真對決畫面，?debug=1 的 __lab.duelLab 開場）｜harness（dev/duel-harness.html）
// v6 第 3 段（content C.assist.on：不加網址＝王牌是輔助牌）：這支驗的是 7 星王牌那套（1f 打開王牌、王牌屬性鈕「王牌 硬 7」、9 王牌被剋…）＝index 版一律釘 ?apex=0。
//   LAB_DUEL_APEX＝''（空字串）不釘＝照出貨預設跑（王牌格換成輔助牌：1f／9 會照 7 星的期待失敗，只當參考）。輔助牌的盤面在 e2e-apex #3–#5、#12–#14 驗
const DUEL_APEX = process.env.LAB_DUEL_APEX != null ? process.env.LAB_DUEL_APEX : '&apex=0';
const PAGE = process.env.LAB_DUEL_PAGE || (process.env.LAB_DUEL_URL && /duel-harness/.test(process.env.LAB_DUEL_URL) ? 'harness' : 'index');
const INDEX = PAGE === 'index';
const BASE = (process.env.LAB_BASE || (INDEX ? 'http://localhost:8765' : 'http://localhost:8781')).replace(/\/+$/, '');
const HARNESS = INDEX ? (process.env.LAB_DUEL_URL || BASE + '/game-lab/index.html')
  : (process.env.LAB_DUEL_URL
  || (process.env.LAB_URL && /duel-harness/.test(process.env.LAB_URL) ? process.env.LAB_URL.split('?')[0] : null)
  || BASE + '/game-lab/dev/duel-harness.html');
// 唱片資訊：harness 是自己的 .hx-ov；index.html 是 cardinfo.js 的 #cardInfoMask
const INFO_SEL = INDEX ? '#cardInfoMask' : '.hx-ov', INFO_CLOSE = INDEX ? '#ciClose' : '.hx-ov button';
const SHOTS = process.env.LAB_SHOTS ? process.env.LAB_SHOTS.replace(/\/+$/, '') + '/' : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ENEMY = process.env.LAB_DUEL_ENEMY || 'copycat';
const ATTR_WORDS = /經典|冷門|硬蕊/;

// ---------------------------------------------------------------- 頁面裡的小工具（addInitScript）
function pageTools() {
  window.__e2e = {
    hints: [], marks: [],
    // 找這一手「你怎麼出＋他怎麼出」會得到 want 的組合（他那邊用 harness 的 forcedPlay；你那邊走真點）
    find(want) {
      const E = window.DipLabEngine, d = window.__lab && window.__lab.rawDuel();
      if (!E || !d || !d.plan || d.over) return null;
      const v = E.view(d), hintA = d.plan.hint.attr, A = ['c', 'o', 'h'];
      for (const act of E.legalActions(d)) {
        const pa = act.ace ? v.aceAxis : act.attr;
        for (let i = 0; i < d.e.hand.length; i++) for (const a of A) {
          const c = d.e.hand[i]; if (!c) continue;
          const isAce = !!c.tier; if (isAce && a !== E.aceAxis(c)) continue;
          const bluff = a !== hintA;
          let r = null; try { r = E.preview(d, act, { i, attr: a }); } catch (_) { r = null; }
          if (!r) continue;
          const plain = !act.ace && !isAce;
          const ok = want === 'counter' ? plain && !bluff && r.kind === 'counter' && !r.notes.length
            : want === 'blocked' ? plain && !bluff && r.blocked === 'gap' && r.by === 'p'
            : want === 'bluff' ? plain && a === E.BEATS[hintA] && pa === E.COUNTER_OF[hintA] && r.kind === 'countered'
            : want === 'tie' ? plain && !bluff && r.kind === 'tie'
            : want === 'ace' ? act.ace && !isAce && E.BEATS[a] === pa && r.blocked === 'gap' && r.by === 'e'
            : want === 'kill' ? plain && !bluff && r.kind === 'counter' && r.toE >= v.eHp
            : want === 'any' ? plain
            : false;
          if (ok) return { act, pa, e: { i, attr: a }, r: { kind: r.kind, toE: r.toE, toP: r.toP, blocked: r.blocked, by: r.by }, bluff };
        }
      }
      return null;
    },
    ready() {
      const D = window.DipLabDuel, H = window.__h;
      if (!H || !H.ready || !D || !D.api()) return false;
      const x = D.debug(); return !!(x && x.enterDone && x.phase === 'choose' && !D.api().busy() && !x.held && document.querySelector('.dl [data-tut=hand] .tile'));
    },
    // 盯住 slot-e 與 rec：丟出那一刻起每一格記一筆（相對屬性鈕被點的時間）
    watchThrow() {
      const se = document.querySelector('.dl [data-tut="slot-e"]'), pile = document.querySelector('.dl .pile small');
      const out = window.__e2e.marks = [];
      let t0 = null;
      const root = document.querySelector('.dl');
      const onClick = ev => { if (t0 == null && ev.target.closest && ev.target.closest('.pop .ab')) { t0 = performance.now(); root.removeEventListener('click', onClick, true); } };
      root.addEventListener('click', onClick, true);
      const snap = () => ({ t: t0 == null ? null : performance.now() - t0, back: se.classList.contains('back'), card: se.dataset.card || null, who: se.textContent.replace(/\s+/g, ' ').trim(), pile: pile ? pile.textContent : '' });
      const mo = new MutationObserver(() => out.push(snap()));
      mo.observe(se, { attributes: true, childList: true, subtree: true });
      if (pile) mo.observe(pile, { childList: true, characterData: true, subtree: true });
      setTimeout(() => mo.disconnect(), 3000);
      return snap();
    },
    callout() {
      const q = s => { const e = document.querySelector('.dl .callout ' + s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
      return { on: !!document.querySelector('.dl .callout.on'), l1: q('.l1'), l2: q('.l2 .v'), l3: q('.l3') };
    },
    // 這一手的事件組出來的三行（_fmt.clashText 用 content 的字與 C.hints）
    expect() {
      const D = window.DipLabDuel, last = D.debug().last; if (!last) return null;
      const cl = last.evs.find(e => e.t === 'clash'); if (!cl) return null;
      const C = window.DipLabContent, ct = D._fmt.clashText(cl, D._fmt.text(C), C.hints);
      return { l1: ct.l1, l2: ct.l2, l3: ct.l3, kind: cl.kind, blocked: cl.blocked, by: cl.by, bluff: cl.bluff, eCard: cl.eCard && cl.eCard.id, pCard: cl.pCard && cl.pCard.id, toE: cl.toE, toP: cl.toP };
    },
    // 盤面裡最大的空帶（FIXLIST 9：沒有超過約 24 px 的）：看得到的東西的上下範圍聯集，找最大的縫（含盤面上緣、下緣到畫面底）
    bands() {
      const dl = document.querySelector('.dl'), R = dl.getBoundingClientRect(), bot = Math.min(R.bottom, innerHeight);
      const iv = [];
      const vis = el => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || el.hidden || el.closest('[hidden]')) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      for (const q of ['.dl-e .nmrow', '.dl-e .hp', '.lastplay', '.slot.e', '.slot.p', '.slot .who', '.rounds', '.tri', '.hint', '.callout.on', '.lastline', '.dl-p .nmrow', '.dl-p .hp', '.tile:not(.gone)', '.pop .ab'])
        dl.querySelectorAll(q).forEach(el => { if (!vis(el)) return; const b = el.getBoundingClientRect(); iv.push([b.top, b.bottom]); });
      const e = dl.querySelector('.dl-e').getBoundingClientRect(), p = dl.querySelector('.dl-p').getBoundingClientRect();
      iv.push([e.bottom - 1, e.bottom], [p.top, p.top + 1]);
      iv.sort((a, b) => a[0] - b[0]);
      let y = R.top, max = 0, at = null;
      for (const [t, b] of iv) { if (t > y && t - y > max) { max = t - y; at = Math.round(y); } y = Math.max(y, b); }
      if (bot - y > max) { max = bot - y; at = Math.round(y); }
      return { max: Math.round(max), at };
    },
    // 上一手小列（16）：小列、兩項、籤、牌桌兩格、跟其他東西的位置
    lastplay() {
      const dl = document.querySelector('.dl'), lp = dl.querySelector('.lastplay');
      const rect = el => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
      const vis = el => { if (!el || el.hidden || el.closest('[hidden]')) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
      const rgb = c => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(c || ''); return m ? [+m[1], +m[2], +m[3]] : null; };
      const lum = a => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(a[0]) + 0.7152 * f(a[1]) + 0.0722 * f(a[2]); };
      const ratio = (a, b) => { a = rgb(a); b = rgb(b); if (!a || !b) return 0; const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 10) / 10; };
      // 每項字首的「上一手」籤（.lpk：文字、看不看得到、白字對底色的對比）與屬性字（.lpa：要是灰的，r＝g＝b）
      const badge = b => { const k = b.querySelector('.lpk'); if (!k) return null; const cs = getComputedStyle(k); return { text: k.textContent.trim(), vis: vis(k), contrast: ratio(cs.color, cs.backgroundColor) }; };
      const attr = b => { const a = b.querySelector('.lpa'); const c = a && rgb(getComputedStyle(a).color); return c ? { rgb: c.join(','), gray: c[0] === c[1] && c[1] === c[2] } : null; };
      const item = s => { const b = lp.querySelector('.lp.' + s); return b ? { card: b.dataset.card || null, tag: b.tagName, aria: b.getAttribute('aria-label') || '', who: ((b.querySelector('.lpw') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
        name: (b.querySelector('.lpn') || {}).textContent || '', cover: !!b.querySelector('.lpc .cv'), vis: vis(b), r: rect(b), badge: badge(b), attr: attr(b) } : null; };
      const se = dl.querySelector('.slot.e'), sp = dl.querySelector('.slot.p');
      const d = window.__lab.rawDuel(), v = window.DipLabEngine.view(d), planned = d && d.plan && d.e.hand[d.plan.idx];
      const nm = el => (el.className && el.className.baseVal != null ? el.className.baseVal : el.className).split(' ')[0] + (el.dataset && el.dataset.tut ? '[' + el.dataset.tut + ']' : '');
      return { n: v.n, hidden: lp.hidden, vis: vis(lp), opacity: +getComputedStyle(lp).opacity, fade: lp.classList.contains('fade'), r: rect(lp), e: item('e'), p: item('p'),
        lpVar: dl.style.getPropertyValue('--lp').trim(), cls: dl.className, scroll: [dl.scrollHeight, dl.clientHeight],
        slotE: { cls: se.className, card: se.dataset.card || null, text: se.textContent.replace(/\s+/g, ' ').trim(), cover: !!se.querySelector('img, .cv.noimg'), html: se.innerHTML, r: rect(se) },
        slotP: { cls: sp.className, card: sp.dataset.card || null, alt: (sp.querySelector('img') || {}).alt || '', r: rect(sp) },
        planned: planned ? { id: planned.id, album: planned.album || '' } : null, stripHtml: lp.innerHTML,
        others: [...dl.querySelectorAll('.pop .ab, .hint, .tri, .trileg, .tile:not(.gone), .slot')].filter(vis).map(el => ({ q: nm(el), r: rect(el) })),
        bands: window.__e2e.bands() };
    },
    hintNow() {
      const C = window.DipLabContent, v = window.DipLabEngine.view(window.__lab.rawDuel());
      const tx = (document.querySelector('.dl [data-tut="e-hint"] .tx') || {}).textContent || '';
      const x = v.hint ? window.DipLabDuel._fmt.hintOf(C.hints, v.hint, C.hintLines) : null, want = x ? x.text : null;   // 11-17：C.hints 找不到再查句庫 C.hintLines
      return { n: v.n, tx, want, rounds: (document.querySelector('.dl [data-tut="rounds"]') || {}).textContent || '' };
    },
  };
}

// index.html 版：用 ui.js 的 __lab.duelLab 開場，做一份跟 harness 同介面的 window.__h（setNext／remount／ended／music／sfx／log）
function indexShim(o) {
  const L = window.__lab, F = window.DipLabFx;
  const H = window.__h = window.__h || { log: [], sfx: [], music: [], next: null, ready: false };
  if (!H.wrapped) {
    H.wrapped = true;
    const s0 = F.sfx; F.sfx = function (n, x) { H.sfx.push([n, x == null ? null : JSON.parse(JSON.stringify(x))]); if (H.sfx.length > 400) H.sfx.splice(0, 200); return s0.apply(this, arguments); };
    const m0 = F.music.play; F.music.play = function (card) { H.music.push(card && card.id); return m0.apply(this, arguments); };
    const CI = window.DipLabCardInfo;
    if (CI && CI.open) { const o0 = CI.open; CI.open = function (c) { H.log.push('info ' + (typeof c === 'string' ? c : c && c.id)); return o0.apply(this, arguments); }; }
    const T = window.DipLabTut;
    if (T && T.hintHook) { const h0 = T.hintHook; T.hintHook = function (id, targets) { H.log.push('hint ' + id + ' ' + (targets || []).join('|')); return h0.apply(this, arguments); }; }
    H.setNext = spec => { H.next = spec; return L.duelLab.setNext(spec); };
    H.remount = s => { H.next = null; L.duelLab.setNext(null); return L.duelLab.start(Object.assign({}, H.opts, { seed: s })); };
    Object.defineProperty(H, 'ended', { get: () => L.duelLab.ended, set: v => { L.duelLab.ended = v; }, configurable: true });
  }
  H.opts = o;
  L.duelLab.start(o);
  H.ready = true;
  return true;
}
// ---------------------------------------------------------------- 共用步驟
async function boot(page, extra = '', seed = 7) {
  if (INDEX) {
    const num = k => { const m = new RegExp('[&?]' + k + '=(\\d+)').exec(extra); return m ? +m[1] : null; };
    const rest = extra.replace(/&(hp|ehp)=\d+/g, '');
    await page.goto(`${HARNESS}?debug=1&seed=${seed}${rest}${DUEL_APEX}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-a=push],[data-a=cont]', { state: 'visible', timeout: 10000 });
    await page.waitForFunction(() => !document.body.classList.contains('stage-wait') && window.__lab && window.__lab.stage && window.__lab.duelLab, null, { timeout: 10000 });
    await page.evaluate(indexShim, { enemy: ENEMY, seed, hp: num('hp'), ehp: num('ehp') });
  } else await page.goto(`${HARNESS}?enemy=${ENEMY}&seed=${seed}&noend=1&debug=1${SHOTS ? '&shot=1' : ''}${extra}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__e2e && window.__e2e.ready(), null, { timeout: 25000 });
  await sleep(250);
}
async function remount(page, seed) {
  await page.evaluate(s => { window.__h.next = null; window.__lab.force(null); window.__h.remount(s); }, seed);
  await page.waitForFunction(() => window.__e2e.ready(), null, { timeout: 15000 });
  await sleep(150);
}
const waitChoose = (page, ms = 15000) => page.waitForFunction(() => window.__e2e.ready(), null, { timeout: ms }).then(() => true, () => false);
const waitOver = (page, ms = 20000) => page.waitForFunction(() => window.__h.ended != null, null, { timeout: ms }).then(() => true, () => false);
const dbg = page => page.evaluate(() => { const x = window.DipLabDuel.debug(); return { phase: x.phase, n: x.n, sel: x.sel, busy: x.busy }; });
async function tapName(page, name) {
  const r = await hitPoint(page, 'dt:' + name);   // 疊著時每張只露出左邊一條：點真的點得到的那一點
  if (!r) throw new Error('no element ' + name);
  await page.touchscreen.tap(r.x, r.y);
  return r;
}
// 點那張（＝在那張打開；已經打開就不再點：再點＝收回）
async function liftIt(page, i) {
  for (let t = 0; t < 2; t++) {
    if ((await page.evaluate(() => window.DipLabDuel.debug().open)) === i) return;
    // 剛收回（select(null)）時手牌還在滑回疊好的位置：先等它停，才算點得到的那一點（不然點到隔壁那張；11-15 查到的偶發失敗）
    await sleep(t ? 450 : 120);
    await tapName(page, i === 'ace' ? 'card-ace' : `card-${i}`); await sleep(260);
    if ((await page.evaluate(() => window.DipLabDuel.debug().open)) === i) return;
    await page.evaluate(() => window.DipLabDuel.select(null));
  }
}
// 找得到 want 的這一手（找不到就換種子重開），回 find() 的結果
async function setup(page, want, seed0 = 7) {
  for (let k = 0; k < 40; k++) {
    const f = await page.evaluate(w => window.__e2e.find(w), want);
    if (f) return f;
    await remount(page, seed0 + 1 + k);
  }
  return null;
}
// 照 find() 的結果真點：點那張（打開）→ 他那邊排好；throwIt＝點那個屬性鈕（＝丟）
async function selectPlay(page, f) {
  const i = f.act.ace ? 'ace' : f.act.i;
  await liftIt(page, i);
  await page.evaluate(e => window.__h.setNext(e), f.e);
  page._next = i === 'ace' ? 'chip-ace' : `chip-${i}-${f.pa}`;
  return (await dbg(page)).sel;
}
async function throwIt(page, name) { await tapName(page, name || page._next); page._next = null; }
// 點第 i 張（打開）→ 點最高那顆（.top）丟出；回丟的那張 id
async function quickPlay(page, i) {
  await liftIt(page, i);
  const r = await page.evaluate(() => { const b = document.querySelector('.dl .pop .ab.top'); const x = window.DipLabDuel.debug(); return { tut: b && b.dataset.tut, id: window.DipLabEngine.view(window.__lab.rawDuel()).hand[x.sel.i].id }; });
  await tapName(page, r.tut);
  return r.id;
}
const waitCallout = page => page.waitForFunction(() => window.__e2e.callout().on, null, { timeout: 8000 }).then(() => true, () => false);
// 浮框完整出現後停格截圖（hold：盤面動畫、計時與舞台一起停）
async function shot(page, name) {
  if (!SHOTS) return;
  await page.evaluate(() => window.DipLabDuel.hold(true));
  await sleep(120);
  await page.screenshot({ path: SHOTS + name });
  await page.evaluate(() => window.DipLabDuel.hold(false));
}
const sameLines = (a, b) => a && b && a.l1 === b.l1 && a.l2 === b.l2 && a.l3 === b.l3;
const short = s => JSON.stringify(s).slice(0, 220);

// ---------------------------------------------------------------- 0 合成事件逐字（只跑一次）
async function synthetic(browser) {
  const { ctx, page } = await newPage(browser, 390, 664);
  await page.addInitScript(pageTools);
  try {
    await boot(page);
    const R = await page.evaluate(() => {
      const F = window.DipLabDuel._fmt, C = window.DipLabContent, T = F.text(C);
      const line = ct => ct.l1 + ct.l2;
      const ev = o => Object.assign({ kind: 'mirrorWin', toE: 0, toP: 0, blocked: null, by: null, bluff: false, hint: null, notes: [] }, o);
      const out = {};
      out.d1 = line(F.clashText(ev({ pAttr: 'o', eAttr: 'c', kind: 'counter', toE: 4, by: 'p' }), T, C.hints));
      out.d2 = line(F.clashText(ev({ pAttr: 'o', eAttr: 'c', kind: 'mirrorLose', toP: 3, blocked: 'gap', by: 'p' }), T, C.hints));
      out.d3 = line(F.clashText(ev({ pAttr: 'o', eAttr: 'h', kind: 'countered', toP: 4, by: 'e', bluff: true, hint: { attr: 'c', line: 'c2' }, script: true }), T, C.hints));
      // key 為 null 的提示句 → bluffNoKey／honestNoKey
      const NK = { c: [{ id: 'cx', text: '（測試）', key: null }], o: [{ id: 'ox', text: '（測試）', key: null }], h: [{ id: 'hx', text: '（測試）', key: null }] };
      out.nkB = F.clashText(ev({ pAttr: 'o', eAttr: 'h', kind: 'countered', toP: 4, by: 'e', bluff: true, hint: { attr: 'c', line: 'cx' }, script: true }), T, NK).l1;
      out.nkH = F.clashText(ev({ pAttr: 'h', eAttr: 'o', kind: 'counter', toE: 3, by: 'p', hint: { attr: 'o', line: 'ox' }, script: true }), T, NK).l3;
      // 照實：l3＝關鍵字那句（族詞＝那句的 key）——11-17 起只有教學那場（事件有 script）念關鍵字
      out.hon = F.clashText(ev({ pAttr: 'h', eAttr: 'o', kind: 'counter', toE: 3, by: 'p', hint: { attr: 'o', line: 'o2' }, script: true }), T, C.hints).l3;
      // 唬人又剋不動：l3＝規則句（句尾改「。」）
      const bb = F.clashText(ev({ pAttr: 'h', eAttr: 'c', kind: 'mirrorWin', toE: 2, blocked: 'gap', by: 'e', bluff: true, hint: { attr: 'o', line: 'o2' }, script: true }), T, C.hints);
      out.bb = [bb.l1, bb.l2, bb.l3];
      out.him = line(F.clashText(ev({ pAttr: 'c', eAttr: 'o', kind: 'mirrorWin', toE: 2, blocked: 'gap', by: 'e' }), T, C.hints));
      // 王牌沒有「不會被剋」（FIXLIST 2）：被 ≤5 星剋＝差 2 星剋不動（gap）
      out.aceGap = line(F.clashText(ev({ pAttr: 'h', eAttr: 'c', kind: 'mirrorWin', toE: 5, blocked: 'gap', by: 'e', ace: true }), T, C.hints));
      out.aceText = Object.values(C.duelText || {}).some(t => /不會被剋/.test(t)) || /不會被剋/.test(F.text(null)('aceYou') + F.text(null)('aceHim'));
      out.aceCounter = line(F.clashText(ev({ pAttr: 'o', eAttr: 'c', kind: 'counter', toE: 7, by: 'p', ace: true }), T, C.hints));
      out.mirror = line(F.clashText(ev({ pAttr: 'c', eAttr: 'c', kind: 'mirrorWin', toE: 1 }), T, C.hints));
      out.tie = line(F.clashText(ev({ pAttr: 'c', eAttr: 'c', kind: 'tie' }), T, C.hints));
      out.countered = line(F.clashText(ev({ pAttr: 'c', eAttr: 'o', kind: 'countered', toP: 5, by: 'e' }), T, C.hints));
      out.rs = [T('roundsOut'), T('roundsScore', { p: '90', e: '70', who: '你' }), T('roundsEven', { p: '50', e: '50' })];
      // 第 A 波 4（讀對了就說出來）：他唬人、你照他真正出的剋中＝「你看穿了！」（不停住、不標唬人）；key 為 null＝NoKey 版；照實剋中＝「讀對了。」＋規則句、l3＝照實那句
      const see = F.clashText(ev({ pAttr: 'h', eAttr: 'o', kind: 'counter', toE: 3, by: 'p', bluff: true, hint: { attr: 'c', line: 'c2' }, script: true }), T, C.hints);
      out.see = [see.l1, see.l2, see.l3, see.bluff, see.saw, see.read];
      out.seeNk = F.clashText(ev({ pAttr: 'h', eAttr: 'o', kind: 'counter', toE: 3, by: 'p', bluff: true, hint: { attr: 'c', line: 'cx' }, script: true }), T, NK).l1;
      const rr = F.clashText(ev({ pAttr: 'h', eAttr: 'o', kind: 'counter', toE: 3, by: 'p', hint: { attr: 'o', line: 'o2' }, script: true }), T, C.hints);
      out.readHon = [rr.l1, rr.l3, rr.read, rr.saw];
      // 審查 A-4：他唬人（提示經典、出冷門 5 星）、你出硬蕊 3 星（硬蕊剋冷門＝看穿了）但差 2 星剋不動 → 一樣是「你看穿了！」、l3＝剋不動那句、不算被唬
      const sg = F.clashText(ev({ pAttr: 'h', eAttr: 'o', kind: 'mirrorLose', toP: 2, blocked: 'gap', by: 'p', bluff: true, hint: { attr: 'c', line: 'c2' }, script: true }), T, C.hints);
      out.seeGap = [sg.l1, sg.l2, sg.l3, sg.bluff, sg.saw, sg.read];
      // 11-17 讀牌加難：正式對局（事件沒有 script）結果句不念關鍵字（DESIGN §2.3）
      const pl = (o, k) => { const x = F.clashText(ev(o), T, C.hints); return k ? k.map(n => x[n]) : [x.l1, x.l2, x.l3, x.bluff, x.saw, x.read, x.gotRead]; };
      out.pD3 = pl({ pAttr: 'o', eAttr: 'h', kind: 'countered', toP: 4, by: 'e', bluff: true, hint: { attr: 'c', line: 'c06', kind: 'one' } });
      out.pHon = pl({ pAttr: 'h', eAttr: 'o', kind: 'counter', toE: 3, by: 'p', hint: { attr: 'o', line: 'o2' } });
      out.pBb = pl({ pAttr: 'h', eAttr: 'c', kind: 'mirrorWin', toE: 2, blocked: 'gap', by: 'e', bluff: true, hint: { attr: 'o', line: 'o06', kind: 'one' } });
      out.pSee = pl({ pAttr: 'h', eAttr: 'o', kind: 'counter', toE: 3, by: 'p', bluff: true, hint: { attr: 'c', line: 'c2' } });
      out.pSeeGap = pl({ pAttr: 'h', eAttr: 'o', kind: 'mirrorLose', toP: 2, blocked: 'gap', by: 'p', bluff: true, hint: { attr: 'c', line: 'c06', kind: 'one' } });
      // 他讀到你：上一手照提示剋（rel counter）→ 這手出剋你剋法那色；防他唬人（third）→ 他偏偏照實（why readHonest）
      out.pRead = pl({ pAttr: 'o', eAttr: 'h', kind: 'countered', toP: 4, by: 'e', bluff: true, why: 'read', rel: 'counter', hint: { attr: 'c', line: 'c07', kind: 'one' } });
      out.pReadMirror = pl({ pAttr: 'c', eAttr: 'o', kind: 'countered', toP: 3, by: 'e', bluff: true, why: 'read', rel: 'mirror', hint: { attr: 'c', line: 'c08', kind: 'one' } });
      out.pReadThird = pl({ pAttr: 'h', eAttr: 'c', kind: 'countered', toP: 5, by: 'e', bluff: false, why: 'readHonest', rel: 'third', hint: { attr: 'c', line: 'c09', kind: 'one' } });
      // 讀你那手你反而剋中他：照「看穿了」（他出的不是提示那色）
      out.pReadSaw = pl({ pAttr: 'c', eAttr: 'h', kind: 'counter', toE: 3, by: 'p', bluff: true, why: 'read', rel: 'counter', hint: { attr: 'c', line: 'c10', kind: 'one' } });
      // 半指（只說他不出硬蕊）：他出經典或冷門都是照實；出硬蕊＝唬你。不露：不說真假
      out.pHalfHon = pl({ pAttr: 'h', eAttr: 'o', kind: 'counter', toE: 3, by: 'p', bluff: true, hint: { attr: 'c', line: 'nh01', kind: 'half', not: 'h' } });
      out.pHalfLie = pl({ pAttr: 'o', eAttr: 'h', kind: 'countered', toP: 4, by: 'e', bluff: true, hint: { attr: 'c', line: 'nh01', kind: 'half', not: 'h' } });
      out.pNone = pl({ pAttr: 'c', eAttr: 'o', kind: 'countered', toP: 5, by: 'e', bluff: true, hint: { attr: 'c', line: 'x01', kind: 'none' } });
      out.pNoneHon = pl({ pAttr: 'o', eAttr: 'c', kind: 'counter', toE: 4, by: 'p', hint: { attr: 'c', line: 'x01', kind: 'none' } });
      // 被唬到多扣（notes stat feint）：結果小字＝C.trial.notes.feint
      out.pFeint = F.clashText(ev({ pAttr: 'o', eAttr: 'h', kind: 'countered', toP: 5, by: 'e', bluff: true, hint: { attr: 'c', line: 'c06', kind: 'one' },
        notes: [{ stat: 'feint', n: 1, text: '被唬到：多扣 1' }] }), T, C.hints).notes;
      // 句庫的 id 找得到字（hintOf：先 C.hints、再 C.hintLines）
      out.lineOf = ['c2', 'c06', 'nh01', 'x01', 'c-boss-1'].map(id => { const x = F.hintOf(C.hints, { attr: 'c', line: id }, C.hintLines); return !!(x && x.text); });
      return out;
    });
    const want = {
      d1: '讀對了。冷門剋經典，命中！他 −4', d2: '冷門剋經典，但他高你 2 星以上，剋不動。比星數，你 −3', d3: '他唬你！『紀念版』是經典，他出的是硬蕊。你 −4',
      nkB: '他唬你！提示是經典，他出的是硬蕊。', nkH: '提示是冷門，他照實出。', hon: '『自主發行』是冷門，他照實出。',
      bb: ['他唬你！『自主發行』是冷門，他出的是經典。', '他 −2', '經典剋硬蕊，但你高他 2 星以上，他剋不動。比星數。'],
      him: '冷門剋經典，但你高他 2 星以上，他剋不動。比星數，他 −2', aceGap: '經典剋王牌硬蕊，但你高他 2 星以上，他剋不動。比星數，他 −5', aceText: false,
      aceCounter: '讀對了。王牌冷門剋經典，命中！他 −7',
      see: ['你看穿了！『紀念版』是經典，他出的是冷門。', '他 −3', '', false, true, true], seeNk: '你看穿了！提示是經典，他出的是冷門。',
      readHon: ['讀對了。硬蕊剋冷門，命中！', '『自主發行』是冷門，他照實出。', true, false],
      seeGap: ['你看穿了！『紀念版』是經典，他出的是冷門。', '你 −2', '硬蕊剋冷門，但他高你 2 星以上，剋不動。比星數。', false, true, false],
      pD3: ['他唬你！他出的是硬蕊。', '你 −4', '', true, false, false, false],
      pHon: ['讀對了。硬蕊剋冷門，命中！', '他 −3', '他照實出。', false, false, true, false],
      pBb: ['他唬你！他出的是經典。', '他 −2', '經典剋硬蕊，但你高他 2 星以上，他剋不動。比星數。', true, false, false, false],
      pSee: ['你看穿了！他出的是冷門。', '他 −3', '', false, true, true, false],
      pSeeGap: ['你看穿了！他出的是冷門。', '你 −2', '硬蕊剋冷門，但他高你 2 星以上，剋不動。比星數。', false, true, false, false],
      pRead: ['他讀到你了！他出的是硬蕊。', '你 −4', '你上一手照提示剋，他就在等這招。', true, false, false, true],
      pReadMirror: ['他讀到你了！他出的是冷門。', '你 −3', '你上一手跟提示同色，他換了一招。', true, false, false, true],
      pReadThird: ['他讀到你了！他出的是經典。', '你 −5', '你防他唬人，他偏偏照實來。', true, false, false, true],
      pReadSaw: ['你看穿了！他出的是硬蕊。', '他 −3', '', false, true, true, false],
      pHalfHon: ['讀對了。硬蕊剋冷門，命中！', '他 −3', '他照實出。', false, false, true, false],
      pHalfLie: ['他唬你！他出的是硬蕊。', '你 −4', '', true, false, false, false],
      pNone: ['冷門剋經典，被剋了。', '你 −5', '', false, false, false, false],
      pNoneHon: ['讀對了。冷門剋經典，命中！', '他 −4', '', false, false, true, false],
      pFeint: ['被唬到：多扣 1'], lineOf: [true, true, true, true, true],
      mirror: '同樣是經典，比星數，他 −1', tie: '同樣是經典，比星數，一樣大，不扣。', countered: '冷門剋經典，被剋了。你 −5',
      rs: ['六手打完，比聲望條', '你剩 90%，他剩 70%：你贏', '你剩 50%，他剩 50%：一樣，算你贏'],
    };
    for (const k of Object.keys(want)) {
      const ok = JSON.stringify(R[k]) === JSON.stringify(want[k]);
      record('0-' + k, 'once', ok, ok ? JSON.stringify(R[k]) : `got ${JSON.stringify(R[k])} want ${JSON.stringify(want[k])}`);
    }
    record('0-errors', 'once', page._errors.length === 0, page._errors.join(' | ').slice(0, 300) || '0 錯誤');
  } finally { await ctx.close(); }
}

// ---------------------------------------------------------------- 每個尺寸
async function runSize(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h, { dpr: SHOTS ? 2 : 1 });
  await page.addInitScript(pageTools);
  const cdp = await ctx.newCDPSession(page);
  const errors = [];
  try {
    await boot(page);
    // ---- 1 版面（v5 手風琴；v6 王牌獨立一格：王牌固定最右、左邊 5 張平均疊、打開＝浮到最上面、右邊那幾張露右緣一條；疊著 → 打開中間那張 → 最左那張 → 王牌；封面同一個大小）
    const snapHand = () => page.evaluate(() => {
      const D = window.DipLabDuel, rect = el => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
      const rectV = el => el && Object.assign(rect(el), { vis: getComputedStyle(el).visibility !== 'hidden' });
      const root = document.querySelector('.dl');
      const rot = t => { const m = getComputedStyle(t).transform; if (!m || m === 'none') return 0; const d = new DOMMatrix(m); return Math.round(Math.atan2(d.b, d.a) * 1800 / Math.PI) / 10; };
      const tiles = [...document.querySelectorAll('.dl [data-tut=hand] .tile:not(.gone)')].map(t => ({ tut: t.dataset.tut, r: rect(t), cv: rect(t.querySelector('.cvw')), up: t.classList.contains('up'), rot: rot(t) }));
      // 每張露出來（點得到）的寬：沿著手牌那一排（沒浮起那張的 6 成高）逐 px 問 elementFromPoint 是哪一張
      //   （v6 王牌獨立一格：打開一張時右邊那幾張改左壓右、露右緣一條，「到下一張左緣」的算法不再成立；店主 11-30）
      const tl = [...document.querySelectorAll('.dl [data-tut=hand] .tile:not(.gone)')], base = tl.find(t => !t.classList.contains('up')) || tl[0];
      const strips = tl.map(() => 0);
      if (base) { const br = base.getBoundingClientRect(), y = br.top + br.height * 0.6, hr = document.querySelector('.dl [data-tut=hand]').getBoundingClientRect();
        for (let x = Math.ceil(hr.left); x < hr.right; x++) { const e = document.elementFromPoint(x + 0.5, y), t = e && e.closest && e.closest('.dl [data-tut=hand] .tile'), j = tl.indexOf(t); if (j >= 0) strips[j]++; } }
      const abs = [...document.querySelectorAll('.dl .pop .ab')].map(b => ({ tut: b.dataset.tut, top: b.classList.contains('top'), r: rect(b) }));
      const x = D.debug(), v = window.DipLabEngine.view(window.__lab.rawDuel());
      return { vh: innerHeight, vw: innerWidth, scroll: [root.scrollHeight, root.clientHeight], doc: [document.documentElement.scrollHeight, document.documentElement.scrollWidth],
        tiles, strips, abs, open: x.open, sel: x.sel, n: x.n, hand: rect(D.el('hand')), hint: rect(D.el('e-hint')), cls: root.className, bands: window.__e2e.bands(),
        you: rectV(document.querySelector('.dl .dl-p .nmrow > b')), php: rectV(D.el('p-hp')), rel: [...document.querySelectorAll('.dl .relics .rl')].map(rectV),
        st: [...document.querySelectorAll('.dl .dl-p .st > span')].map(rectV), est: [...document.querySelectorAll('.dl .dl-e .st > span')].map(rectV), ehp: rectV(D.el('e-hp')),
        under: document.querySelectorAll('.dl .nmrow .under').length,
        topAttr: x.sel && x.sel.i !== 'ace' ? window.DipLabEngine.topAttr(v.hand[x.sel.i]) : null, slotP: (document.querySelector('.dl .slot.p') || {}).className || '',
        hon: !!D.el('e-honesty'), nm: ((document.querySelector('.dl .dl-e .nm') || {}).textContent || '').trim(),
        sub: (document.querySelector('.dl .dl-e .nmrow .sub') || {}).textContent || '',
        want: ((window.DipLabContent.enemies || {})[(window.__lab.rawDuel() || { e: {} }).e.id] || {}).name || '',
        sleeve: (D.el('e-sleeve') || {}).textContent || '', slotE: (D.el('slot-e') || {}).textContent || '', thr: !!document.querySelector('.dl [data-tut=throw]'), chipRow: document.querySelectorAll('.dl .tile .chip').length,
        oldUi: document.querySelectorAll('.dl .hprompt, .dl .hand.spread').length };
    });
    const inView = (L, list) => list.every(x => x.r.l >= -0.5 && x.r.r <= L.vw + 0.5 && x.r.t >= -0.5 && x.r.b <= L.vh + 0.5);
    const noScroll = L => L.scroll[0] <= L.scroll[1] + 1 && L.doc[0] <= L.vh + 1 && L.doc[1] <= L.vw + 1;
    // 打開第 k 張（tiles 的索引）：封面跟疊著（F0）一樣大；那張整張露出來（點得到的寬＝整張）、浮起、在畫面裡；
    //   其他每張都還點得到（露出 ≥22%、≥14 px；v6 王牌獨立一格：右邊那幾張改露右緣一條）；王牌那格整張；屬性鈕在那張上面、橫向跟那張重疊、不蓋提示句；不捲動；空帶 ≤24
    const openCheck = (O, k, F0, nChips) => {
      const up = O.tiles[k], n = O.tiles.length, why = [];
      if (!up || !up.up || O.tiles.filter(t => t.up).length !== 1) why.push('浮起的不是第 ' + k + ' 張');
      if (!O.tiles.every(t => Math.abs(t.r.w - F0) < 0.6 && Math.abs(t.r.h - F0) < 0.6)) why.push('封面大小 ' + O.tiles.map(t => Math.round(t.r.w)).join('/') + ' ≠ ' + Math.round(F0));
      if (up && O.strips[k] < F0 - 1.5) why.push('打開那張只露出 ' + O.strips[k] + ' px');
      if (up && !(up.r.t < Math.min(...O.tiles.filter((t, j) => j !== k).map(t => t.r.t)) - 3)) why.push('沒浮起');
      if (!inView(O, O.tiles)) why.push('有封面在畫面外');
      O.strips.forEach((d, j) => { if (j === k) return; if (j === n - 1 ? d < F0 - 1.5 : (d < 0.22 * F0 - 0.6 || d < 14)) why.push('第 ' + j + ' 張露出 ' + Math.round(d) + ' px（' + Math.round(d / F0 * 100) + '%）'); });
      if (O.abs.length !== nChips) why.push('屬性鈕 ' + O.abs.length + ' 顆');
      if (!O.abs.every(b => b.r.w >= 44 && b.r.h >= 44)) why.push('屬性鈕小於 44');
      if (!inView(O, O.abs)) why.push('屬性鈕在畫面外');
      if (up && O.abs.length && Math.max(...O.abs.map(b => b.r.b)) > up.r.t + 0.5) why.push('屬性鈕不在那張上面');
      if (up && O.abs.length && !(Math.min(...O.abs.map(b => b.r.l)) < up.r.r && Math.max(...O.abs.map(b => b.r.r)) > up.r.l)) why.push('屬性鈕沒對著那張');
      // 審查 F1：整組屬性鈕的中心在打開那張的左右範圍裡（不會為了讓開「你」＋發燒配件跑到右邊那疊上面）
      const grp = O.abs.length ? { l: Math.min(...O.abs.map(b => b.r.l)), r: Math.max(...O.abs.map(b => b.r.r)), t: Math.min(...O.abs.map(b => b.r.t)), b: Math.max(...O.abs.map(b => b.r.b)) } : null;
      if (up && grp && ((grp.l + grp.r) / 2 < up.r.l - 0.5 || (grp.l + grp.r) / 2 > up.r.r + 0.5)) why.push('屬性鈕中心 ' + Math.round((grp.l + grp.r) / 2) + ' 不在那張 ' + Math.round(up.r.l) + '..' + Math.round(up.r.r) + ' 上面');
      // 「你」那一列：屬性鈕不蓋看得到的東西（審查 F2：蓋得到的先藏起來，不露出半截）；藏起來的一定是屬性鈕那一塊蓋到的；聲望數字不藏
      const hits = q => q && q.vis !== false && O.abs.some(b => b.r.t < q.b - 0.5 && b.r.b > q.t + 0.5 && b.r.l < q.r - 0.5 && b.r.r > q.l + 0.5);
      const nearGrp = q => grp && q.t < grp.b && q.b > grp.t && q.l < grp.r + 3 && q.r > grp.l - 3;
      if (hits(O.hint)) why.push('屬性鈕蓋到提示句');
      if (hits(O.you)) why.push('屬性鈕蓋到「你」');
      (O.rel || []).forEach((q, j) => { if (hits(q)) why.push('屬性鈕蓋到發燒配件 ' + j); });
      (O.st || []).forEach((q, j) => { if (hits(q)) why.push('屬性鈕蓋到品味／底氣 ' + j); });
      if (hits(O.php)) why.push('屬性鈕蓋到聲望數字');
      if (O.php && O.php.vis === false) why.push('聲望數字被藏起來');
      // v6 王牌獨立一格：王牌的屬性鈕蓋到最右的聲望數字時，聲望數字往左讓到屬性鈕左邊（不藏）；它挪過去蓋到的「你」／配件／品味底氣可以藏，看得到的不能被它疊到
      const nearHp = q => O.php && O.php.vis !== false && q.t < O.php.b && q.b > O.php.t && q.l < O.php.r + 3 && q.r > O.php.l - 3;
      [O.you, ...(O.rel || []), ...(O.st || [])].forEach(q => { if (q && q.vis === false && !nearGrp(q) && !nearHp(q)) why.push('藏了屬性鈕沒蓋到的「你」／配件／品味底氣'); });
      [O.you, ...(O.rel || []), ...(O.st || [])].forEach(q => { if (q && q.vis !== false && O.php && O.php.vis !== false && q.t < O.php.b - 0.5 && q.b > O.php.t + 0.5 && q.l < O.php.r - 0.5 && q.r > O.php.l + 0.5) why.push('聲望數字疊到看得到的「你」／配件／品味底氣'); });
      if (!noScroll(O)) why.push('捲動');
      if (O.bands.max > 24) why.push('空帶 ' + O.bands.max + ' px（y=' + O.bands.at + '）');
      if (O.oldUi) why.push('還有攤開／虛線框');
      return why;
    };
    // v6 王牌獨立一格（店主 11-30）：打開第 k 張＝位置都不動（只換疊的順序；取代審查 F4「只有 k 右邊那疊往右滑開」）
    const moveCheck = (O, C, k) => {
      const d = O.tiles.map((t, j) => t.r.l - C.tiles[j].r.l), why = [];
      d.forEach((x, j) => { if (Math.abs(x) > 0.6) why.push('第 ' + j + ' 張橫移了 ' + Math.round(x) + ' px'); });
      return { why, d: d.map(Math.round) };
    };
    const desc = O => `封面 ${O.tiles.map(t => Math.round(t.r.w)).join('/')} px、露出 ${O.strips.map(Math.round).join('/')} px、上緣 ${O.tiles.map(t => Math.round(t.r.t)).join('/')}；屬性鈕 ${O.abs.map(b => b.tut + (b.top ? '*' : '') + ' ' + Math.round(b.r.w) + '×' + Math.round(b.r.h) + '@' + Math.round(b.r.l) + ',' + Math.round(b.r.t)).join('、')}；最大空帶 ${O.bands.max} px`;
    {
      const F = await snapHand();
      // 店主 17:1x：水平直線（像舊版新接龍）——每張同一個上緣、不轉角；露出左邊約 3 成寬（25–35%）；封面一樣大
      const tops0 = F.tiles.map(t => Math.round(t.r.t)), flat = Math.max(...tops0) - Math.min(...tops0) <= 1 && F.tiles.every(t => !t.rot);
      // v6 王牌獨立一格（店主 11-30）：左邊 5 張平均排（前 4 張露出一樣寬、25–45%；第 5 張整張）＋縫 ≥11 px＋王牌整張在最右
      const ratio = F.strips.slice(0, -2).map((d, k) => d / F.tiles[k].r.w), okR = ratio.every(x => x >= 0.25 && x <= 0.45) && Math.max(...ratio) - Math.min(...ratio) <= 0.03;
      const gapA = F.tiles.length === 6 ? F.tiles[5].r.l - F.tiles[4].r.r : 0, okSlot = gapA >= 11 && F.strips[4] >= F.tiles[4].r.w - 1.5 && F.strips[5] >= F.tiles[5].r.w - 1.5 && F.tiles[5].r.r <= F.hand.r + 0.5 && F.tiles[5].r.r >= F.hand.r - 1;
      const F0 = F.tiles[0].r.w, same = F.tiles.every(t => Math.abs(t.r.w - F0) < 0.6 && Math.abs(t.r.h - F0) < 0.6);
      const okF = F.open == null && !F.sel && F.tiles.length === 6 && F.tiles[5].tut === 'hand-ace' && same && inView(F, F.tiles) && noScroll(F) && flat && okR && okSlot && Math.min(...F.strips) >= 14 && !F.thr && !F.chipRow && !F.oldUi && F.bands.max <= 24 && !F.under;
      record('1a', size, okF, `疊著：${F.tiles.map(t => t.tut).join(',')}；上緣 ${[...new Set(tops0)].join('/')}、轉角 ${[...new Set(F.tiles.map(t => t.rot))].join('/')}°；封面 ${F.tiles.map(t => Math.round(t.r.w)).join('/')} px，每張露出 ${F.strips.map(Math.round).join('/')} px（${ratio.map(x => Math.round(x * 100)).join('/')}%）；王牌格 縫 ${Math.round(gapA)} px、右緣 ${Math.round(F.tiles[5] ? F.tiles[5].r.r : 0)}／手牌區 ${Math.round(F.hand.r)}；都在畫面裡 ${inView(F, F.tiles)}；最大空帶 ${F.bands.max} px（y=${F.bands.at}）；丟！${F.thr ? '還在' : '沒有'}、星鈕列 ${F.chipRow}（${F.cls}）`);
      await shot(page, `${size}-0-stack.png`);
      await tapName(page, 'card-2'); await sleep(320);
      const O = await snapHand(), w2 = openCheck(O, 2, F0, 3).concat(moveCheck(O, F, 2).why);
      const okO = !w2.length && O.open === 2 && O.sel && O.sel.attr === O.topAttr && O.abs.filter(b => b.top).map(b => b.tut).join() === `chip-2-${O.topAttr}` && / pre/.test(O.slotP);
      record('1b', size, okO, `打開 card-2：${w2.join('；') || 'ok'}；${desc(O)}；跟疊著比挪了 ${moveCheck(O, F, 2).d.join('/')} px；sel ${short(O.sel)}（topAttr ${O.topAttr}）；你丟的「${O.slotP}」`);
      await shot(page, `${size}-0-open2.png`);
      await tapName(page, 'card-0'); await sleep(320);
      const U = await snapHand(), w0 = openCheck(U, 0, F0, 3).concat(moveCheck(U, F, 0).why);
      const okU = !w0.length && U.open === 0 && U.sel && U.sel.attr === U.topAttr && U.abs.filter(b => b.top).map(b => b.tut).join() === `chip-0-${U.topAttr}` && / pre/.test(U.slotP);
      record('1c', size, okU, `打開 card-0（最左）：${w0.join('；') || 'ok'}；${desc(U)}；跟疊著比挪了 ${moveCheck(U, F, 0).d.join('/')} px；sel ${short(U.sel)}`);
      await shot(page, `${size}-0-open0.png`);
      record('1d', size, !U.hon && !U.sub && U.nm === U.want && U.want, `名牌「${U.nm}」（要＝content 的新名字「${U.want}」）；副標 ${U.sub ? '「' + U.sub + '」' : '沒有'}；誠實度 ${U.hon ? '還在 DOM' : '沒有'}（FIXLIST 6）`);
      record('1e', size, /蓋著/.test(U.sleeve), `他的封套：「${U.sleeve.trim()}」；牌桌他那格：「${U.slotE.trim()}」`);
      await tapName(page, 'card-ace'); await sleep(320);
      const A = await snapHand(), wa = openCheck(A, 5, F0, 1);
      const stay = A.tiles.every((t, j) => j === 5 || (Math.abs(t.r.l - F.tiles[j].r.l) < 0.6 && Math.abs(t.r.t - F.tiles[j].r.t) < 0.6));
      const okA = !wa.length && A.open === 'ace' && A.abs.length === 1 && A.abs[0].tut === 'chip-ace' && stay;
      record('1f', size, okA, `打開王牌（最右）：${wa.join('；') || 'ok'}；其他 5 張跟疊著時同一個位置 ${stay}；${desc(A)}`);
      await shot(page, `${size}-0-openace.png`);
      // 1h 每一張都打開一次（疊著 → 點那一條）：版面＋位置都不動（v6 王牌獨立一格；原本 F4 只有右邊那疊滑開）
      const hs = [];
      for (let k = 0; k < 5; k++) {
        await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(250);
        await tapName(page, 'card-' + k); await sleep(320);
        const K = await snapHand(), mv = moveCheck(K, F, k);
        hs.push({ k, why: K.open === k ? openCheck(K, k, F0, 3).concat(mv.why) : ['打開的是 ' + K.open], d: mv.d });
      }
      record('1h', size, hs.every(x => !x.why.length), hs.map(x => `card-${x.k}：挪 ${x.d.join('/')}${x.why.length ? '（' + x.why.join('；') + '）' : ''}`).join('｜'));
      await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(250);
      // 1g 帶 3 件發燒配件（「你」那一列最擠）：每一張打開時屬性鈕的中心都在那張上面、不蓋看得到的「你」／配件／聲望數字；收回後全部出來（審查 F1／F2）
      if (INDEX) {
        await page.evaluate(() => { window.__h.opts = Object.assign({}, window.__h.opts, { relics: ['dustcover', 'stylus', 'obi'] }); });
        await remount(page, 7);
        const R0 = await snapHand(), out = [];
        for (let k = 0; k < R0.tiles.length; k++) {
          await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(250);
          await tapName(page, k === R0.tiles.length - 1 ? 'card-ace' : 'card-' + k); await sleep(320);
          const G = await snapHand(), why = openCheck(G, k, F0, k === R0.tiles.length - 1 ? 1 : 3);
          if (k === 1) await shot(page, `${size}-0-relics-open1.png`);
          out.push(`card-${k === R0.tiles.length - 1 ? 'ace' : k}：藏 ${[G.you && !G.you.vis ? '你' : '', ...G.rel.map((r, j) => r.vis ? '' : '配件' + j)].filter(Boolean).join('、') || '—'}${why.length ? '（' + why.join('；') + '）' : ''}`);
          if (why.length) out.bad = true;
        }
        await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(250);
        const Z = await snapHand();
        record('1g', size, R0.rel.length === 3 && !out.bad && !Z.under && Z.rel.every(r => r.vis) && Z.you.vis, `3 件發燒配件：${out.join('｜')}；收回後藏著的 ${Z.under}`);
        // 1i 再加品味 2／底氣 1（你）、他照第 12 位的曲線（品味／底氣都 >0）
        await page.evaluate(() => { window.__h.opts = Object.assign({}, window.__h.opts, { pos: 12, atk: 2, def: 1 }); });
        await remount(page, 7);
        const S0 = await snapHand();
        const tg = await page.evaluate(() => { const v = window.DipLabEngine.view(window.__lab.rawDuel()), U = window.DipLabContent.trial.ui, f = (t, n) => n > 0 ? t.replace('{n}', n) : '';
          return { e: document.querySelector('.dl [data-tut=e-stats]').textContent, eWant: f(U.atkShort, v.eAtk) + f(U.defShort, v.eDef), p: document.querySelector('.dl [data-tut=p-stats]').textContent, pWant: f(U.atkShort, v.pAtk) + f(U.defShort, v.pDef), v: [v.eAtk, v.eDef, v.pAtk, v.pDef] }; });
        const clear = (a, b) => !a.length || !b || Math.max(...a.map(q => q.r)) <= b.l + 0.5;
        const out2 = [];
        for (let k = 0; k < S0.tiles.length; k++) {
          await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(250);
          await tapName(page, k === S0.tiles.length - 1 ? 'card-ace' : 'card-' + k); await sleep(320);
          const G = await snapHand(), why = openCheck(G, k, F0, k === S0.tiles.length - 1 ? 1 : 3);
          if (k === 1) await shot(page, `${size}-0-stats-open1.png`);
          out2.push(`card-${k === S0.tiles.length - 1 ? 'ace' : k}：藏 ${[G.you && !G.you.vis ? '你' : '', ...G.rel.map((r, j) => r.vis ? '' : '配件' + j), ...G.st.map((r, j) => r.vis ? '' : '小籤' + j)].filter(Boolean).join('、') || '—'}${why.length ? '（' + why.join('；') + '）' : ''}`);
          if (why.length) out2.bad = true;
        }
        await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(250);
        const Z2 = await snapHand();
        const ok1i = tg.v.every(x => x > 0) && tg.e === tg.eWant && tg.p === tg.pWant && S0.st.length === 2 && S0.est.length === 2 && clear(S0.st, S0.php) && clear(S0.est, S0.ehp) && noScroll(S0) &&
          !out2.bad && !Z2.under && Z2.st.every(r => r.vis) && Z2.rel.every(r => r.vis) && Z2.you.vis;
        record('1i', size, ok1i, `他「${tg.e}」（${tg.eWant}）、你「${tg.p}」（${tg.pWant}）；不疊聲望 ${clear(S0.st, S0.php)}／${clear(S0.est, S0.ehp)}；${out2.join('｜')}；收回後藏著的 ${Z2.under}`);
        await page.evaluate(() => { const o = Object.assign({}, window.__h.opts); delete o.relics; delete o.pos; delete o.atk; delete o.def; window.__h.opts = o; });
        await remount(page, 7);
      }
    }
    // ---- 2 點一張＝在那張打開；3 點別張＝換；4 再點打開那張＝收回、點外面＝收回；4b 雙擊的第二下不收回
    {
      await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(250);
      const n0 = (await dbg(page)).n;
      await tapName(page, 'card-1'); await sleep(260);
      const r = await page.evaluate(() => {
        const D = window.DipLabDuel, E = window.DipLabEngine, v = E.view(window.__lab.rawDuel()), x = D.debug();
        return { sel: x.sel, open: x.open, top: E.topAttr(v.hand[1]), ab: [...document.querySelectorAll('.dl .pop .ab')].map(b => b.dataset.tut + (b.classList.contains('top') ? '*' : '')), n: x.n, slotP: (D.el('slot-p') || {}).className };
      });
      const ok2 = r.open === 1 && r.sel && r.sel.i === 1 && r.sel.attr === r.top && r.ab.join() === ['c', 'o', 'h'].map(a => `chip-1-${a}${a === r.top ? '*' : ''}`).join() && / pre/.test(r.slotP);
      record(2, size, ok2, `疊著點 card-1 → 打開 ${r.open}、${short(r.sel)}（topAttr ${r.top}）；屬性鈕 ${r.ab.join(',')}；你丟的「${r.slotP}」`);
      // 2t 選屬性時相剋圖旁那一行（v5 第二項小尾巴）：字＝content.triLegend 代入（你選的／它剋的／剋它的）；在中間字帶裡、不蓋提示框（含陰影 3 px）與相剋圖、
      //    不超出牌桌；提示句換成最長、兩行時也一樣（提示框往上讓）；收回手牌就藏起來
      {
        const legOf = () => page.evaluate(() => {
          const q = s => document.querySelector(s), R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
          const leg = q('.dl .trileg'), hint = q('.dl .hint'), tri = q('.dl .tri'), tcol = q('.dl .tcol'), tbl = q('.dl .dl-t');
          return { on: !leg.hidden && leg.offsetHeight > 0, tx: leg.textContent, leg: R(leg), hint: R(hint), tri: R(tri), tcol: R(tcol), tbl: R(tbl), fits: leg.scrollWidth <= leg.clientWidth + 1, lines: (tx => { const c = getComputedStyle(tx); return Math.round((tx.getBoundingClientRect().height - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / (parseFloat(c.lineHeight) || 20)); })(hint.querySelector('.tx')), pop: [...document.querySelectorAll('.dl .pop .ab')].map(R) };
        });
        const want = await page.evaluate(a => {
          const C = window.DipLabContent || {}, ZH = { c: '經典', o: '冷門', h: '硬蕊' }, beat = { o: 'c', c: 'h', h: 'o' }, by = { c: 'o', h: 'c', o: 'h' };
          return String(C.triLegend || '').replace('{a}', ZH[a]).replace('{b}', ZH[beat[a]]).replace('{c}', ZH[by[a]]);
        }, r.top);
        const geoOk = g => g.on && g.fits && g.leg.t >= g.hint.b + 3 - 0.5 && g.leg.b <= g.tcol.b + 0.5 && g.leg.l >= g.tri.r - 0.5 && g.leg.t >= g.tcol.t && g.leg.r <= g.tbl.r + 0.5
          && g.pop.every(p => p.t >= g.leg.b + 1 || p.r <= g.leg.l || p.l >= g.leg.r);   // 屬性鈕（含最高那顆）不頂進這行字（審查 11-15）
        const g1 = await legOf();
        const orig = await page.evaluate(() => document.querySelector('.dl .hint .tx').textContent);
        const longest = await page.evaluate(() => { const C = window.DipLabContent || {}, H = C.hints || {}, L = C.hintLines || {};   // 11-17：連句庫一起找最長那句
          const all = Object.values(H).flat().concat(...['one', 'half'].map(k => Object.values(L[k] || {}).flat()), L.none || []);
          return all.map(x => x.text).sort((a, b) => [...b].length - [...a].length)[0] || ''; });
        await page.evaluate(t => { document.querySelector('.dl .hint .tx').textContent = t + t.slice(0, 6); }, longest); await sleep(200);
        const g2 = await legOf();
        await page.evaluate(t => { document.querySelector('.dl .hint .tx').textContent = t; }, orig); await sleep(150);
        const ok2t = !!want && g1.tx === want && geoOk(g1) && geoOk(g2) && g2.lines >= 2;
        record('2t', size, ok2t, `「${g1.tx}」（要「${want}」）；提示框下緣 ${Math.round(g1.hint.b)}＋3 ≤ 這行 ${Math.round(g1.leg.t)}–${Math.round(g1.leg.b)} ≤ 字帶下緣 ${Math.round(g1.tcol.b)}；兩行提示（${g2.lines} 列）：${Math.round(g2.hint.b)}＋3 ≤ ${Math.round(g2.leg.t)}`);
      }
      await tapName(page, 'card-2'); await sleep(320);
      const s3 = await snapHand();
      const ov3 = s3.strips[1] < s3.tiles[1].r.w - 0.5 && s3.strips[2] >= s3.tiles[2].r.w - 1.5 && s3.strips[3] >= 14;   // v6：右邊那張（card-3）還露一條點得到
      record(3, size, s3.open === 2 && s3.sel && s3.sel.i === 2 && s3.abs.length === 3 && s3.abs.every(b => /^chip-2-/.test(b.tut)) && ov3, `點 card-2 → 換成 ${short(s3.sel)}；屬性鈕 ${s3.abs.map(b => b.tut).join(',')}；card-1 又被蓋回去、card-2 整張露出來 ${ov3}`);
      await tapName(page, 'card-2'); await sleep(400);
      const s4 = await page.evaluate(() => { const x = window.DipLabDuel.debug(); return { phase: x.phase, n: x.n, busy: x.busy, open: x.open, sel: x.sel, ab: document.querySelectorAll('.dl .pop .ab').length, leg: !document.querySelector('.dl .trileg').hidden }; });
      await tapName(page, 'card-2'); await sleep(400);
      const s4a = await dbg(page);
      await tapName(page, 'slot-e'); await sleep(350);
      const s4b = await page.evaluate(() => ({ open: window.DipLabDuel.debug().open, sel: window.DipLabDuel.debug().sel, n: window.DipLabDuel.debug().n, ab: document.querySelectorAll('.dl .pop .ab').length, leg: !document.querySelector('.dl .trileg').hidden }));
      const ok4 = s4.phase === 'choose' && s4.n === n0 && !s4.busy && s4.open == null && !s4.sel && !s4.ab && s4a.sel && s4a.sel.i === 2 && s4b.open == null && !s4b.sel && s4b.n === n0 && !s4b.ab && !s4.leg && !s4b.leg;
      record(4, size, ok4, `再點打開那張 → 收回：第 ${s4.n} 手、${s4.phase}、打開 ${s4.open}、屬性鈕 ${s4.ab}；再點 → 打開 ${short(s4a.sel)}；點牌桌（手牌外面）→ 打開 ${s4b.open}、屬性鈕 ${s4b.ab}；相剋圖旁那行收起 ${!s4.leg && !s4b.leg}`);
      const p3 = await hitPoint(page, 'dt:card-3');
      await page.touchscreen.tap(p3.x, p3.y); await sleep(120); await page.touchscreen.tap(p3.x, p3.y); await sleep(400);
      const s4c = await page.evaluate(() => window.DipLabDuel.debug().open);
      await page.touchscreen.tap(p3.x, p3.y); await sleep(400);
      const s4d = await page.evaluate(() => window.DipLabDuel.debug().open);
      record('4b', size, s4c === 3 && s4d == null, `雙擊 card-3（120 ms）→ 還開著 ${s4c}；停一下再點同一點 → 收回 ${s4d == null}`);
      // 4c 打開那張浮起 6 px：點在它封面下緣下面 3 px（底下露出來的是左邊那張）＝還是點打開那張（收回），不會打開左邊那張（審查 F3）
      const c4 = [];
      for (const k of [2, 4]) {
        await tapName(page, 'card-' + k); await sleep(320);
        const b = await page.evaluate(k => { const t = document.querySelectorAll('.dl [data-tut=hand] .tile:not(.gone)')[k].querySelector('.cv').getBoundingClientRect(); return { x: t.left + t.width * 0.4, y: t.bottom + 3 }; }, k);
        await page.touchscreen.tap(b.x, b.y); await sleep(350);
        c4.push({ k, open: await page.evaluate(() => window.DipLabDuel.debug().open) });
        await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(200);
      }
      record('4c', size, c4.every(x => x.open == null), c4.map(x => `打開 card-${x.k}、點封面下緣下 3 px → 打開 ${x.open}`).join('；'));
    }
    // ---- 5 剋中：揭曉時序、浮框、下一手
    {
      await page.evaluate(() => window.DipLabDuel.select(null));
      const f = await setup(page, 'counter');
      if (!f) record(5, size, false, '找不到能剋中的一手');
      else {
        const h0 = await page.evaluate(() => window.__e2e.hintNow());
        const p0 = await page.evaluate(() => { const v = window.DipLabEngine.view(window.__lab.rawDuel()); return (v.pile | 0) + (v.eHandN | 0); });
        await selectPlay(page, f);
        await shot(page, `${size}-1-before.png`);
        const s0 = await page.evaluate(() => window.__e2e.watchThrow());
        await throwIt(page);
        const okC = await waitCallout(page);
        const marks = await page.evaluate(() => window.__e2e.marks.slice());
        const ui = await page.evaluate(() => window.__e2e.callout()), ex = await page.evaluate(() => window.__e2e.expect());
        await sleep(400); await shot(page, `${size}-2-counter.png`);
        const backs = marks.filter(m => m.t != null && m.back);
        const firstCard = marks.find(m => m.t != null && m.card);
        const pileAt = marks.find(m => m.t != null && m.t < 250 && /\d/.test(m.pile));
        const ok5a = !s0.back && backs.length > 0 && backs.every(m => m.t < 300 && !m.card && /蓋著/.test(m.who)) && firstCard && firstCard.t >= 260 && firstCard.card === ex.eCard;
        record('5a', size, ok5a, `slot-e：${backs.length ? `${Math.round(backs[0].t)} ms「${backs[0].who}」` : '沒有蓋著'} → ${firstCard ? `${Math.round(firstCard.t)} ms 翻成 ${firstCard.card}（他丟的 ${ex.eCard}）「${firstCard.who}」` : '沒翻'}`);
        const pileN = pileAt ? +(pileAt.pile.match(/\d+/) || [])[0] : null;
        record('5b', size, pileN === p0 - 1, `他還有：丟出前 ${p0} 張，${pileAt ? Math.round(pileAt.t) + ' ms' : '—'}「${pileAt ? pileAt.pile : ''}」`);
        record('5c', size, okC && sameLines(ui, ex) && ex.kind === 'counter' && /命中/.test(ui.l1) && /^他 −\d$/.test(ui.l2) && /照實出/.test(ui.l3), `浮框 ${short(ui)}；clashText ${short([ex.l1, ex.l2, ex.l3])}`);
        const okN = await waitChoose(page);
        const h1 = await page.evaluate(() => window.__e2e.hintNow());
        const ok5d = okN && h0.rounds === '第 1／6 手' && h1.rounds === '第 2／6 手' && h1.tx && h1.tx === h1.want && h1.tx !== h0.tx && !ATTR_WORDS.test(h1.tx) && !ATTR_WORDS.test(h0.tx);
        record('5d', size, ok5d, `${h0.rounds}「${h0.tx}」→ ${h1.rounds}「${h1.tx}」`);
      }
    }
    // ---- 6–9 其他結果（每種先找一手，必要時換種子）
    for (const [n, want, test, shotName] of [
      [6, 'blocked', u => u.blocked === 'gap' && u.by === 'p' && /剋不動。比星數，$/.test(u.ui.l1) && /照實出/.test(u.ui.l3), `${size}-3-blocked.png`],
      [7, 'bluff', u => u.bluff && u.kind === 'countered' && /^他唬你！他出的是.{2}。$/.test(u.ui.l1) && /^你 −\d$/.test(u.ui.l2) && u.ui.l3 === '' && u.tip, `${size}-4-bluff.png`],   // 11-17：正式對局不念關鍵字
      [8, 'tie', u => u.kind === 'tie' && u.ui.l2 === '一樣大，不扣。' && u.chime0 && u.deck === null, null],
      [9, 'ace', u => u.blocked === 'gap' && u.by === 'e' && /剋王牌.{2}，但你高他 2 星以上，他剋不動。比星數[，。]$/.test(u.bluff ? u.ui.l3 : u.ui.l1) && !/不會被剋/.test(u.ui.l1 + u.ui.l3) && u.tipAce, `${size}-6-ace.png`],   // 他唬人時規則句在 l3
    ]) {
      await waitChoose(page);
      await page.evaluate(() => { window.__h.sfx.length = 0; window.DipLabDuel.select(null); });
      const f = await setup(page, want, 100 + n * 10);
      if (!f) { record(n, size, false, `找不到「${want}」的一手`); continue; }
      await selectPlay(page, f);
      await throwIt(page);
      const okC = await waitCallout(page);
      const ui = await page.evaluate(() => window.__e2e.callout()), ex = await page.evaluate(() => window.__e2e.expect());
      await sleep(400); if (shotName) await shot(page, shotName);
      await sleep(1200);   // ≈1.6 s：唱盤上的狀態
      const st = await page.evaluate(() => ({ deck: window.__lab.stage.clashState().deck, sfx: window.__h.sfx.slice(), log: window.__h.log.slice() }));
      const u = Object.assign({}, ex, { ui, deck: st.deck, chime0: st.sfx.some(([k, o]) => k === 'chime' && o && o.attr === null), tip: st.log.some(s => /^hint tip_bluff/.test(s)), tipAce: st.log.some(s => /^hint tip_ace/.test(s)) });
      const ok = okC && sameLines(ui, ex) && test(u);
      record(n, size, ok, `${want}：浮框 ${short([ui.l1, ui.l2, ui.l3])}${n === 8 ? `；chime(null) ${u.chime0 ? '有' : '沒有'}；唱盤 ${JSON.stringify(st.deck)}` : ''}${n === 7 ? `；tip_bluff ${u.tip ? '有' : '沒有'}` : ''}${n === 9 ? `；tip_ace ${u.tipAce ? '有' : '沒有'}` : ''}`);
      await waitChoose(page);
    }
    // ---- 10 __lab.force：counter → 1.6 s 唱盤上是你的（by p）；tie → 空盤
    for (const [k, o, test] of [['counter', { kind: 'counter', toE: 1, toP: 0 }, d => d && d.by === 'p'], ['tie', { kind: 'tie', toE: 0, toP: 0 }, d => d === null]]) {
      await remount(page, 300);
      await page.evaluate(o => window.__lab.force(o), o);
      await quickPlay(page, 0);
      await sleep(1600);
      const d = await page.evaluate(() => window.__lab.stage.clashState().deck);
      record('10-' + k, size, test(d), `force ${k} → 1.6 s clashState().deck＝${JSON.stringify(d)}`);
      await page.evaluate(() => window.__lab.force(null));
      await waitChoose(page);
    }
    // ---- 11 長按手牌封面＝唱片資訊（不選牌）
    {
      await page.evaluate(() => window.DipLabDuel.select(null));
      await page.evaluate(() => window.DipLabDuel.select(null)); await sleep(250);   // 疊著：card-2 只露出左邊一條，長按那一條
      const r = Object.assign(await hitPoint(page, 'dt:card-2'), await page.evaluate(() => ({ id: window.DipLabDuel.el('card-2').closest('.tile').dataset.card })));
      const n0 = await page.evaluate(() => window.__h.log.length);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] });
      await sleep(650);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await sleep(300);
      const st = await page.evaluate(([n0, q]) => ({ log: window.__h.log.slice(n0), modal: !!document.querySelector(q), sel: window.DipLabDuel.debug().sel, open: window.DipLabDuel.debug().open }), [n0, INFO_SEL]);
      const ok = st.log.includes('info ' + r.id) && st.modal && !st.sel && st.open == null;
      record(11, size, ok, `疊著長按 card-2 → ${st.log.join(',') || '沒有'}；唱片資訊${st.modal ? '開著' : '沒開'}；選牌 ${short(st.sel)}、打開 ${st.open}`);
      await page.evaluate(q => { const b = document.querySelector(q); if (b) b.click(); }, INFO_CLOSE);
      await sleep(250);
    }
    // ---- 16 上一手小列（店主 11-16「打完要把上一手的專輯留在檯面上」）
    {
      await waitChoose(page);
      await page.evaluate(() => window.DipLabDuel.select(null));
      await remount(page, 21);
      await page.evaluate(() => { if (!window.__lpInfoOn) { window.__lpInfoOn = true; window.__lpInfo = []; window.DipLabDuel.on('info', w => window.__lpInfo.push(w)); } });
      const LP = () => page.evaluate(() => window.__e2e.lastplay());
      const ttl = c => c ? `${c.artist || ''}《${c.album || ''}》` : '';
      // 最後一手的兩張（clash 事件裡的卡）：{ e, p } 各 { id, artist, album }
      const lastCards = () => page.evaluate(() => { const l = window.DipLabDuel.debug().last, cl = l && l.evs.find(e => e.t === 'clash'); const f = c => c ? { id: c.id, artist: c.artist, album: c.album } : null; return cl ? { e: f(cl.eCard), p: f(cl.pCard) } : { e: null, p: null }; });
      const hit = (a, b) => a && b && a.l < b.r - 0.5 && a.r > b.l + 0.5 && a.t < b.b - 0.5 && a.b > b.t + 0.5;
      const noScroll = L => L.scroll[0] <= L.scroll[1] + 1;
      // 16a 第 1 手：沒有小列、不佔高
      const A1 = await LP();
      record('16a', size, A1.n === 1 && A1.hidden && !A1.vis && (A1.lpVar === '0px' || A1.lpVar === ''), `第 ${A1.n} 手：小列 ${A1.hidden ? 'hidden' : '出現了'}；--lp ${A1.lpVar || '（沒設）'}`);
      // 第 1 手：丟第 0 張最高那色
      await quickPlay(page, 0);
      await waitCallout(page);
      const ex1 = await page.evaluate(() => window.__e2e.expect());
      const okN2 = await waitChoose(page);
      await sleep(250);
      // 16b 第 2 手開始
      const B = await LP();
      const { e: eC1, p: pC1 } = await lastCards();
      const w16b = [];
      if (!okN2 || B.n !== 2) w16b.push('沒到第 2 手（n=' + B.n + '）');
      if (B.hidden || !B.vis) w16b.push('小列沒出現');
      if (!B.e || B.e.card !== ex1.eCard) w16b.push(`他那張 ${B.e && B.e.card} ≠ 第 1 手他丟的 ${ex1.eCard}`);
      if (!B.p || B.p.card !== ex1.pCard) w16b.push(`你那張 ${B.p && B.p.card} ≠ 第 1 手你丟的 ${ex1.pCard}`);
      if (B.e && (B.e.tag !== 'BUTTON' || !B.e.cover || !B.e.vis || B.e.name !== (eC1 && eC1.album) || !/^上一手他・/.test(B.e.who) || B.e.aria !== `上一手他丟的：${ttl(eC1)}，點一下看這手細節，按住看唱片資訊`)) w16b.push('他那項：' + short(B.e));
      if (B.p && (B.p.tag !== 'BUTTON' || !B.p.cover || !B.p.vis || B.p.name !== (pC1 && pC1.album) || !/^上一手你・/.test(B.p.who) || B.p.aria !== `上一手你丟的：${ttl(pC1)}，點一下看這手細節，按住看唱片資訊`)) w16b.push('你那項：' + short(B.p));
      for (const [nm, it] of [['他', B.e], ['你', B.p]]) {
        if (!it) continue;
        if (!it.badge || it.badge.text !== '上一手' || !it.badge.vis || it.badge.contrast < 4.5) w16b.push(`${nm}那項的「上一手」籤：` + short(it.badge));
        if (!it.attr || !it.attr.gray) w16b.push(`${nm}那項的屬性字上了色（${it.attr && it.attr.rgb}）`);
      }
      if (B.fade || B.opacity < 0.99) w16b.push('挑牌時小列是淡的（' + B.opacity + '）');
      if (!(parseFloat(B.lpVar) > 0)) w16b.push('--lp ' + B.lpVar);
      // 他這手照樣整格蓋著：沒有封面、沒有 data-card、字是「蓋著」、不含他這手要出的那張
      if (!/\bpre\b/.test(B.slotE.cls) || B.slotE.card || B.slotE.cover || !/蓋著/.test(B.slotE.text)) w16b.push('他那格沒蓋著：' + short(B.slotE));
      if (B.planned && (B.slotE.html.includes(B.planned.id) || B.stripHtml.includes(B.planned.id))) w16b.push('洩漏他這手那張 ' + B.planned.id);
      if (hit(B.r, B.slotE.r) || hit(B.r, B.slotP.r)) w16b.push('小列蓋到大格');
      if (!(B.r && B.slotE.r && B.r.b <= B.slotE.r.t + 0.5)) w16b.push('小列不在大格上面');
      if (!noScroll(B) || /tighter/.test(B.cls)) w16b.push('捲動 ' + B.scroll.join('/') + '（' + B.cls + '）');
      if (B.bands.max > 24) w16b.push('空帶 ' + B.bands.max + ' px（y=' + B.bands.at + '）');
      record('16b', size, !w16b.length, `${w16b.join('；') || 'ok'}；小列 他「${B.e && B.e.who}／${B.e && B.e.name}」｜你「${B.p && B.p.who}／${B.p && B.p.name}」；籤對比 ${B.e && B.e.badge && B.e.badge.contrast}；屬性字 ${B.e && B.e.attr && B.e.attr.rgb}；--lp ${B.lpVar}；他那格「${B.slotE.text}」；空帶 ${B.bands.max} px`);
      // 16c 你挑一張（第 1 張）：你那格＝新挑的那張；小列照舊；不疊到其他東西
      await liftIt(page, 1);
      await sleep(250);
      const Cc = await LP();
      const sel1 = await page.evaluate(() => { const x = window.DipLabDuel.debug(), v = window.DipLabEngine.view(window.__lab.rawDuel()); const c = x.sel && v.hand[x.sel.i]; return c ? { i: x.sel.i, id: c.id, t: `${c.artist || ''}《${c.album || ''}》` } : null; });
      const w16c = [];
      if (!sel1 || sel1.i !== 1) w16c.push('沒打開第 1 張');
      if (!/\bpre\b/.test(Cc.slotP.cls) || !sel1 || Cc.slotP.alt !== sel1.t) w16c.push(`你那格「${Cc.slotP.alt}」（${Cc.slotP.cls}）≠ 新挑的「${sel1 && sel1.t}」`);
      if (!Cc.e || !Cc.p || Cc.e.card !== ex1.eCard || Cc.p.card !== ex1.pCard || Cc.fade) w16c.push('小列變了：' + short([Cc.e && Cc.e.card, Cc.p && Cc.p.card, Cc.fade]));
      const over = Cc.others.filter(o => hit(Cc.r, o.r));
      if (over.length) w16c.push('小列疊到 ' + over.map(o => o.q).join('、'));
      if (!Cc.others.some(o => /^ab\b/.test(o.q))) w16c.push('沒有屬性鈕');
      if (!noScroll(Cc) || /tighter/.test(Cc.cls)) w16c.push('捲動 ' + Cc.scroll.join('/'));
      if (Cc.bands.max > 24) w16c.push('空帶 ' + Cc.bands.max + ' px（y=' + Cc.bands.at + '）');
      record('16c', size, !w16c.length, `${w16c.join('；') || 'ok'}；你那格「${Cc.slotP.alt}」；量了 ${Cc.others.length} 個（${[...new Set(Cc.others.map(o => o.q))].join('、')}）；空帶 ${Cc.bands.max} px`);
      // 16d／16e 點小列兩張＝上一手詳情（11-17）；面板裡點封面＝唱片資訊（recap-e／recap-p）；✕／Esc 關掉後手牌還開著
      await page.evaluate(() => { if (!window.__rcOn) { window.__rcOn = true; window.__rcEv = []; window.DipLabDuel.on('recap', o => window.__rcEv.push(o)); window.DipLabDuel.on('recapClosed', () => window.__rcEv.push('closed')); } });
      for (const [k, side, want] of [['16d', 'e', ex1.eCard], ['16e', 'p', ex1.pCard]]) {
        await page.evaluate(() => { window.__lpInfo.length = 0; window.__rcEv.length = 0; });
        const n0 = await page.evaluate(() => window.__h.log.length);
        const pt = await hitPoint(page, `.dl .lastplay .lp.${side}`);
        if (pt) await page.touchscreen.tap(pt.x, pt.y);
        const panel = await page.waitForSelector('.dl .dl-rc', { timeout: 3000 }).then(() => true, () => false);
        await sleep(200);
        const P = await page.evaluate(() => { const el = document.querySelector('.dl .dl-rc'), dl = document.querySelector('.dl'); if (!el) return null; const a = el.getBoundingClientRect(), b = dl.getBoundingClientRect();
          return { view: el.dataset.view, n: el.dataset.n, title: (el.querySelector('.rc-t') || {}).textContent || '', cover: Math.round(a.top - b.top) <= 1 && Math.round(b.bottom - a.bottom) <= 1 && Math.abs(a.width - b.width) <= 1, held: window.DipLabDuel.debug().recap, infoNow: !!document.querySelector('#cardInfoMask') }; });
        // 面板裡點那一邊的封面＝唱片資訊
        const cv = await hitPoint(page, `.dl .dl-rc [data-rc-card="${side}"]`);
        if (cv) await page.touchscreen.tap(cv.x, cv.y);
        const modal = await page.waitForSelector(INFO_SEL, { timeout: 3000 }).then(() => true, () => false);
        const st = await page.evaluate(([n0, q]) => ({ log: window.__h.log.slice(n0), ev: window.__lpInfo.slice(), from: (document.querySelector(q) || { getAttribute: () => null }).getAttribute('data-from') }), [n0, INFO_SEL]);
        if (modal) { await page.evaluate(q => { const b = document.querySelector(q); if (b) b.click(); }, INFO_CLOSE); await page.waitForSelector(INFO_SEL, { state: 'detached', timeout: 2000 }).catch(() => {}); await sleep(200); }
        const still = await page.evaluate(() => !!document.querySelector('.dl .dl-rc'));
        if (side === 'e') await page.evaluate(() => { const b = document.querySelector('.dl .dl-rc [data-rc=x]'); if (b) b.click(); });
        else await page.keyboard.press('Escape');
        await sleep(250);
        const after = await page.evaluate(() => ({ open: window.DipLabDuel.debug().open, panel: !!document.querySelector('.dl .dl-rc'), ev: window.__rcEv.slice() }));
        const ok = !!pt && panel && P && P.view === 'hand' && P.n === '1' && /^第 1 手/.test(P.title) && P.cover && !P.infoNow && st.ev.join() === 'recap-' + side && st.log.includes('info ' + want)
          && still && !after.panel && after.open === 1 && after.ev.includes('closed');
        record(k, size, ok, `點小列${side === 'e' ? '他' : '你'}那張 → 詳情 ${panel ? (P && P.view) + ' 第 ' + (P && P.n) + ' 手「' + (P && P.title) + '」蓋住盤面 ' + (P && P.cover) : '沒開'}；面板裡點封面 → 唱片資訊 ${modal ? '開了' : '沒開'}（info ${st.ev.join(',') || '—'}；${st.log.filter(x => /^info /.test(x)).join(',') || '—'}，要 ${want}）；關掉資訊後面板還在 ${still}；${side === 'e' ? '✕' : 'Esc'} 關面板 ${!after.panel}；手牌打開 ${after.open}`);
      }
      // 16f 丟出（第 2 手）：揭曉中小列變淡、籤藏起、仍是第 1 手那兩張、還點得開
      const top = await page.evaluate(() => (document.querySelector('.dl .pop .ab.top') || {}).dataset || {});
      await tapName(page, top.tut || 'chip-1-c');
      await waitCallout(page);
      await sleep(300);
      const F1 = await LP();
      const ex2 = await page.evaluate(() => window.__e2e.expect());
      await page.evaluate(() => { window.__lpInfo.length = 0; window.__rcEv.length = 0; });
      // 揭曉中按住淡掉的小列＝唱片資訊（last-e；開著時盤面停住）；關掉後（還在揭曉中）點一下＝點牌桌（不開資訊、不開詳情；11-17）
      const lpOk = await longPress(page, ctx, '.dl .lastplay .lp.e');
      const modalF = await page.waitForSelector(INFO_SEL, { timeout: 3000 }).then(() => true, () => false);
      const evF = await page.evaluate(() => window.__lpInfo.slice());
      if (modalF) { await page.evaluate(q => { const b = document.querySelector(q); if (b) b.click(); }, INFO_CLOSE); await page.waitForSelector(INFO_SEL, { state: 'detached', timeout: 2000 }).catch(() => {}); }
      await page.evaluate(() => { window.__lpInfo.length = 0; window.__rcEv.length = 0; });
      const phF = await page.evaluate(() => window.DipLabDuel.debug().phase);
      const ptF = await hitPoint(page, '.dl .lastplay .lp.e');
      if (ptF) await page.touchscreen.tap(ptF.x, ptF.y);
      await sleep(300);
      const tapF = await page.evaluate(q => ({ info: window.__lpInfo.slice(), rc: window.__rcEv.slice(), modal: !!document.querySelector(q), panel: !!document.querySelector('.dl .dl-rc') }), INFO_SEL);
      const w16f = [];
      if (!F1.fade || F1.opacity > 0.45 || F1.opacity < 0.35) w16f.push(`沒變淡（fade ${F1.fade}、${F1.opacity}）`);
      if (!F1.e || !F1.p || !F1.e.badge || !F1.p.badge || F1.e.badge.vis || F1.p.badge.vis) w16f.push('「上一手」籤還在');
      if (!F1.e || !F1.p || F1.e.card !== ex1.eCard || F1.p.card !== ex1.pCard) w16f.push('揭曉中小列不是第 1 手：' + short([F1.e && F1.e.card, F1.p && F1.p.card]));
      if (phF !== 'resolve') w16f.push('關掉資訊時已經不在揭曉中（' + phF + '）');
      if (tapF.info.length || tapF.rc.length || tapF.modal || tapF.panel) w16f.push('揭曉中點一下開了東西：' + short(tapF));
      if (!lpOk || !modalF || !evF.includes('last-e')) w16f.push('揭曉中按住開不了唱片資訊（' + evF.join(',') + '）');
      record('16f', size, !w16f.length, `${w16f.join('；') || 'ok'}；揭曉中 opacity ${F1.opacity}、籤 ${F1.e && F1.e.badge && F1.e.badge.vis ? '看得到' : '藏起'}；小列 ${F1.e && F1.e.card}／${F1.p && F1.p.card}；按住開 ${modalF}；點一下＝牌桌（${phF}）`);
      // 16g 第 3 手：小列換成第 2 手那兩張
      const okN3 = await waitChoose(page);
      await sleep(250);
      const G = await LP();
      const ok16g = okN3 && G.n === 3 && G.vis && !G.fade && G.opacity > 0.99 && G.e && G.p && G.e.badge && G.e.badge.vis && G.p.badge && G.p.badge.vis && ex2 && G.e.card === ex2.eCard && G.p.card === ex2.pCard
        && /\bpre\b/.test(G.slotE.cls) && !G.slotE.card && !G.slotE.cover && !/tighter/.test(G.cls) && noScroll(G);
      record('16g', size, ok16g, `第 ${G.n} 手：小列 ${G.e && G.e.card}／${G.p && G.p.card}（第 2 手 ${ex2 && ex2.eCard}／${ex2 && ex2.pCard}）、淡 ${G.fade}、籤 ${G.e && G.e.badge && G.e.badge.vis}／${G.p && G.p.badge && G.p.badge.vis}；他那格「${G.slotE.text}」`);
    }
    // ---- 16h 長按淡掉的小列、按住期間跨過換手（審查 11-16）：?fast=1 下第 2 手結果收成一行（settled）那一刻，在小列他那張（第 1 手他丟的）按下不放；
    //      換手（約 150–250 ms 後）小列整列重建、換成第 2 手；長按 450 ms 才到 → 唱片資訊要開手指按下去那張，不是換上來那張
    {
      await boot(page, '&fast=1', 21);
      await quickPlay(page, 0);
      const okN2 = await waitChoose(page);
      await sleep(200);
      const n0 = await page.evaluate(() => window.__h.log.length);
      await page.evaluate(() => {
        const R = window.__race = { pressed: null, rebuilt: null, info: [] }, D = window.DipLabDuel;
        const offI = D.on('info', w => R.info.push([w, performance.now()]));
        const off = D.on('settled', () => {
          off();
          const lp = document.querySelector('.dl .lastplay'), b = lp && lp.querySelector('.lp.e'); if (!b) return;
          const r = b.getBoundingClientRect();
          R.pressed = { card: b.dataset.card, fade: lp.classList.contains('fade'), t: performance.now() };
          const mo = new MutationObserver(() => { if (R.rebuilt == null && !b.isConnected) { R.rebuilt = performance.now(); mo.disconnect(); } });
          mo.observe(lp, { childList: true });
          b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, buttons: 1, pointerId: 7, pointerType: 'touch', isPrimary: true }));
          setTimeout(offI, 3000);
        });
      });
      await quickPlay(page, 0);
      const modal = await page.waitForSelector(INFO_SEL, { timeout: 5000 }).then(() => true, () => false);
      const R = await page.evaluate(n0 => { const R = window.__race, L = window.DipLabDuel.debug().ui.lastplay;
        return { pressed: R.pressed, rebuilt: R.rebuilt, info: R.info.map(x => x[0]), infoAt: R.info.length ? R.info[0][1] : null, opened: window.__h.log.slice(n0).filter(x => /^info /.test(x)).map(x => x.slice(5)), stripNow: L.e, n: window.DipLabDuel.debug().n }; }, n0);
      if (modal) { await page.evaluate(q => { const b = document.querySelector(q); if (b) b.click(); }, INFO_CLOSE); await page.waitForSelector(INFO_SEL, { state: 'detached', timeout: 2000 }).catch(() => {}); }
      const raced = R.rebuilt != null && R.infoAt != null && R.rebuilt < R.infoAt;
      const ok = okN2 && modal && R.pressed && R.pressed.fade && raced && R.info.join() === 'last-e' && R.opened.length === 1 && R.opened[0] === R.pressed.card && R.stripNow !== R.pressed.card;
      record('16h', size, ok, `按下時小列他那張 ${R.pressed && R.pressed.card}（淡 ${R.pressed && R.pressed.fade}）；小列重建 ${raced ? '在長按到之前' : '沒趕上（' + R.rebuilt + '／' + R.infoAt + '）'}、現在是第 ${R.n} 手 ${R.stripNow}；唱片資訊開 ${R.opened.join(',') || '—'}（info ${R.info.join(',') || '—'}）`);
    }
    // ---- 12 六手比聲望（最後一手他贏、你靠聲望贏整場）＋勝利曲＋提示句每手換
    {
      await boot(page, '&fast=1&hp=10&ehp=10', 11);
      await page.evaluate(() => { window.__h.music.length = 0; window.__e2e.hints = []; });
      const seq = [{ kind: 'counter', toE: 3, toP: 0 }, { kind: 'tie' }, { kind: 'tie' }, { kind: 'tie' }, { kind: 'tie' }, { kind: 'countered', toE: 0, toP: 1 }];
      const hints = [];
      let lastP = null, ok6 = true;
      for (let k = 0; k < 6; k++) {
        if (!(await waitChoose(page))) { ok6 = false; break; }
        hints.push(await page.evaluate(() => window.__e2e.hintNow()));
        await page.evaluate(o => window.__lab.force(o), seq[k]);
        lastP = await quickPlay(page, 0);
        await page.waitForFunction(k => { const x = window.DipLabDuel.debug(); return x.busy || x.n > k + 1 || window.__h.ended; }, k, { timeout: 5000 }).catch(() => {});
      }
      // 16i 打完、大章在中間（?fast=1 大章約停 750 ms）：小列淡著留在原位、籤藏起、沒有空帶（審查 11-16：收起會在牌桌上緣留 40–48 px 白）
      const kost = ok6 && await page.waitForFunction(() => !!document.querySelector('.dl .kost.on'), null, { timeout: 8000 }).then(() => true, () => false);
      await sleep(120);
      const O = kost ? await page.evaluate(() => window.__e2e.lastplay()) : null;
      {
        const w16i = [];
        if (!O) w16i.push('沒看到大章');
        else {
          if (!/\bover\b/.test(O.cls)) w16i.push('盤面沒有 .over');
          if (!O.vis || O.opacity < 0.35 || O.opacity > 0.45) w16i.push(`小列沒淡著留著（看得到 ${O.vis}、opacity ${O.opacity}）`);
          if (!O.e || !O.p || !O.e.badge || !O.p.badge || O.e.badge.vis || O.p.badge.vis) w16i.push('「上一手」籤還在');
          if (O.bands.max > 24) w16i.push('空帶 ' + O.bands.max + ' px（y=' + O.bands.at + '）');
          if (!(O.r && O.slotE.r && O.slotE.r.t - O.r.b >= 0 && O.slotE.r.t - O.r.b <= 6)) w16i.push('大格沒緊接在小列下面（' + (O.r && O.slotE.r ? Math.round(O.slotE.r.t - O.r.b) : '?') + ' px）');
        }
        record('16i', size, !w16i.length, `${w16i.join('；') || 'ok'}；打完 小列 opacity ${O && O.opacity}、${O && O.e && O.e.card}／${O && O.p && O.p.card}；空帶 ${O && O.bands.max} px`);
      }
      const okO = ok6 && await waitOver(page);
      await sleep(400);
      const R = await page.evaluate(() => ({ ended: window.__h.ended && { by: window.__h.ended.by, win: window.__h.ended.win, pHp: window.__h.ended.pHp, eHp: window.__h.ended.eHp },
        pct: (() => { const d = window.__lab.rawDuel(); return d && window.DipLabEngine.pctPair(d.p.hp, d.p.max, d.e.hp, d.e.max); })(),
        stamp: [((document.querySelector('.dl .kost b') || {}).textContent || ''), ((document.querySelector('.dl .kost small') || {}).textContent || '')],
        music: window.__h.music.slice(), last: window.__e2e.expect(), tip: window.__h.log.some(s => /^hint tip_rounds/.test(s)) }));
      const ok = okO && R.ended && R.ended.by === 'rounds' && R.ended.win && R.last.kind === 'countered' && R.stamp[0] === '六手打完，比聲望條' && R.pct && R.stamp[1] === `你剩 ${R.pct.p}%，他剩 ${R.pct.e}%：你贏` && R.stamp[1] === '你剩 90%，他剩 70%：你贏';
      record('12a', size, ok, `結束 ${short(R.ended)}；最後一手 ${R.last && R.last.kind}；大章「${R.stamp.join('／')}」`);
      record('12b', size, R.music.length === 1 && R.music[0] === lastP && lastP === R.last.pCard, `勝利曲 ${JSON.stringify(R.music)}（你最後丟的 ${lastP}；最後一手他贏、整場你贏）`);
      record('12c', size, R.tip, `tip_rounds ${R.tip ? '有' : '沒有'}`);
      const okH = hints.length === 6 && hints.every((x, k) => x.tx && x.tx === x.want && !ATTR_WORDS.test(x.tx) && x.rounds === `第 ${k + 1}／6 手` && (k === 0 || x.tx !== hints[k - 1].tx));
      record('12d', size, okH, hints.map(x => `${x.rounds}「${x.tx}」`).join(' '));
    }
    // ---- 13 最後一手 KO（你 KO 他；他 KO 你）
    {
      await boot(page, '&ehp=3', 21);
      await page.evaluate(() => { window.__h.music.length = 0; });
      const f = await setup(page, 'kill', 21);
      if (!f) record('13a', size, false, '找不到一手 KO');
      else {
        await selectPlay(page, f);
        await throwIt(page);
        // 大章一出現（盤面還在、還沒淡出）就停格截圖；之後才等 onEnd
        await page.waitForFunction(() => !!document.querySelector('.dl .kost.on'), null, { timeout: 8000 }).catch(() => {});
        await sleep(550);
        await shot(page, `${size}-5-ko.png`);
        const okO = await waitOver(page);
        const R = await page.evaluate(() => ({ ended: window.__h.ended && { by: window.__h.ended.by, win: window.__h.ended.win }, stamp: ((document.querySelector('.dl .kost b') || {}).textContent || ''), music: window.__h.music.slice(), last: window.__e2e.expect() }));
        record('13a', size, okO && R.ended.by === 'hp' && R.ended.win && R.stamp === '品味勝出' && R.music.length === 1 && R.music[0] === R.last.pCard, `你 KO 他：${short(R.ended)}「${R.stamp}」勝利曲 ${JSON.stringify(R.music)}（你丟的 ${R.last.pCard}）`);
      }
      await remount(page, 22);
      await page.evaluate(() => { window.__h.ended = null; window.__h.music.length = 0; window.__lab.force({ kind: 'countered', toE: 0, toP: 99 }); });
      await quickPlay(page, 0);
      const okO = await waitOver(page);
      await sleep(500);
      const R = await page.evaluate(() => ({ ended: window.__h.ended && { by: window.__h.ended.by, win: window.__h.ended.win }, stamp: ((document.querySelector('.dl .kost b') || {}).textContent || ''), music: window.__h.music.slice(), last: window.__e2e.expect() }));
      record('13b', size, okO && R.ended.by === 'hp' && !R.ended.win && R.stamp === '聲望歸零' && R.music.length === 1 && R.music[0] === R.last.eCard, `他 KO 你：${short(R.ended)}「${R.stamp}」勝利曲 ${JSON.stringify(R.music)}（他丟的 ${R.last.eCard}）`);
      await page.evaluate(() => window.__lab.force(null));
    }
    // ---- 14 autoplay（走正常點擊流程）打完一場
    {
      await boot(page, '&fast=1', 31);
      await page.evaluate(() => { window.__lab.autoplay('thoughtful', { animated: true }); });   // index.html：animated＝走盤面的點擊流程（harness 不看第二個參數）
      const okO = await waitOver(page, 60000);
      const R = await page.evaluate(() => ({ ended: window.__h.ended && { by: window.__h.ended.by, win: window.__h.ended.win }, hands: window.DipLabDuel.debug().hands.length, calls: window.DipLabDuel.debug().hands.every(x => x.ui && x.ui.call && x.ui.call.on && x.ui.call.l1) }));
      record(14, size, okO && R.hands >= 1 && R.calls, `autoplay thoughtful：${short(R.ended)}、${R.hands} 手、每手浮框 ${R.calls ? '有' : '缺'}`);
    }
  } catch (e) {
    errors.push(String(e && e.stack || e));
    record('x', size, false, '例外：' + String(e && e.message || e).slice(0, 300));
  } finally {
    const errs = page._errors.concat(errors.length ? [] : []);
    record(15, size, errs.length === 0 && page._badLocal.length === 0, (errs.join(' | ') || '0 錯誤') + (page._badLocal.length ? '；本機檔案載不到：' + page._badLocal.join(',') : ''));
    await ctx.close();
  }
}

const browser = await launch();
try {
  await synthetic(browser);
  for (const [w, h] of SIZES) await runSize(browser, w, h);
} finally { await browser.close(); }
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} PASS` + (failed.length ? `，FAIL：${failed.map(r => '#' + r.n + '[' + r.size + ']').join(' ')}` : '') + (SHOTS ? `\n截圖：${SHOTS}` : ''));
process.exit(failed.length ? 1 : 0);
