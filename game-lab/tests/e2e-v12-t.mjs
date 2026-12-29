// tests/e2e-v12-t.mjs — v12 教學七手在瀏覽器裡：看得到、講得對、點錯有回應、不空等、跳過、重看（dev/v12 T 線 T-1～T-7、T-9）
// 跑法：LAB_BASE=http://localhost:8801 V12T=walk LAB_TIER=pearl LAB_SIZES=375x548 node tests/e2e-v12-t.mjs
//   一段一段跑，每段 ≤110 秒（預設只跑 walk 的經典流 390×664）：
//   V12T=walk   照手指走完七手（真人速度；一個尺寸一派約 35 秒）。LAB_TIER＝hall／pearl／heresy；V12T_FREE＝自己挑的那一步挑第幾張「剋他」（0 起算）；V12T_PICKS=ooh＝特價區那三張挑哪幾種（c 經典、o 冷門、h 硬蕊；沒給＝種好的那一份）；
//               替身那兩句：LAB_TIER=heresy V12T_PICKS=ooh（沒挑經典 → 第 4 手 s4b 框相剋圖）、LAB_TIER=pearl V12T_PICKS=ooo V12T_FREE=2（第 7 手挑到只差 1 星那張 → s7k）；V12T_SHOT=<資料夾>＝每一步存一張圖
//   V12T=wrong  點錯：背景、還沒教的「剋他」、王牌、被剋、比星、打開後底下那排、第二次還是錯與 6 秒沒動伸手指（約 60 秒）。LAB_TIER=pearl V12T_PICKS=ooh＝多一張星數少的「剋他」（只收大的那張，點小的回為什麼）
//   V12T=skip   跳過教學：聲望直接換成 10／10（不演成被扣）、標籤全開、老闆一句不擋手、重新整理還在（約 45 秒）
//   V12T=direct 選單第一個選項底下那行小字；直接選「手伸進袋子」那場的第 1、2 手老闆各一句（約 70 秒；走真的序章）
//   V12T=replay 重看：從老闆 T1–T6 開始；講到一半、打到一半按「結束重看」都回得去、存檔不動（約 50 秒）
//   V12T=rules  五種尺寸：對決中的「?」規則卡多一行「想重看教學」、平常那一頁沒有、都不捲（約 90 秒；LAB_SIZES 可以拆）
// 進教學的方法：walk／wrong／skip 用種好的序章存檔直接接進教學那一場（標題「繼續試煉」；跟「教學打到一半重新整理」同一條路），真的序章那條路在 e2e-v9tut、e2e-bump、direct
//   W1 每一步都演得到、照順序、台上走的是新劇本；最後他歸零、六張小卡學到
//   W2 老闆的泡泡：字不切、≤2 行、最後一行不會只剩一兩個字、整個在畫面裡
//   W3 泡泡、「學會了」小卡不蓋：要點的東西、出這張、他那一排封套與他那句話、台上的標籤、星數那一行、結果框、正在講的那一條聲望（點掉那一句之後小卡縮成一小條飛去「?」，路上那 0.3 秒不算）
//   W4 結算那幾步：兩張封面、兩行星數、結果框、被扣的那條聲望都在亮的地方；老闆唸到的數字畫面上看得到
//   W5 標籤一手多教一個：台上只看得到教過的那幾種；老闆說『…』的那一種那一手看得到
//   W6 沒有空等：上一下點完 → 下一步可以點，沒有演出的 ≤0.35 秒（扣掉機器卡住的格子）；換手那一句 ≤0.65；出手→揭曉→撞完、播王牌的 ≤2.6（異端流最後一手多一段「他唬你」的翻開，≤3.0）；整段比改版前短（32.5 秒）
//   W7 整段不捲、沒有錯誤
//   W8 手指：指尖在要點的那一塊裡面、手沒壓到那一塊上寫的字（黑鈕的「剋他／難剋」、王牌底下的「補回 3」）
import fs from 'fs';
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, openTitle, tapAt, hitPoint, noScroll, scrollOk, prologueToDuel, seedRun, waitScreen, tutNow, tutTap, tutWins, passTutIntro } from './e2e-lib.mjs';

const J = x => JSON.stringify(x), PART = process.env.V12T || 'walk', TIER = process.env.LAB_TIER || 'hall', SHOT = process.env.V12T_SHOT || '', FREE = +(process.env.V12T_FREE || 0), PICKS = process.env.V12T_PICKS || '';
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));
const sizes = process.env.LAB_SIZES ? SIZES : PART === 'rules' ? [[390, 664], [375, 548], [430, 932], [360, 640], [393, 671]] : [[390, 664]];
const BEFORE = { hall: 32460, pearl: 32690, heresy: 32970 };      // 改版前（v142）同一種點法、390×664 的總時間（毫秒）
const WORDS = [['平手'], ['平手', '剋'], ['平手', '剋'], ['平手', '剋', '被剋'], ['平手', '剋', '被剋'], ['平手', '剋', '被剋', '難剋'], ['平手', '剋', '被剋', '難剋']];
if (SHOT) fs.mkdirSync(SHOT, { recursive: true });

// 進教學那一場（種好的序章存檔）
const enterTut = async (page, tier, q = '') => {
  await openTitle(page, Q(q)); await seedRun(page, { v7: '1', v9: '1', ace: tier, prologue: true, tut: true, tutorialDone: false, autoNext: false, ownAces: [tier], seedKey: '20261106' });
  // 特價區那三張換成指定的幾種（背包＝老闆送的五張＋挑的三張）
  if (PICKS) await page.evaluate(k => { const E = window.DipLabEngine, C = window.DipLabContent, s = JSON.parse(localStorage.getItem('dipGameLab_v1')), got = []; for (const x of k) { const id = C.bargain.pool.find(i => E.bargainLane(C.cards[i]) === x && !got.includes(i)); if (!id) throw new Error('特價區沒有這一種 ' + x); got.push(id); } s.run.bag = s.run.bag.slice(0, 5).concat(got); localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, PICKS);
  await openTitle(page, Q(q)); await jsClick(page, '[data-a=cont]'); await passTutIntro(page); await page.waitForFunction(() => window.DipLabTut && window.DipLabTut.debug().active && window.DipLabDuel.api(), null, { timeout: 20000 }); };

// 頁面裡：這一步老闆的泡泡、小卡、亮的洞、台上的東西在哪裡
const probe = page => page.evaluate(() => {
  const q = x => document.querySelector(x), qa = x => [...document.querySelectorAll(x)];
  const R = e => { if (!e) return null; const b = e.getBoundingClientRect(), cs = getComputedStyle(e); return b.width > 1 && b.height > 1 && cs.visibility !== 'hidden' && +cs.opacity > 0.05 ? [b.left, b.top, b.right, b.bottom].map(v => Math.round(v * 10) / 10) : null; };
  const U = l => { l = l.filter(Boolean); return l.length ? [Math.min(...l.map(r => r[0])), Math.min(...l.map(r => r[1])), Math.max(...l.map(r => r[2])), Math.max(...l.map(r => r[3]))] : null; };
  const T = window.DipLabTut.debug(), A = window.DipLabDuel.api(), D = A.duel(), bub = q('#tut .tut-bub');
  // 泡泡裡的字分成幾行（照每一個字的位置）
  const tx = bub && !bub.hidden ? bub.querySelector('.tx') || bub : null, lines = [];
  if (tx) { const w = document.createTreeWalker(tx, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) for (let i = 0; i < n.data.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width) continue; const L = lines.find(l => Math.abs(l.y - b.top) < 5); if (L) L.t += n.data[i]; else lines.push({ y: b.top, t: n.data[i] }); } }
  const pe = q('.dl [data-tut="slot-p"]'), ee = q('.dl [data-tut="slot-e"]'), pt = T.point ? window.DipLabDuel.el(T.point) : null, tiles = qa('.dl .tile:not(.gone):not(.ace)');
  const strip = tiles.map((t, i) => { const r = R(t), nx = tiles[i + 1] ? R(tiles[i + 1]) : null; return r ? [r[0], r[1], nx && nx[0] > r[0] + 4 && nx[0] < r[2] ? nx[0] : r[2], r[3]] : null; });
  const cb = q('.dl [data-tut="result"]');
  return { id: T.shown, mode: T.mode, text: T.text, point: T.point, vw: innerWidth, vh: innerHeight, n: D.n,
    bub: bub && !bub.hidden ? R(bub) : null, fs: tx ? parseFloat(getComputedStyle(tx).fontSize) : 0, lines: lines.map(l => l.t), txR: tx ? (() => { const r = document.createRange(); r.selectNodeContents(tx); const b = r.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })() : null,
    learn: qa('.tut-learn').map(R).filter(r => r && r[3] - r[1] >= 20), learnTx: qa('.tut-learn').map(e => e.textContent),
    holes: T.holeRects.map(h => [h.l, h.t, h.l + h.w, h.t + h.h]),
    tip: (h => h && !h.hidden && h.style.left ? [parseFloat(h.style.left) + 12, parseFloat(h.style.top) + 1] : null)(q('#tut .tut-hand')),
    ink: (() => { const l = []; if (!pt) return l; const w = document.createTreeWalker(pt, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; const cs = getComputedStyle(n.parentElement); if (cs.visibility === 'hidden' || +cs.opacity < 0.1) continue; const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.width > 3 && b.height > 3) l.push({ t: n.data.trim(), r: [b.left, b.top, b.right, b.bottom] }); } return l; })(),
    triR: R(window.DipLabDuel.el('tri')), said: R(q('.dl .v9s .bk.up .sq')), ptR: R(pt), go: q('.dl.v9open') ? R(q('.dl [data-tut="v9-go"]')) : null, open: !!q('.dl.v9open'), sleeves: R(q('.dl .v9s')), hint: R(q('.dl .hint')), words: tiles.map(t => [...t.querySelectorAll('.v9w')].map(x => x.textContent.trim()).filter(Boolean)[0] || ''), wordR: tiles.flatMap(t => [...t.querySelectorAll('.v9w')].filter(x => x.textContent.trim()).map(R)).filter(Boolean),
    strip, covP: pe ? R(pe.querySelector('.cvw')) : null, covE: ee ? R(ee.querySelector('.cvw')) : null, whoP: pe ? R(pe.querySelector('.who')) : null, whoE: ee ? R(ee.querySelector('.who')) : null, whoTx: [pe, ee].map(e => e && e.querySelector('.who') ? e.querySelector('.who').textContent.replace(/\s+/g, ' ') : ''),
    call: cb ? R(cb) : null, callTx: cb ? cb.textContent.replace(/\s+/g, ' ') : '', hpE: U([R(q('.dl-e .hpn')), R(q('.dl-e>.hp'))]), hpP: U([R(q('.dl-p>.nmrow .hpn')), R(q('.dl-p>.hp'))]), hpTx: [(q('.dl-e .hpn') || {}).textContent, (q('.dl-p>.nmrow .hpn') || {}).textContent],
    last: (l => l ? { toE: l.toE, toP: l.toP, pStar: l.pStar, eStar: l.eStar } : null)(D.log && D.log[D.log.length - 1]), eHp: D.e.hp, pHp: D.p.hp };
});
const over = (a, b, p = 1) => !!(a && b && a[0] < b[2] - p && a[2] > b[0] + p && a[1] < b[3] - p && a[3] > b[1] + p);
const area = (a, b) => over(a, b, 0) ? (Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * (Math.min(a[3], b[3]) - Math.max(a[1], b[1])) : 0;
const lit = (r, holes) => { if (!r) return false; const A = (r[2] - r[0]) * (r[3] - r[1]); let s = 0; for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) { const X = r[0] + (r[2] - r[0]) * (x + 0.5) / 6, Y = r[1] + (r[3] - r[1]) * (y + 0.5) / 6; if (holes.some(h => X >= h[0] - 1 && X <= h[2] + 1 && Y >= h[1] - 1 && Y <= h[3] + 1)) s++; } return A > 0 && s >= 32; };   // 36 點裡 32 點以上在亮的地方
const isRes = id => /^s(1e|2c|3c|4[ef]|5d|6[de]|7[ijk])$/.test(id);

// 頁面裡每一格記：現在哪一步、可以點了沒；點下去的時間；機器掉的格子（兩格本來隔 17 ms，超過 30 ms 就把多的記下來；遊戲自己多等的時候格子照常走，扣不掉）
const CLOCK = () => {
  const X = window.__v12 = { ev: [], taps: [], stall: [] };
  document.addEventListener('pointerdown', () => X.taps.push(performance.now()), true);
  let last = null, at = 0, pt = performance.now();
  (function f() {
    const T = window.DipLabTut, d = T && T.debug ? T.debug() : null, t = performance.now(); if (t - pt > 30) X.stall.push([pt, t - pt - 17]); pt = t;
    if (d && d.shown !== last) { last = d.shown; at = t; if (last) X.ev.push({ id: last, shown: t }); }
    const e = X.ev[X.ev.length - 1];
    if (d && e && e.id === d.shown && e.can == null && (d.mode === 'do' || (d.mode === 'say' && t - at > 285)) && !d.bump) e.can = t;
    requestAnimationFrame(f);
  })();
};

async function walk(browser, w, h) {
  const size = `${w}x${h} ${TIER}`, { ctx, page } = await newPage(browser, w, h, { v9: '1' });
  try {
    await page.addInitScript(CLOCK);
    await enterTut(page, TIER);
    const list = await page.evaluate(t => window.DipLabTut._core.stepsFor(window.DipLabContent, t).map(s => ({ id: s.id, kind: s.kind, when: s.when || null, bump: s.bump || null, after: s.after || null })), TIER);
    const bad = { w1: [], w2: [], w3: [], w4: [], w5: [], w7: [], w8: [] }, seen = []; let last = null, tips = 0, k = -1, st = null;
    for (let g = 0; g < 60; g++) {
      st = await tutNow(page, last, 25000, { settle: 330 }); if (st.end) break;      // 說話的那幾步剛出現 280 ms 內點不算（讀字保護）
      const i = list.findIndex(x => x.id === st.id), L = list[i]; if (i <= k || list.slice(k + 1, i).some(x => !x.when)) bad.w1.push('順序不對 ' + st.id); k = i; last = st.id; seen.push(st.id);
      const p = await probe(page), at = st.id + '「' + p.text + '」';
      if (SHOT) await page.screenshot({ path: `${SHOT}/${TIER}-${w}x${h}-${String(seen.length).padStart(2, '0')}-${st.id}.png` });
      // W2 泡泡
      if (!p.bub) bad.w2.push(at + ' 沒有泡泡');
      else {
        if (p.bub[0] < 0 || p.bub[1] < 0 || p.bub[2] > p.vw || p.bub[3] > p.vh) bad.w2.push(at + ' 出畫面 ' + J(p.bub));
        if (p.txR && (p.txR[0] < p.bub[0] + 2 || p.txR[1] < p.bub[1] || p.txR[2] > p.bub[2] - 2 || p.txR[3] > p.bub[3])) bad.w2.push(at + ' 字跑出泡泡 ' + J(p.txR) + '／' + J(p.bub));
        if (p.lines.length > 2) bad.w2.push(at + ' ' + p.lines.length + ' 行：' + p.lines.join('／'));
        if (p.lines.length > 1 && [...p.lines[p.lines.length - 1].replace(/[。，！？：『』「」\s]/g, '')].length < 3) bad.w2.push(at + ' 最後一行只剩「' + p.lines[p.lines.length - 1] + '」');
        if (p.fs < 12) bad.w2.push(at + ' 字太小 ' + p.fs);
        if (/\{|undefined|NaN/.test(p.text)) bad.w2.push(at + ' 壞字');
      }
      // W3 泡泡、小卡不蓋
      const key = { '要點的東西': p.mode === 'do' ? p.ptR : null, '出這張': p.go };
      if (isRes(st.id)) Object.assign(key, { '你那張封面': p.covP, '他那張封面': p.covE, '你的星數': p.whoP, '他的星數': p.whoE, '結果框': p.call, '他的聲望': p.last && p.last.toE ? p.hpE : null, '你的聲望': p.last && p.last.toP ? p.hpP : null });
      else if (st.id !== 's1a' && !(st.id === 's7d' && TIER !== 'heresy')) Object.assign(key, { '他那一排封套': p.sleeves, '他那句話': p.hint });      // s1a 講聲望、s7d 經典流講你的聲望、冷門流講台上那一排：他那邊暗著，不算
      if (st.id === 's1a') Object.assign(key, { '他的聲望': p.hpE, '你的聲望': p.hpP }); if (st.id === 's7d' && TIER === 'hall') key['你的聲望'] = p.hpP;
      for (const [n, r] of Object.entries(key)) { if (over(p.bub, r)) bad.w3.push(`${at} 泡泡蓋到${n} ${J(p.bub)}／${J(r)}`); for (const c of p.learn) if (over(c, r)) bad.w3.push(`${at} 小卡蓋到${n} ${J(c)}／${J(r)}`); }
      // 台上的標籤：要挑、要點、在講標籤的那幾步都不能蓋（s1a 講聲望、s1b 講他那一排：台上那一排還沒輪到，暗著）
      if (!isRes(st.id) && !p.open && !/^s1[ab]$/.test(st.id)) for (const r of p.wordR) { if (over(p.bub, r)) bad.w3.push(`${at} 泡泡蓋到標籤 ${J(p.bub)}／${J(r)}`); for (const c of p.learn) if (over(c, r)) bad.w3.push(`${at} 小卡蓋到標籤 ${J(c)}／${J(r)}`); }
      for (const c of p.learn) if (over(p.bub, c)) bad.w3.push(`${at} 小卡疊到泡泡 ${J(c)}／${J(p.bub)}`);
      // W8 手指：上半是手指（12×12）、下半是手掌（27×15），照圖的樣子算
      if (p.mode === 'do' && p.tip) {
        const [x, y] = p.tip, hb = [[x - 6, y - 1, x + 6, y + 11], [x - 12, y + 11, x + 15, y + 26]], r = p.strip[+String(p.point).replace(/^card:?/, '')] || p.ptR; tips++;
        if (r && !(x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3])) bad.w8.push(`${at} 指尖不在要點的那一塊裡 ${J(p.tip)}／${J(r)}`);
        for (const k of p.ink) { const a = hb.reduce((n, b) => n + area(b, k.r), 0); if (a > 12) bad.w8.push(`${at} 手指壓到「${k.t}」${Math.round(a)} 平方 px`); }
      }
      // W4 結算：在講的東西都亮著、唸的數字畫面上有
      if (isRes(st.id)) {
        for (const [n, r] of Object.entries({ '你那張封面': p.covP, '他那張封面': p.covE, '你的星數': p.whoP, '他的星數': p.whoE, '結果框': p.call, ...(p.last.toE ? { '他的聲望': p.hpE } : {}), ...(p.last.toP ? { '你的聲望': p.hpP } : {}) })) if (!lit(r, p.holes)) bad.w4.push(`${at} ${n}沒有亮 ${J(r)} 洞 ${J(p.holes)}`);
        const nums = p.text.replace(/2 星以上/g, '').match(/\d+/g) || [], on = p.whoTx.join(' ') + ' ' + p.callTx + ' ' + p.hpTx.join(' ');
        for (const x of nums) if (!new RegExp('(^|\\D)' + x + '(\\D|$)').test(on)) bad.w4.push(`${at} 的 ${x} 畫面上找不到（${on}）`);
        if (/你 (\d+)、他 (\d+)/.test(p.text) && !(p.whoTx[0].includes(RegExp.$1) && p.whoTx[1].includes(RegExp.$2))) bad.w4.push(at + ' 星數跟底下那兩行對不上 ' + p.whoTx.join('｜'));
      } else if (p.mode === 'say' || p.mode === 'do') {
        const need = { s1a: [p.hpE, p.hpP], s1b: [p.sleeves, p.hint], s4b: [p.triR, p.said], s7d: TIER === 'hall' ? [p.hpP] : TIER === 'pearl' ? p.strip : [p.hint] }[st.id] || (p.mode === 'do' ? [p.point && /^card/.test(p.point) ? p.strip[+p.point.slice(5)] : p.ptR].filter(Boolean) : []);
        for (const r of need) if (!lit(r, p.holes)) bad.w4.push(`${at} 在講的東西沒有亮 ${J(r)} 洞 ${J(p.holes)}`);
      }
      // W5 標籤
      if (!isRes(st.id) && !p.open) {
        const okw = WORDS[p.n - 1], x = p.words.filter(z => z && !okw.includes(z)); if (x.length) bad.w5.push(`${st.id} 第 ${p.n} 手台上出現還沒教的「${x.join('、')}」`);
        if (st.id === 's4b' && p.words.includes('被剋')) bad.w5.push('台上明明有「被剋」，卻走替身那一句');
        for (const m of (p.text || '').matchAll(/『(.+?)』/g)) if (st.id !== 's4b' && !p.words.includes(m[1])) bad.w5.push(`${at} 台上沒有寫「${m[1]}」（${p.words.join('｜')}）`);
        if (st.id === 's7d' && TIER === 'pearl' && !(p.words.length === 5 && p.words.every(z => z === '剋'))) bad.w5.push(at + ' 不是整排都「剋他」 ' + p.words.join('｜'));
      }
      const sc = await noScroll(page); if (!scrollOk(sc)) bad.w7.push(st.id + ' ' + J(sc));
      await sleep(60);
      await tutTap(page, w, h, st, { free: FREE });
    }
    const fin = await page.evaluate(() => { const D = window.DipLabDuel.api() && window.DipLabDuel.api().duel(), X = window.__v12; return { over: D && D.over, n: D && D.log.length, learned: Object.keys(window.__lab.save.learned || {}).length, ev: X.ev, taps: X.taps, stall: X.stall }; });
    if (!(st && st.end && fin.over && fin.over.win && fin.over.by === 'hp' && fin.n === 7)) bad.w1.push('最後 ' + J(st) + ' ' + J(fin.over) + ' 第 ' + fin.n + ' 手'); if (fin.learned !== 6) bad.w1.push('學會 ' + fin.learned + ' 張');
    // W6 節奏：這支每一步都多等一下才點（看圖、量東西），所以只看「點下去 → 下一步可以點」
    const slow = [], rows = []; let sum = 0;
    fin.ev.forEach((e, i) => { const tp = fin.taps.filter(t => t <= e.shown).pop(), L = list.find(x => x.id === e.id) || {}; if (tp == null || e.can == null || !i) return;
      const st0 = fin.stall.filter(s => s[0] >= tp - 60 && s[0] <= e.can).reduce((a, s) => a + s[1], 0), ms = Math.round(e.can - tp - st0), first = /^s[2-7]a$|^s4b$|^s7b$/.test(e.id) && L.kind === 'say', lim = e.id === 's7i' && TIER === 'heresy' ? 3000 : L.bump || L.after || e.id === 's1e' ? 2600 : first ? 650 : 350; sum += e.can - tp;
      rows.push(e.id + ' ' + ms); if (ms > lim) slow.push(`${e.id} ${ms} ms（要 ≤${lim}）`); });
    const total = Math.round(sum);
    record('W1', size, !bad.w1.length, bad.w1.join('；') || `走過 ${seen.length} 步（${seen.join(' ')}）、第 7 手他歸零、學會六張`);
    record('W2', size, !bad.w2.length, bad.w2.join('；') || '泡泡都 ≤2 行、沒有孤字、沒切');
    record('W3', size, !bad.w3.length, bad.w3.join('；') || '泡泡與小卡沒蓋到要看的東西');
    record('W4', size, !bad.w4.length, bad.w4.join('；') || '在講的東西都亮著、唸的數字畫面上都有');
    record('W5', size, !bad.w5.length, bad.w5.join('；') || '標籤一手多教一個、說到的都看得到');
    record('W6', size, !slow.length && total < BEFORE[TIER], (slow.join('；') || '沒有空等') + `；每一步等的時間加起來 ${(total / 1000).toFixed(1)} 秒（改版前整段 ${(BEFORE[TIER] / 1000).toFixed(1)} 秒）；${rows.join('、')}`);
    record('W7', size, !bad.w7.length && !errs(page).length, bad.w7.join('；') + (errs(page).length ? J(errs(page)) : '') || '不捲、沒有錯誤');
    record('W8', size, tips >= 10 && !bad.w8.length, bad.w8.join('；') || `伸手指的 ${tips} 步，指尖都在要點的那一塊裡、沒壓到上面的字`);
  } catch (e) { record('W*', size, false, 'exception ' + e.message + ' ' + J(await page.evaluate(() => { const d = window.DipLabTut.debug(); return { shown: d.shown, step: d.step, mode: d.mode, point: d.point, warn: d.warn, bump: d.bump, log: d.log, sel: (window.DipLabDuel.debug() || {}).sel, ph: window.DipLabDuel.api() && window.DipLabDuel.api().phase(), taps: window.__v12.taps.slice(-4), ev: window.__v12.ev.slice(-3), t: performance.now() }; }).catch(() => null))); if (SHOT) await page.screenshot({ path: `${SHOT}/err-${TIER}-${w}x${h}.png` }).catch(() => {}); }
  await ctx.close();
}

// ---------------------------------------------------------------- 點錯、跳過、直接開打、重看、規則卡共用
// 台上第 i 張露出來那一條的中間（'ace'＝王牌那格）、打開之後底下那排、或改出的鈕
const stripXY = (page, i) => page.evaluate(i => { const t = [...document.querySelectorAll('.dl .tiles .tile:not(.gone)')], el = document.querySelector(i === 'ace' ? '.dl .tile.ace' : `.dl .tile[data-i="${i}"]`); if (!el) return null; const r = el.getBoundingClientRect(), nx = t[t.indexOf(el) + 1], q = nx && !nx.classList.contains('ace') ? nx.getBoundingClientRect() : null, R = q && q.left > r.left + 4 && q.left < r.right ? q.left : r.right; return { x: (r.left + R) / 2, y: r.top + r.height * 0.6, l: r.left, r: R }; }, i);
const midXY = (page, sel) => page.evaluate(sel => { const b = document.querySelector(sel); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 10) }; }, sel);
const look = page => page.evaluate(() => {
  const T = window.DipLabTut.debug(), A = window.DipLabDuel.api(), d = A.duel(), h = document.querySelector('#tut .tut-hand'), b = h && !h.hidden && getComputedStyle(h).visibility !== 'hidden' && +getComputedStyle(h).opacity > 0.05 ? h.getBoundingClientRect() : null, o = document.querySelector('.dl.v9open [data-tut="v9-go"]');
  return { step: T.shown, said: T.text, warn: T.warn, point: T.point, hand: b && b.width ? [b.left, b.top, b.right, b.bottom].map(Math.round) : null, shake: [...document.querySelectorAll('#tut .tut-hand, #tut .tut-ring')].some(e => e.getAnimations().some(a => a.effect && a.effect.getTiming().duration === 300)), n: d.n, played: d.log.length, open: !!o, go: o ? o.textContent.replace(/\s+/g, '') : '' };
});
const tagsOf = page => page.evaluate(() => { const A = window.DipLabDuel.api(), H = A.duel().p.hand; return A.view().words.map((x, i) => ({ i, attr: x && x.attr, tag: x && (x.tag || x.raise), star: x && H[i] ? H[i][x.attr] : 0 })); });
const poke = async (page, xy) => { await page.touchscreen.tap(xy.x, xy.y); await sleep(30); return look(page); };
// 走到某一步（這一步可以點了就回來，還沒點）
const goTo = async (page, w, h, id) => { let last = null; for (let g = 0; g < 60; g++) { const s = await tutNow(page, last, 25000, { settle: 330 }); if (s.end) throw new Error('走到 ' + id + ' 之前教學就放手了 ' + J(s)); if (s.id === id) return s; last = s.id; await tutTap(page, w, h, s); } throw new Error('走不到 ' + id); };
const shotTo = async (page, name) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${name}.png` }); };
const cont = async (page, scr = 'duel') => { await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await waitScreen(page, scr, 20000); };

// X1 教的那幾步點錯：照那張回一句，不打開、不出手、手指不跑；點背景＝不換字、只晃一下；王牌＝先留著
// X2 第 4 手自己挑：先沒有手指；第一次點錯照那張回、第二次還是錯＝手指指一張寫「剋他」的；點背景不罵
// X3 打開之後：底下那排、「或改出」照那一張（那一種）回；改出「剋他」的收；出得去、真的剋中
// X4 重新整理＝接在第 4 手的第一句；6 秒沒動手指才伸出來
async function wrong(browser, w, h) {
  const size = `${w}x${h} ${TIER}`, { ctx, page } = await newPage(browser, w, h, { v9: '1' }), bad = { x1: [], x2: [], x3: [], x4: [] }, said = []; const BASE = '先點我指的這裡。';
  try {
    await enterTut(page, TIER);
    const SAY = await page.evaluate(() => window.DipLabContent.v9.ace.tut.say);
    const expect = (k, what, r, want, b) => { said.push(what + '→' + (want == null ? '（只晃一下）' : want)); if (r.said !== (want == null ? b.said : want)) bad[k].push(`${what} 說「${r.said}」，要「${want == null ? b.said : want}」`); if (want == null ? r.warn : !r.warn) bad[k].push(what + (want == null ? ' 變成罵人' : ' 沒有橘框')); if (!r.shake) bad[k].push(what + ' 手指與框沒有晃'); if (r.step !== b.step || r.n !== b.n || r.played !== b.played) bad[k].push(what + ' 居然往前走了 ' + J(r)); };
    // X1：第 1 手指一張
    await goTo(page, w, h, 's1c'); let b = await look(page), T = await tagsOf(page); const tgt = +String(b.point).replace(/\D+/g, '');
    expect('x1', '點背景', await poke(page, { x: w / 2, y: 60 }), null, b); await sleep(330);
    for (const x of T) if (x.i !== tgt) { const r = await poke(page, await stripXY(page, x.i)); expect('x1', '第 1 手點' + (x.tag === 'win' ? '別張剋他' : '別張'), r, x.tag === 'win' ? SAY.later : BASE, b); if (r.open) bad.x1.push('別張被打開了'); if (r.point !== b.point) bad.x1.push('手指跑到 ' + r.point); await sleep(330); }
    expect('x1', '第 1 手點名盤', await poke(page, await stripXY(page, 'ace')), SAY.ace, b); await shotTo(page, `wrong-${TIER}-${w}x${h}-1ace`); await sleep(330);
    await goTo(page, w, h, 's1d'); b = await look(page);
    for (const x of T) if (x.i !== tgt) { const r = await poke(page, await midXY(page, `.dl .v9tab[data-i="${x.i}"]`)); expect('x1', '第 1 手打開後點底下' + (x.tag === 'win' ? '剋' : '別張'), r, x.tag === 'win' ? SAY.later : BASE, b); if (r.go !== b.go) bad.x1.push('大封面換成別張了'); await sleep(330); }
    expect('x1', '第 1 手點改出', await poke(page, await midXY(page, '.dl .v9alt')), BASE, b); await sleep(330);
    // X2：第 4 手自己挑
    await goTo(page, w, h, 's4c'); b = await look(page); T = await tagsOf(page);
    const W = T.filter(x => x.tag === 'win'), Lz = T.filter(x => x.tag === 'lose'), O = T.filter(x => x.tag === 'tie' || x.tag === 'hard'), first = Lz[0] || O[0], second = O.find(x => x !== first) || Lz[1] || O[0], reply = x => x.tag === 'lose' ? SAY.lose : x.tag === 'hard' ? SAY.hard : SAY.tie, replyAlt = x => x.tag === 'lose' ? SAY.loseAlt : x.tag === 'hard' ? SAY.hardAlt : SAY.tieAlt;   // 打開之後按「或改出」：那張原本那種才剋得到，話講的是「這一種」（v143，RULINGS 184）
    if (b.hand || b.point) bad.x2.push('還沒點錯，手指就伸出來了 ' + J(b));
    expect('x2', '第 4 手點背景', await poke(page, { x: w / 2, y: 60 }), null, b); await sleep(330);
    let r = await poke(page, await stripXY(page, first.i)); expect('x2', '第 4 手點' + first.tag, r, reply(first), b); if (r.hand) bad.x2.push('第一次點錯就伸手指'); await shotTo(page, `wrong-${TIER}-${w}x${h}-4a`); await sleep(330);
    r = await poke(page, await stripXY(page, second.i)); expect('x2', '第 4 手再點' + second.tag, r, reply(second), b); await sleep(420); r = await look(page); await shotTo(page, `wrong-${TIER}-${w}x${h}-4b`);
    const ws = []; for (const x of W) ws.push(await stripXY(page, x.i));
    if (!r.hand || r.point !== 't:win') bad.x2.push('第二次點錯手指沒伸出來 ' + J(r)); else if (!ws.some(q => r.hand[2] > q.l && r.hand[0] < q.r && (r.hand[0] + r.hand[2]) / 2 > q.l - 6 && (r.hand[0] + r.hand[2]) / 2 < q.r + 22)) bad.x2.push('手指不在寫「剋他」的那張上 ' + J(r.hand) + ' ' + J(ws));
    expect('x2', '第 4 手點名盤', await poke(page, await stripXY(page, 'ace')), SAY.ace, b); await sleep(330);
    // 冷門流只收星數最多的那張「剋他」（另一張留到第 6 手會多一張「剋他」）：點少的那張＝說清楚為什麼，不打開
    const less = TIER === 'pearl' ? W.filter(x => x.star < Math.max(...W.map(y => y.star))) : [];
    for (const x of less) { r = await poke(page, await stripXY(page, x.i)); expect('x2', '第 4 手點星數少的剋他', r, SAY.less, b); if (r.open) bad.x2.push('星數少的那張打開了'); await shotTo(page, `wrong-${TIER}-${w}x${h}-4less`); await sleep(330); }
    if (/h/.test(PICKS) && TIER === 'pearl' && !less.length) bad.x2.push('挑了硬蕊卻沒有星數少的「剋他」可以點 ' + J(W));
    // X3：打開之後
    const take = W.filter(x => !less.includes(x));
    await tapAt(page, 'dt:card-' + take[Math.min(FREE, take.length - 1)].i); await goTo(page, w, h, 's4d'); b = await look(page);
    for (const x of less) { expect('x3', '打開後點底下星數少的剋他', await poke(page, await midXY(page, `.dl .v9tab[data-i="${x.i}"]`)), SAY.less, b); await sleep(330); }
    for (const x of [first, second]) { expect('x3', '打開後點底下' + x.tag, await poke(page, await midXY(page, `.dl .v9tab[data-i="${x.i}"]`)), reply(x), b); await sleep(330); }
    const alts = await page.evaluate(() => { const E = window.DipLabEngine, d = window.DipLabDuel.api().duel(), i = window.DipLabDuel.debug().sel; const k = i && typeof i === 'object' ? i.i : +i; return [...document.querySelectorAll('.dl .v9alt')].map(e => { const a = e.getAttribute('data-tut').slice(-1); return { a, tag: E.v9Tag(d, { i: k, attr: a }, 'raise') }; }); });
    for (const x of alts) { const xy = await midXY(page, `.dl .v9alt[data-tut="v9-alt-${x.a}"]`), g = await poke(page, xy); if (x.tag === 'win') { said.push('改出剋他→收'); if (g.warn || g.go === b.go) bad.x3.push('改出「剋他」沒收 ' + J(g)); b = await look(page); } else expect('x3', '改出' + x.tag, g, replyAlt(x), b); await sleep(330); }
    // X4：重新整理回到第 4 手；6 秒沒動才伸手指
    await cont(page); await page.waitForFunction(() => window.DipLabTut.debug().shown, null, { timeout: 20000 });
    const s4 = await tutNow(page, null, 20000, { settle: 330 }), hp = await page.evaluate(() => window.DipLabDuel.api().duel().e.hp); if (!/^s4[ab]$/.test(s4.id)) bad.x4.push('重新整理接在 ' + s4.id);
    await tutTap(page, w, h, s4);
    const ms = await page.evaluate(() => new Promise((res, rej) => { let a = 0; const t0 = performance.now(); (function f() { const d = window.DipLabTut.debug(), t = performance.now(); if (d.shown === 's4c' && d.mode === 'do' && !a) a = t; const e = document.querySelector('#tut .tut-hand'); if (a && d.point === 't:win' && e && !e.hidden) { res(t - a); return; } if (t - t0 > 12000) { rej(new Error('12 秒都沒伸手指 ' + JSON.stringify(d))); return; } requestAnimationFrame(f); })(); }));
    if (ms < 5600 || ms > 7600) bad.x4.push('手指 ' + Math.round(ms) + ' 毫秒才伸'); await sleep(300); b = await look(page); if (b.warn || b.said !== '換你挑。哪一張剋得到他？') bad.x4.push('手指伸出來時話變了「' + b.said + '」'); await shotTo(page, `wrong-${TIER}-${w}x${h}-4idle`);
    // 真的點手指尖旁邊那裡（指著的那一張）→ 出這張
    const hx = b.hand; await page.touchscreen.tap(hx[0] + 6, hx[1] - 6); await goTo(page, w, h, 's4d'); await tapAt(page, 'dt:v9-go'); await goTo(page, w, h, 's4e');
    const c = await page.evaluate(() => { const d = window.DipLabDuel.api().duel(), l = d.log[d.log.length - 1]; return { n: l.n, toE: l.toE, toP: l.toP, hp: d.e.hp }; }); if (!(c.n === 4 && c.toE > 0 && !c.toP && c.hp === hp - c.toE)) bad.x3.push('第 4 手沒剋中 ' + J(c));
    record('X1', size, !bad.x1.length, bad.x1.join('；') || '第 1 手點錯：照那張回一句，不打開、手指不跑、背景不罵');
    record('X2', size, !bad.x2.length, bad.x2.join('；') || `第 4 手自己挑：點「${first.tag === 'lose' ? '被剋' : '平手'}」「${second.tag === 'lose' ? '被剋' : '平手'}」各回一句，第二次才伸手指`);
    record('X3', size, !bad.x3.length, bad.x3.join('；') || '打開之後點別張、改出別種，照那一張回；出得去、剋中他 −' + c.toE);
    record('X4', size, !bad.x4.length, bad.x4.join('；') || `重新整理接在 ${s4.id}；${(ms / 1000).toFixed(1)} 秒沒動手指才伸`);
    record('X5', size, !errs(page).length, errs(page).length ? J(errs(page)) : '沒有錯誤；' + [...new Set(said)].join('、'));
  } catch (e) { record('X*', size, false, 'exception ' + e.message + ' ' + J(bad)); await shotTo(page, `wrong-${TIER}-${w}x${h}-err`); }
  await ctx.close();
}

// 標籤寫的跟引擎算的一不一樣（四種全看得到＝教學放手之後）
const WORD = { win: '剋', lose: '被剋', tie: '平手', hard: '難剋' };
const board = page => page.evaluate(() => {
  const A = window.DipLabDuel.api(), d = A.duel(), T = window.DipLabTut.debug(), tip = document.querySelector('#tutTip .tut-tip'), R = e => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 ? [b.left, b.top, b.right, b.bottom].map(v => Math.round(v * 10) / 10) : null; }, on = tip && !tip.hidden && +getComputedStyle(tip).opacity > 0.05, ring = document.querySelector('#tutTip .tip-ring');
  return { n: d.n, eHp: d.e.hp, eMax: d.e.max, script: !!d.script, active: T.active, hpTx: (document.querySelector('.dl-e .hpn') || {}).textContent.replace(/[^\d/]/g, ''), tags: A.view().words.map(x => x && x.tag), words: [...document.querySelectorAll('.dl .tiles .tile:not(.gone):not(.ace)')].map(t => ([...t.querySelectorAll('.v9w')].map(x => x.textContent.trim()).filter(Boolean)[0] || '')),
    skipBtn: [...document.querySelectorAll('.tut-skip')].some(e => !e.hidden && e.getBoundingClientRect().width > 1), veil: !!(T.mode && T.mode !== 'hide'), tip: on ? { tx: tip.querySelector('.tx').textContent, r: R(tip) } : null, ring: ring && !ring.hidden ? R(ring) : null, hpR: R(document.querySelector('.dl-e .hpn')),
    keep: [...document.querySelectorAll('.dl .v9s, .dl .hint, .dl .tiles .v9w, .dl .tile.ace')].map(R).filter(Boolean), phase: A.phase(), hold: !!document.querySelector('.dl [data-tut="result"].hold'), done: !!(window.__lab && window.__lab.save && window.__lab.save.tutorialDone) };
});
const hpRec = () => { const X = window.__hp = []; let last = ''; (function f() { const e = document.querySelector('.dl-e .hpn'), b = document.querySelector('.dl-e>.hp>.fill'), p = document.querySelector('.dl-e>.hp'); if (e && b && p) { const W = p.getBoundingClientRect().width, v = e.textContent.replace(/[^\d/]/g, '') + ' ' + Math.round(b.getBoundingClientRect().width / W * 100); if (v !== last) { last = v; X.push([Math.round(performance.now()), v]); } } requestAnimationFrame(f); })(); };
const hpSince = (page, t) => page.evaluate(t => window.__hp.filter(x => x[0] >= t).map(x => x[1]), t);
const fullWords = (b, bad, at) => { const want = b.tags.map(t => WORD[t] || ''); if (J(want) !== J(b.words)) bad.push(`${at} 標籤沒有全開：${b.words.join('｜')}，要 ${want.join('｜')}`); };
const tipOk = (b, want, bad, at) => { if (!b.tip) { bad.push(at + ' 老闆沒開口'); return; } if (b.tip.tx !== want) bad.push(`${at} 老闆說「${b.tip.tx}」，要「${want}」`); for (const r of b.keep) if (over(b.tip.r, r)) { bad.push(`${at} 小泡泡蓋到東西 ${J(b.tip.r)}／${J(r)}`); break; } };
// 照老闆那一句打一手：點台上寫「剋他」的那張（沒有就點第一張）→ 出這張 → 結果停住等點（3 秒都不自己走）
const playOne = async (page, w, h, bad, at) => {
  const n0 = (await board(page)).n, W = await tutWins(page); if (!W.length) bad.push(at + ' 台上沒有一張「剋他」');
  await tapAt(page, 'dt:card-' + (W[0] || 0)); await page.waitForSelector('.dl.v9open', { timeout: 4000 }).catch(() => bad.push(at + ' 點了唱片打不開（被老闆的話擋住）')); await sleep(420);
  await tapAt(page, 'dt:v9-go'); await page.waitForFunction(() => document.querySelector('.dl [data-tut="result"].hold'), null, { timeout: 12000 }); await sleep(3000);
  const b = await board(page); if (!b.hold) bad.push(at + ' 結果沒有停住等點'); const tx = await page.evaluate(() => (document.querySelector('.dl [data-tut="result"]') || {}).textContent || '');
  await page.touchscreen.tap(w / 2, h * 0.6); await page.waitForFunction(n => { const A = window.DipLabDuel.api(); return A && (A.duel().over || (A.duel().n === n + 1 && A.phase() === 'choose' && !A.busy())); }, n0, { timeout: 12000 }); await sleep(500); return tx;
};
// K1 第一句就按「跳過教學」：他的聲望當場換成 10／10（條一直是滿的，不演成被扣）、標籤全開、老闆一句、那一句不擋手、不蓋東西、壓暗收掉
// K2 照那一句打一手：打得出去、剋中、結果停住等點
// K3 重新整理：還是 10、還是沒有教學
// K4 第 3 手揭曉到一半才按：那一手照樣演完、停住等點，換手之後才縮
async function skip(browser, w, h) {
  const size = `${w}x${h} ${TIER}`, { ctx, page } = await newPage(browser, w, h, { v9: '1' }), bad = { k1: [], k2: [], k3: [], k4: [] };
  try {
    await page.addInitScript(hpRec); await enterTut(page, TIER); const SAY = await page.evaluate(() => window.DipLabContent.v9.ace.tut.say);
    await goTo(page, w, h, 's1a'); const b0 = await board(page), t0 = await page.evaluate(() => performance.now()), full = b0.hpTx.split('/')[1];
    if (b0.words.some(x => x && x !== '平手')) bad.k1.push('第 1 手已經看得到別的標籤 ' + b0.words.join('｜'));
    await tapAt(page, '.tut-skip'); await page.waitForFunction(() => { const e = document.querySelector('.dl-e .hpn'); return e && /10\/10/.test(e.textContent); }, null, { timeout: 6000 }).catch(() => {}); await sleep(700);
    let b = await board(page), tr = await hpSince(page, t0), nums = [...new Set(tr.map(x => x.split(' ')[1]))]; await shotTo(page, `skip-${TIER}-${w}x${h}-1`);
    if (b.eHp !== 10 || b.eMax !== 10 || b.hpTx !== '10/10') bad.k1.push(`他的聲望 ${b.hpTx}（引擎 ${b.eHp}/${b.eMax}）`); if (nums.some(x => +x < 99)) bad.k1.push('條掉下去過＝看起來像被扣 ' + J(tr)); if (tr.some(x => x.startsWith('10/' + full))) bad.k1.push('閃過一下 10/' + full + '＝看起來像被扣 ' + J(tr));
    if (b.script || b.active || b.veil || b.skipBtn) bad.k1.push('教學沒收乾淨 ' + J(b)); if (!b.done) bad.k1.push('沒有記成教學做過了'); fullWords(b, bad.k1, '跳過之後'); tipOk(b, SAY.solo, bad.k1, '跳過之後');
    const res = await playOne(page, w, h, bad.k2, '跳過之後第 1 手'); if (!/剋中/.test(res)) bad.k2.push('照老闆說的打沒剋中「' + res + '」'); b = await board(page); fullWords(b, bad.k2, '第 2 手');
    await cont(page); await sleep(1200); b = await board(page); if (b.eMax !== 10 || b.active || b.script || b.skipBtn || b.n !== 2) bad.k3.push('重新整理後 ' + J(b)); fullWords(b, bad.k3, '重新整理後'); await shotTo(page, `skip-${TIER}-${w}x${h}-2reload`);
    record('K1', size, !bad.k1.length, bad.k1.join('；') || `按下去：${full}/${full} 直接換成 10/10，條一直是滿的；標籤全開；老闆「${SAY.solo}」`);
    record('K2', size, !bad.k2.length, bad.k2.join('；') || '照那一句打：' + res + '，停住等點');
    record('K3', size, !bad.k3.length, bad.k3.join('；') || '重新整理：上限還是 10、沒有教學');
    await ctx.close();
    const two = await newPage(browser, w, h, { v9: '1' }), p2 = two.page;
    try {
      await p2.addInitScript(hpRec); await enterTut(p2, TIER); await goTo(p2, w, h, 's3b'); await tapAt(p2, 'dt:v9-go'); await sleep(450); const t1 = await p2.evaluate(() => performance.now()), old = (await board(p2)).hpTx;
      await tapAt(p2, '.tut-skip'); await p2.waitForFunction(() => document.querySelector('.dl [data-tut="result"].hold'), null, { timeout: 12000 }); await sleep(3000);
      b = await board(p2); if (!b.hold || b.phase === 'choose') bad.k4.push('那一手的結果沒有停住 ' + J(b)); const mid = await hpSince(p2, t1); if (mid.some(x => /\/10 /.test(x))) bad.k4.push('那一手還沒講完就縮了 ' + J(mid)); await shotTo(p2, `skip-${TIER}-${w}x${h}-3hold`);
      const t2 = await p2.evaluate(() => performance.now()); await p2.touchscreen.tap(w / 2, h * 0.6); await p2.waitForFunction(() => { const A = window.DipLabDuel.api(); return A.duel().n === 4 && A.phase() === 'choose' && !A.busy() && /\/10/.test(document.querySelector('.dl-e .hpn').textContent); }, null, { timeout: 12000 }); await sleep(900);
      b = await board(p2); if (b.eMax !== 10 || b.eHp > 10 || b.hpTx !== b.eHp + '/10' || b.active || b.script) bad.k4.push('換手之後 ' + J(b)); fullWords(b, bad.k4, '第 4 手'); tipOk(b, SAY.solo, bad.k4, '第 4 手'); await shotTo(p2, `skip-${TIER}-${w}x${h}-4`);
      record('K4', size, !bad.k4.length && !errs(p2).length, bad.k4.join('；') || (errs(p2).length ? J(errs(p2)) : `揭曉中跳過：${old} → 停住等點 → ${b.hpTx}`));
    } catch (e) { record('K4', size, false, 'exception ' + e.message + ' ' + J(bad.k4)); }
    await two.ctx.close();
    record('K5', size, !errs(page).length, errs(page).length ? J(errs(page)) : '沒有錯誤'); return;
  } catch (e) { record('K*', size, false, 'exception ' + e.message + ' ' + J(bad)); await shotTo(page, `skip-${TIER}-${w}x${h}-err`); }
  await ctx.close();
}

// D1 開打選單：第一個選項底下小字「老闆先教你」、第二個「跳過教學」，沒切字、都在畫面裡
// D2 直接選「手伸進袋子，準備出招」：第 1 手老闆一句「好，你自己打。…」，不擋手、不蓋東西；台上標籤全開
// D3 第 2 手「名字下面那條是聲望，先歸零的人輸。」，框著他的聲望；第 3 手起不再講
async function direct(browser, w, h) {
  const size = `${w}x${h} ${TIER}`, { ctx, page } = await newPage(browser, w, h, { v9: '1' }), bad = { d1: [], d2: [], d3: [] };
  try {
    await page.addInitScript(() => { window.__menu = null; (function f() { const o = [...document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt')]; if (o.length === 2 && o.every(e => e.getBoundingClientRect().height > 20)) window.__menu = o.map(e => { const s = e.querySelector('.sub'), r = e.getBoundingClientRect(), q = s && s.getBoundingClientRect(); return { tx: (e.querySelector('.mt') || e).textContent, sub: s ? s.textContent : '', r: [r.left, r.top, r.right, r.bottom], sr: q && [q.left, q.top, q.right, q.bottom], cut: !!(s && s.scrollWidth > s.clientWidth + 1), vw: innerWidth, vh: innerHeight }; }); requestAnimationFrame(f); })(); });
    await openTitle(page, Q('')); await jsClick(page, '[data-a=push]'); if (!await prologueToDuel(page, 'direct', TIER)) throw new Error('序章沒走到對決');
    const SAY = await page.evaluate(() => window.DipLabContent.v9.ace.tut.say), m = await page.evaluate(() => window.__menu);
    if (!m || m[0].sub !== '老闆先教你' || m[1].sub !== '跳過教學') bad.d1.push('選單小字 ' + J(m)); else for (const x of m) if (x.cut || x.r[0] < 0 || x.r[2] > x.vw || x.r[3] > x.vh || x.sr[3] > x.r[3] || x.sr[2] > x.r[2]) bad.d1.push('選單放不下 ' + J(x));
    await page.waitForFunction(() => { const A = window.DipLabDuel.api(); return A && A.phase() === 'choose' && !A.busy() && document.querySelector('#tutTip .tut-tip:not([hidden])'); }, null, { timeout: 20000 }); await sleep(700);
    let b = await board(page); await shotTo(page, `direct-${TIER}-${w}x${h}-1`); if (b.active || b.script || b.eMax !== 10 || b.n !== 1) bad.d2.push('不是直接開打的那一場 ' + J(b)); tipOk(b, SAY.solo, bad.d2, '第 1 手'); fullWords(b, bad.d2, '第 1 手');
    const res = await playOne(page, w, h, bad.d2, '第 1 手'); if (!/剋中/.test(res)) bad.d2.push('照老闆說的打沒剋中「' + res + '」'); await sleep(700);
    b = await board(page); await shotTo(page, `direct-${TIER}-${w}x${h}-2`); tipOk(b, SAY.hp, bad.d3, '第 2 手'); if (!b.ring || !(b.ring[0] <= b.hpR[0] + 2 && b.ring[2] >= b.hpR[2] - 2 && b.ring[1] <= b.hpR[1] + 2 && b.ring[3] >= b.hpR[3] - 2)) bad.d3.push('沒有框著他的聲望 ' + J([b.ring, b.hpR]));
    const w2 = []; await playOne(page, w, h, w2, '第 2 手'); b = await board(page); if (b.phase === 'choose' && b.tip && [SAY.solo, SAY.hp].includes(b.tip.tx)) bad.d3.push('第 3 手還在講「' + b.tip.tx + '」');
    record('D1', size, !bad.d1.length, bad.d1.join('；') || `選單：「${m[0].tx}」「${m[1].tx}」`);
    record('D2', size, !bad.d2.length, bad.d2.join('；') || `第 1 手「${SAY.solo}」，照著打：${res}`);
    record('D3', size, !bad.d3.length && !errs(page).length, bad.d3.join('；') || (errs(page).length ? J(errs(page)) : `第 2 手「${SAY.hp}」，框著他的聲望，之後不再講`));
  } catch (e) { record('D*', size, false, 'exception ' + e.message + ' ' + J(bad)); await shotTo(page, `direct-${TIER}-${w}x${h}-err`); }
  await ctx.close();
}

// 種一個打過教學的帳號（第 2 趟、來客頁）
const seedDone = async (page, tier) => { await openTitle(page, Q('')); await seedRun(page, { v7: '1', v9: '1', runNo: 2, ace: tier, ownAces: [tier], seedKey: '20261107', level: 4, autoNext: false, seen: { night: true } }); await page.evaluate(() => { const s = JSON.parse(localStorage.dipGameLab_v1); s.learned = { L1: true, L2: true, L3: true, L4: true, L5: true, L6: true }; localStorage.dipGameLab_v1 = JSON.stringify(s); }); await openTitle(page, Q('')); };
const saveKey = page => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1') || '{}'), r = s.run || {}; return JSON.stringify({ done: s.tutorialDone, pro: s.prologueDone, pos: r.pos, hp: r.hp, money: r.money, bag: (r.bag || []).map(x => x.id || x), duel: !!r.duel, tut: r.tut, learned: Object.keys(s.learned || {}).sort(), runs: (s.runs || []).length }); });
// 按「?」→ 重看教學 → 老闆那六句（六句都要跟 content 一字不差），講到第 n 句停。▼ 看得到就要點得下去：面板剛打開的那一小段保護（.arming，點了不算）▼ 不能先亮（每一格都看）
const openReplay = async (page, w, h, bad, n = 6) => {
  await tapAt(page, '#top [data-a=help]'); await sleep(450); await page.evaluate(() => { const X = window.__nx = { arm: 0, bad: 0 }; (function f() { if (window.__nx !== X) return; const s = document.querySelector('.lb-sheet.tutintro.arming'), x = s && s.querySelector('.nx.on'); if (s) X.arm++; if (x && getComputedStyle(x).visibility === 'visible') X.bad++; requestAnimationFrame(f); })(); });
  await tapAt(page, '.lb-modal [data-a=replay]'); await page.waitForSelector('.lb-sheet.tutintro', { timeout: 8000 });
  const got = []; for (let i = 0; i < n; i++) { await page.waitForFunction(i => { const s = document.querySelector('.lb-sheet.tutintro'), x = s && s.querySelector('.nx.on'); return !!x && s.getAttribute('data-line') === 'T' + (i + 1) && getComputedStyle(x).visibility === 'visible'; }, i, { timeout: 9000 }); got.push(await page.evaluate(() => document.querySelector('.lb-sheet.tutintro .tx').textContent)); await sleep(320); if (i < n - 1 || n === 6) await page.touchscreen.tap(w / 2, h - 60); }
  const nx = await page.evaluate(() => { const X = window.__nx; window.__nx = null; return X; }); if (nx.bad) bad.push(`第 1 句 ▼ 亮了 ${nx.bad} 格都還點不下去`);
  const want = await page.evaluate(() => window.DipLabContent.tutorial.intro.lines.map(x => x.text)); got.forEach((g, k) => { if (!want[k] || g.replace(/\s/g, '') !== want[k].replace(/\s/g, '')) bad.push(`第 ${k + 1} 句說「${g}」，原句「${want[k]}」`); });
  return got;
};
const inTut = (page, ms = 20000) => page.waitForFunction(() => { const T = window.DipLabTut; return !!(T && T.debug && T.debug().active); }, null, { timeout: ms });
const barTx = page => page.evaluate(() => [...document.querySelectorAll('#top button, .tut-skip')].filter(b => !b.hidden && b.getBoundingClientRect().width > 1).map(b => b.textContent.trim() || b.getAttribute('aria-label')).join('／'));
// R1 從老闆 T1–T6 那六句開始（原句），接第 1 手第一句；教學中的鈕寫「結束重看」、沒有「跳過教學」
// R2 打到一半：按那顆「結束重看」就回到原來那一頁；R3 六句講到一半也離得開；R4 規則卡寫的那條路（對決中→回標題→「?」→重看）：暫停選單裡也有「結束重看」，按了回到打到一半的那一場；沒有在打的一趟＝回標題
// R5 存檔一個字都沒動
async function replay(browser, w, h) {
  const size = `${w}x${h} ${TIER}`, { ctx, page } = await newPage(browser, w, h, { v9: '1' }), bad = { r1: [], r2: [], r3: [], r4: [], r5: [] };
  const scr = () => page.evaluate(() => ({ s: window.__lab.screen(), sheet: !!document.querySelector('.lb-sheet.tutintro'), tut: !!(window.DipLabTut.debug().active), duel: !!document.querySelector('.dl') }));
  const left = async (want, k, at) => { await page.waitForFunction(want => window.__lab.screen() === want && !document.querySelector('.lb-sheet.tutintro') && !window.DipLabTut.debug().active, want, { timeout: 8000 }).catch(() => {}); await sleep(500); const q = await scr(); if (q.s !== want || q.sheet || q.tut || q.duel) bad[k].push(`${at} 沒有回到${want === 'night' ? '來客' : '標題'} ${J(q)}`); const k1 = await saveKey(page); if (k1 !== k0) bad.r5.push(at + ' 存檔變了 ' + k0 + ' → ' + k1); };
  let k0 = '';
  try {
    await seedDone(page, TIER); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(900); k0 = await saveKey(page);
    const six = await openReplay(page, w, h, bad.r1); await inTut(page); let st = await tutNow(page, null, 20000, { settle: 330 }); if (st.id !== 's1a') bad.r1.push('六句之後接到 ' + st.id); let top = await barTx(page); if (!/結束重看/.test(top) || /跳過教學/.test(top)) bad.r1.push('鈕寫的是 ' + top); await shotTo(page, `replay-${TIER}-${w}x${h}-1`);
    await goTo(page, w, h, 's2b'); await tapAt(page, '.tut-skip'); await left('night', 'r2', '第 2 手按「結束重看」'); await shotTo(page, `replay-${TIER}-${w}x${h}-2left`);
    await openReplay(page, w, h, bad.r3, 3); await shotTo(page, `replay-${TIER}-${w}x${h}-3line`); await tapAt(page, '#top [data-a=endreplay]'); await left('night', 'r3', '第 3 句按「結束重看」');
    // 規則卡寫的那條路：對決打到一半 → 回標題 → 「?」→ 重看教學 → 暫停裡按「結束重看」＝回到打到一半的那一場
    await tapAt(page, '#app [data-a=go]'); const ready = () => page.waitForFunction(() => { const A = window.DipLabDuel && window.DipLabDuel.api && window.DipLabDuel.api(); return A && A.phase() === 'choose' && !A.busy(); }, null, { timeout: 15000 }); await ready(); await sleep(600); const at0 = await page.evaluate(() => { const d = window.DipLabDuel.api().duel(); return [d.n, d.e.hp, d.p.hp, d.seed || '', (d.p.hand || []).map(x => x && x.id)].join('|'); });
    await openTitle(page, Q('')); k0 = await saveKey(page); await openReplay(page, w, h, bad.r4); await inTut(page); await goTo(page, w, h, 's1c'); await tapAt(page, '#top [data-a=pause]'); await sleep(450); const pz = await page.evaluate(() => [...document.querySelectorAll('.lb-modal button')].map(b => b.textContent.trim()).filter(Boolean)); if (!pz.includes('結束重看')) bad.r4.push('暫停選單沒有「結束重看」 ' + J(pz)); await shotTo(page, `replay-${TIER}-${w}x${h}-4pause`); await tapAt(page, '.lb-modal [data-a=endreplay]');
    await page.waitForFunction(() => window.__lab.screen() === 'duel' && !window.DipLabTut.debug().active && !document.querySelector('.tut-skip:not([hidden])'), null, { timeout: 8000 }).catch(() => {}); await ready(); await sleep(400); const at1 = await page.evaluate(() => { const d = window.DipLabDuel.api().duel(); return [d.n, d.e.hp, d.p.hp, d.seed || '', (d.p.hand || []).map(x => x && x.id)].join('|'); }); if (at1 !== at0) bad.r4.push('沒有回到打到一半的那一場 ' + at0 + ' → ' + at1); const k2 = await saveKey(page); if (k2 !== k0) bad.r5.push('從標題重看之後存檔變了 ' + k0 + ' → ' + k2);
    // 沒有在打的一趟：從標題重看，離開就回標題
    await page.evaluate(() => { const s = JSON.parse(localStorage.dipGameLab_v1); s.run = null; localStorage.dipGameLab_v1 = JSON.stringify(s); }); await openTitle(page, Q('')); k0 = await saveKey(page); await openReplay(page, w, h, bad.r4, 1); await tapAt(page, '#top [data-a=endreplay]'); await left('title', 'r4', '沒有在打的一趟，第 1 句就離開');
    record('R1', size, !bad.r1.length, bad.r1.join('；') || '先講六句（' + six.map(x => x.slice(0, 6)).join('…、') + '…），接第 1 手；鈕寫「結束重看」');
    record('R2', size, !bad.r2.length, bad.r2.join('；') || '打到第 2 手按下去就回來客'); record('R3', size, !bad.r3.length, bad.r3.join('；') || '六句講到一半也離得開'); record('R4', size, !bad.r4.length, bad.r4.join('；') || '對決中回標題重看：暫停選單（' + pz.join('、') + '）→ 回到打到一半的那一場；沒有在打的＝回標題');
    record('R5', size, !bad.r5.length && !errs(page).length, bad.r5.join('；') || (errs(page).length ? J(errs(page)) : '四種走法存檔一個字都沒動、沒有錯誤'));
  } catch (e) { record('R*', size, false, 'exception ' + e.message + ' ' + J(bad) + ' ' + J(await scr().catch(() => null))); await shotTo(page, `replay-${TIER}-${w}x${h}-err`); }
  await ctx.close();
}

// U1 來客、標題按「?」：沒有「想重看教學」那行（那一頁本來就有「重看教學」的鈕）；U2 對決中按「?」：多一行「想重看教學：回標題，按『？』。」；兩頁都不捲、不切字、字 ≥12px
async function rules(browser, w, h) {
  const size = `${w}x${h}`, { ctx, page } = await newPage(browser, w, h, { v9: '1' }), bad = { u1: [], u2: [] };
  const m = () => page.evaluate(() => { const M = document.querySelector('.lb-modal'), p = M && M.querySelector('.pane'); if (!p) return null; const x = p.querySelector('.wh'), r = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }; return { over: p.scrollHeight - p.clientHeight, mover: M.scrollHeight - M.clientHeight, pane: r(p), wh: x && x.getBoundingClientRect().height > 1 ? { tx: x.textContent, r: r(x), fs: parseFloat(getComputedStyle(x).fontSize), cut: x.scrollWidth > x.clientWidth + 1 } : null, btns: [...p.querySelectorAll('button')].filter(b => b.getBoundingClientRect().width > 1).map(b => ({ t: b.textContent.trim(), r: r(b) })), vw: innerWidth, vh: innerHeight }; });
  const fits = (q, k, at) => { if (!q) { bad[k].push(at + ' 沒打開'); return; } if (q.over > 1 || q.mover > 1) bad[k].push(`${at} 要捲 ${q.over}／${q.mover}`); if (q.pane[1] < 0 || q.pane[3] > q.vh || q.pane[0] < 0 || q.pane[2] > q.vw) bad[k].push(at + ' 出畫面 ' + J(q.pane)); for (const b of q.btns) if (b.r[3] > q.pane[3] + 1) bad[k].push(at + ' 鈕掉出去 ' + J(b)); };
  try {
    await seedDone(page, 'hall'); await tapAt(page, '#top [data-a=help]').catch(() => {}); await sleep(450); let q = await m(); if (q) { fits(q, 'u1', '標題'); if (q.wh) bad.u1.push('標題也有那一行'); await tapAt(page, '.lb-modal [data-x]'); await sleep(300); }
    await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(900); await tapAt(page, '#top [data-a=help]'); await sleep(450); q = await m(); fits(q, 'u1', '來客'); if (q && q.wh) bad.u1.push('來客也有那一行'); if (q && !q.btns.some(b => /重看教學/.test(b.t))) bad.u1.push('來客那一頁沒有「重看教學」'); await tapAt(page, '.lb-modal [data-x]'); await sleep(300);
    await tapAt(page, '#app [data-a=go]'); await page.waitForFunction(() => { const A = window.DipLabDuel && window.DipLabDuel.api && window.DipLabDuel.api(); return A && A.phase() === 'choose' && !A.busy(); }, null, { timeout: 15000 }); await sleep(900); await tapAt(page, '#top [data-a=help]'); await sleep(450); q = await m(); await shotTo(page, `rules-duel-${w}x${h}`);
    fits(q, 'u2', '對決'); if (!q || !q.wh || q.wh.tx !== '想重看教學：回標題，按『？』。') bad.u2.push('沒有那一行 ' + J(q && q.wh)); else { if (q.wh.fs < 12) bad.u2.push('字太小 ' + q.wh.fs); if (q.wh.cut || q.wh.r[0] < q.pane[0] || q.wh.r[2] > q.pane[2] || q.wh.r[3] > q.pane[3]) bad.u2.push('切字 ' + J(q.wh)); for (const b of q.btns) if (over(b.r, q.wh.r)) bad.u2.push('疊到鈕 ' + J(b)); }
    if (q && q.btns.some(b => /重看教學/.test(b.t))) bad.u2.push('對決中居然有「重看教學」的鈕');
    record('U1', size, !bad.u1.length, bad.u1.join('；') || '標題、來客：照舊有「重看教學」的鈕、沒有多那一行、不捲'); record('U2', size, !bad.u2.length && !errs(page).length, bad.u2.join('；') || (errs(page).length ? J(errs(page)) : `對決中多一行「${q.wh.tx}」${q.wh.fs}px、不捲`));
  } catch (e) { record('U*', size, false, 'exception ' + e.message + ' ' + J(bad)); await shotTo(page, `rules-err-${w}x${h}`); }
  await ctx.close();
}

const RUN = { walk, wrong, skip, direct, replay, rules };
if (!RUN[PART]) { console.error('V12T 要是 ' + Object.keys(RUN).join('／')); process.exit(2); }
const browser = await launch();
try {
  for (const [w, h] of sizes) await RUN[PART](browser, w, h);
} finally { await browser.close(); }
const bad = results.filter(r => !r.ok);
console.log('\n教學七手（' + PART + '）：' + (results.length - bad.length) + '／' + results.length + ' 通過');
process.exit(bad.length ? 1 : 0);
