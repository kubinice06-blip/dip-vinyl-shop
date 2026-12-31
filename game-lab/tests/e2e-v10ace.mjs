// tests/e2e-v10ace.mjs — v10 王牌融進遊戲（店主 2026-12-22；dev/v10/SPEC.md；裁定 dev/v9/build/RULINGS.md 62 起）：名盤三十張（2026-12-30）、B 面、傳說藏家送名盤、開局挑名盤、老闆送的五張、舊存檔、試玩面板
// 跑法：LAB_BASE=http://localhost:8801 node tests/e2e-v10ace.mjs（五個尺寸；LAB_SIZES 換尺寸；V10_ONLY=A1,A4 只跑幾條；V10_P＝一次開幾頁，預設 3）。一律帶 v9，不看 LAB_V9。
//   做法：先在頁面裡用同一份引擎把這一場打到要的那一刻（prep）、存檔、重開頁面，最後一兩下用真手指點。教學第 6 手與序章在 e2e-v9tut／e2e-prologue；膠帶壓不壓字在 e2e-v9duel O13
//   A1 六張各播一次：格子寫會做什麼、點開是同一種大封面頁、金鈕「播這張」、「現在播：…」寫的＝真的發生的、他的封套當場變、播完還是同一手、照樣出一張、結果框有「王牌：…」那顆籤
//   A2 還沒播就看穿過他＝×2、兩面都可以播；Exodus 同一手連播兩次＝兩張不准出   A3 聲望是滿的＝先留著、大鈕灰   A4 播過等看穿＝主畫面那格與打開唱片時底下那格同一句
//   A5 第一次看穿：老闆那句蓋過名牌、「B 面」不拆行；「簽名」籤翻的＝老闆不說看穿他   A6 播王牌那一手又看穿他：兩顆籤都看得到（Exodus 播了他就說實話、Filth 掀開的不算，這兩張不會）   A7 他什麼都沒說：「現在播」那行說得對
//   A8 Zodiac：換一個屬性才剋得到的那幾張，標換成那個屬性、描金框、寫「剋他」，張數對；打開就先選那個屬性
//   A9 第 1 位客人：台上五張＝老闆送的五張、大封面標「老闆送的」；老闆那句等客人那句收掉   A10 背包裡「換名盤」：只有第 1 位開打前、那一派不只一張才有
//   A11 再挑戰一趟：五張飛進底下那排、不被面板蓋住；帶了自己的＝五張自己挑、老闆不再報張數，留的＝挑的   A12 以前帶 '77 Live 的存檔：留著、挑名盤那一頁硬蕊流十一張、換走換得回來、下一趟還是它
//   A13 換規則以前打贏藏家拿過的名盤：搬進唱片櫃一次，清掉就沒了   A14 試玩面板「名盤」那一段，三十五顆都到得了   A15 打輸那場戲底下的格數、張數＝結算頁的張數   A16 大封面底下那行：放得下的整段寫、放不下的整段不寫
//   B1–B6 十二張舊名盤裡要停一手、挑兩張、改兩張、剋中就爆音、剩 1 星的那幾種   B7 每一趟開局「帶哪一張？」   B8 打贏傳說藏家：他送一張名盤（換這張／先帶原本的／收齊了只有收下）
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, waitScreen, duelReady, seedRun, openTitle as openTitle0, tapAt, tapSay, answerBargain } from './e2e-lib.mjs';
const openTitle = (p, q) => openTitle0(p, q).catch(() => openTitle0(p, q));   // 機器很忙時標題 8 秒還沒好：再開一次

const ONLY = (process.env.V10_ONLY || '').split(',').filter(Boolean), sizes = process.env.LAB_SIZES ? SIZES : [[390, 664], [375, 548], [430, 932], [360, 640], [393, 671]];
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7back', 'tip_v7read', 'tip_v8tag', 'tip_v8sign', 'tip_enc'];
const SEEN = Object.assign({ night: true, apexPick: true, ace10: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, v7backs: true, encore: true, giftFirst: true }, Object.fromEntries(TIPS.map(k => [k, true])));
const ACES = { okc: ['hall', 'radiohead|ok computer'], exo: ['hall', 'bob marley & the wailers|exodus'], zod: ['pearl', 'barney wilen|zodiac'], tak: ['pearl', '高柳昌行|eclipse-侵蝕'], fil: ['heresy', 'swans|filth'], kol: ['heresy', 'einstürzende neubauten|kollaps'] };
const SIX = { kob: ['hall', 'miles davis|kind of blue'], chg: ['hall', '張雨生|口是心非'], bey: ['pearl', 'beyond|再見理想'], ny: ['pearl', '生活向上委員会|生活向上委員会ニューヨーク支部'], dis: ['heresy', 'discharge|hear nothing see nothing say nothing'], zsl: ['heresy', '零與聲音解放組織|z.s.l.o.'] };   // v188（dev/v10/SPEC-six.md）
const b = await launch();
const saveOf = p => p.evaluate(() => JSON.parse(localStorage.dipGameLab_v1));
const clearSay = async p => { for (let i = 0; i < 5; i++) if (!(await tapSay(p, '.ds-say.wait', 500))) break; };
const patch = (p, src) => p.evaluate(src => { const s = JSON.parse(localStorage.dipGameLab_v1); (new Function('s', src))(s); localStorage.dipGameLab_v1 = JSON.stringify(s); }, src);

// 頁面裡用同一份引擎亂打，打到 want(狀態) 成立；那一刻寫進存檔。want 回 true／{i,attr}（這一手要出的那一張）／false
const prep = (page, o) => page.evaluate(({ want, tries, seeds, useAce }) => {
  const E = window.DipLabEngine, C = window.DipLabContent, s = JSON.parse(localStorage.dipGameLab_v1), W = new Function('st', 'E', 'C', want), J = x => JSON.parse(JSON.stringify(x));
  const lcg = z => () => ((z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let sd = 0; sd < (seeds || 12); sd++) {
    const r0 = J(s.run); if (r0.seedKey) r0.seedKey = String(+r0.seedKey + sd); delete r0.duel; r0.pending = null;
    if (!E.startFight(r0, C, {})) return { err: 'no fight' };
    const d0 = J(r0.duel);
    for (let t = 0; t < (tries || 60); t++) {
      const rnd = lcg(sd * 1000 + t + 1), st = J(d0); let g = 0;
      while (!st.over && g++ < 14) {
        const x = W(st, E, C);
        if (x) { r0.duel = st; r0.duelEnemy = st.e.id; s.run = r0; localStorage.dipGameLab_v1 = JSON.stringify(s); return { n: st.n, act: x === true ? null : x, sd, t }; }
        if (useAce && E.canApex(st)) E.activateApex(st); const L = E.legalActions(st); E.resolveTurn(st, L[Math.floor(rnd() * L.length)]);
      }
    }
  }
  return { err: 'not found' };
}, o);
const mk = async (W, H, ace, o = {}) => {
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), q = Q(o.q || ''), [t, id] = ACES[ace] || SIX[ace], errs = []; page.on('pageerror', e => errs.push(e.message));
  await openTitle(page, q); await seedRun(page, Object.assign({ v7: '1', v9: '1', runNo: 2, ace: t, aceId: id, ownAces: [t], ownIds: [id], seedKey: '20261105', hp: 20, maxHp: 24, atk: 1, def: 1, level: 3, autoNext: false, seen: Object.assign({}, SEEN, o.seen || {}) }, o.seed || {}));
  if (o.patch) await patch(page, o.patch);
  let pl = null; if (o.want) pl = await prep(page, { want: o.want, tries: o.tries, seeds: o.seeds, useAce: o.useAce });
  if (o.stop) return { ctx, page, errs, pl, q };
  await openTitle(page, q); await jsClick(page, '[data-a=cont]');
  if (o.want) { await duelReady(page, 30000); await sleep(1300); await clearSay(page); }
  else if (o.go) { await waitScreen(page, 'night', 20000); await sleep(700); await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(1400); await clearSay(page); }
  return { ctx, page, pl, errs, q };
};
const rd = page => page.evaluate(() => {
  const T = s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, A = s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim());
  const v = window.DipLabDuel.api().view(), co = document.querySelector('.callout'), dbg = window.DipLabDuel.debug() || {};
  return { n: v.n, hp: v.pHp, ehp: v.eHp, why: v.apex && v.apex.why, enc: v.enc && { s: v.enc.state, lit: v.enc.lit }, tile: T('.tile.a10 .a10t') + '|' + T('.tile.a10 .a10b'), now: T('.a10now'), cap: T('.a10cap b'),
    ab: A('.a10s'), abk: [...document.querySelectorAll('.a10s')].map(e => e.className.replace('a10s ', '')), wide: [...document.querySelectorAll('.a10s small')].map(e => Math.round(e.getBoundingClientRect().width - e.parentNode.clientWidth)), go: T('.a10go'), off: !!document.querySelector('.a10go[disabled], .a10go.off, .a10go[aria-disabled=true]'), tab: T('.v9tab.ace'), tape: A('.v9s .tape'), flags: A('.v9s .fg'),
    box: co && co.classList.contains('on') ? { t: co.innerText.replace(/\s+/g, ' ').trim(), lim: dbg.call9, chips: [...co.querySelectorAll('.ns')].map(e => [e.textContent, e.getBoundingClientRect().width > 0, Math.round(e.getBoundingClientRect().right)]), w: co.scrollWidth - co.clientWidth } : null,
    says: [...document.querySelectorAll('.ds-say')].map(e => e.innerText), sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight] };
});
const openAce = async p => { await tapAt(p, '.dl .hand .tile.ace .cvw'); await sleep(550); };
const fired = async p => { await sleep(300); await p.waitForFunction(() => !document.querySelector('.a10cut') && !window.DipLabDuel.api().busy(), null, { timeout: 8000 }); await sleep(900); };   // v193：有三張名盤會先演甩唱片，等演完
const fire = async p => { await tapAt(p, '.dl .v9o .a10go'); await fired(p); };
const throwIt = async (p, a) => { await tapAt(p, `.dl .hand .tile[data-i="${a.i}"] .cvw`); await sleep(450); const cur = await p.evaluate(() => (document.querySelector('.v9go') || { dataset: {} }).dataset.a); if (cur !== a.attr) { await tapAt(p, `.dl .v9o .v9alt[data-a="${a.attr}"]`); await sleep(350); } await tapAt(p, '.dl .v9o .v9go'); };
const ownerSay = p => p.evaluate(() => { const s = document.querySelector('.ds-say.owner'); if (!s) return null; const R = s.getBoundingClientRect(), z = +getComputedStyle(s).zIndex, hit = []; document.querySelectorAll('.ds-tag').forEach(t => { const r = t.getBoundingClientRect(); if (r.width && r.left < R.right && r.right > R.left && r.top < R.bottom && r.bottom > R.top) hit.push(+getComputedStyle(t).zIndex); });
  const rg = document.createRange(), tn = s.firstChild, ln = []; if (tn && tn.nodeType === 3) for (let i = 0; i < tn.length; i++) { rg.setStart(tn, i); rg.setEnd(tn, i + 1); const y = Math.round(rg.getBoundingClientRect().top); if (!ln.length || Math.abs(ln[ln.length - 1].y - y) > 4) ln.push({ y, t: '' }); ln[ln.length - 1].t += tn.data[i]; } return { t: s.textContent, z, hit, lines: ln.map(l => l.t) }; });
const passHold = async (p, W, H) => { await p.waitForSelector('.dl .callout.wait', { timeout: 6000 }).catch(() => {}); for (let k = 0; k < 3; k++) { await sleep(600); await p.mouse.click(W / 2, H * .55); await sleep(250); if (!(await p.evaluate(() => !!document.querySelector('.dl .callout.wait')))) break; } };   // 揭曉後停住：剛停住那 0.25 秒內的點擊遊戲不收（HOLD_GUARD），所以等它停好再點
const waitOwner = async (p, W, H, re, n = 40) => { await passHold(p, W, H); let g = null; for (let i = 0; i < n; i++) { await sleep(250); g = await ownerSay(p); if (g && re.test(g.t)) break; } await sleep(300); return ownerSay(p); };
const NOENC = "!st.p.enc || st.p.enc.lit != null || st.e.hp < 12", CP = 'const cp = () => JSON.parse(JSON.stringify(st));';

const S = {};
for (const ace of Object.keys(ACES)) (S.A1 = S.A1 || []).push(['A1 ' + ace, async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, ace, { go: true, seed: { pos: 7, seedKey: '2026110' + (3 + Object.keys(ACES).indexOf(ace)) } });
  const a = await rd(page), txt = await page.evaluate(id => window.DipLabEngine.abilityOf(window.DipLabContent, id).text, ACES[ace][1]);
  await openAce(page); const o = await rd(page); await fire(page); const c = await rd(page), n = +(/→ (\d+)/.exec(o.now || '') || [])[1], flat = x => String(x || '').replace(/\s+/g, '');
  const did = { okc: c.hp === n && n - a.hp >= 2, exo: c.tape.filter(x => /不准出/.test(x)).length === 1, zod: /正在播/.test(c.tile), tak: c.tape.filter(x => /拿走了/.test(x)).length === 1 && a.ehp - c.ehp === 3, fil: c.flags.some(x => /真的要出/.test(x)), kol: c.tape.filter(x => /拿走了/.test(x)).length === 2 }[ace];
  ok('格子、大封面頁、金鈕', /^名盤/.test(a.tile) && a.tile.length > 6 && o.abk.join() === 'can,lock' && /播這張/.test(o.go) && !o.off && flat(o.cap) === flat(txt) && /^現在播/.test(o.now), { tile: a.tile, now: o.now, cap: o.cap, ab: o.ab });
  ok('按下去：寫的那件事真的發生、還是同一手', did && c.n === a.n && !/可以/.test(c.tile), { now: o.now, hp: [a.hp, c.hp], ehp: [a.ehp, c.ehp], tape: c.tape, flags: c.flags, tile: c.tile });
  const act = await page.evaluate(() => { const v = window.DipLabDuel.api().view(), i = v.hand.findIndex(Boolean); return { i, attr: Object.keys(v.hand[i].attrs || {}).sort((x, y) => v.hand[i].attrs[y] - v.hand[i].attrs[x])[0] || null }; });
  await tapAt(page, `.dl .hand .tile[data-i="${act.i}"] .cvw`); await sleep(450); await tapAt(page, '.dl .v9o .v9go'); await sleep(2700); const r = await rd(page);
  ok('照樣出一張、結果框寫名盤做了什麼、不捲', !!r.box && r.box.w <= 1 && r.box.chips.some(x => /^名盤：/.test(x[0]) && x[1] && x[2] <= W) && r.sc[0] <= 0 && r.sc[1] <= 0 && !errs.length, { box: r.box, sc: r.sc, errs }); await ctx.close();
}]);
S.A2 = [['A2', async (W, H, ok) => {
  const { ctx, page, pl, errs } = await mk(W, H, 'exo', { seed: { pos: 8, maxHp: 30, hp: 30 }, want: "return st.p.enc && st.p.enc.lit != null && st.p.enc.state === 'idle' && st.e.hand.length === 3 && !E.apexWhy(st)" });
  const a = await rd(page); await openAce(page); const o = await rd(page); ok('還沒播就看穿過他：×2、A 面可以播、B 面接著播', /×2/.test(a.tile) && o.abk.join() === 'can,next' && o.wide.every(z => z <= 0), { pl, tile: a.tile, ab: o.ab, wide: o.wide });
  await tapAt(page, '.dl .v9o .a10s.can'); await fired(page); const c = await rd(page); await openAce(page); await fire(page); const d = await rd(page);
  ok('點 A 面那一塊就播；Exodus 同一手連播兩次：先一張、再兩張不准出', c.tape.filter(x => /不准出/.test(x)).length === 1 && /B 面/.test(c.tile) && d.tape.filter(x => /不准出/.test(x)).length === 2 && !errs.length, { c: [c.tape, c.tile], d: [d.tape, d.tile, d.flags], errs }); await ctx.close();
}]];
S.A3 = [['A3', async (W, H, ok) => {
  for (const [nm, want, ab] of [['還沒看穿過', "return E.apexWhy(st) === 'full' && st.p.enc.lit == null", 'hold,lock'], ['看穿過', "return E.apexWhy(st) === 'full' && st.p.enc.lit != null && st.p.enc.state === 'idle'", 'hold,next']]) {
    const { ctx, page } = await mk(W, H, 'okc', { seed: { pos: 6, maxHp: 24, hp: 24 }, want }); await openAce(page); const a = await rd(page); ok('聲望是滿的（' + nm + '）：先留著、大鈕寫原因', a.abk.join() === ab && /聲望/.test(a.go), { ab: a.ab, go: a.go, tile: a.tile }); await ctx.close();
  }
}]];
S.A4 = [['A4', async (W, H, ok) => {
  const { ctx, page, pl } = await mk(W, H, 'okc', { seed: { pos: 5, maxHp: 24, hp: 24 }, useAce: true, want: "return st.p.aceUsed && st.p.enc.state === 'wait' && st.p.apexOn && st.p.apexOn.n < st.n" });
  const a = await rd(page); await openAce(page); const o = await rd(page); await tapAt(page, '.dl .v9o .v9cv'); await sleep(400); await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(500); const c = await rd(page);
  ok('播過、等看穿：兩處同一句', /看穿他/.test(a.tile) && /看穿他/.test(c.tab || '') && o.abk.join() === 'done,lock', { pl, tile: a.tile, ab: o.ab, tab: c.tab }); await ctx.close();
}]];
S.A5 = [['A5 看穿', async (W, H, ok) => {
  const { ctx, page, pl } = await mk(W, H, 'okc', { seed: { pos: 7, maxHp: 30, hp: 30 }, seen: { encore: false }, tries: 40, seeds: 20,
    want: `if (!st.plan || !st.plan.bluff || ${NOENC}) return false; ${CP} return E.legalActions(st).find(a => { const q = cp(), ev = E.resolveTurn(q, { i: a.i, attr: a.attr }); return !q.over && ev.some(e => e.t === 'encore' && e.via !== 'sign'); }) || false` });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  await throwIt(page, pl.act); await sleep(2600); const g = await waitOwner(page, W, H, /看到沒/);
  ok('第一次看穿：老闆那句蓋過名牌、「B 面」不拆行', !!g && /看到沒/.test(g.t) && g.hit.every(z => z < g.z) && !g.lines.some(l => /B[\s\u00a0]*$/.test(l)), g); await ctx.close();
}], ['A5 簽名', async (W, H, ok) => {
  const { ctx, page, pl } = await mk(W, H, 'okc', { seed: { pos: 7, maxHp: 30, hp: 30, v8: '1' }, seen: { encore: false }, tries: 40, seeds: 20,
    want: `if (!st.plan || st.plan.bluff || ${NOENC}) return false; ${CP} const c0 = st.p.hand.map(c => c && c.id); return E.legalActions(st).find(a => { st.pTag = { [c0[a.i]]: 'sign' }; const q = cp(), ev = E.resolveTurn(q, { i: a.i, attr: a.attr }); return !q.over && ev.some(e => e.t === 'encore' && e.via === 'sign'); }) || false` });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  await throwIt(page, pl.act); await sleep(2600); const g = await waitOwner(page, W, H, /./, 22), seen = !!(await saveOf(page)).seen.encore, r = await rd(page);
  ok('「簽名」籤翻的：老闆不說看穿他、那句留著下次說', (!g || !/看穿/.test(g.t)) && !seen && r.enc && r.enc.s !== 'done' && r.enc.lit != null, { g, seen, enc: r.enc }); await ctx.close();
}]];
for (const ace of ['okc', 'zod', 'tak']) (S.A6 = S.A6 || []).push(['A6 ' + ace, async (W, H, ok) => {
  const { ctx, page, pl } = await mk(W, H, ace, { seed: { pos: 9, maxHp: 30, hp: 28, atk: 2, def: 2 }, tries: 60, seeds: 24,
    want: `if (!st.plan || !st.plan.bluff || E.apexWhy(st) || ${NOENC}) return false; ${CP} return E.legalActions(st).find(a => { const q = cp(); E.activateApex(q); const ev = E.resolveTurn(q, { i: a.i, attr: a.attr }), c = ev.find(e => e.t === 'clash'); return !q.over && c && ev.some(e => e.t === 'encore') && (c.notes || []).some(n => n && n.apex); }) || false` });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  await openAce(page); await fire(page); await throwIt(page, pl.act); await sleep(2700); const a = await rd(page), ch = (a.box && a.box.chips) || [], see = ch.filter(x => x[1] && x[2] <= W);
  ok('播名盤那一手又看穿他：做了什麼＋翻到 B 面都看得到、不出框', see.some(x => /^名盤：/.test(x[0])) && see.some(x => /B 面/.test(x[0])) && a.box.w <= 1 && !(a.box.lim && a.box.lim.over > 0), a.box); await ctx.close();
}]);
for (const ace of ['fil', 'zod']) (S.A7 = S.A7 || []).push(['A7 ' + ace, async (W, H, ok) => {
  const { ctx, page, pl } = await mk(W, H, ace, { seed: { pos: 18, maxHp: 30, hp: 30, seedKey: '20270001' }, seeds: 60, tries: 4, want: 'const v = E.view(st); return v.raise == null && !E.apexWhy(st)' });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  await openAce(page); const a = await rd(page); ok('他什麼都沒說：那行說得對', ace === 'fil' ? /三張裡/.test(a.now) : /下一次剋他/.test(a.now), { pl, now: a.now, flags: a.flags }); await ctx.close();
}]);
S.A8 = [['A8', async (W, H, ok) => {
  const { ctx, page, pl, errs } = await mk(W, H, 'zod', { seed: { pos: 3, maxHp: 24, hp: 24 }, tries: 60, seeds: 20,
    want: `if (E.apexWhy(st) || st.plan.hint.kind !== 'one') return false; const v = E.view(st); if (!v.words || v.raise == null) return false; const l = E.apexLook(st); ${CP} const q = cp(); E.activateApex(q); return E.view(q).words.filter(x => x && x.alt).length >= 2 && l.n >= 2` });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  const tags = () => page.evaluate(() => [...document.querySelectorAll('.dl .hand .tile:not(.ace)')].map(t => { const c = t.querySelector('.v7c'), w = t.querySelector('.v9w:not(.d)'); return { a: c && c.dataset.a, z: !!(c && c.classList.contains('z10')), w: w && w.dataset.w }; }));
  const t0 = await tags(); await openAce(page); const now = (await rd(page)).now; await fire(page); const t1 = await tags(), turned = t1.filter((x, i) => x.w === 'win' && t0[i].w !== 'win').length, m = /多 (\d+) 張/.exec(now || '');
  ok('寫的張數＝台上真的變「剋他」的張數；換了屬性的描金框', m && +m[1] === turned && t1.some(x => x.z) && t1.every((x, i) => x.z === (x.a !== t0[i].a)), { now, turned, t0, t1 });
  const k = t1.findIndex(x => x.z); await tapAt(page, `.dl .hand .tile[data-i="${k}"] .cvw`); await sleep(500); const o = await page.evaluate(() => [document.querySelector('.v9go').dataset.a, document.querySelector('.v9ab.big').dataset.a]);
  ok('打開就先選剋得到的屬性', o[0] === t1[k].a && o[1] === t1[k].a && !errs.length, { o, want: t1[k].a, errs }); await ctx.close();
}]];
S.A9 = [['A9', async (W, H, ok) => {
  const { ctx, page } = await mk(W, H, 'okc', { seed: { pos: 1, tutorialDone: true }, seen: { giftFirst: false }, patch: 's.runs = [];' });
  await waitScreen(page, 'night', 20000); await sleep(900); await clearSay(page); await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(4200); const a = await rd(page);
  const t = await page.evaluate(() => { const v = window.DipLabDuel.api().view(), g = window.DipLabContent.gifts.hall; return { on: v.hand.map(c => c && c.id), g, r: (window.__lab.run || {}).gifts || null }; });
  ok('第 1 位：台上五張就是老闆送的五張', t.on.filter(Boolean).length === 5 && t.on.every(id => (t.r || t.g).includes(id)), t);
  await tapSay(page, '.ds-say.wait', 700); await sleep(1500); const c = await rd(page); ok('客人那句收掉之後老闆才說「先用我送你的五張」', a.says.length === 1 && !/先用我/.test(a.says.join()) && /先用我送你的五張/.test(c.says.join()), { a: a.says, c: c.says });
  await clearSay(page); await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(500); const o = await page.evaluate(() => (document.querySelector('.dl .v9o') || {}).innerText || ''); ok('打開的大封面標「老闆送的」', /老闆送的/.test(o), o.replace(/\s+/g, ' ').slice(0, 120)); await ctx.close();
}]];
S.A10 = [['A10 背包', async (W, H, ok) => {
  // 名盤只有開局能換（2026-12-30）：第 1 位開打前背包裡名盤底下有「換名盤」；打過就沒有那顆
  const open = async p => { await waitScreen(p, 'night', 20000); await sleep(1500); await clearSay(p); await jsClick(p, '.bag[data-a=bag]'); await sleep(500); };
  const two = { ownIds: [ACES.okc[1], ACES.exo[1]] }, { ctx, page } = await mk(W, H, 'okc', { seed: Object.assign({ pos: 1 }, two) }); await open(page);
  const a = await page.evaluate(() => { const e = document.querySelector('.lb-sheet.bag .a10sw'); return e && { t: e.textContent, h: e.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(e).fontSize) }; }); ok('第 1 位開打前、有第二張：背包裡名盤底下有「換名盤」', !!a && a.t === '換名盤' && a.h >= 36 && a.fs >= 12, a);
  await tapAt(page, '.lb-sheet.bag .a10sw'); await sleep(900); await jsClick(page, '.apx-c[data-cid*="exodus"]'); await sleep(200); await jsClick(page, '.lb-sheet.apxpick [data-a=ok]'); await sleep(900); const s = await saveOf(page); ok('換過去了，記得這一派帶的是它', s.run.aceId === ACES.exo[1] && s.lastAceId === ACES.exo[1] && (s.lastAces || {}).hall === ACES.exo[1], { id: s.run.aceId, last: s.lastAceId, all: s.lastAces }); await ctx.close();
  for (const [t, seed] of [['只有一張', { pos: 1 }], ['打過就不能換', Object.assign({ pos: 3 }, two)]]) { const m = await mk(W, H, 'okc', { seed }); await open(m.page); ok(t + '：沒有那顆', !!(await m.page.$('.lb-sheet.bag')) && !(await m.page.$('.a10sw'))); await m.ctx.close(); }
}]];
for (const n of [0, 3]) (S.A11 = S.A11 || []).push(['A11 帶 ' + n + ' 張', async (W, H, ok) => {
  const { ctx, page } = await mk(W, H, 'okc', { seed: { pos: 4 }, stop: true });
  await page.evaluate(n => { const s = JSON.parse(localStorage.dipGameLab_v1), C = window.DipLabContent, own = Object.keys(C.cards).filter(id => !(C.gifts.hall || []).includes(id) && !Object.values(C.aces).includes(id)).slice(40, 46); if (n) own.forEach(id => { s.shelf[id] = { at: 'x#1', seen: true, own: true, src: 'bin' }; }); s.v = 6; s.run = null; s.runs = [{ reached: 4, ace: 'hall' }, { reached: 6, ace: 'hall' }]; s.prologueDone = true; s.tutorialDone = true; localStorage.dipGameLab_v1 = JSON.stringify(s); }, n);
  await openTitle(page, Q('')); await jsClick(page, '[data-a=push]'); const t0 = Date.now(); let line = '', hid = 0, flew = 0, p5 = false;
  while (Date.now() - t0 < 60000) {
    const x = await page.evaluate(() => { const st = document.querySelector('.lb-strip'), sh = document.querySelector('#panel > .lb-sheet'), dr = document.querySelector('.ec-drawer'), fly = [...document.querySelectorAll('.lb-fly')].filter(f => +getComputedStyle(f).opacity > .2), sr = st && st.getBoundingClientRect(), cover = e => { if (!e || !sr) return false; const r = e.getBoundingClientRect(); return r.height > 20 && r.top < sr.bottom - 4 && r.bottom > sr.top + 4; };
      return { s: window.__lab.screen(), sheet: (sh || {}).className || '', o: (document.querySelector('.ds-say') || {}).textContent || '', fly: fly.length, bad: fly.length && (!sr || sr.height <= 10 || cover(sh) || cover(dr)) }; });
    if (/替你留著/.test(x.o)) line = x.o; if (x.fly) { flew = Math.max(flew, x.fly); if (x.bad) hid++; }
    if (x.s === 'night' || x.s === 'duel') break;
    if (x.fly) { await sleep(40); continue; } if (/arming/.test(x.sheet)) { await sleep(60); continue; }
    if (/seeds/.test(x.sheet)) { await sleep(300); await page.evaluate(n => { const p = document.querySelector('#panel > .lb-sheet'); [...p.querySelectorAll(p.classList.contains('p5') ? '.p5o [data-pick]' : '.lb-ct .lb-pickb')].filter(e => !e.disabled).slice(0, n).forEach(e => e.click()); }, n); await sleep(300); p5 = p5 || /p5/.test(x.sheet); if (/p5/.test(x.sheet)) { await jsClick(page, '.lb-sheet.seeds [data-a=none]'); await sleep(900); } await page.evaluate(() => { const p = document.querySelector('#panel > .lb-sheet'), o = p && (p.querySelector('[data-a=ok]:not([disabled])') || p.querySelector('.foot .lb-btn:not([disabled])')); if (o) o.click(); }); await sleep(80); continue; }
    if (await page.$('.ec-drawer [data-a=tog]') || /bargain/.test(x.sheet)) { await sleep(200); await answerBargain(page); await sleep(700); continue; }
    if (x.sheet) { await sleep(200); await page.evaluate(() => { const p = document.querySelector('#panel > .lb-sheet'); if (!p) return; const o = p.querySelector('[data-a=skip],[data-a=ok]:not([disabled]),[data-a=go]:not([disabled]),.foot .lb-btn:not([disabled]),.lb-btn:not([disabled])'); if (o) o.click(); }); await sleep(200); continue; }
    if (x.s === 'scene') await jsClick(page, '.lb-dq'); await sleep(60);
  }
  const s = await saveOf(page), left = await page.evaluate(r => { const E = window.DipLabEngine, C = window.DipLabContent; return r.bag.filter(id => !E.isSeed(r, C, id) && E.isGift(r, C, id)).length; }, s.run);
  ok('飛的時候底下那排看得到、沒被面板蓋住', flew > 0 && hid === 0, { flew, hid }); ok('老闆說的張數＝真的留的張數（自己挑過五張的那一趟不用再說）', left === 5 - n && p5 === n > 0 && (p5 ? !line : left >= 5 ? /那五張/.test(line) : new RegExp('另外' + '零一兩三四'[left] + '張').test(line)), { line, left, p5 }); await ctx.close();
}]);
S.A12 = [['A12', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, 'fil', { seed: { pos: 1, aceId: undefined, ownIds: [] }, seen: { ace10: false }, patch: "delete s.run.aceId; delete s.seen.ace10; s.lastAce='heresy'; delete s.lastAceId;" }); await waitScreen(page, 'night', 20000); await sleep(1500); await clearSay(page);
  const s1 = await saveOf(page); await jsClick(page, '.bag[data-a=bag]'); await sleep(500); await jsClick(page, '.lb-sheet.bag .a10sw'); await sleep(700);
  const p = await page.evaluate(() => { const e = document.querySelector('.lb-sheet.apxpick'); return { L: [...document.querySelectorAll('.apx-c')].map(x => [x.dataset.cid, x.classList.contains('sel')]), over: e ? e.scrollHeight - e.clientHeight : null }; });
  ok("以前帶 '77 Live 的存檔：留著、面板多它一張（十一張）、選中的是它、不捲", /77 live/.test(s1.run.aceId || '') && p.L.length === 11 && p.L.filter(x => x[1]).length === 1 && /77 live/.test(p.L.find(x => x[1])[0]) && p.over <= 0, { id: s1.run.aceId, p });
  const pick = async k => { await jsClick(page, `.apx-c[data-cid*="${k}"]`); await sleep(200); await jsClick(page, '.lb-sheet.apxpick [data-a=ok]'); await sleep(900); return (await saveOf(page)).run.aceId; };
  const id2 = await pick('filth'); await clearSay(page); await jsClick(page, '.bag[data-a=bag]'); await sleep(400); await jsClick(page, '.lb-sheet.bag .a10sw'); await sleep(600); const id3 = await pick('77 live');
  ok('換走了換得回來', id2 === ACES.fil[1] && /77 live/.test(id3 || '') && !errs.length, { id2, id3, errs }); await ctx.close();
}]];
S.A13 = [['A13', async (W, H, ok) => {
  // 舊存檔（seen.ace2＝老闆給過幾張）讀進來就搬進唱片櫃；清掉之後不會再搬一次
  const { ctx, page, errs } = await mk(W, H, 'okc', { seed: { pos: 3, runNo: 3 }, patch: 's.seen.ace2={hall:1}' }); await waitScreen(page, 'night', 20000); await sleep(900); await clearSay(page);
  const read = () => page.evaluate(() => { const s = localStorage.dipGameLab_v1 ? JSON.parse(localStorage.dipGameLab_v1) : null, k = "bob marley & the wailers|exodus"; return s ? [!!(s.shelf[k] && s.shelf[k].own), s.seen.ace2 ? 1 : 0].join() : 'no'; }), m0 = await read();
  await page.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => /暫停/.test(x.getAttribute('aria-label') || '')); if (e) e.click(); }); await sleep(600); const w1 = await jsClick(page, '[data-a=reset]'); await sleep(250); const w2 = await jsClick(page, '[data-a=reset]'); await sleep(1800);
  const a = await read(); await page.reload(); await sleep(1800); const c = await read(); ok('舊存檔老闆給過的那張搬進唱片櫃；清掉（含重新整理）就真的沒了', m0 === 'true,0' && w1 && w2 && /^false|no/.test(a) && /^false|no/.test(c) && !errs.length, { m0, w1, w2, a, c, errs }); await ctx.close();
}]];
const ALL30 = await (async () => { const { ctx, page } = await newPage(b, 390, 664, { v9: '1' }); await openTitle(page, Q('')); const L = await page.evaluate(() => { const l = window.DipLabContent.v9.ace.list; return ['hall', 'pearl', 'heresy'].flatMap(t => l[t]); }); await ctx.close(); return L; })();   // 試玩面板的順序＝三派各十張
for (const k of ['tut10', 'gift5'].concat(ALL30.map((x, i) => 'a10' + i), 's15:give', 'all30', 'tal18')) (S.A14 = S.A14 || []).push(['A14 ' + k, async (W, H, ok) => {
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), errs = []; page.on('pageerror', e => errs.push(e.message)); await openTitle(page, Q('&try=1')); await jsClick(page, '.lb-try-chip'); await sleep(500);
  const hit = await page.evaluate(k => { const p = document.querySelector('.lb-try'), e = p && p.querySelector(`[data-t="${k}"]`), secOf = (() => { let s = e && e.closest('.g3') || e; while (s && !s.classList.contains('sec')) s = s.previousElementSibling; return s && s.textContent; })(); if (!e) return null; const t = e.textContent.replace(/\s+/g, ' ').trim(); e.click(); return { t, sec: secOf, want: window.DipLabContent.v9.ace.ui.tryk[e.closest('.g3') ? 'ace' : 'sec'] }; }, k); let x = null; const t0 = Date.now(), good = () => x && (k === 'tut10' ? x.s === 'duel' : k === 's15:give' ? x.gv : k === 'all30' ? x.p9 === 30 : k === 'tal18' ? x.car === 18 : k === 'gift5' ? /night|duel/.test(x.s || '') : x.s === 'duel' && x.id === ALL30[+k.slice(3)]);   // a100–a105：直接開打、帶的就是那一張
  let intro = 0;   // 「重看開場教學」：v143 起先演老闆講相剋那六句（T1–T6），點完才開打
  while (hit && Date.now() - t0 < 20000) { await sleep(500); if (k === 'tut10') intro += await page.evaluate(() => { const e = document.querySelector('.lb-sheet.tutintro .say'); if (e) e.click(); return e ? 1 : 0; }).catch(() => 0); if (k === 'all30') await page.evaluate(() => { const n = document.querySelector('.lb-dq .nx.on'); if (n) document.querySelector('.lb-dq').click(); }).catch(() => 0); x = await page.evaluate(() => ({ s: window.__lab ? window.__lab.screen() : null, gv: !!document.querySelector('.lb-sheet.gv [data-a=swap]'), p9: document.querySelector('.lb-sheet.p9') ? Object.keys(window.__lab.save.shelf).filter(i => (window.DipLabContent.cards[i] || {}).tier && window.__lab.save.shelf[i].own).length : 0, car: document.querySelector('.lb-page.career') ? window.DipLabEngine.careerLevel(window.DipLabContent, window.__lab.save.career.xp).level : 0, say: (document.querySelector('.ds-say.owner') || {}).textContent || '', id: ((JSON.parse(localStorage.dipGameLab_v1 || '{}').run) || {}).aceId || null })).catch(() => x); if (good()) break; }   // 按下去會重開頁面：那一瞬間問不到就下一輪再問
  ok('試玩面板「' + (hit ? hit.t.slice(0, 24) : k) + '」到得了', !!hit && hit.sec === hit.want && good() && (k !== 'tut10' || intro >= 6) && !errs.length, { hit, x, intro, errs }); await ctx.close();
}]);
S.A15 = [['A15', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, 'zod', { q: '&fast=1', go: true, seed: { pos: 9, hp: 1, retryLeft: 0, level: 1 } }); await page.evaluate(() => window.__lab.forceLose()); let st = null, end = null; const t0 = Date.now();
  while (Date.now() - t0 < 40000) {
    const x = await page.evaluate(() => { const s = window.__lab.screen(), e = document.querySelector('.lb-strip'), on = e && e.getBoundingClientRect().width > 0; return { s, n: on ? +(/(\d+)\s*張/.exec(e.textContent) || [])[1] : null, slots: on ? e.querySelectorAll('.slot').length : 0, filled: on ? e.querySelectorAll('.slot.filled').length : 0, sum: (l => l.length ? l : s === 'end' ? [...document.querySelectorAll('.lb-panel.end')] : [])([...document.querySelectorAll('.lb-sum li')]).map(l => (l.innerText || l.textContent).replace(/\s+/g, ' ').trim()).filter(Boolean) }; });      // v15 起的結算頁沒有那排清單（不寫收了幾張），整頁讀
    if (x.s === 'scene' && x.slots) st = x; if (x.s === 'end' && x.sum.length) { if (end) { end = x; break; } end = x; await sleep(3500); continue; }   // v143 S-05：結算的數字用跑的（從 0 開始），跑完再讀
    await page.evaluate(() => { const o = [...document.querySelectorAll('.lb-dq.hasmenu .lb-dqopt')].pop(); if (o) { o.click(); return; } const w = document.querySelector('.lb-dq'); if (w) w.click(); }); await sleep(200);
  }
  const m = end && /收了\s*(\d+)\s*張/.exec(end.sum.join(' ')); const m15 = end && /走到第\s*(\d+)\s*位/.exec(end.sum.join(' ')); ok('打輸那場戲底下：有幾張畫幾格、張數＝結算頁的張數（v15 的結算頁不寫張數，看走到第幾位）', !!st && !!(m || m15) && st.slots === st.n && st.filled === st.n && (m ? +m[1] === st.n : +m15[1] === 9) && !errs.length, { st, end: end && end.sum, errs }); await ctx.close();
}]];
for (const ace of Object.keys(ACES).concat(Object.keys(SIX))) (S.A16 = S.A16 || []).push(['A16 ' + ace, async (W, H, ok) => {
  const { ctx, page } = await mk(W, H, ace, { go: true, seed: { pos: 7 } }); await openAce(page); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/cap-${ace}-${W}.png` });
  const m = await page.evaluate(() => { const s = document.querySelector('.dl .a10cap small'); if (!s) return null; const R = s.getBoundingClientRect(); return [...s.children].map(x => { const r = x.getBoundingClientRect(); return [x.textContent, r.height && r.top < R.bottom - 2 ? (x.scrollWidth > x.clientWidth + 1 ? '切一半' : '看得到') : '不寫']; }); });
  ok('大封面底下那行沒有切一半的字、至少有專輯名', !!m && m.length >= 1 && m[0][1] === '看得到' && !m.some(x => x[1] === '切一半'), m); await ctx.close();
}]);

// ---- v188 六張新名盤 ----
const six = async (W, H, ace, want, o = {}) => mk(W, H, ace, Object.assign({ seed: { pos: 7, maxHp: 30, hp: 28 }, tries: 60, seeds: 24, want }, o));
const lay = page => page.evaluate(() => { const out = [], R = e => e.getBoundingClientRect(); document.querySelectorAll('.v9duo, .v9bag, .v9bag .pk, .v9bag .pkx, .slot .v9mt').forEach(e => { const r = R(e); if (r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)) out.push(e.className); }); const small = [...document.querySelectorAll('.v9duo b, .v9duo small, .v9bag p, .v9bag small, .v9bag .pkx, .v9d2')].filter(e => R(e).width && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.className || e.tagName); return { out, small, sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight] }; });
const flat0 = l => !l.out.length && !l.small.length && l.sc[0] <= 0 && l.sc[1] <= 0;
const boxed = (x, re) => !!x.box && x.box.w <= 1 && x.box.chips.some(c => re.test(c[0]) && c[1]);
S.B1 = [['B1 擋一次', async (W, H, ok) => {
  const { ctx, page, pl, errs } = await six(W, H, 'kob', `if (E.apexWhy(st)) return false; ${CP} return E.legalActions(st).find(a => { const q = cp(); E.activateApex(q); const c = E.resolveTurn(q, { i: a.i, attr: a.attr }).find(e => e.t === 'clash'); return !q.over && c.guard > 0; }) || false`);
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  await openAce(page); const a = await rd(page); await fire(page); const m = await rd(page); await openAce(page); const live = (await rd(page)).now; await tapAt(page, '.dl .v9o .v9cv'); await sleep(450); await throwIt(page, pl.act); await sleep(2700); const x = await rd(page);
  const g = await page.evaluate(() => window.DipLabDuel.debug().hands.slice(-1)[0].evs.find(e => e.t === 'clash').guard); ok('播著＝格子寫正在播、那一頁說播到擋下為止；他扣你的那一手少扣，結果框寫名盤減幾點', /擋下/.test(a.now) && /正在播/.test(m.tile) && /擋下/.test(live || '') && g > 0 && boxed(x, new RegExp('名盤 −' + g)) && !errs.length, { now: a.now, live, g, box: x.box, errs }); await ctx.close();
}]];
S.B2 = [['B2 平手也算', async (W, H, ok) => {
  const { ctx, page, pl, errs } = await six(W, H, 'chg', `if (E.apexWhy(st) || !(E.apexLook(st).n > 0)) return false; ${CP} return E.legalActions(st).find(a => { const q = cp(); E.activateApex(q); const c = E.resolveTurn(q, { i: a.i, attr: a.attr }).find(e => e.t === 'clash'); return !q.over && c.tieHit && c.pAttr === c.eAttr; }) || false`);
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  const wins = () => page.evaluate(() => document.querySelectorAll('.dl .hand .tile .v9w.win:not(.d)').length), w0 = await wins(); await openAce(page); const n = +(/多 (\d+) 張/.exec((await rd(page)).now || '') || [])[1]; await fire(page); const w1 = await wins(); await throwIt(page, pl.act); await sleep(2700); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/chg-${W}.png` }); const x = await rd(page);
  ok('寫多幾張＝真的多幾張剋他；同一種屬性也算剋中、句子說得通、帳對得起來', n > 0 && w1 - w0 === n && x.ehp < 99 && /平手也算剋中/.test(x.box.t) && !/經典剋經典|冷門剋冷門|硬蕊剋硬蕊|其他/.test(x.box.t) && !errs.length, { n, w0, w1, box: x.box, errs }); await ctx.close();
}]];
S.B3 = [['B3 自己挑', async (W, H, ok) => {
  const { ctx, page, pl, errs } = await six(W, H, 'bey', 'return !E.apexWhy(st) && st.p.draw.length >= 4', { patch: "const C = window.DipLabContent; Object.keys(C.cards).filter(id => !C.cards[id].tier && !s.run.bag.includes(id)).slice(60, 72).forEach(id => s.run.bag.push(id));" });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  const ids = () => page.evaluate(() => { const d = window.DipLabDuel.api().duel(); return { hand: d.p.hand.map(c => c && c.id), draw: d.p.draw.map(c => c.id), used: d.p.aceUsed }; }), h0 = await ids();
  await openAce(page); await tapAt(page, '.dl .v9o .a10go'); await sleep(700); const L1 = await lay(page); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/bey-${W}.png` }); const p1 = await page.evaluate(() => { const b = document.querySelector('.v9bag.pick'); return b && { t: b.querySelector('p').textContent, sub: b.querySelector('small').textContent, n: b.querySelectorAll('.pk[data-card]').length, out: document.querySelectorAll('.tile.v9out').length }; });
  await tapAt(page, '.v9bag .pkx'); await sleep(300); const c0 = await ids(), gone = !(await page.$('.v9bag')); await openAce(page); await tapAt(page, '.dl .v9o .a10go'); await sleep(700);
  const N = 1, got = [];
  for (let k = 0; k < N; k++) { got.push(await page.evaluate(() => { const e = [...document.querySelectorAll('.v9bag.pick .pk[data-card]')].pop(); return e.dataset.card; })); await tapAt(page, `.v9bag.pick .pk[data-card="${got[k]}"]`); await sleep(500); }
  await sleep(2200); const h1 = await ids(), L2 = await lay(page);
  ok('先挑好才播：小卡放得下、寫換下哪張、可以先不換；挑的那幾張真的上台、換下的回背包', !!p1 && /挑一張/.test(p1.t) && /換下/.test(p1.sub) && p1.n > 0 && p1.out === 1 && gone && !c0.used && flat0(L1) && flat0(L2) && got.every(id => h1.hand.includes(id)) && h1.hand.filter(x => !h0.hand.includes(x)).length === N && h1.hand.length === h0.hand.length && h1.draw.length === h0.draw.length && !errs.length, { p1, L1, got, N, h0: h0.hand, h1: h1.hand, errs }); await ctx.close();
}]];
S.B4 = [['B4 兩張一起', async (W, H, ok) => {
  const { ctx, page, pl, errs } = await six(W, H, 'ny', `if (E.apexWhy(st)) return false; ${CP} return E.legalActions(st).find(a => { const q = cp(); E.activateApex(q); if (E.duoMates(q, a.i, a.attr).length < 2) return false; const c = E.resolveTurn(q, { i: a.i, attr: a.attr }).find(e => e.t === 'clash'); return !q.over && c.kind === 'counter'; }) || false`, { tries: 100, seeds: 40 });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  await openAce(page); const now = (await rd(page)).now; await fire(page); const d2 = await page.evaluate(() => document.querySelectorAll('.tile .v9d2').length);
  await tapAt(page, `.dl .hand .tile[data-i="${pl.act.i}"] .cvw`); await sleep(550); const cur = await page.evaluate(() => document.querySelector('.v9go').dataset.a); if (cur !== pl.act.attr) { await tapAt(page, `.dl .v9o .v9alt[data-a="${pl.act.attr}"]`); await sleep(300); }
  const rdD = () => page.evaluate(() => { const b = document.querySelector('.v9duo'); return b && { t: b.innerText.replace(/\s+/g, ' '), al: b.getAttribute('aria-label'), own: +document.querySelector('.v9ab.big .n').textContent, sum: +document.querySelector('.v9go .n').textContent }; });
  const a = await rdD(), L1 = await lay(page); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/ny1-${W}.png` }); await tapAt(page, '.v9duo'); await sleep(350); const c = await rdD(); await tapAt(page, '.dl .v9o .v9go'); await sleep(2700); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/ny2-${W}.png` }); const x = await rd(page), L2 = await lay(page), mt = await page.evaluate(() => { const e = document.querySelector('.slot.p .v9mt'), l = window.DipLabDuel.debug().hands.slice(-1)[0].evs.find(e => e.t === 'clash'); return { on: !!e && e.getBoundingClientRect().width > 20, mate: l.mate, star: l.pStar, toE: l.toE }; });
  ok('台上寫 ＋n、打開看得到跟哪張一起、大鈕是加起來的、可以換一張', d2 >= 2 && !!a && a.sum > a.own && !!c && c.al !== a.al && flat0(L1) && /最多/.test(now), { now, d2, a, c, L1 });
  await passHold(page, W, H); await sleep(1500); const n5 = await page.evaluate(() => window.DipLabDuel.api().view().hand.filter(Boolean).length);
  ok('出手兩張都在牌桌上、算的是加起來的、帳對得起來；下一手台上又滿', mt.on && !!mt.mate && mt.star === c.sum && !/其他/.test((x.box || {}).t || '其他') && flat0(L2) && n5 === 5 && !errs.length, { mt, box: x.box, n5, errs }); await ctx.close();
}]];
S.B5 = [['B5 剋中就爆音', async (W, H, ok) => {
  const { ctx, page, pl, errs } = await six(W, H, 'dis', `if (E.apexWhy(st)) return false; ${CP} return E.legalActions(st).find(a => { const q = cp(); E.activateApex(q); const c = E.resolveTurn(q, { i: a.i, attr: a.attr }).find(e => e.t === 'clash'); return !q.over && c.apex && c.apex.hit && c.kind === 'counter'; }) || false`, { seed: { pos: 12, maxHp: 30, hp: 28 }, tries: 100, seeds: 40 });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  await openAce(page); const now = (await rd(page)).now; await fire(page); const m = await rd(page); await throwIt(page, pl.act); await sleep(2700); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/dis-${W}.png` }); const x = await rd(page), l = await page.evaluate(() => window.DipLabDuel.debug().hands.slice(-1)[0].evs.find(e => e.t === 'clash'));
  ok('剋中他那一手扣兩倍（爆音）、結果框寫得到、帳對得起來', /剋中/.test(now) && /正在播/.test(m.tile) && boxed(x, /爆音 \+/) && l.toE >= 2 * l.pStar && !/其他/.test(x.box.t) && !errs.length, { now, tile: m.tile, box: x.box, toE: l.toE, ps: l.pStar, errs }); await ctx.close();
}]];
S.B6 = [['B6 剩 1 星', async (W, H, ok) => {
  const { ctx, page, pl, errs } = await six(W, H, 'zsl', `if (E.apexWhy(st) || !(E.apexLook(st).n > 0)) return false; ${CP} return E.legalActions(st).find(a => { const q = cp(); E.activateApex(q); const c = E.resolveTurn(q, { i: a.i, attr: a.attr }).find(e => e.t === 'clash'); return !q.over && c.kind === 'mirrorWin'; }) || false`, { tries: 100, seeds: 40 });
  if (!pl || pl.err) { ok('找局面', false, pl); await ctx.close(); return; }
  await openAce(page); await fire(page); await throwIt(page, pl.act); await sleep(2700); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/zsl-${W}.png` }); const x = await rd(page), l = await page.evaluate(() => window.DipLabDuel.debug().hands.slice(-1)[0].evs.find(e => e.t === 'clash')), n = await page.evaluate(() => +(document.querySelector('.slot.e .v9st .n') || {}).textContent);
  ok('他那張翻開就是 1 星、比星照 1 星算、結果框寫得到', l.eStar === 1 && n === 1 && boxed(x, /1 星/) && !/其他/.test(x.box.t) && !errs.length, { e: l.eStar, n, box: x.box, errs }); await ctx.close();
}]];
S.B7 = [['B7 帶哪一張', async (W, H, ok) => {
  const look = page => page.evaluate(() => { const e = document.querySelector('.lb-sheet.apxpick.p9'); if (!e) return null; const T = q => (e.querySelector(q) || {}).textContent || ''; return { n: e.querySelectorAll('.apx-c').length, lock: e.querySelectorAll('.apx-c.unowned').length, tabs: [...e.querySelectorAll('[data-tab]')].map(b => b.dataset.tab + (b.classList.contains('on') ? '*' : '') + (b.classList.contains('locked') ? '!' : '')).join(), rt: T('.p9-rt'), n10: T('.gv-n'), det: T('.p9-d'), no: e.querySelector('.p9-d').classList.contains('no'), ok: T('[data-a=ok]'), sw: !!e.querySelector('.apx-sw:not([hidden])'), sel: (e.querySelector('.apx-c.sel') || { dataset: {} }).dataset.cid || null, over: e.scrollHeight - e.clientHeight, cut: [...e.querySelectorAll('.nm')].filter(q => q.scrollWidth > q.clientWidth + 1).map(q => q.textContent), fs: Math.min(...[...e.querySelectorAll('*')].filter(x => !x.children.length && x.textContent.trim() && !x.closest('.lb-cv') && x.offsetWidth).map(x => parseFloat(getComputedStyle(x).fontSize))) }; });
  const fit0 = x => x.over <= 0 && !x.cut.length && x.fs >= 12;
  // 第 1 位開打前從背包換：兩派開了、冷門還鎖著
  const { ctx, page, errs } = await mk(W, H, 'okc', { seed: { pos: 1, ownIds: [ACES.okc[1], ACES.exo[1], ACES.fil[1]] } }); await waitScreen(page, 'night', 20000); await sleep(1500); await clearSay(page); await jsClick(page, '.bag[data-a=bag]'); await sleep(500); await tapAt(page, '.lb-sheet.bag .a10sw'); await sleep(1500);
  const a = await look(page); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/pick-${W}.png` });
  await tapAt(page, '.apx-c.unowned[data-cid*="kind of blue"]'); await sleep(300); const c = await look(page); await tapAt(page, '[data-tab="pearl"]'); await sleep(300); const d = await look(page); await tapAt(page, '[data-tab="heresy"]'); await sleep(300); const e = await look(page);
  ok('每派十張、鎖八張、一派鎖著；不捲、名字不切、字 12 px 以上', !!a && a.n === 10 && a.lock === 8 && a.tabs === 'heresy,hall*,pearl!' && /2／10/.test(a.n10) && fit0(a) && a.sel === ACES.okc[1] && a.ok === '還是帶這張' && !a.sw && /一直有/.test(a.rt), a);
  ok('點沒拿到的：看得到會做什麼、寫怎麼拿，不會選到；點鎖著的派：說怎麼解鎖、不切過去', c.no && /那又怎樣〈So What〉/.test(c.det) && /還沒拿到。打贏傳說藏家/.test(c.det) && c.sel === ACES.okc[1] && /還是帶《OK Computer》/.test(c.ok) && d.no && /冷門流/.test(d.det) && d.tabs === a.tabs && fit0(c) && fit0(d), { c, d });
  ok('切到硬蕊流：停在《Filth》、寫「老闆送的唱片也跟著換」', e.tabs === 'heresy*,hall,pearl!' && e.sel === ACES.fil[1] && e.sw && e.ok === '帶這張' && e.lock === 9 && fit0(e), e);
  await tapAt(page, '.lb-sheet.apxpick [data-a=ok]'); await sleep(1200); let s = await saveOf(page); ok('按「帶這張」：流派、名盤、老闆送的五張都換成硬蕊流的', s.run.ace === 'heresy' && (s.run.aceId || ACES.fil[1]) === ACES.fil[1] && s.lastAce === 'heresy' && (await page.evaluate(() => { const r = window.__lab.run, G = window.DipLabContent.gifts.heresy; return r.bag.filter(id => G.includes(id)).length >= 4; })) && !errs.length, { ace: s.run.ace, id: s.run.aceId, bag: s.run.bag, errs }); await ctx.close();
  // 每趟開局：老闆那句說完先挑名盤，再挑五張
  const m = await mk(W, H, 'okc', { seed: { pos: 4, ownIds: [ACES.okc[1], ACES.exo[1], ACES.fil[1], ACES.zod[1]] }, patch: "s.run=null;s.runs=[{reached:4,ace:'hall'}];s.prologueDone=true;s.tutorialDone=true;s.career={xp:900,pts:{hall:60}};", stop: true });
  await openTitle(m.page, m.q); for (let i = 0; i < 6; i++) { const y = await m.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && x.textContent.trim() === '繼續'); if (b) b.click(); return !!b; }); if (!y) break; await sleep(500); }
  await jsClick(m.page, '[data-a=push]'); const T = Date.now(); while (Date.now() - T < 25000 && !(await m.page.$('.lb-sheet.p9'))) { await m.page.evaluate(() => { const n = document.querySelector('.lb-dq .nx.on'); if (n) document.querySelector('.lb-dq').click(); }); await sleep(150); }
  await sleep(1400); const f = await look(m.page); if (process.env.SIX_SHOT) await m.page.screenshot({ path: `${process.env.SIX_SHOT}/start-${W}.png` });
  ok('重開一趟：先出這一頁（三派都開、有「天賦」、不寫「老闆送的唱片也跟著換」）', !!f && f.tabs === 'heresy,hall*,pearl' && /天賦/.test(f.rt) && !f.sw && f.ok === '帶這張' && fit0(f), f);
  await tapAt(m.page, '.lb-sheet.p9 [data-a=tal]'); await sleep(900); const g = await m.page.evaluate(() => (document.querySelector('.lb-page.career [data-t9].on') || {}).dataset || null); await m.page.evaluate(() => { const x = document.querySelector('.lb-page [data-a=close]'); if (x) x.click(); }); await sleep(700);
  ok('點「天賦」＝開那一派那一格，關掉回到這一頁', !!g && g.t9 === 'hall' && !(await m.page.$('.lb-page.career')) && !!(await m.page.$('.lb-sheet.p9')), g);
  await tapAt(m.page, '[data-tab="pearl"]'); await sleep(300); await tapAt(m.page, '.lb-sheet.p9 [data-a=ok]'); await sleep(1500); s = await m.page.evaluate(() => ({ last: [window.__lab.save.lastAce, window.__lab.save.lastAceId], sheet: (document.querySelector('#panel > .lb-sheet') || {}).className || '', gifts: [...document.querySelectorAll('.lb-sheet.seeds .p5b [data-cid], .lb-sheet.seeds [data-cid]')].map(x => x.dataset.cid), want: window.DipLabContent.gifts.pearl }));
  ok('挑了冷門流：接著挑五張，老闆送的是冷門流那一組', s.last[0] === 'pearl' && s.last[1] === ACES.zod[1] && /seeds/.test(s.sheet) && s.want.filter(x => s.gifts.includes(x)).length >= 4, { last: s.last, sheet: s.sheet, n: s.want.filter(x => s.gifts.includes(x)).length });
  await m.ctx.close();
}]];

// 打贏傳說藏家＝他送一張名盤，當場換或先帶原本的（店主 2026-12-30）
const bossWin = async (W, H, o = {}) => {
  const { ctx, page, errs, q } = await mk(W, H, o.ace || 'okc', { seed: { pos: o.pos || 5, ownIds: o.own || [ACES.okc[1]] }, patch: (o.patch || '') + 's.run.streak=2;' });
  await waitScreen(page, 'night', 20000); await sleep(900); await clearSay(page); await jsClick(page, '[data-a=go]'); let pre = '';
  for (let k = 0; k < 160; k++) {   // 開打前那一頁（LAB_V16=1）→ 傳說藏家進場那幾句 → 對決
    const x = await page.evaluate(() => { const g = document.querySelector('.p16-one.gv'), f = document.querySelector('[data-a=fight]'), o = document.querySelector('.lb-dqopt'), n = document.querySelector('.lb-dq .nx.on'), r = { s: window.__lab.screen(), pre: g ? g.textContent : '' }; if (r.s !== 'duel') { if (f && !(g && !window.__saw)) f.click(); else if (o) o.click(); else if (n) document.querySelector('.lb-dq').click(); } window.__saw = !!g; return r; });
    if (x.pre) pre = x.pre; if (x.s === 'duel') break; await sleep(200);
  }
  await duelReady(page, 30000); await sleep(600); await page.evaluate(() => window.__lab.forceWin()); return { ctx, page, errs, q, pre };
};
const toGive = async page => { const t0 = Date.now(); let past = 0; while (Date.now() - t0 < 25000 && past < 8 && !(await page.$('.lb-sheet.gv'))) { past += await page.evaluate(() => { const t = document.querySelector('.lb-sheet.tally'), b = t && t.querySelector('[data-a=next]'); if (b && !b.disabled) b.click(); return !t && window.__lab.screen() === 'reward' && document.querySelector('#panel > .lb-sheet') ? 1 : 0; }); await sleep(300); } await sleep(1900); return page.evaluate(() => { const e = document.querySelector('.lb-sheet.gv'); if (!e) return null; return { t: e.innerText.replace(/\s+/g, ' '), b: [...e.querySelectorAll('.foot [data-a]')].map(x => x.dataset.a).join(), over: e.scrollHeight - e.clientHeight, own: window.__lab.run.give9 || null, say: [...document.querySelectorAll('.ds-say,.ds-bub')].map(x => x.textContent).join('｜') }; }); };
for (const act of ['swap', 'keep']) (S.B8 = S.B8 || []).push(['B8 送名盤 ' + act, async (W, H, ok) => {
  const { ctx, page, errs, q, pre } = await bossWin(W, H); const g = await toGive(page); if (process.env.SIX_SHOT) await page.screenshot({ path: `${process.env.SIX_SHOT}/give-${W}.png` });
  ok('第一次打贏：送《Thriller》、解鎖一派，兩顆鈕，不捲', !!g && /Thriller/.test(g.t) && /解鎖了硬蕊流/.test(g.t) && g.b === 'keep,swap' && g.over <= 0 && (process.env.LAB_V16 !== '1' || /Thriller/.test(pre)), { g, pre });
  if (act === 'swap') { await page.reload(); await sleep(1500); await jsClick(page, '[data-a=cont]').catch(() => {}); const h = await toGive(page); ok('還沒選就重新整理：回來還是這一頁', !!h && /Thriller/.test(h.t) && h.b === 'keep,swap', h); }
  await tapAt(page, '.lb-sheet.gv [data-a=' + act + ']'); await sleep(1500); const s = await saveOf(page), id = s.run.aceId || ACES.okc[1];
  ok(act === 'swap' ? '按「換這張」：這一趟就帶它' : '按「先帶原本的」：還是帶原本那張，新的在唱片櫃', id === (act === 'swap' ? 'michael jackson|thriller' : ACES.okc[1]) && (s.shelf['michael jackson|thriller'] || {}).own && (s.shelf[ACES.fil[1]] || {}).own && !(await page.$('.lb-sheet.gv')) && !errs.length, { id, errs }); await ctx.close();
}]);
S.B8.push(['B8 收齊了', async (W, H, ok) => {
  const all = ALL30.slice(0, 10), { ctx, page, errs } = await bossWin(W, H, { own: all.concat(ACES.fil[1], ACES.zod[1]) }), g = await toGive(page);
  ok('這一派收齊：送別派的，只有「收下」一顆、寫下一趟才能帶', !!g && g.b === 'keep' && /下一趟開局選/.test(g.t) && g.over <= 0 && !!g.own && !all.includes(g.own.id) && !errs.length, { g, errs }); await tapAt(page, '.lb-sheet.gv [data-a=keep]'); await sleep(1200); const s = await saveOf(page); ok('收下＝進唱片櫃，這一趟帶的不變', (s.shelf[g.own.id] || {}).own && (s.run.aceId || ACES.okc[1]) === ACES.okc[1], s.run.aceId); await ctx.close();
  const m = await bossWin(W, H, { own: ALL30 }), h = await toGive(m.page), r = (await saveOf(m.page)).run; ok('三十張都有：不開這一頁', !h && !r.give9 && !m.errs.length, { h, g9: r.give9 || null, errs: m.errs }); await m.ctx.close();
}]);

for (const [W, H] of sizes) {
  const sz = W + 'x' + H, jobs = Object.keys(S).filter(k => !ONLY.length || ONLY.includes(k)).flatMap(k => S[k]);
  await Promise.all(Array.from({ length: +(process.env.V10_P || 3) }, async () => { while (jobs.length) { const [nm, fn] = jobs.shift(); const ok = (t, c, d) => record(nm, sz, !!c, t + '　' + JSON.stringify(d == null ? '' : d).slice(0, 700)); try { await fn(W, H, ok); } catch (e) { ok('例外', false, String(e.stack || e).slice(0, 500)); } } }));
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} PASS`); process.exit(bad.length ? 1 : 0);
