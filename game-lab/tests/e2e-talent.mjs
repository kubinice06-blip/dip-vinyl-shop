// game-lab/tests/e2e-talent.mjs：v9 天賦線第二段（畫面）端對端測試（dev/v9/SPEC.md 第 3 節；施工筆記 dev/v9/build/NOTES-TAL.md「第二段（畫面）」）。
//   需要靜態伺服器（repo 根目錄）：python3 -m http.server 8765
//   node game-lab/tests/e2e-talent.mjs
//   環境變數（見 e2e-lib.mjs）：LAB_BASE／LAB_URL；LAB_SIZES（預設四個尺寸 390x664,375x548,430x932,360x640）；TAL_ONLY＝只跑這幾項（例 1,3）；
//   TAL_BASE＝「開關關著＝跟改版前一樣」對照用的 git ref（第 9 項；預設 2ba3da8f3＝v9 底座）：game-lab-base/ 底下的請求由這支直接用 `git show <ref>:game-lab/<檔>` 回應
//     （跟 game-lab/ 同源＝localStorage 共用，同一份存檔兩邊各開一次樂歷頁比 DOM）；
//   TAL_SHOTS＝截圖資料夾（每個畫面、每個狀態一張）
//
// 字一律從 content 讀（C.v9.tal.ui；新字都在那裡），數字照設定（C.v9.tal.nodes），格子、排照 E.boardView 的 rows：設定加排／加格，這支不用改。
// 點擊一律真點（page.touchscreen；tapReady＝等它真的點得到再點）。種存檔、跳位、強制輸贏才用 evaluate。
//
// 每個尺寸：
//   1  老存檔（Lv5、舊七條點過 開局錢 2／酬勞 1、唱片櫃五箱各 6 張、還沒挑本命）：標題第二行真點 → 樂歷頁兩個分頁「天賦｜階梯與熟練度」、天賦在前、小圓點；
//      退點那一句（一行、點了才收；save.seen.talMoved）→ 點掉 → 關掉再開不再出；天賦點＝等級−1（舊七條退回來）；排照設定的順序（本命→怎麼找→隨身）、
//      本命那格「還沒挑本命／挑一箱 ›」、怎麼找那排「先挑本命」、每一格 名字＋短效果＋「1 點」（橘）；字 ≥12px、格子 ≥44 高、整頁不捲；
//      階梯分頁：沒有「Lv8 戰力天賦」、格數＝做好的格 −1；備用說情那組（＋／－、新手保底）在天賦分頁
//   2  沒挑本命：點「老闆幫你留」→ 說明卡「先挑本命」＋「挑一箱 ›」→ 挑本命（13 箱、沒擁有過的「還沒有」按不下去、擁有的「擁有 6 張」）整張在畫面裡 →
//      點一箱 → 「就挑爵士」→ save.career.board.fav、本命那格換成那一箱、怎麼找那排可以買
//   3  買／換／摘要：買老闆幫你留（買了直接在用＝黑底「在用」、點數 −1）→ 買多看一張（換它在用、留的那格「買了」）→ 改用老闆幫你留（不花點）→ 買預支；
//      「下一趟」摘要每一行＝E.boardView().lines（＝content 的句子帶本命名字與數字）；挑了本命之後再開挑本命：多一顆「先不挑本命」、整張還在畫面裡
//   4  全部重配：格子全回「1 點」、本命留著、點數回到等級−1、吐司「點數都退回來了。」
//   5  點數不夠、等級不夠：Lv2 買了一格（點數 0）→ 另一格說明卡「買（1 點）」按不下去＋「還差 1 點」（橘）；隨身那排只有一行「Lv 3 開放」；
//      Lv1：每一排都只有「Lv N 開放」
//   6  真的開一趟（標題推門）：board {本命, 老闆幫你留, 預支} → run.v9.tal.board 照存檔、錢＝新帳號 +$1,500、沒有舊七條（run.talent 沒有、品味底氣照新帳號）；
//      暫停 →「這一趟我帶了什麼」每一行＝樂歷頁「下一趟」那幾行、整張在畫面裡；之後改樂歷頁的板子 → 暫停那段不變（照開局快照）
//   7  「本」字四個地方（共用 coverHTML {fav}／favTagHTML()／.lb-fav）：上場面板（格子＋包包）、包包面板、櫃檯那一箱、戰利品列（多看的那一張多一條「多看的一張」）；
//      每一個封面：是本命唱片＝有「本」、讀屏字接「・本命唱片」；不是＝沒有。換一批：櫃檯配件那頁多一列「換一批」→ 真點 → 這一輪換過了
//   8  履歷：有本命的一趟輸掉結算 → career.board.best[那一箱]＝走到的位數 → 樂歷頁「本命履歷」那一行
//   9  開關關著（content 一設好就把 C.v9.tal.rules 全關）：同一份存檔，樂歷頁、標題第二行的 DOM 跟 TAL_BASE 的頁面逐字相同；暫停沒有那一段、包包沒有「本」
//   每項最後看主控台 0 錯誤。任何 FAIL → exit 1。
import path from 'path';
import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import { launch, newPage as newPage0, SIZES, record, results, sleep, Q, URL0, SEED, jsClick, tapAt, tapReady, waitScreen, noScroll, scrollOk, openTitle, answerBargain, duelReady, lootReady, luSkip } from './e2e-lib.mjs';
// 合進對決線（2026-12-14）：對決線的 e2e-lib 開頁預設補 &v9=0（LAB_V9；既有的 e2e 照「沒有 v9」的畫面寫），那會連盆栽、天賦一起關掉。
//   這一支是照「網址不帶 v9＝照 content」寫的（預覽分支的 e2e-lib 沒有這個預設），所以開頁預設 v9 '1'（＝不補網址）；個別測項自己給 opts.v9 或網址寫 &v9= 的照舊
const newPage = (browser, w, h, opts) => newPage0(browser, w, h, Object.assign({ v9: '1' }, opts || {}));

const CN0 = createRequire(import.meta.url)('../content.js'), MARKET = ((CN0.waveC || {}).stall || {}).mode === 'market';
const LAD8 = 8 + ((CN0.lineup || {}).on ? 1 : 0) + (MARKET ? 3 : 0);                 // 樂歷頁階梯做好的格數（同 e2e-career）
const DECK = ((((CN0.v9 || {}).duel || {}).rules || {}).deck) === true;               // v9 整包輪流（12-22）：沒有上場面板、沒有替補＝Lv3 那一格換成「開打換一張台上的唱片」（店主 12-23），格數不變
const LADT = LAD8 - 1;                                                                // 板子開著不列「戰力天賦」
const LV3 = CN0.career.ui.ladder[DECK ? 'swap1' : 'bench'], LV3NO = CN0.career.ui.ladder[DECK ? 'bench' : 'swap1'];   // Lv3 那一格寫的、不該寫的
const HERE = path.dirname(new URL(import.meta.url).pathname);
const REPO = path.resolve(HERE, '../..');
const ONLY = (process.env.TAL_ONLY || '').split(',').filter(Boolean).map(Number);
const want = n => !ONLY.length || ONLY.includes(n);
const BASE = process.env.TAL_BASE || '2ba3da8f3';
const SHOTS = process.env.TAL_SHOTS || '';
const C = (page, f, a) => page.evaluate(f, a);
const J = x => JSON.stringify(x);
const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));
const errTx = page => `錯誤 ${errs(page).length}${errs(page).length ? '：' + errs(page).slice(0, 2).join(' / ') : ''}`;
const ORANGE = 'rgb(179, 89, 0)';
async function shot(page, size, name) { if (SHOTS) { try { await page.screenshot({ path: path.join(SHOTS, `tal-${size}-${name}.png`) }); } catch (_) {} } }

// ---- 底座頁面（TAL_BASE 的 game-lab，路徑 game-lab-base/）----
const D_DIR = new URL('.', URL0), B_DIR = new URL('../game-lab-base/', D_DIR);
const QB = (extra = '&fast=1') => `${B_DIR.href}index.html?debug=1&seed=${SEED}${extra}`;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const baseCache = new Map();
function baseFile(p) {
  if (baseCache.has(p)) return baseCache.get(p);
  let b = null;
  try { b = execFileSync('git', ['-C', REPO, 'show', BASE + ':game-lab/' + p], { maxBuffer: 512 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (_) { b = null; }
  baseCache.set(p, b); return b;
}
const WORDS139 = [['這一輪的說情用完才用', '說情用完才用'], ['戰力', '對決'], ['戰利品列金邊機率', '挑唱片時金邊機率'], ['<b>重抽</b>', '<b>再翻一次</b>'], ['每趟多一次重抽', '每趟多一次'], ['算命攤第 2 張免費', '鑑定攤第 2 張免費'], ['看他牌組三色比例', '看他三種各帶幾張'], ['新手保底', '新手多一次'],
  ['解鎖階梯', '每一級開什麼'], ['挖寶攤多一張蓋牌', '挖寶攤多蓋一張'], ['菁英', '達人'], ['種子格 4 格', '開局可帶 4 張'], ['抽一張盤進唱片櫃', '送一張盤進唱片櫃'], ['異端流', '硬蕊流'],
  ['改了下一趟開局才算', '下一趟生效'], ['輸了剩下的錢 10%', '輸了，餘錢 10%'], ['輸了免費再一次', '輸了可重打']];   // 最後一個：店主 2026-12-30 起一律叫硬蕊流
async function serveBase(ctx) {
  await ctx.route(u => u.origin === B_DIR.origin && u.pathname.startsWith(B_DIR.pathname), async route => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname.slice(B_DIR.pathname.length)) || 'index.html';
    const b = p.includes('..') ? null : baseFile(p);
    if (!b) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, contentType: MIME[path.extname(p).toLowerCase()] || 'application/octet-stream', body: b });
  });
}
// 開關關著：content.js 一設 window.DipLabContent 就把天賦那一塊的規則全關（＝E.talOn false；底座那一頁沒有這一塊＝什麼都不改）
//   deck: true＝連 v9 整包輪流也關（底座那一頁沒有它；舊的上場面板要關掉它才有）；tal: false＝天賦照開
async function talOff(page, o = {}) {
  await page.addInitScript(o => {
    let v; Object.defineProperty(window, 'DipLabContent', { configurable: true, get() { return v; },
      set(x) { v = x; try { const V = x && x.v9, R = V && V.tal && V.tal.rules; if (R && o.tal !== false) Object.keys(R).forEach(k => { R[k] = false; }); if (o.deck && V && V.duel && V.duel.rules) V.duel.rules.deck = false; } catch (_) {} } });
  }, o);
}
async function watchToasts(page) {
  await page.addInitScript(() => {
    window.__toasts = [];
    const start = () => new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('lb-toast')) window.__toasts.push(n.textContent); })))
      .observe(document.documentElement, { childList: true, subtree: true });
    if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
  });
}
const toasts = page => C(page, () => (window.__toasts || []).slice());

// ---- 種存檔 ----
// 一份 v8 存檔：樂歷 Lv o.lv（drawn 到這一級都抽過＝不跑補級）、o.spent（舊七條）、o.board（save.career.board）、
//   o.bins：唱片櫃這幾箱各擁有 o.per（預設 6）張（照 E.favIndex 的箱）；o.run：{ pos, ace, board（直接蓋 run.v9.tal.board）、set }＝有一趟在打（照存檔的 career 開：E.talentArgs）
async function seedTal(page, o) {
  await page.evaluate(o => {
    const E = window.DipLabEngine, Cn = window.DipLabContent, IX = E.favIndex(Cn);
    const lv = o.lv || 1;
    const career = { key: 'e2e-tal', xp: E.careerXpAt(Cn, lv), spent: Object.assign({}, o.spent || {}), off: false, prof: Object.assign({ hall: 0, pearl: 0, heresy: 0 }, o.prof || {}), tree: { hall: {}, pearl: {}, heresy: {} }, drawn: [], banked: true, lastGain: null };
    for (let n = 2; n <= lv; n++) career.drawn.push(n);
    if (o.board) career.board = JSON.parse(JSON.stringify(o.board));
    if (o.pts) career.pts = Object.assign({ hall: 0, pearl: 0, heresy: 0 }, o.pts);
    const ace = (o.run && o.run.ace) || o.run0 || 'hall';
    const s = { v: 8, seen: Object.assign({ night: true, apexPick: true, unlockHint: true, aceSwap: true, tip_v8tag: true }, o.seen || {}), learned: {}, settings: { fastAnim: false, sound: false, autoNext: true }, player: null, run: null,
      runs: [{ seedKey: '20261101', runNo: 1, ace: 'hall', result: 'dead', reached: 4, bestStreak: 2, taken: 1, wins: 3, level: 2, checkpoints: [] }], best: { far: 4, checkpoints: [], bestStreak: 2 },
      shelf: {}, relics: [], tutorialDone: true, prologueDone: true, lastAce: ace, lastBargain: null, career };
    s.shelf[Cn.aces[ace]] = { at: 'e2e#1', seen: true, own: true, src: 'start' };
    (Cn.gifts[ace] || []).forEach(id => { s.shelf[id] = { at: 'e2e#1', seen: true, own: true, src: 'gift' }; });
    (o.bins || []).forEach(b => (IX.by[b] || []).slice(0, o.per || 6).forEach(id => { s.shelf[id] = { at: 'e2e#1', seen: true, own: true, src: 'run' }; }));
    if (o.run) {
      const own = id => !!(s.shelf[id] && s.shelf[id].own);
      const r = E.newRun(Cn, Object.assign({ seedKey: o.run.seedKey || '20261106', runNo: 1, ace, prologue: false, relics: [] }, E.talentArgs(Cn, career, { owned: own })));
      r.tut = false; r.farBefore = 4;
      const ch = E.bargainPolicy(r, Cn); if (ch) E.choose(r, Cn, ch);
      if (o.run.pos) E.jumpTo(r, Cn, o.run.pos);
      if (o.run.board && r.v9 && r.v9.tal) r.v9.tal.board = JSON.parse(JSON.stringify(o.run.board));
      Object.assign(r, o.run.set || {});
      r.bag.forEach(id => { if (!s.shelf[id]) s.shelf[id] = { at: 'e2e#1', seen: false }; });
      s.run = r;
    }
    localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  }, o);
}
// 箱子的量尺：天賦設定裡的箱照 favIndex 張數由多到少
const binsBySize = page => C(page, () => { const E = window.DipLabEngine, Cn = window.DipLabContent, IX = E.favIndex(Cn); return Cn.v9.tal.bins.slice().sort((a, b) => (IX.by[b] || []).length - (IX.by[a] || []).length); });
const TU = page => C(page, () => { const Cn = window.DipLabContent; return Object.assign({}, Cn.v9.tal.ui, { nodesCfg: Cn.v9.tal.nodes, binsCfg: Cn.v9.tal.bins.slice(), zh: Object.fromEntries(Cn.v9.tal.bins.map(b => [b, Cn.bins[b].zh])),
  points: Cn.career.ui.points, respecDone: Cn.career.ui.respecDone, powerName: Cn.career.ui.ladder.power, plea: (Cn.career.ui.names || {}).plea, safety: (Cn.career.ui.names || {}).safety, nTx: Object.fromEntries(Object.keys(Cn.v9.tal.nodes).map(k => [k, Cn.v9.tal.nodes[k].n != null ? window.DipLabEngine.moneyText(Cn.v9.tal.nodes[k].n) : ''])) }); });
// 這一頁的 E.boardView（owned＝唱片櫃擁有的，跟畫面 ownFn 一樣）
const view = page => C(page, () => { const S = window.__lab.save; return window.DipLabEngine.boardView(window.DipLabContent, S.career, id => !!(S.shelf[id] && S.shelf[id].own)); });
// 天賦樹（E.tr9View）與它的字；倍數寫國字
const t9V = (page, t) => C(page, t => window.DipLabEngine.tr9View(window.DipLabContent, window.__lab.save.career, t), t);
const FT = page => C(page, () => { const Cn = window.DipLabContent; return Object.assign({}, Cn.v9.tal.ui.fac, { title: Cn.career.ui.title, power: Cn.career.ui.ladder.power }); });
const zhX = x => Object.assign({}, x, x.mul ? { mul: { 2: '兩', 3: '三' }[x.mul] || x.mul } : {});
const fxOf = (F, N) => fill(F.fx[N.id], Object.assign(zhX(N.x), { n: N.vals.join('／') }));
const lean = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v && Object.keys(v).length));   // 存檔裡沒點過的派是空的
const N0 = (d, id) => d.rows.flatMap(R => R.nodes).find(n => n.id === id);
const t9Dom = page => C(page, () => {
  const pg = document.querySelector('.lb-page'); if (!pg) return null;
  const tx = e => (e ? e.textContent.trim() : null), sc = pg.querySelector('.lb-scroll');
  return { top: tx(pg.querySelector('.lb-top .tt')), over: sc.scrollHeight - sc.clientHeight, pts: tx(pg.querySelector('.t9-pt b')), root: [...pg.querySelectorAll('.t9-root .tx p')].map(tx), resetDis: (pg.querySelector('[data-a=t9reset]') || {}).disabled,
    tabs: [...pg.querySelectorAll('.t9-sw [data-t9]')].map(b => ({ t: b.getAttribute('data-t9'), tx: tx(b), on: b.classList.contains('on'), dot: !!b.querySelector('.cx-dot') })),
    rows: [...pg.querySelectorAll('.t9-l')].map(l => ({ tx: tx(l), lk: l.classList.contains('lk'), nodes: [...l.nextElementSibling.querySelectorAll('.t9-n')].map(b => ({ id: b.getAttribute('data-tn'), k: +b.getAttribute('data-k'), nm: b.querySelector('b').firstChild.textContent, pips: b.querySelectorAll('.pp i').length,
      fx: tx(b.querySelector('p:not(.pay)')), pay: tx(b.querySelector('.pay')), on: b.classList.contains('on'), own: b.classList.contains('own'), can: b.classList.contains('can'), now: tx(b.querySelector('u.now')) })) })) };
});
const board = page => C(page, () => JSON.parse(JSON.stringify((window.__lab.save.career || {}).board || null)));

// ---- 量畫面 ----
// 樂歷頁現在畫的：分頁、退點那句、頭、每一排、摘要、履歷、說情那組、重配
const careerDom = page => C(page, () => {
  const pg = document.querySelector('.lb-page'); if (!pg) return null;
  const tx = e => (e ? e.textContent.trim() : null);
  return {
    tabs: [...pg.querySelectorAll('.cx-tabs [data-tab]')].map(b => ({ t: b.getAttribute('data-tab'), tx: b.textContent.trim(), on: b.classList.contains('on'), dot: !!b.querySelector('.cx-dot') })),
    moved: tx(pg.querySelector('.tl-moved')), pts: tx(pg.querySelector('.cx-head .pts')), lv: tx(pg.querySelector('.cx-head .lv')),
    rows: [...pg.querySelectorAll('.tl-row')].map(R => ({ id: R.getAttribute('data-row'), lock: R.classList.contains('lock'), need: R.classList.contains('need'), hd: tx(R.querySelector('.tl-hd b')), sm: tx(R.querySelector('.tl-hd small')),
      txt: R.textContent.trim(), fav: R.querySelector('.tl-fav') ? { none: R.querySelector('.tl-fav').classList.contains('none'), v: tx(R.querySelector('.tl-fav .v')), ow: tx(R.querySelector('.tl-fav .ow')), go: tx(R.querySelector('.tl-fav .go')) } : null,
      cells: [...R.querySelectorAll('.tl-cell')].map(b => ({ id: b.getAttribute('data-node'), nm: tx(b.querySelector('.nm')), sh: tx(b.querySelector('.sh')), st: tx(b.querySelector('.st')), on: b.classList.contains('on'), own: b.classList.contains('own'), buy: b.classList.contains('buy'),
        h: b.getBoundingClientRect().height, bg: getComputedStyle(b).backgroundColor, stC: b.querySelector('.st') ? getComputedStyle(b.querySelector('.st')).color : null })) })),
    next: [...pg.querySelectorAll('.tl-next p')].map(p => p.textContent.trim()), nextT: tx(pg.querySelector('.tl-next .tt')),
    best: [...pg.querySelectorAll('.tl-best li')].map(p => p.textContent.trim()), bestNone: tx(pg.querySelector('.tl-best p.sub')),
    plea: !!pg.querySelector('[data-buy=plea]'), safety: [...pg.querySelectorAll('.cx-row.auto b')].map(b => b.textContent.trim()), oldRows: [...pg.querySelectorAll('.cx-row[data-id]')].map(r => r.getAttribute('data-id')),
    respec: pg.querySelector('[data-a=respec]') ? { dis: pg.querySelector('[data-a=respec]').disabled } : null,
    ladder: [...pg.querySelectorAll('.cx-ladder li')].map(li => li.textContent.trim()),
  };
});
// 字最小幾 px（看得到、自己有字的元素）、按得到的東西最矮幾 px
const sizes = (page, sel, hit) => C(page, ([sel, hit]) => {
  let min = 99, at = '', minH = 999, hAt = '';
  for (const e of document.querySelectorAll(sel + ' *')) {
    if (!e.getClientRects().length) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const f = parseFloat(cs.fontSize); if (f < min) { min = f; at = (e.className || e.tagName) + '「' + e.textContent.trim().slice(0, 10) + '」'; }
  }
  for (const e of document.querySelectorAll(hit)) { const h = e.getBoundingClientRect().height; if (h && h < minH) { minH = h; hAt = (e.className || e.tagName) + '「' + e.textContent.trim().slice(0, 10) + '」'; } }
  return { min, at, minH, hAt };
}, [sel, hit]);
// 彈出的那張卡整張在畫面裡（.lb-modal 自己不捲）
const modalFit = page => C(page, () => {
  const m = document.querySelector('.lb-modal'), p = m && m.querySelector('.pane'); if (!p) return null;
  const r = p.getBoundingClientRect();
  return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), vh: innerHeight, vw: innerWidth, over: m.scrollHeight - m.clientHeight, ok: r.top >= 0 && r.bottom <= innerHeight + 0.5 && r.left >= 0 && r.right <= innerWidth + 0.5 && m.scrollHeight - m.clientHeight <= 1 };
});
// 「本」字對帳：sel 底下每一個有「藝人《專輯》」讀屏字的封面／格子，是本命唱片 ⇔ 有 .lb-fav（讀屏字接「・本命唱片」）
const favAudit = (page, sel) => C(page, sel => {
  const E = window.DipLabEngine, Cn = window.DipLabContent, r = window.__lab.run, mk = Cn.v9.tal.ui.markAria, key = {};
  for (const id of Object.keys(Cn.cards)) { const c = Cn.cards[id]; (key[c.artist + '《' + c.album + '》'] = key[c.artist + '《' + c.album + '》'] || []).push(id); }
  const out = { n: 0, fav: 0, marks: 0, bad: [] };
  for (const e of document.querySelectorAll(sel)) {
    const al = e.getAttribute('aria-label') || '', m = al.match(/^([^《]*《[^》]*》)/); if (!m || !key[m[1]]) continue;
    const want = key[m[1]].some(id => E.favHit(r, Cn, id)), has = !!e.querySelector('.lb-fav'), aria = al.indexOf('・' + mk) >= 0;
    out.n++; if (want) out.fav++; if (has) out.marks++;
    if (want !== has || want !== aria) out.bad.push(m[1] + (want ? '缺本' : '多本'));
  }
  return out;
}, sel);
const pageOpen = page => page.waitForSelector('.lb-page .cx-page', { timeout: 5000 }).then(() => true, () => false);
const modalOpen = (page, cls) => page.waitForSelector(`.lb-modal .pane.${cls}, .lb-modal.${cls}, .lb-modal .${cls}`, { timeout: 4000 }).then(() => true, () => false);
const modalGone = page => page.waitForFunction(() => !document.querySelector('.lb-modal'), null, { timeout: 4000 }).then(() => true, () => false);
// 標題 → 第二行（樂歷 Lv…）真點 → 樂歷頁
async function openCareer(page) {
  if (!(await tapReady(page, '.lb-foot.cxline button', 6000))) return false;
  const ok = await pageOpen(page); await sleep(500); return ok;
}
async function closeCareer(page) { await tapReady(page, '.lb-page [data-a=close]', 4000); await page.waitForFunction(() => !document.querySelector('.lb-page'), null, { timeout: 4000 }).catch(() => {}); await sleep(400); }
// 樂歷頁某一格（data-row／data-node）在捲動區裡要先捲進來（真人會捲）：用 scrollIntoView 停在中間，再真點
async function tapIn(page, sel) {
  await C(page, s => { const e = document.querySelector(s); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await sleep(250);
  return tapReady(page, sel, 4000);
}
// 說明卡主鈕
const cardDom = page => C(page, () => {
  const m = document.querySelector('.lb-modal'); if (!m) return null;
  const tx = e => (e ? e.textContent.trim() : null), b = m.querySelector('.mfoot [data-a], .mfoot .lb-btn.pri');
  return { rw: tx(m.querySelector('.tl-rw')), h: tx(m.querySelector('h2')), fx: tx(m.querySelector('.tl-fx')), need: tx(m.querySelector('.tl-need')), lack: tx(m.querySelector('.tl-lack')),
    lackC: m.querySelector('.tl-lack') ? getComputedStyle(m.querySelector('.tl-lack')).color : null, main: b ? { a: b.getAttribute('data-a'), tx: tx(b), dis: b.disabled } : null };
});
// 挑本命那張
const favDom = page => C(page, () => {
  const m = document.querySelector('.lb-modal'); if (!m) return null;
  const tx = e => (e ? e.textContent.trim() : null);
  return { h: tx(m.querySelector('h2')), hint: tx(m.querySelector('.tl-hint span')), clear: tx(m.querySelector('.tl-clear')),
    bins: [...m.querySelectorAll('.tl-bin')].map(b => ({ id: b.getAttribute('data-bin'), nm: tx(b.querySelector('.nm')), sm: tx(b.querySelector('small')), dis: b.disabled, sel: b.classList.contains('sel'), h: b.getBoundingClientRect().height })),
    go: m.querySelector('[data-a=go]') ? { tx: tx(m.querySelector('[data-a=go]')), dis: m.querySelector('[data-a=go]').disabled } : null };
});
// 來客畫面（「下一位」那顆）
const nightReady = (page, ms = 25000) => page.waitForFunction(() => window.__lab && window.__lab.screen() === 'night' && !!document.querySelector('.lb-night [data-a=go]') && !window.__lab.going(), null, { timeout: ms }).then(() => true, () => false);
// 標題「推門」之後走到來客畫面：挑種子先不挑、過場卡點掉、特價箱照點、對白往下（同 e2e-career driveToNight）
async function driveToNight(page, ms = 45000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await C(page, () => window.__lab.screen() === 'night' && !!document.querySelector('.lb-night [data-a=go]'))) { await sleep(500); return true; }
    if (await page.$('.lb-sheet.cxcard')) { await jsClick(page, '.lb-sheet.cxcard .lb-btn[data-a=next]'); await sleep(350); continue; }
    if (await page.$('.lb-sheet.apxpick.p9 [data-a=ok]')) { await sleep(450); await jsClick(page, '.lb-sheet.apxpick.p9 [data-a=ok]'); await sleep(400); continue; }   // 12-30 起每趟開局先挑流派與名盤（不只一種可以選才出現）：照預設的帶
    if (await page.$('.lb-sheet.seeds [data-a=none]')) { await sleep(450); await jsClick(page, '.lb-sheet.seeds [data-a=none]'); await sleep(300); continue; }
    if (await answerBargain(page)) { await sleep(300); continue; }
    if (await page.$('.lb-dq .nx.on.choice')) await jsClick(page, '.lb-dq');
    await sleep(200);
  }
  return false;
}
// 點 ▼ 往下走，直到對決／選單／結算（同 e2e-career advance）
async function advance(page, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await C(page, () => ({ scr: window.__lab.screen(), duel: !!(window.__lab.rawDuel() && !window.__lab.rawDuel().over), going: window.__lab.going(),
      menu: [...document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt')].map(b => b.textContent), nx: !!document.querySelector('.lb-dq .nx.on') }));
    if (s.scr === 'end') return { at: 'end' };
    if (s.scr === 'duel' && s.duel && !s.going) { await sleep(450); return { at: 'duel' }; }
    if (s.menu.length) { await sleep(400); return { at: 'menu', menu: s.menu }; }
    if (s.nx) await jsClick(page, '.lb-dq');
    await sleep(180);
  }
  return { at: 'timeout' };
}
async function loseToEnd(page, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const a = await advance(page, Math.max(1000, ms - (Date.now() - t0)));
    if (a.at === 'end') { await sleep(1200); return true; }
    if (a.at === 'duel') { await C(page, () => window.__lab.forceLose()); await sleep(300); continue; }
    if (a.at === 'menu') { await jsClick(page, `.lb-dq .lb-dqopt[data-i="${a.menu.length > 1 ? a.menu.length - 1 : 0}"]`); await sleep(400); continue; }
    return false;
  }
  return false;
}
// 來客畫面真點「下一位」→ 對決可以出牌（藏家的場景、上場面板照帶過）
async function toDuel(page) {
  await luSkip(page, 800);
  if (!(await tapReady(page, '.lb-night [data-a=go]', 8000))) return false;
  const t0 = Date.now();
  while (Date.now() - t0 < 30000) {
    if (await duelReady(page, 1500)) return true;
    const a = await advance(page, 1500);
    if (a.at === 'menu') await jsClick(page, '.lb-dq .lb-dqopt[data-i="0"]');
  }
  return false;
}
const pauseDom = page => C(page, () => {
  const m = document.querySelector('.lb-modal'); if (!m) return null;
  const s = m.querySelector('.tl-run');
  return { has: !!s, tt: s ? s.querySelector('.tt').textContent.trim() : null, lines: s ? [...s.querySelectorAll('p')].map(p => p.textContent.trim()) : [] };
});
async function openPause(page) {
  if (!(await tapReady(page, '[data-a=pause]', 5000))) return false;
  return page.waitForSelector('.lb-modal', { timeout: 4000 }).then(() => true, () => false);
}

async function runSize(browser, w, h) {
  const size = `${w}x${h}`;
  const LV5 = { lv: 5, spent: { money: 2, pay: 1 }, bins: ['jazz', 'rock', 'soul', 'tw', 'citypop'] };

  // ---------------------------------------------------------------- 1 一排五格、五層格子、點一格
  // ---------------------------------------------------------------- 2 疊三次、二選一換、點數不夠、等級沒到、全部收回
  if (want(1) || want(2)) {
    const { ctx, page } = await newPage(browser, w, h); await watchToasts(page);
    try {
      // 老存檔：Lv5、舊七條點過、熟練度 heresy 300（沒有技能點＝照比例換：300×0.2＝60＝2 點）
      await openTitle(page, Q()); await seedTal(page, Object.assign({ prof: { heresy: 300 }, run0: 'heresy' }, LV5)); await openTitle(page, Q());
      const F = await FT(page), opened = await openCareer(page), d = await t9Dom(page), V = await t9V(page, 'heresy');
      const ns = await noScroll(page), sz = await sizes(page, '.lb-page', '.lb-page .t9-sw button, .lb-page .t9-n, .lb-page .t9-f button');
      await shot(page, size, '1a-tree');
      const tabsOk = J(d.tabs.map(t => [t.t, t.tx, t.on])) === J([['heresy', F.name.heresy, true], ['hall', F.name.hall, false], ['pearl', F.name.pearl, false], ['shop', F.shop, false], ['lv', F.lv, false]]) && d.tabs[0].dot && !d.tabs[1].dot && !d.tabs[4].dot;
      const rootOk = J(d.root) === J(F.root.heresy.map(x => fill(x, { mul: '兩' }))), ptsOk = V.pts.n === 2 && d.pts === fill(F.left, { n: 2 });
      const nodesOk = d.rows.length === 5 && d.rows.every((R, i) => { const X = V.rows[i]; return R.tx.startsWith(fill(F.tier, { k: F.kth[i], n: X.lv }) + (X.one ? '・' + F.one : '')) && R.lk === !X.open &&
        J(R.nodes.map(n => [n.id, n.nm, n.pips, n.fx, n.pay, n.on, n.can])) === J(X.nodes.map(N => [N.id, F.node[N.id], N.max, fxOf(F, N), X.one && F.pay[N.id] ? fill(F.pay[N.id], zhX(N.x)) : null, N.on, N.can === 'buy'])); });
      record(1, size, opened && d.top === fill(F.title, { n: 5 }) && tabsOk && rootOk && ptsOk && nodesOk && d.over <= 1 && sz.min >= 12 && sz.minH >= 44 && scrollOk(ns) && !errs(page).length,
        `開頁 ${opened}「${d.top}」；五格 ${J(d.tabs.map(t => t.tx + (t.on ? '*' : '') + (t.dot ? '•' : '')))}；一直有 ${J(d.root)}；${d.pts}（熟練度 300 換 ${V.pts.n} 點）；五層格子 ${nodesOk}；要捲 ${d.over}；字最小 ${sz.min}（${sz.at}）、最矮 ${Math.round(sz.minH)}（${sz.hAt}）；捲 ${J(ns)}；${errTx(page)}`);
      // 1b 等級那一格：Lv 幾、每一級開什麼（沒有天賦點、熟練度）
      const t2 = await tapReady(page, '.lb-page [data-t9=lv]'); await sleep(450);
      const L = await careerDom(page), ns2 = await noScroll(page), sz2 = await sizes(page, '.lb-page', '.lb-page .t9-sw button'), all = await C(page, () => document.querySelector('.lb-page').textContent);
      await shot(page, size, '1b-lv');
      const treeLv = await C(page, () => window.DipLabContent.career.ladder.filter(x => x.needs === 'tree').map(x => window.DipLabContent.career.ui.ladder[x.key]));
      record('1b', size, t2 && treeLv.every(x => L.ladder.some(t => t.includes(x))) && L.ladder.some(t => t.includes(LV3)) && !L.ladder.some(t => t.includes(LV3NO)) && !L.ladder.some(t => t.includes(F.power)) && !/天賦點|熟練/.test(all) && !L.pts && sz2.min >= 12 && scrollOk(ns2) && !errs(page).length,
        `等級 ${t2}：${L.ladder.length} 格、天賦樹那幾級都在 ${treeLv.every(x => L.ladder.some(t => t.includes(x)))}（${J(treeLv)}）；沒有天賦點、熟練度 ${!/天賦點|熟練/.test(all)}；字最小 ${sz2.min}；捲 ${J(ns2)}；${errTx(page)}`);

      // 2：Lv14、每派 3 點（20＋21＋24＝65）：疊三次的點三下、第四下沒點數＝那一格閃；沒開的層點了什麼都不變；二選一換；全部收回要按兩下
      await seedTal(page, { lv: 14, seen: { talMoved: true }, bins: ['jazz'], pts: { heresy: 65, hall: 200, pearl: 0 }, run0: 'heresy' }); await openTitle(page, Q()); await openCareer(page);
      const tap = async id => { const ok = await tapIn(page, `.lb-page [data-tn=${id}]`); await sleep(160); return ok; };
      const h0 = await t9V(page, 'heresy');
      const a1 = await tap('chain'), v1 = await t9Dom(page), a2 = await tap('chain'), a3 = await tap('chain'), v3 = await t9Dom(page), V3 = await t9V(page, 'heresy');
      const chain = v3.rows[0].nodes[0];
      await tap('raw'); const no1 = await C(page, () => !!document.querySelector('.lb-page .t9-pt.no')), B3 = await board(page);
      const lkTap = await tap('pent'), no2 = await C(page, () => !!document.querySelector('.lb-page .t9-l.no')) || await C(page, () => !document.querySelector('.lb-page [data-tn=pent]') || !document.querySelector('.lb-page [data-tn=pent]').getClientRects().length);
      const B4 = await board(page);
      await shot(page, size, '2a-chain3');
      const step1 = h0.pts.left === 3 && a1 && v1.rows[0].nodes[0].k === 1 && v1.pts === fill(F.left, { n: 2 }) && a2 && a3 && chain.k === 3 && chain.on && chain.now === String(V3.rows[0].nodes[0].vals[2]) && v3.pts === fill(F.left, { n: 0 }) && no1 && J(lean(B3.fac)) === J({ heresy: { chain: 3 } }) && no2 && J(B4) === J(B3);
      // 經典流：5 點 → 和聲 1、重低音、長銷（二選一兩格都點開＝後點的那格在用），再點重低音＝換回來（不扣點）
      await tapReady(page, '.lb-page [data-t9=hall]'); await sleep(350);
      const c0 = await t9V(page, 'hall'); await tap('tie'); await tap('bass'); const c1 = await t9Dom(page); await tap('long'); const c2 = await t9Dom(page); await tap('bass'); const c3 = await t9Dom(page), cB = await board(page);
      const N3 = (d, id) => d.rows.flatMap(R => R.nodes).find(n => n.id === id);
      const step2 = c0.pts.left >= 3 && N3(c1, 'bass').on && !N3(c1, 'long').on && !N3(c2, 'bass').on && N3(c2, 'bass').own && N3(c2, 'long').on && N3(c3, 'bass').on && !N3(c3, 'long').on && N3(c3, 'long').own && c3.pts === fill(F.left, { n: c0.pts.left - 3 }) && c2.pts === c3.pts && J(lean(cB.use)) === J({ hall: { 3: 'bass' } });
      await shot(page, size, '2b-one');
      // 全部收回：第一下變成一句話、第二下才收；只收這一派
      const r1 = await tapIn(page, '.lb-page [data-a=t9reset]'); await sleep(200);
      const ask = await C(page, () => document.querySelector('.lb-page [data-a=t9reset]').textContent), rB1 = await board(page);
      await shot(page, size, '2c-reset');
      const r2 = await tapIn(page, '.lb-page [data-a=t9reset]'); await sleep(350);
      const c4 = await t9Dom(page), rB = await board(page), ts = await toasts(page);
      const step3 = r1 && ask === fill(F.resetAsk, { t: F.name.hall }) && J(rB1.fac) === J(cB.fac) && r2 && c4.pts === fill(F.left, { n: c0.pts.left }) && c4.rows.every(R => R.nodes.every(n => !n.k)) && ts.includes(F.resetDone) && J(lean(rB.fac)) === J({ heresy: { chain: 3 } }) && c4.resetDis;
      record(2, size, step1 && step2 && step3 && !errs(page).length,
        `連播點三下 ${chain.k}（亮 ${chain.now}）、點數 ${v1.pts}→${v3.pts}、沒點數閃 ${no1}、沒開的層 ${no2}、存檔 ${J(B4.fac)} ${step1}；二選一 重低音→長銷→重低音 ${J([N3(c1, 'bass').on, N3(c2, 'long').on, N3(c3, 'bass').on])}、${c3.pts}、use ${J(cB.use)} ${step2}；` +
        `全部收回「${ask}」→ ${c4.pts}、${J(rB.fac)} ${step3}；${errTx(page)}`);
    } catch (e) { record('1-2', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 3 共用：本命、怎麼找、隨身、備用說情、副修（不用點數，點一格就換）
  // ---------------------------------------------------------------- 4 副修（Lv25 起）、點滿
  if (want(3) || want(4)) {
    const { ctx, page } = await newPage(browser, w, h); await watchToasts(page);
    try {
      await openTitle(page, Q()); await seedTal(page, Object.assign({ seen: { talMoved: true } }, LV5)); await openTitle(page, Q());
      const T = await TU(page), F = await FT(page);
      await openCareer(page); await tapReady(page, '.lb-page [data-t9=shop]'); await sleep(400);
      const d0 = await careerDom(page), x0 = await C(page, () => [...document.querySelectorAll('.lb-page .tl-row')].map(R => [R.getAttribute('data-row'), R.classList.contains('lock'), (R.querySelector('.tl-hd small') || {}).textContent]));
      const o0 = await C(page, () => { const b = document.querySelector('.lb-page .lb-scroll'); return b.scrollHeight - b.clientHeight; });
      const sz0 = await sizes(page, '.lb-page', '.lb-page .tl-cell, .lb-page .tl-fav, .lb-page .t9-sw button');
      await shot(page, size, '3a-shop');
      const rowsOk = J(x0) === J([['fav', false, T.rowFav], ['find', false, T.needFav], ['kit', false, fill(T.rowPick, { n: 2 })], ['plea', true, fill(T.rowLock, { n: 20 })], ['sub', true, fill(T.rowLock, { n: 25 })]]);
      const cellTx = id => ({ nm: T.node[id], sh: fill(T.fx[id], { n: T.nTx[id], bin: '' }).replace(/。$/, '') });
      const cells = d0.rows.flatMap(R => R.cells), cellsOk = cells.length === 5 && ['peek', 'blind', 'cash', 'swap'].every(id => { const c = cells.find(x => x.id === id), e = cellTx(id); return c.nm === e.nm && c.sh === e.sh; });
      // 沒挑本命：點怎麼找那一格＝直接開「挑本命」
      const t1 = await tapIn(page, '.tl-cell[data-node=keep]'); await page.waitForSelector('.lb-modal .tl-bins', { timeout: 4000 }).catch(() => {}); await sleep(400);
      const p1 = await favDom(page), f1 = await modalFit(page), sz = await sizes(page, '.lb-modal', '.lb-modal .tl-bin, .lb-modal .mfoot .lb-btn');
      await shot(page, size, '3b-picker');
      const VB = (await view(page)).rows.find(R => R.id === 'fav').bins, ownOf = id => (VB.find(b => b.id === id) || {}).own | 0;
      const binsOk = p1 && J(p1.bins.map(b => b.id)) === J(T.binsCfg) && p1.bins.length === 13 && LV5.bins.every(id => ownOf(id) >= 6) && p1.bins.some(b => b.dis) &&
        p1.bins.every(b => b.nm === T.zh[b.id] && (ownOf(b.id) > 0 ? !b.dis && b.sm === fill(T.favOwn, { n: ownOf(b.id) }) : b.dis && b.sm === T.favNo)) && !p1.clear && p1.go && p1.go.dis && p1.h === T.favTitle && p1.hint === T.favHint;
      const t3 = await tapIn(page, '.lb-modal .tl-bin[data-bin=jazz]'); await sleep(250);
      const t4 = await tapReady(page, '.lb-modal [data-a=go]'); await modalGone(page); await sleep(400);
      const d2 = await careerDom(page), fav2 = d2.rows.find(R => R.id === 'fav');
      const favOk = t1 && binsOk && f1 && f1.ok && sz.min >= 12 && sz.minH >= 44 && t3 && t4 && fav2.fav && !fav2.fav.none && fav2.fav.v === T.zh.jazz && fav2.fav.go === T.favChange;
      // 點一格就換：留 → 多看一張；隨身：預支 → 換一批
      const on = async id => { await tapIn(page, `.tl-cell[data-node=${id}]`); await sleep(300); const q = await careerDom(page); return q.rows.flatMap(R => R.cells).filter(c => c.on).map(c => c.id); };
      const s1 = await on('keep'), s2 = await on('peek'), s3 = await on('cash'), s4 = await on('swap'), B5 = await board(page), V5 = await view(page);
      await shot(page, size, '3c-picked');
      const swOk = J([s1, s2, s3, s4]) === J([['keep'], ['peek'], ['peek', 'cash'], ['peek', 'swap']]) && J(B5.on) === J({ find: 'peek', kit: 'swap' }) && B5.fav === 'jazz' && V5.next && V5.next.find === 'peek' && V5.next.kit === 'swap';
      // 挑了本命再開：多一顆「先不挑本命」
      await tapIn(page, '.lb-page .tl-fav'); await page.waitForSelector('.lb-modal .tl-bins', { timeout: 4000 }).catch(() => {}); await sleep(350);
      const p3 = await favDom(page), f3 = await modalFit(page); await tapReady(page, '.lb-modal [data-x]'); await modalGone(page); await sleep(250);
      record(3, size, rowsOk && cellsOk && sz0.min >= 12 && sz0.minH >= 44 && o0 <= 60 && favOk && swOk && p3 && p3.clear === T.favClear && f3 && f3.ok && !errs(page).length,
        `排 ${rowsOk ? 'ok' : J(x0)}；格子字 ${cellsOk}；要捲 ${o0}；字最小 ${sz0.min}、最矮 ${Math.round(sz0.minH)}（${sz0.hAt}）；挑本命 ${favOk}（${p1 && p1.bins.length} 箱、在畫面裡 ${J(f1)}）；點一格就換 ${J([s1, s2, s3, s4])} ${swOk}；再開 ${p3 && p3.clear}；${errTx(page)}`);

      // 4：Lv32：備用說情有了、副修挑一派（用到第一層）；硬蕊流整棵點滿
      const full = { chain: 3, raw: 1, over: 3, scare: 1, full: 1, ramp: 1, echo: 3, stay: 1, pent: 1 };
      await seedTal(page, { lv: 32, seen: { talMoved: true }, bins: ['jazz'], pts: { heresy: 1560, hall: 0, pearl: 0 }, board: { fac: { heresy: full }, use: { heresy: { 3: 'ramp', 5: 'pent' } } }, run0: 'heresy' }); await openTitle(page, Q()); await openCareer(page);
      const g0 = await t9Dom(page), sf = await sizes(page, '.lb-page', '.lb-page .t9-n'), tO = await tapIn(page, '.lb-page [data-tn=open]'); await sleep(300);
      const g1 = await t9Dom(page), GV = await t9V(page, 'heresy');
      await shot(page, size, '4a-full');
      const fullOk = g0.pts === fill(F.left, { n: 1 }) && tO && g1.pts === F.full && GV.pts.left === 0 && g1.rows.every(R => R.nodes.every(n => n.k === n.pips)) && N0(g1, 'open').on && N0(g1, 'pent').own && !g1.tabs[0].dot && g1.over <= 60 && sf.min >= 12 && sf.minH >= 44;
      await tapReady(page, '.lb-page [data-t9=shop]'); await sleep(350);
      const u0 = await C(page, () => [...document.querySelectorAll('.lb-page [data-sub]')].map(b => [b.getAttribute('data-sub'), b.textContent.trim(), b.classList.contains('on')]));
      const u1 = await tapIn(page, '.lb-page [data-sub=hall]'); await sleep(250); const uB = await board(page), a1 = await C(page, () => { const E = window.DipLabEngine, S = window.__lab.save; return E.talentArgs(window.DipLabContent, S.career, {}).tree; });
      await shot(page, size, '4b-sub');
      await tapIn(page, '.lb-page [data-sub=""]'); await sleep(250); const uB2 = await board(page);
      const plea = await C(page, () => { const e = document.querySelector('.lb-page [data-row=plea]'); return e ? [e.classList.contains('lock'), e.textContent.trim()] : null; });
      const subOk = J(u0) === J([['', F.sub.none, true], ['heresy', F.name.heresy, false], ['hall', F.name.hall, false], ['pearl', F.name.pearl, false]]) && u1 && uB.sub === 'hall' && a1.sub === 'hall' && a1.rows === 1 && !uB2.sub && plea && !plea[0] && plea[1].includes(F.auto);
      record(4, size, fullOk && subOk && !errs(page).length, `硬蕊流 ${g0.pts}→${g1.pts}、整棵 ${g1.rows.every(R => R.nodes.every(n => n.k === n.pips))}、要捲 ${g1.over} ${fullOk}；副修 ${J(u0)} → ${J(uB && uB.sub)}（開局 ${J(a1 && [a1.sub, a1.rows])}）→ ${J(uB2 && uB2.sub)}；備用說情 ${J(plea)} ${subOk}；${errTx(page)}`);
    } catch (e) { record('3-4', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 5 新帳號（Lv1）：每一層都還沒開、共用每一排都寫 Lv N 開放
  if (want(5)) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q()); await seedTal(page, { lv: 1, bins: ['jazz'], pts: { heresy: 3 }, run0: 'heresy' }); await openTitle(page, Q());
      const T = await TU(page), F = await FT(page);
      if (!(await C(page, () => !!document.querySelector('.lb-foot.cxline button')))) await C(page, () => window.__lab.openPage('career')); else await openCareer(page);
      await pageOpen(page); await sleep(400);
      const d = await t9Dom(page); await shot(page, size, '5a-lv1');
      const t0 = await tapReady(page, '.lb-page [data-t9=shop]'); await sleep(350);
      const s = await careerDom(page), ns = await noScroll(page); await shot(page, size, '5b-lv1-shop');
      const lockOk = s.rows.length === 5 && s.rows.every(R => R.lock && !R.cells.length && !R.fav && /^Lv \d+ 開放$/.test(R.sm));
      record(5, size, d.rows.length === 5 && d.rows.every(R => R.lk) && d.pts === fill(F.left, { n: 0 }) && d.over <= 1 && !d.tabs.some(t => t.dot) && t0 && lockOk && scrollOk(ns) && !errs(page).length,
        `五層都還沒開 ${d.rows.every(R => R.lk)}、${d.pts}、要捲 ${d.over}；共用 ${J(s.rows.map(R => R.id + ':' + R.sm))} ${lockOk}；捲 ${J(ns)}；${errTx(page)}`);
    } catch (e) { record(5, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 6 真的開一趟：快照、錢、沒有舊七條；暫停「這一趟我帶了什麼」
  if (want(6)) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q());
      await seedTal(page, Object.assign({}, LV5, { seen: { talMoved: true }, run0: 'heresy', pts: { heresy: 200, hall: 0, pearl: 0 }, board: { fav: 'jazz', own: {}, on: { find: 'keep', kit: 'cash' }, fac: { heresy: { chain: 2, raw: 1, scare: 1 } }, use: {} } }));
      await openTitle(page, Q());
      const T = await TU(page), F6 = await FT(page);
      await openCareer(page);
      const VC = await view(page), exp6 = [fill(F6.runMain, { t: F6.name.heresy, list: F6.node.chain + ' 2、' + F6.node.raw + '、' + F6.node.scare })].concat(VC.lines);
      await closeCareer(page);
      const base = await C(page, () => { const r = window.DipLabEngine.newRun(window.DipLabContent, { seedKey: 'e2e-base', runNo: 1, ace: 'hall' }); return { atk: r.atk, def: r.def, maxHp: r.maxHp, money: r.money }; });
      const pushed = await tapReady(page, '[data-a=push]', 6000);
      const night = pushed && await driveToNight(page);
      const r = await C(page, () => { const r = window.__lab.run; return { ace: r.ace, board: r.v9 && r.v9.tal ? r.v9.tal.board || null : null, tree: r.v9 && r.v9.tal ? r.v9.tal.tree || null : null, money: r.money, atk: r.atk, def: r.def, maxHp: r.maxHp, talent: r.talent || null, payMul: r.payMul || null }; });
      const BR = await C(page, () => window.DipLabEngine.boardRun(window.__lab.run, window.DipLabContent));
      const runOk = r.ace === 'heresy' && J(r.tree) === J({ heresy: { chain: 2, raw: 1, scare: 1 } }) && J(r.board) === J({ fav: 'jazz', find: 'keep', kit: 'cash' }) && r.money === base.money + T.nodesCfg.cash.n && r.atk === base.atk && r.def === base.def && r.maxHp === base.maxHp && !r.talent && !r.payMul;
      // 暫停
      await nightReady(page, 8000);
      const op = await openPause(page); await sleep(500);
      // 字看自己加的那一段（暫停頁原本的「每首約 1 MB…」小字是 11px，不是這一批的）；鈕看整頁、字沒有擠出鈕外（「繼續｜回標題」併成一列那兩顆）
      const pz = await pauseDom(page), f = await modalFit(page), sz = await sizes(page, '.lb-modal .tl-run', '.lb-modal .lb-menu button');
      const go2 = await C(page, () => { const r = document.querySelector('.lb-modal .row.go2'); return r ? { n: r.querySelectorAll('.lb-btn').length, tight: [...document.querySelectorAll('.lb-modal .lb-btn')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.getAttribute('data-a')) } : null; });
      await shot(page, size, '6a-pause');
      await tapReady(page, '.lb-modal [data-x]', 3000); await modalGone(page);
      // 樂歷頁改板子（換多看一張）→ 暫停那段不變
      await C(page, () => { const S = window.__lab.save, E = window.DipLabEngine, Cn = window.DipLabContent; const a = E.boardUse(Cn, S.career, 'find', 'peek'); if (a.ok) S.career = a.career; const b = E.tr9Reset(Cn, S.career, 'heresy'); if (b.ok) S.career = b.career; localStorage.setItem('dipGameLab_v1', JSON.stringify(S)); });
      await openPause(page); await sleep(400);
      const pz2 = await pauseDom(page);
      await tapReady(page, '.lb-modal [data-x]', 3000); await modalGone(page);
      record(6, size, pushed && night && runOk && op && pz && pz.has && pz.tt === T.runTitle && J(pz.lines) === J(exp6) && J(VC.lines) === J(BR.lines) && f && f.ok && sz.min >= 12 && sz.minH >= 44 &&
        go2 && go2.n === 2 && !go2.tight.length && J(pz2.lines) === J(pz.lines) && !errs(page).length,
        `推門 ${pushed}、來客 ${night}；run ${J(r)}（新帳號 ${J(base)}）；暫停 ${op}：${J(pz)}；該寫的 ${J(exp6)}；在畫面裡 ${J(f)}；字最小 ${sz.min}（${sz.at}）、鈕最矮 ${Math.round(sz.minH)}；` +
        `繼續｜回標題 ${J(go2)}；改了板子之後 ${J(pz2 && pz2.lines)}；${errTx(page)}`);
    } catch (e) { record(6, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 7 「本」字四個地方、換一批
  if (want(7)) {
    const { ctx, page } = await newPage(browser, w, h); await watchToasts(page);
    try {
      await openTitle(page, Q());
      // 7a 上場面板（第 16 位換輪）＋包包：本命＝包包第一張有箱的那張的箱
      const favSeed = async pg => { await seedTal(pg, Object.assign({}, LV5, { seen: { talMoved: true }, run: { pos: 16, ace: 'pearl' } }));
        return C(pg, () => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')), E = window.DipLabEngine, Cn = window.DipLabContent, IX = E.favIndex(Cn);
        const id = s.run.bag.find(x => IX.of[x] && Cn.v9.tal.bins.includes(IX.of[x])); const b = id ? IX.of[id] : null;
        if (b && s.run.v9 && s.run.v9.tal) s.run.v9.tal.board = { fav: b }; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); return b; }); };
      const B = await favSeed(page);
      await openTitle(page, Q()); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 15000); await sleep(1200);
      // 整包輪流開著＝沒有上場面板：另開一頁把那一條關掉，量舊的上場面板上的「本」字
      const q2 = DECK ? await newPage(browser, w, h) : null, pL = q2 ? q2.page : page;
      if (q2) { await talOff(pL, { tal: false, deck: true }); await openTitle(pL, Q()); await favSeed(pL); await openTitle(pL, Q()); await jsClick(pL, '[data-a=cont]'); await waitScreen(pL, 'night', 15000); await sleep(1200); }
      // 這一輪還沒挑上場（lineupDue）：上場列右端「換」＝開上場面板（真點）
      const luOpen = () => pL.waitForSelector('#panel > .lb-sheet.lineup [data-a=luGo]', { timeout: 6000 }).then(() => true, () => false);
      let lu = await luOpen();
      if (!lu && await tapReady(pL, '[data-a=luSwap]', 5000)) lu = await luOpen();
      await sleep(600);
      const aLu = await favAudit(pL, '.lb-sheet.lineup .lb-cv');
      await shot(pL, size, '7a-lineup');
      const noLu = !q2 || !(await page.$('.lb-sheet.lineup, [data-a=luSwap]')), errL = q2 ? errs(pL).length : 0;
      if (q2) await q2.ctx.close(); else await luSkip(page, 1500);
      await nightReady(page, 8000);
      const tb = await tapReady(page, '[data-a=bag]', 5000); await page.waitForSelector('.lb-sheet.bag', { timeout: 4000 }).catch(() => {}); await sleep(600);
      const aBag = await favAudit(page, '.lb-sheet.bag .lb-cv');
      await shot(page, size, '7b-bag');
      await jsClick(page, '.lb-sheet.bag [data-a=close]'); await sleep(400);
      record('7a', size, !!B && noLu && !errL && lu && aLu.n > 0 && aLu.fav > 0 && !aLu.bad.length && tb && aBag.n > 0 && aBag.fav > 0 && !aBag.bad.length && !errs(page).length,
        `本命 ${B}；整包輪流沒有上場面板 ${noLu}；舊的上場面板 ${lu}：${J(aLu)}；包包 ${tb}：${J(aBag)}；${errTx(page)}`);
      // 7b 櫃檯那一箱：本命改成這一輪櫃檯上有的那一箱（開局快照直接改；畫面照快照）
      const K = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Cn = window.DipLabContent, IX = E.favIndex(Cn);
        const ks = Object.keys((r.shop && r.shop.bins) || {}).filter(k => Cn.v9.tal.bins.includes(k) && (r.shop.bins[k] || []).some(id => IX.of[id] === k));
        const k = ks[0] || null; if (k) r.v9.tal.board = { fav: k }; return { k, ks, all: Object.keys((r.shop && r.shop.bins) || {}) }; });
      C(page, k => { window.DipLabEcon.openBin(k); }, K.k).catch(() => {});
      const dr = await page.waitForFunction(() => window.DipLabEcon.debug().open && document.querySelector('.ec-drawer .ec-grid, .ec-drawer .ec-cv, .ec-drawer .ec-th'), null, { timeout: 12000 }).then(() => true, () => false); await sleep(900);
      const aCt = await favAudit(page, '.ec-drawer [aria-label]');
      const favCv = await C(page, () => { const e = document.querySelector('.ec-drawer .ec-cv .lb-fav'); return e ? (() => { const r = e.getBoundingClientRect(), p = e.closest('.ec-cv').getBoundingClientRect(); return { top: Math.round(r.top - p.top), right: Math.round(p.right - r.right), fs: parseFloat(getComputedStyle(e).fontSize) }; })() : null; });
      await shot(page, size, '7c-counter');
      await C(page, () => window.DipLabEcon.close()); await sleep(700);
      record('7b', size, !!K.k && dr && aCt.n > 0 && aCt.fav > 0 && !aCt.bad.length && !errs(page).length,
        `櫃檯那一箱 ${K.k}（有本命的箱 ${J(K.ks)}／全部 ${J(K.all)}）：抽屜 ${dr}、${J(aCt)}；大封面的本 ${J(favCv)}；${errTx(page)}`);
      // 7c 換一批（隨身）：櫃檯配件那頁多一列 → 真點 → 這一輪換過了
      // （開局快照直接改＝這一趟帶了換一批；這一輪的次數照換輪那一刻回滿：engine swapReset）
      await C(page, () => { const r = window.__lab.run; r.v9.tal.board = { kit: 'swap' }; r.swapLeft = window.DipLabEngine.swapInfo(r, window.DipLabContent).per; });
      const si = await C(page, () => window.DipLabEngine.swapInfo(window.__lab.run, window.DipLabContent));
      C(page, () => { window.DipLabEcon.openRelicShop(); }).catch(() => {});
      await page.waitForSelector('.ec-drawer .ec-swap', { timeout: 10000 }).catch(() => {}); await sleep(900);
      const T = await TU(page);
      const sw0 = await C(page, () => { const s = document.querySelector('.ec-drawer .ec-swap'); return s ? { tx: s.textContent.trim(), btn: !!s.querySelector('[data-a=rswap]'), used: s.classList.contains('used'), h: (s.querySelector('[data-a=rswap]') || s).getBoundingClientRect().height } : null; });
      await shot(page, size, '7d-swap');
      const relics0 = await C(page, () => JSON.stringify((window.__lab.run.shop || {}).relics || null));
      const ts = sw0 && sw0.btn ? await tapReady(page, '.ec-drawer [data-a=rswap]', 4000) : false; await sleep(900);
      const sw1 = await C(page, () => { const s = document.querySelector('.ec-drawer .ec-swap'); return s ? { tx: s.textContent.trim(), btn: !!s.querySelector('[data-a=rswap]:not([disabled])'), used: s.classList.contains('used') } : null; });
      const relics1 = await C(page, () => JSON.stringify((window.__lab.run.shop || {}).relics || null)), tt = await toasts(page);
      await shot(page, size, '7e-swap-used');
      await C(page, () => window.DipLabEcon.close()); await sleep(600);
      // 換到了＝貨變了、這一列變「這一輪換過了」按不下去；沒有別的可以換＝吐司說一聲、次數不扣（鈕還能按）
      const swOk = si.has && sw0 && sw0.btn && sw0.tx.includes(T.swapBtn) && sw0.h >= 44 && ts && sw1 &&
        (tt.includes(T.swapDone) ? sw1.used && !sw1.btn && sw1.tx.includes(T.swapUsed) && relics1 !== relics0 : tt.includes(T.swapEmpty) && !sw1.used && sw1.btn && relics1 === relics0);
      record('7c', size, swOk && !errs(page).length, `swapInfo ${J(si)}；列 ${J(sw0)} → 點 ${ts} → ${J(sw1)}；吐司 ${J(tt)}；貨變了 ${relics1 !== relics0}；${errTx(page)}`);
      // 7d 戰利品列：本命＋多看一張（箱子挑最大的那箱）→ 第 1 位打贏 → 多一張（src fav）、那張「多看的一張」＋本
      const big = (await binsBySize(page))[0];
      await C(page, b => { const r = window.__lab.run; r.v9.tal.board = { fav: b, find: 'peek' }; window.__lab.jump(r.pos + 1); }, big); await sleep(800);
      await nightReady(page, 10000);
      const dOk = await toDuel(page);
      await C(page, () => window.__lab.forceWin());
      const lr = await lootReady(page, 15000); await sleep(700);
      const L = await C(page, () => { const p = window.__lab.run.pending || {}; return { cards: (p.cards || []).slice(), src: (p.src || []).slice(), tiles: document.querySelectorAll('#panel .lb-sheet.reward .lb-cv').length,
        favx: [...document.querySelectorAll('#panel .lb-sheet.reward .badge.favx')].map(e => e.textContent.trim()) }; });
      const aLt = await favAudit(page, '#panel .lb-sheet.reward .lb-cv');
      const favx = await C(page, () => { const e = document.querySelector('#panel .lb-sheet.reward .badge.favx'), cv = e && e.closest('.lb-cv'); const E = window.DipLabEngine, Cn = window.DipLabContent, r = window.__lab.run;
        const k = cv ? Object.keys(Cn.cards).find(id => (Cn.cards[id].artist + '《' + Cn.cards[id].album + '》') === (cv.getAttribute('aria-label') || '').split('・')[0]) : null; return k ? { id: k, fav: E.favHit(r, Cn, k), fs: parseFloat(getComputedStyle(e).fontSize) } : null; });
      await shot(page, size, '7f-loot');
      record('7d', size, dOk && lr && L.src.includes('fav') && L.favx.length === 1 && L.favx[0] === T.lootFav && favx && favx.fav && favx.fs >= 12 && aLt.fav > 0 && !aLt.bad.length && !errs(page).length,
        `本命 ${big}＋多看一張：對決 ${dOk}、戰利品列 ${lr}：${J(L)}；多看那張 ${J(favx)}；本字 ${J(aLt)}；${errTx(page)}`);
    } catch (e) { record(7, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 8 履歷
  if (want(8)) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q());
      await seedTal(page, Object.assign({}, LV5, { seen: { talMoved: true }, board: { fav: 'rock' }, run: { pos: 3, board: { fav: 'rock' }, set: { retryLeft: 0 } } }));
      await openTitle(page, Q()); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 15000); await sleep(1000);
      const T = await TU(page);
      const dOk = await toDuel(page);
      await C(page, () => window.__lab.forceLose()); await sleep(300);
      const end = await loseToEnd(page, 45000);
      const reached = await C(page, () => { const R = window.__lab.save.runs; return R.length ? R[R.length - 1].reached : null; });
      const B = await board(page);
      await C(page, () => window.__lab.openPage('career')); await pageOpen(page); await sleep(400); await tapReady(page, '.lb-page [data-t9=shop]'); await sleep(350);
      await C(page, () => { const s = document.querySelector('.tl-best'); if (s) s.scrollIntoView({ block: 'center' }); }); await sleep(250);
      const d = await careerDom(page);
      await shot(page, size, '8-best');
      record(8, size, dOk && end && reached > 0 && B && B.best && B.best.rock === reached && J(d.best) === J([fill(T.best, { bin: T.zh.rock, n: reached })]) && !errs(page).length,
        `對決 ${dOk}、結算 ${end}；走到第 ${reached} 位；board.best ${J(B && B.best)}；樂歷頁履歷 ${J(d.best)}；${errTx(page)}`);
    } catch (e) { record(8, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 9 開關關著＝跟底座逐字相同
  if (want(9)) {
    const { ctx, page } = await newPage(browser, w, h); await serveBase(ctx); await talOff(page, { deck: true });
    try {
      const S9 = Object.assign({}, LV5, { lv: 9 });
      const grab = async () => {
        const line = await C(page, () => { const b = document.querySelector('.lb-foot.cxline'); return b ? b.innerHTML : null; });
        await C(page, () => window.__lab.openPage('career')); await page.waitForSelector('.lb-page .cx-page', { timeout: 5000 }).catch(() => {}); await sleep(500);
        const html = await C(page, () => { const p = document.querySelector('.lb-page'); return p ? p.innerHTML : null; });
        return { line, html };
      };
      // 存檔在這一版種（底座的引擎沒有 favIndex），兩邊讀同一份
      await openTitle(page, Q()); await seedTal(page, S9);
      await openTitle(page, QB());
      const b0 = await grab();
      // 底座的字先換成現在的（店主 2026-12-22「避免出現跟黑膠唱片無關的詞」，?v=139 改的那幾句）：其他照舊逐字比
      for (const [x, y] of WORDS139) for (const k of ['html', 'line']) if (b0[k]) b0[k] = b0[k].split(x).join(y);
      await shot(page, size, '9a-base');
      await openTitle(page, Q());
      const n0 = await grab(), on = await C(page, () => window.DipLabEngine.talOn(window.DipLabContent));
      await shot(page, size, '9b-off');
      let diffAt = -1; if (b0.html !== n0.html) { const a = b0.html || '', b = n0.html || ''; diffAt = 0; while (diffAt < a.length && a[diffAt] === b[diffAt]) diffAt++; }
      // 一趟在打（開關關著時開的）：暫停沒有那一段、包包沒有「本」
      await seedTal(page, Object.assign({}, S9, { run: { pos: 3 } }));
      await openTitle(page, Q()); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 15000); await sleep(1000);
      const tal = await C(page, () => { const r = window.__lab.run; return !!(r.v9 && r.v9.tal); });
      await openPause(page); await sleep(400); const pz = await pauseDom(page);
      await tapReady(page, '.lb-modal [data-x]', 3000); await modalGone(page);
      await tapReady(page, '[data-a=bag]', 5000); await sleep(600);
      const marks = await C(page, () => document.querySelectorAll('.lb-fav').length);
      record(9, size, !on && b0.html && b0.html === n0.html && b0.line === n0.line && !tal && pz && !pz.has && marks === 0 && !errs(page).length,
        `talOn ${on}；樂歷頁 DOM 相同 ${b0.html === n0.html}（${(b0.html || '').length}／${(n0.html || '').length} 字${diffAt >= 0 ? '、第 ' + diffAt + ' 字起不同：' + J((b0.html || '').slice(diffAt, diffAt + 60)) + ' vs ' + J((n0.html || '').slice(diffAt, diffAt + 60)) : ''}）；` +
        `標題第二行相同 ${b0.line === n0.line}；run.v9.tal ${tal}；暫停那段 ${pz && pz.has}；本字 ${marks}；${errTx(page)}`);
    } catch (e) { record(9, size, false, 'exception ' + e.message); }
    await ctx.close();
  }
}

const browser = await launch();
for (const [w, h] of SIZES) await runSize(browser, w, h);
await browser.close();
const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} PASS`);
process.exit(fail.length ? 1 : 0);
