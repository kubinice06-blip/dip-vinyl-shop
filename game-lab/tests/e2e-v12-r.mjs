// tests/e2e-v12-r.mjs — v12 R 線：揭曉與打擊感（規格 D-5、D-6、D-9、D-10、D-13、D-14、D-15）
// 跑法：LAB_BASE=http://localhost:8806 V12_ONLY=R6 node tests/e2e-v12-r.mjs（五個尺寸；LAB_SIZES 換尺寸；V12_ONLY=R6,R10 只跑幾段、R14:0 只跑那一段的第 1 個（單段超過 110 秒時這樣切）；V12_P＝一次開幾頁，預設 3）。一律帶 v9（新牌桌）。
//   一段一段分開跑：一個尺寸的一段都在 110 秒內（機器忙的時候五個尺寸一起會超過，用 LAB_SIZES 拆）。一律真手指點（touchscreen.tap）；要對的字照 content C.v9.duel.ui 比，改字不用改這支。
//   R10 出掉一張之後台上位置還在動（飛回背包、抽一張上來、整排放大回來）：哪一刻點，打開的都是手指下那張停好之後的那張；換手前那一下也算數；連點「繼續」不會自己翻開一張
//   R14 點背包那一疊＝小卡：規則一句＋還在背包裡的唱片（不照抽的順序）；手牌不蓋、開著照樣點得到；點外面、再點那一疊、舞台、Esc＝收；點小封面＝唱片資訊；「可換一張」還在的時候照舊是換唱片
//   R5 看得到是誰的唱片：揭曉停住時兩張封面底下各有藝人、《專輯》（長的切成刪節號、》留著）；上一手那一列寫得出藝人；:2 教學框住結果框的金框也不壓到那兩行；打開一張時藝人先寫完、年份放不下才不寫；不壓到結果框、不出畫面、12px 以上
//   R9 撞牌的力道：
//     :0 用 __lab.force 造九種結果：撞上那一刻一定有 slam，照扣幾點分三級（輕／中／重：音量、停格、晃都一級比一級重）；比星贏＝低一點的 readHit、平手＝mirror、剋不動先「叩」一下彈回來；
//        上面小舞台等下面：他翻開才亮他那塊、撞上才飄 −N；他贏的時候沒有那串 chime；停住後約 250 ms「▼」才亮，亮之前點不算、亮了馬上點一定算
//     :1 打倒他：最重那一級，大章約畫面八成寬、不出畫面、不捲，章落定有 slam、連勝那顆 pop；輸了＝小的章、橘色不是紅色、沒有 chime
//     :2 開打＝黑條合起來一聲 slam；達人＝全黑兩行白字、一行一聲，不出舞台；減少動態＝沒有黑幕、只有聲音
//     :3 章的聲音：「他唬你！」scratch（在撞上之前）、「翻盤」ding、王牌翻 B 面 flip＋ding
//   R13 連續第 2 次平手起，客人在舞台上冒一句：不擋手、不用點、輪流講、同一場不重複、講完就不講；老闆的提示還在＝不冒；中間不平手就重數；舊規則（?v9=0）沒有
//   R15 懂的人會笑的那幾句（一趟各一次，記在 run.eggs）：
//     :0 《20 Jazz Funk Greats》、特價區贏了 5 星經典、兩邊同一位藝人、很吵的硬蕊（430×932 看得到櫃檯那隻貓躲起來再回來）；每種尺寸都一行寫完、在店景裡、不蓋到名牌；第二次不再講
//     :1 藏家出他那張 7 星、而且不是你序章選的
//     :2 不該講的時候：分出勝負那一手、特價區贏的不是 5 星經典、那張就是你序章選的、存檔裡 run.eggs 壞掉照樣能玩
//   R6 打開封面不會空白：大圖回 404、一直不回、斷線（CORS 失敗同一條路）、預抓好之後圖被瀏覽器收走（同網址再抓一次很慢／不回）——每一格都看得到圖
import { launch, newPage, SIZES, record, results, sleep, Q, jsClick, waitScreen, duelReady, seedRun, openTitle as openTitle0, tapAt, tapSay, prologueToDuel, waitStep } from './e2e-lib.mjs';
const openTitle = (p, q) => openTitle0(p, q).catch(() => openTitle0(p, q));   // 機器很忙時標題 8 秒還沒好：再開一次

const ONLY = (process.env.V12_ONLY || '').split(',').filter(Boolean), sizes = process.env.LAB_SIZES ? SIZES : [[390, 664], [375, 548], [430, 932], [360, 640], [393, 671]];
const SHOT = process.env.V12_SHOT || '';   // 給了資料夾就順便拍圖
const TIPS = ['tip_mirror', 'tip_bluff', 'tip_block', 'tip_ace', 'tip_rounds', 'tip_lastplay', 'tip_read', 'tip_half', 'tip_none', 'tip_hit', 'tip_apex', 'tip_apexMiss', 'tip_assistCut', 'tip_assistSeal', 'tip_gearDebuff', 'tip_fac', 'tip_rest', 'tip_v7hand', 'tip_v7hid', 'tip_v7back', 'tip_v7read', 'tip_v8tag', 'tip_v8sign', 'tip_enc'];
const SEEN = Object.assign({ night: true, apexPick: true, ace10: true, lineup: true, wear: true, aceSwap: true, counterSell: true, unlockHint: true, lotAll: true, lotHint: true, v7backs: true, encore: true, giftFirst: true, crowdIntro: true, expertIntro: true }, Object.fromEntries(TIPS.map(k => [k, true])));
const b = await launch();
const clearSay = async p => { for (let i = 0; i < 5; i++) if (!(await tapSay(p, '.ds-say.wait', 500))) break; };
const patch = (p, src) => p.evaluate(src => { const s = JSON.parse(localStorage.dipGameLab_v1); (new Function('s', 'E', 'C', src))(s, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, src);

// 種一趟、開打。o.route＝開頁面之前先掛的攔截；o.patch＝改存檔的程式；o.night＝到來客那頁之後跑的程式（改卡片的字）；o.q＝網址多帶的參數
const OLD15 = { v15: false };   // 大章只有舊的一趟才蓋（v15 的一趟直接到小結算：e2e-settle）
const mk = async (W, H, o = {}) => {
  const { ctx, page } = await newPage(b, W, H, Object.assign({ v9: o.v9 || '1' }, o.np || {})), q = Q(o.q || ''), errs = []; page.on('pageerror', e => errs.push(e.message));
  if (o.route) await o.route(page, ctx);
  await openTitle(page, q);
  await seedRun(page, Object.assign({ v7: '1', v9: o.v9 || '1', runNo: 2, ace: 'hall', seedKey: '20261105', pos: 4, hp: 40, maxHp: 40, atk: 1, def: 1, level: 3, autoNext: false, seen: Object.assign({}, SEEN, o.seen || {}) }, o.seed || {}));
  if (o.patch) await patch(page, o.patch);
  await openTitle(page, q); await jsClick(page, '[data-a=cont]'); await waitScreen(page, 'night', 20000); await sleep(700);
  if (o.stop) return { ctx, page, errs, q };
  if (o.night) await page.evaluate(src => (new Function('E', 'C', 'run', src))(window.DipLabEngine, window.DipLabContent, JSON.parse(localStorage.dipGameLab_v1).run), o.night);
  await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(o.q && /fast=1/.test(o.q) ? 500 : 1300); await clearSay(page);
  return { ctx, page, errs, q };
};
const ui = page => page.evaluate(() => window.DipLabContent.v9.duel.ui);
const shot = async (page, name) => { if (SHOT) await page.screenshot({ path: `${SHOT}/${name}.png` }); };

const S = {};
// ---------------- R6 ----------------
const BIG = /600x600bb|ab67616d0000b273|coverartarchive\.org\/.*front-500|coverartarchive\.org\/.*-500\.jpg/;
const pic = c => `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${c}"/><circle cx="300" cy="300" r="180" fill="#fff"/></svg>`;
// 外面的圖一律由這裡回（小圖藍、大圖橘），不連真的網路
const fakeCovers = mode => async page => {
  const n = page._big = new Map();
  await page.route(u => /^https:\/\//.test(u.href), async r => {
    const u = r.request().url(), ok = c => r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' }, body: pic(c) }).catch(() => {});
    if (r.request().resourceType() !== 'image') return r.abort().catch(() => {});
    if (!BIG.test(u)) return ok('#2255aa');
    const k = (n.get(u) || 0) + 1; n.set(u, k);
    if (mode === '404') return r.fulfill({ status: 404, body: 'no' }).catch(() => {});
    if (mode === 'hang' || (mode === 'gone' && k > 1)) return;
    if (mode === 'abort') return r.abort('failed').catch(() => {});
    return ok('#dd7711');
  });
};
// 打開第 i 張，一格一格看大封面有沒有圖（<img> 自己載好了，或底下墊的那張小圖載好了）
const watchOpen = async (page, i) => {
  await page.evaluate(() => {
    window.__f = []; const t0 = performance.now(), st = () => {
      const cv = document.querySelector('.dl .v9o .v9cv'), im = cv && cv.querySelector('.cv');
      if (cv) {
        const bg = im && (getComputedStyle(im).backgroundImage.match(/url\("(.*?)"\)/) || [])[1], small = bg && [...document.images].some(x => x.src === bg && x.complete && x.naturalWidth > 0);
        window.__f.push([Math.round(performance.now() - t0), !!im && ((im.tagName === 'IMG' && im.complete && im.naturalWidth > 0) || !!small || (im.tagName !== 'IMG' && !!im.textContent.trim())), im && im.tagName === 'IMG' ? im.src : '']);
      }
      if (performance.now() - t0 < 900) requestAnimationFrame(st);
    }; st();
  });
  await tapAt(page, `.dl .hand .tile[data-i="${i}"] .cvw`); await sleep(800);
  return page.evaluate(() => { const f = window.__f, bad = f.filter(x => !x[1]); return { n: f.length, blank: bad.length, last: f.length ? f[f.length - 1][2] : null }; });
};
S.R6 = ['404', 'hang', 'abort', 'gone'].map(mode => ['R6 ' + ({ 404: '回 404', hang: '一直不回', abort: '斷線', gone: '抓好之後被收走' })[mode], async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, { route: fakeCovers(mode) }), out = [];
  if (mode === 'gone') { const cdp = await ctx.newCDPSession(page); await page.waitForFunction(() => { const A = window.DipLabDuel.api(); return A.view().hand.every(c => !c || /600x600bb|b273|-500/.test(A.bigSrc(c)) || !/mzstatic|coverart|spotify|scdn/.test(c.coverUrl || '')); }, null, { timeout: 8000 }).catch(() => {}); for (let k = 0; k < 3; k++) await cdp.send('HeapProfiler.collectGarbage'); }
  for (const i of [0, 3]) { out.push(await watchOpen(page, i)); if (i === 3) await shot(page, `r6-${mode}-${W}x${H}`); await tapAt(page, '.dl .v9o .v9cv'); await sleep(380); }
  const again = [...page._big.values()].filter(k => k > 1).length, big = page._big.size, isBig = out.filter(x => BIG.test(x.last || '')).length;
  ok('打開兩張，每一格都看得到圖', out.every(x => x.n > 15 && x.blank === 0) && big > 0 && !errs.length, { out: out.map(x => [x.n, x.blank]), big, errs });
  if (mode === 'gone') ok('抓好的大圖留著：打開時不重抓、看到的是大圖', again === 0 && isBig === out.length, { again, isBig });
  else ok('大圖拿不到：停在小圖', isBig === 0, { isBig, last: out.map(x => (x.last || '').slice(-24)) });
  await ctx.close();
}]);

// ---------------- R10 ----------------
const big = page => page.evaluate(() => { const d = window.DipLabDuel.api().duel(); d.e.hp = d.e.max = 400; d.p.hp = d.p.max = 400; });   // 打不完：一場裡可以連出好幾手
const rects = page => page.evaluate(() => [...document.querySelectorAll('.dl .hand .tile')].map(t => { const r = t.getBoundingClientRect(); return { i: t.dataset.i, l: r.left, t: r.top, w: r.width, h: r.height }; }));
const throwI = async (page, i) => { await tapAt(page, `.dl .hand .tile[data-i="${i}"] .cvw`); await sleep(420); await tapAt(page, '.dl .v9o .v9go'); await page.waitForFunction(() => document.querySelector('.dl .callout.wait'), null, { timeout: 9000 }); await sleep(620); };
const choose = page => page.waitForFunction(() => { const A = window.DipLabDuel.api(); return !!A && !A.busy() && window.DipLabDuel.debug().phase === 'choose'; }, null, { timeout: 9000, polling: 'raf' });
const opened = page => page.evaluate(() => { const A = window.DipLabDuel.api(), g = window.DipLabDuel.debug(), o = document.querySelector('.dl .v9o'), v = A.view(); return { sel: g.sel ? g.sel.i : null, card: o && !o.hidden && o.querySelector('.v9cv') ? o.querySelector('.v9cv').dataset.card : null, hand: v.hand.map(c => c && c.id), n: v.n }; });
const midOf = (R, k) => { const a = R[k], z = R[k + 1], w = k < 4 && z ? Math.min(a.w, z.l - a.l) : a.w; return [a.l + w / 2, a.t + a.h * .62]; };
S.R10 = [['R10 換手中點', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H); await big(page); const out = []; let k = 0;
  const R = await rects(page);
  for (const [d, off] of [[0, 0], [130, 0], [250, 0], [370, 0], [480, 0], [330, -1], [700, 0]]) {   // off＝點隔壁那格
    const i = 1 + (k++ % 4), t = i + off; await throwI(page, i);
    await page.touchscreen.tap(W / 2, H * .5); await choose(page); if (d) await sleep(d);
    const [x, y] = midOf(R, t); await page.touchscreen.tap(x, y); await sleep(420);
    const a = await opened(page); out.push([d, i, t, a.sel, a.card === a.hand[t]]); if (d === 250) await shot(page, `r10-${W}x${H}`);
    if (a.sel != null) { await tapAt(page, '.dl .v9o .v9cv'); await sleep(420); }
  }
  ok('哪一刻點都打開手指下那一格現在的唱片', out.every(x => x[3] === x[2] && x[4]) && !errs.length, { out, errs }); await ctx.close();
}], ['R10 換手前那一下', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H); await big(page); const R = await rects(page), out = [];
  for (const [i, t, how] of [[2, 0, '看得到的小張'], [1, 4, '停好之後的位置']]) {
    await throwI(page, i); const sm = await rects(page); let pt;
    if (how === '看得到的小張') pt = midOf(sm.filter(r => r.w > 0), 0); else { const a = R[4]; pt = [a.l + a.w * .8, a.t + 12]; }   // 縮小的那排上緣再上去一點：現在是空的，停好之後是最右那張
    await page.touchscreen.tap(W / 2, H * .3); await sleep(90); const busy = await page.evaluate(() => window.DipLabDuel.api().busy()); await page.touchscreen.tap(pt[0], pt[1]);
    await choose(page); await sleep(520); const a = await opened(page); out.push([how, busy, t, a.sel, a.card === a.hand[t]]);
    if (a.sel != null) { await tapAt(page, '.dl .v9o .v9cv'); await sleep(420); }
  }
  ok('點掉結果框之後馬上點一張：那一下不會丟', out.every(x => x[1] && x[3] === x[2] && x[4]) && !errs.length, { out, errs });
  await throwI(page, 3); const c = await page.evaluate(() => { const r = document.querySelector('.dl .callout').getBoundingClientRect(); return [r.left + r.width * .5, r.bottom - 12]; });
  await page.touchscreen.tap(c[0], c[1]); await sleep(110); await page.touchscreen.tap(c[0] + 4, c[1] - 3); await choose(page); await sleep(700); const z = await opened(page);
  ok('連點兩下「點一下繼續」：不會自己翻開一張', z.sel == null, { sel: z.sel }); await ctx.close();
}]];

// ---------------- R5 ----------------
const heldNow = page => page.waitForFunction(() => document.querySelector('.dl .callout.wait'), null, { timeout: 12000 }).then(() => true, () => false);
const nameNow = page => page.evaluate(() => {
  const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, cut = e => e.scrollWidth - e.clientWidth, box = document.querySelector('.dl .callout'), rt = R(document.querySelector('.dl'));
  const one = sd => { const sl = document.querySelector('.dl .slot.' + sd), nm = sl.querySelector('.v9nm'); if (!nm) return { r: null }; const a = nm.querySelector('.nar'), b = nm.querySelector('.nal'), c = window.DipLabContent.cards[sl.dataset.card] || {};
    return { ar: a ? a.textContent : '', al: b ? b.textContent : '', want: [c.artist || '', c.album || ''], who: sl.querySelector('.who').firstChild.textContent + sl.querySelector('.who > span').textContent, r: nm && nm.offsetParent ? R(nm) : null, cv: [sl.getBoundingClientRect().left, sl.getBoundingClientRect().right, sl.getBoundingClientRect().bottom], over: a && b ? [cut(a), cut(b.querySelector('i'))] : null, fs: a ? Math.min(parseFloat(getComputedStyle(a).fontSize), parseFloat(getComputedStyle(b).fontSize)) : 0 }; };
  return { e: one('e'), p: one('p'), box: box && box.classList.contains('on') ? R(box) : null, root: rt, lp: [...document.querySelectorAll('.dl .lastplay .lp')].map(x => { const n = x.querySelector('.lpn'), r = R(n), o = R(x); return { t: n.textContent, id: x.dataset.card, over: cut(n), in: r[0] >= o[0] && r[2] <= o[2] && r[3] <= o[3] + 2.5, fs: parseFloat(getComputedStyle(n).fontSize) }; }), sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight] };
});
const okName = (got, want) => got === want || (got.endsWith('…') && got.length >= 4 && want.startsWith(got.slice(0, -1)));
const okAlb = (got, want) => got.startsWith('《') && got.endsWith('》') && okName(got.slice(1, -1), want);
const okSide = (x, root, box) => !!x.r && okName(x.ar, x.want[0]) && okAlb(x.al, x.want[1]) && /^[他你]・(經典|冷門|硬蕊) \d+$/.test(x.who) && x.over.every(v => v <= 0) && x.fs >= 12 && x.r[0] >= root[0] && x.r[2] <= root[2] && x.r[1] >= x.cv[2] - .5 && (!box || x.r[3] <= box[1] + .5);
S.R5 = [['R5 揭曉與上一手', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H); await big(page); const E0 = await page.evaluate(() => window.DipLabContent.cards);
  for (let h = 1; h <= 2; h++) {
    await throwI(page, h - 1); const hd = await heldNow(page); await sleep(500); const a = await nameNow(page); await shot(page, `r5-${W}x${H}-${h}`);
    ok(`第 ${h} 手停住：他那張、你那張底下都有藝人與專輯`, hd && okSide(a.e, a.root, a.box) && okSide(a.p, a.root, a.box) && a.sc[0] <= 0 && a.sc[1] <= 0, { e: [a.e.who, a.e.ar, a.e.al], p: [a.p.who, a.p.ar, a.p.al], box: a.box && Math.round(a.box[1]), r: a.e.r && Math.round(a.e.r[3]), over: [a.e.over, a.p.over] });
    await page.touchscreen.tap(W / 2, a.box[1] + 20); await choose(page); await sleep(900); const c = await nameNow(page);
    ok(`第 ${h + 1} 手開始：上一手那一列寫得出藝人`, c.lp.length === 2 && c.lp.every(x => { const w = E0[x.id], m = x.t.indexOf('《'), ar = m < 0 ? x.t : x.t.slice(0, m); return okName(ar, w.artist) && (m < 0 || okAlb(x.t.slice(m), w.album)) && x.over <= 0 && x.in && x.fs >= 12; }) && !c.e.r, { lp: c.lp.map(x => [x.t, x.over, x.in]) });
  }
  ok('沒有頁面錯誤', !errs.length, { errs }); await ctx.close();
}], ['R5 長名字與打開一張', async (W, H, ok) => {
  const LONG = ['Godspeed You! Black Emperor', 'Lift Your Skinny Fists Like Antennas to Heaven'], VU = ['The Velvet Underground', 'White Light/White Heat'];
  const { ctx, page, errs } = await mk(W, H, { night: `const A = ${JSON.stringify(LONG)}, B = ${JSON.stringify(VU)}; Object.values(C.cards).forEach(c => { const n = run.bag.includes(c.id) ? B : A; c.artist = n[0]; c.album = n[1]; c.year = 1968; });` }); await big(page);
  await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(450); const cap = await page.evaluate(() => { const s = document.querySelector('.dl .v9o .v9cap small'); return { t: s.textContent, over: s.scrollWidth - s.clientWidth }; });
  ok('打開一張：藝人整個寫得完', cap.t.startsWith(VU[0]) && cap.over <= 0 && (cap.t === VU[0] || cap.t === VU[0] + '・1968'), cap);
  await tapAt(page, '.dl .v9o .v9go'); await heldNow(page); await sleep(500); const a = await nameNow(page); await shot(page, `r5-long-${W}x${H}`);
  ok('長的切成刪節號、不出格', okSide(a.e, a.root, a.box) && okSide(a.p, a.root, a.box) && a.e.want[0] === LONG[0] && a.p.ar === VU[0], { e: [a.e.ar, a.e.al], p: [a.p.ar, a.p.al], over: [a.e.over, a.p.over] });
  await page.touchscreen.tap(W / 2, a.box[1] + 20); await choose(page); await sleep(900); const c = await nameNow(page); await shot(page, `r5-lp-${W}x${H}`);
  ok('上一手：長的也看得出是誰', c.lp.length === 2 && okName(c.lp[0].t.split('《')[0], LONG[0]) && c.lp[0].t.length >= 12 && c.lp.every(x => x.over <= 0 && x.in) && !errs.length, { lp: c.lp.map(x => x.t), errs }); await ctx.close();
}], ['R5 教學的金框', async (W, H, ok) => {
  // 教學照手指走到第 2 手：老闆講結果、金框框住結果框的時候，上面那兩行字（藝人、《專輯》）要整行看得到
  const { ctx, page } = await newPage(b, W, H, { v9: '1' }), errs = [], out = []; page.on('pageerror', e => errs.push(e.message));
  await openTitle(page, Q('&fast=1')); await jsClick(page, '[data-a=push]'); await prologueToDuel(page, 'tut', 'hall');
  await page.waitForFunction(() => window.DipLabDuel && window.DipLabDuel.api() && document.querySelector('.dl'), null, { timeout: 20000 });
  const steps = await page.evaluate(() => window.DipLabTut._core.stepsFor(window.DipLabContent, 'hall').filter(s => s.hand <= 2).map(s => [s.id, s.kind]));
  for (const [id, kind] of steps) {
    await waitStep(page, id, 20000); await sleep(200);
    const d = await page.evaluate(() => {
      const c = document.querySelector('.dl.v9rv .callout.on'), R = e => e.getBoundingClientRect(), cr = c && R(c), rg = [...document.querySelectorAll('.tut-ring')].filter(e => !e.hidden && e.offsetWidth).map(R).find(r => cr && r.top < cr.top && r.top > cr.top - 14 && r.bottom > cr.bottom);
      const nb = [...document.querySelectorAll('.dl.v9rv .slot .v9nm')].filter(e => e.offsetParent).map(e => { const x = document.createRange(); x.selectNodeContents(e); return x.getBoundingClientRect().bottom; });
      return { gap: rg && nb.length === 2 ? +(rg.top - 2 - Math.max(...nb)).toFixed(1) : null, pt: window.DipLabTut.debug().point };   // 2＝金框外面那一圈白
    });
    if (d.gap != null) { if (!out.length) await shot(page, `r5-tut-${W}x${H}`); out.push([id, d.gap]); }
    if (kind === 'say') await page.touchscreen.tap(W / 2, H - 30);
    else if (d.pt && d.pt !== 't:win') await tapAt(page, 'dt:' + d.pt);
    else { const i = await page.evaluate(() => { const w = document.querySelector('.dl .hand .v9w.win'); return w ? w.closest('.tile').dataset.i : 0; }); await tapAt(page, `.dl .hand .tile[data-i="${i}"] .cvw`); }   // 自己挑一張的那一步
  }
  ok('框住結果框的金框不壓到藝人、《專輯》那兩行', out.length >= 2 && out.every(x => x[1] >= 0) && !errs.length, { out, errs }); await ctx.close();
}]];

// ---------------- R14 ----------------
const fill = n => `const ids = Object.keys(C.cards).filter(k => !C.cards[k].tier && C.cards[k].coverUrl && !s.run.bag.includes(k)); let k = 7; while (s.run.bag.length < ${n}) { s.run.bag.push(ids[k % ids.length]); k += 37; } s.run.bag = s.run.bag.slice(0, ${n}); delete s.run.tableSwap;`;
const pk = page => page.evaluate(() => {
  const R = x => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, e = document.querySelector('.dl .v9bag'), A = window.DipLabDuel.api(), pl = document.querySelector('.dl .v9pl'), root = document.querySelector('.dl');
  const cut = e ? [...e.querySelectorAll('p,small,.tl,.more')].filter(x => x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().right > e.getBoundingClientRect().right).map(x => x.textContent) : [];
  const fs = e ? Math.min(...[...e.querySelectorAll('p,small,.tl b,.more')].map(x => parseFloat(getComputedStyle(x).fontSize))) : 0;
  return { on: !!e, box: e && R(e), rule: e && e.querySelector('p').textContent, ids: e ? [...e.querySelectorAll('.pk[data-card]')].map(x => x.dataset.card) : [], more: e && e.querySelector('.more') ? e.querySelector('.more').textContent : '', cut, fs, draw: A.duel().p.draw.map(c => c.id), role: pl && pl.getAttribute('role'), aria: pl && pl.getAttribute('aria-label'),
    hand: [...document.querySelectorAll('.dl .hand .tile')].map(R), pool: pl && R(pl), root: R(root), sel: (window.DipLabDuel.debug().sel || {}).i, n: A.view().n, sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight] };
});
const hitBox = (a, B) => a[0] < B[2] - .5 && a[2] > B[0] + .5 && a[1] < B[3] - .5 && a[3] > B[1] + .5;
S.R14 = [['R14 小卡', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H, { patch: fill(12) }), U = (await ui(page)).feel; const a0 = await pk(page), line = await page.evaluate(() => (window.__lab.run.cond ? window.DipLabContent.cond.ui.pack : null)) || U.packLine;   // 片況的一趟：第一行少了「不會用完」
  await tapAt(page, '.dl .v9pl'); await sleep(300); const a = await pk(page); await shot(page, `r14-${W}x${H}`);
  ok('點那一疊＝小卡：規則一句、背包裡每一張都有', a0.role === 'button' && !a0.on && a.on && a.rule === line && a.ids.length === a.draw.length && a.draw.length === 7 && new Set(a.ids).size === 7 && a.ids.every(id => a.draw.includes(id)), { role: a0.role, aria: a0.aria, n: a.ids.length, draw: a.draw.length, rule: a.rule });
  ok('整張在盤面裡、不蓋手牌與那一疊、字不切、12px 以上、不捲', a.box[0] >= a.root[0] && a.box[2] <= a.root[2] && a.box[1] >= a.root[1] && !a.hand.some(h => hitBox(a.box, h)) && !hitBox(a.box, a.pool) && !a.cut.length && a.fs >= 12 && a.sc[0] <= 0 && a.sc[1] <= 0, { box: a.box.map(Math.round), cut: a.cut, fs: a.fs, sc: a.sc });
  // 換一個抽牌順序，排法要一樣（看不出下一張是哪張）
  await page.keyboard.press('Escape'); await sleep(120); const esc = await pk(page); await page.evaluate(() => { window.DipLabDuel.api().duel().p.draw.reverse(); }); await tapAt(page, '.dl .v9pl'); await sleep(250); const r = await pk(page);
  ok('排法跟抽的順序無關；Esc 收得掉', !esc.on && r.on && JSON.stringify(r.ids) === JSON.stringify(a.ids) && r.draw[0] !== a.draw[0], { ids: r.ids.slice(0, 3) });
  await tapAt(page, '.dl .hand .tile[data-i="1"] .cvw'); await sleep(420); const o = await pk(page); ok('開著也不擋手：點手牌那一下照樣打開那張，小卡自己收', !o.on && o.sel === 1, { on: o.on, sel: o.sel });
  await tapAt(page, '.dl .v9o .v9cv'); await sleep(420); await tapAt(page, '.dl .v9pl'); await sleep(250); const on1 = (await pk(page)).on; await tapAt(page, '.dl .v9pl'); await sleep(200); const off1 = (await pk(page)).on;
  await tapAt(page, '.dl .v9pl'); await sleep(250); const on2 = (await pk(page)).on; await page.touchscreen.tap(W * .5, a.root[1] - 24); await sleep(250); const off2 = (await pk(page)).on; ok('再點那一疊＝收；點舞台＝收', on1 && !off1 && on2 && !off2, { on1, off1, on2, off2 });
  await tapAt(page, '.dl .v9pl'); await sleep(250); await tapAt(page, '.dl .v9bag .pk[data-k="0"]'); await sleep(900); const inf = await page.evaluate(() => { const m = document.querySelector('#cardInfoMask'); return { on: !!m && m.getBoundingClientRect().width > 0 && getComputedStyle(m).display !== 'none', t: m ? m.textContent.slice(0, 80) : '' }; }), nm = await page.evaluate(id => window.DipLabContent.cards[id].album, a.ids[0]);
  ok('點小封面＝那張的唱片資訊', inf.on && inf.t.includes(nm) && !errs.length, { inf, nm, errs }); await ctx.close();
}], ['R14 張數多寡與別的情況', async (W, H, ok) => {
  { const { ctx, page, errs } = await mk(W, H, { patch: fill(5) }), U = (await ui(page)).feel; await tapAt(page, '.dl .v9pl'); await sleep(300); const a = await pk(page); ok('背包空的：說清楚會直接回台上', a.on && a.rule === U.packEmpty && !a.ids.length && !a.draw.length && !errs.length, { rule: a.rule, errs }); await ctx.close(); }
  { const { ctx, page, errs } = await mk(W, H, { patch: fill(36) }); await tapAt(page, '.dl .v9pl'); await sleep(300); const a = await pk(page), m = +(a.more.match(/\d+/) || [0])[0]; ok('背包 31 張：放得下的都畫、剩幾張寫得對', a.on && a.ids.length + m === 31 && a.ids.length >= 11 && !a.hand.some(h => hitBox(a.box, h)) && a.box[1] >= a.root[1] && !a.cut.length && a.sc[1] <= 0 && !errs.length, { n: a.ids.length, more: a.more, box: a.box.map(Math.round), errs });
    await big(page); await tapAt(page, '.dl .hand .tile[data-i="2"] .cvw'); await sleep(420); await tapAt(page, '.dl .v9o .v9go'); await page.waitForFunction(() => document.querySelector('.dl .callout.wait'), null, { timeout: 9000 }); await sleep(620); const q = (await pk(page)).pool; await page.touchscreen.tap((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); await choose(page); await sleep(900); const z = await pk(page);
    await tapAt(page, '.dl .v9pl'); await sleep(250); const z2 = await pk(page); ok('停住等點的時候點那一疊＝繼續；第 2 手照樣點得開', !z.on && z.n === 2 && z2.on && !errs.length, { on: z.on, n: z.n, z2: z2.on, errs }); await ctx.close(); }
  { const { ctx, page, errs } = await mk(W, H, { patch: fill(14) + 's.run.handPlus = 2;' }), a0 = await pk(page); await page.touchscreen.tap((a0.pool[0] + a0.pool[2]) / 2, (a0.pool[1] + a0.pool[3]) / 2 - 2); await sleep(300); const a = await pk(page); ok('台上 7 張、那一疊縮成一小條：一樣點得開', a.hand.length >= 7 && a.on && !a.hand.some(h => hitBox(a.box, h)) && a.sc[1] <= 0 && !errs.length, { pool: a0.pool.map(Math.round), hand: a.hand.length, on: a.on, errs }); await ctx.close(); }
  { const { ctx, page, errs } = await mk(W, H, { patch: 's.run.tableSwap = 1;' }), w = await page.evaluate(() => window.DipLabEngine.weakOnTable(window.DipLabDuel.api().duel())); await tapAt(page, '.dl .v9pl'); await sleep(500); const a = await pk(page), sw = await page.evaluate(() => !!document.querySelector('.dl .v9o .v9sw')); ok('「可換一張」還在：照舊打開最弱那張、有換的鈕、不出小卡', !a.on && a.sel === w && sw && !errs.length, { on: a.on, sel: a.sel, w, sw, errs }); await ctx.close(); }
}]];

// ---------------- R9 ----------------
// 頁面裡錄一份時間軸：聲音／停格／晃（包住 DipLabFx）＋每一格看得到什麼（舞台上他那塊、舞台飄的扣分、他那張翻開沒、結果框、▼）
const rec9 = page => page.evaluate(() => {
  const F = window.DipLabFx, T = window.__t9 = { s: [], f: [] }, nm = x => (x && x.nodeType ? (x.id || String(x.className).split(' ')[0]) : x && typeof x === 'object' ? JSON.stringify(x) : x);
  for (const k of ['sfx', 'hitStop', 'shake']) { const o = F[k]; F[k] = function () { T.s.push([performance.now(), k, ...[...arguments].map(nm)]); return o.apply(F, arguments); }; }
  const see = e => !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const st = () => {
    const c = document.querySelector('.dl .callout'), l4 = c && c.querySelector('.l4'), es = document.querySelector('.dl .slot.e .v9st'), A = window.DipLabDuel.api();
    T.f.push({ t: performance.now(), bg: see(document.querySelector('.ds-badge.e')), fl: [...document.querySelectorAll('.ds-float')].map(x => [x.textContent, x.className]).filter(x => /^−/.test(x[0])), es: see(es) && es.getBoundingClientRect().width > 4, box: !!c && c.classList.contains('on'), dn: see(l4) && !!c && c.classList.contains('wait'), wait: !!(A && A.waiting()) });
    if (T.f.length > 4000) T.f.shift(); requestAnimationFrame(st);
  }; st();
});
const force = (page, o) => page.evaluate(o => window.__lab.force(o), o);
// 出第 i 張、停住那一刻馬上點一下（不算）、▼ 一亮馬上再點（一定算）；回這一手的時間軸（0＝撞上那一格）
const hand9 = async (page, i, o = {}) => {
  await tapAt(page, `.dl .hand .tile[data-i="${i}"] .cvw`); await sleep(420);
  await page.evaluate(() => { window.__t9.s.length = window.__t9.f.length = 0; }); await tapAt(page, '.dl .v9o .v9go');
  const g = await page.evaluate(async keep => {
    const A = window.DipLabDuel.api(), raf = () => new Promise(r => requestAnimationFrame(r)), t0 = performance.now(), dn = () => getComputedStyle(document.querySelector('.dl .callout .l4')).visibility !== 'hidden', tap = () => document.querySelector('.dl .dl-t').click();
    while (!A.waiting() && performance.now() - t0 < 9000) await raf();
    const at = performance.now(), dark = !dn(); if (!keep) tap(); await raf(); await raf(); const stay = A.waiting();
    while (!dn() && performance.now() - at < 1500) await raf();
    const lit = performance.now() - at; if (keep) return { at, dark, stay, lit };
    tap(); await raf(); return { at, dark, stay, lit, gone: !A.waiting() };
  }, !!o.keep);
  if (!o.keep) await choose(page); await sleep(o.keep ? 60 : 700);
  return page.evaluate(g => {
    const T = window.__t9, D = window.DipLabDuel.debug(), h = D.last, c = h.evs.find(e => e.t === 'clash'), hit = (T.f.find(x => x.box) || {}).t || 0, first = k => { const x = T.f.find(k); return x ? Math.round(x.t - hit) : null; }, S = T.s.map(x => [Math.round(x[0] - hit), ...x.slice(1)]);
    return Object.assign(g, { at: Math.round(g.at - hit), lit: Math.round(g.lit), c: { kind: c.kind, toE: c.toE | 0, toP: c.toP | 0, blocked: c.blocked || null }, rv: D.rv, hit9: D.hit9, big: h.ct.big || null, log: D.log.slice(-12), enc: h.evs.some(e => e.t === 'encore'),
      snd: S.filter(x => x[1] === 'sfx').map(x => [x[0], x[2] + (x[3] ? x[3] : '')]), stop: S.filter(x => x[1] === 'hitStop').map(x => [x[0], x[2]]), shake: S.filter(x => x[1] === 'shake').map(x => [x[0], x[2], +x[3]]),
      es: first(x => x.es), bg: first(x => x.bg), fl: first(x => x.fl.length), flt: (T.f.find(x => x.fl.length) || { fl: [] }).fl[0] || null });
  }, g);
};
const near = (a, b, k = 45) => a != null && Math.abs(a - b) <= k;
// 撞上那一刻的聲音（0＝看得到結果框的第一格；機器忙時那一格會晚幾十毫秒，所以往前多看一點）
const atHit = h => h.snd.filter(x => x[0] >= -140 && x[0] <= 60).map(x => x[1]), after = (h, n) => h.snd.filter(x => x[0] > 60 && x[1].startsWith(n)).length;
S.R9 = [['R9 三級與順序', async (W, H, ok) => {
  if (W !== sizes[0][0] || H !== sizes[0][1]) return;   // 聲音跟尺寸無關：只跑第一個尺寸
  const { ctx, page, errs } = await mk(W, H); await big(page); await rec9(page);
  const run = {}, L = [['輕', { kind: 'counter', toE: 1 }], ['中', { kind: 'counter', toE: 4 }], ['重', { kind: 'counter', toE: 7 }], ['比星贏', { kind: 'mirrorWin', toE: 2 }], ['被扣輕', { kind: 'countered', toP: 2 }], ['被扣中', { kind: 'countered', toP: 4 }], ['被扣重', { kind: 'mirrorLose', toP: 6 }], ['平手', { kind: 'tie' }], ['剋不動', { kind: 'mirrorLose', toP: 3, blocked: 'gap', by: 'p' }]];
  let k = 0; for (const [nm, o] of L) { await force(page, o); run[nm] = await hand9(page, k++ % 5); await force(page, null); }
  const q = nm => +((atHit(run[nm]).find(x => /^slam/.test(x)) || '').match(/"q":([\d.]+)/) || [])[1], V = Object.values(run), stop = nm => Math.max(0, ...run[nm].stop.map(x => x[1])), px = nm => Math.max(0, ...run[nm].shake.map(x => x[2]));
  ok('每一手撞上那一刻都有悶的一聲 slam，後面才是判定那一聲', V.every(h => /^slam/.test(atHit(h)[0] || '') && atHit(h).length === 2), Object.fromEntries(Object.entries(run).map(([n, h]) => [n, atHit(h)])));
  ok('一級比一級重：音量、停格、晃', q('輕') < q('中') && q('中') < q('重') && q('被扣輕') < q('被扣中') && q('被扣中') < q('被扣重') && stop('輕') === 0 && stop('被扣中') > 0 && stop('被扣中') < stop('重') && px('輕') === 0 && px('被扣中') > 0 && px('被扣中') < px('重') && run.輕.hit9.star < run.中.hit9.star && run.中.hit9.star < run.重.hit9.star,
    { q: Object.keys(run).map(n => q(n)), stop: Object.keys(run).map(n => stop(n)), px: Object.keys(run).map(n => px(n)) });
  const oct = nm => +((atHit(run[nm]).find(x => /^readHit/.test(x)) || '').match(/"oct":([\d.]+)/) || [])[1];
  ok('比星贏＝比剋中低的 readHit；平手＝mirror；連續剋中一次比一次高；你被扣＝hurt', oct('比星贏') < oct('輕') && oct('輕') < oct('中') && oct('中') < oct('重') && atHit(run.平手)[1] === 'mirror' && ['被扣輕', '被扣中', '被扣重'].every(n => /^hurt/.test(atHit(run[n])[1])), { oct: ['比星贏', '輕', '中', '重'].map(oct), tie: atHit(run.平手) });
  const bk = run.剋不動.snd.filter(x => x[0] < -200 && /slam|mirror/.test(x[1])); ok('剋不動：先輕輕撞一下彈回來，再比星那一下', bk.length === 2 && /slam\{"q":0\.3\}/.test(bk.map(x => x[1]).join()) && run.剋不動.rv.bump === 'block-p-e', { bk });
  ok('上面小舞台等下面：他翻開之後他那塊才亮，撞上那一刻才飄 −N', V.every(h => h.bg != null && h.es != null && h.bg >= h.es - 20 && h.bg < 0) && V.every(h => (h.c.toE || h.c.toP ? near(h.fl, 0) : h.fl == null)), Object.fromEntries(Object.entries(run).map(([n, h]) => [n, [h.es, h.bg, h.fl]])));
  ok('−N：扣他綠、扣你橘，扣多的字大', run.重.flt[0] === '−7' && /\bg\b.*\bxl\b/.test(run.重.flt[1]) && /\bor\b.*\blg\b/.test(run.被扣中.flt[1]) && !/lg|xl/.test(run.輕.flt[1]) && !V.some(h => h.flt && /\br\b/.test(h.flt[1])), Object.fromEntries(Object.entries(run).map(([n, h]) => [n, h.flt])));
  ok('那串 chime 只有你贏（或平手）才響；有人贏就有落針 needle', ['輕', '中', '重', '比星贏', '平手'].every(n => after(run[n], 'chime') === 1) && ['被扣輕', '被扣中', '被扣重', '剋不動'].every(n => after(run[n], 'chime') === 0) && V.every(h => after(h, 'needle') === (h.c.kind === 'tie' ? 0 : 1)), Object.fromEntries(Object.entries(run).map(([n, h]) => [n, h.snd.filter(x => x[0] > 60).map(x => x[1])])));
  ok('▼ 停住後約 250 ms 才亮；亮之前點不算、亮了那一格點一定算', V.every(h => h.dark && h.stay && h.gone && h.lit >= 200 && h.lit <= 400) && !errs.length, { lit: V.map(h => h.lit), stay: V.map(h => h.stay), gone: V.map(h => h.gone), errs });
  await ctx.close();
}], ['R9 打倒與大章', async (W, H, ok) => {
  const kost = page => page.evaluate(() => { const k = document.querySelector('.dl .kost'), r = k.getBoundingClientRect(), tp = k.querySelector('.tap'), rt = document.querySelector('.dl').getBoundingClientRect(); return { t: k.querySelector('b').textContent, w: r.width, l: r.left, r: r.right, top: r.top, b: r.bottom, rt: [rt.top, rt.bottom], xl: k.classList.contains('xl'), col: getComputedStyle(k).color, chip: (k.querySelector('.chip') || {}).textContent || '', tap: tp ? parseFloat(getComputedStyle(tp).fontSize) : 0, sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight], pose: null }; });
  const end = async page => { await page.waitForFunction(() => { const k = document.querySelector('.dl .kost.on.wait:not(.grd)'); return !!k; }, null, { timeout: 12000 }); await sleep(350); return kost(page); };
  { const { ctx, page, errs } = await mk(W, H, { seed: OLD15, patch: 's.run.streak = 3;' }); await rec9(page); await page.evaluate(() => { const d = window.DipLabDuel.api().duel(); d.e.hp = 4; }); await force(page, { kind: 'counter', toE: 3 }); // 扣 3 本來是「中」：打倒那一下一律最重
    await force(page, { kind: 'counter', toE: 4 }); const h = await hand9(page, 0, { keep: true }); await page.touchscreen.tap(W / 2, H * .5); const a = await end(page); await shot(page, `r9-ko-${W}x${H}`);
    const s = (await page.evaluate(() => window.__t9.s.filter(x => x[1] === 'sfx').map(x => x[2] + (x[3] || '')))), i = s.lastIndexOf('ko');
    ok('打倒他那一下最重', h.hit9.lv === 4 && h.hit9.stop > 90 && h.hit9.px > 5 && /^slam\{"q":1\}$/.test(atHit(h)[0]), { hit9: h.hit9, at: atHit(h) });
    ok('大章約八成寬、整個在盤面裡、不捲', a.xl && a.w / W >= .68 && a.w / W <= .9 && a.l >= 0 && a.r <= W && a.top >= a.rt[0] && a.b <= a.rt[1] && a.sc.every(v => v <= 0) && a.tap >= 12, { t: a.t, w: Math.round(a.w / W * 100), l: Math.round(a.l), r: Math.round(W - a.r), chip: a.chip, sc: a.sc });
    ok('章落定 slam、連勝那顆 pop', i >= 0 && s.slice(i).some(x => /^slam/.test(x)) && s.slice(i).some(x => /^pop\{"k":2\}/.test(x)) && /4/.test(a.chip) && !errs.length, { s: s.slice(i), chip: a.chip, errs }); await ctx.close(); }
  if (W === sizes[0][0] && H === sizes[0][1]) { const { ctx, page, errs } = await mk(W, H, { seed: OLD15 }); await rec9(page); await page.evaluate(() => { const d = window.DipLabDuel.api().duel(); d.p.hp = 2; }); await force(page, { kind: 'countered', toP: 2 }); const h = await hand9(page, 0, { keep: true }); await page.touchscreen.tap(W / 2, H * .5); const a = await end(page);
    const s = (await page.evaluate(() => window.__t9.s.filter(x => x[1] === 'sfx').map(x => x[2] + (x[3] || '')))); ok('你聲望歸零：也是重的那一級；章是小的、橘色；沒有 chime', h.hit9.lv === 3 && !a.xl && a.col === 'rgb(194, 87, 0)' && !s.some(x => /^chime/.test(x)) && !errs.length, { hit9: h.hit9, t: a.t, col: a.col, s, errs }); await ctx.close(); }
}], ['R9 開打與達人登場', async (W, H, ok) => {
  const go = async (pos, rm) => {
    const { ctx, page, errs } = await mk(W, H, { stop: true, seed: { pos } }); if (rm) await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => { const F = window.DipLabFx, o = F.sfx, T = window.__e9 = { s: [], c: [], ov: 0 }; F.sfx = (n, x) => { T.s.push(n + (x ? JSON.stringify(x) : '')); return o.call(F, n, x); };
      const st = () => { const v = document.querySelector('.enc2'), cd = v && v.querySelector('.cd'); if (v && v.querySelector('.b')) T.ov = 1; if (cd) { const h = v.getBoundingClientRect(), g = document.createRange(), x = [...cd.children].filter(b => b.classList.contains('on')).map(b => { g.selectNodeContents(b); const r = g.getBoundingClientRect(), q = b.getAnimations().some(a => a.playState === 'running'); return [b.textContent, q ? null : [r.left - h.left, h.right - r.right, r.top - h.top, h.bottom - r.bottom].map(Math.round)]; }); T.c = x; } if (!window.DipLabDuel.api() || window.DipLabDuel.api().busy() || v) requestAnimationFrame(st); else T.end = 1; }; st(); });
    await jsClick(page, '[data-a=go]'); await duelReady(page, 30000); await sleep(500);
    const r = await page.evaluate(() => Object.assign({ nm: window.DipLabDuel.api().duel().e.name, sc: document.documentElement.scrollWidth - innerWidth }, window.__e9)); r.s = r.s.slice(r.s.indexOf('bell')); r.errs = errs; await ctx.close(); return r;
  };
  const a = await go(4), inn = x => x[1] && x[1].every(v => v >= 6);
  ok('達人：全黑兩行「達人」＋名字，一行一聲、第二聲重；字都在舞台裡', a.c.length === 2 && a.c[0][0] === '達人' && a.c[1][0] === a.nm && a.c.every(inn) && a.s[0] === 'bell' && a.s[1] === 'slam{"q":0.8}' && a.s[2] === 'slam{"q":1}' && a.sc <= 0 && !a.errs.length, a);
  if (W !== sizes[0][0] || H !== sizes[0][1]) return;
  const n = await go(2); ok('一般客人：黑條合起來一聲 slam，沒有那兩行字', !n.c.length && n.ov && n.s[0] === 'bell' && n.s[1] === 'slam{"q":0.6}' && !n.s.slice(2).some(x => /^slam/.test(x)), n);
  const r = await go(4, true); ok('減少動態：沒有黑幕、沒有字，聲音照樣有', !r.c.length && !r.ov && r.s[0] === 'bell' && r.s[1] === 'slam{"q":0.6}' && !r.errs.length, r);
}], ['R9 章的聲音', async (W, H, ok) => {
  if (W !== sizes[0][0] || H !== sizes[0][1]) return;
  { const { ctx, page, errs } = await mk(W, H); await big(page); await rec9(page); const out = [];
    for (let k = 0; k < 4; k++) { // 前兩手他換掉（說的跟出的不一樣）、後兩手照說的出
      const lie = k < 2; await page.evaluate(lie => { const d = window.DipLabDuel.api().duel(), h = window.DipLabDuel.api().view().hint, o = []; d.e.hand.forEach((c, i) => ['c', 'o', 'h'].forEach(a => { if ((c[a] | 0) > 0 && (a !== h.attr) === lie) o.push({ i, attr: a }); })); if (o.length) window.__lab.duelLab.setNext(o[0]); }, lie);
      const h = await hand9(page, k); out.push([lie, h.rv.stamp, h.snd.filter(x => x[1] === 'scratch').map(x => x[0])]); }
    ok('「他唬你！」蓋下來刮一聲，在撞上之前；沒唬就沒有', out.every(x => (x[1] ? x[2].length === 1 && x[2][0] < -150 : !x[2].length)) && out.filter(x => x[0]).every(x => x[1]) && !errs.length, { out, errs }); await ctx.close(); }
  { const { ctx, page, errs } = await mk(W, H); await rec9(page); await page.evaluate(() => { const d = window.DipLabDuel.api().duel(); d.e.max = 40; d.e.hp = 30; d.p.max = 40; d.p.hp = 20; window.DipLabDuel.rerender(); }); await force(page, { kind: 'counter', toE: 20 }); const h = await hand9(page, 0);
    ok('「翻盤」落下叮一聲', h.big === '翻盤' && h.snd.filter(x => x[1] === 'ding' && x[0] > 100 && x[0] < 420).length === 1 && !errs.length, { big: h.big, s: h.snd, errs }); await ctx.close(); }
  { const { ctx, page, errs } = await mk(W, H); await rec9(page); await page.evaluate(() => { const d = window.DipLabDuel.api().duel(); d.e.max = 40; d.e.hp = 40; d.p.max = 40; d.p.hp = 36; window.DipLabDuel.rerender(); }); await force(page, { kind: 'counter', toE: 9 }); const h = await hand9(page, 0);
    ok('只差一點點（九成對十成）剋中＝不蓋「翻盤」', !h.big && !h.snd.some(x => x[1] === 'ding') && !errs.length, { big: h.big, s: h.snd, errs }); await ctx.close(); }   // v12 主線：落後兩成以上才算
  { const { ctx, page, errs } = await mk(W, H); await big(page); await rec9(page); await page.evaluate(() => { const d = window.DipLabDuel.api().duel(); d.p.hp = 200; }); const used = await page.evaluate(async () => { const A = window.DipLabDuel.api(), r = await A.apex(false); return { r, enc: A.duel().p.enc || null, at: A.duel().stats.apexAt || null }; }); await sleep(1500); await duelReady(page, 15000);
    await force(page, { kind: 'counter', toE: 3, caught: true }); const h = await hand9(page, 0); const s = h.snd.filter(x => x[0] > 100).map(x => x[1]);
    ok('王牌翻到 B 面：翻一下、叮一聲', h.enc && s.indexOf('flip') >= 0 && s.indexOf('ding') > s.indexOf('flip') && !errs.length, { used, enc: h.enc, s: h.snd, errs }); await ctx.close(); }
}]];

// ---------------- R13、R15 ----------------
const FEEL = page => page.evaluate(() => Object.assign({ tgId: window.DipLabContent.v9EggTg }, window.DipLabContent.v9.duel.ui.feel));
const quip = page => page.evaluate(() => {
  const g = window.DipLabDuel.debug(), B = [...document.querySelectorAll('.ds-say.v9q')], b = B[0], r = b && b.getBoundingClientRect(), hs = document.querySelector('.ds-overlay').getBoundingClientRect(), see = e => getComputedStyle(e).display !== 'none';
  const tags = [...document.querySelectorAll('.ds-overlay .ds-tag')].filter(see), over = (x, y) => x.left < y.right - 1 && x.right > y.left + 1 && x.top < y.bottom - 1 && x.bottom > y.top + 1;
  return { q: g.quip, n: B.length, t: b ? b.textContent : null, owner: !!b && b.classList.contains('owner'), wait: !!b && b.classList.contains('wait'), pe: b && getComputedStyle(b).pointerEvents, fs: b ? parseFloat(getComputedStyle(b).fontSize) : 0, h: r ? Math.round(r.height) : 0,
    in: !!r && r.left >= hs.left && r.right <= hs.right && r.top >= hs.top && r.bottom <= hs.bottom, tag: r ? tags.filter(x => over(x.getBoundingClientRect(), r)).length : 0, tags: tags.map(x => x.textContent), eggs: (JSON.parse(localStorage.dipGameLab_v1).run || {}).eggs || null, sc: [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight] };
});
// 兩邊這一手各是哪張（改手上第 0 張的資料）、他照哪一種出、結果是什麼；真手指出第 0 張，停住後等這一句冒出來（最多 1.2 秒）
const hand13 = async (page, o = {}) => {
  await page.evaluate(o => {
    const d = window.DipLabDuel.api().duel(), K = window.DipLabContent.cards, put = (h, id, x) => { const c = id && K[id]; if (c) Object.assign(h, { id, artist: c.artist, album: c.album, coverUrl: c.coverUrl, year: c.year, c: c.c, o: c.o, h: c.h }); if (x) Object.assign(h, { c: 0, o: 0, h: 0 }, x); };
    if (o.p) put(d.p.hand[0], o.p[0], o.p[1]); if (o.e) put(d.e.hand[0], o.e[0], o.e[1]); window.DipLabDuel.rerender(); if (o.at) window.__lab.duelLab.setNext({ i: 0, attr: o.at }); window.__lab.force(o.f || null);
  }, o);
  await tapAt(page, '.dl .hand .tile[data-i="0"] .cvw'); await sleep(420); const before = await quip(page);
  await tapAt(page, '.dl .v9o .v9go'); await sleep(60); const gone = await quip(page); await heldNow(page);
  await page.waitForFunction(() => window.DipLabDuel.debug().quip, null, { timeout: 1200, polling: 'raf' }).catch(() => {}); await sleep(220);
  const at = await quip(page), c = await page.evaluate(() => { const e = window.DipLabDuel.debug().last.evs.find(x => x.t === 'clash'); return [e.kind, e.toE | 0, e.toP | 0, e.pCard.id, e.pAttr, e.pStar, e.eCard.id, e.eAttr, e.eStar]; });
  if (o.keep) return { before, gone, at, c };
  await page.touchscreen.tap(o.x || 60, o.y || 330); const went = await page.waitForFunction(() => !window.DipLabDuel.api().waiting(), null, { timeout: 700 }).then(() => true, () => false);   // ▼ 亮了：點一下就走，泡泡不擋
  await choose(page); await sleep(250); return { before, gone, at, c, went, next: await quip(page) };
};
const okQ = (x, k, id) => !!x.q && x.q.k === k && x.q.id === id && x.n === 1 && !x.wait && x.pe === 'none' && x.fs >= 12 && x.h > 0 && x.h <= 30 && x.in && !x.tag && x.owner === (id === 'o') && x.sc.every(v => v <= 0);
const only13 = "s.run.eggs = { tg: 1, cat: 1, same: 1, sale: 1, boss: 1 };";   // 別的彩蛋都算講過（他那副牌裡真的有《20 Jazz Funk Greats》跟很吵的硬蕊）
S.R13 = [['R13 連續平手', async (W, H, ok) => {
  const T = { kind: 'tie' }, first = W === sizes[0][0] && H === sizes[0][1], R = [];
  const { ctx, page, errs } = await mk(W, H, { patch: only13 + (first ? '' : ' s.run.eggs.tieN = 3;') }), F = await FEEL(page); await big(page);   // 其他尺寸從最長那句開始講：也要一行寫完
  for (let k = 0; k < (first ? 7 : 3); k++) R.push(await hand13(page, { f: T, p: [null, { o: 3 }] })); await shot(page, `r13-${W}x${H}`);
  ok('第 1 次平手不講，第 2 次起客人講一句：一行寫完、不擋手、點一下照樣走', R.every(h => h.c[0] === 'tie' && h.went) && !R[0].at.q && okQ(R[1].at, 'tie', 'f') && okQ(R[2].at, 'tie', 'f'), R.slice(0, 3).map(h => [h.c[0], h.at.q, h.at.h, h.at.in, h.at.tag, h.went]));
  ok('留到你出下一張才收；講的時候收他的名牌、收了掛回去', !!R[1].next.q && !!R[2].before.q && !R[2].gone.q && R[2].gone.n === 0 && R[1].at.tags.length === 1 && R[0].at.tags.length === 2 && !errs.length, { next: R[1].next.q, before: R[2].before.q, gone: R[2].gone.q, tags: [R[0].at.tags, R[1].at.tags], errs });
  if (first) {
    const said = R.map(h => h.at.q && h.at.q.t), n = F.tie.length;
    ok(`同一場 ${n} 句都不一樣、都是名單裡的、講完就不講`, said.slice(1, 1 + n).every(t => F.tie.includes(t)) && new Set(said.slice(1, 1 + n)).size === n && said.slice(1 + n).every(t => !t), said);
    const x = await hand13(page, { f: { kind: 'counter', toE: 2 }, p: [null, { o: 3 }] }); ok('不是平手＝沒有那一句', x.c[0] === 'counter' && !x.at.q, [x.c, x.at.q]);
  }
  await ctx.close();
  if (first) {
    { const { ctx, page, errs } = await mk(W, H, { seed: { runNo: 3 }, patch: only13 }), F = await FEEL(page); await big(page); const a = await hand13(page, { f: T, p: [null, { o: 3 }] }), b = await hand13(page, { f: { kind: 'counter', toE: 1 }, p: [null, { o: 3 }] }), c = await hand13(page, { f: T, p: [null, { o: 3 }] }); ok('中間不平手就重數', ![a, b, c].some(h => h.at.q), [a, b, c].map(h => [h.c[0], h.at.q]));
      const id = await page.evaluate(() => window.DipLabDuel.api().duel().e.hand[0].id), at = await page.evaluate(() => ['c', 'o', 'h'].find(a => (window.DipLabDuel.api().duel().e.hand[0][a] | 0) > 0)); const s = await hand13(page, { f: T, p: [id], e: [id], at }); ok('兩邊真的出同一張唱片：講的是那一句', s.c[3] === s.c[6] && s.at.q && s.at.q.t === F.tieSame && !errs.length, [s.c, s.at.q, errs]); await ctx.close(); }
    { const { ctx, page } = await mk(W, H, { seen: { tip_rounds: false }, patch: only13 }); await big(page); await hand13(page, { f: T, p: [null, { o: 3 }] }); await page.evaluate(() => window.DipLabTut.hintHook('tip_rounds', [document.querySelector('#top .tt small')])); await sleep(500); const tip = await page.evaluate(() => window.DipLabTut.debug().tip);
      const r = await hand13(page, { f: T, p: [null, { o: 3 }], keep: true }), tip2 = await page.evaluate(() => { const d = window.DipLabTut.debug(); return d.tip || d.tipQ[0] || null; }); ok('老闆的提示還在＝這一手不冒', !!tip && (tip2 ? !r.at.q : true), { tip, tip2, q: r.at.q }); await ctx.close(); }
    { const { ctx, page, errs } = await mk(W, H, { v9: '0' }); await big(page); let any = 0; for (let k = 0; k < 3; k++) { await force(page, T); await page.evaluate(() => { const A = window.DipLabDuel.api(), c = A.view().hand[0]; A.play({ i: 0, attr: ['c', 'o', 'h'].find(a => (c[a] | 0) > 0) }); }); await page.waitForFunction(() => window.DipLabDuel.api().waiting(), null, { timeout: 6000 }).catch(() => {}); await sleep(900); any += await page.evaluate(() => document.querySelectorAll('.ds-say.v9q').length + (window.DipLabDuel.debug().quip ? 1 : 0)); await page.touchscreen.tap(195, 330); await choose(page); await sleep(200); }
      const kinds = await page.evaluate(() => window.DipLabDuel.debug().hands.map(h => (h.evs.find(e => e.t === 'clash') || {}).kind)); ok('舊規則（?v9=0）沒有這一段', !any && kinds.join() === 'tie,tie,tie' && !errs.length, { any, kinds, errs }); await ctx.close(); }
  }
}]];
const loud = { f: { kind: 'counter', toE: 2 }, p: [null, { h: 5 }] }, C5 = o => Object.assign({ f: { kind: 'counter', toE: 3 }, e: [null, { c: 5 }], at: 'c' }, o);
S.R15 = [['R15 那幾句', async (W, H, ok) => {
  const { ctx, page, errs } = await mk(W, H), F = await FEEL(page), B = await page.evaluate(() => window.DipLabContent.bargain.pool), first = W === sizes[0][0] && H === sizes[0][1]; await big(page);
  const cat = async () => W < 430 ? null : (await page.screenshot({ clip: { x: 392, y: 108, width: 26, height: 30 } })).toString('base64');
  const tg = await hand13(page, { p: [F.tgId], f: { kind: 'counter', toE: 2 } }); await shot(page, `r15-tg-${W}x${H}`); ok('翻出那張：老闆講，一行寫完', tg.c[3] === F.tgId && okQ(tg.at, 'tg', 'o') && tg.at.t === F.tg && tg.went && tg.at.eggs.tg === 1, [tg.c, tg.at]);
  const sale = await hand13(page, C5({ p: [B[0]] })); ok('特價區的唱片贏了他 5 星的經典：老闆講', okQ(sale.at, 'sale', 'o') && sale.at.t === F.sale && sale.went, [sale.c, sale.at]);
  ok('老闆那句收了：客人、你兩邊的名牌都掛回來', tg.at.q && !tg.at.tags.length && sale.before.q && !sale.gone.q && sale.gone.tags.length === 2, { 講的時候: tg.at.tags, 收了: sale.gone.tags });   // v12 主線：開場那句點掉過之後，客人的名牌就掛不回來
  const rs = await page.evaluate(() => { const K = window.DipLabContent.cards; return Object.keys(K).filter(k => K[k].artist === 'Radiohead' && !K[k].tier).slice(0, 2); });
  const same = await hand13(page, { p: [rs[0], { c: 3 }], e: [rs[1], { o: 3 }], at: 'o', f: { kind: 'countered', toP: 2 } }); await shot(page, `r15-same-${W}x${H}`); ok('兩邊同一位藝人：客人講（一行寫得下才帶名字）', okQ(same.at, 'same', 'f') && (same.at.t === F.sameLong || same.at.t === F.same.replace('{a}', ' Radiohead')) && same.went, [same.c, same.at]);
  await sleep(300); const c0 = await cat(), lo = await hand13(page, Object.assign({ keep: true }, loud)), c1 = await cat(); await sleep(3300); const c2 = await cat(); await shot(page, `r15-cat-${W}x${H}`);
  ok('翻開硬蕊 5 星：老闆講貓', lo.c[4] === 'h' && okQ(lo.at, 'cat', 'o') && lo.at.t === F.cat, [lo.c, lo.at]);
  if (c0) ok('櫃檯那隻貓躲起來、過一會兒回來', c0 !== c1 && c0 === c2, { hid: c0 !== c1, back: c0 === c2 });
  await page.touchscreen.tap(60, 330); await choose(page); await sleep(200);
  if (first) { const again = [await hand13(page, { p: [F.tgId], f: { kind: 'counter', toE: 2 } }), await hand13(page, C5({ p: [B[1]] })), await hand13(page, loud)]; ok('一趟各一次：再來一次不講；記在存檔裡', !again.some(h => h.at.q) && ['tg', 'sale', 'same', 'cat'].every(k => again[2].at.eggs[k] === 1), [again.map(h => h.at.q), again[2].at.eggs]); }
  ok('沒有錯誤', !errs.length, errs); await ctx.close();
}], ['R15 藏家那張', async (W, H, ok) => {
  // 序章選的都是經典流那張。mine＝三派都解鎖、這一趟玩冷門流，藏家帶的正好是你當初選的那張
  const go = async mine => {
    const { ctx, page, errs } = await mk(W, H, { stop: true, seed: mine ? { pos: 10, ace: 'pearl', ownAces: ['hall', 'pearl', 'heresy'] } : { pos: 10, ownAces: ['hall'] }, patch: "s.shelf[C.aces.hall].src = 'start';" + (mine ? "s.run.bossAce = 'hall'; s.run.bossCard = C.aces.hall; s.run.unlock = { tiers: ['hall', 'pearl', 'heresy'], start: 'hall', apex: Object.values(C.aces) };" : '') });
    await jsClick(page, '[data-a=go]'); for (let i = 0; i < 60; i++) { const r = await page.evaluate(() => { if (window.DipLabDuel.api()) return 1; const b = document.querySelector('.lb-dqopt.key'); if (b) { b.click(); return 2; } return 0; }); if (r === 1) break; if (!r) await page.touchscreen.tap(W / 2, H * .84); await sleep(450); }
    await duelReady(page, 30000); await sleep(1500); await clearSay(page); await big(page);
    const x = await page.evaluate(() => { const d = window.DipLabDuel.api().duel(), top = c => ['c', 'o', 'h'].find(a => (c[a] | 0) >= 7), i = d.e.hand.findIndex(top); if (i !== 0) { const L = i > 0 ? d.e.hand : d.e.pile, j = i > 0 ? i : L.findIndex(top), t = d.e.hand[0]; d.e.hand[0] = L[j]; L[j] = t; } return { id: d.e.hand[0].id, at: top(d.e.hand[0]), boss: !!d.e.boss, ace: window.__lab.run.bossCard, hall: window.DipLabContent.aces.hall }; });
    const h = await hand13(page, { at: x.at, f: { kind: 'mirrorLose', toP: 3 } }); await shot(page, `r15-boss-${mine ? 'mine' : 'new'}-${W}x${H}`); await ctx.close(); return Object.assign(x, h, { errs });
  };
  const a = await go(false), F = 'boss'; ok('他出那張 7 星、不是你序章選的：藏家講', a.boss && a.id === a.ace && okQ(a.at, F, 'f') && a.at.q.t === a.at.t && a.at.eggs.boss === 1 && !a.errs.length, { id: a.id, c: a.c, at: a.at, errs: a.errs });
  if (W === sizes[0][0] && H === sizes[0][1]) { const b = await go(true); ok('那張就是你序章選的＝不講', b.boss && b.id === b.hall && !b.at.q && !(b.at.eggs || {}).boss && !b.errs.length, { id: b.id, c: b.c, q: b.at.q, errs: b.errs }); }
}], ['R15 不該講的時候', async (W, H, ok) => {
  if (W !== sizes[0][0] || H !== sizes[0][1]) return;
  { const { ctx, page, errs } = await mk(W, H, { patch: "s.run.eggs = 'x';" }), F = await FEEL(page); await big(page); const B = await page.evaluate(() => window.DipLabContent.bargain.pool);
    const c = await hand13(page, { p: [F.tgId], f: { kind: 'counter', toE: 1 } }); ok('存檔裡那一欄壞掉：照樣講、照樣記', okQ(c.at, 'tg', 'o') && c.at.eggs && c.at.eggs.tg === 1 && !errs.length, [c.at.q, c.at.eggs, errs]);
    const a = await hand13(page, C5({ p: [B[0]], e: [null, { c: 4 }] })), d = await hand13(page, { p: [B[0]], e: [null, { o: 5 }], at: 'o', f: { kind: 'counter', toE: 3 } }); ok('特價區贏的不是 5 星經典＝不講', a.c[8] === 4 && d.c[7] === 'o' && !a.at.q && !d.at.q, [a.c, d.c, a.at.q, d.at.q]); await ctx.close(); }
  { const { ctx, page, errs } = await mk(W, H), F = await FEEL(page); await page.evaluate(() => { window.DipLabDuel.api().duel().e.hp = 1; }); const h = await hand13(page, { p: [F.tgId], f: { kind: 'counter', toE: 3 }, keep: true }); ok('分出勝負那一手不冒，也不算講過', h.c[1] > 0 && !h.at.q && !(h.at.eggs || {}).tg && !errs.length, [h.c, h.at.q, h.at.eggs, errs]); await ctx.close(); }
}]];

for (const [W, H] of sizes) {
  const sz = W + 'x' + H, jobs = Object.keys(S).flatMap(k => S[k].filter((_, i) => !ONLY.length || ONLY.includes(k) || ONLY.includes(k + ':' + i)));
  await Promise.all(Array.from({ length: +(process.env.V12_P || 3) }, async () => { while (jobs.length) { const [nm, fn] = jobs.shift(); const ok = (t, c, d) => record(nm, sz, !!c, t + '　' + JSON.stringify(d == null ? '' : d).slice(0, 700)); try { await fn(W, H, ok); } catch (e) { ok('例外', false, String(e.stack || e).slice(0, 500)); } } }));
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} PASS`); process.exit(bad.length ? 1 : 0);
