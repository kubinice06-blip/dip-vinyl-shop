// tests/e2e-want.mjs — v15「打贏他，你要哪一樣？」兩顆鈕＋「剛洗好」的樣子（規格 dev/v15/SPEC.md §1、§2.1）
// 跑法：LAB_BASE=http://127.0.0.1:8790 node tests/e2e-want.mjs（預設五種手機；LAB_SIZES 換尺寸、W_ONLY=1,2 挑項目）。一次一頁，單支一個尺寸約 3 分鐘。
//   1  來客畫面十種情況（一般、委託可接、買到了、達人配件兩種、全部洗好、多給 $1,000、藏家、第一趟第 1 位…）：兩顆（或一顆）都看得到「開打」、圖一樣一種、字不切、不捲、不互蓋、字 ≥12 px；
//      店景跟「同一份存檔、沒有 v15」比，最多矮 10 px
//   2  最擠：委託＋名字兩行＋帶 7 星＋盆栽水滴＋老闆提示泡泡同時在：一樣不捲、不蓋到
//   3  真手指點左邊、點右邊＝講好那一樣、直接開打、對決頂欄一顆小籤寫同一樣（不溢出；「全部洗好」也是）
//   4  點客人、點唱盤台＝照左邊那樣直接開打；鍵盤 Enter 按右邊那顆＝右邊那一樣；自動玩、?fast=1 都開得了打
//   5  只有一顆的：第一趟第 1 位「老闆免費幫你洗一張」、傳說藏家（木箱、他那張；他那張已經有了＝不寫、圖也換木箱）；點了開打
//   6  說情後先回店裡：一顆「再打一次：…」＋「講好的還在：…」（全部洗好、他手上那張的片名），不能改；藏家那一場也一樣
//   7  擋法照舊：委託買到了還沒決定＝先開委託、不開打、還沒講好；切磋的熟客在等＝照常先請他改天再開打；還在逛市集＝沒有這兩顆
//   8  舊的一趟（沒有 run.v15；?v9=0 也是）：沒有兩顆鈕、沒有小籤、沒有黑底貼紙，「下一位」照舊、開得了打
//   9  達人的配件：小籤寫條件與進度（別被剋｜連剋 1/3）→ 做到「到手」、做不到「沒了」（灰的）；第 1 手、出過一手（頂欄最擠）＝「第幾手」一定完整，放不下先收「再贏 N 位破紀錄」
//   10 台上「剛洗好」：黑底白字、露出來的那一條裡是完整的（三個字，或擠到只剩「洗好」）、不蓋「剋他／被剋」；色帶上的星數＝引擎（已經多 1）；白光一張只掃一次
//   11 打開那張：「NM+ 剛洗好，多 1 星」、星數跟台上一樣；唱片資訊同一個星數、寫「剛洗好，第一次播多 1 星」
//   12 出掉它：結果框多一行「剛洗好，多 1 星」（剛好差那 1 星＝「就靠剛洗好那 1 星」）、帳加得起來；換手後那張換回原本的星數、普通貼紙；打到一半重新整理也一樣；這場紀錄看得到那一行
//   13 第一次有剛洗好的上台：老闆那一句（等點、一手一則）、圈那顆貼紙；看過就不再出
//   14 背包頁：那張的貼紙是「剛洗好」、星數寫原本的；唱片資訊同一套
//   15 洗片頁：免費的寫清楚是誰請的（老闆欠的｜洗碟機｜兩樣）；洗好那格換成黑底貼紙、老闆那一張用掉；規則頁那一節看得到「剛洗好」那句、不捲
//   16 洗片頁「全部洗好」：開頁就全部勾好（洗不動的也在）、寫老闆全部幫你洗好、鈕寫免費；洗完一張都沒有雜音、錢沒動、那一次用掉；洗之前洗不動的那張：唱片資訊不寫「洗不動了」、領獎頁小字接「找老闆洗」，洗完才寫
//   17 領獎頁「收這張」之後同一個地方再點一下＝還在來客畫面、不會直接開打；停一下再點照常開打
//   18 背包那一格：沒有快壞的、有有雜音的＝寫「雜音 N 張」；有快壞的照舊
//   19 第一趟第 1 位：老闆的三句提示都不壓到「打贏他，老闆免費幫你洗一張」
import { launch, newPage, record, results, sleep, Q, SEED, jsClick, waitScreen, duelReady, seedRun, openTitle as ot, tapReady, tapAt, tapHot } from './e2e-lib.mjs';
const ONLY = (process.env.W_ONLY || '').split(',').filter(Boolean), want = n => !ONLY.length || ONLY.includes(String(n));
const SIZES = (process.env.LAB_SIZES || '390x664,375x548,430x932,360x640,393x671').split(',').filter(Boolean).map(s => s.split('x').map(Number));
const openTitle = (p, q) => ot(p, q).catch(() => ot(p, q)), J = JSON.stringify, C = (p, f, a) => p.evaluate(f, a);
const b = await launch(); let SZ = ''; const rec = (n, ok, d) => record(n, SZ, !!ok, typeof d === 'string' ? d : J(d));
// 老闆在來客畫面那幾句都算看過（要測的自己關掉）
const SEEN = { v8blind: true, v8ask: true, unlockHint: true, counterSell: true, aceSwap: true, lotHint: true, lotAll: true, lotTold: true, bossSay: true, night: true, plantFirst: true, swapHint: true, regHint: true, zhouHint: true, today: true, fastTip: true, encore: true, v7backs: true, hpLow: true, mkMoons: true, lineup: true, wear: true };
async function open(W, H, o = {}, extra = '', v9 = '1') {
  const { ctx, page } = await newPage(b, W, H, { v9, dpr: 1 }); page.setDefaultTimeout(20000);
  await openTitle(page, Q(extra));
  await seedRun(page, Object.assign({ v7: '1', v9, ace: 'hall', runNo: 2, autoNext: false, seedKey: SEED, pos: 4, money: 3000 }, o, { seen: Object.assign({}, SEEN, o.seen || {}) }));
  await C(page, src => { const s = JSON.parse(localStorage.dipGameLab_v1), r = s.run; if (src) (new Function('s', 'r', 'E', 'C', src))(s, r, window.DipLabEngine, window.DipLabContent); localStorage.dipGameLab_v1 = JSON.stringify(s); }, o.patch || '');
  await openTitle(page, Q(extra)); if (!o.noCont) await jsClick(page, '[data-a=cont]'); return { ctx, page };
}
const until = (p, f, a, ms = 8000) => p.waitForFunction(f, a, { timeout: ms, polling: 60 }).then(() => true, () => false);
const errs = p => (p._errors || []).slice(0, 3);
// 種這一位的兩樣（u、q 要帶，不然讀檔時引擎會重抽）；委託：可接｜買到了
const WANT = (l, r, x = {}) => `r.want15 = Object.assign({ pos: r.pos, l: ${J(l)}, r: ${J(r)}, pick: null, u: [], q: [null, null] }, ${J(x)});`;
const ASK = got => `r.round = E.roundOf(r.pos); if (r.ask) { r.ask.round = r.round; r.ask.state = '${got ? 'got' : 'open'}'; ${got ? 'r.ask.paid = 800;' : ''} }`, NOASK = 'delete r.ask;';
const OLD = 'delete r.v15; delete r.want15; if (r.cond) delete r.cond.k.v15;';
const HIS = `r.want15 = { pos: r.pos, l: { k: 'his', id: E.wantHis ? E.wantHis(r, C) || r.bag[0] : r.bag[0] }, r: { k: 'crate' }, pick: null, u: [], q: [null, null] };`;
const CASES = {
  more: { pos: 2, patch: NOASK + WANT({ k: 'more' }, { k: 'wash' }), n: ['多翻一張', '免費洗一張'] },
  his: { pos: 3, patch: HIS + ASK(), n: [null, '木箱多一張'] },
  fresh: { pos: 4, money: 900, patch: WANT({ k: 'fresh' }, { k: 'cash' }) + ASK(), n: ['三張都全新', '多給 $500'] },
  got: { pos: 4, patch: WANT({ k: 'fresh' }, { k: 'cash' }) + ASK(true), n: ['三張都全新', '多給 $500'] },
  tag: { pos: 9, patch: WANT({ k: 'tag' }, { k: 'gear', c: 'clean' }), n: ['有一張帶籤', null] },
  all: { pos: 7, patch: NOASK + WANT({ k: 'more' }, { k: 'wash', all: 1 }), n: ['多翻一張', '全部洗好'] },
  cash: { pos: 8, patch: ASK() + WANT({ k: 'same', a: 'o' }, { k: 'cash' }), n: ['三張都冷門', '多給 $1,000'] },
  same: { pos: 14, patch: WANT({ k: 'same', a: 'h' }, { k: 'gear', c: 'chain' }), n: ['三張都硬蕊', null] },
  boss: { pos: 5, one: true }, boss2: { pos: 5, one: true }, first: { pos: 1, money: 1500, patch: WANT(null, { k: 'wash' }, { one: 1 }), one: true }
};
const night = async page => { await waitScreen(page, 'night'); await until(page, () => document.querySelector('.lb-night') && !document.querySelector('.lb-night .arming'), null, 5000); await sleep(1100); };
const toDuel = async page => { await until(page, () => window.__lab.screen() === 'duel', null, 15000); return duelReady(page, 30000); };
// 開場白還掛著＝點掉（老闆的提示要等舞台上沒有人在講話）
const clearSay = page => C(page, () => { [...document.querySelectorAll('.ds-say')].forEach(x => x.click()); });
// 來客畫面最下面那一塊的樣子
//   cut：差不到 1 px 也會出「…」，整數的 scrollWidth 看不出來 → 不換行的那幾塊量真的字寬
const nightGeo = page => C(page, () => {
  const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const P = document.querySelector('#panel'), N = document.querySelector('.lb-night'), go = [...document.querySelectorAll('.lb-night [data-a=go]')], st = document.querySelector('#stage');
  const box = [...N.querySelectorAll('.nh, .nrow, .wt-q, .wt-h .v8ask, .wt-hint, [data-a=go]')].filter(vis).filter(e => !e.matches('.wt-hint') || e.textContent), hit = [];
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) { const a = R(box[i]), c = R(box[j]); if (box[i].contains(box[j]) || box[j].contains(box[i])) continue; if (a.l < c.r - 1 && a.r > c.l + 1 && a.t < c.b - 1 && a.b > c.t + 1) hit.push(box[i].className + '×' + box[j].className); }
  const tx = [...N.querySelectorAll('.wt15 b, .wt15 small, .wt15 i, .wt15 .tx, .wt-q, .nc .nm')].filter(vis), bag = document.querySelector('button.bag[data-a=bag]');
  return { stage: st ? Math.round(R(st).h) : 0, scroll: P.scrollHeight - P.clientHeight, docY: document.documentElement.scrollHeight - innerHeight, docX: document.documentElement.scrollWidth - innerWidth, hit,
    cut: [...new Set(tx.concat([...N.querySelectorAll('.wt15 .v8ask, .wt15 .v8ask *')].filter(vis)))].filter(e => !e.children.length || e.matches('.wt-x b, .wt-q')).filter(e => { const s = getComputedStyle(e); if (s.display === 'inline' || !e.textContent.trim()) return false; if (e.scrollWidth > e.clientWidth + 1) return true; if (!/nowrap|pre$/.test(s.whiteSpace)) return false;
      const g = document.createRange(), n = k => parseFloat(s[k]) || 0; g.selectNodeContents(e); return g.getBoundingClientRect().width > e.getBoundingClientRect().width - n('paddingLeft') - n('paddingRight') - n('borderLeftWidth') - n('borderRightWidth') + .02; }).map(e => e.textContent), small: tx.filter(e => parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent),
    go: go.map(e => ({ w: e.dataset.want, tut: e.dataset.tut || '', t: (e.querySelector('.wt-x b') || e).textContent, s: (e.querySelector('small') || {}).textContent || '', i: (e.querySelector('i') || {}).textContent || '', pic: (e.querySelector('.wt-p') || {}).className || '', h: Math.round(R(e).h), in: R(e).b <= innerHeight + 1 && R(e).l >= 0 && R(e).r <= innerWidth })),
    q: (N.querySelector('.wt-q') || {}).textContent || '', bagT: bag ? Math.round(R(bag).t) : 0, wt: !!document.querySelector('.wt15'), goB: Math.max(...go.map(e => R(e).b)) };
});
const geoOk = g => g.scroll <= 1 && g.docY <= 1 && g.docX <= 1 && !g.hit.length && !g.cut.length && !g.small.length && g.go.every(x => x.in) && (!g.bagT || g.goB <= g.bagT + 1);
const W15 = page => C(page, () => { const w = window.__lab.run.want15; return w ? { pick: w.pick, f: w.f || 0, l: w.l && w.l.k, r: w.r && w.r.k } : null; });
const chip = page => C(page, () => { const e = document.querySelector('.wt-chip'), t = document.querySelector('.lb-top, #top'); if (!e) return null; const r = e.getBoundingClientRect(), hit = [...t.querySelectorAll('button, .tt')].filter(x => !x.contains(e) && !e.contains(x)).some(x => { const q = x.getBoundingClientRect(); return q.width && q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1; }); return { t: e.textContent, c: e.className.replace('wt-chip', '').trim(), hit, over: t.scrollWidth - t.clientWidth, fs: parseFloat(getComputedStyle(e).fontSize) }; });
// 種「剛洗好」：背包前幾張裡挑 k 張
const FRESH = (n = 2) => `r.bag.forEach((id, i) => { const e = r.cond.c[id]; e.h = 5; if (i < ${n}) { e.w = 1; e.f = 1; } });`;
const tiles = page => C(page, () => {
  const D = window.__lab.run.duel, H = D.p.hand, all = [...document.querySelectorAll('.dl .hand .tile')].filter(t => t.dataset.i !== 'ace');
  return all.map((t, k) => {
    const c = H[+t.dataset.i], s = t.querySelector('.cnd'), r = s && s.getBoundingClientRect(), x = t.querySelector('.v7c'), nt = all[k + 1], lim = nt ? nt.getBoundingClientRect().left : innerWidth, words = [...t.querySelectorAll('.v9w')].map(w => w.getBoundingClientRect());
    const at = (x.textContent.match(/經典|冷門|硬蕊/) || [''])[0], A = { 經典: 'c', 冷門: 'o', 硬蕊: 'h' }[at], cs = s && getComputedStyle(s);
    return { id: c.id, fx: !!(c.cnd && c.cnd.fx), fd: !!(c.cnd && c.cnd.fd), g: c.cnd && c.cnd.g, t: s && [...s.childNodes].filter(n => n.nodeType === 3 || getComputedStyle(n).display !== 'none').map(n => n.textContent).join(''), fr: !!s && s.classList.contains('fr'), vis: s && getComputedStyle(s).visibility, bg: cs && cs.backgroundColor, col: cs && cs.color, fs: cs && parseFloat(cs.fontSize),
      whole: s ? r.right <= lim + 1.2 && r.left >= t.getBoundingClientRect().left - 1 : null, onWord: s ? words.some(w => w.left < r.right - 1 && w.right > r.left + 1 && w.top < r.bottom - 1 && w.bottom > r.top + 1) : null, star: +((x.querySelector('.n') || {}).textContent || '').replace(/\D/g, ''), eng: A ? c[A] : null, base: c.cnd && c.cnd.fx && A ? c.cnd.fx[A] : null };
  });
});
const openTile = async (page, i) => { await C(page, i => document.querySelector(`.dl .hand .tile[data-i="${i}"] .cvw`).click(), i); return until(page, () => !!document.querySelector('.dl.v9open .v9go'), null, 4000); };
const play = async page => { await sleep(500); await C(page, () => document.querySelector('.dl.v9open .v9go').click()); const ok = await until(page, () => { const c = document.querySelector('.dl .callout'); return !!c && c.classList.contains('on') && c.offsetHeight > 0; }, null, 15000); await sleep(600); return ok; };
const nextHand = async (page, W, H) => { for (let k = 0; k < 14; k++) { if (await C(page, () => { const d = document.querySelector('.dl'); return !d || d.dataset.phase === 'choose' || d.dataset.phase === 'over'; })) break; await page.touchscreen.tap(W / 2, H * .72); await sleep(450); } await sleep(700); };

for (const [W, H] of SIZES) {
  SZ = `${W}x${H}`;
  // ---------------------------------------------------------------- 1 十種情況
  if (want(1)) for (const k of Object.keys(CASES)) {
    const c = CASES[k]; let ctx, page;
    try {
      ({ ctx, page } = await open(W, H, c)); await night(page); const g = await nightGeo(page), e = errs(page); await ctx.close();
      ({ ctx, page } = await open(W, H, Object.assign({}, c, { patch: (c.patch || '') + OLD }), '&v15=0')); await night(page); const o = await nightGeo(page);
      const two = !c.one, pics = new Set(g.go.map(x => x.pic)).size === g.go.length, names = !c.n || c.n.every((n, i) => !n || g.go[i].t === n);
      const ok = g.wt && !o.wt && g.go.length === (two ? 2 : 1) && g.go[0].tut === 'night-next' && (!two || (g.go[0].w === '0' && g.go[1].w === '1' && !g.go[1].tut && g.go.every(x => /開打/.test(x.i) && x.t && x.s))) && g.go.every(x => /wt-p/.test(x.pic)) && pics && names && geoOk(g) && g.stage >= o.stage - 10 && !e.length;
      rec(1, ok, ok ? `${k}：${g.go.map(x => x.t).join('｜')}；店景 ${g.stage}（沒有 v15 ${o.stage}）、不捲、不蓋、不切` : { k, g, old: o.stage, e });
    } catch (x) { rec(1, false, k + ' ' + x.message.slice(0, 200)); } finally { await ctx.close().catch(() => {}); }
  }
  // ---------------------------------------------------------------- 2 最擠
  if (want(2)) { const { ctx, page } = await open(W, H, { pos: 4, money: 900, patch: ASK() + WANT({ k: 'fresh' }, { k: 'cash' }) + 's.plant = null;', seen: { counterSell: false, plantFirst: false } }); try {
    await night(page);
    await C(page, () => { const L = window.__lab; if (L.plant && L.plant.on()) { L.plant.set({ thirsty: 1 }); } const S = window.DipLabStage && L.stage; if (S && S.say) S.say('o', '洗好先上台，第一次播多 1 星。', { tone: 'owner', ms: 9000 }); });
    await sleep(700); const g = await nightGeo(page), say = await C(page, () => { const P = document.querySelector('#panel').getBoundingClientRect(); return [...document.querySelectorAll('.ds-say')].filter(e => e.offsetWidth).map(e => { const r = e.getBoundingClientRect(); return Math.round(P.top - r.bottom); }); });
    const two = await C(page, () => [...document.querySelectorAll('.lb-night .nc .nm')].some(e => e.offsetHeight > 24)), b7 = await C(page, () => /帶 7 星/.test(document.querySelector('.lb-night').innerText));
    rec(2, geoOk(g) && g.go.length === 2 && say.length > 0 && say.every(x => x >= 0) && two && b7 && !errs(page).length, { stage: g.stage, scroll: g.scroll, hit: g.hit, cut: g.cut, say, two, b7, q: g.q, e: errs(page) });
  } catch (x) { rec(2, false, x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 3 真手指
  if (want(3)) for (const [i, K3] of [[0, CASES.more], [1, CASES.more], [1, CASES.all]]) { const { ctx, page } = await open(W, H, K3); try {
    await night(page); const t0 = Date.now(), tap = await tapReady(page, `.wt-b[data-want="${i}"]`), on = await until(page, i => { const e = document.querySelector(`.wt-b[data-want="${i}"]`); return !!e && e.classList.contains('on'); }, i, 1500), d = await toDuel(page), w = await W15(page), c = await chip(page);
    rec(3, tap && on && d && w.pick === i && c && c.t === K3.n[i] && !c.hit && c.over <= 1 && c.fs >= 12 && !errs(page).length, { i, tap, on, d, w, chip: c, ms: Date.now() - t0, e: errs(page) });
  } catch (x) { rec(3, false, i + ' ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 4 其他開打的路
  if (want(4)) for (const how of ['唱盤台', '客人', '鍵盤', '自動', 'fast']) { const { ctx, page } = await open(W, H, CASES.more, how === 'fast' ? '&fast=1' : ''); try {
    await night(page); await sleep(900); let t = null, exp = 0; await clearSay(page); await sleep(700);   // 遊戲規定：剛點掉老闆那句的 0.45 秒內，點唱盤台不算開打（ui.js oSayOffAt）；以前等 400，剛好踩線、看運氣（2026-12-26）
    if (how === '唱盤台') { t = await tapHot(page, h => h.action === 'duel'); t = t && t.id; }
    else if (how === '客人') {   // 真的點在他身上（站在唱盤台左邊那位；點到的是店景那塊畫布、不是泡泡）
      const p = await C(page, () => { const st = window.__lab.stage, q = st.pos('f'), hb = st.host.getBoundingClientRect(), c = q && st.cssOf(q.x, q.y - 14); if (!c) return null; const x = hb.left + (c.x != null ? c.x : c[0]), y = hb.top + (c.y != null ? c.y : c[1]); return { x, y, on: document.elementFromPoint(x, y) === st.shop.canvas }; });
      if (p && p.on) { await sleep(2500); await page.touchscreen.tap(p.x, p.y); t = Math.round(p.x) + ',' + Math.round(p.y); } else t = null; if (!t) rec(4, false, { 客人: p });
    }
    else if (how === '鍵盤') { exp = 1; await page.focus('.wt-b[data-want="1"]'); await page.keyboard.press('Enter'); t = 'Enter'; }
    else if (how === '自動') { await C(page, () => { window.__lab.autoplay('novice', { until: 'duelEnd', animated: true }); }); t = 'autoplay'; }
    else { await jsClick(page, '.wt-b'); t = 'click'; }
    const d = await until(page, () => window.__lab.screen() === 'duel' || (window.__lab.run.want15 || {}).f === 1, null, 15000), w = await W15(page);
    rec(4, !!t && d && w && w.pick === exp && !errs(page).length, `${how}（${t}）：${J(w)} ${errs(page)}`);
  } catch (x) { rec(4, false, how + ' ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 5 只有一顆
  if (want(5)) for (const k of ['first', 'boss', 'boss2']) { const { ctx, page } = await open(W, H, CASES[k]); try {
    await night(page); if (k === 'boss2') { await C(page, () => { window.__lab.own([window.__lab.run.bossCard], 'boss'); window.__lab.go('night'); }); await sleep(600); await night(page); }   // 他那張王牌已經有了
    const g = await nightGeo(page), tap = await tapReady(page, '.wt-one'), d = await until(page, () => window.__lab.screen() !== 'night', null, 12000);
    await until(page, () => (window.__lab.run.want15 || {}).f === 1 || !!window.__lab.run.duel, null, 20000); const w = await W15(page);
    const ok = k === 'first' ? /老闆免費幫你洗一張/.test(g.q) && w.pick === 1 : /木箱/.test(g.q) && w.pick == null && (k === 'boss' ? /三張挑一張.*他的《/.test(g.go[0].s) && /k-his/.test(g.go[0].pic) : /三張挑一張/.test(g.go[0].s) && !/他的《|《/.test(g.go[0].s) && /k-crate/.test(g.go[0].pic));
    rec(5, g.go.length === 1 && /^下一位：/.test(g.go[0].t) && /▸/.test(g.go[0].t) && ok && tap && d && !errs(page).length, { k, q: g.q, b: g.go[0].t, s: g.go[0].s, 圖: g.go[0].pic, w, e: errs(page) });
  } catch (x) { rec(5, false, k + ' ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 6 說情後先回店裡
  if (want(6)) for (const [p, K6] of [[4, 'cash'], [5, ''], [7, 'all'], [3, 'his']]) { const { ctx, page } = await open(W, H, { pos: p, patch: (K6 === 'cash' ? WANT({ k: 'more' }, { k: 'cash' }, { pick: 1, f: 1 }) : K6 === 'all' ? NOASK + WANT({ k: 'more' }, { k: 'wash', all: 1 }, { pick: 1, f: 1 }) : K6 === 'his' ? NOASK + HIS + 'r.want15.pick = 0; r.want15.f = 1;' : '') + 'r.again = { pos: r.pos, id: r.order[r.idx], seed: 777 };' }); try {
    await night(page); const g = await nightGeo(page), bad = await C(page, () => { const L = window.__lab, x = window.DipLabEngine.choose(JSON.parse(JSON.stringify(L.run)), window.DipLabContent, { type: 'want', i: 0 }); return x && x.error; });
    const tap = await tapReady(page, '[data-a=go]'), d = await toDuel(page), w = await W15(page), c = await chip(page);
    rec(6, g.go.length === 1 && /^再打一次：/.test(g.go[0].t) && geoOk(g) && (K6 === 'cash' ? g.go[0].s === '講好的還在：多給 $500' && w.pick === 1 && c.t === '多給 $500' : K6 === 'all' ? g.go[0].s === '講好的還在：全部洗好' && w.pick === 1 && c.t === '全部洗好' : K6 === 'his' ? /^講好的還在：《.+》?$/.test(g.go[0].s) && !/他手上/.test(g.go[0].s) && w.pick === 0 && c.t === '他手上這張' : /三張挑一張/.test(g.go[0].s) && !c) && tap && d && !errs(page).length, { p, b: g.go[0], bad, w, c, geo: [g.scroll, g.hit, g.cut], e: errs(page) });
  } catch (x) { rec(6, false, p + ' ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 7 擋法照舊
  if (want(7)) {
    { const { ctx, page } = await open(W, H, CASES.got); try {
      await night(page); await tapReady(page, '.wt-b[data-want="1"]'); await sleep(1500);
      const s = await C(page, () => ({ scr: window.__lab.screen(), ask: !!document.querySelector('.ec-drawer, .lb-sheet.ask, .v8pop, .ec-ask'), st: window.__lab.run.ask.state, duel: !!window.__lab.run.duel, going: !!window.__lab.going() })), w = await W15(page);
      rec(7, s.scr === 'night' && s.ask && !s.duel && !s.going && w.pick == null && !w.f, { 委託買到了: s, w });
    } catch (x) { rec(7, false, '委託 ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
    { const { ctx, page } = await open(W, H, CASES.more, '&crowd=1&enc=force'); try {
      await night(page); const e0 = await until(page, () => { const e = window.__lab.crowd.enc(); return !!e && e.pending === 'offer' && !!e.ui && e.ui.phase === 'roam'; }, null, 25000); await sleep(1200);
      const g = await nightGeo(page), tap = await tapReady(page, '.wt-b[data-want="1"]'), d = await until(page, () => window.__lab.screen() === 'duel', null, 25000), w = await W15(page), sp = await C(page, () => window.DipLabEngine.encPending(window.__lab.run));
      rec(7, e0 && g.go.length === 2 && tap && d && w.pick === 1 && sp !== 'offer' && !errs(page).length, { 切磋在等: e0, d, w, sp, e: errs(page) });
    } catch (x) { rec(7, false, '切磋 ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  }
  // ---------------------------------------------------------------- 8 舊的一趟
  if (want(8)) for (const v of ['v15:false', '?v15=0', '?v9=0', '刪掉 run.v15']) { const { ctx, page } = await open(W, H, { pos: 4, v15: v === 'v15:false' ? false : undefined, patch: v === '刪掉 run.v15' || v === '?v15=0' ? OLD : '' }, v === '?v15=0' ? '&v15=0' : '', v === '?v9=0' ? '0' : '1'); try {
    await night(page); const g = await nightGeo(page), has = () => C(page, () => document.querySelectorAll('.wt15, .wt-chip, .cnd.fr, [data-want], .lb-night.wt').length), n1 = await has(), run = await C(page, () => !!window.__lab.run.v15);
    const go = await tapReady(page, '[data-a=go]'), d = await until(page, () => window.__lab.screen() !== 'night', null, 12000); await until(page, () => window.__lab.screen() === 'duel', null, 15000); await sleep(1200); const n2 = await has(), wt = await W15(page);
    rec(8, !run && !n1 && !n2 && !wt && g.go.length === 1 && /^下一位/.test(await C(page, () => '下一位')) && go && d && !errs(page).length, { v, run, n1, n2, wt, go: g.go.length, e: errs(page) });
  } catch (x) { rec(8, false, v + ' ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 9 達人的配件
  if (want(9)) for (const c of ['clean', 'chain']) { const { ctx, page } = await open(W, H, { pos: 9, runNo: 3, patch: NOASK + 'r.farBefore = 10;' + WANT({ k: 'more' }, { k: 'gear', c }) }); try {
    await night(page); await tapReady(page, '.wt-b[data-want="1"]'); const d = await toDuel(page), c0 = await chip(page);
    const hand = () => C(page, () => { const T = document.querySelector('.lb-top'), vis = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none', L = [...T.querySelectorAll('.tt small')].filter(vis), cut = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right - e.getBoundingClientRect().right > .01; }, k = L.find(e => /第 \d+ 手/.test(e.textContent)), rk = L.find(e => /破紀錄/.test(e.textContent)); return { t: k ? k.textContent : '', cut: L.filter(cut).map(e => e.textContent), rec: rk ? rk.textContent : '' }; }), h1 = await hand();
    // 出一手：「紀錄」也出來了，頂欄最擠（第幾位、第幾手、破紀錄、小籤、紀錄）：每一段都完整、不切半個字
    await clearSay(page); await sleep(600); await openTile(page, 0); await play(page); await nextHand(page, W, H);
    const top = await C(page, () => { const T = document.querySelector('.lb-top'), tt = T.querySelector('.tt'), v = [...tt.querySelectorAll('small')].filter(e => e.offsetWidth || getComputedStyle(e).display !== 'none'); return { over: tt.scrollWidth - tt.clientWidth, cut: v.filter(e => e.scrollWidth > e.clientWidth + 1 && !(tt.querySelector('.rec') || { offsetWidth: 0 }).offsetWidth).map(e => e.textContent), t: v.map(e => e.textContent), rc: !!T.querySelector('[data-a=recap]:not([hidden])'), chip: T.querySelector('.wt-chip').textContent }; }), h2 = await hand();
    // 照引擎的算法種這一場的紀錄（wantGot 只看 duel.log），叫畫面照著更新；重新整理再看一次
    const set = L => C(page, L => { const D = window.__lab.run.duel; D.log = L.map((k, i) => Object.assign({ n: i + 1, kind: k, pAttr: 'c', eAttr: 'h', pStar: 5, eStar: 3, toE: k === 'counter' ? 5 : 0, toP: k === 'countered' ? 3 : 0 })); window.DipLabWant.chipSync(document.querySelector('.wt-chip'), D, window.__lab.run); return window.DipLabEngine.wantGot(D, window.__lab.run); }, L);
    const a = await set(c === 'clean' ? ['counter'] : ['counter']), c1 = await chip(page), z = await set(c === 'clean' ? ['counter', 'countered'] : ['counter', 'counter', 'counter']), c2 = await chip(page);
    const ok = c === 'clean' ? /別被剋$/.test(c0.t) && c1.t === c0.t && /沒了$/.test(c2.t) && c2.c === 'no' : /連剋 0\/3$/.test(c0.t) && /連剋 1\/3$/.test(c1.t) && /到手$/.test(c2.t) && c2.c === 'ok';
    rec(9, d && ok && /第 1 手/.test(h1.t) && /第 2 手/.test(h2.t) && !h1.cut.length && !h2.cut.length && top.over <= 1 && !top.cut.length && top.rc && /別被剋|連剋|沒了/.test(top.chip) && [c0, c1, c2].every(x => !x.hit && x.over <= 1) && !errs(page).length, { c, h1, h2, top, c0: c0.t, c1: c1.t, c2, a, z, e: errs(page) });
  } catch (x) { rec(9, false, c + ' ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 10–12 台上的「剛洗好」
  if (want(10)) for (const plus of [0, 2]) { const { ctx, page } = await open(W, H, { pos: 3, patch: NOASK + WANT({ k: 'more' }, { k: 'wash' }) + FRESH(3) + (plus ? `r.handPlus = ${plus};` : '') }); try {
    await C(page, () => { const A = Element.prototype.animate; window.__sh = []; Element.prototype.animate = function () { if (this.classList && this.classList.contains('sh')) window.__sh.push(this.closest('.tile').dataset.card); return A.apply(this, arguments); }; });
    await night(page); await jsClick(page, '[data-a=go]'); await toDuel(page); await clearSay(page); await sleep(1500); const T = await tiles(page), F = T.filter(x => x.fx), sh = await C(page, () => window.__sh.slice());
    const re = await C(page, () => { window.dispatchEvent(new Event('resize')); return 1; }); await sleep(900); const sh2 = await C(page, () => window.__sh.length);
    const ok = F.length === 3 && T.slice(0, 3).every(x => x.fx) && F.every(x => x.fr && x.vis === 'visible' && (x.t === '剛洗好' || (plus && x.t === '洗好')) && x.whole && !x.onWord && x.fs >= 12 && x.bg === 'rgb(17, 17, 17)' && x.col === 'rgb(255, 255, 255)' && x.star === x.eng && x.eng === Math.min(7, x.base + 1)) && T.filter(x => !x.fx).every(x => !x.fr && x.t === x.g);
    rec(10, ok && sh.length === 3 && new Set(sh).size === 3 && sh2 === 3 && !errs(page).length, ok ? `台上 ${T.length} 張、剛洗好 ${F.length} 張（${F[0].t}）：完整、不蓋詞、星數 ${F.map(x => x.base + '→' + x.star)}；白光 ${sh.length} 次、重畫後 ${sh2} 次` : { F, sh, sh2, e: errs(page) });
  } catch (x) { rec(10, false, x.message.slice(0, 200)); } finally { await ctx.close(); } }
  if (want(11) || want(12)) { const { ctx, page } = await open(W, H, { pos: 3, patch: NOASK + WANT({ k: 'more' }, { k: 'wash' }) + FRESH(2) }); try {
    await night(page); await jsClick(page, '[data-a=go]'); await toDuel(page); await clearSay(page); await sleep(900); const T = await tiles(page), t = T[0];
    const op = await openTile(page, 0); await sleep(500); const o = await C(page, () => { const c = document.querySelector('.v9cv .gf.cd'), n = document.querySelector('.v9cv .v9ab .n'), b = c.getBoundingClientRect(), v = document.querySelector('.v9cv').getBoundingClientRect(); return { t: c.textContent, cls: c.className, n: +n.textContent, in: b.right <= v.right + 1 && c.scrollWidth <= c.clientWidth + 1, lab: document.querySelector('.v9cv').getAttribute('aria-label') }; });
    await C(page, () => document.querySelector('.dl.v9open .v9i').click()); await until(page, () => !!document.querySelector('#cardInfoMask .cndline'), null, 4000); const inf = await C(page, () => ({ t: document.querySelector('#cardInfoMask .cndline').textContent, st: [...document.querySelectorAll('#cardInfoMask .st')].map(e => [e.dataset.axis, e.querySelectorAll('.pip.on').length]) })); await jsClick(page, '#ciClose'); await sleep(400);
    const eng = await C(page, () => { const c = window.__lab.run.duel.p.hand[0]; return { c: c.c, o: c.o, h: c.h }; });
    if (want(11)) rec(11, op && o.t === `${t.g} 剛洗好，多 1 星` && /\bfr\b/.test(o.cls) && o.n === t.star && o.in && /剛洗好，多 1 星/.test(o.lab) && /剛洗好，第一次播多 1 星/.test(inf.t) && inf.st.every(([a, n]) => n === eng[a]) && !errs(page).length, { o, inf, eng, e: errs(page) });
    if (want(12)) {
      const pl = await play(page), h = await C(page, () => { const c = document.querySelector('.dl .callout'), L = window.__lab.run.duel.log.slice(-1)[0], x = c.querySelector('.ns.fx'); return { fx: L.fx, key: L.fxKey || 0, line: x && x.textContent, y: x ? Math.round(c.getBoundingClientRect().bottom - x.getBoundingClientRect().bottom) : -99, over: [...c.querySelectorAll('.ns')].some(e => /其他/.test(e.textContent)), toE: L.toE, toP: L.toP, sum: [...c.querySelectorAll('.l2 .ns')].reduce((s, e) => s + (+e.dataset.n || 0), 0), big: c.querySelector('.l2 .v').textContent }; });
      const dead = await C(page, () => !!window.__lab.run.duel.over);
      await C(page, () => 0); if (!dead) await nextHand(page, W, H);
      const back = () => C(page, id => { const D = window.__lab.run.duel, c = [...D.p.hand, ...D.p.draw, ...(D.p.disc || [])].find(x => x && x.id === id); return c && { cnd: c.cnd, s: [c.c, c.o, c.h] }; }, t.id), b1 = await back(), base = await C(page, id => { const c = window.DipLabEngine.effCard(window.DipLabContent, window.__lab.run, id); return [c.c, c.o, c.h]; }, t.id);
      const T2 = await tiles(page); let rcT = ''; if (await page.$('[data-a=rec], [data-a=recap]') || await C(page, () => [...document.querySelectorAll('.lb-top button, #top button')].some(e => /紀錄/.test(e.textContent)))) { await C(page, () => [...document.querySelectorAll('.lb-top button, #top button')].find(e => /紀錄/.test(e.textContent)).click()); await sleep(500); await C(page, () => { const r = document.querySelector('.dl-rc .rc-row'); if (r) r.click(); }); await sleep(400); rcT = await C(page, () => (document.querySelector('.dl-rc .nts li.fx') || {}).textContent || ''); }
      await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); const d2 = await toDuel(page); await sleep(900); const b2 = await back(), T3 = await tiles(page);
      const okB = b => b && b.cnd.fd === 1 && !b.cnd.fx && J(b.s) === J(base), plain = L => L.every(x => x.id !== t.id || (!x.fr && x.t === x.g)), other = L => L.some(x => x.id === T[1].id && x.fx && x.fr && x.star === T[1].star);
      rec(12, pl && h.fx === 1 && h.line === (h.key ? '就靠剛洗好那 1 星' : '剛洗好，多 1 星') && h.y >= 0 && !h.over && (h.toE && h.toP ? true : h.sum === (h.toE || h.toP)) && (dead || (okB(b1) && okB(b2) && plain(T2) && plain(T3) && other(T3) && d2 && rcT === h.line)) && !errs(page).length, { h, b1, b2, base, d2, rcT, other: other(T3), e: errs(page) });
    }
  } catch (x) { rec(12, false, x.message.slice(0, 300)); } finally { await ctx.close(); } }
  // 12b 剛好差那 1 星：他出的那張同一種、星數＝你原本的（比星贏 1；沒有那 1 星就是平手）
  if (want(12)) { const { ctx, page } = await open(W, H, { pos: 3, patch: NOASK + WANT({ k: 'more' }, { k: 'wash' }) + FRESH(1) }); try {
    await night(page); await jsClick(page, '[data-a=go]'); await toDuel(page); await clearSay(page); await sleep(900);
    const a = await C(page, () => { const D = window.__lab.run.duel, P = D.plan, m = D.p.hand[0], c = D.e.hand[P.idx]; c[P.attr] = m.cnd.fx[P.attr]; D.e.atk = D.e.def = 0; return P.attr; });
    await openTile(page, 0); await sleep(400); await C(page, a => { const e = document.querySelector(`.dl.v9open [data-tut="v9-alt-${a}"]`); if (e) e.click(); }, a); await sleep(500); await play(page);
    const h = await C(page, () => { const c = document.querySelector('.dl .callout'), L = window.__lab.run.duel.log.slice(-1)[0], x = c.querySelector('.ns.fx'), r = x && x.getBoundingClientRect(), q = c.getBoundingClientRect(); return { kind: L.kind, fx: L.fx, key: L.fxKey, t: x && x.textContent, cls: x && x.className, in: !!r && r.left >= q.left && r.right <= q.right && r.bottom <= q.bottom, tx: c.innerText.replace(/\n/g, ' ') }; });
    rec(12, h.kind === 'mirrorWin' && h.key === 1 && h.t === '就靠剛洗好那 1 星' && /key/.test(h.cls) && h.in && !errs(page).length, { 剛好: a, h, e: errs(page) });
    if (process.env.W_SHOT) await page.screenshot({ path: `${process.env.W_SHOT}/w12b-${SZ}.png` });
  } catch (x) { rec(12, false, '剛好 ' + x.message.slice(0, 300)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 13 第一次
  if (want(13)) { const { ctx, page } = await open(W, H, { pos: 3, patch: NOASK + WANT({ k: 'more' }, { k: 'wash' }) + FRESH(2), seen: { fresh15: false } }); try {
    await night(page); await jsClick(page, '[data-a=go]'); await toDuel(page); for (let k = 0; k < 4; k++) { await sleep(700); await clearSay(page); } const tip = () => C(page, () => { const b = [...document.querySelectorAll('.tut-tip')].filter(e => !e.hidden && e.offsetWidth)[0], r = document.querySelector('.tip-ring'), s = document.querySelector('.dl .hand .cnd.fr'); if (!b) return null; const q = r && !r.hidden ? r.getBoundingClientRect() : null, z = s.getBoundingClientRect(); return { id: b.dataset.tip, t: b.querySelector('.tx').textContent, tap: b.classList.contains('tap'), ring: !!q && Math.abs(q.left - z.left) < 8 && Math.abs(q.bottom - z.bottom) < 8, n: [...document.querySelectorAll('.tut-tip')].filter(e => !e.hidden && e.offsetWidth).length }; });
    await until(page, () => [...document.querySelectorAll('.tut-tip')].some(e => !e.hidden && e.offsetWidth), null, 9000); await sleep(400); const a = await tip(); await sleep(3500); const a2 = await tip(); await tapAt(page, '.tut-tip:not([hidden])'); await sleep(700); const z = await tip(), sn = await C(page, () => window.__lab.save.seen.fresh15);
    await openTitle(page, Q('')); await jsClick(page, '[data-a=cont]'); await toDuel(page); await sleep(2500); const again = await tip();
    rec(13, a && a.id === 'fresh15' && a.t === '剛洗好的，第一次播多 1 星。' && a.tap && a.ring && a.n === 1 && a2 && a2.id === 'fresh15' && (!z || z.id !== 'fresh15') && sn === true && (!again || again.id !== 'fresh15') && !errs(page).length, { a, a2: a2 && a2.id, z, sn, again, e: errs(page) });
  } catch (x) { rec(13, false, x.message.slice(0, 300)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 14、15 店裡
  if (want(14)) { const { ctx, page } = await open(W, H, { pos: 3, patch: NOASK + WANT({ k: 'more' }, { k: 'wash' }) + FRESH(1) }); try {
    await night(page); await jsClick(page, 'button.bag[data-a=bag]'); await until(page, () => !!document.querySelector('.lb-sheet.bag .cnd.fr')); await sleep(600);
    const s = await C(page, () => { const r = window.__lab.run, id = r.bag[0], E = window.DipLabEngine, c = window.DipLabContent.cards[id], t = (e => { while (e && !/經\d/.test(e.innerText.replace(/\s+/g, ''))) e = e.parentElement; return e; })(document.querySelector('.lb-sheet.bag .cnd.fr')), w = E.effCard(window.DipLabContent, r, id); return { n: document.querySelectorAll('.lb-sheet.bag .cnd.fr').length, t: t && t.innerText.replace(/\s+/g, ''), st: [w.c, w.o, w.h], raw: [c.c, c.o, c.h], lab: document.querySelector('.lb-sheet.bag .cnd.fr').closest('[aria-label]').getAttribute('aria-label') }; });
    await C(page, () => { document.querySelector('.lb-sheet.bag .cnd.fr').closest('[data-cid]').click(); }); await until(page, () => !!document.querySelector('#cardInfoMask .cndline'), null, 4000); const inf = await C(page, () => ({ t: document.querySelector('#cardInfoMask .cndline').textContent, st: [...document.querySelectorAll('#cardInfoMask .st')].map(e => e.querySelectorAll('.pip.on').length) }));
    rec(14, s.n === 1 && /剛洗好/.test(s.t) && s.t.includes(`經${s.st[0]}冷${s.st[1]}硬${s.st[2]}`) && /剛洗好，第一次播多 1 星/.test(s.lab) && /剛洗好，第一次播多 1 星/.test(inf.t) && J(inf.st) === J(s.st) && !errs(page).length, { s, inf, e: errs(page) });
  } catch (x) { rec(14, false, x.message.slice(0, 300)); } finally { await ctx.close(); } }
  if (want(15)) for (const [who, tk, rl, tx] of [['老闆', 1, '', /^老闆免費幫你洗 1 張，再來一張 \$300。/], ['洗碟機', 0, "'washer'", /^洗碟機免費 2 張，再來一張 \$300。/], ['兩樣', 1, "'washer'", /^老闆、洗碟機免費 3 張，再來一張 \$300。/], ['沒有', 0, '', /^一張 \$300。/]]) {
    const { ctx, page } = await open(W, H, { pos: 3, money: 3000, patch: NOASK + WANT({ k: 'more' }, { k: 'cash' }) + `r.bag.forEach((id, i) => { r.cond.c[id].h = i < 5 ? 2 : 6; }); r.cond.tk = ${tk}; r.relics = [${rl}];` }); try {
      await night(page); await C(page, () => { window.DipLabEcon.openWash(); }); await until(page, () => !!document.querySelector('.ec-wash .ec-wt')); await sleep(900);
      const n0 = await C(page, () => document.querySelector('.ec-wnote').innerText.replace(/\n/g, '')); await C(page, () => { for (let k = 0; k < 20; k++) { const L = document.querySelectorAll('.ec-wt.sel'); if (L.length < 2) break; L[L.length - 1].click(); } }); await sleep(200); const id = await C(page, () => document.querySelector('.ec-wt.sel').dataset.cid), m0 = await C(page, () => window.__lab.run.money);
      await jsClick(page, '.ec-foot button'); await until(page, () => !!document.querySelector('.ec-wt.done:not(.fx) .cnd.fr'), null, 5000); await sleep(300);
      const s = await C(page, id => { const r = window.__lab.run; return { fr: (document.querySelector('.ec-wt.done .cnd.fr') || {}).textContent, f: r.cond.c[id].f, tk: r.cond.tk, m: r.money, say: [...document.querySelectorAll('.ds-say')].map(e => e.innerText).join('|'), sc: (e => e.scrollHeight - e.clientHeight)(document.querySelector('.ec-drawer')) }; }, id);
      rec(15, tx.test(n0) && /洗好先上台，第一次播多 1 星/.test(n0) && s.fr === '剛洗好' && s.f === 1 && (s.tk | 0) === (who === '兩樣' ? 1 : 0) && s.m === m0 - (tk || rl ? 0 : 300) && /洗好了，第一次播多 1 星。/.test(s.say) && !errs(page).length, { who, n0, s, m0, e: errs(page) });
      if (who === '沒有') { await C(page, () => { [...document.querySelectorAll('.ds-say')].forEach(e => e.click()); }); await jsClick(page, '.ec-foot button'); await sleep(900); await jsClick(page, '[data-a=pause]'); await sleep(400); await jsClick(page, '[data-a=rules]'); await sleep(600);
        const q = await C(page, () => { const r = document.querySelector('.rx12 [data-rx=cond]'), P = document.querySelector('.lb-help'), M = P.closest('.lb-modal'), b = r.getBoundingClientRect(); return { t: r.innerText.replace(/\s+/g, ''), y: M.scrollHeight - M.clientHeight, cut: [...r.querySelectorAll('.t,.cdl')].some(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > P.getBoundingClientRect().right) }; });
        rec(15, /找老闆洗，第一次播多1星。/.test(q.t) && q.y <= 1 && !q.cut, { 規則頁: q }); }
    } catch (x) { rec(15, false, who + ' ' + x.message.slice(0, 300)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 16 洗片頁：老闆欠你一次「全部洗好」（tk 2；洗不動的也洗）
  if (want(16)) { const { ctx, page } = await open(W, H, { pos: 7, money: 3000, patch: NOASK + WANT({ k: 'more' }, { k: 'cash' }) + 'r.bag.forEach((id, i) => { const e = r.cond.c[id]; e.h = i < 4 ? (i ? 2 : 1) : 6; if (i > 1 && i < 4) e.w = 3; }); r.cond.tk = 2;' }); try {
    await night(page); await C(page, () => { window.DipLabEcon.openWash(); }); await until(page, () => !!document.querySelector('.ec-wash .ec-wt')); await sleep(900);
    const st = () => C(page, () => { const D = document.querySelector('.ec-drawer'), f = document.querySelector('.ec-foot button'), r = window.__lab.run, L = window.DipLabEngine.condWashList(r, window.DipLabContent); return { note: document.querySelector('.ec-wnote').innerText.replace(/\n/g, ''), n: D.querySelectorAll('.ec-wt').length, sel: D.querySelectorAll('.ec-wt.sel').length, spent: L.filter(x => x.spent).length, left: L.length, btn: f.innerText.replace(/\s+/g, ' ').trim(), dis: f.disabled, m: r.money, tk: r.cond.tk || 0, done: D.querySelectorAll('.ec-wt.done').length, say: [...document.querySelectorAll('.ds-say')].map(e => e.innerText).join('|') }; });
    const info = () => C(page, () => { const K = window.DipLabCond, r = window.__lab.run, id = r.bag[2], d = document.createElement('div'); d.innerHTML = K.line(id); return { 資訊: d.textContent, 小字: K.downTx([{ id, from: 'VG+', g: 'VG', n: 1 }]), w: window.DipLabEngine.condOf(r, id).washed }; }), i0 = await info();
    const a = await st(), U = await C(page, () => [window.DipLabContent.cond.ui15.washFreeA, window.DipLabContent.cond.ui.washGo0.replace('{k}', 4)]); if (process.env.W_SHOT) await page.screenshot({ path: `${process.env.W_SHOT}/w16-${SZ}.png` });
    await tapAt(page, '.ec-foot button'); await until(page, () => !(window.__lab.run.cond.tk > 0), null, 5000); await sleep(2600); const z = await st(), noisy = await C(page, () => { const r = window.__lab.run, E = window.DipLabEngine; return r.bag.filter(id => E.condOf(r, id).star > 0).length; }), i1 = await info();
    rec(16, i0.w === 3 && /洗過 3 次/.test(i0.資訊) && !/洗不動/.test(i0.資訊) && /找老闆洗$/.test(i0.小字) && /洗過 3 次，洗不動了/.test(i1.資訊), { 洗之前: i0, 洗完: i1 });
    rec(16, a.n === 4 && a.sel === 4 && a.spent === 0 && a.note.startsWith(U[0]) && a.btn === U[1] && !a.dis && z.m === a.m && !z.tk && !noisy && z.done === 4 && z.left === 0 && !errs(page).length, { 開頁: a, 洗完: z, 還有雜音: noisy, e: errs(page) });
  } catch (x) { rec(16, false, x.message.slice(0, 300)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 17 收這張 → 同一個地方再點一下：不會直接開打
  if (want(17)) for (const gap of [450, 1000, 2200]) { const { ctx, page } = await open(W, H, { pos: 3, patch: NOASK + WANT({ k: 'more' }, { k: 'wash' }) + 'r.level = 9; r.xp = 0;' }); try {
    await night(page); await tapReady(page, '.wt-b[data-want="0"]'); await toDuel(page);
    await C(page, () => { const r = window.__lab.run, d = window.__lab.rawDuel(); d.log.push({ n: 1, pId: r.bag[0], eId: d.e.hand[0].id, pAttr: 'c', eAttr: 'h', kind: 'counter', toE: 7, toP: 0, bluff: 1, pStar: 5, eStar: 4, pHp: d.p.hp, eHp: 0 }); window.__lab.forceWin(); });
    await until(page, () => document.querySelector('.lb-sheet.tally')); await sleep(1800); await jsClick(page, '.lb-sheet.tally [data-a=next]'); await until(page, () => document.querySelectorAll('.lt-c.up').length >= 3, null, 12000); await sleep(3000);
    const c = await C(page, () => { const q = [...document.querySelectorAll('.lt-sheet [data-pick]')].filter(e => e.offsetWidth)[0].getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
    await page.touchscreen.tap(c[0], c[1]); await until(page, () => window.__lab.screen() === 'night', null, 6000); const t0 = Date.now(); await sleep(gap); const q = await C(page, c => [...document.querySelectorAll('.lb-night .wt-b')].map(e => { const r = e.getBoundingClientRect(), x = Math.max(r.left + 4, Math.min(r.right - 4, c[0])), y = Math.max(r.top + 4, Math.min(r.bottom - 4, c[1])); return [x, y, Math.hypot(x - c[0], y - c[1])]; }).sort((a, b) => a[2] - b[2])[0], c), on = q[2] <= 22; await page.touchscreen.tap(...(on ? [q[0], q[1]] : c)); await sleep(1200);   // 手指不會剛好同一點：離剛剛 22 px 以內、在那顆鈕上。高螢幕（430x932）兩邊差 124 px、疊不到，就真的點同一點；矮的四種一定要疊到，不然這一項等於沒測
    const st = () => C(page, () => ({ s: window.__lab.screen(), pick: (window.__lab.run.want15 || {}).pick, duel: !!window.__lab.run.duel, on: !!document.querySelector('.wt-b.on') })), s1 = await st(); await sleep(2600); const tap = await tapReady(page, '.wt-b[data-want="0"]', 8000), d = await until(page, () => !!window.__lab.run.duel, null, 15000);
    rec(17, (on || H > 800) && s1.s === 'night' && s1.pick == null && !s1.duel && !s1.on && tap && d && !errs(page).length, { 隔: gap, 最近的鈕離剛剛幾px: Math.round(q[2]), 疊到: on, 再點一下: s1, 停一下再點: d, ms: Date.now() - t0, e: errs(page) });
  } catch (x) { rec(17, false, gap + ' ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 18 背包那一格
  if (want(18)) for (const [nm, hs, re, old] of [['有雜音', [2, 2, 2], /雜音 3 張/, 0], ['快壞的', [1, 2, 2], /快壞|FAIR/, 0], ['都很新', [], null, 0], ['舊的一趟', [2, 2, 2], null, 1]]) { const { ctx, page } = await open(W, H, { pos: 4, patch: NOASK + WANT({ k: 'more' }, { k: 'wash' }) + `r.bag.forEach((id, i) => { r.cond.c[id].h = ${J(hs)}[i] || 6; r.cond.c[id].w = 0; });` + (old ? OLD : '') }, old ? '&v15=0' : ''); try {
    await night(page); const g = await nightGeo(page), t = await C(page, () => { const e = document.querySelector('button.bag[data-a=bag]'); return { t: e.innerText.replace(/\s+/g, ' '), c: e.className, cut: [...e.querySelectorAll('*')].some(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') }; });
    rec(18, (re ? re.test(t.t) : !/雜音|快壞|FAIR/.test(t.t)) && (nm === '快壞的' || !/雜音/.test(t.t) || nm === '有雜音') && !t.cut && geoOk(g) && !errs(page).length, { nm, t, e: errs(page) });
  } catch (x) { rec(18, false, nm + ' ' + x.message.slice(0, 200)); } finally { await ctx.close(); } }
  // ---------------------------------------------------------------- 19 第一趟第 1 位的第一則提示
  if (want(19)) { const { ctx, page } = await open(W, H, { pos: 1, money: 1500, seen: { night: false, unlockTold: 1 }, patch: `s.runs = []; const n = E.newRun(C, { seedKey: r.seedKey, runNo: 1, ace: 'hall', prologue: false, v7: true, v9: true, firstRun: true }); E.choose(n, C, E.bargainPolicy(n, C)); s.run = n;` }); try {
    await waitScreen(page, 'night'); const got = await until(page, () => { const e = document.querySelector('#tut .tut-bub'); return !!e && e.getBoundingClientRect().height > 10; }, null, 12000); await sleep(900);
    const Z = []; for (let k = 0; k < 3; k++) { const q = await C(page, () => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, t = document.querySelector('#tut .tut-bub'), h = document.querySelector('.lb-night .wt-h'), a = R(t), b = R(h); return { tip: a, 標題: b, tx: t.innerText.replace(/\s+/g, ' ').slice(0, 24), h: h.innerText, hit: a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], out: a[1] < 0 || a[3] > innerHeight || a[0] < 0 || a[2] > innerWidth }; });
    if (process.env.W_SHOT) await page.screenshot({ path: `${process.env.W_SHOT}/w19-${k + 1}-${SZ}.png` }); Z.push(q); if (k < 2) { await page.touchscreen.tap((q.tip[0] + q.tip[2]) / 2, (q.tip[1] + q.tip[3]) / 2); await sleep(900); } }      // 三句都量（第三句圈的是「下一位」，最近）
    rec(19, got && Z.every(q => /老闆免費幫你洗一張/.test(q.h) && !q.hit && !q.out) && new Set(Z.map(q => q.tx)).size === 3 && !errs(page).length, { Z, e: errs(page) });
  } catch (x) { rec(19, false, x.message.slice(0, 300)); } finally { await ctx.close(); } }
}
await b.close();
const bad = results.filter(r => !r.ok); console.log(`\n${results.length - bad.length}/${results.length} 通過`); if (bad.length) { console.log('沒過：' + bad.map(r => `#${r.n}[${r.size}]`).join(' ')); process.exit(1); }
