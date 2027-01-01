// tests/e2e-ace30.mjs — 對決畫面上看得到的新東西（2026-12-30；dev/v10/TREE.md、LIST-30.md；裁定 dev/v9/build/RULINGS.md 605 起）：18 張新名盤＋改了效果的那一張、三派「一直有」、天賦樹
// 跑法：LAB_BASE=http://localhost:8910 node tests/e2e-ace30.mjs（預設 390x664；LAB_SIZES 換尺寸；A30_ONLY=smash,T1 只跑幾條；A30_P＝一次開幾頁，預設 4）。一律帶 v9、v16、v17，不看別的 LAB_*。
//   名盤（條目名＝能力代號）：格子寫會做什麼（五個字以內）→ 點開寫的＝設定那一句 →（要先挑的）挑選面板在畫面裡、「先不播」真的沒播 → 播完還是同一手 →
//     接下來好幾手都有效的：「你」那一列多一顆金色小牌子、點它看得到是哪一張 → 照樣出一張、結果框出來、沒有錯誤、沒有小於 12 px 的字
//   T1 三派一直有的小牌子：硬蕊「爆音 ×2」一開始就亮；經典出過一次才亮；冷門剋中存一次才亮，被扣的那一下真的不算
//   T2 整棵點滿：點小牌子看得到點了哪些、點別的地方關掉   T3 打贏那一刻：再版、典藏｜餘音｜全身而退、沒聽過，小結算寫得出來、不用捲   T4 天賦樹關掉：一顆都沒有   T6 要先付聲望的三張，付不起＝灰的   T5 名盤在唱片資訊沒有三個屬性、藏家手上那張照舊有
import { launch, newPage, record, results, sleep, Q, jsClick, waitScreen, openTitle, tapAt } from './e2e-lib.mjs';
const ONLY = (process.env.A30_ONLY || '').split(',').filter(Boolean), P = +(process.env.A30_P || 4), sizes = (process.env.LAB_SIZES || '390x664').split(',').map(s => s.split('x').map(Number));
// chip＝播完「你」那一列要有小牌子；pay＝播之前先付幾點聲望（「現在播」要寫、播完真的少；付不起看 T6）；pick＝要先挑；pre＝先打幾手；hp＝播之前剩幾點；want＝打到這個成立才播（v＝view、d＝那一場）
const ACE = {
  streak: { chip: 1 }, stand: {}, revenge: { hp: 6 }, loan: { chip: 1, hp: 8 }, capIn: { chip: 1 }, regen: { chip: 1, hp: 8 },
  steal: { pick: 1, pre: 2, want: 'd.e.thrown.length > 1' }, improv: {}, ghost: { chip: 1 }, guest: { pick: 1 }, rev: {}, aged: { pre: 3, want: 'v.hand.some(c => c && c.cnd && c.cnd.i < 4)' },
  smash: { pick: 1 }, sweep: {}, mark: { chip: 1, pos: 12, pay: 2 }, shut: { pick: 1, chip: 1, pay: 1 }, bet: { pos: 12, want: 'v.may != null && v.raise != null' }, rest: { pay: 3 }, boom: {} };
const b = await launch(), J = JSON.stringify, sz = s => s.join('x');
const want = k => !ONLY.length || ONLY.includes(k);

// 種一趟：ace 派、哪一種能力、帶哪幾棵樹（tree＝整棵點滿）、副修、第幾位；進到對決
async function start(page, o, q = '') {
  await openTitle(page, Q(q));
  const info = await page.evaluate(o => {
    const E = window.DipLabEngine, C = window.DipLabContent, L = C.v9.ace.list, op = id => (C.v9.ace.abil[id] || {}).op, z = () => ({ hall: {}, pearl: {}, heresy: {} });
    const id = o.op ? [].concat(L.hall, L.pearl, L.heresy).find(x => op(x) === o.op) : C.aces[o.ace], t = ['hall', 'pearl', 'heresy'].find(k => L[k].includes(id));
    const F = C.v9.tal.fac, board = { fac: z(), use: z() };
    for (const f of o.tree || []) { for (const k of Object.keys(F.nodes[f])) board.fac[f][k] = F.nodes[f][k].max || 1; board.use[f] = { 3: F.rows[f][2].nodes[1], 5: F.rows[f][4].nodes[1] }; }
    if (o.sub) board.sub = o.sub;
    const career = { key: 'x', xp: E.careerXpAt(C, o.lv || 20) + 5, spent: {}, off: false, prof: { hall: 0, pearl: 0, heresy: 0 }, pts: { hall: 1560, pearl: 1560, heresy: 1560 }, tree: z(), drawn: [2, 3, 4], banked: true, lastGain: null, board };
    const s = { v: 8, moved9: true, seen: { night: true, apexPick: true, ace10: true, unlockHint: true, aceSwap: true, tip_v8tag: true }, learned: {}, settings: { fastAnim: false, sound: false, autoNext: false }, player: null, run: null,
      runs: [{ seedKey: '20261101', runNo: 1, ace: t, result: 'dead', reached: 4, bestStreak: 2, taken: 1, wins: 3, level: 2, checkpoints: [] }], best: { far: 4, checkpoints: [], bestStreak: 2 }, shelf: {}, relics: [], tutorialDone: true, prologueDone: true, lastAce: t, lastBargain: null, career };
    s.shelf[id] = { at: 'e2e#1', seen: true, own: true, src: 'start' };
    const r = E.newRun(C, Object.assign({ seedKey: '20261106', runNo: 1, ace: t, aceId: id, prologue: false, relics: [] }, E.talentArgs(C, career, {}))); r.tut = false; r.farBefore = 4;
    const ch = E.bargainPolicy(r, C); if (ch) E.choose(r, C, ch); E.jumpTo(r, C, o.pos || 7); r.hp = o.hp || r.maxHp;
    s.run = r; localStorage.setItem('dipGameLab_v1', J(s)); function J(x) { return JSON.stringify(x); }
    const A = C.v9.ace.abil[id]; return { id, tier: t, op: A.op, short: A.short, text: A.text, max: r.maxHp };
  }, o);
  await openTitle(page, Q(q)); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 15000); await sleep(800);
  await jsClick(page, '.lb-night [data-a=go]'); await sleep(800);
  for (let i = 0; i < 40; i++) {
    const st = await page.evaluate(() => [window.__lab.screen(), !!document.querySelector('[data-a=fight]'), document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt').length, !!document.querySelector('.lb-dq .nx.on')]);
    if (st[0] === 'duel') break;
    if (st[1]) await jsClick(page, '[data-a=fight]'); else if (st[2]) await jsClick(page, '.lb-dq .lb-dqopt[data-i="0"]'); else if (st[3]) await jsClick(page, '.lb-dq');
    await sleep(350);
  }
  await page.waitForFunction(() => { const A = window.DipLabDuel && window.DipLabDuel.api && window.DipLabDuel.api(), v = A && A.view(); return !!(v && v.hand && document.querySelector('.dl .hand .tile')); }, null, { timeout: 12000 });
  await sleep(1900); return info;
}
const look = page => page.evaluate(() => {
  const v = window.DipLabDuel.api().view(), t = document.querySelector('.dl .hand .tile[data-i="ace"]'), ch = [...document.querySelectorAll('.dl .s9')].filter(e => e.offsetWidth);
  return { n: v.n, over: !!v.over, why: v.apex && v.apex.why, hp: v.pHp, ehp: v.eHp, tile: t ? t.innerText.replace(/\s+/g, '') : '', chips: ch.map(e => ({ t: e.textContent, st: e.dataset.st, off: e.classList.contains('off') })),
    small: [...new Set([...document.querySelectorAll('.dl *')].filter(e => !e.children.length && e.textContent.trim() && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && parseFloat(getComputedStyle(e).fontSize) < 12 && !e.closest('.lb-cv, .noimg, svg')).map(e => e.className + ':' + e.textContent.trim().slice(0, 8)))].slice(0, 4),
    wide: document.documentElement.scrollWidth - innerWidth };
});
// 出一張：mode win＝挑最划算的那張；lose＝挑會被他剋的。a＝指定哪一種屬性；回真的出了哪一種
const play = (page, mode = 'win', a = null) => page.evaluate(([mode, a]) => {
  const E = window.DipLabEngine, d = window.__lab.rawDuel(), L = E.legalActions(d).filter(x => !x.ace && (!a || x.attr === a)); let best = L[0], bv = -99;
  for (const x of L) { let r = null; try { r = E.v9Tag(d, x, 'raise'); } catch (_) {} const s = mode === 'lose' ? ({ lose: 3 }[r] || 0) : ({ win: 3, tie: 2, hard: 1 }[r] || 0); if (s > bv) { bv = s; best = x; } }
  if (!best) return null; window.DipLabDuel.play({ i: best.i, attr: best.attr }); return best.attr;
}, [mode, a]);
const boxOf = page => page.waitForFunction(() => { const c = document.querySelector('.dl .callout'); return c && c.offsetHeight > 20 && /點一下|繼續/.test(c.innerText) ? c.innerText.replace(/\s+/g, ' ').trim() : null; }, null, { timeout: 12000 }).then(h => h.jsonValue()).catch(() => '');
const next = async page => { await page.evaluate(() => { const e = document.querySelector('.dl'); if (e) e.click(); }); await sleep(1650); };
const errsOf = page => (page._errors || []).filter(e => !/favicon|CORS|ERR_|Failed to load|net::/.test(e));

async function aceCase(op, [w, h]) {
  const o = ACE[op], { ctx, page } = await newPage(b, w, h, { v9: '1', v16: '1', v17: '1', hints: '0' }), bad = []; let info = null, box = '';
  try {
    info = await start(page, { op, pos: o.pos, hp: o.hp });
    await page.evaluate(hp => { const d = window.__lab.rawDuel(); d.p.hp = Math.min(d.p.hp, hp); d.e.hp = d.e.max = Math.max(60, d.e.max); }, o.hp || 14);
    let S = await look(page);
    const ok = () => (o.want ? page.evaluate(q => !!(new Function('v', 'd', 'return ' + q))(window.DipLabDuel.api().view(), window.__lab.rawDuel()), o.want) : true);
    if (info.short.length > 5) bad.push('格子那句超過五個字 ' + info.short);
    for (let k = 0; k < 9 && (S.why || k < (o.pre || 0) || !(await ok())); k++) { await page.evaluate(hp => { const d = window.__lab.rawDuel(); d.p.hp = Math.max(d.p.hp, hp); }, o.hp || 12); await play(page); await boxOf(page); await next(page); S = await look(page); if (S.over) break; }
    if (S.why) bad.push('一直不能播：' + S.why);
    if (!S.tile.includes(info.short.replace(/\s/g, ''))) bad.push(`格子沒寫「${info.short}」：${S.tile}`);
    const open = async () => { await tapAt(page, '.dl .hand .tile[data-i="ace"] .cvw'); await page.waitForSelector('.dl .v9o .a10go', { timeout: 5000 }); await sleep(550); };
    await open();
    const big = await page.evaluate(() => { const o = document.querySelector('.dl .v9o'), r = o.querySelector('.a10go').getBoundingClientRect(); return { t: o.innerText.replace(/\s+/g, ''), now: (document.querySelector('.a10now') || {}).textContent || '', in: r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 }; });
    if (!big.t.includes(info.text.replace(/\s+/g, ''))) bad.push('打開沒寫那一句：' + big.t.slice(0, 80));
    if (!big.now) bad.push('沒有「現在播」那一句'); if (o.pay && !big.now.replace(/\s/g, '').includes(`付${o.pay}聲望`)) bad.push('「現在播」沒寫要付幾點：' + big.now); if (!big.in) bad.push('「播這張」超出畫面');
    await tapAt(page, '.dl .v9o .a10go');
    if (o.pick) {
      await page.waitForSelector('.v9bag.ch', { timeout: 4000 }); await sleep(420);
      const c = await page.evaluate(() => { const e = document.querySelector('.v9bag.ch'), r = e.getBoundingClientRect(); return { n: e.querySelectorAll('.pk:not(.pg)').length, in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, t: e.innerText.replace(/\s+/g, ' ').slice(0, 60) }; });
      if (!c.n || !c.in) bad.push('挑選面板 ' + J(c));
      await page.evaluate(() => { const x = [...document.querySelectorAll('.v9bag.ch button')].find(e => /先不播/.test(e.textContent)); if (x) x.click(); }); await sleep(500);
      const s1 = await look(page); if (s1.why) bad.push('按「先不播」還是播了');
      if (!(await page.evaluate(() => !!document.querySelector('.dl .v9o .a10go')))) await open();
      await tapAt(page, '.dl .v9o .a10go'); await page.waitForSelector('.v9bag.ch', { timeout: 4000 }); await sleep(420);
      await tapAt(page, '.v9bag.ch .pk:not([aria-disabled]):not(.pg)');
    }
    await sleep(300); await page.waitForFunction(() => !window.DipLabDuel.api().busy() && !document.querySelector('.dl').classList.contains('a10run'), null, { timeout: 8000 }); await sleep(700);   // v193：有歌名的多一張字卡，等演完
    const s2 = await look(page); if (s2.n !== S.n) bad.push(`播完不是同一手 ${S.n}→${s2.n}`); if (!s2.why) bad.push('播了但沒記'); if (o.pay && s2.hp !== S.hp - o.pay) bad.push(`要付 ${o.pay} 聲望，${S.hp}→${s2.hp}`);
    const g = s2.chips.filter(c => /^axx/.test(c.st));
    if (o.chip) {
      if (!g.length) bad.push('沒有小牌子');
      else { await tapAt(page, '.dl .s9[data-st="axx"]'); await sleep(350); const p = await page.evaluate(() => { const e = document.querySelector('.dl .tr9p'); return e && !e.hidden ? e.innerText.replace(/\s+/g, ' ') : ''; }); if (!p.replace(/\s/g, '').includes(info.text.replace(/\s/g, ''))) bad.push('點小牌子沒寫是哪一張：' + p); await page.mouse.click(6, Math.round(h * .45)); await sleep(250); }
    } else if (g.length) bad.push('不該有小牌子 ' + J(g));
    if (s2.small.length) bad.push('小於 12 px：' + s2.small.join('、')); if (s2.wide > 0) bad.push('橫向超出 ' + s2.wide);
    if (!(await play(page))) bad.push('播完沒有能出的'); box = await boxOf(page); if (!box) bad.push('結果框沒出來');
    const s3 = await look(page); if (s3.small.length) bad.push('結果框小於 12 px：' + s3.small.join('、'));
    const bx = await page.evaluate(() => { const c = document.querySelector('.dl .callout'); const r = c && c.getBoundingClientRect(); return r ? { b: Math.round(r.bottom), over: c.scrollHeight - c.clientHeight } : null; }); if (!bx || bx.b > h || bx.over > 1) bad.push('結果框放不下 ' + J(bx));
  } catch (e) { bad.push('壞掉 ' + e.message.slice(0, 200)); }
  bad.push(...errsOf(page)); await ctx.close();
  record(op, sz([w, h]), !bad.length, bad.length ? bad.join('；') : `《${info.id}》「${info.short}」${box.slice(0, 80)}`);
}

const T = {
  // 要先付聲望的那三張：付了會歸零＝格子寫「聲望不夠」、大鈕灰的、按下去沒有播
  async T6([w, h]) {
    const bad = [], got = [];
    for (const [op, n] of [['rest', 3], ['mark', 2], ['shut', 1]]) {
      const { ctx, page } = await newPage(b, w, h, { v9: '1', v16: '1', v17: '1', hints: '0' });
      try {
        await start(page, { op, hp: n }); const S = await look(page);
        if (S.why !== 'poor' || S.tile !== '♪名盤聲望不夠' && !S.tile.includes('聲望不夠')) bad.push(`${op} 剩 ${n} 點：${S.why}「${S.tile}」`);
        await tapAt(page, '.dl .hand .tile[data-i="ace"] .cvw'); await page.waitForSelector('.dl .v9o .a10go', { timeout: 5000 }); await sleep(550);
        const g = await page.evaluate(() => { const e = document.querySelector('.dl .v9o .a10go'); return { t: e.innerText.replace(/\s+/g, ''), off: e.classList.contains('off'), now: (document.querySelector('.a10now') || {}).textContent || '' }; });
        if (!g.off || g.t !== '聲望不夠' || !/聲望不夠付/.test(g.now)) bad.push(op + ' 打開 ' + J(g)); got.push(g.now);
        await tapAt(page, '.dl .v9o .a10go'); await sleep(500); const s1 = await look(page); if (s1.hp !== n || s1.why !== 'poor') bad.push(op + ' 灰的還是播了 ' + J([s1.hp, s1.why]));
      } catch (e) { bad.push(op + ' 壞掉 ' + e.message.slice(0, 160)); }
      bad.push(...errsOf(page)); await ctx.close();
    }
    record('T6', sz([w, h]), !bad.length, bad.length ? bad.join('；') : got.join('｜'));
  },
  async T1([w, h]) {
    const bad = [], out = [];
    for (const [ace, st, tx0, off0] of [['heresy', 'trh', '爆音 ×2', false], ['hall', 'trc', '少扣 2', true], ['pearl', 'tro', '不算', true]]) {
      const { ctx, page } = await newPage(b, w, h, { v9: '1', v16: '1', v17: '1', hints: '0' });
      try {
        await start(page, { ace, pos: 7 }); const pick = st.slice(2);
        await page.evaluate(() => { const d = window.__lab.rawDuel(); d.e.hp = d.e.max = 90; });
        const s0 = await look(page), c0 = s0.chips.find(c => c.st === st); out.push(ace + ' ' + J(s0.chips));
        if (!c0 || c0.t !== tx0 || c0.off !== off0) bad.push(`${ace} 開場 ${J(s0.chips)}`);
        // 打到那顆亮起來（硬蕊：打到爆音一次），再打到它真的做事
        let lit = !off0, did = false;
        for (let k = 0; k < 12 && !(lit && did); k++) {
          await page.evaluate(() => { const d = window.__lab.rawDuel(); d.p.hp = d.p.max || Math.max(d.p.hp, 14); });
          const need = await page.evaluate(([a, lit]) => { const E = window.DipLabEngine, d = window.__lab.rawDuel(), L = E.legalActions(d).filter(x => !x.ace); const has = (x, r) => { try { return E.v9Tag(d, x, 'raise') === r; } catch (_) { return false; } };
            if (a === 'h') return L.some(x => x.attr === 'h' && has(x, 'win')) ? ['win', 'h'] : ['win', null]; if (a === 'c') return lit ? ['lose', null] : L.some(x => x.attr === 'c') ? ['win', 'c'] : ['win', null]; return lit ? ['lose', null] : L.some(x => x.attr === 'o' && has(x, 'win')) ? ['win', 'o'] : ['win', null]; }, [pick, lit]);
          await play(page, need[0], need[1]); const box = await boxOf(page), l = await page.evaluate(() => { const l = window.__lab.rawDuel().last; return { k: l.kind, tr: l.tr || null }; });
          const s = await look(page), c = s.chips.find(x => x.st === st); if (c && !c.off) lit = true;
          const x = l.tr || {}; if ((pick === 'h' && x.boom && /爆音/.test(box)) || (pick === 'c' && x.cut && /少扣/.test(box)) || (pick === 'o' && x.dodge && /不算/.test(box))) { did = true; out.push(box.slice(0, 60)); }
          if (s.over) break; await next(page);
        }
        if (!lit) bad.push(ace + ' 那顆一直沒亮'); if (!did) bad.push(ace + ' 一直沒做事');
      } catch (e) { bad.push(ace + ' 壞掉 ' + e.message.slice(0, 160)); }
      bad.push(...errsOf(page)); await ctx.close();
    }
    record('T1', sz([w, h]), !bad.length, bad.length ? bad.join('；') : out.join('；'));
  },
  async T2([w, h]) {
    const { ctx, page } = await newPage(b, w, h, { v9: '1', v16: '1', v17: '1', hints: '0' }), bad = []; let tx = [];
    try {
      await start(page, { ace: 'heresy', lv: 55, tree: ['heresy', 'pearl'], sub: 'pearl' });
      const s = await look(page); if (s.chips.filter(c => /^tr/.test(c.st)).length !== 2) bad.push('主修＋副修要兩顆 ' + J(s.chips));
      for (const [st, f] of [['trh', 'heresy'], ['tro', 'pearl']]) {
        await tapAt(page, `.dl .s9[data-st="${st}"]`); await sleep(380);
        const p = await page.evaluate(f => { const e = document.querySelector('.dl .tr9p'), N = window.DipLabContent.v9.tal.ui.fac.node, F = window.DipLabContent.v9.tal.fac, r = e && e.getBoundingClientRect(), on = f === 'heresy' ? [0, 1, 2, 3, 4] : [0, 1, 2]; const names = [].concat(...on.map(i => (F.rows[f][i].one ? [F.rows[f][i].nodes[1]] : F.rows[f][i].nodes)));
          return e && !e.hidden ? { t: e.innerText.replace(/\s+/g, ' '), miss: names.filter(k => !e.innerText.includes(N[k])).map(k => N[k]), in: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight } : null; }, f);
        if (!p || p.miss.length || !p.in) bad.push(f + ' 清單 ' + J(p)); else tx.push(p.t.slice(0, 60));
        await page.mouse.click(6, Math.round(h * .45)); await sleep(300); if (await page.evaluate(() => { const e = document.querySelector('.dl .tr9p'); return !!(e && !e.hidden); })) bad.push('點別的地方沒關');
      }
    } catch (e) { bad.push('壞掉 ' + e.message.slice(0, 200)); }
    bad.push(...errsOf(page)); await ctx.close(); record('T2', sz([w, h]), !bad.length, bad.length ? bad.join('；') : tx.join('；'));
  },
  async T3([w, h]) {
    const bad = [], out = [];
    for (const [ace, a, ws] of [['hall', 'c', ['再版', '典藏']], ['heresy', 'h', ['餘音']], ['pearl', 'o', ['全身而退', '沒聽過']]]) {
      const { ctx, page } = await newPage(b, w, h, { v9: '1', v16: '1', v17: '1', hints: '0' });
      try {
        await start(page, { ace, lv: 32, tree: [ace], pos: 7 });
        await page.evaluate(() => { const d = window.__lab.rawDuel(); d.p.hp = Math.max(2, Math.ceil(d.p.hp / 2)); });
        for (let k = 0; k < 6; k++) {
          const end = await page.evaluate(a => { const d = window.__lab.rawDuel(); if (!d || d.over) return true; d.e.hp = a === 'h' ? 3 : 1; if (a === 'c') { const t = d.p.tr && d.p.tr.z; d.p.hp = Math.max(d.p.hp, 4); if (t) t.lost = Math.max(t.lost | 0, 8); } if (a === 'o') d.p.tr.z.s = 2; return false; }, a);
          if (end) break; await play(page, 'win', (await page.evaluate(a => { const E = window.DipLabEngine, d = window.__lab.rawDuel(); return E.legalActions(d).some(x => !x.ace && x.attr === a && (a === 'o' || E.v9Tag(d, x, 'raise') === 'win')); }, a)) ? a : null);
          await sleep(3000); await next(page); if (await page.evaluate(() => window.__lab.screen() !== 'duel')) break;
        }
        const t = await page.waitForFunction(() => { const s = document.querySelector('#panel .lb-sheet.tally'); return s && s.querySelector('.tl-note, .tl-go') ? { t: [...s.querySelectorAll('.tl-note')].map(e => e.textContent).join('｜'), sc: s.scrollHeight - s.clientHeight, w: [...s.querySelectorAll('.tl-note')].some(e => e.scrollWidth > e.clientWidth + 1) } : null; }, null, { timeout: 15000 }).then(x => x.jsonValue());
        const hit = ws.filter(x => t.t.includes(x)); out.push(ace + '：' + t.t);
        if (!hit.length || t.sc > 1 || t.w) bad.push(`${ace} 小結算 ${J(t)}`);
      } catch (e) { bad.push(ace + ' 壞掉 ' + e.message.slice(0, 160)); }
      bad.push(...errsOf(page)); await ctx.close();
    }
    record('T3', sz([w, h]), !bad.length, bad.length ? bad.join('；') : out.join('；'));
  },
  async T4([w, h]) {
    const { ctx, page } = await newPage(b, w, h, { v9: '1', v16: '1', v17: '1', hints: '0', tree: '0' }), bad = [];
    try { await start(page, { ace: 'heresy', pos: 7 }); const s = await look(page); if (s.chips.some(c => /^tr/.test(c.st))) bad.push('關掉了還有小牌子 ' + J(s.chips)); await play(page); if (!(await boxOf(page))) bad.push('結果框沒出來'); } catch (e) { bad.push('壞掉 ' + e.message.slice(0, 200)); }
    bad.push(...errsOf(page)); await ctx.close(); record('T4', sz([w, h]), !bad.length, bad.join('；') || '一顆都沒有');
  },
  async T5([w, h]) {
    const { ctx, page } = await newPage(b, w, h, { v9: '1', v16: '1', v17: '1', hints: '0' }), bad = [], n = [];
    try {
      await start(page, { ace: 'pearl', pos: 7 });
      const ids = await page.evaluate(() => [].concat(...['hall', 'pearl', 'heresy'].map(t => window.DipLabContent.v9.ace.list[t]), window.DipLabContent.v9.ace.keep));
      for (const id of ids) {
        const r = await page.evaluate(id => { const C = window.DipLabContent, t = C.cards[id].tier; window.DipLabCardInfo.open(id, { from: 'shelf' }); const m = document.querySelector('.drawcard'), x = m.innerText.replace(/\s+/g, ''), A = m.querySelector('.apx');
          const o = { st: !!m.querySelector('.stats'), row: !!m.querySelector('.acerow'), ns: /名盤不比星|殿堂|流亡|異端/.test(x), fl: (m.querySelector('.apx .fl') || {}).textContent === C.aceTitle[t], ab: !!A && A.innerText.replace(/\s+/g, '').includes(C.v9.ace.abil[id].text.replace(/\s+/g, '')), sy: !!A && A.innerText.replace(/\s+/g, '').includes(C.v9.ace.story[id].replace(/\s+/g, '')) }; window.DipLabCardInfo.close(); return o; }, id);
        if (r.st || r.row || r.ns || !r.fl || !r.ab || !r.sy) bad.push(id + ' ' + J(r)); else n.push(id);
      }
      const his = await page.evaluate(() => { window.DipLabCardInfo.open('barney wilen|zodiac', { from: 'duel:slot-e' }); const m = document.querySelector('.drawcard'), o = { st: !!m.querySelector('.stats'), row: (m.querySelector('.acerow') || {}).textContent, apx: !!m.querySelector('.apx') }; window.DipLabCardInfo.close(); return o; });
      if (!his.st || his.row !== '7 星' || his.apx) bad.push('他手上那張 ' + J(his));
      const oth = await page.evaluate(() => { const C = window.DipLabContent, L = [].concat(...Object.values(C.v9.ace.list), C.v9.ace.keep), id = Object.keys(C.cards).find(k => C.cards[k].tier && !L.includes(k)); window.DipLabCardInfo.open(id, { from: 'shelf' }); const m = document.querySelector('.drawcard'), o = { id, st: !!m.querySelector('.stats'), apx: !!m.querySelector('.apx') }; window.DipLabCardInfo.close(); return o; });
      if (!oth.st || oth.apx) bad.push('不是名盤的頂點唱片 ' + J(oth));
    } catch (e) { bad.push('壞掉 ' + e.message.slice(0, 200)); }
    bad.push(...errsOf(page)); await ctx.close(); record('T5', sz([w, h]), !bad.length, bad.length ? bad.join('；') : n.length + ' 張都沒有三個屬性');
  }
};
const Qx = []; for (const s of sizes) { for (const k of ['T1', 'T3', 'T2', 'T5', 'T4', 'T6']) if (want(k)) Qx.push(() => T[k](s)); for (const op of Object.keys(ACE)) if (want(op)) Qx.push(() => aceCase(op, s)); }
await Promise.all(Array.from({ length: P }, async () => { while (Qx.length) await Qx.shift()(); }));
await b.close();
const no = results.filter(r => !r.ok).length; console.log(`${results.length - no}/${results.length} PASS`); process.exit(no ? 1 : 0);
