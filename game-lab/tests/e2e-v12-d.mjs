// tests/e2e-v12-d.mjs — v12 D 線：對決畫面的字與帳（店主 2026-12-23；規格 D-1、D-2、D-3、D-4、D-7、D-8、D-11 前半、D-12）。純邏輯那一半在 test/v12-d.test.mjs
// 跑法：LAB_BASE=http://localhost:8802 LAB_SIZES=375x548 node tests/e2e-v12-d.mjs（預設五個尺寸；一個尺寸約 75 秒；V12D_ONLY=D1,D3 只跑幾條；V12D_SHOTS＝目錄 → 另存截圖）。一律帶 v9，不看 LAB_V9
//   D1 台上：20 場（第 1 到 20 位、三派王牌、聽膩、三種唱片籤）× 每一手 × 每一張：畫面上寫的詞＝engine v9Tag（剋他／難剋／比星／被剋），讀屏字也是；「剋他」出下去、他照說的出＝一定剋中
//      一手多教一個（hooks.tut.words）：null＝全部畫；給清單＝只畫這幾種，沒教到的那一格空著、位置不動、讀屏不念
//   D2 打開一張（同一批 20 場 × 每一手 × 每一張）：「或改出」兩顆與「出這張」各寫自己的詞＝v9Tag；改這個就剋得到＝那一顆綠框。五種尺寸：字 12 以上、沒切、沒出框、鈕夠大；真手指點「或改出」換得過去；同一個地方再點一下＝換回來，另一顆不動（D2p）
//   D3 結果框的帳：200 手隨機對局（配件、唱片籤、王牌、品味底氣、高粱）餵進真的結果框：畫面小框的數字加起來＝大字、每一顆都看得到、不出框、不捲；真手指打三手：大字＝聲望真的掉的數字
//   D4 猜對他唬你可是剋不動、說一種出一種、王牌掀開的那一手：句子對、放得下、顏色對
//   D7 他名字旁邊「品 n」「底 n」：點了出它自己那一句、再點收掉；沒有就不畫、elByName('e-stat') 找得到
//   D8 打開一張：兩條聲望條上的數字＝engine v9Peek，0 不寫，不蓋到名字那一行
//   D11 「5→4 聽膩」「再一次就膩」：字對、不蓋到屬性標與「換掉這張」
//   D12 虛線框不壓字、上一手的專輯名下緣不切、王牌換屬性的金框剛好包住字
//   D0 ?v9=0（舊規則）：上面這些一個元素都沒有（只跑第一個尺寸）
import fs from 'fs';
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, waitScreen, duelReady, seedRun, openTitle, tapAt, noScroll, scrollOk } from './e2e-lib.mjs';

const ONLY = (process.env.V12D_ONLY || '').split(',').filter(Boolean), want = k => !ONLY.length || ONLY.includes(k);
const sizes = process.env.LAB_SIZES ? SIZES : [[390, 664], [375, 548], [430, 932], [360, 640], [393, 671]], J = x => JSON.stringify(x);
const SHOTS = process.env.V12D_SHOTS ? process.env.V12D_SHOTS.replace(/\/+$/, '') + '/' : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const shot = async (page, name) => { if (SHOTS) { const v = page.viewportSize(); await page.screenshot({ path: `${SHOTS}${name}-${v.width}x${v.height}.png` }); } };
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7color', 'tip_v7hint', 'tip_v7look', 'tip_v7back', 'tip_v7read', 'tip_v7name', 'tip_v8tag'];
const SEEN = Object.assign({ night: true, apexPick: true, ace10: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, encore: true, v7backs: true, giftFirst: true }, Object.fromEntries(TIPS.map(k => [k, true])));
const MAIN = { v7: '1', v9: '1', runNo: 2, ace: 'hall', ownAces: ['hall'], seedKey: '20261107', hp: 13, maxHp: 13, atk: 2, def: 1, level: 4, seen: SEEN, autoNext: false };
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));

async function toDuel(page, seed = {}, o = {}) {
  const q = o.q || Q('');
  await openTitle(page, q).catch(() => openTitle(page, q));
  await seedRun(page, Object.assign({}, MAIN, seed));
  if (o.patch) await page.evaluate(src => { const s = JSON.parse(localStorage.getItem('dipGameLab_v1')); (0, eval)('(' + src + ')')(s.run, s); localStorage.setItem('dipGameLab_v1', JSON.stringify(s)); }, String(o.patch));
  await openTitle(page, q).catch(() => openTitle(page, q));
  await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(700);
  if (await page.$('.lb-sheet.lineup [data-a=luGo]')) { await jsClick(page, '.lb-sheet.lineup [data-a=luGo]'); await sleep(600); }
  await jsClick(page, '[data-a=go]'); const ok = await duelReady(page, 30000); await sleep(o.settle == null ? 700 : o.settle); return ok;
}
const open = async (page, i) => { await tapAt(page, `.dl .hand .tile[data-i="${i}"]`); await sleep(450); };

// 頁面裡用的小工具：隨機開一場（真引擎）、把一場掛上真的對決畫面、讀台上的詞
const inPage = () => {
  const E = window.DipLabEngine, C = window.DipLabContent, L = window.DipLabDuel, wrap = document.querySelector('.lb-duelwrap'), U = C.v9.duel.ui, X = window.__v12d = {};
  X.rnd = E.makeRng(20261223);
  const pick = (a, n) => { const b = a.slice(), o = []; while (o.length < n && b.length) o.push(b.splice(Math.floor(X.rnd() * b.length), 1)[0]); return o; };
  X.fight = (k, pos) => {
    const ace = E.TIERS[k % 3], relics = pick(Object.keys(C.relics), 1 + Math.floor(X.rnd() * 3)), r = E.newRun(C, { seedKey: 'v12d-e' + k, runNo: 2, ace, prologue: false, relics, cond: k % 2 ? false : undefined, v16: false });   // 單數場＝聽膩的舊規則、雙數場＝片況
    const bp = E.bargainPolicy(r, C); if (bp) E.choose(r, C, bp); if (pos > 1) E.jumpTo(r, C, pos);
    r.relics = relics; r.atk = Math.floor(X.rnd() * 5); r.def = Math.floor(X.rnd() * 4); r.hp = r.maxHp = 40; r.level = 4;
    r.tag = r.tag || {}; r.bag.forEach(id => { if (X.rnd() < .4) r.tag[id] = ['first', 'mint', 'sign'][Math.floor(X.rnd() * 3)]; });
    if (r.wear) r.bag.forEach(id => { if (X.rnd() < .4) r.wear[id] = { g: Math.floor(X.rnd() * 5), n: Math.floor(X.rnd() * 3) }; });
    if (r.cond) r.bag.forEach(id => { if (X.rnd() < .6) r.cond.c[id].h = 1 + Math.floor(X.rnd() * 6); });
    for (const ch of E.lineupPrep(r, C)) E.choose(r, C, ch);
    if (r.lineupDue && E.runPolicy(r, C)) E.choose(r, C, E.runPolicy(r, C));
    const f = E.startFight(r, C, {}); if (!f) return null; f.duel.e.hp = f.duel.e.max = 60; return { d: f.duel, r };
  };
  X.mount = (f, tut) => { L.mount(wrap, { duel: f.d, run: f.r, content: C, hooks: Object.assign({ settings: () => ({ fastAnim: true, autoNext: true }) }, tut ? { tut } : {}) }); return L.api(); };
  const W = x => (x === 'unk' ? C.v7.ui.backHidMark : U.word[x] || '');
  const vis = e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  // 一個放詞的地方 → [實線的詞, 虛線的詞]（沒有＝空字串）；字與 data-w 對不上也算錯
  const pair = (box, sel) => [false, true].map(d => { const e = [...box.querySelectorAll('.v9w')].filter(vis).find(x => x.classList.contains('d') === d && (!sel || x.matches(sel))); return e ? (e.textContent === W(e.dataset.w) ? e.dataset.w : '字不對：' + e.textContent) : ''; });
  const exp = (d, act) => ['raise', 'may'].map(k => E.v9Tag(d, act, k) || '');
  X.board = (d, only) => {
    const v = E.view(d), bad = []; let n = 0; const seen = {};
    document.querySelectorAll('.dl .hand .tile:not(.ace)').forEach(t => {
      const i = +t.dataset.i, c = v.hand[i], w = v.words && v.words[i]; if (!c) return;
      const at = w ? w.attr : E.topAttr(c), ab = t.querySelector('.v7c'), got = pair(t), ex = v.words ? exp(d, { i, attr: at }).map(x => (only && !only.includes(x) ? '' : x)) : ['', ''];
      n++; got.concat(ex).forEach(x => { if (x) seen[x] = (seen[x] || 0) + 1; });
      if (JSON.stringify(got) !== JSON.stringify(ex)) bad.push([i, at, got, ex]);
      if (ab && ab.dataset.a && ab.dataset.a !== at) bad.push([i, '屬性標', ab.dataset.a, at]);
      const al = t.getAttribute('aria-label') || (t.querySelector('[aria-label]') || { getAttribute: () => '' }).getAttribute('aria-label') || '';
      ex.forEach((x, k) => { const s = (k ? U.wordMayAria : U.wordAria).split('{w}')[0]; if (x && !al.includes(s + (x === 'unk' ? C.v7.ui.backHid || '' : W(x)))) bad.push([i, '讀屏少了', x, al]); if (!x && al.includes(s)) bad.push([i, '讀屏多了', al]); });
    });
    return { n, bad, seen };
  };
  X.opened = (d, i) => {
    const A = L.api(), v = E.view(d), bad = []; A.select(i); const s = A.debug().sel; if (!s) return { bad: [[i, '打不開']] };
    const go = document.querySelector('.dl .v9o .v9go'), cur = s.attr, curW = exp(d, { i, attr: cur }); let best = 0;
    if (JSON.stringify(pair(go)) !== JSON.stringify(curW)) bad.push([i, 'go', cur, pair(go), curW]);
    const al = [...document.querySelectorAll('.dl .v9o .v9alt')]; if (al.length !== 2) bad.push([i, '或改出幾顆', al.length]);
    al.forEach(b => { const a = b.dataset.a, ex = exp(d, { i, attr: a }), g = pair(b), bs = ex[0] === 'win' && curW[0] !== 'win'; if (JSON.stringify(g) !== JSON.stringify(ex)) bad.push([i, a, g, ex]); if (b.classList.contains('best') !== bs) bad.push([i, a, '綠框', b.classList.contains('best'), bs]); if (bs) best++; });
    const k = v.words && v.words[i]; if (k && (k.eq || k.alt) && cur !== k.attr) bad.push([i, '預設先選的不是對你最好的那一面', cur, k.attr]);
    const pk = E.v9Peek(d, { i, attr: cur }), nE = document.querySelector('.dl .v9pn.e'), nP = document.querySelector('.dl .v9pn.p'), tx = e => (e.hidden ? '' : e.textContent), wE = pk && pk.e && pk.e.hit > 0 ? '−' + pk.e.hit : '', wP = pk && pk.p && pk.p.hit > 0 ? '−' + pk.p.hit : '';
    if (tx(nE) !== wE || tx(nP) !== wP) bad.push([i, '斜線的數字', tx(nE), wE, tx(nP), wP]);
    A.select(null); return { bad, best, num: [wE, wP], eq: !!(k && k.eq) };
  };
  return typeof L.mount === 'function';
};

const S = {};
// ---------------- D1＋D2＋D8 的內容：20 場 × 每一手 ----------------
S.D1 = async (page, size) => {
  await toDuel(page, { pos: 3, hp: 40, maxHp: 40 }, { q: Q('&fast=1'), settle: 200 }); await page.evaluate(inPage);
  const r = await page.evaluate(async () => {
    const E = window.DipLabEngine, C = window.DipLabContent, X = window.__v12d, o = { fights: 0, hands: 0, tiles: 0, bad: [], seen: {}, said: 0, win: 0, broke: [], open: 0, best: 0, eq: 0, num: 0 };
    for (let k = 0; k < 20; k++) {
      const f = X.fight(k, k + 1); if (!f) continue; const A = X.mount(f), d = f.d; o.fights++;
      for (let t = 0; t < 9 && !d.over; t++) {
        if (t) A.rerender(); const v = E.view(d), b = X.board(d); o.hands++; o.tiles += b.n; b.bad.forEach(x => o.bad.push(['台上', k + 1, d.n].concat(x))); Object.entries(b.seen).forEach(([q, n]) => { o.seen[q] = (o.seen[q] || 0) + n; });
        v.hand.forEach((c, i) => { if (!c) return; const op = X.opened(d, i); o.open++; op.bad.forEach(x => o.bad.push(['打開', k + 1, d.n].concat(x))); o.best += op.best || 0; o.eq += op.eq ? 1 : 0; o.num += (op.num || []).filter(Boolean).length; });
        const wi = (v.words || []).findIndex(w => w && w.tag === 'win'), act = wi >= 0 && X.rnd() < .8 ? { i: wi, attr: v.words[wi].attr } : E.policies.thoughtful(d, E.makeRng(7 + t), {}, C), said = d.plan && v.raise != null && d.plan.ri === d.plan.idx, tag = act.i != null && v.raise != null ? E.v9Tag(d, act, 'raise') : null;
        const ev = E.resolveTurn(d, act), cl = (ev.events || ev).find(x => x.t === 'clash'); if (said && tag === 'win') { o.said++; if (cl.kind === 'counter') o.win++; else o.broke.push([k + 1, cl]); }
      }
    }
    return o;
  });
  record('D1', size, r.fights === 20 && r.hands >= 100 && !r.bad.length && ['win', 'hard', 'tie', 'lose'].every(k => r.seen[k] > 0) && r.said > 20 && r.said === r.win && !errs(page).length,
    `${r.fights} 場 ${r.hands} 手 ${r.tiles} 張：畫面上的詞＝v9Tag（${Object.entries(r.seen).map(([k, n]) => k + '×' + n / 2).join(' ')}）；「剋他」、他照說的出 ${r.said} 手，剋中 ${r.win}；不對 ${J(r.bad.slice(0, 6))} ${J(r.broke.slice(0, 2))}${errs(page).slice(0, 2)}`);
  record('D2', size, r.best > 0 && r.eq > 0 && !r.bad.some(x => x[0] === '打開'), `每一手把台上每一張都打開（${r.open} 次）：「或改出」兩顆、「出這張」的詞＝v9Tag；改這個就剋得到＝綠框 ${r.best} 次；並列最高、先選對你最好的那一面 ${r.eq} 次；斜線數字＝v9Peek（寫了 ${r.num} 個）`);
  // 一手多教一個：hooks.tut.words
  const w = await page.evaluate(() => {
    const X = window.__v12d, E = window.DipLabEngine, out = {}, run = (name, words) => {
      X.rnd = E.makeRng(5); const f = X.fight(4, 5), d = f.d; const A = X.mount(f, words === undefined ? null : { words: () => words }); const all = []; let bad = [], n = 0, seen = {};
      for (let t = 0; t < 8 && !d.over; t++) { if (t) A.rerender(); const b = X.board(d, Array.isArray(words) ? words : null); bad = bad.concat(b.bad); n += b.n; Object.keys(b.seen).forEach(k => { seen[k] = 1; }); all.push([...document.querySelectorAll('.dl .hand .tile')].map(e => { const r = e.getBoundingClientRect(), q = e.querySelector('.v7c'); return [r.left, r.top, r.width, r.height, q ? q.getBoundingClientRect().height : 0].map(Math.round).join(); }).join('|')); E.resolveTurn(d, E.legalActions(d)[0]); }
      out[name] = { bad: bad.slice(0, 4), n, seen: Object.keys(seen).sort(), geo: all.join('/') }; };
    run('none', undefined); run('null', null); run('two', ['tie', 'win']); run('zero', []); return out;
  });
  record('D1w', size, !w.none.bad.length && !w.null.bad.length && !w.two.bad.length && !w.zero.bad.length && J(w.none.seen) === J(w.null.seen) && w.null.seen.length >= 3 && J(w.two.seen) === J(['tie', 'win']) && !w.zero.seen.length && w.null.geo === w.two.geo && w.null.geo === w.zero.geo,
    `教學一手多教一個：沒給 ${w.none.seen}；null ${w.null.seen}；只教 tie、win → ${w.two.seen}；一個都還沒教 → 「${w.zero.seen}」；每一張的位置、屬性標的高都沒變 ${w.null.geo === w.two.geo && w.null.geo === w.zero.geo}；不對 ${J([w.none.bad, w.null.bad, w.two.bad, w.zero.bad].filter(x => x.length))}`);
};
// ---------------- D2＋D8＋D12：版面（真手指） ----------------
S.D2 = async (page, size, w, h) => {
  let r = null;
  for (const pos of [3, 4, 6, 7, 8]) {   // 找一手「現在選的剋不到、改出一種就剋得到、而且他有也可能那張」：同一場一直往下打
    await toDuel(page, { pos, hp: 20, maxHp: 20 }, { q: Q('&fast=1'), settle: 300 });
    r = await page.evaluate(async () => { const D = window.DipLabDuel.api(), E = window.DipLabEngine, C = window.DipLabContent, d = D.duel();
      for (let k = 0; k < 40 && !d.over; k++) { const v = E.view(d); for (let i = 0; v.words && i < v.hand.length; i++) { const q = v.words[i]; if (!q || !v.hand[i] || q.tag === 'win' || !q.tagMay) continue; const a = ['c', 'o', 'h'].find(x => x !== q.attr && E.v9Tag(d, { i, attr: x }, 'raise') === 'win'); if (a) { D.rerender(); return { i, a, was: q.attr }; } } E.resolveTurn(d, E.policies.thoughtful(d, E.makeRng(7), {}, C)); }
      return null; }); if (r) break;
  }
  if (!r) return record('D2v', size, false, '找不到那一手');
  await sleep(500); await open(page, r.i);
  const look = () => page.evaluate(() => {
    const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }, q = s => document.querySelector(s), one = (b, id) => { const br = R(b); return { id, box: [br.w, br.h].map(Math.round), words: [...b.querySelectorAll('.v9w')].map(e => { const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(), x = R(e), s = getComputedStyle(e); return { t: e.textContent, w: e.dataset.w, d: e.classList.contains('d'), fs: parseFloat(s.fontSize), in: x.l >= br.l - 0.5 && x.r <= br.r + 0.5 && x.t >= br.t - 0.5 && x.b <= br.b + 0.5, cut: t.left < x.l + parseFloat(s.borderLeftWidth) - 0.6 || t.right > x.r - parseFloat(s.borderRightWidth) + 0.6, st: s.borderTopStyle }; }), best: b.classList.contains('best') }; };
    const alts = [...document.querySelectorAll('.dl .v9o .v9alt')].map(b => one(b, b.dataset.a)), go = one(q('.dl .v9o .v9go'), 'go'), col = R(q('.dl .v9o .v9go').parentNode), cv = R(q('.dl .v9o .v9cv')), hp = s => { const e = q(s); return e && !e.hidden ? R(e) : null; };
    const top = s => { const e = q(s); return e ? R(e) : null; }, X = (a, b) => !!a && !!b && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;
    const pn = [['e', '.dl .v9pn.e', '.dl .dl-e .nmrow'], ['p', '.dl .v9pn.p', '.dl .dl-p .nmrow']].map(([k, s, m]) => { const e = q(s), n = hp(s), bar = e ? R(e.parentNode) : null; return { k, t: n ? e.textContent : '', hit: n ? [...q(m).querySelectorAll('*')].filter(z => !z.children.length && z.textContent.trim() && getComputedStyle(z).visibility !== 'hidden').some(z => { const g = document.createRange(); g.selectNodeContents(z); const y = g.getBoundingClientRect(); return X(n, { l: y.left, r: y.right, t: y.top + 1, b: y.bottom - 1 }); }) : false, out: n ? n.l < bar.l - 1.5 || n.r > bar.r + 1.5 : false, fs: n ? parseFloat(getComputedStyle(e).fontSize) : 0 }; });
    return { alts, go, col, cv, pn, sel: window.DipLabDuel.api().debug().sel, colOver: alts.concat([go]).some(b => b.box[0] > col.w + 1) };
  });
  const a = await look(); await shot(page, 'd2-open');
  await tapAt(page, `.dl .v9o .v9alt[data-a="${r.a}"]`); await sleep(400);
  const b = await look(); await shot(page, 'd2-alt'); const sc = await noScroll(page);
  const all = x => x.alts.concat([x.go]), okw = x => all(x).every(y => y.words.length >= 1 && y.words.every(z => z.in && !z.cut && z.fs >= 12 && (z.d ? z.st === 'dashed' : z.st === 'solid')));
  record('D2v', size, okw(a) && okw(b) && a.alts.find(x => x.id === r.a).best && !b.alts.some(x => x.best) && b.sel.attr === r.a && b.go.words[0].w === 'win' && a.go.words[0].w !== 'win' && all(a).every(x => x.box[0] >= 44 && x.box[1] >= 44) && !a.colOver && scrollOk(sc) && !errs(page).length,
    `打開：出這張（${a.go.words.map(x => (x.d ? '虛' : '') + x.t)}）${J(a.go.box)}、或改出 ${a.alts.map(x => `${x.id}（${x.words.map(z => (z.d ? '虛' : '') + z.t)}）${J(x.box)}${x.best ? ' 綠框' : ''}`).join('、')}；點 ${r.a} → 出這張（${b.go.words.map(x => (x.d ? '虛' : '') + x.t)}）、綠框收掉 ${!b.alts.some(x => x.best)}；捲 ${J(sc)}`);
  record('D8', size, a.pn.concat(b.pn).every(x => !x.hit && !x.out && (!x.t || x.fs >= 12)) && b.pn[0].t !== '' && !errs(page).length, `斜線上的數字：打開 ${a.pn.map(x => x.k + (x.t || '不寫'))}、改出之後 ${b.pn.map(x => x.k + (x.t || '不寫'))}；蓋到名字那一行 ${a.pn.concat(b.pn).some(x => x.hit)}、超出聲望條 ${a.pn.concat(b.pn).some(x => x.out)}`);
  // 同一個地方點兩下＝換過去再換回來，另外那顆不動（MERGED「或改出」：原本換一次兩顆就換位置，連點變成第三種）。台上每一張、上下兩顆都點
  const at = k => page.evaluate(k => { const e = document.querySelectorAll('.dl .v9o .v9alt'), S = window.DipLabDuel.debug().sel, b = e[k] && e[k].getBoundingClientRect(); return { cur: S && S.attr, l: [...e].map(x => x.dataset.a), x: b ? b.left + b.width / 2 : 0, y: b ? b.top + b.height / 2 : 0 }; }, k);
  const bad = []; let taps = 0; const start = {};
  for (let i = 0; i < 5; i++) {
    if (i !== r.i || !(await page.$('.dl .v9o .v9alt'))) { if (await page.$('.dl .v9o .v9alt')) await tapAt(page, `.dl .v9tab[data-i="${i}"]`); else await open(page, i); await sleep(420); }
    for (const k of [0, 1]) { const p = await at(k); start[p.cur] = 1; await page.touchscreen.tap(p.x, p.y); await sleep(120); const m = await at(k); await page.touchscreen.tap(p.x, p.y); await sleep(120); const z = await at(k); taps += 2;
      if (m.cur !== p.l[k] || m.l[k] !== p.cur || m.l[1 - k] !== p.l[1 - k] || z.cur !== p.cur || J(z.l) !== J(p.l)) bad.push([i, k, p.cur + p.l, m.cur + m.l, z.cur + z.l]); }
  }
  record('D2p', size, !bad.length && taps === 20 && Object.keys(start).length > 1 && !errs(page).length, `或改出：同一個地方點兩下＝換回來、另一顆不動（點 ${taps} 下，從 ${Object.keys(start)} 開始）；不對 ${J(bad)}`);
};
// ---------------- D3：結果框的帳 ----------------
const boxLook = () => {
  const c = document.querySelector('.dl .callout'), cr = c.getBoundingClientRect(), inB = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.left >= cr.left - 0.5 && b.right <= cr.right + 0.5 && b.top >= cr.top - 0.5 && b.bottom <= cr.bottom + 0.5; };
  const readN = t => { const m = /([+−]?)(\d+)(?!.*\d)/.exec(String(t).replace(/（.*?）/g, '')); return m ? (m[1] === '−' ? -1 : 1) * +m[2] : 0; };
  const rows = [...c.querySelectorAll('.l2 .lr')].map(r => { const v = r.querySelector('.v'), n = [...r.querySelectorAll('.ns')]; return { v: v.textContent, big: +((/−(\d+)/.exec(v.textContent) || [])[1] || 0), who: v.textContent.trim()[0], list: n.map(e => e.textContent), sum: n.reduce((s, e) => s + readN(e.textContent), 0), out: n.concat([v]).filter(e => !inB(e)).map(e => e.textContent) }; });
  const side = [...c.querySelectorAll('.v9sd .ns')].map(e => ({ t: e.textContent, in: inB(e) })), l3 = c.querySelector('.l3'), l4 = c.querySelector('.l4');
  const hit = (a, b) => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); return Math.min(x.right, y.right) - Math.max(x.left, y.left) > 0.5 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 0.5; };
  const all = [...c.querySelectorAll('.l1, .l2 .v, .ns, .l3, .l4')].filter(e => e.textContent.trim() && e.getBoundingClientRect().width); let over = null;
  for (let i = 0; i < all.length && !over; i++) for (let j = i + 1; j < all.length; j++) if (hit(all[i], all[j]) && !/^(l3|l4)/.test(all[j].className) ) { over = [all[i].textContent, all[j].textContent]; break; }
  const nm = document.querySelector('.dl .dl-p > .nmrow').getBoundingClientRect(), D = window.DipLabDuel.debug();
  return { rows, side, l1: c.querySelector('.l1').textContent, l3: l3.textContent, l3in: !l3.textContent || (inB(l3) && l3.scrollWidth <= l3.clientWidth + 1), l34: !!(l3.textContent && l4.textContent && hit(l3, l4)), over, c9: D.call9, gap: nm.top - cr.bottom, small: [...c.querySelectorAll('.l1, .v, .ns, .l3, .l4')].filter(e => e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12).length };
};
S.D3 = async (page, size) => {
  await toDuel(page, { pos: 6, hp: 40, maxHp: 40 }, { q: Q('&fast=1'), settle: 200 }); await page.evaluate(inPage);
  const r = await page.evaluate(async ([src]) => {
    const E = window.DipLabEngine, C = window.DipLabContent, X = window.__v12d, look = (0, eval)('(' + src + ')'), o = { hands: 0, bad: [], names: {}, two: 0, most: 0, tall: 0, longest: '' };
    X.rnd = E.makeRng(77); let A = null;
    for (const odd of [1, 0]) { A = X.mount(X.fight(odd ? 1 : 2, 6)); const lim = o.hands + 100;   // 籤名照掛著的那一場：舊的一趟（聽膩）叫近全新、片況的一趟叫平整；各一百手
    for (let k = 0; o.hands < lim && k < 60; k++) {
      const f = X.fight(100 + k * 2 + odd, 1 + Math.floor(X.rnd() * 25)); if (!f) continue; const d = f.d; if (X.rnd() < .3) d.p.drink = { k: 3, n: 3, kind: 'sorghum' };
      for (let t = 0; t < 8 && !d.over && o.hands < lim; t++) {
        if (E.canApex(d) && X.rnd() < .6) E.activateApex(d, {});
        const ev = E.resolveTurn(d, E.policies.thoughtful(d, E.makeRng(k * 9 + t), {}, C)), cl = (ev.events || ev).find(x => x.t === 'clash'); if (!cl) continue; o.hands++;
        A._callout(cl, { duel: d, wait: true, pre: t === 0 && X.rnd() < .5 ? ['放大鏡：他 −2'] : null }); const b = look(), want = [['你', cl.toP | 0], ['他', cl.toE | 0]];
        const ctx = [cl.kind, cl.toE, cl.toP, b.rows.map(x => x.v + '＝' + x.list.join(' ')).join('；')];
        for (const [who, n] of want) { const rw = b.rows.find(x => x.who === who && (x.list.length || x.big)); if (n > 0 && (!rw || rw.big !== n || rw.sum !== n)) o.bad.push(['加不起來', who, n].concat(ctx)); if (!n && rw && rw.sum !== 0) o.bad.push(['沒扣卻有數字', who].concat(ctx)); }
        if (b.rows.some(x => x.out.length) || b.side.some(x => !x.in)) o.bad.push(['有一顆看不到', b.rows.map(x => x.out), b.side].concat(ctx));
        if (b.rows.some(x => x.list.some(t2 => t2.indexOf('其他') === 0))) o.bad.push(['有「其他」'].concat(ctx));
        if (b.over || b.l34 || !b.l3in) o.bad.push(['字疊到或切到', b.over, b.l34, b.l3].concat(ctx)); if (b.small) o.bad.push(['小於 12 px', b.small]);
        if (!b.c9 || b.c9.over > 0 || b.gap < 0) o.bad.push(['框太高', b.c9, b.gap].concat(ctx));
        if (b.rows.length === 2) o.two++; const m = Math.max(...b.rows.map(x => x.list.length)); if (m > o.most) o.most = m; if (b.c9.h > o.tall) { o.tall = b.c9.h; o.longest = ctx[3]; }
        b.rows.forEach(x => x.list.forEach(t2 => { const q = t2.replace(/（.*?）/g, '').replace(/ [+−]\d+$/, '').replace(/\d+/g, 'n'); o.names[q] = (o.names[q] || 0) + 1; }));
      }
    } }
    A._callout(null); return o;
  }, [String(boxLook)]);
  const sc = await noScroll(page);
  record('D3', size, r.hands === 200 && !r.bad.length && r.most >= 4 && r.two > 0 && ['品味', '底氣', '他的品味', '他的底氣', '首版', '近全新', '平整'].every(k => r.names[k] > 0) && scrollOk(sc) && !errs(page).length,
    `200 手隨機對局：小框的數字加起來＝大字、每一顆都看得到；最多一排 ${r.most} 顆、兩邊都扣 ${r.two} 手、最高 ${r.tall} px；出現過 ${Object.keys(r.names).length} 種（${Object.keys(r.names).slice(0, 14).join('、')}…）；不對 ${r.bad.length} ${J(r.bad.slice(0, 4))}；捲 ${J(sc)} ${errs(page).slice(0, 2)}`);
};
// 真手指打三手：大字＝聲望真的少了幾點（那一手有回聲望的另外算）。newRun 只收一件開局配件，三件要直接寫進存檔（patch）
S.D3r = async (page, size, w, h) => {
  await toDuel(page, { pos: 6, atk: 2, def: 1, hp: 30, maxHp: 30 }, { settle: 600, patch: r => { r.relics = ['obi', 'dustcover', 'tube']; } }); const out = [], bad = [];
  for (let k = 0; k < 3; k++) {
    if (!await page.waitForFunction(() => { const A = window.DipLabDuel.api(), D = window.DipLabDuel.debug(); return A && D && !A.busy() && D.phase === 'choose' && !D.held; }, null, { timeout: 15000 }).then(() => true, () => false)) { bad.push('第 ' + (k + 1) + ' 手沒開始'); break; }
    await sleep(500); const st = await page.evaluate(() => { const v = window.DipLabDuel.api().view(); const g = (v.words || []).findIndex(x => x && x.tag === 'win'); return v.over ? null : { i: g < 0 ? 0 : g, hp: [v.pHp, v.eHp] }; }); if (!st) break;
    await open(page, st.i); await tapAt(page, '.dl .v9o .v9go');
    if (!await page.waitForFunction(() => { const c = document.querySelector('.dl .callout'); return c && c.classList.contains('on') && window.DipLabDuel.api().waiting(); }, null, { timeout: 15000 }).then(() => true, () => false)) { bad.push('第 ' + (k + 1) + ' 手沒停住'); break; }
    await sleep(500); const b = await page.evaluate(src => { const o = (0, eval)('(' + src + ')')(), d = window.DipLabDuel.api().duel(), cl = window.DipLabDuel.debug().hands.slice(-1)[0].evs.find(e => e.t === 'clash'); return Object.assign(o, { hp: [d.p.hp, d.e.hp], heal: (cl.heal | 0) + ((cl.notes || []).reduce((s, n) => s + (n && /^(heal|leech|insider)$/.test(n.kind || '') ? n.n | 0 : 0), 0)), n: cl.n }); }, String(boxLook));
    if (k === 0) await shot(page, 'd3-hand1'); const big = who => (b.rows.find(x => x.who === who) || { big: 0 }).big;
    const dP = st.hp[0] - b.hp[0] + b.heal, dE = st.hp[1] - b.hp[1];
    if (big('你') !== dP && !(b.hp[0] <= 0) || big('他') !== dE && !(b.hp[1] <= 0) || b.rows.some(x => x.sum !== x.big) || b.rows.some(x => x.out.length) || b.c9.over > 0) bad.push([b.n, b.rows, st.hp, b.hp]);
    if ((b.n === 1) !== b.side.some(x => /^開打前.*真空管/.test(x.t))) bad.push(['開打前就生效的配件只寫在第 1 手的另外一行、不算進大字', b.n, b.side]);
    out.push(`第 ${b.n} 手 ${b.rows.map(x => x.v + '＝' + x.list.join(' ')).join('；')}${b.side.length ? '｜' + b.side.map(x => x.t).join('｜') : ''}（聲望 你 ${st.hp[0]}→${b.hp[0]}、他 ${st.hp[1]}→${b.hp[1]}）`);
    await sleep(350); await page.touchscreen.tap(w / 2, h * .52);
  }
  record('D3r', size, out.length >= 2 && !bad.length && !errs(page).length, `真的打：${out.join('；')}；不對 ${J(bad)} ${errs(page).slice(0, 2)}`);
};
// ---------------- D4：那一句 ----------------
S.D4 = async (page, size) => {
  await toDuel(page, { pos: 6 }, { settle: 300 }); const H = (attr, kind) => ({ attr, kind: kind || 'one', line: 'x' });
  const cases = [
    ['gap', { n: 2, pAttr: 'o', eAttr: 'c', pStar: 4, eStar: 7, pBase: 4, kind: 'mirrorLose', toE: 0, toP: 3, blocked: 'gap', by: 'e', bluff: true, hint: H('h'), notes: [] }, '你猜對了他要唬你，可惜他高你 3 星。', 'Q', /剋不動/],
    ['gapAce', { n: 2, pAttr: 'o', eAttr: 'c', pStar: 2, eStar: 7, pBase: 2, kind: 'mirrorLose', toE: 0, toP: 5, blocked: 'gap', by: 'e', bluff: true, trick: 'again', hint: H('h'), enc: { give: 'again', mode: 'apex', any: true }, notes: [] }, '你猜對了他要唬你，可惜他高你 5 星。', 'Q', /剋不動/],
    ['said', { n: 3, pAttr: 'h', eAttr: 'c', pStar: 4, eStar: 5, pBase: 4, kind: 'countered', toE: 0, toP: 5, blocked: null, bluff: true, why: 'read', rel: 'mirror', hint: H('o'), notes: [] }, '他唬你！他說冷門，出的是經典。', 'O'],
    ['saw', { n: 3, pAttr: 'o', eAttr: 'c', pStar: 5, eStar: 5, pBase: 5, kind: 'counter', toE: 5, toP: 0, blocked: null, bluff: true, trick: 'again', hint: H('o'), notes: [] }, '你看穿了！他說冷門，出的是經典。', 'Q'],
    ['open', { n: 3, pAttr: 'h', eAttr: 'c', pStar: 4, eStar: 5, pBase: 4, kind: 'countered', toE: 0, toP: 5, blocked: null, bluff: true, why: 'read', rel: 'mirror', hint: H('o'), apex: { op: 'reveal', hit: true, dE: 0, dP: 0 }, notes: [{ apex: 'x', op: 'reveal', hit: true, text: '王牌：掀開他那張' }] }, '他說冷門，其實出經典。', 'Q']   // 王牌掀開的：不算你看穿、也不算他唬到你（C.v9.ace.ui.opened）
  ];
  const bad = [], tx = [];
  for (const [k, cl, w3, col, rule] of cases) {
    const r = await page.evaluate(([c, src]) => { const A = window.DipLabDuel.api(), ct = A._callout(c, { wait: true, duel: { p: { relics: [] }, e: {} } }), b = (0, eval)('(' + src + ')')(), l3 = document.querySelector('.dl .callout .l3'), s = getComputedStyle(l3); return Object.assign(b, { lines: l3.textContent ? Math.round(l3.getBoundingClientRect().height / parseFloat(s.lineHeight)) : 0, col: s.color, ct: { bluff: ct.bluff, saw: ct.saw, l3: ct.l3 } }); }, [cl, String(boxLook)]);
    await sleep(150); await shot(page, 'd4-' + k); tx.push(`${k}「${r.l1}｜${r.l3}」`);
    if (r.l3 !== w3 || r.lines > 2 || !r.l3in || r.l34 || r.over || (rule && !rule.test(r.l1)) || /看穿|讀到/.test(k.startsWith('gap') ? r.l3 : '') || (col === 'O') !== (r.col === 'rgb(194, 87, 0)') || /rgb\((1[6-9]\d|2\d\d), ([0-5]?\d), ([0-6]?\d)\)/.test(r.col) || r.c9.over > 0) bad.push([k, r.l3, r.lines, r.l3in, r.l34, r.over, r.col, r.c9]);
    if (k === 'gapAce' && !r.side.some(x => /B 面/.test(x.t))) bad.push('翻到 B 面那顆不見了'); if (k === 'said' && !r.ct.bluff) bad.push('紀錄的籤不對');
  }
  await page.evaluate(() => window.DipLabDuel.api()._callout(null)); const sc = await noScroll(page);
  record('D4', size, !bad.length && scrollOk(sc) && !errs(page).length, `${tx.join('；')}；不對 ${J(bad)}`);
};
// ---------------- D7：他的品味底氣 ----------------
S.D7 = async (page, size) => {
  const out = [], bad = []; let en = null;
  for (const pos of [6, 8, 9, 11, 12]) { await toDuel(page, { pos, atk: 2, def: 1 }, { settle: 500, patch: r => { r.relics = ['obi', 'dustcover', 'mat', 'diamond']; } }); en = await page.evaluate(() => { const v = window.DipLabDuel.api().view(); return { a: v.eAtk | 0, d: v.eDef | 0, nm: v.eName }; }); if (en.a > 0 && en.d > 0) break; }
  if (!(en.a > 0 && en.d > 0)) return record('D7', size, false, '找不到兩種都有的客人 ' + J(en));
  const look = () => page.evaluate(() => { const R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, X = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5, st = document.querySelector('.dl .dl-e .st'), cs = [...st.querySelectorAll('[data-st]')], row = document.querySelector('.dl .dl-e .nmrow'), el = window.DipLabDuel.el('e-stat'), pop = [...document.querySelectorAll('.v7np.v9st, .dl .dl-pop')].filter(e => !e.hidden && e.getBoundingClientRect().height > 0)[0];
    const others = [...row.children].filter(e => e !== st && !st.contains(e) && e.textContent.trim() && e.getBoundingClientRect().width).map(e => { const g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); return { t: e.textContent.trim(), l: b.left, r: b.right, t2: b.top, b: b.bottom }; });
    return { cs: cs.map(e => ({ t: e.textContent.replace(/\s+/g, ' ').trim(), fs: parseFloat(getComputedStyle(e).fontSize), hit: others.some(o => X(R(e), { l: o.l, r: o.r, t: o.t2, b: o.b })) })), tut: st.dataset.tut, el: el === st, pop: pop ? { t: pop.textContent, in: (b => b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight)(pop.getBoundingClientRect()) } : null, sel: window.DipLabDuel.api().debug().sel }; });
  const U = await page.evaluate(() => window.DipLabContent.v9.duel.ui.stat), a0 = await look();
  if (a0.cs.length !== 2 || a0.cs.some(x => x.fs < 12 || x.hit) || a0.tut !== 'e-stat' || !a0.el || !a0.cs[0].t.includes(String(en.a)) || !a0.cs[1].t.includes(String(en.d))) bad.push(['小籤', a0]);
  for (const [s, t] of [['.dl .dl-e .st [data-st="a"]', U.eAtk.replace(/\{n\}/g, en.a)], ['.dl .dl-e .st [data-st="d"]', U.eDef.replace(/\{n\}/g, en.d)], ['.dl .dl-p .st [data-st="a"]', U.atk.replace(/\{n\}/g, 2)], ['.dl .dl-p .st [data-st="d"]', U.def.replace(/\{n\}/g, 1)]]) {
    await tapAt(page, s); await sleep(320); const r = await look(); if (!r.pop || r.pop.t.replace(/[：\s]/g, '') !== t.replace(/[：\s]/g, '') || !r.pop.in || r.sel) bad.push([s, r.pop, t, r.sel]); out.push(r.pop ? r.pop.t : '沒有'); if (/dl-e.*="a"/.test(s)) await shot(page, 'd7-foe');
  }
  await tapAt(page, '.dl .dl-e .st [data-st="a"]'); await sleep(250); await tapAt(page, '.dl .dl-e .st [data-st="a"]'); await sleep(350); const cl = await page.evaluate(() => !!document.querySelector('.v7np.v9st')); if (cl) bad.push('再點一次沒收掉');
  // 沒有品味底氣的客人：一顆都不畫，e-stat 找不到
  const none = await page.evaluate(() => { const D = window.DipLabDuel.api(), d = D.duel(); const k = [d.e.atk, d.e.def]; d.e.atk = 0; d.e.def = 0; D.rerender(); const st = document.querySelector('.dl .dl-e .st'), r = { n: st.querySelectorAll('[data-st]').length, w: st.getBoundingClientRect().width, el: window.DipLabDuel.el('e-stat') }; d.e.atk = k[0]; d.e.def = k[1]; D.rerender(); return { n: r.n, w: r.w, el: !!r.el }; });
  if (none.n || none.w || none.el) bad.push(['沒有品底也畫了', none]); const sc = await noScroll(page);
  record('D7', size, !bad.length && scrollOk(sc) && !errs(page).length, `${en.nm}「${a0.cs.map(x => x.t).join('」「')}」；點了出：${out.join('／')}；再點一次收掉 ${!cl}；沒有品底的客人 ${none.n} 顆、e-stat 找不到 ${!none.el}；不對 ${J(bad)}`);
};
// ---------------- D11：聽膩 ----------------
S.D11 = async (page, size) => {
  await toDuel(page, { pos: 6, cond: false }, { settle: 300, patch: r => { r.wear = r.wear || {}; r.bag.forEach((id, k) => { r.wear[id] = k % 2 ? { g: 4, n: 0 } : { g: 0, n: 1 }; }); } });
  const list = await page.evaluate(() => window.DipLabDuel.api().view().hand.map((c, i) => c && ({ i, worn: c.worn | 0, ear: c.ear, ax: c.wornAxis, a: { c: c.c, o: c.o, h: c.h } })).filter(Boolean)), bad = [], out = [];
  for (const kind of ['worn', 'almost']) {
    const c = list.find(x => (kind === 'worn' ? x.worn > 0 : !x.worn && (x.ear | 0) === 1)); if (!c) { bad.push(kind + ' 沒有那一張'); continue; }
    await open(page, c.i); const r = await page.evaluate(() => { const q = s => document.querySelector(s), R = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, X = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5, cv = q('.dl .v9o .v9cv'), wn = cv.querySelector('.v9wn'), al = cv.querySelector('.gf.al'), vis = e => !!e && !e.hidden && e.getBoundingClientRect().width > 0;
      const e = vis(wn) ? wn : vis(al) ? al : null, o = e ? [...document.querySelectorAll('.dl .v9o .v9ab, .dl .v9o .v9sw, .dl .v9o .v9cv .v8t, .dl .v9o .v9cv .v9i')].filter(x => x !== e && !e.contains(x) && vis(x) && X(R(x), R(e))).map(x => x.className) : []; return { wn: vis(wn) ? wn.textContent : '', al: vis(al) ? al.textContent : '', gf: [...cv.querySelectorAll('.gf')].map(x => x.textContent), in: e ? R(e).l >= R(cv).l && R(e).r <= R(cv).r + 0.5 && R(e).b <= R(cv).b + 0.5 : false, fs: e ? parseFloat(getComputedStyle(e).fontSize) : 0, o, sel: window.DipLabDuel.api().debug().sel }; });
    await shot(page, 'd11-' + kind); out.push(kind + '「' + (r.wn || r.al) + '」');
    if (kind === 'worn') { const n = c.a[c.ax || r.sel.attr], w0 = `${(c.ax || r.sel.attr) === r.sel.attr ? '' : { c: '經典 ', o: '冷門 ', h: '硬蕊 ' }[c.ax]}${n + c.worn}→${n} 聽膩`; if (r.wn !== w0 && !(n === 1 && /→1 聽膩$/.test(r.wn)) || r.al || r.o.length || !r.in || r.fs < 12) bad.push([kind, r, w0]); }
    else if (r.al !== '再一次就膩' || r.wn || r.o.length || !r.in || r.fs < 12) bad.push([kind, r]);
    await page.evaluate(() => window.DipLabDuel.api().select(null)); await sleep(350);
  }
  const sc = await noScroll(page); record('D11', size, !bad.length && scrollOk(sc) && !errs(page).length, `${out.join('、')}；不對 ${J(bad)}`);
};
// ---------------- D12：虛線框、上一手下緣、王牌的金框 ----------------
// 上一手的專輯名：y、g、p 真的畫到哪裡（字型的 descent），有沒有被自己那行的框、那一列的框切掉
const lpLook = () => {
  const bad = []; let n = 0;
  document.querySelectorAll('.dl .lastplay .lpn').forEach(e => {
    const s = getComputedStyle(e), cv = document.createElement('canvas').getContext('2d'); cv.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const m = cv.measureText('ygpq'), b = e.getBoundingClientRect(), pt = parseFloat(s.paddingTop), pb = parseFloat(s.paddingBottom), lh = b.height - pt - pb;
    const low = b.top + pt + (lh - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent + m.actualBoundingBoxDescent; n++;
    for (let p = e; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.overflowY === 'visible' && c.clipPath === 'none') continue; const d = low - p.getBoundingClientRect().bottom; if (d > 0.2) bad.push(['上一手下緣切到', e.textContent, p.className, +d.toFixed(2)]); }   // 只有會切的那幾層（overflow 不是 visible）才算
  });
  return { bad, n };
};
S.D12 = async (page, size) => {
  await toDuel(page, { pos: 3, ace: 'pearl', aceId: 'barney wilen|zodiac', ownAces: ['pearl'], ownIds: ['barney wilen|zodiac'], hp: 24, maxHp: 24, seedKey: '20261105' }, { q: Q('&fast=1'), settle: 300 }); let r = null;
  for (let k = 0; k < 40 && !r; k++) r = await page.evaluate(() => { const E = window.DipLabEngine, C = window.DipLabContent, D = window.DipLabDuel.api(), d = D.duel(); if (d.over) return 'over'; const q = JSON.parse(JSON.stringify(d)); if (!E.apexWhy(q) && d.log.length) { E.activateApex(q); const w = E.view(q).words; if (w && w.some(x => x && x.alt)) { D.rerender(); return { ok: 1 }; } } E.resolveTurn(d, E.policies.thoughtful(d, E.makeRng(7), {}, C)); return null; });
  if (!r || r === 'over') return record('D12', size, false, '找不到王牌換得到屬性的那一手');
  await sleep(300); await tapAt(page, '.dl .hand .tile.ace .cvw'); await sleep(450); await tapAt(page, '.dl .v9o .a10go'); await sleep(2600); await shot(page, 'd12-gold');
  const x = await page.evaluate(() => {
    const txt = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, bad = [], n = { d: 0, z: 0 };
    document.querySelectorAll('.dl .hand .tile .v9w.d').forEach(e => { const b = e.getBoundingClientRect(), t = txt(e), s = getComputedStyle(e), bw = parseFloat(s.borderLeftWidth); n.d++; if (s.borderTopStyle !== 'dashed' || t.left < b.left + bw - 0.6 || t.right > b.right - bw + 0.6 || parseFloat(s.lineHeight) < 14) bad.push(['虛線壓字', e.textContent, [t.left - b.left, b.right - t.right, s.lineHeight]]); });
    document.querySelectorAll('.dl .hand .v7c.z10').forEach(e => { const b = e.getBoundingClientRect(), k = [...e.children].filter(q => q.getBoundingClientRect().height > 0), last = Math.max(...k.map(q => q.getBoundingClientRect().bottom)); n.z++; if (b.bottom - last > 4) bad.push(['金框底下空了', b.bottom - last]); });
    return { bad, n };
  });
  // 真的打一手，下一手開始才有「上一手」那一列
  await open(page, 0); await tapAt(page, '.dl .v9o .v9go'); await page.waitForFunction(n => { const A = window.DipLabDuel.api(), D = window.DipLabDuel.debug(); return A && A.view().n > n && !A.busy() && D.phase === 'choose'; }, await page.evaluate(() => window.DipLabDuel.api().view().n), { timeout: 15000 }).catch(() => {});
  await sleep(700); await shot(page, 'd12-last');
  const y = await page.evaluate(lpLook); x.bad = x.bad.concat(y.bad); x.n.lp = y.n;
  const sc = await noScroll(page); record('D12', size, !x.bad.length && x.n.d > 0 && x.n.z > 0 && x.n.lp === 2 && scrollOk(sc) && !errs(page).length, `虛線 ${x.n.d} 個都不壓字、金框 ${x.n.z} 個剛好包住、上一手 ${x.n.lp} 個名字下緣完整；不對 ${J(x.bad)}；捲 ${J(sc)}`);
};
// ---------------- D0：舊規則一個元素都沒有 ----------------
S.D0 = async (page, size) => {
  await toDuel(page, { pos: 6, v9: false, relics: ['obi', 'dustcover'] }, { settle: 400 });
  const look = () => page.evaluate(() => ({ v9b: !!window.DipLabDuel.api().v9b, n: ['.v9w', '.v9ww', '.v9alt', '.v9wn', '.gf.al', '.v9pn', '.v9sd', '[data-tut="e-stat"]', '.lr', '.v7np.v9st'].filter(s => document.querySelector('.dl ' + s) || document.querySelector(s)), word: document.querySelector('.dl').textContent.includes('難剋') }));
  const a = await look(); await tapAt(page, '.dl .hand .tile[data-i="0"]').catch(() => {}); await sleep(400); const b = await look();
  const c = await page.evaluate(() => { const A = window.DipLabDuel.api(), ct = A._callout({ n: 2, pAttr: 'o', eAttr: 'c', pStar: 4, eStar: 7, pBase: 4, kind: 'mirrorLose', toE: 0, toP: 3, blocked: 'gap', by: 'e', bluff: true, hint: { attr: 'h', kind: 'one', line: 'x' }, notes: [{ stat: 'eAtk', n: 1, text: '他的品味：多扣 1' }] }, { wait: true }); const e = document.querySelector('.dl .callout'); return { l1: ct.l1, tx: e.textContent, lr: e.querySelectorAll('.lr, .v9sd').length }; });
  record('D0', size, !a.v9b && !a.n.length && !b.n.length && !a.word && !b.word && c.lr === 0 && !/你猜對了|高你|他說硬蕊/.test(c.tx), `?v9=0：新牌桌 ${a.v9b}、新元素 ${J(a.n.concat(b.n))}、結果框照舊「${c.tx}」`);
};

const browser = await launch();
try {
  for (const [k, [w, h]] of sizes.entries()) {
    const size = `${w}x${h}`;
    for (const [name, v9] of [['D1', '1'], ['D2', '1'], ['D3', '1'], ['D3r', '1'], ['D4', '1'], ['D7', '1'], ['D11', '1'], ['D12', '1'], ['D0', '0']]) {
      if (!want(name) || (name === 'D0' && k > 0 && !ONLY.length)) continue;
      const { ctx, page } = await newPage(browser, w, h, { v9 });
      try { await S[name](page, size, w, h); } catch (e) { record(name, size, false, 'ERR ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' ')); }
      await ctx.close();
    }
  }
} finally { await browser.close(); }
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} 通過`); if (bad.length) { bad.forEach(r => console.log(`  ✗ ${r.n} ${r.size}`)); process.exit(1); }
