// tests/e2e-v9tut.mjs — v9 新牌桌上的教學（序章對男子那六手；dev/v9/SPEC.md D15、施工筆記 dev/v9/build/NOTES-UI.md「Tutorial」）
// 跑法：LAB_BASE=http://localhost:8801 node tests/e2e-v9tut.mjs（四個尺寸；LAB_SIZES 可以換；V9T_TIERS=hall,pearl,heresy 換每個尺寸走哪一派，預設照尺寸輪：hall／pearl／heresy／hall）。
//   這支一律帶 v9（newPage({v9:'1'})），不看 LAB_V9；最後一條另開一頁 ?v9=0 看舊牌桌照舊。
//   第 1–5 手老闆的字、教學課表、序章劇本一個字都不動（第 6 手 v10 換成輔助牌：店主 2026-12-22「一開始的教學也沒有用到我後來更正的輔助牌模式」）：這裡量的是「每一步框住、指著的東西」換成新牌桌的元素，以及手牌上的詞跟老闆的話對得上。
//   V1 序章那一場是新牌桌（.dl.v9b、api().v9b）、頂欄「第 n 手」（店主 2026-12-22 取消六手）
//   V2 講提示的那幾步（m1／k0／c0／h0／b0，劇本 target 'e-hint'）＝框 'v9-say'：洞同時蓋住他手上封套一排與他那句話的泡泡
//   V3 點那張的那幾步：那張手牌點得到的那一點（疊著＝露出來那一條）在洞裡；第 1–5 手那張手牌屬性標＝這一手要教的那一色（第 4 手 pearl 1000 Fragments 冷門 4／硬蕊 4 → 硬蕊；第 5 手特價箱那張 → 冷門）
//   V4 手牌上的詞跟老闆的話對得上：第 1 手「比星」（比星數）、第 2–4 手「剋他」（冷門剋經典／經典剋硬蕊／硬蕊剋冷門）、第 5 手不是「剋他」也不是「被剋」（剋不動，比星）、第 6 手播完王牌那張寫「剋他」
//   V5 丟出去的那幾步：指著右欄黑色大鈕「出這張」，大鈕寫的是要教的那一色（第 6 手也是一張唱片，不是王牌）；點了就出（一手一顆）
//   V6 第 1 手三條箭頭都淡；第 2–5 手、第 6 手出唱片那兩步照劇本亮那一條；第 6 手其他步亮「剋得到他說的那一種」的那一條，異端流掀開之後改亮真的那一種；h4（他炫哪一種）：相剋圖擺回結果框左邊、三條都亮、不壓結果框的字
//   V7 撞牌不撞兩次：k3／c3／h3／b3 那幾手揭曉自己不撞（debug().rvs[].bump＝'lesson'，老闆講那一句才撞）、第 6 手 x6 也是；第 1 手照揭曉自己的撞法
//   V8 每一步都不捲、六手照步驟點得完、學會六張、主控台 0 錯誤
//   V11 第 6 手的王牌（v10）：x1 點最右那張＝大封面那一頁（鈕上寫「播這張」，還沒播）；x2 按大封面＝播了、不佔這一手、那一頁收掉；x3 那句話指的東西真的變了
//       （經典流：聲望回來；冷門流：上一手那張又在手上；異端流：他真的要出的那張翻開、寫「他真的要出這張」）；最後出的是唱片、他倒
//   V9 ?v9=0：舊牌桌照舊（沒有 .v9b、講提示那步框 'e-hint'）
//   V10 重看教學（規則卡「重看教學」）：v9 的一趟＝同一張新牌桌（看那一趟的快照）、第 1 手照步驟點得完；沒有 v9 的一趟＝舊牌桌
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, openTitle, tapAt, hitPoint, noScroll, scrollOk, prologueToDuel, waitStep, seedRun, waitScreen } from './e2e-lib.mjs';

const J = x => JSON.stringify(x);
const errs = page => (page._errors || []).filter(e => !/favicon/.test(e));
const ZH = { c: '經典', o: '冷門', h: '硬蕊' };
const TIERS = (process.env.V9T_TIERS || '').split(',').filter(Boolean);
const tierFor = k => TIERS.length ? TIERS[k % TIERS.length] : ['hall', 'pearl', 'heresy', 'hall'][k % 4];
const WORD_WANT = { 1: ['比星'], 2: ['剋他'], 3: ['剋他'], 4: ['剋他'], 5: ['比星'], 6: ['剋他'] };
const wantOf = p => p && typeof p === 'object' ? p.attr : typeof p === 'string' && /^(blocked|last):[coh]$/.test(p) ? p.slice(-1) : null;   // 這一手要教的那一色（劇本 pick：{id,attr}／'blocked:o'／'last:o'）
const inside = (a, b, pad = 2) => a && b && a.l >= b.l - pad && a.t >= b.t - pad && a.l + a.w <= b.l + b.w + pad && a.t + a.h <= b.t + b.h + pad;

async function oneSize(browser, w, h, tier) {
  const size = `${w}x${h} ${tier}`;
  const { ctx, page } = await newPage(browser, w, h, { v9: '1' });
  const bad = { v2: [], v3: [], v4: [], v5: [], v6: [], v11: [], scroll: [] }, A6 = {};
  try {
    await openTitle(page, Q('&fast=1'));
    await jsClick(page, '[data-a=push]');
    const ok = await prologueToDuel(page, 'tut', tier);
    await page.waitForFunction(() => window.DipLabDuel && window.DipLabDuel.api() && document.querySelector('.dl'), null, { timeout: 20000 });
    const b0 = await page.evaluate(() => { const A = window.DipLabDuel.api(), top = document.querySelector('#top .tt, .lb-top .tt'); return { v9b: !!A.v9b && document.querySelector('.dl').classList.contains('v9b'), top: top ? top.textContent : '' }; });
    record('V1', size, ok && b0.v9b && /第\s*1\s*手/.test(b0.top) && !/／/.test(b0.top), `序章 ${ok}；新牌桌 ${b0.v9b}；頂欄「${b0.top}」`);
    const steps = await page.evaluate(t => {
      const C = window.DipLabContent, S = window.DipLabTut._core.stepsFor(C, t), raw = {}, tr = x => x && !Array.isArray(x) && typeof x === 'object' ? x[t] : x;
      window.DipLabEngine.tutOf(C, t).steps.forEach(s => { raw[s.id] = s; });
      return S.map(s => ({ id: s.id, kind: s.kind, hand: s.hand, point: s.point, thr: !!(s.allow && s.allow.throw), apex: s.allow && s.allow.apex || null, tri: s.tri || null, pick: s.pick || null, raw: tr((raw[s.id] || {}).target) || [] }));
    }, tier);
    const seen = [];
    for (const s of steps) {
      await waitStep(page, s.id, 25000);
      const d = await page.evaluate(s => {
        const T = window.DipLabTut.debug(), A = window.DipLabDuel.api(), v = A.view(), q = x => document.querySelector(x);
        const R = e => { if (!e) return null; const b = e.getBoundingClientRect(); return b.width && b.height ? { l: b.left, t: b.top, w: b.width, h: b.height } : null; };
        const ptEl = s.point ? window.DipLabDuel.el(s.point) : null, tile = ptEl && ptEl.closest ? ptEl.closest('.tile') : null;
        const lab = t => { if (!t) return null; const a = t.querySelector('.v7c .a, .v7c b, .v7c'); return a ? a.textContent.replace(/\s+/g, '') : ''; };
        const word = t => t ? [...t.querySelectorAll('.v9w')].map(x => x.textContent)[0] || '' : null;
        const tri = Object.fromEntries([...document.querySelectorAll('.dl .tri svg g.eg')].map(g => [g.getAttribute('data-tut').slice(4), [...g.classList].find(c => c !== 'eg')]));
        const triVis = q('.dl .tri') ? getComputedStyle(q('.dl .tcol')).visibility === 'visible' : false;
        const l1 = q('.dl .callout .l1');
        return { targets: T.targets, look: T.look, holes: T.holeRects, point: T.point, backs: R(q('.dl .v9s')), hint: R(q('.dl .hint')), ptR: R(ptEl), tile: !!tile, tileLab: lab(tile), tileWord: word(tile), aceWord: v.aceWord || null,
          go: q('.dl [data-tut="v9-go"]') ? q('.dl [data-tut="v9-go"]').textContent.replace(/\s+/g, '') : null, goIsPt: !!ptEl && ptEl === q('.dl [data-tut="v9-go"]'),
          tri, triVis, triR: R(q('.dl .tri')), callR: R(q('.dl .callout.on')), l1R: l1 && l1.textContent ? (() => { const r = document.createRange(); r.selectNodeContents(l1); const b = r.getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height }; })() : null, n: v.n };
      }, s);
      const sc = await noScroll(page); if (!scrollOk(sc)) bad.scroll.push(s.id + ' ' + J(sc));
      seen.push(s.id);
      // V2：講提示那幾步
      if (s.raw.includes('e-hint')) {
        const hole = (d.holes || []).find(x => !x.look) || null;
        const okv = d.targets.includes('v9-say') && !d.targets.includes('e-hint') && inside(d.backs, hole) && inside(d.hint, hole);
        if (!okv) bad.v2.push(`${s.id} ${J({ targets: d.targets, hole, backs: d.backs, hint: d.hint })}`);
      }
      // V3／V4：點那張
      if (s.kind === 'do' && !s.thr) {
        const hole = (d.holes || []).find(x => !x.look) || null;
        const want = s.apex ? null : wantOf(s.pick);
        const hp = await hitPoint(page, 'dt:' + s.point);   // 疊著的手牌：點得到的那一點（露出來那一條）要在洞裡
        if (!hp || !hole || hp.x < hole.l || hp.x > hole.l + hole.w || hp.y < hole.t || hp.y > hole.t + hole.h) bad.v3.push(`${s.id} 點得到的那一點 ${J(hp)} 洞 ${J(hole)}`);
        if (want && d.tileLab && d.tileLab.indexOf(ZH[want]) < 0) bad.v3.push(`${s.id} 那張標「${d.tileLab}」要 ${ZH[want]}`);
        if (!s.apex && WORD_WANT[s.hand] && !WORD_WANT[s.hand].includes(d.tileWord)) bad.v4.push(`${s.id} 第 ${s.hand} 手那張的詞「${d.tileWord}」要 ${WORD_WANT[s.hand].join('／')}`);
      }
      // V5：丟出去那步
      if (s.kind === 'do' && s.thr) {
        const want = wantOf(s.pick);
        const okv = d.goIsPt && !!d.go && d.go.indexOf('出這張') === 0 && (!want || d.go.indexOf(ZH[want]) > 0);
        if (!okv) bad.v5.push(`${s.id} 大鈕「${d.go}」指著 ${d.goIsPt} 要 ${ZH[want]}`);
      }
      // V6：箭頭
      const lit = Object.keys(d.tri).filter(k => d.tri[k] === 'g').sort().join(',');
      if (s.id === 'h4') {
        const okv = d.triVis && lit === 'ch,ho,oc' && inside(d.triR, d.callR) && (!d.l1R || d.triR.l + d.triR.w <= d.l1R.l + 1);
        if (!okv) bad.v6.push(`h4 ${J({ vis: d.triVis, lit, tri: d.triR, call: d.callR, l1: d.l1R })}`);
      } else if (s.kind !== 'say' || s.raw.includes('e-hint')) {
        if (s.hand === 1 && lit) bad.v6.push(`${s.id} 第 ${s.hand} 手亮了 ${lit}`);
        // 第 6 手還沒教出哪一張：跟真的牌桌一樣，亮剋得到「他說的那一種」的那一條；異端流的王牌把他那張掀開之後（x3）改亮剋得到真的那一種的那一條
        const w6 = s.hand === 6 && !s.tri ? (s.id === 'x3' && tier === 'heresy' ? 'ch' : 'oc') : null;
        if (w6 && lit !== w6) bad.v6.push(`${s.id} 第 6 手亮 ${lit} 要 ${w6}`);
        if (s.tri && s.tri.length && lit !== s.tri.slice().sort().join(',')) bad.v6.push(`${s.id} 亮 ${lit} 要 ${s.tri.join(',')}`);
      }
      // V11：第 6 手的王牌
      if (s.hand === 6) {
        const a = await page.evaluate(() => { const A = window.DipLabDuel.api(), D = A.duel(), q = x => document.querySelector(x), t = x => { const e = q(x); return e ? e.textContent.replace(/\s+/g, '') : null; };
          return { n: D.n, hp: D.p.hp, ehp: D.e.hp, used: !!D.p.aceUsed, go: t('.dl [data-tut="apex-go"]'), page: !!q('.dl .a10go'), hand: D.p.hand.map(c => c && c.id), last: D.log.length ? D.log[D.log.length - 1].pId : null, sleeves: t('.dl .v9s') }; });
        A6[s.id] = a;
        if (s.id === 'x1' && (a.page || a.used)) bad.v11.push('x1 之前王牌那一頁就開著或已經用掉 ' + J(a));
        if (s.id === 'x2' && !(a.page && a.go && a.go.includes('播這張') && !a.used)) bad.v11.push('x2 大封面 ' + J(a));
        if (s.id === 'x3') { if (!(a.used && !a.page && a.n === 6 && a.ehp === A6.x1.ehp)) bad.v11.push('x3 播完 ' + J(a));
          if (tier === 'hall' && !(a.hp > A6.x1.hp)) bad.v11.push(`聲望沒有回來 ${A6.x1.hp} → ${a.hp}`);
          if (tier === 'pearl' && !a.hand.includes(a.last)) bad.v11.push('上一手那張沒有回到手上 ' + J(a));
          if (tier === 'heresy' && !/他真的要出這張/.test(a.sleeves)) bad.v11.push('他真的要出的那張沒有翻開 ' + J(a.sleeves)); }
      }
      if (s.kind === 'say') { await page.touchscreen.tap(w / 2, h - 30); continue; }
      await tapAt(page, 'dt:' + s.point);
    }
    const end = await page.evaluate(() => { const D = window.DipLabDuel.api() && window.DipLabDuel.api().duel(), L = D && D.log[D.log.length - 1]; return D ? { over: D.over, ace: L ? !!L.ace : null, n: D.log.length } : null; });
    if (end && !(end.over && end.over.win && !end.ace && end.n === 6)) bad.v11.push('最後一手 ' + J(end));
    const learned = await page.waitForFunction(() => Object.keys(window.__lab.save.learned || {}).length >= 6, null, { timeout: 15000 }).then(() => true, () => false);
    const rvs = await page.evaluate(() => { const d = window.DipLabDuel.debug(); return d && d.rvs ? d.rvs.map(r => ({ n: r.n, bump: r.bump })) : []; });
    record('V2', size, !bad.v2.length, bad.v2.length ? bad.v2.join('；') : '講提示的步驟都框住封套一排＋泡泡（v9-say）');
    record('V3', size, !bad.v3.length, bad.v3.length ? bad.v3.join('；') : '點那張：手指在洞裡、那張標要教的那一色');
    record('V4', size, !bad.v4.length, bad.v4.length ? bad.v4.join('；') : '手牌上的詞：第 1 手比星、第 2–4 手剋他、第 5 手比星、第 6 手剋他');
    record('V5', size, !bad.v5.length, bad.v5.length ? bad.v5.join('；') : '丟出去：指著「出這張」、寫要教的那一色');
    record('V6', size, !bad.v6.length, bad.v6.length ? bad.v6.join('；') : '第 1 手三條淡、第 2–6 手要出那兩步亮那一條、h4 相剋圖在結果框左邊三條亮');
    const lesson = rvs.filter(r => r.bump === 'lesson').map(r => r.n).join(','), want7 = '2,3,4,5,6';
    record('V7', size, lesson === want7 && rvs.length >= 6, `揭曉不自己撞的手 ${lesson}（要 ${want7}）；${J(rvs)}`);
    record('V11', size, !bad.v11.length && !!A6.x3, bad.v11.length ? bad.v11.join('；') : `第 6 手的王牌：大封面「${A6.x2 && A6.x2.go}」、播完不佔手；聲望 ${A6.x1 && A6.x1.hp} → ${A6.x3 && A6.x3.hp}；最後出唱片、他倒`);
    const all = steps.every(s => seen.includes(s.id));
    record('V8', size, all && learned && !bad.scroll.length && !errs(page).length, `步驟 ${seen.length}／${steps.length}、學會六張 ${learned}、捲動 ${J(bad.scroll)}、錯誤 ${J(errs(page))}`);
  } catch (e) { record('V*', size, false, 'exception ' + e.message); }
  await ctx.close();
}

// ?v9=0：舊牌桌照舊
async function oldBoard(browser) {
  const [w, h] = SIZES[0], size = `${w}x${h} v9=0`;
  const { ctx, page } = await newPage(browser, w, h, { v9: '0' });
  try {
    await openTitle(page, Q('&fast=1'));
    await jsClick(page, '[data-a=push]');
    const ok = await prologueToDuel(page, 'tut', 'hall');
    await waitStep(page, 'm1', 20000);
    const d = await page.evaluate(() => ({ v9b: !!window.DipLabDuel.api().v9b || !!document.querySelector('.dl.v9b'), backs: !!document.querySelector('.dl .v9s'), targets: window.DipLabTut.debug().targets }));
    record('V9', size, ok && !d.v9b && !d.backs && J(d.targets) === J(['e-hint']), J(d));
  } catch (e) { record('V9', size, false, 'exception ' + e.message); }
  await ctx.close();
}

// 重看教學：v9 的一趟（新牌桌）與沒有 v9 的一趟（舊牌桌）
async function replay(browser, v9) {
  const [w, h] = SIZES[0], size = `${w}x${h} 重看教學 v9=${v9}`;
  const { ctx, page } = await newPage(browser, w, h, { v9 });
  try {
    await openTitle(page, Q('&fast=1'));
    await seedRun(page, { v7: '1', v9, runNo: 2, ace: 'hall', ownAces: ['hall'], seedKey: '20261107', level: 4 });
    await openTitle(page, Q('&fast=1'));
    await jsClick(page, '[data-a=cont]');
    await waitScreen(page, 'night', 20000); await sleep(800);
    await tapAt(page, '#top [data-a=help]'); await sleep(450);
    await jsClick(page, '.lb-modal [data-a=replay]');
    const on = await page.waitForFunction(() => window.__lab.screen() === 'duel' && window.DipLabTut.active() && window.DipLabDuel.api(), null, { timeout: 15000 }).then(() => true, () => false);
    await waitStep(page, 'm1', 20000);
    const d = await page.evaluate(() => ({ v9b: !!window.DipLabDuel.api().v9b, targets: window.DipLabTut.debug().targets }));
    const want = v9 !== '0';
    let walked = [];
    if (want) {
      const steps = await page.evaluate(() => window.DipLabTut._core.stepsFor(window.DipLabContent, 'hall').filter(s => s.hand === 1).map(s => ({ id: s.id, kind: s.kind, point: s.point })));
      for (const s of steps) { await waitStep(page, s.id, 20000); walked.push(s.id); if (s.kind === 'say') { await page.touchscreen.tap(w / 2, h - 30); continue; } await tapAt(page, 'dt:' + s.point); }
      await waitStep(page, 'k0', 20000); walked.push('k0');
    }
    const sc = await noScroll(page);
    record('V10', size, on && d.v9b === want && J(d.targets) === J([want ? 'v9-say' : 'e-hint']) && (!want || walked.length === 6) && scrollOk(sc) && !errs(page).length,
      `重看教學 ${on}；新牌桌 ${d.v9b}（要 ${want}）；m1 框 ${J(d.targets)}；走到 ${walked.join(' ')}；捲動 ${J(sc)}；錯誤 ${J(errs(page))}`);
  } catch (e) { record('V10', size, false, 'exception ' + e.message); }
  await ctx.close();
}

const browser = await launch();
try {
  let k = 0; const ONLY = (process.env.V9T_ONLY || 'tut,old,replay').split(',');   // V9T_ONLY=tut／old／replay：拆開跑
  if (ONLY.includes('tut')) for (const [w, h] of SIZES) await oneSize(browser, w, h, tierFor(k++));
  if (ONLY.includes('old')) await oldBoard(browser);
  if (ONLY.includes('replay')) { await replay(browser, '1'); await replay(browser, '0'); }
} finally { await browser.close(); }
const badAll = results.filter(r => !r.ok);
console.log('\n新牌桌教學 e2e：' + (results.length - badAll.length) + '／' + results.length + ' 通過');
if (badAll.length) { badAll.forEach(r => console.log('  ✗ ' + r.n + ' ' + r.size + '：' + r.detail)); process.exit(1); }
