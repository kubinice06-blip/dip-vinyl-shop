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
const WORDS139 = [['這一輪的說情用完才用', '原本那次說情用掉才用'], ['戰力', '對決'], ['戰利品列金邊機率', '挑唱片時金邊機率'], ['<b>重抽</b>', '<b>再翻一次</b>'], ['每趟多一次重抽', '每趟多一次'], ['算命攤第 2 張免費', '鑑定攤第 2 張免費'], ['看他牌組三色比例', '看他三種各帶幾張'], ['新手保底', '新手多一次'],
  ['解鎖階梯', '每一級開什麼'], ['挖寶攤多一張蓋牌', '挖寶攤多蓋一張'], ['菁英', '達人'], ['種子格 4 格', '開局可帶 4 張'], ['抽一張盤進唱片櫃', '送一張盤進唱片櫃']];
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
    const career = { key: 'e2e-tal', xp: E.careerXpAt(Cn, lv), spent: Object.assign({}, o.spent || {}), off: false, prof: { hall: 0, pearl: 0, heresy: 0 }, tree: { hall: {}, pearl: {}, heresy: {} }, drawn: [], banked: true, lastGain: null };
    for (let n = 2; n <= lv; n++) career.drawn.push(n);
    if (o.board) career.board = JSON.parse(JSON.stringify(o.board));
    const ace = (o.run && o.run.ace) || 'hall';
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
        h: b.getBoundingClientRect().height, bg: getComputedStyle(b).backgroundColor, stC: getComputedStyle(b.querySelector('.st')).color })) })),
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

  // ---------------------------------------------------------------- 1 樂歷頁兩個分頁、退點那一句、天賦分頁的樣子、階梯分頁
  if (want(1)) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q()); await seedTal(page, LV5); await openTitle(page, Q());
      const T = await TU(page), opened = await openCareer(page);
      const d = await careerDom(page), V = await view(page), seen = await C(page, () => !!window.__lab.save.seen.talMoved);
      const ns = noScroll(page), sz = await sizes(page, '.lb-page', '.lb-page .tl-cell, .lb-page .tl-fav, .lb-page .tl-moved, .lb-page .cx-tabs button, .lb-page [data-buy], .lb-page [data-sell]');
      await shot(page, size, '1a-talent');
      const rowIds = V.rows.map(R => R.id), exRows = d.rows.map(R => R.id);
      const tabsOk = J(d.tabs.map(t => [t.t, t.tx.replace(/\s/g, ''), t.on])) === J([['talent', T.tab, true], ['ladder', T.tabLadder, false]]) && d.tabs[0].dot;
      const ptsOk = d.pts === fill(T.points, { n: 4 }) && V.points.left === 4 && V.refund > 0;
      const fav = d.rows.find(R => R.id === 'fav'), find = d.rows.find(R => R.id === 'find'), kit = d.rows.find(R => R.id === 'kit');
      const cellTx = (R, id) => { const N = V.rows.find(x => x.id === R).nodes.find(x => x.id === id), n = T.nTx[id]; return { nm: T.node[id], sh: fill(T.short[id], { n }), st: fill(T.cost, { n: N.cost }) }; };
      const cellsOk = [find, kit].every(R => R && R.cells.length === V.rows.find(x => x.id === R.id).nodes.length && R.cells.every(c => { const e = cellTx(R.id, c.id); return c.nm === e.nm && c.sh === e.sh && c.st === e.st && c.buy && !c.on && c.stC === ORANGE; }));
      const favOk = fav && fav.fav && fav.fav.none && fav.fav.v === T.favNone && fav.fav.go === T.favPick && fav.hd === T.row.fav;
      const needOk = find && find.need && find.sm === T.needFav && kit && !kit.need && kit.sm === fill(T.rowPick, { n: 2 });
      const safeOk = d.plea && d.safety.includes(T.safety) && J(d.oldRows) === J(['plea']) && d.respec && d.respec.dis;
      const nextOk = d.nextT === T.nextTitle && J(d.next) === J(V.lines) && d.next.length === V.rows.length;
      record(1, size, opened && tabsOk && d.moved === T.moved && seen && ptsOk && J(exRows) === J(rowIds) && J(rowIds) === J(['fav', 'find', 'kit']) && favOk && needOk && cellsOk && safeOk && nextOk &&
        sz.min >= 12 && sz.minH >= 44 && scrollOk(await ns) && !errs(page).length,
        `開頁 ${opened}；分頁 ${J(d.tabs.map(t => t.tx + (t.on ? '*' : '') + (t.dot ? '•' : '')))}；退點那句「${d.moved}」seen ${seen}；${d.pts}（left ${V.points.left}、退回 ${V.refund}）；排 ${J(exRows)}；` +
        `本命格 ${J(fav && fav.fav)}；怎麼找「${find && find.sm}」；格子字／橘 ${cellsOk}（${J(find && find.cells.map(c => c.nm + '｜' + c.sh + '｜' + c.st + '｜' + c.stC))}）；說情組 ${safeOk}；摘要 ${J(d.next)}；` +
        `字最小 ${sz.min}（${sz.at}）、最矮 ${Math.round(sz.minH)}（${sz.hAt}）；捲 ${J(await ns)}；${errTx(page)}`);
      // 1b 點掉退點那句 → 沒了；關掉再開不再出
      const t1 = await tapIn(page, '.lb-page .tl-moved'); await sleep(400);
      const g1 = await C(page, () => !document.querySelector('.tl-moved'));
      await closeCareer(page); await openCareer(page);
      const g2 = await C(page, () => !document.querySelector('.tl-moved'));
      await openTitle(page, Q()); await openCareer(page);
      const g3 = await C(page, () => !document.querySelector('.tl-moved'));
      // 1c 階梯分頁
      const t2 = await tapReady(page, '.lb-page .cx-tabs [data-tab=ladder]'); await sleep(500);
      const L = await careerDom(page), ns2 = await noScroll(page), sz2 = await sizes(page, '.lb-page', '.lb-page .cx-tabs button');
      await shot(page, size, '1c-ladder');
      const ladOk = L.ladder.length === LADT && !L.ladder.some(t => t.includes(T.powerName)) && L.ladder.filter(t => t.includes(LV3)).length === 1 && !L.ladder.some(t => t.includes(LV3NO)) && L.tabs[1].on && !L.rows.length && L.pts === fill(T.points, { n: 4 });
      record('1b', size, t1 && g1 && g2 && g3 && t2 && ladOk && sz2.min >= 12 && scrollOk(ns2) && !errs(page).length,
        `點掉退點那句 ${t1 && g1}、再開 ${g2}、重新整理 ${g3}；階梯分頁 ${t2}：${L.ladder.length} 格（要 ${LADT}）、沒有「${T.powerName}」${!L.ladder.some(t => t.includes(T.powerName))}、Lv3「${LV3}」${L.ladder.some(t => t.includes(LV3))}、${L.pts}；字最小 ${sz2.min}；捲 ${J(ns2)}；${errTx(page)}`);
    } catch (e) { record(1, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 2 沒挑本命 → 說明卡「先挑本命」→ 挑本命
  // ---------------------------------------------------------------- 3 買、換、摘要
  // ---------------------------------------------------------------- 4 全部重配
  if (want(2) || want(3) || want(4)) {
    const { ctx, page } = await newPage(browser, w, h); await watchToasts(page);
    try {
      await openTitle(page, Q()); await seedTal(page, Object.assign({ seen: { talMoved: true } }, LV5)); await openTitle(page, Q());
      const T = await TU(page);
      await openCareer(page);
      // 2：點「老闆幫你留」
      const t1 = await tapIn(page, '.tl-cell[data-node=keep]'); await modalOpen(page, 'tlcard'); await sleep(350);
      const c1 = await cardDom(page), f1 = await modalFit(page);
      await shot(page, size, '2a-card-needfav');
      const c1Ok = c1 && c1.h === T.node.keep && c1.fx === fill(T.fx.keep, { n: T.nodesCfg.keep.n }) && c1.need === T.needFav && c1.main && c1.main.a === 'fav' && c1.main.tx === T.favPick && !c1.main.dis && c1.rw === T.row.find + '・' + fill(T.rowPick, { n: 3 });
      const t2 = await tapReady(page, '.lb-modal [data-a=fav]'); await page.waitForSelector('.lb-modal .tl-bins', { timeout: 4000 }).catch(() => {}); await sleep(400);
      const p1 = await favDom(page), f2 = await modalFit(page), sz = await sizes(page, '.lb-modal', '.lb-modal .tl-bin, .lb-modal .mfoot .lb-btn');
      await shot(page, size, '2b-picker');
      // 擁有幾張照唱片櫃（種的五箱各 6 張＋這派預設那張、老闆送的落在哪箱就多算）；沒擁有過的箱「還沒有」按不下去
      const VB = (await view(page)).rows.find(R => R.id === 'fav').bins, ownOf = id => (VB.find(b => b.id === id) || {}).own | 0;
      const binsOk = p1 && J(p1.bins.map(b => b.id)) === J(T.binsCfg) && p1.bins.length === 13 && LV5.bins.every(id => ownOf(id) >= 6) && p1.bins.some(b => b.dis) &&
        p1.bins.every(b => b.nm === T.zh[b.id] && (ownOf(b.id) > 0 ? !b.dis && b.sm === fill(T.favOwn, { n: ownOf(b.id) }) : b.dis && b.sm === T.favNo)) && !p1.clear && p1.go && p1.go.dis && p1.go.tx === T.favPick && p1.h === T.favTitle && p1.hint === T.favHint;
      // 點一箱（爵士）→ 就挑爵士
      const t3 = await tapIn(page, '.lb-modal .tl-bin[data-bin=jazz]'); await sleep(250);
      const p2 = await favDom(page);
      const t4 = await tapReady(page, '.lb-modal [data-a=go]'); await modalGone(page); await sleep(400);
      const b2 = await board(page), d2 = await careerDom(page);
      await shot(page, size, '2c-fav-picked');
      const fav2 = d2.rows.find(R => R.id === 'fav'), find2 = d2.rows.find(R => R.id === 'find');
      record(2, size, t1 && c1Ok && f1 && f1.ok && t2 && binsOk && f2 && f2.ok && sz.min >= 12 && sz.minH >= 44 && t3 && p2.go.tx === fill(T.favGo, { bin: T.zh.jazz }) && !p2.go.dis &&
        p2.bins.find(b => b.id === 'jazz').sel && t4 && b2 && b2.fav === 'jazz' && fav2.fav && !fav2.fav.none && fav2.fav.v === T.zh.jazz && fav2.fav.ow === fill(T.favOwn, { n: ownOf('jazz') }) && fav2.fav.go === T.favChange &&
        !find2.need && find2.sm === fill(T.rowPick, { n: 3 }) && !errs(page).length,
        `說明卡 ${J(c1)}、在畫面裡 ${J(f1)}；挑本命 ${t2}：${p1 && p1.bins.length} 箱、對帳 ${binsOk}（${J(p1 && p1.bins.map(b => b.nm + (b.dis ? '×' : '') + b.sm))}）、在畫面裡 ${J(f2)}、字最小 ${sz.min}（${sz.at}）、最矮 ${Math.round(sz.minH)}（${sz.hAt}）；` +
        `點爵士 → ${J(p2 && p2.go)}；挑了 → board.fav ${b2 && b2.fav}、本命格 ${J(fav2.fav)}、怎麼找「${find2.sm}」；${errTx(page)}`);

      // 3：買老闆幫你留 → 在用
      const V0 = await view(page);
      await tapIn(page, '.tl-cell[data-node=keep]'); await modalOpen(page, 'tlcard'); await sleep(350);
      const c3 = await cardDom(page);
      await shot(page, size, '3a-card-buy');
      const b31 = await tapReady(page, '.lb-modal [data-a=buy]'); await modalGone(page); await sleep(400);
      const d31 = await careerDom(page), V1 = await view(page);
      await shot(page, size, '3b-keep-on');
      const k31 = d31.rows.find(R => R.id === 'find').cells.find(c => c.id === 'keep');
      // 買多看一張 → 它在用、留的那格「買了」
      await tapIn(page, '.tl-cell[data-node=peek]'); await modalOpen(page, 'tlcard'); await sleep(300);
      const b32 = await tapReady(page, '.lb-modal [data-a=buy]'); await modalGone(page); await sleep(400);
      const d32 = await careerDom(page), V2 = await view(page);
      const f32 = d32.rows.find(R => R.id === 'find').cells;
      // 改用老闆幫你留（不花點）
      await tapIn(page, '.tl-cell[data-node=keep]'); await modalOpen(page, 'tlcard'); await sleep(300);
      const c33 = await cardDom(page);
      await shot(page, size, '3c-card-use');
      const b33 = await tapReady(page, '.lb-modal [data-a=use]'); await modalGone(page); await sleep(400);
      const d33 = await careerDom(page), V3 = await view(page);
      const f33 = d33.rows.find(R => R.id === 'find').cells;
      // 在用那格的說明卡：主鈕「在用」按不下去
      await tapIn(page, '.tl-cell[data-node=keep]'); await modalOpen(page, 'tlcard'); await sleep(300);
      const c34 = await cardDom(page);
      await tapReady(page, '.lb-modal [data-x]'); await modalGone(page); await sleep(300);
      // 買預支
      await tapIn(page, '.tl-cell[data-node=cash]'); await modalOpen(page, 'tlcard'); await sleep(300);
      const b35 = await tapReady(page, '.lb-modal [data-a=buy]'); await modalGone(page); await sleep(400);
      const d35 = await careerDom(page), V5 = await view(page), B5 = await board(page);
      await C(page, () => { const s = document.querySelector('.tl-next'); if (s) s.scrollIntoView({ block: 'center' }); }); await sleep(250);
      await shot(page, size, '3d-summary');
      const kit5 = d35.rows.find(R => R.id === 'kit').cells.find(c => c.id === 'cash');
      const expLines = [fill(T.sumFav, { bin: T.zh.jazz }), fill(T.sumRow.find, { line: fill(T.sum.keep, { bin: T.zh.jazz, n: T.nodesCfg.keep.n }) }), fill(T.sumRow.kit, { line: fill(T.sum.cash, { n: T.nTx.cash }) })];
      const blackOn = c => c.on && c.st === T.using && /^rgb\((\d+), \1, \1\)$/.test(c.bg) && +c.bg.match(/\d+/)[0] < 60;
      record(3, size, c3.main && c3.main.a === 'buy' && c3.main.tx === fill(T.buy, { n: 1 }) && !c3.main.dis && !c3.need && !c3.lack && b31 && blackOn(k31) && V1.points.left === V0.points.left - 1 &&
        b32 && f32.find(c => c.id === 'peek').on && f32.find(c => c.id === 'keep').own && f32.find(c => c.id === 'keep').st === T.bought && V2.points.left === V0.points.left - 2 &&
        c33.main && c33.main.a === 'use' && c33.main.tx === T.use && b33 && f33.find(c => c.id === 'keep').on && f33.find(c => c.id === 'peek').st === T.bought && V3.points.left === V2.points.left &&
        c34.main && c34.main.dis && c34.main.tx === T.using && b35 && blackOn(kit5) && V5.points.left === V0.points.left - 3 &&
        J(d35.next) === J(V5.lines) && J(d35.next) === J(expLines) && J(B5.on) === J({ find: 'keep', kit: 'cash' }) && d35.pts === fill(T.points, { n: V5.points.left }) && !errs(page).length,
        `買：卡 ${J(c3.main)} → 留的那格 ${J(k31 && [k31.st, k31.bg])}、點數 ${V0.points.left}→${V1.points.left}；買多看 → ${J(f32.map(c => c.id + ':' + c.st))}、${V2.points.left}；` +
        `改用 ${J(c33.main)} → ${J(f33.map(c => c.id + ':' + c.st))}、${V3.points.left}；在用那張 ${J(c34.main)}；買預支 → ${J(kit5 && kit5.st)}、${V5.points.left}；摘要 ${J(d35.next)}（要 ${J(expLines)}）；board.on ${J(B5.on)}；${errTx(page)}`);
      // 3b 挑了本命再開挑本命：多一顆「先不挑本命」、整張在畫面裡
      await tapIn(page, '.lb-page .tl-fav'); await page.waitForSelector('.lb-modal .tl-bins', { timeout: 4000 }).catch(() => {}); await sleep(400);
      const p3 = await favDom(page), f3 = await modalFit(page), sz3 = await sizes(page, '.lb-modal', '.lb-modal .tl-bin, .lb-modal .tl-clear, .lb-modal .mfoot .lb-btn');
      await shot(page, size, '3e-picker-set');
      await tapReady(page, '.lb-modal [data-x]'); await modalGone(page); await sleep(300);
      record('3b', size, p3 && p3.clear === T.favClear && p3.bins.find(b => b.id === 'jazz').sel && p3.go.tx === fill(T.favGo, { bin: T.zh.jazz }) && f3 && f3.ok && sz3.min >= 12 && sz3.minH >= 44 && !errs(page).length,
        `再開挑本命：先不挑 ${p3 && p3.clear}、爵士選著 ${p3 && p3.bins.find(b => b.id === 'jazz').sel}、主鈕 ${J(p3 && p3.go)}；在畫面裡 ${J(f3)}；字最小 ${sz3.min}、最矮 ${Math.round(sz3.minH)}（${sz3.hAt}）；${errTx(page)}`);

      // 4：全部重配
      if (want(4)) {
        const t5 = await tapIn(page, '.lb-page [data-a=respec]'); await sleep(600);
        const d4 = await careerDom(page), V4 = await view(page), B4 = await board(page), ts = await toasts(page);
        await shot(page, size, '4-respec');
        const cells = d4.rows.filter(R => R.id !== 'fav').flatMap(R => R.cells);
        record(4, size, t5 && cells.length === 5 && cells.every(c => c.buy && c.st === fill(T.cost, { n: 1 })) && B4.fav === 'jazz' && J(B4.own) === '{}' && J(B4.on) === '{}' && V4.points.left === 4 &&
          d4.pts === fill(T.points, { n: 4 }) && ts.includes(T.respecDone) && d4.respec.dis && J(d4.next) === J(V4.lines) && !errs(page).length,
          `重配 ${t5}：格子 ${J(cells.map(c => c.id + ':' + c.st))}；board ${J(B4)}；${d4.pts}；吐司 ${J(ts)}；摘要 ${J(d4.next)}；${errTx(page)}`);
      }
    } catch (e) { record('2-4', size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 5 點數不夠、等級不夠
  if (want(5)) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q()); await seedTal(page, { lv: 2, bins: ['jazz'], board: { fav: 'jazz', own: { keep: true }, on: { find: 'keep' } } }); await openTitle(page, Q());
      const T = await TU(page); await openCareer(page);
      const d1 = await careerDom(page), V = await view(page);
      await shot(page, size, '5a-lv2');
      await tapIn(page, '.tl-cell[data-node=peek]'); await modalOpen(page, 'tlcard'); await sleep(350);
      const c1 = await cardDom(page);
      await shot(page, size, '5b-card-lack');
      // 按不下去的鈕真點：什麼都不變
      await C(page, () => { const b = document.querySelector('.lb-modal [data-a=buy]'); if (b) { const r = b.getBoundingClientRect(); window.__pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; } });
      const pt = await C(page, () => window.__pt || null); if (pt) await page.touchscreen.tap(pt.x, pt.y); await sleep(300);
      const B1 = await board(page);
      await tapReady(page, '.lb-modal [data-x]'); await modalGone(page);
      const kit = d1.rows.find(R => R.id === 'kit');
      const ok1 = V.points.left === 0 && c1.main && c1.main.a === 'buy' && c1.main.dis && c1.main.tx === fill(T.buy, { n: 1 }) && c1.lack === fill(T.lack, { n: 1 }) && c1.lackC === ORANGE &&
        kit && kit.lock && kit.cells.length === 0 && kit.sm === fill(T.rowLock, { n: 3 }) && kit.txt === T.row.kit + fill(T.rowLock, { n: 3 }) && !B1.own.peek;
      // Lv1：每一排都只有「Lv N 開放」
      await seedTal(page, { lv: 1, bins: ['jazz'] }); await openTitle(page, Q());
      const line1 = await C(page, () => !!document.querySelector('.lb-foot.cxline button'));
      if (!line1) await C(page, () => window.__lab.openPage('career')); else await openCareer(page);
      await pageOpen(page); await sleep(400);
      const d2 = await careerDom(page), V2 = await view(page), ns = await noScroll(page);
      await shot(page, size, '5c-lv1');
      const ok2 = d2.rows.length === V2.rows.length && d2.rows.every(R => R.lock && R.cells.length === 0 && !R.fav && R.sm === fill(T.rowLock, { n: V2.rows.find(x => x.id === R.id).lv }));
      record(5, size, ok1 && ok2 && scrollOk(ns) && !errs(page).length,
        `Lv2：點數 ${V.points.left}、說明卡 ${J(c1)}、按了 board.own ${J(B1.own)}；隨身那排 ${J(kit && [kit.lock, kit.txt])}；Lv1（標題第二行 ${line1}）：${J(d2.rows.map(R => R.id + ':' + R.sm + (R.lock ? '' : '!')))}；捲 ${J(ns)}；${errTx(page)}`);
    } catch (e) { record(5, size, false, 'exception ' + e.message); }
    await ctx.close();
  }

  // ---------------------------------------------------------------- 6 真的開一趟：快照、錢、沒有舊七條；暫停「這一趟我帶了什麼」
  if (want(6)) {
    const { ctx, page } = await newPage(browser, w, h);
    try {
      await openTitle(page, Q());
      await seedTal(page, Object.assign({}, LV5, { seen: { talMoved: true }, board: { fav: 'jazz', own: { keep: true, cash: true }, on: { find: 'keep', kit: 'cash' } } }));
      await openTitle(page, Q());
      const T = await TU(page);
      await openCareer(page);
      const dC = await careerDom(page);
      await closeCareer(page);
      const base = await C(page, () => { const r = window.DipLabEngine.newRun(window.DipLabContent, { seedKey: 'e2e-base', runNo: 1, ace: 'hall' }); return { atk: r.atk, def: r.def, maxHp: r.maxHp, money: r.money }; });
      const pushed = await tapReady(page, '[data-a=push]', 6000);
      const night = pushed && await driveToNight(page);
      const r = await C(page, () => { const r = window.__lab.run; return { board: r.v9 && r.v9.tal ? r.v9.tal.board || null : null, money: r.money, atk: r.atk, def: r.def, maxHp: r.maxHp, talent: r.talent || null, payMul: r.payMul || null }; });
      const BR = await C(page, () => window.DipLabEngine.boardRun(window.__lab.run, window.DipLabContent));
      const runOk = J(r.board) === J({ fav: 'jazz', find: 'keep', kit: 'cash' }) && r.money === base.money + T.nodesCfg.cash.n && r.atk === base.atk && r.def === base.def && r.maxHp === base.maxHp && !r.talent && !r.payMul;
      // 暫停
      await nightReady(page, 8000);
      const op = await openPause(page); await sleep(500);
      // 字看自己加的那一段（暫停頁原本的「每首約 1 MB…」小字是 11px，不是這一批的）；鈕看整頁、字沒有擠出鈕外（「繼續｜回標題」併成一列那兩顆）
      const pz = await pauseDom(page), f = await modalFit(page), sz = await sizes(page, '.lb-modal .tl-run', '.lb-modal .lb-menu button');
      const go2 = await C(page, () => { const r = document.querySelector('.lb-modal .row.go2'); return r ? { n: r.querySelectorAll('.lb-btn').length, tight: [...document.querySelectorAll('.lb-modal .lb-btn')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.getAttribute('data-a')) } : null; });
      await shot(page, size, '6a-pause');
      await tapReady(page, '.lb-modal [data-x]', 3000); await modalGone(page);
      // 樂歷頁改板子（換多看一張）→ 暫停那段不變
      await C(page, () => { const S = window.__lab.save, E = window.DipLabEngine, Cn = window.DipLabContent; const a = E.boardBuy(Cn, S.career, 'peek'); if (a.ok) S.career = a.career; localStorage.setItem('dipGameLab_v1', JSON.stringify(S)); });
      await openPause(page); await sleep(400);
      const pz2 = await pauseDom(page);
      await tapReady(page, '.lb-modal [data-x]', 3000); await modalGone(page);
      record(6, size, pushed && night && runOk && op && pz && pz.has && pz.tt === T.runTitle && J(pz.lines) === J(dC.next) && J(pz.lines) === J(BR.lines) && f && f.ok && sz.min >= 12 && sz.minH >= 44 &&
        go2 && go2.n === 2 && !go2.tight.length && J(pz2.lines) === J(pz.lines) && !errs(page).length,
        `推門 ${pushed}、來客 ${night}；run ${J(r)}（新帳號 ${J(base)}）；暫停 ${op}：${J(pz)}；樂歷頁那幾行 ${J(dC.next)}；在畫面裡 ${J(f)}；字最小 ${sz.min}（${sz.at}）、鈕最矮 ${Math.round(sz.minH)}；` +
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
      await C(page, () => window.__lab.openPage('career')); await pageOpen(page); await sleep(400);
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
