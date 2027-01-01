// game-lab/tests/e2e-lib.mjs：端對端測試的共用函式（SPEC-v4 §3.1 A3 交件 4）。A3。
// 從 tests/e2e.spec.mjs:59-234（v3）**複製**過來、改成可以 import 的模組；e2e.spec.mjs 第一波沒人擁有、不動它，
// 第二波由 B2 改成 import 這裡並刪掉自己那份。新的 e2e（e2e-taps、e2e-prologue、e2e-duel、e2e-econ）都從這裡拿。
//
//   import { launch, newPage, openTitle, Q, SIZES, record, results, sleep } from './e2e-lib.mjs';
//
// 環境變數：LAB_URL（整個網址，預設 http://localhost:8765/game-lab/index.html）或 LAB_BASE（伺服器根，例 http://localhost:8773）；
//          LAB_SIZES（預設四個驗收尺寸 390x664,375x548,430x932,360x640，SPEC-v4 §0.1）。
// 跟 e2e.spec.mjs 的差別（只有加、沒有改行為）：newPage 收 opts.dpr（給店主的截圖用 2）；openTitle／Q 的網址從 LAB_URL／LAB_BASE 來；
//   Q(extra) 第二個參數可以換種子；匯出 results／record／sleep／SEED／URL0／SIZES。
// v4（C 整合）：seedRun／seededContinue／prologueToDuel／walkTutorial／resolveHands／waitStep 換成 B2 在 e2e.spec 寫的 v4 版（存檔 v5（無限試煉）、非序章的 run 先挑好特價箱、
//   特價區照真的經濟介面作答、教學六手 18 步）；另外匯出 answerBargain、advanceUntil、longPress、infoOpen、closeInfo、watchSay、econCalls、tapHot。
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch (_) { ({ chromium } = require('/opt/node-tools/node_modules/playwright')); }
export { chromium };

export const URL0 = process.env.LAB_URL || ((process.env.LAB_BASE ? process.env.LAB_BASE.replace(/\/+$/, '') : 'http://localhost:8765') + '/game-lab/index.html');
export const SIZES = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640').split(',').filter(Boolean).map(s => s.split('x').map(Number));
export const SEED = '20261106';
export const Q = (extra = '&fast=1', seed = SEED) => `${URL0}?debug=1&seed=${seed}${extra}`;
// v9（dev/v9/SPEC.md；對決線引擎這一棒 dev/v9/build/NOTES-DUEL.md）：規則先上、畫面是下一棒。既有的 e2e 都是照現在的畫面寫的，所以開新局先預設不帶 v9（跟 seedRun 對 v7 的做法一樣）：
//   (1) 走畫面開的新局（ui.js 開新的一趟時讀網址的 ?v9）：newPage 開的頁面，網址沒寫 v9= 的，在頁面自己的程式跑之前補上 &v9=<預設>（只動 game-lab/index.html）。
//       預設＝環境變數 LAB_V9（沒設＝'0'＝這一趟沒有 v9 快照＝現在的規則與畫面）。要帶 v9 的測項三選一：網址自己寫 &v9=1（照 content）／&v9=all／&v9=duel.raise,…；
//       newPage 的 opts.v9（同樣的值；'1'＝不補＝照 content）；整支測試 LAB_V9=1。
//   (2) seedRun 直接叫 E.newRun（不經過網址）：o.v9 沒給＝false；'1'／true＝照 content；'all'；清單。
//   畫面那一棒做完之後把這個預設翻過來（LAB_V9 預設改 '1'，或把補網址那段拿掉）。
export const V9_DEFAULT = process.env.LAB_V9 == null ? '0' : String(process.env.LAB_V9);
const V9_KEEP = v => ['', '1', 'on', 'true'].includes(String(v).trim().toLowerCase());   // 這幾個值＝照 content＝不補網址
// v16（dev/v16/SPEC.md：開打前畫面＋挑戰、店裡的「！」、頂點名盤、鑑定攤）：既有的 e2e 都是照「點了就開打」寫的，所以預設不帶（環境變數 LAB_V16，沒設＝'0'）。
//   '1'＝照 content（新測項 e2e-v16.mjs 用這個）；'ev,wall,ap'＝只開那幾塊（整套回歸拿它再跑一次：除了開打前畫面，其他都是玩家真的會遇到的樣子）。newPage 的 opts.v16、seedRun 的 o.v16 收一樣的值；seedRun 沒給＝跟著那一頁。
//   做法：頁面載入 content.js 的那一刻把 C.v16 關掉（或只留那幾塊）＝這一頁不管從哪裡開新的一趟（畫面、seedRun、測項自己叫 E.newRun）都一樣
export const V16_DEFAULT = process.env.LAB_V16 == null ? '0' : String(process.env.LAB_V16);
const ROOM165 = require('fs').readFileSync(new URL('./fixtures/dip-v165.json', import.meta.url), 'utf8');
const V16_KEEP = v => ['', '1', 'on', 'true'].includes(String(v).trim().toLowerCase());
// v17（dev/v17/SPEC.md：六個互動＋十二種補給）：既有的 e2e 量的是店裡原本那幾樣東西的位置、泡泡、錢，所以預設不帶（環境變數 LAB_V17，沒設＝'0'）。
//   '1'＝照 content（新測項 e2e-v17.mjs 用這個）；'sup,cat'＝只開那幾塊。newPage 的 opts.v17、seedRun 的 o.v17 收一樣的值；要有 v16 的「！」（v16＝'1' 或含 ev）引擎才會帶
export const V17_DEFAULT = process.env.LAB_V17 == null ? '0' : String(process.env.LAB_V17);
// 提示刪減（店主 2026-12-26「整體不用這麼多提示」；C.quiet）：既有的 e2e 很多是在驗那些提示有沒有照時機出來，所以預設把舊的全部開回來（環境變數 LAB_HINTS，沒設＝'1'）。
//   '0'＝照 content＝玩家真的會看到的樣子（只剩 C.quiet.keep 那幾則）；newPage 的 opts.hints 收一樣的值
export const HINTS_DEFAULT = process.env.LAB_HINTS == null ? '1' : String(process.env.LAB_HINTS);
// 對決放音樂（店主 2026-12-26 起預設開；C.duelMusic）：既有的對決測項不需要音樂，開著每一場會真的去抓好幾首試聽，所以預設關（環境變數 LAB_MU，沒設＝'0'）。
//   '1'＝照 content＝玩家真的會遇到的樣子（e2e-duelmusic.mjs 用這個）；newPage 的 opts.mu 收一樣的值
export const MU_DEFAULT = process.env.LAB_MU == null ? '0' : String(process.env.LAB_MU);
// 三派天賦樹（2026-12-30；C.v9.tal.fac）：'0'＝整塊拿掉、天賦板子回到上線前那一版（跟 engine.test FACOFF 同一個改法），給只驗舊規則的測項用；沒設＝照 content。環境變數 LAB_TREE、newPage 的 opts.tree
export const TREE_DEFAULT = process.env.LAB_TREE == null ? '1' : String(process.env.LAB_TREE);
// 自己開 context 的測項（不走 newPage）也要叫這一支：頁面載入 content.js 的那一刻照開關改 C.v16、C.v17、C.quiet、C.duelMusic。網址自己寫了 v16=／v17=／hints=／mu= 的不動
export async function labSwitches(ctx, opts = {}) {
  // v174 起始畫面換成站在店門口（title.js）：走進門要演 1.5 秒、沒有「安靜地推門」那顆——舊測項要的是店裡的事，照舊從改版前那一頁進去。opts.title:'1'／LAB_TITLE=new＝玩家現在看到的
  if (opts.title !== '1' && process.env.LAB_TITLE !== 'new') await ctx.addInitScript(() => { try { Object.defineProperty(window, 'DipLabTitle', { configurable: true, get: () => undefined, set() {} }); } catch (_) {} });
  // v16 關掉的舊畫面（大面板把店擠到只剩上半間）配的是對調前的店面；玩家現在不會進到舊畫面，舊測項就給它對調前那一份（tests/fixtures/dip-v165.json）。LAB_ROOM=new＝硬用現在的店面
  const v16r = opts.v16 != null ? String(opts.v16) : V16_DEFAULT;
  if (!V16_KEEP(v16r) && process.env.LAB_ROOM !== 'new') await ctx.route(/\/shops\/dip\.json(\?|$)/, r => r.fulfill({ contentType: 'application/json; charset=utf-8', body: ROOM165 }));
  const v16q = opts.v16 != null ? String(opts.v16) : V16_DEFAULT, hq = opts.hints != null ? String(opts.hints) : HINTS_DEFAULT, mq = opts.mu != null ? String(opts.mu) : MU_DEFAULT, v17q = opts.v17 != null ? String(opts.v17) : V17_DEFAULT;
  const noTree = (opts.tree != null ? String(opts.tree) : TREE_DEFAULT) === '0';
  if (V16_KEEP(v16q) && V16_KEEP(v17q) && hq !== '1' && mq !== '0' && !noTree) return;
  await ctx.addInitScript(([v, h, on, m, v7, on7, noTree]) => {
    try {
      if (!/\/game-lab\/(index\.html|dev\/[\w-]*harness\.html)?$/.test(location.pathname)) return;
      const u16 = !on && !/[?&]v16=/.test(location.search), uh = h === '1' && !/[?&]hints=/.test(location.search), um = m === '0' && !/[?&]mu=/.test(location.search), u17 = !on7 && !/[?&]v17=/.test(location.search); if (!u16 && !uh && !um && !u17 && !noTree) return;
      let c; const keep = v.split(',').map(x => x.trim());
      Object.defineProperty(window, 'DipLabContent', { configurable: true, enumerable: true, get: () => c, set(x) {
        c = x; const X = x && x.v16;
        const T9 = noTree && x && x.v9 && x.v9.tal; if (T9 && T9.rules && T9.rules.fac) { delete T9.rules.fac; delete T9.fac; if (T9.ui) delete T9.ui.fac; T9.rows.forEach(R => { R.open = { fav: 2, find: 2, kit: 3 }[R.id] || R.open; }); Object.values(T9.nodes).forEach(N => { if (N.cost == null) N.cost = 1; }); }
        if (uh && x && x.quiet) x.quiet.on = false; if (um && x && x.duelMusic) x.duelMusic.on = false;
        const Y = x && x.v17; if (u17 && Y) { if (v7 === '0') Y.on = false; else { const k7 = v7.split(',').map(q => q.trim()); for (const k of ['sup', 'spin', 'dj', 'stay', 'tri', 'lock', 'cat', 'late']) if (!k7.includes(k)) delete Y[k]; } }
        if (!u16 || !X) return; if (v === '0') X.on = false; else for (const k of ['up', 'ev', 'wall', 'ap']) if (!keep.includes(k)) delete X[k];
      } });
    } catch (_) {}
  }, [v16q, hq, V16_KEEP(v16q), mq, v17q, V16_KEEP(v17q), noTree]);
}
export const ALLOWED_LS = new Set(['dipGameLab_v1', 'dipGameLab_v1.bringKey', 'dipGameLab_v1.daily', 'dipGameLab_v1.bak6', 'dipGameLab_v1.bak7', 'dipGameLab_v1.bak8', 'dip:autoplay', 'dip:autoplay-consent', 'dipAutoplayHintSeen', 'dip:autoplay-hint']);
export const results = [];
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export function launch() {
  const o = { args: ['--autoplay-policy=no-user-gesture-required'] };
  if (process.env.HTTPS_PROXY) o.proxy = { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' };
  return chromium.launch(o);
}
// LAB_ROOT＝repo 根目錄：不開本機伺服器，LAB_BASE 底下的請求由 Playwright 直接從磁碟回應（context.route；不能開伺服器的環境用）。沒設＝照舊打伺服器
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
async function serveFromDisk(ctx) {
  const fs = require('fs'), path = require('path'), root = path.resolve(process.env.LAB_ROOT), origin = new URL(URL0).origin;
  await ctx.route(u => u.origin === origin, async route => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname), f = path.resolve(root, '.' + p);
    if (!f.startsWith(root + path.sep) && f !== root) return route.fulfill({ status: 403, body: '' });
    let file = f; try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch (_) { return route.fulfill({ status: 404, body: '' }); }
    try { return route.fulfill({ status: 200, contentType: MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(file) }); } catch (_) { return route.fulfill({ status: 404, body: '' }); }
  });
}
export async function newPage(browser, w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dpr || 1, hasTouch: true, isMobile: true });
  if (process.env.LAB_ROOT) await serveFromDisk(ctx);
  if (process.env.LAB_APP === '1') await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));   // LAB_APP=1：當成 iPhone 主畫面開的 App（整個畫面往下讓 28px，ui.js SAPP）
  const v9q = opts.v9 != null ? String(opts.v9) : V9_DEFAULT;                 // v9：見檔頭 V9_DEFAULT
  if (!V9_KEEP(v9q)) await ctx.addInitScript(v => {
    try {
      if (/\/game-lab\/(index\.html)?$/.test(location.pathname) && !/[?&]v9=/.test(location.search))
        history.replaceState(history.state, '', location.pathname + (location.search ? location.search + '&' : '?') + 'v9=' + v + location.hash);
    } catch (_) {}
  }, encodeURIComponent(v9q).replace(/%2C/gi, ','));
  await labSwitches(ctx, opts);                                              // v16、提示刪減：見檔頭 V16_DEFAULT、HINTS_DEFAULT
  const page = await ctx.newPage();
  page._errors = []; page._requests = []; page._clicks = 0; page._loadFail = [];
  // 像素店把遠端封面縮進 canvas 要 CORS；偶爾某張圖的回應沒帶 ACAO，店裡改畫色塊。這種瀏覽器自己印的 CORS 訊息不算程式錯誤。
  let corsImg = 0;
  page.on('console', m => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/^Access to image at 'https:\/\/[^']+' from origin '[^']+' has been blocked by CORS policy/.test(t)) { corsImg++; return; }
    if (corsImg > 0 && /^Failed to load resource: net::ERR_FAILED$/.test(t)) { corsImg--; return; }
    if (/^Failed to load resource:/.test(t)) { page._loadFail.push(t); return; }   // 收尾再跟遠端失敗的數目對帳
    page._errors.push(t);
  });
  page.on('pageerror', e => page._errors.push('pageerror: ' + e.message));
  page.on('request', r => page._requests.push(r.url()));
  // 遠端（封面 CDN、試聽、字型）偶爾回 4xx／5xx：那是網路，不是程式錯誤；本機檔案載不到才算
  page._badRemote = 0; page._badLocal = [];
  page.on('response', r => { if (r.status() < 400) return; const u = r.url(); if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u)) page._badLocal.push(r.status() + ' ' + u); else page._badRemote++; });
  page.on('requestfailed', r => { const u = r.url(); if (!/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u)) page._badRemote++; });
  if (opts.watchStorage) {
    await page.addInitScript(() => {
      window.__lsKeys = [];
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { try { if (this === window.localStorage) window.__lsKeys.push(String(k)); } catch (_) {} return orig.call(this, k, v); };
    });
  }
  return { ctx, page };
}
export function record(n, size, ok, detail) {
  results.push({ n, size, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  #${n} [${size}] ${detail}`);
}
// ---- 共用步驟 ----------------------------------------------------------------
export const screen = page => page.evaluate(() => window.__lab ? window.__lab.screen() : null);
export async function waitScreen(page, s, ms = 20000) {
  return page.waitForFunction(s => window.__lab && window.__lab.screen() === s, s, { timeout: ms }).then(() => true, () => false);
}
// 種好的「教學還沒開打」存檔（tut: true、沒有 duel）按「繼續試煉」：新牌桌會先接回老闆講相剋那幾頁（v143，RULINGS 187）→ 一路點完，到對決畫面為止
export async function passTutIntro(page, ms = 30000) {
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < ms) {
    const st = await page.evaluate(() => ({ s: window.__lab && window.__lab.screen(), on: !!document.querySelector('.lb-sheet.tutintro .say') }));
    if (st.s === 'duel') return n;
    if (st.on) { await jsClick(page, '.lb-sheet.tutintro .say'); n++; }
    await sleep(310);
  }
  return -1;
}
// el.click()（不用 page.tap：Playwright 會自動捲動，掩蓋版面問題；也不吃換畫面 380 ms 的防連點）
export const jsClick = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
// 元素上「真的點得到」的一點（FIXLIST 11：手牌疊著時每張只露出左邊一條，中心可能被上面那張蓋住）：
//   先試中心；不行就在元素裡掃一圈，找 elementFromPoint 落在它（或它裡面）的那一點；都不行退回中心（例如教學的遮罩蓋著：點到遮罩＝點錯）
export const HIT_PT = `(function (el) {
  if (!el) return null; const b = el.getBoundingClientRect(); if (!b.width || !b.height) return null;
  const ok = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === el || el.contains(t)); };
  const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
  if (ok(cx, cy)) return { x: cx, y: cy };
  for (const fy of [.5, .35, .65, .2, .8]) for (const fx of [.12, .2, .3, .06, .4, .5, .6, .7, .8, .9]) { const x = b.left + b.width * fx, y = b.top + b.height * fy; if (ok(x, y)) return { x, y }; }
  return { x: cx, y: cy };
})`;
export async function hitPoint(page, sel) {
  return page.evaluate(([s, src]) => {
    const el = s.startsWith('dt:') ? window.DipLabDuel.el(s.slice(3)) : document.querySelector(s);
    return (0, eval)(src)(el);
  }, [sel, HIT_PT]);
}
export async function tapAt(page, sel) {
  const r = await hitPoint(page, sel);
  if (!r) throw new Error('no element ' + sel);
  await page.touchscreen.tap(r.x, r.y); page._clicks++;
  return r;
}
export async function duelReady(page, ms = 20000) {
  return page.waitForFunction(() => {
    const D = window.DipLabDuel; if (!window.__lab || window.__lab.screen() !== 'duel' || !D || !D.debug || !D.api()) return false;
    const d = D.debug(); return d && d.enterDone && !D.api().busy() && d.phase === 'choose' && !d.held && !!document.querySelector('.dl [data-tut=hand] .tile');
  }, null, { timeout: ms }).then(() => true, () => false);
}
export async function openTitle(page, q) {
  const t0 = Date.now();
  await page.goto(q || Q(), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-a=push],[data-a=cont]', { state: 'visible', timeout: 8000 });
  const ms = Date.now() - t0;
  await page.waitForFunction(() => !document.body.classList.contains('stage-wait'), null, { timeout: 6000 }).catch(() => {});
  await sleep(500);
  return ms;
}
export const noScroll = page => page.evaluate(() => {
  const a = document.getElementById('app'), de = document.documentElement;
  // 面板滑上來（lbSheetIn，24 px → 0）的途中剛好重排過，Chrome 會一直記得那一格的高度（11／13／16 px），滑完也不更新。
  //   讀到大於 1 先把寬度動 0.5 px 逼它真的重排再讀：真的有東西凸出去還是量得到（2026-12-26 用塞一個凸出 14 px 的驗過）
  if (a.scrollHeight - a.clientHeight > 1) { const w0 = a.style.width; a.style.width = (a.getBoundingClientRect().width - 0.5) + 'px'; void a.scrollHeight; a.style.width = w0; }
  return { app: a.scrollHeight - a.clientHeight, docY: de.scrollHeight - innerHeight, docX: de.scrollWidth - innerWidth, appH: a.getBoundingClientRect().height, vh: innerHeight };
});
export const scrollOk = s => s.app <= 1 && s.docY <= 1 && s.docX <= 1;

// ---- v4 共用步驟（B2 寫在 e2e.spec，C 整合時搬進來；取代 v3 的 seedRun／prologueToDuel／walkTutorial） ------------------------
// 特價區用替身（tests/econ-stub.js）時，呼叫端把 page._econStub 設成 true：prologueToDuel 照真的面板算 4 下
// 特價區挑三張：替身會自己挑；真的經濟介面（econ.js 的抽屜）點前三張＋收下；外殼的備用面板也一樣
export async function answerBargain(page) {
  return page.evaluate(() => {
    const tog = [...document.querySelectorAll('.ec-drawer [data-a=tog]')];
    if (tog.length) {
      const sel = tog.filter(b => b.classList.contains('sel')).length;
      tog.filter(b => !b.classList.contains('sel')).slice(0, Math.max(0, 3 - sel)).forEach(b => b.click());
      const t = document.querySelector('.ec-drawer [data-a=take]:not([disabled])'); if (t) { t.click(); return 'real'; }
      return null;
    }
    const fb = [...document.querySelectorAll('.lb-sheet.bargain [data-pick]')];
    if (fb.length) { fb.slice(0, 3).forEach(b => b.click()); const ok = document.querySelector('.lb-sheet.bargain [data-a=ok]:not([disabled])'); if (ok) { ok.click(); return 'fallback'; } }
    return null;
  });
}
// 序章：選擇的 ▼ 亮才點；面板照最少點擊作答；mode 'direct'＝手伸進袋子（直接打）、'tut'＝看向老闆（教學）
//   o.until：'duel'（預設）｜'bargainDone'（特價區挑完就停）｜'acePicked'（挑完王牌、run 建好就停）｜'tutintro'（教學那條路：唱盤前老闆攤開三張那個面板一出現就停）
export async function prologueToDuel(page, mode = 'direct', tier = null, o = {}) {
  let bargainCounted = false;
  for (let guard = 0; guard < 1500; guard++) {
    const st = await page.evaluate(() => ({
      s: window.__lab && window.__lab.screen(), sheet: (document.querySelector('#panel > .lb-sheet') || {}).className || '',
      arming: !!document.querySelector('#panel > .lb-sheet.arming, .lb-dq .menu.arming'),
      menu: document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt').length, choice: !!document.querySelector('.lb-dq .nx.on.choice'),
      next: !/[?&]fast=1/.test(location.search) && !!document.querySelector('.lb-dq .nx.on:not(.choice)'),   // 12-10 店主試玩回饋六：不加速＝對白不自己走，▼ 亮了要點（?fast=1 照舊自己走，不點）
      ec: !!document.querySelector('.ec-drawer [data-a=tog]'), run: !!(window.__lab && window.__lab.run),
      tiReady: !!document.querySelector('.lb-sheet.tutintro .say .nx.on'),   // 唱盤前：▼ 亮了（v9 回饋六：有箭頭的句子，牌撞完才亮）
      picked: !!(window.__lab && window.__lab.run && window.__lab.run.shop && window.__lab.run.shop.bargainPicked)
    }));
    if (st.s === 'duel') return true;
    if (o.until === 'acePicked' && st.run) return true;
    if (st.picked && !bargainCounted && page._econStub) { page._clicks += 4; bargainCounted = true; }   // 替身自己挑：照真的面板算 4 下（3 張＋收下）
    if (o.until === 'bargainDone' && st.picked) return true;
    if (st.arming) { await sleep(100); continue; }
    if (st.ec || /bargain/.test(st.sheet)) { await sleep(300); if (await answerBargain(page)) { page._clicks += 4; bargainCounted = true; } await sleep(300); continue; }
    // 唱盤前（教學那條路）：老闆攤開三張講相剋，點一下一句（每句 280 ms 內的點不算）。v9 回饋六：T3–T6 牌會撞，▼ 亮了才點（動畫中的點只會把動畫做完、不換句）
    if (o.until === 'tutintro' && /tutintro/.test(st.sheet)) return true;
    if (/tutintro/.test(st.sheet)) { if (!st.tiReady) { await sleep(80); continue; } await sleep(320); await jsClick(page, '.lb-sheet.tutintro .say'); await sleep(120); continue; }
    if (/guess/.test(st.sheet)) {
      await sleep(300);
      if (o.onGuess) { const f = o.onGuess; o.onGuess = null; await f(); }
      const sel = tier ? await page.evaluate(t => { const id = window.DipLabContent.aces[t]; return document.querySelector(`.lb-sheet.guess .lb-ct[data-cid="${id}"] [data-pick]`) ? `.lb-sheet.guess .lb-ct[data-cid="${id}"] [data-pick]` : null; }, tier) : null;
      await jsClick(page, sel || '.lb-sheet.guess [data-pick]'); page._clicks++; await sleep(250); continue;
    }
    if (/acepick/.test(st.sheet)) {
      await sleep(300);
      if (tier && !(await page.$(`.lb-sheet.acepick .lb-ct.sel[data-tier="${tier}"]`))) { await jsClick(page, `.lb-sheet.acepick .lb-ct[data-tier="${tier}"] .acex`); page._clicks++; await sleep(150); }
      await jsClick(page, '.lb-sheet.acepick [data-a=ok]'); page._clicks++; await sleep(250); continue;
    }
    if (/recs/.test(st.sheet)) { await sleep(300); await jsClick(page, '.lb-sheet.recs [data-a=ok]'); page._clicks++; await sleep(250); continue; }
    if (st.menu) {
      await sleep(350);
      const pick = st.menu > 1 ? (mode === 'tut' ? 0 : 1) : 0;
      await jsClick(page, `.lb-dq .lb-dqopt[data-i="${pick}"]`); page._clicks++; await sleep(250); continue;
    }
    if (st.choice && st.s === 'scene') { await jsClick(page, '.lb-dq'); page._clicks++; await sleep(150); continue; }
    if (st.next && st.s === 'scene') { await jsClick(page, '.lb-dq'); await sleep(120); continue; }
    await sleep(80);
  }
  return false;
}
// 頁面裡直接做一份 v5 存檔（engine.newRun；非序章的 run 先挑好特價箱，不然來客一進去就先開特價區），重新整理後從標題「繼續試煉」
//   o.idx：第 1 輪的第幾位（0 起；pos＝idx＋1）；o.pos：直接跳到第 pos 位（engine.jumpTo：那一輪的面孔、商店補貨）；o.hp／maxHp／atk／def／level：帶著走的數字
//   o.v7（dev/v7；engine v7Parse）：沒給＝'0'＝這一趟沒有 v7 快照＝舊規則、舊畫面。這裡直接叫 E.newRun、不經過畫面的 createRun，網址的 ?v7=0 管不到它；
//     既有的 e2e 都是照舊規則寫的（上場五張從第 16 位、沒有休息、舊的對決畫面…），所以預設種舊規則的一趟，v7 的一趟要明說：
//     '1'／true＝照 content C.v7；'all'；'a1,b2'＝只開列出的。v7 的畫面在 tests/e2e-v7.mjs 測。
//   o.v9（dev/v9；engine v9Parse）：沒給＝'0'＝這一趟沒有 v9 快照＝現在的規則與畫面（同 o.v7 的理由；檔頭 V9_DEFAULT）。'1'／true＝照 content C.v9；'all'；'duel.raise,duel.may'＝只開列出的。
//     對決線的舉牌要 v7 的 a1＋a2：要種「會舉牌」的一趟，o.v7 也要開（'1'）。
//   o.runNo（預設 1）、o.aceId（指定帶哪一張王牌，例：調暗燈光那張）：v7 的測項用
export async function seedRun(page, o = {}) {
  await page.evaluate(o => {
    const E = window.DipLabEngine, C = window.DipLabContent;
    const nro = { seedKey: o.seedKey || '20261106', runNo: o.runNo || 1, ace: o.ace || 'pearl', prologue: !!o.prologue, relics: o.relics || [] };
    nro.v7 = o.v7 == null || o.v7 === '0' || o.v7 === 0 ? false : (o.v7 === '1' || o.v7 === 1 ? true : o.v7);
    nro.v9 = o.v9 == null || o.v9 === '0' || o.v9 === 0 ? false : (o.v9 === '1' || o.v9 === 1 ? true : o.v9);
    if (o.v16 != null && !['', '1', 'on', 'true'].includes(String(o.v16))) nro.v16 = o.v16 === false || String(o.v16) === '0' ? false : o.v16;   // v16：沒給＝跟著這一頁的 content（newPage 的 opts.v16／LAB_V16）
    if (o.v17 != null && !['', '1', 'on', 'true'].includes(String(o.v17))) nro.v17 = o.v17 === false || String(o.v17) === '0' ? false : o.v17;   // v17：沒給＝跟著這一頁的 content（newPage 的 opts.v17／LAB_V17）
    if (o.v15 === false) nro.v15 = false;     // v15（dev/v15/SPEC.md）：沒給＝照 content（新牌桌的一趟就有）；false＝舊的一趟（片況舊數字、舊的結算與獎勵；＝網址 ?v15=0 開的那一種）
    if (o.cond === false) nro.cond = false;   // 片況（v144）：沒給＝照 content（新牌桌的一趟就有）；false＝舊規則（聽膩）的一趟，專門驗聽膩的測項用
    const r = E.newRun(C, nro);
    if (o.v15 === false) delete r.v15;
    if (o.aceId) r.aceId = o.aceId;
    r.tut = o.tut == null ? false : o.tut;
    if (o.bargain !== false) { const ch = E.bargainPolicy(r, C); if (ch) E.choose(r, C, ch); }
    if (o.pos != null) E.jumpTo(r, C, o.pos);
    else if (o.idx != null) { r.idx = o.idx; r.pos = (r.round - 1) * 5 + o.idx + 1; }
    for (const k of ['maxHp', 'hp', 'atk', 'def', 'level']) if (o[k] != null) r[k] = o[k];
    if (o.money != null) r.money = o.money;
    // autoNext（11-17 揭曉後停住等點）：種好的存檔照舊自動換手（舊測項照現行時序）；o.autoNext === false＝照真玩家預設停住
    // v6 第 3 段（content C.assist.on）：種好的存檔＝老玩家，挑王牌那段（老闆那句＋挑王牌面板，save.seen.apexPick）也看過了（跟 night 一樣）；要測它的傳 seen: { apexPick: false }
    // v8.1 R2（dev/v8/build/NOTES-U3.md）：唱片籤第一次的小提示（tip_v8tag）也算看過——它改成戰利品列帶籤那張翻開就出、真的等點（它還在時收不走那張），
    //   種好的存檔每一趟第一次戰利品都有一張帶籤；要測它的傳 seen: { tip_v8tag: false }（e2e-v8 U4／U6／U15／U16）。新帳號那幾條（e2e-prologue、e2e-v8 U14）照真的走
    // v12 T-8（tests/e2e-v12-h.mjs）：「第一次遇到的事，老闆當場講一句」那十則也算看過（新牌桌的測項種的是老玩家）；要測的傳 seen: { tip_may: false }；hpCarry＝這輩子第一次打贏第 1 位回到店裡那句（v12 S-01），同理
    const s = { v: 5, moved9: true, seen: Object.assign({ night: true, apexPick: true, tip_v8tag: true, tip_low: true, tip_may: true, tip_swap: true, tip_alt: true, tip_pool: true, tip_worn: true, tip_atk: true, tip_tell: true, tip_six: true, tip_hid: true, tip_mute: true, hpCarry: true, tip_cond: true, tip_fair: true, fresh15: true, wear15: true, condNoise: true, condLast: true, condBroke: true }, o.seen || {}), learned: {}, settings: { fastAnim: false, sound: false, autoNext: o.autoNext !== false }, player: null, run: r, runs: [],
      best: { far: 0, checkpoints: [], bestStreak: 0 }, shelf: {}, relics: [], tutorialDone: o.tutorialDone !== false, prologueDone: !o.prologue,
      lastAce: o.ace || 'pearl', lastBargain: null };
    [C.aces[r.ace]].concat(r.bag).forEach(id => { s.shelf[id] = { at: r.seedKey + '#1', seen: false }; });
    // 解鎖制（店主 11-16）：o.ownAces＝這幾派的預設頂點卡算擁有（＝那派解鎖）、o.ownIds＝這幾張算擁有（?apex=1 的試做卡）；src 'boss'（打倒藏家拿到的）。
    //   v5 存檔的唱片櫃沒有「擁有」（遷移時重算），有給就直接寫 v6（這次王牌那組送的照 v6 遷移算擁有）
    const ownIds = [].concat((o.ownAces || []).map(t => C.aces[t]), o.ownIds || []).filter(Boolean);
    if (ownIds.length) {
      s.v = 6;
      (C.gifts[r.ace] || []).forEach(id => { s.shelf[id] = Object.assign(s.shelf[id] || { at: r.seedKey + '#1', seen: false }, { own: true, src: 'gift' }); });
      ownIds.forEach(id => { s.shelf[id] = { at: r.seedKey + '#1', seen: true, own: true, src: 'boss' }; });
    }
    localStorage.setItem('dipGameLab_v1', JSON.stringify(s));
  }, o);
}
export async function seededContinue(page, o, q) {
  await openTitle(page, q);
  await seedRun(page, o);
  await openTitle(page, q);
  await jsClick(page, '[data-a=cont]');
}
// 第 D 波（SPEC-D §2.8-4）：結算按「再挑戰一趟」之後、開機入帳之後的過場卡（升級、抽盤、開階；一次一張）：一張一張點「繼續」到沒有
export async function passCards(page, ms = 3000) {
  const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < ms) {
    if (await page.$('.lb-sheet.cxcard')) { await jsClick(page, '.lb-sheet.cxcard .lb-btn[data-a=next]'); n++; await sleep(350); continue; }
    if (n) break;
    await sleep(150);
  }
  return n;
}
// v15 打完一位的小結算、打贏傳說藏家的結算（settle.js）：開著（或馬上要開）＝照真人等它可以按了，按黑鈕（翻開他留下的三張／掀開他的木箱／回店裡）；沒有這一頁（舊的一趟、看過了）＝馬上回 0。回按了幾下
//   ?fast=1 會自己按：等的時候它自己走掉了＝也算過
export async function passTally(page, ms = 6000) {
  const st = () => page.evaluate(() => { const L = window.__lab, r = L && L.run, s = document.querySelector('.lb-sheet.tally:not(.gone)'); return s ? 'on' : r && r.v15 && r.tally && !r.tally.seen && L.screen() === 'reward' ? 'soon' : null; }).catch(() => null);
  let s = await st(); if (!s) return 0;
  const t0 = Date.now();
  while (s && Date.now() - t0 < ms) {
    if (s === 'on' && await tapReady(page, '.lb-sheet.tally:not(.gone) [data-a=next]', 1500).catch(() => false)) { await page.waitForFunction(() => { const r = window.__lab.run; return !r || !r.tally || r.tally.seen; }, null, { timeout: 1500 }).catch(() => {}); }
    else await sleep(120);
    s = await st();
  }
  await passGive(page);
  return 1;
}
// 傳說藏家送名盤那一頁（2026-12-30；run.give9 還在＝這一頁還沒選）：act 'keep'＝先帶原本的／收下、'swap'＝換這張。沒有要送的就馬上回 0
export async function passGive(page, act = 'keep', ms = 8000) {
  const has = () => page.evaluate(() => { const L = window.__lab, r = L && L.run; return !!(r && r.give9 && L.screen() === 'reward'); }).catch(() => false);
  if (!(await has())) return 0;
  const t0 = Date.now();
  while (Date.now() - t0 < ms && await has()) {
    if (await page.$('.lb-sheet.gv')) await tapReady(page, `.lb-sheet.gv [data-a=${act}]`, 1500).catch(() => false);
    await sleep(150);
  }
  return 1;
}
// 一直點 ▼（場景裡）直到條件成立
export async function advanceUntil(page, fn, arg, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn, arg)) return true;
    if ((await screen(page)) === 'scene' && await page.$('.lb-dq .nx.on')) await jsClick(page, '.lb-dq');
    await sleep(150);
  }
  return false;
}
// 打完的大章停住等點（12-10 店主試玩回饋六；duel.js stampHold）：章出來、停住了（.kost.on.wait）就點盤面一下；險勝章後老闆補一句＝再停一次、再點一下。
//   沒停住（自動換手開著、?fast=1、自動打）＝不用點，回 0。回傳點了幾下
export async function passStamp(page, ms = 6000) {
  let n = 0;
  for (let k = 0; k < 3; k++) {
    const on = await page.waitForFunction(() => (document.querySelector('.dl .kost.on.wait') ? 'stamp' : document.querySelector('.lb-sheet.tally') ? 'tally' : null), null, { timeout: k ? 900 : ms }).then(h => h.jsonValue(), () => null);
    if (on === 'tally') { n += await passTally(page); break; }   // v15：打贏不蓋大章、直接到小結算＝按黑鈕過去（跟點掉大章同一下）
    if (!on) break;
    await sleep(650);                                   // 停住後 500 ms 內的點不算（HOLD_GUARD）
    const p = await hitPoint(page, '.dl .dl-e .nmrow');
    if (p) await page.touchscreen.tap(p.x, p.y); else await page.keyboard.press('Enter');
    n++;
    await sleep(250);
  }
  return n;
}
// 舞台上等玩家點的泡泡（12-10 回饋六；真人玩才有 .ds-say.wait，?fast=1 與自動遊玩照舊計時收）：等它出來、過了防誤觸的 600 ms、點它一下。
// 回傳有沒有點到（沒出來＝false，不算錯：fast 的那幾條路本來就沒有）
export async function tapSay(page, sel = '.ds-say.wait', ms = 6000) {
  const on = await page.waitForFunction(s => !!document.querySelector(s), sel, { timeout: ms }).then(() => true, () => false);
  if (!on) return false;
  await sleep(700);
  const p = await page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, cls: e.className, tx: e.textContent.slice(0, 20), w: r.width, h: r.height, top: (document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) || {}).className }; }, sel);
  if (!p) return false;
  if (process.env.LAB_DEBUG_SAY) console.log('  tapSay', JSON.stringify(p));
  await page.touchscreen.tap(p.x, p.y);
  await sleep(200);
  return true;
}
// 引擎直接結算 n 手（v4 策略的簽名是 (duel, R, mem, content)）
export async function resolveHands(page, n, policy = 'thoughtful') {
  await page.evaluate(([n, p]) => { const E = window.DipLabEngine, C = window.DipLabContent, d = window.__lab.rawDuel(), R = E.makeRng(7), mem = {}; for (let k = 0; k < n && !d.over; k++) E.resolveTurn(d, E.policies[p](d, R, mem, C)); }, [n, policy]);
}
// 長按（CDP 觸控）
export async function longPress(page, ctx, sel, ms = 700) {
  const r = await hitPoint(page, sel);
  if (!r) return false;
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] });
  await sleep(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return true;
}
export const infoOpen = (page, ms = 2500) => page.waitForSelector('#cardInfoMask', { timeout: ms }).then(() => true, () => false);
export async function closeInfo(page) { await jsClick(page, '#ciClose'); await page.waitForSelector('#cardInfoMask', { state: 'detached', timeout: 2000 }).catch(() => {}); await sleep(150); }
// 舞台上說的話（老闆泡泡）：包一層 stage.say 記下來
export const watchSay = page => page.evaluate(() => {
  window.__said = [];
  window.__acts = [];
  const st = window.__lab.stage; if (!st || st.__sayW) return !!st;
  const o = st.say; st.say = function (id, t) { if (t) window.__said.push({ id, t: String(t) }); return o.apply(this, arguments); };
  const oa = st.onAction; st.onAction = function (a) { window.__acts.push(a); return oa.apply(this, arguments); };
  st.__sayW = true; return true;
});
export const econCalls = page => page.evaluate(() => (window.__econCalls || []).map(c => c.m));
// 真點一個舞台熱點：用 shop.hotPoints()（那個熱點看得到的那一塊裡一定點得到的點；A3）；點下去最上層要是舞台的畫布
export async function tapHot(page, pred) {
  const p = await page.evaluate(src => {
    const st = window.__lab.stage, sh = st.shop, hb = st.host.getBoundingClientRect(), f = new Function('h', 'return (' + src + ')(h)');
    const byId = {}; (st.hotspots() || []).forEach(h => { byId[h.id] = h; });
    for (const q of sh.hotPoints()) {
      const h = byId[q.id]; if (!h || !f(h)) continue;
      const x = hb.left + q.x, y = hb.top + q.y;
      if (y < 0 || y > innerHeight || x < 0 || x > innerWidth || document.elementFromPoint(x, y) !== sh.canvas) continue;
      return { x, y, id: h.id, action: h.action };
    }
    return null;
  }, String(pred));
  if (!p) return null;
  await page.touchscreen.tap(p.x, p.y);
  return p;
}

// 配件那張單子（.lb-sheet.relics）：拿第一件。新牌桌是「點＝選、底下那顆再按一次才算」（序章選設備 relicPick10、滿三件換掉一件 relicSwap12），舊的點了就定
export const pickRelic = page => page.evaluate(() => { const s = document.querySelector('.lb-sheet.relics'); if (!s) return; const b = s.querySelector('.lb-relic[data-r]:not([disabled])'); if (b && !s.querySelector('.lb-relic.sel')) b.click(); const ok = s.querySelector('[data-a=ok]'); if (ok && !ok.disabled) ok.click(); });
// ---- 教學（v4 六手 18 步）：照 DipLabTut 的步驟真點；回傳 {hands:[clash], log:[點錯的紀錄], learned}
//   最後一步：舊教法 a3（第 6 手丟 7 星王牌；?v9=0、?apex=0）；v10 輔助牌 x6（第 6 手先播王牌、照樣出一張：x1 點王牌、x2 按大封面，跟點唱片那幾步走同一條路）
// v9 回饋六：結算時講的步驟（k3／c3／h3／h4／b3）牌會撞，撞完（debug().bump 變 false）▼ 才亮；撞到一半的點只會把動畫做完、不換步，所以等它演完再回去
export async function waitStep(page, id, ms = 15000) {
  await page.waitForFunction(id => { const t = window.DipLabTut.debug(); return t.shown === id && (t.mode === 'say' || t.mode === 'do') && !t.bump; }, id, { timeout: ms });
  await sleep(430);
}
// v12 教學七手（新牌桌那一套：content C.v9.ace.tut，步驟 s1a…）：照畫面真的演到哪一步走，不照清單等——有些步驟要看台上有沒有那種標籤才出現（when）。
//   tutNow(page, last)：等「換了一步、可以點了」；回 { id, mode:'say'|'do', point, text, hand }，教學放手了＝{ end:true, state }。o.bump＝撞牌還在演也算到了（自己要看動畫的）
//   tutTap(page, w, h, s, o)：點這一步該點的。說話＝點空地；有手指＝點手指那裡；自己挑的（沒有手指）＝點台上寫「剋他」的第 o.free 張（由左到右、0 起算），已經打開了＝「出這張」
//   tutWins(page)：台上寫「剋他」的有哪幾格
export const isTut12 = page => page.evaluate(() => { const A = window.DipLabDuel && window.DipLabDuel.api && window.DipLabDuel.api(), D = A && A.duel(); return !!(A && A.v9b && D && D.p.ability && D.p.ability.v10 && (((window.DipLabContent.v9 || {}).ace || {}).tut || {}).six); });
export async function tutNow(page, last = null, ms = 20000, o = {}) {
  const s = await page.waitForFunction(([last, bump]) => {
    const T = window.DipLabTut, d = T.debug(); if (!d.active) return { end: true, state: d.state };
    if (!d.shown || d.shown === last || !(d.mode === 'say' || d.mode === 'do') || (d.bump && !bump)) return false;
    return { id: d.shown, mode: d.mode, point: d.point, text: d.text, hand: +d.shown[1] || null };
  }, [last, !!o.bump], { polling: o.bump ? 'raf' : 50, timeout: ms }).then(x => x.jsonValue());
  if (!s.end) await sleep(o.settle == null ? 430 : o.settle);
  return s;
}
export const tutWins = page => page.evaluate(() => window.DipLabDuel.api().view().words.map((x, i) => x && (x.tag || x.raise) === 'win' ? i : -1).filter(i => i >= 0));
export async function tutTap(page, w, h, s, o = {}) {
  if (s.mode === 'say') { await page.touchscreen.tap(w / 2, h - 30); return null; }
  if (s.point && s.point !== 't:win') { await tapAt(page, 'dt:' + s.point); return s.point; }      // t:win＝自己挑的那一步伸出來的手指（指一張寫「剋他」的）：照自己挑的點
  const open = await page.evaluate(() => !!document.querySelector('.dl.v9open [data-tut="v9-go"]')), W = open ? [] : await tutWins(page);
  // 同一步又來一次＝剛才那張老闆沒收（冷門流第 4 手只收星數最多的那張：「這張也剋得到。可是星數少，扣得少。」）：跟真人一樣換下一張
  const key = JSON.stringify([s.id || s.text || '', s.n || 0]), again = !open && page.__freeKey === key ? page.__freeN + 1 : 0; if (!open) { page.__freeKey = key; page.__freeN = again; }
  const at = open ? 'v9-go' : 'card-' + W[((o.free || 0) < W.length ? (o.free || 0) + again : W.length - 1 + again) % W.length];
  await tapAt(page, 'dt:' + at); return at;
}
// 走完七手。回傳跟舊的同一個形狀（log＝手指的位置不對、點錯的紀錄；callouts＝結算時講的那幾步的結果框），多 steps＝走過的每一步
//   variant 'wrong'：第 1 手點別張（回「那張等一下教，先點這張。」或「先點我指的這裡。」）、第 2 手點打開那張的別種屬性鈕（「先點我指的這裡。」）——都不會打開別張、不會出手
async function walkTutorial12(page, w, h, variant, o = {}) {
  const tier = await page.evaluate(() => window.__lab.run ? window.__lab.run.ace : window.DipLabDuel.api().duel().tier || null).catch(() => null);
  const list = await page.evaluate(t => window.DipLabTut._core.stepsFor(window.DipLabContent, t).map(s => ({ id: s.id, kind: s.kind, when: s.when || null, free: !!(s.allow && s.allow.free), point: s.point || null, atRes: s.kind === 'say' && (s.target || []).includes('result') })), tier);
  const st = () => page.evaluate(() => { const x = window.DipLabDuel.debug(), t = window.DipLabTut.debug(); return { n: x && x.n, sel: x && x.sel, text: t.text, warn: t.warn, shown: t.shown }; });
  const log = [], callouts = [], steps = []; let last = null, k = -1;
  for (let guard = 0; guard < 60; guard++) {
    const s = await tutNow(page, last, 25000); if (s.end) break;
    const at = list.findIndex(x => x.id === s.id), L = list[at];
    if (at <= k) log.push({ step: s.id, bad: 'out of order' });
    list.slice(k + 1, at).filter(x => !x.when).forEach(x => log.push({ step: x.id, bad: 'skipped' }));   // 沒走到的只能是看台上有沒有那種標籤的那幾步
    k = at; last = s.id; steps.push(s);
    if (L.kind === 'do' && !L.free && s.point !== L.point && !/^(card|chip|tile)-|^v9-/.test(String(s.point))) log.push({ step: s.id, bad: 'finger on ' + s.point + ', want ' + L.point });
    if (L.atRes) callouts.push(await page.evaluate(id => { const c = document.querySelector('.dl [data-tut="result"]'); if (!c) return null; const b = c.getBoundingClientRect(), cs = getComputedStyle(c), l2 = c.querySelector('.l2'); return { step: id, w: Math.round(b.width), h: Math.round(b.height), op: +cs.opacity, l2: l2 ? l2.textContent : '' }; }, s.id));
    if (variant === 'wrong' && (s.id === 's1c' || s.id === 's2b')) {
      const n0 = (await st()).n;
      const xy = await page.evaluate(([pt, open]) => {
        if (open) { const c = document.querySelector('.dl [data-tut^="v9-alt-"]'); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
        const tgt = window.DipLabDuel.el(pt), tile = tgt && tgt.closest('.tile'), all = [...document.querySelectorAll('.dl .tile:not(.gone):not([data-i="ace"])')], i = all.indexOf(tile);
        const j = all.findIndex((t, q) => Math.abs(q - i) >= 2); if (j < 0) return null;      // 不挑隔壁那張：洞的邊緣多挖 4 px
        const r = all[j].getBoundingClientRect(), nx = all[j + 1] ? all[j + 1].getBoundingClientRect().left : r.right; return { x: (r.left + Math.min(nx, r.right)) / 2, y: r.top + r.height / 2 };
      }, [s.point, s.id === 's2b']);
      if (xy) { await page.touchscreen.tap(xy.x, xy.y); await sleep(250); log.push(Object.assign({ step: s.id, hand: s.hand, n0 }, await st())); await sleep(2200); }
    }
    await tutTap(page, w, h, s, o);
  }
  const hands = await page.evaluate(() => { const d = window.DipLabDuel.debug(); return d ? d.hands.map(x => { const c = x.evs.find(e => e.t === 'clash'); return { n: c.n, kind: c.kind, toE: c.toE, toP: c.toP, blocked: c.blocked, pStar: c.pStar, ace: !!c.ace, pCard: c.pCard.id }; }) : null; });
  const learned = await page.waitForFunction(() => Object.keys(window.__lab.save.learned || {}).length >= 6, null, { timeout: 15000 }).then(() => page.evaluate(() => Object.keys(window.__lab.save.learned).sort()), () => page.evaluate(() => Object.keys(window.__lab.save.learned || {}).sort()));
  await page.touchscreen.tap(w / 2, h - 30);   // 教學講完，勝負那個大章還停在那裡等點
  return { tier, hands, log, learned, callouts, steps };
}
export async function walkTutorial(page, w, h, variant = 'plain', o = {}) {
  await page.waitForFunction(() => window.DipLabTut && window.DipLabTut.debug().active && window.DipLabDuel.api() && window.DipLabDuel.api().duel(), null, { timeout: 20000 }).catch(() => {});
  if (await isTut12(page)) return walkTutorial12(page, w, h, variant, o);
  const tier = await page.evaluate(() => window.__lab.run.ace);
  const steps = await page.evaluate(t => window.DipLabTut._core.stepsFor(window.DipLabContent, t).map(s => ({ id: s.id, kind: s.kind, point: s.point, hand: s.hand, thr: !!(s.allow && s.allow.throw), atRes: s.kind === 'say' && (s.target || []).includes('result') })), tier);
  const dbg = () => page.evaluate(() => { const x = window.DipLabDuel.debug(); return { t: window.DipLabTut.debug(), d: x ? { n: x.n, sel: x.sel, held: x.held } : null }; });
  const log = [], callouts = [];
  let hands = null;
  for (const s of steps) {
    await waitStep(page, s.id, s.hand >= 5 ? 20000 : 15000);
    if (s.id === 'a3' || s.id === 'x6') hands = await page.evaluate(() => window.DipLabDuel.debug().hands.map(x => { const c = x.evs.find(e => e.t === 'clash'); return { n: c.n, kind: c.kind, toE: c.toE, toP: c.toP, blocked: c.blocked, pStar: c.pStar, ace: !!c.ace, pCard: c.pCard.id }; }));
    if (s.atRes) {      // 結算時講的步驟：浮框要看得到（盤面 hold 住時不能停在進場動畫的開頭）
      const cv = await page.evaluate(() => { const c = document.querySelector('.dl [data-tut="result"]'); if (!c) return null; const b = c.getBoundingClientRect(), cs = getComputedStyle(c); return { w: Math.round(b.width), h: Math.round(b.height), op: +cs.opacity, l2: (c.querySelector('.l2') || {}).textContent || '' }; });
      callouts.push(Object.assign({ step: s.id }, cv));
    }
    if (s.kind === 'say') { await page.touchscreen.tap(w / 2, h - 30); continue; }
    // v5 手風琴：每手「點那張（疊著那排露出來的那一條＝在那張打開）→ 點那個屬性（＝丟）」；手指照教學 debug().point 走
    if (!s.thr) {
      const pt = await page.evaluate(() => window.DipLabTut.debug().point);
      if (pt !== s.point) log.push({ step: s.id, bad: 'finger on ' + pt + ', want ' + s.point });
      if (variant === 'wrong' && s.hand === 1) {
        // 第 1 手：點疊著那排的別張（露出來那一條的正中間，在遮罩上）→「先點我指的這裡。」、沒打開
        const n0 = (await dbg()).d.n;
        const xy = await page.evaluate(pt => {
          const tgt = window.DipLabDuel.el(pt); if (!tgt) return null;
          const tile = tgt.closest('.tile');
          const tiles = [...document.querySelectorAll('.dl .tile:not(.gone)')], k = tiles.indexOf(tile);
          const far = tiles.findIndex((t, i) => Math.abs(i - k) >= 2), j = far >= 0 ? far : tiles.findIndex((t, i) => i !== k);   // 不挑隔壁那張：洞的邊緣多挖 4 px
          if (j < 0) return null;
          const r = tiles[j].getBoundingClientRect(), nx = tiles[j + 1] ? tiles[j + 1].getBoundingClientRect().left : r.right;
          return { x: (r.left + Math.min(nx, r.right)) / 2, y: r.top + r.height / 2 };
        }, s.point);
        if (xy) {
          await page.touchscreen.tap(xy.x, xy.y); await sleep(250);
          const st = await dbg();
          log.push({ step: s.id, hand: 1, text: st.t.text, warn: st.t.warn, n: st.d.n, n0, sel: st.d.sel, shown: st.t.shown });
          await sleep(1700);
        }
      }
      await tapAt(page, 'dt:' + s.point);
      continue;
    }
    if (variant === 'wrong' && s.hand === 2) {
      // 第 2 手：打開那張的別色屬性鈕（在遮罩上）→「先點我指的這裡。」、沒丟出去、還是那張開著
      const n0 = (await dbg()).d.n;
      const wrongSel = await page.evaluate(pt => {
        const tgt = window.DipLabDuel.el(pt); if (!tgt) return null;
        // 新牌桌（v9b）：打開那張右欄的「或改出」小鈕（只換屬性、不出牌；在遮罩上）；舊牌桌：打開那張的別色屬性鈕
        const A = window.DipLabDuel.api && window.DipLabDuel.api();
        const c = A && A.v9b ? document.querySelector('.dl [data-tut^="v9-alt-"]') : [...document.querySelectorAll('.dl .pop .ab')].find(x => x !== tgt);
        return c ? '.dl [data-tut="' + c.dataset.tut + '"]' : null;
      }, s.point);
      if (wrongSel) {
        await tapAt(page, wrongSel); await sleep(250);
        const st = await dbg();
        log.push({ step: s.id, hand: 2, text: st.t.text, warn: st.t.warn, n: st.d.n, n0, sel: st.d.sel, shown: st.t.shown });
        await sleep(1700);
      }
    }
    await tapAt(page, 'dt:' + s.point);
  }
  const learned = await page.waitForFunction(() => Object.keys(window.__lab.save.learned || {}).length >= 6, null, { timeout: 15000 }).then(() => page.evaluate(() => Object.keys(window.__lab.save.learned).sort()), () => page.evaluate(() => Object.keys(window.__lab.save.learned || {}).sort()));
  return { tier, hands, log, learned, callouts };
}

// ---- 第 C 波（SPEC-C §11.3）：戰利品列／寶箱、今天的攤位。兩個都真點（touchscreen.tap 打在看得到的那一點） ------------------------
// 領獎面板的狀態：kind 'loot'｜'chest'｜null（升版前的舊形狀）、三張翻開了沒、木箱掀了沒
export const lootState = page => page.evaluate(() => {
  const r = window.__lab && window.__lab.run, p = r && r.pending, L = window.DipLabLoot && window.DipLabLoot.state ? window.DipLabLoot.state() : null;
  return { screen: window.__lab ? window.__lab.screen() : null, type: p ? p.type : null, kind: p && p.kind || null, cards: p && p.cards ? p.cards.slice() : [], src: p && p.src ? p.src.slice() : [],
    relics: p && p.relics ? p.relics.slice() : [], money: r ? r.money : null, bag: r ? r.bag.length : null, lt: !!document.querySelector('#panel .lb-sheet.reward.lt-sheet'),
    sheet: !!document.querySelector('#panel .lb-sheet.reward'), loot: L };
});
// 真點一顆剛出來的鈕：面板剛升起（.arming，約 0.3 秒）時真的點擊會被吃掉（防連點）、遮罩還蓋著時會點到遮罩，等它可以按了再點。回 false＝等不到
// 點唱盤台上面的唱片泡泡（v160）
export async function tapBub(page, ms = 5000) {
  const h = await page.waitForFunction(() => {
    const L = window.__lab, st = L && L.stage, S = st && st.shop; if (!S || L.screen() !== 'night' || document.querySelector('.lb-night .arming')) return null;
    const x = S.hotspots().find(q => q.id === 'x20-bub'), v = S.view(), c = document.querySelector('#stage canvas, .ds-canvas'); if (!x || !c || x.off) return null;
    const r = c.getBoundingClientRect(), X = r.left + (x.rect[0] + x.rect[2] / 2 - v.x) * v.scale, Y = r.top + (x.rect[1] + x.rect[3] / 2 - v.y) * v.scale, t = document.elementFromPoint(X, Y);
    return t && (t === c || c.parentNode.contains(t)) ? [X, Y] : null;
  }, null, { timeout: ms }).then(x => x.jsonValue(), () => null);
  if (!h) return false;
  if (await page.evaluate(() => 'ontouchstart' in window)) await page.touchscreen.tap(h[0], h[1]); else await page.mouse.click(h[0], h[1]);
  return true;
}
// v171：輸了的選單第一顆＝先回店裡準備（沒有「直接再一場」了）。按完回到店裡就走過去跟同一位開打；舊的一趟、第 1 位保底（直接開打）＝照舊等對決。回到了沒
export async function retryDuel(page, ms = 30000) {
  const at = await page.waitForFunction(() => { const s = window.__lab.screen(); return (s === 'duel' && !document.querySelector('.kost.on')) || (s === 'night' && window.__lab.run && window.__lab.run.again) ? s : ''; }, null, { timeout: 15000 }).then(h => h.jsonValue(), () => '');
  if (at === 'night') {
    await sleep(900); await tapReady(page, '[data-a=go]', 8000);
    for (let k = 0; k < 80; k++) {
      const s = await page.evaluate(() => [window.__lab.screen(), !!document.querySelector('.lb-dqopt'), !!document.querySelector('.lb-dq .nx.on')]);
      if (s[0] === 'duel') break; if (s[0] === 'pre') { await tapReady(page, '[data-a=fight]', 8000); } else if (s[1]) await tapReady(page, '.lb-dqopt', 3000); else if (s[2]) await jsClick(page, '.lb-dq'); else if (s[0] === 'night' && k % 25 === 24) await tapReady(page, '[data-a=go]', 2000);
      await sleep(200);
    }
  }
  return duelReady(page, ms);
}
export async function tapReady(page, sel, ms = 5000) {
  // 第 I 波 I-2（修正棒 11-22）：上場制開著（出貨）時，換輪／跳位之後來客畫面先開上場面板、蓋住「下一位」——要點「下一位」時先照預設（幫我挑）按「就這五張」
  if (/\[data-a=go\]/.test(sel)) { if (await page.$('.lb-sheet.tally:not(.gone)')) await passTally(page); if (await page.$('#panel > .lb-sheet.lineup [data-a=luGo]')) await luSkip(page, 100); }   // v15：小結算還開著＝先過
  // v160：來客畫面平常只有一條小頭像。要點的東西收在裡面＝先點那一條拉開；「去唱盤台」那顆鈕沒了＝點唱盤台上面浮著的唱片泡泡
  if (await page.$('.lb-night .nmini')) {
    if (/\[data-a="?go"?\]/.test(sel) && !(await page.$('.lb-sheet [data-a=go]'))) { if (await tapBub(page, ms)) return true; }
    else if (await page.evaluate(s => { const b = document.querySelector('.lb-night .nbox'), e = b && b.querySelector(s.replace(/^.*(\.lb-night|\[data-tut="?night"?\])\s+/, '')); return !!e && b.hidden; }, sel).catch(() => false)) { await tapAt(page, '.lb-night .nmini'); await sleep(350); }
  }
  // 也等到真的點得到（解鎖那段的遮罩、轉場蓋在上面時點下去會落在遮罩上）
  const ok = await page.waitForFunction(s => {
    const e = document.querySelector(s); if (!e || e.disabled || e.closest('.arming')) return false;
    const b = e.getBoundingClientRect(); if (!b.width || !b.height) return false;
    for (const fy of [.5, .35, .65, .2, .8]) for (const fx of [.5, .3, .7, .15, .85]) { const t = document.elementFromPoint(b.left + b.width * fx, b.top + b.height * fy); if (t && (t === e || e.contains(t))) return true; }
    return false;
  }, sel, { timeout: ms }).then(() => true, () => false);
  if (!ok) return false;
  await tapAt(page, sel);
  return true;
}
// 第 I 波 I-2（修正棒 11-22）：上場面板開著（或 ms 內開出來）＝照預設按「就這五張」帶過；回 true＝按了。上場制關著／沒有面板＝false
export async function luSkip(page, ms = 1200) {
  const has = await page.waitForFunction(() => !!document.querySelector('#panel > .lb-sheet.lineup [data-a=luGo]'), null, { timeout: ms }).then(() => true, () => false);
  if (!has) return false;
  await tapReady(page, '#panel > .lb-sheet.lineup [data-a=luGo]', 5000);
  await page.waitForFunction(() => !document.querySelector('#panel > .lb-sheet.lineup'), null, { timeout: 5000 }).catch(() => {});
  await sleep(300);
  return true;
}
// 戰利品列／寶箱的三張都翻開了（蓋牌 1.5 秒自己翻、寶箱 1.2 秒自己掀；SPEC-C §4.1、§4.2）。不是戰利品列（舊的挑唱片面板）＝馬上回 true
export async function lootReady(page, ms = 10000) {
  await page.waitForFunction(() => !!document.querySelector('.lb-sheet.tally:not(.gone), #panel .lb-sheet.reward'), null, { timeout: ms }).catch(() => {}); await passTally(page);   // v15：先過小結算
  return page.waitForFunction(() => {
    if (!document.querySelector('#panel .lb-sheet.reward.lt-sheet')) return !!document.querySelector('#panel .lb-sheet.reward');
    const L = window.DipLabLoot && window.DipLabLoot.state(); return !!L && L.open && L.flipped.every(Boolean) && !L.busy;
  }, null, { timeout: ms }).then(() => true, () => false);
}
// v8.1 R2（dev/v8/build/NOTES-U3.md）：戰利品列唱片籤第一次的小提示（tip_v8tag）＝真的等點：出現後 1.2 秒內的點擊不算、它還在時點不到底下的東西。
//   照真人：出來了看一下（停 1.4 秒）再點泡泡收掉；ms 內沒出＝馬上回 false
export async function tipAway(page, ms = 1200) {
  const on = () => page.evaluate(() => { const T = window.DipLabTut; return !!(T && T.softOn && T.softOn('tip_v8tag')); }).catch(() => false);
  // 這一列沒有帶籤的、或已經看過＝不會出（不白等）
  const may = await page.evaluate(() => { const L = window.__lab, r = L && L.run, p = r && r.pending; return !!(p && p.tags && Object.keys(p.tags).length && !(L.save.seen || {}).tip_v8tag); }).catch(() => false);
  if (!may) return false;
  const t0 = Date.now();
  while (!(await on())) { if (Date.now() - t0 > ms) return false; await sleep(100); }
  let b = null;
  for (let g = 0; g < 30 && !b; g++) {
    b = await page.evaluate(() => { const t = document.getElementById('tut'), e = t && t.classList.contains('on') && t.querySelector('.tut-bub'); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; });
    if (!b) await sleep(100);
  }
  await sleep(1400);
  if (b) await page.touchscreen.tap(b.x, b.y);
  await page.waitForFunction(() => { const T = window.DipLabTut; return !(T && T.softOn && T.softOn('tip_v8tag')); }, null, { timeout: 3000 }).catch(() => {});
  await sleep(150);
  return true;
}
// 過一張戰利品列／寶箱（打完一位之後呼叫）：等面板 → （戰利品列）等三張翻完、（寶箱）等木箱掀開三張翻完 → 真點
//   o.take：true＝收第一張（或 o.cardId 那張）；o.relic：true＝改拿第一件配件；都沒給＝「不收（+$400）」
//   o.until：'night'（預設：升級面板照點第一顆，直到來客／結算；藏家後的攤位不管，交給 clearStall）｜'choice'（點完就回）
//   o.ms：等面板多久（預設 20 秒）。回 { ok, kind, cards, picked, money0, money1, screen, tries }
export async function passLoot(page, o = {}) {
  const ms = o.ms || 20000;
  const at = () => page.waitForFunction(() => window.__lab && window.__lab.screen() === 'reward' && (document.querySelector('.lb-sheet.tally:not(.gone)') ? 'tally' : document.querySelector('.lb-sheet.gv') ? 'gift' : null) || (window.__lab && window.__lab.screen() === 'reward' &&
    (!!document.querySelector('#panel .lb-sheet.reward') || !!document.querySelector('#panel .lb-sheet.level [data-lv]')) ? 'ok' : null), null, { timeout: ms }).then(h => h.jsonValue(), () => null);
  let ok0 = await at();
  if (ok0 === 'gift') { await passGive(page); ok0 = await at(); }        // 重新整理回來停在送名盤那一頁
  if (ok0 === 'tally') { await passTally(page); ok0 = (await screen(page)) === 'night' ? null : await at(); }   // v15：先過小結算
  if (!ok0) return { ok: false, why: 'no reward sheet', screen: await screen(page) };
  const s0 = await lootState(page);
  let picked = null, tries = 0;
  if (s0.type === 'reward') {
    if (s0.lt) {
      // 翻完才點（收這張翻開才能按；不收一開始就能按，這裡照真玩家等翻完）
      await page.waitForFunction(() => { const L = window.DipLabLoot.state(); return !!L && L.open && L.flipped.every(Boolean) && !L.busy; }, null, { timeout: 10000 }).catch(() => {});
      await sleep(120);
      await tipAway(page);
    } else await sleep(400);
    const sel = o.take ? (o.cardId ? `.lb-sheet.reward [data-pick="${o.cardId.replace(/"/g, '\\"')}"]` : '.lb-sheet.reward [data-pick]')
      : o.relic ? '.lb-sheet.reward button[data-r]' : '.lb-sheet.reward [data-a=skip]';
    for (; tries < 3; tries++) {
      if (!(await page.$(sel))) break;
      if (o.take) picked = await page.evaluate(s => document.querySelector(s).getAttribute('data-pick'), sel);
      if (o.relic) picked = await page.evaluate(s => document.querySelector(s).getAttribute('data-r'), sel);
      await tapReady(page, sel);
      const moved = await page.waitForFunction(p0 => { const r = window.__lab.run, p = r && r.pending; return !p || p.type !== 'reward' || JSON.stringify(p.cards) !== p0; }, JSON.stringify(s0.cards), { timeout: 2500 }).then(() => true, () => false);
      if (moved || (await page.evaluate(() => { const p = window.__lab.run && window.__lab.run.pending; return !p || p.type !== 'reward'; }))) break;
      await sleep(300);
    }
  }
  if (o.until === 'choice') return { ok: true, kind: s0.kind, cards: s0.cards, picked, money0: s0.money, money1: await page.evaluate(() => window.__lab.run && window.__lab.run.money), screen: await screen(page), tries };
  for (let g = 0; g < 80; g++) {
    const sc = await screen(page);
    if (sc === 'night' || sc === 'end' || sc === 'title') break;
    const lv = await page.evaluate(() => !!document.querySelector('.lb-sheet.level [data-lv]') && !document.querySelector('.lb-sheet.level.arming'));
    if (lv) { await tapReady(page, '.lb-sheet.level [data-lv]').catch(() => false); await sleep(400); continue; }   // 機器忙時：看到面板、手指還沒下去它就收完了＝上一下已經選好，下一圈再看（真的卡住＝80 圈之後畫面不對，照樣算沒過）
    await sleep(250);
  }
  return { ok: true, kind: s0.kind, cards: s0.cards, picked, money0: s0.money, money1: await page.evaluate(() => window.__lab.run && window.__lab.run.money), screen: await screen(page), tries };
}
// 攤位那塊的狀態（stalls.js state＋pending stall）
export const stallState = page => page.evaluate(() => {
  const r = window.__lab && window.__lab.run, p = r && r.pending, st = window.DipLabStalls && window.DipLabStalls.state ? window.DipLabStalls.state() : null;
  return { screen: window.__lab ? window.__lab.screen() : null, stall: !!(p && p.type === 'stall'), money: r ? r.money : null, st,
    p: p && p.type === 'stall' ? { after: p.after, cp: p.cp, first: p.first, groups: p.groups, pick: p.pick, q: p.q.slice(), k: p.k, post: p.post, cur: p.cur ? p.cur.kind : null, key: p.cur ? p.cur.key : null, cards: p.cur && p.cur.cards ? p.cur.cards.slice() : null,
      mode: p.mode || 'pick', tiles: Array.isArray(p.tiles) ? p.tiles.slice() : null, free: Array.isArray(p.free) ? p.free.slice() : null, left: p.left != null ? p.left : null } : null,
    go: !!document.querySelector('[data-a=go]'), rows: document.querySelectorAll('.st-pick .st-row').length,
    mt: document.querySelectorAll('.st-mk .st-mgrid .st-mt').length };   // 第 I 波 I-3a（11-23 出貨＝市集）：p.mode／tiles／free／left、畫面攤位格數 mt（只加鍵）
});
// 第 I 波 I-3a（11-23 出貨＝市集）：「攤位畫出來了」——C 波（pick）＝兩列；市集＝攤位格一格不少（畫面格數＝pending.tiles）
export const stallDrawn = s => !!(s && s.p) && (s.p.mode === 'market' ? s.mt > 0 && s.mt === (s.p.tiles || []).length : s.rows === 2);
// 位置連續 3 次（每 80 ms）沒動才算停好（市集攤位格畫好之後鏡頭還會動 0.3 秒；同 e2e-market settle）
export const settle = (page, sel, ms = 2500) => page.waitForFunction(([sel]) => {
  const e = document.querySelector(sel); if (!e) return false;
  const b = e.getBoundingClientRect(), k = [b.left, b.top, b.width, b.height].map(Math.round).join(','), W = window;
  if (W.__stK !== k) { W.__stK = k; W.__stN = 0; return false; }
  return ++W.__stN >= 3;
}, [sel], { timeout: ms, polling: 80 }).then(() => true, () => false);
// 市集（pending.mode 'market'）：攤位格真點一攤 → 等那一攤的面板升好（.lb-sheet.stall.st-mk.st-k-<kind>）。回 true＝面板開了
export async function marketOpen(page, kind, ms = 10000) {
  const grid = await page.waitForFunction(() => { const s = window.DipLabStalls && window.DipLabStalls.state(); return !!s && s.mode === 'market' && s.phase === 'grid' && !!document.querySelector('.st-mk .st-mt') && !document.querySelector('.lb-sheet.stall'); }, null, { timeout: ms }).then(() => true, () => false);
  if (!grid) return false;
  const sel = `.st-mk .st-mt[data-k="${kind}"]`;
  await settle(page, sel);
  if (!(await tapReady(page, sel))) return false;
  return page.waitForFunction(k => { const s = window.DipLabStalls.state(), e = document.querySelector('.lb-sheet.stall.st-mk.st-k-' + k); return !!s && (s.phase === 'station' || s.phase === 'hold') && !!e && !e.classList.contains('arming') && !e.closest('.arming'); }, kind, { timeout: ms })
    .then(() => settle(page, '.lb-sheet.stall.st-mk.st-k-' + kind)).then(() => true, () => false);
}
// 今天不逛了（底部面板／站的面板標題列那顆小字鈕 → 確認「不逛了」）；錄音室自己帶過、寄賣領取那站照「先不拿」。
//   第 I 波 I-3a（11-23 出貨＝市集）：市集＝攤位格的「收攤」（.st-pick.st-mk [data-a=leave]，上面那條選擇器本來就認得）→ 有確認就按「收攤」；
//     攤位面板開著（站／算命停住）＝先按「回攤位」／「記下了」回格子再收攤；收攤之後的上場面板照舊 luSkip。
//   沒有攤位就直接回。回 { ok, cash（這一下多的錢）, taps, screen }
export async function clearStall(page, o = {}) {
  const ms = o.ms || 20000, t0 = Date.now();
  await passTally(page);                                 // v15：沒有這一頁就馬上回
  const s0 = await stallState(page);
  if (!s0.stall) return { ok: true, none: true, cash: 0, taps: 0, screen: s0.screen };
  let taps = 0;
  while (Date.now() - t0 < ms) {
    const s = await stallState(page);
    if (!s.stall) {
      if (!o.keepLineup) await luSkip(page, 1500);              // 第 I 波 I-2：收攤之後上場面板（lineupDue）照預設帶過；o.keepLineup＝留著（e2e-lineup 自己測面板）
      const back = await page.waitForSelector('[data-a=go]', { timeout: 4000 }).then(() => true, () => false);
      return { ok: back, cash: (await page.evaluate(() => window.__lab.run.money)) - s0.money, taps, screen: await screen(page) };
    }
    const yes = await page.$('.st-ask [data-a=leaveYes]');
    if (yes) { await tapReady(page, '.st-ask [data-a=leaveYes]'); taps++; await sleep(500); continue; }
    if (s.st && s.st.phase === 'station' && s.p && s.p.cur === 'consignGet' && s.p.pick != null) {   // 不逛了之後寄賣領取那站照原貨留著：先不拿
      if (await page.$('.lb-sheet.stall [data-a=pass]')) { await tapReady(page, '.lb-sheet.stall [data-a=pass]'); taps++; await sleep(500); continue; }
    }
    if (s.st && s.st.mode === 'market' && (s.st.phase === 'station' || s.st.phase === 'hold')) {   // 市集：面板開著＝回攤位格（不扣時段）／算命停住＝記下了
      const bk = ['.lb-sheet.stall.st-mk [data-a=back]', '.lb-sheet.stall.st-mk [data-a=noted]', '.lb-sheet.stall.st-mk [data-a=notedLeave]'];
      let hit = null; for (const b of bk) if (await page.$(b)) { hit = b; break; }
      if (hit) { await tapReady(page, hit); taps++; await sleep(500); continue; }
    }
    const lv = (await page.$('.lb-sheet.stall [data-a=leave]')) ? '.lb-sheet.stall [data-a=leave]' : (await page.$('.st-pick [data-a=leave]')) ? '.st-pick [data-a=leave]' : null;
    if (lv && !(s.st && (s.st.phase === 'studio' || s.st.phase === 'walk'))) { await tapReady(page, lv); taps++; await sleep(400); continue; }
    await sleep(250);
  }
  return { ok: false, why: 'timeout', cash: 0, taps, screen: await screen(page), st: await stallState(page) };
}
