// game-lab/tests/e2e-bump.mjs：牌撞牌（店主 12-13，v9 回饋六「教相剋的時候 讓牌去碰被剋的那張牌 比如講到冷門剋經典 就用冷門碰撞經典卡的動畫」）。
//   A1b（12-13 收尾，dev/v9/build/A1B.md）跟著改：h4 不演；唱盤前慢一拍（450 ms）才撞；T3／T4／T5 演完留痕跡、換句才回正；T6 箭頭一次一條；
//   被剋的那張縮＋去色；撞的那一段屬性字反白；b3 結果框不壓星數那一行；歪下來的角不擦到字；開視窗＝當場做完不出聲；面板被拆掉不冒閃光。
//
//   LAB_BASE=http://localhost:8790 node game-lab/tests/e2e-bump.mjs
//   環境變數：LAB_SIZES（預設四個驗收尺寸 390x664,375x548,430x932,360x640）、BUMP_ONLY（預設 A,B,C,D,E；例 BUMP_ONLY=A）
//
// 每個尺寸五趟（都從標題真的點進序章、猜中、看向老闆＝教學那條路）：
//   A 一般速度、看完整段：
//     BU1 唱盤前 T3（冷門→經典）、BU2 T4（經典→硬蕊）、BU3 T5（硬蕊→冷門）：箭頭先亮、句子出現後 450 ms 牌才動；剋人的那張動畫中段離被剋的那張比起點近；
//         被撞的那張有晃、有縮、有暗下去而且去色；第三張沒動；撞到那一刻有閃光；撞的那一段兩格底下的屬性字反白、第三格沒有、行高不變；
//         動畫中 ▼ 沒亮、沒自己換句；做完 ▼ 亮；剋人的那張與第三張回原位，被剋的那張停在歪 4 度、縮 0.94、暗 0.55、去色 0.6 的樣子（留痕跡）；
//         下一句出現後上一句的痕跡收掉（回正）；整段沒捲動、牌沒出畫面、沒蓋到對白框、沒壓到封套底下的字；元素上不留 inline style；一次約 1.2 秒
//     BU4 T6：三條照 冷門→經典、經典→硬蕊、硬蕊→冷門 依序各撞一次（三次閃光）；相剋圖一次只亮現在撞的那一條，三撞都演完才三條全亮；演完三張都是正的；整段約 2.6 秒
//     BU5 教學七手結算時講的那幾步：k3／c3／h3（你那張撞他那張）、b3（撞上去彈回來、他那張一動也不動）；同一套量法（位置用「封面相對自己那一格」，盤面自己的晃動不算）；
//         歪下來、放大的封面不壓到底下「他・經典 3／你・冷門 4」那一行；結果框不壓到那一行（b3 四行字的框也一樣）；演完兩張都回正（教學七手不留痕跡）。
//         h4（指相剋圖那一步）不演：沒有動畫、▼ 一出來就亮、三條箭頭都亮、相剋圖不動
//         LAB_V9=1（新牌桌，v12 七手新劇本 content C.v9.ace.tut）的同一批步驟叫：k3→s2c、c3→s3c、h3→s4e、b3→s6d、h4→s4f，第 7 手結算是 s7i（冷門流 s7j／s7k）；下面用 AT[…] 換
//   B 一般速度、動畫演到一半點一下：
//     BU6 唱盤前 T3／T4／T5：點下去那一刻（同一格）動畫就做完＝剋人的那張回原位、被剋的那張停在歪掉的樣子、▼ 亮、還是同一句；再點一下才換下一句（痕跡收掉）
//         T6（第二撞時點）：三張都回正、三條箭頭全亮、▼ 亮
//     BU7 教學 k3／c3／h3／b3：點一下＝動畫做完、▼ 亮、還是同一步；再點一下才換下一步。h4：沒有動畫，點一下就換步
//   C 減少動態（prefers-reduced-motion: reduce）：
//     BU8 唱盤前 T3–T6：沒有位移、不歪、不縮（三張從頭到尾 ±0.5 px）、沒有閃光；被剋的那張暗下去而且去色；T3／T4／T5 演完停在暗 0.55、去色 0.6；▼ 照樣等演完才亮
//     BU9 教學那幾步：沒有位移；▼ 照樣等演完才亮
//   D ?fast=1（測試用的加速）：
//     BU10 唱盤前不點：六句自己照順序走完、面板自己收掉（牌撞牌不卡住）；每換一句上一句的痕跡都有收；接著教學七手照步驟點得完
//   E 一般速度、開視窗與被拆掉：
//     BU11 唱盤前 T3 演到一半開規則視窗：動畫當場做完（被剋的那張停在歪掉的樣子、▼ 亮）、之後沒有撞擊聲；關掉視窗還是同一句
//     BU12 教學 k3 演到一半按 ⏸、c3 演到一半按 ?：動畫當場做完（兩張回原位、▼ 亮）、視窗開著的時候沒有撞擊聲；關掉還是同一步，再點才換步
//     BU13 教學 h3 撞到那一刻點一下：閃光與火花一起收掉（畫面上不留）
//     BU14 唱盤前 T6 第一撞起跑後被拆掉（回標題）：下一個畫面沒有閃光、沒有火花、沒有撞擊聲
import { launch, newPage, openTitle, Q, SIZES, record, results, sleep, jsClick, prologueToDuel, waitStep, walkTutorial, tapAt, noScroll, scrollOk, V9_DEFAULT, isTut12, tutNow, tutTap } from './e2e-lib.mjs';

const ONLY = (process.env.BUMP_ONLY || 'A,B,C,D,E').split(',').map(s => s.trim()).filter(Boolean);
const EDGE = { T3: [['pearl', 'hall']], T4: [['hall', 'heresy']], T5: [['heresy', 'pearl']], T6: [['pearl', 'hall'], ['hall', 'heresy'], ['heresy', 'pearl']] };
const EG = { T3: 'oc', T4: 'ch', T5: 'ho', T6: 'oc,ch,ho' };        // 演完亮的箭頭
const EG_OF = { pearl: 'oc', hall: 'ch', heresy: 'ho' };            // 剋人的是哪一張 → 現在撞的是哪一條
const TIERS = ['hall', 'pearl', 'heresy'];
const LEAD = 450;                 // 唱盤前：句子出現後等這麼久才起跑（A1b 2）
const ONE_INTRO = [860, 1560];    // 唱盤前一次：450＋720＋收尾，照理 1.2 秒上下（A1 是 140＋720＝0.9 秒上下、範圍 550–1250；起跑晚 310 ms，範圍跟著晚 310 ms）
const ONE_LESSON = [450, 1250];   // 教學七手一次：180＋720＋收尾，照理 0.93 秒上下（沒變）
const SEQ = [1810, 2760];         // 唱盤前 T6 三連撞：450＋680×3＋收尾，照理 2.6 秒上下（A1 是 1500–2450；同樣晚 310 ms）
const POSE = { rot: 4, scale: 0.94, dim: 0.55, gray: 0.6 };   // 被剋的那張留下來的樣子（A1b 3）
const short = v => JSON.stringify(v);

// ---- 頁面裡的取樣（每一格記一次）
const INIT = () => {
  const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
  const SC = s => [s ? s.scrollTop : 0, s ? s.scrollHeight - s.clientHeight : 0, scrollY, document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth];
  const flt = e => { const cs = getComputedStyle(e), f = cs.filter || '', b = /brightness\(([\d.]+)\)/.exec(f), g = /grayscale\(([\d.]+)\)/.exec(f); return [Math.min(b ? +b[1] : 1, +cs.opacity), g ? +g[1] : 0, b ? +b[1] : 1]; };   // [亮度（連透明度一起算、最多 1）, 去色, 亮度原值（亮起來會大於 1）]
  const tf = e => { const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(e).transform || ''); if (!m) return [0, 1]; const v = m[1].split(',').map(Number); return [Math.atan2(v[1], v[0]) * 180 / Math.PI, Math.hypot(v[0], v[1])]; };   // [歪幾度（順時針為正）, 縮放]
  const sheet = () => document.querySelector('.lb-sheet.tutintro');
  const introSnap = s => [...s.querySelectorAll('.lb-ct')].map(ct => {
    const cv = ct.querySelector('.lb-cv'), f = flt(cv), axl = ct.querySelector('.axl'), ab = axl && axl.querySelector('b');
    return { t: ct.getAttribute('data-tier'), r: R(cv), b: cv.getAttribute('data-bump') || '', br: f[0], gr: f[1], bb: f[2], a: tf(cv), st: (cv.getAttribute('style') || '') + (ct.getAttribute('style') || ''),
      hl: !!ab && getComputedStyle(ab).backgroundColor !== 'rgba(0, 0, 0, 0)', axh: axl ? axl.getBoundingClientRect().height : 0, axt: axl ? axl.textContent : '' };
  });
  const introFrame = (s, t) => ({ t, id: s.getAttribute('data-line'), cv: introSnap(s), nx: !!s.querySelector('.say .nx.on'), hits: document.querySelectorAll('#tutHits .tut-hit').length,
    eg: ['oc', 'ch', 'ho'].filter(e => { const g = s.querySelector('.tri3 [data-tut="tri-' + e + '"]'); return g && g.classList.contains('g'); }).join(','), sc: SC(s) });
  window.__introFrame = () => { const s = sheet(); return s ? introFrame(s, 0) : null; };
  // 唱盤前：o.click＝先點一下（換到下一句），接著逐格取樣到 ▼ 亮了 o.tail ms 之後（最多 o.max）；
  //         o.tapWhen＝演到一半（那一句出現滿 320 ms、而且有牌離開原位 5 px 以上；o.tapSeg＝等第幾段的剋人那張起跑）就在同一格裡點一下，馬上再量一次；
  //         o.openWhen＝同樣的時機改成開規則視窗（__lab.rules＝頂欄「?」開的那一個），下一格再量一次，之後再看 o.after ms
  window.__introWatch = o => new Promise(res => {
    const s = sheet(); if (!s) return res(null);
    const rest = introSnap(s), say = R(s.querySelector('.say')), id0 = s.getAttribute('data-line');
    const txt = [...s.querySelectorAll('.lb-ct .ar, .lb-ct .al, .lb-ct .axl, .lb-ct .gl')].map(R);   // 封套底下的字
    if (o.click) s.querySelector('.say').click();
    const t0 = performance.now(), frames = []; let onAt = null, tap = null, open = null, segs = [], lastAtt = '';
    (function f() {
      const s1 = sheet(); if (!s1) return res({ id0, rest, say, txt, frames, tap, open, gone: true, vw: innerWidth, vh: innerHeight });
      const t = performance.now() - t0, fr = introFrame(s1, t);
      frames.push(fr);
      const att = (fr.cv.find(c => c.b === 'att') || {}).t || ''; if (att && att !== lastAtt) segs.push(att); lastAtt = att || lastAtt;
      const mid = t >= 320 && segs.length >= (o.tapSeg || 1) && fr.cv.some((c, i) => Math.abs(c.r[0] - rest[i].r[0]) >= 5);
      if (o.tapWhen && !tap && mid) {
        const before = fr;
        s1.querySelector('.say').click();
        tap = { at: t, before, after: introFrame(s1, performance.now() - t0), leftover: s1.querySelectorAll('[data-bump]').length };
      }
      if (o.openWhen && open && !open.next) open.next = fr;
      if (o.openWhen && !open && mid) { window.__sfx.length = 0; window.__lab.rules(); open = { at: t, before: fr, next: null, modal: !!document.querySelector('.lb-modal') }; }
      if (open && t - open.at > (o.after || 900)) return res({ id0, rest, say, txt, frames, open, sfx: window.__sfx.map(x => x[1]), modalStill: !!document.querySelector('.lb-modal'), vw: innerWidth, vh: innerHeight });
      if (fr.nx && onAt == null) onAt = t; if (!fr.nx) onAt = null;
      if (!o.openWhen && ((onAt != null && t - onAt > (o.tail || 180)) || t > (o.max || 3500))) return res({ id0, rest, say, txt, frames, tap, vw: innerWidth, vh: innerHeight, leftover: s1.querySelectorAll('[data-bump]').length });
      if (o.openWhen && !open && t > (o.max || 3500)) return res({ id0, rest, say, txt, frames, open: null, vw: innerWidth, vh: innerHeight });
      requestAnimationFrame(f);
    })();
  });
  // 教學七手：這一步的兩張大封面逐格取樣。位置＝相對自己那一格（盤面自己在晃不算）；who＝各自底下那一行字；call＝結果框
  const q = n => document.querySelector('.dl [data-tut="' + n + '"]');
  const lessonEls = () => { const pe = q('slot-p'), ee = q('slot-e'); return { els: [pe.querySelector('.cvw'), ee.querySelector('.cvw')], refs: [pe, ee], names: ['p', 'e'] }; };
  const lessonFrame = (L, t) => {
    const d = window.DipLabTut.debug(), nx = document.querySelector('#tut .tut-bub .nx'), call = q('result'), fl = L.els.map(flt);
    return { t, shown: d.shown, mode: d.mode, bump: !!d.bump, nx: !!nx && getComputedStyle(nx).visibility === 'visible', r: L.els.map(R), ref: L.refs.map(R), b: L.els.map(e => e.getAttribute('data-bump') || ''), br: fl.map(x => x[0]), gr: fl.map(x => x[1]), a: L.els.map(tf),
      who: L.refs.map(sl => { const wv = sl.querySelector('.who'); return wv ? R(wv) : null; }), call: call ? R(call) : null,
      hits: document.querySelectorAll('#tutHits .tut-hit').length, blk: document.querySelectorAll('#tutHits .tut-hit.blk').length, sparks: document.querySelectorAll('.dlfx-spark').length, sc: SC(document.getElementById('app')) };
  };
  window.__lessonWatch = o => new Promise(res => {
    const L = lessonEls(), t0 = performance.now(), frames = []; let offAt = null, mid = null, segs = [], lastAtt = '';
    const bub = document.querySelector('#tut .tut-bub');
    (function f() {
      const t = performance.now() - t0, fr = lessonFrame(L, t);
      frames.push(fr);
      const ai = fr.b.indexOf('att'), att = ai >= 0 ? L.names[ai] : ''; if (att && att !== lastAtt) segs.push(att); lastAtt = att || lastAtt;
      // o.stopMid＝演到一半就停下來交回去（外面真的點一下）：這一步出現滿 340 ms、剋人的那張離開原位 3 px 以上
      if (o.stopMid && fr.bump && t >= 340 && segs.length >= 1 && fr.r.some((r, i) => Math.hypot(r[0] - fr.ref[i][0] - (frames[0].r[i][0] - frames[0].ref[i][0]), r[1] - fr.ref[i][1] - (frames[0].r[i][1] - frames[0].ref[i][1])) >= 3)) { mid = fr; return res({ frames, mid, names: L.names, bub: bub ? R(bub) : null, vw: innerWidth, vh: innerHeight }); }
      if (!fr.bump && offAt == null) offAt = t;
      if ((offAt != null && t - offAt > (o.tail || 200)) || t > (o.max || 3600)) return res({ frames, mid, names: L.names, bub: bub ? R(bub) : null, vw: innerWidth, vh: innerHeight, leftover: document.querySelectorAll('.dl [data-bump]').length });
      requestAnimationFrame(f);
    })();
  });
  window.__lessonNow = () => lessonFrame(lessonEls(), 0);
  // 不演的那一步（h4）：看 ms 毫秒，每一格記「有沒有在演、▼、相剋圖三顆圓的位置、亮的箭頭」
  window.__quietWatch = ms => new Promise(res => {
    const t0 = performance.now(), F = [];
    (function f() {
      const t = performance.now() - t0, d = window.DipLabTut.debug(), nx = document.querySelector('#tut .tut-bub .nx'), tri = q('tri');
      F.push({ t, shown: d.shown, bump: !!d.bump, nx: !!nx && getComputedStyle(nx).visibility === 'visible', attr: document.querySelectorAll('.dl [data-bump]').length, hits: document.querySelectorAll('#tutHits .tut-hit').length,
        nd: tri ? tri.querySelectorAll('.nd').length : -1, dots: tri ? [...tri.querySelectorAll('circle')].map(R) : [], ref: tri ? R(tri) : null,
        eg: ['oc', 'ch', 'ho'].filter(e => { const g = tri && tri.querySelector('[data-tut="tri-' + e + '"]'); return g && g.classList.contains('g'); }).join(',') });
      if (t < ms) requestAnimationFrame(f); else res(F);
    })();
  });
  // 聲音：把 fx.js 的 sfx 包一層，記下叫了哪一個（頁面載好之後叫 __hookSfx()）
  window.__sfx = [];
  window.__hookSfx = () => { const F = window.DipLabFx; if (!F || !F.sfx) return false; if (F.__wrapped) return true; const o = F.sfx; F.sfx = function (n) { window.__sfx.push([performance.now(), n]); return o.apply(this, arguments); }; F.__wrapped = true; return true; };
};

// ---- 算（Node 這邊）
const ctr = r => [r[0] + r[2] / 2, r[1] + r[3] / 2];
const dist = (a, b) => Math.hypot(ctr(a)[0] - ctr(b)[0], ctr(a)[1] - ctr(b)[1]);
const near = (a, b, e) => a.every((v, i) => Math.abs(v - b[i]) <= e);
const hit = (a, b) => a[0] < b[0] + b[2] - 0.5 && a[0] + a[2] > b[0] + 0.5 && a[1] < b[1] + b[3] - 0.5 && a[1] + a[3] > b[1] + 0.5;
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const ix = t => TIERS.indexOf(t);
// 正的、沒縮、沒暗、沒去色（a＝[歪幾度, 縮放]）
const homeAB = (a, br, gr) => Math.abs(a[0]) < 0.3 && Math.abs(a[1] - 1) < 0.005 && br > 0.98 && gr < 0.02;
const isHome = c => homeAB(c.a, c.br, c.gr);
// 唱盤前一句演完（或點一下收掉）之後該有的樣子：一條箭頭的句子＝被剋的那張停在 POSE、另外兩張回正；T6＝三張都回正。回傳問題清單
function introEnd(id, cv, rest, still) {
  const bad = [];
  if (EDGE[id].length === 1) {
    const [a, v] = EDGE[id][0], sign = rest[ix(a)].r[0] < rest[ix(v)].r[0] ? 1 : -1, c = cv[ix(v)];
    if (still) { if (Math.abs(c.a[0]) > 0.3 || Math.abs(c.a[1] - 1) > 0.005) bad.push(`減少動態：被剋的 ${v} 不該歪或縮（${r1(c.a[0])} 度、${r2(c.a[1])}）`); }
    else {
      if (Math.abs(c.a[0] - sign * POSE.rot) > 0.4) bad.push(`被剋的 ${v} 沒有停在歪 ${sign * POSE.rot} 度（現在 ${r1(c.a[0])} 度）`);
      if (Math.abs(c.a[1] - POSE.scale) > 0.01) bad.push(`被剋的 ${v} 沒有停在縮 ${POSE.scale}（現在 ${r2(c.a[1])}）`);
    }
    if (Math.abs(c.br - POSE.dim) > 0.03) bad.push(`被剋的 ${v} 沒有停在暗 ${POSE.dim}（現在 ${r2(c.br)}）`);
    if (Math.abs(c.gr - POSE.gray) > 0.05) bad.push(`被剋的 ${v} 沒有停在去色 ${POSE.gray}（現在 ${r2(c.gr)}）`);
    cv.forEach(c2 => { if (c2.t !== v && !isHome(c2)) bad.push(`${c2.t} 沒有回正（${r1(c2.a[0])} 度、縮 ${r2(c2.a[1])}、亮 ${r2(c2.br)}）`); });
  } else cv.forEach(c2 => { if (!isHome(c2)) bad.push(`${c2.t} 三撞演完沒有回正（${r1(c2.a[0])} 度、縮 ${r2(c2.a[1])}、亮 ${r2(c2.br)}）`); });
  cv.forEach((c2, i) => { if (!near(c2.r, rest[i].r, 1)) bad.push(`${c2.t} 沒回原位 ${short(c2.r.map(r1))}／${short(rest[i].r.map(r1))}`); });
  if (cv.some(c2 => c2.b)) bad.push('data-bump 沒收掉');
  if (cv.some(c2 => c2.st)) bad.push('元素上留了 inline style ' + short(cv.map(c2 => c2.st)));
  if (cv.some(c2 => c2.hl)) bad.push('屬性字的反白沒還原');
  return bad;
}

// 唱盤前一整段：回傳 [問題…] 與一行摘要
function judgeIntro(id, W, o = {}) {
  const bad = [], F = W.frames, rest = W.rest, last = F[F.length - 1], many = EDGE[id].length > 1;
  if (!F.length) return { bad: ['沒有取樣'], sum: '' };
  if (F.some(f => f.id !== id)) bad.push(`取樣中途換句了（${[...new Set(F.map(f => f.id))].join('→')}）`);
  // 箭頭：一條的句子從頭到尾就是那一條；T6 一次只亮現在撞的那一條，演完才三條全亮（A1b 4）
  const eg0 = many ? EG_OF[EDGE[id][0][0]] : EG[id];
  if (F[0].eg !== eg0) bad.push(`第一格亮的箭頭 ${F[0].eg || '無'}，要 ${eg0}`);
  if (many) {
    const wrong = F.find(f => { if (f.nx) return f.eg !== EG[id]; const a = (f.cv.find(c => c.b === 'att') || {}).t; return a ? f.eg !== EG_OF[a] : f.eg.split(',').filter(Boolean).length !== 1; });
    if (wrong) bad.push(`${Math.round(wrong.t)} ms 亮的箭頭是 ${wrong.eg || '無'}（${wrong.nx ? '演完要三條全亮' : '要只亮現在撞的那一條'}）`);
    if (last.eg !== EG[id]) bad.push(`演完亮的箭頭 ${last.eg || '無'}，要三條全亮`);
  } else if (F.some(f => f.eg !== EG[id])) bad.push('箭頭中途變了');
  const moved = (f, i) => Math.hypot(f.cv[i].r[0] - rest[i].r[0], f.cv[i].r[1] - rest[i].r[1]);
  const firstMove = (F.find(f => f.cv.some((c, i) => moved(f, i) > 0.5)) || {}).t;
  const nxOn = (() => { let at = null; for (const f of F) { if (f.nx && at == null) at = f.t; if (!f.nx) at = null; } return at; })();
  if (F[0].nx) bad.push('換句那一格 ▼ 就亮著');
  if (nxOn == null) bad.push('▼ 一直沒亮');
  if (!last.nx) bad.push('最後 ▼ 沒亮');
  // 動畫中（還有牌掛著 data-bump、或剋人的那張還沒回原位）▼ 不能亮
  const early = F.find(f => f.nx && (f.cv.some(c => c.b) || f.cv.some((c, i) => moved(f, i) > 1)));
  if (early) bad.push(`動畫還在演（${Math.round(early.t)} ms）▼ 就亮了`);
  // 沒捲動、沒出畫面、沒蓋到對白框、沒壓到封套底下的字（停住的樣子也算在內：最後幾格就是停住的時候）
  const sc = Math.max(...F.map(f => Math.max(...f.sc.map(Math.abs))));
  if (sc > 1) bad.push('有捲動 ' + sc);
  const out = F.find(f => f.cv.some(c => c.r[0] < -0.5 || c.r[1] < -0.5 || c.r[0] + c.r[2] > W.vw + 0.5 || c.r[1] + c.r[3] > W.vh + 0.5));
  if (out) bad.push(`牌出畫面（${Math.round(out.t)} ms ${short(out.cv.map(c => c.r.map(Math.round)))}）`);
  const cover = F.find(f => f.cv.some(c => hit(c.r, W.say)));
  if (cover) bad.push(`牌蓋到對白框（${Math.round(cover.t)} ms）`);
  const onTxt = F.find(f => f.cv.some(c => (W.txt || []).some(t => hit(c.r, t))));
  if (onTxt) bad.push(`牌壓到封套底下的字（${Math.round(onTxt.t)} ms）`);
  // 上一句留下來的痕跡：這一句出現 250 ms 之後（牌還沒起跑）三張都是正的（A1b 3：換句才回正）
  const calm = F.filter(f => f.t >= 250 && f.t <= LEAD - 20);
  if (!calm.length) bad.push('沒有取到起跑前的那幾格');
  const stale = calm.find(f => !f.cv.every(isHome));
  if (stale) bad.push(`換句 ${Math.round(stale.t)} ms 了，上一句的痕跡還在（${short(stale.cv.map(c => [c.t, r1(c.a[0]), r2(c.a[1]), r2(c.br)]))}）`);
  // 演完的樣子（留痕跡／回正）、屬性字還原、行高與字沒變
  introEnd(id, last.cv, rest, o.still).forEach(x => bad.push(x));
  if (last.hits) bad.push('閃光沒收掉');
  if (W.leftover) bad.push('data-bump 沒收掉');
  if (F.some(f => f.cv.some((c, i) => Math.abs(c.axh - rest[i].axh) > 0.05 || c.axt !== rest[i].axt))) bad.push('屬性那一行的行高或字變了');
  const segs = []; let cur = null;
  for (const f of F) { const a = (f.cv.find(c => c.b === 'att') || {}).t || '', v = (f.cv.find(c => c.b === 'vic') || {}).t || ''; if (a && (!cur || cur.a !== a)) { cur = { a, v, fr: [] }; segs.push(cur); } if (a && cur) cur.fr.push(f); if (!a) cur = null; }
  const sum = [];
  // 起跑：句子出現後 LEAD 才動（減少動態：剋人的那張開始變亮）
  const start = o.still ? (F.find(f => f.cv.some(c => c.b === 'att' && c.bb > 1.02)) || {}).t : firstMove;
  if (start == null) bad.push(o.still ? '剋人的那張沒有亮起來' : '牌沒動');
  else if (start < LEAD - 20) bad.push(`句子出現 ${Math.round(start)} ms 牌就動了（要等 ${LEAD} ms）`);
  else if (start > LEAD + 200) bad.push(`起跑太晚（${Math.round(start)} ms，要 ${LEAD} ms 上下）`);
  if (segs.length !== EDGE[id].length) bad.push(`撞了 ${segs.length} 次，要 ${EDGE[id].length} 次（${segs.map(s => s.a + '→' + s.v).join('、')}）`);
  EDGE[id].forEach(([a, v], k) => {
    const s = segs[k]; if (!s) return;
    if (s.a !== a || s.v !== v) return bad.push(`第 ${k + 1} 段是 ${s.a}→${s.v}，要 ${a}→${v}`);
    const third = TIERS.find(t => t !== a && t !== v);
    const dim = Math.min(...s.fr.map(f => f.cv[ix(v)].br)), gray = Math.max(...s.fr.map(f => f.cv[ix(v)].gr)), sc0 = Math.min(...s.fr.map(f => f.cv[ix(v)].a[1]));
    if (!(dim < 0.7)) bad.push(`${v} 被撞沒有暗下去（最暗 ${r1(dim)}）`);
    if (!(gray >= 0.5)) bad.push(`${v} 被撞沒有去色（最多 ${r1(gray)}）`);
    // 撞的那一段：兩格底下的屬性字反白、第三格沒有（A1b 6）
    const noHl = s.fr.find(f => !f.cv[ix(a)].hl || !f.cv[ix(v)].hl || f.cv[ix(third)].hl);
    if (noHl) bad.push(`${a}→${v} 撞的時候屬性字的反白不對（${Math.round(noHl.t)} ms ${short(noHl.cv.map(c => [c.t, c.hl]))}）`);
    if (o.still) {
      const mx = Math.max(...s.fr.map(f => Math.max(...f.cv.map((c, i) => moved(f, i)))));
      if (mx > 0.5) bad.push('減少動態還是有位移 ' + r1(mx));
      if (s.fr.some(f => f.cv.some(c => Math.abs(c.a[0]) > 0.3 || Math.abs(c.a[1] - 1) > 0.005))) bad.push('減少動態還是有歪或縮');
      sum.push(`${a}→${v} 只做亮暗（被剋的最暗 ${r1(dim)}、去色 ${r1(gray)}）`);
    } else {
      const d0 = dist(rest[ix(a)].r, rest[ix(v)].r), gap = d0 - (rest[ix(a)].r[2] + rest[ix(v)].r[2]) / 2;
      const dmin = Math.min(...s.fr.map(f => dist(f.cv[ix(a)].r, f.cv[ix(v)].r)));
      const vm = Math.max(...s.fr.map(f => moved(f, ix(v)))), tm = Math.max(...s.fr.map(f => moved(f, ix(third))));
      if (!(d0 - dmin >= Math.max(8, gap * 0.8))) bad.push(`${a} 沒有靠近 ${v}（起點相距 ${r1(d0)}、最近 ${r1(dmin)}、兩張的空隙 ${r1(gap)}）`);
      if (!(vm >= 2)) bad.push(`${v} 被撞沒有晃（${r1(vm)} px）`);
      if (!(sc0 <= 0.96)) bad.push(`${v} 被撞沒有縮（最小 ${r2(sc0)}）`);
      if (tm > 0.5) bad.push(`第三張 ${third} 也動了 ${r1(tm)}`);
      if (!s.fr.some(f => f.hits > 0)) bad.push(`${a}→${v} 沒有閃光`);
      sum.push(`${a}→${v} 靠近 ${r1(d0 - dmin)} px（空隙 ${r1(gap)}）、被撞的晃 ${r1(vm)} px 縮到 ${r2(sc0)} 暗到 ${r1(dim)} 去色 ${r1(gray)}`);
    }
  });
  if (o.still && F.some(f => f.hits)) bad.push('減少動態還是有閃光');
  if (nxOn != null) {
    if (!many && !(nxOn >= ONE_INTRO[0] && nxOn <= ONE_INTRO[1])) bad.push(`▼ 在 ${Math.round(nxOn)} ms 亮（要 ${ONE_INTRO[0]}–${ONE_INTRO[1]}）`);
    if (many && !(nxOn >= SEQ[0] && nxOn <= SEQ[1])) bad.push(`三連撞 ${Math.round(nxOn)} ms（要 ${SEQ[0]}–${SEQ[1]}）`);
  }
  if (!many) { const c = last.cv[ix(EDGE[id][0][1])]; sum.push(`演完被剋的停在 ${r1(c.a[0])} 度、縮 ${r2(c.a[1])}、暗 ${r2(c.br)}、去色 ${r2(c.gr)}`); }
  sum.push(`起跑 ${start == null ? '沒有' : Math.round(start) + ' ms'}；▼ ${nxOn == null ? '沒亮' : Math.round(nxOn) + ' ms 亮'}`);
  return { bad, sum: sum.join('；') };
}

// 教學七手一步（s.bump＝hit／bounce）
function judgeLesson(s, W, o = {}) {
  const bad = [], F = W.frames, last = F[F.length - 1], N = W.names, sum = [];
  if (!F.length) return { bad: ['沒有取樣'], sum: '' };
  const rel = (f, i) => [f.r[i][0] - f.ref[i][0], f.r[i][1] - f.ref[i][1], f.r[i][2], f.r[i][3]];
  const home = N.map((_, i) => rel(last, i));
  const off = (f, i) => Math.hypot(ctr(rel(f, i))[0] - ctr(home[i])[0], ctr(rel(f, i))[1] - ctr(home[i])[1]);
  if (F.some(f => f.shown !== s.id)) bad.push(`取樣中途換步了（${[...new Set(F.map(f => f.shown))].join('→')}）`);
  if (!F[0].bump) bad.push('這一步出現時牌撞牌沒有開始');
  N.forEach((n, i) => { if (!near(rel(F[0], i), home[i], 1)) bad.push(`${n} 起點跟終點不一樣 ${short(rel(F[0], i).map(r1))}／${short(home[i].map(r1))}`); });
  const early = F.find(f => f.nx && f.bump); if (early) bad.push(`動畫還在演（${Math.round(early.t)} ms）▼ 就亮了`);
  if (F[0].nx) bad.push('這一步一出現 ▼ 就亮著');
  if (!last.nx) bad.push('做完 ▼ 沒亮');
  if (last.bump) bad.push('一直沒演完');
  if (last.hits) bad.push('閃光沒收掉');
  if (W.leftover) bad.push('data-bump 沒收掉');
  // 教學七手不留痕跡：演完兩張都是正的
  N.forEach((n, i) => { if (!homeAB(last.a[i], last.br[i], last.gr[i])) bad.push(`${n} 演完沒有回正（${r1(last.a[i][0])} 度、縮 ${r2(last.a[i][1])}、亮 ${r2(last.br[i])}）`); });
  const sc = Math.max(...F.map(f => Math.max(...f.sc.map(Math.abs)))); if (sc > 1) bad.push('有捲動 ' + sc);
  const out = F.find(f => f.r.some(r => r[0] < -0.5 || r[1] < -0.5 || r[0] + r[2] > W.vw + 0.5 || r[1] + r[3] > W.vh + 0.5)); if (out) bad.push(`出畫面（${Math.round(out.t)} ms）`);
  if (W.bub) { const cov = F.find(f => f.r.some(r => hit(r, W.bub))); if (cov) bad.push(`蓋到老闆那句話（${Math.round(cov.t)} ms）`); }
  // 歪下來、放大的封面不壓到自己底下那一行字（A1b 8：量那一行的上緣；外框的下緣＝歪下來的角）
  let dip = -Infinity;
  F.forEach(f => N.forEach((n, i) => { if (f.who[i]) dip = Math.max(dip, f.r[i][1] + f.r[i][3] - f.who[i][1]); }));
  if (dip > 0.05) bad.push(`封面壓到底下那一行字的上緣 ${r2(dip)} px`);
  // 結果框、老闆那句話都不壓到那一行字（A1b 7：b3 那一行是「差 2 星」的答案）
  N.forEach((n, i) => { const wv = last.who[i]; if (!wv) return bad.push(`${n} 底下那一行字不見了`);
    if (last.call && hit(last.call, wv)) bad.push(`結果框壓到${n === 'p' ? '你' : '他'}底下那一行字`);
    if (W.bub && hit(W.bub, wv)) bad.push(`老闆那句話壓到${n === 'p' ? '你' : '他'}底下那一行字`);
    if (wv[0] < -0.5 || wv[0] + wv[2] > W.vw + 0.5) bad.push(`${n} 底下那一行字出畫面`); });
  const end = (F.find(f => !f.bump) || {}).t;
  const segs = []; let cur = null;
  for (const f of F) { const ai = f.b.indexOf('att'), vi = f.b.indexOf('vic'); const a = ai >= 0 ? N[ai] : ''; if (a && (!cur || cur.a !== a)) { cur = { a, v: vi >= 0 ? N[vi] : '', ai, vi, fr: [] }; segs.push(cur); } if (a && cur) cur.fr.push(f); if (!a) cur = null; }
  const mx = Math.max(...F.map(f => Math.max(...N.map((_, i) => off(f, i)))));
  const g = segs[0];
  if (segs.length !== 1 || !g || g.a !== 'p' || g.v !== 'e') bad.push(`不是「你那張撞他那張」一次（${segs.map(x => x.a + '→' + x.v).join('、') || '沒有'}）`);
  else if (o.still) {
    if (mx > 0.5) bad.push('減少動態還是有位移 ' + r1(mx));
    if (F.some(f => f.a.some(a => Math.abs(a[0]) > 0.3 || Math.abs(a[1] - 1) > 0.005))) bad.push('減少動態還是有歪或縮');
    if (F.some(f => f.hits)) bad.push('減少動態還是有閃光');
    // 只做亮暗：剋中＝被剋的那張暗下去、去色；戳不動＝你那張暗一下
    const i = s.bump === 'bounce' ? g.ai : g.vi, d = Math.min(...g.fr.map(f => f.br[i])), gy = Math.max(...g.fr.map(f => f.gr[i]));
    if (!(d < 0.7)) bad.push(`沒有暗下去（${r1(d)}）`);
    if (s.bump === 'hit' && !(gy >= 0.5)) bad.push(`被剋的那張沒有去色（${r1(gy)}）`);
    sum.push(`位移 ${r1(mx)} px、${g.a}→${g.v}（暗到 ${r1(d)}${s.bump === 'hit' ? '、去色 ' + r1(gy) : ''}）`);
  } else {
    // 兩張的距離用同一格的畫面位置算（盤面晃的時候兩張一起晃）
    const d0 = dist(last.r[g.ai], last.r[g.vi]), dmin = Math.min(...g.fr.map(f => dist(f.r[g.ai], f.r[g.vi]))), gap = d0 - (home[g.ai][2] + home[g.vi][2]) / 2;
    const vm = Math.max(...g.fr.map(f => off(f, g.vi))), vdim = Math.min(...g.fr.map(f => f.br[g.vi])), adim = Math.min(...g.fr.map(f => f.br[g.ai]));
    if (s.bump === 'bounce') {
      // 撞上去、彈回來（退到比原位還後面）、自己暗一下；對方一動也不動、沒有被扣的那種閃光
      const dmax = Math.max(...g.fr.map(f => dist(f.r[g.ai], f.r[g.vi])));
      if (!(d0 - dmin >= Math.max(5, gap * 0.6))) bad.push(`你那張沒有撞上去（${r1(d0)}→${r1(dmin)}）`);
      if (!(dmax - d0 >= 3)) bad.push(`你那張沒有彈回來（最遠只比原位多 ${r1(dmax - d0)} px）`);
      if (vm > 0.5) bad.push(`他那張動了 ${r1(vm)} px（戳不動＝對方不動）`);
      if (!(adim < 0.8)) bad.push(`你那張沒有暗一下（${r1(adim)}）`);
      if (!g.fr.some(f => f.blk > 0)) bad.push('沒有「擋住」的那一圈');
      sum.push(`你那張撞上去 ${r1(d0 - dmin)} px、彈回 ${r1(dmax - d0)} px、暗到 ${r1(adim)}；他那張位移 ${r1(vm)} px`);
    } else {
      const vsc = Math.min(...g.fr.map(f => f.a[g.vi][1])), vgr = Math.max(...g.fr.map(f => f.gr[g.vi]));
      if (!(d0 - dmin >= Math.max(6, gap * 0.8))) bad.push(`你那張沒有靠近他那張（${r1(d0)}→${r1(dmin)}、空隙 ${r1(gap)}）`);
      if (!(vm >= 2)) bad.push(`他那張被撞沒有晃（${r1(vm)} px）`);
      if (!(vdim < 0.7)) bad.push(`他那張被撞沒有暗下去（${r1(vdim)}）`);
      if (!(vsc <= 0.96)) bad.push(`他那張被撞沒有縮（最小 ${r2(vsc)}）`);
      if (!(vgr >= 0.5)) bad.push(`他那張被撞沒有去色（${r1(vgr)}）`);
      if (!g.fr.some(f => f.hits > 0)) bad.push('沒有閃光');
      sum.push(`你那張靠近 ${r1(d0 - dmin)} px（空隙 ${r1(gap)}）、他那張晃 ${r1(vm)} px 縮到 ${r2(vsc)} 暗到 ${r1(vdim)} 去色 ${r1(vgr)}`);
    }
  }
  if (!(end >= ONE_LESSON[0] && end <= ONE_LESSON[1])) bad.push(`演了 ${Math.round(end)} ms（要 ${ONE_LESSON[0]}–${ONE_LESSON[1]}）`);
  sum.push(`封面下緣離底下那行字 ${r2(-dip)} px；${end == null ? '沒演完' : Math.round(end) + ' ms 演完、▼ 亮'}`);
  return { bad, sum: sum.join('；') };
}
// 不演的那一步（h4）：沒有動畫、▼ 一出來就亮、三條箭頭都亮、相剋圖三顆圓不動、相剋圖是原本的樣子（沒有 .nd 包裝）
function judgeQuiet(id, F) {
  const bad = [];
  if (!F.length) return ['沒有取樣'];
  if (F.some(f => f.shown !== id)) bad.push(`取樣中途換步了（${[...new Set(F.map(f => f.shown))].join('→')}）`);
  if (F.some(f => f.bump)) bad.push('有在演牌撞牌');
  if (F.some(f => f.attr)) bad.push('有元素掛著 data-bump');
  if (F.some(f => f.hits)) bad.push('有閃光');
  const noNx = F.find(f => !f.nx); if (noNx) bad.push(`▼ 沒有馬上亮（${Math.round(noNx.t)} ms 還沒亮）`);
  if (F.some(f => f.nd !== 0)) bad.push('相剋圖的圓還包著 .nd（要還原成原本的樣子）');
  if (F.some(f => f.eg !== 'oc,ch,ho')) bad.push('三條箭頭沒有都亮（' + [...new Set(F.map(f => f.eg))].join('／') + '）');
  const d0 = F[0].dots, rel = f => f.dots.map(d => [d[0] - f.ref[0], d[1] - f.ref[1]]), r0 = rel(F[0]);
  if (d0.length !== 3) bad.push('相剋圖不是三顆圓（' + d0.length + '）');
  else if (F.some(f => rel(f).some((p, i) => Math.hypot(p[0] - r0[i][0], p[1] - r0[i][1]) > 0.5))) bad.push('相剋圖的圓動了');
  return bad;
}

const introId = page => page.evaluate(() => { const s = document.querySelector('.lb-sheet.tutintro'); return s ? s.getAttribute('data-line') : null; });
const introReady = (page, id, ms = 6000) => page.waitForFunction(id => { const s = document.querySelector('.lb-sheet.tutintro'); return !!s && s.getAttribute('data-line') === id && !!s.querySelector('.say .nx.on'); }, id, { timeout: ms }).then(() => true, () => false);
async function toIntroT2(page) {
  await openTitle(page, Q(''));
  await jsClick(page, '[data-a=push]');
  if (!(await prologueToDuel(page, 'tut', 'hall', { until: 'tutintro' }))) throw new Error('序章沒有走到唱盤前');
  if (!(await introReady(page, 'T1'))) throw new Error('唱盤前 T1 的 ▼ 沒亮（沒有動畫的句子要一出來就亮）');
  await sleep(320); await jsClick(page, '.lb-sheet.tutintro .say');
  if (!(await introReady(page, 'T2'))) throw new Error('唱盤前 T2 的 ▼ 沒亮');
  await sleep(320);
}
const lessonSteps = page => page.evaluate(() => window.DipLabTut._core.stepsFor(window.DipLabContent, window.__lab.run.ace).map(s => ({ id: s.id, kind: s.kind, point: s.point, bump: s.bump || null })));
const shownSay = (page, id, ms = 20000) => page.waitForFunction(id => { const t = window.DipLabTut.debug(); return t.shown === id && t.mode === 'say'; }, id, { timeout: ms });
const V12 = process.env.LAB_V9 === '1';       // 新牌桌＝v12 七手新劇本；沒有 v9＝舊牌桌、原本那 26 步
const AT = V12 ? { k3: 's2c', c3: 's3c', h3: 's4e', h4: 's4f', b3: 's6d' } : { k3: 'k3', c3: 'c3', h3: 'h3', h4: 'h4', b3: 'b3' };
const BUMPS = V12 ? 's2c s3c s4e s5d s6d s7i' : 'k3 c3 h3 b3';      // 教學七手帶牌撞牌的步驟（指相剋圖那一步不演：A1b 1）；s7i＝播完王牌那一手的結算（舊規則沒有這一步）
// 一步一步走：舊的照清單；v12 照畫面真的演到哪一步（有些步驟看台上有沒有那種標籤才出現），撞牌還在演就交出來
async function* lesson(page) {
  await page.waitForFunction(() => window.DipLabTut && window.DipLabTut.debug().active && !!(window.DipLabDuel.api() && document.querySelector('.dl')), null, { timeout: 20000 }).catch(() => {});   // prologueToDuel 回來時盤面可能還沒掛上
  const steps = await lessonSteps(page);
  if (!(await isTut12(page))) { yield* steps; return; }
  for (let last = null; ;) { const nw = await tutNow(page, last, 20000, { bump: true, settle: 0 }); if (nw.end) return; last = nw.id; yield Object.assign({}, steps.find(x => x.id === nw.id), { now: nw }); }
}
const stepTap = async (page, w, h, s) => { if (s.now) return tutTap(page, w, h, s.now); if (s.kind === 'say') return page.touchscreen.tap(w / 2, h - 30); return tapAt(page, 'dt:' + s.point); };

// ---- A：看完整段（still＝C：減少動態）
async function fullRun(browser, w, h, still) {
  const size = `${w}x${h}`, tag = still ? 'C' : 'A';
  const { ctx, page } = await newPage(browser, w, h);
  try {
    if (still) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(INIT);
    await toIntroT2(page);
    const N = still ? { T3: 'BU8', T4: 'BU8', T5: 'BU8', T6: 'BU8' } : { T3: 'BU1', T4: 'BU2', T5: 'BU3', T6: 'BU4' };
    for (const id of ['T3', 'T4', 'T5', 'T6']) {
      const W = await page.evaluate(() => window.__introWatch({ click: true, tail: 200, max: 4600 }));
      const J = W ? judgeIntro(id, W, { still }) : { bad: ['面板不見了'], sum: '' };
      const sc = await noScroll(page); if (!scrollOk(sc)) J.bad.push('整頁會捲 ' + short(sc));
      record(`${N[id]} ${tag} 唱盤前 ${id}`, size, !J.bad.length, `${J.bad.join('；') || 'ok'}；${J.sum}`);
      await sleep(320);   // 每句 280 ms 內的點不算
    }
    // 教學七手
    await jsClick(page, '.lb-sheet.tutintro .say');
    if (!(await prologueToDuel(page, 'tut', 'hall'))) throw new Error('沒有進到教學那一場');
    const n = still ? 'BU9' : 'BU5', seen = [];
    // 牌桌：LAB_V9 沒設／'0'＝舊牌桌；LAB_V9=1＝新牌桌（v9 Tutorial 段：教學搬到新牌桌，撞的是揭曉那兩張 .slot .cvw；dev/v9/build/NOTES-UI.md）
    //   prologueToDuel 回來時盤面可能還沒掛上（真人速度、唱盤前那條路）：先等 api() 與 .dl 出來再量，不然兩種模式都會量到 false
    await page.waitForFunction(() => !!(window.DipLabDuel.api() && document.querySelector('.dl')), null, { timeout: 15000 }).catch(() => {});
    const b9 = await page.evaluate(() => !!(window.DipLabDuel.api() && window.DipLabDuel.api().v9b)), want9 = !['0', 'off', 'false'].includes(String(V9_DEFAULT).toLowerCase());
    record(`${n} ${tag} 教學那一場的牌桌`, size, b9 === want9, `新牌桌 ${b9}（LAB_V9=${V9_DEFAULT}）`);
    for await (const s of lesson(page)) {
      if (s.bump) {
        await shownSay(page, s.id);
        const W = await page.evaluate(() => window.__lessonWatch({ tail: 220, max: 4200 }));
        const J = judgeLesson(s, W, { still });
        const sc = await noScroll(page); if (!scrollOk(sc)) J.bad.push('整頁會捲 ' + short(sc));
        record(`${n} ${tag} 教學 ${s.id}（${s.bump}）`, size, !J.bad.length, `${J.bad.join('；') || 'ok'}；${J.sum}`);
        seen.push(s.id);
      }
      if (s.id === AT.h4) {          // 指相剋圖那一步：不演（A1b 1）
        await shownSay(page, s.id);
        const F = await page.evaluate(() => window.__quietWatch(700)), bad = judgeQuiet(s.id, F);
        record(`${n} ${tag} 教學 ${s.id}（不演）`, size, !bad.length, `${bad.join('；') || 'ok'}；看了 ${Math.round(F[F.length - 1].t)} ms、${F.length} 格：沒有動畫、▼ 第一格就亮 ${F[0].nx}、亮的箭頭 ${F[0].eg}`);
      }
      await waitStep(page, s.id, 20000);
      await stepTap(page, w, h, s);
    }
    if (seen.join(' ') !== BUMPS) record(`${n} ${tag} 教學帶牌撞牌的步驟`, size, false, '走到的是 ' + seen.join(' ') + '，要 ' + BUMPS);
    if (page._errors.length) record(`${tag} console`, size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record(`${tag} 整趟`, size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ---- B：動畫演到一半點一下＝直接做完
async function tapRun(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await page.addInitScript(INIT);
    await toIntroT2(page);
    const order = ['T3', 'T4', 'T5', 'T6'];
    for (let i = 0; i < order.length; i++) {
      const id = order[i], bad = [];
      // T6：等到第二段（經典→硬蕊）起跑才點：三連撞整串一次做完
      const W = await page.evaluate(seg => window.__introWatch({ click: true, tapWhen: true, tapSeg: seg, tail: 150, max: 3900 }), id === 'T6' ? 2 : 1);
      const T = W && W.tap;
      if (!T) bad.push('沒等到「演到一半」');
      else {
        if (T.before.nx) bad.push('點之前 ▼ 就亮了');
        if (!T.before.cv.some(c => c.b)) bad.push('點之前沒有在演');
        if (!T.after.nx) bad.push('點下去那一格 ▼ 沒亮');
        if (T.after.id !== id) bad.push('點下去就換句了（' + T.after.id + '）');
        // 點下去那一格：剋人的那張回原位；一條箭頭的句子＝被剋的那張停在歪掉的樣子（留痕跡），T6＝三張都回正、三條箭頭全亮
        introEnd(id, T.after.cv, W.rest, false).forEach(x => bad.push('點下去那一格：' + x));
        if (T.after.eg !== EG[id]) bad.push(`點下去那一格亮的箭頭 ${T.after.eg || '無'}，要 ${EG[id]}`);
        if (T.after.hits || T.leftover) bad.push('點下去那一格閃光／data-bump 沒收掉');
        const lim = (id === 'T6' ? 1500 : 700) + (LEAD - 140); if (!(T.at < lim)) bad.push(`點的時候已經 ${Math.round(T.at)} ms（要在動畫中段）`);
        if (T.at < LEAD) bad.push(`點的時候才 ${Math.round(T.at)} ms：牌不該這麼早就動`);
      }
      // 這一趟開頭那一下（上一句做完之後再點的那一下）有換到這一句、上一句的痕跡收掉了；點完動畫那一下之後停在這一句、沒有自己換句
      if (W && W.frames[0].id !== id) bad.push(`上一句做完再點一下，到的是 ${W.frames[0].id}，要 ${id}`);
      const calm = W ? W.frames.filter(f => f.t >= 250 && f.t <= LEAD - 20) : [], stale = calm.find(f => !f.cv.every(isHome));
      if (W && !calm.length) bad.push('沒有取到起跑前的那幾格');
      if (stale) bad.push(`換句 ${Math.round(stale.t)} ms 了，上一句的痕跡還在`);
      const last = W && W.frames[W.frames.length - 1];
      if (last && last.id !== id) bad.push('點完自己換句了（' + last.id + '）');
      if (last && !last.nx) bad.push('最後 ▼ 沒亮');
      if (last) introEnd(id, last.cv, W.rest, false).forEach(x => bad.push('點完之後：' + x));
      const vc = T && EDGE[id].length === 1 ? T.after.cv[ix(EDGE[id][0][1])] : null;
      record(`BU6 B 唱盤前 ${id} 演到一半點一下`, size, !bad.length, `${bad.join('；') || 'ok'}；在 ${T ? Math.round(T.at) : '?'} ms 點（${T ? T.before.cv.filter(c => c.b).map(c => c.t + '＝' + c.b).join('、') : ''}）→ 同一格 ▼ ${T && T.after.nx}、還是 ${T && T.after.id}、${vc ? `被剋的停在 ${r1(vc.a[0])} 度縮 ${r2(vc.a[1])} 暗 ${r2(vc.br)}` : '三張回正、箭頭 ' + (T && T.after.eg)}；之後停在 ${last && last.id}`);
      await sleep(200);
    }
    // T6 做完再點一下＝面板收掉（不留東西）
    await jsClick(page, '.lb-sheet.tutintro .say'); await sleep(300);
    const gone = await introId(page), left = await page.evaluate(() => ({ attr: document.querySelectorAll('[data-bump]').length, hits: document.querySelectorAll('#tutHits .tut-hit').length }));
    record('BU6 B 唱盤前 T6 之後再點一下', size, gone == null && !left.attr && !left.hits, gone == null ? '面板收掉；留下的 ' + short(left) : '還在 ' + gone);
    if (!(await prologueToDuel(page, 'tut', 'hall'))) throw new Error('沒有進到教學那一場');
    for await (const s of lesson(page)) {
      if (s.bump) {
        await shownSay(page, s.id);
        const bad = [];
        const W = await page.evaluate(() => window.__lessonWatch({ stopMid: true, max: 3000 }));
        if (!W.mid) bad.push('沒等到「演到一半」');
        else { if (W.mid.nx) bad.push('點之前 ▼ 就亮了'); if (!W.mid.bump) bad.push('點之前沒有在演'); }
        await page.touchscreen.tap(w / 2, h - 30);
        const after = await page.evaluate(() => window.__lessonNow());
        const f0 = W.frames[0], home = W.names.map((_, k) => [f0.r[k][0] - f0.ref[k][0], f0.r[k][1] - f0.ref[k][1]]);
        if (after.bump) bad.push('點一下之後還在演');
        if (!after.nx) bad.push('點一下之後 ▼ 沒亮');
        if (after.shown !== s.id) bad.push('點一下就換步了（' + after.shown + '）');
        W.names.forEach((n, k) => { const d = Math.hypot(after.r[k][0] - after.ref[k][0] - home[k][0], after.r[k][1] - after.ref[k][1] - home[k][1]); if (d > 1) bad.push(`${n} 沒回原位（差 ${r1(d)} px）`);
          if (!homeAB(after.a[k], after.br[k], after.gr[k])) bad.push(`${n} 沒有回正（教學七手不留痕跡；${r1(after.a[k][0])} 度、縮 ${r2(after.a[k][1])}、亮 ${r2(after.br[k])}）`); });
        if (after.hits) bad.push('閃光沒收掉');
        const lim = 800; if (W.mid && !(W.mid.t < lim)) bad.push(`點的時候已經 ${Math.round(W.mid.t)} ms（要在動畫中段）`);
        // 隔 450 ms 以上再點（連點中的一下在結算那句要等滿 1 秒才算，RV11-4）：換下一步
        await sleep(480);
        const still = await page.evaluate(() => { const t = window.DipLabTut.debug(); return t.shown; });
        if (still !== s.id) bad.push('沒再點就自己換步了（' + still + '）');
        await page.touchscreen.tap(w / 2, h - 30);
        const moved = await page.waitForFunction(id => { const t = window.DipLabTut.debug(); return t.shown !== id || t.step !== id; }, s.id, { timeout: 3000 }).then(() => true, () => false);
        if (!moved) bad.push('再點一下沒有換步');
        const nxt = await page.evaluate(() => { const t = window.DipLabTut.debug(); return t.step + '／' + t.shown; });
        record(`BU7 B 教學 ${s.id}（${s.bump}）演到一半點一下`, size, !bad.length, `${bad.join('；') || 'ok'}；在 ${W.mid ? Math.round(W.mid.t) : '?'} ms 點 → 演完 ${!after.bump}、▼ ${after.nx}、還是 ${after.shown}；再點 → 換步 ${moved}（${nxt}）`);
        if (s.id === AT.b3) break;
        continue;
      }
      await waitStep(page, s.id, 20000);
      if (s.id === AT.h4) {          // 不演（A1b 1）：沒有動畫要先收，點一下就換步
        const pre = await page.evaluate(() => { const t = window.DipLabTut.debug(), nx = document.querySelector('#tut .tut-bub .nx'); return { bump: !!t.bump, nx: !!nx && getComputedStyle(nx).visibility === 'visible' }; });
        await page.touchscreen.tap(w / 2, h - 30);
        const moved = await page.waitForFunction(id => { const t = window.DipLabTut.debug(); return t.shown !== id || t.step !== id; }, s.id, { timeout: 3000 }).then(() => true, () => false);
        record('BU7 B 教學 ' + s.id + '（不演）點一下就換步', size, !pre.bump && pre.nx && moved, `點之前 在演 ${pre.bump}、▼ ${pre.nx}；點一下 → 換步 ${moved}`);
        continue;
      }
      await stepTap(page, w, h, s);
    }
    if (page._errors.length) record('B console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('B 整趟', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ---- D：?fast=1 不卡住
async function fastRun(browser, w, h) {
  const size = `${w}x${h}`;
  const { ctx, page } = await newPage(browser, w, h);
  try {
    await page.addInitScript(INIT);
    await openTitle(page, Q('&fast=1'));
    await jsClick(page, '[data-a=push]');
    if (!(await prologueToDuel(page, 'tut', 'hall', { until: 'tutintro' }))) throw new Error('序章沒有走到唱盤前');
    // 不點：六句自己走完、面板自己收掉。每一格順便看：沒有掛 data-bump 的牌如果歪著或暗著，只能是「這一句被剋的那張」（留痕跡）或剛換句 150 ms 內（上一句的痕跡正在回正）
    const G = await page.evaluate(() => new Promise(res => {
      const t0 = performance.now(), ids = [], bumped = {}, posed = {}, stray = [], VIC = { T3: 'hall', T4: 'heresy', T5: 'pearl' }; let lineAt = 0;
      (function f() {
        const s = document.querySelector('.lb-sheet.tutintro'), t = performance.now() - t0;
        if (!s) return res({ ids, bumped, posed, stray, ms: t, hits: document.querySelectorAll('#tutHits .tut-hit').length, attr: document.querySelectorAll('[data-bump]').length });
        const id = s.getAttribute('data-line'); if (id && ids[ids.length - 1] !== id) { ids.push(id); lineAt = t; }
        if (s.querySelector('[data-bump="att"]')) bumped[id] = 1;
        (window.__introFrame() || { cv: [] }).cv.forEach(c => {
          if (c.b) return;
          const off = Math.abs(c.a[0]) > 0.3 || Math.abs(c.a[1] - 1) > 0.005 || c.br < 0.98 || c.gr > 0.02; if (!off) return;
          if (VIC[id] === c.t) { posed[id] = 1; return; }
          if (t - lineAt > 150) stray.push([id, c.t, Math.round(t - lineAt)]);
        });
        if (t > 15000) return res({ ids, bumped, posed, stray, ms: t, stuck: true });
        requestAnimationFrame(f);
      })();
    }));
    const bad = [];
    if (G.stuck) bad.push('15 秒還沒收掉（卡住）');
    if (G.ids.join(' ').replace(/^T1 /, '') !== 'T2 T3 T4 T5 T6' && G.ids.join(' ') !== 'T1 T2 T3 T4 T5 T6') bad.push('走過的句子 ' + G.ids.join(' '));
    if (G.hits) bad.push('面板收掉後閃光還在');
    if (G.attr) bad.push('面板收掉後還有 data-bump');
    if (G.stray && G.stray.length) bad.push('換句之後上一句的痕跡沒收掉 ' + short(G.stray.slice(0, 4)));
    if (!(await prologueToDuel(page, 'tut', 'hall'))) bad.push('沒有進到教學那一場');
    let walked = null;
    if (!bad.length) { walked = await walkTutorial(page, w, h); if (!walked || !walked.hands || walked.hands.length < 3) bad.push('教學七手沒有照步驟走完 ' + short(walked && walked.log)); if (walked && walked.log && walked.log.length) bad.push('教學點錯紀錄 ' + short(walked.log)); }
    const fin = await page.evaluate(() => ({ left: document.querySelectorAll('[data-bump]').length, hits: document.querySelectorAll('#tutHits .tut-hit').length }));
    if (fin.left || fin.hits) bad.push('收尾還有 data-bump／閃光 ' + short(fin));
    if (page._errors.length) bad.push('console ' + page._errors.slice(0, 2).join(' | '));
    record('BU10 D ?fast=1 不卡住', size, !bad.length, `${bad.join('；') || 'ok'}；唱盤前不點 ${Math.round(G.ms)} ms 自己走完（${G.ids.join(' ')}；有撞的句子 ${Object.keys(G.bumped).join(' ') || '無'}；留過痕跡的句子 ${Object.keys(G.posed || {}).join(' ') || '無'}）；教學 ${walked ? walked.hands.length + ' 手走完' : '沒走'}`);
  } catch (e) { record('D 整趟', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

// ---- E：開視窗＝當場做完、不出聲（A1b 9）；撞到那一刻點一下火花一起收（A1b 11）；面板被拆掉不冒閃光（A1b 10）
const LOUD = ['slam', 'mirror'];       // 牌撞牌的兩種聲音（撞到／戳不動）
async function calmRun(browser, w, h) {
  const size = `${w}x${h}`;
  let { ctx, page } = await newPage(browser, w, h);
  try {
    await page.addInitScript(INIT);
    await toIntroT2(page);
    if (!(await page.evaluate(() => window.__hookSfx()))) throw new Error('包不到 fx.js 的 sfx');
    // BU11 唱盤前 T3 演到一半開規則視窗
    {
      const W = await page.evaluate(() => window.__introWatch({ click: true, openWhen: true, after: 900, max: 3500 })), bad = [], O = W && W.open;
      if (!O) bad.push('沒等到「演到一半」');
      else {
        if (!O.modal) bad.push('視窗沒開');
        if (!O.before.cv.some(c => c.b)) bad.push('開之前沒有在演');
        if (O.before.nx) bad.push('開之前 ▼ 就亮了');
        if (!O.next) bad.push('沒取到開視窗後的下一格');
        else { if (!O.next.nx) bad.push('開視窗後下一格 ▼ 沒亮'); if (O.next.hits) bad.push('開視窗後還有閃光'); if (O.next.id !== 'T3') bad.push('開視窗就換句了'); introEnd('T3', O.next.cv, W.rest, false).forEach(x => bad.push('開視窗後下一格：' + x)); }
        const loud = (W.sfx || []).filter(n => LOUD.includes(n)); if (loud.length) bad.push('視窗開著的時候還有撞擊聲 ' + loud.join(','));
        if (!W.modalStill) bad.push('視窗自己關了');
        if (W.frames.slice(-1)[0].id !== 'T3') bad.push('視窗開著的時候自己換句了');
      }
      await jsClick(page, '.lb-modal [data-x]'); await sleep(200);
      const st = await page.evaluate(() => ({ modal: !!document.querySelector('.lb-modal'), f: window.__introFrame() }));
      if (st.modal) bad.push('視窗關不掉');
      if (!st.f || st.f.id !== 'T3' || !st.f.nx) bad.push('關掉視窗之後不是停在 T3、▼ 亮著');
      record('BU11 E 唱盤前 T3 演到一半開規則視窗', size, !bad.length, `${bad.join('；') || 'ok'}；在 ${O ? Math.round(O.at) : '?'} ms 開 → 下一格 ▼ ${O && O.next && O.next.nx}、被剋的停在 ${O && O.next ? r1(O.next.cv[0].a[0]) + ' 度' : '?'}；之後 ${W && W.sfx ? '聲音 ' + (W.sfx.join(',') || '無') : ''}`);
    }
    // 走完唱盤前、進教學
    for (const id of ['T4', 'T5', 'T6']) { await sleep(320); await jsClick(page, '.lb-sheet.tutintro .say'); if (!(await introReady(page, id))) throw new Error(id + ' 的 ▼ 沒亮'); }
    await sleep(320); await jsClick(page, '.lb-sheet.tutintro .say');
    if (!(await prologueToDuel(page, 'tut', 'hall'))) throw new Error('沒有進到教學那一場');
    const MODAL = { [AT.k3]: ['#top [data-a="pause"]', '.lb-modal [data-a="resume"]', '⏸'], [AT.c3]: ['#top [data-a="help"]', '.lb-modal [data-x]', '?'] };
    for await (const s of lesson(page)) {
      if (MODAL[s.id]) {          // BU12 演到一半按 ⏸／?
        const [openSel, closeSel, nm] = MODAL[s.id], bad = [];
        await shownSay(page, s.id);
        const W = await page.evaluate(() => window.__lessonWatch({ stopMid: true, max: 3000 }));
        if (!W.mid) bad.push('沒等到「演到一半」');
        const f0 = W.frames[0], home = W.names.map((_, k) => [f0.r[k][0] - f0.ref[k][0], f0.r[k][1] - f0.ref[k][1]]);
        const st = await page.evaluate(sel => { window.__sfx.length = 0; const b = document.querySelector(sel); if (b) b.click(); return { btn: !!b, modal: !!document.querySelector('.lb-modal'), now: window.__lessonNow() }; }, openSel);
        if (!st.btn) bad.push('頂欄沒有 ' + nm); if (!st.modal) bad.push(nm + ' 視窗沒開');
        if (st.now.bump) bad.push('視窗開了還在演');
        if (st.now.hits || st.now.sparks) bad.push('視窗開了還有閃光／火花 ' + st.now.hits + '／' + st.now.sparks);
        if (st.now.b.some(Boolean)) bad.push('視窗開了 data-bump 還在');
        W.names.forEach((n, k) => { const d = Math.hypot(st.now.r[k][0] - st.now.ref[k][0] - home[k][0], st.now.r[k][1] - st.now.ref[k][1] - home[k][1]); if (d > 1) bad.push(`${n} 沒回原位（差 ${r1(d)} px）`); if (!homeAB(st.now.a[k], st.now.br[k], st.now.gr[k])) bad.push(`${n} 沒有回正`); });
        await sleep(900);
        const mid = await page.evaluate(() => ({ sfx: window.__sfx.map(x => x[1]), modal: !!document.querySelector('.lb-modal'), now: window.__lessonNow() }));
        const loud = mid.sfx.filter(n => LOUD.includes(n)); if (loud.length) bad.push('視窗開著的時候還有撞擊聲 ' + loud.join(','));
        if (!mid.modal) bad.push('視窗自己關了'); if (mid.now.shown !== s.id) bad.push('視窗開著的時候換步了（' + mid.now.shown + '）'); if (mid.now.hits) bad.push('視窗開著的時候冒出閃光');
        await jsClick(page, closeSel); await sleep(250);
        const back = await page.evaluate(() => ({ modal: !!document.querySelector('.lb-modal'), now: window.__lessonNow() }));
        if (back.modal) bad.push('視窗關不掉'); if (back.now.shown !== s.id) bad.push('關掉視窗之後不是同一步（' + back.now.shown + '）'); if (!back.now.nx) bad.push('關掉視窗之後 ▼ 沒亮'); if (back.now.bump) bad.push('關掉視窗之後又演了一次');
        await sleep(300);
        await page.touchscreen.tap(w / 2, h - 30);
        const moved = await page.waitForFunction(id => { const t = window.DipLabTut.debug(); return t.shown !== id || t.step !== id; }, s.id, { timeout: 3000 }).then(() => true, () => false);
        if (!moved) bad.push('關掉視窗之後點一下沒有換步');
        record(`BU12 E 教學 ${s.id} 演到一半按 ${nm}`, size, !bad.length, `${bad.join('；') || 'ok'}；在 ${W.mid ? Math.round(W.mid.t) : '?'} ms 按 → 當場演完 ${!st.now.bump}、兩張回原位；視窗開著 0.9 秒的聲音 ${mid.sfx.join(',') || '無'}；關掉 → 還是 ${back.now.shown}、▼ ${back.now.nx}；再點 → 換步 ${moved}`);
        continue;
      }
      if (s.id === AT.h3) {        // BU13 撞到那一刻點一下：閃光與火花一起收
        const bad = [];
        await shownSay(page, s.id);
        const seen = await page.waitForFunction(() => document.querySelectorAll('#tutHits .tut-hit').length > 0, null, { timeout: 4000, polling: 'raf' }).then(() => true, () => false);
        if (!seen) bad.push('沒等到撞到那一刻');
        const pre = await page.evaluate(() => window.__lessonNow());
        await page.touchscreen.tap(w / 2, h - 30);
        const post = await page.evaluate(() => window.__lessonNow());
        if (!pre.bump) bad.push('點之前已經演完了（沒測到）');
        if (!(pre.sparks > 0)) bad.push('點之前畫面上沒有火花（沒測到）');
        if (post.bump) bad.push('點一下之後還在演');
        if (post.hits) bad.push('點一下之後閃光還在 ' + post.hits);
        if (post.sparks) bad.push('點一下之後火花還在 ' + post.sparks);
        if (post.shown !== s.id) bad.push('點一下就換步了');
        record('BU13 E 教學 ' + s.id + ' 撞到那一刻點一下', size, !bad.length, `${bad.join('；') || 'ok'}；點之前 閃光 ${pre.hits}、火花 ${pre.sparks}；點之後 閃光 ${post.hits}、火花 ${post.sparks}`);
        await sleep(480); await page.touchscreen.tap(w / 2, h - 30);
        await page.waitForFunction(id => { const t = window.DipLabTut.debug(); return t.shown !== id || t.step !== id; }, s.id, { timeout: 3000 }).catch(() => {});
        break;
      }
      await waitStep(page, s.id, 20000);
      await stepTap(page, w, h, s);
    }
    if (page._errors.length) record('E console', size, false, page._errors.slice(0, 3).join(' | '));
  } catch (e) { record('E 整趟', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
  // BU14 唱盤前 T6 第一撞起跑後、撞到之前，面板被拆掉（回標題）
  ({ ctx, page } = await newPage(browser, w, h));
  try {
    await page.addInitScript(INIT);
    await toIntroT2(page);
    if (!(await page.evaluate(() => window.__hookSfx()))) throw new Error('包不到 fx.js 的 sfx');
    for (const id of ['T3', 'T4', 'T5']) { await jsClick(page, '.lb-sheet.tutintro .say'); if (!(await introReady(page, id))) throw new Error(id + ' 的 ▼ 沒亮'); await sleep(320); }
    const R = await page.evaluate(() => new Promise(res => {
      const s = document.querySelector('.lb-sheet.tutintro'), rest = [...s.querySelectorAll('.lb-cv')].map(e => e.getBoundingClientRect().left);
      s.querySelector('.say').click();     // → T6
      const t0 = performance.now(); let left = null, hits = 0, sparks = 0, attr = 0;
      (function f() {
        const t = performance.now() - t0, s1 = document.querySelector('.lb-sheet.tutintro');
        if (left == null && s1 && [...s1.querySelectorAll('.lb-cv')].some((e, i) => Math.abs(e.getBoundingClientRect().left - rest[i]) >= 3)) { window.__sfx.length = 0; window.__lab.go('title'); left = t; }
        if (left != null) { hits = Math.max(hits, document.querySelectorAll('#tutHits .tut-hit').length); sparks = Math.max(sparks, document.querySelectorAll('.dlfx-spark').length); attr = Math.max(attr, document.querySelectorAll('[data-bump]').length); }
        if (t > 4000 || (left != null && t - left > 1800)) return res({ left, hits, sparks, attr, sfx: window.__sfx.map(x => x[1]), screen: window.__lab.screen(), sheet: !!document.querySelector('.lb-sheet.tutintro') });
        requestAnimationFrame(f);
      })();
    }));
    const bad = [];
    if (R.left == null) bad.push('沒等到牌起跑');
    else if (R.left > 450 + 240) bad.push(`拆掉的時候已經 ${Math.round(R.left)} ms（要在撞到之前）`);
    if (R.screen !== 'title') bad.push('沒有回到標題（' + R.screen + '）');
    if (R.hits) bad.push('別的畫面上冒出閃光 ' + R.hits);
    if (R.sparks) bad.push('別的畫面上冒出火花 ' + R.sparks);
    const loud = R.sfx.filter(n => LOUD.includes(n)); if (loud.length) bad.push('別的畫面上響了撞擊聲 ' + loud.join(','));
    if (page._errors.length) bad.push('console ' + page._errors.slice(0, 2).join(' | '));
    record('BU14 E 唱盤前 T6 起跑後面板被拆掉', size, !bad.length, `${bad.join('；') || 'ok'}；${R.left == null ? '' : Math.round(R.left) + ' ms 回標題'} → 之後 1.8 秒 閃光 ${R.hits}、火花 ${R.sparks}、聲音 ${R.sfx.join(',') || '無'}`);
  } catch (e) { record('E 拆掉那一趟', size, false, 'error ' + (e && e.message)); }
  await ctx.close();
}

const browser = await launch();
try {
  for (const [w, h] of SIZES) {
    if (ONLY.includes('A')) await fullRun(browser, w, h, false);
    if (ONLY.includes('B')) await tapRun(browser, w, h);
    if (ONLY.includes('C')) await fullRun(browser, w, h, true);
    if (ONLY.includes('D')) await fastRun(browser, w, h);
    if (ONLY.includes('E')) await calmRun(browser, w, h);
  }
} finally { await browser.close(); }
const fails = results.filter(r => !r.ok).length;
console.log('\n' + (results.length - fails) + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
