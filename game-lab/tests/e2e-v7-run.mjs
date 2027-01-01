// game-lab/tests/e2e-v7-run.mjs — v7 整趟自動走（獨立驗證；dev/v7/ui/VERIFY.md 第 2 項）。
//
//   LAB_BASE=http://localhost:8790 LAB_SIZES=390x664,375x548 node game-lab/tests/e2e-v7-run.mjs
//
// 做什麼：全程真的點擊（touchscreen.tap 打在看得到的那一點），不叫 api().play、不直接改引擎狀態。
//   R1、R2（每個尺寸各兩趟，v7 的新局）：種一份「上一趟留下三件配件、沒有進行中的一趟」的存檔 → 標題推門 → 特價箱挑三張 → 挑王牌面板 → 帶一件面板（挑一件）
//     → 第 1–5 位 → 第 2 輪的市集收攤 → 上場列（R1：點「換」開面板→就這五張；R2：直接按「下一位」照列上送）→ 第 6–8 位（休息）→ 櫃檯到貨買配件、箱子買唱片 → 每一位領戰利品。
//     R1 加速（存檔的「加速動畫」；不帶 ?fast=1，那個會強制自動換手）、一次性提示只留 v7 的幾條；R2 不加速、提示全部沒看過（老闆的小提示會真的跳出來）。
//   R0（每個尺寸一趟，舊規則 ?v7=0）：同一條路走到第 6 位。整趟任何時候 class 以 v7 開頭的元素＝0；沒有帶一件面板、沒有色背、沒有休息、第 6 位不挑上場。
//     每個站點記一份 DOM 結構簽章（標籤＋class 的樹）；V7RUN_SIG=<檔> 寫出來、V7RUN_REF=<檔> 拿另一份來照站名比（用改版前的程式跑同一支腳本產出的那份）。
// 每一手檢查：他的色背數＝他手上張數（最多三張）；你可出的牌數＝沒在休息的牌數（＝引擎合法的格數）；休息中的牌真的點下去不會打開；
//   揭曉後停住等點（不點就不換手）；畫面上沒有 undefined／NaN／[object Object]；v7 的東西沒有跑出畫面、字沒有被切或比自己那一格寬（抄 dev/v7/ui/mock/inject.mjs 的 audit）。
// 全程 console error 與 pageerror 有一條就算失敗。
//
//   R3（每個尺寸一趟；V7RUN_DIE=0 不跑）：v7 的新局用亂打的策略打到陣亡（中間會遇到說情重打）→ 結算畫面：沒有壞字、沒有錯誤。
//   R0n（每個尺寸一趟；V7RUN_FRESH=0 不跑）：新帳號（沒有存檔、不帶 &v7=0）＝序章那一趟，照店主的走法（12-10 獨立驗證二，dev/v7/ui/VERIFY-2.md）：
//        開頭旁白（&intro=1；每一句不點就不走）→ 捏人「先隨便」→ 猜今晚那一張（猜中：錢多 $500、浮字一次而且在「……你眼光真不錯。」那一句出；「猜中的有賞。」12-13 拿掉了，不准念）→ 看向老闆
//        → 相剋三句（T3–T5 的字與兩個上色的詞照 content）→ 教學六手（每一手的結果＝C.tutorial.expect、你出的＝老闆送的那四張的最高屬性）→ 序章打完 → 一路打到第 9 位。
//        V7RUN_FRESH_MODE=direct＝舊的走法（直接開打、不看教學）；V7RUN_FRESH_TO＝走到第幾位（預設 9）；V7RUN_FRESH_SEEDS＝這一趟的種子（陣亡換下一個，最多三個）。
//        店主 12-10（dev/v7/ui/FEEDBACK-1.md 一）起：這一趟開局就有 v7 快照（十一條）；序章那一場照舊規則、舊畫面（對決沒有快照、整頁沒有 v7 開頭的 class）；
//        序章打完（run.prologue 不再是 pending）＝同一趟接著就是 v7：第 1 位起每一場都有 .dl.v7 與色背，照 v7 那幾趟同一套檢查（色背數、詞、休息、audit）。
//   R0s（有給 V7RUN_SAVE 才跑）：改版前的程式存下來的檔（對決打到一半；{ seed, pos, n, json }）塞進 localStorage，不帶 &v7=0，標題按「繼續」→ 同一場同一手、打完再打兩位，一樣沒有 v7 的東西。
// 環境變數：V7RUN_N（每個尺寸走幾趟 v7，預設 2）、V7RUN_TO（v7 打到第幾位，預設 8）、V7RUN_OLD_TO（舊規則走到第幾位，預設 6）、V7RUN_ONLY=v7｜old｜fresh｜save｜die｜R1｜R2（只走那一趟）、V7RUN_LOG=1（走到哪印到哪）、
//   V7RUN_SEEDS（逗號分開，v7 那幾趟依序用；陣亡就換下一個）、V7RUN_SHOT=<資料夾>（每個站點存一張圖）、V7RUN_SIG／V7RUN_REF（見上）、V7RUN_SAVE=<檔>（見 R0s）、V7RUN_POL（出牌用哪支策略，預設 v7reader；舊規則固定 thoughtful）
import fs from 'fs';
import path from 'path';
import { launch, newPage, SIZES as SIZES0, record, results, sleep, Q, seedRun, openTitle, tapAt, passLoot, lootReady, tapReady, tapHot, clearStall, screen, prologueToDuel, tapSay, walkTutorial } from './e2e-lib.mjs';

const SIZES = process.env.LAB_SIZES ? SIZES0 : [[390, 664], [375, 548]];
const N = Math.max(0, +(process.env.V7RUN_N || 2)), TO = +(process.env.V7RUN_TO || 8), OLD_TO = +(process.env.V7RUN_OLD_TO || 6);
const ONLY = process.env.V7RUN_ONLY || '';
const SEEDS = (process.env.V7RUN_SEEDS || '20261207,20261298,20261327,20261295,20261305,20261309').split(',').filter(Boolean);   // 用引擎照這支腳本的打法模擬過、再真的走過：這幾個種子走得到第 9 位（陣亡照樣換下一個）。12-10 重挑：老闆送的四張換了、他剛拿的那張蓋著之後，原本後面那幾個都在第 6–8 位陣亡。每個尺寸都從第 1 個種子起（兩個尺寸走同一趟，好比對）
const SHOT = process.env.V7RUN_SHOT || '', SIG_OUT = process.env.V7RUN_SIG || '', SIG_REF = process.env.V7RUN_REF || '';
const POL = process.env.V7RUN_POL || 'v7reader';
const SAYWAIT = '.ds-say.owner.wait, .lb-toast.tapx';   // 老闆等玩家點的那一句（12-10 回饋六）
const SAVE = process.env.V7RUN_SAVE || '';
const DIE = process.env.V7RUN_DIE !== '0';
const FRESH = process.env.V7RUN_FRESH !== '0', FRESH_TO = +(process.env.V7RUN_FRESH_TO || 9);
const FRESH_TUT = process.env.V7RUN_FRESH_MODE !== 'direct';          // 12-10 驗證二：新帳號那一趟照店主的走法＝開頭旁白 → 猜中 → 看向老闆（教學）；'direct'＝舊的「直接開打」
// 新帳號那一趟的種子（今晚放哪一派照種子：hall、pearl、heresy、hall…）：用引擎照這支腳本的打法模擬過、前兩個真的走過（390×664 用 20261233＝hall、375×548 用 20261210＝pearl，都走到第 10 位）。390 從第 1 個起、375 從第 2 個起（兩個尺寸走不同派的教學）
const FRESH_SEEDS = (process.env.V7RUN_FRESH_SEEDS || '20261233,20261210,20261271,20261243,20261295,20261305').split(',').filter(Boolean);
const C = (page, f, a) => page.evaluate(f, a);
const J = x => JSON.stringify(x);
const dbg = (...a) => { if (process.env.V7RUN_LOG) console.log('      ·', new Date().toISOString().slice(11, 19), ...a); };   // V7RUN_LOG=1：走到哪印到哪（卡住時看）
const REL = ['boost_c', 'dustcover', 'monitor'];                       // 上一趟留下的三件（帶一件面板要問）
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7color', 'tip_v7hint', 'tip_v7look', 'tip_v7tone', 'tip_v8tag'];
const SEEN_MOST = Object.assign({ night: true, apexPick: false, lineup: false, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true, v7backs: false },
  Object.fromEntries(TIPS.map(k => [k, k !== 'tip_rest'])));
const SEEN_NONE = { night: true, apexPick: false };

// ---- 頁面裡的檢查（字串注入；每個站點都叫）----
// 壞字：畫面上看得到的字與讀屏字裡有 undefined／NaN／[object Object]
const SCAN = () => {
  const bad = [], re = /undefined|\bNaN\b|\[object /;
  const tx = document.body.innerText || '';
  const m = tx.match(re); if (m) { const i = tx.indexOf(m[0]); bad.push('字：' + tx.slice(Math.max(0, i - 24), i + 24).replace(/\s+/g, ' ')); }
  document.querySelectorAll('[aria-label],[title],[alt]').forEach(e => { for (const k of ['aria-label', 'title', 'alt']) { const v = e.getAttribute(k); if (v && re.test(v)) bad.push(k + '：' + v.slice(0, 60)); } });
  return bad.slice(0, 5);
};
// v7 的東西：字級 <11、跑出畫面、字比自己那一格寬／高（被切）、色背的詞相碰、色背跑出他那格、點擊區 <40（抄 mock/inject.mjs 的 audit；「被蓋住」那一條另外算，見 COVER）
const AUDIT = () => {
  const out = [], vw = innerWidth, vh = innerHeight;
  const SEL = '.v7bk .nm, .v7bk .wd, .v7bk .at, .v7c .a, .v7c .n, .v7c .pz, .v7c.one, .v7r .a, .v7r .n, .v7r.h, .v7m, .v7sw, .v7ct span, .v7np, .v7big, .v7st, .lb-sheet.v7carry h3, .lb-sheet.v7carry .nm, .lb-sheet.v7carry .ds, .lb-sheet.v7carry .note, .lb-sheet.v7carry .lb-btn, .rv7, .dl-e .pile small, .dl-t .slot.e .who';
  const tw = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
  const moving = e => { for (let p = e; p && p !== document.body; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.animationName !== 'none' && cs.animationPlayState === 'running') return true; if (p.classList.contains('arming') || p.classList.contains('out')) return true; } return false; };
  document.querySelectorAll(SEL).forEach(e => {
    const cs = getComputedStyle(e), b = e.getBoundingClientRect(), t = (e.textContent || '').trim(); if (!b.width || !b.height || cs.display === 'none' || cs.visibility === 'hidden') return;
    if (e.closest('.gone, .v7out, [hidden]') || moving(e)) return;
    const id = (e.className && String(e.className).split(' ')[0] || e.tagName) + '「' + t.slice(0, 10) + '」', fs = parseFloat(cs.fontSize);
    if (t && fs < 11) out.push(id + ' 字級 ' + fs);
    if (b.left < -0.5 || b.right > vw + 0.5 || b.top < -0.5 || b.bottom > vh + 0.5) out.push(id + ' 跑出畫面 ' + [b.left, b.top, b.right, b.bottom].map(Math.round).join(','));
    if (t) { const r = tw(e); if (r.width > b.width + 1.5) out.push(id + ' 字比框寬 ' + Math.round(r.width) + '>' + Math.round(b.width)); if (r.height > b.height + 3 && cs.overflow !== 'visible') out.push(id + ' 字比框高'); }
  });
  const ws = [...document.querySelectorAll('.slot.e.v7b .v7bk .wd')].filter(e => e.textContent.trim()).map(e => tw(e));
  for (let k = 1; k < ws.length; k++) if (ws[k].left < ws[k - 1].right + 2) out.push('色背的詞相鄰不到 2px：' + Math.round(ws[k].left - ws[k - 1].right));
  const se = document.querySelector('.slot.e.v7b');
  if (se) { const sb = se.getBoundingClientRect(); se.querySelectorAll('.v7bk .bk').forEach((e, k) => { const b = e.getBoundingClientRect(); if (b.left < sb.left - 0.5 || b.right > sb.right + 0.5 || b.top < sb.top - 0.5 || b.bottom > sb.bottom + 0.5) out.push('色背第 ' + (k + 1) + ' 欄跑出他那格'); }); }
  const taps = { '「換」那一列': '.lb-lurow.v7', '櫃檯到貨': '.lb-bagline .v7ct', '帶配件的一列': '.lb-sheet.v7carry .lb-relic', '就帶這件': '.lb-sheet.v7carry .lb-btn' };
  for (const k in taps) document.querySelectorAll(taps[k]).forEach(e => { const b = e.getBoundingClientRect(); if (!b.width) return; if (Math.min(b.width, b.height) < 40) out.push(k + ' 點擊區 ' + Math.round(b.width) + '×' + Math.round(b.height)); });
  // 整頁：盤面與面板裡有字的葉子不能跑出畫面左右（上下會捲的面板不算）
  document.querySelectorAll('.dl *, #panel > .lb-sheet *').forEach(e => {
    if (e.children.length || !(e.textContent || '').trim()) return;
    const cs = getComputedStyle(e), b = e.getBoundingClientRect(); if (!b.width || !b.height || cs.visibility === 'hidden' || cs.display === 'none') return;
    if (e.closest('.gone, .v7out, [hidden], .v7sr, .sr, .lb-sr') || moving(e)) return;
    if (cs.position === 'absolute' && (parseFloat(cs.width) <= 1 || cs.clip !== 'auto' || cs.clipPath !== 'none')) return;   // 讀屏字
    if (b.right < 0 || b.left > vw) return;                             // 整個在畫面外＝收起來的東西
    let cut = null, dots = false, seen = true;
    for (let p = e; p && p !== document.body; p = p.parentElement) {     // 往上找：透明的祖先＝看不到；會切的祖先＝實際看得到的範圍
      const ps = getComputedStyle(p); if (+ps.opacity === 0 || ps.visibility === 'hidden') { seen = false; break; }
      if (p !== e && /hidden|clip|auto|scroll/.test(ps.overflowX)) { const pb = p.getBoundingClientRect(); if (b.right > pb.right + 1.5 || b.left < pb.left - 1.5) { if (ps.textOverflow === 'ellipsis' || /auto|scroll/.test(ps.overflowX)) dots = true; else if (!cut) cut = p; } }
      if (p === e && ps.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) dots = true;
    }
    if (!seen || dots) return;                                          // 省略號收尾＝設計上的（結果框最擠那一手的補充句 .v7x1；專輯名太長）
    const id = (String(e.className).split(' ')[0] || e.tagName) + '「' + e.textContent.trim().slice(0, 8) + '」';
    if (cut) out.push(id + ' 字被切（被 .' + String(cut.className).split(' ').slice(0, 2).join('.') + ' 切掉 ' + Math.round(Math.max(b.right - cut.getBoundingClientRect().right, cut.getBoundingClientRect().left - b.left)) + 'px）');
    else if (b.left < -1 || b.right > vw + 1) out.push(id + ' 左右跑出畫面 ' + Math.round(b.left) + '–' + Math.round(b.right));
  });
  return out.slice(0, 8);
};
// DOM 結構簽章：#app 與 #panel 底下「標籤.class…」的樹（不含字、不含行內樣式；拿掉過場用的 class）。回 { n, h, s }
const SIGN = () => {
  const DROP = /^(arming|in|out|show|hide|on|off|fx-|anim|enter|leave|busy|pulse|pop|bump|flash|shake|hl|lit|cur|sel|open|closing|opening|is-|t-|ready|done|new|hot|dim|glow|tap|pressed|active|focus|wait|stage-wait|ec-nudge|nudge|turn|up|down)/;   // 過場用的 class（ec-nudge＝特價箱「收下」鈕提醒的那一下；turn／up／down＝戰利品翻牌）
  const walk = (e, d) => {
    if (d > 14) return '';
    const cl = [...e.classList].filter(c => !DROP.test(c)).sort().join('.');
    let s = e.tagName.toLowerCase() + (cl ? '.' + cl : '');
    const kids = [...e.children].filter(k => !/^(SCRIPT|STYLE|CANVAS|IMG|SVG|PATH|AUDIO)$/i.test(k.tagName));
    if (kids.length) s += '(' + kids.map(k => walk(k, d + 1)).join(',') + ')';
    return s;
  };
  const parts = [];
  for (const sel of ['.dl', '#panel > .lb-sheet', '.lb-night', '.lb-bagline', '.ec-drawer']) document.querySelectorAll(sel).forEach(e => parts.push(walk(e, 0)));
  const s = parts.join('\n'); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return { n: s.length, h: h.toString(16), s };
};
const V7CLS = () => [...document.querySelectorAll('*')].filter(e => e.classList && [...e.classList].some(c => /^v7/.test(c))).slice(0, 4).map(e => String(e.className).slice(0, 60));

// ---- 一趟 ----
// o：{ tag, size, w, h, seed, v7（true＝v7 的新局；false＝舊規則 ?v7=0）, fast, seen, to, luPanel（上場列走「換」面板）, pol }
async function walk(browser, o) {
  const { ctx, page } = await newPage(browser, o.w, o.h);
  const q = Q(o.fresh ? (FRESH_TUT ? '&intro=1' : '') : o.v7 || o.save ? '' : '&v7=0', o.seed);                // 不帶 ?fast=1：它會強制「揭曉後自動換手」；要快用存檔的 fastAnim（o.fast）。o.save（改版前存下的檔）＝連 &v7=0 都不帶
  const R = { ok: false, why: '', issues: [], sigs: [], cx: {}, hands: 0, duels: 0, holds: 0, restTaps: 0, restSeen: 0, backsChecked: 0, order: [], carry: null, lu: [], bought: [], loot: [], maxPos: 0, shots: 0, tips: 0, ace: 0, wordsSeen: {}, died: false, v7cls: 0, t0: Date.now() };
  const issue = (where, what) => { if (R.issues.length < 40) R.issues.push(where + '：' + what); };
  const where = async () => C(page, () => { const r = window.__lab && window.__lab.run, d = window.__lab && window.__lab.rawDuel && window.__lab.rawDuel(); return '第 ' + (r ? r.pos : '?') + ' 位' + (d && !d.over ? '第 ' + d.n + ' 手' : ''); }).catch(() => '?');
  // 每個站點：壞字、audit、（舊規則）v7 的 class、簽章、截圖
  const station = async (name, opt = {}) => {
    const w = await where();
    const bad = await C(page, SCAN).catch(() => []); for (const b of bad) issue(w + ' ' + name, '壞字 ' + b);
    if (o.v7 && !opt.noAudit) { const a = await C(page, AUDIT).catch(() => []); for (const x of a) issue(w + ' ' + name, x); }
    if (!o.v7) { const c = await C(page, V7CLS).catch(() => []); if (c.length) { R.v7cls += c.length; issue(w + ' ' + name, 'v7 的 class 出現在舊規則的畫面：' + J(c)); } }
    if (!o.v7 && opt.sig !== false) { const s = await C(page, SIGN).catch(() => null); if (s) R.sigs.push({ name: w + ' ' + name, n: s.n, h: s.h, s: s.s }); }
    if (SHOT && R.issues.length > (R._dumped | 0)) { R._dumped = R.issues.length; const html = await C(page, () => (document.querySelector('.dl') || document.querySelector('#app')).outerHTML).catch(() => ''); fs.writeFileSync(path.join(SHOT, `${o.tag}-${o.size}-issue-${R.issues.length}.html`), html); }
    if (SHOT) { await page.screenshot({ path: path.join(SHOT, `${o.tag}-${o.size}-${String(++R.shots).padStart(3, '0')}-${name.replace(/[^\w一-鿿]+/g, '_')}.png`) }).catch(() => {}); }
  };
  const tipWait = async (left = 5) => {                                 // 老闆的小提示開著就等它收（最多 9 秒）；有出現過就記。排著兩則時點掉第一則、第二則馬上接著出（同一個泡泡換字）→ 認 data-tip，下一則照樣看完再點
    const on = await C(page, () => { const b = document.querySelector('#tutTip .tut-tip'); return !!b && !b.hidden; }).catch(() => false);
    if (!on) return;
    R.tips++;
    // 12-10 店主試玩回饋六：小提示不再自己收（.tap＝等玩家點）。像真玩家：看 0.7 秒、點它一下；計時的那種（加速、自動遊玩）照舊等它收
    const tp = await C(page, () => { const b = document.querySelector('#tutTip .tut-tip'); if (!b || b.hidden || !b.classList.contains('tap')) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, id: b.getAttribute('data-tip') }; }).catch(() => null);
    const at = () => C(page, p => { const e = document.elementFromPoint(p.x, p.y), b = document.querySelector('#tutTip .tut-tip'); return { hit: e ? (e.className && e.className.baseVal === undefined ? e.className : e.tagName) || e.tagName : null, on: !!b && !b.hidden, tap: !!b && b.classList.contains('tap'), text: b ? b.textContent.trim().slice(0, 60) : '', box: b && !b.hidden ? [...'left,top,right,bottom'.split(',')].map(k => Math.round(b.getBoundingClientRect()[k])) : null }; }, tp).catch(() => null);
    let a0 = null; if (tp) { await sleep(700); a0 = await at(); await page.touchscreen.tap(tp.x, tp.y); R.tipTaps = (R.tipTaps || 0) + 1; }
    const shut = await page.waitForFunction(id => { const b = document.querySelector('#tutTip .tut-tip'); return !b || b.hidden || (!!id && b.getAttribute('data-tip') !== id); }, tp ? tp.id : null, { timeout: tp ? 2500 : 9000 }).then(() => true, () => false);
    if (tp && !shut) issue('小提示', '點了小提示 2.5 秒還沒收（' + await where() + '；點 ' + Math.round(tp.x) + ',' + Math.round(tp.y) + '；點之前 ' + J(a0) + '；現在 ' + J(await at()) + '）');
    await sleep(250); if (shut && left > 1) await tipWait(left - 1);
  };
  try {
    if (o.fresh) {
      // ---- 新帳號（沒有存檔）：推門 → 猜歌、挑王牌、收下、特價箱（這一段用 e2e-lib 的 prologueToDuel，「直接開打」）→ 序章那一場；之後照常真的點 ----
      await openTitle(page, q);
      // 收集器（抄 e2e-v7 V19）：對白框念過的每一句（逐句最後的樣子）、出現過的吐司
      const K = await C(page, () => {
        const E = window.DipLabEngine, Kc = window.DipLabContent, T = ['hall', 'pearl', 'heresy'], seed = new URLSearchParams(location.search).get('seed');
        const g = window.__g = { lines: [], toasts: [], toastAt: [] }, seenT = new Set();
        new MutationObserver(() => {
          document.querySelectorAll('.lb-toast').forEach(t => { if (!seenT.has(t)) { seenT.add(t); g.toasts.push(t.textContent); g.toastAt.push(window.__lab.beat || null); } });   // toastAt：吐司出現那一刻對白框在哪一句
          const tx = document.querySelector('.lb-dq .tx'), s = tx ? tx.textContent : '';
          if (s) { const L = g.lines, last = L[L.length - 1]; if (last != null && s.startsWith(last)) L[L.length - 1] = s; else if (last == null || !last.startsWith(s)) L.push(s); }
        }).observe(document.body, { childList: true, subtree: true, characterData: true });
        const n = E.guessBonusOf(Kc);
        const PB = Kc.script.prologue, byId = id => PB.find(b => b.id === id) || {};
        return { tier: T[E.fnv1a32(seed + '#tonight') % 3], start: Kc.economy.start, bonus: n, gone: '「猜中的有賞。」', hasO8g: PB.some(b => b.id === 'O8g' || /猜中的有賞/.test(typeof b.text === 'string' ? b.text : '')), o8r: byId('O8r').text, o9: byId('O9').text, toast: Kc.guessBonus ? Kc.guessBonus.toast.replace('{n}', E.moneyText(n)) : '',
          T3: ((Kc.tutorial.intro && Kc.tutorial.intro.lines) || []).filter(l => /^T[345]$/.test(l.id)).map(l => [l.id, l.text]), gifts: Kc.gifts, expect: Kc.tutorial.expect };
      });
      await station('標題', { sig: false });
      if (!(await tapReady(page, '[data-a=push]', 8000))) throw new Error('標題的推門點不到');
      if (FRESH_TUT) {
        const T = R.tut = { tier: K.tier, intro: [], held: {}, lines: [] };
        // (a) 開頭黑幕旁白（&intro=1）：▼ 亮了不點＝4 秒後還是同一句；點一下才下一句；捏人按「先隨便」
        for (const t0 = Date.now(); Date.now() - t0 < 60000;) {
          const v = await C(page, () => { const v = document.querySelector('.lb-intro'); return v ? { id: v.getAttribute('data-line'), on: !!v.querySelector('.nx.on'), edit: v.classList.contains('edit'), skip: !!document.querySelector('.lb-intro .ce-skip') } : null; });
          if (!v) { if (T.intro.length || Date.now() - t0 > 8000) break; await sleep(150); continue; }
          if (v.edit) { if (v.skip && !T.skip) { await sleep(900); if (await tapReady(page, '.lb-intro .ce-skip', 3000)) T.skip = true; } await sleep(300); continue; }
          if (v.on && !T.intro.includes(v.id)) {
            if (!T.intro.length) { await sleep(4000); const v2 = await C(page, () => { const v = document.querySelector('.lb-intro'); return v ? { id: v.getAttribute('data-line'), on: !!v.querySelector('.nx.on') } : null; }); T.held.intro = !!v2 && v2.id === v.id && v2.on; await station('開頭旁白', { sig: false }); }
            T.intro.push(v.id); await page.touchscreen.tap(o.w / 2, o.h * 0.75);
          }
          await sleep(200);
        }
        dbg(o.tag, o.size, '開頭旁白', J(T.intro), T.skip, J(T.held));
        if (!T.intro.length) issue('開頭旁白', '新帳號帶 &intro=1 沒有演開頭旁白');
        else if (!T.held.intro) issue('開頭旁白', '▼ 亮了不點，4 秒後自己換句了（店主：不要自動跳對話）');
        // (b) 劇本對白框：第一句 ▼ 亮了不點＝4 秒後還是同一句
        const dq0 = await page.waitForFunction(() => { const n = document.querySelector('.lb-dq .nx.on:not(.choice)'); return n && window.__lab.screen() === 'scene' ? (document.querySelector('.lb-dq .tx') || {}).textContent || '' : false; }, null, { timeout: 25000 }).then(h => h.jsonValue(), () => null);
        if (dq0) { await sleep(4000); const dq1 = await C(page, () => ({ tx: (document.querySelector('.lb-dq .tx') || {}).textContent || '', on: !!document.querySelector('.lb-dq .nx.on:not(.choice)') })); T.held.dq = dq1.tx === dq0 && dq1.on; if (!T.held.dq) issue('序章對白', '▼ 亮了不點，4 秒後自己換句了：「' + dq0.slice(0, 16) + '」→「' + dq1.tx.slice(0, 16) + '」'); }
        else issue('序章對白', '等不到第一句的 ▼');
        dbg(o.tag, '對白第一句', dq0 && dq0.slice(0, 20), J(T.held));
        // (c) 猜中今晚那一張、看向老闆（教學）→ 唱盤前老闆那六句：逐句記字與上色；T3 不點 3 秒還在
        if (!(await prologueToDuel(page, 'tut', K.tier, { until: 'tutintro' }))) throw new Error('序章沒有走到唱盤前（教學那條路）');
        dbg(o.tag, '到唱盤前');
        const introNow = () => C(page, () => { const s = document.querySelector('.lb-sheet.tutintro'); if (!s) return null; const tx = s.querySelector('.say .tx'); return { id: s.getAttribute('data-line'), text: tx.textContent, on: !!s.querySelector('.say .nx.on, .say.on .nx') || true, words: [...tx.querySelectorAll('b')].map(b => [b.textContent, b.className]) }; });
        for (let k = 0, lastId = null; k < 40; k++) {
          await sleep(400);
          const I = await introNow(); if (!I) break;
          if (I.id !== lastId) {
            lastId = I.id; T.lines.push([I.id, I.text, I.words.map(x => x.join('＝')).join('、')]);
            if (I.id === 'T3') { await sleep(3000); const I2 = await introNow(); T.held.T3 = !!I2 && I2.id === 'T3' && I2.text === I.text; if (!T.held.T3) issue('唱盤前', 'T3 不點 3 秒就換句了'); await station('唱盤前 T3', { sig: false }); }
          }
          await C(page, () => { const b = document.querySelector('.lb-sheet.tutintro .say'); if (b) b.click(); });
        }
        for (const [id, text] of K.T3) { const got = T.lines.find(l => l[0] === id); if (!got || got[1] !== text) issue('唱盤前', id + ' 的字不是 content 那一句：' + J(got)); else if (got[2].split('、').length !== 2) issue('唱盤前', id + ' 沒有兩個上色的屬性詞：' + got[2]); }
        if (!(await prologueToDuel(page, 'tut', K.tier))) throw new Error('序章沒有進到對決（教學那條路）');
        dbg(o.tag, '進教學那一場', J(T.lines.map(l => l[0])));
        // (d) 猜中有賞（店主 12-13，v9 回饋五：「猜中的有賞。」那一句拿掉）：劇本沒有 O8g、對白框沒念過那一句、「……你眼光真不錯。」下一句就是 O9；
        //     吐司剛好一次、出現那一刻對白框在 O8r；這一趟開局多 bonus
        const G = await C(page, () => { const r = window.__lab.run, g = window.__g; return { money: r.money, guess: 'guess' in r ? r.guess : null, lines: g.lines.slice(), toasts: g.toasts.slice(), toastAt: g.toastAt.slice(), ace: r.ace }; });
        const iR = G.lines.indexOf(K.o8r), iT = G.toasts.indexOf(K.toast);
        T.guess = { money: G.money, guess: G.guess, line: G.lines.filter(x => /猜中的有賞/.test(x)).length, toast: G.toasts.filter(x => x === K.toast).length, toastAt: iT >= 0 ? G.toastAt[iT] : null, next: iR >= 0 && G.lines[iR + 1] === K.o9 };
        if (!(K.bonus > 0 && !K.hasO8g && G.money === K.start + K.bonus && G.guess === K.bonus && T.guess.line === 0 && T.guess.toast === 1 && T.guess.toastAt === 'O8r' && T.guess.next))
          issue('猜中有賞', J(T.guess) + '（要：開局 ' + (K.start + K.bonus) + '、「' + K.gone + '」不念（劇本沒有 O8g ' + !K.hasO8g + '）、「眼光真不錯」下一句是 O9、吐司「' + K.toast + '」一次而且在 O8r 出）');
        if (G.ace !== K.tier) issue('序章', '名盤不是今晚那一派 ' + G.ace + ' ≠ ' + K.tier);
      } else
      if (!(await prologueToDuel(page, 'direct'))) throw new Error('序章沒有進到對決');
      R.resumed = await C(page, () => { const r = window.__lab.run, d = window.__lab.rawDuel && window.__lab.rawDuel(); return r ? { scr: window.__lab.screen(), pos: r.pos, prologue: r.prologue, v7: !!r.v7, rules: r.v7 ? Object.keys(r.v7.rules).filter(k => r.v7.rules[k]).length : 0, dv7: !!(d && d.v7), cls: (document.querySelector('.dl') || {}).className || '', runNo: r.runNo } : null; });
      if (!R.resumed || !R.resumed.v7 || R.resumed.rules !== 11) issue('序章', '新帳號的第一趟開局就要有 v7 快照（十一條）：' + J(R.resumed));
      if (R.resumed && (R.resumed.dv7 || /(^|\s)v7r?(\s|$)/.test(R.resumed.cls || ''))) issue('序章', '序章那一場要是舊規則、舊畫面（對決不該有快照、.dl 不該有 v7）：' + J(R.resumed));
      if (FRESH_TUT) {
        // (e) 教學那一場照手指走完六手（e2e-lib walkTutorial）：每一手＝C.tutorial.expect、丟的那張是老闆送的四張而且出的是它最高的屬性（可並列；店主 12-10 回饋二）、整場沒有 v7 的 class
        await station('序章 教學開場');
        await C(page, () => { window.__tutRows = []; window.__tutIv = setInterval(() => { try { const x = window.DipLabDuel.debug(); if (!x || !x.hands || x.hands.length < window.__tutRows.length) return;
          window.__tutRows = x.hands.map(h => h.evs.find(e => e.t === 'clash')).filter(Boolean).map(c => ({ n: c.n, pId: c.pCard && c.pCard.id, pAttr: c.pAttr, ace: !!c.ace, ps: c.pCard ? [c.pCard.c, c.pCard.o, c.pCard.h] : [], eId: c.eCard && c.eCard.id, eAttr: c.eAttr, es: c.eCard ? [c.eCard.c, c.eCard.o, c.eCard.h] : [], kind: c.kind, toE: c.toE, toP: c.toP })); } catch (e) {} }, 150); });
        const W = await walkTutorial(page, o.w, o.h, 'plain');
        R.duels++;
        dbg(o.tag, '教學走完', J(W.hands && W.hands.map(x => x.kind)), W.learned && W.learned.length);
        const T = R.tut, ex = K.expect[K.tier] || [], gifts = K.gifts[K.tier] || [];
        await sleep(400);
        const rows = await C(page, () => { clearInterval(window.__tutIv); return window.__tutRows || []; }).catch(() => []);
        const ix = { c: 0, o: 1, h: 2 };
        T.hands = (W.hands || []).map(x => x.kind + (x.toE ? ' −' + x.toE : '') + (x.blocked ? '（' + x.blocked + '）' : ''));
        T.plays = rows.map(r => (r.ace ? '名盤' : r.pId) + '＝' + r.pAttr + (r.ace ? '' : r.ps[ix[r.pAttr]]) + (r.ace ? '' : '／' + r.ps.join('')));
        T.learned = (W.learned || []).length;
        if ((W.hands || []).length !== 6) issue('教學', '沒有打滿六手：' + J(W.hands));
        (W.hands || []).forEach((x, i) => { const e = ex[i] || {}; if (x.kind !== e.kind || (e.toE != null && x.toE !== e.toE) || (e.blocked && x.blocked !== e.blocked)) issue('教學第 ' + (i + 1) + ' 手', '結果 ' + J(x) + ' ≠ expect ' + J(e)); });
        rows.forEach(r => {
          if (r.es.some(v => v == null) || r.es[ix[r.eAttr]] !== Math.max(...r.es)) issue('教學第 ' + r.n + ' 手', '他出的不是那張最高的屬性：' + r.eId + ' ' + r.eAttr + ' ' + J(r.es));
          if (r.ace) return;
          if (r.n === 5) { T.h5 = r.pId + '＝' + r.pAttr + r.ps[ix[r.pAttr]] + '／' + r.ps.join('') + (r.ps[ix[r.pAttr]] === Math.max(...r.ps) ? '' : '（不是最高）'); return; }                                   // 第 5 手（剋不動）照舊拿特價箱那張的冷門；第 6 手是王牌
          if (!gifts.includes(r.pId)) issue('教學第 ' + r.n + ' 手', '丟的不是老闆送的四張：' + r.pId);
          if (r.ps.some(v => v == null) || r.ps[ix[r.pAttr]] !== Math.max(...r.ps)) issue('教學第 ' + r.n + ' 手', '出的不是那張最高的屬性：' + r.pId + ' ' + r.pAttr + ' ' + J(r.ps));
        });
        if (rows.length !== 6) issue('教學', '這一場的紀錄不是六手（' + rows.length + ' 手）');
        if (W.log && W.log.length) issue('教學', '手指的位置不對：' + J(W.log).slice(0, 200));
        if (T.learned < 6) issue('教學', '學會的規則只有 ' + T.learned + ' 條');
        await afterDuel(0);
      }
    } else if (o.save) {
      // ---- 改版前存下的檔（對決打到一半）：塞進 localStorage、標題按「繼續」----
      await openTitle(page, q);
      await C(page, ([json, fast]) => { const s = JSON.parse(json); s.settings = Object.assign({}, s.settings, { fastAnim: !!fast, autoNext: false, sound: false }); localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, [o.save, !!o.fast]);
      await openTitle(page, q);
      await station('標題', { sig: false });
      if (!(await tapReady(page, '[data-a=cont]', 8000))) throw new Error('標題的「繼續」點不到');
      await page.waitForFunction(() => { const s = window.__lab && window.__lab.screen(); return s === 'duel' || s === 'night'; }, null, { timeout: 20000 }).catch(() => {});
      R.resumed = await C(page, () => { const r = window.__lab.run, d = window.__lab.rawDuel && window.__lab.rawDuel(); return r ? { scr: window.__lab.screen(), pos: r.pos, n: d && !d.over ? d.n : null, v7: !!r.v7, dv7: !!(d && d.v7), relics: r.relics.slice(), from: r.lineupFrom } : null; });
    } else {
    // ---- 種檔：上一趟留下三件配件、沒有進行中的一趟 ----
    await openTitle(page, q);
    await seedRun(page, { v7: '1', runNo: 2, ace: 'hall', ownAces: ['hall'], pos: 1, seedKey: o.seed, autoNext: false, seen: o.seen });
    await C(page, ([rel, fast]) => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); s.run = null; s.relics = rel; s.prologueDone = true; s.settings.fastAnim = !!fast; s.settings.autoNext = false;
      s.runs = [{ seedKey: 'e2e', runNo: 1, ace: 'hall', result: 'lose', reached: 12, bestStreak: 3, taken: 5, wins: 11 }]; localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, [REL, !!o.fast]);
    await openTitle(page, q);
    await station('標題', { sig: false });
    if (!(await tapReady(page, '[data-a=push]', 8000))) throw new Error('標題的推門點不到');
    // ---- 開局：種子 → 特價箱 → 挑王牌 → 帶一件 → 來客畫面 ----
    let calm = 0, pickId = null;
    for (const t0 = Date.now(); Date.now() - t0 < 90000;) {
      const st = await C(page, () => ({ scr: window.__lab.screen(), sheet: [...document.querySelectorAll('#panel > .lb-sheet')].map(x => x.className).join('|'), arming: !!document.querySelector('#panel > .lb-sheet.arming'),
        tog: document.querySelectorAll('.ec-drawer [data-a=tog]').length, sel: document.querySelectorAll('.ec-drawer [data-a=tog].sel').length, run: !!window.__lab.run,
        picked: !!(window.__lab.run && window.__lab.run.shop && window.__lab.run.shop.bargainPicked), ask: window.__lab.run && window.__lab.run.carryAsk ? window.__lab.run.carryAsk.slice() : null,
        busy: !!document.querySelector('.lb-toast:not(.out), .ds-say.owner'), stall: !!(window.__lab.run && window.__lab.run.pending && window.__lab.run.pending.type === 'stall'),
        info: !!document.querySelector('#cardInfoMask'), drawer: !!document.querySelector('.ec-drawer'), dqNx: !!document.querySelector('.lb-dq .nx.on:not(.choice)') }));
      if (st.info) { await tapReady(page, '#ciClose', 3000); await sleep(300); continue; }   // 唱片資訊被點開了（抽屜滑進來時點到封面）：關掉
      const kind = /v7carry/.test(st.sheet) ? 'v7carry' : /apxpick/.test(st.sheet) ? 'apxpick' : /seeds/.test(st.sheet) ? 'seeds' : (st.tog || /bargain/.test(st.sheet)) ? 'bargain' : st.sheet ? 'other:' + st.sheet.slice(0, 30) : '';
      if (kind && R.order[R.order.length - 1] !== kind) { R.order.push(kind); if (!st.arming) await station('開局 ' + kind); }
      if (st.arming) { await sleep(150); continue; }
      if (kind === 'seeds') await tapReady(page, '.lb-sheet.seeds [data-a=ok]');
      else if (kind === 'bargain') {
        if (st.tog && st.sel < 3) await tapReady(page, '.ec-drawer [data-a=tog]:not(.sel)');
        else if (st.tog) await tapReady(page, '.ec-drawer [data-a=take]:not([disabled])');
        else await sleep(200);
      } else if (kind === 'apxpick') { await sleep(400); await tapReady(page, '.lb-sheet.apxpick [data-a=ok]'); }
      else if (kind === 'v7carry') {
        await sleep(400);
        const rows = await C(page, () => [...document.querySelectorAll('.lb-sheet.v7carry [data-r]')].map(b => b.dataset.r));
        pickId = rows[1] || rows[0];
        await tapReady(page, `.lb-sheet.v7carry [data-r="${pickId}"]`); await sleep(250);
        await station('帶一件 選了第二件');
        await tapReady(page, '.lb-sheet.v7carry [data-a=ok]');
        await page.waitForFunction(() => !document.querySelector('.lb-sheet.v7carry') && window.__lab.run && !window.__lab.run.carryAsk, null, { timeout: 8000 }).catch(() => {});
        const cr = await C(page, () => ({ run: window.__lab.run.relics.slice(), save: JSON.parse(localStorage.getItem('dipGameLab_v1')).relics }));
        R.carry = { rows, pick: pickId, run: cr.run, save: cr.save };
        if (J(cr.run) !== J([pickId])) issue('帶一件', '身上不是挑的那一件 ' + J(cr.run) + ' ≠ ' + pickId);
      } else if (st.scr === 'night' && st.run && st.picked && !st.busy && !st.ask) { if (++calm >= 5) break; }
      else if (st.scr === 'night' && st.stall) break;
      else if (st.scr === 'scene' && st.dqNx) { calm = 0; await tapReady(page, '.lb-dq', 3000); R.dqTaps = (R.dqTaps || 0) + 1; }   // 12-10 回饋六：開場老闆那兩句不再自己走，▼ 亮了點對白框
      else { calm = 0; if (st.scr === 'night') { if (await tapSay(page, SAYWAIT, 50)) R.sayTaps = (R.sayTaps || 0) + 1; } else if (!st.drawer) await page.touchscreen.tap(o.w / 2, 120).catch(() => {}); }   // 抽屜在的時候不亂點（390×664 會點到特價箱的封面，開出唱片資訊）
      await sleep(300);
    }
    // 開局順序：v7＝挑王牌在帶一件前面、帶一件有出來；舊規則＝沒有帶一件
    if (o.v7) {
      const a = R.order.indexOf('apxpick'), c = R.order.indexOf('v7carry');
      if (c < 0) issue('開局', '帶一件面板沒有出來（面板順序 ' + J(R.order) + '）');
      else if (a < 0 || a > c) issue('開局', '挑名盤面板沒有排在帶一件前面（' + J(R.order) + '）');
    } else if (R.order.indexOf('v7carry') >= 0) issue('開局', '舊規則出現帶一件面板');
    }
    const runV7 = await C(page, () => { const r = window.__lab.run; return r ? { v7: !!r.v7, rules: r.v7 ? Object.keys(r.v7.rules).filter(k => r.v7.rules[k]).length : 0, relics: r.relics.slice(), from: r.lineupFrom } : null; });
    if (!runV7) throw new Error('沒有開出一趟（面板順序 ' + J(R.order) + '）');
    if (o.v7 && runV7.rules !== 11) issue('開局', 'run.v7 的規則不是十一條：' + runV7.rules);
    if (!o.v7 && !o.fresh && runV7.v7) issue('開局', '?v7=0 開的一趟有 v7 快照');
    if (!o.v7 && !o.save && !o.fresh && J(runV7.relics) !== J(REL)) issue('開局', '舊規則應該帶回三件配件：' + J(runV7.relics));
    if (o.save && (!R.resumed || R.resumed.v7 || R.resumed.dv7)) issue('讀檔', '改版前的存檔讀回來不該有 v7 快照：' + J(R.resumed));

    // ---- 來客畫面 ↔ 對決 ----
    let boughtRelic = false, boughtCard = false, swapTried = false, lootK = 0, counterAt = 0, cardAt = 0, cardTries = 0, chipTaps = 0;
    for (let guard = 0; guard < 400; guard++) {
      const st = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine, Ct = window.DipLabContent; if (!r) return { scr: window.__lab.screen(), none: true };
        return { scr: window.__lab.screen(), pos: r.pos, round: r.round, over: !!r.over, pend: r.pending ? r.pending.type : null, due: !!r.lineupDue, lineup: Array.isArray(r.lineup) ? r.lineup.length : 0, money: r.money, hp: r.hp, relics: r.relics.slice(), bag: r.bag.length,
          sheet: [...document.querySelectorAll('#panel > .lb-sheet')].map(x => x.className).join('|'), arming: !!document.querySelector('#panel > .lb-sheet.arming'), row: (document.querySelector('.lb-lurow') || {}).className || '', rowA: (document.querySelector('.lb-lurow') || { dataset: {} }).dataset.a || '',
          ct: !!document.querySelector('.lb-bagline .v7ct'), go: !!document.querySelector('.lb-night [data-a=go]'), dq: !!document.querySelector('.lb-dq'), menu: document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt').length, nx: !!document.querySelector('.lb-dq .nx.on'),
          canShop: !!E.canShop(r), drawer: !!document.querySelector('.ec-drawer'), info: !!document.querySelector('#cardInfoMask'), rs: !!document.querySelector('#panel .lb-sheet.reward, #panel .lb-sheet.level [data-lv]'), busy: !!document.querySelector('.lb-toast:not(.out), .ds-say.owner'), ask: !!r.carryAsk, luFrom: r.lineupFrom }; });
      if (st.none || st.scr === 'end' || st.scr === 'title' || st.over) {
        R.died = true; R.why = '這一趟結束了（' + st.scr + '，走到第 ' + R.maxPos + ' 位）';
        if (!st.none) {                                                   // 陣亡：等結算畫面出來，照樣掃壞字、（舊規則）v7 的 class
          // 12-10 回饋六：陣亡後老闆那幾句不再自己走，▼ 亮了點對白框，走到結算畫面（選項不碰，跟以前一樣）
          for (const t1 = Date.now(); Date.now() - t1 < 40000;) {
            const e = await C(page, () => ({ scr: window.__lab.screen(), menu: document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt').length, nx: !!document.querySelector('.lb-dq .nx.on') }));
            if (e.scr === 'end') break;
            if (e.nx && !e.menu) { await tapReady(page, '.lb-dq', 3000); R.dqTaps = (R.dqTaps || 0) + 1; }
            await sleep(300);
          }
          await sleep(1500);
          R.endScr = await screen(page);
          await station('結算', { sig: false });
        }
        break;
      }
      // 新帳號那一趟（R0n）：序章那一場打完（run.prologue 不再是 pending）＝從這裡起是 v7，換成 v7 那一套檢查（之前的站點都照舊規則查過：沒有 v7 的 class）
      if (o.fresh && !o.v7) {
        const pv = await C(page, () => { const r = window.__lab.run; return r ? { pro: r.prologue, v7: !!r.v7 } : null; }).catch(() => null);
        if (pv && pv.v7 && pv.pro !== 'pending') { o.v7 = true; R.flip = { pos: st.pos, scr: st.scr, duels: R.duels, v7cls: R.v7cls }; }
      }
      if (st.pos !== R.maxPos || st.scr !== (R.last || {}).scr) dbg(o.tag, o.size, '第', st.pos, '位', st.scr, st.pend || '', st.sheet.slice(0, 30), 'hp', st.hp, '問題', R.issues.length);
      R.maxPos = Math.max(R.maxPos, st.pos); R.last = st;
      if (st.pos > o.to && st.scr === 'night' && !st.pend) { R.ok = true; break; }
      if (st.arming) { await sleep(150); continue; }
      if (st.info) { issue('第 ' + st.pos + ' 位', '唱片資訊自己開著（腳本沒有長按過）'); await tapReady(page, '#ciClose', 3000); await sleep(300); continue; }
      if (st.scr === 'duel') { await fight(); continue; }
      if (/(^| )one( |$)/.test(st.sheet)) { await station('一張唱片攤開（藏家送的那張）'); await tapReady(page, '#panel > .lb-sheet.one [data-i="0"]', 4000); await sleep(500); continue; }
      if ((st.menu || st.nx) && !st.rs && st.scr !== 'night') {              // 場景的對話（藏家掉王牌那一段、說情重打、老闆講話…）：有選項點第一個、有 ▼ 點一下
        if (st.menu) await tapReady(page, '.lb-dq .lb-dqopt[data-i="0"]', 3000); else await tapReady(page, '.lb-dq', 3000);
        await sleep(300); continue;
      }
      if (st.rs) {
        await lootReady(page, 10000); await sleep(200);
        await station('領獎');                                           // 等牌翻完再記（翻到一半的 class 每次不一樣）
        const has = await C(page, () => ({ r: !!document.querySelector('.lb-sheet.reward [data-r]'), c: !!document.querySelector('.lb-sheet.reward [data-pick]'), lv: !!document.querySelector('.lb-sheet.level [data-lv]') }));
        const wantM = ['take', 'relic', 'take', 'skip'][lootK % 4]; lootK++;
        const mode = has.lv && !has.r && !has.c ? 'level' : has.r && st.relics.length < 3 && !R.loot.some(l => l.mode === 'relic' && l.picked) ? 'relic' : wantM !== 'skip' && has.c ? 'take' : 'skip';   // 有配件可拿就拿一次（一趟一次），其餘四次裡收三次唱片、一次不收
        const r = await passLoot(page, mode === 'take' ? { take: true } : mode === 'relic' ? { relic: true } : {});
        R.loot.push({ pos: st.pos, mode, kind: r.kind, picked: r.picked || null, ok: r.ok });
        if (!r.ok) issue('第 ' + st.pos + ' 位領獎', J(r));
        // 配件滿了／撞主修的單子：照第一列換
        if (await page.$('#panel > .lb-sheet.relics [data-r], #panel > .lb-sheet [data-drop]')) { await station('換配件的單子'); await tapReady(page, '#panel > .lb-sheet.relics [data-r], #panel > .lb-sheet [data-drop]'); await sleep(500); }
        continue;
      }
      if (st.scr !== 'night' && /(^| )relics( |$)/.test(st.sheet)) {         // 場景裡的配件三選一（序章打贏之後）：點第一件
        await station('配件三選一'); await tapReady(page, '#panel > .lb-sheet.relics [data-r]', 4000); await sleep(600); continue;
      }
      if (st.scr !== 'night') { await sleep(250); continue; }
      if (st.pend === 'stall') { await station('市集'); const cs = await clearStall(page, { keepLineup: true }); if (!cs.ok) issue('第 ' + st.pos + ' 位市集', '收攤沒成功 ' + J(cs).slice(0, 160)); await sleep(500); continue; }
      if (/lineup/.test(st.sheet)) {                                    // 上場面板開著（v7：點「換」開的；舊規則：自己跳的）
        await station('上場面板'); R.lu.push({ pos: st.pos, how: 'panel' });
        await tapReady(page, '#panel > .lb-sheet.lineup [data-a=luGo]');
        await page.waitForFunction(() => !document.querySelector('#panel > .lb-sheet.lineup'), null, { timeout: 5000 }).catch(() => {});
        await sleep(400); continue;
      }
      if (/v7carry/.test(st.sheet)) { issue('第 ' + st.pos + ' 位', '帶一件面板在來客畫面又跳出來'); await tapReady(page, '.lb-sheet.v7carry [data-a=ok]'); await sleep(400); continue; }
      if (st.sheet) { await station('面板 ' + st.sheet.slice(0, 24)); const cl = await page.$('#panel > .lb-sheet [data-a=close], #panel > .lb-sheet [data-a=ok], #panel > .lb-sheet [data-a=x]'); if (cl) { await cl.tap().catch(() => {}); } else await page.touchscreen.tap(o.w / 2, 20); await sleep(400); continue; }
      if (st.busy) { if (await tapSay(page, SAYWAIT, 50)) { R.sayTaps = (R.sayTaps || 0) + 1; continue; } await sleep(300); if (guard % 20 !== 19) continue; }   // 12-10 回饋六：老闆等點的那一句（泡泡或吐司）像真玩家點掉；計時的照舊等它收
      await station('來客');
      // 上場列：該挑的時候
      if (st.due && o.v7) {
        if (!/v7/.test(st.row) || st.rowA !== 'luSwap') issue('第 ' + st.pos + ' 位', '要挑上場但上場列不是「換」（' + st.row + '／' + st.rowA + '）');
        if (st.pos !== 6 && st.pos !== 11) issue('第 ' + st.pos + ' 位', '這一位不該要挑上場');
        if (o.luPanel && !swapTried) { swapTried = true; await tapReady(page, '.lb-lurow.v7'); await page.waitForSelector('#panel > .lb-sheet.lineup [data-a=luGo]', { timeout: 5000 }).catch(() => issue('第 ' + st.pos + ' 位', '點「換」沒有開上場面板')); await sleep(400); continue; }
        if (!R.lu.some(x => x.pos === st.pos)) R.lu.push({ pos: st.pos, how: 'go' });
      }
      if (!o.v7 && st.due) issue('第 ' + st.pos + ' 位', '舊規則第 ' + st.pos + ' 位不該要挑上場（lineupFrom ' + st.luFrom + '）');
      // 櫃檯到貨（第 2 輪起）：買一件配件
      if (o.v7 && st.canShop && st.pos >= 2 && st.money >= 3000 && counterAt !== st.pos && (st.ct || st.relics.length < 3)) {
        counterAt = st.pos; boughtRelic = true;
        const via = st.ct ? 'chip' : 'hot';
        if (st.ct) { chipTaps++; await tapAt(page, '.lb-bagline .v7ct'); } else await tapHot(page, h => h.id === 'counter');
        let open = await page.waitForFunction(() => window.DipLabEcon.debug().open && document.querySelector('.ec-drawer'), null, { timeout: 12000 }).then(() => true, () => false);
        await sleep(500);
        if (open && !(await page.$('.ec-drawer [data-a=rbuy]')) && (await page.$('.ec-drawer .ec-tab[data-t=relic]'))) { await tapReady(page, '.ec-drawer .ec-tab[data-t=relic]'); await sleep(500); }
        open = open && !!(await page.$('.ec-drawer .ec-row'));
        if (!open) { if (via === 'chip') issue('第 ' + st.pos + ' 位櫃檯', '點「櫃檯到貨」沒有開櫃檯'); if (await page.$('.ec-drawer [data-a=close]')) { await tapReady(page, '.ec-drawer [data-a=close]'); await sleep(400); } }
        else {
          await station('櫃檯');
          let sold = null; const m0 = st.money, rid = await C(page, () => { const b = document.querySelector('.ec-drawer [data-a=rbuy]:not([disabled])'); return b ? b.dataset.r : null; });
          if (rid) {
            await tapReady(page, `.ec-drawer [data-a=rbuy][data-r="${rid}"]`); await sleep(700);
            if (await page.$('.ec-drawer [data-a=spick]')) {             // 滿三件（或撞主修）：「先賣一件」的單子——點最後一件、再按「賣這件」
              await station('櫃檯 先賣一件的單子');
              const dropId = await C(page, () => { const b = [...document.querySelectorAll('.ec-drawer [data-a=spick]:not([disabled])')].pop(); return b ? b.dataset.r : null; });
              if (dropId) { await tapReady(page, `.ec-drawer [data-a=spick][data-r="${dropId}"]`); await sleep(350); await station('櫃檯 先賣一件 選了'); await tapReady(page, '.ec-drawer [data-a=sell]:not([disabled])', 3000); await sleep(800); sold = dropId; }
            }
            const a = await C(page, () => ({ money: window.__lab.run.money, relics: window.__lab.run.relics.slice() }));
            R.bought.push(Object.assign({ pos: st.pos, what: 'relic', via, id: rid, paid: m0 - a.money, has: a.relics.includes(rid), n: a.relics.length }, sold ? { sold } : {}));
            if (!a.relics.includes(rid) || a.money >= m0) issue('第 ' + st.pos + ' 位櫃檯', '買配件 ' + rid + ' 沒成功（錢 ' + m0 + '→' + a.money + '、身上 ' + J(a.relics) + '）');
            await station('櫃檯 買完');
          } else R.bought.push({ pos: st.pos, what: 'relic', via, none: true });
          await tapReady(page, '.ec-drawer [data-a=close]');
          await page.waitForFunction(() => !window.DipLabEcon.isOpen() && !document.querySelector('.ec-drawer'), null, { timeout: 8000 }).catch(() => {});
          await sleep(400);
        }
        continue;
      }
      // 箱子：買一張唱片（第 2 位起、錢夠）
      if (!boughtCard && cardTries < 4 && cardAt !== st.pos && st.pos >= 3 && st.canShop && st.money >= 2500) {
        cardAt = st.pos; cardTries++;
        const hot = await tapHot(page, h => /^bin:/.test(h.id) && h.id !== 'bin:feature');
        const open = hot && await page.waitForFunction(() => document.querySelector('.ec-drawer [data-a=buy]'), null, { timeout: 12000 }).then(() => true, () => false);
        await sleep(500);
        if (open) {
          await station('箱子');
          const b0 = st.bag, m0 = st.money;
          if (await tapReady(page, '.ec-drawer [data-a=buy]:not([disabled])', 3000)) {
            await sleep(900);
            const a = await C(page, () => ({ money: window.__lab.run.money, bag: window.__lab.run.bag.length }));
            boughtCard = true; R.bought.push({ pos: st.pos, what: 'card', bin: hot.id, paid: m0 - a.money, bag: [b0, a.bag] });
            if (a.bag !== b0 + 1 || a.money >= m0) issue('第 ' + st.pos + ' 位箱子', '買唱片沒成功（包包 ' + b0 + '→' + a.bag + '、錢 ' + m0 + '→' + a.money + '）');
          } else R.bought.push({ pos: st.pos, what: 'card', bin: hot.id, none: true });
          await station('箱子 買完');
          await tapReady(page, '.ec-drawer [data-a=close]');
          await page.waitForFunction(() => !document.querySelector('.ec-drawer'), null, { timeout: 8000 }).catch(() => {});
          await sleep(400);
        } else { R.bought.push({ pos: st.pos, what: 'card', miss: hot ? hot.id : 'no-hot' }); if (await page.$('.ec-drawer [data-a=close]')) await tapReady(page, '.ec-drawer [data-a=close]'); await sleep(400); }
        continue;
      }
      if (!st.go) { await sleep(300); continue; }
      // 「下一位」的位置停下來才點（375×548：面板關掉後舞台與來客列還在重排的那一下去點，會點到上面的來客卡、開出他的小面板。
      //   以前老闆那句泡泡還在＝busy，剛好多等了那一段；12-10 回饋六之後泡泡被點掉就不等了，所以自己等位置穩定）
      await page.waitForFunction(() => { const g = document.querySelector('.lb-night [data-a=go]'); if (!g) return true; const r = g.getBoundingClientRect(), k = Math.round(r.top) + ',' + Math.round(r.height), w = window; if (w.__goK !== k) { w.__goK = k; w.__goAt = performance.now(); return false; } return performance.now() - w.__goAt > 350; }, null, { timeout: 4000, polling: 60 }).catch(() => {});
      if (!(await tapReady(page, '.lb-night [data-a=go]', 6000))) {
        if (await page.$('.lb-sheet.float [data-a=close]')) { await tapReady(page, '.lb-sheet.float [data-a=close]', 2000); await sleep(400); continue; }   // 誤開的小面板（來客卡）：關掉再來
        issue('第 ' + st.pos + ' 位', '「下一位」點不到'); await sleep(500); continue;
      }
      const inDuel = await page.waitForFunction(() => window.__lab.screen() !== 'night' || !!document.querySelector('#panel > .lb-sheet'), null, { timeout: 20000 }).then(() => true, () => false);
      if (!inDuel) issue('第 ' + st.pos + ' 位', '按「下一位」之後沒有進對決');
      await sleep(300);
    }
    if (!R.ok && !R.died && !R.why) R.why = '沒走完（卡在第 ' + R.maxPos + ' 位；最後的狀態 ' + J(R.last).slice(0, 400) + '）';

    // ---- 一場對決（真的點）----
    async function fight() {
      const ready = await page.waitForFunction(() => { const D = window.DipLabDuel; if (!D || !D.debug || !D.api()) return false; const d = D.debug(); return d && d.enterDone && !D.api().busy() && d.phase === 'choose' && !!document.querySelector('.dl [data-tut=hand] .tile'); }, null, { timeout: 30000 }).then(() => true, () => false);
      if (!ready) { const sc = await screen(page); if (sc !== 'duel') return; issue(await where(), '對決沒有進到選牌'); await sleep(1000); return; }
      R.duels++;
      const pos = await C(page, () => window.__lab.run.pos);
      let restTapped = false, first = true;
      for (let hand = 0; hand < 12; hand++) {
        await sleep(o.fast ? 250 : 500);
        await tipWait();
        const pre = await C(page, pol => {
          const D = window.DipLabDuel, E = window.DipLabEngine, Ct = window.DipLabContent, d = window.__lab.rawDuel(); if (!d || d.over || window.__lab.screen() !== 'duel') return null;
          const v = D.api().view(), dbg = D.debug();
          if (dbg.phase !== 'choose' || D.api().busy() || D.api().waiting()) return { wait: true };
          const tiles = [...document.querySelectorAll('.dl-p .tiles .tile')].map(t => ({ i: t.dataset.i, rest: t.classList.contains('v7rest'), out: t.classList.contains('v7out'), gone: t.classList.contains('gone'), dis: (t.querySelector('.cvw') || t).getAttribute('aria-disabled') === 'true', tag: (t.querySelector('.v7r') || {}).textContent || '' }));
          const legal = [...new Set(E.legalActions(d).filter(a => a && typeof a.i === 'number' && !a.ace).map(a => a.i))];
          const root = document.querySelector('.dl');
          window.__vr = window.__vr && window.__vr.d === d ? window.__vr : { d, R: E.makeRng(E.fnv1a32('v7run|' + d.e.hkey)), mem: {} };
          const act = (E.policies[pol] || E.policies.thoughtful)(d, window.__vr.R, window.__vr.mem, Ct);
          return { n: v.n, a1: !!(d.v7 && d.v7.rules && d.v7.rules.a1), hasV7: !!d.v7, cls: root.className, eHand: d.e.hand.filter(Boolean).length, eBacks: Array.isArray(v.eBacks) ? v.eBacks.length : null,
            hideOn: !!(d.v7 && d.v7.backs && d.v7.backs.hide === 1), hidView: Array.isArray(v.eBacks) ? v.eBacks.filter(b => b && b.hid).length : 0, hidKeys: Array.isArray(v.eBacks) ? v.eBacks.filter(b => b && b.hid).map(b => Object.keys(b).join(',')).join('|') : '',
            hidDom: [...document.querySelectorAll('.dl .slot.e .v7bk .bk.hid')].map(e => ({ a: e.dataset.a || '', cls: e.className, tx: e.textContent.trim() })),
            bk: document.querySelectorAll('.dl .slot.e .v7bk .bk[data-k]').length, none: document.querySelectorAll('.dl .slot.e .v7bk .bk.none').length, bkEl: !!document.querySelector('.dl .v7bk'),
            rest: Array.isArray(v.rest) ? v.rest.slice() : null, restN: v.restN || null, tiles, legal, act, handIds: d.p.hand.map(c => (c ? c.id : null)), logN: d.log.length, hp: [d.p.hp, d.e.hp], seal: v.eSeal || null, canApex: !!(E.canApex && E.canApex(d)), aceUsed: !!d.p.aceUsed, pile: (document.querySelector('.dl-e .pile small') || {}).textContent || '' };
        }, o.v7 ? o.pol : 'thoughtful');
        if (!pre) break;
        if (pre.wait) { R._w = (R._w | 0) + 1; if (R._w > 400) break; await sleep(300); hand--; continue; }
        const W = '第 ' + pos + ' 位第 ' + pre.n + ' 手';
        R.hands++;
        // (1) 色背數＝他手上張數（最多三張）
        if (o.v7) {
          if (!pre.hasV7 || !pre.a1) issue(W, '這一場沒有 v7 的快照／a1');
          if (!/\bv7\b/.test(pre.cls)) issue(W, '盤面沒有 .dl.v7（' + pre.cls + '）');
          const want = Math.min(3, pre.eHand);
          if (pre.bk !== want || pre.eBacks !== want || pre.none !== 3 - want) issue(W, `色背 ${pre.bk} 張（空位 ${pre.none}、view ${pre.eBacks}）≠ 他手上 ${pre.eHand} 張`);
          R.backsChecked++;
          // 蓋一張（12-10 回饋七）：畫面蓋著的格數＝view 的（0 或 1）；那一格只有 {hid:true}、DOM 上沒有屬性（data-a、屬性色的 class、屬性名）；每一場第 1 手一定有一張蓋著
          if (pre.hideOn) {
            if (pre.hidDom.length !== pre.hidView || pre.hidView > 1) issue(W, `蓋著的色背 畫面 ${pre.hidDom.length} 格 ≠ view ${pre.hidView} 格`);
            if (pre.hidView && pre.hidKeys !== 'hid') issue(W, 'view 蓋著那一格多了別的鍵：' + pre.hidKeys);
            for (const x of pre.hidDom) if (x.a || /(^|\s)(c|o|h|ace|seal)(\s|$)/.test(x.cls) || /經典|冷門|硬蕊|名盤/.test(x.tx)) issue(W, '蓋著那一格看得出顏色：' + J(x));
            if (pre.n === 1 && pre.hidView !== 1) issue(W, '第 1 手沒有蓋著的那一張');
            if (pre.hidView) R.hidSeen = (R.hidSeen || 0) + 1; else R.hidNone = (R.hidNone || 0) + 1;
          } else if (pre.hidDom.length || pre.hidView) issue(W, '這一趟沒有開蓋一張，卻有蓋著的色背');
          if (pos >= 6 && !pre.rest) issue(W, '第 6 位起應該有休息表');
          if (pos <= 5 && pre.rest) issue(W, '第 1–5 位不該有休息表');
        } else {
          if (pre.hasV7 || pre.bkEl || pre.rest || /\bv7/.test(pre.cls)) issue(W, '舊規則的場出現 v7 的東西（快照 ' + pre.hasV7 + '、色背 ' + pre.bkEl + '、休息表 ' + !!pre.rest + '、' + pre.cls + '）');
        }
        // (2) 你可出的牌數＝沒在休息的牌數
        const num = pre.tiles.filter(t => /^\d+$/.test(t.i) && !t.gone && !t.out);
        const playable = num.filter(t => !t.rest && !t.dis).map(t => +t.i).sort((a, b) => a - b), resting = num.filter(t => t.rest);
        const engRest = pre.rest ? pre.rest.map((x, i) => (x > 0 ? i : -1)).filter(i => i >= 0) : [];
        if (J(playable) !== J(pre.legal.slice().sort((a, b) => a - b))) issue(W, `可出的牌 ${J(playable)} ≠ 引擎合法的格 ${J(pre.legal)}`);
        if (J(resting.map(t => +t.i).sort((a, b) => a - b)) !== J(engRest)) issue(W, `畫面休息中的牌 ${J(resting.map(t => +t.i))} ≠ 休息表 ${J(pre.rest)}`);
        for (const t of resting) { if (!t.dis) issue(W, '休息中的牌沒有 aria-disabled（第 ' + t.i + ' 格）'); if (!/\d/.test(t.tag)) issue(W, '休息籤沒有手數（第 ' + t.i + ' 格「' + t.tag + '」）'); }
        if (resting.length) R.restSeen++;
        if (first) { first = false; await station('對決 開場'); }
        // 休息中的牌真的點下去：不打開、不出屬性鈕
        if (resting.length && !restTapped) {
          restTapped = true; R.restTaps++;
          await tapAt(page, 'dt:card-' + resting[0].i).catch(() => {}); await sleep(600);
          const a = await C(page, () => ({ open: window.DipLabDuel.debug().open, chips: document.querySelectorAll('.dl-p .pop .ab').length }));
          if (a.open != null || a.chips) issue(W, '休息中的牌點了會打開（open ' + a.open + '、屬性鈕 ' + a.chips + '）');
          await station('點休息中的牌');
          await sleep(300);
        }
        const act = pre.act; if (!act) { issue(W, '策略沒有回一步'); break; }
        // 王牌：策略說要發動就真的點王牌、點「發動」
        if (act.apex && pre.canApex) {
          await tapAt(page, 'dt:card-ace'); await sleep(500);
          await station('名盤能力框');
          if (await tapReady(page, '.dl .apx-box .go', 3000)) { R.ace++; await sleep(o.fast ? 900 : 1800); await tipWait(); }
          else issue(W, '名盤能力框的「發動」點不到');
        }
        const key = act.ace ? 'ace' : act.i;
        // 打開那張
        await tapAt(page, 'dt:card-' + key);
        const opened = await page.waitForFunction(k => { const D = window.DipLabDuel; return String(D.debug().open) === String(k) && !!D.el('chip-' + k + '-c') | !!D.el('chip-' + k + '-o') | !!D.el('chip-' + k + '-h') | !!D.el('chip-ace'); }, key, { timeout: 4000 }).then(() => true, () => false);
        if (!opened) { issue(W, '點第 ' + key + ' 格沒有打開'); await sleep(500); await tapAt(page, 'dt:card-' + key).catch(() => {}); await sleep(600); }
        await sleep(350);
        if (o.v7) {                                                     // 打開一張牌：每張色背底下都有詞（沒被封、不是空位）
          const wd = await C(page, () => [...document.querySelectorAll('.dl .slot.e .v7bk .bk[data-k]')].map(e => ({ a: e.dataset.a, hid: e.classList.contains('hid'), seal: e.classList.contains('seal'), w: (e.querySelector('.wd') || {}).textContent || '', cls: (e.querySelector('.wd') || {}).className || '' })));
          for (const x of wd) { if (x.hid && x.w.trim() !== '？') issue(W, '打開一張牌，蓋著那一欄底下不是「？」：「' + x.w + '」'); if (!x.hid && x.w.trim() === '？') issue(W, '亮著的色背「' + x.a + '」底下寫「？」');
            if (!x.w.trim()) issue(W, '打開一張牌，色背「' + x.a + '」底下沒有詞'); else R.wordsSeen[x.w.replace(/\d+/g, 'N')] = (R.wordsSeen[x.w.replace(/\d+/g, 'N')] || 0) + 1; }
        }
        await station('打開一張牌');
        // 丟：點那個屬性
        const chip = act.ace ? 'dt:chip-ace' : 'dt:chip-' + act.i + '-' + act.attr;
        try { await tapAt(page, chip); } catch (e) { issue(W, '屬性鈕點不到 ' + chip); break; }
        // (3) 揭曉後停住等點
        const res = await page.waitForFunction(n0 => { const D = window.DipLabDuel; if (!D || !D.api()) return 'gone'; if (D.api().waiting()) return 'hold'; const v = D.api().view() || {}; if (v.over || D.debug().phase === 'over') return 'over'; if (window.__lab.screen() !== 'duel') return 'gone'; return false; }, pre.n, { timeout: 20000 }).then(h => h.jsonValue(), () => 'timeout');
        if (res === 'timeout') { issue(W, '丟出去之後 20 秒沒有揭曉停住也沒有結束'); break; }
        if (res === 'hold') {
          R.holds++;
          await sleep(1300);                                            // 不點：1.3 秒後還停在同一手
          const h = await C(page, () => { const D = window.DipLabDuel, c = document.querySelector('.dl .callout'); return { w: D.api().waiting(), n: (D.api().view() || {}).n, out: document.querySelectorAll('.dl-p .tiles .tile.v7out').length, call: !!document.querySelector('.dl [data-tut=result]'),
            x: c ? (c.classList.contains('v7x') ? 'v7x' : c.classList.contains('v7x1') ? 'v7x1' : '') : '', notes: c ? c.querySelectorAll('.l2 .nt .ns:not(.enc)').length : 0 }; });
          if (!h.w) issue(W, '揭曉後沒有停住等點（1.3 秒後自己換手了）');
          if (h.notes) R.cx['有補充句的手'] = (R.cx['有補充句的手'] || 0) + 1;
          if (h.x) { const k = h.x === 'v7x' ? (h.notes ? '補充句整行收掉' : '放不下但沒有補充句可收') : '補充句壓成一行'; R.cx[k] = (R.cx[k] || 0) + 1; }   // 結果框 .v7x1／.v7x 的手數
          await station('揭曉停住');
          const pt = await C(page, () => { const b = document.querySelector('.dl .dl-t').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height * 0.3 }; });
          await page.touchscreen.tap(pt.x, pt.y);
          const moved = await page.waitForFunction(() => { const D = window.DipLabDuel; return !D || !D.api() || !D.api().waiting(); }, null, { timeout: 8000 }).then(() => true, () => false);
          if (!moved) { await page.touchscreen.tap(pt.x, pt.y); await sleep(800); if (await C(page, () => { const D = window.DipLabDuel; return !!(D && D.api() && D.api().waiting()); })) issue(W, '點一下繼續沒有反應'); }
        } else if (res === 'over') {
          const lastOver = await C(page, () => { const d = window.__lab.rawDuel(); return !!(d && d.over); });
          if (!lastOver) issue(W, '畫面說打完了但引擎還沒');
        }
        // 點哪張丟哪張：引擎記下來的這一手＝剛才點的那張、那個屬性
        if (!act.ace) {
          const lg = await C(page, n0 => { const d = window.__lab.rawDuel(); const l = d && d.log.length > n0 ? d.log[d.log.length - 1] : null; return l ? { pAttr: l.pAttr, pId: (l.pCard && (l.pCard.id || l.pCard)) || l.pId || null, keys: Object.keys(l).slice(0, 30) } : null; }, pre.logN);
          if (lg) { if (lg.pAttr !== act.attr) issue(W, '丟出去的屬性 ' + lg.pAttr + ' ≠ 點的 ' + act.attr); if (lg.pId && lg.pId !== pre.handIds[act.i]) issue(W, '丟出去的牌 ' + lg.pId + ' ≠ 點的那張 ' + pre.handIds[act.i]); if (!lg.pId && !R._lk) R._lk = lg.keys; }
        }
        const done = await C(page, () => { const d = window.__lab.rawDuel(); return !d || !!d.over || window.__lab.screen() !== 'duel'; });
        if (done) break;
      }
      await afterDuel(pos);
    }
    // 打完：大章 → 領獎（或陣亡）
    async function afterDuel(pos) {
      await station('對決 結束', { noAudit: true });
      for (const t0 = Date.now(); Date.now() - t0 < 40000;) {              // 大章 →（會升級）升級章停住等點 → 領獎／陣亡
        const s2 = await C(page, () => ({ scr: window.__lab.screen(), lv: !!document.querySelector('.lb-lvch:not(.out)'), wait: !!(window.DipLabDuel && window.DipLabDuel.api() && window.DipLabDuel.api().waiting()) }));
        if (s2.scr !== 'duel') break;
        if (s2.lv) { await sleep(600); await station('升級章', { noAudit: true }); await tapReady(page, '.lb-lvch', 3000); await sleep(500); continue; }
        if (s2.wait) { const pt = await C(page, () => { const r = document.querySelector('.dl .dl-t').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.3 }; }); await page.touchscreen.tap(pt.x, pt.y); await sleep(500); continue; }
        await sleep(300);
      }
      if ((await screen(page)) === 'duel') issue('第 ' + pos + ' 位', '打完之後 40 秒離不開對決畫面');
      await sleep(400);
    }
  } catch (e) { R.why = 'exception ' + (e && e.message || e); }
  const errs = (page._errors || []).filter(e => !/favicon/.test(e));
  R.errs = errs.slice(0, 5); R.errN = errs.length; R.badLocal = (page._badLocal || []).slice(0, 3);
  R.ms = Date.now() - R.t0;
  await ctx.close();
  return R;
}

const sumTxt = R => `走到第 ${R.maxPos} 位、${R.duels} 場 ${R.hands} 手、揭曉停住 ${R.holds} 次、色背逐手檢查 ${R.backsChecked} 次（有一張蓋著 ${R.hidSeen || 0} 手、沒有蓋著的 ${R.hidNone || 0} 手）、有牌休息的手 ${R.restSeen}（真的點休息中的牌 ${R.restTaps} 次）、名盤發動 ${R.ace} 次、小提示 ${R.tips} 次（點掉 ${R.tipTaps || 0}）、老闆等點的句子點掉 ${R.sayTaps || 0} 次、開場對白點 ${R.dqTaps || 0} 下；`
  + `開局面板 ${J(R.order)}；帶一件 ${R.carry ? R.carry.pick + '（三選一 ' + J(R.carry.rows) + '；身上 ' + J(R.carry.run) + '）' : '沒有'}；上場 ${J(R.lu)}；買 ${J(R.bought)}；領獎 ${J(R.loot.map(l => l.pos + ':' + l.mode + (l.picked ? '✓' : '')))}；`
  + `色背的詞 ${J(R.wordsSeen)}；結果框壓縮 ${J(R.cx)}；console／pageerror ${R.errN}${R.errN ? ' ' + J(R.errs) : ''}；問題 ${R.issues.length}${R.issues.length ? '：' + R.issues.slice(0, 8).join('｜') : ''}；${Math.round(R.ms / 1000)} 秒${R.why ? '；' + R.why : ''}`;

const browser = await launch();
if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
const SIGS = {};
let seedAt = 0;
for (const [w, h] of SIZES) {
  const size = `${w}x${h}`;
  seedAt = 0;
  if (ONLY !== 'old' && ONLY !== 'save' && ONLY !== 'fresh' && ONLY !== 'die') for (let k = 0; k < N; k++) {
    const tag = 'R' + (k + 1);
    if (/^R\d$/.test(ONLY) && ONLY !== tag) { seedAt++; continue; }           // V7RUN_ONLY=R2＝只走那一趟（種子的順位照舊）
    let R = null, tries = 0, seed = null;
    for (; tries < 3; tries++) {                                        // 陣亡（策略沒打贏）＝換下一個種子再走，最多三次；陣亡以外的問題照樣算
      seed = SEEDS[seedAt++ % SEEDS.length];
      R = await walk(browser, { tag, size, w, h, seed, v7: true, fast: k % 2 === 0, seen: k % 2 === 0 ? SEEN_MOST : SEEN_NONE, to: TO, luPanel: k % 2 === 0, pol: POL });
      if (!R.died || R.issues.length || R.errN) break;
      console.log(`      （${tag} [${size}] 種子 ${seed} 在第 ${R.maxPos} 位陣亡，換種子重走）`);
    }
    const need = R.ok && R.maxPos > TO && R.carry && R.lu.some(x => x.pos === 6) && R.restSeen > 0 && R.restTaps > 0 && R.bought.some(b => b.what === 'relic' && b.has) && R.loot.length >= TO - 1 && R.holds >= R.hands - R.duels - 2 && R.hidSeen > 0;
    record(tag, size, !!need && !R.issues.length && !R.errN, `v7 新局（種子 ${seed}${tries ? '，第 ' + (tries + 1) + ' 次' : ''}；${k % 2 === 0 ? '加速、提示只留 v7 的' : '不加速、提示全部沒看過'}；上場列${k % 2 === 0 ? '點「換」開面板' : '直接按下一位'}）：` + sumTxt(R));
  }
  if (ONLY === 'die' || (!ONLY && DIE)) {                               // R3：v7 的新局亂打到陣亡 → 結算畫面（壞字、錯誤、排版）
    const R = await walk(browser, { tag: 'R3', size, w, h, seed: SEEDS[0], v7: true, fast: true, seen: SEEN_MOST, to: 40, luPanel: false, pol: 'random' });
    record('R3', size, R.died && R.endScr === 'end' && !R.issues.length && !R.errN && R.duels > 0 && !!R.carry,
      `v7 新局亂打（random）到陣亡：結算畫面 ${R.endScr || '沒到'}；` + sumTxt(R));
  }
  if (ONLY !== 'v7' && ONLY !== 'die' && !/^R\d$/.test(ONLY)) {
    const seed = SEEDS[0];
    if (ONLY !== 'save' && ONLY !== 'fresh') {
    const R = await walk(browser, { tag: 'R0', size, w, h, seed, v7: false, fast: true, seen: SEEN_MOST, to: OLD_TO, luPanel: false, pol: 'thoughtful' });
    SIGS[size] = R.sigs;
    let refTxt = '';
    let refOk = true;
    if (SIG_REF && fs.existsSync(SIG_REF)) {                            // 照站名對（第幾位第幾手＋哪一站）：同名的站在改版前那一趟出現過的結構裡找得到一樣的＝相同
      const ref = (JSON.parse(fs.readFileSync(SIG_REF, 'utf8'))[size] || []), by = {};
      for (const x of ref) (by[x.name] = by[x.name] || []).push(x);
      let same = 0, diff = 0, lone = 0, firstDiff = null;
      for (const x of R.sigs) {
        const c = by[x.name];
        if (!c) { lone++; continue; }
        if (c.some(y => y.h === x.h)) { same++; continue; }
        diff++;
        if (!firstDiff) { const y = c[0]; let i = 0; while (i < x.s.length && i < y.s.length && x.s[i] === y.s[i]) i++; firstDiff = { at: x.name, ref: y.s.slice(Math.max(0, i - 60), i + 80), now: x.s.slice(Math.max(0, i - 60), i + 80) }; }
      }
      refOk = diff === 0 && same >= 20 && same >= 0.8 * R.sigs.length;
      refTxt = `；跟改版前的程式照站名比 DOM 結構：${same} 站相同、${diff} 站不同、${lone} 站改版前那一趟沒有同名的（改版前 ${ref.length} 站、現在 ${R.sigs.length} 站）${firstDiff ? '，第一個不同 ' + J(firstDiff) : ''}`;
    }
    record('R0', size, R.ok && !R.issues.length && !R.errN && R.v7cls === 0 && refOk, `舊規則 ?v7=0（種子 ${seed}）走到第 ${OLD_TO} 位：v7 的 class 出現 ${R.v7cls} 次、${R.sigs.length} 個站點` + refTxt + '；' + sumTxt(R));
    }
    if (ONLY === 'fresh' || (!ONLY && FRESH)) {                         // R0n：新帳號的第一趟（序章那一趟）＝序章那一場舊規則、舊畫面；打完進第 1 位就是 v7（店主 12-10）
      // 12-10 驗證二：照店主的走法＝開頭旁白 → 猜中今晚那一張 → 看向老闆（教學，老闆送的新四張）→ 序章打完 → 第 1 位就是 v7（有一張蓋著）→ 一路打到第 FRESH_TO 位。陣亡＝換下一個種子，最多三次
      let Rn = null, fseed = null, ftries = 0;
      for (let at = SIZES.findIndex(x => x[0] === w && x[1] === h); ftries < 3; ftries++, at++) {
        fseed = FRESH_TUT ? FRESH_SEEDS[at % FRESH_SEEDS.length] : seed;
        Rn = await walk(browser, { tag: 'R0n', size, w, h, seed: fseed, v7: false, fresh: true, fast: false, seen: null, to: FRESH_TO, luPanel: false, pol: POL });
        if (!Rn.died || Rn.issues.length || Rn.errN) break;
        console.log(`      （R0n [${size}] 種子 ${fseed} 在第 ${Rn.maxPos} 位陣亡，換種子重走）`);
      }
      const rr = Rn.resumed || {}, fl = Rn.flip || null, tt = Rn.tut || null;
      const tutOk = !FRESH_TUT || (!!tt && tt.intro.length >= 1 && tt.held.intro && tt.held.dq && tt.held.T3 && tt.lines.length === 6 && (tt.hands || []).length === (process.env.LAB_V9 === '1' ? 7 : 6) && tt.learned >= 6 && !!tt.guess && tt.guess.line === 0 && tt.guess.toast === 1 && tt.guess.toastAt === 'O8r' && tt.guess.next);
      // 序章那一場：run 有快照（十一條）、對決沒有、.dl 沒有 v7；換成 v7 的那一刻＝序章那一場打完之後（已經打了 1 場）、之前一個 v7 的 class 都沒出現過；之後一路打到第 FRESH_TO 位、每一場第 1 手都有一張蓋著
      record('R0n', size, Rn.ok && !Rn.issues.length && !Rn.errN && Rn.v7cls === 0 && rr.prologue === 'pending' && rr.v7 === true && rr.rules === 11 && !rr.dv7 && !!fl && fl.duels === 1 && fl.v7cls === 0 && Rn.duels >= 2 && Rn.backsChecked > 0 && Rn.maxPos > FRESH_TO && Rn.hidSeen > 0 && tutOk,
        `新帳號（沒有存檔、不帶 &v7=0；種子 ${fseed}${ftries ? '，第 ' + (ftries + 1) + ' 次' : ''}）：${FRESH_TUT ? '開頭旁白 → 猜中 → 教學' : '直接開打'}＋走完第 ${FRESH_TO} 位：序章開打時 ${J(rr)}（這一趟有快照、那一場沒有）；序章那一場打完才換成 v7 的檢查 ${J(fl)}；序章那一段 v7 的 class 出現 ${Rn.v7cls} 次；之後色背對了 ${Rn.backsChecked} 手；`
        + (tt ? `今晚 ${tt.tier}；開頭旁白 ${J(tt.intro)}${tt.skip ? '＋先隨便' : ''}；不點就不走 ${J(tt.held)}；唱盤前 ${J(tt.lines.filter(l => /^T[345]$/.test(l[0])))}；猜中 ${J(tt.guess)}；教學六手 ${J(tt.hands)}、出的牌 ${J(tt.plays)}、第 5 手 ${tt.h5 || '?'}、學會 ${tt.learned} 條；` : '') + sumTxt(Rn));
    }
    if (SAVE && fs.existsSync(SAVE)) {                                  // R0s：改版前的程式存下的檔（對決打到一半），不帶 &v7=0 在現在的程式接著走
      const sv = JSON.parse(fs.readFileSync(SAVE, 'utf8'));
      const Rs = await walk(browser, { tag: 'R0s', size, w, h, seed: sv.seed || SEEDS[0], v7: false, save: sv.json, fast: true, seen: SEEN_MOST, to: sv.pos + 2, luPanel: false, pol: 'thoughtful' });   // 接著打完這一位、再打兩位（新程式在舊的一趟裡開的對決）
      const rs = Rs.resumed || {};
      record('R0s', size, Rs.ok && !Rs.issues.length && !Rs.errN && Rs.v7cls === 0 && rs.scr === 'duel' && rs.pos === sv.pos && rs.n === sv.n,
        `改版前存下的檔（第 ${sv.pos} 位打到第 ${sv.n} 手；不帶 &v7=0）接著走完第 ${sv.pos + 2} 位：讀回來 ${J(rs)}；v7 的 class 出現 ${Rs.v7cls} 次、${Rs.sigs.length} 個站點；` + sumTxt(Rs));
    }
  }
}
await browser.close();
if (SIG_OUT) fs.writeFileSync(SIG_OUT, JSON.stringify(SIGS));
const fail = results.filter(r => !r.ok);
console.log(`\n${results.length - fail.length}/${results.length} 通過`);
process.exit(fail.length ? 1 : 0);
